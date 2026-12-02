import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

const $=id=>document.getElementById(id);
const mount=$('game');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x080f17);
scene.fog=new THREE.FogExp2(0x080f17,.009);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,650);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x9aafc6,0x151b20,.72));
const moon=new THREE.DirectionalLight(0x9db9d8,1.15);moon.position.set(-55,90,30);moon.castShadow=true;moon.shadow.mapSize.set(2048,2048);moon.shadow.camera.left=-100;moon.shadow.camera.right=100;moon.shadow.camera.top=100;moon.shadow.camera.bottom=-100;scene.add(moon);
const fill=new THREE.AmbientLight(0x50606c,.22);scene.add(fill);
const mat=(color,roughness=.9,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
function textureCanvas(draw,w=512,h=512){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw(x,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;}
const concreteTex=textureCanvas((c,w,h)=>{c.fillStyle='#77766e';c.fillRect(0,0,w,h);for(let i=0;i<15000;i++){const v=75+Math.random()*90;c.fillStyle='rgba('+v+','+v+','+(v-5)+','+(Math.random()*.18)+')';c.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*3,1+Math.random()*3);}for(let i=0;i<90;i++){c.strokeStyle='rgba(25,29,29,.13)';c.beginPath();let x=Math.random()*w,y=Math.random()*h;c.moveTo(x,y);c.lineTo(x+(Math.random()-.5)*40,y+Math.random()*90);c.stroke();}});
const asphaltTex=textureCanvas((c,w,h)=>{c.fillStyle='#252b2d';c.fillRect(0,0,w,h);for(let i=0;i<26000;i++){let v=30+Math.random()*45;c.fillStyle='rgba('+v+','+(v+2)+','+(v+3)+','+(Math.random()*.35)+')';c.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()*2);}});
const wallMat=new THREE.MeshStandardMaterial({map:concreteTex,color:0xb0ada2,roughness:1});
const asphaltMat=new THREE.MeshStandardMaterial({map:asphaltTex,color:0xaaaaaa,roughness:.92});
const darkMat=mat(0x12191d,.72),metalMat=mat(0x343d42,.45,.72),clothMat=mat(0x202d31,1),bootMat=mat(0x111719,.95),skinMat=mat(0x806b58,.95);
const glassMat=new THREE.MeshStandardMaterial({color:0x172a32,metalness:.55,roughness:.22});
const warmWindow=new THREE.MeshStandardMaterial({color:0xffd69a,emissive:0xffa94d,emissiveIntensity:1.35,roughness:.35});
const coldWindow=new THREE.MeshStandardMaterial({color:0x203b49,emissive:0x0b2434,emissiveIntensity:.5,roughness:.4});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(600,600),mat(0x252b2b,1));ground.rotation.x=-Math.PI/2;ground.position.y=-.16;ground.receiveShadow=true;scene.add(ground);
function box(parent,x,y,z,sx,sy,sz,material,cast=true){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),material);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;}
function cylinder(parent,x,y,z,rt,rb,h,material,seg=12){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;}
function addBuilding(x,z,w,d,h,seed){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 const base=box(g,0,h/2,0,w,h,d,wallMat);base.material=wallMat;
 const roof=box(g,0,h+.18,0,w+.45,.36,d+.45,mat(0x484b47));roof.castShadow=true;
 const floors=Math.max(2,Math.floor(h/3.1));
 for(let floor=0;floor<floors;floor++){
  const y=1.35+floor*2.85;
  for(let col=0;col<Math.floor(w/2.4);col++){
   const wx=-w/2+1.25+col*2.4;
   for(const side of [-1,1]){
    const win=box(g,wx,y,side*(d/2+.025),.86,1.25,.07,Math.random()>.58?warmWindow:coldWindow,false);
    if(seed%3===0&&floor===0)box(g,wx,y-.75,side*(d/2+.07),1.12,.12,.16,metalMat,false);
   }
  }
 }
 // Roof parapet and rooftop service details
 for(const side of [-1,1])box(g,side*(w/2-.12),h+.48,0,.24,.55,d,mat(0x686960));
 box(g,0,h+.55,0,Math.min(3,w*.22),.8,Math.min(3,d*.2),mat(0x565c5b));
 if(seed%3===0){const tank=cylinder(g,w*.23,h+1.2,-d*.2,.8,.8,1.2,mat(0x41494b));tank.rotation.z=Math.PI/2;}
 return g;
}
// Street grid, asphalt lanes and narrow pedestrian alleys.
const road1=box(scene,0,-.045,0,19,.13,470,asphaltMat,false);
const road2=box(scene,0,-.04,0,470,.13,16,asphaltMat,false);
const laneMat=mat(0xb7a77d,.85);
for(let z=-220;z<230;z+=15)box(scene,0,.035,z,.13,.025,5,laneMat,false);
for(let x=-220;x<230;x+=15)box(scene,x,.035,0,5,.025,.13,laneMat,false);
for(let x=-195;x<=195;x+=39){for(let z=-195;z<=195;z+=39){if(Math.abs(x)<24||Math.abs(z)<22)continue;addBuilding(x,z,18+Math.random()*7,17+Math.random()*6,10+Math.random()*16,Math.floor(Math.random()*10));}}
// Alley walls and side streets add layered depth.
for(let i=0;i<16;i++){const x=-185+i*24;box(scene,x,2.4,-22,18,4.8,.8,mat(0x444743));box(scene,x,2.4,22,18,4.8,.8,mat(0x444743));}
const puddleMat=new THREE.MeshPhysicalMaterial({color:0x17272b,roughness:.13,metalness:.25,clearcoat:1,clearcoatRoughness:.08});
for(let i=0;i<45;i++){const p=new THREE.Mesh(new THREE.CircleGeometry(1+Math.random()*2.5,20),puddleMat);p.rotation.x=-Math.PI/2;p.scale.set(1+Math.random()*2,.45+Math.random(),1);p.position.set((Math.random()-.5)*390,.012,(Math.random()-.5)*390);scene.add(p);}
// Street lamps with warm pools of light.
const lampMat=mat(0x30383a,.5,.65);
for(let i=0;i<18;i++){const x=-170+i*20;for(const side of [-1,1]){const z=side*13;cylinder(scene,x,3.1,z,.12,.16,6.2,lampMat);const arm=box(scene,x+.65,6.1,z,.9,.12,.12,lampMat);const bulb=new THREE.PointLight(0xffc887,13,22,2);bulb.position.set(x+.8,5.9,z);scene.add(bulb);const cap=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),new THREE.MeshBasicMaterial({color:0xffd9a5}));cap.position.copy(bulb.position);scene.add(cap);}}
for(let i=0;i<22;i++){const x=(Math.random()-.5)*370,z=(Math.random()-.5)*370;if(Math.abs(x)<17||Math.abs(z)<17)continue;const car=new THREE.Group();car.position.set(x,0,z);car.rotation.y=Math.random()*Math.PI*2;scene.add(car);const body=mat([0x343b40,0x55534d,0x242d34,0x4a3932][i%4],.55,.2);box(car,0,.65,0,3.4,1.1,6,body);box(car,0,1.38,-.15,2.8,.85,2.9,glassMat);for(const sx of [-1.7,1.7])for(const sz of [-2,2]){const wheel=cylinder(car,sx,.5,sz,.48,.48,.28,bootMat,12);wheel.rotation.z=Math.PI/2;}}
// Player character with layered clothing, pack, belt, boots and head covering.
const player=new THREE.Group();scene.add(player);
const torso=box(player,0,1.45,0,.82,1.12,.48,clothMat);torso.material=clothMat;
const vest=box(player,0,1.48,.26,.72,.82,.12,mat(0x35413d));box(player,0,1.12,.34,.75,.13,.12,metalMat);
for(const x of [-.25,.25]){box(player,x,1.52,.34,.17,.23,.08,mat(0x596052));}
const head=new THREE.Mesh(new THREE.SphereGeometry(.29,16,12),skinMat);head.position.set(0,2.25,0);head.castShadow=true;player.add(head);
const hood=new THREE.Mesh(new THREE.SphereGeometry(.315,16,12,0,Math.PI*2,0,Math.PI*.58),mat(0x182226));hood.position.set(0,2.3,-.025);hood.castShadow=true;player.add(hood);
box(player,0,2.22,.255,.43,.12,.07,mat(0x0b1317));
const pack=box(player,0,1.52,-.34,.65,.85,.28,mat(0x303b35));pack.castShadow=true;
const legL=box(player,-.23,.48,0,.28,.88,.32,mat(0x28332f)),legR=box(player,.23,.48,0,.28,.88,.32,mat(0x28332f));
const bootL=box(player,-.23,.12,.08,.31,.22,.48,bootMat),bootR=box(player,.23,.12,.08,.31,.22,.48,bootMat);
const armL=box(player,-.53,1.45,0,.23,.9,.25,clothMat),armR=box(player,.53,1.45,0,.23,.9,.25,clothMat);
player.position.set(-7,0,78);player.rotation.y=Math.PI;
const intelSpots=[new THREE.Vector3(-62,0,44),new THREE.Vector3(72,0,-58),new THREE.Vector3(112,0,112)];
const intelObjects=[];
intelSpots.forEach((p,i)=>{const g=new THREE.Group();g.position.copy(p);scene.add(g);const caseBody=box(g,0,.55,0,1.15,.8,.75,mat(0x273b3b,.48,.4));box(g,0,.98,0,.5,.1,.8,metalMat);const led=new THREE.Mesh(new THREE.SphereGeometry(.12,12,8),new THREE.MeshBasicMaterial({color:0x63e7dc}));led.position.set(0,1.08,.4);g.add(led);const ring=new THREE.Mesh(new THREE.TorusGeometry(1.1,.035,8,40),new THREE.MeshBasicMaterial({color:0x56dcd0}));ring.rotation.x=Math.PI/2;ring.position.y=.08;g.add(ring);const light=new THREE.PointLight(0x55d9d1,4,9);light.position.y=1.4;g.add(light);g.userData={index:i,collected:false};intelObjects.push(g);});
const extraction=new THREE.Group();extraction.position.set(165,0,-160);scene.add(extraction);const exRing=new THREE.Mesh(new THREE.TorusGeometry(5,.18,10,48),new THREE.MeshBasicMaterial({color:0x69e0bd}));exRing.rotation.x=Math.PI/2;exRing.position.y=.15;extraction.add(exRing);cylinder(extraction,0,1.4,0,.15,.15,2.8,mat(0x394c4a));const exLight=new THREE.PointLight(0x4ce0b3,12,25);exLight.position.y=3;extraction.add(exLight);const exOrb=new THREE.Mesh(new THREE.SphereGeometry(.45,16,12),new THREE.MeshBasicMaterial({color:0x76f4c2}));exOrb.position.y=3;extraction.add(exOrb);
// Fictional patrol characters follow short routes; they are awareness obstacles, not combatants.
function makeGuard(x,z,phase){const g=new THREE.Group();scene.add(g);g.position.set(x,0,z);const uniform=mat(0x3b4546);box(g,0,1.35,0,.72,1.05,.42,uniform);const h=new THREE.Mesh(new THREE.SphereGeometry(.25,12,10),mat(0x947b65));h.position.y=2.05;g.add(h);box(g,0,2.08,.19,.36,.1,.06,darkMat);box(g,0,1.35,-.27,.5,.72,.2,mat(0x252f30));const a=box(g,-.48,1.35,0,.18,.72,.2,uniform),b=box(g,.48,1.35,0,.18,.72,.2,uniform);return {group:g,phase,home:new THREE.Vector3(x,0,z),a,b};}
const guards=[makeGuard(-88,4,0),makeGuard(48,-8,2),makeGuard(96,84,4),makeGuard(-130,-78,1)];
const keys={};const touch={forward:false,back:false,left:false,right:false};let started=false,completed=false,intelCount=0,exposure=0,toastTimer=0,satVisible=false;
function toast(s){$('toast').textContent=s;$('toast').style.display='block';toastTimer=2.5;}
function down(code){return !!keys[code];}
function axis(pos,neg,tpos,tneg){return (down(pos)||tpos?1:0)-(down(neg)||tneg?1:0);}
function nearestIntel(){let best=null,dist=4.2;for(const g of intelObjects){if(g.userData.collected)continue;const d=player.position.distanceTo(g.position);if(d<dist){best=g;dist=d;}}return best;}
function interact(){if(!started||completed)return;const item=nearestIntel();if(item){item.userData.collected=true;item.visible=false;intelCount++;$('intel').textContent=intelCount+' / 3';$('task'+intelCount).classList.add('done');$('task'+intelCount).textContent='✓ Intelligence fragment 0'+intelCount+' secured';toast('INTELLIGENCE FRAGMENT '+intelCount+' SECURED');if(intelCount===3){$('objective').textContent='REACH THE EXTRACTION ZONE';$('missionText').textContent='All fragments recovered. Reach the green extraction marker.';$('task4').textContent='○ Reach extraction zone';}return;}if(player.position.distanceTo(extraction.position)<9){if(intelCount===3){completed=true;$('objective').textContent='OPERATION COMPLETE';$('missionText').textContent='All intelligence fragments delivered. Shadow Trace successfully completed.';$('task4').classList.add('done');$('task4').textContent='✓ Extraction complete';toast('OPERATION SHADOW TRACE // COMPLETE');}else toast('EXTRACTION LOCKED // INTEL '+intelCount+'/3');return;}toast('NO INTERACTION // MOVE CLOSER TO A MARKED OBJECT');}
$('action').addEventListener('pointerdown',e=>{e.preventDefault();interact();});
document.addEventListener('keydown',e=>{keys[e.code]=true;if((e.code==='KeyE'||e.code==='KeyF')&&!e.repeat)interact();if(e.code==='KeyM'&&!e.repeat){satVisible=!satVisible;$('sat').style.display=satVisible?'block':'none';}});
document.addEventListener('keyup',e=>keys[e.code]=false);
document.querySelectorAll('[data-key]').forEach(btn=>{const k=btn.dataset.key;btn.addEventListener('pointerdown',e=>{e.preventDefault();touch[k]=true;btn.setPointerCapture(e.pointerId);});const off=()=>touch[k]=false;btn.addEventListener('pointerup',off);btn.addEventListener('pointercancel',off);btn.addEventListener('lostpointercapture',off);});
const clock=new THREE.Clock();let cameraYaw=0;
function drawSatellite(){const c=$('sat'),ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.fillStyle='#0a171b';ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle='#37565a';ctx.lineWidth=2;for(let i=0;i<9;i++){ctx.beginPath();ctx.moveTo(0,i*28);ctx.lineTo(220,i*28);ctx.stroke();ctx.beginPath();ctx.moveTo(i*28,0);ctx.lineTo(i*28,220);ctx.stroke();}ctx.fillStyle='#9b9c83';for(let i=0;i<35;i++){ctx.fillRect((i*47)%205,(i*71)%205,7,5);}const px=110+player.position.x*.32,pz=110+player.position.z*.32;ctx.fillStyle='#6ee6d8';ctx.beginPath();ctx.arc(px,pz,5,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#6ee6d8';ctx.beginPath();ctx.arc(px,pz,10,0,Math.PI*2);ctx.stroke();intelObjects.forEach(g=>{if(!g.userData.collected){ctx.fillStyle='#e6bf78';ctx.fillRect(110+g.position.x*.32-3,110+g.position.z*.32-3,6,6);}});ctx.fillStyle='#71edb9';ctx.beginPath();ctx.arc(110+extraction.position.x*.32,110+extraction.position.z*.32,4,0,7);ctx.fill();}
function update(dt){
 if(!started)return;
 const f=axis('KeyW','KeyS',touch.forward,touch.back),s=axis('KeyD','KeyA',touch.right,touch.left);
 const input=new THREE.Vector3(s,0,-f);
 if(input.lengthSq()>0){input.normalize();const run=down('ShiftLeft')||down('ShiftRight');const speed=run?8.8:4.6;const angle=Math.atan2(input.x,input.z);player.rotation.y=THREE.MathUtils.lerp(player.rotation.y,angle,.2);const nx=player.position.x+input.x*speed*dt,nz=player.position.z+input.z*speed*dt;player.position.x=THREE.MathUtils.clamp(nx,-225,225);player.position.z=THREE.MathUtils.clamp(nz,-225,225);legL.rotation.x=Math.sin(performance.now()*.012)*(run?.85:.48);legR.rotation.x=-legL.rotation.x;armL.rotation.x=-legL.rotation.x*.55;armR.rotation.x=-armL.rotation.x;}
 else{legL.rotation.x*=.8;legR.rotation.x*=.8;armL.rotation.x*=.8;armR.rotation.x*=.8;}
 // Patrol routes and a simple awareness meter.
 let detected=false;
 guards.forEach((guard,i)=>{const t=performance.now()*.00022+guard.phase;const gx=guard.home.x+Math.sin(t)*15,gz=guard.home.z+Math.cos(t*.7)*9;const g=guard.group;g.position.x=THREE.MathUtils.lerp(g.position.x,gx,.025);g.position.z=THREE.MathUtils.lerp(g.position.z,gz,.025);const dx=player.position.x-g.position.x,dz=player.position.z-g.position.z,dist=Math.hypot(dx,dz);const face=Math.atan2(dx,dz);g.rotation.y=THREE.MathUtils.lerp(g.rotation.y,face,.025);guard.a.rotation.x=Math.sin(t*8)*.22;guard.b.rotation.x=-guard.a.rotation.x;if(dist<13){const toward=Math.cos(face-g.rotation.y);if(toward>.1)detected=true;}});
 if(detected)exposure=Math.min(100,exposure+dt*23);else exposure=Math.max(0,exposure-dt*12);
 $('exposure').textContent=exposure>65?'HIGH':exposure>25?'ELEVATED':'LOW';$('exposure').style.color=exposure>65?'#ff9b7b':exposure>25?'#e7c77d':'#79d8d2';
 const target=player.position.clone().add(new THREE.Vector3(0,2.4,0));const behind=new THREE.Vector3(Math.sin(player.rotation.y)*-8,4.3,Math.cos(player.rotation.y)*-8);camera.position.lerp(target.clone().add(behind),1-Math.pow(.001,dt));camera.lookAt(target);
 intelObjects.forEach((g,i)=>{if(!g.userData.collected){g.rotation.y+=dt*.55;g.children[2].rotation.z+=dt*.8;}});
 extraction.rotation.y+=dt*.2;
 if(intelCount===3&&player.position.distanceTo(extraction.position)<9&&!completed)toast('EXTRACTION POINT // PRESS E');
 if(exposure>95){exposure=35;player.position.set(-7,0,78);toast('PATROL ALERT // RESET TO SAFE SECTOR');}
 if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('toast').style.display='none';}
 if(satVisible)drawSatellite();
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);update(dt);renderer.render(scene,camera);}
camera.position.set(-7,6,90);camera.lookAt(player.position);animate();
$('start').addEventListener('click',()=>{$('intro').style.display='none';started=true;toast('SHADOW TRACE ACTIVE // RECOVER 3 INTEL FRAGMENTS');});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);});
