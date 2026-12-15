function RNG(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
const r=RNG(20261215);
const LIME=new THREE.Color(0xc8ff1e),VERM=new THREE.Color(0xe2481d),CREAM=new THREE.Color(0xeef4df);

const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
const host=document.getElementById('city');let W=host.clientWidth||innerWidth,H=host.clientHeight||innerHeight;
renderer.setSize(W,H);renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=0.9;
host.appendChild(renderer.domElement);

const scene=new THREE.Scene();
scene.background=new THREE.Color(0x04070a);
scene.fog=new THREE.FogExp2(0x06100a,0.0105);
const camera=new THREE.PerspectiveCamera(52,W/H,0.1,600);
const CAM0={x:-3.6,y:4.4,z:24.5};camera.position.set(CAM0.x,CAM0.y,CAM0.z);camera.lookAt(3.6,8.4,-12);

const world=new THREE.Group();scene.add(world);

/* ---------- lights ---------- */
world.add(new THREE.AmbientLight(0x33402a,0.85));
const moon=new THREE.DirectionalLight(0xbfe89a,0.75);moon.position.set(-30,60,-40);world.add(moon);
const rim=new THREE.PointLight(0xc8ff1e,2.4,90);rim.position.set(12,17,-20);world.add(rim);
const chestLight=new THREE.PointLight(0xe2481d,1.6,34);chestLight.position.set(3.6,12.4,-3.6);world.add(chestLight);
const streetGlow=new THREE.PointLight(0xc8ff1e,0.9,60);streetGlow.position.set(0,3,-30);world.add(streetGlow);

/* ---------- glow sprite texture ---------- */
function glowTex(){
 const c=document.createElement('canvas');c.width=c.height=128;
 const x=c.getContext('2d');const g=x.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');
 g.addColorStop(.6,'rgba(255,255,255,.14)');g.addColorStop(1,'rgba(255,255,255,0)');
 x.fillStyle=g;x.fillRect(0,0,128,128);
 return new THREE.CanvasTexture(c);
}
const GT=glowTex();
function glow(color,size,opacity){
 const m=new THREE.SpriteMaterial({map:GT,color,transparent:true,opacity,
  blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
 const s=new THREE.Sprite(m);s.scale.set(size,size,1);return s;
}

/* ---------- sky: stars + horizon bloom ---------- */
{
 const n=1500,pos=new Float32Array(n*3),col=new Float32Array(n*3);
 for(let i=0;i<n;i++){
  const th=r()*Math.PI*2,ph=Math.acos(1-r()*0.92),rad=280;
  pos[i*3]=Math.cos(th)*Math.sin(ph)*rad;
  pos[i*3+1]=Math.cos(ph)*rad*0.62+4;
  pos[i*3+2]=Math.sin(th)*Math.sin(ph)*rad-60;
  const c=r()>0.86?LIME:CREAM,b=0.25+r()*0.75;
  col[i*3]=c.r*b;col[i*3+1]=c.g*b;col[i*3+2]=c.b*b;
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.BufferAttribute(pos,3));
 g.setAttribute('color',new THREE.BufferAttribute(col,3));
 const p=new THREE.Points(g,new THREE.PointsMaterial({size:1.45,vertexColors:true,
  map:GT,transparent:true,opacity:.88,depthWrite:false,sizeAttenuation:true,fog:false}));
 world.add(p);
 const bloom=glow(0x9fe815,175,0.22);bloom.position.set(2,13,-155);world.add(bloom);
 const moonGlow=glow(0xd8f7a8,44,0.5);moonGlow.position.set(-58,80,-185);world.add(moonGlow);
 const moonCore=glow(0xf4ffd8,13,0.95);moonCore.position.copy(moonGlow.position);world.add(moonCore);
}

/* ---------- building facades ---------- */
function facade(seed){
 const rr=RNG(seed);
 const W=256,H=512;
 const c1=document.createElement('canvas');c1.width=W;c1.height=H;
 const c2=document.createElement('canvas');c2.width=W;c2.height=H;
 const a=c1.getContext('2d'),b=c2.getContext('2d');
 const base=8+rr()*10;
 a.fillStyle=`rgb(${base},${base+6},${base+2})`;a.fillRect(0,0,W,H);
 b.fillStyle='#000';b.fillRect(0,0,W,H);
 /* concrete panel noise */
 for(let i=0;i<900;i++){a.fillStyle=`rgba(255,255,255,${rr()*0.035})`;
  a.fillRect(rr()*W,rr()*H,2,2);}
 const cols=15,rows=44,cw=W/cols,ch=H/rows;
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const wx=x*cw+3,wy=y*ch+3,ww=cw-6,wh=ch-6;
  const lit=rr();
  if(lit>0.68){
   const warm=rr()>0.9,bright=0.35+rr()*0.65;
   const col=warm?`rgba(255,${140+rr()*60|0},60,${bright})`
                 :`rgba(${170+rr()*60|0},255,${30+rr()*60|0},${bright})`;
   a.fillStyle=col;a.fillRect(wx,wy,ww,wh);
   b.fillStyle=col;b.fillRect(wx,wy,ww,wh);
   if(rr()>0.6){a.fillStyle='rgba(0,0,0,.45)';a.fillRect(wx,wy+wh*0.55,ww,wh*0.45);
                b.fillStyle='rgba(0,0,0,.45)';b.fillRect(wx,wy+wh*0.55,ww,wh*0.45);}
  }else{
   a.fillStyle=`rgba(120,160,110,${0.05+rr()*0.09})`;a.fillRect(wx,wy,ww,wh);
  }
 }
 const t1=new THREE.CanvasTexture(c1),t2=new THREE.CanvasTexture(c2);
 t1.encoding=THREE.sRGBEncoding;
 return{map:t1,emissiveMap:t2};
}
const facades=[facade(11),facade(23),facade(37),facade(53),facade(71)];
const roofMat=new THREE.MeshStandardMaterial({color:0x0a120a,roughness:.95});
function building(x,z,w,h,d){
 const f=facades[(r()*facades.length)|0];
 const side=new THREE.MeshStandardMaterial({map:f.map,emissiveMap:f.emissiveMap,
  emissive:0xffffff,emissiveIntensity:0.6,roughness:.92,metalness:.08});
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),
  [side,side,roofMat,roofMat,side,side]);
 m.position.set(x,h/2,z);world.add(m);
 /* rooftop beacon / antenna */
 if(r()>0.45){
  const bh=1.5+r()*3.5;
  const ant=new THREE.Mesh(new THREE.CylinderGeometry(.05,.09,bh,5),
   new THREE.MeshStandardMaterial({color:0x1a2418,roughness:.8}));
  ant.position.set(x+(r()-.5)*w*.5,h+bh/2,z+(r()-.5)*d*.5);world.add(ant);
  const bc=glow(r()>0.75?0xe2481d:0xc8ff1e,1.6,0.9);
  bc.position.set(ant.position.x,h+bh+0.2,ant.position.z);world.add(bc);
 }
 if(r()>0.6){ /* setback crown, lit edge */
  const cw=w*0.55,ch=1.2+r()*2.2,cd=d*0.55;
  const crown=new THREE.Mesh(new THREE.BoxGeometry(cw,ch,cd),
   new THREE.MeshStandardMaterial({color:0x0c140c,roughness:.9,
    emissive:0xc8ff1e,emissiveIntensity:0.06}));
  crown.position.set(x,h+ch/2,z);world.add(crown);
  const edge=new THREE.LineSegments(new THREE.EdgesGeometry(crown.geometry),
   new THREE.LineBasicMaterial({color:0xc8ff1e,transparent:true,opacity:.55}));
  edge.position.copy(crown.position);world.add(edge);
 }
 return m;
}
/* avenue districts both sides, receding */
for(let side=-1;side<=1;side+=2){
 let z=20;
 while(z>-165){
  const d=9+r()*10,w=7+r()*7;
  const near=z>-10;
  const h=near?13+r()*15:16+r()*30;
  const x=side*(15.5+r()*4.5+w/2);
  if(!(side>0&&z<14&&z>-30))building(x,z-d/2,w,h,d);
  if(r()>0.35)building(side*(29+r()*12),z-d/2-r()*6,9+r()*9,22+r()*36,10+r()*10);
  z-=d+1.2+r()*3.5;
 }
}
/* far skyline silhouette layer */
for(let i=0;i<26;i++){
 const x=-120+i*9.5+(r()-.5)*5,h=26+r()*46;
 building(x,-185-r()*40,8+r()*7,h,10);
}

