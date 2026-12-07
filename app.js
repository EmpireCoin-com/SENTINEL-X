const $ = id => document.getElementById(id);
const map = L.map('map', { zoomControl:false, worldCopyJump:true }).setView([33.8,67.4],6);
L.control.zoom({position:'bottomright'}).addTo(map);

const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'});
const imagery = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Tiles © Esri'});
const labels = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Labels © Esri'});
imagery.addTo(map);
let activeLayer='satellite';

const waypoints=[[69.2075,34.5553],[68.4269,33.5539],[65.7101,31.6289]];
let roadPath=[[34.5553,69.2075],[34.48,69.12],[34.38,69.03],[34.25,68.95],[34.12,68.86],[33.98,68.77],[33.82,68.68],[33.68,68.57],[33.5539,68.4269],[33.43,68.24],[33.30,68.05],[33.12,67.85],[32.95,67.63],[32.78,67.41],[32.58,67.16],[32.38,66.91],[32.17,66.67],[31.96,66.42],[31.78,66.18],[31.62,65.94],[31.50,65.70],[31.6289,65.7101]];
let routeIndex=0, timer=null, elapsed=0, running=false, unitVisible=true, satelliteOnly=false, stopTicks=0, roadReady=false;
let targetMarker,unitMarker,trailLine,unitLine,trail=[];
const targetIcon=L.divIcon({className:'marker-wrap',html:'<div class="gps-target"><span class="gps-cross"></span><b>01</b><i></i></div>',iconSize:[48,48],iconAnchor:[24,24]});
const unitIcon=L.divIcon({className:'marker-wrap',html:'<div class="gps-unit"><b>03</b></div>',iconSize:[38,38],iconAnchor:[19,19]});
targetMarker=L.marker(roadPath[0],{icon:targetIcon,zIndexOffset:900}).addTo(map).bindTooltip('TARGET 01 · FICTIONAL',{direction:'top'});
unitMarker=L.marker(roadPath[0],{icon:unitIcon,zIndexOffset:700}).addTo(map).bindTooltip('PURSUER 03 · FICTIONAL',{direction:'top'});
trailLine=L.polyline([roadPath[0]],{color:'#ff414b',weight:4,opacity:.95});
unitLine=L.polyline([roadPath[0]],{color:'#43d3dc',weight:2,opacity:.8,dashArray:'5 7'});
map.setView([33.8,67.4],6);

