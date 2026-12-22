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

/* 練習引擎：同一時間只有一個在進行。b 呼吸、g 引導、t 靜坐 */
let own=store.get('own',[4,2,6,0]);
const ownSeg=()=>[['吸氣',own[0],0,1],['停',own[1],1,1],['呼氣',own[2],1,0],['停',own[3],0,0]].filter(s=>s[1]>0);
const PO=PATS.find(p=>p.id==='own');PO.seg=ownSeg();
let pat=PATS.find(p=>p.id===store.get('pat'))||PATS[0],mins=store.get('mins',3),guide=GUIDES[0],sit=store.get('sit',[10,0]);
const steps=(g=guide)=>g.steps.map(([t,s])=>[t,Math.round(s*set.pace)]);
let run=null,lock=null;
const total=k=>k==='b'?Math.ceil(mins*60/sum(pat.seg))*sum(pat.seg):k==='g'?sum(steps()):sit[0]*60;
const nameOf=k=>k==='b'?pat.name:k==='g'?guide.name:'自由靜坐';
const at=(segs,t)=>{let i=0;while(i<segs.length-1&&t>=segs[i][1]){t-=segs[i][1];i++}return[i,t]};
const sun=y=>{const m=still()?.6:y;$('sun').setAttribute('transform',`translate(0 ${370-210*m})`);$('glint').setAttribute('opacity',(.3+.7*m).toFixed(2))};
const text=(i,t)=>{if($(i).textContent!==t)$(i).textContent=t};
function draw(){
 const is=k=>run?.k===k?run:null,b=is('b'),g=is('g'),t=is('t');
 for(const[k,r]of[['b',b],['g',g],['t',t]]){text(k+'go',!r?'開始':r.on?'暫停':'繼續');$(k+'end').disabled=!r}
 const wait=run&&run.el<0?Math.ceil(-run.el):0;
 if(b){
  if(wait){text('pname','準備');text('pnum',String(wait));sun(0)}
  else{const[i,x]=at(pat.seg,b.el%sum(pat.seg)),s=pat.seg[i],e=(1-Math.cos(Math.PI*x/s[1]))/2;
   text('pname',s[0]);text('pnum',String(Math.ceil(s[1]-x)));sun(s[2]+(s[3]-s[2])*e);
   if(b.i!==i){b.i=i;if(b.on){bell(s[3]>s[2]?528:s[3]<s[2]?396:462,.06);buzz(s[3]>s[2]?[60,60,60]:60)}}}
  $('bbar').style.width=100*Math.max(0,b.el)/total('b')+'%';text('bleft','剩下 '+clock(Math.ceil(total('b')-Math.max(0,b.el))));
 }else{text('pnum','');$('bbar').style.width=0;text('bleft','全長 '+clock(total('b')));sun(.62)}
 const st=steps(),[i]=at(st,g?Math.max(0,g.el):0);
 text('say',g&&wait?`${wait} 秒後開始`:st[i][0]);
 text('ginfo',g?`第 ${i+1} 步，共 ${st.length} 步。剩下 ${clock(Math.ceil(total('g')-Math.max(0,g.el)))}`:`${guide.info}全長 ${clock(total('g'))}。`);
 $('gbar').style.width=(g?100*Math.max(0,g.el)/total('g'):0)+'%';$('gprev').disabled=!g||i===0;$('gnext').disabled=!g||i===st.length-1;
 if(g&&!wait&&g.i!==i){g.i=i;if(g.on){bell();buzz(60);speak(st[i][0])}}
 text('tleft',t&&wait?`${wait} 秒後開始`:clock(Math.ceil(total('t')-(t?t.el:0))));
 if(t&&!wait){const n=sit[1]?Math.floor(t.el/(sit[1]*60)):0;if(t.i!==n){t.i=n;if(t.on){bell(n?462:528);buzz(60)}}}
 $('mini').hidden=!run||(run.k==='b'?'home':'practice')===view;
 if(run){text('mtext',`${nameOf(run.k)}，剩下 ${clock(Math.ceil(total(run.k)-Math.max(0,run.el)))}`);text('mgo',run.on?'暫停':'繼續')}
}
async function awake(on){try{if(on)lock=await navigator.wakeLock.request('screen');else{await lock?.release();lock=null}}catch{}}
function stop(done){
 if(!run)return;const{k,el}=run,name=nameOf(k),q=quiet(),id=k==='t'?'':k+'-'+(k==='b'?pat.id:guide.id);run=null;hush();ambient(false);awake(false);full(null);draw();
 if(k==='b')text('pname','準備好了');
 if(done&&!q){bell(396,.2);buzz([120,80,120])}
 if(done||el>=60){if(id){store.set('last',id);again()}
  // 從計畫頁開始並做完，就自動幫忙打勾
  if(done&&plan&&plan.key===id&&!ticks.includes(plan.i)){ticks=[...ticks,plan.i];store.set('days',ticks);days();plan=null}
  const r=add({name,sec:Math.round(el)});if(!(done&&q))ask(r,done)}
}
function toggle(k){
 if(run?.k===k){run.on=!run.on;run.last=performance.now();if(!run.on)hush()}
 else{stop();if($('done').open)$('done').close();run={k,el:set.prep?-3:0,on:true,last:performance.now(),i:-1};if(set.bell)try{audio()}catch{}}
 awake(run.on);ambient(run.on);run.last=performance.now();draw(); // 音效載入可能卡一下，載完才開始計時
}
setInterval(()=>{if(!run?.on)return;const n=performance.now();run.el+=(n-run.last)/1000;run.last=n;if(run.el>=total(run.k)){run.el=total(run.k);stop(true)}else draw()},50);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&run?.on)awake(true)});
$('bgo').onclick=()=>toggle('b');$('ggo').onclick=()=>toggle('g');$('tgo').onclick=()=>toggle('t');$('mgo').onclick=()=>toggle(run.k);
$('bend').onclick=$('gend').onclick=$('tend').onclick=()=>stop();
$('mback').onclick=()=>{const k=run.k;go(k==='b'?'home':'practice');$(k==='t'?'sit':k==='g'?'stage':'breathe').scrollIntoView()};
const jump=d=>{const[i]=at(steps(),Math.max(0,run.el));if(i+d<0||i+d>=steps().length)return;run.el=sum(steps().slice(0,i+d));draw()};
$('gprev').onclick=()=>jump(-1);$('gnext').onclick=()=>jump(1);
$('voice').onchange=()=>{store.set('voice',$('voice').checked);if(!$('voice').checked)hush();else if(run?.k==='g'&&run.on&&run.i>=0)speak(steps()[run.i][0])};

