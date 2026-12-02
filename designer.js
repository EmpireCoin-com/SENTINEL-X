const $=id=>document.getElementById(id);
const map=L.map('designerMap').setView([34.2,67.8],6);L.control.zoom({position:'bottomright'}).addTo(map);
const osm=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'});
const sat=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Tiles © Esri'});
const labels=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Labels © Esri'});osm.addTo(map);
let mode='route',points=[],stops=[],markers=[],stopMarkers=[],previewLayers=[];
function setLayer(layer){[osm,sat,labels].forEach(x=>{if(map.hasLayer(x))map.removeLayer(x)});if(layer==='map')osm.addTo(map);if(layer==='satellite'||layer==='hybrid')sat.addTo(map);if(layer==='hybrid')labels.addTo(map);[['roadLayer','map'],['satLayer','satellite'],['hybLayer','hybrid']].forEach(([id,v])=>$(id).classList.toggle('active',v===layer));}
function draw(){markers.forEach(m=>map.removeLayer(m));stopMarkers.forEach(m=>map.removeLayer(m));previewLayers.forEach(m=>map.removeLayer(m));markers=[];stopMarkers=[];
 points.forEach((p,i)=>{const m=L.circleMarker(p,{radius:8,color:'#ff4c56',weight:2,fillColor:'#65151d',fillOpacity:1}).addTo(map).bindTooltip('ROUTE '+String(i+1).padStart(2,'0'));markers.push(m)});
 stops.forEach((s,i)=>{const m=L.marker(s.latlng,{icon:L.divIcon({className:'',html:'<div style="width:23px;height:23px;background:#dba84f;border:2px solid #fff;border-radius:50%;color:#111;display:grid;place-items:center;font:bold 11px monospace">S</div>',iconSize:[23,23],iconAnchor:[11,11]})}).addTo(map).bindTooltip(s.type+' · '+s.minutes+' min');stopMarkers.push(m)});
 if(points.length>1){const l=L.polyline(points,{color:'#e0b45c',dashArray:'7 7',weight:3}).addTo(map);previewLayers.push(l)}
 $('pointCount').textContent=points.length;$('stopCount').textContent=stops.length;
 $('pointList').innerHTML=points.length?points.map((p,i)=>'<div class="item"><span>WP '+String(i+1).padStart(2,'0')+'</span><input aria-label="Speed km per hour" type="number" min="1" max="160" value="'+(p.speed||Number($('defaultSpeed').value))+'" data-speed="'+i+'"><button data-remove-point="'+i+'">×</button></div>').join(''):'<p class="empty">No route points added.</p>';
 $('stopList').innerHTML=stops.length?stops.map((s,i)=>'<div class="item"><span>'+s.type.toUpperCase()+'</span><span>'+s.minutes+' MIN</span><button data-remove-stop="'+i+'">×</button></div>').join(''):'<p class="empty">No stops added.</p>';
}
function status(t){$('status').textContent=t}
map.on('click',e=>{if(mode==='route'){points.push({latlng:[e.latlng.lat,e.latlng.lng],speed:Number($('defaultSpeed').value)});status('Route waypoint added. Set the speed for this road segment.')}else{stops.push({latlng:[e.latlng.lat,e.latlng.lng],type:$('stopType').value,minutes:Math.max(1,Math.min(180,Number($('stopDuration').value)||5))});status('Fictional stop added to the scenario.')}draw()});
$('routeMode').onclick=()=>{mode='route';$('routeMode').classList.add('active');$('stopMode').classList.remove('active');$('modeHint').textContent='Tap the map to add route waypoints in order.'};
$('stopMode').onclick=()=>{mode='stop';$('stopMode').classList.add('active');$('routeMode').classList.remove('active');$('modeHint').textContent='Tap the map to add a stop at a selected location.'};
$('roadLayer').onclick=()=>setLayer('map');$('satLayer').onclick=()=>setLayer('satellite');$('hybLayer').onclick=()=>setLayer('hybrid');
$('defaultSpeed').onchange=()=>status('New route points will use the selected default speed.');
$('pointList').onclick=e=>{const i=e.target.dataset.removePoint;if(i!==undefined){points.splice(Number(i),1);draw()}};
$('pointList').onchange=e=>{const i=e.target.dataset.speed;if(i!==undefined){points[Number(i)].speed=Number(e.target.value);status('Segment speed updated.')}};
$('stopList').onclick=e=>{const i=e.target.dataset.removeStop;if(i!==undefined){stops.splice(Number(i),1);draw()}};
$('undo').onclick=()=>{if(mode==='stop'&&stops.length)stops.pop();else if(points.length)points.pop();draw();status('Last item removed.')};
$('clear').onclick=()=>{points=[];stops=[];draw();status('Scenario cleared.')};
$('preview').onclick=async()=>{if(points.length<2){status('Add at least two route points first.');return}status('Loading road geometry preview…');previewLayers.forEach(l=>map.removeLayer(l));previewLayers=[];try{for(let i=0;i<points.length-1;i++){const a=points[i].latlng,b=points[i+1].latlng;const url='https://router.project-osrm.org/route/v1/driving/'+a[1]+','+a[0]+';'+b[1]+','+b[0]+'?overview=full&geometries=geojson';const res=await fetch(url);if(!res.ok)throw Error('Road service unavailable');const data=await res.json();if(data.code!=='Ok')throw Error('No road route for one segment');const coords=data.routes[0].geometry.coordinates.map(c=>[c[1],c[0]]);previewLayers.push(L.polyline(coords,{color:'#efb84e',weight:4,opacity:.9}).addTo(map))}status('Road route preview loaded. Review the route before saving.')}catch(e){status('Road preview unavailable. Check internet or move the selected point onto a mapped road.')}};
$('save').onclick=()=>{if(points.length<2){status('At least two route points are required.');return}const config={version:1,points,stops,createdAt:new Date().toISOString()};localStorage.setItem('sentinelXScenario',JSON.stringify(config));status('Scenario saved on this device. Open LIVE MAP to run it.')};
draw();