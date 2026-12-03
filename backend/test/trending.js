var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var controller = path.join(__dirname, '../controllers/challenges/trending.js');

exports['trending returns public participant fields and preserves challenge ranking'] = function() {
  var participant = {
    id: 2,
    name: 'Fixture participant',
    email: 'fixture@example.invalid',
    birth_date: '2000-01-01',
    password: 'fixture-hash',
    approved: true,
    lastlogin_at: '2026-01-01',
    logincount: 4
  };
  function challenge(id, users) {
    return {
      relations: {users: {toJSON: function() { return users; }}},
      setChallenge: function() { this.challengeLib = {data: {id: id}}; }
    };
  }
  function Challenge() {}
  Challenge.prototype.fetchAll = function(options) {
    assert.strictEqual(options.withRelated[0], 'pledges');
    options.withRelated[1].users({
      select: function() {
        assert.deepEqual(Array.prototype.slice.call(arguments), ['users.id', 'users.name']);
      }
    });
    var models = [challenge(1, []), challenge(3, [participant])];
    return {then: function(callback) { callback({length: models.length, models: models}); }};
  };
  var controllerModule = {exports: {}};
  vm.runInNewContext(fs.readFileSync(controller, 'utf8'), {
    __dirname: path.dirname(controller),
    module: controllerModule,
    require: function(name) {
      if (name === path.dirname(controller) + '/../../models') return {Challenge: Challenge};
      if (name === 'bookshelf') return {};
      throw new Error('Unexpected dependency: ' + name);
    }
  }, controller);

  var response;
  controllerModule.exports({body: {criterion: 'nb_users'}}, {
    setHeader: function() {},
    send: function(payload) { response = JSON.parse(JSON.stringify(payload)); }
  });
  assert.deepEqual(response, [
    {challenge: {data: {id: 3}}, criterion: 1, users: [{data: {id: 2, name: 'Fixture participant'}}]},
    {challenge: {data: {id: 1}}, criterion: 0, users: []}
  ]);
};
