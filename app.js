{
const $=i=>document.getElementById(i),root=document.documentElement,framed=window!==window.top;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
// 共用電腦模式改用 sessionStorage，關掉分頁就消失
let shared=false;try{shared=sessionStorage.getItem('mind-shared')==='1'}catch{}
const box=()=>shared?sessionStorage:localStorage;
const store={get(k,d){try{return JSON.parse(box().getItem('mind-'+k))??d}catch{return d}},set(k,v){try{box().setItem('mind-'+k,JSON.stringify(v))}catch{}}};
const DEF={size:'m',theme:'auto',scene:'auto',bell:true,amb:'none',vol:60,vib:false,rate:'0.8',prep:true,pace:'1',still:false};
const set={...DEF,...store.get('set',{})};
const still=()=>set.still||matchMedia('(prefers-reduced-motion:reduce)').matches;
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const sum=a=>a.reduce((x,y)=>x+y[1],0);

/* 聲音 */
let ac,master,amb;
function audio(){ac??=new(window.AudioContext||webkitAudioContext)();if(!master){master=ac.createGain();master.connect(ac.destination)}master.gain.value=set.vol/60;ac.resume();return ac}
const quiet=()=>run?.k==='g'&&guide.quiet;
function bell(f=528,v=.16){if(!set.bell||quiet())return;try{const a=audio(),t=a.currentTime;for(const[m,g]of[[1,1],[2.76,.3]]){const o=a.createOscillator(),n=a.createGain();o.frequency.value=f*m;n.gain.setValueAtTime(0,t);n.gain.linearRampToValueAtTime(v*g,t+.02);n.gain.exponentialRampToValueAtTime(.0001,t+3);o.connect(n).connect(master);o.start(t);o.stop(t+3)}}catch{}}
const AMB={none:'沒有',wave:'湖水',rain:'雨聲',wind:'風聲'};
function ambient(on){
 if(amb){const x=amb;amb=null;try{x.g.gain.setTargetAtTime(0,ac.currentTime,.3);setTimeout(()=>x.n.forEach(s=>s.stop()),1500)}catch{}}
 if(!on||set.amb==='none')return;
 try{const a=audio(),b=a.createBuffer(1,a.sampleRate*4,a.sampleRate),d=b.getChannelData(0);let l=0;
  for(let i=0;i<d.length;i++){const w=Math.random()*2-1;if(set.amb==='rain')d[i]=w*.35;else{l=(l+.02*w)/1.02;d[i]=l*3.5}}
  const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain(),o=a.createOscillator(),og=a.createGain();
  s.buffer=b;s.loop=true;const K={wave:['lowpass',650,.35,.11,.2],rain:['highpass',1400,.16,.07,.03],wind:['bandpass',380,.6,.06,.35]}[set.amb];
  f.type=K[0];f.frequency.value=K[1];g.gain.setValueAtTime(0,a.currentTime);g.gain.linearRampToValueAtTime(K[2],a.currentTime+2);o.frequency.value=K[3];og.gain.value=K[4];o.connect(og).connect(g.gain);
  s.connect(f).connect(g).connect(master);s.start();o.start();amb={g,n:[s,o]}}catch{}
}
const buzz=p=>{if(set.vib&&!quiet())try{navigator.vibrate?.(p)}catch{}};
const hush=()=>window.speechSynthesis?.cancel();
const speak=t=>{if(!$('voice').checked||!window.speechSynthesis)return;hush();const u=new SpeechSynthesisUtterance(t);u.lang='zh-TW';const vs=speechSynthesis.getVoices(),v=vs.find(x=>/^zh[-_]TW/i.test(x.lang))||vs.find(x=>/^zh/i.test(x.lang));if(v)u.voice=v;u.rate=+set.rate;speechSynthesis.speak(u)};
if(!window.speechSynthesis)$('voicebox').hidden=true;else speechSynthesis.getVoices();
$('voice').checked=store.get('voice',false);

/* 練習引擎：同一時間只有一個在進行。key 例如 b-slow 呼吸、g-five 引導、t-sit 靜坐 */
let own=store.get('own',[4,2,6,0]);
const ownSeg=()=>[['吸氣',own[0],0,1],['停',own[1],1,1],['呼氣',own[2],1,0],['停',own[3],0,0]].filter(s=>s[1]>0);
const PO=PATS.find(p=>p.id==='own');PO.seg=ownSeg();
let pat=PATS.find(p=>p.id===store.get('pat'))||PATS[0],mins=store.get('mins',3),guide=GUIDES[0],sit=store.get('sit',[10,0]);
const steps=(g=guide)=>g.steps.map(([t,s])=>[t,Math.round(s*set.pace)]);
let run=null,lock=null,key='b-slow',mood=null,stage='ask',view='home',last=null,plan=null;
const find=k=>({b:PATS,g:GUIDES,t:[SIT]})[k[0]]?.find(x=>x.id===k.slice(2));
const total=(k=key[0])=>k==='b'?Math.ceil(mins*60/sum(pat.seg))*sum(pat.seg):k==='g'?sum(steps()):sit[0]*60;
const at=(segs,t)=>{let i=0;while(i<segs.length-1&&t>=segs[i][1]){t-=segs[i][1];i++}return[i,t]};
const sun=y=>{const m=still()?.6:y;$('sun').setAttribute('transform',`translate(0 ${370-210*m})`);$('glint').setAttribute('opacity',(.3+.7*m).toFixed(2))};
const text=(i,t)=>{if($(i).textContent!==t)$(i).textContent=t};
const mint=s=>s<90?'大約 1 分鐘':`大約 ${Math.round(s/60)} 分鐘`;
function draw(){
 const k=key[0],el=run?Math.max(0,run.el):0,wait=run&&run.el<0?Math.ceil(-run.el):0,left='剩下 '+clock(Math.ceil(total()-el));
 $('s-do').classList.toggle('running',!!run);$('show').classList.toggle('phase',!!run&&k!=='g'&&!(k==='t'&&wait));$('breathe').classList.toggle('guide',k==='g');
 text('go',!run?'開始':run.on?'暫停':'繼續');$('bar').style.width=100*el/total()+'%';
 $('prev').hidden=$('next').hidden=k!=='g';
 if(!run){text('say',k==='g'?guide.info:k==='b'?pat.desc:SIT.desc);text('pnum','');text('ginfo',mint(total()));sun(.62)}
 else if(k==='b'){
  if(wait){text('say','準備');text('pnum',String(wait));sun(0)}
  else{const[i,x]=at(pat.seg,el%sum(pat.seg)),s=pat.seg[i],e=(1-Math.cos(Math.PI*x/s[1]))/2;
   text('say',s[0]);text('pnum',String(Math.ceil(s[1]-x)));sun(s[2]+(s[3]-s[2])*e);
   if(run.i!==i){run.i=i;if(run.on){bell(s[3]>s[2]?528:s[3]<s[2]?396:462,.06);buzz(s[3]>s[2]?[60,60,60]:60)}}}
  text('ginfo',left)}
 else if(k==='g'){const st=steps(),[i]=at(st,el);sun(.15+.85*el/total());text('pnum','');
  text('say',wait?`${wait} 秒後開始`:st[i][0]);text('ginfo',`第 ${i+1} 步，共 ${st.length} 步。${left}`);$('prev').disabled=i===0;$('next').disabled=i===st.length-1;
  if(!wait&&run.i!==i){run.i=i;if(run.on){bell();buzz(60);speak(st[i][0])}}}
 else{const n=sit[1]?Math.floor(el/(sit[1]*60)):0;sun(.15+.85*el/total());text('pnum','');text('say',wait?`${wait} 秒後開始`:clock(Math.ceil(total()-el)));text('ginfo','');
  if(!wait&&run.i!==n){run.i=n;if(run.on){bell(n?462:528);buzz(60)}}}
 $('mini').hidden=view==='home'||!run;if(run){text('mtext',`${find(key).name}，${left}`);text('mgo',run.on?'暫停':'繼續')}
}
async function awake(on){try{if(on)lock=await navigator.wakeLock.request('screen');else{await lock?.release();lock=null}}catch{}}
function setStage(s){stage=s;for(const x of['ask','do','after'])$('s-'+x).hidden=x!==s;const n=['ask','do','after'].indexOf(s);[...$('trail').children].forEach((li,i)=>{li.className=i===n?'on':i<n?'past':'';i===n?li.setAttribute('aria-current','step'):li.removeAttribute('aria-current')})}
function stop(done){
 if(!run)return;const{el}=run,q=quiet(),id=key,name=find(key).name;run=null;hush();ambient(false);awake(false);full(false);draw();
 if(!done&&el<60)return;
 if(done&&!q){bell(396,.2);buzz([120,80,120])}
 store.set('last',id);again();
 // 從計畫頁開始並做完，就自動幫忙打勾
 if(done&&plan&&plan.key===id&&!ticks.includes(plan.i)){ticks=[...ticks,plan.i];store.set('days',ticks);days();plan=null}
 last=add({name,sec:Math.round(el)});
 if(done&&q){text('ginfo','做完了，已經記下來。晚安。');return}
 text('atext',`你做了${name}，${len(last.sec)}，已經記下來。和剛才比起來：`);$('reply').hidden=true;$('dnote').value='';text('dmsg','');$('afters').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'));setStage('after');if(view==='home'){scrollTo(0,0);$('ah').focus({preventScroll:true})}
}
function toggle(){
 if(run){run.on=!run.on;if(!run.on)hush()}
 else{setStage('do');run={k:key[0],el:set.prep?-3:0,on:true,last:0,i:-1};if(set.bell)try{audio()}catch{}}
 awake(run.on);ambient(run.on);run.last=performance.now();draw(); // 音效載入可能卡一下，載完才開始計時
}
setInterval(()=>{if(!run?.on)return;const n=performance.now();run.el+=(n-run.last)/1000;run.last=n;if(run.el>=total()){run.el=total();stop(true)}else draw()},50);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&run?.on)awake(true)});
$('go').onclick=toggle;$('mgo').onclick=toggle;$('end').onclick=()=>stop();$('mback').onclick=()=>nav(key);
const jump=d=>{const[i]=at(steps(),Math.max(0,run.el));if(i+d<0||i+d>=steps().length)return;run.el=sum(steps().slice(0,i+d));draw()};
$('prev').onclick=()=>jump(-1);$('next').onclick=()=>jump(1);
$('voice').onchange=()=>{store.set('voice',$('voice').checked);if(!$('voice').checked)hush()};

