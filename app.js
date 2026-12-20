'use strict';
const $=i=>document.getElementById(i), mk=(t,c)=>{const e=document.createElement(t);if(c)e.className=c;return e}, B=document.body;
const PW=()=>(document.getElementById('pages').clientWidth||document.getElementById('sheet').clientWidth||innerWidth);
const two=n=>String(n).padStart(2,'0'), mmss=s=>Math.floor(s/60)+':'+two(Math.floor(s%60));
const dayKey=c=>{const d=new Date(c);return d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate())};
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const pref=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{}};
const buzz=n=>{try{navigator.vibrate?.(n)}catch{}};
const calm=false; /* қуат үнемдеу режимінде де беттер аударылып тұрады */

/* ---- Суперэллипс: бұрыш r, дәрежесі 4 ---- */
function sq(x,y,w,h,r,n=4,s=20){
  const m=2**(-1/n),half=[];for(let i=0;i<=s/2;i++){const d=m*i/(s/2);half.push([(1-d**n)**(1/n),d])}
  const q=[...half,...half.slice(0,-1).reverse().map(([a,b])=>[b,a])], P=[];
  for(const[c,d]of q)P.push([x+w-r+r*c,y+r-r*d]);for(const[c,d]of q)P.push([x+r-r*d,y+r-r*c]);
  for(const[c,d]of q)P.push([x+r-r*c,y+h-r+r*d]);for(const[c,d]of q)P.push([x+w-r+r*d,y+h-r+r*c]);
  return'M'+P.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z';
}


/* ---- Мұқабалар: c мата, s түбі, t жазу түсі. PAP стикер түстері ---- */
const COV=[{c:'#3b3b39',s:'#2b2b29',t:'#fff'},{c:'#5ba6c6',s:'#4690b0',t:'#0b2833'},{c:'#ea8fab',s:'#d4738f',t:'#3a0c1c'},{c:'#ecbe34',s:'#d3a31c',t:'#2e2203'},{c:'#b34a2a',s:'#963a1e',t:'#fff'},{c:'#46734a',s:'#365c3a',t:'#fff'},{c:'#cfc2ad',s:'#b9aa92',t:'#2e2618'}];
const PAP=['#ffe384','#f8c0cd','#bbdfee','#cfe6ab','#fbcda3'];
const INKS=['#17161a','#8c1c1c','rgba(23, 22, 26, 0.45)'], MARKS=['rgba(200, 255, 0, 0.65)','rgba(255, 45, 160, 0.4)','rgba(255, 138, 0, 0.5)'], MARK=MARKS[0], limed=h=>(h||'').replace(/rgba?\(255,\s*208,\s*40[^)]*\)/g,MARK);
const SH=sq(0,0,196,262,52);
/* -1: дәптердің өз суреті */
const PIC={diary:1,konspekt:1,tab:1,song:1,music:1,standup:1};
const cover=(n,kd,img)=>{const v=COV[n]||COV[0];if(n<0&&(img||PIC[kd]))return`<svg viewBox="0 0 196 262"><clipPath id="sq"><path d="${SH}"/></clipPath><g clip-path="url(#sq)"><image href="${img||`cov-${kd}.webp`}" width="196" height="262" preserveAspectRatio="xMidYMid slice"/><path d="M0 0H20V262H0z" fill="rgba(0,0,0,.26)"/></g></svg>`;return`<svg viewBox="0 0 196 262"><clipPath id="sq"><path d="${SH}"/></clipPath><path d="${SH}" fill="${v.c}"/><path clip-path="url(#sq)" d="M0 0H20V262H0z" fill="${v.s}"/></svg>`};
function bookObj(n,name,id){
  const o=mk('div','obj'); o.innerHTML=`<span class="sh"></span><span class="in"><svg viewBox="0 0 196 262"><path d="${SH}"/></svg></span><span class="flip">${cover(n,D.get(id)?.kd,D.get(id)?.img)}<textarea class="name" rows="1" maxlength="40" readonly tabindex="-1" placeholder="Атын жаз" aria-label="Дәптердің аты" autocomplete="off" spellcheck="false" enterkeyhint="done"></textarea></span>`;
  const t=o.querySelector('.name');t.value=name;t.classList.toggle('pic',n<0);t.style.color=(COV[n]||COV[0]).t;
  return o;
}
const newObj=()=>{const o=mk('div','obj');o.innerHTML=`<svg viewBox="0 0 196 262"><path d="${sq(1,1,194,260,52)}" stroke-width="1.2" stroke-dasharray="4 6"/><path d="M98 117v28M84 131h28" stroke-width="1.6" stroke-linecap="round"/></svg>`;return o};
const BIN='<svg viewBox="0 0 24 24"><path d="M4.500 7H19.500M9.500 7V5.200A1.200 1.200 0 0 1 10.700 4H13.300A1.200 1.200 0 0 1 14.500 5.200V7M6.500 7L7.300 18.600A1.500 1.500 0 0 0 8.800 20H15.200A1.500 1.500 0 0 0 16.700 18.600L17.500 7M10.200 11V16M13.800 11V16"/></svg>';
document.querySelectorAll('.bin').forEach(b=>b.innerHTML=BIN);

/* ---- Сақтау: телефонның ішінде. 'k' жазбалар, 'a' дауыстар ----
   дәптер {k:'b',c,name,cover,at}
   бет    {c,nb,pg,ttl,h,t,v:[{id,name,sec,bars}],d:[{c,w,p}],m:{t,c},e}   e әдейі қосылған бос бет, h безендірілген мәтін, t жай мәтін, d кисть, m бетбелгі
   стикер {k:'s',c,h,t,v,col,r,on,x,y}   on: жабысқан бетінің id-і, жоқ болса үстелде */
const D=new Map(); let db; const dirty=new Map(), SY=new Map(), syD=new Set(); let saveT, acc=null;
const tx=(s,m,f)=>new Promise((ok,no)=>{const t=db.transaction(s,m),r=f(t.objectStore(s));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)});
function flush(){
  clearTimeout(saveT); if(!db)return; if(syD.size){const m=[...syD];syD.clear();tx('s','readwrite',s=>{for(const id of m)SY.has(id)?s.put(SY.get(id),id):s.delete(id)}).catch(()=>m.forEach(x=>syD.add(x)))} if(!dirty.size)return; const m=[...dirty]; dirty.clear();
  tx('k','readwrite',s=>{for(const[id,v]of m)v?s.put(v,id):s.delete(id)}).catch(()=>{for(const[i,v]of m)if(!dirty.has(i))dirty.set(i,v);say('Сақталмады. Телефонда орын бар ма?')});
}
/* far: басқа құрылғыдан келген өзгеріс, оны қайта жіберудің керегі жоқ */
function save(id,v,far){v?D.set(id,v):D.delete(id);dirty.set(id,v||null);if(acc&&!far&&id!=='meta'){SY.set(id,{...SY.get(id),d:1});syD.add(id);pushSoon()}clearTimeout(saveT);saveT=setTimeout(flush,250)}
addEventListener('pagehide',flush);
const all=f=>[...D].filter(([,v])=>f(v)).sort((a,b)=>a[1].c-b[1].c);
/* жеті тұрақты дәптер: аты, түсі, өз құралдары. Өшірілмейді */
const KD={diary:['Күнделік',0,'ind cen b m mic brush font color table img cols fold'],konspekt:['Конспект',1,'ind cen b m mic brush font color table img cols fold'],tab:['Табулатура',5,'ind cen m font tab'],song:['Әндер',2,'ind cen m font chord mic'],music:['Музыка',3,'ind cen m font mic aud'],standup:['Стендап',4,'ind cen b m font fold'],draft:['Черновик',6,'ind cen b m mic brush font color table img fold']}, KI=Object.keys(KD);
const KC=k=>PIC[k]?-1:KD[k][1], kindOf=n=>D.get(n)?.kd, rank=b=>{const i=KI.indexOf(b.kd);return i<0?99:i};
const books=()=>all(v=>v.k==='b').sort((a,b)=>rank(a[1])-rank(b[1])), inBook=n=>all(v=>!v.k&&v.nb===n).sort((a,b)=>a[1].pg-b[1].pg);
const loose=()=>all(v=>v.k==='s'&&!v.on).reverse(), stuck=id=>id?all(v=>v.k==='s'&&v.on===id):[];
const RICH=/<table|class="ch"|class="al"[^>]*>[^<]|class="vs"/, has=p=>!!(p&&(p.im||p.t?.trim()||p.v?.length||p.d?.length||p.ttl?.trim()||p.e||RICH.test(p.h||'')));
const full=(p,id)=>has(p)||stuck(id).length>0;
const lastPg=n=>inBook(n).reduce((m,[i,p])=>full(p,i)?Math.max(m,p.pg):m,0);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const htm=p=>p?.h??esc(p?.t||'').replace(/\n/g,'<br>');
const gist=p=>p.ttl?.trim()||p.t?.trim()||p.v?.map(v=>v.name||'Дауыс').join(', ')||'';
/* ескі нұсқа күн бойынша сақтайтын: әр күн бір бетке айналады, ештеңе жоғалмайды */
function renew(){
  const ver=D.get('meta')?.ver||1; if(ver>=6)return;
  all(v=>/255,\s*208,\s*40/.test(v.h||'')).forEach(([id,p])=>save(id,{...p,h:limed(p.h)})); all(v=>v.ttl||/<table class="tab"/.test(v.h||'')).forEach(([id,p])=>save(id,tidy(p))); if(ver>=4)return save('meta',{k:'m',c:0,ver:6});
  /* черновиктер стикерге айналады */
  all(v=>!v.k&&!v.nb).forEach(([id,p],i)=>has(p)?save(id,{k:'s',c:p.c,t:p.t||'',h:htm(p),v:p.v||[],col:i%5,r:tilt()}):save(id,null));
  if(ver>=2)return save('meta',{k:'m',c:0,ver:6});
  for(const[id,b]of books()){
    if(b.name==='Ойлар')save(id,{...b,name:'Конспект'});
    const g=new Map(); for(const[i,p]of all(v=>!v.k&&v.nb===id)){const k=dayKey(p.c);g.has(k)?g.get(k).push([i,p]):g.set(k,[[i,p]])}
    let n=0; for(const ps of g.values()){n++;const[i,f]=ps[0];save(i,{...f,pg:n,t:ps.map(x=>x[1].t?.trim()).filter(Boolean).join('\n\n'),v:ps.flatMap(x=>x[1].v||[])});ps.slice(1).forEach(([j])=>save(j,null))}
  }
  if(!books().length)['Күнделік','Конспект','Әндер'].forEach((n,i)=>save(newId(),{k:'b',c:Date.now()+i,name:n,cover:i}));
  save('meta',{k:'m',c:0,ver:6});
}

function kinds(){for(const k of KI){const B=books();if(B.some(b=>b[1].kd===k))continue;const b=B.find(b=>!b[1].kd&&b[1].name?.trim()===KD[k][0]);b?save(b[0],{...b[1],kd:k,cover:KC(k)}):save(newId(),{k:'b',c:Date.now(),name:KD[k][0],cover:KC(k),kd:k})}
  if((D.get('meta')?.ver||0)<7){for(const[id,b]of books())if(PIC[b.kd]&&b.cover>=0)save(id,{...b,cover:-1});save('meta',{k:'m',c:0,ver:7})}
  if(D.get('meta').ver<8){all(v=>/<table class="tab"/.test(v.h||'')).forEach(([id,p])=>save(id,{...p,h:scrubText(untab(p.h))}));save('meta',{k:'m',c:0,ver:8})}
  if(D.get('meta').ver<9){for(const[id,p]of all(v=>!v.k&&v.d?.length))save(id,{...p,...lower(p)});for(const[id,p]of all(v=>v.k==='s'&&v.on))save(id,{...p,y:+(p.y+TH()).toFixed(3)});save('meta',{k:'m',c:0,ver:9})}
  /* бетбелгі алынды: аты болса, беттің атына көшеді */
  if(D.get('meta').ver<10){for(const[id,p]of all(v=>!v.k&&v.m)){const{m,...q}=p;save(id,{...q,ttl:q.ttl?.trim()?q.ttl:m.t||''})}save('meta',{k:'m',c:0,ver:10})}
  if(D.get('meta').ver<11){for(const[id,p]of all(v=>!v.k&&kindOf(v.nb)==='song'&&/class="hd"/.test(v.h||''))){const z=({z,...o})=>o;save(id,{...p,h:p.h.replace(/ class="hd"(?: data-z="\w+")?/g,''),...(p.d?{d:p.d.map(z)}:{})});for(const[i,k]of stuck(id))if(k.z)save(i,z(k))}save('meta',{k:'m',c:0,ver:11})}
  if(D.get('meta').ver<12){sink();save('meta',{k:'m',c:0,ver:12})}}
/* әннің үстіне терезе ұяшығы қосылғанда мәтін төмен түсті: сызба мен стикер де бірге түседі */
function sink(ids){const h=+(96/Math.min(innerWidth,1200)).toFixed(4);for(const[id,p]of all(v=>!v.k&&kindOf(v.nb)==='song'&&/class="al"[^>]*>[^<]/.test(v.h||''))){if(ids&&!ids.has(id))continue;if(p.d?.length)save(id,{...p,d:p.d.map(s=>({...s,p:s.p.map((v,i)=>i%2?+(v+h).toFixed(4):v)}))});for(const[i,k]of stuck(id))save(i,{...k,y:+(k.y+h).toFixed(4)})}}
/* бет аты қосылғанда мәтін төмен түсті: сызба мен стикер де бірге түседі */
const TH=()=>40/Math.min(innerWidth,1200), lower=p=>p.d?.length?{d:p.d.map(s=>({...s,p:s.p.map((v,i)=>i%2?+(v+TH()).toFixed(4):v)}))}:{};
const tilt=()=>+(Math.random()*7-3.5).toFixed(1);
/* беттің ішінде тек өзіміз білетін безендіру қалады */
function scrub(root){
  const ok={B:1,STRONG:1,I:1,EM:1,SPAN:1,FONT:1,DIV:1,P:1,BR:1,TABLE:1,TBODY:1,TR:1,TD:1}, out=n=>{
    if(n.nodeType===3)return esc(n.data).replace(/\u200b/g,''); if(n.nodeType!==1)return''; const kids=[...n.childNodes].map(out).join('');
    if(!ok[n.tagName])return /^(SCRIPT|STYLE)$/.test(n.tagName)?'':kids; if(n.tagName==='BR')return'<br>'; if(n.classList.contains('vs'))return/^\w+$/.test(n.dataset.v||'')?`<div class="vs" data-v="${n.dataset.v}"></div>`:''; if(n.classList.contains('ch'))return CRE.test(n.dataset.c||'')?`<i class="ch" data-c="${n.dataset.c}"></i>`:''; const t=n.tagName.toLowerCase(),s=n.style,st=[];
    const c=s.color||(n.tagName==='FONT'&&n.getAttribute('color'))||''; if(/^(#[\da-f]{3,8}|rgba?\([\d., ]+\))$/i.test(c))st.push('color:'+c);
    if(/^rgba?\([\d., ]+\)$/.test(s.backgroundColor)&&!/, 0\)$/.test(s.backgroundColor))st.push('background-color:'+s.backgroundColor);
    const f=/caveat/i.test(s.fontFamily)?'Caveat':/onest/i.test(s.fontFamily)?'Onest':''; if(f)st.push('font-family:'+f);
    if(/^(bold|normal|[4-7]00)$/.test(s.fontWeight))st.push('font-weight:'+s.fontWeight); if(/^(italic|normal)$/.test(s.fontStyle))st.push('font-style:'+s.fontStyle);
    if(t==='div'&&/^(24|48)px$/.test(s.paddingLeft))st.push('padding-left:'+s.paddingLeft); if(t==='div'&&s.textAlign==='center')st.push('text-align:center');
    if(t==='td'&&/^\d{1,2}(\.\d+)?%$/.test(s.width))st.push('width:'+s.width);
    const k=t==='font'?'span':t==='p'?'div':t, x=t==='table'&&n.classList.contains('tab')?' class="tab"':t==='div'&&n.classList.contains('hd')?' class="hd"'+(/^\w{1,12}$/.test(n.dataset.z||'')?` data-z="${n.dataset.z}"`:''):t==='div'&&n.classList.contains('al')?' class="al"':t==='div'&&n.classList.contains('cb')?' class="cb"':t==='td'&&n.classList.contains('bar')?' class="bar"':''; if(k==='span'&&!st.length)return kids; return`<${k}${x}${st.length?` style="${st.join(';')}"`:''}>${kids}</${k}>`};
  return[...root.childNodes].map(out).join('');
}
const scrubText=h=>scrub(new DOMParser().parseFromString('<body>'+h,'text/html').body);

/* бұрынғы нұсқадан: бет атауы бірінші жолға, табтың аккорды мен сөзі жеке жолға шығады */
function untab(h){
  if(!/class="?tab/.test(h))return h; const b=new DOMParser().parseFromString('<body>'+h,'text/html').body;
  for(const t of b.querySelectorAll('table.tab'))[...t.rows].forEach((r,i,R)=>{if(r.cells.length>=8)return;const x=[...r.cells].map(c=>c.textContent.trim()).filter(Boolean).join('   ');if(x){const d=b.ownerDocument.createElement('div');d.textContent=x;i?t.after(d):t.before(d)}r.remove()});
  /* ескі 16 бағандық таб екі 8 бағандыққа бөлінеді */
  for(const t of b.querySelectorAll('table.tab')){const R=[...t.rows];if(R[0]?.cells.length!==16)continue;const v=R.map(r=>[...r.cells].map(c=>c.textContent.trim())),half=a=>'<table class="tab"><tbody>'+v.map(r=>'<tr>'+r.slice(a,a+8).map(x=>`<td>${esc(x)||'<br>'}</td>`).join('')+'</tr>').join('')+'</tbody></table>';t.outerHTML=half(0)+(v.some(r=>r.slice(8).some(Boolean))?half(8):'')}
  return b.innerHTML;
}
const tidy=p=>({...p,h:scrubText(untab(htm(p)))});

let undo,late,toastT;
function say(t,u,l){const f=late;late=null;f?.();const b=$('toast');b.firstElementChild.textContent=t;b.firstElementChild.hidden=!t;b.lastElementChild.hidden=!u;undo=u;late=l;b.hidden=false;look();clearTimeout(toastT);toastT=setTimeout(hush,5000)}
function hush(){clearTimeout(toastT);$('toast').hidden=true;const f=late;late=null;f?.();look()}
$('toast').lastElementChild.onclick=()=>{late=null;const u=undo;hush();u?.()};

/* ---- Экран күйі ---- */
let mode='', cur=null, leaf=null, nt=null, br=null, car=null, pd=null, /* cd: аккорд пернесі */ barMode='text'; /* pd: таб пернесі, nt: ашық стикер, br: кисть, car: қолдағы зат */
const open=i=>!$(i).hidden, focusEd=()=>{const a=document.activeElement;return a?.classList?.contains('ed')?a:null};
function look(){
  const ed=focusEd(), a=document.activeElement, t=open('toast'), bar=!!(ed||br)&&!rec;
  B.classList.toggle('nopen',!!(car||br||pd||cd||a?.matches?.('textarea,.ed')||open('find')&&!mode||open('over')||open('cp')||open('toc')||open('show')||shelf.querySelector('.edit')));
  $('bar').hidden=!bar;pages.classList.toggle('typing',!$('bar').hidden); B.classList.toggle('barred',bar); if(bar)drawBar(); else{barMode='text';barMore=false;barKey=''} B.classList.toggle('tall',bar&&$('bar').classList.contains('more'));
  B.classList.toggle('padded',!!(pd||cd)); B.classList.toggle('chords',!!cd); $('chp').hidden=!cd; $('pad').hidden=!pd; B.classList.toggle('inbook',!!mode);
  $('foot').hidden=!!(t||br||car||pd||cd||a?.matches?.('#sheet textarea,#sheet .ed')); $('more').hidden=!(mode&&leaf&&+leaf.dataset.pg===lastPg(cur));
  $('cws').hidden=open('over')||open('toc')||open('show'); $('ntx').hidden=!(mode&&nt?.id&&D.get(nt.id)?.on)||!!(ed||br); $('zones').hidden=!car; B.classList.toggle('carrying',!!car); $('zoff').hidden=!(car?.st&&mode)||!!D.get(car.st)?.im; $('nbin').hidden=!!(ed||br); $('ncol').hidden=!!br;
}
document.addEventListener('focusin',look); document.addEventListener('focusout',()=>setTimeout(look,30));

/* ---- Ақ бет дәптерден не қаламнан өседі ---- */
const ink=$('ink');
async function play(el,fr,o){if(calm||document.hidden)return;const a=el.animate(fr,{fill:'both',...o});await Promise.race([a.finished.catch(()=>{}),wait(o.duration+(o.delay||0)+120)]);return a}
const spot=(r,d=0)=>`translate(${r.left}px,${r.top}px) scale(${r.width/ink.offsetWidth},${r.height/ink.offsetHeight}) rotate(${d}deg)`;
const wide=()=>`translate(${-innerWidth*.14}px,${-innerHeight*.14}px) scale(1.28) rotate(0deg)`;
const penRect=()=>{const r=$('pen').getBoundingClientRect();return{left:r.left+22,top:r.top+19,width:12,height:18,d:14}};
async function pour(r){ink.hidden=false;const a=await play(ink,[{transform:spot(r,r.d)},{transform:wide()}],{duration:460,easing:'cubic-bezier(.5,0,.1,1)'});$('sheet').style.opacity='';setTimeout(()=>{ink.hidden=true;a?.cancel()},260)}
async function drain(r){ink.hidden=false;const a=await play(ink,[{transform:wide()},{transform:spot(r,r.d)}],{duration:400,easing:'cubic-bezier(.5,0,.2,1)'});ink.hidden=true;a?.cancel()}

/* ---- Сөре ---- */
const home=$('home'), shelf=$('shelf'), tray=$('tray');
function drawShelf(){
  if(shelf.querySelector('.edit'))return; shelf.innerHTML='';
  for(const[id,v]of[...books(),['new']]){
    const s=mk('div','slot'+(id==='new'?' new':'')); s.dataset.id=id; const o=id==='new'?newObj():bookObj(v.cover,v.name,id); o.setAttribute('role','button'); o.tabIndex=0; o.setAttribute('aria-label',id==='new'?'Жаңа дәптер':(v.name||'Атсыз')+' дәптерін ашу'); s.append(o);
    if(id!=='new'){const t=mk('div','tools');t.innerHTML=(v.kd?'':`<button class="ic bin" aria-label="Дәптерді өшіру">${BIN}</button>`)+(PIC[v.kd]||v.img?`<i data-i="-1" class="${v.cover<0?'on':''}"><svg viewBox="0 0 24 24"><clipPath id="sw-${v.kd||id}"><path d="${sq(0,0,24,24,12)}"/></clipPath><image clip-path="url(#sw-${v.kd||id})" href="${v.img||`cov-${v.kd}.webp`}" width="24" height="24" preserveAspectRatio="xMidYMid slice"/></svg></i>`:'')+(v.kd?'':'<button class="ic pic" aria-label="Мұқабаға сурет қою"><svg viewBox="0 0 24 24"><rect x="4" y="4.500" width="16" height="15" rx="4"/><circle cx="9" cy="9.500" r="1.500"/><path d="M4.500 17l5-4.500 3.500 3 2.500-2 4 3.500"/></svg></button>')+COV.map((c,i)=>`<i data-i="${i}" class="${i===v.cover?'on':''}"><svg viewBox="0 0 24 24"><path d="${sq(0,0,24,24,12)}" fill="${c.c}"/></svg></i>`).join('')+'<button class="ic ok" aria-label="Болды"><svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></button>';s.append(t)}
    shelf.append(s);
  }
  drawTray();
}
function drawTray(){tray.innerHTML='';const L=loose();for(const[id,s]of L)tray.append(stEl(id,s));home.classList.toggle('bare',!L.length)}
const slotOf=id=>[...shelf.children].find(s=>s.dataset.id===id)||shelf.firstChild;
/* алты дәптер бір экранға сыяды. Пернетақта ашылғанда өлшем өзгермейді */
let HW=0,HH=0; function size(){if(innerWidth!==HW||innerHeight>HH){HW=innerWidth;HH=innerHeight;document.documentElement.style.setProperty('--H',HH+'px')}} size(); addEventListener('resize',size);
/* түртсе ашылады, ұзақ басса аты, түсі, өшіру шығады */
let press, held1=false;
shelf.addEventListener('pointerdown',e=>{
  if(e.target.closest('.tools')){e.preventDefault();const i=e.target.closest('i');if(i)dye(i);return}
  const s=e.target.closest('.slot'); held1=false; clearTimeout(press);
  if(s&&s.querySelector('.tools')&&!s.classList.contains('edit'))press=setTimeout(()=>{held2=true;buzz(15);openToc(s.dataset.id)},430);
});
for(const n of['pointerup','pointercancel'])shelf.addEventListener(n,()=>clearTimeout(press));
home.addEventListener('contextmenu',e=>e.preventDefault());
shelf.addEventListener('mousedown',e=>{if(e.target.closest('.tools'))e.preventDefault()});
function edit(s){s.classList.add('edit');s.querySelector('.name').readOnly=false;shelf.classList.add('editing');look()}
function unedit(){const s=shelf.querySelector('.edit');if(!s)return;s.classList.remove('edit');shelf.classList.remove('editing');const n=s.querySelector('.name');n.readOnly=true;n.blur();flush();look()}
function dye(i){const s=i.closest('.slot'),id=s.dataset.id,n=+i.dataset.i;save(id,{...D.get(id),cover:n});const f=s.querySelector('.flip');f.querySelector('svg').outerHTML=cover(n,D.get(id).kd,D.get(id).img);s.querySelector('.name').style.color=(COV[n]||COV[0]).t;s.querySelector('.name').classList.toggle('pic',n<0);s.querySelectorAll('i').forEach(x=>x.classList.toggle('on',x===i))}
shelf.addEventListener('input',e=>{e.target.value=e.target.value.replace(/\n/g,' ');const id=e.target.closest('.slot').dataset.id;save(id,{...D.get(id),name:e.target.value})});
shelf.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.target.matches('.obj')?e.target.click():unedit()}});
$('home').addEventListener('click',e=>{
  const s=e.target.closest('#shelf .slot'), ed=shelf.querySelector('.edit');
  if(held1){held1=false;return}
  if(e.target.closest('.tools .bin'))return killBook(s); if(e.target.closest('.tools .ok'))return unedit(); if(e.target.closest('.tools .pic'))return $('cimg').click();
  if(ed){if(s!==ed)unedit();return}
  const st=e.target.closest('.st'); if(st)return openNote(st.dataset.s,st);
  if(!s||!e.target.closest('.obj'))return;
  enter(s.dataset.id);
});
$('cimg').onchange=async e=>{const f=e.target.files[0],s=shelf.querySelector('.edit');e.target.value='';if(!f||!s)return;const id=s.dataset.id;
  try{const b=await createImageBitmap(f),c=mk('canvas'),k=Math.max(440/b.width,588/b.height);c.width=440;c.height=588;c.getContext('2d').drawImage(b,(440-b.width*k)/2,(588-b.height*k)/2,b.width*k,b.height*k);let u=c.toDataURL('image/webp',.82);if(!u.startsWith('data:image/webp'))u=c.toDataURL('image/jpeg',.85);save(id,{...D.get(id),img:u,cover:-1});unedit();drawShelf();edit(slotOf(id))}catch{say('Сурет ашылмады')}};
