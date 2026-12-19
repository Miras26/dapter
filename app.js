'use strict';
const $=i=>document.getElementById(i), mk=(t,c)=>{const e=document.createElement(t);if(c)e.className=c;return e}, B=document.body;
const two=n=>String(n).padStart(2,'0'), mmss=s=>Math.floor(s/60)+':'+two(Math.floor(s%60));
const dayKey=c=>{const d=new Date(c);return d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate())};
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const pref=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{}};
const buzz=n=>{try{navigator.vibrate?.(n)}catch{}};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---- Суперэллипс: бұрыш r, дәрежесі 4 ---- */
function sq(x,y,w,h,r,n=4,s=20){
  const m=2**(-1/n),half=[];for(let i=0;i<=s/2;i++){const d=m*i/(s/2);half.push([(1-d**n)**(1/n),d])}
  const q=[...half,...half.slice(0,-1).reverse().map(([a,b])=>[b,a])], P=[];
  for(const[c,d]of q)P.push([x+w-r+r*c,y+r-r*d]);for(const[c,d]of q)P.push([x+r-r*d,y+r-r*c]);
  for(const[c,d]of q)P.push([x+r-r*c,y+h-r+r*d]);for(const[c,d]of q)P.push([x+w-r+r*d,y+h-r+r*c]);
  return'M'+P.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z';
}

/* ---- Мұқабалар: c мата, s түбі, t жазу түсі, a белгі. 9: Черновик ---- */
const COV={
 0:{c:'#3b3b39',s:'#2b2b29',t:'#fff',a:''},
 1:{c:'#5ba6c6',s:'#4690b0',t:'#0b2833',a:'<path stroke="#0b2833" stroke-width="3" stroke-linecap="round" d="M42 196H120M42 210H100"/>'},
 2:{c:'#ea8fab',s:'#d4738f',t:'#3a0c1c',a:'<g transform="translate(40 74) rotate(24 103 134)"><path fill="#3a0c1c" d="M103 130C119 138 125 158 117 170 111 179 95 179 89 170 81 158 87 138 103 130z"/><path stroke="#3a0c1c" stroke-width="4" stroke-linecap="round" d="M103 134V90M97 94H103M103 100H109"/></g>'},
 3:{c:'#ecbe34',s:'#d3a31c',t:'#2e2203',a:''},
 4:{c:'#b34a2a',s:'#963a1e',t:'#fff',a:''},
 5:{c:'#46734a',s:'#365c3a',t:'#fff',a:''},
 9:{c:'#ffffff',s:'#ececee',t:'#17161a',a:''}};
const SH=sq(0,0,196,262,52);
const cover=n=>{const v=COV[n]||COV[0];return`<svg viewBox="0 0 196 262"><clipPath id="sq"><path d="${SH}"/></clipPath><path d="${SH}" fill="${v.c}"/><path clip-path="url(#sq)" d="M0 0H20V262H0z" fill="${v.s}"/>${v.a}</svg>`};
const bookObj=(n,name)=>{const o=mk('div','obj');o.innerHTML=`<span class="sh"></span><span class="in"><svg viewBox="0 0 196 262"><path d="${SH}"/></svg></span><span class="flip">${cover(n)}<textarea class="name" rows="1" maxlength="40" readonly tabindex="-1" placeholder="Атын жаз" aria-label="Дәптердің аты" autocomplete="off" enterkeyhint="done"></textarea></span>`;const t=o.querySelector('.name');t.value=name;t.style.color=(COV[n]||COV[0]).t;return o};
const newObj=()=>{const o=mk('div','obj');o.innerHTML=`<svg viewBox="0 0 196 262"><path d="${sq(1,1,194,260,52)}" stroke-width="1.2" stroke-dasharray="4 6"/><path d="M98 117v28M84 131h28" stroke-width="1.6" stroke-linecap="round"/></svg>`;return o};
const BIN='<svg viewBox="0 0 24 24"><path d="M4.500 7H19.500M9.500 7V5.200A1.200 1.200 0 0 1 10.700 4H13.300A1.200 1.200 0 0 1 14.500 5.200V7M6.500 7L7.300 18.600A1.500 1.500 0 0 0 8.800 20H15.200A1.500 1.500 0 0 0 16.700 18.600L17.500 7M10.200 11V16M13.800 11V16"/></svg>';
document.querySelectorAll('.bin').forEach(b=>b.innerHTML=BIN);

/* ---- Сақтау: телефонның ішінде. 'k' жазбалар, 'a' дауыстар ----
   дәптер {k:'b',c,name,cover,at}   бет {c,nb,pg,t,v:[{id,name,sec,bars}]}   nb жоқ болса черновик */
const D=new Map(); let db; const dirty=new Map(); let saveT;
const tx=(s,m,f)=>new Promise((ok,no)=>{const t=db.transaction(s,m),r=f(t.objectStore(s));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)});
function flush(){
  clearTimeout(saveT); if(!dirty.size||!db)return; const m=[...dirty]; dirty.clear();
  tx('k','readwrite',s=>{for(const[id,v]of m)v?s.put(v,id):s.delete(id)}).catch(()=>{for(const[i,v]of m)if(!dirty.has(i))dirty.set(i,v);say('Сақталмады. Телефонда орын бар ма?')});
}
function save(id,v){v?D.set(id,v):D.delete(id);dirty.set(id,v||null);clearTimeout(saveT);saveT=setTimeout(flush,250)}
addEventListener('pagehide',flush);
const all=f=>[...D].filter(([,v])=>f(v)).sort((a,b)=>a[1].c-b[1].c);
const books=()=>all(v=>v.k==='b'), inBook=n=>all(v=>!v.k&&v.nb===n).sort((a,b)=>a[1].pg-b[1].pg), drafts=()=>all(v=>!v.k&&!v.nb);
const full=p=>!!(p?.t?.trim()||p?.v?.length);
const lastPg=n=>inBook(n).reduce((m,[,p])=>full(p)?Math.max(m,p.pg):m,0);
const gist=p=>p.t?.trim()||p.v?.map(v=>v.name||'Дауыс').join(', ')||'';
/* ескі нұсқа күн бойынша сақтайтын: әр күн бір бетке айналады, ештеңе жоғалмайды */
function renew(){
  if(D.get('meta')?.ver>=2)return;
  for(const[id,b]of books()){
    if(b.name==='Ойлар')save(id,{...b,name:'Конспект'});
    const g=new Map(); for(const[i,p]of all(v=>!v.k&&v.nb===id)){const k=dayKey(p.c);g.has(k)?g.get(k).push([i,p]):g.set(k,[[i,p]])}
    let n=0; for(const ps of g.values()){n++;const[i,f]=ps[0];save(i,{...f,pg:n,t:ps.map(x=>x[1].t?.trim()).filter(Boolean).join('\n\n'),v:ps.flatMap(x=>x[1].v||[])});ps.slice(1).forEach(([j])=>save(j,null))}
  }
  if(!books().length)['Күнделік','Конспект','Әндер'].forEach((n,i)=>save(newId(),{k:'b',c:Date.now()+i,name:n,cover:i}));
  save('meta',{k:'m',c:0,ver:2});
}

