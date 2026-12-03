var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var controller = path.join(__dirname, '../controllers/challenges/search.js');

function loadSearch(connection) {
  var controllerModule = {exports: {}};
  vm.runInNewContext(fs.readFileSync(controller, 'utf8'), {
    module: controllerModule,
    require: function(name) {
      if (name === 'pg') return {connect: connection};
      if (name === '../../config') return {PG: {PG_URL: 'local fixture'}};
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

exports['search sends text as a query parameter and releases the connection'] = function() {
  var sentence = "Alice's challenge";
  var released = 0;
  var rows = [{id: 1}];
  var res = response();
  var search = loadSearch(function(url, callback) {
    assert.strictEqual(url, 'local fixture');
    callback(null, {
      query: function(text, values, complete) {
        assert.ok(text.indexOf('plainto_tsquery($1::text)') !== -1);
        assert.strictEqual(text.indexOf(sentence), -1);
        assert.strictEqual(values.length, 1);
        assert.strictEqual(values[0], sentence);
        complete(null, {rows: rows});
      }
    }, function() { released++; });
  });
  search({body: {sentenceToSearch: sentence}}, res);
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(res.body, rows);
  assert.strictEqual(released, 1);
};

exports['empty search returns no rows without using a connection'] = function() {
  var res = response();
  var search = loadSearch(function() { throw new Error('Unexpected database request'); });
  search({body: {sentenceToSearch: '  '}}, res);
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(res.body.length, 0);
};

exports['connection and query failures use a generic response'] = function() {
  var queryReleased = 0;
  var failures = [
    function(url, callback) {
      callback(new Error('fixture connection failure'));
    },
    function(url, callback) {
      callback(null, {
        query: function(text, values, complete) {
          complete(new Error('fixture database failure'));
        }
      }, function() { queryReleased++; });
    }
  ];
  failures.forEach(function(connect) {
    var res = response();
    loadSearch(connect)({body: {sentenceToSearch: 'fixture'}}, res);
    assert.strictEqual(res.statusCode, 503);
    assert.strictEqual(res.body.error, 'Search unavailable');
  });
  assert.strictEqual(queryReleased, 1);
};