function enter(id){if(id==='new'){const n=newId();save(n,{k:'b',c:Date.now(),name:'',cover:books().length%COV.length});drawShelf();const s=slotOf(n);edit(s);s.scrollIntoView({block:'nearest'});s.querySelector('.name').focus({preventScroll:true})}else openBook(id)}
const ofBook=id=>{const ps=inBook(id);return[...ps,...ps.flatMap(([i])=>stuck(i))]};
async function killBook(s){
  if(kindOf(s.dataset.id))return;
  const id=s.dataset.id,b=D.get(id),es=ofBook(id); unedit();
  await play(s,[{transform:'none',opacity:1},{transform:'translateY(60px) scale(.7) rotate(-6deg)',opacity:0}],{duration:260,easing:'ease-in'});
  save(id,null); es.forEach(([k])=>save(k,null)); drawShelf();
  say('',()=>{save(id,b);es.forEach(([k,v])=>save(k,v));drawShelf()},()=>es.forEach(([,v])=>wipe(v)));
}

const gap=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);

/* ---- Стикер ---- */
const I={play:'M8 5.2v13.6L19 12z',stop:'M7 5h3.6v14H7zM13.4 5H17v14h-3.6z'};
/* ең төмендегі сурет не стикердің астында да бос орын қалады */
function putSt(l,id,W){let low2=0;const b=l.querySelector('.body');for(const[i,s]of stuck(id)){if(s.z)continue;const e=stEl(i,s);e.style.left=s.x*W+'px';e.style.top=s.y*W+'px';e.style.setProperty('--s',((s.w||.38)*W).toFixed(1)+'px');e.append(mk('span','rz'));b.append(e);low2=Math.max(low2,(s.y+(s.w||.38)*(s.ar||1))*W)}b.style.minHeight=low2?`max(100%,${Math.round(low2+110)}px)`:''}
/* ---- Сурет: бетке стикер сияқты жапсырылады. im: файлдың нөмірі («a» қоймасында), ar: биіктігінің еніне қатынасы ---- */
const blobs=p=>[...(p?.v||[]),...(p?.im?[{id:p.im}]:[])], picU=new Map();
function picSrc(id){let p=picU.get(id);if(!p){p=tx('a','readonly',s=>s.get(id)).then(b=>b||(acc?needVoice(id):null)).then(b=>{if(b)return URL.createObjectURL(b);picU.delete(id);return''}).catch(()=>{picU.delete(id);return''});picU.set(id,p)}return p}
const picFill=id=>picSrc(id).then(u=>{if(u)document.querySelectorAll(`[data-im="${id}"]`).forEach(e=>e.setAttribute(e.nodeName==='IMG'?'src':'href',u))});
let picAt=null;
function pickPic(ed){
  commit(); const l=ed.closest('.leaf'),s=getSelection(),top=l.querySelector('.body').getBoundingClientRect().top; let q=s.rangeCount&&ed.contains(s.anchorNode)?s.getRangeAt(0).getClientRects()[0]:null; if(!q?.height){const L=lineOf(s.anchorNode);q=(L?.nodeType===1?L:ed).getBoundingClientRect();if(L===null||L?.nodeType!==1)q={bottom:q.top+24}}
  /* астында мәтін не сурет тұрса, соларды жаппай, бәрінің астына түседі. Бет тым ұзын болса, жазып отырған жерінде қалады */
  let y=q.bottom-top+10; const end=Math.max(geo(ed).at(-1)?.b||0,...[...l.querySelectorAll('.body>.st')].map(e=>e.offsetTop+e.offsetHeight))+10; if(end>y&&end-l.querySelector('.scr').scrollTop<HH-100)y=end;
  picAt={l,nb:cur,y}; $('pimg').click();
}
$('pimg').onchange=async e=>{const F=[...e.target.files].slice(0,10),at=picAt;e.target.value='';picAt=null;if(!F.length||!at||mode!=='book'||cur!==at.nb)return;const pg=+at.l.dataset.pg;let y=at.y,n=0,first=null;
  for(const f of F)try{
    const b=await createImageBitmap(f),k=Math.min(1,1600/Math.max(b.width,b.height)),c=mk('canvas');c.width=Math.max(1,Math.round(b.width*k));c.height=Math.max(1,Math.round(b.height*k));c.getContext('2d').drawImage(b,0,0,c.width,c.height);
    let o=await new Promise(ok=>c.toBlob(ok,'image/webp',.84));if(o?.type!=='image/webp')o=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.86));const im=newId(),id=newId(),ar=+(c.height/c.width).toFixed(4),W=PW(),w=+Math.min((W-56)/W,.9/ar).toFixed(3); await tx('a','readwrite',s=>{s.put(o,im)});
    if(cur!==at.nb)return; const on=inBook(cur).find(([,p])=>p.pg===pg)?.[0]||(()=>{const i=newId();save(i,{c:Date.now(),nb:cur,pg,t:'',h:'',v:[]});return i})(); if(+leaf.dataset.pg===pg&&!leaf.dataset.id)leaf.dataset.id=on;
    save(id,{k:'s',c:Date.now()+n++,col:0,r:0,t:'',h:'',v:[],im,ar,on,x:+((1-w)/2).toFixed(3),y:+(y/W).toFixed(3),w}); first||=id; y+=w*W*ar+12;
  }catch{say('Сурет ашылмады')}
  flush(); if(!first||+leaf.dataset.pg!==pg)return; art(leaf);base(leaf);look(); const el=leaf.querySelector(`.st[data-s="${first}"]`); el?.scrollIntoView({block:'nearest',behavior:'smooth'});
};
function stEl(id,s){
  if(s.im){const e=mk('div','st pic');e.dataset.s=id;e.style.setProperty('--ar',s.ar||1);e.setAttribute('role','img');e.setAttribute('aria-label','Сурет');const i=mk('img');i.alt='';i.draggable=false;i.dataset.im=s.im;e.append(i);picFill(s.im);return e}
  const e=mk('div','st'); e.dataset.s=id; e.style.background=PAP[s.col%5]; e.style.transform=`rotate(${s.r||0}deg)`; e.setAttribute('role','button'); e.setAttribute('aria-label','Стикер: '+gist(s).slice(0,60));
  e.innerHTML=(s.v||[]).slice(0,3).map(v=>`<div class="vv" data-v="${esc(v.id)}"><span class="pl"><svg viewBox="0 0 24 24"><path d="${I.play}"/></svg></span><span class="ln">${esc(v.name||mmss(v.sec))}</span></div>`).join('')+`<div class="tx">${htm(s)}</div>`; if(s.d?.length){e.classList.add('dr');const g=drawEl();g.setAttribute('viewBox','0 0 100 100');strokes(g,s.d,100);e.append(g)} return e;
}
const note=$('note'), big=note.querySelector('.big');
function openNote(id,from){
  if(id&&D.get(id)?.im)return openPic(id,from);
  hushAudio(); const s=id?D.get(id):{col:all(v=>v.k==='s').length%5,r:tilt(),v:[],h:'',t:''}; if(!s)return; unedit();
  nt={id:id||null,col:s.col,r:s.r,was:s}; big.innerHTML=''; ncol(); big.style.background=PAP[s.col%5]; for(const v of s.v||[])big.append(voiceEl(v)); big.append(edEl(s,s.v?.length||s.d?.length?'':'Жаза бер…'),drawEl()); note.hidden=false; strokes(big.querySelector('.draw'),s.d,big.clientWidth); big.scrollTop=0;
  const r=from?.getBoundingClientRect?.()||from, b=big.getBoundingClientRect(); if(from?.style)from.style.visibility='hidden';
  if(!id||!s.v?.length&&!s.t&&!s.d?.length)big.querySelector('.ed').focus({preventScroll:true}); look();
  play(big,[{transform:`translate(${r.left-b.left}px,${r.top-b.top}px) scale(${r.width/b.width},${r.height/b.height}) rotate(${s.r||0}deg)`},{transform:'none'}],{duration:320,easing:'cubic-bezier(.3,0,.1,1)'}).then(a=>a?.cancel());
}
async function closeNote(){
  if(!nt)return; if(br)brush(false); commit(); document.activeElement?.blur(); hushAudio(); const{id}=nt, s=D.get(id); nt=null; if(id&&!has(s))save(id,null); flush();
  if(mode)lay(pageOf(+leaf.dataset.pg),leaf.querySelector('.scr').scrollTop);else drawShelf();
  const to=has(s)&&[...document.querySelectorAll(mode?'#pages .st':'#tray .st')].find(x=>x.dataset.s===id), b=big.getBoundingClientRect();
  if(to){to.scrollIntoView({block:'nearest',inline:'nearest'});const r=to.getBoundingClientRect();note.style.background='none';const a=await play(big,[{transform:'none'},{transform:`translate(${r.left-b.left}px,${r.top-b.top}px) scale(${r.width/b.width},${r.height/b.height}) rotate(${s.r||0}deg)`}],{duration:280,easing:'cubic-bezier(.4,0,.1,1)'});note.hidden=true;note.style.background='';a?.cancel()}
  else note.hidden=true; if(!nt)big.innerHTML=''; look(); fresh();
}
note.addEventListener('click',e=>{if(e.target===note)closeNote()});
function dropSt(id){const s=D.get(id);save(id,null);const re=()=>{mode?lay(pageOf(+leaf.dataset.pg)):drawShelf()};re();say('',()=>{save(id,s);re()},()=>wipe(s))}
const ncol=()=>{$('ncol').firstElementChild.style.background=PAP[(nt.col+1)%5]};
for(const n of['mousedown','pointerdown'])$('ncol').addEventListener(n,e=>e.preventDefault());
$('ncol').onclick=()=>{nt.col=(nt.col+1)%5;big.style.background=PAP[nt.col];if(nt.id&&D.get(nt.id))save(nt.id,{...D.get(nt.id),col:nt.col});ncol();buzz(6)};
$('nbin').onclick=()=>{if(br)brush(false);commit();const id=nt.id;nt=null;hushAudio();note.hidden=true;document.activeElement?.blur();if(id&&D.get(id))dropSt(id);look()};

/* ---- Затты қолға алу: стикер мен бет бірдей сүйреледі ---- */
function take(el,e,o){
  clearTimeout(press); const r=el.getBoundingClientRect(), w=el.offsetWidth, h=el.offsetHeight, g=el.cloneNode(true); g.classList.add('fly'); g.style.cssText+=`;left:0;top:0;width:${w}px;height:${h}px;visibility:visible`; if(el.classList.contains('st'))g.style.setProperty('--s',w+'px'); B.append(g);
  car={el,g,w,h,dx:e.clientX-r.left-(r.width-w)/2,dy:e.clientY-r.top-(r.height-h)/2,pid:e.pointerId,...o}; el.style.visibility='hidden'; try{B.setPointerCapture(e.pointerId)}catch{} buzz(12); look(); carry(e.clientX,e.clientY);
}
const zone=(i,x,y)=>{const z=$(i);if(z.hidden)return false;const r=z.getBoundingClientRect(),h=Math.hypot(x-r.left-r.width/2,y-r.top-r.height/2)<52;z.classList.toggle('hot',h);return h};
function carry(x,y){car.x=x;car.y=y;car.g.style.transform=`translate(${x-car.dx}px,${y-car.dy}px) rotate(2deg) scale(1.05)`;car.bin=zone('zbin',x,y);car.off=zone('zoff',x,y);car.move?.(x,y)}
async function land(to){const c=car;car=null;look();if(to){await play(c.g,[{transform:c.g.style.transform},{transform:`translate(${to.left+(to.width-c.w)/2}px,${to.top+(to.height-c.h)/2}px) scale(${to.width/c.w})`}],{duration:200,easing:'cubic-bezier(.3,0,.1,1)'})}c.g.remove();c.el.style.visibility=''}
addEventListener('pointermove',e=>{if(car&&e.pointerId===car.pid)carry(e.clientX,e.clientY)});
addEventListener('pointerup',e=>{if(car&&e.pointerId===car.pid)car.drop(e.clientX,e.clientY)});
addEventListener('pointercancel',e=>{if(car&&e.pointerId===car.pid)car.back()});
document.addEventListener('touchmove',e=>{if((car||br||rz||wvP||pinM)&&e.cancelable)e.preventDefault()},{passive:false});
/* үйдегі стикер: төмен тартсаң не ұзақ бассаң қолға ілінеді, дәптерге апарсаң жабысады */
let cand,candT; const overBook=(x,y)=>[...shelf.children].find(s=>{if(s.dataset.id==='new')return;const r=s.querySelector('.obj').getBoundingClientRect();return x>r.left&&x<r.right&&y>r.top&&y<r.bottom});
function homeTake(el,e){const id=el.dataset.s;let hot;take(el,e,{st:id,move(x,y){const s=car.bin?null:overBook(x,y);if(s!==hot){hot?.classList.remove('over');s?.classList.add('over');if(s)buzz(8);hot=s}},back(){hot?.classList.remove('over');land(el.getBoundingClientRect())},
  async drop(){hot?.classList.remove('over');if(car.bin){land();return dropSt(id)}if(!hot)return car.back();const to=hot.querySelector('.obj').getBoundingClientRect();await land({left:to.left+to.width*.3,top:to.top+to.height*.35,width:to.width*.45,height:to.width*.45});stick(id,hot.dataset.id)}})}
for(const box of[tray]){
  box.addEventListener('pointerdown',e=>{const el=e.target.closest('.st');if(!el||car||e.button)return;cand={el,x:e.clientX,y:e.clientY};clearTimeout(candT);candT=setTimeout(()=>{if(cand){const c=cand;cand=null;held2=true;homeTake(c.el,e)}},380)});
  box.addEventListener('pointermove',e=>{if(!cand)return;const dx=e.clientX-cand.x,dy=e.clientY-cand.y;if(dy>8&&dy>Math.abs(dx)){const c=cand;cand=null;clearTimeout(candT);held2=true;homeTake(c.el,e)}else if(Math.hypot(dx,dy)>10){if(e.pointerType==='mouse'){const c=cand;cand=null;clearTimeout(candT);held2=true;homeTake(c.el,e)}else{cand=null;clearTimeout(candT)}}});
  for(const n of['pointerup','pointercancel'])box.addEventListener(n,()=>{cand=null;clearTimeout(candT)});
}
let held2=false; document.addEventListener('click',e=>{if(held2){held2=false;e.stopPropagation();e.preventDefault()}},true); addEventListener('pointerup',()=>setTimeout(()=>held2=false,60));
function stick(id,nb){
  const b=D.get(nb),n=Math.min(b.at||1,lastPg(nb)+1); let p=inBook(nb).find(x=>x[1].pg===n)?.[0]; if(!p){p=newId();save(p,{c:Date.now(),nb,pg:n,t:'',h:'',v:[]})}
  save(id,{...D.get(id),on:p,x:.5,y:.42}); drawTray(); openBook(nb,n,true);
}

/* ---- Бет ---- */
const pages=$('pages');
const wave=b=>`<svg class="wv" viewBox="0 0 ${b.length*5-2} 36" preserveAspectRatio="none">${b.map((h,i)=>{const v=Math.max(3,h*36);return`<rect x="${i*5}" y="${(18-v/2).toFixed(1)}" width="3" height="${v.toFixed(1)}" rx="1.5"/>`}).join('')}</svg>`;



function voiceEl(v){
  const e=mk('div','voice'); e.dataset.v=v.id;
  e.innerHTML=`<textarea class="vn" rows="1" maxlength="80" placeholder="Атын жаз" aria-label="Дауыстың аты" autocomplete="off" spellcheck="false" enterkeyhint="done"></textarea><div><button class="pl" aria-label="Тыңдау"><svg viewBox="0 0 24 24"><path d="${I.play}"/></svg></button><span class="wb">${wave(v.bars)}</span><span class="ln">${mmss(v.sec)}</span><button class="ic bin" aria-label="Дауысты өшіру">${BIN}</button></div>`;
  e.firstChild.value=v.name||''; return e;
}
function edEl(p,hint){const a=mk('div','ed');a.contentEditable='true';a.spellcheck=false;a.setAttribute('autocorrect','off');a.setAttribute('role','textbox');a.setAttribute('aria-multiline','true');a.setAttribute('aria-label','Жазба');a.dataset.p=hint;const sg=kindOf(cur)==='song'&&!nt;if(sg)a.dataset.song=1;a.innerHTML=kindOf(cur)==='tab'&&!nt&&!p?.h&&!p?.t?'<div><br></div>'+tabEl().outerHTML+'<div><br></div>':nt?htm(p):songify(htm(p),sg);if(sg)pairUp(a);dress(a);bare(a);if(p?.co&&!nt)a.classList.add('co');return a}
const bare=a=>a.classList.toggle('e',!a.textContent.trim()&&!a.querySelector('table,.al,.vs')&&a.querySelectorAll('br,div').length<2);
const NS='http://www.w3.org/2000/svg';
const line=(p,W)=>{let d=`M${p[0]*W} ${p[1]*W}`;if(p.length<4)return d+'h.1';for(let i=2;i<p.length-2;i+=2)d+=`Q${p[i]*W} ${p[i+1]*W} ${(p[i]+p[i+2])/2*W} ${(p[i+1]+p[i+3])/2*W}`;return d+`L${p.at(-2)*W} ${p.at(-1)*W}`};
function strokes(svg,d,W){svg.innerHTML='';const F=(d||[]).filter(s=>s.f&&!s.z);svg.classList.toggle('fl',F.length>0);for(const s of F){const e=document.createElementNS(NS,'path');let t='';for(let i=0;i<s.p.length;i+=2)t+=(i?'L':'M')+(s.p[i]*W).toFixed(2)+' '+(s.p[i+1]*W).toFixed(2);e.setAttribute('d',t+'Z');e.setAttribute('style',`fill:${BRC[s.c-10]||BRC[0]};fill-rule:evenodd;stroke:none`);svg.append(e)}for(const s of d||[]){if(s.z||s.f)continue;const e=document.createElementNS(NS,'path');e.setAttribute('d',line(s.p,W));e.setAttribute('stroke',(s.c>=10?BRC[s.c-10]:INKS[s.c])||INKS[0]);e.setAttribute('stroke-width',(s.w*W).toFixed(2));svg.append(e)}}
const drawEl=()=>{const g=document.createElementNS(NS,'svg');g.setAttribute('class','draw');g.setAttribute('aria-hidden','true');return g};
function leafEl(id,p,pg){
  const l=mk('div','leaf'), W=PW(); if(id)l.dataset.id=id; l.dataset.pg=pg;
  l.innerHTML='<div class="scr"><div class="body"></div></div>';
  const b=l.querySelector('.body'),tt=mk('textarea','ttl');tt.rows=1;tt.maxLength=80;tt.placeholder='Беттің аты';tt.spellcheck=false;tt.autocomplete='off';tt.enterKeyHint='next';tt.setAttribute('aria-label','Беттің аты');tt.value=p?.ttl||'';b.append(tt); for(const v of p?.v||[])if(!(p.h||'').includes(`data-v="${v.id}"`))b.append(voiceEl(v)); b.append(edEl(p,has({...p,e:0,ttl:''})?'':'Жаза бер…')); const g=drawEl();strokes(g,p?.d,W);b.append(g);
  putSt(l,id,W); drawRow(l); return l;
}
const pageOf=n=>{const e=inBook(cur).find(([,p])=>p.pg===n);return leafEl(e?.[0],e?.[1],n)};
function lay(l,top){
  pages.classList.remove('turning');
  leaf=l; l.style.transform='';l.classList.remove('top');pages.replaceChildren(l);
  colFit(l.querySelector('.ed'));linkUp();top??=HM.get(l.dataset.id)?.y;drawName();if(top)l.querySelector('.scr').scrollTop=top;base(l);look();
}

/* ---- Бетті ауыстыру: үстіңгі бет саусақпен бірге сырғып кетеді, астында келесі бет дайын тұрады ---- */
let turn=null;
/* дәптердің атын түртсе, барлық бет ашылады, басып тұрса мазмұны шығады */
function drawName(){if(mode)$('bkn').textContent=D.get(cur)?.name||'Атсыз'}
$('bkn').onclick=()=>{if(mode&&!turn&&!br)openOver()};
let bkT,bkP; $('bkn').addEventListener('contextmenu',e=>e.preventDefault());
$('bkn').addEventListener('pointerdown',e=>{clearTimeout(bkT);if(e.button||!mode||turn||br||rec)return;bkP=e;bkT=setTimeout(()=>{if(!mode||turn)return;held2=true;buzz(15);closePad();closeCh();commit();document.activeElement?.blur();hushAudio();openToc(cur)},430)});
$('bkn').addEventListener('pointermove',e=>{if(bkP&&Math.hypot(e.clientX-bkP.clientX,e.clientY-bkP.clientY)>10)clearTimeout(bkT)});
for(const n of['pointerup','pointercancel'])$('bkn').addEventListener(n,()=>clearTimeout(bkT));
function begin(dir,to){
  if(turn||!mode||br)return null; const n=+leaf.dataset.pg;
  if(dir>0?n>lastPg(cur):n<=1)return null;
  closePad(); closeCh(); commit(); stash(leaf); document.activeElement?.blur(); hushAudio(); const other=pageOf(to||n+dir);
  turn={dir,other,x:0}; leaf.classList.add('top'); pages.prepend(other); const y0=HM.get(other.dataset.id)?.y; if(y0)other.querySelector('.scr').scrollTop=y0;
  pages.classList.add('turning'); return turn;
}
const slideTo=x=>{turn.x=x;leaf.style.transform=`translateX(${x.toFixed(1)}px)`};
function settle(go,ms=260){
  const t=turn; if(!t||t.end)return Promise.resolve(); t.end=true; const W=pages.clientWidth,x0=t.x,x1=go?-t.dir*W:0,T=Math.max(120,ms*Math.abs(x1-x0)/W);
  return new Promise(done=>{const st=performance.now();(function step(now){
    const k=Math.min(1,Math.max(0,(now-st)/T)); slideTo(x0+(x1-x0)*(1-(1-k)**3)); if(k<1)return requestAnimationFrame(step);
    turn=null; if(go){buzz(6);save(cur,{...D.get(cur),at:+t.other.dataset.pg});lay(t.other)}else lay(leaf); done();
  })(st)});
}
const flipTo=(dir,to)=>begin(dir,to)&&settle(true,380);
$('more').onclick=()=>flipTo(1);
let dr, col=null;
/* кесте бағанының шекарасын сүйресе, ені өзгереді */
function colGrab(e){const td=e.target.closest?.('.ed table:not(.tab) td');if(!td||e.button)return false;const q=td.getBoundingClientRect(),n=td.parentNode.cells.length;let i=td.cellIndex;if(q.right-e.clientX<11&&i<n-1);else if(e.clientX-q.left<11&&i>0)i--;else return false;const t=td.closest('table'),C=[...t.rows[0].cells];col={t,i,x:e.clientX,C,w:C.map(c=>c.getBoundingClientRect().width),id:e.pointerId};return true}
pages.addEventListener('mousedown',e=>{if(col)e.preventDefault()});
pages.addEventListener('pointerdown',e=>{
  if(!br&&!cd&&!pd&&colGrab(e))return; if(e.target.closest('.wb'))return; if(!br&&e.target.closest('.pins,.crow'))return;
  if(br)return inkDown(e); if(pd&&!strung(e)&&e.target.closest('.ed'))closePad(); const st=e.target.closest('.st'); if(st&&!e.button&&e.target.closest('.rz')){rz={st,x:e.clientX,y:e.clientY,w:st.offsetWidth,id:e.pointerId};try{pages.setPointerCapture(e.pointerId)}catch{}buzz(8);return} if(st&&!e.button){if(stP||!e.isPrimary&&grab)return;grab={st,x:e.clientX,y:e.clientY};return}
  if(!mode||turn||car||!e.isPrimary||e.button||(e.pointerType==='mouse'&&(e.target.closest('textarea,button,td,.voice')||onText(e))))return;dr={x:e.clientX,y:e.clientY,id:e.pointerId,t:e.timeStamp};
});
let grab, rz=null;
/* тінтуір: мәтіннің үстінен сүйресе белгілейді, бос жерден сүйресе бетті аударады */
function onText(e){const ed=e.target.closest('.ed');if(!ed)return false;return lineHit(ed,e)}
function lineHit(ed,e){const w=document.createTreeWalker(ed,4),g=document.createRange();let n;while(n=w.nextNode()){if(!n.data.trim())continue;g.selectNodeContents(n);for(const q of g.getClientRects())if(e.clientX>q.left-6&&e.clientX<q.right+6&&e.clientY>q.top-4&&e.clientY<q.bottom+4)return true}return false}
pages.addEventListener('pointermove',e=>{
  if(col&&e.pointerId===col.id){const d=e.clientX-col.x;if(!col.on&&Math.abs(d)<4)return;if(!col.on){col.on=true;held2=true;try{pages.setPointerCapture(col.id)}catch{}}const{w,i,C}=col,a=Math.max(44,Math.min(w[i]+w[i+1]-44,w[i]+d)),T=w.reduce((x,y)=>x+y);C.forEach((c,k)=>c.style.width=((k===i?a:k===i+1?w[i]+w[i+1]-a:w[k])/T*100).toFixed(2)+'%');return}
  if(br)return inkMove(e);
  if(rz&&e.pointerId===rz.id){const W=PW(),d=((e.clientX-rz.x)+(e.clientY-rz.y))/2;rz.now=Math.max(.2*W,Math.min((rz.st.matches('.pic')?1.1:.95)*W,rz.w+d));rz.st.style.setProperty('--s',rz.now+'px');held2=true;return}
  if(grab&&!car&&!stP&&Math.hypot(e.clientX-grab.x,e.clientY-grab.y)>7){const g=grab;grab=null;held2=true;pageTake(g.st,e);return}
  if(!dr||e.pointerId!==dr.id)return; const dx=e.clientX-dr.x,dy=e.clientY-dr.y;
  if(!dr.on){if(Math.abs(dy)>14&&Math.abs(dy)>Math.abs(dx))return dr=null;if(Math.abs(dx)<12)return;if(!begin(dx<0?1:-1))return dr=null;dr.on=true;pull=null;if(e.pointerType==='mouse'){getSelection().removeAllRanges();held2=true}try{pages.setPointerCapture(dr.id)}catch{}}
  const W=pages.clientWidth; dr.v=(dx-(dr.lx||0))/Math.max(1,e.timeStamp-dr.t);dr.lx=dx;dr.t=e.timeStamp; slideTo(turn.dir>0?Math.max(-W,Math.min(0,dx)):Math.min(W,Math.max(0,dx)));
});
const drop=ok=>{const d=dr;dr=null;if(!d?.on||!turn)return;settle(ok&&(Math.abs(turn.x)/pages.clientWidth>.33||(d.v||0)*-turn.dir>.4))};
const rzEnd=()=>{if(!rz)return;const{st,now}=rz;rz=null;if(now){const i=st.dataset.s;save(i,{...D.get(i),w:+(now/PW()).toFixed(3)})}};
const colEnd=()=>{if(!col)return;const{on,t}=col;col=null;if(on){soak(t.closest('.ed'));jot(true);commit()}};
pages.addEventListener('pointerup',e=>{colEnd();rzEnd();grab=null;br?inkUp(e):drop(true)}); pages.addEventListener('pointercancel',e=>{colEnd();rzEnd();grab=null;br?inkUp(e,true):drop(false)});
/* беттегі стикер: шетке апарсаң бет аударылады, төменде өшіру мен үстелге қайтару */
function pageTake(el,e){
  const id=el.dataset.s; let edge; const s0=D.get(id);
  take(el,e,{st:id,move(x){const d=x>innerWidth-26?1:x<26?-1:0;if(!d){clearTimeout(edge);edge=0;return}if(!edge)edge=setTimeout(async()=>{if(car){await flipTo(d);edge=0}},480)},
    back(){clearTimeout(edge);land();lay(pageOf(+leaf.dataset.pg),leaf.querySelector('.scr').scrollTop)},
    drop(x,y){clearTimeout(edge);const c=car,W=PW(),top=leaf.querySelector('.scr').scrollTop;if(c.bin){land();return dropSt(id)}
      if(c.off){const{on,x:_,y:__,...s}=s0;save(id,s);land();sweep(on)}
      else{const b=leaf.querySelector('.body').getBoundingClientRect(),to=leaf.dataset.id||born(leaf);save(id,{...s0,on:to,x:+(Math.max(s0.im?-(s0.w||.38)/2:-.12,Math.min(s0.im?1-(s0.w||.38)/2:.74,(x-c.dx-b.left)/W))).toFixed(3),y:+(Math.max(0,(y-c.dy-b.top)/W)).toFixed(3)});land();if(s0.on!==to)sweep(s0.on)}
      lay(pageOf(+leaf.dataset.pg),top)}});
}
const sweep=id=>{const p=D.get(id);if(p&&!full(p,id))save(id,null)};
/* беттің басынан төмен сүйресе жабылады */
let pull; pages.addEventListener('touchstart',e=>{const s=e.target.closest('.scr');pull=s&&s.scrollTop<=0&&e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});
pages.addEventListener('touchend',e=>{const t=e.changedTouches[0];if(pull&&!turn&&!car&&!br&&!pinP&&t.clientY-pull.y>130&&Math.abs(t.clientX-pull.x)<60)closeSheet();pull=null},{passive:true});

