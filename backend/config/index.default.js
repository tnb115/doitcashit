var env = process.env;

if (!env.PG_URL) {
  throw new Error('Set PG_URL before starting the Doitcashit API');
}

module.exports = {
  port: env.PORT ? Number(env.PORT) : 1337,
  PG: {PG_URL: env.PG_URL}
};