/* 全螢幕 */
const isFull=()=>$('breathe').classList.contains('full');
function full(on){if(on===isFull())return;$('breathe').classList.toggle('full',on);text('fullb',on?'離開全螢幕':'全螢幕');document.body.style.overflow=on?'hidden':'';
 try{if(on)root.requestFullscreen?.()?.catch(()=>{});else if(document.fullscreenElement)document.exitFullscreen()}catch{}}
$('fullb').onclick=()=>full(!isFull());
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)full(false)});
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||view!=='home'||stage!=='do'||document.querySelector('dialog[open]')||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
 if(e.key==='Escape')full(false);
 else if(e.key===' '&&!/^(BUTTON|A|SUMMARY)$/.test(e.target.tagName)){e.preventDefault();toggle()}
 else if(!run)return;
 else if(e.key==='f'||e.key==='F')full(!isFull());
 else if(key[0]==='g'&&e.key==='ArrowRight')jump(1);else if(key[0]==='g'&&e.key==='ArrowLeft')jump(-1);
});

/* 網址就是位置：#home 問感覺，#g-five 開練習，其餘是分頁。手機的返回鍵因此也能用 */
const VIEWS=['home','practice','plan','log','learn','teach','help'];
function route(){
 let h=location.hash.slice(1);h={breathe:'home',evidence:'learn',sit:'t-sit'}[h]||h;
 if(/^[bgt]-/.test(h)&&find(h)){setKey(h);setStage('do');view='home'}
 else{view=VIEWS.includes(h)?h:'home';if(view==='home')setStage(run?'do':'ask')}
 if(!run)full(false);
 for(const x of VIEWS)$('v-'+x).hidden=x!==view;
 document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+view?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 scrollTo(0,0);if(view==='log')log();draw()}
