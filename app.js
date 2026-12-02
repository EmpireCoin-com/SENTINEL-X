const SUPABASE_URL = 'https://hjmjkfwmfyfuaulhxzre.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_F38gKNbSylGqM2vZufrXDA_06zTicMh';
const SITE_URL = 'https://empirecoin-com.github.io/SENTINEL-X/';
const $ = id => document.getElementById(id);
const online = () => navigator.onLine;
let db=null, map=null, roads=null, gpsWatch=null, ownMarker=null, demoMarker=null, accuracyCircle=null;
let currentUser=null, deviceId=null;

function authMessage(message){$('authMessage').textContent=message;}
function setStatus(status){$('gpsStatus').textContent=status;}
function updateNetwork(){
  $('networkState').textContent=online()?'ONLINE':'OFFLINE';
  $('networkState').classList.toggle('offline',!online());
  $('offlineNote').textContent=online()?'Offline-ready app shell · Map tiles require an internet connection.':'Offline mode · Saved app shell and demo work; cloud sign-in and sync are unavailable.';
}
window.addEventListener('online',updateNetwork);
window.addEventListener('offline',updateNetwork);
updateNetwork();

if(window.L){
  map=L.map('map',{zoomControl:true}).setView([34.5553,69.2075],6);
  roads=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
} else {
  $('map').innerHTML='<div class="map-offline">Map library unavailable. Connect once to load the map, then reopen SENTINEL-X.</div>';
}

if(!window.supabase){
  authMessage('Account service did not load. The offline demo remains available; reconnect and refresh to sign in.');
} else {
  db=window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY);
}

