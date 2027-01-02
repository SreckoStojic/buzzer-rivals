const assert=require("node:assert/strict");
const {create,act,format501}=require("./engine");
const players=require("./players");
const game=create(["One","Two"],301,"blitz");
act(game,game.who,{type:"ready"},players,0);
assert.equal(game.until,10000);
assert.equal(act(game,game.who,{type:"bonus"},players,1),false);
assert.equal(format501("series").total,501);
(async()=>{
 const b=await require("playwright-core").chromium.launch({channel:"chrome"});
 try{
 for(const width of [320,390,1366]){
 const p=await b.newPage({viewport:{width,height:780}});
 p.setDefaultTimeout(4000);
 const errors=[];
 p.on("pageerror",e=>errors.push(e.message));
 await p.goto(process.env.URL||require("node:url").pathToFileURL(process.cwd()+"/index.html").href);
 await p.click(".tiles .tile:nth-child(4)");
 await p.selectOption("#total","blitz");
 await p.check("#coach");
 await p.click("section .go");
 await p.waitForSelector("#clock");
 assert(+await p.innerText("#clock")<=10);
 await p.click("#q");
 await p.locator("#opts button").first().click();
 await p.waitForSelector("#preview");
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 if(width===390)await p.screenshot({path:"coach.tmp",type:"png"});
 await p.click("#preview .go");
 await p.waitForSelector(".lastPlay");
 assert.equal(await p.locator(".formStrip .hit,.formStrip .miss").count(),1);
 assert.deepEqual(errors,[]);
 console.log("Blitz and coach OK",width);
 await p.close();
 }
 }finally{await b.close()}
})();
