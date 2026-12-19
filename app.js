'use strict';
const $=i=>document.getElementById(i), mk=(t,c)=>{const e=document.createElement(t);if(c)e.className=c;return e}, B=document.body;
const MON='қаңтар ақпан наурыз сәуір мамыр маусым шілде тамыз қыркүйек қазан қараша желтоқсан'.split(' ');
const two=n=>String(n).padStart(2,'0'), mmss=s=>Math.floor(s/60)+':'+two(Math.floor(s%60));
const dayKey=c=>{const d=new Date(c);return d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate())};
const dayName=k=>{const[y,m,d]=k.split('-').map(Number);return d+' '+MON[m-1]+(y!==new Date().getFullYear()?' '+y:'')};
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
/* ---- Мұқабалар: g жер, c мата, s түбі, a белгі ---- */
const COV=[
 {g:'#a3a5bd',c:'#3b3b39',s:'#2b2b29',a:''},
 {g:'#cfe2e8',c:'#4f9cbd',s:'#3d86a6',a:'<path fill="#e8f4f8" d="M102 108 128 136 98 164 80 132z"/><path stroke="#e8f4f8" stroke-width="2.5" stroke-linecap="round" d="M98 164C88 176 110 182 98 196"/>'},
 {g:'#f3d8e0',c:'#e07f9d',s:'#c96685',a:'<g transform="rotate(24 103 134)"><path fill="#fff0f4" d="M103 130C119 138 125 158 117 170 111 179 95 179 89 170 81 158 87 138 103 130z"/><path stroke="#fff0f4" stroke-width="4" stroke-linecap="round" d="M103 134V90M97 94H103M103 100H109"/></g>'},
 {g:'#f1e6c4',c:'#e6b422',s:'#cb9a12',a:'<circle cx="103" cy="131" r="26" fill="#fff6dc"/>'},
 {g:'#ecd5c8',c:'#b9502f',s:'#9c3f22',a:'<path stroke="#ffe9d8" stroke-width="7" stroke-linecap="round" d="M103 164V124M103 130C103 98 66 98 66 120 66 136 86 136 86 123M103 130C103 98 140 98 140 120 140 136 120 136 120 123"/>'},
 {g:'#d6e0c6',c:'#4c7a4d',s:'#3b653d',a:'<path fill="#eef5e3" d="M103 168C70 150 72 112 103 92 134 112 136 150 103 168z"/><path stroke="#4c7a4d" stroke-width="3" stroke-linecap="round" d="M103 178V120"/>'}];
const SH=sq(0,0,196,262,52);
const cover=n=>{const v=COV[n]||COV[0];return`<svg viewBox="0 0 196 262"><clipPath id="sq"><path d="${SH}"/></clipPath><path d="${SH}" fill="${v.c}"/><path clip-path="url(#sq)" d="M0 0H20V262H0z" fill="${v.s}"/>${v.a}</svg>`};
const bookObj=n=>`<span class="sh"></span><span class="in"><svg viewBox="0 0 196 262"><path d="${SH}"/></svg></span><span class="flip">${cover(n)}</span>`;

/* ---- Сақтау: телефонның ішінде. 'k' жазбалар, 'a' дауыстар ----
   дәптер {k:'b',c,name,cover}   жазба {c,nb,t,v:[{id,name,sec,bars}]}; nb жоқ болса черновик */
const D=new Map(); let db; const dirty=new Map(); let saveT;
const tx=(s,m,f)=>new Promise((ok,no)=>{const t=db.transaction(s,m),r=f(t.objectStore(s));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)});
function flush(){
  clearTimeout(saveT); if(!dirty.size||!db)return; const m=[...dirty]; dirty.clear();
  tx('k','readwrite',s=>{for(const[id,v]of m)v?s.put(v,id):s.delete(id)}).catch(()=>{for(const[i,v]of m)if(!dirty.has(i))dirty.set(i,v);say('Сақталмады. Телефонда орын бар ма?')});
}
function save(id,v){v?D.set(id,v):D.delete(id);dirty.set(id,v||null);clearTimeout(saveT);saveT=setTimeout(flush,250)}
addEventListener('pagehide',flush);
const all=f=>[...D].filter(([,v])=>f(v)).sort((a,b)=>a[1].c-b[1].c);
const books=()=>all(v=>v.k==='b'), inBook=n=>all(v=>!v.k&&v.nb===n), drafts=()=>all(v=>!v.k&&!v.nb);
const full=p=>!!(p.t?.trim()||p.v?.length);
const gist=p=>p.t?.trim()||p.v?.map(v=>v.name||'Дауыс').join(', ')||'';

