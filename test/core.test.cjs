const test = require('node:test');
const suite = require('./suite.cjs');

suite(test, require('../src'), require('posthtml-parser').default);
