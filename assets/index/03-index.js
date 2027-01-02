(function(){
var go={join:"site?join=1",look:"site?skip=1",sponsor:"site?sponsor=1"};
document.addEventListener("click",function(e){var t=e.target.closest("[data-go]");if(t){var b=t;b.style.opacity=.7;location.href=go[t.getAttribute("data-go")]}});
var $=function(i){return document.getElementById(i)},anon=false,type="F",amt=5000,MAIN="https://script.google.com/macros/s/AKfycbycBO8L9AoWMXs10vxmIiSk4RF3rvKpP07u3AvwFdJtEsOk2-PUTDjwTGW_6ul8D_aI/exec";
var SOCIALS=[["YouTube","https://www.youtube.com/@DarkDigitalSpace"],["WhatsApp Channel","https://whatsapp.com/channel/0029VbAQP858kyyPVm8gDL0F"],["Facebook Group","https://facebook.com/groups/2205452993640363/"]];
$("spSoc").innerHTML=SOCIALS.map(function(x){return '<a target="_blank" rel="noopener" href="'+x[1]+'">'+x[0]+'</a>'}).join("");
function show(ok,t,p){$("shB").style.display=ok?"none":"";$("shOk").style.display=ok?"block":"none";if(ok){$("okT").textContent=t;$("okP").textContent=p}}
$("spBtn").onclick=function(){show(false);$("sh").classList.add("open")};
function cl(){$("sh").classList.remove("open")}$("shX").onclick=cl;$("shX2").onclick=cl;
$("spN").onclick=function(){anon=false;$("spN").classList.add("on");$("spA").classList.remove("on");$("spName").style.display=""};
$("spA").onclick=function(){anon=true;$("spA").classList.add("on");$("spN").classList.remove("on");$("spName").style.display="none"};
function setType(t){type=t;[].slice.call($("spType").children).forEach(function(b){b.classList.toggle("on",b.getAttribute("data-t")==t)});$("spF").style.display=t=="F"?"":"none";$("spP").style.display=t=="P"?"":"none";$("spSend").textContent=t=="F"?"Pay with Paystack":"Submit my post";$("spErr").textContent=""}
[].slice.call($("spType").children).forEach(function(b){b.onclick=function(){setType(b.getAttribute("data-t"))}});
[].slice.call($("spAmt").children).forEach(function(b){b.onclick=function(){[].slice.call($("spAmt").children).forEach(function(x){x.classList.remove("on")});b.classList.add("on");amt=+b.getAttribute("data-v");$("spCust").value=""}});
$("spCust").oninput=function(){this.value=this.value.replace(/\D/g,"");if(this.value){[].slice.call($("spAmt").children).forEach(function(x){x.classList.remove("on")});amt=+this.value}};
function call(body){var ctl=new AbortController(),tm=setTimeout(function(){ctl.abort()},20000);body.action="sponsor";
 return fetch(MAIN,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(body),signal:ctl.signal}).then(function(r){return r.json()}).then(function(j){clearTimeout(tm);return j},function(e){clearTimeout(tm);throw e})}
function fail(btn,label,msg,mail){btn.classList.remove("ld");btn.textContent=label;var er=$("spErr");er.textContent=msg||"";
 if(mail)er.innerHTML=(msg?msg+" ":"")+"<a style='color:#6db1ff' href='mailto:darkdigitalspaceteam@gmail.com?subject="+encodeURIComponent("DDS sponsorship")+"'>Email us instead</a>"}
$("spSend").onclick=function(){var nm=$("spName").value.trim(),em=$("spCon").value.trim(),er=$("spErr"),btn=$("spSend"),label=btn.textContent;er.textContent="";
 if(!anon&&!nm){er.textContent="Add your name, or choose to sponsor anonymously.";return}
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)){er.textContent="Add a valid email address.";return}
 var req={anonymous:anon,name:nm,email:em};
 if(type=="F"){if(!(amt>=1000)){er.textContent="The minimum amount is \u20a61,000.";return}req.op="init";req.amount=amt;req.message=$("spMsg").value.trim()}
 else{var lk=$("spLink").value.trim();if(!/^https?:\/\/\S+\.\S+/i.test(lk)){er.textContent="Paste the link to your post (starting with https://).";return}req.op="promo";req.link=lk;req.message=$("spMsg2").value.trim()}
 btn.classList.add("ld");btn.textContent=type=="F"?"Opening Paystack...":"Submitting...";
 call(req).then(function(j){
  if(!j||!j.success)throw new Error((j&&j.message)||"fail");
  if(type=="F"){var u=j.data&&j.data.url;if(!u)throw new Error("fail");try{localStorage.setItem("ddsSpRef",j.data.reference)}catch(e){}location.href=u}
  else{btn.classList.remove("ld");btn.textContent=label;show(true,"Thank you","We received your post. Once we review it, we will share it on our pages and tag you.")}
 }).catch(function(e){fail(btn,label,(e&&e.message&&e.message!="fail"&&e.name!="AbortError")?e.message:"Could not reach us right now.",!(e&&e.message&&e.message!="fail"&&e.name!="AbortError"))})};
