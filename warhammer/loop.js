/* Warhammer 40K play-loop circuit: tall racetrack (Mattel Hot Wheels/Barbie homage).
   Stormhawk Interceptor flies the outside lane counter-clockwise, 1 lap = LAP s, past stations 1 (bottom) > 2 (right) > 3 (top) > 4 (left);
   a Primaris jump-pack squad follows on the inside lane. Pauses off-screen; reduced motion shows a static frame. */
(function(){
  var root=document.querySelector('.loopc');if(!root)return;
  var svg=root.querySelector('svg'),PI=Math.PI,LAP=20,STATIC_T=14.2,NOSE=0.78,HW=262,MW=118,TRAIL=0.085;
  var O=root.querySelector('.lplane[data-lane=outside]'),I=root.querySelector('.lplane[data-lane=inside]');
  var LO=O.getTotalLength(),LI=I.getTotalLength();
  var ATS=JSON.parse(root.getAttribute('data-ats'));
  var bays=[].slice.call(root.querySelectorAll('.lpbay')),sts=[].slice.call(root.querySelectorAll('.lpst'));
  var hawk=root.querySelector('.lphawk'),hN=hawk.querySelector('.hN'),hM=hawk.querySelector('.hM'),hS=hawk.querySelector('.hS');
  var trailH=root.querySelector('.lptrail.o'),trailM=root.querySelector('.lptrail.i');
  var mar=[].slice.call(root.querySelectorAll('.lpmar'));
  /* sample the outside lane: position + heading, with hysteresis on sprite mirroring so it never flips upside down */
  var N=900,PT=[],i,k;
  for(i=0;i<N;i++){var a=O.getPointAtLength(LO*i/N),b=O.getPointAtLength(LO*((i+3)%N)/N),c=O.getPointAtLength(LO*((i-3+N)%N)/N);PT.push({x:a.x,y:a.y,hd:Math.atan2(b.y-c.y,b.x-c.x)});}
  var mir=new Array(N),st=Math.cos(PT[0].hd)<0;
  for(k=0;k<2*N;k++){i=k%N;var cs=Math.cos(PT[i].hd);if(cs>0.6)st=false;else if(cs<-0.6)st=true;mir[i]=st?1:0;}
  var MIX=new Array(N),W=10;for(i=0;i<N;i++){var s=0;for(k=-W;k<=W;k++)s+=mir[(i+k+N)%N];MIX[i]=s/(2*W+1);}
  function lerpA(a,b,f){var d=b-a;while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;return a+d*f;}
  function at(u){u=((u%1)+1)%1;var f=u*N,i0=Math.floor(f)%N,i1=(i0+1)%N,r=f-Math.floor(f),p=PT[i0],q=PT[i1];
    return{x:p.x+(q.x-p.x)*r,y:p.y+(q.y-p.y)*r,hd:lerpA(p.hd,q.hd,r),m:MIX[i0]+(MIX[i1]-MIX[i0])*r};}
  var D=180/PI,active=-1,pin=-1,pinT=0;
  function setActive(n){if(n===active)return;active=n;
    bays.forEach(function(b,j){if(j===n)b.setAttribute('data-lit','');else b.removeAttribute('data-lit');});
    sts.forEach(function(s,j){if(j===n){s.setAttribute('data-lit','');s.setAttribute('aria-current','step');}else{s.removeAttribute('data-lit');s.removeAttribute('aria-current');}});}
  function render(t){
    var u=(t/LAP)%1,s=at(u),bob=Math.sin(t*1.7)*4,bank=Math.max(-0.14,Math.min(0.14,(at(u+0.006).hd-s.hd)*1.1));
    var gN='rotate('+((s.hd-NOSE+bank*0.5)*D).toFixed(2)+')',gM='rotate('+((s.hd-PI+NOSE-bank*0.5)*D).toFixed(2)+') scale(-1 1)';
    hawk.setAttribute('transform','translate('+s.x.toFixed(1)+' '+(s.y+bob).toFixed(1)+')');
    hN.setAttribute('transform',gN);hM.setAttribute('transform',gM);
    hN.style.opacity=(1-s.m).toFixed(3);hM.style.opacity=s.m.toFixed(3);
    hS.setAttribute('transform','translate(26 42) '+(s.m>0.5?gM:gN));
    trailH.style.strokeDashoffset=(-(u*LO-330)).toFixed(1);
    /* squad on the inside lane, trailing the Stormhawk */
    var um=u-TRAIL;
    mar.forEach(function(m,j){var L=((um*LI-j*84)%LI+LI)%LI,p=I.getPointAtLength(L),q=I.getPointAtLength((L+8)%LI),hd=Math.atan2(q.y-p.y,q.x-p.x);
      var off=(j===1?-30:j===2?28:0),nx=-Math.sin(hd),ny=Math.cos(hd),x=p.x+nx*off,y=p.y+ny*off+Math.sin(t*2.3+j*1.9)*5;
      var flip=Math.cos(hd)<-0.05?-1:1,tilt=Math.max(-10,Math.min(10,Math.sin(hd)*-6*flip));
      m.setAttribute('transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+') rotate('+tilt.toFixed(1)+') scale('+flip+' 1)');});
    trailM.style.strokeDashoffset=(-(((um*LI)%LI+LI)%LI-210)).toFixed(1);
    /* the last station passed lights up (unless a station was tapped) */
    var n=0,best=9;ATS.forEach(function(a,j){var d=((u-a)%1+1)%1;if(d<best){best=d;n=j;}});
    if(pin>=0&&performance.now()<pinT)n=pin;else pin=-1;
    setActive(n);root.__state={t:t,u:u,active:n,mirror:s.m,lap:LAP};
  }
  function tap(j){pin=j;pinT=performance.now()+5000;active=-1;render(T);}
  bays.concat(sts).forEach(function(el){var j=+el.getAttribute('data-i');el.addEventListener('click',function(){tap(j);});
    el.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();tap(j);}});});
  var T=0,last=0,raf=0,vis=false,frozen=false,reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function loop(ts){if(last)T+=Math.min(0.05,(ts-last)/1000);last=ts;render(T);raf=requestAnimationFrame(loop);}
  function start(){if(raf||reduce||frozen)return;last=0;raf=requestAnimationFrame(loop);}
  function stop(){cancelAnimationFrame(raf);raf=0;}
  if(reduce){T=STATIC_T;render(T);root.classList.add('static');}
  else{render(0);if('IntersectionObserver'in window){new IntersectionObserver(function(e){vis=e[0].isIntersecting;vis?start():stop();},{threshold:0.1}).observe(root);}else start();}
  window.__loopSeek=function(t){frozen=true;stop();T=t;render(t);return root.__state;};
  window.__loopRun=function(){frozen=false;start();};
  window.__loopState=function(){return Object.assign({running:!!raf},root.__state);};
  var srcs=[].slice.call(root.querySelectorAll('image')).map(function(e){return e.getAttribute('href');}).concat([].slice.call(root.querySelectorAll('img')).map(function(e){return e.currentSrc||e.src;}));
  window.__loopReady=Promise.all(srcs.filter(function(v,i,a){return a.indexOf(v)===i;}).map(function(u){return new Promise(function(r){var im=new Image();im.onload=function(){r(true);};im.onerror=function(){r(false);};im.src=u;});}));
})();
