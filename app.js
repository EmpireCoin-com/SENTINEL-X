const $ = id => document.getElementById(id);
const map = L.map('map', { zoomControl: false, worldCopyJump: true }).setView([34.5, 66.5], 6);
L.control.zoom({ position: 'bottomright' }).addTo(map);
const base = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 18,
  attribution: '© OpenStreetMap contributors'
}).addTo(map);

const routePoints = [
  [34.5553,69.2075],[34.15,68.95],[33.55,68.42],[32.65,67.35],
  [31.62,65.70],[31.10,64.85],[30.95,64.35]
];
const unitPoints = [
  [34.48,69.05],[34.05,68.78],[33.42,68.20],[32.48,67.12],
  [31.48,65.50],[31.02,64.68],[30.88,64.20]
];
let step = 0, timer = null, elapsed = 0, lastTick = 0;
let targetMarker, unitMarker, routeLine, unitLine, routeDots = [];
let running = false, unitVisible = true, satelliteOnly = false, stoppedTicks = 0, trail = [];

const targetIcon = L.divIcon({className:'marker-wrap',html:'<div class="radar target-radar"><span></span><b>P</b></div>',iconSize:[34,34],iconAnchor:[17,17]});
const unitIcon = L.divIcon({className:'marker-wrap',html:'<div class="radar unit-radar"><span></span><b>I</b></div>',iconSize:[34,34],iconAnchor:[17,17]});
targetMarker = L.marker(routePoints[0],{icon:targetIcon,zIndexOffset:500}).addTo(map).bindTooltip('PHANTOM-01 · FICTIONAL',{direction:'top'});
unitMarker = L.marker(unitPoints[0],{icon:unitIcon,zIndexOffset:600}).addTo(map).bindTooltip('INTERCEPTOR-03 · FICTIONAL',{direction:'top'});
routeLine = L.polyline([routePoints[0]],{color:'#ef6969',weight:3,opacity:.85}).addTo(map);
unitLine = L.polyline([unitPoints[0]],{color:'#35c8d0',weight:2,opacity:.9}).addTo(map);

map.fitBounds(L.latLngBounds(routePoints).pad(.22));

