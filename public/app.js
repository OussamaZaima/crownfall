


(function(){
'use strict';
const E=Engine,T=E.T,G=E.G;
const PC=['var(--p0)','var(--p1)','var(--p2)','var(--p3)','var(--p4)','var(--p5)'];
const BOTS=['Ser Aldric','Lady Maren','Lord Brannoch','Dame Isolde','Ser Cedric'];
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let room=null,isHost=false,code='',view='menu',seats=[],S=null,lastKey='';
let myName='';try{myName=localStorage.getItem('cf-name')||''}catch(e){}
const initCode=(location.hash||'').replace('#','').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);
const ui={sel:-1,trade:null};


/* ---------- sound ---------- */
let ac=null,muted=false,nbuf=null;try{muted=localStorage.getItem('cf-mute')==='1'}catch(e){}
function ctx(){
  if(!ac){try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}
  if(ac.state==='suspended')ac.resume().catch(()=>{});
  return ac;
}
['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,()=>{ctx()},{passive:true}));
function tone(f,t0,d,type,g,fEnd){
  if(muted)return;const c=ctx();if(!c)return;const t=c.currentTime+t0;
  const o=c.createOscillator(),n=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);
  if(fEnd)o.frequency.exponentialRampToValueAtTime(fEnd,t+d);
  n.gain.setValueAtTime(0.0001,t);n.gain.exponentialRampToValueAtTime(g||0.2,t+0.012);n.gain.exponentialRampToValueAtTime(0.0001,t+d);
  o.connect(n);n.connect(c.destination);o.start(t);o.stop(t+d+0.03);
}
function noise(t0,d,g,f0,q,type,f1){
  if(muted)return;const c=ctx();if(!c)return;
  if(!nbuf){nbuf=c.createBuffer(1,c.sampleRate,c.sampleRate);const a=nbuf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
  const t=c.currentTime+t0,s=c.createBufferSource();s.buffer=nbuf;
  const f=c.createBiquadFilter();f.type=type||'bandpass';f.frequency.setValueAtTime(f0,t);f.Q.value=q||1;
  if(f1)f.frequency.exponentialRampToValueAtTime(f1,t+d);
  const n=c.createGain();n.gain.setValueAtTime(0.0001,t);n.gain.exponentialRampToValueAtTime(g,t+0.01);n.gain.exponentialRampToValueAtTime(0.0001,t+d);
  s.connect(f);f.connect(n);n.connect(c.destination);s.start(t,Math.random()*0.5);s.stop(t+d+0.03);
}
const SND={
  roll(){for(let k=0;k<9;k++)noise(k*0.07+Math.random()*0.03,0.045,0.35,1500+Math.random()*2200,2.5);tone(120,0.62,0.2,'sine',0.4,55);noise(0.62,0.08,0.3,500,1)},
  buy(){tone(988,0,0.2,'triangle',0.22);tone(1319,0.09,0.45,'triangle',0.24);noise(0.08,0.2,0.05,7000,1,'highpass')},
  card(){noise(0,0.28,0.22,400,1,'bandpass',3500);tone(520,0.2,0.25,'sine',0.1);tone(780,0.28,0.3,'sine',0.08)},
  build(){tone(150,0,0.12,'square',0.14,70);noise(0,0.06,0.25,900,1);tone(150,0.16,0.12,'square',0.14,70);noise(0.16,0.06,0.25,900,1);tone(220,0.34,0.3,'triangle',0.12)},
  sell(){tone(520,0,0.2,'triangle',0.16,330)},
  rent(){tone(700,0,0.1,'triangle',0.18,500);tone(560,0.1,0.1,'triangle',0.16,420);tone(420,0.2,0.25,'triangle',0.16,300)},
  coins(){[1200,1500,1800].forEach((f,i)=>tone(f,i*0.07,0.22,'triangle',0.13))},
  jail(){tone(95,0,0.7,'sawtooth',0.16,45);tone(230,0,0.5,'square',0.06);noise(0,0.15,0.3,200,1,'lowpass')},
  turn(){tone(392,0,0.22,'sine',0.16);tone(587,0.16,0.35,'sine',0.16)},
  bank(){tone(320,0,0.8,'sawtooth',0.14,70)},
  win(){[523,659,784,1046,1318].forEach((f,i)=>{tone(f,i*0.14,0.5,'triangle',0.2);tone(f/2,i*0.14,0.5,'sine',0.1)})}
};
function playLater(list,base){list.slice(0,4).forEach((k,i)=>{const d=base+i*330;if(d<=0)SND[k]&&SND[k]();else setTimeout(()=>SND[k]&&SND[k](),d)})}

/* ---------- change detection: sounds and animation hooks ---------- */
let prevS=null,fx={};
function detect(){
  fx={roll:false,pop:[],hop:[],card:false};
  const n=S;if(!n){prevS=null;return}
  const p=prevS;prevS=JSON.parse(JSON.stringify(n));
  if(!p||n.ln<p.ln||n.ln===p.ln)return;
  const snd=[];
  const fresh=n.log.slice(0,Math.min(n.log.length,n.ln-p.ln)).reverse();
  const rolled=n.r!==p.r;
  if(rolled){fx.roll=true}
  fresh.forEach(l=>{
    if(/ draws: /.test(l)){fx.card=true;snd.push('card')}
    else if(/ buys | accepts the trade/.test(l))snd.push('buy');
    else if(/builds a hold|raises a castle/.test(l))snd.push('build');
    else if(/sells a building|mortgages|redeems/.test(l))snd.push('sell');
    else if(/ pays \d+g to /.test(l))snd.push('rent');
    else if(/passes Crown Hall/.test(l))snd.push('coins');
    else if(/thrown in the Dungeon/.test(l))snd.push('jail');
    else if(/is bankrupt/.test(l))snd.push('bank');
    else if(/claims the crown/.test(l))snd.push('win');
  });
  for(let i=0;i<40;i++){
    if(n.own[i]!==p.own[i]&&n.own[i]>=0)fx.pop.push(i);
    else if(n.lv[i]>p.lv[i])fx.pop.push(i);
  }
  n.players.forEach((pl,i)=>{if(p.players[i]&&pl.p!==p.players[i].p&&!pl.b)fx.hop.push(i)});
  if(n.t!==p.t&&n.phase==='play'&&n.t===mySeat())snd.push('turn');
  if(rolled)snd.unshift('roll');
  if(snd[0]==='roll'){SND.roll();playLater(snd.slice(1),800)}else playLater(snd,0);
}

/* ---------- networking ---------- */
let pid=null;try{pid=localStorage.getItem('cf-pid')}catch(e){}
if(!pid){pid=Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('');try{localStorage.setItem('cf-pid',pid)}catch(e){}}
let es=null,me=-1,unloading=false;
addEventListener('pagehide',()=>{unloading=true});
addEventListener('pageshow',()=>{unloading=false});
function mySeat(){return me}
function cleanName(n){return String(n||'').replace(/[^\w .'-]/g,'').trim().slice(0,16)||'Lord'}
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>{t.hidden=true},2600)}
async function api(t,body){
  try{
    const r=await fetch('/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(Object.assign({p:pid,t},body||{}))});
    const j=await r.json();if(j&&j.err)toast(j.err);return j;
  }catch(e){toast('Cannot reach the server.');return {err:'net'}}
}
function send(a){return api('act',{a})}
function openRoom(c){
  if(es)es.close();
  es=new EventSource('/events?c='+encodeURIComponent(c)+'&p='+pid);
  es.onmessage=ev=>{
    let m;try{m=JSON.parse(ev.data)}catch(e){return}
    code=m.c;seats=m.seats;S=m.S;me=m.me;isHost=m.host;view=S?'game':'lobby';
    try{localStorage.setItem('cf-room',code);history.replaceState(null,'','#'+code)}catch(e){}
    render();
  };
  es.onerror=()=>{const e=es;setTimeout(()=>{if(!unloading&&es===e&&e.readyState===2){toast('That room has closed.');leave(true)}},1500)};
}
function readName(){const el=$('#nm');const n=cleanName(el?el.value:myName);myName=n;try{localStorage.setItem('cf-name',n)}catch(e){}return n}
async function startHost(solo){
  const j=await api('create',{name:readName(),bots:solo?3:0,start:!!solo});
  if(j&&j.c)openRoom(j.c);
}
async function joinGame(){
  const n=readName();const c=($('#code').value||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);
  if(c.length!==4){toast('Enter the 4-letter code.');return}
  const j=await api('join',{c,name:n});
  if(j&&j.c)openRoom(j.c);
}
function leave(quiet){
  if(es){es.close();es=null}
  if(!quiet&&code)api('leave',{c:code});
  S=null;seats=[];isHost=false;me=-1;code='';view='menu';lastKey='';ui.trade=null;closeModal();
  try{localStorage.removeItem('cf-room');history.replaceState(null,'',location.pathname)}catch(e){}
  render();
}
/* ---------- rendering ---------- */
function render(){
  const key=JSON.stringify([view,seats,S,code,mySeat(),isHost,ui.sel,!!room,muted]);
  if(key===lastKey)return;lastKey=key;
  detect();
  const mb=`<button class="btn sm" data-a="mute" aria-pressed="${muted}">${muted?'Sound off':'Sound on'}</button>`;
  $('#topinfo').innerHTML=(view==='menu'?'':`<span class="chip">Room <b>${esc(code)}</b></span><button class="btn sm" data-a="leave">Leave</button>`)+mb;
  const app=$('#app');
  if(view==='menu')app.innerHTML=menuHTML();
  else if(view==='lobby')app.innerHTML=lobbyHTML();
  else app.innerHTML=gameHTML();
  fx={};
}
function menuHTML(){
  return `<div class="card">
    <h2>Claim the throne</h2>
    <p class="mute" style="margin:0">Buy the realm, build holds and castles, bankrupt your rivals. Up to six lords per game.</p>
    <div><label for="nm">Your name</label><input id="nm" type="text" maxlength="16" value="${esc(myName)}" placeholder="Lord of nothing yet"></div>
    <div class="row"><button class="btn pri" data-a="host">Host a game</button><button class="btn" data-a="solo">Play against bots</button></div>
    <div class="row"><div><label for="code">Friend's room code</label><input id="code" type="text" maxlength="4" placeholder="ABCD" value="${esc(initCode)}" style="text-transform:uppercase;letter-spacing:.3em"></div><button class="btn" data-a="join">Join game</button></div>
    
  </div>`;
}
function lobbyHTML(){
  const rows=seats.map((s,i)=>`<div class="seat"><span class="dot" style="background:${PC[i]}"></span><span class="nm">${esc(s.n)}${i===0?' <span class="mute">(host)</span>':''}</span><span class="mute">${s.k==='bot'?'bot':s.on===false?'away':'player'}</span>${isHost&&s.k==='bot'?`<button class="btn sm" data-a="rmbot" data-i="${i}">Remove</button>`:''}</div>`).join('');
  const waiting=!isHost&&!seats.length?`<p class="mute">Looking for room ${esc(code)}…</p>`:'';
  return `<div class="card">
    <h2>The great hall</h2>
    <div><label>Room code</label><div class="codebig">${esc(code)}</div><p class="mute" style="margin:4px 0 8px;font-size:14px">Friends can type the code on the home page, or open your invite link.</p><button class="btn sm" data-a="copy">Copy invite link</button></div>
    ${waiting}<div class="seats">${rows}</div>
    ${isHost?`<div class="acts"><button class="btn" data-a="addbot" ${seats.length>=6?'disabled':''}>Add bot</button><button class="btn pri" data-a="start" ${seats.length<2?'disabled':''}>Start game (${seats.length} ${seats.length===1?'lord':'lords'})</button></div>`:`<p class="mute">Waiting for the host to start.</p>`}
  </div>`;
}
function tileHTML(i){
  const t=T[i],o=S.own[i],lv=S.lv[i];
  let pos,sd;
  if(i<=10){pos=[11,11-i];sd='sb'}else if(i<20){pos=[11-(i-10),1];sd='sl'}else if(i<=30){pos=[1,1+(i-20)];sd='st'}else{pos=[1+(i-30),11];sd='sr'}
  const corner=i%10===0;if(corner)sd='';
  let band='',inner='';
  if(t.k==='prop'){
    band=`<div class="band" style="background:${G[t.g].c}"></div>`;
    const pips=lv===5?'<span class="keep">♜</span>':Array.from({length:lv},()=>'<span class="pip"></span>').join('');
    inner=`<div class="nm">${esc(t.n)}</div><div class="pips">${pips}</div><div class="pr">${t.p}g</div>`;
  }else if(corner){
    const sub=i===0?'Collect 200g':i===10?'Just visiting':i===20?'Rest':'';
    inner=`<div class="nm">${esc(t.n)}</div><div class="pr">${sub}</div>`;
  }else if(t.k==='harbor'||t.k==='util'){inner=`<div class="nm">${esc(t.n)}</div><div class="pr">${t.p}g</div>`}
  else if(t.k==='tax'){inner=`<div class="nm">${esc(t.n)}</div><div class="pr">Pay ${t.a}g</div>`}
  else{inner=`<div class="nm">${esc(t.n)}</div>`}
  const owner=o>=0?`<div class="own" style="background:${PC[o]}"></div>`:'';
  const toks=S.players.map((p,k)=>p.p===i&&!p.b?`<span class="tok${fx.hop&&fx.hop.includes(k)?' hop':''}" style="background:${PC[k]}">${k+1}</span>`:'').join('');
  const cls=['tile',corner?'corner':sd,S.mg[i]?'mort':'',ui.sel===i?'sel':'',fx.pop&&fx.pop.includes(i)?'pop':''].filter(Boolean).join(' ');
  return `<div class="${cls}" tabindex="0" role="button" aria-label="${esc(t.n)}" data-a="sel" data-i="${i}" style="grid-area:${pos[0]}/${pos[1]}">${band}<div class="body">${inner}</div>${owner}<div class="toks">${toks}</div></div>`;
}

const ORI={1:[0,0],2:[0,-90],3:[-90,0],4:[90,0],5:[0,90],6:[0,180]};
const PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
function dieHTML(v,roll,k){
  const o=ORI[v]||ORI[1];
  const faces=[1,2,3,4,5,6].map(f=>`<div class="face f${f}">${Array.from({length:9},(_,c)=>`<i${PIPS[f].includes(c)?' class="on"':''}></i>`).join('')}</div>`).join('');
  const sx=720+k*180,sy=540-k*270;
  return `<div class="dwrap shadow${roll?' roll':''}"><div class="die3" style="--ax:${o[0]}deg;--ay:${o[1]}deg;--sx:${sx}deg;--sy:${sy}deg">${faces}</div></div>`;
}
function centerHTML(){
  const me=mySeat(),p=S.players[S.t],mine=S.t===me;
  let head,acts='',status='';
  if(S.phase==='over'){
    const w=S.players[S.win];
    return `<div class="center"><div class="win">${esc(w.n)} claims the Crown</div><p class="mute">The realm is won after ${S.r} rolls.</p>${isHost?'<div class="acts"><button class="btn pri" data-a="rematch">Back to the hall</button></div>':''}<ul class="log">${S.log.map(l=>`<li>${esc(l)}</li>`).join('')}</ul></div>`;
  }
  head=mine?'Your turn':`${esc(p.n)}${p.k==='bot'?' (bot)':''} is playing`;
  const dice=`<div class="dice">${dieHTML(S.dice[0],fx.roll,0)}${dieHTML(S.dice[1],fx.roll,1)}</div>`;
  if(mine){
    if(S.step==='roll'){
      if(p.j){status=`You are in the Dungeon (${p.j} ${p.j===1?'turn':'turns'} left). Roll doubles to escape.`;
        acts=`<button class="btn pri" data-a="roll">Roll for doubles</button><button class="btn" data-a="jailpay" ${p.m<50?'disabled':''}>Pay 50g</button>${p.x?'<button class="btn" data-a="jailcard">Use Royal Pardon</button>':''}`}
      else{status=S.again?'Doubles! Roll again.':'Roll the dice.';acts='<button class="btn pri" data-a="roll">Roll dice</button>'}
    }else if(S.step==='buy'){
      const t=T[S.pend];status=`${t.n} is unclaimed.`;
      acts=`<button class="btn pri" data-a="buy" ${p.m<t.p?'disabled':''}>Buy for ${t.p}g</button><button class="btn" data-a="pass">Pass</button>`;
    }else if(S.step==='end'){status='Build, trade, or end your turn.';acts='<button class="btn pri" data-a="end">End turn</button>'}
    else if(S.step==='debt'){
      const d=S.debt,to=d.to>=0?S.players[d.to].n:d.to===-2?'the other lords':'the crown';
      status=`You owe ${d.amt}g to ${to}. Mortgage or sell to raise gold.`;
      acts=`<button class="btn pri" data-a="pay" ${p.m<d.amt?'disabled':''}>Pay ${d.amt}g</button><button class="btn warn" data-a="bank">Declare bankruptcy</button>`;
    }
  }else{
    status=S.step==='debt'?`${esc(p.n)} must raise gold.`:S.step==='buy'?`${esc(p.n)} is deciding on ${esc(T[S.pend].n)}.`:'';
  }
  const card=S.card?`<div class="cardnote${fx.card?' flip':''}"><small>${S.card.d==='raven'?'Raven Scroll':'Royal Decree'}</small>${esc(S.card.x)}</div>`:'';
  return `<div class="center"><div class="head"><h2>${head}</h2>${dice}</div><div class="status">${status}</div><div class="acts">${acts}</div>${card}<ul class="log">${S.log.map(l=>`<li>${esc(l)}</li>`).join('')}</ul></div>`;
}
function detailHTML(){
  const i=ui.sel;if(i<0)return '<p class="mute" style="margin:0">Select any tile to see its rent.</p>';
  const t=T[i],o=S.own[i];let rows='';
  if(t.k==='prop'){
    rows=`<tr><td>Rent</td><td>${t.r}g</td></tr><tr><td>Full set</td><td>${t.r*2}g</td></tr>`+
      [1,2,3,4].map(n=>`<tr><td>${n} hold${n>1?'s':''}</td><td>${t.r*E.RM[n]}g</td></tr>`).join('')+
      `<tr><td>Castle</td><td>${t.r*E.RM[5]}g</td></tr><tr><td>Build cost</td><td>${t.h}g</td></tr>`;
  }else if(t.k==='harbor')rows='<tr><td>1 harbor</td><td>25g</td></tr><tr><td>2 harbors</td><td>50g</td></tr><tr><td>3 harbors</td><td>100g</td></tr><tr><td>4 harbors</td><td>200g</td></tr>';
  else if(t.k==='util')rows='<tr><td>One works owned</td><td>4 × dice</td></tr><tr><td>Both owned</td><td>10 × dice</td></tr>';
  else rows=`<tr><td colspan="2" class="mute">${t.k==='tax'?'Pay '+t.a+'g.':t.k==='raven'?'Draw a Raven Scroll.':t.k==='decree'?'Draw a Royal Decree.':t.k==='gojail'?'Go straight to the Dungeon.':t.n}</td></tr>`;
  const grp=t.k==='prop'?`<span class="mute"> · ${esc(G[t.g].n)}</span>`:'';
  const ow=t.p?`<div class="mute" style="margin:6px 0 0;font-size:14px">${o>=0?'Held by '+esc(S.players[o].n)+(S.mg[i]?' (mortgaged)':''):'Unclaimed · '+t.p+'g'}</div>`:'';
  return `<div style="font-weight:700">${esc(t.n)}${grp}</div><table class="rent"><tbody>${rows}</tbody></table>${ow}`;
}
function sideHTML(){
  const me=mySeat();
  const pl=S.players.map((p,i)=>{
    const sub=[p.j?'In the Dungeon':'',p.x?`${p.x} pardon${p.x>1?'s':''}`:'',`worth ${E.netWorth(S,i)}g`,i===me?'you':'',seats[i]&&i===0?'host':'',p.k==='bot'?'bot':'',seats[i]&&seats[i].on===false&&p.k==='human'?'away':''].filter(Boolean).join(' · ');
    const btns=[];
    if(!p.b&&i!==me&&me>=0&&!S.trade&&S.phase==='play')btns.push(`<button class="btn sm" data-a="trade" data-i="${i}">Trade</button>`);
    if(isHost&&i!==0&&p.k==='human'&&!p.b)btns.push(`<button class="btn sm" data-a="handbot" data-i="${i}">Hand to bot</button>`);
    return `<div class="pl ${S.t===i&&S.phase==='play'?'turn':''} ${p.b?'out':''}"><span class="dot" style="background:${PC[i]}"></span><span class="nm">${esc(p.n)}${S.t===i&&S.phase==='play'?' ◂':''}</span><span class="gold">${p.m}g</span><span class="sub">${sub}${btns.join('')}</span></div>`;
  }).join('');
  let offer='';
  const tr=S.trade;
  if(tr){
    const f=S.players[tr.f].n,t=S.players[tr.t].n;
    const list=(a,c)=>[...a.map(i=>esc(T[i].n)),...(c?[c+'g']:[])].join(', ')||'nothing';
    offer=`<div class="offer"><div><b>${esc(f)}</b> offers <b>${esc(t)}</b> a trade</div><div>${esc(f)} gives: ${list(tr.gp,tr.gc)}</div><div>${esc(t)} gives: ${list(tr.tp,tr.tc)}</div>
      <div class="acts">${me===tr.t?'<button class="btn pri sm" data-a="tyes">Accept</button><button class="btn sm" data-a="tno">Decline</button>':me===tr.f?'<button class="btn sm" data-a="tno">Withdraw</button>':''}</div></div>`;
  }
  let hold='';
  if(me>=0&&!S.players[me].b){
    const mine=[];for(let i=0;i<40;i++)if(S.own[i]===me)mine.push(i);
    hold=mine.length?mine.map(i=>{
      const t=T[i],c=t.k==='prop'?G[t.g].c:'var(--mute)';
      const b=[];
      if(t.k==='prop'){b.push(`<button class="btn sm" data-a="build" data-i="${i}" ${E.canBuild(S,me,i)?'':'disabled'} title="Build for ${t.h}g">Build</button>`);
        if(S.lv[i])b.push(`<button class="btn sm" data-a="sell" data-i="${i}" ${E.canSell(S,me,i)?'':'disabled'}>Sell</button>`)}
      b.push(S.mg[i]?`<button class="btn sm" data-a="unmort" data-i="${i}" ${E.canUnmort(S,me,i)?'':'disabled'}>Redeem ${E.unmortCost(i)}g</button>`:`<button class="btn sm" data-a="mort" data-i="${i}" ${E.canMort(S,me,i)?'':'disabled'}>Mortgage</button>`);
      const lv=S.lv[i]===5?' ♜':S.lv[i]?' ×'+S.lv[i]:'';
      return `<div class="hold"><span class="sw" style="background:${c}"></span><span>${esc(t.n)}${lv}${S.mg[i]?' <span class="mute">(mortgaged)</span>':''}</span><span class="ctl">${b.join('')}</span></div>`;
    }).join(''):'<p class="mute" style="margin:0">You own nothing yet.</p>';
  }else hold='<p class="mute" style="margin:0">Watching this game.</p>';
  return `<div class="side"><div class="box"><h3>THE LORDS</h3>${offer}${pl}</div><div class="box"><h3>YOUR HOLDINGS</h3>${hold}</div><div class="box"><h3>TILE</h3>${detailHTML()}</div></div>`;
}
function gameHTML(){
  const tiles=Array.from({length:40},(_,i)=>tileHTML(i)).join('');
  return `<div class="layout"><div class="boardscroll"><div class="board">${tiles}${centerHTML()}</div></div>${sideHTML()}</div>`;
}

/* ---------- trade modal ---------- */
function openTrade(to){
  ui.trade={to,gp:[],tp:[],gc:0,tc:0};drawTrade();
}
function closeModal(){ui.trade=null;const m=$('#modal');m.hidden=true;m.innerHTML=''}
function drawTrade(){
  const me=mySeat(),tr=ui.trade;if(!tr||me<0)return;
  const m=$('#modal');
  const others=S.players.map((p,i)=>({p,i})).filter(x=>x.i!==me&&!x.p.b);
  const list=(o,key)=>{const a=[];for(let i=0;i<40;i++)if(S.own[i]===o&&E.tileTradable(S,i))a.push(i);
    return a.length?a.map(i=>`<label><input type="checkbox" data-k="${key}" value="${i}" ${tr[key].includes(i)?'checked':''}>${esc(T[i].n)}${S.mg[i]?' (mortgaged)':''}</label>`).join(''):'<span class="mute" style="padding:4px">Nothing to trade</span>'};
  m.innerHTML=`<div class="mbox"><h2 style="font-size:18px">Propose a trade</h2>
    <div><label for="tt">With</label><select id="tt">${others.map(x=>`<option value="${x.i}" ${x.i===tr.to?'selected':''}>${esc(x.p.n)}</option>`).join('')}</select></div>
    <div class="two"><div><label>You give</label><div class="pick">${list(me,'gp')}</div><label for="gc" style="margin-top:8px">Gold you give</label><input id="gc" type="number" min="0" max="${S.players[me].m}" value="${tr.gc}"></div>
    <div><label>You get</label><div class="pick">${list(tr.to,'tp')}</div><label for="tc" style="margin-top:8px">Gold you get</label><input id="tc" type="number" min="0" max="${S.players[tr.to].m}" value="${tr.tc}"></div></div>
    <div class="acts"><button class="btn pri" data-a="tsend">Send offer</button><button class="btn" data-a="tcancel">Cancel</button></div></div>`;
  m.hidden=false;
}
$('#modal').addEventListener('change',e=>{
  const tr=ui.trade;if(!tr)return;const el=e.target;
  if(el.id==='tt'){tr.to=+el.value;tr.tp=[];tr.tc=0;drawTrade();return}
  if(el.dataset.k){const v=+el.value;const a=tr[el.dataset.k];const j=a.indexOf(v);if(el.checked&&j<0)a.push(v);if(!el.checked&&j>=0)a.splice(j,1)}
  if(el.id==='gc')tr.gc=Math.max(0,Math.floor(+el.value||0));
  if(el.id==='tc')tr.tc=Math.max(0,Math.floor(+el.value||0));
});
$('#modal').addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');
  if(b&&b.dataset.a==='tcancel')closeModal();
  if(b&&b.dataset.a==='tsend'){
    const tr=ui.trade;if(!tr)return;
    send({t:'tradeOffer',to:tr.to,gp:tr.gp,tp:tr.tp,gc:tr.gc,tc:tr.tc}).then(r=>{if(r&&!r.err)closeModal()});
  }
  if(e.target===$('#modal'))closeModal();
});

/* ---------- events ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('#app [data-a],#topinfo [data-a]');if(!b)return;
  const a=b.dataset.a,i=b.dataset.i!=null?+b.dataset.i:-1;
  switch(a){
    case 'host':startHost(false);break;
    case 'solo':startHost(true);break;
    case 'copy':{const u=location.origin+location.pathname+'#'+code;(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>toast('Invite link copied.')).catch(()=>toast(u));break}
    case 'join':joinGame();break;
    case 'leave':leave();break;
    case 'mute':muted=!muted;try{localStorage.setItem('cf-mute',muted?'1':'0')}catch(e){}if(!muted)SND.turn();lastKey='';render();break;
    case 'addbot':case 'rmbot':case 'start':case 'rematch':case 'handbot':api(a,{i});break;
    case 'sel':ui.sel=ui.sel===i?-1:i;lastKey='';render();break;
    case 'trade':openTrade(i);break;
    case 'tyes':send({t:'tradeYes'});break;
    case 'tno':send({t:'tradeNo'});break;
    default:send({t:a,i});
  }
});
document.addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('tile')){e.preventDefault();e.target.click()}
});
render();
let saved=null;try{saved=localStorage.getItem('cf-room')}catch(e){}
if(saved&&(!initCode||initCode===saved))openRoom(saved);
})();
