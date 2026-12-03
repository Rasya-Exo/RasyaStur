const crypto = require('node:crypto');
const dns = require('node:dns').promises;
const net = require('node:net');
const https = require('node:https');
const { Transform } = require('node:stream');
const { pipeline } = require('node:stream/promises');

const PLATFORM_HOSTS = {
  tiktok: ['tiktok.com', 'vm.tiktok.com', 'vt.tiktok.com'],
  instagram: ['instagram.com', 'instagr.am'],
  facebook: ['facebook.com', 'fb.com', 'fb.watch'],
  pinterest: ['pinterest.com', 'pin.it']
};
const requestWindows = new Map();
const MAX_DOWNLOAD_BYTES = 25 * 1024 * 1024;
const MIME_EXTENSIONS = new Map([
  ['video/mp4', 'mp4'], ['video/webm', 'webm'], ['video/quicktime', 'mov'],
  ['image/jpeg', 'jpg'], ['image/png', 'png'], ['image/webp', 'webp'], ['image/gif', 'gif'],
  ['audio/mpeg', 'mp3'], ['audio/mp4', 'm4a'], ['audio/aac', 'aac'], ['audio/ogg', 'ogg'], ['audio/wav', 'wav']
]);

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(body));
}

async function readJson(req, limit) {
  if (Number(req.headers['content-length'] || 0) > limit) {
    const error = new Error('Permintaan terlalu besar.');
    error.statusCode = 413;
    throw error;
  }
  if (req.body !== undefined) {
    let parsed = req.body;
    if (Buffer.isBuffer(parsed)) parsed = parsed.toString('utf8');
    if (typeof parsed === 'string') {
      try { return JSON.parse(parsed); } catch {
        const error = new Error('Body JSON tidak valid.');
        error.statusCode = 400;
        throw error;
      }
    }
    return parsed;
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) {
      const error = new Error('Permintaan terlalu besar.');
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch {
    const error = new Error('Body JSON tidak valid.');
    error.statusCode = 400;
    throw error;
  }
}

function clientKey(req) {
  return String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim().slice(0, 80);
}

function allowRequest(req, bucket, limit = 8) {
  const key = `${bucket}:${clientKey(req)}`;
  const now = Date.now();
  const window = requestWindows.get(key);
  if (!window || now - window.startedAt >= 60_000) {
    requestWindows.set(key, { startedAt: now, count: 1 });
    if (requestWindows.size > 5000) {
      for (const [entry, value] of requestWindows) if (now - value.startedAt > 60_000) requestWindows.delete(entry);
    }
    return true;
  }
  if (window.count >= limit) return false;
  window.count++;
  return true;
}

function validatePlatformUrl(raw, selectedPlatform) {
  if (typeof raw !== 'string' || raw.length > 2048) throw new Error('URL tidak valid atau terlalu panjang.');
  let url;
  try { url = new URL(raw); } catch { throw new Error('Masukkan URL post yang valid.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) throw new Error('URL harus HTTPS dan tidak boleh memakai port khusus.');
  const hostname = url.hostname.toLowerCase().replace(/\.$/, '');
  const platform = Object.keys(PLATFORM_HOSTS).find((key) => PLATFORM_HOSTS[key].some((host) => hostname === host || hostname.endsWith(`.${host}`)));
  if (!platform) throw new Error('Host URL bukan salah satu platform yang didukung.');
  if (platform !== selectedPlatform) throw new Error(`URL ini terdeteksi sebagai ${platform}, tetapi platform yang dipilih berbeda.`);
  return { url: url.toString(), platform };
}

function tokenSecret() {
  const secret = process.env.SOCIAL_DOWNLOAD_SECRET || '';
  if (Buffer.byteLength(secret) < 32) throw new Error('SOCIAL_DOWNLOAD_SECRET belum disetel dengan minimal 32 karakter.');
  return secret;
}

function signMediaToken(mediaUrl, metadata) {
  const payload = Buffer.from(JSON.stringify({ u: mediaUrl, ...metadata, exp: Date.now() + 5 * 60_000 })).toString('base64url');
  const signature = crypto.createHmac('sha256', tokenSecret()).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function verifyMediaToken(token) {
  if (typeof token !== 'string' || token.length > 8192) throw new Error('Token unduhan tidak valid. Analisis ulang tautannya.');
  const [payload, supplied, extra] = token.split('.');
  if (!payload || !supplied || extra) throw new Error('Token unduhan tidak valid. Analisis ulang tautannya.');
  const expected = crypto.createHmac('sha256', tokenSecret()).update(payload).digest();
  let received;
  try { received = Buffer.from(supplied, 'base64url'); } catch { throw new Error('Token unduhan tidak valid.'); }
  if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) throw new Error('Token unduhan tidak valid.');
  const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  if (!Number.isFinite(data.exp) || data.exp < Date.now()) throw new Error('Tautan unduhan kedaluwarsa. Analisis ulang URL sumber.');
  return data;
}

function ipv4Public(address) {
  const parts = address.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  const [a, b] = parts;
  return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
    (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19)) || (a === 203 && b === 0 && parts[2] === 113));
}

function ipv6Public(address) {
  const ip = address.toLowerCase().split('%')[0];
  if (ip.startsWith('::ffff:')) return ipv4Public(ip.slice(7));
  return ip !== '::' && ip !== '::1' && !ip.startsWith('fc') && !ip.startsWith('fd') && !ip.startsWith('fe8') && !ip.startsWith('fe9') && !ip.startsWith('fea') && !ip.startsWith('feb') && !ip.startsWith('ff');
}

async function resolvePublicHost(hostname) {
  const bareHost = hostname.startsWith('[') && hostname.endsWith(']') ? hostname.slice(1, -1) : hostname;
  if (bareHost === 'localhost' || bareHost.endsWith('.localhost') || bareHost.endsWith('.local') || bareHost.endsWith('.internal')) throw new Error('Host media tidak diizinkan.');
  if (net.isIP(bareHost)) {
    const ok = bareHost.includes(':') ? ipv6Public(bareHost) : ipv4Public(bareHost);
    if (!ok) throw new Error('Host media mengarah ke alamat jaringan privat.');
    return { address: bareHost, family: net.isIP(bareHost) };
  }
  let records;
  try { records = await dns.lookup(bareHost, { all: true, verbatim: true }); }
  catch { throw new Error('Host media tidak dapat ditemukan.'); }
  if (!records.length || records.some(({ address }) => address.includes(':') ? !ipv6Public(address) : !ipv4Public(address))) throw new Error('Host media mengarah ke alamat jaringan privat.');
  return records[0];
}

function requestPinned(url, record) {
  return new Promise((resolve, reject) => {
    const hostname = url.hostname.startsWith('[') ? url.hostname.slice(1, -1) : url.hostname;
    const req = https.get(url, {
      headers: { 'User-Agent': 'RASYA-STUR-Social-Downloader/1.0', Accept: 'video/*,image/*,audio/*,application/octet-stream;q=0.8' },
      lookup: (_host, _options, callback) => callback(null, record.address, record.family),
      servername: net.isIP(hostname) ? undefined : hostname,
      timeout: 25_000,
      maxHeaderSize: 16 * 1024
    }, resolve);
    req.on('timeout', () => req.destroy(new Error('Sumber media terlalu lama merespons.')));
    req.on('error', reject);
  });
}

async function openSafeMedia(rawUrl, redirects = 0) {
  let url;
  try { url = new URL(rawUrl); } catch { throw new Error('Tautan media dari provider tidak valid.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) throw new Error('Tautan media tidak memenuhi pemeriksaan keamanan.');
  const record = await resolvePublicHost(url.hostname);
  const upstream = await requestPinned(url, record);
  if ([301, 302, 303, 307, 308].includes(upstream.statusCode)) {
    const location = upstream.headers.location;
    upstream.resume();
    if (!location || redirects >= 3) throw new Error('Sumber media memiliki terlalu banyak pengalihan.');
    return openSafeMedia(new URL(location, url).toString(), redirects + 1);
  }
  return upstream;
}

async function streamDownload(res, url, filename) {
  const upstream = await openSafeMedia(url);
  if (upstream.statusCode < 200 || upstream.statusCode >= 300) { upstream.resume(); throw new Error('Penyedia tidak dapat mengirim file media.'); }
  const mime = String(upstream.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  const extension = MIME_EXTENSIONS.get(mime);
  if (!extension) { upstream.resume(); throw new Error('Jenis file sumber tidak termasuk format media yang diizinkan.'); }
  const declaredLength = Number(upstream.headers['content-length'] || 0);
  if (declaredLength > MAX_DOWNLOAD_BYTES) { upstream.destroy(); throw new Error('Ukuran file melebihi batas 25 MB.'); }
  const safeName = String(filename || 'media').replace(/[^a-z0-9_-]/gi, '-').slice(0, 48) || 'media';
  res.statusCode = 200;
  res.setHeader('Content-Type', mime);
  res.setHeader('Content-Disposition', `attachment; filename="${safeName}.${extension}"`);
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  let bytes = 0;
  const limiter = new Transform({ transform(chunk, _encoding, callback) {
    bytes += chunk.length;
    if (bytes > MAX_DOWNLOAD_BYTES) callback(new Error('Ukuran file melebihi batas 25 MB.'));
    else callback(null, chunk);
  }});
  try { await pipeline(upstream, limiter, res); }
  catch (error) { if (!res.headersSent) throw error; res.destroy(error); }
}

module.exports = { PLATFORM_HOSTS, json, readJson, allowRequest, validatePlatformUrl, signMediaToken, verifyMediaToken, streamDownload, MAX_DOWNLOAD_BYTES };
