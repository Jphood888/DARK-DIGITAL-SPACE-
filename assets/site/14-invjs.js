(function(){
var K="dds_inv_t",N="dds_inv_d",card=null,tm=null,busy=false;
function signed(){ try{ return !!(window.isSignedIn&&window.currentUser&&currentUser.ddsNumber); }catch(e){ return false; } }
function lsg(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
function lss(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
function day(){ return new Date(Date.now()+36e5).toISOString().slice(0,10); }
function allowed(){ if(!signed()) return false; var t=+lsg(K)||0; if(Date.now()-t<6*36e5) return false; var d=(lsg(N)||"").split("|"); if(d[0]===day()&&(+d[1]||0)>=2) return false; return true; }
function mark(){ var d=(lsg(N)||"").split("|"), n=d[0]===day()?(+d[1]||0):0; lss(K,String(Date.now())); lss(N,day()+"|"+(n+1)); }
function code(cb){
try{ if(window.refCode) return cb(window.refCode);
fetch(REFERRAL_BACKEND,{method:"POST",body:JSON.stringify({action:"generateReferralCode",ddsNumber:currentUser.ddsNumber,alias:currentUser.alias})}).then(function(r){ return r.json(); }).then(function(t){ if(t&&t.success&&t.data&&t.data.referralCode){ window.refCode=t.data.referralCode; try{ refCode=t.data.referralCode; }catch(e){} cb(t.data.referralCode); } else cb(""); }).catch(function(){ cb(""); });
}catch(e){ cb(""); }
}
var BASE="I am on Dark Digital Space, a private community for people into cybersecurity, hacking and programming. ";
var MSG={game:function(d){ return "I just ran "+d.pts+" in the Julian run on Dark Digital Space. Think you can beat it? "; },project:function(){ return "I just published a project on Dark Digital Space. Come see it and build with us. "; },drop:function(){ return "I just posted an anonymous Dead Drop on Dark Digital Space. "+"Join and see what people are dropping. "; },gen:function(){ return BASE+"Join with my link: "; },board:function(d){ if(d&&d.pos) return "I am #"+d.pos+" on the Dark Digital Space leaderboard"+(d.score!=null?" with "+d.score+(d.hack?" XP":" points"):"")+". Think you can beat me? "; return "Come and see the Dark Digital Space leaderboard. "; }};
function share(ctx,d){
if(busy) return; busy=true;
code(function(c){ busy=false;
if(!c){ try{ showToast("Could not load your invite link. Try again in a moment.","error"); }catch(e){} return; }
var url=(/^https?:$/.test(location.protocol)?location.origin:"https://darkdigitalspace.com.ng")+"/?ref="+encodeURIComponent(c), text=(MSG[ctx]||MSG.gen)(d||{});
if(navigator.share){ navigator.share({title:"Dark Digital Space",text:text,url:url}).catch(function(){}); }
else { try{ navigator.clipboard.writeText(text+url).then(function(){ showToast("Invite copied. Paste it anywhere.","success"); }); }catch(e){ showToast("Copy this link: "+url,"info"); } }
});
}
function hide(){ clearTimeout(tm); if(!card) return; var c=card; card=null; c.classList.remove("in"); setTimeout(function(){ c.remove(); },400); }
function show(ctx,d,title,sub){
if(!allowed()||card) return; mark();
var c=document.createElement("div"); c.className="inv-card"; c.setAttribute("role","status");
c.innerHTML='<div class="inv-ic"><i class="fas fa-user-plus"></i></div><div class="inv-tx"><b></b><span></span></div><button class="inv-b" type="button">Invite</button><button class="inv-x" type="button" aria-label="Dismiss"><i class="fas fa-times"></i></button>';
c.querySelector("b").textContent=title; c.querySelector("span").textContent=sub;
c.querySelector(".inv-b").onclick=function(e){ e.stopPropagation(); hide(); share(ctx,d); };
c.querySelector(".inv-x").onclick=function(e){ e.stopPropagation(); hide(); };
c.addEventListener("pointerdown",function(e){ e.stopPropagation(); });
document.body.appendChild(c); card=c; requestAnimationFrame(function(){ requestAnimationFrame(function(){ c.classList.add("in"); }); });
tm=setTimeout(hide,10000);
}
window.addEventListener("dds:run",function(e){ var d=e.detail||{}; if(!(d.pts>=150||(d.best&&d.pts>=60))) return; setTimeout(function(){ show("game",d,d.best?"New best: "+d.pts:"You reached "+d.pts,"Send this to a friend and see if they can beat it."); },1400); });
window.addEventListener("pointerdown",function(e){ if(card&&!card.contains(e.target)&&document.getElementById("rnOv")&&!document.getElementById("rnOv").classList.contains("open")) hide(); },true);
try{ var ts=window.showToast; if(typeof ts==="function"){ window.showToast=function(m,t){ var r=ts.apply(this,arguments); try{ m=String(m||""); if(/^Published! Now live/i.test(m)) setTimeout(function(){ show("project",{},"Your project is live","Invite a friend to see it and build with you."); },1800); else if(/^Dropped anonymously/i.test(m)) setTimeout(function(){ show("drop",{},"Your drop is out","Invite a friend to see what people are dropping."); },2200); }catch(e){} return r; }; } }catch(e){}
window.ddsInvite=function(){ share("gen"); };window.ddsShareBoard=function(d){ if(!signed()){ try{ if(navigator.share) navigator.share({title:"Dark Digital Space",text:MSG.board(d)+"Join here:",url:"https://darkdigitalspace.com.ng/"}).catch(function(){}); }catch(e){} return; } share("board",d); };
})();
