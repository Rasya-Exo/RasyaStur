const { json } = require('../../lib/social-security');

module.exports = function health(req, res) {
  if (req.method !== 'GET') return json(res, 405, { error: 'Gunakan GET.' });
  return json(res, 200, {
    ok: true,
    feature: 'social-downloader',
    provider: 'rapidapi-all-in-one-media-downloader2',
    configured: Boolean(process.env.TERMAI_API_KEY && process.env.RAPIDAPI_KEY && process.env.SOCIAL_DOWNLOAD_SECRET),
    platforms: {
      tiktok: Boolean(process.env.TERMAI_API_KEY && process.env.SOCIAL_DOWNLOAD_SECRET),
      instagram: Boolean(process.env.RAPIDAPI_KEY && process.env.SOCIAL_DOWNLOAD_SECRET),
      facebook: Boolean(process.env.RAPIDAPI_KEY && process.env.SOCIAL_DOWNLOAD_SECRET),
      pinterest: Boolean(process.env.RAPIDAPI_KEY && process.env.SOCIAL_DOWNLOAD_SECRET)
    }
  });
};