/* 全螢幕 */
function full(id){
 for(const x of['breathe','stage'])$(x).classList.toggle('full',x===id);
 text('bfull',id==='breathe'?'離開全螢幕':'全螢幕');text('gfull',id==='stage'?'離開全螢幕':'全螢幕大字');
 document.body.style.overflow=id?'hidden':'';
 try{if(id)root.requestFullscreen?.()?.catch(()=>{});else if(document.fullscreenElement)document.exitFullscreen()}catch{}
}
const isFull=()=>document.querySelector('.full');
$('bfull').onclick=()=>full(isFull()?null:'breathe');$('gfull').onclick=()=>full(isFull()?null:'stage');
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&isFull())full(null)});
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
 if(e.key==='Escape'&&isFull())return full(null);
 if(view!=='home'&&view!=='practice')return;const k=run?.k||(view==='home'?'b':'g');
 if(e.key===' '&&!/^(BUTTON|A|SUMMARY)$/.test(e.target.tagName)){e.preventDefault();toggle(k)}
 else if(e.key==='f'||e.key==='F')full(isFull()?null:view==='home'?'breathe':'stage');
 else if(run?.k==='g'&&view==='practice'&&e.key==='ArrowRight')jump(1);else if(run?.k==='g'&&view==='practice'&&e.key==='ArrowLeft')jump(-1);
});

