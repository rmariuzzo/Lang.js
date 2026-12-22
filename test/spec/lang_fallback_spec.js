var util = require('util');
var Lang = require('../../src/lang.js');
var messages = require('../fixture/messages');

describe('The lang\'s fallback locale feature', function() {
    'use strict';

    var lang;

    beforeEach(function() {
        lang = new Lang({messages: messages});
    });

    it('should have setFallback and getFallback methods', function() {
        expect(lang.setFallback).toBeDefined();
        expect(lang.getFallback).toBeDefined();
        expect(typeof lang.setFallback).toBe('function');
        expect(typeof lang.getFallback).toBe('function');
    });

    it('should set default fallback', function() {
        lang.setFallback('es');
        expect(lang.getFallback()).toBe('es');
    });

    it('should get the message using the fallback locale when the message does not exist in the defined locale', function() {
        var messages = {
            'en.greetings': {
                'hi': 'Hi',
                'hello': 'Hello'
            },
            'it.greetings': {
                'hi': 'Salve'
            }
        };
        lang = new Lang({
            messages: messages
        });
        lang.setLocale('it');
        expect(lang.get('greetings.hello')).toBe('greetings.hello');
        lang.setFallback('en');
        expect(lang.get('greetings.hello')).toBe(messages['en.greetings'].hello);
    });

    it('should not throw an error when the message is not defined and a fallback is set', function() {
        var messages = {
            'en.greetings': {
                'hi': 'Hi',
                'hello': 'Hello'
            }
        };
        lang = new Lang({
            messages: messages
        });
        lang.setLocale('it');
        lang.setFallback('en');
        expect(function() {
            lang.get('greetings.hello');
        }).not.toThrow();
    });

    it('should return an empty message from the fallback locale', function() {
        lang = new Lang({
            messages: { 'en.button': { tooltip: '', nested: { tooltip: '' } } },
            locale: 'es',
            fallback: 'en'
        });
        expect(lang.get('button.tooltip')).toBe('');
        expect(lang.get('button.nested.tooltip')).toBe('');
        expect(lang.has('button.tooltip')).toBe(true);
    });

    it('should prioritize dotted keys in the fallback locale', function() {
        lang = new Lang({
            messages: { 'en.book': { 'btn': 'Book Now', 'btn.finish': 'Finish Booking' } },
            locale: 'es',
            fallback: 'en'
        });
        expect(lang.get('book.btn')).toBe('Book Now');
        expect(lang.get('book.btn.finish')).toBe('Finish Booking');
    });

    it('should not throw when a parent key is null in the fallback locale', function() {
        lang = new Lang({
            messages: { 'en.button': { tooltip: null } },
            locale: 'es',
            fallback: 'en'
        });
        expect(lang.get('button.tooltip.text')).toBe('button.tooltip.text');
    });

    // JSON Translation string as keys
    it('should return the fallback if translation is not available', function() {
        lang = new Lang({
            messages: {
                'en': { 'Welcome': 'Welcome to the site.' },
                'es': { 'Hello': 'Hola' }
            }
        });
        lang.setLocale('es');
        lang.setFallback('en');

        expect(lang.get('Welcome', [], 'es')).toBe('Welcome to the site.');
    });

    it('should prefer any message of the locale over the fallback', function() {
        lang = new Lang({
            messages: {
                'en': { 'home.title': 'Home' },
                'es.home': { 'title': 'Inicio' }
            },
            locale: 'es',
            fallback: 'en'
        });
        expect(lang.get('home.title')).toBe('Inicio');
    });
});
