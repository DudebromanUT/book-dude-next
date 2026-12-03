/* The Millcreek Trail: a homemade family game. The family's 1862 ancestors (and their terrier, cat and a blanket that
 * seems to be alive) cross from San Francisco to Millcreek in the Salt Lake Valley.
 * In Book Dude it keeps everything through the arcade (../arcade.js), apart for each player: the trip in progress
 * ('trip'), this device's hall of fame ('hof'), and the best finish under 'records' as { player: { trip: { stars, score } } }
 * for the family scoreboard. Stars: 3 if the whole party makes it, 2 if both grown-ups do, 1 for making it at all. */
'use strict';
const $=s=>document.querySelector(s);
// The scene is drawn in 320 x 150 coordinates. The hunt alone runs at double resolution (640 x 300, with half-pixel
// detail); everything else keeps the original 320 x 150 pixels.
const cv=$('#scene'),g=cv.getContext('2d');g.imageSmoothingEnabled=false;
let RES=1;
function setRes(n){if(RES===n)return;RES=n;cv.width=320*n;cv.height=150*n;g.setTransform(n,0,0,n,0,0);g.imageSmoothingEnabled=false}
const P=$('#panel');
const R=(a,b)=>a+Math.random()*(b-a),RI=(a,b)=>Math.floor(R(a,b+1)),ch=p=>Math.random()<p,pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const LM=[{n:'San Francisco, California',m:0,t:'town'},{n:'San Joaquin River crossing',m:95,t:'river',ferry:5,dp:[2.5,6]},{n:'Fort Tejon',m:330,t:'fort'},{n:'Cajon Pass',m:450,t:'mark'},{n:'Mojave River crossing',m:500,t:'river',dp:[.5,2.2]},{n:'Las Vegas Springs',m:720,t:'mark'},{n:'Virgin River crossing',m:850,t:'river',dp:[1.5,4]},{n:'St. George',m:880,t:'fort'},{n:'Zion Canyon',m:925,t:'mark'},{n:'Beaver River crossing',m:1030,t:'river',dp:[1,3]},{n:'Beaver',m:1040,t:'fort'},{n:'Mineral Mountains',m:1075,t:'mark'},{n:'Sevier River crossing',m:1130,t:'river',dp:[2,5]},{n:'Fillmore',m:1175,t:'fort'},{n:'Mount Nebo',m:1240,t:'mark'},{n:'Provo and Utah Lake',m:1290,t:'fort'},{n:'Jordan River crossing',m:1320,t:'river',ferry:3,dp:[2,5]},{n:'Millcreek, Utah Territory',m:1345,t:'end'}];
const DEF=[{n:'Dadam',now:'Adam',k:'human',l:'wagon leader'},{n:'Katrina',now:'Kristina',k:'human',l:'his wife'},{n:'Addie',now:'Maddy',k:'human',l:'their daughter'},{n:'Mabel',now:'Maple',k:'dog',l:'Welsh terrier'},{n:'Twig',now:'Fig',k:'cat',l:'cat'},{n:'Gigi',now:'BB',k:'blanket',l:'sentient blanket'}];
const DIS={human:['dysentery','cholera','measles','typhoid','a fever','exhaustion','a broken arm'],dog:['porcupine quills','something questionable they ate','a thorn in the paw'],cat:['a hairball','a grudge against the oxen','a bad attitude'],blanket:['frayed edges','a bad case of burrs','soggy corners','an existential crisis']};
const PROF={banker:{n:'Banker from Boston',cash:1600,mult:1},carpenter:{n:'Carpenter from Ohio',cash:800,mult:2},farmer:{n:'Farmer from Illinois',cash:400,mult:3}};
const PACE=[['Steady',1,'8 hours a day, easy on everyone'],['Strenuous',1.4,'12 hours a day, tiring'],['Grueling',1.8,'16 hours a day, hard on health']];
const RAT=[['Filling',3,'meals are large and generous'],['Meager',2,'meals are small but adequate'],['Bare bones',1,'meals are very small, everyone stays hungry']];
const ITEMS=[{k:'oxen',n:'Oxen',u:'yoke of 2',p:40,per:2},{k:'food',n:'Food',u:'25 lbs',p:5,per:25},{k:'clothes',n:'Clothing',u:'set',p:10,per:1},{k:'bullets',n:'Bullets',u:'box of 20',p:2,per:20},{k:'wheel',n:'Wagon wheel',u:'each',p:10,per:1},{k:'axle',n:'Wagon axle',u:'each',p:10,per:1},{k:'tongue',n:'Wagon tongue',u:'each',p:10,per:1}];
const VAL={oxen:20,food:.2,clothes:10,bullets:.1,wheel:10,axle:10,tongue:10};
const UNIT={oxen:'oxen',food:'lbs of food',clothes:'sets of clothes',bullets:'bullets',wheel:'wagon wheel',axle:'wagon axle',tongue:'wagon tongue'};
const SPD={plains:20,hills:17,mountains:11,desert:15,redrock:13,forest:13};
let S=null,H={},mode='idle',off=0,last=0,hunt=null,timer=null,tombInfo=null;
const ARCADE=window.BookDudeArcade.open('millcreek-trail');
// Each trip gets its own id when it starts, and each save the time it was saved, so when her trip travels between her
// devices (docs/app/games.js) the newest one is kept (core.js trailMerge).
const tripId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const save=()=>{S.saved=Date.now();ARCADE.set('trip',S)};
const load=()=>ARCADE.get('trip');
const dateStr=()=>{const d=new Date(S.t);return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`};
const month=()=>new Date(S.t).getUTCMonth();
const alive=()=>S.party.filter(m=>m.alive);
const humans=()=>alive().filter(m=>m.kind==='human');
const who=k=>{const m=S.party.find(p=>p.kind===k);return m&&m.alive?m:null};
const nextLM=()=>LM[S.li+1];
const terrain=(mi=S?S.miles:0)=>mi<330?'plains':mi<480?'mountains':mi<850?'desert':mi<1000?'redrock':mi<1240?'hills':'mountains';
const hpWord=h=>h>=75?'good':h>=50?'fair':h>=25?'poor':'very poor';
const screen=(html,h)=>{P.innerHTML=html;P.querySelectorAll('[data-hp]').forEach(i=>{i.style.width=i.dataset.hp+'%'});H=h||{};const f=P.querySelector('button.pri');if(f&&mode!=='going')f.focus({preventScroll:true})};
P.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(H[b.id])H[b.id](b);else if(H.any)H.any(b)});
const say=(t,next)=>screen(`<div class="msg">${esc(t)}</div><div class="btns"><button class="pri" id="ok">Continue</button></div>`,{ok:next});
function runQ(q,done){
  if(S&&!S.over&&!humans().length)return gameOver();
  if(!q.length){save();return done()}
  const x=q.shift();
  if(x&&x.tomb)tomb(x.tomb,()=>runQ(q,done));else say(x,()=>runQ(q,done));
}
const partyHTML=()=>`<div class="party">${S.party.map(m=>`<div class="mem ${m.alive?'':'dead'}"><div><span class="nm">${esc(m.n)}</span> <span class="small">${esc(m.l)}</span></div>${m.alive?`<div class="bar"><i data-hp="${Math.round(m.hp)}" class="${m.hp<30?'hp-bad':m.hp<60?'hp-mid':'hp-good'}"></i></div><div class="small">${m.sick?esc(m.sick.d):m.ride?'riding in the wagon':'health '+hpWord(m.hp)}</div>`:`<div class="small">rests on the trail</div>`}</div>`).join('')}</div>`;

function setup(){
  stopGo();mode='idle';S=null;const sv=load();
  screen(`<div class="msg">The year is 1862. Dadam and Katrina, your great great great great grandparents, sailed from Liverpool, rounded Cape Horn, and have just stepped off a clipper ship in San Francisco with their daughter Addie, Mabel the terrier, Twig the cat, and Gigi, a blanket that seems to be alive. They are bound for Millcreek in the Salt Lake Valley, 1,345 miles away by the southern route through Utah Territory.
If they don't make it, neither do you.</div>
  <div class="grid mt8"><label><span class="small">Occupation</span><select id="prof">${Object.entries(PROF).map(([k,v])=>`<option value="${k}">${v.n}, $${v.cash}</option>`).join('')}</select></label>
  <label><span class="small">Leave in</span><select id="mon">${[2,3,4,5,6].map(i=>`<option value="${i}"${i===3?' selected':''}>${MON[i]}</option>`).join('')}</select></label>
  <label><span class="small">Mode</span><select id="mode"><option value="classic">Classic: travelers can die</option><option value="gentle">Gentle: worn out travelers ride in the wagon</option></select></label></div>
  <p class="small">Bankers start rich. Farmers start poor but score triple. Leave too late and the Mojave will bake you. Leave too early and the Utah passes are still full of snow.</p>
  <div class="btns"><button class="pri" id="go">Start the journey</button>${sv&&!sv.over?'<button id="cont">Continue saved trip</button>':''}<button id="hof">Hall of fame</button></div>`,
  {go:()=>{const pr=$('#prof').value;S={id:tripId(),party:DEF.map(d=>({n:d.n,kind:d.k,l:d.l,hp:100,sick:null,alive:true,ride:false})),prof:pr,cash:PROF[pr].cash,mode:$('#mode').value,t:Date.UTC(1862,+$('#mon').value,1),miles:0,li:0,forts:0,oxen:0,food:0,clothes:0,bullets:0,wheel:0,axle:0,tongue:0,pace:0,rat:0,log:[],weather:'clear',over:false,pend:null};
    say(`Before leaving, ${S.party[0].n} should stock up at a San Francisco outfitter before heading inland. You have $${S.cash.toFixed(2)}.\n\n(That big red bridge in the picture? It won't be built for another 75 years. Don't tell ${S.party[0].n}.)`,()=>store(true))},
   cont:()=>{S=sv;resume()},hof:showHof});
}
// A trip saved while the wagon was rolling comes back stopped (the clock that moved it didn't survive the reload).
function resume(){if(!S.id)S.id=tripId();S.going=false;S.photoNow=null;S.sightNow=null;if(S.pend==='river')river();else menu()}
function have(k){return k==='food'?Math.round(S.food)+' lbs':S[k]}
function store(first){
  mode='idle';const f=1+.15*S.forts,cart={};ITEMS.forEach(i=>cart[i.k]=0);
  const render=()=>{const total=ITEMS.reduce((s,i)=>s+cart[i.k]*i.p*f,0);
    screen(`<div class="msg">${esc(LM[S.li].n)} store. You have <b>$${S.cash.toFixed(2)}</b>.</div>${first?'<p class="small">Suggested: 3 or 4 yokes of oxen, at least 500 lbs of food, 2 sets of clothes per person, a few boxes of bullets, and a spare of each wagon part.</p>':''}
    ${ITEMS.map(i=>`<div class="row"><span>${i.n} <span class="small">$${(i.p*f).toFixed(2)} per ${i.u}, have ${have(i.k)}</span></span><span class="qty"><button data-m="${i.k}" aria-label="Fewer ${i.n}">&minus;</button><span class="num">${cart[i.k]}</span><button data-p="${i.k}" aria-label="More ${i.n}">+</button></span></div>`).join('')}
    <div class="row"><span>Total</span><b class="num ${total>S.cash?'over':'ok'}">$${total.toFixed(2)}</b></div>
    <div class="btns"><button class="pri" id="buy"${total>S.cash||!total?' disabled':''}>Buy</button><button id="lv">${first?'Hit the trail':'Leave the store'}</button></div>`,
    {any:b=>{const k=b.dataset.p||b.dataset.m;if(!k)return;cart[k]=Math.max(0,cart[k]+(b.dataset.p?1:-1));render();P.querySelector(`[data-${b.dataset.p?'p':'m'}="${k}"]`).focus()},
     buy:()=>{ITEMS.forEach(i=>{S[i.k]+=cart[i.k]*i.per;cart[i.k]=0});S.cash=Math.max(0,S.cash-total);save();render()},
     lv:()=>{if(first&&S.oxen<1)return say('You cannot pull a wagon without oxen. Buy at least one yoke.',render);save();menu()}})};
  render();
}
function menu(){
  if(S.over)return;
  const n=nextLM(),L=LM[S.li],atFort=L.t==='fort'&&S.miles===L.m;
  mode=S.going?'going':'menu';
  screen(`<div class="grid">
  <div>Date: <b>${dateStr()}</b></div><div>Weather: <b>${S.weather}</b></div>
  <div>Food: <b>${Math.round(S.food)} lbs</b></div><div>Oxen: <b>${S.oxen}</b></div>
  <div>Traveled: <b>${Math.round(S.miles)} mi</b></div><div>Next: <b>${esc(n.n)}, ${Math.round(n.m-S.miles)} mi</b></div>
  <div>Pace: <b>${PACE[S.pace][0]}</b></div><div>Rations: <b>${RAT[S.rat][0]}</b></div></div>
  ${partyHTML()}
  <div class="btns">${S.going?'<button class="pri" id="stop">Stop and size up the situation</button>':`<button class="pri" id="go">Continue on the trail</button>${atFort?'<button id="buy">Buy supplies</button><button id="talk">Talk to people</button>':''}<button id="sup">Supplies</button><button id="pace">Pace</button><button id="rat">Rations</button><button id="rest">Rest</button><button id="hunt">Hunt</button><button id="trade">Trade</button><button id="quit">Quit</button>`}</div>
  <div class="log">${S.log.slice(-8).reverse().map(esc).join('<br>')}</div>`,
  {go:startGo,stop:()=>{stopGo();menu()},buy:()=>store(false),talk,sup:supplies,pace:()=>choose('pace',PACE),rat:()=>choose('rat',RAT),rest,hunt:startHunt,trade,quit:()=>screen('<div class="msg">Quit this trip? It stays saved so you can come back to it.</div><div class="btns"><button class="pri" id="y">Back to the start screen</button><button id="n">Keep playing</button></div>',{y:setup,n:menu})});
}
function choose(key,opts){screen(`<div class="msg">Choose ${key==='pace'?'a pace':'rations'}:</div>${opts.map((o,i)=>`<div class="row"><span>${o[0]} <span class="small">${o[2]}</span></span><button id="o${i}"${S[key]===i?' class="pri"':''}>${S[key]===i?'Current':'Pick'}</button></div>`).join('')}<div class="btns"><button id="back">Back</button></div>`,{any:b=>{if(b.id[0]==='o'){S[key]=+b.id.slice(1);save();menu()}},back:menu})}
function supplies(){screen(`<div class="msg">Your supplies</div>${ITEMS.map(i=>`<div class="row"><span>${i.n}</span><span class="num">${have(i.k)}</span></div>`).join('')}<div class="row"><span>Money</span><span class="num">$${S.cash.toFixed(2)}</span></div><div class="btns"><button class="pri" id="back">Back</button></div>`,{back:menu})}
function talk(){const d=who('dog'),c=who('cat'),b=who('blanket');say(pick(['A freighter says: carry extra water across the Mojave, and travel it in spring if you can.','A settler says: ford only where the water is under 3 feet. The Sevier looks lazy but it is deeper than it looks.','A woman at the store says: the Wasatch gets snow by October. Do not dawdle.','A miner says: grueling pace gets you there sooner, if it does not get you first.','A boy asks if '+(b?b.n:'your blanket')+' is haunted. You decline to answer.',(d?d.n+' makes friends with the town dogs.':'The town dogs bark at the wagon.')+' Everyone seems to know the way to the Salt Lake Valley but you.','A hunter says: elk make the best hunting, but you can only carry 100 lbs back to the wagon.',(c?c.n+' inspects the town and is not impressed.':'A traveler says Mount Nebo means the valley is close.'),'Someone hears '+(S.party[0].alive?S.party[0].n:'your family')+"'s accent and asks for news from England. You tell them everything you can remember."]),menu)}

let qGo=[];
function startGo(){if(S.oxen<1)return say('You have no oxen to pull the wagon. Try trading for some.',menu);S.going=true;menu();timer=setInterval(tick,520)}
function stopGo(){if(timer)clearInterval(timer);timer=null;if(S)S.going=false}
function tick(){const q=[],arrived=day(true,q);save();if(q.length||arrived){stopGo();runQ(q,()=>arrived?arrive():menu())}else menu()}
function day(travel,q,resting){
  S.t+=864e5;
  const mo=month(),ter=terrain();
  const cold=[11,0,1,2].includes(mo)||(ter==='mountains'&&[3,9,10].includes(mo));
  const hot=(['desert','redrock'].includes(ter)&&[5,6,7,8].includes(mo))||([6,7].includes(mo)&&ter!=='mountains');
  S.weather=cold?(ch(.35)?'snow':pick(['cold','cold','cloudy'])):hot?pick(['hot','hot','clear']):ch(mo<6?.25:.12)?'rain':pick(['clear','clear','cloudy','warm']);
  const Hn=humans().length,dog=who('dog'),cat=who('cat'),bb=who('blanket');
  const need=Hn*RAT[S.rat][1]+(dog?1:0)+(cat?.5:0);
  const starving=S.food<need;
  if(starving&&S.food>0)q.push('You have run out of food!');
  S.food=Math.max(0,S.food-need);
  const chilly=(S.weather==='snow'||S.weather==='cold')&&S.clothes<Hn*2;
  for(const m of alive()){
    let d=0;
    if(m.kind!=='blanket'){d+=[1,-.5,-2][S.rat];if(starving)d-=6;if(S.weather==='hot')d-=ter==='desert'?2:.5}
    if(travel)d-=[0,1.5,3.5][S.pace];
    if(chilly)d-=(bb&&m!==bb)?1.5:3;
    if(resting)d+=4;
    if(m.sick){d-=m.sick.sev;if(ch(resting?.3:.12)){q.push(`${m.n} is feeling better.`);m.sick=null}}
    else if(ch(.02+(S.rat===2?.015:0)+(S.pace===2?.015:0)+(m.hp<40?.02:0)+(starving?.03:0))){m.sick={d:pick(DIS[m.kind]),sev:RI(2,4)};q.push(`${m.n} has ${m.sick.d}.`)}
    m.hp=clamp(m.hp+d,0,100);
    if(m.ride&&m.hp>50){m.ride=false;q.push(`${m.n} is well enough to walk again.`)}
    if(m.hp<=0)down(m,q,m.sick?m.sick.d:starving?'starvation':'exhaustion');
  }
  if(!travel)return false;
  const n=nextLM(),liv=alive(),avg=liv.reduce((s,m)=>s+m.hp,0)/Math.max(1,liv.length),riders=liv.filter(m=>m.ride).length;
  let mi=SPD[ter]*PACE[S.pace][1]*(.4+.6*Math.min(1,S.oxen/6))*(.7+.3*avg/100)*(1-.08*riders);
  if(S.weather==='snow')mi*=.5;if(S.weather==='rain')mi*=.85;if(S.oxen<1)mi=0;
  S.miles+=mi;
  if(ch(.13))event(q);
  S.miles=Math.min(n.m,S.miles);
  return S.miles>=n.m;
}
function down(m,q,cause){
  if(S.mode==='gentle'){m.hp=12;m.sick=null;if(!m.ride){m.ride=true;q.push(`${m.n} is worn out and climbs into the wagon to ride for a while.`)}return}
  m.alive=false;m.cause=cause;S.log.push(`${dateStr()}: ${deathLine(m)}`);q.push({tomb:m});
}
const deathLine=m=>({human:`${m.n} has died of ${m.cause}.`,dog:`${m.n} has gone to the great dog park in the sky.`,cat:`${m.n} has used up the ninth life.`,blanket:`${m.n} has unraveled for good.`})[m.kind];
function lose(d,q){for(let i=0;i<d;i++)day(false,q)}
const EV=[
  q=>{const p=pick(['wheel','axle','tongue']);if(S[p]>0){S[p]--;return `A wagon ${p} broke. You replaced it with your spare.`}const d=RI(2,4);lose(d,q);return `A wagon ${p} broke and you have no spare. ${S.party[0].alive?S.party[0].n:'Someone'} rigs a fix out of cottonwood. Lost ${d} days.`},
  ()=>{if(S.oxen<2)return null;S.oxen--;return 'One of the oxen wandered off in the night.'},
  ()=>{const f=Math.min(Math.round(S.food),RI(20,60));if(!f)return null;S.food-=f;return `A thief came in the night and took ${f} lbs of food.`},
  ()=>{const f=RI(10,30);S.food+=f;return `You found wild berries. Added ${f} lbs of food.`},
  ()=>{alive().forEach(m=>{if(m.kind!=='blanket')m.hp=clamp(m.hp-8,1,100)});return 'Bad water. Everyone feels a little queasy.'},
  q=>{const d=RI(1,3);lose(d,q);return `You lost the trail. Lost ${d} day${d>1?'s':''}.`},
  ()=>{if(!S.clothes)return null;S.clothes--;return 'A hailstorm shredded a set of clothes left drying on the wagon.'},
  ()=>{const m=pick(humans());if(!m)return null;m.hp=clamp(m.hp-20,1,100);return `${m.n} was bitten by a snake.`},
  ()=>{const d=who('dog');if(!d)return null;const f=RI(20,50),b=RI(10,30);S.food+=f;S.bullets+=b;let s=`${d.n} sniffed out an abandoned wagon. You found ${f} lbs of food and ${b} bullets`;if(ch(.4)){const p=pick(['wheel','axle','tongue']);S[p]++;s+=` and a spare ${p}`}return s+'.'},
  ()=>{const d=who('dog');if(!d)return null;const m=pick(humans());if(!m)return null;m.hp=clamp(m.hp-3,1,100);return `${d.n} came back with a beard full of burrs. ${m.n} spent the evening picking them out.`},
  q=>{const d=who('dog');if(!d)return null;if(ch(.6)){S.food+=6;return `${d.n} chased down a jackrabbit. Added 6 lbs of food. Good dog.`}lose(1,q);return `${d.n} chased a jackrabbit over the horizon. Lost a day looking.`},
  q=>{const c=who('cat');if(!c)return null;return pick([()=>{const f=Math.min(Math.round(S.food),10);S.food-=f;return `${c.n} slept in the flour barrel. ${f} lbs of food ruined.`},()=>`${c.n} caught a mouse in the food barrel and saved the biscuits.`,()=>{lose(1,q);return `${c.n} sat on the map and would not move. Lost a day.`},()=>`${c.n} has claimed the top of the wagon as a throne.`,()=>{const b=who('blanket');return b?`${c.n} curled up on ${b.n} for a nap. ${b.n} seems honored.`:`${c.n} found a sunny spot on the wagon seat and refuses to share it.`},()=>`${c.n} gave the oxen a long green eyed stare. They walked a little faster.`])()},
  ()=>{const b=who('blanket');if(!b)return null;return pick([()=>{alive().forEach(m=>m.hp=clamp(m.hp+10,0,100));return `${b.n} wrapped everyone up on a freezing night. The whole party feels better.`},()=>{S.miles+=10;return `${b.n} told the oxen a ghost story. They walked 10 extra miles out of fear.`},()=>{b.hp=clamp(b.hp-15,1,100);return `${b.n} got snagged on sagebrush and is sulking.`},()=>`${b.n} has been staring at the horizon. Nobody knows what a blanket thinks about.`])()},
  ()=>{const m=S.party[1];if(!m.alive)return null;S.miles+=12;return `${m.n} spotted a shortcut along the creek. Gained 12 miles.`},
  q=>{const m=S.party[0];if(!m.alive)return null;lose(1,q);return `${m.n} was sure he knew a shortcut. He did not. Lost a day.`},
  q=>{if(terrain()!=='mountains'||!['snow','cold'].includes(S.weather))return null;const d=RI(2,4);lose(d,q);return `A blizzard. Lost ${d} days.`},
  ()=>{const p=RI(5,15);S.cash+=p;return `A traveler paid you $${p} to help fix their wagon.`},
  ()=>{if(terrain()!=='desert')return null;alive().forEach(m=>{if(m.kind!=='blanket')m.hp=clamp(m.hp-6,1,100)});let s='A long dry stretch with no water. Everyone is parched.';if(S.oxen>1&&ch(.4)){S.oxen--;s+=' One of the oxen collapsed from thirst.'}return s},
  q=>{if(terrain()!=='redrock')return null;const f=Math.min(Math.round(S.food),RI(15,50));S.food-=f;lose(1,q);return `A flash flood roared down the wash. You lost ${f} lbs of food and a day getting the wagon out.`},
  ()=>{if(S.miles<850||S.cash<2)return null;S.cash-=2;S.food+=25;return 'Settlers along the trail sold you a bushel of peaches for $2. Added 25 lbs of food.'},
  ()=>{const b=who('blanket');if(!b||terrain()!=='desert')return null;b.hp=clamp(b.hp-10,1,100);return `A dust devil nearly carried ${b.n} off to Arizona. ${b.n} is rattled.`},
  ()=>{const k=S.party[1];if(!k.alive)return null;alive().forEach(m=>m.hp=clamp(m.hp+5,0,100));return `${k.n} declares it is time for tea, desert or no desert. Everyone feels a bit better.`}
];
function event(q){for(let i=0;i<6;i++){const sub=[],r=pick(EV)(sub);if(r){q.push(r);S.log.push(`${dateStr()}: ${r}`);q.push(...sub);return}}}
const FL={'Fort Tejon':'An army post guarding the pass over the Tehachapi Mountains.','Cajon Pass':'The gap between the San Gabriel and San Bernardino Mountains. Beyond it lies the Mojave Desert.','Las Vegas Springs':'Cool springs and green meadows in the middle of the desert. Las Vegas means the meadows. Nobody can imagine anyone building a city here. (About 150 years later, somebody did. With a wave pool.)','St. George':'A brand new cotton mission among red cliffs and black lava. Welcome to Utah Territory.','Zion Canyon':'The Virgin River has carved a canyon of red and cream cliffs half a mile deep. Everyone stops talking for a while.','Beaver':'A brand new town at the foot of the Tushar Mountains, settled just six years ago. The creek is full of beaver dams, which is how it got its name.','Mineral Mountains':'Pale granite domes rise out of the sagebrush west of Beaver, cracked and rounded like giant loaves of bread.','Fillmore':'The territorial capital, with a sandstone statehouse that is only half finished.','Mount Nebo':'The tallest peak in the Wasatch Range, nearly 12,000 feet. The Salt Lake Valley is just beyond the next ridges.','Provo and Utah Lake':'The biggest freshwater lake in the territory, full of fish.'};
/* The family's own photos of the places on the trail, pixelated to the scene's size (160 x 75, drawn at double size).
   Arriving at one of these places (or taking its side trip) shows its photo while the story is on screen.
   New ones are made with scripts/pixelate.py. */
const PHOTO={'San Francisco, California':'img/san-francisco.png','San Joaquin River crossing':'img/san-joaquin-river.png','Fort Tejon':'img/fort-tejon.png','Mojave River crossing':'img/mojave-river.png','Las Vegas Springs':'img/las-vegas-springs.png','Virgin River crossing':'img/virgin-river.png','Mineral Mountains':'img/mineral-mountains.png','Mount Nebo':'img/mount-nebo.png','Sevier River crossing':'img/sevier-river.png','Fillmore':'img/fillmore.png','Hole in the Rock':'img/hole-in-the-rock.png','Zion Canyon':'img/zion.png','Bryce Canyon':'img/bryce.png','San Rafael Swell':'img/san-rafael-swell.png'};
const PIC={};for(const [n,src] of Object.entries(PHOTO)){const im=new Image();im.src=src;PIC[n]=im}
function showPhoto(n,next){S.photoNow=n;mode='photo';return()=>{S.photoNow=null;mode='menu';next()}}
function arrive(){
  S.li++;const L=LM[S.li];S.miles=L.m;S.log.push(`${dateStr()}: reached ${L.n}.`);save();
  if(L.t==='river'){S.pend='river';S.rv=null;return river()}
  if(L.t==='end')return finish();
  const after=PIC[L.n]?showPhoto(L.n,()=>offerSide(L.n)):()=>offerSide(L.n);
  if(L.t==='fort'){S.forts++;return say(`You have arrived at ${L.n}. ${FL[L.n]||''} You can buy supplies here.`,after)}
  say(`You have reached ${L.n}. ${FL[L.n]||''}`,after);
}
function drawPhoto(n){
  const im=PIC[n];if(!im||!im.complete||!im.naturalWidth)return drawTrail();
  g.imageSmoothingEnabled=false;g.drawImage(im,0,0,W,HH);
  const t=n.toUpperCase();g.font='13px VT323, monospace';g.textAlign='left';const w=g.measureText(t).width+12;
  g.fillStyle='rgba(26,18,12,.7)';g.fillRect(6,HH-20,w,15);g.fillStyle='#f0a030';g.fillText(t,12,HH-9);
}
/* Side trips: three sights off the main road, each offered once from a nearby stop. A detour costs days (and the
   food and health those days take), has a payoff and a risk, and adds SIDE_PTS to the score at the end. */
const SIDE_PTS=100;
const lead=()=>S.party[0].alive?S.party[0].n:'Someone',wife=()=>S.party[1].alive?S.party[1].n:'Someone';
const daughter=()=>S.party.find((m,i)=>i>1&&m.kind==='human');
const SIDE={
  'St. George':{k:'hole',n:'Hole in the Rock',days:8,
    ask:()=>`A cattleman in ${LM[S.li].n} tells of a crack in the canyon rim far to the east, where the land drops a thousand feet to the Colorado River. It is a hard, dry detour of about 8 days there and back.`,
    go:q=>{const p=pick(['wheel','axle','tongue']);
      q.push(`After days of bare slickrock you reach the rim. There is a narrow crack in the cliff, barely wider than a wagon, dropping all the way down to the river. ${lead()} says someday folks will be crazy enough to lower wagons down it. ${wife()} says nobody is that crazy.\n\n(In the winter of 1879, about 250 Mormon pioneers did exactly that, widening the crack by hand and lowering 80 wagons through it. In 1963 a dam turned the river at the bottom into Lake Powell.)`);
      if(S[p]>0){S[p]--;q.push(`The slickrock cracked a wagon ${p}. You used your spare.`)}else{lose(2,q);q.push(`The slickrock cracked a wagon ${p} and you have no spare. Lost 2 more days fixing it.`)}
      alive().forEach(m=>{if(m.kind!=='blanket')m.hp=clamp(m.hp-6,1,100)});q.push('There is almost no water out here. Everyone is parched.')}},
  'Beaver':{k:'bryce',n:'Bryce Canyon',days:4,
    ask:()=>`A shepherd in Beaver says that over the mountains to the east there is a canyon full of orange stone spires, like a city made of rock. It is a detour of about 4 days.`,
    go:q=>{const c=who('cat'),b=who('blanket'),f=RI(15,30);
      q.push(`The ground just ends, and below it are thousands of orange, pink and white stone spires called hoodoos.${c?` ${c.n} refuses to believe it.`:''} Everyone stands at the rim for a long time.`);
      alive().forEach(m=>m.hp=clamp(m.hp+10,0,100));S.food+=f;q.push(`Everyone feels better. You gathered ${f} lbs of pine nuts.`);
      if([9,10,11,0,1,2,3].includes(month())){if(b){q.push(`It is freezing at the rim at night. ${b.n} wraps everyone up.`)}else{alive().forEach(m=>m.hp=clamp(m.hp-8,1,100));q.push('It is freezing at the rim at night. Everyone shivers until morning.')}}
      q.push('(A settler named Ebenezer Bryce will move here in 1875. He will call it "a hell of a place to lose a cow.")')}},
  'Fillmore':{k:'swell',n:'San Rafael Swell',days:6,
    ask:()=>`A trapper in Fillmore tells of a giant wall of tilted rock to the east, with pictures painted on the canyon walls by people who lived there long, long ago. It is a detour of about 6 days.`,
    go:q=>{const d=who('dog');
      q.push(`The San Rafael Swell rises out of the desert like a giant rock wave, tipped on its side. At its edge is a valley full of stone goblins: red rock mushrooms with lumpy heads, hundreds of them, staring back. ${who('dog')?who('dog').n+' growls at one. It does not move.':'Nobody turns their back on them.'} In a narrow canyon you find painted figures on the walls, hundreds of years old. ${lead()} says we should leave them exactly as we found them. Everyone agrees.`);
      if(d){S.food+=RI(10,25);alive().forEach(m=>m.hp=clamp(m.hp+5,0,100));q.push(`${d.n} sniffed out a hidden spring and a jackrabbit. Cold water and dinner for everyone.`)}
      if(ch(.3)){const f=Math.min(Math.round(S.food),RI(20,60));S.food-=f;lose(1,q);q.push(`A flash flood roared down the canyon. You lost ${f} lbs of food and a day hauling the wagon to high ground.`)}}}
};
function offerSide(name){
  const x=SIDE[name];S.sights=S.sights||[];
  if(!x||S.sights.includes(x.k)||S.over)return menu();
  mode='idle';
  screen(`<div class="msg">${esc(x.n)}?\n${esc(x.ask())}</div><p class="small">Side trips cost days and food, but every one you see adds ${SIDE_PTS} points at the end.</p><div class="btns"><button class="pri" id="see">Take the detour</button><button id="skip">Stay on the trail</button></div>`,
  {see:()=>{S.sights.push(x.k);S.seen=(S.seen||[]).concat(x.k);S.sightNow=x.k;const q=[];lose(x.days,q);mode='sight';x.go(q);q.unshift(`You spend ${x.days} days on the detour to ${x.n}.`);S.log.push(`${dateStr()}: saw ${x.n}.`);runQ(q,()=>{S.sightNow=null;mode='menu';menu()})},
   skip:()=>{S.sights.push(x.k);S.log.push(`${dateStr()}: skipped ${x.n}.`);save();menu()}});
}
// A river with a photo shows it the whole time you decide how to cross, and while the crossing plays out.
function river(){
  const L=LM[S.li];if(PIC[L.n]){mode='photo';S.photoNow=L.n}else mode='idle';
  if(!S.rv)S.rv={w:RI(60,600),dp:+(R(L.dp[0],L.dp[1])+(month()<6?R(0,1.5):0)).toFixed(1)};save();
  const r=S.rv;
  screen(`<div class="msg">${esc(L.n)}\nThe river is ${r.w} feet across and ${r.dp} feet deep. What will you do?</div><div class="btns"><button id="ford">Ford the river</button><button id="caulk">Caulk the wagon and float</button>${L.ferry?`<button id="ferry">Take the ferry, $${L.ferry}</button>`:''}<button id="wait">Wait a day</button></div><p class="small">Fording is safest under 2.5 feet. Floating needs at least 2 feet of water.</p>${partyHTML()}`,
  {ford:()=>{const q=[];if(r.dp<2.5)q.push('You forded the river safely.');else if(r.dp<3.5){lose(1,q);q.unshift('You made it across, but the supplies got wet. Lost a day drying out.')}else tip(q,.12);cross(q)},
   caulk:()=>{const q=[];if(r.dp<2){lose(1,q);q.unshift('Too shallow. The wagon stuck in the mud and you had to dig it out. Lost a day.')}else if(ch(.8))q.push('You floated across safely.');else tip(q,.08);cross(q)},
   ferry:()=>{if(!L.ferry)return river();if(S.cash<L.ferry)return say('You cannot afford the ferry.',river);S.cash-=L.ferry;const q=[],d=RI(1,2);lose(d,q);q.unshift(`You waited ${d} day${d>1?'s':''} for the ferry, which carried you across safely.`);cross(q)},
   wait:()=>{const q=[];day(false,q,true);r.dp=+clamp(r.dp+R(-.6,.4),1,10).toFixed(1);runQ(q,river)}});
}
function tip(q,p){
  const f=Math.min(Math.round(S.food),RI(30,120)),b=Math.min(S.bullets,RI(20,100)),c=Math.min(S.clothes,RI(0,2));
  S.food-=f;S.bullets-=b;S.clothes-=c;let s=`The wagon tipped over in the current. You lost ${f} lbs of food, ${b} bullets and ${c} sets of clothes`;
  if(S.oxen>1&&ch(.3)){S.oxen--;s+=', and one ox was swept away'}q.push(s+'.');
  const bb=who('blanket');if(bb)q.push(`${bb.n} floated the whole way across, looking pleased.`);
  const cand=alive().filter(m=>m.kind!=='blanket');
  if(ch(p)&&cand.length){const m=pick(cand);if(S.mode==='gentle'){m.hp=clamp(m.hp-25,1,100);q.push(`${m.n} was swept downstream and pulled out, soaked and miserable.`)}else down(m,q,'drowning')}
}
function cross(q){S.pend=null;S.rv=null;runQ(q,()=>{S.photoNow=null;menu()})}
function finish(){
  S.over=true;stopGo();mode='end';
  const liv=alive(),pts=liv.reduce((s,m)=>s+(m.kind==='human'?{good:500,fair:400,poor:300,'very poor':200}[hpWord(m.hp)]:250),0);
  const seen=(S.seen||[]).length;
  const raw=pts+50+seen*SIDE_PTS+S.oxen*4+(S.wheel+S.axle+S.tongue)*2+S.clothes*2+Math.floor(S.bullets/50)+Math.floor(S.food/25)+Math.floor(S.cash/5),score=raw*PROF[S.prof].mult;
  let hof=ARCADE.get('hof');if(!Array.isArray(hof))hof=[];
  hof.push({n:S.party[0].n,s:score,d:dateStr()});hof.sort((a,b)=>b.s-a.s);hof=hof.slice(0,10);
  ARCADE.set('hof',hof);record(score,liv);save();
  screen(`<div class="msg">Congratulations! You made it to Millcreek on ${dateStr()}.\n${liv.map(m=>esc(m.n)).join(', ')} made it to the Salt Lake Valley.</div><div class="msg epi">${esc(epilogue())}</div>
  ${seen?`<div class="row"><span>Side trips seen: ${seen}</span><span class="num">+${seen*SIDE_PTS}</span></div>`:''}<div class="row"><span>Party and supplies${seen?' and sights':''}</span><span class="num">${raw}</span></div><div class="row"><span>${PROF[S.prof].n} bonus</span><span class="num">x${PROF[S.prof].mult}</span></div><div class="row"><span>Final score</span><b class="num">${score}</b></div>
  <div class="btns"><button class="pri" id="again">Play again</button><button id="hof">Hall of fame</button></div>`,{again:setup,hof:showHof});
}
// The best finish for the family scoreboard: more stars first, then the higher score.
function record(score,liv){
  const stars=liv.length===S.party.length?3:S.party[0].alive&&S.party[1].alive?2:1;
  const name=ARCADE.player||S.party[0].n,all=ARCADE.get('records')||{},mine=all[name]||{},was=mine.trip;
  if(!was||stars>was.stars||(stars===was.stars&&score>was.score))mine.trip={stars,score};
  all[name]=mine;ARCADE.set('records',all);
}
function epilogue(){
  const hs=S.party.filter(m=>m.kind==='human'),gone=S.party.filter(m=>!m.alive);
  const pa=S.party[0],ma=S.party[1],kid=daughter();
  let t=pa.alive&&ma.alive?`${pa.n} and ${ma.n} built a little farm along Mill Creek at the foot of the Wasatch and raised a big family.`
    :pa.alive||ma.alive?`${(pa.alive?pa:ma).n} built a little farm along Mill Creek and raised a family, telling the children about Cape Horn and the trail every winter.`
    :`${kid.n} was taken in by a family in Millcreek, grew up along Mill Creek, and told her own children about Cape Horn and the trail every winter.`;
  if(kid&&kid.alive&&(pa.alive||ma.alive))t+=` ${kid.n} grew up running along the creek and never once stopped talking about the trip.`;
  if(gone.length)t+=` ${gone.map(m=>m.n).join(' and ')} never saw the Salt Lake Valley, but the family never forgot ${gone.length>1?'them':gone[0].kind==='human'?(gone[0]===hs[0]?'him':'her'):'them'}.`;
  return t+`\n\nSix generations later, their descendants Adam, Kristina and Maddy still live in Millcreek, with a Welsh terrier named Maple, a gray cat named Fig, and a blanket called BB that has never fully explained itself. Some things run in families.`;
}
function gameOver(){
  S.over=true;stopGo();save();mode='menu';
  const pets=alive().map(m=>m.n);
  screen(`<div class="msg">Everyone who could drive the wagon is gone.${pets.length?`\n${pets.join(', ')} settle down beside the trail and wait for the next wagon train.`:''}\nThe family line ends here, which is a real problem for a certain family in Millcreek, Utah.</div><div class="btns"><button class="pri" id="again">Try again, the future depends on it</button></div>`,{again:setup});
}
function showHof(){let h=ARCADE.get('hof');if(!Array.isArray(h))h=[];screen(`<div class="msg">Hall of fame</div>${h.length?h.map(x=>`<div class="row"><span>${esc(x.n)} <span class="small">${esc(x.d)}</span></span><span class="num">${x.s}</span></div>`).join(''):'<p>No one has made it to Millcreek yet.</p>'}<div class="btns"><button class="pri" id="back">Back</button></div>`,{back:S&&!S.over?menu:setup})}
function rest(){screen('<div class="msg">How many days will you rest?</div><div class="btns"><button id="r1">1 day</button><button id="r3">3 days</button><button id="r5">5 days</button><button id="back">Back</button></div>',{any:b=>{if(b.id[0]!=='r')return;const q=[];for(let i=0;i<+b.id.slice(1);i++)day(false,q,true);q.unshift(`You rested ${b.id.slice(1)} day${b.id==='r1'?'':'s'}.`);runQ(q,menu)},back:menu})}
function trade(){
  const q=[];day(false,q);
  const keys=Object.keys(VAL),gk=S.oxen<2&&ch(.6)?'oxen':pick(keys);let wk=pick(keys.filter(k=>k!==gk&&S[k]>0));
  if(!wk){q.unshift('No one wants to trade with you today.');return runQ(q,menu)}
  const wantN={food:RI(50,150),bullets:RI(40,120)}[wk]||1,giveN=Math.max(1,Math.round(wantN*VAL[wk]*R(.7,1.4)/VAL[gk]));
  runQ(q,()=>screen(`<div class="msg">A traveler offers you ${giveN} ${UNIT[gk]} for ${wantN} ${UNIT[wk]}.\nYou have ${have(wk)} ${wk==='food'?'':UNIT[wk]}.</div><div class="btns"><button class="pri" id="y"${S[wk]<wantN?' disabled':''}>Accept</button><button id="n">No thanks</button></div>`,{y:()=>{S[wk]-=wantN;S[gk]+=giveN;save();say('It is a deal.',menu)},n:menu}));
}
function tomb(m,next){
  mode='tomb';const def={human:`Here lies ${m.n}. Should have boiled the water.`,dog:`${m.n}. A good dog, start to finish.`,cat:`${m.n}. Never once came when called.`,blanket:`${m.n}. Warm to the very last thread.`}[m.kind];
  tombInfo={n:m.n,d:dateStr()};
  screen(`<div class="msg">${esc(deathLine(m))}</div><label class="mt10"><span class="small">Write an epitaph</span><input id="epi" maxlength="60" value="${esc(def)}"></label><div class="btns"><button class="pri" id="ok">Continue</button></div>`,{ok:()=>{m.epi=$('#epi').value;S.log.push(`Epitaph for ${m.n}: ${m.epi}`);mode=S.going?'going':'menu';next()}});
}
/* Hunting, big-game style. Drag on the scene to aim down the rifle's sights (they sway a little, like a real rifle), and
   tap Fire. Animals stand near, in the middle distance, or far off. A bullet takes time to get there (so lead a running
   animal), drops over distance (aim high on far ones), and the wind pushes it sideways (aim into the wind). A heart shot,
   just behind the front leg, brings an animal down; a body shot wounds it, and it bolts: one more hit before it gets
   away. A miss spooks the animals near where it landed. */
const AN={rabbit:{w:10,h:7,lb:3,sp:70,c:'#a08a70'},squirrel:{w:7,h:6,lb:1,sp:85,c:'#8a6a4a'},deer:{w:22,h:16,lb:60,sp:55,c:'#9a6a3a'},elk:{w:30,h:22,lb:250,sp:34,c:'#8a5a32'},bear:{w:26,h:18,lb:120,sp:38,c:'#2a1e16'}};
// The three distances: how big an animal looks, where its feet are, what lives there, and its name for the messages.
const BAND=[{sc:1,y:[128,142],k:['rabbit','rabbit','squirrel','deer']},{sc:.62,y:[112,119],k:['deer','deer','bear','rabbit']},{sc:.4,y:[102,106],k:['elk','elk','deer','bear']}];
const HUNT_TIME=40,RELOAD=.8,MAG=16,PER_ROUND=.25;
const huntDist=y=>clamp((142-y)/40,0,1);
// The crosshair's sway, in scene pixels, at hunt time t.
const sway=t=>[Math.sin(t*1.7)*.8+Math.sin(t*3.1+1)*.45,Math.cos(t*1.3)*.65+Math.sin(t*2.3)*.35];
// Mabel fetches: when an animal goes down she runs out from the bottom of the view, grabs it and drags it back, slower
// the heavier it is. One at a time; the rest wait their turn. She stays home if she isn't with the party, or is riding
// in the wagon. The meat counts when the animal goes down either way.
const home=()=>[22,HH+8];
const fetcher=()=>{const d=who('dog');return d&&!d.ride?d:null};
const depthScale=y=>.4+.6*(1-huntDist(y));
function moveDog(dt){
  const f=hunt.fetch,dog=fetcher();
  if(!dog){for(const a of f.queue)a.gone=true;f.queue=[];return}
  if(f.state==='home'&&f.queue.length){f.target=f.queue.shift();f.state='out'}
  if(f.state==='home')return;
  const a=f.target,s=AN[a.k],tx=a.x+s.w*a.sc/2,ty=a.y+s.h*a.sc;
  const [gx,gy]=f.state==='out'?[tx,ty]:home(),dx=gx-f.x,dy=gy-f.y,dist=Math.hypot(dx,dy);
  const speed=f.state==='out'?110:90/(1+s.lb/80);
  f.dir=dx>=0?1:-1;f.ph+=dt*(f.state==='out'?16:9);
  if(dist<=speed*dt){f.x=gx;f.y=gy;
    if(f.state==='out'){f.state='back';a.carried=true;hunt.msg=dog.n+' grabbed the '+a.k+(s.lb>=100?'. This may take a while.':'!');hunt.msgT=1.8}
    else{a.gone=true;f.fetched++;f.state='home';f.target=null;hunt.msg=dog.n+' brought back the '+a.k+'. Good dog.';hunt.msgT=1.8}
  }else{f.x+=dx/dist*speed*dt;f.y+=dy/dist*speed*dt}
  if(a.carried){const sc=a.sc;a.x=f.x-(f.dir>0?s.w*sc+2:-6)-0;a.y=f.y-s.h*sc}
}
function drawDog(){
  const f=hunt.fetch;if(f.state==='home'||!fetcher())return;
  const sc=depthScale(f.y)*1.1,x=f.x,y=f.y,l=Math.sin(f.ph)>0?1:0;
  const r=(dx,dy,w,h,c)=>rect(f.dir>0?x+dx*sc:x-(dx+w)*sc,y+dy*sc,Math.max(1,w*sc),Math.max(1,h*sc),c);
  r(-7,-9,14,6,'#c07a3a');r(-6,-9,10,3,'#1e1812');r(-9,-13,2,5,'#1e1812');
  r(5,-14,7,7,'#c88a48');r(6,-16,2,2,'#c88a48');r(9,-13,1,1,'#111');r(11,-11,2,2,'#1e1812');
  r(-6,-3,2,3+l,'#c07a3a');r(4,-3,2,4-l,'#c07a3a');
}
function startHunt(){
  if(S.bullets<1)return say('You do not have any bullets.',menu);
  const q=[];day(false,q);
  hunt={mag:Math.min(MAG,S.bullets),magLoad:0,an:[],fetch:{state:'home',queue:[],x:home()[0],y:home()[1],dir:1,ph:0,fetched:0,target:null},t:HUNT_TIME,T:0,meat:0,kills:[],lost:0,spawn:.2,q,ax:160,ay:110,shots:[],puffs:[],reload:0,msg:'',msgT:0,wind:RI(-8,8),windTo:RI(-10,10),windT:R(2.5,5)};
  mode='hunt';cv.style.touchAction='none';setRes(2);$('#huntBtns').hidden=false;
  screen(`<div class="msg">Drag on the picture to aim down the sights. The top of the front sight is where the bullet goes. Tap the big Fire button on the picture to shoot.</div><p class="small">The Henry holds 16 rounds; when it's empty, it takes a few seconds to load again (or tap Reload on the picture to top it up). The wind pushes your bullet sideways, so aim into it. Far shots drop and take longer to land: aim a little high, and ahead of a running animal. Hit the heart, just behind the front leg, for a clean shot. A body shot only wounds it. You can carry 100 lbs back to the wagon.</p><div class="btns"><button id="hs">Stop hunting</button></div>`,{rl:loadMag,hs:endHunt});
}
function endHunt(){
  if(mode!=='hunt')return;mode='menu';cv.style.touchAction='';setRes(1);$('#huntBtns').hidden=true;
  const m=hunt.meat,c=Math.min(100,m);S.food+=c;const q=hunt.q;
  q.push(m?`You brought down ${hunt.kills.join(', ')}: ${m} lbs of meat${m>100?', but you could only carry 100 lbs back to the wagon':''}.`:'You came back empty handed.');
  if(hunt.fetch.fetched){const d=S.party.find(p=>p.kind==='dog');q.push(`${d.n} fetched ${hunt.fetch.fetched===1?'it':'all '+hunt.fetch.fetched} and wants to know when we're going again.`)}
  if(hunt.lost)q.push(`${hunt.lost===1?'A wounded animal':hunt.lost+' wounded animals'} got away.`);
  runQ(q,menu);
}
function fire(){
  if(mode!=='hunt'||hunt.reload>0||hunt.magLoad>0||hunt.mag<1)return;
  S.bullets--;hunt.mag--;hunt.reload=RELOAD;
  if(hunt.mag<1&&S.bullets>0){loadMag();hunt.msg='Click. Empty. Loading the magazine...';hunt.msgT=2}
  const [dx,dy]=sway(hunt.T),x=hunt.ax+dx,y=hunt.ay+dy,d=huntDist(y);
  hunt.shots.push({x:x+hunt.wind*(.15+.55*d),y:y+1+9*d,t:.1+.5*d});
  hunt.flash=.1;hunt.fx=x;hunt.fy=y;hunt.recoil=1;
}
// Refill the magazine from her bullets: a quarter second for each round, up to 16 (or what she has left).
function loadMag(){
  if(mode!=='hunt'||hunt.magLoad>0)return;
  const n=Math.min(MAG,S.bullets)-hunt.mag;if(n<1)return;
  hunt.magLoad=n*PER_ROUND;hunt.magTo=hunt.mag+n;
}
// Where an animal is now, and its heart: [x, y, w, h] boxes in scene pixels.
function huntBoxes(a){
  const s=AN[a.k],w=s.w*a.sc,h=s.h*a.sc,x=a.x,y=a.y;
  const body=[x,y+h*.2,w,h*.6];
  const vw=Math.max(4,w*.28),vh=Math.max(3.5,h*.4),vx=a.d>0?x+w*.62:x+w*.38-vw;
  return {body,heart:[vx,y+h*.4,vw,vh]};
}
const inBox=(x,y,b)=>x>=b[0]&&x<=b[0]+b[2]&&y>=b[1]&&y<=b[1]+b[3];
function landShot(sh){
  // Nearer animals stand in front of farther ones.
  const live=hunt.an.filter(a=>!a.dead).sort((p,q)=>p.z-q.z);
  for(const a of live){const b=huntBoxes(a);
    if(inBox(sh.x,sh.y,b.heart)||(a.wounded&&inBox(sh.x,sh.y,b.body))){a.dead=true;hunt.fetch.queue.push(a);hunt.meat+=AN[a.k].lb;hunt.kills.push('a '+a.k);hunt.msg=(a.wounded?'Got it! The ':'Heart shot! The ')+a.k+' is down. '+AN[a.k].lb+' lbs.';hunt.msgT=2;spook(sh.x,a);return}
    if(inBox(sh.x,sh.y,b.body)){a.wounded=true;a.flee=true;a.graze=0;a.d=sh.x<a.x+AN[a.k].w*a.sc/2?1:-1;hunt.msg='Hit, but not the heart. The '+a.k+' is wounded and running!';hunt.msgT=2;spook(sh.x,a);return}
  }
  hunt.puffs.push({x:sh.x,y:sh.y,t:.6});hunt.msg=pick(['Missed.','Missed. Check the wind.','Missed. Too low?','Missed. The shot scared everything nearby.']);hunt.msgT=1.6;spook(sh.x,null);
}
// The bang (and a miss landing nearby) sends the animals near it running away from it.
function spook(x,skip){for(const a of hunt.an)if(a!==skip&&!a.dead&&Math.abs(a.x-x)<80){a.flee=true;a.graze=0;a.d=a.x>x?1:-1}}
let drag=null;
$('#fireBtn').addEventListener('click',fire);$('#reloadBtn').addEventListener('click',loadMag);
cv.addEventListener('pointerdown',e=>{if(mode!=='hunt')return;e.preventDefault();drag={x:e.clientX,y:e.clientY};try{cv.setPointerCapture(e.pointerId)}catch(err){/* not supported */}});
cv.addEventListener('pointermove',e=>{
  if(mode!=='hunt'||!drag)return;e.preventDefault();
  const r=cv.getBoundingClientRect(),k=.7*W/r.width;
  hunt.ax=clamp(hunt.ax+(e.clientX-drag.x)*k,4,W-4);hunt.ay=clamp(hunt.ay+(e.clientY-drag.y)*k,16,HH-4);drag={x:e.clientX,y:e.clientY};
});
const endDrag=()=>{drag=null};cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);

