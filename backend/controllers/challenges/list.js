var pool = require('../../db/pool');

module.exports = async function(req, res) {
  var body = req.body || {};
  var limit = Number(body.nbChallengeByPage || 10);
  var page = Number(body.indexPage || 1);
  var offset = limit * (page - 1);
  if (!Number.isSafeInteger(limit) || limit < 1 || !Number.isSafeInteger(page) ||
      page < 1 || !Number.isSafeInteger(offset)) {
    return res.status(400).json({error: 'Invalid challenge page'});
  }

  try {
    var count = await pool.query('SELECT count(*) AS count FROM challenges');
    var result = await pool.query(
      'SELECT * FROM challenges ORDER BY id LIMIT $1 OFFSET $2', [limit, offset]
    );
    var total = Number(count.rows[0].count);
    return res.json({
      rows: result.rows,
      nbTotalChallenges: total,
      nbTotalPages: Math.ceil(total / limit)
    });
  } catch {
    return res.status(503).json({error: 'Challenges unavailable'});
  }
};