/* ---------- avenue: light streams, lane strips, lamp posts ---------- */
{
 const streakGeo=new THREE.BoxGeometry(0.1,0.05,1);
 const streakMat=new THREE.MeshBasicMaterial({color:0xc8ff1e,transparent:true,
  opacity:.65,blending:THREE.AdditiveBlending,depthWrite:false});
 const creamMat=new THREE.MeshBasicMaterial({color:0xf2ffd0,transparent:true,
  opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false});
 const vermMat=new THREE.MeshBasicMaterial({color:0xe2481d,transparent:true,
  opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false});
 for(let i=0;i<190;i++){
  const lane=[-5.6,-2.8,0,2.8,5.6][(r()*5)|0]+(r()-.5)*0.7;
  const z=16-Math.pow(r(),1.35)*175;
  const len=1.6+r()*5.5*(1+Math.max(0,-z)/60);
  const m=new THREE.Mesh(streakGeo,r()>0.88?vermMat:(r()>0.5?streakMat:creamMat));
  m.scale.z=len;m.position.set(lane,0.14+r()*0.1,z);world.add(m);
 }
 /* centre guide line */
 const guide=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.05,190),
  new THREE.MeshBasicMaterial({color:0xc8ff1e,transparent:true,opacity:.75,
   blending:THREE.AdditiveBlending,depthWrite:false}));
 guide.position.set(0,0.1,-72);world.add(guide);
 /* lamp posts */
 const poleMat=new THREE.MeshStandardMaterial({color:0x141c12,roughness:.7,metalness:.4});
 for(let z=14;z>-130;z-=11){
  for(const sx of[-9.8,9.8]){
   const pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.1,6.4,6),poleMat);
   pole.position.set(sx,3.2,z);world.add(pole);
   const arm=new THREE.Mesh(new THREE.BoxGeometry(1.7,.09,.09),poleMat);
   arm.position.set(sx-Math.sign(sx)*0.8,6.35,z);world.add(arm);
   const lamp=glow(0xd9ff7a,4.4,0.85);
   lamp.position.set(sx-Math.sign(sx)*1.6,6.25,z);world.add(lamp);
  }
 }
}