/* drawing */
const W=320,HH=150;
// Whole pixels at the normal resolution, half pixels during the hunt.
const snap=v=>Math.round(v*RES)/RES;
const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(snap(x),snap(y),RES>1?Math.max(.5,snap(w)):w,RES>1?Math.max(.5,snap(h)):h)};
function sky(w){const c={clear:['#4f9fdc','#bfe3f5'],warm:['#4f9fdc','#f3dca0'],hot:['#5aa8dc','#f7cf72'],cloudy:['#8596a6','#c8d0d6'],rain:['#5a6773','#98a3ad'],cold:['#93b2c8','#dfe9ef'],snow:['#aebbc4','#eef2f4']}[w]||['#4f9fdc','#bfe3f5'];const gr=g.createLinearGradient(0,0,0,100);gr.addColorStop(0,c[0]);gr.addColorStop(1,c[1]);g.fillStyle=gr;g.fillRect(0,0,W,HH);
  if(['clear','warm','hot'].includes(w)){g.fillStyle='#fff3c4';g.beginPath();g.arc(262,26,11,0,7);g.fill()}
  if(['cloudy','rain','snow','cold'].includes(w))for(let i=0;i<4;i++){const x=((i*97-off*.05)%380+380)%380-40;rect(x,14+i*7,44,7,'rgba(255,255,255,.7)');rect(x+8,9+i*7,26,6,'rgba(255,255,255,.7)')}}
