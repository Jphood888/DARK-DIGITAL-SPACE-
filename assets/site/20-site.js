/* Space: "You might also like" under an open project, like Play Store */
(function(){
  function similar(){
    var sh=document.getElementById("pdSheet"); if(!sh||sh.querySelector(".sp-sim")||!window.curProj) return;
    if(!sh.querySelector(".pd-desc")) return;
    var cat=curProj.category||curProj.actionType||"", list=allProjs.filter(function(a){return a.id!==curProj.id&&((a.category||a.actionType||"")===cat)}).slice(0,10);
    if(!list.length) list=allProjs.filter(function(a){return a.id!==curProj.id}).slice(0,10);
    if(!list.length) return;
    var d=document.createElement("div"); d.className="sp-sim"; d.style.cssText="padding:1rem 0 .5rem";
    d.innerHTML='<div class="sp-h">You might also like</div><div class="hrow">'+list.map(cardHTML).join("")+'</div>';
    sh.appendChild(d);
  }
  var ob=new MutationObserver(function(){similar()});
  function start(){var sh=document.getElementById("pdSheet"); if(sh) ob.observe(sh,{childList:true,subtree:true})}
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",start); else start();
})();
