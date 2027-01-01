const {chromium}=require("playwright-core")
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:375,height:812}})
p.setDefaultTimeout(2500)
p.on('pageerror',console.error)
await p.goto(require('url').pathToFileURL(process.cwd()+'/index.html').href)
await p.click('.go');await p.click('.go')
console.log(await p.evaluate(()=>{let rounds=0;while(document.querySelector('#clock')&&rounds++<25){let [k,m]=score[order]<=50?document.querySelector('#category').value.split(' × ').map((s,i)=>i?+s:stats.indexOf(s)):cat;choose(available.filter(p=>p[k]*m<=score[order]).sort((a,b)=>b[k]-a[k])[0]);if(document.querySelector('.go').innerText.includes('Nastavi'))document.querySelector('.go').click()}return [score,rounds]}))
console.log(await p.evaluate(()=>{higher();choose(true);guess();choose(null);grid();chooseCell(0);choose(available[0]);return [document.querySelectorAll('.matrix button').length,document.body.scrollWidth]}))
}finally{await b.close()}
})()
