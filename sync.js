'use strict';
(()=>{
/* ---- Аккаунт: жазбалар серверде жатады, әр құрылғы содан алады, соған жібереді ----
   Жазу алдымен телефонға түседі, сосын серверге кетеді. Интернетсіз де жазыла береді.
   SY: id -> {r: серверден көрген уақыты, d: 1 болса әлі жіберілмеген}. '~' соңғы көрген уақыт, 'a:…' дауыс файлы */
try{acc=JSON.parse(pref('acc')||'null')}catch{}
let far=null, unwatch=null, live=false, ready=false, caught=false, busyPush=false, pushT, acSt='', dev=pref('dev');
const hold=new Map(), NBK=k=>'nb_'+k; if(!dev){dev=newId();pref('dev',dev)}
const mark=(id,v)=>{v?SY.set(id,v):SY.delete(id);syD.add(id);clearTimeout(saveT);saveT=setTimeout(flush,250)};
const unsent=()=>[...SY].filter(([,s])=>s.d||s.x).length;
const loadFar=()=>far?Promise.resolve(far):import('./fb.js').then(m=>far=m);

function startFar(){if(!acc)return;loadFar().then(()=>far.init(onUser)).catch(()=>{acSt='';addEventListener('online',startFar,{once:true})})}
async function onUser(u){
  if(!u){if(acc){acSt='out';stopWatch()}return drawAc()}
  if(!acc){canon();acc={uid:u.uid,mail:u.mail||'',first:1};pref('acc',JSON.stringify(acc))}
  else if(acc.uid!==u.uid){acSt='out';await far.logout();say('Алдымен бұрынғы аккаунттан шық');return drawAc()}
  acSt=''; if(!unwatch)watch(); drawAc();
}
const stopWatch=()=>{unwatch?.();unwatch=null;live=ready=caught=false};
/* тұрақты жеті дәптердің нөмірі барлық құрылғыда бірдей болу керек */
function canon(){for(const k of KI){const b=books().find(b=>b[1].kd===k),n=NBK(k);if(!b||b[0]===n)continue;save(n,b[1]);for(const[i,p]of inBook(b[0]))save(i,{...p,nb:n});save(b[0],null);if(cur===b[0])cur=n}}
const since=()=>Math.max(0,(SY.get('~')?.r||0)-60000);
function watch(){
  let buf=[]; ready=false;
  unwatch=far.watch(acc.uid,since(),x=>{if(ready)take([x]);else buf.push(x)},()=>{ready=true;caught=true;take(buf);buf=null;if(acc.first)first();pushSoon(50);drawAc()},on=>{live=on;if(!on)caught=false;else if(ready)pushSoon(50);drawAc()},()=>{acSt='deny';stopWatch();drawAc()});
}
/* осы құрылғыдағы бұрынғы жазбалар аккаунттағылардың соңына қосылады */
function first(){
  for(const[b]of books()){let m=0;const mine=[];for(const[id,p]of inBook(b))SY.has(id)?m=Math.max(m,p.pg):mine.push([id,p]);if(m)for(const[id,p]of mine)save(id,{...p,pg:p.pg+m},true)}
  for(const id of D.keys())if(id!=='meta'&&!SY.has(id))mark(id,{d:1}); delete acc.first; pref('acc',JSON.stringify(acc)); redraw();
}

/* ---- Келген өзгеріс ---- */
const editing=()=>{const f=focusEd()||wet;return f?own(f):pd||cd||br?leaf?.dataset.id:nt?nt.id:null};
const busyId=(id,x)=>!!(car||turn||editing()===id||nt?.id===id||x&&id===cur||document.activeElement?.matches?.('.ttl')&&leaf?.dataset.id===id||shelf.querySelector('.edit')&&D.get(id)?.k==='b');
let dupT, holdT;
function take(list){
  const ch=new Set(); let top=SY.get('~')?.r||0;
  for(const x of list.sort((a,b)=>a.r-b.r)){try{if(apply(x))ch.add(x.id)}catch(e){console.error(e)}top=Math.max(top,x.r)}
  if(!hold.size&&top>(SY.get('~')?.r||0))mark('~',{r:top});
  clearTimeout(holdT);if(hold.size)holdT=setTimeout(()=>{const h=[...hold.values()];hold.clear();take(h)},1200);
  if(ch.size){redraw(ch);clearTimeout(dupT);dupT=setTimeout(unDup,2500);voices()}
}
function apply(x){
  const{id,r}=x; if(!/^[\w-]{1,60}$/.test(id)||id==='meta'||!r)return false; const S=SY.get(id); if(S?.r>=r)return false;
  if(x.by===dev&&S){mark(id,{...S,r});return false}
  if(busyId(id,x.x)){hold.set(id,x);return false}
  const R=x.x?null:clean(JSON.parse(x.j)), L=D.get(id);
  if(S?.d||!S&&L&&L.k==='c')return clash(id,L,R,r);
  for(const v of blobs(L))if(!blobs(R).some(y=>y.id===v.id)&&![...D].some(([i,p])=>i!==id&&blobs(p).some(y=>y.id===v.id)))tx('a','readwrite',s=>{s.delete(v.id)}).catch(()=>{});
  save(id,R,true); mark(id,{r}); return true;
}
/* екі құрылғыда да өзгерсе: мәтін ешқашан жоғалмайды, екіншісі қасына бөлек бет болып түседі */
function clash(id,L,R,r){
  if(!R){if(L)mark(id,{r,d:1});else mark(id,{r});return false}
  if(!L){save(id,R,true);mark(id,{r});return true}
  let N;
  if(L.k==='b')N={...R,...L}; else if(L.k==='c')N={...L,own:Object.fromEntries([...new Set([...Object.keys(R.own||{}),...Object.keys(L.own||{})])].map(k=>[k,[...new Set([R.own?.[k],L.own?.[k]].filter(Boolean).join('|').split('|'))].join('|')])),pos:{...R.pos,...L.pos}};
  else{
    const a=L.t||'',b=R.t||'',keepR=b!==a&&b.includes(a),two=L.h!==R.h&&!keepR&&!a.includes(b)&&(b.trim()||RICH.test(R.h||'')), J=s=>JSON.stringify(s), d=[...(L.d||[])];
    for(const s of R.d||[])if(!d.some(x=>J(x)===J(s)))d.push(s);
    N={...R,...L,...(keepR?{h:R.h,t:R.t}:{}),...(d.length?{d}:{}),v:[...(L.v||[]),...(R.v||[]).filter(v=>!L.v?.some(x=>x.id===v.id))],ttl:L.ttl||R.ttl||''};
    if(two){const n=newId(),{d:_,...o}=R;if(L.k==='s'){const{on,x,y,...q}=o;save(n,{...q,c:R.c+1,v:[]})}else{for(const[i,p]of inBook(L.nb))if(p.pg>L.pg&&i!==id)save(i,{...p,pg:p.pg+1});save(n,{...o,nb:L.nb,c:R.c+1,pg:L.pg+1,v:[],h:(R.h||'').replace(/<div class="vs"[^>]*><\/div>/g,'')})}}
  }
  SY.set(id,{r}); save(id,N); return true;
}
/* екі құрылғыда бір нөмірмен бет ашылса, соңғысы келесі нөмірге жылжиды */
function unDup(){
  for(const[b]of books()){let n=0;for(const[id,p]of inBook(b).sort((a,z)=>a[1].pg-z[1].pg||a[1].c-z[1].c||(a[0]<z[0]?-1:1))){const w=Math.max(p.pg,n+1);if(w!==p.pg)save(id,{...p,pg:w});n=w}}
  for(const[id,s]of all(v=>v.k==='s'&&v.on&&!D.has(v.on)))if(!SY.get(id)?.d){const{on,x,y,...q}=s;save(id,q)}
  if(mode&&leaf){const p=D.get(leaf.dataset.id);if(p&&p.pg!==+leaf.dataset.pg)leaf.dataset.pg=p.pg;if(!turn)drawName()}
}
function redraw(ch){
  if(car||turn)return setTimeout(()=>redraw(ch),700); if(open('over'))drawGrid();
  if(mode&&leaf){const n=+leaf.dataset.pg,id=leaf.dataset.id,q=id&&D.get(id),hit=!ch||ch.has(id)||[...ch].some(i=>{const p=D.get(i);return p?p.nb===cur&&p.pg===n||p.on&&p.on===id||!!leaf.querySelector(`.st[data-s="${i}"]`):!!leaf.querySelector(`.st[data-s="${i}"]`)})||id&&!q;if(hit&&!editing()&&!document.activeElement?.matches?.('.ttl'))lay(pageOf(q&&q.nb===cur?q.pg:n),leaf.querySelector('.scr').scrollTop);else drawName()}
  else if(!nt&&!shelf.querySelector('.edit')&&!open('toc'))drawShelf();
}
function clean(v){
  const S=x=>String(x??''),N=x=>+x||0,Z=s=>/^\w{1,12}$/.test(s.z||'')?{z:s.z}:{},V=(Array.isArray(v.v)?v.v:[]).filter(x=>/^\w+$/.test(x?.id)).map(x=>({id:x.id,name:S(x.name),sec:N(x.sec),bars:(x.bars||[]).map(N)}));
  if(v.k==='b')return{k:'b',c:N(v.c),name:S(v.name),...(IMG.test(v.img||'')?{img:v.img}:{}),cover:N(v.cover)<0?-1:N(v.cover)%COV.length,at:N(v.at)||1,...(KD[v.kd]?{kd:v.kd}:{})};
  if(v.k==='c'){return{k:'c',c:0,own:FRS(v.own),pos:FRS(v.pos)}}
  const p={c:N(v.c),t:S(v.t),h:scrubText(S(htm(v))),v:V,...(Array.isArray(v.d)?{d:v.d.map(s=>({c:N(s.c),w:N(s.w),...(s.f?{f:1}:{}),p:(s.p||[]).map(N),...Z(s)}))}:{})};
  if(v.k==='s')return{k:'s',...p,...(/^\w{1,40}$/.test(v.im||'')?{im:v.im,ar:N(v.ar)||1}:{}),col:N(v.col),r:N(v.r),...(v.on?{on:S(v.on),x:N(v.x),y:N(v.y),...Z(v)}:{}),...(v.w?{w:N(v.w)}:{})};
  return{...p,nb:S(v.nb),pg:Math.max(1,N(v.pg)),ttl:S(v.ttl)||S(v.m?.t),...(v.e?{e:1}:{}),...(v.cp?{cp:Math.min(7,N(v.cp))}:{}),...(PN(v.pn).length?{pn:PN(v.pn)}:{}),...(v.co?{co:1}:{})};
}

/* ---- Жіберу ---- */
function pushSoon(ms=1500){clearTimeout(pushT);pushT=setTimeout(pushNow,ms);drawAc()}
async function pushNow(){
  clearTimeout(pushT); if(!acc||!far||!ready||!live||busyPush||acc.first)return; busyPush=true;
  try{
    if(!caught){const l=await far.since(acc.uid,since());caught=true;take(l)}
    const ids=[...SY].filter(([k,s])=>s.d&&!k.startsWith('a:')).map(([k])=>k); let up={},snap=[],size=0;
    const send=async()=>{if(!snap.length)return;const u=up,n=snap;up={};snap=[];size=0;await far.push(acc.uid,u);for(const[id,v]of n)if(D.get(id)===v){const{d,...s}=SY.get(id)||{};mark(id,s)}};
    for(const id of ids){const v=D.get(id);for(const x of blobs(v))await sendVoice(x.id);const j=v&&JSON.stringify(v);up[id]=v?{by:dev,j}:{by:dev,x:1};snap.push([id,v]);size+=j?.length||0;if(size>3e6)await send()} await send();
    for(const[k,s]of[...SY])if(k.startsWith('a:')&&s.x){await far.voiceDel(acc.uid,k.slice(2));mark(k,null)}
  }catch(e){if(/permission/i.test(e?.code||e?.message||''))acSt='deny'}
  busyPush=false; drawAc(); if(unsent()&&live&&acSt!=='deny')pushSoon(2500);
}
async function sendVoice(id){if(SY.get('a:'+id)?.u)return;const b=await tx('a','readonly',s=>s.get(id));if(!b)return;const u=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b)}),i=u.indexOf(','),P=[];for(let k=i+1;k<u.length;k+=6e5)P.push(u.slice(k,k+6e5));await far.voicePut(acc.uid,id,b.type||'audio/webm',P);mark('a:'+id,{u:1})}
const getting=new Map();
function needVoice(id){if(!acc||!far)return Promise.resolve(null);if(getting.has(id))return getting.get(id);const p=far.voiceGet(acc.uid,id).then(async x=>{if(!x)return null;const b=await(await fetch('data:'+(/^(audio\/[\w.+-]+|image\/(webp|jpeg)$)/.exec(x.t)||['audio/webm'])[0]+';base64,'+x.p.join(''))).blob();await tx('a','readwrite',s=>{s.put(b,id)});mark('a:'+id,{u:1});return b}).catch(()=>null).finally(()=>getting.delete(id));getting.set(id,p);return p}
/* дауыстар артынан біртіндеп жүктеледі, сонда интернетсіз де ойнайды */
let vq=false; async function voices(){if(vq||!acc)return;vq=true;try{const have=new Set(await tx('a','readonly',s=>s.getAllKeys()));for(const p of[...D.values()])for(const v of blobs(p))if(!have.has(v.id)&&live){await needVoice(v.id);if(p.im)picFill(p.im)}}catch{}vq=false}
const dropVoice=id=>{if(acc){SY.set('a:'+id,{x:1});syD.add('a:'+id);pushSoon()}};
const wakeFar=()=>{if(acc&&far){far.wake();if(live)voices()}else if(acc)startFar()};