let undo,late,toastT;
function say(t,u,l){const f=late;late=null;f?.();const b=$('toast');b.firstElementChild.textContent=t;b.lastElementChild.hidden=!u;undo=u;late=l;b.hidden=false;acts();clearTimeout(toastT);toastT=setTimeout(hush,5000)}
function hush(){clearTimeout(toastT);$('toast').hidden=true;const f=late;late=null;f?.();acts()}
$('toast').lastElementChild.onclick=()=>{late=null;const u=undo;hush();u?.()};

/* ---- Экран күйі ---- */
let mode='', cur=null, blank=null, stack='home'; /* mode: '' | 'book' | 'draft' */
const bars=c=>document.querySelector('meta[name=theme-color]').content=c;
function night(){
  const s=!$('sheet').hidden||!$('list').hidden||!$('find').hidden, p=!$('pick').hidden;
  B.classList.toggle('night',s&&!p); B.classList.toggle('nopen',p||!$('find').hidden||!$('time').hidden||!!document.querySelector('.slot.edit'));
  bars(s&&!p?'#000000':getComputedStyle(document.documentElement).getPropertyValue('--g').trim(),!(s&&!p));
}
const ground=c=>{document.documentElement.style.setProperty('--g',c);night()};

/* ---- Сия: қаламнан не дәптерден өсетін қара бет ---- */
const ink=$('ink');
const shapeInk=()=>{ink.style.clipPath=`path('${sq(0,0,innerWidth,Math.max(innerHeight,screen.height*.6),96)}')`};
shapeInk();
async function play(el,fr,o){if(calm||document.hidden)return;const a=el.animate(fr,{fill:'both',...o});await Promise.race([a.finished.catch(()=>{}),wait(o.duration+(o.delay||0)+120)]);return a}
const spot=r=>`translate(${r.left}px,${r.top}px) scale(${r.width/ink.offsetWidth},${r.height/ink.offsetHeight})`;
const wide=()=>`translate(${-innerWidth*.2}px,${-innerHeight*.2}px) scale(1.4)`;
const penRect=()=>{const r=$('pen').getBoundingClientRect();return{left:r.left+32,top:r.top+32,width:4,height:4}};
async function pour(rect){ink.hidden=false;shapeInk();const a=await play(ink,[{transform:spot(rect)},{transform:wide()}],{duration:420,easing:'cubic-bezier(.5,0,.1,1)'});$('sheet').style.opacity='';setTimeout(()=>{ink.hidden=true;a?.cancel()},260)}
async function drain(rect){ink.hidden=false;shapeInk();const a=await play(ink,[{transform:wide()},{transform:spot(rect)}],{duration:380,easing:'cubic-bezier(.5,0,.2,1)'});ink.hidden=true;a?.cancel()}

