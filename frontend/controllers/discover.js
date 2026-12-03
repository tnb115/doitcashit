var api = require('../api');

module.exports = async function(req, res) {
  try {
    var challenges = await api.trending();
    return res.render('static/discover', {
      metaData: req.metaData,
      challenges: challenges,
      message: ''
    });
  } catch {
    return res.status(502).send('Challenge service unavailable');
  }
};
