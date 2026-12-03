const { json, readJson, allowRequest } = require('../lib/social-security');

module.exports = async function events(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Gunakan POST.' });
  if (!allowRequest(req, 'site-events', 30)) return json(res, 429, { error: 'Terlalu banyak event. Coba lagi sebentar.' });

  try {
    const body = await readJson(req, 1024);
    if (!body || body.event !== 'testimonial_open') return json(res, 400, { error: 'Event tidak dikenal.' });

    console.info('[RasyaStore] @request klik testimoni success', new Date().toISOString());
    return json(res, 200, { ok: true });
  } catch (error) {
    return json(res, error.statusCode || 400, { error: error.message || 'Event gagal dicatat.' });
  }
};
