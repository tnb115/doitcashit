var env = process.env;

if (!env.COOKIE_SECRET || !env.SESSION_SECRET) {
  throw new Error('Set COOKIE_SECRET and SESSION_SECRET before starting Doitcashit');
}

module.exports = {
  port: env.PORT ? Number(env.PORT) : 1337,
  Cookie: {Secret: env.COOKIE_SECRET},
  Session: {Secret: env.SESSION_SECRET}
};