/* екі саусақпен қыссаң барлық бет көрінеді */
let pinP, stP=null; $('sheet').addEventListener('touchstart',e=>{
  if(e.touches.length===2&&!br&&!car&&!turn&&!rz&&!stP){const[a,b]=[...e.touches].map(t=>t.target.closest?.('.body>.st'));if(a&&a===b){grab=null;pull=null;dr=null;const m=c=>(e.touches[0][c]+e.touches[1][c])/2;stP={st:a,d:gap(e),w:a.offsetWidth,h:a.offsetHeight,l:a.offsetLeft,t:a.offsetTop,x:m('clientX'),y:m('clientY')};buzz(8);return}}
  if(e.touches.length===2&&!br&&!car&&!turn&&!stP)pinP={d:gap(e),r:1}},{passive:true});
$('sheet').addEventListener('touchmove',e=>{
  if(stP&&e.touches.length===2){if(e.cancelable)e.preventDefault();const p=stP,W=PW(),w=Math.max(.2*W,Math.min((p.st.matches('.pic')?1.1:.95)*W,p.w*gap(e)/Math.max(20,p.d))),k=w/p.w,m=c=>(e.touches[0][c]+e.touches[1][c])/2;p.now=[w,p.l+p.w*(1-k)/2+m('clientX')-p.x,Math.max(0,p.t+p.h*(1-k)/2+m('clientY')-p.y)];p.st.style.setProperty('--s',w+'px');p.st.style.left=p.now[1]+'px';p.st.style.top=p.now[2]+'px';return}
  if(pinP&&e.touches.length===2){pinP.r=gap(e)/pinP.d;if(e.cancelable)e.preventDefault()}},{passive:false});
for(const n of['touchend','touchcancel'])$('sheet').addEventListener(n,e=>{if(stP){if(e.touches.length<2&&!stP.end){const p=stP,W=PW(),i=p.st.dataset.s;p.end=true;held2=true;grab=null;if(p.now&&D.get(i))save(i,{...D.get(i),w:+(p.now[0]/W).toFixed(3),x:+Math.max(-p.now[0]/W/2,Math.min(1-p.now[0]/W/2,p.now[1]/W)).toFixed(3),y:+(p.now[2]/W).toFixed(3)})}if(!e.touches.length){stP=null;setTimeout(()=>held2=false,80)}return}if(pinP&&pinP.r<.82&&!turn)openOver();setTimeout(()=>pinP=null,50)});

/* ---- Жазу: бет алғаш жазылғанда сақталады ---- */
function born(l){const id=newId();save(id,{c:Date.now(),nb:cur,pg:+l.dataset.pg,t:'',h:'',v:[]});l.dataset.id=id;return id}
function bornNote(){const id=newId();save(id,{k:'s',c:Date.now(),col:nt.col,r:nt.r,t:'',h:'',v:[]});nt.id=id;return id}
const own=el=>{const l=el.closest('.leaf');return l?l.dataset.id:nt?.id}, make=el=>{const l=el.closest('.leaf');return l?l.dataset.id||born(l):nt.id||bornNote()};
let wet,wetT;
/* іздеу мен мазмұнға керек таза мәтін: аккорд, таб, дауыс карточкасы кірмейді */
function textOf(ed){let t='';(function w(x){for(const n of x.childNodes){if(n.nodeType===3){t+=n.data;continue}if(n.nodeType!==1||n.matches('.al,.vs,.tab'))continue;const k=n.nodeName;if(k==='BR'){t+='\n';continue}const blk=/^(DIV|TR|TABLE)$/.test(k);if(blk&&t&&!t.endsWith('\n'))t+='\n';w(n);if(k==='TD')t+=' ';if(blk&&!t.endsWith('\n'))t+='\n'}})(ed);return t.replace(/[\u200b]/g,'').replace(/\u00a0/g,' ').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim()}
function commit(){clearTimeout(wetT);const a=wet;wet=null;if(!a||!a.isConnected)return;const t=textOf(a),h=scrub(a);if(!own(a)&&!t&&!RICH.test(h))return;const id=make(a);save(id,{...D.get(id),h,t});drawRow(a.closest('.leaf'));follow(a.closest('.leaf'));loseZ(id,a)}
/* тақырыпша өшсе, ішіне жасырылған сызба мен стикер қайта көрінеді */
function loseZ(id,ed){const p=D.get(id),Q=new Set([...ed.querySelectorAll('.hd')].map(h=>h.dataset.z).filter(Boolean)),bad=s=>s.z&&!Q.has(s.z);let ch=false;if(p.d?.some(bad)){ch=true;save(id,{...p,d:p.d.map(s=>{if(!bad(s))return s;const{z,...o}=s;return o})})}for(const[i,s]of stuck(id))if(bad(s)){ch=true;const{z,...o}=s;save(i,o)}const l=ed.closest('.leaf');if(ch&&l)art(l)}
const soak=a=>{wet=a;clearTimeout(wetT);wetT=setTimeout(commit,160)};
const oneLine=a=>{if(/\n/.test(a.value))a.value=a.value.replace(/\n/g,' ')};
document.addEventListener('input',e=>{
  const a=e.target; if(a.classList.contains('ed')){pairUp(a);bare(a);soak(a);jot();return} if(!a.matches('textarea'))return; oneLine(a);
  if(a.matches('.ttl')){if(!own(a)&&!a.value.trim())return;const id=make(a);save(id,{...D.get(id),ttl:a.value})}
  else if(a.matches('.vn')){const id=own(a),p=D.get(id),vi=a.parentNode.dataset.v;save(id,{...p,v:p.v.map(v=>v.id===vi?{...v,name:a.value}:v)})}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches?.('.ttl')){e.preventDefault();const d=leaf.querySelector('.ed');d.focus({preventScroll:true});caretIn(d.querySelector('.al+div')||d);return}if(e.key==='Enter'&&e.target.matches?.('.vn,#q,.me textarea')){e.preventDefault();e.target.blur()}if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'&&focusEd()){e.preventDefault();undoEd()}});
document.addEventListener('paste',e=>{if(!e.target.closest?.('.ed'))return;e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))});
document.addEventListener('drop',e=>e.preventDefault());
pages.addEventListener('focusout',e=>{commit();const l=e.target.closest('.leaf'),id=l?.dataset.id;if(id&&!full(D.get(id),id)){save(id,null);delete l.dataset.id}flush()});

/* ---- Құралдар ---- */
const ic=d=>`<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`, btn=(a,x,l,on)=>`<button data-a="${a}" aria-label="${l}" class="${on?'on':''}${a==='tdel'?' bin':''}">${x}</button>`;
const P={fo:'M4 6l2.600 2.600L9.200 6M12.500 7.300H20M4.500 13H20M4.500 18.500H20',cen:'M4 5.500h16M7.500 10h9M4 14.500h16M7.500 19h9',ind:'M4 5.500h16M11 10h9M11 14.500h9M4 19h16M4 9.800l3 2.500-3 2.500',b:'M8 5h4.800a3.300 3.300 0 0 1 0 6.600H8zM8 11.600h5.600a3.450 3.450 0 0 1 0 6.900H8z',m:'M7 15.500 15.500 6l3.500 3.200L10.500 18.500H7zM4 21.500h16',br:'M4 17.500c3.500-9 6.500 3.500 9.500-3S17 7.500 20 8',t:'M4.500 5.500h15v13h-15zM4.500 12h15M12 5.500v13',u:'M8.500 6 5 9.500 8.500 13M5 9.500h9a5 5 0 0 1 0 10h-3',re:'M15.500 6 19 9.500 15.500 13M19 9.500h-9a5 5 0 0 0 0 10h3',ok:'M5 12.500l4.500 4.500L19 7.500',er:'M9.500 19 4.700 14.200a1.500 1.500 0 0 1 0-2.100L12 4.800a1.500 1.500 0 0 1 2.100 0l5 5a1.500 1.500 0 0 1 0 2.100L12 19zM8.300 8.500l7.200 7.200M9.500 19H19',rp:'M4 5h16v6H4zM12 14v6M9 17h6',cp:'M5 4h6v16H5zM14 12h6M17 9v6',rm:'M4 5h16v6H4zM9 17h6',cm:'M5 4h6v16H5zM14 12h6',x:'M14.500 6l-6 6 6 6'};
const inCell=()=>{const n=getSelection().anchorNode;return(n?.nodeType===1?n:n?.parentElement)?.closest?.('.ed td')||null};
const rgb=c=>(c||'').replace(/[^\d.,]/g,''), css=c=>{const d=mk('i');d.style.color=c;return d.style.color}, INKK=INKS.map(c=>rgb(css(c))), MK=MARKS.map(rgb);
let barKey='';
/* курсор не белгіленген жердің қазіргі безендірілуі */
function seen(){
  const s=getSelection(); if(!s.rangeCount)return{f:0,c:0,m:-1,b:false}; const g=s.getRangeAt(0); let n=s.isCollapsed?s.anchorNode:g.startContainer;
  if(!s.isCollapsed&&n.nodeType===3&&g.startOffset>=n.length){const w=document.createTreeWalker(g.commonAncestorContainer.nodeType===3?g.commonAncestorContainer.parentNode:g.commonAncestorContainer,4);w.currentNode=n;n=w.nextNode()||n}
  if(!s.isCollapsed&&n.nodeType===1)n=n.childNodes[g.startOffset]||n; const e=n.nodeType===1?n:n.parentElement; if(!e)return{f:0,c:0,m:-1,b:false}; const cs=getComputedStyle(e); let m=-1;
  for(let x=e;x&&!x.classList.contains('ed');x=x.parentElement){const i=MK.indexOf(rgb(x.style.backgroundColor));if(i>=0){m=i;break}}
  return{f:/caveat/i.test(cs.fontFamily.split(',')[0])?1:cs.fontStyle==='italic'?2:0,c:Math.max(0,INKK.indexOf(rgb(cs.color))),m,b:+cs.fontWeight>(e.closest('.hd')?600:500)};
}
const FN=['жай','қолжазба','италик'], CN=['қара','күрең қызыл','сұр'];
/* түймелер басылып жатқанда ауысып кетпесін: элементтің өзі қалады, іші ғана жаңарады */
/* Құралдардың орны (Мирастың сызбасы): сол шетте шеврон, оң шетте птичка, арасында алты тұрақты орын.
   Абзац: отступ, ортасы, бөлік; әріп: қалың, маркер; сосын микрофон. Астында: кесте, сурет, әріп пішіні, түс, кисть.
   Үстіңгі орны бос болса, астындағысы соған көтеріледі; бәрі бір қатарға сыйса, шеврон керек емес */
const TOP={ind:2,cen:3,fold:4,tab:4,chord:4,ins:4,b:5,m:6,mic:7}, LOW={table:2,img:3,cols:4,aud:4,font:5,color:6,brush:7};
const CELL=[{rp:2,cp:3,b:5,m:6},{rm:2,cm:3,font:5,color:6,tdel:8}];
let barMore=false;
function slots(L){
  const a={},z={},used=new Set(); for(const t of L)if(TOP[t]){a[t]=TOP[t];used.add(TOP[t])}
  let R=L.filter(t=>LOW[t]).filter(t=>used.has(LOW[t])||(a[t]=LOW[t],used.add(LOW[t]),false)); const free=[7,4,6,5,3,2].filter(n=>!used.has(n));
  if(R.length<=free.length)R.forEach((t,i)=>a[t]=free[i]);else for(const t of R)z[t]=LOW[t]; return[a,z];
}
function foldBar(h){
  const t=mk('div');t.innerHTML=h;const g=a=>t.querySelector(`[data-a="${a}"]`),out=[],put=(el,n,row=1)=>{if(el){el.style.gridArea=`${row}/${n*2-1}/${row+1}/${n*2+1}`;out.push(el)}}; let Z={};
  if(br||barMode==='ins'&&!inCell()){put(g('undo'),1);put(g('redo'),2);const L=(br?'color bw fill er':'back table tab chord').split(' ');L.forEach((a,i)=>{const el=g(a),c=9-L.length+i*2;if(el){el.style.gridArea=`1/${c}/2/${c+2}`;out.push(el)}})}
  else{let A;[A,Z]=inCell()?CELL:slots([...t.children].map(b=>b.dataset.a));const go=(M,row)=>Object.entries(M).sort((a,b)=>a[1]-b[1]).forEach(([a,n])=>put(g(a),n,row)),more=Object.keys(Z).length>0;
    if(more){const c=mk('div');c.innerHTML=btn('more',ic('M7 10l5 5 5-5'),barMore?'Құралдарды жию':'Тағы құралдар',barMore);put(c.firstChild,1)} go(A,1);put(g('ok'),8);go(Z,2);$('bar').classList.toggle('more',more&&barMore);t.replaceChildren(...out);return t}
  put(g('ok'),8);$('bar').classList.remove('more');t.replaceChildren(...out);return t;
}
function fillBar(h){const t=foldBar(h);const B2=$('bar'),a=[...B2.children],b=[...t.children];if(a.length===b.length&&a.every((x,i)=>x.dataset.a===b[i].dataset.a))a.forEach((x,i)=>{x.className=b[i].className;x.style.cssText=b[i].style.cssText;x.setAttribute('aria-label',b[i].getAttribute('aria-label'));if(x.innerHTML!==b[i].innerHTML)x.innerHTML=b[i].innerHTML});else B2.replaceChildren(...b)}
function drawBar(){
  const cell=br?null:inCell(), w=br?{}:seen(), dot=i=>`<u style="background:${INKS[i]}"></u>`; let h;
  if(br)h=btn('er',ic(P.er),'Өшіргіш',br.er)+btn('bw',`<s style="width:${[5,10,17][br.w]}px;height:${[5,10,17][br.w]}px"></s>`,'Қалыңдығы: '+BWN[br.w])+btn('color',`<u style="background:${BRC[br.c]}"></u>`,'Түс: '+BRN[br.c],!br.er)+btn('fill','<svg viewBox="0 0 24 24"'+(br.fl?` class="fon" style="--fc:${BRC[br.c]}"`:'')+'><path d="M12 4c3.200 3.800 5.500 6.700 5.500 9.700a5.500 5.500 0 0 1-11 0C6.500 10.700 8.800 7.800 12 4z"/></svg>','Пішіннің ішін бояу',br.fl);
  else if(barMode==='ins'&&!cell)h=btn('back',ic(P.x),'Артқа')+btn('table','Кесте','Кесте қосу')+btn('tab','Таб','Таб қосу')+btn('chord','Аккорд','Аккорд қою');
  else{
    const all={ind:()=>btn('ind',ic(P.ind),'Отступ',indent()),cen:()=>btn('cen',ic(P.cen),'Ортадан жазу',para()?.style.textAlign==='center'),b:()=>btn('b',ic(P.b),'Қалың',w.b),m:()=>btn('m',ic(P.m).replace('<svg','<svg'+(w.m<0?'':` style="--mk:${MARKS[w.m].replace(/[\d.]+\)$/,'1)')}"`)),'Маркер: '+['жоқ','лайм','қызғылт','қызғылт сары'][w.m+1],w.m>=0),brush:()=>btn('brush',ic(P.br),'Кисть'),font:()=>btn('font',`<span class="f${w.f}">Аа</span>`,'Әріп пішіні: '+FN[w.f]),color:()=>btn('color',dot(w.c),'Түс: '+CN[w.c]),table:()=>btn('table',ic(P.t),'Кесте қосу'),aud:()=>btn('aud','<svg viewBox="0 0 24 24"><circle cx="7.500" cy="17" r="2.600"/><circle cx="17" cy="15" r="2.600"/><path d="M10.100 17V6.500l9.500-2V15"/></svg>','Телефондағы аудионы қосу'),cols:()=>btn('cols','<svg viewBox="0 0 24 24"><path d="M4 6h6.500M4 10h6.500M4 14h6.500M4 18h6.500M13.500 6H20M13.500 10H20M13.500 14H20M13.500 18H20"/></svg>','Екі колонка',!!focusEd()?.classList.contains('co')),img:()=>btn('img','<svg viewBox="0 0 24 24"><rect x="4" y="4.500" width="16" height="15" rx="3"/><circle cx="9" cy="9.500" r="1.500"/><path d="M4.500 17l4.500-4 3 2.500 4-4 4 3.500"/></svg>','Сурет қосу'),tab:()=>btn('tab','Таб','Таб қосу'),mic:()=>btn('mic','<svg viewBox="0 0 24 24"><rect x="9" y="3.500" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v2.500"/></svg>','Дауыс жазу'),fold:()=>btn('fold',ic(P.fo),'Жиналатын бөлік',isHd(lineOf(getSelection().anchorNode))),chord:()=>btn('chord','Am','Аккорд қою'),ins:()=>btn('ins',ic(P.t),'Кесте, таб не аккорд')};
    const L=(nt?'ind cen b m brush font color':KD[kindOf(cur)]?.[2]||'ind cen b m brush font color ins img').split(' ');
    h=L.filter(x=>!cell||/^(b|m|font|color)$/.test(x)).map(x=>all[x]()).join('')+(cell?btn('rp',ic(P.rp),'Жол қосу')+btn('cp',ic(P.cp),'Баған қосу')+btn('rm',ic(P.rm),'Жолды алу')+btn('cm',ic(P.cm),'Бағанды алу')+btn('tdel',BIN,'Кестені өшіру'):'');
  }
  const can=br?.r?.length; h+=(br?btn('undo',ic(P.u),'Артқа қайтару')+btn('redo',ic(P.re),'Алға қайтару').replace('class="','class="'+(can?'':'dim ')):'')+btn('ok',ic(P.ok),'Болды'); if(h!==barKey){barKey=h;fillBar(h)}
}
function see(){
  const ed=focusEd(),s=getSelection();if(!ed||!s.rangeCount||car||turn)return;const g=s.getRangeAt(0),n=s.focusNode,x=n?.nodeType===1?n.childNodes[Math.min(s.focusOffset,n.childNodes.length-1)]||n:null;
  let c=null;if(s.isCollapsed)c=g.getClientRects()[0];if(!c&&s.isCollapsed&&x?.getBoundingClientRect)c=x.getBoundingClientRect();if(!c||!c.height)return;
  let p=ed;while(p&&p!==B&&!(p.scrollHeight>p.clientHeight+1&&/auto|scroll/.test(getComputedStyle(p).overflowY)))p=p.parentElement;if(!p||p===B)return;
  const v=p.getBoundingClientRect(),lo=Math.min(v.bottom,innerHeight-($('bar').offsetHeight||44))-18,hi=v.top+10;if(c.bottom>lo)p.scrollTop+=c.bottom-lo;else if(c.top<hi)p.scrollTop-=hi-c.top;
}
document.addEventListener('input',()=>requestAnimationFrame(see));addEventListener('resize',()=>setTimeout(see,60));
document.addEventListener('selectionchange',()=>{if(focusEd()&&!$('bar').hidden)drawBar()});
for(const n of['mousedown','pointerdown'])$('bar').addEventListener(n,e=>e.preventDefault());
$('bar').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)tool(b.dataset.a)});
const fmt=(c,v)=>{document.execCommand('styleWithCSS',false,true);document.execCommand(c,false,v)};
function tool(a){
  if(br){if(a==='ok')brush(false);else if(a==='er'){br.er=!br.er;br.fl=false;look()}else if(a==='fill'){br.fl=!br.fl;br.er=false;look()}else if(a==='undo'){const d=br.h.pop();if(d){(br.r||=[]).push(inkOf());putInk(d)}look()}else if(a==='redo'){const d=br.r?.pop();if(d){br.h.push(inkOf());putInk(d)}look()}else if(a==='bw'){br.w=(br.w+1)%3;br.er=br.fl=false;pref('bw',br.w);look()}else{if(br.er)br.er=false;else br.c=(br.c+1)%5;pref('bc',br.c);look()}return}
  if(a==='ok'){commit();if(nt)closeNote();else document.activeElement?.blur();return}
  if(a==='more'){barMore=!barMore;barKey='';drawBar();B.classList.toggle('tall',barMore);requestAnimationFrame(see);return}
  const ed=focusEd(); if(a==='brush')return brush(true); if(!ed)return; endComp();
  if(a==='chord'){barMode='text';const g=getSelection().getRangeAt(0);let L=lineOf(g.startContainer);if(!L||L.nodeType!==1||L.nodeName!=='DIV'){fmt('formatBlock','div');L=lineOf(getSelection().anchorNode)}if(L?.nodeName!=='DIV'){L=LN();ed.append(L);caretIn(L)}
    let al=isAl(L)?L:L.previousElementSibling;if(!isAl(al)){al=AL();L.before(al)}const c=g.getClientRects()[0],x=c?c.left:alX(L);return openCh(al,(isAl(L)||!c?x:sylX(x+1,c.top+c.height/2,L))-alX(al))}
  if(a==='mic')return recNow(); if(a==='img')return pickPic(ed); if(a==='aud')return pickAud(); if(a==='cols')return colOn(ed);
  const w=seen(); jot(true);
  if(a==='b')styl(ed,{b:!w.b}); else if(a==='m')styl(ed,{m:w.m>=2?-1:w.m+1});
  else if(a==='ins')barMode='ins'; else if(a==='back')barMode='text';
  else if(a==='font')styl(ed,{f:(w.f+1)%3}); else if(a==='color')styl(ed,{c:(w.c+1)%3});
  else if(a==='fold')makeHd(ed); else if(a==='ind')push(ed); else if(a==='cen')centre(ed);
  else{grid(a,ed);barMode='text'}
  bare(ed); soak(ed); jot(true); drawBar();
}
/* отступ: абзац оңға жылжиды, әр басқанда 0, 1, 2 қадам, сосын қайта 0 */
const para=()=>{const n=getSelection().anchorNode;const d=(n?.nodeType===1?n:n?.parentElement)?.closest?.('.ed div');return d||null};
const indent=()=>!!parseInt(para()?.style.paddingLeft);
const paras=ed=>{
  if(!para())fmt('formatBlock','div'); const s=getSelection(); let L=[...ed.querySelectorAll('div')].filter(d=>!d.querySelector('div')&&s.containsNode(d,true)); if(!L.length){const p=para();L=p?[p]:[]} return L.filter(d=>!isAl(d)||L.length===1).map(d=>isAl(d)?d.nextElementSibling||d:d);
};
function centre(ed){const L=paras(ed);if(!L.length)return;const on=L[0].style.textAlign!=='center';L.forEach(d=>{d.style.textAlign=on?'center':'';if(!d.getAttribute('style'))d.removeAttribute('style')})}
function push(ed){
  const L=paras(ed);if(!L.length)return;
  const n=((parseInt((para()||L[0]).style.paddingLeft)||0)+24)%72; L.forEach(d=>{d.style.paddingLeft=n?n+'px':'';if(!d.getAttribute('style'))d.removeAttribute('style')});
}
/* безендіру: белгіленген мәтінге, сөздің ортасында тұрса сол сөзге, әйтпесе енді жазылатын әріптерге.
   Телефон пернетақтасы браузердің «келесі әріп қалың» деген күйін ұмытып кетеді, сондықтан курсорға дайын орын жасаймыз */
