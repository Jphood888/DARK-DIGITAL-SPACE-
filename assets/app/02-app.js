(function(){
var API='https://script.google.com/macros/s/AKfycbycBO8L9AoWMXs10vxmIiSk4RF3rvKpP07u3AvwFdJtEsOk2-PUTDjwTGW_6ul8D_aI/exec';
var P=location.pathname.split('/').filter(Boolean),alias=P[1]||'',app=P[2]||'',v=document.getElementById('v');
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function nf(m){v.innerHTML='<div class="nf"><div style="font-size:40px">📦</div><h2 style="color:#eaf2ff">App not found</h2><p>'+esc(m||'This link may be old or the app was removed.')+'</p></div>';}
function show(a){
  var cur=a.versions&&a.versions[0];if(!cur){nf();return;}
  document.title=a.name+' · DDS';
  var h='<div class="hero"><div class="ic" style="'+(a.icon?'background-image:url('+esc(a.icon)+')':'background:'+esc(a.color||'#2f8fff'))+'"></div><h1>'+esc(a.name)+'</h1><div class="by">by @'+esc(a.alias)+'</div><span class="ver">Version '+esc(cur.v)+'</span></div>';
  h+='<a class="btn" id="dl" href="/app/'+esc(a.alias)+'/'+esc(a.slug)+'/download"><span class="sp"></span><span id="dt">Install on Android</span></a>';
  var PL={INTERNET:'Use the internet',ACCESS_NETWORK_STATE:'See network connections',VIBRATE:'Vibrate',CAMERA:'Take photos and videos',RECORD_AUDIO:'Record audio',MODIFY_AUDIO_SETTINGS:'Change sound settings',ACCESS_FINE_LOCATION:'Precise location',ACCESS_COARSE_LOCATION:'Approximate location',POST_NOTIFICATIONS:'Show notifications'};
  var pm=(a.perms||[]),mb=cur.size?(cur.size/1048576).toFixed(1)+' MB':'—';
  function kv(k,v){return v?'<div class="kv"><span>'+k+'</span><span>'+v+'</span></div>':''}
  h+='<div class="card"><h2>ABOUT THIS APP</h2><div class="stt"><div><b>'+mb+'</b><small>Size</small></div><div><b>Android 6.0+</b><small>Needs</small></div><div><b>'+pm.length+'</b><small>Permissions</small></div><div><b>Worldwide</b><small>Available in</small></div></div>'
   +(a.downloads?kv('Downloads',esc(String(a.downloads))):'')+kv('Version',esc(cur.v))+kv('Updated',esc(String(cur.date||'').slice(0,10)))+kv('Developer','@'+esc(a.alias))+kv('Requires','Android 6.0 or newer')+kv('Built for','Android 14')+kv('Works on','Android phones and tablets. Not for iPhone, iPad, Windows or Mac.')+kv('Countries','All countries. No region is blocked.')+kv('Price','Free')+kv('Made with','DDS Codelab')+'</div>';
  h+='<div class="card"><h2>WHAT THIS APP CAN ASK TO USE</h2><div class="pl">'+(pm.length?pm.map(function(k){return'<i>• '+esc(PL[k]||k.replace(/_/g,' ').toLowerCase())+'</i>'}).join(''):'<i>Nothing special.</i>')+'</div></div>';
  h+='<div class="card"><h2>DATA SAFETY</h2><div class="kv" style="border:0;padding-top:0"><span style="flex:1;color:#e9edf2">DDS builds this file from the author’s project but cannot see how the app uses your data. Install only apps from people you trust. If Android warns you, read it before you continue.</span></div></div>';
  h+='<div class="card"><h2>HOW TO INSTALL</h2><div class="st"><i>1</i><div>Tap <b>Install on Android</b>. If Chrome says "File might be harmful", tap <b>Download anyway</b>. This is normal for apps outside the Play Store.</div></div><div class="st"><i>2</i><div>Open the downloaded file. If Android asks, allow your browser to install apps.</div></div><div class="st"><i>3</i><div>Tap <b>Install</b>, then <b>Open</b>.</div></div></div>';
  var desk=!/Android/i.test(navigator.userAgent);
  if(desk)h+='<div class="dn">💻 This is a <b>phone app (Android)</b>. It cannot install on a laptop. Scan the code below with your phone, or send the link to yourself.</div>';
  h+='<div class="card"><h2>'+(desk?'SEND IT TO YOUR PHONE':'SHARE THIS APP')+'</h2><div class="qr" id="qr"></div><div class="sh"><button id="cp">Copy link</button><button id="nsh">Share…</button><a id="wa" target="_blank" rel="noopener">WhatsApp</a><a id="tg" target="_blank" rel="noopener">Telegram</a><a id="em">Email</a></div></div>';
  if(a.versions.length>1){h+='<div class="card"><h2>OLDER VERSIONS</h2>';a.versions.slice(1).forEach(function(x,n){h+='<div class="vr"><div>Version '+esc(x.v)+'<br><small>'+esc(String(x.date||'').slice(0,10))+'</small></div><a href="/app/'+esc(a.alias)+'/'+esc(a.slug)+'/download?v='+(n+1)+'">Download</a></div>';});h+='</div>';}
  v.innerHTML=h;
  try{new QRCode(document.getElementById('qr'),{text:location.href,width:desk?200:150,height:desk?200:150});}catch(e){}
  var L=location.href,T=a.name+' on DDS';
  document.getElementById('wa').href='https://wa.me/?text='+encodeURIComponent(T+' '+L);
  document.getElementById('tg').href='https://t.me/share/url?url='+encodeURIComponent(L)+'&text='+encodeURIComponent(T);
  document.getElementById('em').href='mailto:?subject='+encodeURIComponent(T)+'&body='+encodeURIComponent(L);
  var cp=document.getElementById('cp');cp.addEventListener('click',function(){function ok(){cp.textContent='Copied ✓';setTimeout(function(){cp.textContent='Copy link';},1800);}
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(L).then(ok,function(){fb();});}else fb();
    function fb(){var i=document.createElement('textarea');i.value=L;document.body.appendChild(i);i.select();try{document.execCommand('copy');}catch(e){}i.remove();ok();}});
  var ns=document.getElementById('nsh');if(!navigator.share)ns.style.display='none';else ns.addEventListener('click',function(){navigator.share({title:T,url:L})['catch'](function(){});});
  document.getElementById('dl').addEventListener('click',function(){var b=this,t=document.getElementById('dt');b.classList.add('ld');t.textContent='Starting download…';setTimeout(function(){b.classList.remove('ld');t.textContent='Install on Android';},3500);});
}
if(!alias||!app){nf();return;}
fetch(API,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({action:'apkApp',alias:alias,app:app})}).then(function(r){return r.json();}).then(function(d){if(d&&d.success)show(d.app);else nf(d&&d.message);})['catch'](function(){nf('Could not load. Check your internet and try again.');});
})();
