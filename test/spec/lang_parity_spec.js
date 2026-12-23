var Lang = require('../../src/lang.js');

describe('The parity with Laravel', function() {
    function create(messages, options) {
        return new Lang(Object.assign({ messages: messages, locale: 'en' }, options));
    }

    it('should use the locale given to trans()', function() {
        var lang = create({ 'en.m': { hi: 'Hi :name' }, 'es.m': { hi: 'Hola :name' } });

        expect(lang.trans('m.hi', { name: 'Ana' }, 'es')).toBe('Hola Ana');
        expect(lang.trans('m.hi', { name: 'Ana' })).toBe('Hi Ana');
    });

    describe('in choice()', function() {
        var messages = { 'en.m': { apples: 'one apple|:count apples', tax: '[0,1.5] low|]1.5,3] mid|{3.5} exact|[4,*] high' } };

        it('should count the items of an array', function() {
            var lang = create(messages);

            expect(lang.choice('m.apples', ['a'])).toBe('one apple');
            expect(lang.choice('m.apples', ['a', 'b', 'c'])).toBe('3 apples');
            expect(lang.transChoice('m.apples', [])).toBe('0 apples');
        });

        it('should keep a custom count', function() {
            var lang = create(messages);

            expect(lang.choice('m.apples', 1500, { count: '1,500' })).toBe('1,500 apples');
            expect(lang.choice('m.apples', 2, { count: null })).toBe('2 apples');
        });

        it('should not change the given replacements', function() {
            var lang = create(messages);
            var replacements = { name: 'Ana' };

            expect(lang.choice('m.apples', 2, replacements)).toBe('2 apples');
            expect(replacements).toEqual({ name: 'Ana' });
            expect(lang.choice('m.apples', 3, Object.freeze({}))).toBe('3 apples');
            expect(lang.choice('m.apples', 3, null)).toBe('3 apples');
        });

        it('should support decimals in ranges', function() {
            var lang = create(messages);
            var choose = function(count) { return lang.choice('m.tax', count); };

            expect([0, 1.2, 1.5].map(choose)).toEqual(['low', 'low', 'low']);
            expect([1.51, 3].map(choose)).toEqual(['mid', 'mid']);
            expect(choose(3.5)).toBe('exact');
            expect(choose(4)).toBe('high');
        });

        it('should use the plural rules of the locale where the message was found', function() {
            var lang = create({
                'ru.m': { other: 'x' },
                'en.m': { apples: 'one apple|:count apples' }
            }, { locale: 'ru', fallback: 'en' });

            // 21 uses the first form in Russian
            expect(lang.choice('m.apples', 21)).toBe('21 apples');
            expect(lang.choice('m.apples', 21, {}, 'ru')).toBe('21 apples');
        });
    });

    it('should ignore the sign to choose the plural form', function() {
        var lang = create({});

        expect(lang._getPluralForm(-1, 'en')).toBe(0);
        expect(lang._getPluralForm(-2, 'en')).toBe(1);
        expect(lang._getPluralForm(-2, 'ru')).toBe(1);
        expect(lang._getPluralForm(-2, 'ar')).toBe(2);
    });

    it('should use the whole part of decimals to choose the plural form', function() {
        var lang = create({});

        expect(lang._getPluralForm(1.5, 'en')).toBe(1);
        expect(lang._getPluralForm(1.5, 'ru')).toBe(0);
        expect(lang._getPluralForm(2.5, 'ru')).toBe(1);
        expect(lang._getPluralForm(0.5, 'ro')).toBe(2);
    });

    it('should replace null and undefined with an empty text', function() {
        var lang = create({ 'en.m': { hi: 'Hi :name:NAME!' } });

        expect(lang.get('m.hi', { name: null })).toBe('Hi !');
        expect(lang.get('m.hi', { name: undefined })).toBe('Hi !');
        expect(lang.get('m.hi', { name: 0 })).toBe('Hi 00!');
    });
});
