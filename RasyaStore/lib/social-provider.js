const { signMediaToken, validatePlatformUrl } = require('./social-security');

const PLATFORM_NAMES = { tiktok: 'TikTok', instagram: 'Instagram', facebook: 'Facebook', pinterest: 'Pinterest' };
const RAPIDAPI_HOST = 'all-in-one-media-downloader2.p.rapidapi.com';
const PREVIEW_HOSTS = ['cdninstagram.com', 'fbcdn.net', 'tiktokcdn.com', 'tiktokcdn-us.com', 'tiktokv.com', 'byteoversea.com', 'pinimg.com', 'pinterest.com'];

async function analyzeTermaiTikTok(sourceUrl) {
  const apiKey = process.env.TERMAI_API_KEY;
  if (!apiKey) {
    const error = new Error('Integrasi TikTok belum aktif: tambahkan TERMAI_API_KEY di Environment Variables Vercel.');
    error.statusCode = 503;
    throw error;
  }
  const endpoint = new URL('https://api.termai.cc/api/downloader/tiktok');
  endpoint.searchParams.set('key', apiKey);
  endpoint.searchParams.set('url', sourceUrl);
  let response;
  try {
    response = await fetch(endpoint, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(50_000), redirect: 'error' });
  } catch (error) {
    const problem = new Error(error.name === 'TimeoutError' ? 'Termai melewati batas waktu. Coba lagi nanti.' : 'Termai tidak dapat dihubungi.');
    problem.statusCode = 502;
    throw problem;
  }
  let raw;
  try { raw = await response.json(); } catch { raw = null; }
  if (!response.ok || !raw) {
    const error = new Error('Termai tidak mengembalikan respons JSON yang valid.');
    error.statusCode = response.status === 429 ? 429 : 502;
    throw error;
  }
  // Termai is advertised as a no-watermark downloader. Only accept an explicitly named
  // wmplay field so we never silently return a watermark-free rendition.
  const watermarkedUrl = raw.data?.wmplay || raw.wmplay;
  if (typeof watermarkedUrl !== 'string' || !/^https:\/\//i.test(watermarkedUrl)) {
    const error = new Error('Respons Termai tidak menyediakan field wmplay ber-watermark. Unduhan TikTok tidak dilanjutkan.');
    error.statusCode = 422;
    throw error;
  }
  let mediaUrl;
  try { mediaUrl = new URL(watermarkedUrl); } catch { throw new Error('URL media TikTok dari Termai tidak valid.'); }
  if (mediaUrl.username || mediaUrl.password) throw new Error('URL media TikTok dari Termai tidak valid.');
  const authorValue = raw.data?.author?.nickname || raw.data?.author?.unique_id || raw.data?.author || raw.author;
  const title = typeof raw.data?.title === 'string' ? raw.data.title.slice(0, 140) : 'TikTok media';
  let preview = '';
  for (const candidate of [raw.data?.cover, raw.data?.origin_cover, raw.data?.ai_dynamic_cover]) {
    try {
      const image = new URL(candidate);
      const host = image.hostname.toLowerCase();
      if (image.protocol === 'https:' && !image.username && !image.password && !image.port && PREVIEW_HOSTS.some((suffix) => host === suffix || host.endsWith(`.${suffix}`))) { preview = image.toString(); break; }
    } catch {}
  }
  return {
    platform: 'tiktok', platformName: 'TikTok', title,
    author: typeof authorValue === 'string' ? authorValue.slice(0, 100) : '',
    caption: typeof raw.data?.title === 'string' ? raw.data.title.slice(0, 500) : '',
    preview, type: 'video',
    items: [{ type: 'video', quality: 'WATERMARKED', width: null, height: null, duration: Number.isFinite(raw.data?.duration) ? raw.data.duration : null, token: signMediaToken(mediaUrl.toString(), { p: 'tiktok', i: 0 }) }]
  };
}

