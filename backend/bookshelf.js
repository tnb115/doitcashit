var config = require(__dirname + "/config");
var knex = require('knex')({
  client: 'pg',
  connection: {
    connectionString: config.PG.PG_URL,
    connectionTimeoutMillis: 5000,
    statement_timeout: 10000
  }
});
module.exports  = require('bookshelf')(knex);