const dressUp=(e,w)=>{const t=e.style;t.fontFamily=w.f===1?'Caveat':'';t.fontStyle=w.f===2?'italic':'';t.fontWeight=w.b?'bold':'';t.color=w.c?INKS[w.c]:'';t.backgroundColor=w.m>=0?MARKS[w.m]:''};
const WORD=/[\p{L}\p{N}]/u;
function styl(ed,ch){
  const s=getSelection(); if(!s.rangeCount)return; let word=-1;
  if(s.isCollapsed){
    const n=s.anchorNode,o=s.anchorOffset; if(n.nodeType===3&&WORD.test(n.data[o-1]||'')&&WORD.test(n.data[o]||'')){let a=o,z=o;while(a>0&&WORD.test(n.data[a-1]))a--;while(z<n.length&&WORD.test(n.data[z]))z++;word=o-a;s.setBaseAndExtent(n,a,n,z)}
    else return stylNext(ed,ch);
  }
  if('b'in ch){if(!!seen().b!==ch.b)fmt('bold')} if('m'in ch){fmt('hiliteColor',ch.m<0?'rgb(1, 2, 3)':MARKS[ch.m]);if(ch.m<0)ed.querySelectorAll('[style*="rgb(1, 2, 3)"]').forEach(e=>{e.style.backgroundColor=''})} if('c'in ch)fmt('foreColor',INKS[ch.c]);
  if('f'in ch){fmt('fontName',ch.f===1?'Caveat':'Onest');const it=(()=>{try{return document.queryCommandState('italic')}catch{return false}})();if(it!==(ch.f===2))fmt('italic')}
  if(word>=0){const g=getSelection().getRangeAt(0),t=document.createTreeWalker(ed,4);let n=g.startContainer,o=g.startOffset;if(n.nodeType!==3){t.currentNode=n.childNodes[o]||n;n=t.currentNode.nodeType===3?t.currentNode:t.nextNode();o=0}else t.currentNode=n;while(n&&o+word>n.length){word-=n.length-o;o=0;n=t.nextNode()}if(n)getSelection().collapse(n,o+word)}
}
/* терілу үстіндегі сөзді бекітеді, әйтпесе келесі әріптер соның орнына жазылып кетеді */
let composing=false; document.addEventListener('compositionstart',()=>composing=true); document.addEventListener('compositionend',()=>composing=false);
function endComp(){if(!composing)return;composing=false;const s=getSelection(),n=s.anchorNode,o=s.anchorOffset;if(n?.nodeType!==3)return;const c=n.cloneNode();n.replaceWith(c);s.collapse(c,Math.min(o,c.length))}
function stylNext(ed,ch){
  const s=getSelection(),w={...seen(),...ch}; let n=s.anchorNode,o=s.anchorOffset; const inl=x=>x&&x.nodeType===1&&/^(SPAN|B|I|EM|STRONG|FONT)$/.test(x.nodeName);
  const own=n.nodeType===3?n.parentNode:n; if(inl(own)&&!own.textContent.replace(/\u200b/g,'')){dressUp(own,w);if(!own.firstChild)own.textContent='\u200b';s.collapse(own.firstChild,own.firstChild.length);return}
  let blk=n.nodeType===1&&!inl(n)?n:n.parentNode; while(inl(blk))blk=blk.parentNode; const e=mk('span'); e.textContent='\u200b'; dressUp(e,w);
  if(n===blk){const ref=n.childNodes[o]||null;if(ref?.nodeName==='BR'&&n.childNodes.length===1)ref.replaceWith(e);else n.insertBefore(e,ref)}
  else{let top=n;while(top.parentNode!==blk)top=top.parentNode;const r=document.createRange();r.setStart(n,o);r.setEndAfter(top);const rest=r.extractContents();top.after(e);if(rest.textContent.replace(/\u200b/g,''))e.after(rest);if(!top.textContent)top.remove()}
  s.collapse(e.firstChild,1);
}
/* кесте: қай торды түртсең, сол торға жазасың */
const caretIn=(n,end)=>{const r=document.createRange();r.selectNodeContents(n);r.collapse(!end);const s=getSelection();s.removeAllRanges();s.addRange(r)}, TD=()=>{const t=mk('td');t.innerHTML='<br>';return t};
function grid(a,ed){
  if(a==='table'||a==='tab'){
    const t=a==='tab'?tabEl():mk('table');if(a==='table')t.innerHTML='<tbody>'+'<tr><td><br></td><td><br></td></tr>'.repeat(3)+'</tbody>'; let n=getSelection().anchorNode; if(!ed.contains(n))n=ed; while(n!==ed&&n.parentNode!==ed)n=n.parentNode;
    if(n===ed){if(ed.classList.contains('e'))ed.innerHTML='';ed.append(t)}else if(!n.textContent?.trim()&&n.nodeType===1){n.replaceWith(t)}else n.after(t); if(!t.nextSibling){const d=mk('div');d.innerHTML='<br>';ed.append(d)} if(a==='tab'){soak(ed);if(!t.previousSibling){const d=mk('div');d.innerHTML='<br>';t.before(d)}openPad(t.rows[0].cells[0])}else caretIn(t.querySelector('td')); return;
  }
  const td=inCell(); if(!td)return; const tr=td.parentNode,tb=tr.parentNode,t=td.closest('table'),i=td.cellIndex,rows=[...tb.rows];
  if(a==='cp'||a==='cm')[...rows[0].cells].forEach(c=>c.style.width='');if(a==='rm'&&tr===rows[0]&&rows[1])[...tr.cells].forEach((c,k)=>{if(rows[1].cells[k])rows[1].cells[k].style.width=c.style.width});
  if(a==='rp'){const r=mk('tr');for(let k=0;k<tr.cells.length;k++)r.append(TD());tr.after(r);caretIn(r.cells[0])}
  else if(a==='cp'){if(tr.cells.length<5){rows.forEach(r=>r.cells[i].after(TD()));caretIn(tr.cells[i+1])}}
  else{const to=a==='rm'?rows[rows.indexOf(tr)-1]||rows[1]:tr.cells[i-1]||tr.cells[1];if(a==='tdel'||!to){const d=mk('div');d.innerHTML='<br>';t.replaceWith(d);caretIn(d)}else{if(a==='rm')tr.remove();else rows.forEach(r=>r.cells[i]?.remove());caretIn(a==='rm'?to.cells[Math.min(i,to.cells.length-1)]:to)}}
}
/* ---- Таб: 6 сызық. Сызықты түртсең, сан пернесі шығады ---- */
const COL=8;
function tabEl(){const t=mk('table','tab');t.innerHTML='<tbody>'+('<tr>'+'<td><br></td>'.repeat(COL)+'</tr>').repeat(6)+'</tbody>';return dress(t)}
function dress(el){for(const t of el.matches('table')?[el]:el.querySelectorAll('table.tab'))for(const r of t.rows)if(r.cells.length===COL)for(const c of r.cells){c.contentEditable='false';if(c.textContent.trim().length>1)c.classList.add('two')}el.querySelectorAll('.vs').forEach(c=>{c.contentEditable='false';const v=voiceBy(c.dataset.v);v?c.replaceChildren(voiceEl(v)):c.remove()});if(!el.matches('table'))refold(el);return el}
const voiceBy=id=>{for(const p of D.values())if(p.v)for(const v of p.v)if(v.id===id)return v}, vsEl=v=>{const d=mk('div','vs');d.dataset.v=v.id;d.contentEditable='false';d.append(voiceEl(v));return d};
const strung=e=>{const c=e.target.closest?.('#pages .tab td');return c&&c.parentNode.cells.length===COL?c:null};
pages.addEventListener('mousedown',e=>{if(strung(e))e.preventDefault()});
pages.addEventListener('click',e=>{const c=strung(e);if(c&&!br&&!turn)cb?barPut(c):openPad(c)});
/* ---- Тактіні ұстап тұрса, көшіріледі. Сосын қоятын тактісін түртеді ---- */
let cb=null, bt=null, btT;
const span=c=>{const R=c.parentNode.parentNode.rows[0].cells;let a=c.cellIndex,b=c.cellIndex;while(a>0&&!R[a-1].classList.contains('bar'))a--;while(b<COL-1&&!R[b].classList.contains('bar'))b++;return[a,b]};
pages.addEventListener('pointerdown',e=>{const c=strung(e);clearTimeout(btT);bt=null;if(!c||e.button||cb||br)return;bt={x:e.clientX,y:e.clientY};btT=setTimeout(()=>{if(bt&&!dr?.on){bt=null;dr=null;held2=true;buzz(15);barTake(c)}},430)});
pages.addEventListener('pointermove',e=>{if(bt&&Math.hypot(e.clientX-bt.x,e.clientY-bt.y)>9){bt=null;clearTimeout(btT)}}); for(const n of['pointerup','pointercancel'])addEventListener(n,()=>{bt=null;clearTimeout(btT)});
function barTake(c){closePad();document.activeElement?.blur();commit();const t=c.closest('table'),[a,b]=span(c);for(const r of t.rows)for(let i=a;i<=b;i++)r.cells[i].classList.add('pick');let z=t;while(z.nextElementSibling?.matches('table.tab'))z=z.nextElementSibling;const g=tabEl();g.classList.add('ghost');z.after(g);cb={t,a,b,g,was:edOf(c).innerHTML.replace(/ ?pick/g,'').replace(/ class=""/g,''),v:[...t.rows].map(r=>[...r.cells].slice(a,b+1).map(x=>x.textContent.trim())),l:[...t.rows[0].cells].slice(a,b+1).map(x=>x.classList.contains('bar'))};cb.was=cb.was.replace(g.outerHTML,'');say('Қоятын жерін түрт')}
function barOff(){if(!cb)return;const{t,g}=cb;cb=null;t.querySelectorAll('.pick').forEach(c=>{c.classList.remove('pick');if(!c.className)c.removeAttribute('class')});if(g.classList.contains('ghost'))g.remove();hush()}
function barPut(c){const k=cb,ed=edOf(c),id=own(ed),pg=+leaf.dataset.pg,nb=cur;let t=c.closest('table'),[x]=span(c);if(t===k.t&&x===k.a)return barOff();if(t===k.g)t.classList.remove('ghost');barOff();
  for(let i=0;i<k.l.length;i++,x++){if(x>=COL){let n=t.nextElementSibling;if(!n?.matches('table.tab')){n=tabEl();t.after(n)}t=n;x=0}for(let y=0;y<6;y++){const q=t.rows[y].cells[x];put(q,k.v[y][i]);if(k.l[i])q.classList.add('bar');if(!q.className)q.removeAttribute('class')}}
  buzz(10);soak(ed);commit();flush();say('',()=>{const p=D.get(id);if(p)save(id,{...p,h:scrubText(k.was)});if(cur===nb&&+leaf.dataset.pg===pg)lay(pageOf(pg),leaf.querySelector('.scr').scrollTop)})}
document.addEventListener('pointerdown',e=>{if(cb&&!strung(e))barOff()},true);
const pad=$('pad'), key=(k,l,x,c='')=>`<button data-k="${k}" class="${c}" aria-label="${l}">${x}</button>`;
pad.innerHTML='<div class="top"><span>'+key('del','Табты өшіру',BIN,'bin')+key('bar','Такт сызығы',ic('M4 6.500h16M4 12h16M4 17.500h16M12 3.500v17'))+'</span>'+key('next','Оңға',ic('M5 12h14M13.500 6.500 19 12l-5.500 5.500'))+'<span>'+key('undo','Қайтару',ic(P.u))+key('ok','Болды',ic(P.ok))+'</span></div><div class="keys">'
  +'123'.replace(/./g,d=>key(d,d,d))+key('back','Өшіру',ic('M9 6h11v12H9l-5-6zM12.500 10l4 4M16.500 10l-4 4'),'ar')+'456'.replace(/./g,d=>key(d,d,d))+key('enter','Жол тастау',ic('M19 6v5.500a2 2 0 0 1-2 2H5M9 9.500l-4 4 4 4'),'ar tall')+'789'.replace(/./g,d=>key(d,d,d))+key('0','0','0','wide')+'</div>';
function openPad(c){closeCh();if(pd)pd.c.classList.remove('cur');else{document.activeElement?.blur();pd={h:[]}}pd.c=c;pd.fresh=true;c.classList.add('cur');look();c.scrollIntoView({block:'nearest'});const t=c.closest('table').getBoundingClientRect(),b=leaf.querySelector('.scr');if(t.bottom>b.getBoundingClientRect().bottom)b.scrollTop+=t.bottom-b.getBoundingClientRect().bottom+8}
addEventListener('resize',()=>setTimeout(()=>{if(pd)openPad(pd.c)},60));
function closePad(){if(!pd)return;pd.c.classList.remove('cur');if(!pd.c.getAttribute('class'))pd.c.removeAttribute('class');pd=null;commit();flush();look()}
const edOf=c=>c.closest('.ed'), put=(c,v)=>{c.innerHTML=v?esc(v):'<br>';c.classList.toggle('two',(v||'').length>1)};
/* жол тастау: астыңғы ішекке түседі, соңғы сызықтан кейін келесі бағанның басына шығады */
function dropTab(){const c=pd.c,t=c.closest('table'),n=t.rows[c.parentNode.rowIndex+1];if(n)return openPad(n.cells[c.cellIndex]);stepTab();openPad(pd.c.closest('table').rows[0].cells[pd.c.cellIndex])}
const barAt=(t,x)=>{const on=!t.rows[0].cells[x].classList.contains('bar');for(const r of t.rows){const c=r.cells[x];c.classList.toggle('bar',on);if(!c.className)c.removeAttribute('class')}};
function stepTab(){const c=pd.c,t=c.closest('table'),i=c.parentNode.rowIndex;let n=c.nextElementSibling;if(!n){let u=t.nextElementSibling;if(!u?.matches('table.tab')){u=tabEl();t.after(u);pd.h.push({t:u,c})}n=u.rows[i].cells[0]}openPad(n)}
for(const n of['mousedown','pointerdown'])pad.addEventListener(n,e=>{e.preventDefault()});
pad.addEventListener('click',e=>{
  const k=e.target.closest('[data-k]')?.dataset.k; if(!k||!pd)return; const c=pd.c, ed=edOf(c);
  if(k==='ok')return closePad(); buzz(6);
  const t0=c.closest('table'), y=c.parentNode.rowIndex, x=c.cellIndex;
  if(k==='next')stepTab();
  else if(k==='enter')dropTab();
  else if(k==='bar'){pd.h.push({b:t0,x});barAt(t0,x)}
  else if(k==='undo'){const u=pd.h.pop();if(u?.t){u.t.remove();openPad(u.c)}else if(u?.b){barAt(u.b,u.x)}else if(u){put(u.c,u.v);openPad(u.c)}}
  else if(k==='del'){const t=c.closest('table'),was=ed.innerHTML.replace(/ class="cur"/g,''),id=own(ed);c.classList.remove('cur');pd=null;t.remove();if(!ed.lastChild||ed.lastChild.nodeName==='TABLE'){const d=mk('div');d.innerHTML='<br>';ed.append(d)}bare(ed);soak(ed);commit();const pg=+leaf.dataset.pg,nb=cur;look();say('',()=>{const p=D.get(id)||{c:Date.now(),nb,pg,v:[],t:''};save(id,{...p,h:scrubText(was)});if(cur===nb&&+leaf.dataset.pg===pg)lay(pageOf(pg));else if(!mode)drawShelf()});return}
  else if(k==='back'){ /* алдымен сан өшеді, ұяшық бос болса, алдыңғы ұяшыққа қайтады */
    const v=c.textContent.trim(),u=t0.previousElementSibling; if(v){pd.h.push({c,v});put(c,v.slice(0,-1));pd.fresh=false}
    else{const t=y?t0.rows[y-1].cells[x]:x?t0.rows[5].cells[x-1]:u?.matches('table.tab')?u.rows[5].cells[COL-1]:null;if(t){openPad(t);pd.fresh=false}}
  }
  else{const v=c.textContent.trim(),n=pd.fresh?k:v+k;if(n.length<3){pd.h.push({c,v});put(c,n);pd.fresh=false}}
  soak(ed);
});

/* ---- Аккордтар: дыбыстары мен суреттері ---- */
const NT=['C','C#','D','Eb','E','F','F#','G','G#','A','Bb','B'], CT={'':[0,4,7],m:[0,3,7],'7':[0,4,7,10],m7:[0,3,7,10],maj7:[0,4,7,11],sus2:[0,2,7],sus4:[0,5,7],dim:[0,3,6]}, TY=['','m','7','m7','maj7'], CRE=/^([A-G][#b]?)(maj7|m7|m|7|sus2|sus4|dim)?$/, AK=['Гитара','Пианино'], ak=()=>+pref('ak')===1?1:0;
const chord=s=>{const m=CRE.exec(s||'');if(!m)return null;const r=NT.indexOf({Db:'C#','D#':'Eb',Gb:'F#',Ab:'G#','A#':'Bb'}[m[1]]||m[1]);return r<0?null:{r,t:m[2]||''}};
const OPEN={C:'x32010',D:'xx0232',E:'022100',G:'320003',A:'x02220',Am:'x02210',Em:'022000',Dm:'xx0231',C7:'x32310',D7:'xx0212',E7:'020100',G7:'320001',A7:'x02020',B7:'x21202',Cmaj7:'x32000',Dmaj7:'xx0222',Emaj7:'021100',Fmaj7:'xx3210',Gmaj7:'320002',Amaj7:'x02120',Am7:'x02010',Dm7:'xx0211',Em7:'020000',Dsus2:'xx0230',Dsus4:'xx0233',Asus2:'x02200',Asus4:'x02230',Esus4:'022200'};
const SE={'':[0,2,2,1,0,0],m:[0,2,2,0,0,0],'7':[0,2,0,1,0,0],m7:[0,2,0,0,0,0],maj7:[0,2,1,1,0,null],sus4:[0,2,2,2,0,0]}, SA={'':[null,0,2,2,2,0],m:[null,0,2,2,1,0],'7':[null,0,2,0,2,0],m7:[null,0,2,0,1,0],maj7:[null,0,2,1,2,0],sus2:[null,0,2,2,0,0],sus4:[null,0,2,2,3,0],dim:[null,0,1,2,1,null]};
function guitar({r,t}){const o=OPEN[NT[r]+t];if(o)return[...o].map(x=>x==='x'?null:+x);const e=(r+8)%12,a=(r+3)%12,E=SE[t],A=SA[t];return E&&(e<=a||!A)?E.map(x=>x===null?x:x+e):A.map(x=>x===null?x:x+a)}
/* қай саусақпен басылады: баррені бірінші саусақ ұстайды, қалғаны лад ретімен */
const FNG={'x,x,0,2,1,1':[0,0,0,2,1,1]};
function fing(f){const k=fs(f);if(FNG[k])return FNG[k];const on=f.map((x,i)=>({x,i})).filter(o=>o.x>0),o=f.map(()=>0);if(!on.length)return o;const lo=Math.min(...on.map(a=>a.x)),L=on.filter(a=>a.x===lo),bar=L.length>1&&!f.includes(0)&&(on.length>4||L.at(-1).i-L[0].i>2)&&f.slice(L[0].i,L.at(-1).i+1).every(x=>x===null||x>=lo);let n=1;if(bar){L.forEach(a=>o[a.i]=1);n=2}else if(lo>=2&&on.length<=2&&f.includes(0))n=2;for(const a of on.filter(a=>!bar||a.x!==lo).sort((a,b)=>a.x-b.x||a.i-b.i))o[a.i]=n<=4?n++:0;return o}
function frets(f,b0,N){
  const n=f.length,on=f.filter(x=>x>0),lo=Math.min(...on,99),hi=Math.max(0,...on),b=b0||(hi<=5?1:lo),gw=17,w=gw*(n-1),x0=30,y0=20,gh=19; let s='';
  for(let i=0;i<n;i++)s+=`<path d="M${x0+i*gw} ${y0}v${gh*5}"/>`; for(let i=0;i<=5;i++)s+=`<path d="M${x0} ${y0+i*gh}h${w}" ${i===0&&b===1?'stroke-width="3"':''}/>`;
  const bar=!b0&&b>1&&f.filter(x=>x===lo).length>1; if(bar){const k=f.map((x,i)=>x===lo?i:-1).filter(i=>i>=0);s+=`<rect class="d" x="${x0+k[0]*gw-6}" y="${y0+(lo-b+.5)*gh-6}" width="${(k.at(-1)-k[0])*gw+12}" height="12" rx="6"/>`}
  f.forEach((x,i)=>{const X=x0+i*gw;s+=x===null?`<path d="M${X-3.500} 7l7 7m0-7l-7 7"/>`:x===0?`<circle cx="${X}" cy="10.500" r="3.800"/>`:`<circle class="d" cx="${X}" cy="${y0+(x-b+.5)*gh}" r="6.500"/>`;if(x>0&&N?.[i])s+=`<text x="${X}" y="${y0+(x-b+.5)*gh+3.300}" text-anchor="middle" style="fill:#fff;font-size:9.500px;font-weight:600">${N[i]}</text>`}); if(b>1)s+=`<text x="${x0-11}" y="${y0+gh*.5+4}" text-anchor="end">${b}</text>`;
  return`<svg viewBox="0 0 145 122">${s}</svg>`;
}
function piano({r,t}){
  const on=new Set(CT[t].map(x=>x+r)),W=[0,2,4,5,7,9,11],w=10.300,wh=[],bl=[];let s='';for(let o=0;o<2;o++)W.forEach((k,i)=>{wh.push([k+o*12,(o*7+i)*w]);if([0,2,5,7,9].includes(k))bl.push([k+1+o*12,(o*7+i+1)*w-3.200])});
  for(const[k,x]of wh)s+=`<rect class="wk" x="${x.toFixed(1)}" y="26" width="${w}" height="66" rx="2"/>${on.has(k)?`<circle class="d" cx="${(x+w/2).toFixed(1)}" cy="83" r="4"/>`:''}`; for(const[k,x]of bl)s+=`<rect class="bk" x="${x.toFixed(1)}" y="26" width="6.400" height="40" rx="1.500"/>${on.has(k)?`<circle class="o" cx="${(x+3.200).toFixed(1)}" cy="58" r="3"/>`:''}`;
  return`<svg viewBox="0 0 145 122">${s}</svg>`;
}
/* бір аккордтың бірнеше орны және адамның өзі салған суреті. Таңдауы есте қалады */
const MOV={'':[[0,2,2,1,0,0],[null,0,2,2,2,0],[null,null,0,2,3,2]],m:[[0,2,2,0,0,0],[null,0,2,2,1,0],[null,null,0,2,3,1]],'7':[[0,2,0,1,0,0],[null,0,2,0,2,0],[null,null,0,2,1,2]],m7:[[0,2,0,0,0,0],[null,0,2,0,1,0],[null,null,0,2,1,1]],maj7:[[0,2,1,1,0,null],[null,0,2,1,2,0],[null,null,0,2,2,2]]}, BASE=[4,9,2];
const chs=()=>({own:{},pos:{},...D.get('chords')}), keep=x=>save('chords',{...chs(),...x,k:'c',c:0}), fs=f=>f.map(x=>x??'x').join(','), sf=t=>t.split(',').map(x=>x==='x'?null:+x);
const ckey=s=>{const c=read(s);return c&&!s.includes('/')?NT[c.r]+c.t:s};
const FR=/^((\d{1,2}|x),){5}(\d{1,2}|x)$/, FRS=o=>Object.fromEntries(Object.entries(o||{}).filter(([,x])=>typeof x==='string'&&x.split('|').every(y=>FR.test(y)))), PN=a=>Array.isArray(a)?a.slice(0,40).filter(x=>x&&typeof x.s==='string'&&x.s).map(x=>({s:x.s.slice(0,16),f:FR.test(x.f||'')?x.f:''})):[];
const ownL=s=>(chs().own[ckey(s)]||'').split('|').filter(Boolean);
function places(s){const c=read(s),L=[],add=f=>{const t=fs(f);if(!L.includes(t))L.push(t)};if(c){add(guitar(c));(MOV[c.t]||[]).map((m,i)=>{const n=(c.r-BASE[i]+12)%12;return[n,m]}).filter(([n])=>n>0&&n<10).sort((a,b)=>a[0]-b[0]).forEach(([n,m])=>add(m.map(x=>x===null?x:x+n)))}for(const t of ownL(s))if(!L.includes(t))L.push(t);return L}
const placeNow=s=>{const L=places(s);return Math.max(0,L.indexOf(chs().pos[ckey(s)]))};
const draw=(s,f)=>{const c=read(s);if(ak())return c?piano(c):'<p>Пианиноға суреті жоқ</p>';const L=places(s),i=L.includes(f)?L.indexOf(f):placeNow(s);return L.length?frets(sf(L[i]),0,fing(sf(L[i])))+(L.length>1?`<i class="dots">${L.map((_,k)=>`<u${k===i?' class="on"':''}></u>`).join('')}</i>`:''):'<p>Суреті жоқ. Қаламды басып, өзің сал</p>'};
/* суретті солға не оңға сүйресе, аккордтың келесі орны шығады */
function swipeDg(box,now,redraw){let p=null;box.addEventListener('pointerdown',e=>{const d=e.target.closest('.dg');p=d&&!ak()&&now()?{x:e.clientX,d,id:e.pointerId}:null});
  box.addEventListener('pointermove',e=>{if(p&&e.pointerId===p.id){const v=p.d.querySelector('svg');if(v)v.style.transform=`translateX(${(e.clientX-p.x)*.6}px)`}});
  for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(!p||e.pointerId!==p.id)return;const dx=e.clientX-p.x,d=p.d;p=null;const v=d.querySelector('svg');if(v)v.style.transform='';const s=now(),L=places(s);if(n!=='pointerup'||Math.abs(dx)<24||L.length<2)return;keep({pos:{...chs().pos,[ckey(s)]:L[(placeNow(s)+(dx<0?1:-1)+L.length)%L.length]}});buzz(6);redraw();const w=box.querySelector('.dg svg');w&&play(w,[{opacity:0,transform:`translateX(${dx<0?34:-34}px)`},{opacity:1,transform:'none'}],{duration:200,easing:'cubic-bezier(.2,0,.1,1)'}).then(a=>a?.cancel())})}