const nav=h=>{if(location.hash==='#'+h)route();else location.hash=h};
addEventListener('hashchange',route);
// 點到目前所在的連結也要有反應，例如練習中按「開始」
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a||a.id==='skip'||e.ctrlKey||e.metaKey)return;e.preventDefault();nav(a.hash.slice(1))});

/* 第一步：選感覺 */
$('moods').innerHTML=MOODS.map((m,i)=>`<button data-m="${i}">${m[0]}</button>`).join('');
$('moods').onclick=e=>{const b=e.target.closest('button');if(!b)return;mood=+b.dataset.m;nav(MOODS[mood][2][0])};
function again(){const k=store.get('last',''),x=/^[bgt]-/.test(k)&&find(k);$('again').hidden=!x;if(x)$('again').innerHTML=`<a href="#${k}">再做一次上次的「${x.name}」</a>`}
/* 第二步：一個練習 */
function setKey(k){
 if(k!==key&&run)stop();
 if(mood!==null&&!MOODS[mood][2].includes(k))mood=null;
 if(plan&&plan.key!==k)plan=null;
 key=k;const x=find(k);if(k[0]==='b'){pat=x;store.set('pat',x.id);$('pat-'+x.id).checked=true;$('own').hidden=x.id!=='own'}
 if(k[0]==='g'){guide=x;$('steps').innerHTML=steps().map(s=>`<li>${s[0]}（${s[1]} 秒）</li>`).join('')}
 text('gname',x.name);text('why',mood===null?'':MOODS[mood][1]);$('why').hidden=mood===null;text('gmsg','');
 $('tb').hidden=k[0]!=='b';$('tg').hidden=k[0]!=='g';$('tt').hidden=k[0]!=='t'}
