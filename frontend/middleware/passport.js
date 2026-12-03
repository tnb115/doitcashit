var LocalStrategy = require('passport-local').Strategy;
var User = require('doitcashit-lib').DICILib.User;
var api = require('../api');

module.exports = new LocalStrategy(
  {usernameField: 'email', passwordField: 'password'},
  async function(email, password, done) {
    var result;
    try {
      result = await api.post('/v1/users/login', {email: email, password: password});
    } catch {
      return done(null, false, {message: 'Login is currently unavailable'});
    }
    if (!result || !result.user) {
      return done(null, false, {message: 'Invalid email or password'});
    }
    var user = new User(result.user.data || result.user);
    if (!user.get('id')) {
      return done(null, false, {message: 'Invalid email or password'});
    }
    return done(null, {id: user.get('id'), name: user.get('name')});
  }
);
