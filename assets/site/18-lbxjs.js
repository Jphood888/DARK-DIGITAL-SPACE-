(function(){
function $(i){ return document.getElementById(i); }
var RM=false; try{ RM=matchMedia("(prefers-reduced-motion:reduce)").matches; }catch(e){}
function lg(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
function ls(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
window.DDS_MVT={};
window.ddsMvPrep=function(k,rows){
var mv={},mt={}; window.DDS_MV=mv; window.DDS_MVT=mt; window.__lbKey=k;
try{
var now=Date.now(),key="ddsmv2_"+k,st=JSON.parse(lg(key)||"null"),cur={};
(rows||[]).forEach(function(r){ cur[r.alias]=r.pos; });
if(!st||!st.snap){ ls(key,JSON.stringify({snap:cur,t:now,mv:{}})); return; }
st.mv=st.mv||{};
(rows||[]).forEach(function(r){ var p=st.snap[r.alias],o=st.mv[r.alias];
if(p==null){ if(!o||o.d!=="new") st.mv[r.alias]={d:"new",t:now}; }
else{ var d=p-r.pos; if(d!==0&&(!o||o.d!==d)) st.mv[r.alias]={d:d,t:now}; } });
Object.keys(st.mv).forEach(function(a){ if(now-st.mv[a].t>864e5||cur[a]==null) delete st.mv[a]; });
if(now-st.t>108e5){ st.snap=cur; st.t=now; }
(rows||[]).forEach(function(r){ var o=st.mv[r.alias]; if(o){ mv[r.alias]=o.d; mt[r.alias]=o.t; } });
ls(key,JSON.stringify(st));
}catch(e){}
};
function mineAlias(){ try{ return (window.isSignedIn&&window.currentUser&&currentUser.alias)||(GM&&GM.my&&GM.my.alias)||""; }catch(e){ return ""; } }
function fx(pane){
if(RM) return; var key=window.__lbKey||"x", mine=mineAlias(), first=true;
[].slice.call(pane.querySelectorAll(".gm-lb")).forEach(function(row){
var al=row.getAttribute("data-al"), d=(window.DDS_MV||{})[al], t=(window.DDS_MVT||{})[al];
if(typeof d!=="number"||!d||!t) return;
var fk="ddsfx2_"+key+"_"+al; if(lg(fk)===String(t)) return; ls(fk,String(t));
var h=row.offsetHeight+7, dist=Math.max(-5,Math.min(5,d))*h;
row.classList.add("lbx-fx",d>0?"lbx-up":"lbx-dn");
try{ row.animate([{transform:"translateY("+dist+"px)",opacity:.35},{transform:"translateY("+(-dist*.06)+"px)",opacity:1,offset:.75},{transform:"none",opacity:1}],{duration:950,easing:"cubic-bezier(.2,.85,.3,1)"}); }catch(e){}
setTimeout(function(){ row.classList.remove("lbx-fx","lbx-up","lbx-dn"); },1900);
if(mine&&al===mine){ try{ navigator.vibrate&&navigator.vibrate(d>0?[20,40,30]:[40]); }catch(e){}
try{ showToast(d>0?"You moved up "+d+(d>1?" places":" place"):"You dropped "+(-d)+(d<-1?" places":" place"),d>0?"success":"info"); }catch(e){} }
});
}
var CL=["#ffd76a","#c0c8d8","#d99a5b"];
var CROWN='<svg class="lbx-crown" width="22" height="18" viewBox="0 0 24 20" fill="#ffd76a"><path d="M2 6l5 4 5-8 5 8 5-4-2 12H4L2 6Z"/></svg>';
function esc2(x){ return String(x==null?"":x).replace(/[&<>"]/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
function shareBoard(){
  var d={}; try{ var a=(AX&&AX.hsrc==="hack")?(AX.hack&&AX.hack[AX.hper]):(GM.board&&GM.board[GM.period]); if(a&&a.me&&a.me.pos){ d.pos=a.me.pos; d.score=a.me.score!=null?a.me.score:a.me.xp; d.hack=(AX&&AX.hsrc==="hack"); } }catch(e){}
  if(window.ddsShareBoard) window.ddsShareBoard(d); else if(navigator.share) navigator.share({title:"Dark Digital Space",text:"Come and see the Dark Digital Space leaderboard."}).catch(function(){});
}
window.lbxShare=shareBoard;
function podium(pane){
  var rows=[].slice.call(pane.querySelectorAll(".gm-lb")).slice(0,3); if(!rows.length) return;
  var first=pane.querySelector(".gm-lb"), box=document.createElement("div"); box.className="lbx-pod";
  var order=[1,0,2], html='<button class="lbx-sh" type="button" onclick="lbxShare()"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M18 16a3 3 0 0 0-2.4 1.2l-6.7-3.4a3 3 0 0 0 0-3.6l6.7-3.4A3 3 0 1 0 15 5a3 3 0 0 0 .1.8L8.4 9.2a3 3 0 1 0 0 5.6l6.7 3.4A3 3 0 1 0 18 16Z"/></svg>Share</button>';
  order.forEach(function(i){ var r=rows[i], n=i+1;
    if(!r){ html+='<div class="lbx-pc p'+n+' empty" style="--rc:'+CL[i]+'"><div class="lbx-av"></div><b>Open spot</b><small>&nbsp;</small><div class="lbx-bl">'+n+'</div></div>'; return; }
    var al=r.getAttribute("data-al")||"", av=r.querySelector(".gm-av"), sc=r.querySelector(".sc"), small=sc&&sc.querySelector("small"), lab=small?small.textContent.trim():"", num="";
    if(sc){ var c=sc.cloneNode(true); var sm=c.querySelector("small"); if(sm) sm.remove(); num=c.textContent.trim(); }
    var sub=num+(lab?" "+lab:""); if(n===1&&small&&small.querySelector("i")) sub=num+" "+lab;
    html+='<div class="lbx-pc p'+n+'" style="--rc:'+CL[i]+'"><div class="lbx-av">'+(n===1?CROWN:"")+(av?av.outerHTML:"")+'</div><b>'+esc2(al)+'</b><small>'+esc2(sub)+'</small><div class="lbx-bl">'+n+'</div></div>'; });
  box.innerHTML=html; first.parentNode.insertBefore(box,first);
}
var boardObs=null;
function onBoard(){
  var pane=$("gmPaneBoard"); if(!pane||pane.querySelector(".lbx-pod")) return; if(!pane.querySelector(".gm-lb")) return;
  if(boardObs) boardObs.disconnect(); try{ podium(pane); }catch(e){} requestAnimationFrame(function(){ try{ fx(pane); }catch(e){} }); watchBoard();
}
function watchBoard(){ var pane=$("gmPaneBoard"); if(!pane) return; if(!boardObs) boardObs=new MutationObserver(function(){ onBoard(); }); boardObs.observe(pane,{childList:true}); }
/* ---------- banner at the top of Games ---------- */
function weekly(){ var a=null; try{ a=GM.board&&GM.board.weekly; }catch(e){} if(!a){ try{ a=JSON.parse(lg("ddsgm2_pub_weekly")||"null"); }catch(e){} } return a&&a.rows&&a.rows.length?a:null; }
var TR='<svg width="22" height="22" viewBox="0 0 24 24" fill="#3a2a05"><path d="M7 3h10v3h3v3c0 2.2-1.8 4-4 4h-.3A5 5 0 0 1 13 15.9V18h3v3H8v-3h3v-2.1A5 5 0 0 1 8.3 13H8c-2.2 0-4-1.8-4-4V6h3V3Zm-1 5v1c0 1.1.9 2 2 2V8H6Zm12 0h-2v3c1.1 0 2-.9 2-2V8Z"/></svg>';
var lastSig="",lastTry=0;
function bannerHtml(a){
  var rows=a?a.rows.slice(0,3):[], sub="See who is on top this week";
  if(rows.length){ var lead=esc2(rows[0].alias); sub='<u>'+lead+'</u> leads this week';
    try{ if(a.endsAt) sub+=" &middot; resets in "+esc2(gmLeft(a.endsAt)); }catch(e){} }
  var av=rows.map(function(r,i){ return '<span class="lbx-a" style="--rc:'+CL[i]+'"><span>'+(typeof gmAvHtml==="function"?gmAvHtml(r.avatar,r.alias):"")+'</span><em>'+(i+1)+'</em></span>'; }).join("");
  return '<span class="lbx-tr">'+TR+'</span><span class="lbx-mid"><b>Leaderboard</b><i>'+sub+'</i></span><span class="lbx-top">'+av+'</span><span class="lbx-ch">&rsaquo;</span>';
}
function banner(){
  var pane=$("gmPaneLobby"); if(!pane) return; var a=weekly(), sig=a?a.rows.slice(0,3).map(function(r){ return r.alias+r.score; }).join("|")+(a.endsAt||"").toString().slice(0,-4):"none";
  var b=pane.querySelector(".lbx-ban");
  if(!b){ b=document.createElement("button"); b.type="button"; b.className="lbx-ban"; b.setAttribute("aria-label","Open the leaderboard"); b.onclick=function(){ try{ gmTab("board"); }catch(e){} }; b.innerHTML=bannerHtml(a); b.__sig=sig; if(lobObs) lobObs.disconnect(); pane.insertBefore(b,pane.firstChild); watchLobby(); }
  else if(b.__sig!==sig){ b.__sig=sig; b.innerHTML=bannerHtml(a); }
  if(!a&&Date.now()-lastTry>45000){ lastTry=Date.now(); try{ if(typeof gmFetchBoard==="function") gmFetchBoard("weekly"); }catch(e){} }
}
var lobObs=null; function watchLobby(){ var pane=$("gmPaneLobby"); if(!pane) return; if(!lobObs) lobObs=new MutationObserver(function(){ if(!pane.querySelector(".lbx-ban")) banner(); }); lobObs.observe(pane,{childList:true}); }
try{ var f0=window.gmFetchBoard; if(typeof f0==="function"){ window.gmFetchBoard=function(){ var p=f0.apply(this,arguments); if(p&&p.then) p.then(function(){ try{ banner(); }catch(e){} },function(){}); return p; }; } }catch(e){}
try{ var g0=window.gmRenderLobby; if(typeof g0==="function"){ window.gmRenderLobby=function(){ var r=g0.apply(this,arguments); try{ banner(); }catch(e){} return r; }; } }catch(e){}
watchBoard(); setInterval(function(){ try{ var g=$("gmOv"); if(g&&g.classList.contains("open")){ var lp=$("gmPaneLobby"); if(lp&&lp.classList.contains("on")&&!lp.querySelector(".lbx-ban")) banner(); } }catch(e){} },1500);
})();
