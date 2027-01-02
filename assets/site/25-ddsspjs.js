(function(){
var b=document.getElementById("spBody");if(!b)return;
["#spOv .x"].length;
[".sp4s",".search-wrap",".chip-row","#grid"].forEach(function(q){var n=document.querySelector(q);if(n&&!b.contains(n))b.appendChild(n)});
window.spOpen=function(){try{gmClose()}catch(e){}try{mkClose()}catch(e){}try{lnClose()}catch(e){}try{closeMenu()}catch(e){}try{gmFixTop()}catch(e){}
document.getElementById("spOv").classList.add("open");document.body.classList.add("sp-open");try{tabMark("explore")}catch(e){}b.scrollTop=0};
window.spClose=function(){var o=document.getElementById("spOv");if(!o||!o.classList.contains("open"))return;o.classList.remove("open");document.body.classList.remove("sp-open");try{tabMark("home")}catch(e){}};
var tg=window.tabGo;window.tabGo=tabGo=function(e){if(e==="explore"){spOpen();return}if(e==="games"||e==="market"||e==="me"||e==="new"){}spClose();return tg(e)};
var ow=window.openPd;
})();