/* 分頁：網址 #practice 開頁面，#g-body、#b-slow 直接開練習 */
let view='home';const VIEWS=['home','practice','plan','log','learn','teach','help'];
function show(v,top=true){view=v;for(const x of VIEWS)$('v-'+x).hidden=x!==v;document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));if(top)scrollTo(0,0);if(v==='log')log();draw()}
const go=v=>{if(location.hash!=='#'+v)history.pushState(null,'','#'+v);full(null);show(v)};
function open(key){const id=key.slice(2);if(key[0]==='b'){setPat(id);go('home')}else{cat='全部';$('cat-全部').checked=true;setGuide(id);list();go('practice');$('stage').scrollIntoView()}}
function route(){let h=location.hash.slice(1);h={breathe:'home',evidence:'learn'}[h]||h;if(/^[bg]-/.test(h)&&find(h))open(h);else show(VIEWS.includes(h)?h:'home')}
const find=key=>(key[0]==='b'?PATS:GUIDES).find(x=>x.id===key.slice(2));
const lenOf=key=>key[0]==='b'?mins+' 分鐘':clock(sum(steps(find(key))));
addEventListener('hashchange',()=>{if($('done').open)$('done').close();route()});addEventListener('popstate',()=>route());

/* 首頁 */
const picks=(id,name,arr,cur,fn)=>{const b=$(id);b.querySelectorAll('.pick').forEach(x=>x.remove());b.insertAdjacentHTML('beforeend',arr.map(([v,l])=>`<label class="pick"><input type="radio" name="${name}" id="${name}-${v}" value="${v}" ${v===cur?'checked':''}><span>${l}</span></label>`).join(''));b.onchange=e=>fn(e.target.value)};
function setPat(id){if(run?.k==='b')stop();pat=PATS.find(p=>p.id===id);store.set('pat',id);$('pat-'+id).checked=true;text('bdesc',pat.desc);text('pname','準備好了');$('own').hidden=id!=='own';draw()}
picks('pats','pat',PATS.map(p=>[p.id,p.name]),pat.id,setPat);
picks('mins','min',[1,3,5,10].map(m=>[m,m+' 分鐘']),mins,v=>{if(run?.k==='b')stop();mins=+v;store.set('mins',mins);draw()});
$('own').innerHTML=['吸氣','停','呼氣','停'].map((n,i)=>`<label>${n}<select id="own-${i}">${[...Array(11).keys()].filter(x=>i%2||x>1).map(x=>`<option ${x===own[i]?'selected':''}>${x}</option>`).join('')}</select></label>`).join('');
$('own').onchange=()=>{if(run?.k==='b')stop();own=[0,1,2,3].map(i=>+$('own-'+i).value);store.set('own',own);PO.seg=ownSeg();draw()};
const item=(key,sub)=>`<div class="item"><p><b>${find(key).name}</b>（${lenOf(key)}）${sub?'<br>'+sub:''}</p><button data-key="${key}">去練習</button></div>`;
let plan=null;
document.addEventListener('click',e=>{const b=e.target.closest('[data-key]');if(!b)return;plan=b.dataset.day?{i:+b.dataset.day,key:b.dataset.key}:null;open(b.dataset.key)});
function again(){const k=store.get('last','');const x=/^[bg]-/.test(k)&&find(k);$('again').hidden=!x;if(x)$('again').innerHTML=`<p>上次做的是<b>${x.name}</b></p><button data-key="${k}">再做一次</button>`}
picks('need','need',NEEDS.map((n,i)=>[i,n[0]]),null,i=>{const n=NEEDS[i];$('recs').hidden=false;$('recs').innerHTML=!n[2].length?`<p style="margin:16px 0 4px"><b>${n[1]}</b></p>`+[['1925','安心專線，24 小時免費'],['1995','生命線，24 小時'],['119','有立即危險時，請馬上撥打']].map(x=>`<div class="item"><p><a href="tel:${x[0]}"><b>${x[0]}</b></a>　${x[1]}</p></div>`).join('')+'<p style="margin-top:14px">也可以找學校輔導室，或告訴一位信任的大人。<a href="#help">看更多求助管道</a></p>':`<p style="margin:16px 0 4px">${n[1]}</p>`+n[2].map(k=>item(k,k[0]==='g'?find(k).info:find(k).desc)).join('')});
const now=new Date();let mi=Math.floor((now-new Date(now.getFullYear(),0,0))/864e5)%MINI.length;
const mini=()=>{text('minitext',MINI[mi]);text('minimsg','');$('minidone').disabled=false};
$('mininext').onclick=()=>{mi=(mi+1)%MINI.length;mini()};
$('minidone').onclick=()=>{add({name:'小練習：'+MINI[mi]});text('minimsg','記下來了');$('minidone').disabled=true};

