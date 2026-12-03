var pg = require('pg');
var config = require('../../config');

module.exports = function(req, res) {
  var sentence = req.body && req.body.sentenceToSearch;
  if (typeof sentence !== 'string' || !sentence.trim()) {
    return res.json([]);
  }

  pg.connect(config.PG.PG_URL, function(err, client, done) {
    if (err) {
      return res.status(503).json({error: 'Search unavailable'});
    }

    var query = 'SELECT * FROM challenges WHERE searchtext @@ plainto_tsquery($1::text)';
    client.query(query, [sentence], function(err, result) {
      done();
      if (err) {
        return res.status(503).json({error: 'Search unavailable'});
      }
      res.json(result.rows);
    });
  });
};



