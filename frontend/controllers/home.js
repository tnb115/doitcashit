var api = require('../api');

module.exports = async function(req, res) {
  try {
    var challenges = await api.post('/v1/challenges/trending', {});
    return res.render('static/home', {
      metaData: req.metaData,
      challenges: challenges.slice(0, 3),
      message: ''
    });
  } catch {
    return res.status(502).send('Challenge service unavailable');
  }
};