/* 引導練習 */
let cat='全部',favs=store.get('favs',[]);
picks('cats','cat',CATS.map(c=>[c,CATNAME[c]||c]),cat,v=>{cat=v;list()});
function list(){const a=GUIDES.filter(g=>cat==='全部'||(cat==='收藏'?favs.includes(g.id):g.cat.split(' ').includes(cat)));
 $('list').innerHTML=a.map(g=>`<button data-id="${g.id}" aria-pressed="${g===guide}"><span>${g.name}${favs.includes(g.id)?'（收藏）':''}</span><span>${clock(sum(steps(g)))}</span></button>`).join('')||'<p>還沒有收藏。打開練習後按「收藏」，就會出現在這裡。</p>'}
function setGuide(id){if(run?.k==='g'&&guide.id!==id)stop();guide=GUIDES.find(g=>g.id===id);text('gname',guide.name);text('gmsg','');text('gfav',favs.includes(id)?'取消收藏':'收藏');
 $('steps').innerHTML=steps().map(s=>`<li>${s[0]}（${s[1]} 秒）</li>`).join('');draw()}
$('list').onclick=e=>{const b=e.target.closest('button');if(!b)return;setGuide(b.dataset.id);list();if(innerWidth<=900)$('stage').scrollIntoView({behavior:still()?'auto':'smooth'})};
$('gfav').onclick=()=>{favs=favs.includes(guide.id)?favs.filter(x=>x!==guide.id):[...favs,guide.id];store.set('favs',favs);text('gfav',favs.includes(guide.id)?'取消收藏':'收藏');list()};
const copy=async(t,m)=>{try{await navigator.clipboard.writeText(t);text(m,'已複製')}catch{text(m,'無法複製')}};
$('glink').onclick=()=>copy((framed?'https://102938374jdk.github.io/mindfulness-lake/':location.href.split('#')[0])+'#g-'+guide.id,'gmsg');
$('tmin').innerHTML=[3,5,10,15,20,30,45].map(m=>`<option value="${m}">${m} 分鐘</option>`).join('');$('tmin').value=sit[0];$('tint').value=sit[1];
$('tmin').onchange=$('tint').onchange=()=>{if(run?.k==='t')stop();sit=[+$('tmin').value,+$('tint').value];store.set('sit',sit);draw()};

