const { json, readJson, allowRequest, verifyMediaToken, streamDownload } = require('../../lib/social-security');

module.exports = async function download(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Gunakan POST.' });
  if (!allowRequest(req, 'download', 12)) return json(res, 429, { error: 'Batas unduhan tercapai. Tunggu satu menit lalu coba lagi.' });
  try {
    const body = await readJson(req, 10_000);
    if (!body || typeof body !== 'object') return json(res, 400, { error: 'Body JSON tidak valid.' });
    const item = verifyMediaToken(body.token);
    return await streamDownload(res, item.u, `rasya-stur-${item.p || 'media'}-${item.i + 1}`);
  } catch (error) {
    if (!res.headersSent) return json(res, error.statusCode || 400, { error: error.message || 'Unduhan gagal.' });
    res.destroy(error);
  }
};

module.exports.config = { maxDuration: 60 };
