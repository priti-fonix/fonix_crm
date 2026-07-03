/**
 * test_refresh_token.js
 * ─────────────────────
 * Full lifecycle test for the Access Token + Refresh Token auth system (Cookie-based).
 */

const http = require('http');

// ── helpers ──────────────────────────────────────────────────────────────────

function request(method, path, body, token, cookieStr) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;

    const options = {
      hostname: 'localhost',
      port: 5000,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(payload && { 'Content-Length': Buffer.byteLength(payload) }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(cookieStr && { Cookie: cookieStr }),
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data), headers: res.headers });
        } catch {
          resolve({ status: res.statusCode, body: data, headers: res.headers });
        }
      });
    });

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function getRefreshTokenFromCookie(setCookieHeader) {
  if (!setCookieHeader) return null;
  const cookies = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  for (const cookie of cookies) {
    const match = cookie.match(/^refresh_token=([^;]+)/);
    if (match) return match[1];
  }
  return null;
}

function log(label, status, body) {
  const ok = status >= 200 && status < 300;
  const icon = ok ? '✅' : '❌';
  console.log(`\n${icon}  ${label}`);
  console.log(`   Status : ${status}`);
  console.log(`   Body   : ${JSON.stringify(body, null, 2).split('\n').join('\n   ')}`);
}

function assert(condition, message) {
  if (!condition) {
    console.error(`\n🔴  ASSERTION FAILED: ${message}`);
    process.exit(1);
  }
  console.log(`   ✔  ${message}`);
}

// ── unique email so repeated test runs don't collide ─────────────────────────
const testEmail = `test_rt_${Date.now()}@example.com`;

// ── main ─────────────────────────────────────────────────────────────────────

async function runTests() {
  console.log('═══════════════════════════════════════════════');
  console.log(' FonixCRM — Refresh Token Lifecycle Test Suite ');
  console.log('═══════════════════════════════════════════════\n');

  let access_token, refresh_token, cookie_str;

  // ── Test 1: Signup ─────────────────────────────────────────────────────────
  console.log('── Test 1: Signup ──────────────────────────────');
  const signup = await request('POST', '/api/v1/auth/signup', {
    first_name:       'Token',
    last_name:        'Tester',
    email:            testEmail,
    password:         'Test@1234',
    confirm_password: 'Test@1234',
    user_type:        'staff',
  });
  log('Signup', signup.status, signup.body);
  assert(signup.status === 201, 'Signup returns 201');
  assert(signup.body.data?.access_token,  'Response includes access_token');
  assert(!signup.body.data?.refresh_token, 'Response does NOT include refresh_token in body');
  
  refresh_token = getRefreshTokenFromCookie(signup.headers['set-cookie']);
  assert(refresh_token !== null, 'Response sets refresh_token cookie');

  access_token  = signup.body.data.access_token;
  cookie_str = `refresh_token=${refresh_token}`;

  // ── Test 2: Access protected route with access token ───────────────────────
  console.log('\n── Test 2: Protected route with access_token ───');
  const getMe = await request('GET', `/api/v1/users/${signup.body.data.user.id}`, null, access_token);
  log('GET /users/:id with access_token', getMe.status, getMe.body);
  assert(getMe.status === 200, 'Protected route accessible with access_token');

  // ── Test 3: Refresh → get new token pair ───────────────────────────────────
  console.log('\n── Test 3: POST /auth/refresh ──────────────────');
  const refreshRes = await request('POST', '/api/v1/auth/refresh', null, null, cookie_str);
  log('POST /auth/refresh', refreshRes.status, refreshRes.body);
  assert(refreshRes.status === 200, 'Refresh returns 200');
  assert(refreshRes.body.data?.access_token,  'New access_token issued');
  assert(!refreshRes.body.data?.refresh_token, 'New refresh_token is NOT in body');
  
  const new_refresh_token = getRefreshTokenFromCookie(refreshRes.headers['set-cookie']);
  assert(new_refresh_token !== null, 'New refresh_token cookie was set');
  assert(
    new_refresh_token !== refresh_token,
    'Refresh token was rotated (different from original)'
  );

  const new_access_token  = refreshRes.body.data.access_token;
  const new_cookie_str = `refresh_token=${new_refresh_token}`;

  // ── Test 4: Use the NEW access token on a protected route ─────────────────
  console.log('\n── Test 4: Protected route with NEW access_token ');
  const getMe2 = await request('GET', `/api/v1/users/${signup.body.data.user.id}`, null, new_access_token);
  log('GET /users/:id with new access_token', getMe2.status, getMe2.body);
  assert(getMe2.status === 200, 'Protected route accessible with NEW access_token');

  // ── Test 5: Old refresh token is now invalid (rotation) ───────────────────
  console.log('\n── Test 5: Old refresh token rejected (already rotated) ──');
  const oldRefresh = await request('POST', '/api/v1/auth/refresh', null, null, cookie_str);
  log('POST /auth/refresh with OLD token', oldRefresh.status, oldRefresh.body);
  assert(oldRefresh.status === 401, 'Old refresh_token correctly rejected after rotation');

  // ── Test 6: Logout ─────────────────────────────────────────────────────────
  console.log('\n── Test 6: POST /auth/logout ───────────────────');
  const logoutRes = await request('POST', '/api/v1/auth/logout', null, null, new_cookie_str);
  log('POST /auth/logout', logoutRes.status, logoutRes.body);
  assert(logoutRes.status === 200, 'Logout returns 200');
  console.log('      logout set-cookie headers:', logoutRes.headers['set-cookie']);
  assert(logoutRes.headers['set-cookie'] && (logoutRes.headers['set-cookie'][0].includes('Max-Age=0') || logoutRes.headers['set-cookie'][0].includes('expires=') || logoutRes.headers['set-cookie'][0].includes('1970')), 'Logout cleared the cookie');

  // ── Test 7: Refresh after logout → 401 ────────────────────────────────────
  console.log('\n── Test 7: Refresh after logout → 401 ─────────');
  const afterLogout = await request('POST', '/api/v1/auth/refresh', null, null, new_cookie_str);
  log('POST /auth/refresh after logout', afterLogout.status, afterLogout.body);
  assert(afterLogout.status === 401, 'Refresh correctly rejected after logout');

  // ── Test 8: No token → 401 ────────────────────────────────────────────────
  console.log('\n── Test 8: Protected route with no token → 401 ─');
  const noToken = await request('GET', '/api/v1/users', null, null);
  log('GET /users without token', noToken.status, noToken.body);
  assert(noToken.status === 401, 'Protected route returns 401 without token');

  // ── Test 9: Login → returns access_token in body and refresh_token in cookie
  console.log('\n── Test 9: Login response shape ────────────────');
  const loginRes = await request('POST', '/api/v1/auth/login', {
    email: testEmail, password: 'Test@1234'
  });
  log('POST /auth/login', loginRes.status, loginRes.body);
  assert(loginRes.status === 200, 'Login returns 200');
  assert(loginRes.body.data?.access_token,  'Login response has access_token');
  assert(!loginRes.body.data?.refresh_token, 'Login response does NOT have refresh_token in body');
  assert(getRefreshTokenFromCookie(loginRes.headers['set-cookie']) !== null, 'Login response has refresh_token in cookie');

  // ── Summary ────────────────────────────────────────────────────────────────
  console.log('\n═══════════════════════════════════════════════');
  console.log(' ✅  All tests passed!');
  console.log('═══════════════════════════════════════════════\n');
}

runTests().catch((err) => {
  console.error('\n🔴  Test runner error:', err.message);
  process.exit(1);
});
