var assert = require('node:assert/strict');
var fs = require('node:fs');
var path = require('node:path');
var test = require('node:test');
var vm = require('node:vm');

var controller = path.join(__dirname, '../controllers/challenges/trending.js');

test('trending returns only the public participant profile', async function() {
  var participant = {
    id: 2,
    name: 'Fixture User',
    email: 'fixture@example.invalid',
    password: 'fixture-hash'
  };
  var challenge = {
    attributes: {total_pledges_so_far: 10},
    relations: {users: {toJSON: function() { return [participant]; }}},
    setChallenge: function() { this.challengeLib = {data: {id: 1}}; }
  };
  function Challenge() {}
  Challenge.prototype.fetchAll = async function(options) {
    options.withRelated[0].users({
      select: function(...columns) {
        assert.deepEqual(columns, ['users.id', 'users.name']);
      }
    });
    return {length: 1, models: [challenge]};
  };
  var controllerModule = {exports: {}};
  vm.runInNewContext(fs.readFileSync(controller, 'utf8'), {
    __dirname: path.dirname(controller),
    module: controllerModule,
    require: function() { return {Challenge: Challenge}; }
  }, controller);

  var response;
  await controllerModule.exports({body: {}}, {
    setHeader: function() {},
    send: function(payload) { response = JSON.parse(JSON.stringify(payload)); }
  });
  assert.deepEqual(response[0].users, [{data: {id: 2, name: 'Fixture User'}}]);
});
