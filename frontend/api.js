var baseUrl;
try {
  baseUrl = new URL(process.env.DOITCASHIT_API_URL || 'http://127.0.0.1:1338');
} catch {
  throw new Error('DOITCASHIT_API_URL must be a valid URL');
}
var loopbackHosts = ['localhost', '127.0.0.1', '[::1]'];
if (baseUrl.username || baseUrl.password ||
    (baseUrl.protocol !== 'https:' &&
      (baseUrl.protocol !== 'http:' || !loopbackHosts.includes(baseUrl.hostname)))) {
  throw new Error('DOITCASHIT_API_URL must use HTTPS or loopback HTTP without credentials');
}

exports.post = async function(path, data) {
  var response = await fetch(new URL(path, baseUrl), {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Accept: 'application/json'},
    body: JSON.stringify(data),
    redirect: 'error',
    signal: AbortSignal.timeout(5000)
  });
  if (!response.ok) {
    throw new Error('The Doitcashit API request failed');
  }
  return response.json();
};

exports.trending = async function() {
  var rows = await exports.post('/v1/challenges/trending', {});
  return rows.map(function(row) {
    return row.challenge ? row.challenge.data : row;
  });
};
