var api = require('../api');

module.exports = async function(req, res) {
  try {
    var result = await api.post('/v1/users/signup', {
      email: req.body.email,
      name: req.body.name,
      birth_date: req.body.bday,
      password: req.body.password,
      password_confirmation: req.body.password2
    });
    if (result.user) {
      return res.redirect('/login');
    }
  } catch {
    // Return the same form for application errors and upstream failures.
  }
  req.flash('error', 'Unable to create account');
  return res.redirect('/signup');
};
