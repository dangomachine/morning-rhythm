{
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const dayKey=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const d0=new Date();
const key=dayKey(d0);
$('today').textContent=`${d0.getMonth()+1}月${d0.getDate()}日（${'日月火水木金土'[d0.getDay()]}）`;

/* ---------- storage ---------- */
let store={};
try{store=JSON.parse(localStorage.getItem('morning-rhythm')||'{}')}catch(e){}
if(!store[key])store[key]={};
if(!store.settings)store.settings={wake:'06:30'};
const day=store[key];
const save=()=>{try{localStorage.setItem('morning-rhythm',JSON.stringify(store))}catch(e){}};

const ITEMS=[['light','朝光','窓辺・屋外で光'],['breath','呼吸','5分以上'],['tempo','リズム運動','咀嚼か歩行'],['mind','想起','一行メモ'],['food','食事','3要素コンボ']];
const doneCount=()=>ITEMS.filter(([k])=>day[k]).length;
const drawLog=()=>{
  $('log').innerHTML=ITEMS.map(([k,n,s])=>`<button class="cell${day[k]?' done':''}" data-k="${k}" style="text-align:left;cursor:pointer;color:inherit;font:inherit"><b>${day[k]?'✓ ':''}${n}</b><span>${day[k]?'完了':s}</span></button>`).join('');
};
$('log').addEventListener('click',e=>{const c=e.target.closest('.cell');if(!c)return;const k=c.dataset.k;day[k]=!day[k];save();drawLog();drawSky()});
const mark=k=>{day[k]=true;save();drawLog();drawSky()};

/* ---------- audio / haptics / wake lock / notifications ---------- */
let ac=null;
const tone=(f,dur,vol=.15,type='sine')=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,ac.currentTime);g.gain.linearRampToValueAtTime(vol,ac.currentTime+.02);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+dur);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+dur+.05)}catch(e){}};
const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};

let lock=null,wantLock=false;
const getLock=async()=>{wantLock=true;try{if('wakeLock' in navigator&&!lock&&document.visibilityState==='visible'){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null})}}catch(e){}};
const dropLock=()=>{wantLock=false;try{lock&&lock.release()}catch(e){}lock=null};

const notify=async(title,body,url='./')=>{
  try{
    if(!('Notification' in window)||Notification.permission!=='granted')return false;
    const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();
    const opt={body,icon:'icons/icon-192.png',badge:'icons/icon-192.png',tag:'morning-rhythm',data:{url}};
    if(reg)await reg.showNotification(title,opt);else new Notification(title,opt);
    return true;
  }catch(e){return false}
};

/* ---------- sky ---------- */
const svg=$('svg');
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
let sunR=.35,glow=0;
const drawSky=()=>{
  const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;
  const hz=H*.72,lift=doneCount()/5;
  const cy=hz-H*(.08+.32*lift)-H*.18*(sunR-.35);
  const r=Math.min(W,H)*(.12+.16*sunR);
  let s=1;const rnd=()=>(s=s*16807%2147483647)/2147483647;
  const hills=[0,1,2].map(i=>{const y=hz+i*H*.06;let p=`M0 ${H} L0 ${y}`;for(let x=0;x<=W;x+=W/6){p+=` Q ${x+W/12} ${y-(20+rnd()*30)*(1-i*.2)} ${x+W/6} ${y+rnd()*8}`}return `<path d="${p} L${W} ${H}Z" fill="url(#h${i})"/>`}).join('');
  svg.innerHTML=`<defs>
  <linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d1b3a"/><stop offset="${.45-lift*.25}" stop-color="#5a3f7a"/><stop offset="${.78-lift*.2}" stop-color="#ff7a6b"/><stop offset="1" stop-color="#ffd28a"/></linearGradient>
  <radialGradient id="sg"><stop offset="0" stop-color="#fff6dc"/><stop offset=".55" stop-color="#ffd06b"/><stop offset="1" stop-color="#ffb347"/></radialGradient>
  <radialGradient id="gl"><stop offset="0" stop-color="#ffd28a" stop-opacity="${.55+glow*.4}"/><stop offset="1" stop-color="#ffd28a" stop-opacity="0"/></radialGradient>
  <linearGradient id="h0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b4a78"/><stop offset="1" stop-color="#3c2c58"/></linearGradient>
  <linearGradient id="h1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f2f5c"/><stop offset="1" stop-color="#2a2348"/></linearGradient>
  <linearGradient id="h2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#252043"/><stop offset="1" stop-color="#17152e"/></linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#sk)"/>
  <circle cx="${W/2}" cy="${cy}" r="${r*2.4}" fill="url(#gl)"/>
  <circle cx="${W/2}" cy="${cy}" r="${r}" fill="url(#sg)"/>
  <path d="M${W/2-r*.7} ${cy-r*.35} a ${r*.8} ${r*.8} 0 0 1 ${r*.5} ${-r*.45}" stroke="#fff" stroke-opacity=".6" stroke-width="3" fill="none" stroke-linecap="round"/>
  ${hills}
  <text x="${W-16}" y="${H-16}" text-anchor="end" fill="#fff" fill-opacity=".75" font-size="14">今日の実行 ${doneCount()}/5 — 実行するほど太陽が昇る</text>`;
};
const skyRO=new ResizeObserver(drawSky);skyRO.observe(svg);