/* ---- Сөре ---- */
const shelf=$('shelf'); let at=pref('at')||'';
function drawShelf(){
  if(shelf.querySelector('.edit'))return; shelf.innerHTML='';
  const dr=drafts(), p=mk('div','slot pile'); p.dataset.id='drafts'; p.dataset.g='#d9dadb';
  p.innerHTML=`<button class="obj" aria-label="Черновикті ашу"><span class="sh"></span>${[[-7,'#c9cacc'],[4,'#e6e7e8'],[-1,'#ffffff']].map(([r,c])=>`<span class="paper" style="transform:rotate(${r}deg)"><svg viewBox="0 0 196 262"><path d="${SH}" fill="${c}"/></svg></span>`).join('')}</button><div class="name">Черновик</div><div class="cnt"><span>${dr.length?dr.length+' жазба':'бос'}</span></div>`;
  shelf.append(p);
  for(const[id,b]of books()){
    const s=mk('div','slot'), n=new Set(inBook(id).map(([,v])=>dayKey(v.c))).size; s.dataset.id=id; s.dataset.g=(COV[b.cover]||COV[0]).g;
    s.innerHTML=`<button class="obj">${bookObj(b.cover)}</button><input class="name" maxlength="40" placeholder="Атын жаз" aria-label="Дәптердің аты" enterkeyhint="done"><div class="cnt"><span>${n?n+' бет':'бос'}</span>${COV.map((v,i)=>`<i data-i="${i}" class="${i===b.cover?'on':''}"><svg viewBox="0 0 24 24"><path d="${sq(0,0,24,24,12)}" fill="${v.c}"/></svg></i>`).join('')}<button class="del">Өшіру</button></div>`;
    s.querySelector('.name').value=b.name; s.firstChild.setAttribute('aria-label',(b.name||'Атсыз')+' дәптерін ашу'); shelf.append(s);
  }
  const a=mk('div','slot new'); a.dataset.id='new'; a.dataset.g='#e6e4e0';
  a.innerHTML=`<button class="obj" aria-label="Жаңа дәптер"><svg viewBox="0 0 196 262"><path d="${sq(1,1,194,260,52)}" stroke-width="1.5" stroke-dasharray="5 6"/><path d="M98 119v24M86 131h24" stroke-width="2" stroke-linecap="round"/></svg></button><div class="name">Жаңа дәптер</div><div class="cnt"></div>`;
  shelf.append(a); aim(at);
}
const slotOf=id=>[...shelf.children].find(s=>s.dataset.id===id)||shelf.children[1];
const aim=id=>{const s=slotOf(id);shelf.scrollLeft=s.offsetLeft+s.offsetWidth/2-shelf.clientWidth/2;ground(s.dataset.g)};
const near=()=>{const m=shelf.scrollLeft+shelf.clientWidth/2,d=s=>Math.abs(s.offsetLeft+s.offsetWidth/2-m);return[...shelf.children].reduce((a,b)=>d(b)<d(a)?b:a)};
let lastG; shelf.addEventListener('scroll',()=>{if(!shelf.children.length||shelf.querySelector('.edit'))return;const s=near();if(s.dataset.id!=='new')at=s.dataset.id;if(lastG!==s){lastG=s;ground(s.dataset.g);pref('at',at)}},{passive:true});
addEventListener('resize',()=>{if(shelf.children.length&&!shelf.querySelector('.edit'))aim(at)});
shelf.addEventListener('click',e=>{
  const s=e.target.closest('.slot'); if(!s)return; const id=s.dataset.id;
  if(e.target.closest('.del')){
    const b=D.get(id), es=inBook(id), i=[...shelf.children].indexOf(s); document.activeElement.blur(); s.classList.remove('edit');
    save(id,null); es.forEach(([k])=>save(k,null)); at=shelf.children[Math.max(1,i-1)].dataset.id; drawShelf();
    say('Дәптер өшірілді',()=>{save(id,b);es.forEach(([k,v])=>save(k,v));at=id;drawShelf()},()=>es.forEach(([,v])=>wipe(v))); return;
  }
  if(!e.target.closest('.obj'))return;
  if(s!==near()){s.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'});return}
  if(id==='drafts')openList();
  else if(id==='new'){const n=newId();save(n,{k:'b',c:Date.now(),name:'',cover:books().length%COV.length});at=n;drawShelf();slotOf(n).querySelector('.name').focus({preventScroll:true})}
  else openBook(id);
});
shelf.addEventListener('focusin',e=>{if(e.target.matches('input')){e.target.closest('.slot').classList.add('edit');night()}});
shelf.addEventListener('focusout',e=>{if(e.target.matches('input')){const s=e.target.closest('.slot');setTimeout(()=>{s.classList.remove('edit');drawShelf();night()},60)}});
shelf.addEventListener('input',e=>{const id=e.target.closest('.slot').dataset.id;save(id,{...D.get(id),name:e.target.value})});
shelf.addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
shelf.addEventListener('pointerdown',e=>{
  const i=e.target.closest('i'); if(!i&&!e.target.closest('.del'))return; e.preventDefault(); if(!i)return;
  const s=i.closest('.slot'), n=+i.dataset.i; save(s.dataset.id,{...D.get(s.dataset.id),cover:n});
  s.querySelector('.flip').innerHTML=cover(n); s.dataset.g=COV[n].g; ground(COV[n].g); s.querySelectorAll('i').forEach(x=>x.classList.toggle('on',x===i));
});
shelf.addEventListener('mousedown',e=>{if(e.target.closest('i,.del'))e.preventDefault()});

/* ---- Жазба: үстінде дауыстар, астында мәтін ---- */
const pages=$('pages'), grows=CSS.supports('field-sizing','content');
const fit=a=>{if(!grows){a.style.height='32px';a.style.height=a.scrollHeight+'px'}};
const I={play:'M8 5.2v13.6L19 12z',stop:'M7 5h3.6v14H7zM13.4 5H17v14h-3.6z'};
const wave=b=>`<svg class="wv" viewBox="0 0 ${b.length*5-2} 36" preserveAspectRatio="none">${b.map((h,i)=>{const v=Math.max(3,h*36);return`<rect x="${i*5}" y="${(18-v/2).toFixed(1)}" width="3" height="${v.toFixed(1)}" rx="1.5"/>`}).join('')}</svg>`;
function voiceEl(v){
  const e=mk('div','voice'); e.dataset.v=v.id;
  e.innerHTML=`<input maxlength="80" placeholder="Атын жаз" aria-label="Дауыстың аты" enterkeyhint="done"><div><button class="pl" aria-label="Тыңдау"><svg viewBox="0 0 24 24"><path d="${I.play}"/></svg></button>${wave(v.bars)}<span class="ln">${mmss(v.sec)}</span><button class="lp" aria-label="Қайталап ойнату"><svg viewBox="0 0 24 24"><path d="M5 11V9.5A3.5 3.5 0 0 1 8.500 6H18M15.500 3.500 18 6l-2.500 2.500M19 13v1.500a3.500 3.500 0 0 1-3.500 3.500H6M8.500 20.500 6 18l2.500-2.500"/></svg></button></div>`;
  e.firstChild.value=v.name||''; e.querySelector('.lp').classList.toggle('on',!!v.loop); return e;
}
function pieceEl(id,p){
  const e=mk('div','piece'); if(id)e.dataset.id=id; for(const v of p.v||[])e.append(voiceEl(v));
  const a=mk('textarea'); a.rows=1; a.value=p.t||''; a.setAttribute('aria-label','Жазба'); a.placeholder=p.v?.length?'Сөзін жаз…':'Жаза бер…'; e.append(a); return e;
}
const txt=e=>e.querySelector('textarea');
function pageFor(k){
  let s=[...pages.children].find(x=>x.dataset.k===k); if(s)return s;
  s=mk('div','page'); s.dataset.k=k; pages.insertBefore(s,[...pages.children].find(x=>x.dataset.k>k)||null); return s;
}
function tail(){ /* бүгінгі беттің соңындағы бос жол */
  if(mode!=='book')return; if(!blank)blank=pieceEl('',{}); const s=pageFor(dayKey(Date.now())), o=blank.parentNode;
  if(s.lastChild!==blank)s.append(blank); if(o&&o!==s&&!o.children.length)o.remove();
}
function fill(to){
  pages.innerHTML=''; blank=null;
  if(mode==='draft'){const s=pageFor(dayKey(D.get(cur)?.c||Date.now())), e=pieceEl(D.has(cur)?cur:'',D.get(cur)||{}); if(!D.has(cur))blank=e; s.append(e)}
  else{for(const[i,p]of inBook(cur))pageFor(dayKey(p.c)).append(pieceEl(i,p)); tail()}
  pages.querySelectorAll('textarea').forEach(fit);
  const e=to&&pages.querySelector(`[data-id="${to}"]`), s=e?e.parentNode:pages.lastChild;
  pages.scrollLeft=s.offsetLeft; s.scrollTop=e?e.offsetTop-s.offsetTop-40:s.scrollHeight; head();
}
const here=()=>pages.children[Math.round(pages.scrollLeft/(pages.clientWidth||1))]||pages.lastChild;
let hereK; function head(){const s=here();if(s){hereK=s.dataset.k;$('date').textContent=dayName(hereK)}}
pages.addEventListener('scroll',head,{passive:true});
let pw=innerWidth; addEventListener('resize',()=>{if(mode&&innerWidth!==pw){const s=[...pages.children].find(x=>x.dataset.k===hereK);pages.querySelectorAll('textarea').forEach(fit);if(s)pages.scrollLeft=s.offsetLeft}pw=innerWidth});
function acts(){const p=D.get(cur);$('acts').hidden=!(mode==='draft'&&p&&full(p)&&$('toast').hidden&&!document.activeElement?.matches?.('#sheet textarea,#sheet input'))}

/* мәтін алғаш түскенде жазба туады */
function born(el){const id=newId(),p={c:Date.now(),t:''};if(mode==='book')p.nb=cur;el.dataset.id=id;if(mode==='draft')cur=id;D.set(id,p);const k=dayKey(p.c);if(el.parentNode.dataset.k!==k){const f=document.activeElement,o=el.parentNode;pageFor(k).append(el);if(!o.children.length)o.remove();f?.focus?.()}blank=null;tail();return id}
pages.addEventListener('input',e=>{
  const el=e.target.closest('.piece');
  if(e.target.matches('input')){const p=D.get(el.dataset.id),vi=e.target.parentNode.dataset.v;save(el.dataset.id,{...p,v:p.v.map(v=>v.id===vi?{...v,name:e.target.value}:v)});return}
  fit(e.target); if(!el.dataset.id&&!e.target.value.trim())return;
  const id=el.dataset.id||born(el); save(id,{...D.get(id),t:e.target.value});
});
pages.addEventListener('focusin',acts);
pages.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input'))e.target.blur()});
pages.addEventListener('focusout',e=>{
  setTimeout(acts,50); const el=e.target.closest('.piece'), id=el?.dataset.id, p=D.get(id); if(!p)return; flush();
  if(mode!=='book'||full(p)||!e.target.matches('textarea'))return;
  save(id,null); setTimeout(()=>{const s=el.parentNode;el.remove();if(s&&!s.children.length)s.remove();tail();head()});
});
pages.addEventListener('click',e=>{
  if(!e.target.matches('.page'))return; const a=txt(e.target.lastElementChild); a.focus(); a.setSelectionRange(a.value.length,a.value.length);
});

async function openBook(id,to){
  const s=slotOf(id); at=id; pref('at',id); cur=id; mode='book'; const r=s.querySelector('.obj').getBoundingClientRect();
  if(!to){s.classList.add('open');await wait(calm?0:260)}
  show(); fill(to); await pour(to?penRect():r); s.classList.remove('open');
}
function show(){const s=$('sheet');s.hidden=false;s.style.opacity=ink.hidden&&calm?'':'0';night();setTimeout(()=>s.style.opacity='',700);acts()}
function openDraft(id,rect){
  cur=id; mode='draft'; show(); fill(); acts();
  if(!id)txt(pages.lastChild.lastChild).focus({preventScroll:true});
  if(rect)pour(rect); else{$('sheet').style.opacity='';play($('sheet'),[{opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.2,0,.1,1)'}).then(a=>a?.cancel())}
}
async function closeSheet(){
  if(!mode)return; if(!$('time').hidden)return closeTime(hereK);
  const was=mode, id=cur, p=D.get(cur); document.activeElement?.blur(); hushAudio(); mode=''; flush();
  if(was==='draft'&&p&&!full(p))save(cur,null);
  cur=null; blank=null; const list=!$('list').hidden, find=!$('find').hidden;
  if(list)drawList(); if(find)hits(); drawShelf();
  if(list||find){const a=await play($('sheet'),[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(24px)'}],{duration:180});$('sheet').hidden=true;a?.cancel();night();return}
  const s=slotOf(was==='book'?id:at), r=was==='book'?s.querySelector('.obj').getBoundingClientRect():penRect();
  if(was==='book'){const f=s.querySelector('.flip');f.style.transition='none';s.classList.add('open');f.offsetWidth;f.style.transition=''}
  $('sheet').hidden=true; const d=drain(r); night(); await d; s.classList.remove('open');
}

/* ---- Уақытпен сырғыту: екі саусақпен қыссаң, күндер кішірейеді ---- */
const time=$('time');
function drawTime(){
  time.innerHTML=''; let m='',g; const now=dayKey(Date.now()), bg=sq(0,0,60,80,18);
  for(const s of pages.children){
    const k=s.dataset.k, mm=k.slice(0,7); if(mm!==m){m=mm;const h=mk('h2'),[y,n]=mm.split('-').map(Number);h.textContent=MON[n-1][0].toUpperCase()+MON[n-1].slice(1)+(y!==new Date().getFullYear()?' '+y:'');g=mk('div','grid');time.append(h,g)}
    const b=mk('button','mini'+(k===now?' now':'')); b.dataset.k=k; b.setAttribute('aria-label',dayName(k)); b.innerHTML=`<svg class="bg" viewBox="0 0 60 80" preserveAspectRatio="none"><path d="${bg}"/></svg><b>${+k.slice(8)}</b><span></span>`;
    b.lastChild.textContent=[...s.querySelectorAll('.piece')].map(e=>D.get(e.dataset.id)).filter(Boolean).map(gist).join(' ').slice(0,220); g.append(b);
  }
}
const mini=k=>[...time.querySelectorAll('.mini')].find(b=>b.dataset.k===k);
const toCell=k=>{const b=mini(k),r=b.getBoundingClientRect(),o=pages.getBoundingClientRect();return`translate(${r.left}px,${r.top-104}px) scale(${r.width/innerWidth},${r.height/Math.max(1,innerHeight-104)})`};
async function openTime(from){
  if(mode!=='book'||!time.hidden)return; document.activeElement?.blur(); hushAudio(); drawTime(); time.hidden=false; night();
  $('date').textContent=D.get(cur)?.name||'Атсыз'; mini(hereK)?.scrollIntoView({block:'center'});
  play(time,[{opacity:0,transform:'scale(1.25)'},{opacity:1,transform:'none'}],{duration:360,easing:'cubic-bezier(.3,0,.1,1)'}).then(a=>a?.cancel());
  const a=await play(pages,[{transform:from||'none',opacity:1},{opacity:1,offset:.5},{transform:toCell(hereK),opacity:0}],{duration:360,easing:'cubic-bezier(.3,0,.1,1)'});
  if(!time.hidden)pages.style.visibility='hidden'; a?.cancel(); pages.style.transform='';
}
async function closeTime(k){
  const s=[...pages.children].find(x=>x.dataset.k===k)||pages.lastChild; pages.style.visibility=''; pages.scrollLeft=s.offsetLeft; s.scrollTop=0; head();
  const t=toCell(s.dataset.k);
  play(time,[{opacity:1},{opacity:0,transform:'scale(1.25)'}],{duration:300}).then(a=>{time.hidden=true;a?.cancel();night()});
  const a=await play(pages,[{transform:t,opacity:0},{opacity:1,offset:.4},{transform:'none',opacity:1}],{duration:340,easing:'cubic-bezier(.3,0,.1,1)'}); a?.cancel(); if(calm)time.hidden=true; night();
}
time.addEventListener('click',e=>{const b=e.target.closest('.mini');if(b)closeTime(b.dataset.k)});
$('date').onclick=()=>{if(mode==='book')time.hidden?openTime():closeTime(hereK)};
let pin; const gap=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
const sheet=$('sheet'); let pull;
sheet.addEventListener('touchstart',e=>{
  if(e.touches.length===2){pull=null;pin={d:gap(e),x:(e.touches[0].clientX+e.touches[1].clientX)/2,y:(e.touches[0].clientY+e.touches[1].clientY)/2-104,k:1}}
  else{const p=e.target.closest('.page');pull=p&&p.scrollTop<=0?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null}
},{passive:true});
const squeeze=()=>`translate(${pin.x*(1-pin.k)}px,${pin.y*(1-pin.k)}px) scale(${pin.k})`;
sheet.addEventListener('touchmove',e=>{
  if(!pin||e.touches.length<2)return; e.preventDefault(); pin.r=gap(e)/pin.d;
  if(mode==='book'&&time.hidden){pin.k=Math.max(.45,Math.min(1,pin.r));pages.style.transform=squeeze()}
},{passive:false});
const unpin=e=>{
  if(pin){const p=pin; if(mode==='book'){if(time.hidden){if(p.k<.8)openTime(squeeze());else if(p.k<1){play(pages,[{transform:squeeze()},{transform:'none'}],{duration:180}).then(a=>a?.cancel());pages.style.transform=''}}else if(p.r>1.2)closeTime(document.elementFromPoint(p.x,p.y+104)?.closest?.('.mini')?.dataset.k||hereK)}pin=null;return}
  if(pull&&e.changedTouches.length){const t=e.changedTouches[0];if(t.clientY-pull.y>130&&Math.abs(t.clientX-pull.x)<60)closeSheet()}pull=null;
};
sheet.addEventListener('touchend',unpin); sheet.addEventListener('touchcancel',()=>{if(pin){pages.style.transform='';pin=null}pull=null});

/* ---- Черновик ---- */
function rowEl(p,sub){const b=mk('button','row'),t=mk('b'),s=mk('span');t.textContent=gist(p).replace(/\s+/g,' ').slice(0,160);s.textContent=sub;b.append(t,s);return b}
const voiceNote=p=>p.v?.length?'дауыс '+mmss(p.v.reduce((a,v)=>a+v.sec,0)):'';
function drawList(){
  const r=$('rows'); r.innerHTML='';
  for(const[id,p]of drafts().reverse()){const d=new Date(p.c),b=rowEl(p,[dayName(dayKey(p.c))+', '+two(d.getHours())+':'+two(d.getMinutes()),voiceNote(p)].filter(Boolean).join(', '));b.dataset.id=id;r.append(b)}
  if(!r.children.length){const p=mk('p','empty');p.textContent='Черновик бос';r.append(p)}
}
async function openList(){drawList();$('list').hidden=false;night();play($('list'),[{opacity:0},{opacity:1}],{duration:220}).then(a=>a?.cancel())}
function closeList(){$('list').hidden=true;drawShelf();night()}
$('rows').addEventListener('click',e=>{const b=e.target.closest('.row');if(b&&!b.moved)openDraft(b.dataset.id)});
function dropDraft(id){const p=D.get(id);save(id,null);const back=()=>{save(id,p);if(!$('list').hidden)drawList();drawShelf()};say('Өшірілді',back,()=>wipe(p))}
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
$('kill').onclick=()=>{const id=cur;const p=D.get(id);closeSheet().then(()=>{});D.has(id)||save(id,p);dropDraft(id);if(!$('list').hidden)drawList();drawShelf()};
$('toBook').onclick=()=>choose(cur);
function choose(id){
  const d=$('pick').lastElementChild; d.innerHTML=''; flush(); hushAudio();
  for(const[n,b]of books()){const e=mk('button');e.innerHTML=`<span class="obj">${bookObj(b.cover)}</span><span></span>`;e.lastChild.textContent=b.name||'Атсыз';
    e.onclick=async()=>{save(id,{...D.get(id),nb:n});buzz(12);e.classList.add('open');await wait(calm?0:380);e.classList.remove('open');await wait(calm?0:380);$('pick').hidden=true;
      if(mode==='draft'){mode='';cur=null;$('sheet').hidden=true}at=n;if(!$('list').hidden)drawList();drawShelf();night();say('«'+(b.name||'Атсыз')+'» ішінде',()=>{const{nb,...p}=D.get(id);save(id,p);if(!$('list').hidden)drawList();drawShelf()})};d.append(e)}
  if(!d.children.length){const p=mk('span');p.textContent='Әуелі дәптер аш';d.append(p)}
  $('pick').hidden=false; night();
}
$('pick').addEventListener('click',e=>{if(!e.target.closest('button')){$('pick').hidden=true;night()}});

/* ---- Іздеу ---- */
const low=s=>s.toLocaleLowerCase('kk');
function hits(){
  const raw=$('q').value.trim(),q=low(raw),h=$('hits');h.innerHTML='';if(!q)return;
  const r=all(v=>!v.k&&low([v.t||'',...(v.v||[]).map(x=>x.name||'')].join('\n')).includes(q)).reverse();
  for(const[id,p]of r.slice(0,100)){
    const i=low(p.t||'').indexOf(q), shown=i>=0?{t:(i>24?'…':'')+p.t.slice(i>24?i-18:0)}:{v:p.v.filter(v=>low(v.name||'').includes(q))};
    const b=rowEl(shown,[p.nb?D.get(p.nb)?.name||'Атсыз':'Черновик',dayName(dayKey(p.c)),voiceNote(p)].filter(Boolean).join(', '));
    b.onclick=()=>{document.activeElement.blur();if(p.nb){cur=p.nb;mode='book';at=p.nb;show();fill(id);$('sheet').style.opacity=''}else openDraft(id)};h.append(b);
  }
  if(!r.length){const p=mk('p','empty');p.textContent='«'+raw+'» табылмады';h.append(p)}
}
$('seek').onclick=()=>{$('find').hidden=false;$('q').value='';hits();$('q').focus();night();play($('find'),[{opacity:0},{opacity:1}],{duration:200}).then(a=>a?.cancel())};
$('q').addEventListener('input',hits); $('q').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
const closeFind=()=>{$('find').hidden=true;document.activeElement?.blur();drawShelf();night()};
document.querySelectorAll('.x').forEach(b=>b.onclick=()=>back());
/* артқа: телефонның өз батырмасы да осыны шақырады */
function back(){
  if(rec){stopRec(false);return true} if(!$('pick').hidden){$('pick').hidden=true;night();return true}
  if(mode){closeSheet();return true} if(!$('find').hidden){closeFind();return true} if(!$('list').hidden){closeList();return true}
  if(shelf.querySelector('.edit')){document.activeElement.blur();return true} return false;
}
window.goBack=back; addEventListener('keydown',e=>{if(e.key==='Escape')back()});

/* ---- Тыңдау ---- */
const au=new Audio(); let on=null, url, raf;
async function wipe(p){for(const v of p?.v||[])tx('a','readwrite',s=>{s.delete(v.id)}).catch(()=>{})}
function paint(){if(!on)return;const r=[...on.el.querySelectorAll('rect')],k=au.currentTime/on.v.sec*r.length;r.forEach((x,i)=>x.classList.toggle('on',i<=k));on.el.querySelector('.ln').textContent=mmss(au.currentTime);raf=setTimeout(paint,80)}
function hushAudio(){clearTimeout(raf);au.pause();if(!on)return;on.el.querySelector('.pl path').setAttribute('d',I.play);on.el.querySelectorAll('rect').forEach(x=>x.classList.remove('on'));on.el.querySelector('.ln').textContent=mmss(on.v.sec);on=null}
const voiceOf=el=>{const id=el.closest('.piece').dataset.id;return[id,D.get(id)?.v.find(v=>v.id===el.dataset.v)]};
async function listen(el){
  if(on?.el===el)return hushAudio(); hushAudio(); const[,v]=voiceOf(el); if(!v)return;
  const b=await tx('a','readonly',s=>s.get(v.id)); if(!b)return say('Дауыс табылмады');
  if(url)URL.revokeObjectURL(url); url=URL.createObjectURL(b); au.src=url; on={el,v}; el.querySelector('.pl path').setAttribute('d',I.stop);
  try{await au.play();paint()}catch{hushAudio();say('Ойнату болмады')}
}
au.addEventListener('ended',()=>{if(!on)return;const[,v]=voiceOf(on.el);if(v?.loop){au.currentTime=0;au.play()}else hushAudio()});
/* түймені басқанда пернетақта жабылмасын: ән сөзін тыңдап отырып жазуға */
pages.addEventListener('mousedown',e=>{if(e.target.closest('.pl,.lp'))e.preventDefault()});
pages.addEventListener('click',e=>{
  const el=e.target.closest('.voice'); if(!el||el.moved)return;
  if(e.target.closest('.lp')){const[id,v]=voiceOf(el),p=D.get(id);save(id,{...p,v:p.v.map(x=>x.id===v.id?{...x,loop:!x.loop}:x)});e.target.closest('.lp').classList.toggle('on',!v.loop);if(!v.loop&&on?.el!==el)listen(el)}
  else if(e.target.closest('.pl,.wv'))listen(el);
});
swipe(pages,'.voice',el=>{
  if(on?.el===el)hushAudio(); const id=el.closest('.piece').dataset.id,p=D.get(id),v=p.v.find(x=>x.id===el.dataset.v),i=p.v.indexOf(v),view=cur;
  save(id,{...p,v:p.v.filter(x=>x!==v)}); el.remove(); acts();
  say('Дауыс өшірілді',()=>{const q=D.get(id)||{...p,v:[]},n=[...(q.v||[])];n.splice(i,0,v);save(id,{...q,v:n});if(mode&&cur===view)fill(id);drawShelf()},()=>wipe({v:[v]}));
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
  if(mode){const s=mode==='book'?(tail(),blank.parentNode):pages.lastChild;pages.scrollLeft=s.offsetLeft;const a=txt(s.lastElementChild);a.focus();a.setSelectionRange(a.value.length,a.value.length)}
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
  /* ашық бетте: тұрған жазбаға қосылады, әйтпесе жаңасы ашылады */
  const f=document.activeElement?.closest?.('.piece')||(mode==='draft'?pages.querySelector('.piece'):null)||(tail(),blank), id=f.dataset.id||born(f), p=D.get(id);
  save(id,{...p,v:[...(p.v||[]),v]}); const e=voiceEl(v); f.insertBefore(e,txt(f)); txt(f).placeholder='Сөзін жаз…'; f.parentNode.scrollIntoView({inline:'center',block:'nearest'}); acts();
  play(e,[{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.2,0,.1,1)'}).then(a=>a?.cancel());
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(rec)stopRec(true);flush()}else{if(mode==='book'&&time.hidden&&!pages.contains(document.activeElement)){tail();head()}letter()}});

/* ---- Өткен күннен хат: бір жыл бұрын, болмаса бір ай бұрын дәл осы күні ---- */
function letter(){
  const now=new Date(), t=dayKey(now); if(mode||pref('letter')===t)return; const es=all(v=>!v.k&&v.t?.trim());
  const at=(y,m)=>{const d=new Date(now.getFullYear()-y,now.getMonth()-m,now.getDate());return d.getDate()===now.getDate()?dayKey(d):''};
  for(const[k,w]of[...[1,2,3,4,5].map(y=>[at(y,0),(y===1?'бір':y)+' жыл бұрын']),[at(0,1),'бір ай бұрын']]){
    const hit=k&&es.filter(([,v])=>dayKey(v.c)===k)[0]; if(!hit)continue;
    const[id,p]=hit, l=$('letter'); l.firstChild.textContent=w; l.lastChild.textContent=(p.t.trim().match(/^[^.!?\n]+[.!?]?/)||[p.t])[0]; l.hidden=false; pref('letter',t);
    l.onclick=()=>{l.hidden=true;p.nb?openBook(p.nb,id):openDraft(id,penRect())}; l.onanimationend=()=>l.hidden=true; return;
  }
}

/* ---- Іске қосу ---- */
(async()=>{
  try{
    db=await new Promise((ok,no)=>{const r=indexedDB.open('dapter',1);r.onupgradeneeded=()=>{r.result.createObjectStore('k');r.result.createObjectStore('a')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
    const[ks,vs]=await Promise.all([tx('k','readonly',s=>s.getAllKeys()),tx('k','readonly',s=>s.getAll())]); ks.forEach((k,i)=>D.set(k,vs[i]));
  }catch{say('Жады ашылмады. Қосымшаны қайта аш')}
  if(db&&!books().length&&!pref('born')){['Күнделік','Ойлар','Әндер'].forEach((n,i)=>save(newId(),{k:'b',c:Date.now()+i,name:n,cover:i}));pref('born','1')}
  for(const[id,p]of drafts())if(!full(p))save(id,null);
  drawShelf(); letter();
})();

/* ---- Сайт нұсқасы: интернетсіз ашылады, телефонның «артқа» батырмасы бір қабат жабады ---- */
navigator.serviceWorker?.register('sw.js').catch(()=>{}); navigator.storage?.persist?.().catch(()=>{});
history.replaceState('base','');history.pushState('on','');
addEventListener('popstate',()=>{if(back())history.pushState('on','');else history.back()});