function far(ter){
  const s=off*.15;
  if(ter==='mountains'){for(let i=-1;i<5;i++){const x=i*90-(s%90);g.fillStyle='#6f7f95';g.beginPath();g.moveTo(x,100);g.lineTo(x+45,38+(i&1)*10);g.lineTo(x+90,100);g.fill();g.fillStyle='#eef3f7';g.beginPath();g.moveTo(x+45,38+(i&1)*10);g.lineTo(x+34,52+(i&1)*10);g.lineTo(x+56,52+(i&1)*10);g.fill()}}
  else if(ter==='desert'){for(let i=-1;i<4;i++){const x=i*120-(s%120);rect(x+20,74,50,26,'#c07a4a');rect(x+28,68,34,6,'#c07a4a');rect(x+20,74,50,3,'#d89060')}}
  else if(ter==='redrock'){for(let i=-1;i<4;i++){const x=i*110-(s%110);rect(x,52,70,48,'#b8502a');rect(x,52,70,10,'#e8d8b8');rect(x,70,70,3,'#d07040');rect(x+70,74,30,26,'#c86838');rect(x+8,40,30,12,'#c86838')}}
  else if(ter==='forest'){for(let i=-1;i<22;i++){const x=i*16-(s%16);g.fillStyle='#2f5a34';g.beginPath();g.moveTo(x,100);g.lineTo(x+8,66+(i%3)*6);g.lineTo(x+16,100);g.fill()}}
  else{g.fillStyle=ter==='hills'?'#7f9a5a':'#93a86a';g.beginPath();g.moveTo(0,100);for(let x=0;x<=W;x+=4)g.lineTo(x,(ter==='hills'?84:92)-Math.sin((x+s)/(ter==='hills'?30:55))*(ter==='hills'?9:3));g.lineTo(W,100);g.fill()}
}
function ground(ter){const c={redrock:['#c87a4a','#b0683c'],plains:['#a8b85a','#94a44c'],hills:['#9aa850','#8a9444'],mountains:['#7f8f5c','#6f7f50'],desert:['#d4b483','#c4a473'],forest:['#5e8a46','#4f7a3c']}[ter];rect(0,100,W,50,c[0]);rect(0,116,W,12,'#c8a26a');for(let i=0;i<24;i++){const x=((i*29-off)%W+W)%W;rect(x,104+(i*7)%10,2,3,c[1]);rect(x+12,132+(i*5)%14,3,2,c[1])}}
function landmark(){
  if(!S)return;const n=nextLM(),L=LM[S.li];let dist,t,nm;
  if(n&&n.m-S.miles<60){dist=n.m-S.miles;t=n.t;nm=n.n}else if(S.miles-L.m<1&&S.li>0){dist=0;t=L.t;nm=L.n}else return;
  const x=212+dist*2.2;if(x>W+20)return;
  if(t==='river'){g.fillStyle='#3d7fc0';g.beginPath();g.moveTo(x,100);g.lineTo(x+30,100);g.lineTo(x+46,150);g.lineTo(x+10,150);g.fill();rect(x+8,112,8,1,'#9cd0f5');rect(x+20,130,10,1,'#9cd0f5')}
  else if(t==='fort'){rect(x,78,60,26,'#7a5232');for(let i=0;i<60;i+=5)rect(x+i,74,4,4,'#7a5232');rect(x-4,70,10,34,'#6a4428');rect(x+54,70,10,34,'#6a4428');rect(x+24,88,12,16,'#3a2414');rect(x+29,54,1,16,'#333');rect(x+30,54,10,6,'#c83a2a')}
  else if(t==='end'){for(let i=0;i<3;i++){rect(x+i*26,84,20,18,'#b07a4a');g.fillStyle='#7a3a2a';g.beginPath();g.moveTo(x+i*26-2,84);g.lineTo(x+i*26+10,74);g.lineTo(x+i*26+22,84);g.fill();rect(x+i*26+8,94,5,8,'#3a2414')}}
  else if(nm==='Zion Canyon'){rect(x,30,26,74,'#b8502a');rect(x,30,26,16,'#ecdcc0');rect(x+40,40,30,64,'#c86034');rect(x+40,40,30,12,'#ecdcc0');rect(x+26,96,14,8,'#3d7fc0')}
  else if(nm==='Mount Nebo'){g.fillStyle='#6f7f95';g.beginPath();g.moveTo(x-10,104);g.lineTo(x+30,24);g.lineTo(x+70,104);g.fill();g.fillStyle='#f4f7fa';g.beginPath();g.moveTo(x+30,24);g.lineTo(x+18,48);g.lineTo(x+42,48);g.fill()}
  else if(nm==='Mineral Mountains'){g.fillStyle='#d8c8a0';for(const [dx,r,hh] of [[0,22,30],[26,26,42],[54,20,28]]){g.beginPath();g.ellipse(x+dx+r,104,r,hh,0,Math.PI,0);g.fill()}rect(x+30,70,2,30,'#b8a882');rect(x+44,66,2,34,'#b8a882');rect(x+8,84,2,18,'#b8a882')}
  else{g.fillStyle='#9a7a5a';g.beginPath();g.ellipse(x+30,100,32,18,0,Math.PI,0);g.fill();rect(x+14,90,30,2,'#b89878')}
}
function wheel(x,y,r,a){g.strokeStyle='#3a2414';g.lineWidth=2;g.beginPath();g.arc(x,y,r,0,7);g.stroke();g.lineWidth=1;for(let i=0;i<4;i++){const t=a+i*Math.PI/4;g.beginPath();g.moveTo(x-Math.cos(t)*r,y-Math.sin(t)*r);g.lineTo(x+Math.cos(t)*r,y+Math.sin(t)*r);g.stroke()}}
function party(){
  const mv=S&&S.going,b=mv?Math.abs(Math.sin(off*.25)):0,st=mv?Math.sin(off*.4):0,P0=S?S.party:DEF.map(d=>({kind:d.k,alive:true})),has=k=>P0.some(m=>m.kind===k&&m.alive),girl=S?(daughter()||{alive:false}):{alive:true};
  // oxen
  for(let i=0;i<2;i++){const x=214+i*24;rect(x,100,20,10,'#6b4226');rect(x+18,97,7,7,'#5a361e');rect(x+19,95,2,2,'#e8dcc0');rect(x+2,110,2,6+st*2,'#4a2c18');rect(x+15,110,2,6-st*2,'#4a2c18')}
  rect(196,108,20,1,'#4a2c18');
  // wagon
  rect(140,104,56,12,'#7a4a26');rect(140,104,56,2,'#9a6a3a');
  g.fillStyle='#f2ead8';g.beginPath();g.moveTo(140,104);g.quadraticCurveTo(142,80,152,78);g.lineTo(186,78);g.quadraticCurveTo(196,80,196,104);g.fill();
  rect(158,79,1,25,'#d8ccb4');rect(172,79,1,25,'#d8ccb4');
  wheel(152,119,9,off/9);wheel(186,120,7,off/7);
  // BB peeking out the back
  if(has('blanket')){const bl=(Math.floor(last/2400)%8===0);rect(136,88,10,14,'#6a72c8');rect(136,88,10,2,'#8a92e0');rect(138,92,2,bl?1:2,'#fff');rect(142,92,2,bl?1:2,'#fff');rect(139,98,5,1,'#4a50a0')}
  // Fig on the roof: long haired silver tabby, green eyes, big fluffy tail
  if(has('cat')){const sw=Math.round(Math.sin(last/500));rect(166,72,14,6,'#b8b8c0');rect(167,72,12,2,'#8c8c96');rect(170,74,1,3,'#8c8c96');rect(174,74,1,3,'#8c8c96');rect(177,66,8,7,'#c6c6ce');rect(177,64,2,3,'#b8b8c0');rect(183,64,2,3,'#b8b8c0');rect(178,65,1,1,'#e8a8b0');rect(183,65,1,1,'#e8a8b0');rect(180,66,1,2,'#8c8c96');rect(178,68,2,1,'#8ab060');rect(182,68,2,1,'#8ab060');rect(181,70,1,1,'#d89098');rect(162+sw,75,10,4,'#c6c6ce');rect(161+sw,76,3,3,'#dcdce2')}
  // Maple trotting behind
  // Addie, walking behind the wagon in a calico dress and bonnet
  if(girl.alive&&!girl.ride){const x=90,y=Math.round(101-b*1.5);rect(x+2,y+12,2,5+st,'#5a3a22');rect(x+5,y+12,2,5-st,'#5a3a22');rect(x+1,y+5,7,8,'#c8607a');rect(x+1,y+8,7,1,'#e8a0b0');rect(x+2,y+1,5,5,'#f0c8a0');rect(x+1,y,7,3,'#f4ecdc');rect(x+7,y+2,1,4,'#6a3a1a');rect(x+5,y+3,1,1,'#2a1a10');rect(x+8,y+6,2,4,'#f0c8a0')}
  if(has('dog')){const x=110,y=Math.round(109-b*2);rect(x,y,14,7,'#c07a3a');rect(x+1,y,11,4,'#1e1812');rect(x-1,y-4,2,5,'#1e1812');rect(x+12,y-5,7,7,'#c88a48');rect(x+13,y-7,2,2,'#c88a48');rect(x+12,y-5,3,2,'#8a5a2a');rect(x+17,y-5,2,2,'#8a5a2a');rect(x+15,y-3,1,1,'#111');rect(x+16,y,4,4,'#dba86a');rect(x+19,y-1,1,2,'#111');rect(x+11,y+7,2,4+st,'#c07a3a');rect(x+1,y+7,2,4-st,'#c07a3a')}
}
function weatherFx(w){if(w==='rain'){g.fillStyle='rgba(200,220,240,.6)';for(let i=0;i<40;i++){const x=(i*37+last/6)%W,y=(i*53+last/3)%HH;g.fillRect(x,y,1,4)}}if(w==='snow'){g.fillStyle='#fff';for(let i=0;i<50;i++){const x=(i*41+Math.sin(last/900+i)*8+W)%W,y=(i*29+last/25)%HH;g.fillRect(x,y,2,2)}}}
// The start screens, and San Francisco before the wagon rolls, show the family's photo of the city.
function drawTrail(){const sf=PIC[LM[0].n];if((!S||(S.li===0&&S.miles<1&&!S.going))&&sf&&sf.complete&&sf.naturalWidth)return drawPhoto(LM[0].n);const ter=S?terrain():'plains',w=S?S.weather:'clear';sky(w);far(ter);ground(ter);landmark();party();weatherFx(w)}
function drawTomb(){sky('cloudy');far(S?terrain():'plains');ground(S?terrain():'plains');rect(132,58,56,62,'#8a8a90');g.fillStyle='#8a8a90';g.beginPath();g.arc(160,60,28,Math.PI,0);g.fill();rect(132,58,56,2,'#a8a8ae');g.fillStyle='#2a2a30';g.textAlign='center';g.font='16px VT323, monospace';g.fillText('R.I.P.',160,62);g.font='14px VT323, monospace';g.fillText(tombInfo?tombInfo.n.slice(0,10):'',160,80);g.font='11px VT323, monospace';g.fillText(tombInfo?tombInfo.d:'',160,96);rect(124,118,72,4,'#6a5a40')}
// Down the sights of a Henry repeater (new in 1862): the brass front post sits in the notch of the rear sight, and the
// top of the post is where the shot goes. The receiver's brass top and the walnut stock fill the bottom of the view.
// The sight picture kicks up when it fires and dips while the lever works.
function drawSights(cx,cy){
  const low=hunt.magLoad>0?46:hunt.reload>0?Math.sin(Math.PI*(1-hunt.reload/RELOAD))*16:0,ty=cy-hunt.recoil*8+low;
  const poly=(pts,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.closePath();g.fill()};
  // walnut stock at the very bottom, then the brass receiver's top, narrowing toward the rear sight
  poly([cx-46,HH+2,cx-30,ty+40,cx+30,ty+40,cx+46,HH+2],'#5a3418');poly([cx-38,HH+2,cx-26,ty+40,cx-18,ty+40,cx-26,HH+2],'#7a4a26');
  poly([cx-12,ty+8,cx+12,ty+8,cx+30,ty+42,cx-30,ty+42],'#b8902e');
  poly([cx-5,ty+8,cx+5,ty+8,cx+12,ty+42,cx-12,ty+42],'#e2c060');poly([cx-1,ty+8,cx+1,ty+8,cx+3,ty+42,cx-3,ty+42],'#f4dc8a');
  // the muzzle far ahead, a dark sliver under the front post, and the post itself
  rect(cx-3,ty+3,6,3,'#2a2a30');rect(cx-1,ty,2,4,'#e8c868');rect(cx-1,ty,1,4,'#fff0b0');
  // the rear sight leaf: two steel blocks with the notch between them, tops level with the post
  poly([cx-15,ty,cx-3,ty,cx-2,ty+4,cx-2,ty+9,cx-15,ty+9],'#2a2a30');poly([cx+15,ty,cx+3,ty,cx+2,ty+4,cx+2,ty+9,cx+15,ty+9],'#2a2a30');
  rect(cx-15,ty,12,1,'#5a5a66');rect(cx+3,ty,12,1,'#5a5a66');
  if(hunt.flash>0){g.fillStyle='rgba(255,220,120,.95)';g.beginPath();g.moveTo(cx,ty-2);g.lineTo(cx-7,ty-10);g.lineTo(cx-2,ty-9);g.lineTo(cx,ty-16);g.lineTo(cx+2,ty-9);g.lineTo(cx+7,ty-10);g.closePath();g.fill()}
}
// One hunting animal, drawn facing its way (a.d) at its size (a.sc): legs that walk, body and belly, neck and head (lowered
// while grazing), an eye and an ear, and what makes each kind itself. Half-pixel detail at the hunt's double resolution.
const LOOK={deer:{c:'#9a6a3a',belly:'#e8d8b8',dark:'#6a4424'},elk:{c:'#b08a5a',belly:'#e8d0a0',dark:'#5a3a22'},bear:{c:'#2a1e16',belly:'#3a2a1e',dark:'#140e0a'},
  rabbit:{c:'#a08a70',belly:'#e8e0d0',dark:'#6a5a48'},squirrel:{c:'#8a6a4a',belly:'#d8c0a0',dark:'#5a4430'}};