/* ---------- session timer (survives background: end is a setTimeout, not rAF) ---------- */
let raf=0,endT=0,t0=0,total=0,tickFn=null,endFn=null,running=false,onStop=null;
const fmt=s=>`${Math.floor(s/60)}:${pad(Math.floor(s%60))}`;
const stop=()=>{running=false;cancelAnimationFrame(raf);clearTimeout(endT);raf=0;sunR=.35;glow=0;dropLock();if(onStop){const f=onStop;onStop=null;f()}$('phase').textContent='待機中';drawSky()};
const finish=()=>{if(!running)return;const f=endFn;stop();$('clock').textContent='0:00';f&&f()};
const loop=()=>{if(!running)return;const el=(Date.now()-t0)/1000;if(el>=total){finish();return}
  $('clock').textContent=fmt(total-el);tickFn(el);drawSky();raf=requestAnimationFrame(loop)};
const run=(secs,tick,end)=>{stop();total=secs;t0=Date.now();tickFn=tick;endFn=end;running=true;getLock();
  endT=setTimeout(finish,secs*1000);raf=requestAnimationFrame(loop)};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){if(wantLock)getLock();if(running){if((Date.now()-t0)/1000>=total)finish();else{cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}}}});
const endNotice=(t,b)=>{if(document.hidden)notify(t,b)};

/* ---------- breath ---------- */
const bind=(id,cb)=>{const el=$(id);const f=()=>{$(id+'V').textContent=el.value;cb&&cb()};el.addEventListener('input',f);f()};
const setClock=()=>{if(!running)$('clock').textContent=fmt($('bmin').value*60)};
bind('inh',setClock);bind('exh');bind('bmin',setClock);
let lastPh='';
$('bGo').addEventListener('click',()=>{
  const i=+$('inh').value,x=+$('exh').value,cyc=i+x,mins=+$('bmin').value;lastPh='';
  run(mins*60,el=>{const t=el%cyc;const inh=t<i;const k=inh?t/i:1-(t-i)/x;
    const ease=.5-.5*Math.cos(Math.PI*k);sunR=reduce?.35:.35+.65*ease;glow=ease;
    const ph=inh?'吸う':'吐く';$('phase').textContent=`${ph} ${Math.ceil(inh?i-t:cyc-t)}`;
    $('phaseSub').textContent=`${Math.floor(el/cyc)+1}サイクル目 ・ 1分あたり${(60/cyc).toFixed(1)}回`;
    if(ph!==lastPh){lastPh=ph;tone(inh?392:294,inh?.8:1.2,.12);buzz(30)}
  },()=>{$('phase').textContent='完了';$('phaseSub').textContent='呼吸セッション終了。次は想起へ';if(mins>=5)mark('breath');endNotice('呼吸セッション終了','次は30秒のポジティブ想起へ')});
});
$('bStop').addEventListener('click',stop);

/* ---------- curve gauge ---------- */
let tMin=30;
const drawCurve=el=>{const m=el/60;const stages=[['立ち上がり',0,5],['持続',5,20],['頭打ち',20,30]];
  $('curve').innerHTML=stages.filter(s=>s[1]<tMin).map(([n,a,b])=>{const bb=Math.min(b,tMin);const p=Math.max(0,Math.min(1,(m-a)/(bb-a)));return `<div><span>${n} ${a}–${bb}分</span><span class="bar"><i style="width:${p*100}%"></i></span><b>${Math.round(p*100)}%</b></div>`}).join('')};

