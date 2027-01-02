(function(){var o0=window.renderAnalytics;if(typeof o0!=="function")return;
window.renderAnalytics=function(e){o0(e);if(!e||!e.length)return;var t=document.getElementById("anStatsPane");if(!t)return;
var N=function(x){return Number(x)||0},V=e.reduce(function(a,p){return a+N(p.views)},0),D=e.reduce(function(a,p){return a+N(p.downloads)},0),L=e.reduce(function(a,p){return a+N(p.likes)},0);
var pct=function(a,b){return b?(a/b*100).toFixed(1)+"%":"0%"};
var best=e.slice().sort(function(a,b){return N(b.views)-N(a.views)})[0],bl=e.slice().sort(function(a,b){return N(b.likes)/(N(b.views)||1)-N(a.likes)/(N(a.views)||1)})[0];
var noviews=e.filter(function(p){return !N(p.views)}).length,boosted=e.filter(function(p){return p.promoted||p.boostExpiry}).length;
var ins=[];
if(best&&N(best.views))ins.push('<div><i class="fas fa-trophy"></i><span><b>'+esc(best.title)+'</b> is your most viewed project with '+fmtN(N(best.views))+' views.</span></div>');
if(bl&&N(bl.likes))ins.push('<div><i class="fas fa-heart"></i><span>People love <b>'+esc(bl.title)+'</b> most: '+pct(N(bl.likes),N(bl.views))+' of viewers liked it.</span></div>');
if(V&&L/V<.03)ins.push('<div><i class="fas fa-lightbulb"></i><span>Fewer than 3 in 100 viewers like your projects. A clearer cover picture and a shorter description usually help.</span></div>');
if(noviews)ins.push('<div><i class="fas fa-eye-slash"></i><span>'+noviews+' project'+(noviews>1?'s have':' has')+' no views yet. Boost one to get it seen.</span></div>');
if(!boosted&&e.length)ins.push('<div><i class="fas fa-fire"></i><span>None of your projects are boosted right now. A boost puts it at the top of Space.</span></div>');
if(!ins.length)ins.push('<div><i class="fas fa-seedling"></i><span>Keep publishing. Your numbers will grow here.</span></div>');
var rows=e.slice().sort(function(a,b){return N(b.views)-N(a.views)}).slice(0,8).map(function(p){var tot=N(p.views)+N(p.likes)+N(p.downloads)||1;return'<tr><td>'+esc(p.title)+'</td><td>'+fmtN(N(p.views))+'</td><td>'+fmtN(N(p.likes))+'</td><td>'+fmtN(N(p.downloads))+'</td><td>'+pct(N(p.likes),N(p.views))+'</td></tr>'}).join("");
var bars=e.slice().sort(function(a,b){return N(b.views)-N(a.views)}).slice(0,5).map(function(p){var tot=N(p.views)+N(p.likes)*5+N(p.downloads)*3||1;return'<div style="font-size:12px;color:#d6e4fa">'+esc(p.title)+'</div><div class="an2-bar"><i style="width:'+(N(p.views)/tot*100)+'%;background:#2f8fff"></i><i style="width:'+(N(p.likes)*5/tot*100)+'%;background:#ff5d8f"></i><i style="width:'+(N(p.downloads)*3/tot*100)+'%;background:#35d49a"></i></div>'}).join("");
var x=document.createElement("div");x.id="an2";
x.innerHTML='<div class="an2-card"><h4>WHAT THIS MEANS</h4><div class="an2-ins">'+ins.join("")+'</div></div>'
+'<div class="an2-card"><h4>HOW PEOPLE REACT</h4><div class="an2-rate"><div><b>'+pct(L,V)+'</b><span>LIKE RATE</span></div><div><b>'+pct(D,V)+'</b><span>DOWNLOAD RATE</span></div><div><b>'+(V/e.length|0)+'</b><span>VIEWS / PROJECT</span></div></div></div>'
+'<div class="an2-card"><h4>MIX PER PROJECT</h4><div class="an2-lg"><span><b style="background:#2f8fff"></b>Views</span><span><b style="background:#ff5d8f"></b>Likes</span><span><b style="background:#35d49a"></b>Downloads</span></div>'+bars+'</div>'
+'<div class="an2-card"><h4>ALL PROJECTS</h4><table class="an2-tbl"><tr><th>NAME</th><th>VIEWS</th><th>LIKES</th><th>DL</th><th>LIKE %</th></tr>'+rows+'</table></div>';
var old=document.getElementById("an2");old&&old.remove();t.appendChild(x)}})();