function addFeed(message){
 const row=document.createElement('div');row.className='feed-entry';
 const time=document.createElement('time');time.textContent=new Date().toISOString().slice(11,19);
 const span=document.createElement('span');span.textContent=message;row.append(time,span);$('eventFeed').prepend(row);
 while($('eventFeed').children.length>7)$('eventFeed').lastElementChild.remove();
}
function setLayer(mode){
 if(map.hasLayer(osm))map.removeLayer(osm);
 if(map.hasLayer(imagery))map.removeLayer(imagery);
 if(map.hasLayer(labels))map.removeLayer(labels);
 if(mode==='satellite'||mode==='hybrid')imagery.addTo(map);
 if(mode==='map')osm.addTo(map);
 if(mode==='hybrid')labels.addTo(map);
 activeLayer=mode;
 [['mapLayer','map'],['satLayer','satellite'],['hybridLayer','hybrid']].forEach(([id,key])=>$(id).classList.toggle('selected',mode===key));
}
async function loadRoadRoute(){
 try{
  const coords=waypoints.map(p=>p.join(',')).join(';');
  const url='https://router.project-osrm.org/route/v1/driving/'+coords+'?overview=full&geometries=geojson&steps=false';
  const response=await fetch(url);
  if(!response.ok)throw new Error('Routing service unavailable');
  const data=await response.json();
  if(data.code!=='Ok'||!data.routes?.[0]?.geometry?.coordinates?.length)throw new Error('No road route');
  roadPath=data.routes[0].geometry.coordinates.map(([lon,lat])=>[lat,lon]);
  roadReady=true;
  resetMarkers();
  addFeed('Road network loaded: fictional scenario aligned to mapped main roads.');
 }catch(error){
  roadReady=false;
  addFeed('Road routing unavailable. Using illustrative fallback path; it may not follow every road bend.');
 }
}
function resetMarkers(){
 routeIndex=0;trail=[roadPath[0]];trailLine.setLatLngs(trail);unitLine.setLatLngs([roadPath[0]]);
 targetMarker.setLatLng(roadPath[0]);unitMarker.setLatLng(roadPath[0]);
}
function km(a,b){return map.distance(L.latLng(a),L.latLng(b))/1000;}
function update(){
 const p=roadPath[Math.min(routeIndex,roadPath.length-1)];
 const lag=Math.max(0,routeIndex-14),u=roadPath[lag];
 targetMarker.setLatLng(p);unitMarker.setLatLng(u);
 unitMarker.setOpacity(unitVisible&&!satelliteOnly?1:0);
 if(!trail.length||km(trail[trail.length-1],p)>.03){trail.push(p);if(trail.length>18)trail.shift();trailLine.setLatLngs(trail);}
 unitLine.setLatLngs(roadPath.slice(Math.max(0,lag-8),lag+1));
 $('rangeValue').textContent=unitVisible&&!satelliteOnly?km(p,u).toFixed(2):'—';
 $('targetSpeed').textContent=running?'65':'0';
 $('unitSpeed').textContent=unitVisible&&!satelliteOnly?(running?'72':'0'):'—';
 $('simTime').textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(elapsed%60).padStart(2,'0');
 $('confidence').textContent=roadReady?'96%':'82%';$('confidenceBar').style.width=roadReady?'96%':'82%';
 $('mapCoordinates').textContent=Math.abs(p[0]).toFixed(4)+'° N / '+p[1].toFixed(4)+'° E';
 $('sector').textContent=p[0]>34.1?'KABUL CORRIDOR':p[0]>33.1?'CENTRAL HIGHWAY':'SOUTHERN HIGHWAY';
 $('heading').textContent=routeIndex?'SOUTHWEST':'—';
 $('movement').textContent=stopTicks>0?'TEMPORARY STOP':(running?'ROAD MOVEMENT':'STANDBY');
 $('targetState').textContent=running?'MOVING':'IDLE';
 $('unitState').textContent=satelliteOnly?'SATELLITE ONLY':(!unitVisible?'HIDDEN':(running?'PURSUIT':'READY'));
}
function tick(){
 elapsed++;
 if(stopTicks>0){stopTicks--;update();if(stopTicks===0)addFeed('Contact resumed movement on the simulated road.');return;}
 const stride=Math.max(1,Math.floor(roadPath.length/180));
 routeIndex=Math.min(routeIndex+stride,roadPath.length-1);
 if(routeIndex>0&&routeIndex%Math.max(10,stride*16)===0){
  stopTicks=3+Math.floor(Math.random()*5);
  addFeed('Target 01 paused at an undisclosed fictional roadside location.');
 }else if(routeIndex%Math.max(8,stride*12)===0)addFeed('Target 01 continuing along the mapped road network.');
 update();
 if(routeIndex>=roadPath.length-1){pause();$('missionStatus').textContent='SCENARIO COMPLETE';addFeed('Simulation route segment complete.');}
}
function start(){
 if(running)return;if(routeIndex>=roadPath.length-1)reset();
 running=true;$('missionStatus').textContent='IN PROGRESS';$('startMission').disabled=true;$('pauseMission').disabled=false;
 addFeed('Operator initiated fictional road-movement scenario.');update();timer=setInterval(tick,1000);
}
function pause(){
 if(timer)clearInterval(timer);timer=null;running=false;
 $('startMission').disabled=false;$('pauseMission').disabled=true;
 if($('missionStatus').textContent!=='SCENARIO COMPLETE')$('missionStatus').textContent='PAUSED';
 update();addFeed('Simulation paused by operator.');
}
function reset(){
 if(timer)clearInterval(timer);timer=null;running=false;elapsed=0;stopTicks=0;
 resetMarkers();$('missionStatus').textContent='STANDBY';$('startMission').disabled=false;$('pauseMission').disabled=true;
 update();addFeed('Scenario reset.');
}
$('startMission').addEventListener('click',start);
$('pauseMission').addEventListener('click',pause);
$('resetMission').addEventListener('click',reset);
$('mapLayer').addEventListener('click',()=>setLayer('map'));
$('satLayer').addEventListener('click',()=>setLayer('satellite'));
$('hybridLayer').addEventListener('click',()=>setLayer('hybrid'));
$('afghanistanView').addEventListener('click',()=>{map.setView([33.8,67.4],6);$('afghanistanView').classList.add('selected');$('worldView').classList.remove('selected');});
$('worldView').addEventListener('click',()=>{map.setView([25,50],2);$('worldView').classList.add('selected');$('afghanistanView').classList.remove('selected');});
$('toggleUnit').addEventListener('click',()=>{unitVisible=!unitVisible;$('unitVisibility').textContent=unitVisible?'VISIBLE':'HIDDEN';$('toggleUnit').textContent=unitVisible?'HIDE PURSUER':'SHOW PURSUER';addFeed(unitVisible?'Pursuer marker shown.':'Pursuer marker hidden.');update();});
$('satelliteMode').addEventListener('click',()=>{satelliteOnly=!satelliteOnly;$('satelliteMode').textContent='SATELLITE ONLY: '+(satelliteOnly?'ON':'OFF');addFeed(satelliteOnly?'Fictional satellite-only display enabled.':'Satellite-only display disabled.');update();});
function clock(){$('clock').textContent=new Date().toISOString().slice(11,19)+'Z';}
$('satLayer').classList.add('selected');$('mapLayer').classList.remove('selected');clock();setInterval(clock,1000);update();loadRoadRoute();
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

/* Expandable map layout controls */
(()=>{
 const layout=document.querySelector('.command-layout');
 const left=document.getElementById('toggleLeftPanel');
 const right=document.getElementById('toggleRightPanel');
 const focus=document.getElementById('toggleMapFocus');
 if(!layout||!left||!right||!focus)return;
 const refresh=()=>{setTimeout(()=>map.invalidateSize({animate:false}),180);};
 left.addEventListener('click',()=>{
   const hidden=layout.classList.toggle('hide-left');
   left.setAttribute('aria-expanded',String(!hidden));
   left.textContent=hidden?'☰ SHOW LEFT':'☰ LEFT PANEL';
   refresh();
 });
 right.addEventListener('click',()=>{
   const hidden=layout.classList.toggle('hide-right');
   right.setAttribute('aria-expanded',String(!hidden));
   right.textContent=hidden?'INFO: SHOW':'INFO PANEL';
   refresh();
 });
 focus.addEventListener('click',()=>{
   const active=layout.classList.toggle('map-focus');
   document.body.classList.toggle('map-focus-mode',active);
   focus.setAttribute('aria-pressed',String(active));
   focus.textContent=active?'↙ EXIT EXPANDED':'⛶ EXPAND MAP';
   refresh();
 });
 window.addEventListener('resize',refresh);
})();
