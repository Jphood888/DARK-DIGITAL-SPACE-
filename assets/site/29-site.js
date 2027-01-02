/* DEC19: network check every time the site is opened while signed in (and when the tab comes back after a while) */
(function(){function ddsDevId2(){var k='dds_did',v='';try{v=localStorage.getItem(k)||''}catch(e){}if(!/^[A-Za-z0-9_-]{16,64}$/.test(v)){v='';for(var i=0;i<32;i++)v+='0123456789abcdef'.charAt(Math.floor(Math.random()*16));try{localStorage.setItem(k,v)}catch(e){}}return v}
function ddsT2(u){return new Promise(function(res,rej){var c=window.AbortController?new AbortController():null,t=setTimeout(function(){try{c&&c.abort()}catch(e){}rej(new Error('t'))},5000);fetch(u,c?{signal:c.signal,cache:'no-store'}:{cache:'no-store'}).then(function(r){return r.json()}).then(function(j){clearTimeout(t);res(j)},function(e){clearTimeout(t);rej(e)})})}
function ddsIpNow2(){return ddsT2('https://ipwho.is/').then(function(j){if(j&&j.ip)return String(j.ip);throw 0}).catch(function(){return ddsT2('https://api.ipify.org?format=json').then(function(j){return String(j.ip||'')})}).catch(function(){return ''})}
var last=0;
function ping(force){var u={};try{u=JSON.parse(localStorage.getItem('ddsUserData')||'{}')||{}}catch(e){}if(!u.ddsNumber||!u.sessionToken)return;if(!force&&Date.now()-last<900000)return;last=Date.now();
 ddsIpNow2().then(function(ip){return auApi({action:'netPing',ddsNumber:u.ddsNumber,sessionToken:u.sessionToken,clientIp:ip,deviceId:ddsDevId2()})}).then(function(j){
  if(j&&j.success&&j.data&&j.data.ok===false){try{localStorage.removeItem('ddsUserData')}catch(e){}try{currentUser={};isSignedIn=false}catch(e){}try{renderAuthUI()}catch(e){}try{showToast(j.data.reason||'Signed out for your safety','error')}catch(e){}}}).catch(function(){})}
var n=0,t=setInterval(function(){n++;var u={};try{u=JSON.parse(localStorage.getItem('ddsUserData')||'{}')||{}}catch(e){}if(u.ddsNumber&&typeof auApi==='function'){clearInterval(t);ping(true)}else if(n>20)clearInterval(t)},700);
document.addEventListener('visibilitychange',function(){if(!document.hidden)ping(false)});
})();