let undo,late,toastT;
function say(t,u,l){const f=late;late=null;f?.();const b=$('toast');b.firstElementChild.textContent=t;b.firstElementChild.hidden=!t;b.lastElementChild.hidden=!u;undo=u;late=l;b.hidden=false;look();clearTimeout(toastT);toastT=setTimeout(hush,5000)}
function hush(){clearTimeout(toastT);$('toast').hidden=true;const f=late;late=null;f?.();look()}
$('toast').lastElementChild.onclick=()=>{late=null;const u=undo;hush();u?.()};

/* ---- Экран күйі ---- */
let mode='', cur=null, leaf=null; /* mode: '' | 'book' | 'draft' */
const typing=()=>!!document.activeElement?.matches?.('#sheet textarea');
function look(){
  B.classList.toggle('nopen',!$('pick').hidden||!$('find').hidden||!!document.querySelector('.slot.edit'));
  document.querySelector('meta[name=theme-color]').content=$('sheet').hidden?'#f5f5f5':'#ffffff';
  const p=D.get(cur), t=!$('toast').hidden;
  $('acts').hidden=!(mode==='draft'&&full(p)&&!t&&!typing());
  $('more').hidden=!(mode==='book'&&leaf&&+leaf.dataset.pg===lastPg(cur)&&!t&&!typing());
}

/* ---- Ақ бет дәптерден не қаламнан өседі ---- */
const ink=$('ink');
async function play(el,fr,o){if(calm||document.hidden)return;const a=el.animate(fr,{fill:'both',...o});await Promise.race([a.finished.catch(()=>{}),wait(o.duration+(o.delay||0)+120)]);return a}
const spot=(r,d=0)=>`translate(${r.left}px,${r.top}px) scale(${r.width/ink.offsetWidth},${r.height/ink.offsetHeight}) rotate(${d}deg)`;
const wide=()=>`translate(${-innerWidth*.14}px,${-innerHeight*.14}px) scale(1.28) rotate(0deg)`;
const penRect=()=>{const r=$('pen').getBoundingClientRect();return{left:r.left+26,top:r.top+26,width:12,height:18,d:14}};
async function pour(r){ink.hidden=false;const a=await play(ink,[{transform:spot(r,r.d)},{transform:wide()}],{duration:460,easing:'cubic-bezier(.5,0,.1,1)'});$('sheet').style.opacity='';setTimeout(()=>{ink.hidden=true;a?.cancel()},260)}
async function drain(r){ink.hidden=false;const a=await play(ink,[{transform:wide()},{transform:spot(r,r.d)}],{duration:400,easing:'cubic-bezier(.5,0,.2,1)'});ink.hidden=true;a?.cancel()}