/* ---------- tempo: mode switch ---------- */
const setMode=k=>{for(const b of $('tPreset').children)b.setAttribute('aria-pressed',b.dataset.k===k);
  $('walkBox').hidden=k!=='walk';$('chewBox').hidden=k!=='chew';tMin=k==='walk'?30:20;if(!running)drawCurve(0)};
$('tPreset').addEventListener('click',e=>{const c=e.target.closest('.chip');if(!c)return;stop();setMode(c.dataset.k)});
setMode('walk');

/* ---------- chewing metronome ---------- */
bind('bpm');
let nextBeat=0,beatN=0;
$('tGo').addEventListener('click',()=>{nextBeat=Date.now();beatN=0;
  run(tMin*60,el=>{const now=Date.now(),per=60000/+$('bpm').value;
    if(now>=nextBeat){tone(beatN%4?880:1175,.06,.2,'triangle');buzz(15);beatN++;nextBeat+=per;if(nextBeat<now)nextBeat=now+per}
    const ph=1-(nextBeat-now)/per;sunR=reduce?.35:.35+.35*Math.exp(-ph*6);glow=sunR-.35;
    $('phase').textContent=`${beatN} 回`;$('phaseSub').textContent=`${$('bpm').value}回/分 ・ ${Math.floor(el/60)}分経過`;drawCurve(el)},
  ()=>{$('phase').textContent='ここで終了';$('phaseSub').textContent='やりすぎず、ここで止める';drawCurve(tMin*60);mark('tempo');endNotice('咀嚼セッション終了','20分経過。ここで止めるのが目安')});
});
let taps=[];
$('tTap').addEventListener('click',()=>{const n=performance.now();taps=taps.filter(t=>n-t<4000);taps.push(n);
  if(taps.length>=3){const iv=(taps[taps.length-1]-taps[0])/(taps.length-1);const b=Math.max(50,Math.min(100,Math.round(60000/iv)));$('bpm').value=b;$('bpmV').textContent=b}});
$('tStop').addEventListener('click',stop);

