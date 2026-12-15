'use strict';
const $=(s,c=document)=>c.querySelector(s);
const $$=(s,c=document)=>[...c.querySelectorAll(s)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function RNG(seed){let s=seed>>>0||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function hashStr(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}

/* ---------- nav panel ---------- */
(function(){
 const btn=$('#menuBtn'),panel=$('#menuPanel');
 if(!btn||!panel)return;
 function set(open){
  panel.classList.toggle('open',open);
  btn.setAttribute('aria-expanded',open?'true':'false');
  btn.textContent=open?'Close':'Menu';
 }
 btn.addEventListener('click',e=>{e.stopPropagation();set(!panel.classList.contains('open'))});
 document.addEventListener('click',e=>{if(panel.classList.contains('open')&&!panel.contains(e.target))set(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')set(false)});
 $$('a',panel).forEach(a=>a.addEventListener('click',()=>set(false)));
 addEventListener('resize',()=>{if(innerWidth>=1080)set(false)});
})();

/* ---------- reveal + counters + bars ---------- */
(function(){
 const io=new IntersectionObserver(es=>es.forEach(e=>{
  if(!e.isIntersecting)return;
  e.target.classList.add('in');
  $$('.bar-fill',e.target).forEach(b=>b.style.width=b.dataset.w+'%');
  if(e.target.classList.contains('bar-fill'))e.target.style.width=e.target.dataset.w+'%';
  $$('[data-count]',e.target).forEach(count);
  if(e.target.dataset&&e.target.dataset.count)count(e.target);
  io.unobserve(e.target);
 }),{threshold:.05,rootMargin:'0px 0px -6% 0px'});
 $$('.reveal,[data-count]').forEach(el=>io.observe(el));
 function count(el){
  if(el.dataset.done)return;el.dataset.done=1;
  const end=parseFloat(el.dataset.count),dec=parseInt(el.dataset.dec||'0');
  if(reduced){el.textContent=end.toLocaleString('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec});return}
  const t0=performance.now(),dur=1300;
  (function step(t){
   const p=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-p,3);
   el.textContent=(end*e).toLocaleString('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec});
   if(p<1)requestAnimationFrame(step);
  })(t0);
 }
})();

/* ---------- constellation figure painter ---------- */
const STAGES={
 dormant:{label:'Dormant',color:'#8fa3b8',core:'#5d7186',days:'Day 0 to 6'},
 awakened:{label:'Awakened',color:'#c8ff1e',core:'#e2481d',days:'Day 7 to 20'},
 sentient:{label:'Sentient',color:'#ff7a4d',core:'#c8ff1e',days:'Day 21 to 44'},
 ascendant:{label:'Ascendant',color:'#e8b23a',core:'#c8ff1e',days:'Day 45 onward'}
};
function joints(stage){
 if(stage==='dormant')return{head:[.52,.16],neck:[.5,.27],chest:[.48,.38],pelvis:[.5,.55],
  shL:[.38,.32],elL:[.3,.48],haL:[.32,.63],shR:[.62,.32],elR:[.7,.48],haR:[.68,.63],
  hipL:[.44,.56],kneeL:[.4,.76],footL:[.38,.95],hipR:[.56,.56],kneeR:[.6,.76],footR:[.63,.95]};
 if(stage==='awakened')return{head:[.52,.13],neck:[.5,.24],chest:[.49,.35],pelvis:[.5,.53],
  shL:[.37,.29],elL:[.27,.43],haL:[.24,.58],shR:[.63,.29],elR:[.76,.18],haR:[.84,.05],
  hipL:[.44,.54],kneeL:[.38,.74],footL:[.35,.94],hipR:[.56,.54],kneeR:[.63,.74],footR:[.68,.94]};
 if(stage==='sentient')return{head:[.5,.11],neck:[.5,.22],chest:[.5,.33],pelvis:[.5,.52],
  shL:[.36,.27],elL:[.2,.32],haL:[.07,.24],shR:[.64,.27],elR:[.8,.32],haR:[.93,.24],
  hipL:[.43,.53],kneeL:[.35,.73],footL:[.3,.94],hipR:[.57,.53],kneeR:[.65,.73],footR:[.71,.94]};
 return{head:[.5,.1],neck:[.5,.21],chest:[.5,.32],pelvis:[.5,.5],
  shL:[.36,.26],elL:[.22,.15],haL:[.13,.03],shR:[.64,.26],elR:[.78,.15],haR:[.87,.03],
  hipL:[.43,.51],kneeL:[.37,.7],footL:[.33,.9],hipR:[.57,.51],kneeR:[.63,.7],footR:[.68,.9]};
}
const SEGS=[['pelvis','chest'],['chest','neck'],['neck','head'],['shL','shR'],
 ['shL','elL'],['elL','haL'],['shR','elR'],['elR','haR'],
 ['pelvis','hipL'],['pelvis','hipR'],['hipL','kneeL'],['kneeL','footL'],
 ['hipR','kneeR'],['kneeR','footR']];
function paintFigure(cv,stage,seed){
 const dpr=Math.min(devicePixelRatio||1,2);
 const W=cv.clientWidth||300,H=cv.clientHeight||230;
 cv.width=W*dpr;cv.height=H*dpr;
 const x=cv.getContext('2d');x.scale(dpr,dpr);
 const r=RNG(seed),st=STAGES[stage],J=joints(stage);
 const P=k=>[J[k][0]*W,J[k][1]*H];
 /* backdrop grid + horizon */
 x.strokeStyle='rgba(200,255,30,.08)';x.lineWidth=1;
 for(let gx=0;gx<=W;gx+=W/8){x.beginPath();x.moveTo(gx,0);x.lineTo(gx,H);x.stroke()}
 for(let gy=0;gy<=H;gy+=H/6){x.beginPath();x.moveTo(0,gy);x.lineTo(W,gy);x.stroke()}
 const grd=x.createRadialGradient(W/2,H*.42,4,W/2,H*.42,W*.55);
 grd.addColorStop(0,stage==='dormant'?'rgba(143,163,184,.16)':'rgba(200,255,30,.14)');
 grd.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=grd;x.fillRect(0,0,W,H);
 /* floor shadow */
 x.fillStyle='rgba(0,0,0,.55)';x.beginPath();
 x.ellipse(W/2,H*.965,W*.3,H*.035,0,0,Math.PI*2);x.fill();
 /* ascendant beam + halo, sentient ring */
 if(stage==='ascendant'){
  const bg=x.createLinearGradient(0,0,0,H*.5);
  bg.addColorStop(0,'rgba(200,255,30,.5)');bg.addColorStop(1,'rgba(200,255,30,0)');
  x.fillStyle=bg;x.fillRect(W/2-3,0,6,H*.5);
  x.strokeStyle='rgba(232,178,58,.85)';x.lineWidth=2;
  x.beginPath();x.ellipse(...P('head'),W*.13,H*.045,-.18,0,Math.PI*2);x.stroke();
 }
 if(stage==='sentient'||stage==='ascendant'){
  x.strokeStyle=stage==='sentient'?'rgba(226,72,29,.8)':'rgba(200,255,30,.55)';
  x.lineWidth=2;x.beginPath();
  x.ellipse(W/2,H*.52,W*.42,H*.15,-.32,0,Math.PI*2);x.stroke();
 }
 /* bone lines */
 x.strokeStyle=st.color;x.globalAlpha=.4;x.lineWidth=1.2;
 for(const[a,b]of SEGS){x.beginPath();x.moveTo(...P(a));x.lineTo(...P(b));x.stroke()}
 x.globalAlpha=1;
 /* particle body */
 const density=stage==='dormant'?420:stage==='awakened'?650:stage==='sentient'?850:1050;
 for(let i=0;i<density;i++){
  const[a,b]=SEGS[(r()*SEGS.length)|0],t=r();
  const A=P(a),B=P(b);
  const spread=(stage==='dormant'?7:10)*(0.4+r());
  const px=A[0]+(B[0]-A[0])*t+(r()-.5)*spread*2;
  const py=A[1]+(B[1]-A[1])*t+(r()-.5)*spread*2;
  const heat=Math.max(0,1-Math.hypot(px-P('chest')[0],py-P('chest')[1])/(H*.3));
  x.fillStyle=heat>.72&&stage!=='dormant'?st.core:(r()>.9?'#eef4df':st.color);
  x.globalAlpha=.25+r()*.75;
  const s=.7+r()*1.9;
  x.beginPath();x.arc(px,py,s,0,Math.PI*2);x.fill();
 }
 /* head shell */
 const hc=P('head'),hr=H*.062;
 for(let i=0;i<170;i++){
  const a=r()*Math.PI*2,rad=hr*(r()>.35?.82+.25*r():Math.sqrt(r())*.8);
  x.fillStyle=r()>.88?'#eef4df':st.color;x.globalAlpha=.3+r()*.7;
  x.beginPath();x.arc(hc[0]+Math.cos(a)*rad,hc[1]+Math.sin(a)*rad*1.14,.7+r()*1.6,0,Math.PI*2);x.fill();
 }
 x.globalAlpha=1;
 /* joints + chest core */
 for(const k in J){
  const[a,b]=P(k);
  x.fillStyle=k==='chest'?st.core:st.color;
  x.beginPath();x.arc(a,b,k==='chest'?5:2.6,0,Math.PI*2);x.fill();
 }
 const cg=x.createRadialGradient(...P('chest'),0,...P('chest'),H*.16);
 cg.addColorStop(0,stage==='dormant'?'rgba(143,163,184,.35)':'rgba(226,72,29,.4)');
 cg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=cg;
 x.beginPath();x.arc(...P('chest'),H*.16,0,Math.PI*2);x.fill();
}
$$('canvas[data-stage]').forEach((cv,i)=>{
 const draw=()=>paintFigure(cv,cv.dataset.stage,hashStr(cv.dataset.stage+i));
 draw();addEventListener('resize',draw);
});

/* ---------- districts ---------- */
const DISTRICTS=[
 {name:'Meridian Rows',note:'Avenue frontage, first light, densest waking ground.',cap:1540},
 {name:'Lantern Quarter',note:'Warm windows, slow streets, patient ageing.',cap:1260},
 {name:'Signal Heights',note:'Antenna crowns above a restless skyline.',cap:1090},
 {name:'Vermilion Crossing',note:'Absorb rumours gather at busy corners.',cap:1020},
 {name:'Quiet Blocks',note:'Dormant rows awaiting a first sunrise.',cap:895},
 {name:'Archive Steps',note:'Census clerks keep careful ledgers here.',cap:775},
 {name:'North Yards',note:'Wide plots, sparse lamps, long shadows.',cap:720},
 {name:'Glass Canal',note:'Reflections double every waking figure.',cap:665},
 {name:'Ember Market',note:'Retirement talk trades like currency.',cap:610},
 {name:'Pale Gardens',note:'Slow growth, generous light, calm census.',cap:540},
 {name:'Iron Arcade',note:'Sentient crowds beneath vaulted signs.',cap:490},
 {name:'Far Verge',note:'Edge plots facing open data weather.',cap:395}
];
function serialRange(i){let a=1;for(let k=0;k<i;k++)a+=DISTRICTS[k].cap;return[a,a+DISTRICTS[i].cap-1]}
function districtOfSerial(n){let a=1;for(let i=0;i<12;i++){if(n<a+DISTRICTS[i].cap)return i;a+=DISTRICTS[i].cap}return 11}
function fmtDate(d){return d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}
function addDays(base,n){const d=new Date(base);d.setDate(d.getDate()+n);return d}
(function(){
 const cv=$('#districtMap');if(!cv)return;
 const panel=$('#districtPanel'),chips=$('#districtChips');
 let sel=0,blocks=[],visible=true,t0=performance.now();
 function layout(){
  const dpr=Math.min(devicePixelRatio||1,2);
  const W=cv.clientWidth,H=cv.clientHeight;
  cv.width=W*dpr;cv.height=H*dpr;
  const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);
  return{x,W,H};
 }
 function draw(now){
  const{x,W,H}=layout();
  const r=RNG(9917);
  x.fillStyle='#050a06';x.fillRect(0,0,W,H);
  /* street grid */
  x.strokeStyle='rgba(200,255,30,.07)';x.lineWidth=1;
  for(let gx=0;gx<=W;gx+=44){x.beginPath();x.moveTo(gx,0);x.lineTo(gx,H);x.stroke()}
  for(let gy=0;gy<=H;gy+=44){x.beginPath();x.moveTo(0,gy);x.lineTo(W,gy);x.stroke()}
  /* avenue diagonal */
  const ax0=-40,ay0=H*.92,ax1=W+40,ay1=H*.1;
  x.strokeStyle='rgba(200,255,30,.2)';x.lineWidth=34;
  x.beginPath();x.moveTo(ax0,ay0);x.lineTo(ax1,ay1);x.stroke();
  x.strokeStyle='rgba(200,255,30,.75)';x.lineWidth=2;x.setLineDash([14,12]);
  x.beginPath();x.moveTo(ax0,ay0);x.lineTo(ax1,ay1);x.stroke();x.setLineDash([]);
  /* blocks: 4 cols x 3 rows, pseudo height */
  blocks=[];
  const cols=4,rows=3,mx=W*.055,my=H*.09,gw=(W-mx*2)/cols,gh=(H-my*2)/rows;
  for(let i=0;i<12;i++){
   const c=i%cols,row=(i/cols)|0;
   const bx=mx+c*gw+8,by=my+row*gh+10,bw=gw-16,bh=gh-20;
   const lift=6+((i*37)%14);
   blocks.push({x:bx,y:by-lift,w:bw,h:bh,i});
   const on=i===sel;
   /* side faces */
   x.fillStyle=on?'rgba(226,72,29,.32)':'rgba(20,34,18,.9)';
   x.beginPath();x.moveTo(bx,by+bh);x.lineTo(bx+lift,by+bh-lift);
   x.lineTo(bx+bw+lift,by+bh-lift);x.lineTo(bx+bw,by+bh);x.closePath();x.fill();
   x.fillStyle=on?'rgba(226,72,29,.2)':'rgba(13,22,13,.95)';
   x.beginPath();x.moveTo(bx+bw,by);x.lineTo(bx+bw+lift,by-lift);
   x.lineTo(bx+bw+lift,by+bh-lift);x.lineTo(bx+bw,by+bh);x.closePath();x.fill();
   /* roof */
   x.fillStyle=on?'#1c2b10':'#0b140c';
   x.fillRect(bx,by-lift,bw,bh);
   x.strokeStyle=on?'#e2481d':'rgba(200,255,30,.4)';x.lineWidth=on?2.4:1.2;
   x.strokeRect(bx,by-lift,bw,bh);
   /* windows */
   const wr=RNG(500+i*77);
   for(let wy=0;wy<5;wy++)for(let wx=0;wx<7;wx++){
    if(wr()>.52)continue;
    x.fillStyle=wr()>.9?'rgba(255,150,70,.95)':'rgba(200,255,30,.85)';
    x.globalAlpha=.35+wr()*.65;
    x.fillRect(bx+8+wx*(bw-16)/7,by-lift+8+wy*(bh-16)/5,4,5);
   }
   x.globalAlpha=1;
   /* label */
   x.fillStyle=on?'#ffb59d':'rgba(238,244,223,.82)';
   x.font='700 10px "Space Mono",monospace';
   x.fillText('D'+String(i+1).padStart(2,'0'),bx+8,by-lift+bh-8);
   if(on){
    x.strokeStyle='#c8ff1e';x.lineWidth=1.6;
    x.beginPath();x.arc(bx+bw/2,by-lift+bh/2,Math.min(bw,bh)*.34,0,Math.PI*2);x.stroke();
    x.fillStyle='#c8ff1e';
    x.save();x.translate(bx+bw/2,by-lift+bh/2);x.rotate(Math.PI/4);x.fillRect(-5,-5,10,10);x.restore();
   }
  }
  /* data packets along avenue */
  if(!reduced){
   const t=((now-t0)/2600)%1;
   for(let k=0;k<5;k++){
    const p=(t+k*.2)%1;
    const px=ax0+(ax1-ax0)*p,py=ay0+(ay1-ay0)*p;
    const g=x.createRadialGradient(px,py,0,px,py,16);
    g.addColorStop(0,'rgba(200,255,30,.95)');g.addColorStop(1,'rgba(200,255,30,0)');
    x.fillStyle=g;x.beginPath();x.arc(px,py,16,0,Math.PI*2);x.fill();
   }
  }
 }
 function renderPanel(){
  const d=DISTRICTS[sel],[a,b]=serialRange(sel);
  if(panel)panel.innerHTML=
   '<div class="dnum">District '+String(sel+1).padStart(2,'0')+' · Allocation</div>'+
   '<h3>'+d.name+'</h3><p>'+d.note+'</p>'+
   '<div class="dstats"><div><div class="v">'+d.cap.toLocaleString('en-US')+'</div><div class="l">Planned capacity</div></div>'+
   '<div><div class="v">'+(d.cap/100).toFixed(1)+'%</div><div class="l">Share of 10,000</div></div>'+
   '<div><div class="v">0</div><div class="l">Minted residents</div></div></div>'+
   '<p class="mono" style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--faint)">Serial slots Nº '+String(a).padStart(4,'0')+' to Nº '+String(b).padStart(4,'0')+' · Unminted</p>';
  if(chips)$$('.chip',chips).forEach((c,i)=>c.classList.toggle('on',i===sel));
 }
 if(chips){
  DISTRICTS.forEach((d,i)=>{
   const b=document.createElement('button');
   b.className='chip';b.type='button';b.textContent='D'+String(i+1).padStart(2,'0')+' '+d.name;
   b.addEventListener('click',()=>{sel=i;renderPanel()});
   chips.appendChild(b);
  });
 }
 cv.addEventListener('click',e=>{
  const rect=cv.getBoundingClientRect();
  const px=e.clientX-rect.left,py=e.clientY-rect.top;
  const hit=blocks.find(b=>px>=b.x&&px<=b.x+b.w&&py>=b.y&&py<=b.y+b.h);
  if(hit){sel=hit.i;renderPanel()}
 });
 new IntersectionObserver(en=>{visible=en[0].isIntersecting}).observe(cv);
 renderPanel();
 (function loop(now){
  requestAnimationFrame(loop);
  if(visible&&!document.hidden)draw(now||performance.now());
 })(performance.now());
})();

/* ---------- checker ---------- */
(function(){
 const form=$('#checkForm');if(!form)return;
 const input=$('#checkInput'),dateEl=$('#checkDate'),msg=$('#checkMsg'),card=$('#previewCard');
 const today=new Date();dateEl.value=today.toISOString().slice(0,10);
 let summary='';
 function preview(addr){
  const seed=hashStr(addr.toLowerCase()),r=RNG(seed);
  const serial=1+((r()*10000)|0);
  const district=DISTRICTS[districtOfSerial(serial)];
  const glow=40+((r()*60)|0);
  const base=dateEl.value?new Date(dateEl.value+'T00:00:00'):today;
  summary='AgentVerse X preview · Serial Nº '+String(serial).padStart(4,'0')+' · '+district.name+
   ' · Arrival '+fmtDate(base)+' · Ascendant '+fmtDate(addDays(base,45))+' · Preview only, no seat reserved';
  card.innerHTML=
   '<div class="pc-head"><span>Preview result</span><b>No seat promised</b></div>'+
   '<canvas id="previewCanvas" aria-label="Preview Citizen birth form"></canvas>'+
   '<div class="preview-meta">'+
   '<div><div class="v">Nº '+String(serial).padStart(4,'0')+'</div><div class="l">Preview serial</div></div>'+
   '<div><div class="v">'+district.name+'</div><div class="l">District by serial range</div></div>'+
   '<div><div class="v">Dormant · '+glow+'</div><div class="l">Birth stage · glow index</div></div>'+
   '</div>'+
   '<div class="tbl-scroll" style="margin-top:16px"><table class="tbl" style="margin:0">'+
   '<tr><th>Age stage</th><th>Day</th><th>Date</th></tr>'+
   '<tr><td>Dormant</td><td>0</td><td>'+fmtDate(base)+'</td></tr>'+
   '<tr><td>Awakened</td><td>7</td><td>'+fmtDate(addDays(base,7))+'</td></tr>'+
   '<tr><td>Sentient</td><td>21</td><td>'+fmtDate(addDays(base,21))+'</td></tr>'+
   '<tr><td>Ascendant</td><td>45</td><td>'+fmtDate(addDays(base,45))+'</td></tr></table></div>'+
   '<p style="margin:16px 0 0"><button class="btn ghost" type="button" id="copyPreview">Copy preview summary</button></p>';
  paintFigure($('#previewCanvas'),'dormant',seed);
  $('#copyPreview').addEventListener('click',async e=>{
   try{await navigator.clipboard.writeText(summary);e.target.textContent='Copied'}
   catch(_){e.target.textContent='Copy unavailable in this browser'}
  });
 }
 form.addEventListener('submit',e=>{
  e.preventDefault();
  const v=input.value.trim();
  if(!/^0x[0-9a-fA-F]{40}$/.test(v)){
   msg.textContent='Enter a full wallet address, 0x plus 40 hex characters.';
   msg.className='check-msg err';return;
  }
  msg.textContent='Preview drawn locally. No wallet connection, no transaction, no seat reserved.';
  msg.className='check-msg';
  preview(v);
 });
})();

/* ---------- registry: 10,000 serial slots ---------- */
(function(){
 const grid=$('#regGrid');if(!grid)return;
 const search=$('#regSearch'),countEl=$('#regCount'),sel=$('#regDistrict'),more=$('#regMore');
 DISTRICTS.forEach((d,i)=>{
  const o=document.createElement('option');o.value=i;o.textContent='D'+String(i+1).padStart(2,'0')+' '+d.name;
  sel.appendChild(o);
 });
 let stage='dormant',shown=48;
 function figureSVG(serial){
  const st=STAGES[stage],J=joints(stage),rr=RNG(hashStr('citizen-'+serial));
  let dots='';
  for(let i=0;i<90;i++){
   const[a,b]=SEGS[(rr()*SEGS.length)|0],t=rr();
   const px=(J[a][0]+(J[b][0]-J[a][0])*t)*200+(rr()-.5)*14;
   const py=(J[a][1]+(J[b][1]-J[a][1])*t)*170+(rr()-.5)*14;
   dots+='<circle cx="'+px.toFixed(1)+'" cy="'+py.toFixed(1)+'" r="'+(0.8+rr()*1.6).toFixed(1)+
    '" fill="'+(rr()>.9?'#eef4df':st.color)+'" opacity="'+(0.35+rr()*0.65).toFixed(2)+'"/>';
  }
  const lines=SEGS.map(([a,b])=>'<line x1="'+J[a][0]*200+'" y1="'+J[a][1]*170+
   '" x2="'+J[b][0]*200+'" y2="'+J[b][1]*170+'" stroke="'+st.color+'" stroke-width="1" opacity=".35"/>').join('');
  return '<svg viewBox="0 0 200 170" role="img" aria-label="'+st.label+' form preview for serial '+serial+'">'+
   '<rect width="200" height="170" fill="#070d08"/>'+lines+dots+
   '<circle cx="'+J.chest[0]*200+'" cy="'+J.chest[1]*170+'" r="4" fill="'+st.core+'"/></svg>';
 }
 function matches(){
  const q=(search.value||'').trim().toLowerCase();
  const out=[];
  for(let n=1;n<=10000;n++){
   const di=districtOfSerial(n);
   if(sel.value!=='all'&&di!==Number(sel.value))continue;
   if(q&&!(String(n).includes(q)||String(n).padStart(4,'0').includes(q)||
      DISTRICTS[di].name.toLowerCase().includes(q)))continue;
   out.push(n);
  }
  return out;
 }
 function render(){
  const list=matches(),st=STAGES[stage];
  grid.innerHTML=list.slice(0,shown).map(n=>{
   const d=DISTRICTS[districtOfSerial(n)];
   return '<article class="citizen"><div class="serial"><span>Serial slot</span><b>Nº '+String(n).padStart(4,'0')+'</b></div>'+
   figureSVG(n)+'<h3>'+st.label+' form</h3><p>'+d.name+'</p>'+
   '<div class="cmeta"><span>'+st.days+'</span><span>Unminted</span></div></article>';
  }).join('')||'<p style="color:var(--muted)">No serial slot matches. Clear search or choose all districts.</p>';
  countEl.textContent=Math.min(shown,list.length).toLocaleString('en-US')+' of '+
   list.length.toLocaleString('en-US')+' matching serial slots shown · 10,000 planned · 0 minted';
  more.style.display=list.length>shown?'':'none';
 }
 $$('#regFilters .chip').forEach(ch=>ch.addEventListener('click',()=>{
  stage=ch.dataset.filter;
  $$('#regFilters .chip').forEach(c=>c.classList.toggle('on',c===ch));
  render();
 }));
 search.addEventListener('input',()=>{shown=48;render()});
 sel.addEventListener('change',()=>{shown=48;render()});
 more.addEventListener('click',()=>{shown+=48;render()});
 render();
})();

/* ---------- census tools ---------- */
(function(){
 const bars=$('#allocBars');
 if(bars){
  const max=Math.max(...DISTRICTS.map(d=>d.cap));
  bars.innerHTML=DISTRICTS.map((d,i)=>{
   const[a,b]=serialRange(i);
   return '<div class="bar-row alloc-row"><span class="bl">D'+String(i+1).padStart(2,'0')+' '+d.name+'</span>'+
   '<div class="bar-track"><div class="bar-fill" style="width:'+(d.cap/max*100).toFixed(1)+'%;background:#c8ff1e"></div></div>'+
   '<span class="bv">'+d.cap.toLocaleString('en-US')+'</span>'+
   '<span class="alloc-range">Nº '+String(a).padStart(4,'0')+' to '+String(b).padStart(4,'0')+'</span></div>';
  }).join('')+'<p class="mono" style="font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted)">Total allocation 10,000 · Minted 0</p>';
 }
 const cal=$('#calDate'),calOut=$('#calOut');
 if(cal&&calOut){
  cal.value=new Date().toISOString().slice(0,10);
  const draw=()=>{
   const base=cal.value?new Date(cal.value+'T00:00:00'):new Date();
   calOut.innerHTML='<div class="tbl-scroll"><table class="tbl" style="margin:0">'+
   '<tr><th>Age stage</th><th>Day</th><th>Date</th><th>Reading</th></tr>'+
   '<tr><td>Dormant</td><td>0</td><td>'+fmtDate(base)+'</td><td>Arrival, slate and quiet</td></tr>'+
   '<tr><td>Awakened</td><td>7</td><td>'+fmtDate(addDays(base,7))+'</td><td>Lime kindled, one hand raised</td></tr>'+
   '<tr><td>Sentient</td><td>21</td><td>'+fmtDate(addDays(base,21))+'</td><td>Vermilion ring, arms open</td></tr>'+
   '<tr><td>Ascendant</td><td>45</td><td>'+fmtDate(addDays(base,45))+'</td><td>Gold, haloed, retirement eligible</td></tr></table></div>';
  };
  cal.addEventListener('change',draw);draw();
 }
 const absStage=$('#absStage'),absCount=$('#absCount'),absOut=$('#absOut');
 if(absStage&&absOut){
  const names=['Dormant','Awakened','Sentient','Ascendant'];
  const draw=()=>{
   const from=Number(absStage.value);
   const n=Math.max(0,Math.min(9,Number(absCount.value)||0));
   const to=Math.min(3,from+n),used=to-from,wasted=n-used;
   absOut.innerHTML='<p style="color:var(--muted);margin:0">A <b style="color:var(--ink)">'+names[from]+
   '</b> Citizen absorbing <b style="color:var(--ink)">'+n+'</b> Citizen'+(n===1?'':'s')+
   ' rises to <b style="color:var(--lime)">'+names[to]+'</b>. Circulation falls by '+used+
   (wasted?'. '+wasted+' further absorption'+(wasted===1?'':'s')+' would add no stage beyond Ascendant.':'.')+
   ' An absorb fee in $VERSE is planned, amount awaiting publication.</p>';
  };
  absStage.addEventListener('change',draw);absCount.addEventListener('input',draw);draw();
 }
})();

/* ---------- holder room charter ---------- */
(function(){
 const panel=$('#chanPanel');if(!panel)return;
 const CH={
  avenue:['# avenue','General residence','Daily city life across twelve districts: arrivals, awakenings and neighbourhood news. Open to every resident Citizen.'],
  census:['# census-ledger','Public record','Ascensions, absorptions and retirements entered against census records. Claims require a transaction hash.'],
  ascendant:['# ascendant-hall','Golden age','A hall for Ascendant residents and retirement ceremony notices. Younger Citizens may read, elders preside.'],
  notices:['# district-notices','Official notices','District announcements, maintenance windows and published rule changes. Posting reserved for project notices.']
 };
 function show(k){
  const c=CH[k];
  panel.innerHTML='<div class="pc-head mono" style="font-size:10.5px;letter-spacing:.22em;text-transform:uppercase;color:var(--muted)"><span>'+c[0]+'</span><b style="color:var(--lime)">Opens with mint</b></div>'+
  '<h3 style="font-family:var(--disp);font-weight:900;text-transform:uppercase;font-size:26px;margin:16px 0 10px">'+c[1]+'</h3>'+
  '<p style="color:var(--muted);margin:0;max-width:620px">'+c[2]+'</p>'+
  '<p class="mono" style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--faint);margin:20px 0 0">Access: Citizen residence · Members today: 0</p>';
  $$('[data-chan]').forEach(b=>b.classList.toggle('on',b.dataset.chan===k));
 }
 $$('[data-chan]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.chan)));
 show('avenue');
})();

/* ---------- imitation checker ---------- */
(function(){
 const form=$('#imitationForm');if(!form)return;
 const input=$('#imitationInput'),msg=$('#imitationMsg');
 form.addEventListener('submit',e=>{
  e.preventDefault();
  const v=input.value.trim();
  if(!/^0x[0-9a-fA-F]{40}$/.test(v)){
   msg.textContent='Enter a full address, 0x plus 40 hex characters.';
   msg.className='check-msg err';return;
  }
  msg.textContent='Not official. No $VERSE contract has published yet, so '+v.slice(0,6)+'…'+v.slice(-4)+
   ' cannot be a verified $VERSE address. Do not sign or send funds.';
  msg.className='check-msg err';
 });
})();
