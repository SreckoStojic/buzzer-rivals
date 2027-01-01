const fs=require("node:fs"),{setTimeout:sleep}=require("node:timers/promises")
process.chdir(__dirname)
async function download(){
let delay=60000
for(const g of require("./league.json").games){
 const [y,n]=g,file="box-"+y+"-"+n+".tmp"
 if(g[7]==null||fs.existsSync(file))continue
 while(true){
 await sleep(4000)
 try{
 const r=await fetch("https://api-live.euroleague.net/v2/competitions/E/seasons/E"+y+"/games/"+n+"/stats",{headers:{Accept:"application/json"},signal:AbortSignal.timeout(30000)})
 const raw=(await r.text()).trim()
 if(r.status===404){console.log("missing",file);break}
 if(!r.ok||raw.includes("error code: 1015")){
 const retry=r.headers.get("retry-after")
 const wait=Math.max(delay,Number(retry)*1000||Date.parse(retry)-Date.now()||0)
 console.log(new Date(),file,r.status,"pause",wait)
 await sleep(wait)
 delay=Math.min(delay*2,3600000)
 continue
 }
 if(!raw.startsWith("<ClubsGameStatsModel")&&!JSON.parse(raw).local){console.log("empty",file);break}
 fs.writeFileSync(file+".part.tmp",raw)
 fs.renameSync(file+".part.tmp",file)
 console.log(new Date(),file)
 delay=60000
 break
 }catch(e){console.log(file,e.name);await sleep(delay);delay=Math.min(delay*2,3600000);if(e instanceof SyntaxError)break}
 }
}
}
download()