function addFeed(message){
  const row=document.createElement('div');row.className='feed-entry';
  const time=document.createElement('time');time.textContent=new Date().toISOString().slice(11,19);
  const text=document.createElement('span');text.textContent=message;
  row.append(time,text);$('eventFeed').prepend(row);
  while($('eventFeed').children.length>7)$('eventFeed').lastElementChild.remove();
}
function distanceKm(a,b){return map.distance(L.latLng(a),L.latLng(b))/1000;}
function interpolate(points,t){
  const i=Math.min(Math.floor(t),points.length-2),f=t-i;
  return [points[i][0]+(points[i+1][0]-points[i][0])*f,points[i][1]+(points[i+1][1]-points[i][1])*f];
}
function update(){
  const t=Math.min(step,routePoints.length-1),target=interpolate(routePoints,t),unit=interpolate(unitPoints,Math.max(0,t-.35));
  targetMarker.setLatLng(target);unitMarker.setLatLng(unit);
  unitMarker.setOpacity(unitVisible && !satelliteOnly ? 1 : 0);
  if(trail.length===0 || map.distance(trail[trail.length-1],target)>250){trail.push(target);if(trail.length>8)trail.shift();routeLine.setLatLngs(trail);}
  unitLine.addLatLng(unit);
  const range=(unitVisible && !satelliteOnly)?distanceKm(target,unit):null;
  $('rangeValue').textContent=range===null?'—':range.toFixed(1);
  $('targetSpeed').textContent=step===0?'0':'72';
  $('unitSpeed').textContent=(!unitVisible || satelliteOnly)?'—':(step===0?'0':'86');
  $('simTime').textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(elapsed%60).padStart(2,'0');
  $('confidence').textContent=Math.max(72,98-step*3)+'%';
  $('confidenceBar').style.width=Math.max(72,98-step*3)+'%';
  $('sector').textContent=['KABUL REGION','MAIDAN WARDAK','GHAZNI REGION','ZABUL REGION','KANDAHAR REGION','HELMAND REGION','SOUTHWEST SECTOR'][Math.min(step,6)];
  $('heading').textContent=step===0?'—':'SOUTHWEST · '+(220+step*3)+'°';
  $('movement').textContent=stoppedTicks>0?'STOPPED AT SIMULATED SITE':(step===0?'AWAITING INPUT':'IN MOTION');
  $('mapCoordinates').textContent=Math.abs(target[0]).toFixed(4)+'° N / '+target[1].toFixed(4)+'° E';
  $('targetState').textContent=step===0?'IDLE':'MOVING';
  $('unitState').textContent=satelliteOnly?'SATELLITE ONLY':(!unitVisible?'HIDDEN':(step===0?'READY':'PURSUIT'));
}
function tick(){
  elapsed++;
  if(stoppedTicks>0){stoppedTicks--;update();if(stoppedTicks===0)addFeed('Contact resumed movement after a simulated stop.');return;}
  if(elapsed%5===0 && step<routePoints.length-1){
    step++;
    update();
    if([1,3,4,5].includes(step)){const stops=['RESTAURANT','HOSPITAL','MOSQUE','FUEL STATION','RESIDENTIAL BUILDING'];const kind=stops[Math.floor(Math.random()*stops.length)];stoppedTicks=2+Math.floor(Math.random()*3);$('movement').textContent='STOPPED AT SIMULATED SITE';addFeed('Contact stopped near a fictional '+kind.toLowerCase()+'. Destination remains undisclosed.');}
    else addFeed('Contact marker moving along a simulated street route.');
    if(step===routePoints.length-1){pause();$('missionStatus').textContent='SCENARIO COMPLETE';addFeed('Scenario endpoint reached. Exercise complete.');}
  } else update();
}
function start(){
  if(running)return;
  if(step>=routePoints.length-1)reset();
  running=true;lastTick=Date.now();
  $('missionStatus').textContent='IN PROGRESS';$('startMission').disabled=true;$('pauseMission').disabled=false;
  $('targetState').textContent='MOVING';$('unitState').textContent='PURSUIT';
  addFeed('Operator initiated Operation Nightfall.');
  timer=setInterval(tick,1000);
}
function pause(){
  if(timer)clearInterval(timer);timer=null;running=false;
  $('startMission').disabled=false;$('pauseMission').disabled=true;
  if($('missionStatus').textContent!=='SCENARIO COMPLETE')$('missionStatus').textContent='PAUSED';
  $('movement').textContent='PAUSED';addFeed('Simulation paused by operator.');
}
function reset(){
  if(timer)clearInterval(timer);timer=null;running=false;step=0;elapsed=0;
  unitLine.setLatLngs([unitPoints[0]]);trail=[routePoints[0]];routeLine.setLatLngs(trail);stoppedTicks=0;trail=[routePoints[0]];routeLine.setLatLngs(trail);stoppedTicks=0;
  $('missionStatus').textContent='STANDBY';$('startMission').disabled=false;$('pauseMission').disabled=true;
  update();addFeed('Scenario reset. Awaiting operator command.');
}
$('startMission').addEventListener('click',start);
$('pauseMission').addEventListener('click',pause);
$('resetMission').addEventListener('click',reset);
$('afghanistanView').addEventListener('click',()=>{map.fitBounds(L.latLngBounds(routePoints).pad(.22));$('afghanistanView').classList.add('selected');$('worldView').classList.remove('selected');});
$('worldView').addEventListener('click',()=>{map.setView([25,50],2);$('worldView').classList.add('selected');$('afghanistanView').classList.remove('selected');});
$('toggleUnit').addEventListener('click',()=>{unitVisible=!unitVisible;$('unitVisibility').textContent=unitVisible?'VISIBLE':'HIDDEN';$('toggleUnit').textContent=unitVisible?'HIDE PURSUER':'SHOW PURSUER';unitMarker.setOpacity(unitVisible&&!satelliteOnly?1:0);$('unitState').textContent=unitVisible&&!satelliteOnly?'PURSUIT':'HIDDEN';addFeed(unitVisible?'Pursuit unit made visible.':'Pursuit unit hidden by operator.');update();});
$('satelliteMode').addEventListener('click',()=>{satelliteOnly=!satelliteOnly;$('satelliteMode').textContent='SATELLITE ONLY: '+(satelliteOnly?'ON':'OFF');unitMarker.setOpacity(unitVisible&&!satelliteOnly?1:0);$('unitSpeed').textContent=satelliteOnly?'—':(step?'86':'0');$('unitState').textContent=satelliteOnly?'SATELLITE ONLY':'PURSUIT';addFeed(satelliteOnly?'Fictional satellite-only observation enabled.':'Satellite-only observation disabled.');update();});
function clock(){ $('clock').textContent=new Date().toISOString().slice(11,19)+'Z'; }
clock();setInterval(clock,1000);update();
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
