var Pool = require('pg').Pool;
var config = require('../config');

var pool = new Pool({
  connectionString: config.PG.PG_URL,
  connectionTimeoutMillis: 5000,
  statement_timeout: 10000
});

pool.on('error', function() {
  console.error('An idle PostgreSQL connection failed');
});

module.exports = pool;
