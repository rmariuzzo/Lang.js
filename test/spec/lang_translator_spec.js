var Lang = require('../../src/lang.js');

describe('The methods from the Laravel Translator', function() {
    var lang, messages;

    beforeEach(function() {
        messages = {
            'en.m': {
                home: 'Home', only: 'Only :name', list: ['a :name', 'b'], tree: { x: 'X', y: { z: 'Z' } },
                'dotted.key': 'Dotted', plain: 'Plain'
            },
            'es.m': { home: 'Inicio' },
            'fr.m': { french: 'Oui' },
            'fr.strings': { 'Log in': 'Connexion' }
        };
        lang = new Lang({ messages: messages, locale: 'es', fallback: 'en' });
    });

    describe('fallback argument', function() {
        it('should only use the given locale when it is false', function() {
            expect(lang.has('m.only')).toBe(true);
            expect(lang.has('m.only', 'es', true)).toBe(true);
            expect(lang.has('m.only', undefined, false)).toBe(false);
            expect(lang.has('m.home', 'es', false)).toBe(true);
            expect(lang.get('m.only', { name: 'Ana' }, 'es')).toBe('Only Ana');
            expect(lang.get('m.only', { name: 'Ana' }, 'es', false)).toBe('m.only');
        });

        it('should ignore any other value', function() {
            expect(lang.has('m.only', 'es', 0)).toBe(true);
            expect(lang.get('m.plain', {}, 'es', null)).toBe('Plain');
        });

        it('should be false in hasForLocale()', function() {
            expect(lang.hasForLocale('m.only')).toBe(false);
            expect(lang.hasForLocale('m.only', 'en')).toBe(true);
        });
    });

    describe('string() and array()', function() {
        it('should return values of their type', function() {
            expect(lang.string('m.only', { name: 'Ana' })).toBe('Only Ana');
            expect(lang.array('m.list', { name: 'Ana' })).toEqual(['a Ana', 'b']);
            expect(lang.array('m.tree')).toEqual({ x: 'X', y: { z: 'Z' } });
        });

        it('should throw with other types', function() {
            expect(function() { lang.string('m.list'); }).toThrowError(TypeError, /\[m\.list\] must be a string/);
            expect(function() { lang.array('m.home'); }).toThrowError(TypeError, /\[m\.home\] must be an array/);
            expect(function() { lang.array('m.missing'); }).toThrowError(TypeError);
            expect(function() { lang.array('m.list', {}, 'es', false); }).toThrowError(TypeError);
        });

        it('should return a copy, and the key of missing strings', function() {
            lang.array('m.list').push('c');

            expect(messages['en.m'].list.length).toBe(2);
            expect(lang.string('m.missing')).toBe('m.missing');
            expect(lang.get('m.list')).toBe('m.list');
        });

        it('should call the missing key handler once', function() {
            var handler = jasmine.createSpy().and.returnValue('missing');
            lang.handleMissingKeysUsing(handler);

            expect(lang.string('m.missing')).toBe('missing');
            expect(function() { lang.array('m.missing'); }).toThrowError(TypeError);
            expect(handler).toHaveBeenCalledTimes(2);
        });
    });

    describe('addLines()', function() {
        it('should add and replace messages without changing the given ones', function() {
            var before = JSON.stringify(messages);
            lang.addLines({ 'm.home': 'Portada', 'm.menu.file.open': 'Abrir', 'new.a': 'A' }, 'es');
            lang.addLines({ 'm.tree.y.w': 'W', 'm.plain.now': 'nested' }, 'en');

            expect(lang.get('m.home')).toBe('Portada');
            expect(lang.array('m.menu')).toEqual({ file: { open: 'Abrir' } });
            expect(lang.get('new.a')).toBe('A');
            expect(lang.array('m.tree')).toEqual({ x: 'X', y: { z: 'Z', w: 'W' } });
            expect(lang.get('m.plain.now')).toBe('nested');
            expect(JSON.stringify(messages)).toBe(before);
        });

        it('should keep working with dotted keys', function() {
            lang.addLines({ 'm.dotted.key': 'New', 'm.dotted.other': 'Other' }, 'en');

            expect(lang.get('m.dotted.key')).toBe('New');
            expect(lang.get('m.dotted.other')).toBe('Other');
        });

        it('should support namespaces, directories and translation strings', function() {
            lang.addLines({ 'messages.a': 'A' }, 'es', 'acme');
            lang.addLines({ 'forum/thread.reply': 'Responder', '*.Log in. Now': 'Entrar' }, 'es');

            expect(lang.get('acme::messages.a')).toBe('A');
            expect(lang.get('forum/thread.reply')).toBe('Responder');
            expect(lang.__('Log in. Now')).toBe('Entrar');
        });

        it('should work without messages, and reject invalid keys', function() {
            var empty = new Lang({ locale: 'en' });
            empty.addLines({ 'a.b': 'c' }, 'en');

            expect(empty.get('a.b')).toBe('c');
            expect(function() { empty.addLines({ a: 'b' }, 'en'); }).toThrowError(/Invalid key/);
        });

        it('should not change the prototype of objects', function() {
            lang.addLines(JSON.parse('{"m.__proto__.polluted": "yes", "__proto__.polluted": "yes"}'), 'en');

            expect({}.polluted).toBeUndefined();
        });
    });

    it('should use the locales chosen by determineLocalesUsing()', function() {
        var callback = jasmine.createSpy().and.callFake(function(locales) { return ['fr'].concat(locales); });
        lang.determineLocalesUsing(callback);

        expect(lang.get('m.french')).toBe('Oui');
        expect(lang.get('m.home')).toBe('Inicio');
        expect(lang.get('m.plain')).toBe('Plain');
        expect(lang.__('Log in')).toBe('Connexion');
        expect(callback.calls.first().args).toEqual([['es', 'en']]);
        expect(lang.hasForLocale('m.french')).toBe(false);

        lang.determineLocalesUsing(null);
        expect(lang.has('m.french')).toBe(false);
    });

    describe('replacements', function() {
        beforeEach(function() {
            lang.setMessages({ 'es.m': {
                on: 'On :date', tag: '<b>Hi :name</b>, see <link>this</link> or <link>that</link>', times: ':a|:count :a'
            } });
        });

        it('should format objects with stringable()', function() {
            lang.stringable(Date, function() { return 'old'; });
            lang.stringable(Date, function(date) { return String(date.getTime()); });

            expect(lang.get('m.on', { date: new Date(5) })).toBe('On 5');
            expect(lang.get('m.on', { date: { toString: function() { return 'custom'; } } })).toBe('On custom');
            expect(lang.choice('m.times', 2, { a: new Date(7) })).toBe('2 7');
        });

        it('should apply functions to tags', function() {
            var wrap = function(text) { return '[' + text + ']'; };

            expect(lang.get('m.tag', { b: wrap, link: wrap, name: 'Ana' })).toBe('[Hi Ana], see [this] or [that]');
            expect(lang.get('m.tag', { name: 'Ana' })).toBe('<b>Hi Ana</b>, see <link>this</link> or <link>that</link>');
        });
    });

    it('should return the instance from handleMissingKeysUsing()', function() {
        expect(lang.handleMissingKeysUsing(null)).toBe(lang);
    });
});
