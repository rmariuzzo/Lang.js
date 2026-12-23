var Lang = require('../../src/lang.js');

describe('The lang.__() method', function() {
    'use strict';

    var lang;

    beforeEach(function() {
        lang = new Lang({
            messages: {
                'en.home': { title: 'Home', footer: 'Footer' },
                'pl.home': { title: 'Strona' },
                'pl.strings': {
                    'Welcome': 'Witaj',
                    'Hello :name': 'Cześć :name',
                    'Payment received. Thanks!': 'Dziękujemy!'
                }
            },
            locale: 'pl',
            fallback: 'en'
        });
    });

    it('should return messages from JSON files', function() {
        expect(lang.__('Welcome')).toBe('Witaj');
        expect(lang.__('Payment received. Thanks!')).toBe('Dziękujemy!');
        expect(lang.__('Hello :name', { name: 'Ana' })).toBe('Cześć Ana');
    });

    it('should return messages from the other files', function() {
        expect(lang.__('home.title')).toBe('Strona');
        expect(lang.__('home.footer')).toBe('Footer');
        expect(lang.__('home.title', {}, 'en')).toBe('Home');
    });

    it('should return the key with replacements when not found', function() {
        lang.setLocale('en');
        expect(lang.__('Welcome')).toBe('Welcome');
        expect(lang.__('Hello :name', { name: 'Ana' })).toBe('Hello Ana');
        expect(lang.__(null)).toBe(null);
    });

    it('should not match only a part of the key', function() {
        expect(lang.__('Welcome. Enjoy!')).toBe('Welcome. Enjoy!');
    });

    it('should use JSON messages from the fallback locale', function() {
        lang.setLocale('en');
        lang.setFallback('pl');
        expect(lang.__('Welcome')).toBe('Witaj');
        expect(lang.__('home.title')).toBe('Home');
    });

    it('should not throw without messages', function() {
        expect(new Lang().__('Welcome')).toBe('Welcome');
    });

    it('should not change how get() works', function() {
        expect(lang.get('Welcome')).toBe('Welcome');
        expect(lang.get('strings.Welcome')).toBe('Witaj');
    });

    it('should call the missing key handler once with the replacements', function() {
        var calls = [];
        lang.handleMissingKeysUsing(function(key, replacements, locale, fallback) {
            calls.push([key, replacements, locale, fallback]);
            return 'Missing :name';
        });
        lang.__('Welcome');
        lang.__('home.title');
        expect(calls).toEqual([]);
        expect(lang.__('Bye :name', { name: 'Ana' })).toBe('Missing Ana');
        expect(calls).toEqual([['Bye :name', { name: 'Ana' }, 'pl', 'en']]);
    });

    it('should prefer a message of the locale over a JSON message of the fallback', function() {
        lang = new Lang({
            messages: {
                'pl.home': { title: 'Strona' },
                'en.strings': { 'home.title': 'Home from JSON' }
            },
            locale: 'pl',
            fallback: 'en'
        });
        expect(lang.__('home.title')).toBe('Strona');
    });
});
