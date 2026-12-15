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
 {name:'Meridian Rows',note:'Avenue frontage, first light, densest waking ground.',pop:1480,asc:96,ret:41},
 {name:'Lantern Quarter',note:'Warm windows, slow streets, patient ageing.',pop:1210,asc:74,ret:35},
 {name:'Signal Heights',note:'Antenna crowns above a restless skyline.',pop:1045,asc:88,ret:29},
 {name:'Vermilion Crossing',note:'Absorb rumours gather at busy corners.',pop:980,asc:61,ret:52},
 {name:'Quiet Blocks',note:'Dormant rows awaiting a first sunrise.',pop:860,asc:22,ret:9},
 {name:'Archive Steps',note:'Census clerks keep careful ledgers here.',pop:745,asc:57,ret:26},
 {name:'North Yards',note:'Wide plots, sparse lamps, long shadows.',pop:690,asc:31,ret:14},
 {name:'Glass Canal',note:'Reflections double every waking figure.',pop:640,asc:49,ret:21},
 {name:'Ember Market',note:'Retirement talk trades like currency.',pop:585,asc:44,ret:47},
 {name:'Pale Gardens',note:'Slow growth, generous light, calm census.',pop:520,asc:38,ret:12},
 {name:'Iron Arcade',note:'Sentient crowds beneath vaulted signs.',pop:470,asc:52,ret:18},
 {name:'Far Verge',note:'Edge plots facing open data weather.',pop:405,asc:19,ret:7}
];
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
  const d=DISTRICTS[sel];
  if(panel)panel.innerHTML=
   '<div class="dnum">District '+String(sel+1).padStart(2,'0')+' · Preview census</div>'+
   '<h3>'+d.name+'</h3><p>'+d.note+'</p>'+
   '<div class="dstats"><div><div class="v">'+d.pop.toLocaleString('en-US')+'</div><div class="l">Simulated residents</div></div>'+
   '<div><div class="v">'+d.asc+'</div><div class="l">Simulated Ascendant</div></div>'+
   '<div><div class="v">'+d.ret+'</div><div class="l">Simulated retired</div></div></div>'+
   '<p class="mono" style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--faint)">Simulation only. Residence begins at mint.</p>';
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
 const input=$('#checkInput'),msg=$('#checkMsg'),card=$('#previewCard');
 function preview(addr){
  const seed=hashStr(addr.toLowerCase()),r=RNG(seed);
  const district=DISTRICTS[(r()*12)|0];
  const serial=1+((r()*10000)|0);
  const glow=40+((r()*60)|0);
  card.innerHTML=
   '<div class="pc-head"><span>Preview result · Simulation</span><b>No seat promised</b></div>'+
   '<canvas id="previewCanvas" aria-label="Preview Citizen figure"></canvas>'+
   '<div class="preview-meta">'+
   '<div><div class="v">Nº '+String(serial).padStart(4,'0')+'</div><div class="l">Preview serial</div></div>'+
   '<div><div class="v">'+district.name+'</div><div class="l">Preview district</div></div>'+
   '<div><div class="v">Dormant · '+glow+'</div><div class="l">Birth stage · glow index</div></div>'+
   '</div>'+
   '<p style="color:var(--muted);margin:16px 0 0">A deterministic sketch from a wallet address, drawn locally. '+
   'Ageing would begin at mint: Awakened near day 7, Sentient near day 21, Ascendant near day 45.</p>';
  paintFigure($('#previewCanvas'),'dormant',seed);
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
 const demo=$('#checkDemo');
 if(demo)demo.addEventListener('click',()=>{
  input.value='0x'+Array.from({length:40},()=>'0123456789abcdef'[(Math.random()*16)|0]).join('');
  form.requestSubmit();
 });
})();

/* ---------- registry ---------- */
(function(){
 const grid=$('#regGrid');if(!grid)return;
 const search=$('#regSearch'),countEl=$('#regCount');
 const stageKeys=Object.keys(STAGES);
 const citizens=[];
 const r=RNG(20261215);
 for(let i=0;i<48;i++){
  const stage=stageKeys[Math.min(3,(Math.pow(r(),1.5)*4)|0)];
  citizens.push({
   serial:1+((r()*10000)|0),stage,
   district:DISTRICTS[(r()*12)|0].name,
   age:stage==='dormant'?(r()*7)|0:stage==='awakened'?7+((r()*14)|0):
        stage==='sentient'?21+((r()*24)|0):45+((r()*40)|0),
   seed:(r()*1e9)|0
  });
 }
 citizens.sort((a,b)=>a.serial-b.serial);
 let filter='all';
 function figureSVG(c){
  const st=STAGES[c.stage],J=joints(c.stage),rr=RNG(c.seed);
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
  return '<svg viewBox="0 0 200 170" role="img" aria-label="Simulated '+st.label+' Citizen">'+
   '<rect width="200" height="170" fill="#070d08"/>'+lines+dots+
   '<circle cx="'+J.chest[0]*200+'" cy="'+J.chest[1]*170+'" r="4" fill="'+st.core+'"/></svg>';
 }
 function render(){
  const q=(search.value||'').trim().toLowerCase();
  const list=citizens.filter(c=>
   (filter==='all'||c.stage===filter)&&
   (!q||String(c.serial).includes(q)||c.district.toLowerCase().includes(q)||
    STAGES[c.stage].label.toLowerCase().includes(q)));
  grid.innerHTML=list.map(c=>
   '<article class="citizen"><div class="serial"><span>Citizen</span><b>Nº '+String(c.serial).padStart(4,'0')+'</b></div>'+
   figureSVG(c)+'<h3>'+STAGES[c.stage].label+'</h3><p>'+c.district+'</p>'+
   '<div class="cmeta"><span>Simulated age '+c.age+'d</span><span>Preview</span></div></article>'
  ).join('')||'<p style="color:var(--muted)">No simulated Citizen matches a search yet. Clear a filter and browse again.</p>';
  if(countEl)countEl.textContent=list.length+' simulated Citizens shown · preview registry, mint not open';
 }
 $$('#regFilters .chip').forEach(ch=>ch.addEventListener('click',()=>{
  filter=ch.dataset.filter;
  $$('#regFilters .chip').forEach(c=>c.classList.toggle('on',c===ch));
  render();
 }));
 search.addEventListener('input',render);
 render();
})();
