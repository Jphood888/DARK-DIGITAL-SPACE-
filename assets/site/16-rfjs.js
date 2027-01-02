(function(){
var RM=false; try{ RM=matchMedia("(prefers-reduced-motion:reduce)").matches; }catch(e){}
var lx=window.innerWidth/2, ly=window.innerHeight/2;
window.addEventListener("pointerdown",function(e){ lx=e.clientX; ly=e.clientY; },true);
var COL=["#2f8fff","#59c4ff","#ffd76a","#ffffff","#7be0a6"];
function burst(x,y,n,label){
if(RM) return; n=n||18;
for(var i=0;i<n;i++){ var d=document.createElement("i"); d.className="rf-bit"; d.style.left=x+"px"; d.style.top=y+"px"; d.style.background=COL[i%COL.length]; document.body.appendChild(d);
var a=Math.random()*Math.PI*2, v=60+Math.random()*120, dx=Math.cos(a)*v, dy=Math.sin(a)*v-70;
try{ d.animate([{transform:"translate(0,0) rotate(0)",opacity:1},{transform:"translate("+dx+"px,"+(dy+120)+"px) rotate("+(Math.random()*540-270)+"deg)",opacity:0}],{duration:800+Math.random()*500,easing:"cubic-bezier(.2,.7,.4,1)"}).onfinish=(function(el){ return function(){ el.remove(); }; })(d); }catch(e){ d.remove(); } }
if(label){ var c=document.createElement("div"); c.className="rf-coin"; c.textContent=label; c.style.left=(x-26)+"px"; c.style.top=(y-30)+"px"; document.body.appendChild(c); try{ c.animate([{transform:"translateY(0)",opacity:0},{opacity:1,offset:.2},{transform:"translateY(-34px)",opacity:0}],{duration:1100,easing:"ease-out"}).onfinish=function(){ c.remove(); }; }catch(e){ c.remove(); } }
}
function wrap(name,label){ try{ var f=window[name]; if(typeof f!=="function") return; window[name]=function(){ var r=f.apply(this,arguments); var nw=Date.now(); if(nw-(window.__rfT||0)>500){ window.__rfT=nw; burst(lx,ly,18,label); } try{ navigator.vibrate&&navigator.vibrate(12); }catch(e){} return r; }; }catch(e){} }
wrap("refCopyCode","Code copied"); wrap("refCopyLink","Link copied"); wrap("refShareLink","Spread the word");
function countUp(el){
var raw=(el.textContent||"").trim(); if(el.__rfv===raw) return; el.__rfv=raw;
var m=raw.match(/^([\d.,]+)\s*([KkMm]?)$/); if(!m||RM) return;
var to=parseFloat(m[1].replace(/,/g,"")); if(!isFinite(to)||to<=0) return;
var suf=m[2], dec=(m[1].split(".")[1]||"").length, t0=performance.now(), dur=900;
function fmt(v){ return suf?v.toFixed(dec)+suf:Math.round(v).toLocaleString("en-US"); }
el.__rfv=raw; (function tick(now){ var u=Math.min(1,(now-t0)/dur), e=1-Math.pow(1-u,3); el.__rfi=1; el.textContent=fmt(to*e); el.__rfv=el.textContent; if(u<1) requestAnimationFrame(tick); else { el.textContent=raw; el.__rfv=raw; el.classList.remove("rf-pop"); void el.offsetWidth; el.classList.add("rf-pop"); if(to>0){ var r=el.getBoundingClientRect(); burst(r.left+r.width/2,r.top+r.height/2,10); } } })(t0);
}
function arm(){
["refTotalCount","refBitsEarned"].forEach(function(id){ var el=document.getElementById(id); if(!el||el.__rfo) return; el.__rfo=1; new MutationObserver(function(){ if(el.__rfi&&/^[\d.,]+[KkMm]?$/.test(el.textContent.trim())&&el.textContent.trim()!==el.__rfv){ } if(!el.__rfbusy){ var txt=el.textContent.trim(); if(txt!==el.__rfv&&/^[\d.,]+\s*[KkMm]?$/.test(txt)){ el.__rfbusy=1; countUp(el); setTimeout(function(){ el.__rfbusy=0; },1000); } } }).observe(el,{childList:true,characterData:true,subtree:true}); });
}
var ov=document.getElementById("referralOv");
if(ov){ new MutationObserver(function(){ if(ov.classList.contains("open")){ arm(); var a=document.getElementById("refTotalCount"),b=document.getElementById("refBitsEarned"); [a,b].forEach(function(el){ if(el){ el.__rfv=null; el.__rfbusy=0; } }); } }).observe(ov,{attributes:true,attributeFilter:["class"]}); arm(); }
})();
