/* Gate: if this person already has a DDS account, skip the landing and go straight to the site. */
(function(){try{
 var q=new URLSearchParams(location.search),force=q.get("landing");
 var go=function(){var u="site"+(force?"":location.search)+location.hash;document.documentElement.style.visibility="hidden";location.replace(u)};
 if(force)return;
 var d=null;try{d=JSON.parse(localStorage.getItem("ddsUserData")||"null")}catch(e){}
 var signed=!!(d&&(d.email||d.ddsNumber));
 var app=/; wv\)|DDSApp|Android.*Version\/[\d.]+.*Chrome/i.test(navigator.userAgent)&&q.get("app");
 if(signed||q.get("app")||q.get("skip")||location.search.length>1||location.hash.length>1||app)go();
}catch(e){}})();