/* ---- Ән: аккорд жолы, мәтін жолы, қайтадан аккорд жолы … Аккорд жолы <div class="al">, орны бос орынмен (пробелмен) беріледі ---- */
const isAl=n=>!!n?.classList?.contains('al'), emptyLn=n=>!n.textContent.replace(/\u200b/g,'').trim(), LN=()=>{const d=mk('div');d.innerHTML='<br>';return d}, AL=()=>{const d=LN();d.className='al';return d};
const pen2=mk('canvas').getContext('2d'), wd=(s,f='600 13px Onest')=>{pen2.font=f;return pen2.measureText(s).width};
document.fonts?.load('600 13px Onest','Am Қм');
const lineOf=n=>{const ed=(n?.nodeType===1?n:n?.parentElement)?.closest?.('.ed');if(!ed)return null;if(n===ed)return ed.childNodes[Math.min(getSelection().anchorOffset,ed.childNodes.length-1)]||null;while(n&&n.parentNode!==ed)n=n.parentNode;return n};
/* жолдағы аккордтар мен олардың орны (нүктемен), және кері: орындарына қарай жолды құрау */
const toks=al=>{const t=al.textContent.replace(/\u200b/g,'').replace(/\u00a0/g,' ');return[...t.matchAll(/\S+/g)].map(m=>({s:m[0],x:wd(t.slice(0,m.index))}))};
function setAl(al,L){let t='';for(const k of L.sort((a,b)=>a.x-b.x)){if(t)t+='  ';while(wd(t)<k.x-2)t+=' ';t+=k.s}if(t)al.textContent=t;else al.innerHTML='<br>'}
/* кирилл не H әрпімен терілген аккордты да таниды */
const LOOK={А:'A',В:'B',С:'C',Е:'E',Н:'H',Д:'D',Ф:'F',Г:'G',м:'m'};
const read=s=>{s=(s||'').replace(/[АВСЕНДФГм]/g,c=>LOOK[c]).replace('♯','#').replace('♭','b');s=s[0]?.toUpperCase()+s.slice(1);return chord(s.replace(/^H(?!b)/,'B').replace(/^Hb/,'Bb').replace(/\/.*$/,''))};
const shift=(s,d)=>s.split('/').map(p=>{const m=/^([A-HАВСЕНДФГ][#b♯♭]?)(.*)$/.exec(p),c=m&&read(m[1]);return c?NT[(c.r+d+12)%12]+m[2].replace(/м/g,'m'):p}).join('/');
/* әр мәтін жолының үстінде аккорд жолы болуын қадағалайды */
function pairUp(ed){
  if(!ed.dataset.song)return; const s=getSelection(),an=s.anchorNode,ao=s.anchorOffset,mine=ed.contains(an); let ch=false,run=null;
  for(const n of[...ed.childNodes]){const blk=n.nodeType===1&&/^(DIV|TABLE)$/.test(n.nodeName);if(blk){run=null;continue}ch=true;if(n.nodeName==='BR'){if(run)run=null;else n.replaceWith(LN());n.isConnected&&n.remove();continue}if(!run){run=mk('div');n.before(run)}run.append(n)}
  if(!ed.firstChild){ch=true;ed.append(AL(),LN())}
  for(const n of[...ed.children]){if(n.nodeName!=='DIV'||n.classList.contains('vs'))continue;const p=n.previousElementSibling,x=n.nextElementSibling;if(isAl(n)){if(!x||isAl(x)||x.nodeName!=='DIV'||x.classList.contains('vs')){n.after(LN());ch=true}}else if(!isAl(p)){n.before(AL());ch=true}}
  if(ch&&mine&&an!==ed&&ed.contains(an)&&s.anchorNode!==an)s.collapse(an,Math.min(ao,an.nodeType===3?an.length:an.childNodes.length));
}
/* бұрынғы жазба: буынға ілінген аккордтар (.ch) бөлек жолға шығады */
function songify(h,all){
  if(!all&&!/class="ch"/.test(h))return h; const src=new DOMParser().parseFromString('<body>'+h,'text/html').body,out=mk('div'); let L=null;
  const put=n=>{(L||=[]).push(n)}, end=force=>{if(!L&&!force)return;const b=mk('div'),K=[];let w=0;for(const n of L||[])b.append(n);
      for(const c of b.querySelectorAll('.ch')){const r=document.createRange();r.setStart(b,0);r.setEndBefore(c);K.push({s:c.dataset.c,x:wd(r.toString(),'400 15px Onest')})}
      b.querySelectorAll('.ch').forEach(c=>c.remove());b.normalize();if(!b.textContent&&!b.querySelector('br'))b.innerHTML='<br>';if(all||K.length){const a=AL();setAl(a,K);out.append(a)}out.append(b);L=null};
  const walk=(p,st)=>{for(const n of[...p.childNodes]){if(n.nodeName==='BR'){end(true);continue}if(n.nodeName==='TABLE'){end();out.append(n);continue}if(n.classList?.contains('vs')){end();out.append(n);continue}if(isAl(n)){end();const next=n.nextElementSibling;out.append(n);if(next&&next.nodeName==='DIV'&&!isAl(next)){out.append(next);next.dataset.ok=1}continue}if(n.dataset?.ok){n.removeAttribute('data-ok');continue}if(n.nodeName==='DIV'){end();const k=out.childNodes.length;walk(n);end(out.childNodes.length===k);for(let i=k;i<out.childNodes.length;i++)if(!isAl(out.childNodes[i])&&n.getAttribute('style'))out.childNodes[i].setAttribute('style',n.getAttribute('style'));continue}put(n)}};
  walk(src); end(); return out.innerHTML;
}
/* Enter келесі сол тектес жолға түседі, Backspace жолдарды дұрыс қосады */
document.addEventListener('beforeinput',e=>{
  const ed=e.target.closest?.('.ed'); if(!ed||nt)return; const s=getSelection(),L=lineOf(s.anchorNode); if(L?.nodeName!=='DIV')return; const nx=n=>{n=n?.nextElementSibling;while(n?.classList.contains('vs'))n=n.nextElementSibling;return n}; const al=isAl(L),top=al?L:L.previousElementSibling;
  if(!isAl(top))return;
  const ly=al?L.nextElementSibling:L, next=nx(ly||top), after=()=>{jot(true);bare(ed);soak(ed);requestAnimationFrame(see)};
  if(/^insert(Paragraph|LineBreak)$/.test(e.inputType)){
    e.preventDefault(); jot(true); if(!s.isCollapsed)s.deleteFromDocument();
    if(al){let n=next;if(!isAl(n)){n=AL();(ly||top).after(n,LN())}caretIn(n,true);return after()}
    const r=document.createRange();r.selectNodeContents(L);r.setStart(s.anchorNode,s.anchorOffset);
    if(!r.toString().replace(/\u200b/g,'')&&isAl(next)&&next.nextElementSibling){caretIn(next.nextElementSibling,true);return after()}
    const f=r.extractContents(),d=mk('div');d.append(f);if(L.getAttribute('style'))d.setAttribute('style',L.getAttribute('style'));for(const x of[d,L])if(emptyLn(x))x.innerHTML='<br>';L.after(AL(),d);caretIn(d);after();
  }else if(e.inputType==='deleteContentBackward'&&s.isCollapsed){
    const r=document.createRange();r.selectNodeContents(L);r.setEnd(s.anchorNode,s.anchorOffset);if(r.toString().replace(/\u200b/g,''))return; e.preventDefault(); jot(true);
    const pl=top.previousElementSibling,pa=pl?.previousElementSibling; if(!pl||isAl(pl)||!isAl(pa))return; if(al&&!(emptyLn(top)&&(!ly||emptyLn(ly))))return;
    if(al){ly?.remove();top.remove();caretIn(pa,true);return after()}
    if(!emptyLn(top))setAl(pa,[...toks(pa),...toks(top).map(k=>({...k,x:k.x+(emptyLn(pl)?0:wd(pl.textContent,'400 15px Onest'))}))]);
    if(emptyLn(pl)){pl.innerHTML='';pl.append(...L.childNodes);caretIn(pl)}else{caretIn(pl,true);const q=getSelection(),n=q.anchorNode,o=q.anchorOffset;if(!emptyLn(L)){pl.append(...L.childNodes);q.collapse(n,o)}}
    top.remove();L.remove();after();
  }
});
document.addEventListener('selectionchange',()=>{const ed=focusEd();if(!ed||nt||!ed.querySelector('.al'))return;const L=lineOf(getSelection().anchorNode),t=isAl(L)?L:isAl(L?.previousElementSibling)?L.previousElementSibling:null;ed.querySelectorAll('.now').forEach(x=>x!==t&&x.classList.remove('now'));t?.classList.add('now')});
pages.addEventListener('focusout',e=>{const ed=e.target;if(!ed.classList?.contains('ed'))return;ed.querySelectorAll('.now').forEach(x=>x.classList.remove('now'));ed.querySelectorAll('.al').forEach(a=>{const t=a.textContent;if(t&&t!==t.trimEnd()){t.trim()?a.textContent=t.trimEnd():a.innerHTML='<br>'}})},true);

/* ---- Аккорд терезелері: аккордты түртсе ашылады, бірнешеуі қатар тұрады, тек х жабады ----
   w: {s аккорд, f суреті (орны), k өлшемі, e жаңа сызба}. cwP: соңғы өлшем мен адам қойған орын */
const cws=$('cws'), PENP='M5 19l1-4L16.500 4.500l3 3L9 18z', XP='M7 7l10 10M17 7 7 17', CW=()=>[...cws.children].map(e=>e._w), topW=()=>CW().filter(w=>!w.e).sort((a,b)=>b.el.style.zIndex-a.el.style.zIndex)[0];
let cwZ=1, cwG=null, cwP={k:1}; try{cwP={k:1,...JSON.parse(pref('cw')||'{}')}}catch{}
const cwOn=()=>$('sheet').classList.toggle('cwon',!!cws.firstChild), frontW=w=>{w.el.style.zIndex=++cwZ}, shutW=w=>{if(cwG?.w===w)cwG=null;w.el.remove();cwOn()}, hideCw=()=>{cwG=null;cws.replaceChildren();cwOn()};
function makeW(s,f,e){const el=mk('div','cw'),w={el,s,f:f||places(s)[placeNow(s)]||'',k:cwP.k};if(e)w.e={f:[null,null,null,null,null,null],b:1};el._w=w;fillW(w);cws.append(el);frontW(w);cwOn();return w}
function showCw(s,r,{f,e}={}){
  const was=CW().find(w=>w.s===s&&!!w.e===!!e&&(!f||w.f===f)); if(was){frontW(was);play(was.el,[{transform:'none'},{transform:'scale(1.05)'},{transform:'none'}],{duration:220}).then(a=>a?.cancel());return was}
  const w=makeW(s,f,e); seatW(w,r); return w;
}
/* жаңа терезе басқаларын да, бекіту ұяшығын да жаппайтын орын іздейді */
function seatW(w,r){
  putW(w,0,0); const a=w.el.offsetWidth,h=w.el.offsetHeight,H=innerHeight-($('bar').hidden?0:$('bar').offsetHeight+6),O=CW().filter(x=>x!==w).map(x=>x.el.getBoundingClientRect()),pr=leaf?.querySelector('.pins')?.getBoundingClientRect(),C=[],lap=(x,y,q)=>Math.max(0,Math.min(x+a,q.right)-Math.max(x,q.left))*Math.max(0,Math.min(y+h,q.bottom)-Math.max(y,q.top)); if(cwP.x!==undefined)C.push([cwP.x,cwP.y]);
  C.push([r.left+r.width/2-a/2,r.bottom+h+12<H?r.bottom+8:r.top-h-8]);if(pr)C.push([r.left+r.width/2-a/2,pr.bottom+6]); for(let y=110;y<H-h-6;y+=16)for(const x of[6,innerWidth-a-6])C.push([x,y]);
  let best=1e9,at; for(const[cx,cy]of C){const x=Math.max(6,Math.min(innerWidth-a-6,cx)),y=Math.max(6,Math.min(H-h-6,cy)),n=O.reduce((t,q)=>t+lap(x,y,q),0)+(pr&&!(O.length===0&&cx===cwP.x&&cy===cwP.y)?lap(x,y,pr)*.2:0);if(n<best){best=n;at=[x,y]}} putW(w,...at);
}
function putW(w,x,y){w.x=x;w.y=y;const el=w.el;el.style.setProperty('--k',w.k);el.classList.toggle('sm',w.k<.86&&!w.e);const a=el.offsetWidth,h=el.offsetHeight;el.style.left=Math.max(6,Math.min(innerWidth-a-6,x))+'px';el.style.top=Math.max(6,Math.min(innerHeight-h-6,y))+'px'}
addEventListener('resize',()=>requestAnimationFrame(()=>CW().forEach(w=>putW(w,w.x,w.y))));
function fillW(w){const{s,e}=w,k=ak(),x=`<button data-c="x" aria-label="Жабу">${ic(XP)}</button></div>`;w.el.classList.toggle('big',!!e);
  w.el.innerHTML=e?`<div class="h"><b>${esc(s)}</b><button data-c="b" aria-label="Қай ладтан басталады">${e.b}-лад</button><button class="ok" data-c="ok" aria-label="Болды">${ic(P.ok)}</button>${x}<div class="dg">${frets(e.f,e.b)}</div><span class="cz"></span>`
  :`<div class="h"><b>${esc(s)}</b><button data-c="ak" aria-label="Аспап: ${AK[k]}">${AK[k]}</button>${k?'':`<button data-c="pen" aria-label="Жаңа сызба салу">${ic(PENP)}</button>`}${x}<div class="dg">${draw(s,w.f)}</div>${!k&&ownL(s).includes(w.f)?`<button class="bin" data-c="del" aria-label="Өз сызбамды өшіру">${BIN}</button>`:''}<span class="cz"></span>`}
/* бір саусақ: терезені жылжытады, суретті жанға сырғытса аккордтың келесі орны. Екі саусақ: үлкейтеді, кішірейтеді */
const mid=g=>{const[a,b]=[...g.P.values()];return{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(20,Math.hypot(a.x-b.x,a.y-b.y))}}, kLim=(w,k)=>Math.max(.6,Math.min(2.2,(innerWidth-12)/206,k)), holdW=(w,ids)=>{w.mv=true;for(const i of ids)try{w.el.setPointerCapture(i)}catch{}};
const dockAt=(x,y)=>{const r=leaf?.querySelector('.pins')?.getBoundingClientRect();return!!r&&y>r.top-30&&y<r.bottom+8};
function dockHint(g,on){if(g.dock===on)return;g.dock=on;g.w.el.classList.toggle('dock',on);leaf?.querySelector('.pins')?.classList.toggle('hot',on);if(on)buzz(8)}
cws.addEventListener('pointerdown',e=>{
  const w=e.target.closest('.cw')?._w; e.preventDefault(); e.stopPropagation(); if(!w||e.button)return; const g=cwG;
  if(g){if(g.w!==w||g.P.size>1)return;g.P.set(e.pointerId,{x:e.clientX,y:e.clientY});dockHint(g,false);const v=w.el.querySelector('.dg svg');if(v)v.style.transform='';g.m='zoom';g.m0=mid(g);g.k=w.k;g.l=parseFloat(w.el.style.left);g.t=parseFloat(w.el.style.top);holdW(w,g.P.keys());return}
  frontW(w); w.mv=false; const z=e.target.closest('.cz'); cwG={w,P:new Map([[e.pointerId,{x:e.clientX,y:e.clientY}]]),m:z?'size':'',d:e.target.closest('.dg'),x:e.clientX,y:e.clientY,l:parseFloat(w.el.style.left),t:parseFloat(w.el.style.top),k:w.k,W:w.el.offsetWidth}; if(z)holdW(w,[e.pointerId]);
});
cws.addEventListener('mousedown',e=>{e.preventDefault();e.stopPropagation()});
addEventListener('pointermove',e=>{
  const g=cwG; if(!g?.P.has(e.pointerId))return; g.P.set(e.pointerId,{x:e.clientX,y:e.clientY}); const w=g.w,dx=e.clientX-g.x,dy=e.clientY-g.y;
  if(g.m==='zoom'){if(g.P.size<2)return;const m=mid(g);w.k=kLim(w,g.k*m.d/g.m0.d);const q=w.k/g.k;return putW(w,m.x-(g.m0.x-g.l)*q,m.y-(g.m0.y-g.t)*q)}
  if(!g.m){if(Math.hypot(dx,dy)<7||g.d&&w.e)return;g.m=g.d&&!ak()&&places(w.s).length>1&&Math.abs(dx)>Math.abs(dy)?'swipe':'move';holdW(w,[e.pointerId])}
  if(g.m==='swipe'){const v=w.el.querySelector('.dg svg');if(v)v.style.transform=`translateX(${dx*.6}px)`}
  else if(g.m==='size'){w.k=kLim(w,g.k*(g.W+(dx+dy)/2*1.2)/g.W);putW(w,g.l,g.t)}
  else{putW(w,g.l+dx,g.t+dy);w.el.style.transformOrigin=`${e.clientX-parseFloat(w.el.style.left)}px ${e.clientY-parseFloat(w.el.style.top)}px`;dockHint(g,!w.e&&dockAt(e.clientX,e.clientY))}
});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{
  const g=cwG; if(!g?.P.has(e.pointerId))return; cwG=null; const w=g.w,dx=e.clientX-g.x,up=n==='pointerup'; setTimeout(()=>w.mv=false,60); if(!g.m)return; const dock=g.dock; dockHint(g,false);
  if(g.m==='swipe'){const L=places(w.s),i=Math.max(0,L.indexOf(w.f));if(!up||Math.abs(dx)<24){const v=w.el.querySelector('.dg svg');if(v)v.style.transform='';return}w.f=L[(i+(dx<0?1:-1)+L.length)%L.length];keep({pos:{...chs().pos,[ckey(w.s)]:w.f}});buzz(6);fillW(w);if(cd)drawCh();const v=w.el.querySelector('.dg svg');v&&play(v,[{opacity:0,transform:`translateX(${dx<0?34:-34}px)`},{opacity:1,transform:'none'}],{duration:200,easing:'cubic-bezier(.2,0,.1,1)'}).then(a=>a?.cancel());return}
  if(g.from!==undefined){/* ұяшықтан суырылған терезе: қайта апарса орнында қалады */if(!up||dock){shutW(w);w.pin.style.visibility='';return}CW().forEach(x=>x!==w&&!x.e&&x.s===w.s&&x.f===w.f&&shutW(x));setPins(pinsOf(leaf).filter((_,i)=>i!==g.from))}
  else if(up&&dock)return pinW(w);
  w.x=parseFloat(w.el.style.left);w.y=parseFloat(w.el.style.top);cwP={k:w.e?cwP.k:w.k,x:w.x,y:w.y};pref('cw',JSON.stringify(cwP));
});
/* жаңа сызба: ішекті ладтың тұсынан түртсе нүкте қойылады, үстінен түртсе ашық не үнсіз болады. Бұрынғы суреттер өзгермейді */
const redrawW=()=>{CW().forEach(fillW);drawRow(leaf);if(cd)drawCh()};
cws.addEventListener('click',e=>{
  const w=e.target.closest('.cw')?._w; if(!w||w.mv)return; const k=e.target.closest('[data-c]')?.dataset.c,c=w.e,id=ckey(w.s); if(k==='x')shutW(w); else if(k==='ak'){pref('ak',1-ak());redrawW()} else if(k==='pen')showCw(w.s,w.el.getBoundingClientRect(),{e:true});
  else if(k==='del'){const C=chs(),was={own:C.own,pos:C.pos},f=w.f,L=ownL(w.s).filter(x=>x!==f),{[id]:_,...own}=C.own,{[id]:p,...pos}=C.pos;keep({own:L.length?{...own,[id]:L.join('|')}:own,pos:p&&p!==f?C.pos:pos});flush();w.f=places(w.s)[placeNow(w.s)]||'';redrawW();say('',()=>{keep(was);flush();w.f=f;if(leaf)redrawW()})}
  else if(k==='b'){const n=c.b%9+1;c.f=c.f.map(x=>x>0?x-c.b+n:x);c.b=n;fillW(w)}
  else if(k==='ok'){const t=fs(c.f),L=places(w.s),C=chs();if(!c.f.some(x=>x!==null))return shutW(w);if(!L.includes(t)){keep({own:{...C.own,[id]:[...ownL(w.s),t].join('|')},pos:L.length?{...C.pos,[id]:L[placeNow(w.s)]}:C.pos});flush()}w.e=null;w.f=t;fillW(w);putW(w,w.x,w.y);if(cd)drawCh()}
  else if(c){const v=e.target.closest('.dg')?.querySelector('svg');if(!v)return;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(v.getScreenCTM().inverse()),i=Math.round((p.x-30)/17);if(i<0||i>5)return;const n=Math.min(4,Math.floor((p.y-20)/19))+c.b;if(p.y<21)c.f[i]=c.f[i]===0?null:0;else c.f[i]=c.f[i]===n?0:n;buzz(6);fillW(w)}
});


/* аккорд пернесі: аккорд мәтіннің түрткен буынының тұсына түседі */
let cd=null; const chp=$('chp'), cmk=mk('span','cmk');
const edNow=()=>leaf.querySelector('.ed'), alX=al=>{const r=al.getBoundingClientRect();return r.left+(parseFloat(getComputedStyle(al).paddingLeft)||0)};
const tokAt=(al,x)=>toks(al).find(k=>x>k.x-5&&x<k.x+wd(k.s)+5);
function openCh(al,x){closePad();if(!cd){const h=edNow().innerHTML;commit();document.activeElement?.blur();cd={h:[h]}}aimCh(al,x);look();if(al){const s=leaf.querySelector('.scr'),r=al.getBoundingClientRect(),lim=innerHeight-chp.offsetHeight-44;if(r.bottom>lim)s.scrollTop+=r.bottom-lim}}
function aimCh(al,x){cd.al=al||null;if(al){const k=tokAt(al,x);cd.x=k?k.x:Math.max(0,x);cd.s=k?.s||''}drawCh()}
function closeCh(){if(!cd)return;cd=null;cmk.remove();soak(edNow());commit();flush();look()}
const VOW=/[аәеёиіоөуүұыэюяaeiou]/i, LET=/[\p{L}\p{M}'’-]/u;
/* түрткен сөздің ең жақын буынының сол жақ шеті */
function sylX(x,y,L){
  const r=document.caretRangeFromPoint?.(x,y); if(!r||!L.contains(r.startContainer)||r.startContainer.nodeType!==3)return x; const n=r.startContainer,s=n.data,q=document.createRange(),box=i=>{q.setStart(n,i);q.setEnd(n,i+1);return q.getBoundingClientRect()};
  if(!s.trim())return x; let i=Math.min(r.startOffset,s.length-1); if(i>0&&box(i).left>x+1)i--; if(r.startOffset>=s.length&&x>box(s.length-1).right+12)return x;
  while(i<s.length-1&&!LET.test(s[i]))i++; let a=i; while(a>0&&LET.test(s[a-1]))a--; let k=a; for(let j=a+1;j<=i;j++)if(VOW.test(s[j+1]||'')&&!VOW.test(s[j])&&VOW.test(s.slice(a,j)))k=j; return box(k).left;
}
function hitCh(x,y){
  const ed=edNow(); let L=[...ed.children].find(n=>{const r=n.getBoundingClientRect();return y>=r.top-3&&y<r.bottom+3}); if(!L&&!ed.firstElementChild){ed.append(AL(),LN());L=ed.lastChild} if(!L||L.nodeName!=='DIV')return;
  let al=isAl(L)?L:isAl(L.previousElementSibling)?L.previousElementSibling:null; if(!al){al=AL();L.before(al);y=L.getBoundingClientRect().top+10}
  openCh(al,(isAl(L)?tokAt(al,x-alX(al))?x:x-6:sylX(x,y,L))-alX(al));
}
pages.addEventListener('mousedown',e=>{
  if(!e.target.closest('.ed'))return; if(cd)return e.preventDefault(); const al=e.target.closest('.al'); if(al&&!focusEd()&&tokAt(al,e.clientX-alX(al)))e.preventDefault();
});
pages.addEventListener('click',e=>{
  if(br||turn||!mode||!e.target.closest('.ed'))return; if(cd)return hitCh(e.clientX,e.clientY); const al=e.target.closest('.al'); if(!al)return; const x=e.clientX-alX(al),k=tokAt(al,x),t=toks(al),z=t.at(-1);
  if(k){const r=al.getBoundingClientRect();return showCw(k.s,{left:alX(al)+k.x,width:wd(k.s),top:r.top,bottom:r.bottom})}
  /* бос жерін бассаң, курсор дәл сол жерге барады */
  if(focusEd()&&x>(z?z.x+wd(z.s):0)+8){let s=al.textContent.replace(/\u200b/g,'').trimEnd();if(s)s+=' ';while(wd(s)<x-6)s+=' ';al.textContent=s||'\u200b';getSelection().collapse(al.firstChild,al.firstChild.length)}
});
/* беттің үстінде: әннің аккордтары бір қатарда, астында бекітілген терезелердің ұяшығы (бет: pn) */
const pinsOf=l=>D.get(l?.dataset.id)?.pn||[];
function setPins(a){const id=make(edNow()),{pn,...p}=D.get(id);save(id,a.length?{...p,pn:a}:p);drawRow(leaf)}
function pinW(w){const a=pinsOf(leaf),x={s:w.s,f:w.f};buzz(10);shutW(w);if(a.some(y=>y.s===x.s&&y.f===x.f))return;setPins([...a,x]);const q=leaf.querySelector('.pins');q.scrollLeft=q.scrollWidth}
function drawRow(l){
  const ed=l?.querySelector('.ed'); if(!ed?.dataset.song)return; const L=[...new Set([...ed.querySelectorAll('.al')].flatMap(toks).map(k=>k.s))],A=pinsOf(l),k=ak(); let w=l.querySelector('.crow'),q=l.querySelector('.pins');
  if(!L.length)w?.remove();else{const h=L.map(x=>`<button>${esc(x)}</button>`).join('');if(!w){w=mk('div','crow');(q||ed).before(w)}if(w._h!==h)w.innerHTML=w._h=h}
  if(!L.length&&!A.length)return q?.remove(); const h=A.map((x,i)=>{const c=read(x.s);return`<button data-i="${i}" aria-label="Бекітілген аккорд ${esc(x.s)}"><b>${esc(x.s)}</b>${k?c?piano(c):'':x.f?frets(sf(x.f)):''}</button>`}).join('')+`<button class="put" aria-label="Аккорд терезесін бекіту">${ic('M12 6v12M6 12h12')}</button>`;
  if(!q){q=mk('div','pins');ed.before(q)} q.classList.toggle('has',A.length>0); if(q._h!==h)q.innerHTML=q._h=h;
}
let pinC=null, pinM=null, pinT;
/* ұзақ басса ілінеді, жанға сүйресе орны ауысады */
pages.addEventListener('contextmenu',e=>{if(e.target.closest('.pins'))e.preventDefault()});
const pinLift=c=>{if(pinC!==c||pinsOf(leaf).length<2)return;pinC=null;held2=true;buzz(12);pinM={...c,l:c.b.offsetLeft};c.b.classList.add('lift');try{pages.setPointerCapture(c.id)}catch{}};
pages.addEventListener('pointermove',e=>{const m=pinM;if(!m||e.pointerId!==m.id)return;const q=m.b.parentNode,r=q.getBoundingClientRect();if(e.clientX>r.right-30)q.scrollLeft+=6;else if(e.clientX<r.left+30)q.scrollLeft-=6;
  const C=[...q.querySelectorAll('[data-i]')],c=e.clientX-r.left+q.scrollLeft,t=C.find(b=>b!==m.b&&c>b.offsetLeft-q.offsetLeft&&c<b.offsetLeft-q.offsetLeft+b.offsetWidth);if(t){C.indexOf(t)>C.indexOf(m.b)?t.after(m.b):t.before(m.b);buzz(5)} m.b.style.transform=`translateX(${c-(m.b.offsetLeft-q.offsetLeft)-m.b.offsetWidth/2}px) scale(1.08)`});
for(const n of['pointerup','pointercancel'])pages.addEventListener(n,e=>{clearTimeout(pinT);const m=pinM;if(!m||e.pointerId!==m.id)return;pinM=null;held2=true;m.b.classList.remove('lift');m.b.style.transform='';const A=pinsOf(leaf),O=[...m.b.parentNode.querySelectorAll('[data-i]')].map(b=>A[+b.dataset.i]);m.b.parentNode._h='';setPins(O)});
pages.addEventListener('mousedown',e=>{if(e.target.closest('.crow,.pins'))e.preventDefault()});
pages.addEventListener('pointerdown',e=>{const b=e.target.closest('.pins [data-i]');pinC=b&&!br&&!turn&&!e.button&&!cwG?{b,x:e.clientX,y:e.clientY,id:e.pointerId}:null;clearTimeout(pinT);if(pinC)pinT=setTimeout(pinLift,330,pinC)});
/* ұяшықтағы терезені төмен тартса, қайтадан бос терезе болып шығады */
pages.addEventListener('pointermove',e=>{const c=pinC;if(!c||e.pointerId!==c.id)return;const dx=e.clientX-c.x,dy=e.clientY-c.y;if(Math.hypot(dx,dy)<9)return;pinC=null;if(dy<Math.abs(dx))return;const i=+c.b.dataset.i,x=pinsOf(leaf)[i];if(!x)return;held2=true;buzz(8);
  const w=makeW(x.s,x.f);w.pin=c.b;c.b.style.visibility='hidden';putW(w,e.clientX-w.el.offsetWidth/2,e.clientY-24);cwG={w,P:new Map([[e.pointerId,{x:e.clientX,y:e.clientY}]]),m:'move',from:i,x:e.clientX,y:e.clientY,l:w.x,t:w.y,k:w.k,W:w.el.offsetWidth};holdW(w,[e.pointerId])});
for(const n of['pointerup','pointercancel'])pages.addEventListener(n,()=>{pinC=null});
pages.addEventListener('click',e=>{const b=e.target.closest('.crow button,.pins button');if(!b||turn||br)return;const q=b.getBoundingClientRect(),r={left:q.left,width:q.width,top:q.top,bottom:q.bottom};
  if(b.classList.contains('put')){const w=topW();return w?pinW(w):say('Аккорд терезесін осында сүйре')} const x=b.dataset.i!==undefined&&pinsOf(leaf)[+b.dataset.i]; x?showCw(x.s,r,{f:x.f}):showCw(b.textContent,r)});
function drawCh(){
  const c=read(cd?.s),k=ak(),r=c?NT[c.r]:'';
  if(cd?.al?.isConnected){const b=leaf.querySelector('.body'),q=b.getBoundingClientRect(),a=cd.al.getBoundingClientRect();cmk.style.cssText=`left:${alX(cd.al)+cd.x-q.left-4}px;top:${a.top-q.top}px;width:${cd.s?wd(cd.s)+8:18}px`;b.append(cmk)}else cmk.remove();
  chp.innerHTML='<div class="top">'+key('cdel','Аккордты өшіру',BIN,'bin')+'<span class="tr">'+key('t-','Тонды түсіру',ic('M6 12h12'))+'<em>Тон</em>'+key('t+','Тонды көтеру',ic('M12 6v12M6 12h12'))+'</span>'+key('ak','Аспап: '+AK[k],AK[k],'ak')+key('undo','Қайтару',ic(P.u))+key('ok','Болды',ic(P.ok))+'</div>'+'<div class="rt">'+NT.map(n=>key('r'+n,n,n,n===r?'on':'')).join('')+'</div><div class="bt"><div class="dg">'+(cd?.s?draw(cd.s):`<p>${cd?.al?'Аккордты таңда':'Сөзді түрт'}</p>`)+'</div><div class="ty">'+(c?TY.map(t=>key('y'+t,r+t,r+t,t===c.t?'on':'')).join(''):'')+(cd?.s&&!k?key('own','Суретін өзім салам',ic(PENP)):'')+'</div></div>';
}
for(const n of['mousedown','pointerdown'])chp.addEventListener(n,e=>e.preventDefault());
swipeDg(chp,()=>cd?.s,drawCh);
const snap=()=>{const h=edNow().innerHTML;if(h!==cd.h.at(-1))cd.h.push(h)};
function setCh(s){snap();const L=toks(cd.al).filter(k=>!(cd.s&&Math.abs(k.x-cd.x)<1));if(s)L.push({s,x:cd.x});setAl(cd.al,L);const k=s&&toks(cd.al).filter(k=>k.s===s).sort((a,b)=>Math.abs(a.x-cd.x)-Math.abs(b.x-cd.x))[0];cd.s=s;if(k)cd.x=k.x;soak(edNow());drawCh()}
chp.addEventListener('click',e=>{
  const k=e.target.closest('[data-k]')?.dataset.k; if(!k||!cd)return; if(k==='ok')return closeCh(); buzz(6); const ed=edNow(), c=read(cd.s);
  if(k==='ak'){pref('ak',1-ak());drawCh()}
  else if(k==='undo'){const now=ed.innerHTML;let h=cd.h.pop();while(h===now&&cd.h.length)h=cd.h.pop();if(h===undefined)h=now;ed.innerHTML=h;dress(ed);if(cd.T?.at(-1)?.h===h)setPins(cd.T.pop().pn);if(!cd.h.length)cd.h=[ed.innerHTML];cd.al=null;cd.s='';soak(ed);drawCh()}
  else if(k==='t+'||k==='t-'){snap();const d=k==='t+'?1:-1,pn=pinsOf(leaf);if(pn.length){(cd.T||=[]).push({h:ed.innerHTML,pn});setPins(pn.map(x=>{const n=shift(x.s,d);return{s:n,f:places(n)[placeNow(n)]||''}}))}ed.querySelectorAll('.al').forEach(a=>{const L=toks(a);if(L.length)setAl(a,L.map(x=>({...x,s:shift(x.s,k==='t+'?1:-1)})))});if(cd.s)cd.s=shift(cd.s,k==='t+'?1:-1);soak(ed);drawCh()}
  else if(!cd.al)return;
  else if(k==='cdel')setCh(''); else if(k==='own'){const q=e.target.closest('[data-k]').getBoundingClientRect();showCw(cd.s,{left:innerWidth/2,width:0,top:chp.getBoundingClientRect().top,bottom:innerHeight},{e:true})} else if(k[0]==='r')setCh(k.slice(1)+(c?.t||'')); else if(k[0]==='y')setCh(NT[c.r]+k.slice(1));
});

/* қайтару */
let H={}, jotT;
/* әр беттің тоқтаған жері: жазып тоқтаған орны, сырғыған орны. Қосымша жабылса да сақталады */
const HM=new Map();
function stash(l){
  const id=l?.dataset.id; if(!id||!D.has(id))return; const was=HM.get(id)||{},ed=l.querySelector('.ed'),o={...was,y:Math.round(l.querySelector('.scr').scrollTop),n:Date.now()};
  if(H.ed===ed){const c=spotOf(ed);if(c!==null)o.c=c} delete o.s; delete o.r;
  HM.set(id,o); if(db)tx('h','readwrite',s=>{s.put(o,id);if(HM.size>150){const k=[...HM].sort((a,b)=>a[1].n-b[1].n)[0][0];HM.delete(k);s.delete(k)}}).catch(()=>{});
}
function begins(ed){H={ed,s:[{h:ed.innerHTML,c:null}]}}
const spotSet=(ed,n)=>{let w=document.createTreeWalker(ed,4),t,last=null;while(t=w.nextNode()){last=t;if(n<=t.length)break;n-=t.length}if(!last)return false;getSelection().collapse(last,Math.min(n,last.length));return true};
const spotOf=ed=>{const s=getSelection();if(!s.rangeCount||!ed.contains(s.anchorNode))return null;const r=s.getRangeAt(0).cloneRange();r.selectNodeContents(ed);r.setEnd(s.anchorNode,s.anchorOffset);return r.toString().length};
function jot(now){const ed=focusEd();if(!ed)return;if(H.ed!==ed)begins(ed);clearTimeout(jotT);const go=()=>{if(H.ed!==ed)return;const h=ed.innerHTML;if(h!==H.s.at(-1).h){if(H.r?.length){H.r=[];setTimeout(()=>focusEd()&&drawBar())}H.s.push({h,c:spotOf(ed)});if(H.s.length>120)H.s.shift()}};now?go():jotT=setTimeout(go,450)}
document.addEventListener('focusin',e=>{const ed=e.target;if(ed.classList?.contains('ed')&&H.ed!==ed)begins(ed)});
pages.addEventListener('focusout',e=>{if(e.target.classList?.contains('ed')&&!turn){commit();stash(e.target.closest('.leaf'))}},true);
function wind(h,c){const ed=H.ed;ed.innerHTML=h;dress(ed);let n=c??ed.textContent.length,w=document.createTreeWalker(ed,4),t,last=null;while(t=w.nextNode()){last=t;if(n<=t.length)break;n-=t.length}if(last){const r=document.createRange();r.setStart(last,Math.min(n,last.length));const s=getSelection();s.removeAllRanges();s.addRange(r)}else caretIn(ed);bare(ed);soak(ed)}
function undoEd(){if(!focusEd())return;jot(true);if(H.s.length<2)return;(H.r||=[]).push(H.s.pop());const{h,c}=H.s.at(-1);wind(h,c)}
function redoEd(){if(!focusEd()||!H.r?.length)return;const x=H.r.pop();H.s.push(x);wind(x.h,x.c)}

/* ---- Сызба мен стикер қасындағы мәтінге ілеседі: мәтін төмен түссе, олар да түседі ---- */
function geo(ed){const b=ed.closest('.body').getBoundingClientRect().top,o=[],r=document.createRange();for(const n of ed.childNodes){let q;if(n.nodeType===1){if(n.nodeName==='BR'||n.classList.contains('fz'))continue;q=n.getBoundingClientRect()}else if(n.nodeType===3&&n.data){r.selectNode(n);q=r.getBoundingClientRect()}if(q?.height)o.push({z:n.dataset?.z,k:n.nodeName+(n.dataset?.v||'')+n.textContent.replace(/\u200b/g,''),t:q.top-b,b:q.bottom-b})}o.W=PW();return o}
/* шетке шығып тұрған сурет бетті жанға жылжытып жібермесін */
pages.addEventListener('scroll',e=>{if(e.target.scrollLeft&&e.target.classList?.contains('scr'))e.target.scrollLeft=0},true);
const hasArt=l=>{const id=l?.dataset.id;return!!id&&(D.get(id)?.d?.length>0||stuck(id).length>0)};
function base(l){if(hasArt(l))l.querySelector('.ed')._g=geo(l.querySelector('.ed'))}
/* бір-біріне тиіп тұрған сызықтар бір сурет болып жылжиды */
function groups(d,W){const G=d.map((s,i)=>{const x=s.p.filter((_,k)=>!(k%2)),y=s.p.filter((_,k)=>k%2),e=.02;return{i:[i],x0:Math.min(...x)-e,x1:Math.max(...x)+e,y0:Math.min(...y)-e,y1:Math.max(...y)+e}});for(let a=0;a<G.length;a++)for(let b=a+1;b<G.length;b++){const p=G[a],q=G[b];if(p.x0<q.x1&&q.x0<p.x1&&p.y0<q.y1&&q.y0<p.y1){G[a]={i:[...p.i,...q.i],x0:Math.min(p.x0,q.x0),x1:Math.max(p.x1,q.x1),y0:Math.min(p.y0,q.y0),y1:Math.max(p.y1,q.y1)};G.splice(b,1);b=a}}return G.map(g=>({i:g.i,y:(g.y0+.02)*W}))}
function follow(l){
  const ed=l?.querySelector('.ed'); if(ed?.classList.contains('co')){colFit(ed);ed._g=null;return} if(!ed||nt||br||turn||!hasArt(l))return; const A=ed._g,Z=geo(ed); ed._g=Z; if(!A?.length||!Z.length||A.W!==Z.W)return;
  let p=0,q=0; while(p<A.length&&p<Z.length&&A[p].k===Z[p].k)p++; while(q<A.length-p&&q<Z.length-p&&A.at(-1-q).k===Z.at(-1-q).k)q++; const eq=A.length===Z.length;
  const to=i=>i<p||eq?i:i>=A.length-q?i+Z.length-A.length:Math.min(p,Z.length-1), W=Z.W;
  const dy=y=>{let i=-1;for(let k=0;k<A.length;k++)if(A[k].t<=y+3)i=k;if(i<0)return 0;if(i===A.length-1&&y>A[i].b+2)return Z.at(-1).b>A[i].b+1?Math.max(0,Z.at(-1).b+10-y):0;return Z[to(i)].t-A[i].t};
  const id=l.dataset.id,P=D.get(id),zd=z=>{const a=A.find(x=>x.z===z),b=Z.find(x=>x.z===z);return a&&b?b.t-a.t:0};
  if(P.d?.length){const d=[...P.d],F=P.d.map((s,i)=>i).filter(i=>!P.d[i].z);let ch=false;P.d.forEach((s,i)=>{const m=s.z&&zd(s.z);if(m&&Math.abs(m)>=.5){ch=true;d[i]={...s,p:s.p.map((v,k)=>k%2?+(v+m/W).toFixed(4):v)}}});for(const g of groups(F.map(i=>P.d[i]),W)){g.i=g.i.map(k=>F[k]);const m=dy(g.y);if(Math.abs(m)<.5)continue;ch=true;for(const i of g.i)d[i]={...d[i],p:d[i].p.map((v,k)=>k%2?+(v+m/W).toFixed(4):v)}}if(ch){save(id,{...P,d});strokes(l.querySelector('.draw'),d,W)}}
  for(const[i,s]of stuck(id)){const m=s.z?zd(s.z):dy(s.y*W);if(Math.abs(m)<.5)continue;const y=+(s.y+m/W).toFixed(4);save(i,{...s,y});const e=l.querySelector(`.st[data-s="${i}"]`);if(e)e.style.top=y*W+'px'}
}
pages.addEventListener('focusin',e=>{if(e.target.classList?.contains('ed'))base(e.target.closest('.leaf'))});
document.addEventListener('input',e=>{const l=e.target.closest?.('.leaf');if(l&&e.target.classList.contains('ed'))requestAnimationFrame(()=>l.isConnected&&follow(l))});
document.fonts?.ready.then(()=>{if(leaf)base(leaf)}); addEventListener('resize',()=>setTimeout(()=>{if(leaf)base(leaf)},90));

/* ---- Жиналатын бөлік: тақырыпшаны түртсе, келесі тақырыпшаға дейінгі мәтін жиналады ----
   div.hd тақырыпша, data-z бар болса жиналып тұр. Ішіндегі сызба мен стикер де сол z белгісімен жасырынады */
const isHd=n=>!!n?.classList?.contains('hd'), part=h=>{const o=[];for(let n=h.nextElementSibling;n&&!isHd(n);n=n.nextElementSibling)o.push(n);return o};
function refold(ed){let z=false;for(const n of ed.children){if(isHd(n))z=!!n.dataset.z;n.classList.toggle('fz',z&&!isHd(n));if(!n.className)n.removeAttribute('class')}}
function makeHd(ed){
  blocks(ed); let L=lineOf(getSelection().anchorNode);
  if(!L||L.nodeType!==1){L=LN();ed.append(L);caretIn(L)} if(L.nodeName!=='DIV'||L.matches('.vs,.al'))return say('Алдымен тақырыпша болатын жолды түрт');
  if(isHd(L)){if(L.dataset.z)foldPart(L,false);L.classList.remove('hd');if(!L.className)L.removeAttribute('class')}else L.classList.add('hd'); refold(ed);
}
async function foldPart(h,on,quiet){
  const ed=h.closest('.ed'),l=ed.closest('.leaf'); if(!l||!!h.dataset.z===on||h._m)return; const id=make(ed),W=PW(),P=part(h),live=focusEd()===ed; commit(); if(!P.length&&on)return; const top=()=>l.querySelector('.body').getBoundingClientRect().top, hb=()=>h.getBoundingClientRect().bottom-top(), end=()=>{const n=P.at(-1)?.nextElementSibling;return n?n.getBoundingClientRect().top-top():Infinity};
  if(on){
    const y0=hb()/W,y1=end()/W,z=newId().slice(-6); if(live&&P.some(n=>n.contains(getSelection().anchorNode)))caretIn(h,true);
    const inn=y=>y>=y0&&y<y1, H=isFinite(y1)?y1-y0:0, p=D.get(id);
    if(p.d?.some(s=>!s.z)){const d=p.d.map(s=>({...s})),free=p.d.map((s,i)=>i).filter(i=>!p.d[i].z);for(const g of groups(free.map(i=>p.d[i]),W)){const y=g.y/W;for(const k of g.i){const s=d[free[k]];if(inn(y))s.z=z;else if(y>=y1)s.p=s.p.map((v,j)=>j%2?+(v-H).toFixed(4):v)}}save(id,{...p,d})}
    for(const[i,s]of stuck(id))if(!s.z){if(inn(s.y))save(i,{...s,z});else if(s.y>=y1)save(i,{...s,y:+(s.y-H).toFixed(4)})}
    h.dataset.z=z; h._m=true; art(l); if(!quiet)await slide(P,true); delete h._m; if(h.dataset.z===z)refold(ed);
  }else{
    const z=h.dataset.z; delete h.dataset.z; refold(ed); const H=isFinite(end())?(end()-hb())/W:0, y0=hb()/W, p=D.get(id);
    if(p.d?.length)save(id,{...p,d:p.d.map(({z:q,...s})=>q===z?s:q?{...s,z:q}:s.p[1]>=y0?{...s,_:1}:s)}); const q=D.get(id);
    if(q.d?.some(s=>s._)){const I=q.d.map((s,i)=>i).filter(i=>!q.d[i].z&&!p.d[i].z),d=q.d.map(({_,...s})=>s);for(const g of groups(I.map(i=>d[i]),W))if(g.y/W>=y0-.001)for(const k of g.i){const i=I[k];d[i]={...d[i],p:d[i].p.map((v,j)=>j%2?+(v+H).toFixed(4):v)}}save(id,{...q,d})}
    for(const[i,s]of stuck(id)){if(s.z===z){const{z:_,...o}=s;save(i,o)}else if(!s.z&&s.y>=y0)save(i,{...s,y:+(s.y+H).toFixed(4)})}
    h._m=true; art(l); if(!quiet)await slide(P,false); delete h._m;
  }
  const t=textOf(ed),x=scrub(ed); save(id,{...D.get(id),h:x,t}); if(H.ed===ed)H.s.at(-1).h=ed.innerHTML; base(l);
}
/* сызба мен стикерді қайта салу */
function art(l){const id=l.dataset.id,W=PW();strokes(l.querySelector('.draw'),D.get(id)?.d,W);l.querySelectorAll('.body>.st').forEach(e=>e.remove());putSt(l,id,W)}
async function slide(P,shut){const L=P.slice(0,40);await Promise.all(L.map(n=>{const h=n.getBoundingClientRect().height,a={height:h+'px',opacity:1,overflow:'hidden'},b={height:'0px',opacity:0,overflow:'hidden'};return play(n,shut?[a,b]:[b,a],{duration:240,easing:'cubic-bezier(.2,0,.1,1)'}).then(x=>{if(!shut)x?.cancel();else requestAnimationFrame(()=>x?.cancel())})}))}
/* жасырын жерге курсор түссе не жаңа нәрсе қойылса, бөлік өзі ашылады */
function reveal(n){const L=n?.closest?.('.ed')===n?null:n&&lineOf(n);if(!L?.classList?.contains('fz'))return;let h=L;while(h&&!isHd(h))h=h.previousElementSibling;if(h)foldPart(h,false,true)}
const hdAt=e=>{const h=e.target.closest?.('.ed>.hd');if(!h||br||turn)return null;if(!focusEd())return h;const g=document.createRange();g.selectNodeContents(h);const q=g.getClientRects()[0];return!q||e.clientX<q.left+1&&e.clientY<h.getBoundingClientRect().top+27?h:null};
pages.addEventListener('mousedown',e=>{if(hdAt(e))e.preventDefault()});
pages.addEventListener('click',e=>{const h=hdAt(e);if(h){buzz(6);foldPart(h,!h.dataset.z)}});
document.addEventListener('beforeinput',e=>{
  const ed=e.target; if(!ed.classList?.contains('ed'))return; const s=getSelection(),L=lineOf(s.anchorNode);
  if(/^insert(Paragraph|LineBreak)$/.test(e.inputType)&&isHd(L)&&L.dataset.z)foldPart(L,false,true);
  if(/^deleteContentBackward$/.test(e.inputType)&&s.isCollapsed&&L?.previousElementSibling?.classList.contains('fz')&&!lineHead()){e.preventDefault();reveal(L.previousElementSibling)}
  if(/^deleteContentBackward$/.test(e.inputType)&&s.isCollapsed&&isHd(L)&&emptyLn(L)&&!L.previousElementSibling){e.preventDefault();makeHd(ed);soak(ed);return}
  if(/^deleteContentForward$/.test(e.inputType)&&s.isCollapsed&&isHd(L)&&L.dataset.z){const g=s.getRangeAt(0).cloneRange();g.setEnd(L,L.childNodes.length);if(!g.toString()){e.preventDefault();foldPart(L,false,true)}}
},true);
pages.addEventListener('input',e=>{
  const ed=e.target; if(!ed.classList?.contains('ed')||!ed.querySelector('.hd'))return; if(/^insert(Paragraph|LineBreak)$/.test(e.inputType)){const L=lineOf(getSelection().anchorNode);if(isHd(L)&&isHd(L.previousElementSibling)){const a=emptyLn(L),q=a?L:emptyLn(L.previousElementSibling)?L.previousElementSibling:L;q.classList.remove('hd');delete q.dataset.z;if(!q.className)q.removeAttribute('class')}}
  refold(ed);
},true);

/* ---- Нөмірлі тізім: «1. » деп басталса, келесі жолда «2. » өзі шығады. Бос нөмірде төмен түссең, тізім бітеді ---- */
let nextNo=0, lastN=null; document.addEventListener('selectionchange',()=>{if(focusEd())lastN=getSelection().anchorNode});
function lineHead(){const s=getSelection(),n=s.anchorNode;let b=n.nodeType===1?n:n.parentNode;while(b&&!b.matches('div,td'))b=b.parentNode;const r=document.createRange();r.selectNodeContents(b);r.setEnd(s.anchorNode,s.anchorOffset);const f=r.cloneContents();let t='';(function w(x){for(const c of x.childNodes){if(c.nodeName==='BR')t='';else if(c.nodeType===3)t+=c.data;else w(c)}})(f);return t.replace(/\u200b/g,'')}
document.addEventListener('beforeinput',e=>{
  if(!/^insert(Paragraph|LineBreak)$/.test(e.inputType)||!e.target.classList?.contains('ed')||e.defaultPrevented||e.target.dataset.song)return; nextNo=0; const s=getSelection(); if(!s.isCollapsed)return; const m=/^([ \u00a0]*)(\d{1,3})\. ?(.*)$/.exec(lineHead()); if(!m)return;
  if(m[3].trim()){nextNo=m[1].replace(/ /g,'\u00a0')+(+m[2]+1);return} e.preventDefault(); for(let i=0;i<m[0].length;i++)s.modify('extend','backward','character'); if(s.toString().replace(/\u200b/g,'')===m[0])document.execCommand('delete'); else s.collapseToEnd();
});
document.addEventListener('input',e=>{if(nextNo&&/^insert(Paragraph|LineBreak)$/.test(e.inputType)){const n=nextNo;nextNo=0;document.execCommand('insertText',false,n+'. ')}});




/* ---- Кисть: саусақпен сызу. Екі саусақ бетті жылжытады ---- */
let pts=new Map(), str=null;
const host=()=>nt?{el:big,scr:big,W:big.clientWidth,top:big.getBoundingClientRect().top-big.scrollTop,left:big.getBoundingClientRect().left}:{el:pages,scr:leaf.querySelector('.scr'),W:PW(),...(b=>({top:b.top,left:b.left}))(leaf.querySelector('.body').getBoundingClientRect())};
const BRC=['#17161a','#1f5bff','#e0301e','#16a34a','#ffc21a'], BRN=['қара','көк','қызыл','жасыл','сары'], BRW=[.0042,.0085,.0165], BWN=['жіңішке','орташа','қалың'];
const inkRoot=()=>nt?big:leaf, inkId=()=>nt?nt.id:leaf.dataset.id;
function brush(on){if(on){commit();document.activeElement?.blur();br={c:Math.min(4,+pref('bc')||0),w:pref('bw')===null?1:Math.min(2,+pref('bw')),er:false,h:[],r:[]};host().el.classList.add('brushing')}else{br=null;str=null;pts.clear();pages.classList.remove('brushing');big.classList.remove('brushing');flush()}look()}
const inkOf=()=>D.get(inkId())?.d||[], spotIn=e=>{const h=host();return[+((e.clientX-h.left)/h.W).toFixed(4),+((e.clientY-h.top)/h.W).toFixed(4)]};
function putInk(d){
  const R=inkRoot(); let id=inkId()||(d.length?(nt?bornNote():born(leaf)):null); if(!id)return; save(id,{...D.get(id),d}); strokes(R.querySelector('.draw'),d,host().W); R.querySelector('.ed').dataset.p='';
  if(!full(D.get(id),id)){save(id,null);if(nt)nt.id=null;else delete leaf.dataset.id}
}
function inkDown(e){
  if(e.button)return; e.preventDefault(); const h=host(); try{h.el.setPointerCapture(e.pointerId)}catch{} pts.set(e.pointerId,e.clientY); if(pts.size>1){clearTimeout(str?.ht);str?.el?.remove();str=null;return}
  str={p:spotIn(e),was:inkOf()}; if(br.fl)str.fl=true;else if(br.er){str.er=true;rub(e)}else{str.w=BRW[br.w]*(nt?1.23:1);str.el=document.createElementNS(NS,'path');str.el.setAttribute('stroke',BRC[br.c]);str.el.setAttribute('stroke-width',str.w*h.W);str.el.setAttribute('d',line(str.p,h.W));inkRoot().querySelector('.draw').append(str.el)}
}
/* ---- Пішіннің ішін бояу: түрткен жерден сызыққа дейін ағып барып, шетін көпбұрыш қылып сақтайды (f: 1) ---- */
const inPoly=(p,x,y)=>{let c=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>y)!==(p[j+1]>y)&&x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])c=!c;return c};
function rdp(P,e){if(P.length<3)return P;const[a,b]=[P[0],P.at(-1)],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);let m=0,k=0;for(let i=1;i<P.length-1;i++){const d=L?Math.abs((P[i][0]-a[0])*dy-(P[i][1]-a[1])*dx)/L:Math.hypot(P[i][0]-a[0],P[i][1]-a[1]);if(d>m){m=d;k=i}}return m<=e?[a,b]:[...rdp(P.slice(0,k+1),e).slice(0,-1),...rdp(P.slice(k),e)]}
function fillAt(x,y){
  const d=inkOf(),L=d.filter(s=>!s.z&&!s.f&&s.p.length>3); if(!L.length)return say('Алдымен пішін сыз'); let x0=9,y0=1e9,x1=-9,y1=-9,mw=0; for(const s of L){mw=Math.max(mw,s.w);for(let i=0;i<s.p.length;i+=2){x0=Math.min(x0,s.p[i]);x1=Math.max(x1,s.p[i]);y0=Math.min(y0,s.p[i+1]);y1=Math.max(y1,s.p[i+1])}}
  const pad=.03;x0-=pad;y0-=pad;x1+=pad;y1+=pad; if(x<x0||x>x1||y<y0||y>y1)return say('Пішін жабық емес'); const S=Math.min(420,Math.sqrt(2.4e6/((x1-x0)*(y1-y0)))),w=Math.ceil((x1-x0)*S),h=Math.ceil((y1-y0)*S),c=mk('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.lineCap=g.lineJoin='round';
  for(const s of L){const p=s.p.map((v,i)=>(v-(i%2?y0:x0))*S),n=p.length,X=p.filter((_,i)=>!(i%2)),Y=p.filter((_,i)=>i%2),dg=Math.hypot(Math.max(...X)-Math.min(...X),Math.max(...Y)-Math.min(...Y));g.lineWidth=Math.max(2.4,s.w*S);const q=new Path2D(line(p,1));g.stroke(q);/* ұшы сәл жетпей қалса, өзі жабылады */const e=Math.hypot(p[0]-p[n-2],p[1]-p[n-1]);if(n>8&&e<Math.min(dg*.3,.14*S)){g.beginPath();g.moveTo(p[n-2],p[n-1]);g.lineTo(p[0],p[1]);g.stroke()}}
  const A=g.getImageData(0,0,w,h).data,M=new Uint8Array(w*h);for(let i=0;i<M.length;i++)M[i]=A[i*4+3]>90?1:0; let st=-1;const tx=Math.round((x-x0)*S),ty=Math.round((y-y0)*S);for(let r=0;r<8&&st<0;r++)for(let a=-r;a<=r&&st<0;a++)for(let b=-r;b<=r;b++){const u=tx+a,v=ty+b;if(u>0&&v>0&&u<w-1&&v<h-1&&!M[v*w+u]){st=v*w+u;break}} if(st<0)return;
  const Q=[st];M[st]=2;let cnt=0;while(Q.length){const i=Q.pop(),u=i%w,v=i/w|0;cnt++;if(u===0||v===0||u===w-1||v===h-1)return say('Пішін жабық емес');for(const j of[i-1,i+1,i-w,i+w])if(!M[j]){M[j]=2;Q.push(j)}} if(cnt<30)return;
  /* түс сызықтың астына дейін барады */
  let F=[];for(let i=0;i<M.length;i++)if(M[i]===2)F.push(i);for(let k=Math.ceil(Math.max(2.4,mw*S)/2)+1;k>0;k--){const N=[];for(const i of F)for(const j of[i-1,i+1,i-w,i+w])if(M[j]===1){M[j]=2;N.push(j)}F=N}
  const E=new Map(),at=(u,v)=>u>=0&&v>=0&&u<w&&v<h&&M[v*w+u]===2,add=(a,b,c2,e2)=>{const k=b*(w+1)+a;(E.get(k)||E.set(k,[]).get(k)).push([c2,e2])};for(let v=0;v<h;v++)for(let u=0;u<w;u++)if(M[v*w+u]===2){if(!at(u,v-1))add(u,v,u+1,v);if(!at(u+1,v))add(u+1,v,u+1,v+1);if(!at(u,v+1))add(u+1,v+1,u,v+1);if(!at(u-1,v))add(u,v+1,u,v)}
  const loops=[];for(const k of E.keys()){while(E.get(k)?.length){let a=k%(w+1),b=k/(w+1)|0;const P=[[a,b]];for(;;){const n=E.get(b*(w+1)+a)?.pop();if(!n)break;[a,b]=n;P.push(n);if(b*(w+1)+a===k)break}if(P.length>8)loops.push(P)}} const area=P=>Math.abs(P.reduce((t,p,i)=>{const q=P[(i+1)%P.length];return t+p[0]*q[1]-q[0]*p[1]},0)/2);loops.sort((a,b)=>area(b)-area(a));
  const R=loops.filter((P,i)=>!i||area(P)>12).map(P=>{const m=P.length>>1;return[...rdp(P.slice(0,m+1),.9).slice(0,-1),...rdp(P.slice(m),.9)]}),out=[...R[0]];for(const H2 of R.slice(1))out.push(...H2,R[0][0]); const p=out.flatMap(([a,b])=>[+(a/S+x0).toFixed(4),+(b/S+y0).toFixed(4)]);
  br.h.push(d);br.r=[];buzz(8);putInk([...d.filter(s=>!(s.f&&!s.z&&inPoly(s.p,x,y))),{c:10+br.c,w:0,f:1,p}]);look();
}
const rub=e=>{const[x,y]=spotIn(e),d=inkOf(),k=d.filter(s=>{if(s.z)return true;const p=s.p;if(s.f&&inPoly(p,x,y))return false;if(p.length<4)return Math.hypot(p[0]-x,p[1]-y)>=.04;for(let i=0;i<p.length-2;i+=2){const u=p[i+2]-p[i],v=p[i+3]-p[i+1],t=Math.max(0,Math.min(1,((x-p[i])*u+(y-p[i+1])*v)/(u*u+v*v||1)));if(Math.hypot(p[i]+u*t-x,p[i+1]+v*t-y)<.034)return false}return true});if(k.length<d.length){if(!str.done){br.h.push(str.was);br.r=[];str.done=true}putInk(k)}};
function inkMove(e){
  if(!pts.has(e.pointerId))return; if(pts.size>1){const s=host().scr;s.scrollTop-=(e.clientY-pts.get(e.pointerId))/2;pts.set(e.pointerId,e.clientY);return} pts.set(e.pointerId,e.clientY);
  if(!str)return; if(str.fl)return; if(str.er)return rub(e); if(str.st){const[x,y]=spotIn(e);str.p=str.sh?shapeAt(str.sh,x,y):[str.p[0],str.p[1],x,y];str.el.setAttribute('d',line(str.p,host().W));return} holdLine(e); for(const c of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){const[x,y]=spotIn(c),p=str.p;if(Math.hypot(x-p.at(-2),y-p.at(-1))>.004)p.push(x,y)} str.el.setAttribute('d',line(str.p,host().W));
}
/* тұйық сызық: шеңберге не төртбұрышқа қайсысы жақын болса, соған айналады. Екеуіне де ұқсамаса, тиіспейміз */
function shapeOf(p){
  const X=p.filter((_,i)=>!(i%2)),Y=p.filter((_,i)=>i%2),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y); let a=(x1-x0)/2,b=(y1-y0)/2; const cx=(x0+x1)/2,cy=(y0+y1)/2,g=Math.hypot(X[0]-X.at(-1),Y[0]-Y.at(-1));
  if(Math.min(a,b)<.025||g>Math.hypot(a,b)*.7)return null; let el=0,re=0,L=0;
  /* нүктелер тығыз жерде көп болмасын: ұзындығымен өлшейміз */
  for(let i=1;i<X.length;i++){const l=Math.hypot(X[i]-X[i-1],Y[i]-Y[i-1]),u=Math.abs(X[i]-cx)/a,v=Math.abs(Y[i]-cy)/b;el+=l*Math.abs(Math.hypot(u,v)-1);re+=l*Math.min(1-Math.min(1,u),1-Math.min(1,v))*1.35;L+=l}
  el/=L;re/=L; if(Math.min(el,re)>.17||L>(a+b)*6)return null; if(Math.abs(a-b)<Math.max(a,b)*.14)a=b=(a+b)/2; return{k:re<el?'r':'e',cx,cy,a,b,s:1};
}
function shapePts({k,cx,cy,a,b,s}){a*=s;b*=s;const o=[],P=(x,y)=>o.push(+(cx+x).toFixed(4),+(cy+y).toFixed(4));if(k==='e')for(let i=0;i<=40;i++){const t=i/40*2*Math.PI;P(a*Math.sin(t),-b*Math.cos(t))}else{const c=Math.min(a,b)*.14;P(0,-b);for(const[x,y]of[[1,-1],[1,1],[-1,1],[-1,-1]]){const h=x*y<0;h?P(x*(a-c),y*b):P(x*a,y*(b-c));P(x*a,y*b);h?P(x*a,y*(b-c)):P(x*(a-c),y*b)}P(0,-b)}return o}
/* түзелген соң саусақты жылжытса, үлкейеді не кішірейеді */
function shapeAt(h,x,y){const d=Math.max(.01,Math.hypot(x-h.cx,y-h.cy));h.d||=d;h.s=Math.max(.2,Math.min(6,d/h.d));return shapePts(h)}
/* сызып, саусақты ұстап тұрса, сызық түзеледі. Сол күйі ұшын жылжытуға болады */
function holdLine(e){const q=spotIn(e),s=str;if(s.ha&&Math.hypot(q[0]-s.ha[0],q[1]-s.ha[1])<.014)return;s.ha=q;clearTimeout(s.ht);s.ht=setTimeout(()=>{if(str!==s||s.st)return;const a=s.p.slice(0,2),b=s.p.slice(-2),sh=shapeOf(s.p);if(sh){s.sh=sh;s.p=shapeAt(sh,...q)}else{const X=s.p.filter((_,i)=>!(i%2)),Y=s.p.filter((_,i)=>i%2);if(Math.hypot(a[0]-b[0],a[1]-b[1])<Math.max(.06,Math.hypot(Math.max(...X)-Math.min(...X),Math.max(...Y)-Math.min(...Y))*.4))return;s.p=[...a,...b]}s.st=true;s.el.setAttribute('d',line(s.p,host().W));buzz(12)},430)}
function inkUp(e,no){if(!pts.delete(e.pointerId)||!str)return;const s=str;str=null;clearTimeout(s.ht);if(s.er)return;if(s.fl){if(!no){const q=spotIn(e);if(Math.hypot(q[0]-s.p[0],q[1]-s.p[1])<.06)fillAt(...s.p)}return}if(no){s.el.remove();return}br.h.push(s.was);br.r=[];putInk([...s.was,{c:10+br.c,w:s.w,p:s.p}])}
big.addEventListener('pointerdown',e=>{if(br)inkDown(e)}); big.addEventListener('pointermove',e=>{if(br)inkMove(e)}); big.addEventListener('pointerup',e=>{if(br)inkUp(e)}); big.addEventListener('pointercancel',e=>{if(br)inkUp(e,true)});