/* ---------- walking: accelerometer step detection ---------- */
bind('wTarget');
const det={g:9.81,s:0,above:false,last:0,steps:0,iv:[],cad:0,inBand:0,lastT:0,evts:0};
const median=a=>{const b=[...a].sort((x,y)=>x-y);return b.length?b[b.length>>1]:0};
const onMotion=e=>{
  const a=e.accelerationIncludingGravity&&e.accelerationIncludingGravity.x!=null?e.accelerationIncludingGravity:e.acceleration;
  if(!a||a.x==null)return;
  det.evts++;
  const m=Math.hypot(a.x,a.y,a.z);
  det.g=det.g*.95+m*.05;                 // slow baseline (gravity)
  det.s=det.s*.55+(m-det.g)*.45;         // smoothed dynamic part
  const now=e.timeStamp||performance.now(),thr=1.1;
  if(!det.above&&det.s>thr){det.above=true;
    const dt=now-det.last;
    if(dt>250){                          // max ~240 steps/min
      if(det.last&&dt<2000){det.iv.push(dt);if(det.iv.length>8)det.iv.shift()}else det.iv=[];
      det.last=now;det.steps++;onStep();
    }
  }else if(det.above&&det.s<thr*.3)det.above=false;
};
let stepPulse=0;
const onStep=()=>{stepPulse=Date.now();if(det.iv.length>=3)det.cad=Math.round(60000/median(det.iv));if($('clk').value==='sync'&&det.cad){tone(det.steps%4?880:1175,.05,.18,'triangle')}};
const needPerm=()=>typeof DeviceMotionEvent!=='undefined'&&typeof DeviceMotionEvent.requestPermission==='function';
const askMotion=async()=>{
  if(typeof DeviceMotionEvent==='undefined')return 'unsupported';
  if(needPerm()){try{const r=await DeviceMotionEvent.requestPermission();if(r!=='granted')return 'denied'}catch(e){return 'denied'}}
  return 'ok';
};
$('wGo').addEventListener('click',async()=>{
  const r=await askMotion();
  if(r==='unsupported'){$('wMsg').textContent='この端末・ブラウザには加速度センサーがない。咀嚼モードのメトロノームを使う。';return}
  if(r==='denied'){$('wMsg').textContent='モーションへのアクセスが拒否された。iPhoneは「設定 › Safari › モーションと画面の向きへのアクセス」も確認。';return}
  Object.assign(det,{g:9.81,s:0,above:false,last:0,steps:0,iv:[],cad:0,inBand:0,lastT:0,evts:0});
  window.addEventListener('devicemotion',onMotion);
  let leadNext=Date.now(),leadN=0;
  $('wMsg').textContent='計測中。画面を点けたまま、スマホをポケットか手に。';
  run(tMin*60,el=>{
    const now=Date.now();
    if(el>3&&det.evts===0)$('wMsg').textContent='センサーの値が来ていない。PCではなくスマホで、HTTPSのページから開く。';
    if(det.last&&performance.now()-det.last>3000)det.cad=0;   // stopped walking
    const tgt=+$('wTarget').value;
    if(det.lastT){const dt=(now-det.lastT)/1000;if(det.cad>=tgt-10&&det.cad<=tgt+10)det.inBand+=dt}
    det.lastT=now;
    if($('clk').value==='lead'&&now>=leadNext){tone(leadN%4?880:1175,.05,.18,'triangle');leadN++;leadNext+=60000/tgt;if(leadNext<now)leadNext=now+60000/tgt}
    const ph=(now-stepPulse)/250;sunR=reduce?.35:.35+.3*Math.exp(-ph*3);glow=sunR-.35;
    $('wCad').textContent=det.cad||'—';$('wSteps').textContent=det.steps;$('wIn').textContent=fmt(det.inBand);
    $('phase').textContent=det.cad?`${det.cad} 歩/分`:'歩き始めて';
    $('phaseSub').textContent=det.cad?(det.cad<tgt-10?`目標${tgt}まで少し速く`:det.cad>tgt+10?'速すぎ。少し落とす':'目標帯の中'):`${Math.floor(el/60)}分経過`;
    drawCurve(el);
  },()=>{$('phase').textContent='ここで終了';$('phaseSub').textContent=`${det.steps}歩・目標帯${fmt(det.inBand)}。疲れ切る前に止める`;drawCurve(tMin*60);mark('tempo');endNotice('30分歩いた','ここで終了。クールダウンして戻る')});
  onStop=()=>window.removeEventListener('devicemotion',onMotion);
});
$('wStop').addEventListener('click',()=>{const el=running?(Date.now()-t0)/60000:0;stop();if(el>=20)mark('tempo')});

/* ---------- light mission ---------- */
const ms=$('mission');
let msRun=false;
const startMission=()=>{stop();msRun=true;ms.classList.add('on');$('msGo').hidden=true;getLock();
  try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}
  const st=performance.now(),dur=60000;
  const cols=[[255,122,107],[255,179,71],[255,232,190],[255,249,253]];
  const step=now=>{if(!msRun)return;const k=Math.min(1,(now-st)/dur);const f=k*(cols.length-1),i=Math.min(cols.length-2,Math.floor(f)),u=f-i;
    const c=cols[i].map((v,j)=>Math.round(v+(cols[i+1][j]-v)*u));ms.style.background=`rgb(${c})`;
    if(k<1){$('msTitle').textContent='目を開けて、画面を見る';$('msText').textContent=`夜明けの色から昼の白へ。残り${Math.ceil((1-k)*60)}秒`;requestAnimationFrame(step)}
    else{$('msTitle').textContent='いま窓を開けて、空を見る';$('msText').textContent='画面の光はここまで。屋外か窓辺で10分以上。終わったらログの「朝光」を押す。';tone(523,1,.15);dropLock()}};
  requestAnimationFrame(step)};
const offerMission=()=>{ms.style.background='#ff7a6b';ms.classList.add('on');$('msGo').hidden=false;$('msTitle').textContent='おはよう。起床時刻になった';$('msText').textContent='タップして60秒のサンライズを始める。';};
$('lGo').addEventListener('click',startMission);
$('msGo').addEventListener('click',e=>{e.stopPropagation();startMission()});
$('msClose').addEventListener('click',e=>{e.stopPropagation();msRun=false;ms.classList.remove('on');dropLock();try{document.fullscreenElement&&document.exitFullscreen()}catch(er){}if(location.hash)history.replaceState(null,'',location.pathname)});

