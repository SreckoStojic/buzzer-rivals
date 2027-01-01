# Buzzer Rivals

Node 22+, npm ci, npm start. Open http://127.0.0.1:43241. Offline play is also available through index.html. The local server uses in-memory rooms. The production /room endpoint uses a Vercel function and Turso, with optimistic version checks and one hour expiry from the last room change.

## Release workflow

Use development for local work. There is no Vercel preview for development. Run npm test, npm run smoke (installed Chrome), npm run test:db (local dev.tmp), npm run build. Merge tested changes into main to release. Vercel builds dist and serves api/room.js. Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN only in production. Never commit credentials.

Production builds run npm run migrate first. Put ordered additive SQL files in migrations/. Statements are split at semicolons. Avoid triggers, embedded semicolons and transaction control. Each file runs in a transaction with its checksum. Never edit an applied migration. A failed migration stops deployment, previous completed migrations remain. Use backward compatible changes since the previous app can still serve requests during a build. Imports are idempotent upserts grouped by dataset, with per-group hashes. IDs and club codes come from the league. Imported data is not deleted automatically.

## Coverage

EuroLeague men's competition, starting 2000/01. Season labels use start year. The career and player directory use official registration records, not appearance claims. Game scores use played fixtures. Box scores are a partial collection; only sides with five distinct identified starters can be played. The positions on the diagram are illustrative. 501, higher/lower, daily grid, quick duel and Basket 21 use complete 2023/24 regular-season totals. Historical coverage is separate. Daily grid resets at midnight UTC. Records are local.

## Rebuild

Committed players.js and league.json allow offline builds. To refresh, use the official https://api-live.euroleague.net/v2/competitions/E/seasons/E2023/people?limit=2000 and /games?limit=2000 endpoints for 2000 through 2026. Save as seasonYEAR.tmp and gamesYEAR.tmp. Save game stats from /games/NUMBER/stats under box-YEAR-NUMBER.tmp. Respect Retry-After. For E2023 regular season use https://live.euroleague.net/api/Boxscore?gamecode=1&seasoncode=E2023 changing gamecode from 1 to 306 and saving NUMBER.tmp. Then run node data.cjs. Raw responses are ignored. Regeneration requires the complete roster and schedule files. Check coverage before committing. No automatic release of local downloads.

Original independent quiz. Barlow font licenses included. Verify data redistribution rights before commercial use.