const other=()=>{if(mood===null)return nav('practice');const l=MOODS[mood][2];nav(l[(l.indexOf(key)+1)%l.length])};
$('other').onclick=other;
const picks=(id,name,arr,cur,fn)=>{const b=$(id);b.querySelectorAll('.pick').forEach(x=>x.remove());b.insertAdjacentHTML('beforeend',arr.map(([v,l])=>`<label class="pick"><input type="radio" name="${name}" id="${name}-${v}" value="${v}" ${v===cur?'checked':''}><span>${l}</span></label>`).join(''));b.onchange=e=>fn(e.target.value)};
picks('pats','pat',PATS.map(p=>[p.id,p.name]),pat.id,v=>nav('b-'+v));
picks('mins','min',[1,3,5,10].map(m=>[m,m+' 分鐘']),mins,v=>{mins=+v;store.set('mins',mins);draw()});
$('own').innerHTML=['吸氣','停','呼氣','停'].map((n,i)=>`<label>${n}<select id="own-${i}">${[...Array(11).keys()].filter(x=>i%2||x>1).map(x=>`<option ${x===own[i]?'selected':''}>${x}</option>`).join('')}</select></label>`).join('');
$('own').onchange=()=>{own=[0,1,2,3].map(i=>+$('own-'+i).value);store.set('own',own);PO.seg=ownSeg();draw()};
$('tmin').innerHTML=[3,5,10,15,20,30,45].map(m=>`<option value="${m}">${m} 分鐘</option>`).join('');$('tmin').value=sit[0];$('tint').value=sit[1];
$('tmin').onchange=$('tint').onchange=()=>{sit=[+$('tmin').value,+$('tint').value];store.set('sit',sit);draw()};
const copy=async(t,m)=>{try{await navigator.clipboard.writeText(t);text(m,'已複製')}catch{text(m,'無法複製')}};
$('glink').onclick=()=>copy((framed?'https://102938374jdk.github.io/mindfulness-lake/':location.href.split('#')[0])+'#'+key,'gmsg');
/* 第三步：看變化 */
const REPLY={更平靜:'很好。把現在這個感覺，帶到下一件事。',差不多:'這樣也很正常，不是每次都會有感覺。可以再試一個，或先去休息。',更不舒服:'謝謝你注意到了。先看看四周、喝口水，不用再勉強做練習。如果一直很難受，找個人說說。'};
$('afters').onclick=e=>{const v=e.target.closest('button')?.textContent;if(!v||!last)return;last.after=v;keep();$('afters').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===v));$('reply').hidden=false;text('rtext',REPLY[v]);$('rhelp').hidden=v!=='更不舒服';$('again2').hidden=v==='更不舒服';if(innerWidth<=900)$('reply').scrollIntoView({block:'nearest'})};
$('again2').onclick=()=>{setStage('ask');other()};
$('dsave').onclick=()=>{const n=$('dnote').value.trim();if(!n||!last)return;last.note=n;keep();text('dmsg','存好了')};

