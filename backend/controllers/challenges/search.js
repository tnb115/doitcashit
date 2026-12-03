var pool = require('../../db/pool');

module.exports = function(req, res) {
  var sentence = req.body && req.body.sentenceToSearch;
  if (typeof sentence !== 'string' || !sentence.trim()) {
    return res.json([]);
  }

  var query = 'SELECT * FROM challenges WHERE searchtext @@ plainto_tsquery($1::text)';
  pool.query(query, [sentence], function(err, result) {
    if (err) {
      return res.status(503).json({error: 'Search unavailable'});
    }
    res.json(result.rows);
  });
};



