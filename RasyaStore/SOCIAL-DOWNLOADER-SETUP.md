# Social Downloader — setup & verification

This feature is a Vercel serverless addition to the existing static Rasya Stur site. No current Supabase routes or database tables are used.

## Provider

TikTok uses Termai's `GET https://api.termai.cc/api/downloader/tiktok?key=...&url=...`. Instagram, Facebook, and Pinterest continue to use RapidAPI's **All in One Media Downloader** (`all-in-one-media-downloader2.p.rapidapi.com`, `GET /download`). Keep both provider keys on the server. Termai's public site advertises no-watermark downloads; to honor this project's watermark rule, the adapter only accepts an explicit `wmplay` field and fails closed if the response has none. The Termai response format for this endpoint was not live-verified in this workspace. The exact endpoint/response and account limits must be checked against Termai's current docs/account before use. Termai publishes a shared free-key request allowance as well as paid plans; check its live pricing and fair-use terms. RapidAPI's published Basic tier currently shows 50 requests/day and 10 GB/month bandwidth, with an additional bandwidth fee above that allowance; RapidAPI may ask for a payment method even for a free plan. Do not subscribe to paid tiers or enable overage without a separate decision. Submitted social URLs are sent to the corresponding third-party provider. Only use public media you own or have permission to download, and follow the platform/provider terms.

## Environment variables

Set both variables in **Vercel → Project → Settings → Environment Variables**, for Preview and Production as appropriate:

- `TERMAI_API_KEY`: Termai key for TikTok. Keep it server-side.
- `RAPIDAPI_KEY`: RapidAPI key for Instagram, Facebook, and Pinterest. Keep it server-side.
- `SOCIAL_DOWNLOAD_SECRET`: a random secret of at least 32 characters used to sign short-lived media download tokens. Generate it locally with a cryptographically secure generator; do not reuse a password.

`.env.example` documents the variable names only. Do not put real keys in the repository or browser storage. For local development, use `vercel env pull .env.local` after installing/authenticating the Vercel CLI; `.env.local` is ignored by Git.

## Endpoints

- `GET /api/social/health`: reports provider configuration by platform; never returns key values.
- `POST /api/social/analyze`: accepts `{ "platform": "tiktok|instagram|facebook|pinterest", "url": "https://..." }`, validates the URL host and returns provider metadata plus signed download tokens.
- `POST /api/social/download`: accepts `{ "token": "..." }`, verifies the short-lived signature and streams a media file if it is HTTPS, public-address resolved, a supported media MIME type, and no larger than 25 MiB. Redirects are revalidated and limited.

The page keeps up to 30 download records in that browser's local storage. It does not store source links or media on this website. The simple IP request counters are in-memory per function instance and therefore best-effort, not a global rate limit; use Vercel Firewall or a shared rate-limit store before exposing this to heavy public traffic.

## Local smoke check

1. Install and sign in to Vercel CLI, then run `vercel dev` from the project root.
2. Call `GET http://localhost:3000/api/social/health`; before variables are configured, `configured` should be `false`.
3. Set the two environment variables locally using Vercel's protected env workflow, restart `vercel dev`, and confirm health reports `configured: true`.
4. Try invalid hosts and a URL/platform mismatch; both should return an error without calling the provider.
5. Try public links you have permission to download for each listed platform. Verify TikTok returns a watermarked `wmplay` rendition; otherwise the adapter should fail closed. Verify other platform metadata, file type, file opens, expired token, 25 MiB rejection, provider error, and browser download history.

No live provider request was made during implementation because this workspace contains no provider keys. Thus live platform support and actual media downloads remain **NOT TESTED** until the owner supplies keys and verifies both provider plans. No deploy, commit, or push was performed.
