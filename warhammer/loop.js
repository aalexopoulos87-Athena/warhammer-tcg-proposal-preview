/* Warhammer 40K play loop: a Stormhawk Interceptor flies a tall Mattel-style circuit (invisible route) over a battlefield,
   counter-clockwise, 1 lap = LAP s, past strongholds 1 (bottom) > 2 (right) > 3 (top) > 4 (left); a Primaris jump-pack squad follows.
   The aircraft uses 8 pre-rendered yaw views (5 renders + 3 mirrors) that crossfade as it turns, so it always stays upright.
   Ground war (artillery blasts, smoke, las-bolts) is drawn on a canvas from the same deterministic clock.
   Pauses off-screen; reduced motion shows a static frame. */
(function(){
  var root=document.querySelector('.loopc');if(!root)return;
  var PI=Math.PI,LAP=20,STATIC_T=14.6,TRAIL=0.085,VBW=1290,VBH=1900;
  var O=root.querySelector('.lplane[data-lane=outside]'),I=root.querySelector('.lplane[data-lane=inside]');
  var LO=O.getTotalLength(),LI=I.getTotalLength();
  var ATS=JSON.parse(root.getAttribute('data-ats')),FORTS=JSON.parse(root.getAttribute('data-forts'));
  var bays=[].slice.call(root.querySelectorAll('.lpbay')),sts=[].slice.call(root.querySelectorAll('.lpst'));
  var hawk=root.querySelector('.lphawk'),hB=hawk.querySelector('.hB'),hS=hawk.querySelector('.hS');
  var VS=[].slice.call(hB.querySelectorAll('.hv')).map(function(el,k){return{a:+el.getAttribute('data-a')*PI/180,el:el,sh:hS.querySelectorAll('.hv')[k],on:-1};});
  var trailH=root.querySelector('.lptrail.o'),trailM=root.querySelector('.lptrail.i');
  var mar=[].slice.call(root.querySelectorAll('.lpmar'));
  var cv=root.querySelector('canvas.lpfx'),cx=cv&&cv.getContext('2d');
  var N=900,PT=[],i;
  for(i=0;i<N;i++){var a=O.getPointAtLength(LO*i/N),b=O.getPointAtLength(LO*((i+3)%N)/N),c=O.getPointAtLength(LO*((i-3+N)%N)/N);PT.push({x:a.x,y:a.y,hd:Math.atan2(b.y-c.y,b.x-c.x)});}
  function dA(a,b){var d=b-a;while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;return d;}
  function at(u){u=((u%1)+1)%1;var f=u*N,i0=Math.floor(f)%N,i1=(i0+1)%N,r=f-Math.floor(f),p=PT[i0],q=PT[i1];
    return{x:p.x+(q.x-p.x)*r,y:p.y+(q.y-p.y)*r,hd:p.hd+dA(p.hd,q.hd)*r};}
  /* smooth heading: average over a short window so view switches are calm */
  function heading(u){var sx=0,sy=0;for(var k=-4;k<=4;k++){var h=at(u+k*0.0025).hd;sx+=Math.cos(h);sy+=Math.sin(h);}return Math.atan2(sy,sx);}
  var HYS=10*PI/180,WX=5,VW=[];
  (function(){var sel=new Array(N),cur=-1,k,i,j;
    for(j=0;j<2*N;j++){i=j%N;var h=heading(i/N),best=0,bd=9;for(k=0;k<VS.length;k++){var d=Math.abs(dA(VS[k].a,h));if(d<bd){bd=d;best=k;}}
      if(cur<0||Math.abs(dA(VS[cur].a,h))>bd+HYS)cur=best;sel[i]=cur;}
    for(i=0;i<N;i++){var cnt={};for(j=-WX;j<=WX;j++){var q=sel[(i+j+N)%N];cnt[q]=(cnt[q]||0)+1;}
      var arr=Object.keys(cnt).map(function(q){return[+q,cnt[q]/(2*WX+1)];}).sort(function(a,b){return b[1]-a[1];});VW.push(arr);}})();
  function sstep(a,b,x){x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);}
  var D=180/PI,active=-1,pin=-1,pinT=0;
  function setActive(n){if(n===active)return;active=n;
    bays.forEach(function(b,j){if(j===n)b.setAttribute('data-lit','');else b.removeAttribute('data-lit');});
    sts.forEach(function(s,j){if(j===n){s.setAttribute('data-lit','');s.setAttribute('aria-current','step');}else{s.removeAttribute('data-lit');s.removeAttribute('aria-current');}});}
  function setView(v,op,rot){var o=op.toFixed(3);if(op<0.004){if(v.on!==0){v.el.style.opacity='0';v.sh.style.opacity='0';v.el.style.visibility=v.sh.style.visibility='hidden';v.on=0;}return;}
    if(v.on!==1){v.el.style.visibility=v.sh.style.visibility='visible';v.on=1;}
    v.el.style.opacity=o;v.sh.style.opacity=o;var tr='rotate('+rot.toFixed(2)+')';v.el.setAttribute('transform',tr);v.sh.setAttribute('transform',tr);}
  /* ---------- ground war ---------- */
  var SPOTS=[[250,560],[300,450],[270,1180],[260,1330],[1050,640],[1000,470],[1040,1180],[1020,1340],[450,330],[870,330],[430,1580],[880,1560]];
  function hsh(a,b){var x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x);}
  var CH=9,LIFE=2.1;
  function blast(x,y,tau,s,seed){var c=cx;
    var k,f;
    /* scorch */
    c.globalCompositeOperation='source-over';
    c.fillStyle='rgba(8,5,3,'+(0.55*Math.min(1,tau*5)*(1-Math.max(0,(tau-1.4)/0.7))).toFixed(3)+')';
    c.beginPath();c.ellipse(x,y,70*s,42*s,0,0,2*PI);c.fill();
    /* smoke puffs rising */
    for(k=0;k<5;k++){var st=0.15+k*0.08;if(tau<st)continue;f=(tau-st)/(LIFE-st);var r=(26+70*f)*s,px=x+(hsh(seed,k)-0.5)*60*s+f*30*s,py=y-(20+150*f)*s-k*10*s;
      c.fillStyle='rgba(92,86,80,'+(0.42*(1-f)).toFixed(3)+')';c.beginPath();c.arc(px,py,r,0,2*PI);c.fill();}
    c.globalCompositeOperation='lighter';
    /* flash */
    if(tau<0.18){f=tau/0.18;var g=c.createRadialGradient(x,y-10*s,0,x,y-10*s,170*s*(0.4+f));g.addColorStop(0,'rgba(255,250,225,'+(1-f)+')');g.addColorStop(0.3,'rgba(255,200,110,'+(0.8*(1-f))+')');g.addColorStop(1,'rgba(255,120,30,0)');c.fillStyle=g;c.beginPath();c.arc(x,y-10*s,170*s*(0.4+f),0,2*PI);c.fill();}
    /* shockwave ring */
    if(tau<0.7){f=tau/0.7;var e=1-Math.pow(1-f,3);c.strokeStyle='rgba(255,226,170,'+(0.75*(1-f)).toFixed(3)+')';c.lineWidth=(9*(1-f)+1)*s;c.beginPath();c.ellipse(x,y,(20+150*e)*s,(12+90*e)*s,0,0,2*PI);c.stroke();}
    /* fireball lobes */
    c.globalCompositeOperation='source-over';
    if(tau<1.0){f=tau/1.0;for(k=0;k<6;k++){var ang=hsh(seed,k+9)*2*PI,dist=(10+34*f)*s,rr=(30+74*Math.sin(Math.min(1,f*1.8)*PI*0.5))*s*(0.7+0.5*hsh(seed,k+20)),fx=x+Math.cos(ang)*dist,fy=y-(18+60*f)*s+Math.sin(ang)*dist*0.6,al=(1-f)*(1-f);
      var g2=c.createRadialGradient(fx,fy,0,fx,fy,rr);g2.addColorStop(0,'rgba(255,224,140,'+al+')');g2.addColorStop(0.3,'rgba(255,128,24,'+(0.95*al)+')');g2.addColorStop(0.7,'rgba(190,40,6,'+(0.6*al)+')');g2.addColorStop(1,'rgba(90,10,0,0)');c.fillStyle=g2;c.beginPath();c.arc(fx,fy,rr,0,2*PI);c.fill();}}
    c.globalCompositeOperation='lighter';
    /* hot core + ground glow */
    if(tau<0.55){f=tau/0.55;var g3=c.createRadialGradient(x,y-30*s,0,x,y-30*s,90*s);g3.addColorStop(0,'rgba(255,245,200,'+(0.95*(1-f))+')');g3.addColorStop(0.4,'rgba(255,170,60,'+(0.6*(1-f))+')');g3.addColorStop(1,'rgba(255,90,10,0)');c.fillStyle=g3;c.beginPath();c.arc(x,y-30*s,90*s,0,2*PI);c.fill();}
    if(tau<1.4){f=tau/1.4;var g4=c.createRadialGradient(x,y,0,x,y,170*s);g4.addColorStop(0,'rgba(255,120,30,'+(0.45*(1-f))+')');g4.addColorStop(1,'rgba(255,60,0,0)');c.fillStyle=g4;c.beginPath();c.ellipse(x,y,170*s,105*s,0,0,2*PI);c.fill();}
    /* debris */
    if(tau<1.3){f=tau/1.3;for(k=0;k<12;k++){var a2=hsh(seed,k+40)*2*PI,v=(140+220*hsh(seed,k+60))*s,vz=(180+260*hsh(seed,k+80))*s,tt=tau,dx=Math.cos(a2)*v*tt,dy=Math.sin(a2)*v*tt*0.6-(vz*tt-0.5*700*s*tt*tt);
      c.fillStyle='rgba(255,'+(150+Math.round(80*hsh(seed,k)))+',60,'+(0.9*(1-f)).toFixed(3)+')';c.fillRect(x+dx-2.5*s,y+dy-2.5*s,5*s,5*s);}}
  }
  var BOLTS=[[2,1,'255,70,50'],[1,3,'120,200,255'],[3,0,'200,120,255'],[0,2,'120,200,255'],[2,3,'255,70,50']];
  function bolts(t){var c=cx;c.globalCompositeOperation='lighter';c.lineCap='round';
    BOLTS.forEach(function(B,j){var P=2.9+0.53*j,lt=(t+j*1.37)%P;for(var q=0;q<3;q++){var tau=lt-q*0.14;if(tau<0||tau>0.55)continue;var f=tau/0.5,A=FORTS[B[0]],Z=FORTS[B[1]];
      var ax=A[0],ay=A[1]-60,zx=Z[0]+(hsh(j,Math.floor((t+j*1.37)/P)+q)-0.5)*90,zy=Z[1]-20;
      if(f<=1){var hx=ax+(zx-ax)*f,hy=ay+(zy-ay)*f,L=0.06,tx=ax+(zx-ax)*Math.max(0,f-L),ty=ay+(zy-ay)*Math.max(0,f-L);
        c.strokeStyle='rgba('+B[2]+',.35)';c.lineWidth=14;c.beginPath();c.moveTo(tx,ty);c.lineTo(hx,hy);c.stroke();
        c.strokeStyle='rgba(255,255,240,.95)';c.lineWidth=4;c.beginPath();c.moveTo(tx,ty);c.lineTo(hx,hy);c.stroke();}
      else{var g=c.createRadialGradient(zx,zy,0,zx,zy,40);g.addColorStop(0,'rgba(255,240,200,'+(1-(f-1)*10)+')');g.addColorStop(1,'rgba('+B[2]+',0)');c.fillStyle=g;c.beginPath();c.arc(zx,zy,40,0,2*PI);c.fill();}}});}
  var cw=0,chh=0,dpr=1;
  function sizeCanvas(){if(!cv)return;dpr=Math.min(2,window.devicePixelRatio||1);var w=cv.clientWidth,h=cv.clientHeight;if(Math.round(w*dpr)!==cw||Math.round(h*dpr)!==chh){cw=cv.width=Math.round(w*dpr);chh=cv.height=Math.round(h*dpr);}}
  function drawFx(t){if(!cx)return;sizeCanvas();cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,cw,chh);cx.setTransform(cw/VBW,0,0,chh/VBH,0,0);
    for(var c=0;c<CH;c++){var P=1.9+0.31*c,ph=c*0.83,n=Math.floor((t+ph)/P),tau=(t+ph)-n*P;if(tau>LIFE)continue;
      var sp=SPOTS[Math.floor(hsh(c,n)*SPOTS.length)],s=1.0+0.5*hsh(n,c+3);blast(sp[0]+(hsh(c+5,n)-0.5)*50,sp[1]+(hsh(c+7,n)-0.5)*40,tau,s,c*31+n);}
    bolts(t);cx.globalCompositeOperation='source-over';}
  function render(t){
    var u=(t/LAP)%1,s=at(u),h=heading(u);
    var tr=dA(at(u-0.012).hd,at(u+0.012).hd)/0.024/(2*PI),bank=Math.max(-1,Math.min(1,tr*0.55));
    var alt=0.5+0.5*Math.sin(2*PI*t/(LAP/2)),sc=0.92+0.14*alt,bob=Math.sin(t*1.9)*3;
    hawk.setAttribute('transform','translate('+s.x.toFixed(1)+' '+(s.y+bob).toFixed(1)+')');
    /* yaw view chosen with hysteresis along the route (precomputed), short crossfade at each switch */
    var wi=VW[Math.round(u*N)%N],v1k=wi[0][0];
    VS.forEach(function(v,k){var op=0;for(var q=0;q<wi.length;q++)if(wi[q][0]===k)op=wi[q][1];var rot=Math.max(-16,Math.min(16,dA(v.a,h)*D*0.5))+bank*-8;setView(v,op,rot);});
    hB.setAttribute('transform','scale('+sc.toFixed(3)+')');
    var so=1+alt*0.8;
    hS.setAttribute('transform','translate('+(70*so).toFixed(1)+' '+(110*so).toFixed(1)+') scale('+(sc*0.8).toFixed(3)+' '+(sc*0.62).toFixed(3)+')');
    hS.style.opacity=(1-0.4*alt).toFixed(3);
    trailH.style.strokeDashoffset=(-(u*LO-430)).toFixed(1);
    var um=u-TRAIL;
    mar.forEach(function(m,j){var L=((um*LI-j*84)%LI+LI)%LI,p=I.getPointAtLength(L),q=I.getPointAtLength((L+8)%LI),hd=Math.atan2(q.y-p.y,q.x-p.x);
      var off=(j===1?-30:j===2?28:0),nx=-Math.sin(hd),ny=Math.cos(hd),xx=p.x+nx*off,yy=p.y+ny*off+Math.sin(t*2.3+j*1.9)*5;
      var flip=Math.cos(hd)<-0.05?-1:1,tilt=Math.max(-10,Math.min(10,Math.sin(hd)*-6*flip));
      m.setAttribute('transform','translate('+xx.toFixed(1)+' '+yy.toFixed(1)+') rotate('+tilt.toFixed(1)+') scale('+flip+' 1)');});
    trailM.style.strokeDashoffset=(-(((um*LI)%LI+LI)%LI-210)).toFixed(1);
    drawFx(t);
    var n=0,best=9;ATS.forEach(function(a,j){var d=((u-a)%1+1)%1;if(d<best){best=d;n=j;}});
    if(pin>=0&&performance.now()<pinT)n=pin;else pin=-1;
    setActive(n);root.__state={t:t,u:u,active:n,bank:bank,alt:alt,lap:LAP,view:+VS[v1k].el.getAttribute('data-a'),x:s.x,y:s.y};
  }
  function tap(j){pin=j;pinT=performance.now()+5000;active=-1;render(T);}
  bays.concat(sts).forEach(function(el){var j=+el.getAttribute('data-i');el.addEventListener('click',function(){tap(j);});
    el.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();tap(j);}});});
  var T=0,last=0,raf=0,vis=false,frozen=false,reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function loop(ts){if(last)T+=Math.min(0.05,(ts-last)/1000);last=ts;render(T);raf=requestAnimationFrame(loop);}
  function start(){if(raf||reduce||frozen)return;last=0;raf=requestAnimationFrame(loop);}
  function stop(){cancelAnimationFrame(raf);raf=0;}
  window.addEventListener('resize',function(){if(!raf)render(T);});
  if(reduce){T=STATIC_T;render(T);root.classList.add('static');}
  else{render(0);if('IntersectionObserver'in window){new IntersectionObserver(function(e){vis=e[0].isIntersecting;vis?start():stop();},{threshold:0.1}).observe(root);}else start();}
  window.__loopSeek=function(t){frozen=true;stop();T=t;render(t);return root.__state;};
  window.__loopRun=function(){frozen=false;start();};
  window.__loopState=function(){return Object.assign({running:!!raf},root.__state);};
  var srcs=[].slice.call(root.querySelectorAll('image')).map(function(e){return e.getAttribute('href');}).concat([].slice.call(root.querySelectorAll('img')).map(function(e){return e.currentSrc||e.src;}));
  window.__loopReady=Promise.all(srcs.filter(function(v,i,a){return a.indexOf(v)===i;}).map(function(u){return new Promise(function(r){var im=new Image();im.onload=function(){r(true);};im.onerror=function(){r(false);};im.src=u;});}));
})();