/* return from Paystack */
(function(){var m=/[?&]spref=(SPN-[A-Z0-9]+)/.exec(location.search);if(!m)return;var ref=m[1];history.replaceState(null,"",location.pathname+"?landing=1");
 show(true,"Confirming payment","Please wait a moment...");$("sh").classList.add("open");var n=0;
 (function t(){call({op:"verify",ref:ref}).then(function(j){var st=j&&j.data&&j.data.state;
  if(st=="paid")show(true,"Thank you","Your sponsorship was received. A receipt has been sent to your email. You help keep DDS free for every creator.");
  else if(st=="failed"||st=="missing")show(true,"Payment not completed","No money was taken. You can try again any time.");
  else if(++n<6)setTimeout(t,3000);else show(true,"Still confirming","Your payment is being confirmed. You will get an email once it is done.")
 }).catch(function(){if(++n<6)setTimeout(t,3000);else show(true,"Still confirming","Your payment is being confirmed. You will get an email once it is done.")})})()})();
/* auto-scrolling maker strip */
(function(){var c=document.querySelector(".cats");if(!c||matchMedia("(prefers-reduced-motion:reduce)").matches)return;
var kids=[].slice.call(c.children);kids.forEach(function(k){var n=k.cloneNode(true);n.setAttribute("aria-hidden","true");c.appendChild(n)});
var hold=0,pos=0,last=0;function half(){return c.scrollWidth/2}
function hd(){hold=Date.now()+2500}
["touchstart","pointerdown","wheel","mouseenter"].forEach(function(e){c.addEventListener(e,hd,{passive:true})});
c.addEventListener("mouseleave",function(){hold=Date.now()+600});
c.addEventListener("scroll",function(){if(Date.now()<hold)pos=c.scrollLeft},{passive:true});
function tick(t){var dt=Math.min(40,t-last);last=t;if(Date.now()>=hold&&!document.hidden){pos+=dt*.045;if(pos>=half())pos-=half();c.scrollLeft=pos}else{var h=half();if(c.scrollLeft>=h){c.scrollLeft-=h;pos=c.scrollLeft}}requestAnimationFrame(tick)}
requestAnimationFrame(tick)})();
/* desktop: show all reason cards live */
if(matchMedia("(min-width:900px)").matches)[].slice.call(document.getElementById("rs").children).forEach(function(c){c.classList.add("on")});
/* reveal */
var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){x.target.classList.add("in");io.unobserve(x.target)}})},{threshold:.12});
document.querySelectorAll(".ld-up").forEach(function(x){io.observe(x)});
/* reasons carousel */
var rs=document.getElementById("rs"),cards=[].slice.call(rs.children),dots=[].slice.call(document.querySelectorAll("#dots i"));
var io2=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting&&x.intersectionRatio>.6){cards.forEach(function(c,i){c.classList.toggle("on",c===x.target);dots[i].classList.toggle("on",c===x.target)})}})},{root:rs,threshold:[.6,.8]});
cards.forEach(function(c){io2.observe(c)});cards[0].classList.add("on");
/* lanyard: damped pendulum with air drag. Hangs straight; only sways slowly in a faint breeze when untouched or settled. */
var sw=document.getElementById("swing"),strap=document.querySelector(".strap"),pivEl=document.querySelector(".pivot"),idcEl=document.querySelector(".idc"),Y=0,YV=0,YT=0,P=0,PV=0,PT=0,Fd=0,FV=0,FT=0,flipEl=document.getElementById("flip"),a=0,w=0,target=0,drag=false,vel=0,lastTarget=0,last=performance.now(),tt=0,W2=17,R=180/Math.PI;
function step(dt){
 var ty=YT+(drag?0:Math.max(-14,Math.min(14,-w*.06))),tp=PT;YV+=(-62*(Y-ty)-6.5*YV)*dt;Y+=YV*dt;PV+=(-62*(P-tp)-6.5*PV)*dt;P+=PV*dt;FV+=(-70*(Fd-FT)-8*FV)*dt;Fd+=FV*dt;if(Y>72)Y=72;if(Y<-72)Y=-72;if(P>40)P=40;if(P<-40)P=-40;
 if(drag){var na=a+(target-a)*Math.min(1,dt*22);w=(na-a)/dt;a=na;return}
 var e=Math.abs(a)+Math.abs(w)*.08,gain=Math.max(0,1-e/7),breeze=gain*(1.1*Math.sin(tt*1.05)+.5*Math.sin(tt*.63+1.3));
 var drg=.22+.0035*Math.abs(w);
 var acc=-W2*Math.sin(a/R)*R-drg*w+breeze*W2*.55;
 w+=acc*dt;a+=w*dt;
 if(a>58){a=58;w*=-.3}if(a<-58){a=-58;w*=-.3}}
