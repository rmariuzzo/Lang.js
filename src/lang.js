/*!
 *  Lang.js for Laravel localization in JavaScript.
 *
 *  @version 1.3.0
 *  @license MIT https://github.com/rmariuzzo/Lang.js/blob/master/LICENSE
 *  @site    https://github.com/rmariuzzo/Lang.js
 *  @author  Rubens Mariuzzo <rubens@mariuzzo.com>
 */

(function(root, factory) {
    'use strict';

    if (typeof define === 'function' && define.amd) {
        // AMD support.
        define([], factory);
    } else if (typeof exports === 'object') {
        // NodeJS support.
        module.exports = factory();
    } else {
        // Browser global support.
        root.Lang = factory();
    }

}(this, function() {
    'use strict';

    function inferLocale() {
        if (typeof document !== 'undefined' && document.documentElement) {
            return document.documentElement.lang;
        }
    };

    function convertNumber(str) {
        if (str === '-Inf') {
            return -Infinity;
        } else if (str === '+Inf' || str === 'Inf' || str === '*') {
            return Infinity;
        }
        return parseFloat(str);
    }

    // Derived from: https://github.com/symfony/translation/blob/460390765eb7bb9338a4a323b8a4e815a47541ba/Interval.php
    var intervalRegexp = /^({\s*(\-?\d+(\.\d+)?[\s*,\s*\-?\d+(\.\d+)?]*)\s*})|([\[\]])\s*(-Inf|\*|\-?\d+(\.\d+)?)\s*,\s*(\+?Inf|\*|\-?\d+(\.\d+)?)\s*([\[\]])$/;
    var anyIntervalRegexp = /({\s*(\-?\d+(\.\d+)?[\s*,\s*\-?\d+(\.\d+)?]*)\s*})|([\[\]])\s*(-Inf|\*|\-?\d+(\.\d+)?)\s*,\s*(\+?Inf|\*|\-?\d+(\.\d+)?)\s*([\[\]])/;

    // An interval at the start of a message, followed by its text.
    var leadingIntervalRegexp = new RegExp('^(?:' + anyIntervalRegexp.source + ')');

    function hasOwn(obj, key) {
        return Object.prototype.hasOwnProperty.call(obj, key);
    }

    function isObject(value) {
        return typeof value === 'object' && value !== null;
    }

    function copyObject(obj) {
        return Array.isArray(obj) ? obj.slice() : Object.keys(obj).reduce(function(copy, key) {
            copy[key] = obj[key];
            return copy;
        }, {});
    }

    // Default options //

    var defaults = {
        locale: 'en'/** The default locale if not set. */
    };

    // Constructor //

    var Lang = function(options) {
        options = options || {};
        this.locale = options.locale || inferLocale() || defaults.locale;
        this.fallback = options.fallback;
        this.messages = options.messages;
        this.missingKeyHandler = options.missingKeyHandler;
        this.returnArrays = options.returnArrays === true;
        this._stringables = [];
    };

    // Methods //

    /**
     * Set messages source.
     *
     * @param messages {object} The messages source.
     *
     * @return void
     */
    Lang.prototype.setMessages = function(messages) {
        this.messages = messages;
    };

    /**
     * Add messages to a locale. The messages source given by the user is not modified.
     *
     * @param lines {object} The messages by key, e.g. `{ 'messages.home': 'Home' }`. Use `*` as the group for
     *                       translation strings used as keys, e.g. `{ '*.Log in': 'Entrar' }`.
     * @param locale {string} The locale of the messages.
     * @param namespace {string} The namespace of the messages, if any. E.g. the name of a package.
     *
     * @return void
     */
    Lang.prototype.addLines = function(lines, locale, namespace) {
        var messages = copyObject(this.messages || {});
        var prefix = namespace && namespace !== '*' ? namespace + '::' : '';

        Object.keys(lines).forEach(function(key) {
            var dot = key.indexOf('.');
            if (dot === -1) {
                throw new Error('Invalid key: ' + key + '. It should have a group and a name, e.g. messages.home');
            }

            var group = key.slice(0, dot);
            var item = key.slice(dot + 1);

            if (group === '*' && !prefix) {
                messages[locale] = copyObject(messages[locale] || {});
                messages[locale][item] = lines[key];
                return;
            }

            var source = locale + '.' + (prefix + group).replace(/\//g, '.');
            messages[source] = this._setValueInKey(messages[source], item, lines[key]);
        }, this);

        this.messages = messages;
    };

    /**
     * Get the current locale.
     *
     * @return {string} The current locale.
     */
    Lang.prototype.getLocale = function() {
        return this.locale || this.fallback;
    };

    /**
     * Set the current locale.
     *
     * @param locale {string} The locale to set.
     *
     * @return void
     */
    Lang.prototype.setLocale = function(locale) {
        this.locale = locale;
    };

    /**
     * Get the fallback locale being used.
     *
     * @return void
     */
    Lang.prototype.getFallback = function() {
        return this.fallback;
    };

    /**
     * Set the fallback locale being used.
     *
     * @param fallback {string} The fallback locale.
     *
     * @return void
     */
    Lang.prototype.setFallback = function(fallback) {
        this.fallback = fallback;
    };

    /**
     * Set the function to call when a message is not found.
     *
     * @param handler {function} Receives the key, replacements, locale and fallback. If it returns a string,
     *                           that is used instead of the key.
     *
     * @return {Lang} The current instance.
     */
    Lang.prototype.handleMissingKeysUsing = function(handler) {
        this.missingKeyHandler = handler;
        return this;
    };

    /**
     * Set the function that chooses the locales where messages are looked for.
     *
     * @param callback {function} Receives the array of locales to be used, and returns the ones to use, in order.
     *
     * @return void
     */
    Lang.prototype.determineLocalesUsing = function(callback) {
        this._determineLocales = callback;
    };

    /**
     * Set the function used to convert the objects of a class to a string, when used as replacements.
     *
     * @param type {function} The class of the objects, e.g. `Date`.
     * @param handler {function} Receives the object and returns a string.
     *
     * @return void
     */
    Lang.prototype.stringable = function(type, handler) {
        this._stringables = this._stringables.filter(function(stringable) {
            return stringable.type !== type;
        }).concat({ type: type, handler: handler });
    };

    /**
     * Calls the missing key handler, if any.
     *
     * @param key {string} The key that was not found.
     * @param replacements {object} The replacements given for the message.
     * @param locale {string} The locale given, if any.
     *
     * @return {string} The string returned by the handler, otherwise the given key.
     */
    Lang.prototype._handleMissingKey = function(key, replacements, locale) {
        // Keys that are missing inside the handler are ignored to prevent infinite loops.
        if (typeof this.missingKeyHandler !== 'function' || typeof key !== 'string' || this._handlingMissingKey) {
            return key;
        }

        this._handlingMissingKey = true;
        try {
            var result = this.missingKeyHandler(key, replacements || {}, locale || this.getLocale(), this.getFallback());
            return typeof result === 'string' ? result : key;
        } finally {
            this._handlingMissingKey = false;
        }
    };

    /**
     * Check if a message exists.
     *
     * @param key {string} The key of the message.
     * @param locale {string} The locale of the message
     * @param fallback {boolean} Set to false to not look for the message in the fallback locale.
     *
     * @return {boolean} true if the given key is defined on the messages source, otherwise false.
     */
    Lang.prototype.has = function(key, locale, fallback) {
        return this._findMessage(key, locale, fallback) !== null;
    };

    /**
     * Check if a message exists in a locale, without looking in the fallback one.
     *
     * @param key {string} The key of the message.
     * @param locale {string} The locale to use, if not passed use the default locale.
     *
     * @return {boolean} true if the given key is defined in the locale, otherwise false.
     */
    Lang.prototype.hasForLocale = function(key, locale) {
        return this.has(key, locale, false);
    };

    /**
     * Get a translation message.
     *
     * @param key {string} The key of the message.
     * @param replacements {object} The replacements to be done in the message.
     * @param locale {string} The locale to use, if not passed use the default locale.
     * @param fallback {boolean} Set to false to not look for the message in the fallback locale.
     *
     * @return {string} The translation message, if not found the given key.
     */
    Lang.prototype.get = function(key, replacements, locale, fallback) {
        var found = this._findMessage(key, locale, fallback);
        if (!found) {
            return this._handleMissingKey(key, replacements, locale);
        }

        var message = found.message;

        // Copy arrays and objects, so the messages source can't be changed by accident
        if (typeof message !== 'string') {
            return this._copyMessages(message, replacements);
        }

        if (replacements) {
            message = this._applyReplacements(message, replacements);
        }

        return message;
    };

    /**
     * Get a translation message that must be a string.
     *
     * @param key {string} The key of the message.
     * @param replacements {object} The replacements to be done in the message.
     * @param locale {string} The locale to use, if not passed use the default locale.
     * @param fallback {boolean} Set to false to not look for the message in the fallback locale.
     *
     * @return {string} The translation message, if not found the given key.
     * @throws {TypeError} If the value is not a string.
     */
    Lang.prototype.string = function(key, replacements, locale, fallback) {
        // Arrays and objects are always looked for, so they are not taken as missing messages
        var found = this._findMessage(key, locale, fallback, true);
        var value = found ? found.message : this.get(key, replacements, locale, fallback);

        if (typeof value !== 'string') {
            throw new TypeError('Translation value for key [' + key + '] must be a string.');
        }

        return found && replacements ? this._applyReplacements(value, replacements) : value;
    };

    /**
     * Get a translation message that must be an array or object. The `returnArrays` option is not needed.
     *
     * @param key {string} The key of the message.
     * @param replacements {object} The replacements to be done in the messages.
     * @param locale {string} The locale to use, if not passed use the default locale.
     * @param fallback {boolean} Set to false to not look for the message in the fallback locale.
     *
     * @return {array|object} A copy of the messages.
     * @throws {TypeError} If the value is not an array or object, or it is not found.
     */
    Lang.prototype.array = function(key, replacements, locale, fallback) {
        var found = this._findMessage(key, locale, fallback, true);
        var value = found ? found.message : this._handleMissingKey(key, replacements, locale);

        if (!isObject(value)) {
            throw new TypeError('Translation value for key [' + key + '] must be an array or object.');
        }

        return this._copyMessages(value, replacements);
    };

    /**
     * This method act as an alias to get() method.
     *
     * @param key {string} The key of the message.
     * @param replacements {object} The replacements to be done in the message.
     * @param locale {string} The locale to use, if not passed use the default locale.
     *
     * @return {string} The translation message, if not found the given key.
     */
    Lang.prototype.trans = function(key, replacements, locale) {
        return this.get(key, replacements, locale);
    };

    /**
     * Get a translation message, looking first at the messages from Laravel JSON files.
     * Those are generated by Laravel-JS-Localization under the `strings` name, e.g. `es.strings`.
     *
     * @param key {string} The key of the message, or the translation string itself.
     * @param replacements {object} The replacements to be done in the message.
     * @param locale {string} The locale to use, if not passed use the default locale.
     *
     * @return {string} The translation message, if not found the given key with the replacements applied.
     */
    Lang.prototype.__ = function(key, replacements, locale) {
        var message = this._getJsonMessage(key, locale || this.getLocale());

        if (message === null && this.has(key, locale)) {
            return this.get(key, replacements, locale);
        }

        for (var i = 0, locales = this._getLocales(locale); message === null && i < locales.length; i++) {
            message = this._getJsonMessage(key, locales[i]);
        }

        if (message === null) {
            message = this.get(key, replacements, locale);
        }

        return replacements && typeof message === 'string'
            ? this._applyReplacements(message, replacements)
            : message;
    };

    /**
     * Returns a message that comes from a Laravel JSON file.
     *
     * @param key {string} The translation string.
     * @param locale {string} The locale of the message
     *
     * @return {string} The translation message, null if not found.
     */
    Lang.prototype._getJsonMessage = function(key, locale) {
        var messages = this.messages && this.messages[locale + '.strings'];
        return messages && typeof messages[key] === 'string' ? messages[key] : null;
    };

    /**
     * Gets the plural or singular form of the message specified based on an integer value.
     *
     * @param key {string} The key of the message.
     * @param count {number|array} The number of elements, or an array to count its items.
     * @param replacements {object} The replacements to be done in the message.
     * @param locale {string} The locale to use, if not passed use the default locale.
     *
     * @return {string} The translation message according to an integer value.
     */
    Lang.prototype.choice = function(key, number, replacements, locale) {
        if (Array.isArray(number)) {
            number = number.length;
        }

        // Copy the replacements, so the given object is not changed
        replacements = copyObject(replacements || {});

        // The count must be replaced if found in the message, unless a custom one is given
        if (replacements.count === undefined || replacements.count === null) {
            replacements.count = number;
        }

        // Message to get the plural or singular, replacements are applied after choosing the form
        var found = this._findMessage(key, locale);
        var message = this.get(key, found ? undefined : replacements, locale);

        // Check if message is a string, arrays and objects have no plural forms
        if (typeof message !== 'string') {
            return message;
        }

        var self = this;
        var replace = function(text) {
            return found && typeof text === 'string'
                ? self._applyReplacements(text, replacements)
                : text;
        };

        // Separate the plural from the singular, if any
        var messageParts = message.split('|');

        // Get the explicit rules, if any. Each one has the same index as its message part.
        var explicitRules = [];

        for (var i = 0; i < messageParts.length; i++) {
            messageParts[i] = messageParts[i].trim();

            var interval = messageParts[i].match(leadingIntervalRegexp);
            if (interval) {
                explicitRules[i] = interval[0];
                messageParts[i] = messageParts[i].slice(interval[0].length).replace(/^\s/, '').replace(/\s/g, ' ');
            }
        }

        // Check if there's only one message
        if (messageParts.length === 1) {
            return replace(message);
        }

        // Check the explicit rules
        for (var j = 0; j < explicitRules.length; j++) {
            if (explicitRules[j] && this._testInterval(number, explicitRules[j])) {
                return replace(messageParts[j]);
            }
        }

        // Use the plural rules of the locale where the message was found
        locale = found ? found.locale : locale || this._getLocale(key);
        var pluralForm = this._getPluralForm(number, locale);

        // Use the first form if the message doesn't have the expected one
        return replace(messageParts.length > pluralForm ? messageParts[pluralForm] : messageParts[0]);
    };

    /**
     * This method act as an alias to choice() method.
     *
     * @param key {string} The key of the message.
     * @param count {number|array} The number of elements, or an array to count its items.
     * @param replacements {object} The replacements to be done in the message.
     * @param locale {string} The locale to use, if not passed use the default locale.
     *
     * @return {string} The translation message according to an integer value.
     */
    Lang.prototype.transChoice = function(key, count, replacements, locale) {
        return this.choice(key, count, replacements, locale);
    };

    /**
     * Parse a message key into components.
     *
     * @param key {string} The message key to parse.
     * @param key {string} The message locale to parse
     * @return {object} A key object with source and entries properties.
     */
    Lang.prototype._parseKey = function(key, locale) {
        if (typeof key !== 'string' || typeof locale !== 'string') {
            return null;
        }

        var segments = key.split('.');
        var source = segments[0].replace(/\//g, '.');

        return {
            source: locale + '.' + source,
            sourceFallback: this.getFallback() + '.' + source,
            entries: segments.slice(1)
        };
    };

    /**
     * Returns a translation message. Use `Lang.get()` method instead, this methods assumes the key exists.
     *
     * @param key {string} The key of the message.
     * @param locale {string} The locale of the message
     *
     * @return {string} The translation message for the given key.
     */
    Lang.prototype._getMessage = function(key, locale) {
        var found = this._findMessage(key, locale);
        return found && found.message;
    };

    /**
     * Finds a message in the given locale, or in the fallback one.
     *
     * @param key {string} The key of the message.
     * @param locale {string} The locale to use, if not passed use the default locale.
     * @param fallback {boolean} Set to false to not look for the message in the fallback locale.
     * @param arrays {boolean} If arrays and objects are also messages, by default uses `returnArrays`.
     *
     * @return {object} The message and the locale where it was found, null if not found.
     */
    Lang.prototype._findMessage = function(key, locale, fallback, arrays) {
        if (typeof key !== 'string' || !this.messages) {
            return null;
        }

        var locales = this._getLocales(locale, fallback);

        for (var i = 0; i < locales.length; i++) {
            var message = this._getLocaleMessage(key, locales[i], arrays);
            if (this._isMessage(message, arrays)) {
                return { message: message, locale: locales[i] };
            }
        }

        return null;
    };

    /**
     * Returns the locales where a message is looked for, in order.
     *
     * @param locale {string} The locale to use, if not passed use the default locale.
     * @param fallback {boolean} Set to false to not look for the message in the fallback locale.
     *
     * @return {array}
     */
    Lang.prototype._getLocales = function(locale, fallback) {
        locale = locale || this.getLocale();

        // Without a valid locale there is no message to look for.
        if (typeof locale !== 'string') {
            return [];
        }

        if (fallback === false) {
            return [locale];
        }

        var fallbackLocale = this.getFallback();
        var locales = fallbackLocale && fallbackLocale !== locale ? [locale, fallbackLocale] : [locale];

        return this._determineLocales ? this._determineLocales(locales) : locales;
    };

    /**
     * Returns the message of a single locale, translation strings used as keys go first.
     *
     * @param key {string} The key of the message.
     * @param locale {string} The locale of the message
     * @param arrays {boolean} If arrays and objects are also messages, by default uses `returnArrays`.
     *
     * @return {any} The value found, if any.
     */
    Lang.prototype._getLocaleMessage = function(key, locale, arrays) {
        var message = this._getRootMessage(key, locale);
        if (message !== null) {
            return message;
        }

        var parsedKey = this._parseKey(key, locale);
        var messages = parsedKey && this.messages[parsedKey.source];

        return messages ? this._getValueInKey(messages, parsedKey.entries.join('.'), arrays) : null;
    };

    /**
     * Returns a message defined at the root of a locale, where translation strings are used as keys.
     * See: https://laravel.com/docs/localization#using-translation-strings-as-keys
     *
     * @param key {string} The key of the message.
     * @param locale {string} The locale of the message
     *
     * @return {string} The translation message, null if not found.
     */
    Lang.prototype._getRootMessage = function(key, locale) {
        var messages = this.messages[locale];
        return messages && typeof messages[key] === 'string' ? messages[key] : null;
    };

    /**
     * Indicates if a value can be returned as a message: strings, or also arrays and objects with `returnArrays`.
     *
     * @param value {any} The value to check.
     * @param arrays {boolean} If arrays and objects are also messages, by default uses `returnArrays`.
     * @return {boolean}
     */
    Lang.prototype._isMessage = function(value, arrays) {
        return typeof value === 'string' || ((arrays || this.returnArrays) && isObject(value));
    };

    /**
     * Copies an array or object of messages, applying the replacements to every string.
     *
     * @param value {any} The value to copy.
     * @param replacements {object} The replacements to be done in the messages.
     * @return {any}
     */
    Lang.prototype._copyMessages = function(value, replacements) {
        var self = this;

        if (typeof value === 'string') {
            return replacements ? this._applyReplacements(value, replacements) : value;
        }
        if (Array.isArray(value)) {
            return value.map(function(item) {
                return self._copyMessages(item, replacements);
            });
        }
        if (typeof value === 'object' && value !== null) {
            return Object.keys(value).reduce(function(copy, key) {
                copy[key] = self._copyMessages(value[key], replacements);
                return copy;
            }, {});
        }

        return value;
    };

    Lang.prototype._getValueInKey = function(obj, str, arrays) {
        // If the full key exists just return the value
        if (this._isMessage(obj[str], arrays)) {
            return obj[str]
        }

        str = str.replace(/\[(\w+)\]/g, '.$1'); // convert indexes to properties
        str = str.replace(/^\./, '');           // strip a leading dot

        var parts = str.split('.');

        for (var i = 0, n = parts.length; i < n; ++i) {
            var currentKey = parts.slice(0, i + 1).join('.');
            var restOfTheKey = parts.slice(i + 1, parts.length).join('.')
            
            if (obj[currentKey]) {
                return this._getValueInKey(obj[currentKey], restOfTheKey, arrays)
            }
        }

        // The key was not found, unless it ends here or continues after a string
        return str === '' || typeof obj === 'string' ? obj : undefined;
    };

    /**
     * Sets a value in a copy of a messages object, in the place where `_getValueInKey` looks for it.
     *
     * @param obj {any} The messages object, or anything else to start with an empty one.
     * @param str {string} The key of the value, e.g. `home.title`.
     * @param value {any} The value to set.
     * @return {object}
     */
    Lang.prototype._setValueInKey = function(obj, str, value) {
        var copy = isObject(obj) ? copyObject(obj) : {};
        var parts = str.split('.');

        if (parts.length === 1 || hasOwn(copy, str)) {
            copy[str] = value;
            return copy;
        }

        for (var i = 1; i < parts.length; i++) {
            var parent = parts.slice(0, i).join('.');
            if (hasOwn(copy, parent) && copy[parent]) {
                copy[parent] = this._setValueInKey(copy[parent], parts.slice(i).join('.'), value);
                return copy;
            }
        }

        // A new parent would hide the dotted keys that start with the same name
        var hidesOthers = Object.keys(copy).some(function(key) {
            return key.indexOf(parts[0] + '.') === 0;
        });

        if (hidesOthers) {
            copy[str] = value;
        } else {
            copy[parts[0]] = this._setValueInKey({}, parts.slice(1).join('.'), value);
        }

        return copy;
    };

    /**
     * Return the locale to be used between default and fallback.
     * @param {String} key
     * @return {String}
     */
    Lang.prototype._getLocale = function(key) {
        var locale = this.getLocale();
        var parsedKey = this._parseKey(key, locale);
        if (parsedKey === null || !this.messages) {
            return null;
        }
        if (this._getRootMessage(key, locale) !== null || this.messages[parsedKey.source]) {
            return locale;
        }
        if (this._getRootMessage(key, this.fallback) !== null || this.messages[parsedKey.sourceFallback]) {
            return this.fallback;
        }
        return null;
    };

    /**
     * Find a message in a translation tree using both dotted keys and regular ones
     *
     * @param pathSegments {array} An array of path segments such as ['family', 'father']
     * @param tree {object} The translation tree
     */
    Lang.prototype._findMessageInTree = function(pathSegments, tree) {
        while (pathSegments.length && tree !== undefined) {
            var dottedKey = pathSegments.join('.');
            if (tree[dottedKey]) {
                tree = tree[dottedKey];
                break;
            }

            tree = tree[pathSegments.shift()]
        }

        return tree;
    };

    /**
     * Sort replacement keys by length in descending order.
     *
     * @param a {string} Replacement key
     * @param b {string} Sibling replacement key
     * @return {number}
     * @private
     */
    Lang.prototype._sortReplacementKeys = function(a, b) {
        return b.length - a.length;
    };

    /**
     * Converts a replacement to the value used in the message.
     *
     * @param value {any} The replacement.
     * @return {any}
     */
    Lang.prototype._formatReplacement = function(value) {
        if (isObject(value)) {
            var stringable = this._stringables.filter(function(item) {
                return item.type === value.constructor;
            })[0];
            value = stringable ? stringable.handler(value) : value;
        }

        return value === undefined || value === null ? '' : value;
    };

    /**
     * Apply replacements to a string message containing placeholders. Functions are applied to the text inside
     * a tag with the same name, e.g. `<link>text</link>`.
     *
     * @param message {string} The text message.
     * @param replacements {object} The replacements to be done in the message.
     *
     * @return {string} The string message with replacements applied.
     */
    Lang.prototype._applyReplacements = function(message, replacements) {
        var self = this;
        var keys = Object.keys(replacements).sort(this._sortReplacementKeys);

        // Tags go first, as their text can have placeholders
        keys = keys.filter(function(tag) {
            if (typeof replacements[tag] !== 'function') {
                return true;
            }

            var name = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            message = message.replace(new RegExp('<' + name + '>(.*?)</' + name + '>', 'g'), function(match, text) {
                return self._formatReplacement(replacements[tag](text));
            });
            return false;
        });

        keys.forEach(function(replace) {
            message = message.replace(new RegExp(':' + replace, 'gi'), function (match) {
                var value = self._formatReplacement(replacements[replace]);

                // Capitalize all characters.
                var allCaps = match === match.toUpperCase();
                if (allCaps) {
                    return String(value).toUpperCase();
                }

                // Capitalize first letter.
                var firstCap = match === match.replace(/\w/i, function(letter) {
                    return letter.toUpperCase();
                });
                if (firstCap) {
                    value = String(value);
                    return value.charAt(0).toUpperCase() + value.slice(1);
                }

                return value;
            })
        });
        return message;
    };

    /**
     * Checks if the given `count` is within the interval defined by the {string} `interval`
     *
     * @param  count     {int}    The amount of items.
     * @param  interval  {string} The interval to be compared with the count.
     * @return {boolean}          Returns true if count is within interval; false otherwise.
     */
    Lang.prototype._testInterval = function(count, interval) {
        /**
         * From the Symfony\Component\Translation\Interval Docs
         *
         * Tests if a given number belongs to a given math interval.
         *
         * An interval can represent a finite set of numbers:
         *
         *  {1,2,3,4}
         *
         * An interval can represent numbers between two numbers:
         *
         *  [1, +Inf]
         *  ]-1,2[
         *
         * The left delimiter can be [ (inclusive) or ] (exclusive).
         * The right delimiter can be [ (exclusive) or ] (inclusive).
         * Beside numbers, you can use -Inf and +Inf for the infinite.
         */

        if (typeof interval !== 'string') {
            throw 'Invalid interval: should be a string.';
        }

        interval = interval.trim();

        var matches = interval.match(intervalRegexp);
        if (!matches) {
            throw 'Invalid interval: ' + interval;
        }

        if (matches[2]) {
            var items = matches[2].split(',');
            for (var i = 0; i < items.length; i++) {
                if (parseFloat(items[i]) === count) {
                    return true;
                }
            }
        } else {
            var leftDelimiter = matches[4];
            var leftNumber = convertNumber(matches[5]);
            if (leftNumber === Infinity) {
                leftNumber = -Infinity;
            }
            var rightNumber = convertNumber(matches[7]);
            var rightDelimiter = matches[9];

            return (leftDelimiter === '[' ? count >= leftNumber : count > leftNumber)
                && (rightDelimiter === ']' ? count <= rightNumber : count < rightNumber);
        }

        return false;
    };

    /**
     * Returns the plural position to use for the given locale and number.
     *
     * The plural rules are derived from code of the Zend Framework (2010-09-25),
     * which is subject to the new BSD license (http://framework.zend.com/license/new-bsd).
     * Copyright (c) 2005-2010 Zend Technologies USA Inc. (http://www.zend.com)
     *
     * @param {Number} count
     * @param {String} locale
     * @return {Number}
     */
    Lang.prototype._getPluralForm = function(count, locale) {
        // Same as Laravel: the sign is ignored, and remainders are taken from the whole part of decimals.
        if (typeof count === 'number' || (typeof count === 'string' && count.trim() !== '' && !isNaN(count))) {
            count = Math.abs(count);
        }
        var whole = Math.floor(count);

        // Regional locales use the plural rules of their language: en_US and en-US are the same as en.
        switch (typeof locale === 'string' ? locale.split(/[-_]/)[0] : locale) {
            case 'az':
            case 'bo':
            case 'dz':
            case 'id':
            case 'ja':
            case 'jv':
            case 'ka':
            case 'km':
            case 'kn':
            case 'ko':
            case 'ms':
            case 'th':
            case 'tr':
            case 'vi':
            case 'zh':
                return 0;

            case 'af':
            case 'bn':
            case 'bg':
            case 'ca':
            case 'da':
            case 'de':
            case 'el':
            case 'en':
            case 'eo':
            case 'es':
            case 'et':
            case 'eu':
            case 'fa':
            case 'fi':
            case 'fo':
            case 'fur':
            case 'fy':
            case 'gl':
            case 'gu':
            case 'ha':
            case 'he':
            case 'hu':
            case 'is':
            case 'it':
            case 'ku':
            case 'lb':
            case 'ml':
            case 'mn':
            case 'mr':
            case 'nah':
            case 'nb':
            case 'ne':
            case 'nl':
            case 'nn':
            case 'no':
            case 'om':
            case 'or':
            case 'pa':
            case 'pap':
            case 'ps':
            case 'pt':
            case 'so':
            case 'sq':
            case 'sv':
            case 'sw':
            case 'ta':
            case 'te':
            case 'tk':
            case 'ur':
            case 'zu':
                return (count == 1)
                    ? 0
                    : 1;

            case 'am':
            case 'bh':
            case 'fil':
            case 'fr':
            case 'gun':
            case 'hi':
            case 'hy':
            case 'ln':
            case 'mg':
            case 'nso':
            case 'xbr':
            case 'ti':
            case 'wa':
                return ((count === 0) || (count === 1))
                    ? 0
                    : 1;

            case 'be':
            case 'bs':
            case 'hr':
            case 'ru':
            case 'sr':
            case 'uk':
                return ((whole % 10 == 1) && (whole % 100 != 11))
                    ? 0
                    : (((whole % 10 >= 2) && (whole % 10 <= 4) && ((whole % 100 < 10) || (whole % 100 >= 20)))
                        ? 1
                        : 2);

            case 'cs':
            case 'sk':
                return (count == 1)
                    ? 0
                    : (((count >= 2) && (count <= 4))
                        ? 1
                        : 2);

            case 'ga':
                return (count == 1)
                    ? 0
                    : ((count == 2)
                        ? 1
                        : 2);

            case 'lt':
                return ((whole % 10 == 1) && (whole % 100 != 11))
                    ? 0
                    : (((whole % 10 >= 2) && ((whole % 100 < 10) || (whole % 100 >= 20)))
                        ? 1
                        : 2);

            case 'sl':
                return (whole % 100 == 1)
                    ? 0
                    : ((whole % 100 == 2)
                        ? 1
                        : (((whole % 100 == 3) || (whole % 100 == 4))
                            ? 2
                            : 3));

            case 'mk':
                return (whole % 10 == 1)
                    ? 0
                    : 1;

            case 'mt':
                return (count == 1)
                    ? 0
                    : (((count === 0) || ((whole % 100 > 1) && (whole % 100 < 11)))
                        ? 1
                        : (((whole % 100 > 10) && (whole % 100 < 20))
                            ? 2
                            : 3));

            case 'lv':
                return (count === 0)
                    ? 0
                    : (((whole % 10 == 1) && (whole % 100 != 11))
                        ? 1
                        : 2);

            case 'pl':
                return (count == 1)
                    ? 0
                    : (((whole % 10 >= 2) && (whole % 10 <= 4) && ((whole % 100 < 12) || (whole % 100 > 14)))
                        ? 1
                        : 2);

            case 'cy':
                return (count == 1)
                    ? 0
                    : ((count == 2)
                        ? 1
                        : (((count == 8) || (count == 11))
                            ? 2
                            : 3));

            case 'ro':
                return (count == 1)
                    ? 0
                    : (((count === 0) || ((whole % 100 > 0) && (whole % 100 < 20)))
                        ? 1
                        : 2);

            case 'ar':
                return (count === 0)
                    ? 0
                    : ((count == 1)
                        ? 1
                        : ((count == 2)
                            ? 2
                            : (((whole % 100 >= 3) && (whole % 100 <= 10))
                                ? 3
                                : (((whole % 100 >= 11) && (whole % 100 <= 99))
                                    ? 4
                                    : 5))));

            default:
                return 0;
        }
    };

    return Lang;

}));
