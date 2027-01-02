(function(){
var seen={},idx=0,timer=null;
function sesc(x){return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function left(e){var ms=new Date(e+'T23:59:59').getTime()-Date.now();if(isNaN(ms))return'';if(ms<=0)return'Happening now';var d=Math.floor(ms/864e5);return d>0?d+(d===1?' day':' days')+' left':Math.max(1,Math.floor(ms/36e5))+' h left'}
function card(x,i){var im=x.thumb||'';return'<div class="adk'+(im?' hi':'')+(x.rec?' rc':'')+'" data-ad="'+sesc(x.adId||'')+'" data-id="'+sesc(x.id||'')+'" onclick="ddsAdOpen(this)"'+(im?' style="background-image:url(\''+sesc(im)+'\')"':'')+'>'
 +(x.eventTitle?'<span class="ev">'+sesc(x.eventTitle)+(x.eventDate?' \u00b7 '+sesc(left(x.eventDate)):'')+'</span>':'')+'<span class="sp">'+(x.rec?'Recommended':'Sponsored')+'</span>'
 +'<div class="ab"><b>'+sesc(x.title||'')+'</b><p>'+sesc(x.promo||'Check out this project')+'</p><span class="by">by '+sesc(x.author||x.alias||'DDS member')+'</span></div><span class="go">Open</span></div>'}
window.ddsAdOpen=function(el){var ad=el.getAttribute('data-ad'),id=el.getAttribute('data-id');if(ad)spaceFetch({action:'adClick',adId:ad}).catch(function(){});if(id)openPd(id)};
function mark(){var tr=document.querySelector('#adsl .adtr');if(!tr)return;var w=tr.clientWidth||1,i=Math.round(tr.scrollLeft/(w+10));var ds=document.querySelectorAll('#adsl .addots i');for(var k=0;k<ds.length;k++)ds[k].classList.toggle('on',k===i);idx=i;var c=tr.children[i];if(c&&c.getAttribute('data-ad')&&!seen[c.getAttribute('data-ad')]){seen[c.getAttribute('data-ad')]=1;spaceFetch({action:'adSeen',adId:c.getAttribute('data-ad')}).catch(function(){})}}
function fill(){var el=document.getElementById('adsl');if(!el||el.dataset.r)return;el.dataset.r='1';
 spaceFetch({action:'getAds'}).then(function(r){var l=(r&&r.data)||[];if(!Array.isArray(l)||!l.length)return;el.innerHTML='<div class="ah"><div class="sv-h" style="margin:0 2px 0">Spotlight</div></div><div class="adtr">'+l.map(card).join('')+'</div>'+(l.length>1?'<div class="addots">'+l.map(function(_,i){return'<i class="'+(i?'':'on')+'"></i>'}).join('')+'</div>':'');
  var tr=el.querySelector('.adtr');tr.addEventListener('scroll',function(){clearTimeout(tr.__t);tr.__t=setTimeout(mark,80)});mark();
  clearInterval(timer);timer=setInterval(function(){var t=document.querySelector('#adsl .adtr');if(!t){clearInterval(timer);return}if(t.children.length<2||document.hidden)return;var n=(idx+1)%t.children.length;t.scrollTo({left:n*(t.clientWidth+10),behavior:'smooth'})},4800)}).catch(function(){})}
setInterval(fill,600);
})();
