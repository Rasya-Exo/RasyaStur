const crypto = require('node:crypto');
const { json, readJson, allowRequest } = require('../lib/social-security');

function constantTimeMatch(candidate, expected) {
  const left = Buffer.from(candidate);
  const right = Buffer.from(expected);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

module.exports = async function adminLogin(req, res) {
  res.setHeader('Cache-Control', 'no-store, private');
  if (req.method !== 'POST') return json(res, 405, { error: 'Gunakan POST.' });
  if (!allowRequest(req, 'admin-login', 8)) return json(res, 429, { error: 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.' });

  const loginUsername = process.env.ADMIN_LOGIN_USERNAME;
  const authEmail = process.env.ADMIN_AUTH_EMAIL;
  const supabaseUrl = process.env.SUPABASE_URL;
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!loginUsername || !authEmail || !supabaseUrl || !publishableKey) {
    return json(res, 503, { error: 'Login username belum dikonfigurasi di environment server.' });
  }

  try {
    const body = await readJson(req, 2048);
    const username = typeof body?.username === 'string' ? body.username.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!username || username.length > 64 || !password || password.length > 256) {
      return json(res, 400, { error: 'Username atau password tidak valid.' });
    }
    if (!constantTimeMatch(username.toLowerCase(), loginUsername.trim().toLowerCase())) {
      return json(res, 401, { error: 'Username atau password salah.' });
    }

    const projectUrl = new URL(supabaseUrl);
    if (projectUrl.protocol !== 'https:' || projectUrl.port || !projectUrl.hostname.endsWith('.supabase.co')) {
      return json(res, 503, { error: 'Konfigurasi autentikasi server tidak valid.' });
    }
    const authUrl = new URL('/auth/v1/token?grant_type=password', projectUrl);
    const response = await fetch(authUrl, {
      method: 'POST',
      headers: { apikey: publishableKey, 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ email: authEmail, password }),
      signal: AbortSignal.timeout(15000)
    });
    let result;
    try { result = await response.json(); } catch { result = null; }
    if (!response.ok || !result?.access_token || !result?.refresh_token) {
      if (response.status >= 500) return json(res, 502, { error: 'Layanan autentikasi belum dapat dihubungi.' });
      return json(res, 401, { error: 'Username atau password salah.' });
    }
    return json(res, 200, { access_token: result.access_token, refresh_token: result.refresh_token });
  } catch (error) {
    return json(res, error.statusCode || 400, { error: error.statusCode ? error.message : 'Login belum dapat diproses. Coba lagi.' });
  }
};