/* 所有練習 */
const secOf=k=>k[0]==='g'?sum(steps(find(k))):k[0]==='b'?mins*60:sit[0]*60;
function book(){$('book').innerHTML=BOOK.map(([t,l])=>`<section><h3>${t}</h3>${l.map(k=>{const x=find(k);return`<a href="#${k}"><b>${x.name}</b><span>${mint(secOf(k)).slice(3)}</span><span class="small">${x.info||x.desc}</span></a>`}).join('')}</section>`).join('')}
const now=new Date();let mi=Math.floor((now-new Date(now.getFullYear(),0,0))/864e5)%MINI.length;
const mini=()=>{text('minitext',MINI[mi]);text('minimsg','');$('minidone').disabled=false};
$('mininext').onclick=()=>{mi=(mi+1)%MINI.length;mini()};
$('minidone').onclick=()=>{add({name:'小練習：'+MINI[mi]});text('minimsg','記下來了');$('minidone').disabled=true};

/* 計畫 */
let ticks=store.get('days',[]);
const dayBtn=(i,c='')=>`<button class="${c}" data-day="${i}" aria-label="開始第 ${i+1} 天的練習">${c?'開始今天的練習':'開始'}</button>`;
function days(){$('days').innerHTML=DAYS.map(([k,why],i)=>`<li><label class="chk"><input type="checkbox" id="day-${i}" ${ticks.includes(i)?'checked':''}>第 ${i+1} 天</label><p><b>${find(k).name}</b>，${why}</p>${dayBtn(i)}</li>`).join('');prog()}
function prog(){const n=ticks.length,i=DAYS.findIndex((_,i)=>!ticks.includes(i));text('prog',n?`已完成 ${n} 天，還有 ${DAYS.length-n} 天。漏掉沒關係，接著做就好。`:'一天一個小練習，漏掉沒關係，接著做就好。');$('dbar').style.width=100*n/DAYS.length+'%';
 $('today').innerHTML=i<0?'<p class="big">十四天都完成了。留下最喜歡的一兩個，繼續做就好。</p>':`<p class="big">第 ${i+1} 天：${find(DAYS[i][0]).name}</p><p>${DAYS[i][1]}。${mint(secOf(DAYS[i][0]))}。</p>${dayBtn(i,'go')}`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-day]');if(!b)return;const i=+b.dataset.day,k=DAYS[i][0];mood=null;plan={i,key:k};nav(k)});