/* ---- Сөре: Күнделік, Черновик, қалғандары ---- */
const shelf=$('shelf'), gal=$('gal'); let at=pref('at')||'';
const items=()=>{const b=books().map(([id,v])=>[id,v.cover,v.name]);b.splice(Math.min(1,b.length),0,['drafts',9,'Черновик']);return b};
function drawShelf(){
  if(shelf.querySelector('.edit'))return; shelf.innerHTML='';
  for(const[id,c,n]of[...items(),['new']]){
    const s=mk('div','slot'+(id==='new'?' new':'')); s.dataset.id=id; const o=id==='new'?newObj():bookObj(c,n); o.setAttribute('role','button'); o.tabIndex=0; o.setAttribute('aria-label',id==='new'?'Жаңа дәптер':(n||'Атсыз')+' дәптерін ашу'); s.append(o);
    if(id!=='new'&&id!=='drafts'){const t=mk('div','tools');t.innerHTML=[0,1,2,3,4,5].map(i=>`<i data-i="${i}" class="${i===c?'on':''}"><svg viewBox="0 0 24 24"><path d="${sq(0,0,24,24,12)}" fill="${COV[i].c}"/></svg></i>`).join('')+`<button class="ic bin" aria-label="Дәптерді өшіру">${BIN}</button>`;s.append(t)}
    shelf.append(s);
  }
  aim(at); if(!gal.hidden)drawGal();
}
const slotOf=id=>[...shelf.children].find(s=>s.dataset.id===id)||shelf.firstChild;
const objOf=id=>gal.hidden?slotOf(id):[...gal.firstChild.children].find(s=>s.dataset.id===id)||gal.firstChild.firstChild;
const aim=id=>{const s=slotOf(id);shelf.scrollLeft=s.offsetLeft+s.offsetWidth/2-shelf.clientWidth/2};
const near=()=>{const m=shelf.scrollLeft+shelf.clientWidth/2,d=s=>Math.abs(s.offsetLeft+s.offsetWidth/2-m);return[...shelf.children].reduce((a,b)=>d(b)<d(a)?b:a)};
shelf.addEventListener('scroll',()=>{clearTimeout(press);if(!shelf.children.length||!gal.hidden||shelf.querySelector('.edit'))return;const s=near();if(s.dataset.id!=='new'&&s.dataset.id!==at){at=s.dataset.id;pref('at',at)}},{passive:true});
addEventListener('resize',()=>{if(shelf.children.length&&!shelf.querySelector('.edit'))aim(at)});
/* түртсе ашылады, ұзақ басса аты, түсі, өшіру шығады */
let press, held1=false;
shelf.addEventListener('pointerdown',e=>{
  if(e.target.closest('.tools')){e.preventDefault();const i=e.target.closest('i');if(i)dye(i);return}
  const s=e.target.closest('.slot'); held1=false; clearTimeout(press);
  if(s&&s===near()&&s.querySelector('.tools')&&!s.classList.contains('edit'))press=setTimeout(()=>{held1=true;buzz(15);edit(s)},430);
});
for(const n of['pointerup','pointercancel'])shelf.addEventListener(n,()=>clearTimeout(press));
shelf.addEventListener('contextmenu',e=>e.preventDefault()); gal.addEventListener('contextmenu',e=>e.preventDefault());
shelf.addEventListener('mousedown',e=>{if(e.target.closest('.tools'))e.preventDefault()});
function edit(s){s.classList.add('edit');s.querySelector('.name').readOnly=false;look()}
function unedit(){const s=shelf.querySelector('.edit');if(!s)return;s.classList.remove('edit');const n=s.querySelector('.name');n.readOnly=true;n.blur();flush();look()}
function dye(i){const s=i.closest('.slot'),id=s.dataset.id,n=+i.dataset.i;save(id,{...D.get(id),cover:n});const f=s.querySelector('.flip');f.querySelector('svg').outerHTML=cover(n);s.querySelector('.name').style.color=COV[n].t;s.querySelectorAll('i').forEach(x=>x.classList.toggle('on',x===i))}
shelf.addEventListener('input',e=>{e.target.value=e.target.value.replace(/\n/g,' ');const id=e.target.closest('.slot').dataset.id;save(id,{...D.get(id),name:e.target.value})});
shelf.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.target.matches('.obj')?e.target.click():unedit()}});
$('home').addEventListener('click',e=>{
  const s=e.target.closest('#shelf .slot'), ed=shelf.querySelector('.edit');
  if(held1){held1=false;s?.querySelector('.name')?.focus();return}
  if(e.target.closest('.tools .bin'))return killBook(s);
  if(ed){if(s!==ed)unedit();return}
  if(!s||!e.target.closest('.obj'))return;
  if(s!==near()){s.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'});return}
  enter(s.dataset.id);
});
function enter(id){if(id==='drafts')openList();else if(id==='new'){const n=newId();save(n,{k:'b',c:Date.now(),name:'',cover:books().length%6});at=n;gal.hidden=true;drawShelf();const s=slotOf(n);edit(s);s.querySelector('.name').focus({preventScroll:true})}else openBook(id)}
async function killBook(s){
  const id=s.dataset.id,b=D.get(id),es=inBook(id),i=[...shelf.children].indexOf(s); s.classList.remove('edit'); document.activeElement?.blur();
  await play(s,[{transform:'none',opacity:1},{transform:'translateY(60px) scale(.7) rotate(-6deg)',opacity:0}],{duration:260,easing:'ease-in'});
  save(id,null); es.forEach(([k])=>save(k,null)); at=shelf.children[Math.max(0,i-1)].dataset.id; drawShelf();
  say('',()=>{save(id,b);es.forEach(([k,v])=>save(k,v));at=id;drawShelf()},()=>es.forEach(([,v])=>wipe(v)));
}

/* ---- Галерея: үй экранын екі саусақпен қыссаң, бәрі бірге көрінеді ---- */
function drawGal(){const g=gal.firstChild;g.innerHTML='';for(const[id,c,n]of[...items(),['new']]){const o=id==='new'?newObj():bookObj(c,n),s=mk('div',id==='new'?'new':'');s.dataset.id=id;o.setAttribute('role','button');o.tabIndex=0;o.setAttribute('aria-label',id==='new'?'Жаңа дәптер':n||'Атсыз');s.append(o);g.append(s)}}
const from=(a,b)=>`translate(${a.left+a.width/2-b.left-b.width/2}px,${a.top+a.height/2-b.top-b.height/2}px) scale(${a.width/b.width})`;
function fly(back){return Promise.all([...gal.firstChild.children].map((s,i)=>{const t=[{transform:from(slotOf(s.dataset.id).firstChild.getBoundingClientRect(),s.getBoundingClientRect())},{transform:'none'}];return play(s,back?t.reverse():t,{duration:420,delay:back?0:i*18,easing:'cubic-bezier(.3,0,.1,1)'})}))}
async function openGal(){if(!gal.hidden||mode)return;unedit();drawGal();gal.hidden=false;gal.scrollTop=0;buzz(10);const a=await fly();shelf.style.transform='';a.forEach(x=>x?.cancel())}
async function closeGal(id){if(gal.hidden)return;if(id&&id!=='new'){at=id;pref('at',id)}shelf.style.transform='';aim(at);const a=await fly(true);gal.hidden=true;a.forEach(x=>x?.cancel())}
gal.addEventListener('click',e=>{const s=e.target.closest('[data-id]');if(s)enter(s.dataset.id)});
const home=$('home'); let pin; const gap=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
home.addEventListener('touchstart',e=>{if(e.touches.length===2){clearTimeout(press);pin={d:gap(e),r:1,x:(e.touches[0].clientX+e.touches[1].clientX)/2,y:(e.touches[0].clientY+e.touches[1].clientY)/2}}},{passive:true});
home.addEventListener('touchmove',e=>{if(!pin||e.touches.length<2)return;e.preventDefault();pin.r=gap(e)/pin.d;if(gal.hidden)shelf.style.transform=`scale(${Math.max(.6,Math.min(1,pin.r))})`},{passive:false});
const unpin=()=>{if(!pin)return;const p=pin;pin=null;if(gal.hidden){if(p.r<.85)openGal();else shelf.style.transform=''}else if(p.r>1.15)closeGal(document.elementFromPoint(p.x,p.y)?.closest?.('#gal [data-id]')?.dataset.id)};
home.addEventListener('touchend',unpin); home.addEventListener('touchcancel',()=>{pin=null;shelf.style.transform=''});
home.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();if(e.deltaY>4)openGal();else if(e.deltaY<-4)closeGal()}},{passive:false});

