(function(){
var TICK='<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 2l2.4 2 3.1-.3 1 3 2.7 1.6-.9 3 .9 3-2.7 1.6-1 3-3.1-.3L12 22l-2.4-2-3.1.3-1-3L2.8 15.7l.9-3-.9-3 2.7-1.6 1-3 3.1.3z" fill="#e5173f"/><path d="M8.2 12.2l2.5 2.5 5-5.2" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
var KEY='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#7fb2ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>';
window.ddsLicIcon='<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>';
var NAMES={view:'View only',remix:'Remix with credit',open:'Open to all'};
window.ddsLicName=function(l){return NAMES[l]||NAMES.view};
window.ddsLicBtn=function(l,own){l=NAMES[l]?l:'view';return'<button type="button" class="ddsl" data-lic="'+l+'" data-own="'+(own?1:0)+'">'+window.ddsLicIcon+' '+NAMES[l]+' &rsaquo;</button>'};
function close(){var o=document.getElementById('ddsShOv');if(!o)return;o.classList.remove('on');setTimeout(function(){o.remove()},220)}
function open(title,icon,short,more){close();var o=document.createElement('div');o.id='ddsShOv';
o.innerHTML='<div class="sh"><h3>'+icon+'<span>'+title+'</span></h3>'+short+'<div class="more">'+more+'</div><button class="tg" type="button">Read more</button><button class="cl" type="button">Close</button></div>';
o.addEventListener('click',function(e){if(e.target===o)close()});
o.querySelector('.cl').onclick=close;
var tg=o.querySelector('.tg'),mo=o.querySelector('.more');tg.onclick=function(){var on=mo.classList.toggle('on');tg.textContent=on?'Read less':'Read more'};
document.body.appendChild(o);requestAnimationFrame(function(){o.classList.add('on')})}
function ver(){open('Verified author',TICK,
'<p>The red tick means DDS has verified this author. They are a real member with a following, and the tick is active right now.</p>',
'<p><b>What it gives them</b></p><p>A short link for each project (darkdigitalspace.com.ng/p/name/project), and their project names are protected so nobody else can use them.</p><p><b>What it does not mean</b></p><p>It does not mean DDS owns or guarantees the project. Every project is still scanned by Space Protect, and you can report anything unsafe.</p><p><b>How long it lasts</b></p><p>The tick is bought for a set number of days. When the days end it goes away unless the author renews.</p><p><b>How to get it</b></p><p>In the DDS app open Account, then Get verified.</p>')}
function lic(l,own){l=NAMES[l]?l:'view';var P={
view:{m:['Only you can see the code. Other people can run your project, but cannot copy or download the code.','<p>The code stays private on DDS. People can open and run the project without seeing it.</p><p>You can change the licence any time from Edit project.</p>'],
o:['You can run this project. The owner chose to keep the code private, so it cannot be copied or downloaded.','<p>Run-only means the project works for you, but the source is hidden.</p><p>If you want to build something similar, make your own project. Copying this one is not allowed.</p>']},
remix:{m:['Others may copy and change your project. Your name and a link to your original stay on every copy.','<p>People who remix your project must keep your credit. If a remixer finds something to fix in your project, they can send the fix to you and your team, so you all work on it together.</p><p>You can change the licence any time from Edit project.</p>'],
o:['You may remix this project. Your copy must keep the owner\'s name and a link to the original.','<p>Found a bug or an improvement? Send it to the owner and their team instead of keeping it only in your copy, so the original gets better for everyone.</p><p>Your own remix is yours to change, but the credit and link stay on it.</p>']},
open:{m:['Anyone can copy and change your project for free. Your credit is still shown.','<p>Open to all is the most relaxed licence. People can use your code in their own projects without asking.</p><p>You can change the licence any time from Edit project. Copies that were already made keep the licence they had.</p>'],
o:['This project is free to copy and change. The owner\'s credit is still shown.','<p>You can use the code in your own projects without asking. Keep the credit to the owner.</p><p>Found a fix? Sending it back to the owner is welcome.</p>']}}[l][own?'m':'o'];
open(NAMES[l]+' <span class="pill">'+(own?'Your project':'Licence')+'</span>',KEY,'<p>'+P[0]+'</p>',P[1])}
document.addEventListener('click',function(e){var t=e.target&&e.target.closest?e.target.closest('.vbd,.ddsl'):null;if(!t)return;e.preventDefault();e.stopPropagation();
if(t.classList.contains('vbd'))ver();else lic(t.getAttribute('data-lic'),t.getAttribute('data-own')==='1')},true);
window.ddsVerInfo=ver;window.ddsLicInfo=lic;
})();