$('days').onchange=e=>{const i=+e.target.id.slice(4);ticks=e.target.checked?[...ticks,i]:ticks.filter(x=>x!==i);store.set('days',ticks);prog()};
const ALL=[...PATS.filter(p=>p.id!=='own').map(p=>'b-'+p.id),...GUIDES.map(g=>'g-'+g.id)];
$('cuewhat').innerHTML=ALL.map(k=>`<option value="${k}">${find(k).name}</option>`).join('');
const cue=store.get('cue',['刷完牙','g-space']);$('cue').value=cue[0];$('cuewhat').value=cue[1];
const cueText=()=>text('cuetext',`${$('cue').value}之後，我就做${find($('cuewhat').value).name}。`);
$('cue').onchange=$('cuewhat').onchange=()=>{store.set('cue',[$('cue').value,$('cuewhat').value]);cueText()};
function save(name,type,body){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
const p2=n=>String(n).padStart(2,'0'),ymd=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
$('ics').onclick=()=>{const d=ymd(new Date()).replace(/-/g,''),t=($('at').value||'21:30').replace(':','')+'00';
 save('正念提醒.ics','text/calendar',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//mindfulness-lake//TW','BEGIN:VEVENT',`UID:${Date.now()}@mindfulness-lake`,`DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g,'')}`,`DTSTART:${d}T${t}`,'DURATION:PT5M','RRULE:FREQ=DAILY','SUMMARY:正念練習','DESCRIPTION:https://102938374jdk.github.io/mindfulness-lake/','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:正念練習','TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n'))};
// 內嵌預覽不能下載或列印，就不顯示按鈕
if(framed){$('icsbox').hidden=true;document.querySelector('.dl').hidden=true;$('print').hidden=true;$('printsheet').hidden=true}

/* 紀錄 */
let favs=store.get('favs',[]),recs=store.get('recs',[]),gone=null,cur=new Date(now.getFullYear(),now.getMonth(),1),day=null,limit=6;
const dayKey=t=>ymd(new Date(t));
const when=t=>new Date(t).toLocaleString('zh-TW',{year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
const len=s=>s<60?s+' 秒':Math.round(s/60)+' 分鐘';
const line=r=>[r.name&&(r.sec?`${r.name}，${len(r.sec)}`:r.name),r.after&&'做完'+r.after,r.feel,r.note].filter(Boolean).join('。');
function add(r){const x={id:Date.now()+'-'+Math.random().toString(36).slice(2,6),t:Date.now(),...r};recs=[x,...recs];keep();return x}
function keep(){store.set('recs',recs);if(view==='log')log()}
function log(){
 const pr=recs.filter(r=>r.sec),m=Math.round(pr.reduce((a,r)=>a+r.sec,0)/60),n=new Set(pr.map(r=>dayKey(r.t))).size;
 text('sumup',pr.length?`在 ${n} 個日子裡，練習了 ${pr.length} 次，一共 ${m} 分鐘。`:'做完第一個練習，這裡就會開始有紀錄。');
 const good={};pr.filter(r=>r.after==='更平靜').forEach(r=>good[r.name]=(good[r.name]||0)+1);const top=Object.entries(good).sort((a,b)=>b[1]-a[1])[0];
 text('best',top?`最常讓你更平靜的是「${top[0]}」，有 ${top[1]} 次。`:'');
 const by={};pr.forEach(r=>by[dayKey(r.t)]=(by[dayKey(r.t)]||0)+r.sec);
 text('month',`${cur.getFullYear()} 年 ${cur.getMonth()+1} 月`);$('mnext').disabled=cur>=new Date(new Date().getFullYear(),new Date().getMonth(),1);
 const end=new Date(cur.getFullYear(),cur.getMonth()+1,0).getDate();
 $('cal').innerHTML=[...'日一二三四五六'].map(d=>`<span class="small">${d}</span>`).join('')+'<span></span>'.repeat(cur.getDay())+[...Array(end)].map((_,i)=>{const k=ymd(new Date(cur.getFullYear(),cur.getMonth(),i+1)),s=by[k]||0;return`<button data-d="${k}" class="${s?s<300?'m1':s<900?'m2':'m3':''}" aria-pressed="${day===k}" aria-label="${i+1} 日，${s?len(s):'沒有練習'}">${i+1}</button>`}).join('');
 const a=day?recs.filter(r=>dayKey(r.t)===day):recs;text('rowtitle',day?day.replace(/-/g,'/')+' 的紀錄':'全部紀錄');
 $('rows').innerHTML=a.slice(0,limit).map(r=>`<li class="item"><div><span class="small">${when(r.t)}</span><br>${esc(line(r))}</div><button class="txt" data-id="${esc(r.id)}">刪除</button></li>`).join('')||`<li class="item">${day?'這一天沒有紀錄。':'還沒有紀錄。'}</li>`;
 $('more').hidden=a.length<=limit;$('copy').disabled=$('csv').disabled=$('bak').disabled=$('wipe').disabled=!recs.length;
 text('where',shared?'共用電腦模式：關掉這個分頁，紀錄就會消失。':'紀錄只存在這台裝置的瀏覽器裡，不會上傳。用學校或別人的電腦時，請到「設定」打開共用電腦模式。');
}
addEventListener('claude:export',e=>e.detail.setRows('#rows',recs.map(r=>({時間:when(r.t),內容:line(r)}))));
$('mprev').onclick=()=>{cur=new Date(cur.getFullYear(),cur.getMonth()-1,1);log()};$('mnext').onclick=()=>{cur=new Date(cur.getFullYear(),cur.getMonth()+1,1);log()};
$('cal').onclick=e=>{const d=e.target.dataset.d;if(d){day=day===d?null:d;log();document.querySelector(`#cal [data-d="${d}"]`)?.focus()}};
$('more').onclick=()=>{limit+=30;log()};
$('rows').onclick=e=>{const b=e.target.closest('button');if(!b)return;gone=recs.find(r=>r.id===b.dataset.id);recs=recs.filter(r=>r!==gone);keep();$('undo').hidden=false;text('msg','已刪除')};
$('undo').onclick=()=>{recs=[...recs,gone].sort((a,b)=>b.t-a.t);keep();$('undo').hidden=true;text('msg','已復原')};
$('copy').onclick=()=>copy(recs.map(r=>when(r.t)+' '+line(r)).join('\n'),'msg');
// 開頭是 = + - @ 的文字，試算表會當成公式，前面加單引號
const cell=v=>'"'+String(v??'').replace(/^[=+\-@\t]/,"'$&").replace(/"/g,'""')+'"';
$('csv').onclick=()=>save('正念紀錄.csv','text/csv','\ufeff'+[['時間','練習','秒數','做完後','心情','筆記'],...recs.map(r=>[when(r.t),r.name,r.sec,r.after,r.feel,r.note])].map(r=>r.map(cell).join(',')).join('\r\n'));
$('bak').onclick=()=>save(`正念備份-${ymd(new Date())}.json`,'application/json',JSON.stringify({app:'mindfulness-lake',recs,days:ticks,favs}));
$('imp').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const j=JSON.parse(await f.text());if(j.app!=='mindfulness-lake'||!Array.isArray(j.recs))throw 0;
  const s=v=>typeof v==='string'?v.slice(0,500):undefined,have=new Set(recs.map(r=>r.id));
  const add=j.recs.filter(r=>r&&typeof r.id==='string'&&Number.isFinite(r.t)&&Math.abs(r.t)<8e15&&!have.has(r.id)).map(r=>({id:r.id,t:r.t,name:s(r.name),sec:Number.isFinite(r.sec)?r.sec:undefined,after:s(r.after),feel:s(r.feel),note:s(r.note)}));
  recs=[...recs,...add].sort((a,b)=>b.t-a.t);
  if(Array.isArray(j.days)){ticks=[...new Set([...ticks,...j.days.filter(i=>Number.isInteger(i)&&i>=0&&i<DAYS.length)])];store.set('days',ticks);days()}
  if(Array.isArray(j.favs)){favs=[...new Set([...favs,...j.favs.filter(x=>GUIDES.some(g=>g.id===x))])];store.set('favs',favs)}
  keep();text('msg',`已還原 ${add.length} 筆`)}catch{text('msg','這不是本站的備份檔')}e.target.value=''};
$('wipe').onclick=()=>$('ask').showModal();$('askno').onclick=()=>$('ask').close();
$('askyes').onclick=()=>{recs=[];ticks=[];day=null;gone=null;store.set('days',[]);store.set('draft','');$('note').value='';$('undo').hidden=true;keep();days();$('ask').close();text('msg','已清除')};
picks('feels','feel',Object.keys(FEELS).map(f=>[f,f]),null,v=>{$('fine').hidden=false;picks('fine','fine',FEELS[v].map(f=>[f,f]),null,()=>{})});
$('note').value=store.get('draft','');$('note').oninput=()=>store.set('draft',$('note').value);
$('form').onsubmit=e=>{e.preventDefault();const q=n=>document.querySelector(`[name=${n}]:checked`)?.value,feel=q('fine')||q('feel')||'',note=$('note').value.trim();if(!feel&&!note){text('msg','先選一個感受，或寫一句話');return}add({feel,note});e.target.reset();$('fine').hidden=true;$('fine').querySelectorAll('.pick').forEach(x=>x.remove());store.set('draft','');$('undo').hidden=true;text('msg','已記下')};

/* 給老師 */
$('class').innerHTML=[['g-stop','上課前收心，或下課太吵的時候'],['g-listen','適合第一次帶，不需要注意呼吸或身體'],['g-hand','適合靜不下來、不想閉眼的班級'],['g-stretch','久坐之後，或午休起來'],['g-exam','段考、報告前，在座位上做']].map(([k,w])=>`<div class="item"><p><b>${find(k).name}</b>（${clock(secOf(k))}）<br>${w}</p><button class="noprint" data-show="${k}">大字投影</button></div>`).join('');
$('class').onclick=e=>{const k=e.target.dataset.show;if(!k)return;mood=null;nav(k);route();toggle();full(true)};
$('print').onclick=()=>print();
$('sheetrows').innerHTML='<tr><td></td><td></td><td>更平靜<br>差不多<br>更不舒服</td><td></td></tr>'.repeat(7);
$('printsheet').onclick=()=>{const p=document.createElement('div');p.id='paper';p.className='ws';p.innerHTML=$('sheet').innerHTML;document.body.append(p);document.body.classList.add('sheet');addEventListener('afterprint',()=>{p.remove();document.body.classList.remove('sheet')},{once:true});print()};
/* 設定 */
const opt=(k,n,o)=>`<div class="set"><label for="set-${k}">${n}</label><select id="set-${k}">${Object.entries(o).map(([v,l])=>`<option value="${v}" ${String(set[k])===v?'selected':''}>${l}</option>`).join('')}</select></div>`;
const chk=(k,n,on)=>`<label class="chk" style="display:flex"><input type="checkbox" id="set-${k}" ${on?'checked':''}>${n}</label>`;
$('sets').innerHTML=opt('size','字的大小',{m:'標準',l:'大',xl:'特大'})+opt('theme','外觀',{auto:'跟隨裝置',light:'淺色',dark:'深色'})+opt('scene','湖景',{auto:'依現在時間',dawn:'清晨',day:'白天',night:'夜晚'})
 +opt('amb','背景聲音',AMB)+`<div class="set"><label for="set-vol">音量</label><input type="range" id="set-vol" min="0" max="100" value="${+set.vol}"></div>`
 +opt('pace','引導步調',{1:'標準',1.3:'慢一點',1.6:'很慢'})+opt('rate','朗讀速度',{0.65:'慢',0.8:'標準',1:'快'})
 +chk('bell','鐘聲提示',set.bell)+(navigator.vibrate?chk('vib','震動提示（部分手機支援）',set.vib):'')+chk('prep','開始前倒數 3 秒',set.prep)+chk('still','減少動態，太陽不移動',set.still)+chk('shared','共用電腦模式，關掉分頁就清除紀錄',shared);
function apply(){
 root.dataset.size=set.size;if(set.theme!=='auto')root.dataset.theme=set.theme;
 const h=new Date().getHours(),s=set.scene==='auto'?h>=5&&h<9||h>=16&&h<19?'dawn':h>=9&&h<16?'day':'night':set.scene;root.dataset.scene=s;
 if(master)master.gain.value=set.vol/60}
$('sets').oninput=e=>{const k=e.target.id.slice(4);
 if(k==='shared'){try{e.target.checked?sessionStorage.setItem('mind-shared','1'):Object.keys(sessionStorage).filter(x=>x.startsWith('mind-')).forEach(x=>sessionStorage.removeItem(x));location.reload()}catch{e.target.checked=shared}return}
 if(k==='pace'&&key[0]==='g')stop();
 set[k]=e.target.type==='checkbox'?e.target.checked:k==='vol'?+e.target.value:e.target.value;store.set('set',set);
 if(k==='theme'&&set.theme==='auto')delete root.dataset.theme;
 apply();if(k==='pace'){setKey(key);book();days()}if(k==='amb')ambient(run?.on);draw()};
$('skip').onclick=e=>{e.preventDefault();$('main').focus()};
document.querySelectorAll('.openset').forEach(b=>b.onclick=()=>$('setbox').showModal());$('setok').onclick=()=>$('setbox').close();

apply();setKey('b-'+pat.id);book();days();cueText();mini();again();route();
setInterval(()=>{if(!run)apply()},6e5);
if('serviceWorker'in navigator&&location.protocol==='https:'&&!framed)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