/* 計畫 */
let ticks=store.get('days',[]);
function days(){$('days').innerHTML=DAYS.map(([k,why],i)=>`<li><label class="chk"><input type="checkbox" id="day-${i}" ${ticks.includes(i)?'checked':''}>第 ${i+1} 天</label><p><b>${find(k).name}</b>，${why}</p><button data-key="${k}" data-day="${i}" aria-label="前往第 ${i+1} 天的練習">去練習</button></li>`).join('');prog()}
function prog(){const n=ticks.length;text('prog',n===0?'漏掉一天沒關係，從下一個還沒做的接著做。':n>=DAYS.length?'十四天都完成了。接下來留下最喜歡的一兩個，繼續做就好。':`已完成 ${n} 天，還有 ${DAYS.length-n} 天。漏掉沒關係，接著做就好。`);$('dbar').style.width=100*n/DAYS.length+'%'}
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
let recs=store.get('recs',[]),gone=null,cur=new Date(now.getFullYear(),now.getMonth(),1),day=null,limit=15;
const key=t=>ymd(new Date(t));
const when=t=>new Date(t).toLocaleString('zh-TW',{year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
const len=s=>s<60?s+' 秒':Math.round(s/60)+' 分鐘';
const line=r=>[r.name&&(r.sec?`${r.name}，${len(r.sec)}`:r.name),r.after&&'做完'+r.after,r.feel,r.note].filter(Boolean).join('。');
function add(r){const x={id:Date.now()+'-'+Math.random().toString(36).slice(2,6),t:Date.now(),...r};recs=[x,...recs];keep();return x}
function keep(){store.set('recs',recs);if(view==='log')log()}
function log(){
 const pr=recs.filter(r=>r.sec),m=Math.round(pr.reduce((a,r)=>a+r.sec,0)/60),n=new Set(pr.map(r=>key(r.t))).size;
 $('stats').innerHTML=[[pr.length,'次練習'],[m,'分鐘'],[n,'個練習的日子']].map(x=>`<div><b>${x[0]}</b>${x[1]}</div>`).join('');
 const good={};pr.filter(r=>r.after==='更平靜').forEach(r=>good[r.name]=(good[r.name]||0)+1);const top=Object.entries(good).sort((a,b)=>b[1]-a[1])[0];
 text('best',top?`最常讓你更平靜的是「${top[0]}」，有 ${top[1]} 次。`:'');
 const by={};pr.forEach(r=>by[key(r.t)]=(by[key(r.t)]||0)+r.sec);
 text('month',`${cur.getFullYear()} 年 ${cur.getMonth()+1} 月`);$('mnext').disabled=cur>=new Date(new Date().getFullYear(),new Date().getMonth(),1);
 const end=new Date(cur.getFullYear(),cur.getMonth()+1,0).getDate();
 $('cal').innerHTML=[...'日一二三四五六'].map(d=>`<span class="small">${d}</span>`).join('')+'<span></span>'.repeat(cur.getDay())+[...Array(end)].map((_,i)=>{const k=ymd(new Date(cur.getFullYear(),cur.getMonth(),i+1)),s=by[k]||0;return`<button data-d="${k}" class="${s?s<300?'m1':s<900?'m2':'m3':''}" aria-pressed="${day===k}" aria-label="${i+1} 日，${s?len(s):'沒有練習'}">${i+1}</button>`}).join('');
 const a=day?recs.filter(r=>key(r.t)===day):recs;text('rowtitle',day?day.replace(/-/g,'/')+' 的紀錄':'全部紀錄');
 $('rows').innerHTML=a.slice(0,limit).map(r=>`<li class="item"><div><span class="small">${when(r.t)}</span><br>${esc(line(r))}</div><button class="txt" data-id="${esc(r.id)}">刪除</button></li>`).join('')||`<li class="item">${day?'這一天沒有紀錄。':'還沒有紀錄。完成一次練習，這裡就會出現第一筆。'}</li>`;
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
  if(Array.isArray(j.favs)){favs=[...new Set([...favs,...j.favs.filter(x=>GUIDES.some(g=>g.id===x))])];store.set('favs',favs);list()}
  keep();text('msg',`已還原 ${add.length} 筆`)}catch{text('msg','這不是本站的備份檔')}e.target.value=''};
$('wipe').onclick=()=>$('ask').showModal();$('askno').onclick=()=>$('ask').close();
$('askyes').onclick=()=>{recs=[];ticks=[];day=null;gone=null;store.set('days',[]);store.set('draft','');$('note').value='';$('undo').hidden=true;keep();days();$('ask').close();text('msg','已清除')};
picks('feels','feel',Object.keys(FEELS).map(f=>[f,f]),null,v=>{$('fine').hidden=false;picks('fine','fine',FEELS[v].map(f=>[f,f]),null,()=>{})});
$('note').value=store.get('draft','');$('note').oninput=()=>store.set('draft',$('note').value);
$('form').onsubmit=e=>{e.preventDefault();const q=n=>document.querySelector(`[name=${n}]:checked`)?.value,feel=q('fine')||q('feel')||'',note=$('note').value.trim();if(!feel&&!note){text('msg','先選一個感受，或寫一句話');return}add({feel,note});e.target.reset();$('fine').hidden=true;$('fine').querySelectorAll('.pick').forEach(x=>x.remove());store.set('draft','');$('undo').hidden=true;text('msg','已記下')};

/* 練習後回饋 */
let last=null;
function ask(r,done){last=r;text('dtitle',done?'完成了':'先到這裡也很好');text('dtext',`${r.name}，${len(r.sec)}，已經加進紀錄。`);$('dtip').hidden=true;$('dnote').value='';
 picks('after','after',['更平靜','差不多','更不舒服'].map(x=>[x,x]),null,v=>{$('dtip').hidden=v!=='更不舒服'});$('done').showModal()}
$('dsave').onclick=()=>{const a=document.querySelector('[name=after]:checked')?.value,n=$('dnote').value.trim();if(a)last.after=a;if(n)last.note=n;keep();$('done').close()};
$('dskip').onclick=$('dhelp').onclick=()=>{const a=document.querySelector('[name=after]:checked')?.value;if(a){last.after=a;keep()}$('done').close()};

/* 帶領與求助 */
$('class').innerHTML=[['g-stop','上課前收心，或下課太吵的時候'],['g-listen','適合第一次帶，不需要注意呼吸或身體'],['g-hand','適合靜不下來、不想閉眼的班級'],['g-stretch','久坐之後，或午休起來'],['g-exam','段考、報告前，在座位上做']].map(([k,w])=>`<div class="item"><p><b>${find(k).name}</b>（${lenOf(k)}）<br>${w}</p><button class="noprint" data-show="${k}">大字投影</button></div>`).join('');
$('class').onclick=e=>{const k=e.target.dataset.show;if(!k)return;open(k);full('stage');if(run?.k!=='g')toggle('g')};
$('print').onclick=()=>print();
$('sheetrows').innerHTML='<tr><td></td><td></td><td>更平靜<br>差不多<br>更不舒服</td><td></td></tr>'.repeat(7);
$('printsheet').onclick=()=>{const p=document.createElement('div');p.id='paper';p.className='ws';p.innerHTML=$('sheet').innerHTML;document.body.append(p);document.body.classList.add('sheet');addEventListener('afterprint',()=>{p.remove();document.body.classList.remove('sheet')},{once:true});print()};
$('calmnow').onclick=()=>{open('g-five');if(run?.k!=='g')toggle('g')};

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
 text('hello',`跟著${s==='night'?'月亮':'太陽'}，慢慢呼吸`);if(master)master.gain.value=set.vol/60}
$('sets').oninput=e=>{const k=e.target.id.slice(4);
 if(k==='shared'){try{e.target.checked?sessionStorage.setItem('mind-shared','1'):Object.keys(sessionStorage).filter(x=>x.startsWith('mind-')).forEach(x=>sessionStorage.removeItem(x));location.reload()}catch{e.target.checked=shared}return}
 if(k==='pace'&&run?.k==='g')stop();
 set[k]=e.target.type==='checkbox'?e.target.checked:k==='vol'?+e.target.value:e.target.value;store.set('set',set);
 if(k==='theme'&&set.theme==='auto')delete root.dataset.theme;
 apply();if(k==='pace'){setGuide(guide.id);list()}if(k==='amb')ambient(run?.on);draw()};
$('skip').onclick=e=>{e.preventDefault();$('main').focus()};
$('openset').onclick=()=>$('setbox').showModal();$('setok').onclick=()=>$('setbox').close();

apply();setPat(pat.id);setGuide(guide.id);list();days();cueText();mini();again();route();
setInterval(()=>{if(!run)apply()},6e5);
if('serviceWorker'in navigator&&location.protocol==='https:'&&!framed)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
