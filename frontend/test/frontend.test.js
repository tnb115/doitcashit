const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const http = require('node:http');
const path = require('node:path');
const {test} = require('node:test');

test('frontend starts, renders pages and uses the local API', {timeout: 10000}, async (t) => {
  const calls = [];
  const challenges = Array.from({length: 4}, (_, index) => ({
    name: 'Fixture challenge ' + (index + 1),
    goal: 25,
    created_at: '2026-01-01'
  }));
  const email = 'fixture@example.invalid';
  const password = 'fixture-password';
  const player = {id: 42, name: 'Fixture', password: 'upstream-only-test-field'};
  let failTrending = false;
  const api = http.createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw);
    calls.push({path: req.url, method: req.method, body});
    res.setHeader('Content-Type', 'application/json');
    if (req.url === '/v1/challenges/trending') {
      res.statusCode = failTrending ? 503 : 200;
      res.end(JSON.stringify(failTrending ? {} : challenges.map(data => ({challenge: {data}}))));
    } else if (req.url === '/v1/users/login') {
      const accepted = body.email === email && body.password === password;
      res.end(JSON.stringify({user: accepted ? {data: player} : null}));
    } else if (req.url === '/v1/users/signup') {
      res.end(JSON.stringify({user: {data: player}}));
    } else if (req.url === '/v1/challenges/create') {
      res.end(JSON.stringify({challenge: {id: 1}}));
    } else {
      res.statusCode = 404;
      res.end('{}');
    }
  });
  api.listen(0, '127.0.0.1');
  await once(api, 'listening');
  t.after(() => new Promise(resolve => api.close(resolve)));

  const frontend = spawn(process.execPath, ['index.js'], {
    cwd: path.join(__dirname, '..'),
    env: {
      ...process.env,
      PORT: '0',
      DOITCASHIT_API_URL: 'http://127.0.0.1:' + api.address().port,
      COOKIE_SECRET: 'local-cookie-fixture',
      SESSION_SECRET: 'local-session-fixture'
    }
  });
  const exited = once(frontend, 'exit');
  t.after(async () => {
    if (frontend.exitCode === null) frontend.kill();
    await exited;
  });
  let startupErrors = '';
  frontend.stderr.on('data', chunk => {startupErrors += chunk.toString();});
  const port = await new Promise((resolve, reject) => {
    frontend.stdout.on('data', chunk => {
      const match = chunk.toString().match(/Started : http:\/\/.*:(\d+)/);
      if (match) resolve(match[1]);
    });
    frontend.once('error', reject);
    frontend.once('exit', () => reject(new Error(startupErrors || 'Frontend exited')));
  });
  const site = 'http://127.0.0.1:' + port;
  const get = (route, headers = {}) => fetch(site + route, {headers, redirect: 'manual'});
  const post = (route, form, headers = {}) => fetch(site + route, {
    method: 'POST',
    headers,
    body: new URLSearchParams(form),
    redirect: 'manual'
  });

  const home = await get('/');
  assert.equal(home.status, 200);
  const renderedHome = await home.text();
  assert.match(renderedHome, /Fixture challenge 1/);
  assert.doesNotMatch(renderedHome, /Fixture challenge 4/);
  const discover = await get('/discover');
  assert.equal(discover.status, 200);
  assert.match(await discover.text(), /Fixture challenge 4/);
  for (const [route, pattern] of [
    ['/about', /impress the world/],
    ['/signup', /name="password2"/],
    ['/login', /name="password"/]
  ]) {
    const page = await get(route);
    assert.equal(page.status, 200, route);
    assert.match(await page.text(), pattern);
  }
  const protectedPage = await get('/challenges/new');
  assert.equal(protectedPage.status, 302);
  assert.equal(protectedPage.headers.get('location'), '/login');

  const rejectedLogin = await post('/login', {email, password: 'incorrect'});
  assert.equal(rejectedLogin.headers.get('location'), '/login');
  const login = await post('/login', {email, password});
  assert.equal(login.status, 302);
  assert.equal(login.headers.get('location'), '/');
  const cookiePairs = login.headers.getSetCookie().map(cookie => cookie.split(';')[0]);
  const session = cookiePairs.find(cookie => cookie.startsWith('express:sess='));
  assert.ok(session);
  const sessionJson = Buffer.from(session.slice('express:sess='.length), 'base64').toString();
  assert.deepEqual(JSON.parse(sessionJson).passport.user, {id: 42, name: 'Fixture'});
  const sessionHeaders = {Cookie: cookiePairs.join('; ')};

  const challengeForm = await get('/challenges/new', sessionHeaders);
  assert.equal(challengeForm.status, 200);
  assert.match(await challengeForm.text(), /name="challengeName"/);
  const create = await post('/challenges/new', {
    challengeName: 'Fixture entry',
    challengeDescription: 'Fixture description',
    challengeGoal: '50'
  }, sessionHeaders);
  assert.equal(create.status, 302);
  assert.equal(create.headers.get('location'), '/');
  const signup = await post('/signup', {email, name: 'Fixture', password, password2: password});
  assert.equal(signup.status, 302);
  assert.equal(signup.headers.get('location'), '/login');

  failTrending = true;
  const failedHome = await get('/');
  assert.equal(failedHome.status, 502);
  assert.match(await failedHome.text(), /Challenge service unavailable/);

  assert.ok(calls.every(call => call.method === 'POST'));
  assert.deepEqual(calls.findLast(call => call.path === '/v1/users/login').body, {email, password});
  assert.equal(calls.find(call => call.path === '/v1/users/signup').body.email, email);
  assert.deepEqual(calls.find(call => call.path === '/v1/challenges/create').body, {
    name: 'Fixture entry', description: 'Fixture description', goal: '50', user_id: 42
  });
});
