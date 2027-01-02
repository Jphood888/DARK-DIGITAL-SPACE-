(function(){
try{
if(typeof window.tabGo!=="function"||!window.history||!history.pushState) return;
var orig=window.tabGo, quiet=0, cur="home", ovPushed=false, tm=null;
try{ history.replaceState({dds:0},""); }catch(e){}
function st(){ return history.state&&history.state.dds||0; }
function q(ms){ quiet=1; setTimeout(function(){ quiet=0; sync(); },ms||380); }
function list(){ var a=[].slice.call(document.querySelectorAll('[id$="Ov"].open')); return a.filter(function(e){ return e.id!=="gmOv"&&e.id!=="mkOv"; }); }
function top(){ var a=list(), b=null, bz=-1e9; a.forEach(function(e,i){ var z=parseInt(getComputedStyle(e).zIndex,10); if(isNaN(z)) z=0; z=z*1000+i; if(z>=bz){ bz=z; b=e; } }); return b; }
function closeEl(e){
var id=e.id;
try{
if(id==="rnOv"&&window.rnClose){ window.rnClose(); return; }
if(id==="lnOv"&&window.lnClose){ window.lnClose(); return; }
if(e.getAttribute("onclick")){ e.click(); if(e.classList.contains("open")){ var c0=e.querySelector('[onclick*="lose"],[aria-label="Close"],.promo-x'); c0&&c0.click(); } return; }
var c=e.querySelector('[onclick*="lose"],[onclick*="Close"],[aria-label="Close"],.sheet-head button'); if(c) c.click();
}catch(x){}
}
function sync(){
if(quiet) return; var n=list().length;
if(n>0&&!ovPushed){ history.pushState({dds:2},""); ovPushed=true; }
else if(n===0&&ovPushed){ ovPushed=false; if(st()===2){ q(); history.back(); } }
}
function later(){ clearTimeout(tm); tm=setTimeout(sync,140); }
try{ new MutationObserver(later).observe(document.body,{attributes:true,attributeFilter:["class"],subtree:true}); }catch(e){}
window.tabGo=function(t){
var r=orig.apply(this,arguments);
try{
if(t==="new"||ovPushed) return r;
cur=t;
if(t!=="home"){ if(st()!==1) history.pushState({dds:1},""); }
else if(st()===1&&!quiet){ q(); history.back(); }
}catch(e){}
return r;
};
window.addEventListener("popstate",function(){
if(quiet) return;
try{
var e=top();
if(e){ ovPushed=false; closeEl(e); setTimeout(sync,420); return; }
ovPushed=false;
if(cur!=="home"){ q(); orig("home"); cur="home"; }
}catch(x){}
});
}catch(e){}
})();
