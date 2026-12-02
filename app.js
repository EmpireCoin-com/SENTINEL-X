const SUPABASE_URL = 'https://hjmjkfwmfyfuaulhxzre.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_F38gKNbSylGqM2vZufrXDA_06zTicMh';
const SITE_URL = 'https://empirecoin-com.github.io/SENTINEL-X/';
const $ = id => document.getElementById(id);

if (!window.supabase || !window.L) {
  const missing = [!window.supabase ? 'Supabase connection library' : '', !window.L ? 'map library' : ''].filter(Boolean).join(' and ');
  $('authMessage').textContent = missing + ' did not load. Check your internet connection, then refresh this page.';
  $('sendLink').addEventListener('click', () => {
    $('authMessage').textContent = missing + ' is unavailable, so sign-in cannot start yet. Refresh the page after checking your connection.';
  });
  $('sendLink').disabled = false;
} else {
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const map = L.map('map', { zoomControl:true }).setView([34.5553,69.2075], 6);
const roads = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom:19, attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);
let gpsWatch = null, ownMarker = null, demoMarker = null, accuracyCircle = null;
let currentUser = null, deviceId = null;
function setStatus(status){ $('gpsStatus').textContent=status; }
function authMessage(message){ $('authMessage').textContent=message; }

async function refreshSession(){
  const {data:{session}} = await db.auth.getSession();
  currentUser = session?.user || null;
  $('authState').textContent = currentUser ? 'SIGNED IN' : 'SIGNED OUT';
  $('sendLink').disabled = !!currentUser;
  $('signOut').disabled = !currentUser;
  $('registerDevice').disabled = !currentUser;
  $('start').disabled = !currentUser || !deviceId;
  if(currentUser){
    $('email').value = currentUser.email || '';
    authMessage('Signed in as '+(currentUser.email || 'authenticated user')+'. Register this device to continue.');
    await loadOwnedDevice();
  } else {
    deviceId = null;
    authMessage('Sign in with an email magic link. No password is stored by this app.');
  }
}

async function loadOwnedDevice(){
  const {data,error} = await db.from('devices').select('id,codename,sharing_enabled').eq('owner_id',currentUser.id).order('created_at',{ascending:true}).limit(1).maybeSingle();
  if(error){ authMessage('Device lookup failed: '+error.message); return; }
  if(data){
    deviceId=data.id;
    $('codename').value=data.codename;
    $('start').disabled=!!data.sharing_enabled;
    $('stop').disabled=!data.sharing_enabled;
    setStatus(data.sharing_enabled?'SHARING ENABLED · RESTART REQUIRED':'DEVICE REGISTERED');
    authMessage('Device '+data.codename+' is registered to this account.');
  } else {
    deviceId=null;
    $('start').disabled=true;
    setStatus('DEVICE NOT REGISTERED');
  }
}

$('sendLink').addEventListener('click', async () => {
  const email=$('email').value.trim();
  if(!email){alert('Enter your email address.');return;}
  $('sendLink').disabled=true;
  authMessage('Sending sign-in link…');
  try {
    const {error}=await db.auth.signInWithOtp({email,options:{emailRedirectTo:SITE_URL}});
    authMessage(error?'Could not send sign-in link: '+error.message:'Sign-in link sent. Check your inbox and spam folder.');
  } catch (err) {
    authMessage('Sign-in request failed: '+(err?.message || 'Network error. Check your connection and try again.'));
  } finally {
    $('sendLink').disabled=false;
  }
});
$('signOut').addEventListener('click', async () => {
  if(gpsWatch!==null) stopSharing();
  await db.auth.signOut();
  deviceId=null; currentUser=null;
  await refreshSession();
});

$('registerDevice').addEventListener('click', async () => {
  if(!currentUser){alert('Sign in first.');return;}
  const codename=$('codename').value.trim().toUpperCase();
  if(!/^[A-Z0-9-]{3,24}$/.test(codename)){alert('Use 3–24 characters: A–Z, 0–9, or hyphen.');return;}
  const {data,error}=await db.from('devices').insert({owner_id:currentUser.id,codename,label:'This device'}).select('id').single();
  if(error){authMessage('Device registration failed: '+error.message);return;}
  deviceId=data.id;
  setStatus('DEVICE REGISTERED');
  $('start').disabled=false;
  authMessage('Device '+codename+' registered. Location sharing is still OFF until you start it.');
});

