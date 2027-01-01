const $=s=>document.querySelector(s), main=$('main'),rand=a=>a[Math.floor(Math.random()*a.length)]
const clubs={RED:'Zvezda',PAR:'Partizan',MCO:'Monako',MAD:'Real',BAR:'Barselona',PAN:'Panatinaikos',OLY:'Olimpijakos',ULK:'Fener',MIL:'Milano',TEL:'Makabi',BAS:'Baskonija',ASV:'Asvel',BER:'Alba',PAM:'Valensija',VIR:'Virtus',IST:'Efes',ZAL:'Žalgiris',MUN:'Bajern'}
const stats=['Ime','Klub','Broj na dresu','Poeni','Skokovi','Asistencije','Trojke','Ukradene lopte','Blokade','Celi minuti']
let timer,choose,available,score,names,turn,order,used,round,cat,log,mode,deadline
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'dj')
function home(){
clearInterval(timer)
main.innerHTML='<section class="hero"><svg class="ball" viewBox="0 0 204 204"><circle cx="102" cy="102" r="100" fill="#ff7639"/><path d="M2 102H202M102 2V202M41 22Q140 102 41 182M163 22Q64 102 163 182" stroke="#271d21" stroke-width="5" fill="none"/></svg><small>01 / DUEL NA ISTOM UREĐAJU</small><h1>EURO 501</h1><p>Odaberi košarkaša. Oduzmi njegov učinak. Stigni tačno do nule.</p><button class="go" onclick="setup()">Pokreni duel →</button></section><div class="grid"><button onclick="higher()">↑ ↓ &nbsp; Više ili manje</button><button onclick="guess()">? &nbsp; Pogodi igrača</button><button onclick="grid()">▦ &nbsp; Dnevna mreža</button><button onclick="setup(true)">◎ &nbsp; Solo trening</button></div>'
}
function picker(pool,cb){
available=pool;choose=cb
$('#pick').innerHTML='<input id="q" placeholder="Ime ili prezime…" oninput="filterNames()"><div id="opts"></div>'
filterNames()
}
function filterNames(){
$('#opts').innerHTML=available.filter(p=>clean(p[0]).includes(clean($('#q').value))).map(p=>'<button onclick="choose(P['+P.indexOf(p)+'])">'+p[0]+'</button>').join('')||'Nema rezultata'
}
function setup(solo=false){
mode=solo
main.innerHTML='<section><small>EURO 501 / '+(solo?'TRENING':'DUEL')+'</small><h2>Ko igra?</h2><input id="one" maxlength="16" placeholder="Igrač 1">'+(solo?'':'<input id="two" maxlength="16" placeholder="Igrač 2">')+'<select id="total"><option>301</option><option selected>501</option><option>1001</option></select><p>24 sekunde po potezu. Učinak se množi prikazanim brojem. Pređeš li nulu, rezultat ostaje isti. Košarkaš se koristi jednom. Posle 12 rundi odlučuje blizina nuli. Oba igrača imaju isti broj pokušaja.</p><button class="go" onclick="start()">Počni →</button></section>'
}
function start(){
names=(mode?['#one']:['#one','#two']).map((id,i)=>$(id).value.replace(/[<>&]/g,'').trim()||'Igrač '+(i+1))
score=names.map(()=>+$('#total').value);turn=0;order=mode?0:rand([0,1]);used=[];round=1;log=[];play()
}
const board=()=>'<div class="'+(mode?'':'grid')+'">'+names.map((n,i)=>'<div class="score '+(i===order?'active':'')+'">'+n+'<strong>'+score[i]+'</strong></div>').join('')+'</div>'
function play(){
let left=score[order],pool=P.filter(p=>!used.includes(p))
if(!turn)cat=rand([[3,10],[4,20],[5,25],[9,5],[6,40]])
let choices=left>50?[cat]:[]
if(left<=50){
for(let m of [1,2,3,5,10,15,20,25,4,6,7,8,9,left])for(let k of [3,4,5,6,7,8,9,2])if(pool.some(p=>p[k]*m===left)&&!choices.some(c=>c[0]===k))choices.push([k,m])
choices=choices.slice(0,3)
}
let index=0
main.innerHTML=board()+'<section><div class="row"><small>RUNDA '+round+' / 12 • '+names[order]+'</small><span id="clock">24</span></div><h2>'+(left<=50?'Završnica · '+left:stats[cat[0]]+' × '+cat[1])+'</h2>'+(left<=50?'<select id="category">'+choices.map(([k,m])=>'<option>'+stats[k]+' × '+m+'</option>').join('')+'</select>':'')+'<p>Evroliga 2023/24 · prvo kolo</p><div id="pick"></div></section>'+log.join('<br>')
if($('#category'))$('#category').onchange=e=>index=e.target.selectedIndex
deadline=Date.now()+24000
timer=setInterval(()=>{let t=Math.ceil((deadline-Date.now())/1000);$('#clock').textContent=t;if(t<=0)finish(null)},100)
picker(pool,finish)
function finish(p){
clearInterval(timer)
if(Date.now()>=deadline)p=null
let [k,m]=choices[index],v=p?p[k]*m:0
if(p)used.push(p)
if(v<=left)score[order]-=v
let msg=names[order]+' · '+(p?p[0]+' · '+stats[k]+' '+p[k]+' × '+m+' = '+v+(v>left?' · BUST':''):'Vreme je isteklo')
log.unshift(msg)
turn++
let end=turn===names.length&&(score.includes(0)||round===12)
if(turn===names.length){turn=0;round++}
order=(order+1)%names.length
let title=end?(mode?(score[0]?'Kraj treninga':'Pogodak!'):score[0]===score[1]?'Nerešeno':names[score[0]<score[1]?0:1]+' pobeđuje!'):'Sledeći igra '+names[order]
main.innerHTML=board()+'<section><b>'+msg+'</b><h2>'+title+'</h2><button class="go" onclick="'+(end?'setup(mode)':'play()')+'">'+(end?'Revanš':'Nastavi')+' →</button></section>'+log.slice(1).join('<br>')
}
}
function higher(a=rand(P),n=0,last=''){
let k=rand([3,4,5,6,9]),b=rand(P.filter(p=>p[k]!==a[k]))
main.innerHTML='<section><small>NIZ · '+n+'</small><h2>'+stats[k]+'</h2><p>'+last+'</p>'+a[0]+'<strong>'+a[k]+'</strong><p>Da li je '+b[0]+' imao više ili manje?</p><div class="grid"><button onclick="choose(true)">↑ Više</button><button onclick="choose(false)">↓ Manje</button></div></section>'
choose=up=>{
let msg=b[0]+' · '+stats[k]+' '+b[k]
if(up===(b[k]>a[k]))higher(b,n+1,msg)
else main.innerHTML='<section><small>KRAJ NIZA</small><h2>'+n+' tačnih</h2><p>'+msg+'</p><button onclick="higher()">Ponovi</button></section>'
}
}
function guess(n=0,pts=0,last=''){
let a=rand(P),i=0,clues=[clubs[a[1]],'Skokovi · '+a[4],'Asistencije · '+a[5],'Poeni · '+a[3],'Dres · '+a[2]]
function show(){
main.innerHTML='<section><small>POGODI IGRAČA · '+(n+1)+'/5 · '+pts+' PTS</small><p>'+last+'</p><h2>'+clues.slice(0,i+1).join(' / ')+'</h2><button onclick="choose(null)">'+(i<4?'Novi trag':'Predaj se')+' · '+(100-i*20)+' pts</button><div id="pick"></div></section>'
picker(P,p=>{
if(p!==a&&++i<5)return show()
pts+=p===a?100-i*20:0
let msg=(p===a?'Tačno! ':'Rešenje · ')+a[0]
if(n<4)guess(n+1,pts,msg)
else main.innerHTML='<section>'+msg+'<h2>'+pts+' / 500</h2><button onclick="guess()">Ponovi</button></section>'
})
}
show()
}
function grid(){
let day=Math.floor(Date.now()/86400000),teams=Object.keys(clubs),cols=['10+ poena','3+ skoka','1+ asist.'],ok=(p,j)=>[p[3]>=10,p[4]>=3,p[5]>=1][j]
let rows=teams.slice(day%18).concat(teams.slice(0,day%18)).filter(t=>{
let solve=(j,u)=>j===3||P.some(p=>p[1]===t&&ok(p,j)&&!u.includes(p)&&solve(j+1,[...u,p]))
return solve(0,[])
}).slice(0,3)
let cells=Array(9).fill(''),taken=[],tries=9,msg=''
function draw(){
main.innerHTML='<section><small>DNEVNA MREŽA · '+tries+' POKUŠAJA</small><h2>'+taken.length+' / 9</h2><div class="matrix">'+cells.map((c,i)=>'<button '+(c||!tries?'disabled':'')+' onclick="chooseCell('+i+')">'+clubs[rows[Math.floor(i/3)]]+'<br>'+cols[i%3]+'<br><b>'+(c||'+')+'</b></button>').join('')+'</div><p>'+msg+'</p><div id="pick"></div></section>'
}
window.chooseCell=i=>{
document.querySelectorAll('.matrix button').forEach((e,j)=>e.classList.toggle('active',i===j))
picker(P.filter(p=>!taken.includes(p)),p=>{
tries--;msg=p[0]
if(p[1]===rows[Math.floor(i/3)]&&ok(p,i%3)){cells[i]=p[0];taken.push(p);msg+=' ✓'}else msg+=' ✗'
if(!tries)msg+=' · Kraj igre'
draw()
})
}
draw()
}
home()
