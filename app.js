const map = L.map('map', { zoomControl:true }).setView([34.5553,69.2075], 6);
const roads = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom:19, attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);
let gpsWatch = null, ownMarker = null, demoMarker = null, accuracyCircle = null;
const $ = id => document.getElementById(id);
function setStatus(status){ $('gpsStatus').textContent=status; }
$('start').addEventListener('click', () => {
  if (!('geolocation' in navigator)) { alert('Geolocation is not supported by this browser.'); return; }
  if (gpsWatch !== null) return;
  setStatus('REQUESTING PERMISSION');
  gpsWatch = navigator.geolocation.watchPosition(pos => {
    const {latitude,longitude,accuracy,speed} = pos.coords;
    const point = [latitude,longitude];
    if (!ownMarker) ownMarker = L.marker(point).addTo(map).bindPopup('Your device · '+$('codename').value);
    else ownMarker.setLatLng(point);
    if (accuracyCircle) map.removeLayer(accuracyCircle);
    accuracyCircle = L.circle(point,{radius:accuracy,color:'#4a9ac0',weight:1,fillOpacity:.08}).addTo(map);
    map.setView(point, Math.max(map.getZoom(),14));
    setStatus('SHARING THIS DEVICE');
    $('accuracy').textContent = Math.round(accuracy)+' m';
    $('updated').textContent = new Date(pos.timestamp).toLocaleTimeString();
    $('speed').textContent = speed == null ? 'Unavailable' : (speed*3.6).toFixed(1)+' km/h';
    $('start').disabled = true; $('stop').disabled = false;
  }, err => {
    setStatus('LOCATION ERROR');
    alert(err.message);
    if (gpsWatch !== null) navigator.geolocation.clearWatch(gpsWatch);
    gpsWatch = null; $('start').disabled=false; $('stop').disabled=true;
  }, {enableHighAccuracy:true, maximumAge:5000, timeout:15000});
});
$('stop').addEventListener('click', () => {
  if (gpsWatch !== null) navigator.geolocation.clearWatch(gpsWatch);
  gpsWatch=null; setStatus('NOT SHARING'); $('start').disabled=false; $('stop').disabled=true;
  $('accuracy').textContent='—'; $('updated').textContent='—'; $('speed').textContent='—';
  if(ownMarker){map.removeLayer(ownMarker);ownMarker=null}
  if(accuracyCircle){map.removeLayer(accuracyCircle);accuracyCircle=null}
});
$('demo').addEventListener('click', () => {
  const p=[34.5553,69.2075];
  if(demoMarker) map.removeLayer(demoMarker);
  demoMarker=L.circleMarker(p,{radius:8,color:'#d7a95b',fillColor:'#d7a95b',fillOpacity:.8}).addTo(map).bindPopup('FICTIONAL SIMULATION · EAGLE-07');
  map.setView(p,9); demoMarker.openPopup();
});
$('clearDemo').addEventListener('click',()=>{if(demoMarker){map.removeLayer(demoMarker);demoMarker=null}});
$('roads').addEventListener('click',()=>{if(!map.hasLayer(roads))roads.addTo(map)});
if ('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