function stopSharing(){
  if(gpsWatch!==null) navigator.geolocation.clearWatch(gpsWatch);
  gpsWatch=null;
  if(deviceId && currentUser) db.from('devices').update({sharing_enabled:false}).eq('id',deviceId).eq('owner_id',currentUser.id);
  setStatus('NOT SHARING');
  $('start').disabled=!deviceId || !currentUser;
  $('stop').disabled=true;
  $('accuracy').textContent='—'; $('updated').textContent='—'; $('speed').textContent='—';
  if(ownMarker){map.removeLayer(ownMarker);ownMarker=null;}
  if(accuracyCircle){map.removeLayer(accuracyCircle);accuracyCircle=null;}
}
$('start').addEventListener('click', async () => {
  if(!currentUser || !deviceId){alert('Sign in and register this device first.');return;}
  if(!('geolocation' in navigator)){alert('Geolocation is not supported by this browser.');return;}
  if(gpsWatch!==null)return;
  const {error:shareError}=await db.from('devices').update({sharing_enabled:true}).eq('id',deviceId).eq('owner_id',currentUser.id);
  if(shareError){alert('Could not enable sharing: '+shareError.message);return;}
  setStatus('REQUESTING PERMISSION');
  $('start').disabled=true; $('stop').disabled=false;
  gpsWatch=navigator.geolocation.watchPosition(async pos=>{
    const {latitude,longitude,accuracy,speed,heading}=pos.coords;
    const point=[latitude,longitude];
    if(!ownMarker) ownMarker=L.marker(point).addTo(map).bindPopup('Your device · '+$('codename').value);
    else ownMarker.setLatLng(point);
    if(accuracyCircle)map.removeLayer(accuracyCircle);
    accuracyCircle=L.circle(point,{radius:accuracy,color:'#4a9ac0',weight:1,fillOpacity:.08}).addTo(map);
    map.setView(point,Math.max(map.getZoom(),14));
    setStatus('SHARING THIS DEVICE');
    $('accuracy').textContent=Math.round(accuracy)+' m';
    $('updated').textContent=new Date(pos.timestamp).toLocaleTimeString();
    $('speed').textContent=speed==null?'Unavailable':(speed*3.6).toFixed(1)+' km/h';
    const {error}=await db.from('device_locations').insert({
      device_id:deviceId,owner_id:currentUser.id,latitude,longitude,
      accuracy_m:accuracy,speed_mps:speed,heading_deg:heading,recorded_at:new Date(pos.timestamp).toISOString()
    });
    if(error){setStatus('SYNC ERROR');authMessage('Location could not be saved: '+error.message);}
    await db.from('devices').update({last_seen_at:new Date().toISOString()}).eq('id',deviceId).eq('owner_id',currentUser.id);
  },err=>{
    setStatus('LOCATION ERROR');alert(err.message);
    stopSharing();
  },{enableHighAccuracy:true,maximumAge:5000,timeout:15000});
});
$('stop').addEventListener('click',stopSharing);

$('demo').addEventListener('click',()=>{
  const p=[34.5553,69.2075];
  if(demoMarker)map.removeLayer(demoMarker);
  demoMarker=L.circleMarker(p,{radius:8,color:'#d7a95b',fillColor:'#d7a95b',fillOpacity:.8}).addTo(map).bindPopup('FICTIONAL SIMULATION · EAGLE-07');
  map.setView(p,9);demoMarker.openPopup();
});
$('clearDemo').addEventListener('click',()=>{if(demoMarker){map.removeLayer(demoMarker);demoMarker=null;}});
$('roads').addEventListener('click',()=>{if(!map.hasLayer(roads))roads.addTo(map);});
db.auth.onAuthStateChange((_event,session)=>{
  currentUser=session?.user||null;
  setTimeout(()=>refreshSession(),0);
});
refreshSession();
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

}
