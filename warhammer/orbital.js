/* Top-down burnt-parchment battlefield: Marneus Calgar's Space Marines vs Abaddon's Chaos Space Marines.
   One deterministic 16s timeline drives units, fire, melee, falls, explosions and every readout. */
(function(){
var root=document.querySelector('.orb');if(!root)return;
var box=root.querySelector('.mapbox'),cv=box.querySelector('canvas'),ctx=cv.getContext('2d');
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var T=16,H=8,N=8,STATIC_T=5.35,PI=Math.PI;
var IMP={name:'imp',a:'#2c56d6',a2:'#1b3a9e',hi:'#6f93ff',trim:'#e8b830',dk:'#0f1d55',tr:'#ffd65a'};
var CHS={name:'chs',a:'#b3161f',a2:'#6e0b10',hi:'#ff5a3c',trim:'#2a1a12',dk:'#2a0507',tr:'#ff3b2e'};
function rng(s){return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function cl(x){return x<0?0:x>1?1:x;}
function ease(x){x=cl(x);return x*x*(3-2*x);}
function mod(a,b){return ((a%b)+b)%b;}
function front(t){t=mod(t,T);var A=0.3,w=t<H?t/H:(t-H)/H,p=ease((w-0.3)/0.55),wob=0.02*Math.sin(w*PI*7)*(1-Math.abs(2*w-1));
 return (t<H?(-A+2*A*p):(A-2*A*p))+wob;}
function phaseOf(t){var w=mod(t,H)/H;return w<0.18?0:w<0.36?1:w<0.82?2:3;}
var R0=rng(11),units=[];
function mk(side,i){var hero=i===N-1,fr=i%2===0,Y=fr?[-0.6,-0.2,0.2,0.6][i/2]:[-0.42,0.02,0.42][(i-1)/2];
 return{side:side,i:i,hero:hero,y:hero?0.0:Y+(R0()-0.5)*0.03,d:hero?0.5:(fr?0.03:(i===3?0.2:0.25))+R0()*0.02,ph:R0()*6.28,per:0.95+R0()*0.6,die:null,res:null};}
for(var i=0;i<N;i++)units.push(mk(IMP,i));for(i=0;i<N;i++)units.push(mk(CHS,i));
function U(side,i){return units[(side===IMP?0:N)+i];}
[[CHS,0,3.0],[CHS,2,3.8],[CHS,4,4.6],[CHS,6,5.4],[IMP,1,4.2],[IMP,5,5.7]].forEach(function(a){var u=U(a[0],a[1]);u.die=a[2];u.res=8;});
[[IMP,0,11.0],[IMP,2,11.8],[IMP,4,12.6],[IMP,6,13.4],[CHS,1,12.2],[CHS,5,13.7]].forEach(function(a){var u=U(a[0],a[1]);u.die=a[2];u.res=16;});
function since(u,t){return mod(t-u.die,T);}
function isDead(u,t){return u.die!==null&&since(u,t)<mod(u.res-u.die,T);}
function sinceRes(u,t){return u.die===null?99:mod(t-u.res,T);}
function pushing(side,t){return (mod(t,T)<H)===(side===IMP);}
function swingPh(u,t){return mod(t*1.0/u.per+u.ph,1);} /* chaos melee cycle 0..1 */
function pos(u,t){var f=front(t),s=u.side===IMP?-1:1,dep=0,sr=sinceRes(u,t);
 if(u.die!==null&&sr<1.4&&!isDead(u,t))dep=(1-ease(sr/1.4))*0.18;
 var gap=u.side===IMP?0.13:0.05,lunge=0;
 if(u.side===CHS&&!u.hero){var w=swingPh(u,t);lunge=0.035*Math.sin(PI*cl((w-0.25)/0.5));}
 var x=f+s*(gap+u.d+dep)-s*lunge+0.008*Math.sin(t*2.7+u.ph);x=Math.max(-0.86,Math.min(0.86,x));
 return{x:x,y:u.y+0.012*Math.sin(t*1.9+u.ph*1.3)};}
var X=[],R1=rng(31);
for(i=0;i<30;i++){var te=i*T/30+R1()*0.4,pi=mod(te,T)<H,s=(R1()<0.72?(pi?1:-1):(pi?-1:1));X.push({t:te,s:s,ox:0.04+R1()*0.22,y:(R1()-0.5)*1.3,r:0.8+R1()*0.5,warp:!pi&&s<0&&R1()<0.5});}
[6.85,7.1,7.35,7.55].forEach(function(t,k){X.push({t:t,s:1,ox:0.1+k*0.06,y:-0.45+k*0.3,r:1.7,big:1,lance:1});});
[14.85,15.1,15.35].forEach(function(t,k){X.push({t:t,s:-1,ox:0.1+k*0.07,y:-0.35+k*0.35,r:1.6,big:1,warp:1});});
X.forEach(function(e){e.x=Math.max(-0.82,Math.min(0.82,front(e.t)+e.s*e.ox));e.y=Math.max(-0.78,Math.min(0.78,e.y));});
/* sizing & base layers */
var W=0,dpr=1,K=0,S=0,base=null,mapImg=new Image(),mapOK=false,fx=document.createElement('canvas'),fctx=fx.getContext('2d');
mapImg.onload=function(){mapOK=true;size();render(cur());};mapImg.src=box.getAttribute('data-map');
function size(){var b=cv.getBoundingClientRect();W=Math.max(200,Math.round(b.width));dpr=Math.min(2,window.devicePixelRatio||1);
 cv.width=fx.width=W*dpr;cv.height=fx.height=W*dpr;K=W*0.44;S=W*0.03;MS=W<450?1.18:1;base=buildBase();}
function P(x,y){return[W/2+x*K,W/2+y*K];}
function buildBase(){var c=document.createElement('canvas');c.width=W*dpr;c.height=W*dpr;var g=c.getContext('2d');g.scale(dpr,dpr);
 if(!mapOK)return c;g.drawImage(mapImg,0,0,W,W);g.globalCompositeOperation='source-atop';g.fillStyle='rgba(206,184,140,.30)';g.fillRect(0,0,W,W);g.globalCompositeOperation='source-over';
 /* inked tactical grid + coordinates, masked to the parchment */
 var o=document.createElement('canvas');o.width=W*dpr;o.height=W*dpr;var q=o.getContext('2d');q.scale(dpr,dpr);
 q.strokeStyle='rgba(25,15,6,.38)';q.lineWidth=1;q.setLineDash([3,4]);
 for(var k=-4;k<=4;k++){var p=W/2+k*K*0.25;q.beginPath();q.moveTo(p,0);q.lineTo(p,W);q.stroke();q.beginPath();q.moveTo(0,p);q.lineTo(W,p);q.stroke();}
 q.setLineDash([]);q.font='700 '+Math.max(9,W*0.017)+'px "Barlow Condensed",sans-serif';q.fillStyle='rgba(30,18,6,.75)';
 'ABCDEFGH'.split('').forEach(function(L,j){q.fillText(L,W/2+(-1+j*0.25+0.11)*K,W/2-K*0.86);q.fillText(String(j+1),W/2-K*0.9,W/2+(-1+j*0.25+0.14)*K);});
 q.globalCompositeOperation='destination-in';q.drawImage(mapImg,0,0,W,W);g.drawImage(o,0,0,W,W);
 return c;}
/* ---------- warriors (local space: forward = +x) ---------- */
/* ---------- 3D miniature sprites (studio renders, facing right) ---------- */
var SPR={},sprN=0,MS=1;
var SP={sm_trooper:{w:0.092,m:[[0.48,0.26]]},sm_calgar:{w:0.125,m:[[0.47,-0.11],[0.35,0.38]]},csm_trooper:{w:0.098,m:[[0.3,0.22]]},csm_abaddon:{w:0.13,m:[[0.48,-0.2]]}};
['sm_trooper','sm_calgar','csm_trooper','csm_abaddon'].forEach(function(k){var im=new Image();im.onload=function(){sprN++;if(base)render(cur());};im.src=(box.getAttribute('data-spr')||'')+k+'.webp';SPR[k]=im;});
function sprKey(u){return u.side===IMP?(u.hero?'sm_calgar':'sm_trooper'):(u.hero?'csm_abaddon':'csm_trooper');}
function dims(u){var k=sprKey(u),im=SPR[k],w=W*SP[k].w*MS,h=im.naturalWidth?w*im.naturalHeight/im.naturalWidth:w*0.8;return{k:k,im:im,w:w,h:h,m:SP[k].m};}
function jit(u,t){return u.hero?0:0.05*Math.sin(t*1.3+u.ph);}
function swingAng(w){if(w<0.45)return -0.2*ease(w/0.45);if(w<0.62)return -0.2+0.48*ease((w-0.45)/0.17);return 0.28-0.28*ease((w-0.62)/0.38);}
function shadowOn(d,k){ctx.shadowColor='rgba(18,9,2,'+(0.62*(k===undefined?1:k))+')';ctx.shadowBlur=Math.max(4,d.w*0.09)*dpr;ctx.shadowOffsetX=d.w*0.07*dpr;ctx.shadowOffsetY=d.w*0.1*dpr;}
function shadowOff(){ctx.shadowColor='rgba(0,0,0,0)';ctx.shadowBlur=0;ctx.shadowOffsetX=0;ctx.shadowOffsetY=0;}
function glow(x,y,r,rgb,a){var g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,250,225,'+a+')');g.addColorStop(0.35,'rgba('+rgb+','+(a*0.85)+')');g.addColorStop(1,'rgba('+rgb+',0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill();}
function firing(u,t){if(u.side!==IMP)return{f:0,k:0};var per=u.per*(pushing(IMP,t)?0.62:0.95),dt=mod(t+u.ph,per);return{f:dt<0.12?1-dt/0.12:0,k:Math.floor((t+u.ph)/per)};}
function drawLiving(u,t,alpha){var p=pos(u,t),q=P(p.x,p.y),d=dims(u),fi=firing(u,t),w=u.side===CHS?swingPh(u,t):0,sw=u.side===CHS?swingAng(w):0;
 var bob=1+0.022*Math.sin(t*7+u.ph),rec=fi.f>0?-d.w*0.06*fi.f:0;
 if(u.hero){ctx.save();ctx.strokeStyle=u.side===IMP?'rgba(232,184,48,.8)':'rgba(255,50,40,.8)';ctx.lineWidth=1.5;ctx.setLineDash([4,3]);ctx.beginPath();ctx.ellipse(q[0],q[1]+d.h*0.05,d.w*0.62,d.h*0.62,0,0,2*PI);ctx.stroke();ctx.restore();}
 ctx.save();ctx.globalAlpha=alpha;ctx.translate(q[0],q[1]);ctx.rotate(jit(u,t));if(u.side===CHS)ctx.scale(-1,1);ctx.rotate(sw);ctx.translate(rec,0);ctx.scale(bob,bob);
 if(d.im.naturalWidth){shadowOn(d);ctx.drawImage(d.im,-d.w/2,-d.h/2,d.w,d.h);shadowOff();}
 ctx.globalCompositeOperation='lighter';
 if(fi.f>0){(u.hero?[d.m[fi.k%2]]:d.m).forEach(function(m){var mx=m[0]*d.w,my=m[1]*d.h;glow(mx+d.w*0.04,my,d.w*0.28*fi.f+2,'255,170,40',0.95*fi.f);
  ctx.fillStyle='rgba(255,230,150,'+fi.f+')';ctx.beginPath();ctx.moveTo(mx,my-d.w*0.05);ctx.lineTo(mx+d.w*0.3*fi.f,my);ctx.lineTo(mx,my+d.w*0.05);ctx.fill();});}
 if(u.side===CHS&&w>0.42&&w<0.7){var gk=1-Math.abs((w-0.55)/0.15);var hm=d.m[0];glow(hm[0]*d.w,hm[1]*d.h,d.w*0.32,u.hero?'255,30,30':'255,60,30',0.55*cl(gk));}
 ctx.globalCompositeOperation='source-over';
 if(u.side===CHS&&w>0.45&&w<0.72){var k=(w-0.45)/0.27,rad=d.w*0.62;ctx.lineCap='round';
  ctx.strokeStyle='rgba(255,50,30,'+(0.85*(1-k))+')';ctx.lineWidth=d.w*0.07*(1-k*0.5);ctx.beginPath();ctx.arc(0,d.h*0.05,rad,-0.95+1.2*k-0.7,-0.95+1.2*k+0.5,false);ctx.stroke();
  ctx.strokeStyle='rgba(255,225,190,'+(0.7*(1-k))+')';ctx.lineWidth=Math.max(1,d.w*0.02);ctx.stroke();}
 ctx.restore();
 return{u:u,p:p,q:q,d:d,w:w};}
function drawFallen(u,t){var tsd=since(u,t),q=pos(u,u.die),pp=P(q.x,q.y),fade=1,d=dims(u);
 if(!isDead(u,t)){var after=mod(t-u.res,T);if(after<1.8)fade=1-after/1.8;else return;}
 var dying=isDead(u,t)&&tsd<0.7,k=dying?ease(tsd/0.7):1,dir=u.side===IMP?-1:1;
 ctx.save();ctx.globalAlpha=fade;
 var g=ctx.createRadialGradient(pp[0],pp[1],0,pp[0],pp[1],d.w*0.75);g.addColorStop(0,'rgba(55,8,4,'+(0.6*k)+')');g.addColorStop(0.55,'rgba(25,12,4,'+(0.45*k)+')');g.addColorStop(1,'rgba(20,10,4,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(pp[0],pp[1],d.w*0.75,0,2*PI);ctx.fill();
 ctx.translate(pp[0],pp[1]);ctx.rotate(jit(u,u.die)+dir*(PI*0.5)*k);if(u.side===CHS)ctx.scale(-1,1);ctx.scale(1-0.08*k,1-0.22*k);
 ctx.filter='brightness('+(1-0.5*k).toFixed(2)+') saturate('+(1-0.55*k).toFixed(2)+') sepia('+(0.25*k).toFixed(2)+')';
 if(d.im.naturalWidth){shadowOn(d,1-0.5*k);ctx.drawImage(d.im,-d.w/2,-d.h/2,d.w,d.h);shadowOff();}
 ctx.filter='none';ctx.restore();
 if(dying){var h=tsd/0.7;ctx.save();ctx.globalAlpha=1-h;ctx.strokeStyle=u.side===IMP?'#ff3b2e':'#ffd65a';ctx.lineWidth=3;ctx.beginPath();ctx.arc(pp[0],pp[1],d.w*(0.25+h*0.6),0,2*PI);ctx.stroke();
  ctx.globalCompositeOperation='lighter';glow(pp[0],pp[1],d.w*0.45*(1-h*0.4),u.side===IMP?'255,60,40':'255,200,80',0.9*(1-h));ctx.globalCompositeOperation='source-over';
  ctx.fillStyle='rgba(50,44,40,'+(0.55*(1-h))+')';ctx.beginPath();ctx.arc(pp[0]+d.w*0.1,pp[1]-d.w*(0.1+h*0.45),d.w*(0.15+h*0.35),0,2*PI);ctx.fill();ctx.restore();}}
function alive(side,t){var a=[];for(var i=0;i<N;i++){var u=U(side,i);if(!isDead(u,t))a.push(u);}return a;}
function drawTracers(t){var foes=alive(CHS,t);if(!foes.length)return;
 alive(IMP,t).forEach(function(u){var per=u.per*(pushing(IMP,t)?0.62:0.95),kk=Math.floor((t+u.ph)/per),dt=mod(t+u.ph,per);if(dt>0.3)return;
  var a=pos(u,t),v=foes[(kk*7+u.i*3)%foes.length],b=pos(v,t),Q=P(a.x,a.y),B=P(b.x,b.y),d=dims(u),m=u.hero?d.m[kk%2]:d.m[0],A=[Q[0]+m[0]*d.w+d.w*0.05,Q[1]+m[1]*d.h];
  var k=dt/0.3,hx=A[0]+(B[0]-A[0])*k,hy=A[1]+(B[1]-A[1])*k,tx=A[0]+(B[0]-A[0])*Math.max(0,k-0.25),ty=A[1]+(B[1]-A[1])*Math.max(0,k-0.25);
  ctx.lineCap='round';ctx.strokeStyle='rgba(20,10,4,.5)';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(hx,hy);ctx.stroke();
  ctx.strokeStyle=u.i%3===0?'#9fd0ff':IMP.tr;ctx.lineWidth=2.4;ctx.stroke();ctx.fillStyle='#fff6d0';ctx.beginPath();ctx.arc(hx,hy,2.2,0,2*PI);ctx.fill();
  if(k>0.85){ctx.fillStyle='rgba(255,200,90,'+((1-k)/0.15)+')';ctx.beginPath();ctx.arc(B[0],B[1],S*0.55,0,2*PI);ctx.fill();}});}
function drawMeleeSparks(t,liv){var imps=alive(IMP,t).map(function(u){return pos(u,t);});
 liv.forEach(function(L){if(L.u.side!==CHS||L.w<0.5||L.w>0.64)return;var hx=L.q[0]-L.d.m[0][0]*L.d.w-L.d.w*0.1,hy=L.q[1]+L.d.m[0][1]*L.d.h;
  var near=imps.some(function(p){var Q=P(p.x,p.y);return Math.hypot(Q[0]-hx,Q[1]-hy)<L.d.w*0.9;});if(!near)return;
  var k=(L.w-0.5)/0.14;ctx.strokeStyle='rgba(255,210,120,'+(1-k)+')';ctx.lineWidth=1.6;for(var j=0;j<9;j++){var a=j*0.7+L.u.i,r1=L.d.w*(0.05+k*0.25),r2=r1+L.d.w*0.14;ctx.beginPath();ctx.moveTo(hx+Math.cos(a)*r1,hy+Math.sin(a)*r1);ctx.lineTo(hx+Math.cos(a)*r2,hy+Math.sin(a)*r2);ctx.stroke();}});}
function drawScorch(t){X.forEach(function(e){var dt=mod(t-e.t,T);if(dt>9)return;var q=P(e.x,e.y),r=K*0.09*e.r,a=dt<0.4?dt/0.4:1-cl((dt-5)/4);
 var g=ctx.createRadialGradient(q[0],q[1],0,q[0],q[1],r);g.addColorStop(0,'rgba(18,8,2,'+(0.7*a)+')');g.addColorStop(0.6,'rgba(40,20,6,'+(0.3*a)+')');g.addColorStop(1,'rgba(40,20,6,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(q[0],q[1],r,0,2*PI);ctx.fill();});}
function drawBooms(t){X.forEach(function(e){var dt=mod(t-e.t,T);if(dt>3.2)return;var q=P(e.x,e.y),s=K*e.r;
 if(e.lance&&dt<0.35){var kl=dt/0.35,lg=ctx.createRadialGradient(q[0],q[1],0,q[0],q[1],s*0.16);lg.addColorStop(0,'rgba(220,240,255,'+(1-kl)+')');lg.addColorStop(1,'rgba(120,170,255,0)');ctx.fillStyle=lg;ctx.beginPath();ctx.arc(q[0],q[1],s*0.16,0,2*PI);ctx.fill();}
 if(dt<1.3){var k=dt/1.3,core=s*0.11*ease(Math.min(1,dt/0.22))*(1-k*0.4),g=ctx.createRadialGradient(q[0],q[1],0,q[0],q[1],core*1.6);
  if(e.warp){g.addColorStop(0,'rgba(255,225,240,'+(1-k)+')');g.addColorStop(0.4,'rgba(255,50,80,'+(0.9*(1-k))+')');g.addColorStop(1,'rgba(120,0,40,0)');}
  else{g.addColorStop(0,'rgba(255,252,230,'+(1-k)+')');g.addColorStop(0.35,'rgba(255,170,50,'+(0.95*(1-k))+')');g.addColorStop(1,'rgba(200,40,10,0)');}
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(q[0],q[1],core*1.6,0,2*PI);ctx.fill();
  ctx.strokeStyle=(e.warp?'rgba(255,80,110,':'rgba(255,225,160,')+(0.9*(1-k))+')';ctx.lineWidth=Math.max(0.5,4*(1-k));ctx.beginPath();ctx.arc(q[0],q[1],s*0.26*ease(k*1.3),0,2*PI);ctx.stroke();
  if(dt<0.7){var kk=dt/0.7;ctx.strokeStyle='rgba(255,200,90,'+(1-kk)+')';ctx.lineWidth=1.8;for(var j=0;j<11;j++){var an=j*0.571+e.t,r1=s*0.04+s*0.16*kk,r2=r1+s*0.05;ctx.beginPath();ctx.moveTo(q[0]+Math.cos(an)*r1,q[1]+Math.sin(an)*r1);ctx.lineTo(q[0]+Math.cos(an)*r2,q[1]+Math.sin(an)*r2);ctx.stroke();}}}
 if(dt>0.2){var ks=(dt-0.2)/3;for(var m=0;m<3;m++){var rr2=s*(0.04+0.08*ks)*(1+m*0.3);ctx.fillStyle='rgba(42,36,32,'+(0.5*(1-ks))+')';ctx.beginPath();ctx.arc(q[0]+Math.sin(e.t*3+m)*s*0.05*ks,q[1]-s*0.07*ks*(m+1)*0.6,rr2,0,2*PI);ctx.fill();}}});}
function drawFront(t){var f=front(t),x=P(f,0)[0],pi=pushing(IMP,t),col=pi?'232,184,48':'255,59,46';
 fctx.setTransform(dpr,0,0,dpr,0,0);fctx.globalCompositeOperation='source-over';fctx.clearRect(0,0,W,W);
 fctx.fillStyle='rgba(44,86,214,.07)';fctx.fillRect(0,0,x,W);fctx.fillStyle='rgba(179,22,31,.08)';fctx.fillRect(x,0,W-x,W);
 fctx.strokeStyle='rgba('+col+',.35)';fctx.lineWidth=14;fctx.beginPath();for(var y=0;y<=W;y+=W/40){var xx=x+Math.sin(y*0.05+t*2)*K*0.012+Math.sin(y*0.13-t*3)*K*0.006;y===0?fctx.moveTo(xx,y):fctx.lineTo(xx,y);}fctx.stroke();
 fctx.strokeStyle='rgba('+col+',.95)';fctx.lineWidth=2.4;fctx.setLineDash([10,6]);fctx.lineDashOffset=-t*30;fctx.stroke();fctx.setLineDash([]);
 fctx.fillStyle='rgba('+col+',.95)';for(var k=-3;k<=3;k++){var yy=W/2+k*K*0.27,dir=pi?1:-1,xx2=x+dir*K*0.035;fctx.beginPath();fctx.moveTo(xx2+dir*K*0.035,yy);fctx.lineTo(xx2,yy-K*0.025);fctx.lineTo(xx2,yy+K*0.025);fctx.fill();}
 if(mapOK){fctx.globalCompositeOperation='destination-in';fctx.drawImage(mapImg,0,0,W,W);}
 ctx.drawImage(fx,0,0,W,W);}
/* readouts */
var el={};root.querySelectorAll('[data-k]').forEach(function(n){el[n.getAttribute('data-k')]=n;});var stn=root.querySelectorAll('.st');
var ROM=['I','II','III','IV','V','VI','VII','VIII'];
function deaths(side,t){var c=0;units.forEach(function(u){if(u.side===side&&u.die!==null&&u.die<=mod(t,T))c++;});var per=units.filter(function(u){return u.side===side&&u.die!==null;}).length;return Math.floor(t/T)*per+c;}
function setTxt(k,v){if(el[k]&&el[k].textContent!==v)el[k].textContent=v;}
function readouts(t){var tm=mod(t,T),f=front(t),ic=cl((f+0.86)/1.72),pi=tm<H,ph=phaseOf(t),w=mod(t,H)/H;
 setTxt('ic',Math.round(ic*100)+'%');setTxt('cc',Math.round((1-ic)*100)+'%');
 if(el.icb)el.icb.style.width=(ic*100).toFixed(1)+'%';if(el.ccb)el.ccb.style.width=((1-ic)*100).toFixed(1)+'%';
 setTxt('ia',String(alive(IMP,t).length));setTxt('ca',String(alive(CHS,t).length));setTxt('ix',String(deaths(IMP,t)));setTxt('cx',String(deaths(CHS,t)));
 var pI=pi?Math.min(5,Math.floor(w*6)):0,pC=pi?0:Math.min(5,Math.floor(w*6));
 [['im',pI],['cm',pC]].forEach(function(a){var n=el[a[0]];if(!n)return;for(var j=0;j<n.children.length;j++)n.children[j].classList.toggle('on',j<a[1]);});
 if(el.iu)el.iu.classList.toggle('fire',pi&&ph===3);if(el.cu)el.cu.classList.toggle('fire',!pi&&ph===3);
 setTxt('mo',pi?'Calgar pushes \u2192':'\u2190 Abaddon counter-charges');root.classList.toggle('pimp',pi);root.classList.toggle('pchs',!pi);
 if(el.mob)el.mob.style.width=(ease((w-0.3)/0.55)*100).toFixed(1)+'%';
 var col=Math.max(0,Math.min(7,Math.floor((f+1)/2*8)));setTxt('fs','Grid '+'ABCDEFGH'[col]+' \u00b7 Sector '+ROM[col]);
 setTxt('clk','Turn '+(Math.floor(t/T)*2+(pi?1:2))+' \u00b7 T+'+(tm<10?'0':'')+tm.toFixed(1));
 stn.forEach(function(n,j){n.classList.toggle('on',j===ph);n.classList.toggle('done',j<ph);});}
function render(t){if(!base)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,W);ctx.drawImage(base,0,0,W,W);
 drawScorch(t);drawFront(t);
 units.forEach(function(u){if(u.die!==null)drawFallen(u,t);});
 var liv=[],order=units.filter(function(u){return !isDead(u,t);}).sort(function(a,b){return a.y-b.y;});
 order.forEach(function(u){var sr=sinceRes(u,t),al=u.die!==null&&sr<0.4?sr/0.4:1;
  if(u.die!==null&&sr<0.7){var p=pos(u,t),q=P(p.x,p.y),k=sr/0.7;ctx.strokeStyle=(u.side===IMP?'rgba(232,184,48,':'rgba(255,90,60,')+(1-k)+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(q[0],q[1],S*(0.6+k*2),0,2*PI);ctx.stroke();}
  liv.push(drawLiving(u,t,al));});
 drawTracers(t);drawMeleeSparks(t,liv);drawBooms(t);readouts(t);}
var tAcc=0,last=null,running=false,raf=0,visible=false;
function cur(){return reduce?STATIC_T:tAcc;}
function loop(ts){if(!running)return;if(last!==null)tAcc+=Math.min(0.05,(ts-last)/1000);last=ts;render(tAcc);raf=requestAnimationFrame(loop);}
function start(){if(running||reduce)return;running=true;last=null;raf=requestAnimationFrame(loop);}
function stop(){running=false;cancelAnimationFrame(raf);}
size();render(cur());
window.addEventListener('resize',function(){size();render(cur());});
if('IntersectionObserver' in window){new IntersectionObserver(function(es){es.forEach(function(e){visible=e.isIntersecting;visible?start():stop();});},{rootMargin:'80px'}).observe(box);}else start();
document.addEventListener('visibilitychange',function(){if(document.hidden)stop();else if(visible)start();});
if(reduce){root.classList.add('still');tAcc=STATIC_T;}
window.__orbSeek=function(t){stop();tAcc=t;render(t);};
window.__orbReady=function(){return mapOK&&sprN===4;};
})();
