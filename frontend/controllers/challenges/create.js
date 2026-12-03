var api = require('../../api');

module.exports = async function(req, res) {
  try {
    var result = await api.post('/v1/challenges/create', {
      name: req.body.challengeName,
      description: req.body.challengeDescription,
      goal: req.body.challengeGoal,
      pic_url: req.body.challengePic,
      user_id: req.user.id
    });
    if (!result.challenge) {
      return res.status(400).send('Unable to create challenge');
    }
    return res.redirect('/');
  } catch {
    return res.status(502).send('Challenge service unavailable');
  }
};