/* ---- Бетбелгі ---- */

/* ---- Дәптерді ашу, жабу ---- */
async function openBook(id,pg,quick){
  hushAudio();
  const s=slotOf(id); cur=id; mode='book'; const r=s.querySelector('.obj').getBoundingClientRect();
  if(!pg||quick){s.classList.add('open');await wait(calm?0:300)}
  const b=D.get(id); show(); lay(pageOf(pg||Math.min(b.at||1,lastPg(id)+1))); await pour(pg&&!quick?penRect():r); s.classList.remove('open');
}
function show(){const s=$('sheet');s.hidden=false;s.style.opacity='0';setTimeout(()=>s.style.opacity='',720);look()}
async function closeSheet(){
  if(!mode||turn)return; closePad(); closeCh(); hideCw(); if(br)brush(false); commit(); stash(leaf); pref('open',''); const id=cur; if(D.get(id).at!==+leaf.dataset.pg)save(id,{...D.get(id),at:+leaf.dataset.pg}); document.activeElement?.blur(); hushAudio(); mode=''; cur=null; flush();
  const find=open('find'); if(find)hits(); drawShelf(); look();
  if(find){const a=await play($('sheet'),[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(24px)'}],{duration:180});$('sheet').hidden=true;a?.cancel();look();return}
  const s=slotOf(id); s.scrollIntoView({block:'nearest'}); const r=s.querySelector('.obj').getBoundingClientRect(),f=s.querySelector('.flip');f.style.transition='none';s.classList.add('open');f.offsetWidth;f.style.transition='';
  $('sheet').hidden=true; const d=drain(r); look(); await d; s.classList.remove('open'); fresh();
}

/* ---- Беттер торы: түртсең ашылады, ұзақ басып сүйресең орны ауысады, қызыл белгіге апарсаң өшеді ---- */
const gridEl=$('grid'); let heldG=false;
function openOver(){if(!mode||open('over'))return;closePad();closeCh();commit();document.activeElement?.blur();if(br)brush(false);hushAudio();$('over').hidden=false;drawGrid();look();gridEl.querySelector('.now')?.scrollIntoView({block:'center'})}
function drawGrid(){gridEl.innerHTML='';const L=inBook(cur),n=Math.max(lastPg(cur),1);for(let i=1;i<=n;i++){const e=L.find(([,p])=>p.pg===i),p=e?.[1],g=mk('div','pg'+(i===+leaf.dataset.pg?' now':''));g.dataset.n=i;if(e)g.dataset.id=e[0];g.setAttribute('role','button');g.setAttribute('aria-label',i+'-бет');
  g.innerHTML=`<div>${p?.v?.length?ic(I.play):''}${p?.ttl?`<b>${esc(p.ttl)}</b>`:''}<p>${esc((p?.t||'').slice(0,260))}</p></div>`;
  if(p?.d?.length||e&&stuck(e[0]).length){const b=g.firstChild,s=document.createElementNS(NS,'svg');s.setAttribute('viewBox',`0 0 ${innerWidth} ${innerWidth*4/3}`);s.style.cssText='position:absolute;inset:0;width:100%;height:100%;fill:none';strokes(s,p.d,innerWidth);for(const[,k]of stuck(e[0])){if(k.z)continue;if(k.im){const r=document.createElementNS(NS,'image');for(const[a,v]of Object.entries({x:k.x*innerWidth,y:k.y*innerWidth,width:innerWidth*(k.w||.38),height:innerWidth*(k.w||.38)*(k.ar||1),preserveAspectRatio:'none','data-im':k.im}))r.setAttribute(a,v);s.append(r);picFill(k.im);continue}const r=document.createElementNS(NS,'rect');for(const[a,v]of Object.entries({x:k.x*innerWidth,y:k.y*innerWidth,width:innerWidth*(k.w||.38),height:innerWidth*(k.w||.38),rx:16,fill:PAP[k.col%5]}))r.setAttribute(a,v);s.append(r)}b.append(s)}
  gridEl.append(g)}
  const a=mk('div','pg add');a.setAttribute('role','button');a.setAttribute('aria-label','Бет қосу');a.innerHTML=`<div>${ic('M12 5v14M5 12h14')}</div>`;gridEl.append(a)}
const cells=()=>[...gridEl.querySelectorAll('.pg:not(.add)')];
gridEl.addEventListener('click',e=>{const g=e.target.closest('.pg');if(!g)return;if(g.matches('.add')){const n=Math.max(lastPg(cur),1)+1;save(newId(),{c:Date.now(),nb:cur,pg:n,t:'',h:'',v:[],e:1});lay(pageOf(n))}else lay(pageOf(+g.dataset.n));closeOver()});
const closeOver=()=>{$('over').hidden=true;look()};
pages.addEventListener('click',e=>{const s=e.target.closest('.st');if(s&&!br)openNote(s.dataset.s,s)});
function setOrder(list,nowId){list.forEach((id,i)=>{const p=D.get(id);if(p&&p.pg!==i+1)save(id,{...p,pg:i+1})});const n=list.indexOf(nowId)+1;lay(pageOf(n||Math.min(+leaf.dataset.pg,Math.max(1,lastPg(cur)))));drawGrid()}
let gc,gcT; gridEl.addEventListener('contextmenu',e=>e.preventDefault());
gridEl.addEventListener('pointerdown',e=>{const el=e.target.closest('.pg:not(.add)');if(!el||e.button||car)return;gc={x:e.clientX,y:e.clientY};clearTimeout(gcT);gcT=setTimeout(()=>{if(!gc)return;held2=true;const nowId=leaf.dataset.id||null,id=el.dataset.id||null;
  take(el,e,{move(x,y){if(car.bin)return;const b=gridEl.getBoundingClientRect();if(y<b.top+40)gridEl.scrollTop-=8;else if(y>b.bottom-130)gridEl.scrollTop+=8;const k=cells(),at=g=>({left:g.offsetLeft+b.left,top:g.offsetTop+b.top-gridEl.scrollTop});const t=k.find(g=>{const r=at(g);return g!==el&&x>r.left&&x<r.left+g.offsetWidth&&y>r.top&&y<r.top+g.offsetHeight});if(!t)return;const a=k.indexOf(el),z=k.indexOf(t),was=new Map(k.map(g=>[g,at(g)]));a<z?t.after(el):t.before(el);for(const g of k){if(g===el)continue;const o=was.get(g),r=at(g);if(o.left!==r.left||o.top!==r.top)g.animate([{transform:`translate(${o.left-r.left}px,${o.top-r.top}px)`},{transform:'none'}],{duration:180,easing:'ease-out'})}},
    back(){land();drawGrid()},
    async drop(){const order=()=>cells().map(g=>g.dataset.id||null);if(car.bin){const old=order(),es=id?[[id,D.get(id)],...stuck(id)]:[];land();el.remove();es.forEach(([k])=>save(k,null));setOrder(order(),nowId===id?null:nowId);const c=cur;say('',()=>{es.forEach(([k,v])=>save(k,v));if(cur===c)setOrder(old,nowId);else old.forEach((k,i)=>k&&save(k,{...D.get(k),pg:i+1}))},()=>es.forEach(([,v])=>wipe(v)));return}
      await land(el.getBoundingClientRect());setOrder(order(),nowId)}})},330)});
gridEl.addEventListener('pointermove',e=>{if(gc&&!car&&Math.hypot(e.clientX-gc.x,e.clientY-gc.y)>10){gc=null;clearTimeout(gcT)}}); for(const n of['pointerup','pointercancel'])gridEl.addEventListener(n,()=>{gc=null;clearTimeout(gcT)});

/* ---- Көшірме: бәрі бір файлда ---- */
$('copy').onclick=()=>{$('cp').hidden=false;look()};
$('cpOut').onclick=async()=>{
  const b=$('cpOut').lastElementChild,was=b.textContent; b.textContent='Дайындалып жатыр…'; flush(); const url64=x=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(x)});
  try{const parts=['{"dapter":33,"k":',JSON.stringify([...D]),',"a":{'];let f=true;for(const[,p]of D)for(const v of blobs(p)){const x=await tx('a','readonly',s=>s.get(v.id));if(x){parts.push((f?'':',')+JSON.stringify(v.id)+':'+JSON.stringify(await url64(x)));f=false}}parts.push('}}');
    const a=mk('a');a.href=URL.createObjectURL(new Blob(parts,{type:'application/json'}));a.download='note '+dayKey(Date.now())+'.json';B.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);say('Сақталды')}
  catch{say('Көшірме шықпады')} b.textContent=was;
};
$('cpIn').onclick=()=>$('file').click();
$('file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const j=JSON.parse(await f.text());await bring(j);say('Қайтарылды')}catch{say('Бұл note көшірмесі емес')}};
const IMG=/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+\/=]+$/;
async function bring(j){
  if(!j?.dapter||!Array.isArray(j.k))throw 0; const str=x=>String(x??''),num=x=>+x||0; let added=0; const came=new Set();
  const map={},off={},old=num(j.dapter)<14;
  for(const[id,v]of j.k){if(typeof id!=='string'||v?.k!=='b'||D.has(id))continue;const kd=KD[v.kd]?v.kd:KI.find(k=>KD[k][0]===str(v.name).trim()),mine=kd&&books().find(b=>b[1].kd===kd),b={k:'b',c:num(v.c),name:str(v.name),...(IMG.test(v.img||'')?{img:v.img}:{}),cover:num(v.cover)<0&&IMG.test(v.img||'')||PIC[kd]&&(num(v.cover)<0||num(j.dapter)<11)?-1:Math.abs(num(v.cover))%COV.length,at:num(v.at)||1,...(kd?{kd}:{})};
    if(mine&&inBook(mine[0]).length){map[id]=mine[0];off[id]=lastPg(mine[0])}else{if(mine)save(mine[0],null);save(id,b)}added++}
  for(const[id,v]of j.k){if(typeof id!=='string'||!v||v.k==='b'||D.has(id)||id==='meta')continue;const vs=(Array.isArray(v.v)?v.v:[]).map(x=>({id:str(x.id),name:str(x.name),sec:num(x.sec),bars:(x.bars||[]).map(num)}));
    if(v.k==='c'){if(D.has('chords'))continue;save('chords',{k:'c',c:0,own:FRS(v.own),pos:FRS(v.pos)});continue}
    {const p={c:num(v.c),t:str(v.t),h:limed(scrubText(untab(str(htm(v))))),v:vs,...(Array.isArray(v.d)&&v.d.length?{d:v.d.map(s=>({c:num(s.c),w:num(s.w),...(s.f?{f:1}:{}),p:(s.p||[]).map(num),...(/^\w{1,12}$/.test(s.z||'')?{z:s.z}:{})}))}:{})};if(v.k==='s')save(id,{k:'s',...p,...(/^\w{1,40}$/.test(v.im||'')?{im:v.im,ar:num(v.ar)||1}:{}),col:num(v.col),r:num(v.r),...(v.on?{on:str(v.on),x:num(v.x),y:num(v.y),...(v.w?{w:num(v.w)}:{}),...(/^\w{1,12}$/.test(v.z||'')?{z:v.z}:{})}:{})});else if(v.nb)save(id,{...p,nb:map[v.nb]||str(v.nb),pg:(num(v.pg)||1)+(off[v.nb]||0),...(v.e?{e:1}:{}),d:p.d||[]});if(v.nb)save(id,{...D.get(id),ttl:str(v.ttl)||str(v.m?.t),...(v.cp?{cp:Math.min(7,num(v.cp))}:{}),...(PN(v.pn).length?{pn:PN(v.pn)}:{}),...(v.co?{co:1}:{}),...(old?lower(D.get(id)):{})});else if(v.on&&old)save(id,{...D.get(id),y:num(v.y)+TH()})}added++;came.add(id)}
  if(num(j.dapter)<29)sink(came);
  for(const[id,u]of Object.entries(j.a||{}))if(/^data:(audio\/|image\/(webp|jpeg);)/.test(u)){const b=await(await fetch(u)).blob();await tx('a','readwrite',s=>{s.put(b,id)})}
  for(const[b]of books()){let n=0;for(const[id,p]of inBook(b)){n=Math.max(n+1,p.pg);if(p.pg!==n)save(id,{...p,pg:n})}}
  for(const[id,s]of all(v=>v.k==='s'&&v.on&&!D.has(v.on))){const{on,...r}=s;save(id,r)} kinds(); if(acc)canon(); flush(); drawShelf(); return added;
}

