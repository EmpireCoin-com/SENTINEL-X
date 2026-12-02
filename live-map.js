const $ = id => document.getElementById(id);
const map = L.map('liveMap',{zoomControl:false}).setView([34,67],6);
L.control.zoom({position:'bottomright'}).addTo(map);
const osm=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'});
const sat=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Tiles © Esri'});
const labels=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Labels © Esri'});
osm.addTo(map);
let layerMode=0, cfg=null, route=[], cumulative=[], totalMeters=0, travelled=0, elapsed=0;
let interval=null,running=false,unitVisible=true,scale=1,stopRemaining=0,activeStop=null;
let checkpointLayers=[],checkpointEvents=new Set(),lastTarget=null;
const targetIcon=L.divIcon({className:'',html:'<div class="live-target"><b>01</b><i></i></div>',iconSize:[48,48],iconAnchor:[24,24]});
const unitIcon=L.divIcon({className:'',html:'<div class="live-unit"><b>03</b></div>',iconSize:[38,38],iconAnchor:[19,19]});
const target=L.marker([34,67],{icon:targetIcon,zIndexOffset:900}).addTo(map);
const unit=L.marker([34,67],{icon:unitIcon,zIndexOffset:800}).addTo(map);
const trace=L.polyline([],{color:'#ff414b',weight:3,opacity:.9}).addTo(map);
const routeLine=L.polyline([],{color:'#dcae53',weight:2,dashArray:'7 7',opacity:.7}).addTo(map);
function say(message){$('message').textContent=message}
function km(a,b){return map.distance(L.latLng(a),L.latLng(b))/1000}
function interpolate(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
function buildDistanceIndex(points){
  cumulative=[0]; totalMeters=0;
  for(let i=1;i<points.length;i++){totalMeters+=map.distance(L.latLng(points[i-1]),L.latLng(points[i]));cumulative.push(totalMeters);}
}
function pointAt(distance){
  if(!route.length)return null;
  const d=Math.max(0,Math.min(distance,totalMeters));
  let lo=0,hi=cumulative.length-1;
  while(lo<hi){const mid=Math.floor((lo+hi)/2);if(cumulative[mid]<d)lo=mid+1;else hi=mid;}
  const i=Math.max(1,lo),a=cumulative[i-1],b=cumulative[i],t=b===a?0:(d-a)/(b-a);
  return interpolate(route[i-1],route[i],t);
}
function routeIndexAt(distance){
  let lo=0,hi=cumulative.length-1;
  while(lo<hi){const mid=Math.floor((lo+hi)/2);if(cumulative[mid]<distance)lo=mid+1;else hi=mid;}
  return Math.max(0,lo);
}
async function roadSegment(a,b){
  const url='https://router.project-osrm.org/route/v1/driving/'+a[1]+','+a[0]+';'+b[1]+','+b[0]+'?overview=full&geometries=geojson';
  const response=await fetch(url);
  if(!response.ok)throw Error('Routing service unavailable');
  const data=await response.json();
  if(data.code!=='Ok'||!data.routes?.[0]?.geometry?.coordinates?.length)throw Error('No road route');
  return data.routes[0].geometry.coordinates.map(c=>[c[1],c[0]]);
}
async function load(){
  try{
    cfg=JSON.parse(localStorage.getItem('sentinelXScenario')||'null');
    if(!cfg||!Array.isArray(cfg.points)||cfg.points.length<2){
      cfg={points:[{latlng:[34.5553,69.2075],speed:40},{latlng:[34.3956,68.8662],speed:55},{latlng:[34.2,68.4],speed:55}],stops:[],checkpoints:[],missionName:'OPERATION NIGHTFALL',briefing:'Default fictional training route in Afghanistan.'};
    }
    const parts=[];
    for(let i=0;i<cfg.points.length-1;i++){
      const a=cfg.points[i].latlng,b=cfg.points[i+1].latlng;
      const segment=await roadSegment(a,b);
      if(parts.length)segment.shift();
      parts.push(...segment);
    }
    route=parts;
    buildDistanceIndex(route);
    if(route.length<2||totalMeters<10)throw Error('Route too short');
    routeLine.setLatLngs(route);
    (cfg.checkpoints||[]).forEach((c,i)=>{
      const label='CP-'+String(i+1).padStart(2,'0');
      const marker=L.marker(c.latlng,{icon:L.divIcon({className:'',html:'<div class="live-checkpoint"><span>▣</span><b>'+label+'</b></div>',iconSize:[76,28],iconAnchor:[38,14]})}).addTo(map).bindTooltip(label+' · '+(c.type||'CHECKPOINT'));
      checkpointLayers.push(marker);
    });
    reset();
    map.fitBounds(routeLine.getBounds().pad(.15));
    $('missionTitle').textContent=cfg.missionName||'PHANTOM-01';
    say((cfg.briefing?cfg.briefing+' · ':'')+'SCENARIO READY · Press START to begin.');
    updateHud();
  }catch(error){
    console.error(error);
    say('Could not load road route. Check your internet connection and make sure the scenario points are valid.');
  }
}
function updateHud(){
  $('elapsed').textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(Math.floor(elapsed%60)).padStart(2,'0');
  $('runState').textContent=running?'IN PROGRESS':(travelled>=totalMeters&&totalMeters>0?'COMPLETED':(travelled>0?'PAUSED':'STANDBY'));
  $('unitState').textContent=activeStop?'TARGET STOPPED':(unitVisible?'FOLLOWING':'UNIT HIDDEN');
  const idx=Math.min(cfg?.points?.length-2||0,Math.max(0,routeIndexAt(travelled)-1));
  const speed=Number(cfg?.points?.[idx]?.speed)||45;
  $('speedRead').textContent=speed+' km/h';
}
function checkEvents(position){
  (cfg.checkpoints||[]).forEach((checkpoint,i)=>{
    if(!checkpointEvents.has(i)&&map.distance(L.latLng(checkpoint.latlng),L.latLng(position))<120){
      checkpointEvents.add(i);
      say('CHECKPOINT '+String(i+1).padStart(2,'0')+' reached · '+(checkpoint.type||'checkpoint')+' · simulated event logged.');
      const element=checkpointLayers[i]?.getElement();
      if(element)element.classList.add('checkpoint-hit');
    }
  });
}
function frame(){
  if(!running)return;
  const dt=scale;
  elapsed+=dt;
  if(activeStop){
    stopRemaining-=dt;
    if(stopRemaining<=0){activeStop=null;stopRemaining=0;say('Planned stop complete. Simulated movement resumed.');}
  }else{
    const idx=Math.min(cfg.points.length-2,Math.max(0,routeIndexAt(travelled)-1));
    const speedKmh=Math.max(5,Math.min(180,Number(cfg.points[idx]?.speed)||45));
    travelled=Math.min(totalMeters,travelled+(speedKmh/3.6)*dt);
    const nextStop=(cfg.stops||[]).find(s=>!s._visited&&map.distance(L.latLng(s.latlng),L.latLng(pointAt(travelled)))<90);
    if(nextStop){nextStop._visited=true;activeStop=nextStop;stopRemaining=Math.max(1,Number(nextStop.minutes)||1)*60;say('Target reached a planned stop. Simulated contact is temporarily paused.');}
  }
  const position=pointAt(travelled);
  if(position){
    target.setLatLng(position);
    if(!lastTarget||map.distance(L.latLng(lastTarget),L.latLng(position))>8){trace.addLatLng(position);lastTarget=position;}
    // The fictional pursuit unit follows a fixed distance behind the target on the same route.
    const unitPosition=pointAt(Math.max(0,travelled-1100));
    unit.setLatLng(unitPosition);
    unit.setOpacity(unitVisible?1:0);
    if(!activeStop)checkEvents(position);
  }
  updateHud();
  if(travelled>=totalMeters&&!activeStop){
    pause();
    $('runState').textContent='COMPLETED';
    $('unitState').textContent='MISSION COMPLETE';
    say('SIMULATION COMPLETE · The fictional route has ended. Reset to replay.');
  }
}
function start(){
  if(running||!route.length||travelled>=totalMeters)return;
  running=true;
  interval=setInterval(frame,1000);
  updateHud();
  say('Simulation started. Target and pursuit unit are moving along the fictional route.');
}
function pause(){
  if(interval)clearInterval(interval);
  interval=null;running=false;updateHud();
}
function reset(){
  pause();travelled=0;elapsed=0;activeStop=null;stopRemaining=0;checkpointEvents.clear();lastTarget=null;
  (cfg?.stops||[]).forEach(s=>{delete s._visited;});
  checkpointLayers.forEach(marker=>{const el=marker.getElement();if(el)el.classList.remove('checkpoint-hit');});
  if(route.length){const p=route[0];target.setLatLng(p);unit.setLatLng(p);trace.setLatLngs([p]);lastTarget=p;}
  $('elapsed').textContent='00:00';updateHud();say('Scenario reset. Press START to begin.');
}
$('start').onclick=start;
$('pause').onclick=pause;
$('reset').onclick=reset;
$('timeScale').onchange=e=>{scale=Number(e.target.value)||1;say('Simulation time scale set to '+scale+'×.');};
$('hideUnit').onclick=()=>{unitVisible=!unitVisible;$('hideUnit').textContent=unitVisible?'HIDE UNIT':'SHOW UNIT';unit.setOpacity(unitVisible?1:0);updateHud();};
$('layers').onclick=()=>{
  layerMode=(layerMode+1)%3;
  [osm,sat,labels].forEach(layer=>{if(map.hasLayer(layer))map.removeLayer(layer);});
  if(layerMode===0)osm.addTo(map);
  if(layerMode===1)sat.addTo(map);
  if(layerMode===2){sat.addTo(map);labels.addTo(map);}
};
load();