/* ---------- Citizen: volumetric constellation humanoid ---------- */
const citizen=new THREE.Group();
citizen.position.set(3.4,0,-5.0);
citizen.rotation.y=-0.32;
world.add(citizen);
const J={
 pelvis:[0,8.7,0],chest:[0.25,12.3,0.25],neck:[0.35,13.7,0.3],head:[0.55,15.1,0.4],
 shR:[2.0,13.3,0.3],elR:[3.9,15.9,1.1],haR:[5.0,18.9,2.0],
 shL:[-1.8,13.3,0.1],elL:[-4.1,11.5,-0.7],haL:[-5.7,9.7,-1.5],
 hipR:[0.95,8.5,0.1],kneeR:[1.9,4.7,0.9],footR:[2.3,0.3,1.9],
 hipL:[-0.95,8.5,-0.1],kneeL:[-2.1,4.9,-1.0],footL:[-3.0,0.3,-2.4]
};
const segs=[
 ['pelvis','chest',1.38,1500],['chest','neck',1.05,900],
 ['shL','shR',0.95,1100],
 ['shR','elR',0.66,950],['elR','haR',0.52,900],
 ['shL','elL',0.66,950],['elL','haL',0.52,900],
 ['pelvis','hipR',0.9,500],['pelvis','hipL',0.9,500],
 ['hipR','kneeR',0.88,1300],['kneeR','footR',0.62,1150],
 ['hipL','kneeL',0.88,1300],['kneeL','footL',0.62,1150]
];
{
 const pos=[],col=[],siz=[];
 const vA=new THREE.Vector3(),vB=new THREE.Vector3(),vP=new THREE.Vector3(),
       vD=new THREE.Vector3(),vU=new THREE.Vector3(),vW=new THREE.Vector3();
 function pushPoint(p,heat){
  pos.push(p.x,p.y,p.z);
  let c;
  const t=r();
  if(heat>0.78&&t>0.45)c=VERM.clone().lerp(CREAM,(heat-0.78)*2.4);
  else if(t>0.9)c=CREAM.clone();
  else c=LIME.clone().lerp(new THREE.Color(0x2e6b06),r()*0.55);
  const depthShade=0.42+0.58*Math.min(1,Math.max(0,(p.z+2.2)/4.4));
  const b=(0.09+r()*0.32)*depthShade;
  col.push(c.r*b,c.g*b,c.b*b);
  siz.push(0.34+r()*0.95);
 }
 for(const[a,b,rad,n]of segs){
  vA.fromArray(J[a]);vB.fromArray(J[b]);
  vD.subVectors(vB,vA).normalize();
  vU.set(0,1,0);if(Math.abs(vD.y)>0.9)vU.set(1,0,0);
  vW.crossVectors(vD,vU).normalize();vU.crossVectors(vW,vD).normalize();
  for(let i=0;i<n;i++){
   const t=Math.pow(r(),0.92);
   vP.lerpVectors(vA,vB,t);
   const taper=1-0.35*Math.abs(t-0.5)*2*(a==='pelvis'&&b==='chest'?-0.4:1);
   const ang=r()*Math.PI*2;
   const shell=r()>0.42?0.72+0.28*r():Math.sqrt(r())*0.72;
   const rr2=rad*taper*shell;
   vP.addScaledVector(vW,Math.cos(ang)*rr2).addScaledVector(vU,Math.sin(ang)*rr2);
   const heat=Math.max(0,1-vP.distanceTo(new THREE.Vector3(...J.chest))/4.6);
   pushPoint(vP,heat);
  }
 }
 /* head: sphere shell + core */
 const hc=new THREE.Vector3(...J.head);
 for(let i=0;i<1300;i++){
  const th=r()*Math.PI*2,ph=Math.acos(2*r()-1);
  const rad2=r()>0.35?1.18*(0.9+0.14*r()):1.18*Math.cbrt(r());
  vP.set(hc.x+Math.sin(ph)*Math.cos(th)*rad2,
         hc.y+Math.cos(ph)*rad2*1.14,
         hc.z+Math.sin(ph)*Math.sin(th)*rad2);
  pushPoint(vP,0.25);
 }
 /* hands / feet clusters */
 for(const k of['haR','haL','footR','footL']){
  const c=new THREE.Vector3(...J[k]);
  for(let i=0;i<240;i++){
   vP.set(c.x+(r()-.5)*1.15,c.y+(r()-.5)*1.15,c.z+(r()-.5)*1.15);
   pushPoint(vP,k==='haR'?0.55:0.1);
  }
 }
 /* orbiting data dust around body */
 for(let i=0;i<900;i++){
  const ang=r()*Math.PI*2,rad2=3.4+r()*6.5,y=1+r()*17.5;
  vP.set(Math.cos(ang)*rad2*0.82,y,Math.sin(ang)*rad2*0.62);
  pushPoint(vP,0.05);
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('aColor',new THREE.Float32BufferAttribute(col,3));
 g.setAttribute('aSize',new THREE.Float32BufferAttribute(siz,1));
 const mat=new THREE.ShaderMaterial({
  uniforms:{uTex:{value:GT},uScale:{value:640}},
  vertexShader:`
   attribute vec3 aColor;attribute float aSize;varying vec3 vC;
   uniform float uScale;
   void main(){vC=aColor;
    vec4 mv=modelViewMatrix*vec4(position,1.0);
    gl_PointSize=aSize*uScale/-mv.z;
    gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`
   uniform sampler2D uTex;varying vec3 vC;
   void main(){vec4 t=texture2D(uTex,gl_PointCoord);
    gl_FragColor=vec4(vC,t.a);}`,
  transparent:true,depthWrite:false,depthTest:true,
  blending:THREE.AdditiveBlending});
 const pts=new THREE.Points(g,mat);pts.renderOrder=5;citizen.add(pts);window.__ptsMat=mat;

 /* constellation bone lines */
 const lp=[];
 for(const[a,b]of segs){lp.push(...J[a],...J[b]);}
 lp.push(...J.neck,...J.head);
 const lg=new THREE.BufferGeometry();
 lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));
 const lines=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({
  color:0xc8ff1e,transparent:true,opacity:.34,blending:THREE.AdditiveBlending,depthWrite:false}));
 lines.renderOrder=4;citizen.add(lines);
 /* joint nodes */
 for(const k in J){
  const s=glow(k==='chest'?0xff5a26:0xc8ff1e,k==='chest'?2.6:1.1,k==='chest'?0.55:0.38);
  s.position.fromArray(J[k]);s.renderOrder=6;citizen.add(s);
 }
 const handGlow=glow(0xeaffb0,4.2,0.32);handGlow.position.fromArray(J.haR);handGlow.renderOrder=6;citizen.add(handGlow);
 const bodyAura=glow(0x86d40e,24,0.06);bodyAura.position.set(0,10.5,0);bodyAura.renderOrder=3;citizen.add(bodyAura);
}

/* ---------- instrument rings: real torus, occludes front/back ---------- */
function ring(radius,tube,color,x,y,z,rx,ry,rz,emissiveI){
 const m=new THREE.Mesh(new THREE.TorusGeometry(radius,tube,20,180),
  new THREE.MeshStandardMaterial({color:0x140a06,emissive:color,
   emissiveIntensity:emissiveI,roughness:.35,metalness:.25}));
 m.position.set(x,y,z);m.rotation.set(rx,ry,rz);world.add(m);return m;
}
const ringA=ring(6.6,0.23,0xe2481d,3.4,9.6,-5.0,1.18,0.22,0.38,1.7);
const ringB=ring(8.1,0.09,0xc8ff1e,3.4,10.4,-5.0,1.42,-0.3,-0.22,1.35);
const ringC=ring(5.1,0.06,0xc8ff1e,3.4,13.8,-5.0,0.5,0.9,0.7,1.0);
/* ring tick marks */
{
 const tickGeo=new THREE.BoxGeometry(0.09,0.55,0.09);
 const tickMat=new THREE.MeshBasicMaterial({color:0xffd9c9});
 const holder=new THREE.Group();
 holder.position.set(3.4,9.6,-5.0);holder.rotation.set(1.18,0.22,0.38);
 for(let i=0;i<48;i++){
  const a=i/48*Math.PI*2;
  const t=new THREE.Mesh(tickGeo,tickMat);
  t.position.set(Math.cos(a)*6.6,Math.sin(a)*6.6,0);
  t.rotation.z=a+Math.PI/2;t.scale.y=i%4===0?1.7:0.8;
  holder.add(t);
 }
 world.add(holder);
}
/* floating data shards */
{
 const shardMat=new THREE.MeshStandardMaterial({color:0x101a0c,emissive:0xc8ff1e,
  emissiveIntensity:.08,roughness:.4,metalness:.3,flatShading:true});
 for(let i=0;i<10;i++){
  const s=0.16+r()*0.38;
  const m=new THREE.Mesh(new THREE.TetrahedronGeometry(s),shardMat);
  const ang=r()*Math.PI*2,rad2=5.5+r()*8;
  m.position.set(3.4+Math.cos(ang)*rad2,1.5+r()*17,-5.0+Math.sin(ang)*rad2*0.7);
  m.rotation.set(r()*3,r()*3,r()*3);world.add(m);
 }
}

/* ---------- wet floor: mirrored world under dark glass ---------- */
const mirror=world.clone(true);
mirror.scale.y=-1;
mirror.traverse(o=>{o.renderOrder=0;});
scene.add(mirror);
{
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(460,460),
  new THREE.MeshBasicMaterial({color:0x030805,transparent:true,opacity:0.6,
   depthWrite:false}));
 floor.rotation.x=-Math.PI/2;floor.position.set(0,0.02,-70);
 floor.renderOrder=2;scene.add(floor);
 /* street grid etched on glass */
 const pts=[];
 for(let x=-40;x<=40;x+=4)pts.push(x,0.05,26,x,0.05,-180);
 for(let z=24;z>=-180;z-=6)pts.push(-40,0.05,z,40,0.05,z);
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
 const grid=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xc8ff1e,
  transparent:true,opacity:.13,blending:THREE.AdditiveBlending,depthWrite:false}));
 grid.renderOrder=3;scene.add(grid);
 /* citizen contact shadow pool */
 const pool=glow(0x000000,26,0.55);pool.material.blending=THREE.NormalBlending;
 pool.position.set(3.4,0.4,-5.0);pool.scale.set(30,10,1);pool.renderOrder=3;scene.add(pool);
 const poolLime=glow(0x9fe815,30,0.27);poolLime.position.set(3.4,0.5,-5.0);
 poolLime.scale.set(34,12,1);poolLime.renderOrder=3;scene.add(poolLime);
}


/* ---------- living frame: drift, rings, breath ---------- */
const cityReduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let px=0,py=0,tx=0,ty=0,visible=true;
addEventListener('pointermove',e=>{tx=(e.clientX/innerWidth-.5)*2;ty=(e.clientY/innerHeight-.5)*2},{passive:true});
function frame(){
 W=host.clientWidth||innerWidth;H=host.clientHeight||innerHeight;
 const narrow=W<700;
 camera.aspect=W/H;
 camera.position.z=narrow?34:24.5;
 camera.position.x=(narrow?0.6:CAM0.x)+px*1.7;
 camera.position.y=CAM0.y-py*0.9;
 camera.updateProjectionMatrix();
 renderer.setSize(W,H);
 if(window.__ptsMat)window.__ptsMat.uniforms.uScale.value=H*0.6;
}
frame();addEventListener('resize',frame);
new IntersectionObserver(en=>{visible=en[0].isIntersecting}).observe(host);
const clock=new THREE.Clock();
function tick(){
 requestAnimationFrame(tick);
 if(!visible||document.hidden)return;
 const t=clock.getElapsedTime();
 px+=(tx-px)*0.04;py+=(ty-py)*0.04;
 if(!cityReduced){
  ringA.rotation.z=0.38+t*0.11;ringA.rotation.x=1.18+Math.sin(t*0.24)*0.07;
  ringB.rotation.z=-0.22-t*0.07;ringC.rotation.y=0.9+t*0.16;
  citizen.position.y=Math.sin(t*0.55)*0.22;
  citizen.rotation.y=-0.32+Math.sin(t*0.16)*0.05;
  chestLight.intensity=1.6+Math.sin(t*1.7)*0.35;
  camera.position.x=((W<700)?0.6:CAM0.x)+px*1.7+Math.sin(t*0.11)*0.55;
  camera.position.y=CAM0.y-py*0.9+Math.sin(t*0.14)*0.28;
  camera.lookAt(3.6,8.4,-12);
 }
 renderer.render(scene,camera);
}
tick();
window.__cityReady=true;

