(function(){
window.vb=function(x){return x&&(x.verified===true||String(x.verified).toLowerCase()==='true')?'<svg class="vbd" viewBox="0 0 24 24" aria-label="Verified author" role="img"><path d="M12 2l2.4 2 3.1-.3 1 3 2.7 1.6-.9 3 .9 3-2.7 1.6-1 3-3.1-.3L12 22l-2.4-2-3.1.3-1-3L2.8 15.7l.9-3-.9-3 2.7-1.6 1-3 3.1.3z" fill="#e5173f"/><path d="M8.2 12.2l2.5 2.5 5-5.2" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>':''};
window.au=function(a){return a&&a.claimable?'Support by '+esc(a.author||'DDS member')+' <em class="clmt">Claimable</em>':esc(a&&a.author||'DDS member')+vb(a)};
function open_(what){var p=document.getElementById('agP');p.textContent=what+' is done inside the DDS Codelab app, where your account, bits and files live. Download it if you do not have it yet, then open it and do it there.';document.getElementById('appGo').classList.add('open')}
window.ddsAppGoClose=function(){document.getElementById('appGo').classList.remove('open')};
window.ddsAppGoDl=function(b){b.disabled=true;var t=b.textContent;b.textContent='Please wait...';try{ddsDownloadApk('codelab',b)}catch(e){showToast('Could not start the download','error')}setTimeout(function(){b.disabled=false;b.textContent=t},2500)};
window.ddsAppGoHave=function(){ddsAppGoClose();try{localStorage.setItem('dds_has_app','1')}catch(e){}showToast('Open DDS Codelab on your phone and do it there','info')};
var ob=window.openBoost,oe=window.openEdit;
window.openBoost=function(){open_('Boosting a project')};
window.openEdit=function(){open_('Editing a project')};
})();