/* ---------- mind ---------- */
let prompt='今日楽しみなこと';
$('prompts').addEventListener('click',e=>{const c=e.target.closest('.chip');if(!c)return;for(const b of $('prompts').children)b.setAttribute('aria-pressed',b===c);prompt=c.textContent});
if(day.mindText){$('mText').value=day.mindText;$('mMsg').textContent='今日の分は保存済み'}
$('mSave').addEventListener('click',()=>{const v=$('mText').value.trim();if(!v){$('mMsg').textContent='一行入れてから保存';return}day.mindText=v;day.mindPrompt=prompt;mark('mind');$('mMsg').textContent='保存した'});

/* ---------- food ---------- */
const FOODS=[['納豆','T'],['鮭・魚','T'],['卵','T'],['牛乳・ヨーグルト','T'],['豆腐','T'],['ごはん','C'],['オートミール','C'],['全粒パン','C'],['バナナ','CB'],['ナッツ','BT'],['ほうれん草','B'],['味噌汁（わかめ）','B']];
const sel=new Set(day.foods||[]);
const drawFood=()=>{
  $('foods').innerHTML=FOODS.map(([n])=>`<button class="chip" aria-pressed="${sel.has(n)}">${n}</button>`).join('');
  const has=t=>[...sel].some(n=>(FOODS.find(f=>f[0]===n)||['',''])[1].includes(t));
  const g=[['トリプトファン','T'],['炭水化物','C'],['B6・Mg','B']].map(([n,t])=>[n,has(t)?1:0]);
  $('foodG').innerHTML=g.map(([n,p])=>`<div><span>${n}</span><span class="bar"><i style="width:${p*100}%"></i></span><b>${p?'あり':'—'}</b></div>`).join('');
  const all=g.every(x=>x[1]);
  $('foodMsg').textContent=all?'3要素がそろった。なお、高たんぱくの食事では他のアミノ酸も増えるため、炭水化物で脳への取り込み比が上がる効果は小さくなる。素材の組み合わせを覚える道具として使う。':'材料、主食、B6・マグネシウム源をそれぞれ1つ以上選ぶ。';
  if(all&&!day.food)mark('food');
};
$('foods').addEventListener('click',e=>{const c=e.target.closest('.chip');if(!c)return;const n=c.textContent;sel.has(n)?sel.delete(n):sel.add(n);day.foods=[...sel];save();drawFood()});
drawFood();

/* ---------- tabs ---------- */
const tabs=[...document.querySelectorAll('.tabs button')];
const SUB={breath:'太陽が膨らむ間に吸い、沈む間に吐く',tempo:'太陽が一歩ごとに脈打つ',light:'全画面で夜明け→白昼の色を60秒',mind:'一行書くだけで終わり',food:'今朝食べるものを選ぶ'};
const show=v=>{for(const b of tabs)b.setAttribute('aria-selected',b.dataset.v===v);for(const s of document.querySelectorAll('.view'))s.hidden=s.id!=='v-'+v;if(!running)$('phaseSub').textContent=SUB[v]};
for(const b of tabs)b.addEventListener('click',()=>show(b.dataset.v));

/* ---------- wake time, reminders ---------- */
$('wake').value=store.settings.wake||'06:30';
const pushSettings=async()=>{   // the service worker cannot read localStorage, so mirror settings into Cache Storage
  try{const c=await caches.open('mr-settings');await c.put('./__settings',new Response(JSON.stringify({wake:$('wake').value})))}catch(e){}
};
let wakeTimer=0;
const armWake=()=>{clearTimeout(wakeTimer);const [h,m]=$('wake').value.split(':').map(Number);if(isNaN(h))return;
  const now=new Date(),t=new Date(now.getFullYear(),now.getMonth(),now.getDate(),h,m,0);if(t<=now)t.setDate(t.getDate()+1);
  const ms_=t-now;if(ms_>2**31-1)return;
  wakeTimer=setTimeout(()=>{if(store.settings.notified!==dayKey()){store.settings.notified=dayKey();save();notify('おはよう。朝のリズム習慣','タップして60秒サンライズ→窓辺へ','./#sunrise')}offerMission();armWake()},ms_)};
$('wake').addEventListener('change',()=>{store.settings.wake=$('wake').value;save();pushSettings();armWake();$('setMsg').textContent=`起床時刻を${$('wake').value}にした。カレンダーのアラームも作り直す。`});

