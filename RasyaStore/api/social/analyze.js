const { json, readJson, allowRequest } = require('../../lib/social-security');
const { analyzeSocialUrl } = require('../../lib/social-provider');

module.exports = async function analyze(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Gunakan POST.' });
  if (!allowRequest(req, 'analyze', 8)) return json(res, 429, { error: 'Batas analisis tercapai. Tunggu satu menit lalu coba lagi.' });
  try {
    const body = await readJson(req, 4096);
    if (!body || typeof body !== 'object') return json(res, 400, { error: 'Body JSON tidak valid.' });
    const result = await analyzeSocialUrl({ url: body.url, platform: body.platform });
    return json(res, 200, result);
  } catch (error) {
    return json(res, error.statusCode || 400, { error: error.message || 'Analisis gagal.' });
  }
};

module.exports.config = { maxDuration: 60 };
