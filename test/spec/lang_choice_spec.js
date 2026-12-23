var util = require('util');
var Lang = require('../../src/lang.js');
var messages = require('../fixture/messages');

describe('The lang.choice() method', function () {
    'use strict';

    var lang;

    beforeEach(function () {
        lang = new Lang({
            messages: messages
        });
    });

    it('should exists', function () {
        expect(lang.choice).toBeDefined();
    });

    it('should be a function', function () {
        expect(typeof lang.choice).toBe('function');
    });

    it('should return the passed key when not found', function () {
        expect(lang.choice('foo.bar', 1)).toBe('foo.bar');
        expect(lang.choice(null, 1)).toBe(null);
    });

    it('should return the expected message', function () {
        expect(lang.choice('messages.plural', 1)).toBe('one apple');
        expect(lang.choice('messages.plural', 10)).toBe('a million apples');
    });

    it('should return the expected message with different count', function () {
        lang.setMessages({
            'en.plural': {
                'year': ':count year|:count years'
            }
        });
        expect(lang.choice('plural.year', 1)).toBe('1 year');
        expect(lang.choice('plural.year', 2)).toBe('2 years');
        expect(lang.choice('plural.year', 5)).toBe('5 years');

        lang.setMessages({
            'ru.plural': {
                'year': ':count год|:count года|:count лет'
            }
        });
        lang.setLocale('ru');
        expect(lang.choice('plural.year', 1)).toBe('1 год');
        expect(lang.choice('plural.year', 2)).toBe('2 года');
        expect(lang.choice('plural.year', 5)).toBe('5 лет');
    });

    it('should return the expected message using math intervals', function() {
        lang.setMessages({
            'en.test': {
                'set': '{0} a|{1} :count b|[2,Inf] :count c',
                'range': '[0,10] a| [11,20] b|[21,30] c',
                'infinity': '[-Inf,-1] :count Negative|[0,+Inf] :count Positive',
                'infinityStar': '[*,-1] :count Negative|[0,*] :count Positive',
            }
        });
        expect(lang.choice('test.set', 0)).toBe('a');
        expect(lang.choice('test.set', 1)).toBe('1 b');
        expect(lang.choice('test.set', 2)).toBe('2 c');
        expect(lang.choice('test.range', 0)).toBe('a');
        expect(lang.choice('test.range', 15)).toBe('b');
        expect(lang.choice('test.range', 30)).toBe('c');
        expect(lang.choice('test.infinity', -Infinity)).toBe('-Infinity Negative');
        expect(lang.choice('test.infinity', -5)).toBe('-5 Negative');
        expect(lang.choice('test.infinity', 5)).toBe('5 Positive');
        expect(lang.choice('test.infinity', Infinity)).toBe('Infinity Positive');
        expect(lang.choice('test.infinityStar', -Infinity)).toBe('-Infinity Negative');
        expect(lang.choice('test.infinityStar', -5)).toBe('-5 Negative');
        expect(lang.choice('test.infinityStar', 5)).toBe('5 Positive');
        expect(lang.choice('test.infinityStar', Infinity)).toBe('Infinity Positive');
    });

    it('should return the expected message with replacements', function () {
        expect(lang.choice('validation.accepted', 1)).toBe('The :attribute must be accepted.');
        expect(lang.choice('validation.accepted', 1, {
            'attribute': 'foo'
        })).toBe('The foo must be accepted.');
    });

    it('should return the expected message with changed locale', function() {
        expect(lang.choice('messages.home', 1)).toBe('Home');
        expect(lang.choice('messages.home', 1, {}, 'es')).toBe('Inicio');
    });

    it('should return the expected message using the fallback language', function() {
        lang.setMessages({
            'en.test': {
                'box': ':count box|:count boxes'
            }
        });
        lang.setFallback('en');
        lang.setLocale('pl');
        expect(lang.choice('test.box', 1)).toBe('1 box');
        expect(lang.choice('test.box', 2)).toBe('2 boxes');
        expect(lang.choice('test.box', 10)).toBe('10 boxes');
    });

    it('should return the first form when the expected one is missing', function () {
        lang = new Lang({ messages: { 'ru.home': { apples: 'one|many' } }, locale: 'ru' });
        expect(lang.choice('home.apples', 5)).toBe('one');
    });

    it('should choose the plural form before applying replacements', function () {
        lang = new Lang({
            messages: {
                'en.home': {
                    greeting: '{0} Hello :name|[1,*] Hello :name, you have :count unread messages',
                    items: ':name has one item|:name has :count items'
                }
            }
        });
        expect(lang.choice('home.greeting', 0, { name: 'Alex | Moi' })).toBe('Hello Alex | Moi');
        expect(lang.choice('home.greeting', 3, { name: 'Alex | Moi' })).toBe('Hello Alex | Moi, you have 3 unread messages');
        expect(lang.choice('home.items', 2, { name: 'a|b' })).toBe('a|b has 2 items');
    });

    it('should not apply replacements to a key that is not found', function () {
        expect(lang.choice('foo.:count', 1)).toBe('foo.:count');
    });

    it('should use the plural rules of the language for regional locales', function () {
        ['en_us', 'en_US', 'en-US', 'pt_BR'].forEach(function (locale) {
            var messages = {};
            messages[locale + '.home'] = { apples: 'one|many' };
            lang = new Lang({ messages: messages, locale: locale });
            expect(lang.choice('home.apples', 1)).toBe('one');
            expect(lang.choice('home.apples', 2)).toBe('many');
        });
    });

    it('should use the fallback when the locale is not defined', function () {
        lang.setFallback('en');
        lang.setLocale(undefined);
        expect(lang.choice('messages.plural', 10)).toBe('a million apples');
    });

    it('should capitalize numeric replacements', function () {
        lang = new Lang({ messages: { 'en.home': { items: ':Count item|:COUNT items' } } });
        expect(lang.choice('home.items', 1)).toBe('1 item');
        expect(lang.choice('home.items', 2)).toBe('2 items');
    });

    it('should support translation strings as keys', function () {
        lang = new Lang({
            messages: { 'es': { ':count apples': 'una manzana|:count manzanas' } },
            locale: 'es'
        });
        expect(lang.choice(':count apples', 1)).toBe('una manzana');
        expect(lang.choice(':count apples', 3)).toBe('3 manzanas');
        lang.setLocale('fr');
        lang.setFallback('es');
        expect(lang.choice(':count apples', 3)).toBe('3 manzanas');
    });

    it('should keep the spaces of a message without plural forms', function () {
        lang = new Lang({ messages: { 'en.test': { single: ' one ', plural: ' one | many ' } } });
        expect(lang.choice('test.single', 1)).toBe(' one ');
        expect(lang.choice('test.plural', 1)).toBe('one');
        expect(lang.choice('test.plural', 2)).toBe('many');
    });

    it('should not throw without messages', function () {
        expect(new Lang().choice('one|many', 1)).toBe('one');
    });

    it('should support exclusive and infinite ranges', function () {
        lang = new Lang({
            messages: {
                'en.test': {
                    exclusive: '[0,1] low|]1,4[ middle|[4,Inf[ high',
                    infinite: ']-Inf,0[ negative|[0,0] zero|]0,+Inf] positive',
                    bounds: ']1,4[ inside|[0,9] outside',
                    any: '[*,5] up to five|]5,*] more',
                    set: '{1,3} one or three|{ 12 } twelve|[13,*] many'
                }
            }
        });
        function choose(key, counts) {
            return counts.map(function (count) { return lang.choice('test.' + key, count); });
        }
        expect(choose('exclusive', [0, 1, 2, 3, 4, 50])).toEqual(['low', 'low', 'middle', 'middle', 'high', 'high']);
        expect(choose('infinite', [-5, -1, 0, 1, 100])).toEqual(['negative', 'negative', 'zero', 'positive', 'positive']);
        expect(choose('bounds', [1, 2, 3, 4])).toEqual(['outside', 'inside', 'inside', 'outside']);
        expect(choose('any', [-5, 5, 6])).toEqual(['up to five', 'up to five', 'more']);
        expect(choose('set', [1, 3, 13])).toEqual(['one or three', 'one or three', 'many']);
    });

    it('should read ranges only at the start of each form', function () {
        lang = new Lang({
            messages: {
                'en.test': {
                    spaces: '[1, 5] some|[6, *] many',
                    joined: '{0}None|{1}One',
                    inside: 'Take {1} pill|Take :count pills',
                    mixed: 'one|{2} two|many'
                }
            }
        });
        expect(lang.choice('test.spaces', 2)).toBe('some');
        expect(lang.choice('test.spaces', 7)).toBe('many');
        expect(lang.choice('test.joined', 0)).toBe('None');
        expect(lang.choice('test.joined', 1)).toBe('One');
        expect(lang.choice('test.inside', 1)).toBe('Take {1} pill');
        expect(lang.choice('test.inside', 2)).toBe('Take 2 pills');
        expect(lang.choice('test.mixed', 1)).toBe('one');
        expect(lang.choice('test.mixed', 2)).toBe('two');
        expect(lang.choice('test.mixed', 3)).toBe('two');
    });
});