function drawAnimal(a){
  const s=AN[a.k],L=LOOK[a.k],u=a.sc,w=s.w*u,h=s.h*u,low=a.graze>0&&!a.flee;
  const r=(dx,dy,dw,dh,c)=>rect(a.d>0?a.x+dx:a.x+w-dx-dw,a.y+dy,Math.max(.5,dw),Math.max(.5,dh),c);
  const step=Math.sin(a.ph),lw=Math.max(.5,1.6*u),hop=a.k==='rabbit'||a.k==='squirrel';
  // legs: the far pair a shade darker, the near pair in front
  const leg=(fx,ph,c)=>{const lift=hop?Math.max(0,step)*1.5*u:Math.max(0,Math.sin(a.ph+ph))*1.6*u;r(w*fx,h*.66,lw,h*.34-lift,c)};
  leg(.1,Math.PI,L.dark);leg(.74,0,L.dark);leg(.2,0,L.c);leg(.84,Math.PI,L.c);
  // tail behind
  if(a.k==='deer')r(-1.2*u,h*.26,1.8*u,2.4*u,'#f4ecdc');
  if(a.k==='rabbit')r(-1.4*u,h*.4,2*u,2*u,'#f4ecdc');
  if(a.k==='squirrel'){r(-2.5*u,h*.05,3*u,h*.55,L.c);r(-3.5*u,-h*.2,3*u,h*.35,L.c);r(-3*u,-h*.2,1*u,h*.3,L.belly)}
  // body, belly, and the bear's hump or the elk's pale rump
  r(0,h*.26,w,h*.44,L.c);r(w*.18,h*.6,w*.6,h*.1,L.belly);
  if(a.k==='bear')r(w*.55,h*.16,w*.28,h*.14,L.c);
  if(a.k==='elk')r(0,h*.28,w*.16,h*.3,'#e0c898');
  // neck and head (down to the grass while grazing)
  const hs=Math.max(1,h*.4),hy=low?h*.36:0,hx=w-2*u;
  r(w*.8,(low?h*.3:h*.1),w*.16,h*.3,a.k==='elk'?L.dark:L.c);
  r(hx,hy,hs,hs,a.k==='elk'?L.dark:L.c);
  r(hx+hs-.5,hy+hs*.55,Math.max(.5,1.4*u),Math.max(.5,hs*.35),a.k==='bear'?'#6a4a30':L.dark);
  r(hx+hs*.55,hy+hs*.25,Math.max(.5,.9*u),Math.max(.5,.9*u),'#111');
  if(a.k==='rabbit'){r(hx+hs*.15,hy-4*u,1*u,4.5*u,L.c);r(hx+hs*.45,hy-3.5*u,1*u,4*u,L.dark)}
  else if(a.k==='bear'){r(hx,hy-1*u,1.6*u,1.6*u,L.c);r(hx+hs*.6,hy-1*u,1.6*u,1.6*u,L.c)}
  else r(hx+hs*.1,hy-1.6*u,1.2*u,2*u,L.dark);
  // antlers: a small rack for a deer, a big one with tines for an elk
  if(a.k==='deer'){const ax=hx+hs*.3;r(ax,hy-4*u,.8*u,4*u,'#d8c8a0');r(ax-1.6*u,hy-4*u,2*u,.8*u,'#d8c8a0');r(ax+.6*u,hy-6*u,.8*u,2.4*u,'#d8c8a0')}
  if(a.k==='elk'){const ax=hx+hs*.2;r(ax,hy-8*u,.9*u,8*u,'#e0d0a8');r(ax-5*u,hy-8*u,5.5*u,.9*u,'#e0d0a8');
    for(const t of [-4.6,-2.8,-1])r(ax+t*u,hy-11*u,.9*u,3*u,'#e0d0a8');r(ax+1.6*u,hy-6*u,.9*u,2.6*u,'#e0d0a8')}
  if(a.wounded)r(w*.45,h*.36,Math.max(1,2*u),Math.max(1,2*u),'#c03020');
}
function drawHunt(dt){
  hunt.t-=dt;hunt.T+=dt;hunt.reload=Math.max(0,hunt.reload-dt);
  if(hunt.magLoad>0){hunt.magLoad-=dt;if(hunt.magLoad<=0){hunt.magLoad=0;hunt.mag=hunt.magTo;hunt.msg='Loaded: '+hunt.mag+' rounds.';hunt.msgT=1.4}}hunt.recoil=Math.max(0,(hunt.recoil||0)-dt*5);
  moveDog(dt);
  if(hunt.t<=0||(S.bullets<1&&!hunt.shots.length&&hunt.reload<=0&&hunt.fetch.state==='home'&&!hunt.fetch.queue.length)){hunt.t=Math.max(0,hunt.t);endHunt();return drawTrail()}
  // The wind drifts toward a new speed every few seconds, with gusts.
  hunt.windT-=dt;if(hunt.windT<=0){hunt.windTo=RI(-10,10);hunt.windT=R(2.5,5)}
  hunt.wind+=clamp(hunt.windTo-hunt.wind,-4*dt,4*dt);const wind=hunt.wind+Math.sin(hunt.T*2.1)*1.2;
  // New animals walk in from the edges, at most four at a time.
  hunt.spawn-=dt;if(hunt.spawn<=0&&hunt.an.filter(a=>!a.dead).length<4){const z=RI(0,2),b=BAND[z],k=pick(b.k),d=ch(.5)?1:-1,s=AN[k];hunt.an.push({k,z,sc:b.sc,d,x:d>0?-s.w*b.sc-2:W+2,y:RI(b.y[0],b.y[1])-s.h*b.sc,dead:false,ph:0,graze:0,walk:R(1,3),flee:false,wounded:false});hunt.spawn=R(1.2,2.6)}
  // Shots in the air land when their time is up.
  for(const sh of hunt.shots)sh.t-=dt;
  for(const sh of hunt.shots.filter(s=>s.t<=0))landShot(sh);
  hunt.shots=hunt.shots.filter(s=>s.t>0);
  sky('clear');far('plains');rect(0,100,W,50,'#b9b45a');for(let i=0;i<14;i++)rect((i*41)%W,104+(i*13)%40,3,4,'#8a8a44');
  rect(0,108,W,1,'#a8a450');rect(0,120,W,1,'#a8a450');
  for(const a of hunt.an.filter(x=>x.x<-60||x.x>W+60))if(a.wounded&&!a.dead)hunt.lost++;
  hunt.an=hunt.an.filter(a=>!a.gone&&(a.dead||(a.x>=-60&&a.x<=W+60)));
  // Farthest first, so nearer animals are drawn in front.
  for(const a of hunt.an.slice().sort((p,q)=>q.z-p.z)){const s=AN[a.k],w=s.w*a.sc,h=s.h*a.sc;
    if(!a.dead){
      if(!a.flee){a.walk-=dt;if(a.walk<=0){if(a.graze>0){a.graze=0;a.walk=R(1,2.5)}else{a.graze=R(2,4.5);a.walk=a.graze}}}
      const v=a.graze>0&&!a.flee?0:s.sp*a.sc*(a.flee?(a.wounded?2.4:2):.7);a.x+=a.d*v*dt;if(v)a.ph+=dt*12*(a.flee?1.6:1);
    }
    if(a.dead){rect(a.x,a.y+h-Math.max(2,5*a.sc),w,Math.max(2,5*a.sc),s.c);rect(a.x+w/2,a.y+h-Math.max(3,7*a.sc),Math.max(1,2*a.sc),Math.max(1,2*a.sc),'#c03020');continue}
    drawAnimal(a);
  }
  drawDog();
  for(const p of hunt.puffs){p.t-=dt;const r=2+(.6-p.t)*6;g.fillStyle=`rgba(210,190,150,${Math.max(0,p.t/.6)})`;g.beginPath();g.arc(p.x,p.y,r,0,7);g.fill()}
  hunt.puffs=hunt.puffs.filter(p=>p.t>0);
  if(hunt.flash>0)hunt.flash-=dt;
  // The sights, swaying a little, like a real rifle held up to aim.
  const [sx,sy]=sway(hunt.T),cx=Math.round(hunt.ax+sx),cy=Math.round(hunt.ay+sy);
  drawSights(cx,cy);
  // The top line: bullets, meat, time, and the wind.
  g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,0,W,14);g.fillStyle='#f3e6cf';g.textAlign='left';g.font='13px VT323, monospace';
  const mph=Math.round(Math.abs(wind));
  g.fillText(`Rounds ${hunt.mag}/${MAG}${hunt.magLoad>0?' (loading)':''}  Bullets ${S.bullets}  Meat ${hunt.meat} lbs  Time ${Math.ceil(hunt.t)}`,6,11);
  g.textAlign='right';g.fillStyle=mph>=9?'#f0a030':'#f3e6cf';g.fillText(`Wind ${mph?(wind<0?'← ':'')+mph+' mph'+(wind>0?' →':''):'calm'}`,W-6,11);
  if(hunt.msgT>0){hunt.msgT-=dt;g.textAlign='left';g.font='13px VT323, monospace';const t=hunt.msg,w=g.measureText(t).width+10;g.fillStyle='rgba(26,18,12,.75)';g.fillRect(4,HH-18,w,14);g.fillStyle='#f0a030';g.fillText(t,9,HH-7)}
  const fb=$('#fireBtn');if(fb)fb.disabled=hunt.reload>0||hunt.magLoad>0||hunt.mag<1;
  const rb=$('#reloadBtn');if(rb)rb.disabled=hunt.magLoad>0||hunt.mag>=Math.min(MAG,S.bullets);
}
// The side-trip sights, drawn while the detour's story is on screen.
function drawSight(k){
  const x=Object.values(SIDE).find(v=>v.k===k),im=x&&PIC[x.n];
  if(im&&im.complete&&im.naturalWidth)return drawPhoto(x.n);
  if(k==='bryce'){sky('clear');rect(0,96,W,54,'#d88a52');for(let i=0;i<40;i++){const x=i*8+((i*37)%5),h=22+((i*53)%34),c=['#e07a40','#f0a878','#c85a30','#f4dcc0'][i%4];rect(x,96-h,6,h,c);rect(x-1,96-h,8,3,'#f4e6d4');rect(x+1,96-h*.55,4,2,'#f4e6d4')}rect(0,118,W,32,'#7a8a50');for(let i=0;i<14;i++){const x=i*24+6;g.fillStyle='#2f5a34';g.beginPath();g.moveTo(x,128);g.lineTo(x+7,104);g.lineTo(x+14,128);g.fill()}}
  else if(k==='swell'){sky('hot');rect(0,100,W,50,'#d4b483');g.fillStyle='#b8603a';g.beginPath();g.moveTo(0,100);g.lineTo(90,38);g.lineTo(230,52);g.lineTo(W,100);g.fill();for(let j=0;j<4;j++){g.fillStyle=['#d88a5a','#c8a070','#a85030','#e0c098'][j];g.beginPath();g.moveTo(20+j*30,100);g.lineTo(90+j*18,44+j*10);g.lineTo(104+j*18,48+j*10);g.lineTo(40+j*30,100);g.fill()}rect(150,66,60,34,'#8a3a22');for(let i=0;i<5;i++){rect(156+i*11,72,3,10,'#e8d0b0');rect(155+i*11,70,5,3,'#e8d0b0');rect(154+i*11,75,7,1,'#e8d0b0')}}
  else{sky('clear');rect(0,70,W,80,'#c87a4a');rect(0,70,W,4,'#e0a070');rect(150,70,14,80,'#4a2414');rect(152,70,10,80,'#6a3420');for(let i=0;i<6;i++)rect(i*58,86+(i%2)*14,40,2,'#a85a34');rect(0,136,W,14,'#3d7fc0');rect(0,136,W,2,'#9cd0f5');rect(120,62,16,8,'#f2ead8');rect(118,68,20,3,'#7a4a26')}
}
// The end of the trail: the Salt Lake Valley from the mouth of Mill Creek canyon. The snowy Wasatch behind, the Oquirrhs
// and the Great Salt Lake far off to the west, the creek winding down past a new cabin, with the wagon parked beside it.
function drawValley(){
  const gr=g.createLinearGradient(0,0,0,90);gr.addColorStop(0,'#5a9fd8');gr.addColorStop(1,'#f3dca0');g.fillStyle=gr;g.fillRect(0,0,W,HH);
  g.fillStyle='#fff3c4';g.beginPath();g.arc(56,24,10,0,7);g.fill();
  // the Oquirrhs, hazy in the west, and the lake shining at their feet
  g.fillStyle='#9aa6b8';g.beginPath();g.moveTo(0,78);g.lineTo(30,60);g.lineTo(58,70);g.lineTo(88,58);g.lineTo(120,74);g.lineTo(120,84);g.lineTo(0,84);g.fill();
  rect(0,80,96,4,'#bfe0f0');rect(6,81,30,1,'#ffffff');rect(48,82,24,1,'#ffffff');
  // the Wasatch, big and snowy in the east
  g.fillStyle='#6f7f95';g.beginPath();g.moveTo(110,90);g.lineTo(160,30);g.lineTo(186,52);g.lineTo(214,22);g.lineTo(250,48);g.lineTo(282,26);g.lineTo(320,56);g.lineTo(320,92);g.fill();
  g.fillStyle='#eef3f7';for(const [px,py] of [[160,30],[214,22],[282,26]]){g.beginPath();g.moveTo(px,py);g.lineTo(px-11,py+14);g.lineTo(px-4,py+11);g.lineTo(px+2,py+16);g.lineTo(px+12,py+13);g.fill()}
  // the canyon the creek comes out of
  g.fillStyle='#4f5d70';g.beginPath();g.moveTo(222,92);g.lineTo(236,58);g.lineTo(248,92);g.fill();
  // the valley floor: grass, then gold fields
  rect(0,84,W,66,'#8fb05a');rect(0,96,W,54,'#a8b85a');for(let i=0;i<30;i++)rect((i*53)%W,100+(i*17)%46,3,2,'#c8c070');
  // Mill Creek, winding down from the canyon
  g.strokeStyle='#5aa0d8';g.lineWidth=3;g.beginPath();g.moveTo(236,90);g.bezierCurveTo(230,104,262,110,240,122);g.bezierCurveTo(222,132,186,128,170,150);g.stroke();
  g.strokeStyle='#bfe0f0';g.lineWidth=1;g.beginPath();g.moveTo(240,106);g.lineTo(244,110);g.moveTo(200,130);g.lineTo(206,131);g.stroke();
  // cottonwoods along the creek
  for(const [tx,ty] of [[206,104],[258,112],[150,134],[272,128]]){rect(tx,ty,3,10,'#5a3a22');g.fillStyle='#4f7a3c';g.beginPath();g.arc(tx+1,ty-3,8,0,7);g.fill();g.fillStyle='#6a9a4a';g.beginPath();g.arc(tx-2,ty-5,4,0,7);g.fill()}
  // the cabin, with smoke from the chimney
  rect(96,104,40,22,'#8a5a32');for(let i=0;i<4;i++)rect(96,107+i*5,40,1,'#6a4428');g.fillStyle='#5a3a22';g.beginPath();g.moveTo(92,105);g.lineTo(116,90);g.lineTo(140,105);g.fill();
  rect(126,90,5,10,'#7a4a2a');rect(112,114,8,12,'#3a2414');rect(100,110,7,6,'#f3dca0');rect(126,110,7,6,'#f3dca0');
  g.fillStyle='rgba(240,240,240,.7)';for(let i=0;i<3;i++){const y=84-i*8-((last/60)%8),x=129+Math.sin(last/700+i)*3;g.beginPath();g.arc(x,y,3+i,0,7);g.fill()}
  // the wagon, parked for good, and a fence
  rect(46,116,34,9,'#7a4a26');g.fillStyle='#f2ead8';g.beginPath();g.moveTo(46,116);g.quadraticCurveTo(48,100,56,99);g.lineTo(72,99);g.quadraticCurveTo(80,100,80,116);g.fill();wheel(54,128,6,0);wheel(74,128,5,0);
  for(let i=0;i<9;i++)rect(14+i*10,132,2,10,'#6a4428');rect(14,134,82,2,'#6a4428');rect(14,139,82,2,'#6a4428');
  // whoever made it: Maple, Fig on the roof, BB in the doorway
  if(S){if(who('dog')){rect(150,122,12,6,'#c07a3a');rect(151,122,9,3,'#1e1812');rect(160,118,6,6,'#c88a48');rect(163,120,1,1,'#111');rect(151,128,2,4,'#c07a3a');rect(159,128,2,4,'#c07a3a')}
    if(who('cat')){rect(106,94,10,5,'#b8b8c0');rect(114,90,6,5,'#c6c6ce');rect(114,89,2,2,'#b8b8c0');rect(118,89,2,2,'#b8b8c0');rect(103,95,4,3,'#c6c6ce')}
    const kid=daughter();if(kid&&kid.alive){rect(140,112,6,8,'#c8607a');rect(141,108,4,4,'#f0c8a0');rect(140,107,6,2,'#f4ecdc');rect(141,120,1,4,'#5a3a22');rect(144,120,1,4,'#5a3a22')}
    if(who('blanket')){rect(112,116,8,10,'#6a72c8');rect(113,118,2,2,'#fff');rect(117,118,2,2,'#fff')}}
  g.font='13px VT323, monospace';g.textAlign='left';const t='SALT LAKE VALLEY';const w=g.measureText(t).width+12;g.fillStyle='rgba(26,18,12,.7)';g.fillRect(6,HH-20,w,15);g.fillStyle='#f0a030';g.fillText(t,12,HH-9);
}
const LESS_MOTION=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
function frame(ts){const dt=Math.min(.05,(ts-last)/1000||0);last=ts;if(S&&S.going&&!(LESS_MOTION&&LESS_MOTION.matches))off+=dt*40;if(mode==='hunt')drawHunt(dt);else if(mode==='tomb')drawTomb();else if(mode==='sight'&&S&&S.sightNow)drawSight(S.sightNow);else if(mode==='photo'&&S&&S.photoNow)drawPhoto(S.photoNow);else if(mode==='end'&&S&&S.over)drawValley();else drawTrail();requestAnimationFrame(frame)}
requestAnimationFrame(frame);
setup();