/* ---- Мазмұн: дәптерді басып тұрғанда беттері шығады ---- */
let tocId=null;
function openToc(id){tocId=id;const b=D.get(id),h=$('tocs');$('toc').querySelector('.tt').textContent=b.name||'Атсыз';h.innerHTML='';
  for(const[i,p]of inBook(id)){if(!full(p,i))continue;const r=mk('button','row');r.dataset.n=p.pg;const t=mk('b');t.textContent=p.ttl?.trim()||gist(p).split('\n').find(x=>x.trim())||'Атсыз бет';if(!p.ttl?.trim())t.className='no';r.append(t);h.append(r)}
  if(!h.firstChild){const p=mk('p','empty');p.textContent='Әзірше бет жоқ';h.append(p)} $('toc').hidden=false;look()}
const closeToc=()=>{$('toc').hidden=true;look()};
$('tocs').addEventListener('click',e=>{const r=e.target.closest('.row');if(!r)return;closeToc();if(!mode)return openBook(tocId,+r.dataset.n);const n=+r.dataset.n;if(n===+leaf.dataset.pg)return;stash(leaf);save(cur,{...D.get(cur),at:n});lay(pageOf(n))});
$('tocEd').onclick=async()=>{closeToc();if(mode){$('find').hidden=true;await closeSheet()}const s=slotOf(tocId);edit(s);s.scrollIntoView({block:'nearest'})};

/* ---- Іздеу ---- */
const low=s=>s.toLocaleLowerCase('kk');
function hits(){
  const raw=$('q').value.trim(),q=low(raw),h=$('hits');h.innerHTML='';if(!q)return;
  const r=all(v=>v.k!=='b'&&v.k!=='m'&&v.k!=='c'&&low([v.ttl||'',v.t||'',...(v.v||[]).map(x=>x.name||'')].join('\n')).includes(q)).reverse();
  for(const[id,p]of r.slice(0,100)){
    const i=low(p.t||'').indexOf(q),b=mk('button','row'),t=mk('b'),s=mk('span'),pg=p.k?D.get(p.on):p;t.textContent=(i>=0?(i>24?'…':'')+p.t.slice(i>24?i-18:0):gist(p)||'').replace(/\s+/g,' ').slice(0,160);
    s.textContent=pg?(D.get(pg.nb)?.name||'Атсыз')+(pg.ttl?', '+pg.ttl:''):'Стикер'; b.append(t,s); b.onclick=()=>{document.activeElement?.blur();pg?openBook(pg.nb,pg.pg):openNote(id,b)};h.append(b);
  }
  if(!r.length){const p=mk('p','empty');p.textContent='«'+raw+'» табылмады';h.append(p)}
}
$('seek').onclick=()=>{unedit();$('find').hidden=false;$('q').value='';hits();$('q').focus();look();play($('find'),[{opacity:0},{opacity:1}],{duration:200}).then(a=>a?.cancel())};
$('q').addEventListener('input',()=>{oneLine($('q'));hits()});
const closeFind=()=>{$('find').hidden=true;document.activeElement?.blur();drawShelf();look()};
document.querySelectorAll('.x').forEach(b=>b.onclick=()=>back());
function back(){
  if(open('show')){closePic();return true}
  if(rec){stopRec(false);return true} if(pd){closePad();return true} if(cd){closeCh();return true} if(br){brush(false);return true} if(nt){closeNote();return true} if(open('over')){closeOver();return true} if(open('toc')){closeToc();return true} if(open('cp')){$('cp').hidden=true;look();return true}
  if(mode){closeSheet();return true} if(open('find')){closeFind();return true} if(shelf.querySelector('.edit')){unedit();return true} return false;
}
addEventListener('keydown',e=>{if(e.key==='Escape')back();else if(mode&&!nt&&!br&&!open('over')&&!document.activeElement?.matches?.('textarea,.ed')&&/^Arrow(Left|Right)$/.test(e.key))flipTo(e.key==='ArrowRight'?1:-1)});

