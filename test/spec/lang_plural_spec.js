var Lang = require('../../src/lang.js');

// The expected forms come from Laravel, see Illuminate\Translation\MessageSelector::getPluralIndex().
describe('The plural rules', function() {
    'use strict';

    var counts = [
        0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 18, 19, 20, 21, 22, 24, 25,
        99, 100, 101, 102, 103, 104, 105, 110, 111, 112, 114, 115, 119, 120, 121, 122, 124, 125,
        199, 200, 201, 202, 203, 210, 211, 212, 213, 214, 220, 221, 222, 1000
    ];

    // Each digit is the form to use for the count at the same position.
    var rules = [
        {
            locales: [
                'az', 'bo', 'dz', 'id', 'ja', 'jv', 'ka', 'km', 'kn', 'ko', 'ms', 'th', 'tr', 'vi',
                'zh'
            ],
            forms: '000000000000000000000000000000000000000000000000000000'
        },
        {
            locales: [
                'af', 'bn', 'bg', 'ca', 'da', 'de', 'el', 'en', 'eo', 'es', 'et', 'eu', 'fa', 'fi',
                'fo', 'fur', 'fy', 'gl', 'gu', 'ha', 'he', 'hu', 'is', 'it', 'ku', 'lb', 'ml',
                'mn', 'mr', 'nah', 'nb', 'ne', 'nl', 'nn', 'no', 'om', 'or', 'pa', 'pap', 'ps',
                'pt', 'so', 'sq', 'sv', 'sw', 'ta', 'te', 'tk', 'ur', 'zu'
            ],
            forms: '101111111111111111111111111111111111111111111111111111'
        },
        {
            locales: [
                'am', 'bh', 'fil', 'fr', 'gun', 'hi', 'hy', 'ln', 'mg', 'nso', 'ti', 'wa', 'xbr'
            ],
            forms: '001111111111111111111111111111111111111111111111111111'
        },
        {
            locales: [
                'be', 'bs', 'hr', 'ru', 'sr', 'uk'
            ],
            forms: '201112222222222222011222011122222222011222011222222012'
        },
        {
            locales: [
                'cs', 'sk'
            ],
            forms: '201112222222222222222222222222222222222222222222222222'
        },
        {
            locales: [
                'ga'
            ],
            forms: '201222222222222222222222222222222222222222222222222222'
        },
        {
            locales: [
                'lt'
            ],
            forms: '201111111222222222011112011112222222011112011222222012'
        },
        {
            locales: [
                'sl'
            ],
            forms: '301223333333333333333333012233333333333333012333333333'
        },
        {
            locales: [
                'mk'
            ],
            forms: '101111111101111111011111011111011111011111011101111011'
        },
        {
            locales: [
                'mt'
            ],
            forms: '101111111122222223333333311111222223333333311122223333'
        },
        {
            locales: [
                'lv'
            ],
            forms: '012222222222222222122222122222222222122222122222222122'
        },
        {
            locales: [
                'pl'
            ],
            forms: '201112222222222222211222211122222222211222211222222212'
        },
        {
            locales: [
                'cy'
            ],
            forms: '301333323323333333333333333333333333333333333333333333'
        },
        {
            locales: [
                'ro'
            ],
            forms: '101111111111111112222222111111111112222222111111112222'
        },
        {
            locales: [
                'ar'
            ],
            forms: '012333333344444444444445553333444444444445553344444445'
        }
    ];

    function getForms(locale) {
        var messages = {};
        messages[locale + '.test'] = { plural: '0|1|2|3|4|5' };
        var lang = new Lang({ messages: messages, locale: locale });

        return counts.map(function(count) {
            return lang.choice('test.plural', count);
        }).join('');
    }

    rules.forEach(function(rule) {
        rule.locales.forEach(function(locale) {
            it('should be the same as in Laravel for: ' + locale, function() {
                expect(getForms(locale)).toBe(rule.forms);
                expect(getForms(locale + '_XX')).toBe(rule.forms);
            });
        });
    });

    it('should use the first form for unknown locales', function() {
        expect(getForms('xx')).toBe(new Array(counts.length + 1).join('0'));
    });
});