const icsDate=d=>`${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
$('ics').addEventListener('click',()=>{
  const [h,m]=$('wake').value.split(':').map(Number);const now=new Date();
  const st=new Date(now.getFullYear(),now.getMonth(),now.getDate(),h,m,0);if(st<=now)st.setDate(st.getDate()+1);
  const url=location.href.split('#')[0]+'#sunrise';
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//morning-rhythm//JA','CALSCALE:GREGORIAN','BEGIN:VEVENT',
    `UID:morning-rhythm-${Date.now()}@local`,`DTSTAMP:${icsDate(now)}`,`DTSTART:${icsDate(st)}`,'DURATION:PT15M','RRULE:FREQ=DAILY',
    'SUMMARY:朝のリズム習慣',`DESCRIPTION:サンライズ60秒→窓辺で光10分→呼吸5分。${url}`,`URL:${url}`,
    'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:朝のリズム習慣','TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR'];
  const blob=new Blob([lines.join('\r\n')+'\r\n'],{type:'text/calendar;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='morning-rhythm.ics';document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
  $('setMsg').textContent='.icsを保存した。開くとカレンダーに毎日の予定とアラームが入る。予定の中のリンクから戻るとサンライズが始まる。';
});

$('nPerm').addEventListener('click',async()=>{
  if(!('Notification' in window)){$('setMsg').textContent='このブラウザは通知に非対応。iPhoneはホーム画面に追加したPWA（iOS 16.4以降）からのみ通知できる。';return}
  const p=await Notification.requestPermission();
  if(p==='granted'){await registerPeriodic();notify('通知を有効にした','アプリを開いている間は起床時刻とセッション終了で通知する');}
  renderCaps();
});

/* periodic background sync: Chrome/Android, installed PWA only; timing is up to the browser */
let periodicOK=false;
const registerPeriodic=async()=>{try{const reg=await navigator.serviceWorker.ready;if(!('periodicSync' in reg))return;
  const st=await navigator.permissions.query({name:'periodic-background-sync'});if(st.state!=='granted')return;
  await reg.periodicSync.register('morning-check',{minInterval:12*60*60*1000});periodicOK=true;renderCaps()}catch(e){}};

/* install prompt */
let deferred=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;$('install').hidden=false});
$('install').addEventListener('click',async()=>{if(!deferred)return;deferred.prompt();await deferred.userChoice;deferred=null;$('install').hidden=true;renderCaps()});

const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const renderCaps=()=>{
  const np='Notification' in window?Notification.permission:'none';
  const rows=[
    ['ホーム画面から起動',standalone(),standalone()?'起動中':isIOS?'共有 › ホーム画面に追加':'インストールで追加'],
    ['通知',np==='granted',np==='granted'?'許可済み':np==='denied'?'拒否（端末設定で戻す）':np==='none'?(isIOS?'ホーム画面版のみ':'非対応'):'未許可'],
    ['加速度センサー',typeof DeviceMotionEvent!=='undefined',typeof DeviceMotionEvent!=='undefined'?(needPerm()?'歩行開始時に許可':'利用可'):'非対応'],
    ['画面スリープ防止','wakeLock' in navigator,'wakeLock' in navigator?'利用可':'非対応（自動ロックを延ばす）'],
    ['振動','vibrate' in navigator,'vibrate' in navigator?'利用可':'非対応（iPhoneは不可）'],
    ['オフライン動作','serviceWorker' in navigator&&isSecureContext,'serviceWorker' in navigator&&isSecureContext?'利用可':'HTTPSが必要'],
    ['定期バックグラウンド同期',periodicOK,periodicOK?'登録済み（時刻はブラウザ任せ）':'非対応・未登録'],
  ];
  $('caps').innerHTML=rows.map(([n,ok,t])=>`<div><span>${n}</span><i class="${ok?'y':'n'}">${t}</i></div>`).join('');
};

/* service worker */
if('serviceWorker' in navigator&&isSecureContext){
  navigator.serviceWorker.register('sw.js').then(()=>{pushSettings();if('Notification' in window&&Notification.permission==='granted')registerPeriodic()}).catch(()=>{});
}

/* launch routing: notification / calendar link opens #sunrise */
const route=()=>{if(location.hash==='#sunrise'){show('light');offerMission()}};
window.addEventListener('hashchange',route);

drawCurve(0);drawLog();drawSky();renderCaps();armWake();route();
}