/* ---- Бет ---- */
const pages=$('pages'), grows=CSS.supports('field-sizing','content');
const fit=a=>{if(!grows&&a){a.style.height='auto';a.style.height=a.scrollHeight+'px'}};
const I={play:'M8 5.2v13.6L19 12z',stop:'M7 5h3.6v14H7zM13.4 5H17v14h-3.6z'};
const wave=b=>`<svg class="wv" viewBox="0 0 ${b.length*5-2} 36" preserveAspectRatio="none">${b.map((h,i)=>{const v=Math.max(3,h*36);return`<rect x="${i*5}" y="${(18-v/2).toFixed(1)}" width="3" height="${v.toFixed(1)}" rx="1.5"/>`}).join('')}</svg>`;
function voiceEl(v){
  const e=mk('div','voice'); e.dataset.v=v.id;
  e.innerHTML=`<textarea class="vn" rows="1" maxlength="80" placeholder="Атын жаз" aria-label="Дауыстың аты" autocomplete="off" enterkeyhint="done"></textarea><div><button class="pl" aria-label="Тыңдау"><svg viewBox="0 0 24 24"><path d="${I.play}"/></svg></button>${wave(v.bars)}<span class="ln">${mmss(v.sec)}</span><button class="ic bin" aria-label="Дауысты өшіру">${BIN}</button></div>`;
  e.firstChild.value=v.name||''; return e;
}
function leafEl(id,p,pg){
  const l=mk('div','leaf'), s=mk('div','scr'); if(id)l.dataset.id=id; if(pg)l.dataset.pg=pg;
  for(const v of p?.v||[])s.append(voiceEl(v));
  if(pg||!p?.v?.length||p.t?.trim()){const a=mk('textarea','t');a.rows=1;a.maxLength=80000;a.value=p?.t||'';a.setAttribute('aria-label','Жазба');if(!p?.v?.length)a.placeholder='Жаза бер…';s.append(a)}
  l.append(s); if(pg){const n=mk('div','no');n.innerHTML='<span></span>';n.firstChild.textContent=pg;l.append(n)} return l;
}
const pageOf=n=>{const e=inBook(cur).find(([,p])=>p.pg===n);return leafEl(e?.[0],e?.[1],n)};
const flap=mk('div','flap'), sh1=mk('div','shade'), sh2=mk('div','shade');
function lay(l){pages.className='';pages.innerHTML='';leaf=l;pages.append(l,sh1,sh2,flap);fit(l.querySelector('.t'));look()}