function updateAuthUI(){
  const guest=currentUser?.is_anonymous;
  $('authState').textContent=currentUser?(guest?'GUEST SESSION':'SIGNED IN'):'SIGNED OUT';
  $('guestLogin').disabled=!!currentUser||!online()||!db;
  $('sendLink').disabled=!!currentUser||!online()||!db;
  $('signOut').disabled=!currentUser;
  $('registerDevice').disabled=!currentUser||!online();
  $('start').disabled=!currentUser||!deviceId||!online();
}
async function loadOwnedDevice(){
  if(!currentUser||!online())return;
  const {data,error}=await db.from('devices').select('id,codename,sharing_enabled,last_seen_at,created_at').eq('owner_id',currentUser.id).order('created_at',{ascending:true});
  if(error){authMessage('Device lookup failed: '+error.message);return;}
  const list=$('deviceList');list.replaceChildren();
  if(!data||!data.length){
    list.textContent='No devices registered yet.';
    deviceId=null;$('start').disabled=true;setStatus('DEVICE NOT REGISTERED');return;
  }
  if(!deviceId||!data.some(d=>d.id===deviceId))deviceId=data[0].id;
  for(const device of data){
    const item=document.createElement('button');
    item.type='button';item.className='device-item'+(device.id===deviceId?' selected':'');
    const title=document.createElement('strong');title.textContent=device.codename;
    const state=document.createElement('span');state.textContent=device.sharing_enabled?'SHARING ENABLED':'NOT SHARING';
    const seen=document.createElement('small');seen.textContent=device.last_seen_at?'Last update: '+new Date(device.last_seen_at).toLocaleString():'No location update yet';
    item.append(title,state,seen);
    item.addEventListener('click',()=>{
      deviceId=device.id;$('codename').value=device.codename;
      $('start').disabled=!!device.sharing_enabled||!online();$('stop').disabled=!device.sharing_enabled;
      setStatus(device.sharing_enabled?'SHARING ENABLED · RESTART REQUIRED':'DEVICE REGISTERED');
      authMessage('Selected device '+device.codename+'.');
      for(const el of list.querySelectorAll('.device-item'))el.classList.toggle('selected',el===item);
    });
    list.append(item);
  }
  const selected=data.find(d=>d.id===deviceId);
  if(selected){
    $('codename').value=selected.codename;
    $('start').disabled=!!selected.sharing_enabled||!online();
    $('stop').disabled=!selected.sharing_enabled;
    setStatus(selected.sharing_enabled?'SHARING ENABLED · RESTART REQUIRED':'DEVICE REGISTERED');
  }
}
async function refreshSession(){
  if(!db){updateAuthUI();return;}
  try{
    const {data:{session},error}=await db.auth.getSession();
    if(error)throw error;
    currentUser=session?.user||null;
    updateAuthUI();
    if(currentUser){
      if(currentUser.is_anonymous){
        authMessage('Guest session active on this device. For account recovery, use email sign-in after signing out.');
      }else{
        $('email').value=currentUser.email||'';
        authMessage('Signed in. Your registered device is being checked.');
      }
      await loadOwnedDevice();
    }else{
      deviceId=null;
      authMessage(online()?'Choose guest access or sign in with email.':'Offline mode: guest sign-in needs an internet connection the first time.');
    }
  }catch(err){authMessage('Session check failed: '+err.message);}
}
$('guestLogin').addEventListener('click',async()=>{
  if(!db||!online()){authMessage('Connect to the internet for the first guest sign-in. Previously cached app content remains available offline.');return;}
  $('guestLogin').disabled=true;authMessage('Creating secure guest session…');
  try{
    const {data,error}=await db.auth.signInAnonymously();
    if(error)throw error;
    currentUser=data.user;updateAuthUI();
    authMessage('Guest access ready. This session is associated with this browser; clear browser data and it may be lost.');
    await loadOwnedDevice();
  }catch(err){
    authMessage('Guest access unavailable: '+err.message+'. Anonymous sign-ins may need to be enabled in Supabase Authentication settings.');
  }finally{updateAuthUI();}
});
$('sendLink').addEventListener('click',async()=>{
  const email=$('email').value.trim();
  if(!email){authMessage('Enter your email address.');return;}
  if(!online()){authMessage('Email sign-in requires an internet connection.');return;}
  $('sendLink').disabled=true;authMessage('Sending sign-in link…');
  try{
    const {error}=await db.auth.signInWithOtp({email,options:{emailRedirectTo:SITE_URL}});
    authMessage(error?'Could not send sign-in link: '+error.message:'Sign-in link sent. Check your inbox and spam folder.');
  }catch(err){authMessage('Sign-in request failed: '+(err?.message||'Network error'));}
  finally{updateAuthUI();}
});
$('signOut').addEventListener('click',async()=>{
  if(gpsWatch!==null)stopSharing();
  if(db)await db.auth.signOut();
  currentUser=null;deviceId=null;await refreshSession();
});
$('registerDevice').addEventListener('click',async()=>{
  if(!currentUser||!online()){authMessage('Sign in and connect to the internet first.');return;}
  const codename=$('codename').value.trim().toUpperCase();
  if(!/^[A-Z0-9-]{3,24}$/.test(codename)){alert('Use 3–24 characters: A–Z, 0–9, or hyphen.');return;}
  const {data,error}=await db.from('devices').insert({owner_id:currentUser.id,codename,label:'This device'}).select('id').single();
  if(error){authMessage('Device registration failed: '+error.message);return;}
  deviceId=data.id;setStatus('DEVICE REGISTERED');$('start').disabled=false;
  authMessage('Device '+codename+' registered. Location sharing remains OFF until you start it.');
  await loadOwnedDevice();
});
function stopSharing(){
  if(gpsWatch!==null&&navigator.geolocation)navigator.geolocation.clearWatch(gpsWatch);
  gpsWatch=null;
  if(deviceId&&currentUser&&online())db.from('devices').update({sharing_enabled:false}).eq('id',deviceId).eq('owner_id',currentUser.id);
  setStatus('NOT SHARING');$('start').disabled=!deviceId||!currentUser||!online();$('stop').disabled=true;
  $('accuracy').textContent='—';$('updated').textContent='—';$('speed').textContent='—';
  if(ownMarker&&map){map.removeLayer(ownMarker);ownMarker=null;}
  if(accuracyCircle&&map){map.removeLayer(accuracyCircle);accuracyCircle=null;}
}
$('start').addEventListener('click',async()=>{
  if(!currentUser||!deviceId||!online()){authMessage('Sign in, register this device, and connect to the internet first.');return;}
  if(!navigator.geolocation){alert('Geolocation is not supported.');return;}
  if(gpsWatch!==null)return;
  const {error}=await db.from('devices').update({sharing_enabled:true}).eq('id',deviceId).eq('owner_id',currentUser.id);
  if(error){alert('Could not enable sharing: '+error.message);return;}
  setStatus('REQUESTING PERMISSION');$('start').disabled=true;$('stop').disabled=false;
  gpsWatch=navigator.geolocation.watchPosition(async pos=>{
    const {latitude,longitude,accuracy,speed,heading}=pos.coords,point=[latitude,longitude];
    if(map){
      if(!ownMarker)ownMarker=L.marker(point).addTo(map).bindPopup('Your device · '+$('codename').value);else ownMarker.setLatLng(point);
      if(accuracyCircle)map.removeLayer(accuracyCircle);
      accuracyCircle=L.circle(point,{radius:accuracy,color:'#4a9ac0',weight:1,fillOpacity:.08}).addTo(map);
      map.setView(point,Math.max(map.getZoom(),14));
    }
    setStatus('SHARING THIS DEVICE');$('accuracy').textContent=Math.round(accuracy)+' m';
    $('updated').textContent=new Date(pos.timestamp).toLocaleTimeString();
    $('speed').textContent=speed==null?'Unavailable':(speed*3.6).toFixed(1)+' km/h';
    const result=await db.from('device_locations').insert({device_id:deviceId,owner_id:currentUser.id,latitude,longitude,accuracy_m:accuracy,speed_mps:speed,heading_deg:heading,recorded_at:new Date(pos.timestamp).toISOString()});
    if(result.error){setStatus('SYNC ERROR');authMessage('Location could not be saved: '+result.error.message);}
    await db.from('devices').update({last_seen_at:new Date().toISOString()}).eq('id',deviceId).eq('owner_id',currentUser.id);
  },err=>{setStatus('LOCATION ERROR');alert(err.message);stopSharing();},{enableHighAccuracy:true,maximumAge:5000,timeout:15000});
});
$('stop').addEventListener('click',stopSharing);
$('demo').addEventListener('click',()=>{
  const p=[34.5553,69.2075];
  if(map){if(demoMarker)map.removeLayer(demoMarker);demoMarker=L.circleMarker(p,{radius:8,color:'#d7a95b',fillColor:'#d7a95b',fillOpacity:.8}).addTo(map).bindPopup('FICTIONAL SIMULATION · EAGLE-07');map.setView(p,9);demoMarker.openPopup();}
  else authMessage('Demo mode is available, but the map library is not cached yet. Connect once and reload.');
});
$('clearDemo').addEventListener('click',()=>{if(demoMarker&&map){map.removeLayer(demoMarker);demoMarker=null;}});
$('refreshDevices').addEventListener('click',loadOwnedDevice);
$('roads').addEventListener('click',()=>{if(roads&&map&&!map.hasLayer(roads))roads.addTo(map);});
if(db){
  db.auth.onAuthStateChange((_event,session)=>{currentUser=session?.user||null;setTimeout(refreshSession,0);});
  refreshSession();
}
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
