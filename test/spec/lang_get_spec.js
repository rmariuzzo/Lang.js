var util = require('util');
var Lang = require('../../src/lang.js');
var messages = require('../fixture/messages');

describe('The lang.get() method', function () {
    'use strict';

    var lang;

    beforeEach(function () {
        lang = new Lang({
            messages: messages
        });
    });

    it('should exists', function () {
        expect(lang.get).toBeDefined();
    });

    it('should be a function', function () {
        expect(typeof lang.get).toBe('function');
    });

    it('should return the passed key when not found', function () {
        expect(lang.get('foo.bar')).toBe('foo.bar');
        expect(lang.get(null)).toBe(null);
    });

    it('should return the expected message', function () {
        expect(lang.get('messages.home')).toBe('Home');
    });

    it('should return the expected nested message', function () {
        expect(lang.get('messages.family.father')).toBe('John');
        expect(lang.get('messages.family.children.son')).toBe('Jimmy');
    });

    it('should return the passed key when nested message does not point to a message', function () {
        expect(lang.get('messages.family.children')).toBe('messages.family.children');
        expect(lang.get('a.b.c.d.f.g.h.i.j.k')).toBe('a.b.c.d.f.g.h.i.j.k');
    });

    it('should return the expected message with replacements', function () {
        expect(lang.get('validation.accepted')).toBe('The :attribute must be accepted.');
        expect(lang.get('validation.accepted', {
            'attribute': 'foo'
        })).toBe('The foo must be accepted.');
    });

    it('should return the expected message with changed locale', function() {
        expect(lang.get('messages.home')).toBe('Home');
        expect(lang.get('messages.home', {}, 'es')).toBe('Inicio');
    });

    it('should capitalize the replacement key', function () {
        expect(lang.get('validation.accepted_first_cap', {
            'attribute': 'foo'
        })).toBe('The Foo must be accepted.');
        expect(lang.get('validation.accepted_all_caps', {
            'attribute': 'foo'
        })).toBe('The FOO must be accepted.');
    });

    it('should return the expected message from a nested directory', function() {
        expect(lang.get('forum/thread.viewAllThreads')).toBe('View all threads');
    });

    it('should return the expected message if the key has a dot', function() {
        expect(lang.get('messages.dot.in.key')).toBe('Dot In Key');
    });

    it('should prioritize the dot in key', function() {
        expect(lang.get('messages.with_parent.dot.in.key')).toBe('Dot In Key With a Parent Key');
    });

    it('should return the expected message if the key is nested and has a dot', function() {
        expect(lang.get('messages.dotInKey.dot.in.key')).toBe('Dot In Key Nested Simple');
        expect(lang.get('messages.dot.in.key2.nested.dot.in.key2.nested')).toBe('Dot In Key Nested Tricky');
    });

    it('should return an empty string', function() {
        expect(lang.get('messages.empty')).toBe('');
    });

    it('should return the expected message when keys has equal prefix', function() {
        expect(lang.get('unique.samePrefixKeys', {
            items: 5,
            itemsPapayas: 3,
            itemsMangoes: 2
        })).toBe('Your order contains 5 items with 3 papayas and 2 mangoes');
    });

    it('should call the missing key handler and return the passed key when not found', function () {
        var calls = [];
        lang.setFallback('es');
        lang.handleMissingKeysUsing(function () {
            calls.push(Array.prototype.slice.call(arguments));
        });
        expect(lang.get('foo.bar')).toBe('foo.bar');
        expect(lang.get('foo.bar', { a: 'b' }, 'fr')).toBe('foo.bar');
        expect(calls).toEqual([
            ['foo.bar', {}, 'en', 'es'],
            ['foo.bar', { a: 'b' }, 'fr', 'es']
        ]);
    });

    it('should return the string returned by the missing key handler', function () {
        lang = new Lang({
            messages: messages,
            missingKeyHandler: function (key) { return 'Missing: ' + key; }
        });
        expect(lang.get('foo.bar')).toBe('Missing: foo.bar');
        expect(lang.choice('foo.bar', 2)).toBe('Missing: foo.bar');
    });

    it('should call the missing key handler only once per missing message', function () {
        var calls = 0;
        lang.handleMissingKeysUsing(function (key) {
            calls++;
            lang.get('also.missing');
        });
        lang.get('messages.home');
        lang.has('foo.bar');
        expect(calls).toBe(0);
        lang.get('foo.bar');
        lang.choice('foo.bar', 1);
        expect(calls).toBe(2);
    });

    it('should keep working after the missing key handler throws', function () {
        lang.handleMissingKeysUsing(function (key) { throw new Error(key); });
        expect(function () { lang.get('foo.bar'); }).toThrowError('foo.bar');
        expect(function () { lang.get('foo.bar'); }).toThrowError('foo.bar');
        lang.handleMissingKeysUsing(null);
        expect(lang.get('foo.bar')).toBe('foo.bar');
    });

    // JSON Translation string as key
    it('should return the spanish translation when a key exists', function() {
        expect(lang.get('Hello', [], 'es')).toBe('Hola');
    });

    it('should return the spanish translation when a key exists and key contains a period (.)', function() {
        expect(lang.get('Payment received. Thanks!', [], 'es')).toBe('Pago recibido. Gracias!');
    });

    it('should return the key when a translation string is not found', function() {
        expect(lang.get('Goodbye', [], 'es')).toBe('Goodbye');
        expect(lang.get('toString', [], 'es')).toBe('toString');
    });

    it('should pass the replacements of choice() to the missing key handler', function () {
        var received;
        lang.handleMissingKeysUsing(function (key, replacements) {
            received = replacements;
        });
        lang.choice('foo.bar', 2, { name: 'Ana' });
        expect(received).toEqual({ name: 'Ana', count: 2 });
    });

    it('should support indexes in brackets', function () {
        lang = new Lang({ messages: { 'en.faq': { questions: ['Who?', { title: 'Why?' }] } } });
        expect(lang.get('faq.questions[0]')).toBe('Who?');
        expect(lang.get('faq.questions[1].title')).toBe('Why?');
    });
});
