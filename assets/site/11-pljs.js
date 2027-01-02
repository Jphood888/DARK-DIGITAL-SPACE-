(function(){
try{
var b=document.body, st=null;
window.addEventListener("scroll",function(){ if(!b.classList.contains("plScroll")) b.classList.add("plScroll"); clearTimeout(st); st=setTimeout(function(){ b.classList.remove("plScroll"); },650); },{passive:true});
}catch(e){}
try{
if(!("IntersectionObserver" in window)||matchMedia("(prefers-reduced-motion:reduce)").matches) return;
var SEL=".sec-label,.sec-h,.sec-sub,.feat,.app-card,.tm,.faq-i,.referral-teaser,.spot";
var io=new IntersectionObserver(function(en){ en.forEach(function(x){ if(x.isIntersecting){ x.target.classList.add("pl-in"); io.unobserve(x.target); } }); },{rootMargin:"0px 0px -6% 0px",threshold:.08});
var done=[]; function arm(){
var els=document.querySelectorAll(SEL), i=0, vh=window.innerHeight;
els.forEach(function(el){ if(el.__pl||el.closest("#authOv,.sheet,.ov,#gmRoot,#mkRoot,#lnRoot")) return; var r=el.getBoundingClientRect(); el.__pl=1; if(r.top<vh*.92&&r.bottom>0) return; if(r.width===0&&r.height===0) return;
var sib=Array.prototype.indexOf.call(el.parentNode.children,el); el.style.setProperty("--pld",Math.min(sib,5)*55+"ms"); el.classList.add("pl-rv"); done.push(el); io.observe(el); });
}
function go(){ arm(); setTimeout(function(){ done.forEach(function(el){ if(!el.classList.contains("pl-in")){ var r=el.getBoundingClientRect(); if(r.top<window.innerHeight&&r.bottom>0) el.classList.add("pl-in"); } }); },2400); }
if(document.readyState==="complete") go(); else window.addEventListener("load",go);
setTimeout(arm,2500);
}catch(e){}
try{ document.querySelectorAll("img:not([decoding])").forEach(function(i){ i.decoding="async"; }); }catch(e){}
})();
