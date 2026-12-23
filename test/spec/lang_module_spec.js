var fs = require('fs');
var path = require('path');
var vm = require('vm');

describe('The module formats', function() {
    'use strict';

    var source = fs.readFileSync(path.join(__dirname, '../../src/lang.js'), 'utf8');

    function translate(Lang) {
        return new Lang({ messages: { 'en.test': { home: 'Home' } } }).get('test.home');
    }

    it('should define a global in browsers', function() {
        var browser = {};
        vm.runInNewContext(source, browser);
        expect(translate(browser.Lang)).toBe('Home');
    });

    it('should support AMD', function() {
        var amd = {
            define: function(dependencies, factory) {
                amd.dependencies = dependencies;
                amd.result = factory();
            }
        };
        amd.define.amd = {};
        vm.runInNewContext(source, amd);
        expect(amd.dependencies.length).toBe(0);
        expect(translate(amd.result)).toBe('Home');
        expect(amd.Lang).toBeUndefined();
    });

    it('should support CommonJS', function() {
        expect(translate(require('../../src/lang.js'))).toBe('Home');
    });
});
