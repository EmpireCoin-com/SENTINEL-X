import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

const mount=document.getElementById('game');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x9bb9c2);
scene.fog=new THREE.Fog(0x9bb9c2,105,420);
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,900);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd9efff,0x6b6049,2.0));
const sun=new THREE.DirectionalLight(0xffe0ae,2.1);sun.position.set(-90,140,65);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-150;sun.shadow.camera.right=150;sun.shadow.camera.top=150;sun.shadow.camera.bottom=-150;scene.add(sun);
const mat=(color,roughness=1)=>new THREE.MeshStandardMaterial({color,roughness});
const groundMat=mat(0x9b956f),roadMat=mat(0x393d3c),roadEdge=mat(0xc0aa7c),stone=mat(0x857b68),sand=mat(0xc0a77e),white=mat(0xd9d0bb),blue=mat(0x456875),dark=mat(0x202a30),glass=new THREE.MeshStandardMaterial({color:0x6b9ca4,metalness:.2,roughness:.2}),red=mat(0xc34c37),green=mat(0x687b4b);
function box(parent,x,y,z,sx,sy,sz,material,cast=true){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),material);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m}
const floor=new THREE.Mesh(new THREE.PlaneGeometry(900,900),groundMat);floor.rotation.x=-Math.PI/2;floor.position.y=-.12;floor.receiveShadow=true;scene.add(floor);
// Low-poly ridgelines create a recognizable mountain valley.
for(let i=0;i<34;i++){const a=i/34*Math.PI*2,r=245+(i%4)*19,h=38+(i*17%57),rad=24+(i*7%24);const m=new THREE.Mesh(new THREE.ConeGeometry(rad,h,5),i%3===0?stone:sand);m.position.set(Math.cos(a)*r,h/2-2,Math.sin(a)*r);m.rotation.y=i*.71;m.castShadow=true;m.receiveShadow=true;scene.add(m);}
for(let i=0;i<18;i++){const x=-180+i*21;const h=28+(i*13%48);const m=new THREE.Mesh(new THREE.ConeGeometry(19,h,5),i%2?stone:sand);m.position.set(x,h/2-3,-210-(i%3)*18);m.rotation.y=i*.4;scene.add(m);}
// Main asphalt road with shoulders, a gentle bend through the settlement.
const roadPts=[new THREE.Vector3(-230,.02,65),new THREE.Vector3(-150,.02,54),new THREE.Vector3(-65,.02,44),new THREE.Vector3(20,.02,15),new THREE.Vector3(110,.02,-12),new THREE.Vector3(215,.02,-25)];
const curve=new THREE.CatmullRomCurve3(roadPts);for(let i=0;i<roadPts.length-1;i++){const a=roadPts[i],b=roadPts[i+1],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);const segment=box(scene,(a.x+b.x)/2,.02,(a.z+b.z)/2,11,.14,len,roadMat);segment.rotation.y=Math.atan2(dx,dz);}
for(let i=0;i<46;i++){const p=curve.getPoint(i/45);const marker=box(scene,p.x,.14,p.z,1.1,.025,.16,roadEdge,false);marker.rotation.y=Math.atan2(curve.getTangent(i/45).x,curve.getTangent(i/45).z);}
function building(x,z,w,d,h,style=0){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);const base=style%3===0?sand:style%3===1?white:stone;box(g,0,h/2,0,w,h,d,base);box(g,0,h+.25,0,w+1,.5,d+1,style%2?stone:sand);for(let xx=-w/2+1.2;xx<w/2-0.5;xx+=2.7){box(g,xx,h*.58,d/2+.012,.85,1.15,.08,blue,false);box(g,xx,h*.58,-d/2-.012,.85,1.15,.08,blue,false);}box(g,0,.95,d/2+.08,1.25,1.9,.12,dark,false);return g;}
const blocks=[[-120,-10,19,15,8],[-92,-42,16,14,7],[-53,-30,21,17,9],[-18,-55,15,13,7],[28,-54,19,15,8],[65,-72,17,15,9],[112,-55,22,16,10],[146,-83,17,14,7],[-135,100,20,18,9],[-92,117,18,16,8],[-44,102,22,18,10],[8,111,16,16,7],[56,95,20,18,9],[105,102,18,15,8],[145,67,23,18,10],[-172,8,18,17,8]];
blocks.forEach((b,i)=>building(...b,i));
for(let i=0;i<44;i++){const x=-190+(i*47%380),z=-140+(i*83%290);if(Math.abs(z-(-.15*x+28))<15)continue;const trunk=box(scene,x,1.5,z,.55,3,.55,mat(0x65503b));const crown=new THREE.Mesh(new THREE.DodecahedronGeometry(2.3+(i%3),0),i%2?green:mat(0x77845a));crown.position.set(x,4,z);crown.castShadow=true;scene.add(crown);}
// Small roadside props and a signal mast.
for(let i=0;i<12;i++){const x=-165+i*28;box(scene,x,.7,80,1.2,1.4,1.2,stone);box(scene,x,1.5,80,.8,.35,.8,roadEdge);}
const beacon=new THREE.Group();beacon.position.set(168,0,-112);scene.add(beacon);const pole=new THREE.Mesh(new THREE.CylinderGeometry(.35,.5,9,8),dark);pole.position.y=4.5;pole.castShadow=true;beacon.add(pole);const orb=new THREE.Mesh(new THREE.SphereGeometry(1.3,16,12),new THREE.MeshBasicMaterial({color:0x4df5e5}));orb.position.y=9.4;beacon.add(orb);const ring=new THREE.Mesh(new THREE.TorusGeometry(4,.18,8,36),new THREE.MeshBasicMaterial({color:0x55eee0}));ring.rotation.x=Math.PI/2;ring.position.y=.2;beacon.add(ring);
const glow=new THREE.PointLight(0x43d9ce,28,32);glow.position.y=8;beacon.add(glow);
// Character made from simple readable 3D forms.
const player=new THREE.Group();scene.add(player);
const body=new THREE.Mesh(new THREE.CapsuleGeometry(.48,1.05,4,8),blue);body.position.y=1.35;body.castShadow=true;player.add(body);
const head=new THREE.Mesh(new THREE.SphereGeometry(.34,12,10),mat(0xc18e69));head.position.y=2.35;head.castShadow=true;player.add(head);
const pack=box(player,0,1.38,-.48,.68,.82,.3,red);pack.position.z=-.48;
const legL=box(player,-.22,.42,0,.22,.8,.25,dark),legR=box(player,.22,.42,0,.22,.8,.25,dark);
const armL=box(player,-.62,1.42,0,.2,.82,.23,blue),armR=box(player,.62,1.42,0,.2,.82,.23,blue);
// A drivable utility vehicle.
const car=new THREE.Group();scene.add(car);car.position.set(-52,0,26);
box(car,0,.85,0,4.5,1.25,7,red);box(car,0,1.75,-.3,3.9,1.1,3.5,glass);box(car,0,2.35,-.35,4.05,.18,3.7,dark);
for(const x of [-2.25,2.25])for(const z of [-2.2,2.2]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.72,.72,.42,14),dark);wheel.rotation.z=Math.PI/2;wheel.position.set(x,.68,z);wheel.castShadow=true;car.add(wheel);}
box(car,0,.3,3.35,.55,.25,.18,roadEdge,false);car.userData.speed=0;car.userData.yaw=0;
const keys={};let touch={forward:false,back:false,left:false,right:false};let started=false,inCar=false,complete=false,toastTimer=0;
const $=id=>document.getElementById(id);
function toast(s){$('toast').textContent=s;$('toast').style.display='block';toastTimer=2.6;}
function nearCar(){return player.position.distanceTo(car.position)<8;}
function toggleVehicle(){if(!started)return;if(!inCar&&nearCar()){inCar=true;player.visible=false;car.userData.speed=0;toast('VEHICLE CONTROL ENABLED');$('action').innerHTML='EXIT<br>VEHICLE';}else if(inCar){inCar=false;player.visible=true;player.position.copy(car.position).add(new THREE.Vector3(4,0,0));toast('ON FOOT');$('action').innerHTML='ENTER<br>VEHICLE';}}
function action(){if(inCar||nearCar())toggleVehicle();else toast('MOVE CLOSER TO THE VEHICLE');}
$('action').addEventListener('pointerdown',e=>{e.preventDefault();action();});
document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE'&&!e.repeat)action();});
document.addEventListener('keyup',e=>keys[e.code]=false);
document.querySelectorAll('[data-key]').forEach(btn=>{const k=btn.dataset.key;btn.addEventListener('pointerdown',e=>{e.preventDefault();touch[k]=true;btn.setPointerCapture(e.pointerId);});const off=()=>touch[k]=false;btn.addEventListener('pointerup',off);btn.addEventListener('pointercancel',off);btn.addEventListener('lostpointercapture',off);});
function down(code){const alt={KeyW:'ArrowUp',KeyS:'ArrowDown',KeyA:'ArrowLeft',KeyD:'ArrowRight'}[code];return !!keys[code]||!!(alt&&keys[alt]);}
function axis(pos,neg,tpos,tneg){return (down(pos)||tpos?1:0)-(down(neg)||tneg?1:0)}
const clock=new THREE.Clock();let cameraYaw=0;
function update(dt){
 const forward=axis('KeyW','KeyS',touch.forward,touch.back),steer=axis('KeyD','KeyA',touch.right,touch.left);
 if(inCar){
  const throttle=(down('KeyW')||touch.forward?1:0)-(down('KeyS')||touch.back?1:0);
  const brake=down('Space')?1:0;
  car.userData.speed+=throttle*18*dt;car.userData.speed-=brake*25*dt;car.userData.speed*=Math.pow(.985,dt*60);car.userData.speed=THREE.MathUtils.clamp(car.userData.speed,-10,34);
  car.userData.yaw-=steer*dt*(.9+Math.abs(car.userData.speed)*.025)*Math.sign(car.userData.speed||1);
  car.rotation.y=car.userData.yaw;car.position.x+=Math.sin(car.userData.yaw)*car.userData.speed*dt;car.position.z+=Math.cos(car.userData.yaw)*car.userData.speed*dt;
  $('speed').textContent=Math.round(Math.abs(car.userData.speed)*3.6)+' KM/H';$('modeLabel').textContent='VEHICLE // UTILITY 4X4';
  player.position.copy(car.position);
 }else{
  const run=down('ShiftLeft')||down('ShiftRight'),speed=run?10:5.2;
  const input=new THREE.Vector3(steer,0,-forward);
  if(input.lengthSq()>0){input.normalize();const angle=Math.atan2(input.x,input.z);player.rotation.y=THREE.MathUtils.lerp(player.rotation.y,angle,.18);player.position.x+=input.x*speed*dt;player.position.z+=input.z*speed*dt;}
  const moving=input.lengthSq()>0;legL.rotation.x=moving?Math.sin(performance.now()*.012)*.65:0;legR.rotation.x=-legL.rotation.x;armL.rotation.x=-legL.rotation.x*.65;armR.rotation.x=-armL.rotation.x;
  $('speed').textContent= moving?(run?'10':'5')+' KM/H':'0 KM/H';$('modeLabel').textContent='ON FOOT';
 }
 const actor=inCar?car:player;const target=new THREE.Vector3(actor.position.x,actor.position.y+(inCar?3.5:4.2),actor.position.z);
 const behind=new THREE.Vector3(Math.sin(actor.rotation.y)*-10,6.3,Math.cos(actor.rotation.y)*-10);
 const desired=target.clone().add(behind);camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(target);
 const distance=actor.position.distanceTo(beacon.position);
 if(!complete&&distance<12){complete=true;$('objective').textContent='OBJECTIVE COMPLETE';$('missionText').textContent='Signal beacon reached. Free exploration is now available.';toast('MISSION COMPLETE // WELL DONE');}
 if(!inCar&&nearCar())$('hint').textContent='PRESS E / ENTER VEHICLE';else $('hint').textContent=inCar?'WASD / ARROWS DRIVE · E EXIT':'WASD / ARROWS · E ENTER VEHICLE · SHIFT RUN';
 if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('toast').style.display='none';}
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);if(started)update(dt);renderer.render(scene,camera);}
camera.position.set(0,7,14);camera.lookAt(0,0,0);animate();
$('start').addEventListener('click',()=>{$('intro').style.display='none';started=true;player.position.set(-58,0,26);player.rotation.y=Math.PI/2;toast('WELCOME TO THE VALLEY // FIND THE RED 4X4');});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);});
