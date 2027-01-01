const fs=require('fs'),players=[]
for(let i=1;i<=9;i++)for(let t of JSON.parse(fs.readFileSync(i+'.tmp')).Stats)for(let p of t.PlayersStats){
if(!parseInt(p.Minutes.replace(':',''),10))continue
players.push([p.Player.split(', ').reverse().join(' ').toLowerCase().replace(/(^|[ -])\p{L}/gu,c=>c.toUpperCase()),p.Team,+p.Dorsal,p.Points,p.TotalRebounds,p.Assistances,p.FieldGoalsMade3,p.Steals,p.BlocksFavour,parseInt(p.Minutes)])
}
fs.writeFileSync('players.js','const P='+JSON.stringify(players))
console.log(players.length,players.slice(0,3),players.filter(p=>p[0].includes('Micic')))