function frame(t){var dt=Math.min(.05,(t-last)/1000);last=t;tt+=dt;var n=4;for(var i=0;i<n;i++)step(dt/n);sw.style.transform="rotate("+a.toFixed(3)+"deg) perspective(900px) rotateX("+P.toFixed(2)+"deg) rotateY("+Y.toFixed(2)+"deg)";var cs=Math.max(.3,Math.cos(Y/R)),sk=a*.07;strap.style.transform="skewX("+(-sk).toFixed(2)+"deg) scaleX("+cs.toFixed(3)+")";pivEl.style.transform="translateX("+(140*Math.tan(sk/R)).toFixed(2)+"px)";flipEl.style.transform="rotateY("+Fd.toFixed(2)+"deg)";idcEl.style.setProperty("--gx",(50-Y*1.6).toFixed(1)+"%");if(vis)requestAnimationFrame(frame);else running=false}
var vis=true,running=true;try{new IntersectionObserver(function(es){vis=es[0].isIntersecting;if(vis&&!running){running=true;last=performance.now();requestAnimationFrame(frame)}}).observe(document.getElementById("lan"))}catch(e){}
w=26;requestAnimationFrame(frame);
var lan=document.getElementById("lan");
function ang(x){var r=lan.getBoundingClientRect();var dx=x-(r.left+r.width/2);return Math.max(-40,Math.min(40,dx/4))}
function aim(e){var r=idcEl.getBoundingClientRect(),px=(e.clientX-(r.left+r.width/2))/(r.width/2),py=(e.clientY-(r.top+r.height/2))/(r.height/2);YT=Math.max(-1,Math.min(1,px))*42;PT=-Math.max(-1,Math.min(1,py))*28}
sw.addEventListener("pointerdown",function(e){aim(e);drag=true;sw.setPointerCapture(e.pointerId);target=ang(e.clientX);lastTarget=target;vel=0;sw.style.cursor="grabbing"});
sw.addEventListener("pointermove",function(e){if(drag){aim(e);var n=ang(e.clientX);vel=vel*.6+(n-lastTarget)*.4*60;lastTarget=target=n}});
var dn=null;sw.addEventListener("pointerdown",function(e){dn={x:e.clientX,y:e.clientY,t:performance.now(),b:e.target.closest&&e.target.closest(".idb")}});
function up(e){if(dn&&Math.abs(e.clientX-dn.x)<7&&Math.abs(e.clientY-dn.y)<7&&performance.now()-dn.t<450&&!dn.b){FT=FT?0:180;FV+=(FT?1:-1)*200}dn=null;if(!drag)return;drag=false;YV+=YT*-4;PV+=PT*-3;YT=0;PT=0;sw.style.cursor="grab";w=Math.max(-260,Math.min(260,vel))}
sw.addEventListener("pointerup",up);sw.addEventListener("pointercancel",up);
var lg=null;function onOri(e){if(e.gamma==null)return;if(lg!=null&&!drag){var d=e.gamma-lg;if(Math.abs(d)>.6)w+=Math.max(-60,Math.min(60,d*3))}lg=e.gamma}
function enableTilt(){window.addEventListener("deviceorientation",onOri)}
try{if(typeof DeviceOrientationEvent!=="undefined"&&typeof DeviceOrientationEvent.requestPermission==="function"){
 document.addEventListener("click",function once(){document.removeEventListener("click",once);DeviceOrientationEvent.requestPermission().then(function(s){if(s==="granted")enableTilt()}).catch(function(){})},{once:true})
}else enableTilt()}catch(e){}
})();
/* team on the id card: founder first, then the rest appear and disappear one by one */
(function(){var MAIN="https://script.google.com/macros/s/AKfycbycBO8L9AoWMXs10vxmIiSk4RF3rvKpP07u3AvwFdJtEsOk2-PUTDjwTGW_6ul8D_aI/exec";
var ph=document.getElementById("idPh"),img=document.getElementById("idImg"),scan=document.getElementById("idScan"),vN=document.getElementById("vName"),vR=document.getElementById("vRole"),vNo=document.getElementById("vNo"),bio=document.getElementById("idBio"),vA=document.getElementById("vAlias"),bkA=document.getElementById("bkAlias"),bkN=document.getElementById("bkName"),dots=document.getElementById("idDots");
if(!ph)return;var team=[{name:"Julian Prosper Pearse",alias:"jp",role:"Founder & Lead Developer",img:"https://darkdigitalspace.com.ng/team/jp.jpg",about:""}],idx=0,busy=false,timer=null,tys=[];
function two(n){return(n<10?"0":"")+n}
function drawDots(){dots.innerHTML="";if(team.length<2)return;team.forEach(function(_,i){var d=document.createElement("i");if(i===idx)d.className="on";dots.appendChild(d)})}
function clearTy(){tys.forEach(clearTimeout);tys=[]}
function fit(el){el.style.fontSize="";var s=13;while(el.scrollWidth>el.clientWidth+1&&s>8){s-=.5;el.style.fontSize=s+"px"}}
function type(el,txt,done){el.classList.add("ty");var i=0;el.textContent="";el.style.fontSize="";(function n(){if(i>=txt.length){el.classList.remove("ty");fit(el);done&&done();return}el.textContent=txt.slice(0,++i);tys.push(setTimeout(n,26+Math.random()*30))})()}
function erase(el,done){el.classList.add("ty");var s=el.textContent;(function n(){if(!s.length){el.classList.remove("ty");done&&done();return}s=s.slice(0,-1);el.textContent=s;tys.push(setTimeout(n,16))})()}
function setImg(m,cb){var src=m.img||"";if(!src){ph.classList.remove("has");cb&&cb();return}var t=new Image();t.onload=function(){img.src=src;ph.classList.add("has");cb&&cb()};t.onerror=function(){ph.classList.remove("has");cb&&cb()};t.src=src}
function show(m,i,first){idx=i;drawDots();var al=String(m.alias||"").replace(/^@/,"").slice(0,30);vA.textContent=al?"@"+al:"@dds";bkA.textContent=al?"@"+al:"";bkN.textContent=m.name||"";var no=two(i+1)+" / "+two(team.length);
 setImg(m,function(){ph.classList.remove("ph-out");void ph.offsetWidth;if(!first){ph.classList.add("ph-in");scan.classList.remove("go");void scan.offsetWidth;scan.classList.add("go")}
  type(vN,String(m.name||"").slice(0,24),function(){type(vR,String(m.role||"").slice(0,38),function(){type(vNo,team.length>1?no:"01",function(){bio.textContent=String(m.about||"").slice(0,600)||"DDS team member.";bio.classList.remove("o");busy=false})})});
 })}
function next(){if(busy||team.length<2)return;busy=true;clearTy();ph.classList.remove("ph-in");ph.classList.add("ph-out");erase(vN,function(){erase(vR,function(){erase(vNo,function(){var n=(idx+1)%team.length;show(team[n],n,false);sched()})})})}
function sched(){clearTimeout(timer);timer=setTimeout(next,(idx===0?6200:4800))}
function start(){if(team.length>1){sched()}drawDots()}
bio.textContent="Founder & Lead Developer of Dark Digital Space.";drawDots();
fetch(MAIN,{method:"POST",headers:{"Content-Type":"text/plain"},body:JSON.stringify({action:"secTeam"})}).then(function(r){return r.json()}).then(function(j){
 if(j&&j.success&&j.data&&j.data.length){team=j.data.filter(function(m){return m&&m.name}).slice(0,7);if(!team.length)return;busy=true;clearTy();show(team[0],0,true);start()}
}).catch(function(){});
document.addEventListener("visibilitychange",function(){if(document.hidden)clearTimeout(timer);else if(team.length>1&&!busy)sched()});
})();
