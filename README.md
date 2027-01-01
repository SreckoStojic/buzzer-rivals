# Buzzer Rivals

Basketball arcade in Serbian. Start with Node 22 and npm start, then open http://127.0.0.1:43241. No runtime packages needed. Opening index.html directly works for local games only.

## Games

- Euro 301, 501 and 1001. Play on one screen, practice alone or create a two-browser room. 24 seconds per move plus one 15-second timeout. Overshooting loses the turn. Player lock covers both sides. Below 51, choose among available exact finishes. If all exact options are exhausted, use games played. After 12 rounds the lower score wins. Equal scores draw.
- Basket 21 with steals and a first-to-21 win-by-two rule, plus a five-attack quick duel.
- Higher or lower, guess the player, replayable daily grid (UTC).
- Starting five and missing starter. Filter by club. The formation is illustrative. Jersey numbers and starter selections come from each box score.
- Career path, missing club, two clubs, chronological order. Clues reduce points. Only players in the 2023/24 regular-season pool are eligible.

## Data

Derived from EuroLeague public match box scores and season rosters. This is an independent prototype. Review data usage terms before public distribution. The game uses registration periods, not verified on-court appearances for the career timeline. A club can recur after a gap. Competition coverage is limited to EuroLeague.

To rebuild players.js, save the 306 regular-season box scores as 1.tmp through 306.tmp from https://live.euroleague.net/api/Boxscore?gamecode=1&seasoncode=E2023 changing gamecode. Save https://api-live.euroleague.net/v2/competitions/E/seasons/E2023/people?limit=2000 changing the start year for 2010 through 2023 as season2010.tmp through season2023.tmp. Run node data.cjs. Raw responses are excluded from git.

## Development

Run npm ci and npm test. npm run smoke starts a temporary server on port 43761 and tests two Chrome clients (installed Chrome required). Set URL to test an existing instance instead. Fonts are bundled under their respective OFL licenses.

The server binds to loopback by default. HOST and PORT override the binding. Rooms live in one Node process, expire after an hour of inactivity and disappear on restart. Only 501 variants support network play. Results remain in local storage. No user accounts, public leaderboards or persistent room database. Use HTTPS, rate limiting and persistent storage before production use.
