var assert = require('assert');
var fs = require('fs');
var path = require('path');
var test = require('node:test');
var vm = require('vm');

var controller = path.join(__dirname, '../controllers/challenges/search.js');

function loadSearch(query) {
  var controllerModule = {exports: {}};
  vm.runInNewContext(fs.readFileSync(controller, 'utf8'), {
    module: controllerModule,
    require: function(name) {
      if (name === '../../db/pool') return {query: query};
      throw new Error('Unexpected dependency: ' + name);
    }
  }, controller);
  return controllerModule.exports;
}

function response() {
  return {
    statusCode: 200,
    status: function(code) {
      this.statusCode = code;
      return this;
    },
    json: function(body) {
      this.body = body;
    }
  };
}

test('search sends text as a query parameter', function() {
  var sentence = "Alice's challenge";
  var rows = [{id: 1}];
  var res = response();
  var search = loadSearch(function(text, values, complete) {
    assert.ok(text.indexOf('plainto_tsquery($1::text)') !== -1);
    assert.strictEqual(text.indexOf(sentence), -1);
    assert.strictEqual(values.length, 1);
    assert.strictEqual(values[0], sentence);
    complete(null, {rows: rows});
  });
  search({body: {sentenceToSearch: sentence}}, res);
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(res.body, rows);
});

test('empty search returns no rows without using a connection', function() {
  var res = response();
  var search = loadSearch(function() { throw new Error('Unexpected database request'); });
  search({body: {sentenceToSearch: '  '}}, res);
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(res.body.length, 0);
});

test('connection and query failures use a generic response', function() {
  ['fixture connection failure', 'fixture database failure'].forEach(function(message) {
    var res = response();
    var search = loadSearch(function(text, values, complete) {
      complete(new Error(message));
    });
    search({body: {sentenceToSearch: 'fixture'}}, res);
    assert.strictEqual(res.statusCode, 503);
    assert.strictEqual(res.body.error, 'Search unavailable');
  });
});