async function analyzeSocialUrl({ url: rawUrl, platform }) {
  if (!PLATFORM_NAMES[platform]) throw new Error('Platform tidak didukung.');
  const validated = validatePlatformUrl(rawUrl, platform);
  if (platform === 'tiktok') return analyzeTermaiTikTok(validated.url);
  const apiKey = process.env.RAPIDAPI_KEY;
  if (!apiKey) {
    const error = new Error('Integrasi belum aktif: tambahkan RAPIDAPI_KEY di Environment Variables Vercel.');
    error.statusCode = 503;
    throw error;
  }
  const endpoint = new URL(`https://${RAPIDAPI_HOST}/download`);
  endpoint.searchParams.set('url', validated.url);
  endpoint.searchParams.set('type', 'progressive');
  endpoint.searchParams.set('max_height', '720');
  let response;
  try {
    response = await fetch(endpoint, {
      method: 'GET',
      headers: { 'x-rapidapi-key': apiKey, 'x-rapidapi-host': RAPIDAPI_HOST, accept: 'application/json' },
      signal: AbortSignal.timeout(50_000),
      redirect: 'error'
    });
  } catch (error) {
    const problem = new Error(error.name === 'TimeoutError' ? 'Penyedia API melewati batas waktu. Coba lagi nanti.' : 'Penyedia API tidak dapat dihubungi.');
    problem.statusCode = 502;
    throw problem;
  }
  let raw;
  try { raw = await response.json(); } catch { raw = null; }
  if (!response.ok || !raw || raw.success !== true || !Array.isArray(raw.data)) {
    const providerMessage = typeof raw?.detail === 'string' ? raw.detail.slice(0, 180) : '';
    const error = new Error(providerMessage || 'Media tidak tersedia. Pastikan post bersifat publik dan URL sesuai.');
    error.statusCode = response.status === 429 ? 429 : 422;
    throw error;
  }
  const records = raw.data.slice(0, 20);
  let sourceItems = records.flatMap((record) => (Array.isArray(record.medias) ? record.medias : []).map((media) => ({ ...media, title: record.title, author: record.author, duration: media.duration ?? record.duration, thumbnail: record.thumbnail })));
  // The provider exposes both watermarked and watermark-free TikTok renditions. Keep only its
  // explicitly watermarked original format so this integration never strips creator marks.
  if (platform === 'tiktok') sourceItems = sourceItems.filter((item) => item.format_id === 'download');
  sourceItems = sourceItems.filter((item) => typeof item?.url === 'string' && item.direct_access !== false && !['hls', 'dash'].includes(item.streaming)).slice(0, 20);
  if (!sourceItems.length) {
    const error = new Error(platform === 'tiktok' ? 'Provider tidak menyediakan format TikTok ber-watermark untuk tautan ini.' : 'Provider tidak mengembalikan file langsung yang dapat diunduh.');
    error.statusCode = 422;
    throw error;
  }
  const items = sourceItems.map((item, index) => ({
    type: ['video', 'image', 'audio'].includes(item.type) ? item.type : 'media',
    quality: typeof item.quality === 'string' ? item.quality.slice(0, 40) : '',
    width: Number.isFinite(item.width) ? item.width : null,
    height: Number.isFinite(item.height) ? item.height : null,
    duration: Number.isFinite(item.duration) ? item.duration : null,
    token: signMediaToken(item.url, { p: platform, i: index })
  }));
  const firstRecord = records[0] || {};
  const author = typeof firstRecord.author === 'string' ? firstRecord.author.slice(0, 100) : '';
  const caption = typeof firstRecord.title === 'string' ? firstRecord.title.slice(0, 500) : '';
  let preview = '';
  try {
    const previewUrl = new URL(firstRecord.thumbnail);
    const previewHost = previewUrl.hostname.toLowerCase();
    const previewHostAllowed = PREVIEW_HOSTS.some((host) => previewHost === host || previewHost.endsWith(`.${host}`));
    if (previewUrl.protocol === 'https:' && !previewUrl.username && !previewUrl.password && !previewUrl.port && previewHostAllowed) preview = previewUrl.toString();
  } catch {}
  return {
    platform,
    platformName: PLATFORM_NAMES[platform],
    title: typeof firstRecord.title === 'string' && firstRecord.title.trim() ? firstRecord.title.trim().slice(0, 140) : `${PLATFORM_NAMES[platform]} media`,
    author,
    caption,
    preview,
    type: records.length > 1 ? 'album' : (sourceItems[0].type || 'media'),
    items
  };
}

module.exports = { analyzeSocialUrl, PLATFORM_NAMES, RAPIDAPI_HOST };