/* ---- Тыңдау ---- */
const au=new Audio(); let on=null, url, raf;
async function wipe(p){for(const v of blobs(p))dropVoice(v.id),tx('a','readwrite',s=>{s.delete(v.id)}).catch(()=>{})}
function paint(){if(!on)return;const t=au.currentTime,r=[...on.el.querySelectorAll('rect')],k=t/on.v.sec*r.length;r.forEach((x,i)=>x.classList.toggle('on',i<=k));on.el.querySelector('.ln').textContent=mmss(t);raf=setTimeout(paint,50)}
function hushAudio(){clearTimeout(raf);au.pause();if(!on)return;const e=on.el;e.querySelector('.pl path').setAttribute('d',I.play);e.querySelectorAll('rect').forEach(x=>x.classList.remove('on'));e.querySelector('.ln').textContent=on.nm??mmss(on.v.sec);on=null}
const voiceOf=el=>{const id=own(el);return[id,D.get(id)?.v.find(v=>v.id===el.dataset.v)]};
/* f: толқынның қай жерінен (0…1) */
async function listen(el,f,v0){
  if(on?.el===el){if(f===undefined)return hushAudio();if(on.go)au.currentTime=f*on.v.sec;else on.f=f;return} hushAudio(); const v=v0||voiceOf(el)[1]; if(!v)return;
  const me=on={el,v,f,...(v0?{nm:el.querySelector('.ln').textContent}:{})}; el.querySelector('.pl path').setAttribute('d',I.stop); let b=await tx('a','readonly',s=>s.get(v.id)); if(on!==me)return; if(!b&&acc){b=await needVoice(v.id);if(on!==me)return} if(!b){hushAudio();return say('Дауыс табылмады')}
  if(url)URL.revokeObjectURL(url); url=URL.createObjectURL(b); au.src=url; const once=n=>new Promise(r=>{au.addEventListener(n,r,{once:true});setTimeout(r,1500)});
  try{const from=(me.f||0)*v.sec; if(from>.05){if(au.readyState<1)await once('loadedmetadata');if(!isFinite(au.duration)){const w=once('durationchange');au.currentTime=1e7;await w}if(on!==me)return;const w=once('seeked');au.currentTime=(me.f||0)*v.sec;await w;if(on!==me)return} await au.play(); if(on!==me)return; me.go=true; paint()}catch{if(on===me){hushAudio();say('Ойнату болмады')}}
}
au.addEventListener('ended',hushAudio);
document.addEventListener('mousedown',e=>{if(e.target.closest?.('.pl,.voice .bin,.wb'))e.preventDefault()});
/* толқын: түртсең не сүйресең, сол жерден ойнайды. */
let wvP=null; const wvF=(el,x)=>{const q=el.querySelector('.wb').getBoundingClientRect();return Math.max(0,Math.min(1,(x-q.left)/q.width))};
document.addEventListener('pointerdown',e=>{const w=e.target.closest?.('.wb'),el=w?.closest('.voice');if(!el||e.button||br)return;const f=wvF(el,e.clientX);wvP={el,id:e.pointerId,t:f};listen(el,f)});
document.addEventListener('pointermove',e=>{if(!wvP||e.pointerId!==wvP.id)return;const f=wvF(wvP.el,e.clientX);if(Math.abs(f-wvP.t)>.015){wvP.t=f;if(on?.el===wvP.el)listen(wvP.el,f)}});
for(const n of['pointerup','pointercancel'])document.addEventListener(n,e=>{if(wvP?.id===e.pointerId)wvP=null});
document.addEventListener('click',e=>{
  const el=e.target.closest?.('.voice'); if(!el||el.classList.contains('fly'))return; if(e.target.closest('.pl'))return listen(el); if(!e.target.closest('.bin'))return;
  commit(); if(on?.el===el)hushAudio(); const[id,v]=voiceOf(el),p=D.get(id);if(!v)return;const i=p.v.indexOf(v),l=el.closest('.leaf'),vs=el.closest('.vs');if(vs){const ed=vs.closest('.ed');vs.remove();bare(ed);soak(ed);commit()}save(id,{...D.get(id)||p,v:p.v.filter(x=>x!==v)});
  play(el,[{opacity:1,transform:'none'},{opacity:0,transform:'translateX(-40px)'}],{duration:180}).then(()=>el.remove());
  say('',()=>{const q=D.get(id)||{...p,v:[]},n=[...(q.v||[])];n.splice(i,0,v);save(id,{...q,v:n,...(vs?{h:p.h}:{})});if(nt?.id===id)big.prepend(voiceEl(v));else if(l&&mode&&leaf.dataset.id===id)lay(pageOf(p.pg));else drawShelf()},()=>wipe({v:[v]}));
});

/* ---- Дауысты ұстап тұрып, мәтіннің кез келген жеріне апарасың ---- */
function blocks(ed){const s=getSelection(),n0=s.anchorNode,o0=s.anchorOffset;let run=null,ch=false;for(const n of[...ed.childNodes]){if(n.nodeType===1&&/^(DIV|TABLE)$/.test(n.nodeName)){run=null;continue}ch=true;if(n.nodeName==='BR'){if(!run){const d=LN();n.before(d)}n.remove();run=null;continue}if(!run){run=mk('div');n.before(run)}run.append(n)}if(ch&&n0&&n0!==ed&&ed.contains(n0))s.collapse(n0,Math.min(o0,n0.nodeType===3?n0.length:n0.childNodes.length))}
let vc,vcT; const vLine=mk('div','vline');
pages.addEventListener('pointerdown',e=>{const el=e.target.closest('.voice');if(!el||e.button||car||br||e.target.closest('button,textarea,.wb'))return;vc={x:e.clientX,y:e.clientY};clearTimeout(vcT);vcT=setTimeout(()=>{if(!vc)return;vc=null;held2=true;voiceTake(el,e)},340)},true);
pages.addEventListener('pointermove',e=>{if(vc&&Math.hypot(e.clientX-vc.x,e.clientY-vc.y)>9){vc=null;clearTimeout(vcT)}}); for(const n of['pointerup','pointercancel'])addEventListener(n,()=>{vc=null;clearTimeout(vcT)});
function voiceTake(el,e){
  const ed=leaf.querySelector('.ed'),old=el.closest('.vs'),[id,v]=voiceOf(el); if(!v)return; dr=null; hushAudio(); commit(); document.activeElement?.blur(); blocks(ed); let at=null;
  const spots=()=>{const C=[...ed.children].filter(c=>c!==old&&!c.classList.contains('fz')),o=[{y:ed.getBoundingClientRect().top,n:null}];for(const c of C){if(isAl(c)||emptyLn(c)&&c===C.at(-1)&&c.nodeName==='DIV'&&!c.classList.contains('vs'))continue;o.push({y:c.getBoundingClientRect().bottom,n:c})}return o};
  take(el,e,{voice:true,move(x,y){if(car.bin){vLine.remove();at=null;return}at=spots().reduce((a,b)=>Math.abs(b.y-y)<Math.abs(a.y-y)?b:a);const b=leaf.querySelector('.body');b.append(vLine);vLine.style.top=at.y-b.getBoundingClientRect().top-1+'px'},
    back(){vLine.remove();land()},
    drop(){vLine.remove();if(car.bin){land();el.querySelector('.bin').click();return}land();old?.remove();if(!old)el.remove();if(at?.n)at.n.after(vsEl(v));const p=D.get(id);wet=ed;const top=!at?.n;save(id,{...p,v:top?[v,...p.v.filter(x=>x.id!==v.id)]:p.v});commit();lay(pageOf(+leaf.dataset.pg),leaf.querySelector('.scr').scrollTop)}});
}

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
  const ed=nt?big.querySelector('.ed'):mode?leaf.querySelector('.ed'):null; if(!ed)return openNote(null,penRect()); const at=!nt&&HM.get(leaf.dataset.id)?.c; ed.focus({preventScroll:!!at}); if(at&&spotSet(ed,at)){reveal(getSelection().anchorNode);requestAnimationFrame(see);return} reveal(ed.lastElementChild); caretIn(ed.lastChild&&ed.lastChild.nodeType===1&&ed.lastChild.tagName!=='TABLE'&&ed.lastChild.tagName!=='BR'?ed.lastChild:ed,true);
});
async function startRec(){
  held=true; commit(); hushAudio(); const r=rec={lv:[],ch:[],lock:false,sec:0}; buzz(12);
  B.classList.add('hold'); pen.style.transform='scale(1.25)'; $('clock').textContent='0:00'; $('left').style.opacity=1; $('uplock').style.transform=''; $('rec').hidden=false;
  try{r.st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:true}})}
  catch(e){if(rec===r)endUi();say(e?.name==='NotAllowedError'?'Микрофонға рұқсат керек':'Микрофон ашылмады');return}
  if(rec!==r){r.st.getTracks().forEach(t=>t.stop());return}
  const m=['audio/webm;codecs=opus','audio/mp4'].find(x=>MediaRecorder.isTypeSupported(x));
  r.mr=new MediaRecorder(r.st,m?{mimeType:m,audioBitsPerSecond:96000}:{}); r.mr.ondataavailable=e=>{if(e.data.size)r.ch.push(e.data)}; r.mr.start(1000); r.t=performance.now(); navigator.wakeLock?.request('screen').then(w=>rec===r?r.wl=w:w.release()).catch(()=>{});
  r.ac=new AudioContext(); r.ac.resume?.(); const an=r.ac.createAnalyser(); an.fftSize=1024; r.ac.createMediaStreamSource(r.st).connect(an); const buf=new Float32Array(1024), bs=[...live.children];
  r.tick=setInterval(()=>{if(r.pz)return;an.getFloatTimeDomainData(buf);let s=0;for(const x of buf)s+=x*x;r.lv.push(Math.min(1,Math.sqrt(s/1024)*4));r.sec=(performance.now()-r.t)/1000;
    $('clock').textContent=mmss(r.sec);const L=r.lv.slice(-28);bs.forEach((b,i)=>b.style.transform=`scaleY(${Math.max(.07,L[L.length-28+i]||0)})`)},100);
}
/* телефондағы дайын аудио (бит, демо) дауыс сияқты бетке түседі */
let audAt=null; function pickAud(){lastN=getSelection().anchorNode;commit();audAt={nb:cur,pg:+leaf.dataset.pg};$('paud').click()}
$('paud').onchange=async e=>{const f=e.target.files[0],at=audAt;e.target.value='';if(!f||!at)return;if(f.size>6e7)return say('Файл тым үлкен, 60 МБ-тан аспасын');say('Қосылып жатыр…');
  let sec=0,bars=Array(44).fill(.4);const b=new Blob([f],{type:/^audio\//.test(f.type)?f.type:'audio/mpeg'});
  try{const ac=new(window.AudioContext||webkitAudioContext)(),a=await ac.decodeAudioData(await f.arrayBuffer());ac.close();sec=a.duration;const c=a.getChannelData(0),n=44,k=Math.floor(c.length/n),R=[];for(let i=0;i<n;i++){let t=0;for(let j=0;j<k;j+=64)t+=c[i*k+j]**2;R.push(Math.sqrt(t/(k/64)))}const mx=Math.max(.001,...R);bars=R.map(x=>+Math.max(.06,x/mx).toFixed(2))}
  catch{const u=URL.createObjectURL(b);sec=await new Promise(ok=>{const t=new Audio();t.onloadedmetadata=()=>ok(isFinite(t.duration)?t.duration:0);t.onerror=()=>ok(0);t.src=u;setTimeout(ok,4000,0)});URL.revokeObjectURL(u)}
  if(!sec){hush();return say('Бұл аудио ашылмады')} const v={id:newId(),name:f.name.replace(/\.\w{2,5}$/,'').slice(0,80),sec:+sec.toFixed(1),bars};
  try{await tx('a','readwrite',s=>{s.put(b,v.id)})}catch{return say('Аудио сақталмады. Телефонда орын бар ма?')} hush(); if(mode!=='book'||cur!==at.nb||+leaf.dataset.pg!==at.pg)return; addVoice(v);flush()};
/* құралдардағы микрофон: бірден құлыпталған күйде жазады, дауыс сол жолдың астына түседі */
function recNow(){if(rec)return;lastN=getSelection().anchorNode;document.activeElement?.blur();startRec();held=false;if(rec){rec.lock=true;B.classList.add('lock');pen.style.transform=''}look()}
function endUi(){rec=null;B.classList.remove('hold','lock','paused');$('rec').hidden=true;pen.style.transition='';pen.style.transform='';pen.classList.remove('press');for(const b of live.children)b.style.transform=''}
$('trash').onclick=()=>stopRec(false);
const PZ='M8.500 5.500v13M15.500 5.500v13'; $('pause').onclick=()=>{const r=rec;if(!r?.mr)return;buzz(10);if(r.pz){r.t+=performance.now()-r.pz;r.pz=0;r.mr.resume()}else{r.pz=performance.now();r.mr.pause()}B.classList.toggle('paused',!!r.pz);$('pause').setAttribute('aria-label',r.pz?'Жалғастыру':'Кідірту')};
async function stopRec(ok){
  const r=rec; if(!r)return; const sec=r.mr?((r.pz||performance.now())-r.t)/1000:0; clearInterval(r.tick); endUi();
  if(!r.mr)return; const end=new Promise(f=>r.mr.onstop=f); if(r.mr.state!=='inactive'){r.mr.stop();await end}
  r.st.getTracks().forEach(t=>t.stop()); r.ac?.close(); r.wl?.release().catch(()=>{}); if(!ok||sec<.6)return;
  const n=44,bars=[],mx=Math.max(.15,...r.lv); for(let i=0;i<n;i++){const a=Math.floor(i*r.lv.length/n),z=Math.max(a+1,Math.floor((i+1)*r.lv.length/n));bars.push(+(Math.max(...r.lv.slice(a,z),0)/mx).toFixed(2))}
  const v={id:newId(),name:'',sec:+sec.toFixed(1),bars};
  try{await tx('a','readwrite',s=>{s.put(new Blob(r.ch,{type:r.mr.mimeType}),v.id)})}catch{return say('Дауыс сақталмады. Телефонда орын бар ма?')}
  if(!mode&&!nt){const id=newId();save(id,{k:'s',c:Date.now(),col:all(x=>x.k==='s').length%5,r:tilt(),t:'',h:'',v:[v]});openNote(id,penRect());return}
  addVoice(v);
}
function addVoice(v){
  const box=nt?big:leaf.querySelector('.body'), e=voiceEl(v), id=make(box); save(id,{...D.get(id),v:[...(D.get(id).v||[]),v]}); const ed=box.querySelector('.ed'); ed.dataset.p='';
  const live=focusEd()===ed; if(!nt&&(live||!ed.classList.contains('e')&&ed.childNodes.length)){const at=live?getSelection().anchorNode:lastN;blocks(ed);let L=at&&at!==ed&&ed.contains(at)?lineOf(at):ed.lastElementChild;if(L===ed.lastElementChild&&!live&&L&&emptyLn(L)&&L.previousElementSibling&&!ed.dataset.song)L=L.previousElementSibling;if(isAl(L))L=L.nextElementSibling;const d=mk('div','vs');d.dataset.v=v.id;d.contentEditable='false';d.append(e);L?.nodeType===1?L.after(d):ed.append(d);if(!d.nextSibling&&!ed.dataset.song)d.after(LN());refold(ed);reveal(d);bare(ed);soak(ed);if(live)jot(true);commit()}else ed.before(e); e.scrollIntoView({block:'nearest'}); look();
  play(e,[{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.2,0,.1,1)'}).then(a=>a?.cancel());
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(rec)stopRec(true);commit();if(mode&&leaf){stash(leaf);pref('open',JSON.stringify({b:cur,p:+leaf.dataset.pg}))}flush();pushNow()}else{fresh();wakeFar()}});
addEventListener('pagehide',()=>{commit();flush()});

/* ---- Жаңарту: ашқанда не қайта кіргенде жаңа нұсқа болса, өзі ауысады ---- */
const VER='33';
const idle=()=>!(mode||rec||nt||open('cp')||open('toc')||shelf.querySelector('.edit')||!$('find').hidden);
/* жаңа нұсқа артта жүктеліп болған соң, басты бетте тұрғанда ауысады */
let newer=false; const SW=navigator.serviceWorker, hadSW=!!SW?.controller; SW?.addEventListener('controllerchange',()=>{if(hadSW){newer=true;fresh()}});
async function fresh(){if(!idle())return;if(newer){flush();await wait(300);if(idle())location.reload();return}if(navigator.onLine)SW?.getRegistration().then(r=>r?.update()).catch(()=>{})}


/* ---- Сурет толық экранда: екі саусақпен не екі рет түртіп жақындату, төмен сырғытса жабылады ---- */
const show2=$('show'), sImg=show2.querySelector('img'); let sV={s:1,x:0,y:0}, sG=null, sTap=0;
const sPut=()=>{sImg.style.transform=`translate(${sV.x}px,${sV.y}px) scale(${sV.s})`};
async function openPic(id,el){
  const s=D.get(id),u=await picSrc(s.im);if(!u)return say('Сурет әлі жүктелген жоқ');document.activeElement?.blur();sImg.src=u;sV={s:1,x:0,y:0};sPut();show2.style.opacity='';const w=Math.min(innerWidth,innerHeight/(s.ar||1));
  sImg.style.width=w+'px';sImg.style.height=w*(s.ar||1)+'px';show2.hidden=false;look();const r=el.getBoundingClientRect(),q=sImg.getBoundingClientRect();
  play(sImg,[{transform:`translate(${r.left+r.width/2-q.left-q.width/2}px,${r.top+r.height/2-q.top-q.height/2}px) scale(${r.width/q.width})`},{transform:'none'}],{duration:260,easing:'cubic-bezier(.3,0,.1,1)'}).then(a=>a?.cancel());
}
const closePic=()=>{show2.hidden=true;sImg.removeAttribute('src');sG=null;look()};
const sFix=()=>{if(sV.s<=1.02)sV={s:1,x:0,y:0};else{const X=Math.max(0,(sImg.offsetWidth*sV.s-innerWidth)/2),Y=Math.max(0,(sImg.offsetHeight*sV.s-innerHeight)/2);sV.x=Math.max(-X,Math.min(X,sV.x));sV.y=Math.max(-Y,Math.min(Y,sV.y))}sImg.style.transition='transform .2s';sPut();setTimeout(()=>sImg.style.transition='',210)};
const sZoom=(k,cx,cy,o)=>{const s=Math.max(1,Math.min(6,o.s*k)),q=s/o.s,X=cx-innerWidth/2,Y=cy-innerHeight/2;sV={s,x:X-(X-o.x)*q,y:Y-(Y-o.y)*q}};
show2.addEventListener('pointerdown',e=>{if(e.target.closest('.x'))return;e.preventDefault();try{show2.setPointerCapture(e.pointerId)}catch{}sG||={P:new Map()};sG.P.set(e.pointerId,{x:e.clientX,y:e.clientY});sG.o={...sV};sG.x=e.clientX;sG.y=e.clientY;if(sG.P.size===2){sG.two=true;sG.m=mid(sG)}});
show2.addEventListener('pointermove',e=>{const g=sG;if(!g?.P.has(e.pointerId))return;g.P.set(e.pointerId,{x:e.clientX,y:e.clientY});if(g.P.size===2){const m=mid(g);sZoom(m.d/g.m.d,g.m.x,g.m.y,g.o);sV.x+=m.x-g.m.x;sV.y+=m.y-g.m.y;return sPut()}if(g.two)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(Math.hypot(dx,dy)>8)g.mv=true;if(!g.mv)return;if(sV.s>1){sV.x=g.o.x+dx;sV.y=g.o.y+dy}else{sV.y=Math.max(0,dy);sV.x=dx*.3;show2.style.opacity=1-Math.min(.6,sV.y/500)}sPut()});
for(const n of['pointerup','pointercancel'])show2.addEventListener(n,e=>{const g=sG;if(!g?.P.delete(e.pointerId))return;if(g.P.size)return;sG=null;show2.style.opacity='';if(!g.two&&sV.s===1&&sV.y>110)return closePic();if(!g.two&&!g.mv){const t=performance.now();if(t-sTap<320){sTap=0;sV.s>1?sV={s:1,x:0,y:0}:sZoom(2.5,e.clientX,e.clientY,{s:1,x:0,y:0});return sFix()}sTap=t}sFix()});

/* ---- Сілтеме: мәтінге тимейміз, тек астын сызып көрсетеміз. Жазып отырмағанда түртсе ашылады ---- */
const LINK=/(?:https?:\/\/|www\.)[^\s<>«»"]+|(?:[\w-]+\.)+(?:com|kz|ru|org|net|io|me|be|app|tv|dev|co|info|su|uz|kg|gg)(?:\/[^\s<>«»"]*)?(?![\w.@-])/gi, linksOf=t=>[...t.matchAll(LINK)].map(m=>({i:m.index,s:m[0].replace(/[.,!?;:)\]}'…]+$/,'')})).filter(m=>t[m.i-1]!=='@');
let linkT; const linkUp=()=>{clearTimeout(linkT);linkT=setTimeout(()=>{if(!window.Highlight||!CSS.highlights)return;const h=new Highlight();for(const ed of document.querySelectorAll('#pages .ed,#note .ed')){if(!ed.textContent.includes('.'))continue;const w=document.createTreeWalker(ed,4);let n;while(n=w.nextNode())for(const m of linksOf(n.data)){const r=document.createRange();r.setStart(n,m.i);r.setEnd(n,m.i+m.s.length);h.add(r)}}CSS.highlights.set('link',h)},120)};
function linkAt(x,y){const r=document.caretRangeFromPoint?.(x,y),n=r?.startContainer;if(n?.nodeType!==3||!n.parentElement.closest('.ed'))return null;for(const m of linksOf(n.data)){if(r.startOffset<m.i||r.startOffset>m.i+m.s.length)continue;const g=document.createRange();g.setStart(n,m.i);g.setEnd(n,m.i+m.s.length);if([...g.getClientRects()].some(q=>x>q.left-4&&x<q.right+4&&y>q.top-4&&y<q.bottom+4))return/^https?:/i.test(m.s)?m.s:'https://'+m.s}return null}
let linkD=null; document.addEventListener('mousedown',e=>{linkD=null;if(br||cd||focusEd()||!e.target.closest?.('.ed'))return;const u=linkAt(e.clientX,e.clientY);if(u){linkD=u;e.preventDefault()}},true);
document.addEventListener('click',e=>{const u=linkD;linkD=null;if(u&&!turn&&e.target.closest?.('.ed')){e.stopPropagation();window.open(u,'_blank','noopener')}},true);
document.addEventListener('input',linkUp);

/* ---- Екі колонка: газеттегідей, сол жағы экран бойы толған соң оңына өтеді. Екеуі де толса, бірге ұзарады ---- */
function colFit(ed){if(!ed?.classList.contains('co'))return;[...ed.querySelectorAll('.cb')].slice(1).forEach(x=>{x.classList.remove('cb');if(!x.className)x.removeAttribute('class')});ed.classList.remove('bal');if(ed.scrollWidth>ed.clientWidth+6)ed.classList.add('bal')}
function colOn(ed){const id=make(ed),{co,...p}=D.get(id);save(id,co?p:{...p,co:1});ed.classList.toggle('co',!co);ed.classList.remove('bal');colFit(ed);barKey='';drawBar();requestAnimationFrame(see)}
document.addEventListener('input',e=>{if(e.target.classList?.contains('co'))colFit(e.target)}); addEventListener('resize',()=>mode&&leaf&&colFit(leaf.querySelector('.ed')));
/* оң жағы бос тұрса, сол жерді түртсе, бірден оң колонкадан жазады */
pages.addEventListener('click',e=>{const ed=e.target.closest('.ed.co');if(!ed||br||turn||cd||ed.classList.contains('e')||ed.querySelector('.cb'))return;const r=ed.getBoundingClientRect(),m=r.left+r.width/2;if(e.clientX<m)return;const g=document.createRange();g.selectNodeContents(ed);if([...g.getClientRects()].some(q=>q.left>m-2&&q.height))return;
  blocks(ed);let d=ed.lastElementChild;if(!(d?.nodeName==='DIV'&&!d.className&&emptyLn(d)&&ed.children.length>1)){d=LN();ed.append(d)}d.classList.add('cb');ed.focus({preventScroll:true});caretIn(d);colFit(ed);soak(ed);jot(true)});

/* ---- Стикердегі мәтін беттің өз мәтініне айналады: стикер тұрған жерге түседі ---- */
$('ntx').onclick=()=>{
  if(!nt?.id||!mode)return; if(br)brush(false); commit(); document.activeElement?.blur(); hushAudio(); const id=nt.id,s=D.get(id),pid=s?.on; if(!pid||leaf.dataset.id!==pid)return; nt=null;note.hidden=true;big.innerHTML='';
  const P0=D.get(pid),pg=+leaf.dataset.pg,W=PW(),ed=leaf.querySelector('.ed'),top=leaf.querySelector('.scr').scrollTop,t=mk('div'),w=s.w||.38; t.innerHTML=(s.v||[]).filter(v=>!(s.h||'').includes(`data-v="${v.id}"`)).map(v=>`<div class="vs" data-v="${v.id}"></div>`).join('')+(s.t?.trim()||/<table/.test(s.h||'')?htm(s):''); blocks(t); blocks(ed);
  const y=leaf.querySelector('.body').getBoundingClientRect().top+(s.y+w*.3)*W,N=[...ed.children].filter(n=>!n.classList.contains('fz')); let at=N.find(n=>n.getBoundingClientRect().bottom>y&&!emptyLn(n)); if(at&&!isAl(at)&&isAl(at.previousElementSibling))at=at.previousElementSibling; if(!at&&ed.lastElementChild&&ed.lastElementChild.nodeName==='DIV'&&!ed.lastElementChild.className&&emptyLn(ed.lastElementChild)&&!ed.dataset.song)ed.lastElementChild.remove();
  const d=(s.d||[]).map(k=>({...k,w:k.w*w,p:k.p.map((v,i)=>+((i%2?s.y:s.x)+v*w).toFixed(4))})); save(pid,{...P0,v:[...(P0.v||[]),...(s.v||[])],d:[...(P0.d||[]),...d]}); at?at.before(...t.childNodes):ed.append(...t.childNodes);
  bare(ed);refold(ed);const h=scrub(ed),x=textOf(ed);save(pid,{...D.get(pid),h,t:x});save(id,null);flush();lay(pageOf(pg),top);look();
  say('',()=>{save(pid,P0);save(id,s);if(mode&&+leaf.dataset.pg===pg&&cur===P0.nb)lay(pageOf(pg),top)});
};

/* ---- Дауыс жазылған стикер: ашпай-ақ, ойнату белгісін түртсе ойнайды ---- */
document.addEventListener('click',e=>{const el=e.target.closest?.('.st:not(.big):not(.fly) .vv .pl')?.closest('.vv');if(!el||br||shelf.querySelector('.edit'))return;const st=el.closest('.st'),v=D.get(st.dataset.s)?.v?.find(x=>x.id===el.dataset.v);if(!v)return;e.stopPropagation();e.preventDefault();listen(el,undefined,v)},true);

/* ---- Іске қосу ---- */
(async()=>{
  try{
    db=await new Promise((ok,no)=>{const r=indexedDB.open('dapter',2);r.onupgradeneeded=()=>{const d=r.result;for(const n of['k','a','h','s'])if(!d.objectStoreNames.contains(n))d.createObjectStore(n)};r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();ok(r.result)};r.onerror=()=>no(r.error)});
    const[ks,vs]=await Promise.all([tx('k','readonly',s=>s.getAllKeys()),tx('k','readonly',s=>s.getAll())]); ks.forEach((k,i)=>D.set(k,vs[i])); for(const[n,M]of[['h',HM],['s',SY]]){const[a,b]=await Promise.all([tx(n,'readonly',s=>s.getAllKeys()),tx(n,'readonly',s=>s.getAll())]);a.forEach((k,i)=>M.set(k,b[i]))} renew(); kinds(); startFar();
  }catch{say('Жады ашылмады. Қосымшаны қайта аш')}
  for(const[id,p]of all(v=>v.k==='s'))if(!has(p))save(id,null);
  drawShelf(); setTimeout(fresh,1500);
  /* дәптер ашық тұрғанда қосымша жабылып қалса, дәл сол бетке қайтып келеді */
  try{const o=JSON.parse(pref('open')||'null');pref('open','');if(o&&D.get(o.b)?.k==='b'&&!mode&&!nt&&!rec){cur=o.b;mode='book';const s=$('sheet');s.hidden=false;lay(pageOf(Math.max(1,+o.p||1)));look()}}catch{}
})();
navigator.serviceWorker?.register('sw.js').catch(()=>{}); navigator.storage?.persist?.().catch(()=>{});
history.replaceState('base','');history.pushState('on','');
addEventListener('popstate',()=>{if(back())history.pushState('on','');else history.back()});
