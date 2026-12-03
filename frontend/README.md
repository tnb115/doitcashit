# Doitcashit frontend

Use Node.js 22.23.5 or later and keep the tracked `lib/` directory beside `frontend/`.
From `frontend/`, run `npm ci` to install the dependencies in the lockfile.

Set `COOKIE_SECRET` and `SESSION_SECRET` in the service environment before running `npm start`.
The frontend listens on `PORT` or 1337 and uses the API at `http://127.0.0.1:1338` by default.
Set `DOITCASHIT_API_URL` to select a different backend. It accepts an HTTPS URL or a loopback
HTTP URL.

Run `npm test` to start the frontend with a local mock API and exercise rendering, login,
signup, and challenge creation. Production rollout requires a compatible backend and review
of the remaining session dependencies.

To run the backend locally, keep the tracked `lib/` directory beside `backend/`, run
`npm ci` in `backend/`, and copy `config/index.default.js` to `config/index.js`.
Set `PG_URL` privately to a PostgreSQL connection string for an existing compatible schema
and set `PORT=1338` before running `npm start`. Use a disposable database for integration
testing. `backend/db/schema.default.js` is a destructive historical draft excluded from setup.