/* ---- Бетті аудару: қағаз саусаққа ілесіп бүктеледі ---- */
const cutBy=(poly,m,n,keep)=>{const o=[],f=p=>((p[0]-m[0])*n[0]+(p[1]-m[1])*n[1])*keep;poly.forEach((p,i)=>{const q=poly[(i+1)%poly.length],a=f(p),b=f(q);if(a<=0)o.push(p);if(a*b<0){const t=a/(a-b);o.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}});return o};
const poly=p=>p.length>2?`polygon(${p.map(q=>q[0].toFixed(1)+'px '+q[1].toFixed(1)+'px').join()})`:'polygon(0 0,0 0,0 0)';
function ramp(el,m,d,W,H,stops){const L=Math.abs(W*d[0])+Math.abs(H*d[1]),s=(m[0]-W/2)*d[0]+(m[1]-H/2)*d[1]+L/2;el.style.backgroundImage=`linear-gradient(${Math.atan2(d[0],-d[1])}rad,${stops.map(([c,x])=>c+' '+(s+x).toFixed(1)+'px').join()})`}
function fold(t){
  const W=pages.clientWidth,H=pages.clientHeight,C=[W,t.cy],P=[t.x,t.y],v=[C[0]-P[0],C[1]-P[1]],l=Math.hypot(...v)||.01,n=[v[0]/l,v[1]/l],m=[(C[0]+P[0])/2,(C[1]+P[1])/2],box=[[0,0],[W,0],[W,H],[0,H]],d=[-n[0],-n[1]];
  t.top.style.clipPath=poly(cutBy(box,m,n,1));
  const back=cutBy(box,m,n,-1).map(q=>{const k=2*((q[0]-m[0])*n[0]+(q[1]-m[1])*n[1]);return[q[0]-k*n[0],q[1]-k*n[1]]});
  flap.style.clipPath=poly(back);
  const w=l/2; ramp(flap,m,d,W,H,[['#d9d9dc',0],['#f1f1f3',Math.min(10,w*.2)],['#ffffff',Math.min(34,w*.5)],['#f4f4f6',w]]);
  ramp(sh1,m,n,W,H,[['rgba(20,20,30,.22)',0],['rgba(20,20,30,.07)',18],['rgba(20,20,30,0)',Math.min(70,w+10)]]);
  /* қағаздың бос шетінен түсетін көлеңке */
  const R=q=>{const k=2*((q[0]-m[0])*n[0]+(q[1]-m[1])*n[1]);return[q[0]-k*n[0],q[1]-k*n[1]]},far=[W,H-t.cy],side=(far[0]-m[0])*n[0]+(far[1]-m[1])*n[1],a=R(C);
  const b=side>0?R(far):R([W,m[1]-(W-m[0])*n[0]/(n[1]||1e-6)]),ux=b[0]-a[0],uy=b[1]-a[1],ul=Math.hypot(ux,uy)||1;let o=[-uy/ul,ux/ul];if((m[0]-a[0])*o[0]+(m[1]-a[1])*o[1]>0)o=[-o[0],-o[1]];
  sh2.style.clipPath=poly([a,b,[b[0]+o[0]*26,b[1]+o[1]*26],[a[0]+o[0]*26,a[1]+o[1]*26]]); ramp(sh2,a,o,W,H,[['rgba(20,20,30,.14)',0],['rgba(20,20,30,0)',26]]);
}
let turn=null;
function begin(dir,y){
  if(turn||mode!=='book')return null; const n=+leaf.dataset.pg, H=pages.clientHeight, W=pages.clientWidth;
  if(dir>0?n>lastPg(cur):n<=1)return null;
  document.activeElement?.blur(); hushAudio(); const other=pageOf(n+dir), low=(y??H)>H/2;
  turn={dir,other,top:dir>0?leaf:other,cy:low?H:0,x:dir>0?W:-W,y:low?H:0};
  dir>0?pages.prepend(other):pages.insertBefore(other,leaf.nextSibling); pages.insertBefore(sh1,turn.top); pages.append(sh2,flap);
  fit(other.querySelector('.t')); pages.classList.add('turning'); fold(turn); return turn;
}
function settle(go,ms=380){
  const t=turn; if(!t||t.end)return Promise.resolve(); t.end=true; const W=pages.clientWidth,H=pages.clientHeight,x0=t.x,y0=t.y,x1=(t.dir>0)===go?-W:W,up=t.cy?-1:1,arc=Math.min(1,Math.abs(x1-x0)/(2*W))*H*.1;
  return new Promise(done=>{const st=performance.now();(function step(now){
    const k=calm?1:Math.min(1,Math.max(0,(now-st)/ms)),e=k<.5?2*k*k:1-(2-2*k)**2/2; t.x=x0+(x1-x0)*e; t.y=y0+(t.cy-y0)*e+up*arc*Math.sin(Math.PI*e); fold(t);
    if(k<1)return requestAnimationFrame(step);
    t.top.style.clipPath=''; turn=null; if(go){buzz(6);save(cur,{...D.get(cur),at:+t.other.dataset.pg});lay(t.other)}else lay(leaf); done();
  })(st)});
}
const flipTo=dir=>begin(dir)&&settle(true,640);
$('more').onclick=()=>flipTo(1);
let dr;
pages.addEventListener('pointerdown',e=>{if(mode!=='book'||turn||!e.isPrimary||e.button||(e.pointerType==='mouse'&&e.target.closest('textarea,button')))return;dr={x:e.clientX,y:e.clientY,id:e.pointerId,t:e.timeStamp}});
pages.addEventListener('pointermove',e=>{
  if(!dr||e.pointerId!==dr.id)return; const dx=e.clientX-dr.x,dy=e.clientY-dr.y;
  if(!dr.on){if(Math.abs(dy)>14&&Math.abs(dy)>Math.abs(dx))return dr=null;if(Math.abs(dx)<12)return;if(!begin(dx<0?1:-1,dr.y))return dr=null;dr.on=true;pull=null;try{pages.setPointerCapture(dr.id)}catch{}}
  const W=pages.clientWidth,H=pages.clientHeight,m=Math.max(0,dx*-turn.dir)*2.1,up=turn.cy?-1:1; dr.v=(dx-(dr.lx||0))/Math.max(1,e.timeStamp-dr.t);dr.lx=dx;dr.t=e.timeStamp;
  turn.x=turn.dir>0?Math.max(-W,W-m):Math.min(W,-W+m); const k=1-Math.abs(turn.x)/W; turn.y=turn.cy+up*Math.max(0,k*H*.07+up*dy*.35*k); fold(turn);
});
const drop=ok=>{const d=dr;dr=null;if(!d?.on||!turn)return;const W=pages.clientWidth,done=(turn.dir>0?W-turn.x:W+turn.x)/(2*W);settle(ok&&(done>.38||(d.v||0)*-turn.dir>.45),300)};
pages.addEventListener('pointerup',()=>drop(true)); pages.addEventListener('pointercancel',()=>drop(false));
/* беттің басынан төмен сүйресе жабылады */
let pull; pages.addEventListener('touchstart',e=>{const s=e.target.closest('.scr');pull=s&&s.scrollTop<=0&&e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});
pages.addEventListener('touchend',e=>{const t=e.changedTouches[0];if(pull&&!turn&&t.clientY-pull.y>130&&Math.abs(t.clientX-pull.x)<60)closeSheet();pull=null},{passive:true});

/* мәтін алғаш түскенде бет сақталады */
function born(l){const id=newId(),p={c:Date.now(),t:'',v:[]};if(mode==='book'){p.nb=cur;p.pg=+l.dataset.pg}else cur=id;l.dataset.id=id;D.set(id,p);return id}
pages.addEventListener('input',e=>{
  const l=e.target.closest('.leaf'), a=e.target;
  if(a.matches('.vn')){a.value=a.value.replace(/\n/g,' ');const id=l.dataset.id,p=D.get(id),vi=a.parentNode.dataset.v;save(id,{...p,v:p.v.map(v=>v.id===vi?{...v,name:a.value}:v)});return}
  fit(a); if(!l.dataset.id&&!a.value.trim())return; const id=l.dataset.id||born(l); save(id,{...D.get(id),t:a.value});
});
pages.addEventListener('focusin',look);
pages.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.vn')){e.preventDefault();e.target.blur()}});
pages.addEventListener('focusout',e=>{setTimeout(look,50);if(mode!=='book'){flush();return}const l=e.target.closest('.leaf'),id=l?.dataset.id;if(id&&!full(D.get(id))){save(id,null);delete l.dataset.id}flush()});

