var Lang = require('../../src/lang.js');

describe('The returnArrays option', function() {
    'use strict';

    var messages = {
        'en.faq': {
            title: 'FAQ',
            questions: [{ q: 'Who is :name?', a: 'A friend' }, { q: 'Why?', a: 'Because' }],
            'dotted.list': ['x', 'y'],
            sizes: { s: 'Small', l: 'Large' },
            empty: []
        },
        'es.faq': { title: 'Preguntas' }
    };

    function create(options) {
        return new Lang(Object.assign({ messages: messages, locale: 'en', returnArrays: true }, options));
    }

    it('should return the key by default', function() {
        var lang = create({ returnArrays: undefined });
        expect(lang.get('faq.questions')).toBe('faq.questions');
        expect(lang.get('faq.sizes')).toBe('faq.sizes');
        expect(lang.has('faq.questions')).toBe(false);
    });

    it('should return arrays and objects', function() {
        var lang = create();
        expect(lang.get('faq.questions')).toEqual(messages['en.faq'].questions);
        expect(lang.get('faq.sizes')).toEqual({ s: 'Small', l: 'Large' });
        expect(lang.get('faq.dotted.list')).toEqual(['x', 'y']);
        expect(lang.get('faq.empty')).toEqual([]);
        expect(lang.get('faq')).toEqual(messages['en.faq']);
        expect(lang.has('faq.questions')).toBe(true);
    });

    it('should still return strings', function() {
        var lang = create();
        expect(lang.get('faq.title')).toBe('FAQ');
        expect(lang.get('faq.questions.1.a')).toBe('Because');
    });

    it('should return the key when not found', function() {
        var lang = create();
        expect(lang.get('faq.missing')).toBe('faq.missing');
        expect(lang.get('faq.sizes.missing')).toBe('faq.sizes.missing');
        expect(lang.get('missing')).toBe('missing');
        expect(lang.has('faq.missing')).toBe(false);
    });

    it('should apply replacements without changing the messages source', function() {
        var lang = create();
        var questions = lang.get('faq.questions', { name: 'Ana' });
        expect(questions[0].q).toBe('Who is Ana?');
        questions.push('changed');
        lang.get('faq.sizes').s = 'changed';
        expect(messages['en.faq'].questions.length).toBe(2);
        expect(messages['en.faq'].questions[0].q).toBe('Who is :name?');
        expect(messages['en.faq'].sizes.s).toBe('Small');
    });

    it('should use the fallback locale', function() {
        var lang = create({ locale: 'es', fallback: 'en' });
        expect(lang.get('faq.sizes')).toEqual({ s: 'Small', l: 'Large' });
        expect(lang.get('faq.title')).toBe('Preguntas');
    });

    it('should not throw when using choice()', function() {
        expect(create().choice('faq.dotted.list', 1)).toEqual(['x', 'y']);
    });

    it('should work with __()', function() {
        var lang = create();
        expect(lang.__('faq.questions', { name: 'Ana' })[0].q).toBe('Who is Ana?');
        expect(lang.__('faq.title')).toBe('FAQ');
        expect(lang.__('Hello :name', { name: 'Ana' })).toBe('Hello Ana');
        expect(create({ returnArrays: false }).__('faq.questions')).toBe('faq.questions');
    });

    it('should keep values that are not strings', function() {
        var lang = new Lang({
            messages: { 'en.test': { list: [1, null, true, 'text'] } },
            returnArrays: true
        });
        expect(lang.get('test.list')).toEqual([1, null, true, 'text']);
    });
});