/* ---- Терезесі ---- */
function drawAc(){
  if(!open('cp'))return; const b=$('acIn'),t=b.children[0],s=b.children[1]; $('acOut').hidden=!acc;
  t.textContent=acc?acc.mail||'Аккаунт':'Google арқылы кіру';
  s.textContent=acSt==='in'?'Кіріп жатыр…':!acc?'Жазбаларың басқа құрылғыда да бірдей болады':acSt==='out'?'Аккаунттан шығып кетіпті. Қайта кіру үшін түрт':acSt==='deny'?'Сервер рұқсат бермеді':!live?(navigator.onLine?'Қосылып жатыр…':'Интернет жоқ. Қосылғанда өзі жіберіледі'):!ready||acc.first?'Жазбалар жүктеліп жатыр…':unsent()?'Жіберіліп жатыр…':'Бәрі сақталды';
}
$('copy').addEventListener('click',()=>{outN=0;$('acOut').children[0].textContent='Шығу';drawAc();loadFar().then(()=>far.init(onUser)).catch(()=>{})});
$('acIn').onclick=async()=>{
  if(acSt==='in'||acc&&acSt!=='out'){if(acSt==='deny'&&far){acSt='';watch();drawAc()}return}
  if(!far){try{await loadFar();far.init(onUser)}catch{return say('Интернет керек')}} const was=acSt; acSt='in';drawAc();
  try{await far.login()}catch(e){acSt=was;drawAc();if(!/popup-closed|cancelled/.test(e?.code||''))say(/network/.test(e?.code||'')?'Интернет керек':'Кіру болмады. Қайта байқап көр')}
};
let outN=0;
$('acOut').onclick=async()=>{
  const t=$('acOut').children[0]; if(!outN){outN=1;t.textContent='Шығу үшін тағы бір рет түрт';return} outN=0;
  if(unsent()){t.textContent='Жіберіліп жатыр…';await pushNow();await wait(300)} /* серверге әлі ештеңе кетпесе, бұл құрылғыдағы жазбаға тимейді */
  const none=!!acc.first; if(!none&&(unsent()||!live||!ready)){t.textContent='Шығу';return say('Бәрі жіберілген соң шығуға болады. Интернетті тексер')}
  stopWatch(); try{await far?.logout()}catch{} flush(); clearTimeout(saveT); await wait(150); for(const n of none?['s']:['k','a','h','s'])await tx(n,'readwrite',s=>{s.clear()}); acc=null; for(const k of['acc','dev','open'])try{localStorage.removeItem(k)}catch{} db.close(); db=null; location.reload();
};
addEventListener('online',()=>{drawAc();wakeFar()}); addEventListener('offline',drawAc);
Object.assign(window,{startFar,pushSoon,pushNow,wakeFar,needVoice,dropVoice,canon});
})();