async function openBook(id,pg){
  const s=objOf(id); if(gal.hidden){at=id;pref('at',id)} cur=id; mode='book'; const r=s.querySelector('.obj').getBoundingClientRect();
  if(!pg){s.classList.add('open');await wait(calm?0:300)}
  const b=D.get(id); show(); lay(pageOf(pg||Math.min(b.at||1,lastPg(id)+1))); await pour(pg?penRect():r); s.classList.remove('open');
}
function show(){const s=$('sheet');s.hidden=false;s.style.opacity='0';setTimeout(()=>s.style.opacity='',720);look()}
function openDraft(id,rect){
  cur=id; mode='draft'; show(); lay(leafEl(id,D.get(id)));
  if(!id)leaf.querySelector('.t').focus({preventScroll:true});
  if(rect)pour(rect); else{$('sheet').style.opacity='';play($('sheet'),[{opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.2,0,.1,1)'}).then(a=>a?.cancel())}
}
async function closeSheet(){
  if(!mode||turn)return; const was=mode,id=cur,p=D.get(cur); document.activeElement?.blur(); hushAudio(); mode=''; if(was==='draft'&&p&&!full(p))save(cur,null); flush();
  cur=null; const list=!$('list').hidden,find=!$('find').hidden; if(list)drawList(); if(find)hits(); drawShelf(); look();
  if(list||find){const a=await play($('sheet'),[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(24px)'}],{duration:180});$('sheet').hidden=true;a?.cancel();look();return}
  const s=was==='book'?objOf(id):null,r=s?s.querySelector('.obj').getBoundingClientRect():penRect();
  if(s){const f=s.querySelector('.flip');f.style.transition='none';s.classList.add('open');f.offsetWidth;f.style.transition=''}
  $('sheet').hidden=true; const d=drain(r); look(); await d; s?.classList.remove('open'); fresh();
}

/* ---- Черновик ---- */
function rowEl(p,sub){const b=mk('button','row'),t=mk('b'),s=mk('span');t.textContent=gist(p).replace(/\s+/g,' ').slice(0,160);s.textContent=sub;b.append(t);if(sub)b.append(s);return b}
const voiceNote=p=>p.v?.length?mmss(p.v.reduce((a,v)=>a+v.sec,0)):'';
function drawList(){const r=$('rows');r.innerHTML='';for(const[id,p]of drafts().reverse()){const b=rowEl(p,voiceNote(p));b.dataset.id=id;r.append(b)}if(!r.children.length){const p=mk('p','empty');p.textContent='Бос';r.append(p)}}
async function openList(){if(gal.hidden){at='drafts';pref('at',at)}drawList();$('list').hidden=false;look();play($('list'),[{opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.2,0,.1,1)'}).then(a=>a?.cancel())}
function closeList(){$('list').hidden=true;drawShelf();look()}
$('rows').addEventListener('click',e=>{const b=e.target.closest('.row');if(b&&!b.moved)openDraft(b.dataset.id)});
function dropDraft(id){const p=D.get(id);save(id,null);say('',()=>{save(id,p);if(!$('list').hidden)drawList()},()=>wipe(p))}
/* солға: өшіру, оңға: дәптерге */
function swipe(box,sel,done,right){
  let s; box.addEventListener('pointerdown',e=>{const b=e.target.closest(sel);if(!b||e.target.closest('input,button:not(.row)'))return;b.moved=false;s={b,x:e.clientX,y:e.clientY,id:e.pointerId}});
  box.addEventListener('pointermove',e=>{if(!s)return;const dx=e.clientX-s.x;if(!s.on){if(Math.abs(e.clientY-s.y)>12)return s=null;if(Math.abs(dx)<12)return;s.on=s.b.moved=true;try{s.b.setPointerCapture(s.id)}catch{}}s.dx=right?dx:Math.min(0,dx);s.b.style.transform=`translateX(${s.dx}px)`;s.b.style.opacity=1-Math.min(.7,Math.abs(s.dx)/260)});
  const end=async ok=>{if(!s)return;const{b,dx=0,on}=s;s=null;if(!on)return;setTimeout(()=>b.moved=false,50);
    if(ok&&dx<-100){buzz(12);await play(b,[{transform:`translateX(${dx}px)`},{transform:'translateX(-110%)',opacity:0}],{duration:160});return done(b)}
    b.style.transform=b.style.opacity='';play(b,[{transform:`translateX(${dx}px)`},{transform:'none'}],{duration:200,easing:'cubic-bezier(.2,1.3,.4,1)'}).then(a=>a?.cancel()); if(ok&&dx>100)right?.(b)};
  box.addEventListener('pointerup',()=>end(true)); box.addEventListener('pointercancel',()=>end(false));
}
swipe($('rows'),'.row',b=>{dropDraft(b.dataset.id);drawList()},b=>choose(b.dataset.id));
$('kill').onclick=()=>{const id=cur;closeSheet();dropDraft(id);if(!$('list').hidden)drawList()};
$('toBook').onclick=()=>choose(cur);
function choose(id){
  const d=$('pick').lastElementChild; d.innerHTML=''; flush(); hushAudio();
  for(const[n,b]of books()){const e=mk('button');e.append(bookObj(b.cover,b.name||'Атсыз'));e.setAttribute('aria-label',b.name||'Атсыз');
    e.onclick=async()=>{if(D.get(id)?.nb)return;save(id,{...D.get(id),nb:n,pg:lastPg(n)+1});buzz(12);e.classList.add('open');await wait(calm?0:420);e.classList.remove('open');await wait(calm?0:420);$('pick').hidden=true;
      if(mode==='draft'){mode='';cur=null;$('sheet').hidden=true}if(!$('list').hidden)drawList();else at=n;drawShelf();look();say('',()=>{const{nb,pg,...p}=D.get(id);save(id,p);if(!$('list').hidden)drawList()})};d.append(e)}
  if(!d.children.length){const p=mk('span');p.textContent='Әуелі дәптер аш';d.append(p)}
  $('pick').hidden=false; look();
}
$('pick').addEventListener('click',e=>{if(!e.target.closest('button')){$('pick').hidden=true;look()}});

/* ---- Іздеу ---- */
const low=s=>s.toLocaleLowerCase('kk');
function hits(){
  const raw=$('q').value.trim(),q=low(raw),h=$('hits');h.innerHTML='';if(!q)return;
  const r=all(v=>!v.k&&low([v.t||'',...(v.v||[]).map(x=>x.name||'')].join('\n')).includes(q)).reverse();
  for(const[id,p]of r.slice(0,100)){
    const i=low(p.t||'').indexOf(q),shown=i>=0?{t:(i>24?'…':'')+p.t.slice(i>24?i-18:0)}:{v:p.v.filter(v=>low(v.name||'').includes(q))};
    const b=rowEl(shown,p.nb?(D.get(p.nb)?.name||'Атсыз')+', '+p.pg:'Черновик'); b.onclick=()=>{document.activeElement?.blur();p.nb?openBook(p.nb,p.pg):openDraft(id)};h.append(b);
  }
  if(!r.length){const p=mk('p','empty');p.textContent='«'+raw+'» табылмады';h.append(p)}
}
$('seek').onclick=()=>{unedit();$('find').hidden=false;$('q').value='';hits();$('q').focus();look();play($('find'),[{opacity:0},{opacity:1}],{duration:200}).then(a=>a?.cancel())};
$('q').addEventListener('input',()=>{$('q').value=$('q').value.replace(/\n/g,' ');hits()}); $('q').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.target.blur()}});
const closeFind=()=>{$('find').hidden=true;document.activeElement?.blur();drawShelf();look()};
document.querySelectorAll('.x').forEach(b=>b.onclick=()=>back());
function back(){
  if(rec){stopRec(false);return true} if(!$('pick').hidden){$('pick').hidden=true;look();return true}
  if(mode){closeSheet();return true} if(!$('find').hidden){closeFind();return true} if(!$('list').hidden){closeList();return true}
  if(shelf.querySelector('.edit')){unedit();return true} if(!gal.hidden){closeGal();return true} return false;
}
addEventListener('keydown',e=>{if(e.key==='Escape')back();else if(mode==='book'&&!typing()&&/^Arrow(Left|Right)$/.test(e.key))flipTo(e.key==='ArrowRight'?1:-1)});

/* ---- Тыңдау ---- */
const au=new Audio(); let on=null, url, raf;
async function wipe(p){for(const v of p?.v||[])tx('a','readwrite',s=>{s.delete(v.id)}).catch(()=>{})}
function paint(){if(!on)return;const r=[...on.el.querySelectorAll('rect')],k=au.currentTime/on.v.sec*r.length;r.forEach((x,i)=>x.classList.toggle('on',i<=k));on.el.querySelector('.ln').textContent=mmss(au.currentTime);raf=setTimeout(paint,80)}
function hushAudio(){clearTimeout(raf);au.pause();if(!on)return;on.el.querySelector('.pl path').setAttribute('d',I.play);on.el.querySelectorAll('rect').forEach(x=>x.classList.remove('on'));on.el.querySelector('.ln').textContent=mmss(on.v.sec);on=null}
const voiceOf=el=>{const id=el.closest('.leaf').dataset.id;return[id,D.get(id)?.v.find(v=>v.id===el.dataset.v)]};
async function listen(el){
  if(on?.el===el)return hushAudio(); hushAudio(); const[,v]=voiceOf(el); if(!v)return;
  const b=await tx('a','readonly',s=>s.get(v.id)); if(!b)return say('Дауыс табылмады');
  if(url)URL.revokeObjectURL(url); url=URL.createObjectURL(b); au.src=url; on={el,v}; el.querySelector('.pl path').setAttribute('d',I.stop);
  try{await au.play();paint()}catch{hushAudio();say('Ойнату болмады')}
}
au.addEventListener('ended',hushAudio);
pages.addEventListener('mousedown',e=>{if(e.target.closest('.pl'))e.preventDefault()});
pages.addEventListener('click',e=>{
  const el=e.target.closest('.voice'); if(!el)return; if(e.target.closest('.pl,.wv'))return listen(el); if(!e.target.closest('.bin'))return;
  if(on?.el===el)hushAudio(); const[id,v]=voiceOf(el),p=D.get(id),i=p.v.indexOf(v),view=cur,left={...p,v:p.v.filter(x=>x!==v)},l=el.closest('.leaf');
  if(full(left)||mode==='draft')save(id,left);else{save(id,null);delete l.dataset.id}
  play(el,[{opacity:1,transform:'none'},{opacity:0,transform:'translateX(-40px)'}],{duration:180}).then(()=>el.remove());
  say('',()=>{const q=D.get(id)||left,n=[...(q.v||[])];n.splice(i,0,v);save(id,{...q,v:n});if(mode==='book'&&cur===view&&+leaf.dataset.pg===p.pg)lay(pageOf(p.pg));else if(mode==='draft'&&cur===id)lay(leafEl(id,D.get(id)))},()=>wipe({v:[v]}));
});

/* ---- Қалам: бассаң жазу, басып тұрсаң дауыс, жоғары құлып, солға өшіру ---- */
const pen=$('pen'); let hold,held,px,py,rec=null,startP;
const live=$('live'); for(let i=0;i<28;i++)live.append(mk('i'));
pen.addEventListener('contextmenu',e=>e.preventDefault());
pen.addEventListener('mousedown',e=>e.preventDefault()); /* курсор орнында қалсын: дауыс сол жазбаға түседі */
pen.addEventListener('pointerdown',e=>{held=false;if(rec?.lock||e.button)return;px=e.clientX;py=e.clientY;pen.classList.add('press');try{pen.setPointerCapture(e.pointerId)}catch{}clearTimeout(hold);hold=setTimeout(startRec,260)});
pen.addEventListener('pointermove',e=>{
  if(!rec||rec.lock)return; const dx=Math.min(0,e.clientX-px),dy=Math.min(0,e.clientY-py),up=-dy>-dx;
  if(up&&dy<-96){rec.lock=true;B.classList.add('lock');pen.classList.remove('press');pen.style.transform='';buzz(20);return}
  if(!up&&dx<-120){stopRec(false);return}
  pen.style.transition='none'; pen.style.transform=`translate(${up?0:dx}px,${up?dy:0}px) scale(1.25)`; $('left').style.opacity=up?1:Math.max(.1,1+dx/120); $('uplock').style.transform=`translateY(${up?dy*.25:0}px)`;
});
const lift=ok=>{clearTimeout(hold);pen.classList.remove('press');pen.style.transition='';if(rec&&!rec.lock)stopRec(ok);else if(!rec)pen.style.transform=''};
pen.addEventListener('pointerup',()=>lift(true)); pen.addEventListener('pointercancel',()=>lift(false));
pen.addEventListener('click',()=>{
  if(held){held=false;return} if(rec){if(rec.lock)stopRec(true);return}
  if(mode){const a=leaf.querySelector('.t');if(a){a.focus();a.setSelectionRange(a.value.length,a.value.length)}else{flush();hushAudio();openDraft(null)}}
  else openDraft(null,penRect());
});
async function startRec(){
  held=true; hushAudio(); const r=rec={lv:[],ch:[],lock:false,sec:0}; buzz(12);
  B.classList.add('hold'); pen.style.transform='scale(1.25)'; $('clock').textContent='0:00'; $('left').style.opacity=1; $('uplock').style.transform=''; $('rec').hidden=false;
  try{r.st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:true}})}
  catch(e){if(rec===r)endUi();say(e?.name==='NotAllowedError'?'Микрофонға рұқсат керек':'Микрофон ашылмады');return}
  if(rec!==r){r.st.getTracks().forEach(t=>t.stop());return}
  const m=['audio/webm;codecs=opus','audio/mp4'].find(x=>MediaRecorder.isTypeSupported(x));
  r.mr=new MediaRecorder(r.st,m?{mimeType:m,audioBitsPerSecond:96000}:{}); r.mr.ondataavailable=e=>{if(e.data.size)r.ch.push(e.data)}; r.mr.start(1000); r.t=performance.now();
  r.ac=new AudioContext(); r.ac.resume?.(); const an=r.ac.createAnalyser(); an.fftSize=1024; r.ac.createMediaStreamSource(r.st).connect(an); const buf=new Float32Array(1024), bs=[...live.children];
  r.tick=setInterval(()=>{an.getFloatTimeDomainData(buf);let s=0;for(const x of buf)s+=x*x;r.lv.push(Math.min(1,Math.sqrt(s/1024)*4));r.sec=(performance.now()-r.t)/1000;
    $('clock').textContent=mmss(r.sec);const L=r.lv.slice(-28);bs.forEach((b,i)=>b.style.transform=`scaleY(${Math.max(.07,L[L.length-28+i]||0)})`)},100);
}
function endUi(){rec=null;B.classList.remove('hold','lock');$('rec').hidden=true;pen.style.transition='';pen.style.transform='';pen.classList.remove('press');for(const b of live.children)b.style.transform=''}
$('trash').onclick=()=>stopRec(false);
async function stopRec(ok){
  const r=rec; if(!r)return; const sec=r.mr?(performance.now()-r.t)/1000:0; clearInterval(r.tick); endUi();
  if(!r.mr)return; const end=new Promise(f=>r.mr.onstop=f); if(r.mr.state!=='inactive'){r.mr.stop();await end}
  r.st.getTracks().forEach(t=>t.stop()); r.ac?.close(); if(!ok||sec<.6)return;
  const n=44,bars=[],mx=Math.max(.15,...r.lv); for(let i=0;i<n;i++){const a=Math.floor(i*r.lv.length/n),z=Math.max(a+1,Math.floor((i+1)*r.lv.length/n));bars.push(+(Math.max(...r.lv.slice(a,z),0)/mx).toFixed(2))}
  const v={id:newId(),name:'',sec:+sec.toFixed(1),bars};
  try{await tx('a','readwrite',s=>{s.put(new Blob(r.ch,{type:r.mr.mimeType}),v.id)})}catch{return say('Дауыс сақталмады. Телефонда орын бар ма?')}
  if(!mode){const id=newId();save(id,{c:Date.now(),t:'',v:[v]});openDraft(id,penRect());return}
  const id=leaf.dataset.id||born(leaf), p=D.get(id), s=leaf.firstChild, t=leaf.querySelector('.t'); save(id,{...p,v:[...(p.v||[]),v]});
  const e=voiceEl(v); s.insertBefore(e,t); if(t){t.placeholder='';if(mode==='draft'&&!t.value.trim())t.remove()} s.scrollTop=0; look();
  play(e,[{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.2,0,.1,1)'}).then(a=>a?.cancel());
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(rec)stopRec(true);flush()}else fresh()});

/* ---- Жаңарту: ашқанда не қайта кіргенде жаңа нұсқа болса, өзі ауысады ---- */
const VER='3';
async function fresh(){if(mode||rec||shelf.querySelector('.edit')||!$('find').hidden||!navigator.onLine)return;try{const v=(await(await fetch('v.txt',{cache:'no-store'})).text()).trim();if(v&&v!==VER&&!mode&&!rec&&pref('tried')!==v){pref('tried',v);flush();await wait(400);location.reload()}}catch{}}

/* ---- Іске қосу ---- */
(async()=>{
  try{
    db=await new Promise((ok,no)=>{const r=indexedDB.open('dapter',1);r.onupgradeneeded=()=>{r.result.createObjectStore('k');r.result.createObjectStore('a')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
    const[ks,vs]=await Promise.all([tx('k','readonly',s=>s.getAllKeys()),tx('k','readonly',s=>s.getAll())]); ks.forEach((k,i)=>D.set(k,vs[i])); renew();
  }catch{say('Жады ашылмады. Қосымшаны қайта аш')}
  for(const[id,p]of drafts())if(!full(p))save(id,null);
  drawShelf(); setTimeout(fresh,1500);
})();
navigator.serviceWorker?.register('sw.js').catch(()=>{}); navigator.storage?.persist?.().catch(()=>{});
history.replaceState('base','');history.pushState('on','');
addEventListener('popstate',()=>{if(back())history.pushState('on','');else history.back()});
