# Buzzer Rivals
Open index.html in Chrome. No build or server needed. Serbian local prototype.

Euro 501 supports two players on one device or solo practice. First-round box scores are multiplied by the displayed factor. Both players get equal turns. After 12 rounds the lowest score wins, equal scores draw. Checkout may use a custom multiplier. Grid rotates daily at midnight UTC and can be replayed.

Data: EuroLeague 2023/24, round 1. To regenerate players.js, download https://live.euroleague.net/api/Boxscore?gamecode=1&seasoncode=E2023 for game codes 1 through 9 as 1.tmp through 9.tmp and run node data.cjs. Check redistribution terms before publication.

Run npm install --no-save playwright-core and node smoke.cjs with Chrome installed to smoke-test.
