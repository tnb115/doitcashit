var api = require('../api');

module.exports = async function(req, res) {
  try {
    var challenges = await api.post('/v1/challenges/trending', {});
    if (!Array.isArray(challenges)) {
      return res.status(502).send('Challenge service unavailable');
    }
    return res.render('static/discover', {
      metaData: req.metaData,
      challenges: challenges,
      message: ''
    });
  } catch {
    return res.status(502).send('Challenge service unavailable');
  }
};
