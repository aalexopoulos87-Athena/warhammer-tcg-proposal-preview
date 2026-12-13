/* Top-down burnt-parchment battlefield: Marneus Calgar's Space Marines vs Abaddon's Chaos Space Marines.
   One deterministic 16s timeline drives units, fire, melee, falls, explosions and every readout. */
(function(){
var root=document.querySelector('.orb');if(!root)return;
var box=root.querySelector('.circuit'),cv=box.querySelector('canvas'),mctx=cv.getContext('2d'),bc=document.createElement('canvas'),ctx=bc.getContext('2d');
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var T=16,H=8,N=8,STATIC_T=5.4,PI=Math.PI;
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
var W=0,M=0,dpr=1,K=0,S=0,base=null,mapImg=new Image(),mapOK=false,fx=document.createElement('canvas'),fctx=fx.getContext('2d');
mapImg.onload=function(){mapOK=true;size();render(cur());};mapImg.src=box.getAttribute('data-map');
function size(){var b=cv.getBoundingClientRect();CW=Math.max(260,Math.round(b.width));CHt=Math.max(260,Math.round(b.height));dpr=Math.min(2,window.devicePixelRatio||1);TALL=CW<=760;
 SC=CHt/(TALL?640:790);RX=TALL?CW*0.385:CW*0.36;RY=TALL?CHt*0.40:CHt*0.42;
 M=Math.round(2*Math.sqrt((TALL?0.9:0.84)/(1/(RX*RX)+1/(RY*RY))));W=M;MX=Math.round((CW-M)/2);MY=Math.round((CHt-M)/2);
 cv.width=Math.round(CW*dpr);cv.height=Math.round(CHt*dpr);bc.width=bc.height=fx.width=fx.height=Math.round(M*dpr);
 K=M*0.44;S=M*0.03;MS=M<330?1.4:(M<450?1.18:1);base=buildBase();buildTrack();}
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
['sm_trooper','sm_calgar','csm_trooper','csm_abaddon','stormhawk'].forEach(function(k){var im=new Image();im.onload=function(){sprN++;if(k==='stormhawk')mkSil();if(base)render(cur());};im.src=(box.getAttribute('data-spr')||'')+k+'.webp';SPR[k]=im;});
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
/* ---------- Stormhawk Interceptor top cover: flight loop, anti-air, evasion ---------- */
var CW=0,CHt=0,MX=0,MY=0,TALL=false,RX=0,RY=0,SC=1,sil=null,silOK=false,trackPath=null;
function psi(t){return 2*PI*t/H;}
function baseXY(t){var a=psi(t);return[CW/2+RX*Math.sin(a),CHt/2-RY*Math.cos(a)];}
function bell(x){x=Math.abs(x);return x>=1?0:Math.pow(Math.cos(x*PI/2),2);}
function offs(t){var e=0,su=0,ro=0,A=CHt*(TALL?0.03:0.05),k0=Math.floor(t/0.8);
 for(var k=k0-1;k<=k0+2;k++){var tb=0.8*(k+1),kk=mod(k,20),s=kk%2?1:-1;e+=s*A*bell((t-(tb-0.32))/0.34);
  if(kk%2)su=Math.max(su,bell((t-(tb-0.3))/0.5));
  if(kk%4===0){var x=(t-(tb-0.64))/0.62;if(x>=0&&x<=1)ro=s*2*PI*ease(x);}}
 return{e:e,su:su,ro:ro};}
function finalXY(t){var a=baseXY(t-0.02),b=baseXY(t+0.02),c=baseXY(t),tx=b[0]-a[0],ty=b[1]-a[1],l=Math.hypot(tx,ty)||1,o=offs(t);return[c[0]-ty/l*o.e,c[1]+tx/l*o.e,o];}
function hdAt(t){var a=finalXY(t-0.03),b=finalXY(t+0.03);return Math.atan2(b[1]-a[1],b[0]-a[0]);}
function unwrap(a){while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;return a;}
function lite(t){var p=finalXY(t);return{x:p[0],y:p[1],hd:hdAt(t),o:p[2]};}
function hstate(t){var p=lite(t),yaw=unwrap(hdAt(t+0.12)-hdAt(t-0.12))/0.24;p.bank=Math.max(-0.75,Math.min(0.75,yaw*0.32));p.roll=p.o.ro;p.su=p.o.su;return p;}
function pw(){return M*0.2*(MS>1.3?0.95:(MS>1?1.1:1));}
function pdims(){var im=SPR.stormhawk,w=pw();return{im:im,w:w,h:im.naturalWidth?w*im.naturalHeight/im.naturalWidth:w*0.62};}
function mkSil(){var im=SPR.stormhawk;if(!im.naturalWidth)return;sil=document.createElement('canvas');sil.width=im.naturalWidth;sil.height=im.naturalHeight;var g=sil.getContext('2d');g.drawImage(im,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#000';g.fillRect(0,0,sil.width,sil.height);silOK=true;}
function chaosAlive(t){return alive(CHS,t);}
function scr(u,t){var p=pos(u,t),q=P(p.x,p.y);return[MX+q[0],MY+q[1]];}
function evRange(t,a,b,fn){var k0=Math.floor((t-b)/0.8)-1,k1=Math.floor((t+a)/0.8)+1;for(var k=k0;k<=k1;k++){var tb=0.8*(k+1);if(t>=tb-a&&t<=tb+b)fn(k,tb,mod(k,20));}}
function seed(k,n){var x=Math.sin(k*12.9898+n*78.233)*43758.5453;return x-Math.floor(x);}
function drawReticles(t){evRange(t,0.95,-0.3,function(k,tb,kk){var x=(t-(tb-0.95))/0.65,tl=Math.min(t-0.1,tb-0.32),c=lite(tl),r=(1-ease(x))*34*SC+14*SC;
 ctx2.save();ctx2.translate(c.x,c.y);ctx2.strokeStyle='rgba(255,70,50,'+(0.35+0.6*ease(x))+')';ctx2.lineWidth=1.8;ctx2.beginPath();ctx2.arc(0,0,r,0,2*PI);ctx2.stroke();
 for(var j=0;j<4;j++){var a=j*PI/2+PI/4;ctx2.beginPath();ctx2.moveTo(Math.cos(a)*(r-6*SC),Math.sin(a)*(r-6*SC));ctx2.lineTo(Math.cos(a)*(r+7*SC),Math.sin(a)*(r+7*SC));ctx2.stroke();}
 if(x>0.85){ctx2.fillStyle='rgba(255,70,50,.9)';ctx2.font='800 '+Math.round(9*SC+3)+'px "Barlow Condensed",sans-serif';ctx2.textAlign='left';ctx2.fillText('LOCK',r+8*SC,-r*0.2);}
 ctx2.restore();});}
function drawAAFire(t){evRange(t,0.6,0.02,function(k,tb,kk){var ft=0.55,tf=tb-ft,pr=(t-tf)/ft;if(pr<0||pr>1)return;var L=lite(tb-0.32),sh=chaosAlive(tf);if(!sh.length)return;
 for(var j=0;j<2;j++){var u=sh[(kk*3+j*2)%sh.length],S0=scr(u,tf+j*0.03),B=[L.x+(seed(k,j)-0.5)*14*SC,L.y+(seed(k,j+4)-0.5)*14*SC],p2=Math.max(0,Math.min(1,pr-j*0.05));if(p2<=0)continue;
  var hx=S0[0]+(B[0]-S0[0])*p2,hy=S0[1]+(B[1]-S0[1])*p2,tx=S0[0]+(B[0]-S0[0])*Math.max(0,p2-0.2),ty=S0[1]+(B[1]-S0[1])*Math.max(0,p2-0.2);
  if(pr<0.2){ctx2.globalCompositeOperation='lighter';glow2(S0[0],S0[1],12*SC*(1-pr/0.2)+3,'255,90,40',0.9*(1-pr/0.2));ctx2.globalCompositeOperation='source-over';}
  ctx2.lineCap='round';ctx2.strokeStyle='rgba(40,6,6,.5)';ctx2.lineWidth=5;ctx2.beginPath();ctx2.moveTo(tx,ty);ctx2.lineTo(hx,hy);ctx2.stroke();
  ctx2.strokeStyle=j?'#ffb347':'#ff4a3a';ctx2.lineWidth=2.6;ctx2.stroke();ctx2.fillStyle='#fff2d0';ctx2.beginPath();ctx2.arc(hx,hy,2.4,0,2*PI);ctx2.fill();}});}
function glow2(x,y,r,rgb,a){var g=ctx2.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,248,225,'+a+')');g.addColorStop(0.35,'rgba('+rgb+','+(a*0.85)+')');g.addColorStop(1,'rgba('+rgb+',0)');ctx2.fillStyle=g;ctx2.beginPath();ctx2.arc(x,y,r,0,2*PI);ctx2.fill();}
function drawFlak(t){evRange(t,0,1.6,function(k,tb,kk){var dt=t-tb,L=lite(tb-0.32),bx=L.x,by=L.y,f=dt/1.6,r0=(30+46*ease(Math.min(1,dt/0.5)))*SC;
 for(var m=0;m<5;m++){var a=seed(k,m+9)*6.28,d=seed(k,m+20)*r0*0.55,sx=bx+Math.cos(a)*d+dt*(seed(k,m)-0.5)*20,sy=by+Math.sin(a)*d-dt*10*SC,rr=r0*(0.38+0.3*seed(k,m+30))*(0.7+0.5*ease(Math.min(1,dt/0.8)));
  var g=ctx2.createRadialGradient(sx,sy,0,sx,sy,rr);g.addColorStop(0,'rgba(70,40,36,'+(0.62*(1-f))+')');g.addColorStop(0.6,'rgba(34,24,24,'+(0.4*(1-f))+')');g.addColorStop(1,'rgba(20,14,14,0)');ctx2.fillStyle=g;ctx2.beginPath();ctx2.arc(sx,sy,rr,0,2*PI);ctx2.fill();}
 if(dt<0.5){var k2=dt/0.5;ctx2.globalCompositeOperation='lighter';var core=r0*(1.1-0.5*k2),g2=ctx2.createRadialGradient(bx,by,0,bx,by,core);g2.addColorStop(0,'rgba(255,250,225,'+(0.95*(1-k2))+')');g2.addColorStop(0.3,'rgba(255,170,60,'+(0.85*(1-k2))+')');g2.addColorStop(0.7,'rgba(210,40,30,'+(0.5*(1-k2))+')');g2.addColorStop(1,'rgba(120,10,10,0)');ctx2.fillStyle=g2;ctx2.beginPath();ctx2.arc(bx,by,core,0,2*PI);ctx2.fill();
  ctx2.strokeStyle='rgba(255,120,70,'+(0.8*(1-k2))+')';ctx2.lineWidth=2.4*(1-k2)+0.5;ctx2.beginPath();ctx2.arc(bx,by,r0*(0.4+1.1*ease(k2)),0,2*PI);ctx2.stroke();
  ctx2.strokeStyle='rgba(255,200,110,'+(1-k2)+')';ctx2.lineWidth=1.5;for(var j=0;j<12;j++){var an=j*0.5236+k,r1=r0*(0.3+0.9*k2),r2=r1+r0*0.28;ctx2.beginPath();ctx2.moveTo(bx+Math.cos(an)*r1,by+Math.sin(an)*r1);ctx2.lineTo(bx+Math.cos(an)*r2,by+Math.sin(an)*r2);ctx2.stroke();}
  ctx2.globalCompositeOperation='source-over';}});}
function drawFlares(t){evRange(t,0,1.5,function(k,tb,kk){if(kk%2)return;var tl=tb-0.22,dt=t-tl;if(dt<0||dt>1.3)return;var O=lite(tl),f=dt/1.3;
 for(var j=-1;j<=1;j+=2){var a=O.hd+PI+j*0.75,v0=(j>0?170:130)*SC,d=v0*(1-Math.exp(-2.2*dt))/2.2,x=O.x+Math.cos(a)*d,y=O.y+Math.sin(a)*d+dt*8*SC;
  ctx2.lineCap='round';ctx2.strokeStyle='rgba(255,210,120,'+(0.35*(1-f))+')';ctx2.lineWidth=3;ctx2.beginPath();ctx2.moveTo(O.x+Math.cos(a)*0.0,O.y);ctx2.lineTo(x,y);ctx2.stroke();
  ctx2.globalCompositeOperation='lighter';var fl=0.75+0.25*Math.sin(t*60+j*3+k);glow2(x,y,(11+8*(1-f))*SC*fl,'255,196,70',0.95*(1-f*0.7));ctx2.globalCompositeOperation='source-over';
  ctx2.fillStyle='rgba(255,255,240,'+(1-f)+')';ctx2.beginPath();ctx2.arc(x,y,2.1*SC+0.6,0,2*PI);ctx2.fill();}});}
function nozz(s,d,j){var c=Math.cos(s.hd),sn=Math.sin(s.hd),lx=-0.43*d.w,ly=j*0.075*d.h/0.62*0.62;return[s.x+c*lx-sn*ly,s.y+sn*lx+c*ly];}
function wingtip(s,d,j){var c=Math.cos(s.hd),sn=Math.sin(s.hd),lx=-0.2*d.w,ly=j*0.49*d.h;return[s.x+c*lx-sn*ly,s.y+sn*lx+c*ly];}
function drawTrails(t,d,bank){var N=26,dt=0.04,prev=null;
 for(var i=0;i<=N;i++){var s=lite(t-i*dt);s.i=i;if(prev){var a=Math.pow(1-i/N,1.5);
  [-1,1].forEach(function(j){var p=nozz(prev,d,j),q=nozz(s,d,j);ctx2.lineCap='round';ctx2.globalCompositeOperation='lighter';ctx2.strokeStyle='rgba(120,185,255,'+(0.55*a)+')';ctx2.lineWidth=(6*(1-i/N)+1)*SC;ctx2.beginPath();ctx2.moveTo(p[0],p[1]);ctx2.lineTo(q[0],q[1]);ctx2.stroke();
   ctx2.strokeStyle='rgba(255,170,80,'+(0.4*a*(i<12?1:0))+')';ctx2.lineWidth=2*SC;ctx2.stroke();ctx2.globalCompositeOperation='source-over';
   var w1=wingtip(prev,d,j),w2=wingtip(s,d,j);ctx2.strokeStyle='rgba(235,245,255,'+((0.06+0.5*Math.abs(bank))*a)+')';ctx2.lineWidth=1.1*SC+0.3;ctx2.beginPath();ctx2.moveTo(w1[0],w1[1]);ctx2.lineTo(w2[0],w2[1]);ctx2.stroke();});}
 prev=s;}}
function drawPlane(t){var s=hstate(t),d=pdims();if(!d.im.naturalWidth)return s;var sc=1+0.3*s.su,w=d.w*sc,h=d.h*sc,roll=s.bank+s.roll,sy=Math.max(0.24,Math.abs(Math.cos(roll))),dark=0.3*Math.abs(Math.sin(roll));
 drawTrails(t,d,s.bank);
 /* ground shadow, offset by altitude */
 if(silOK){var al=(15+32*s.su)*SC;ctx2.save();ctx2.translate(s.x+al*0.55,s.y+al);ctx2.rotate(s.hd);ctx2.scale(1.04-0.06*s.su,sy*0.98);ctx2.globalAlpha=0.34-0.1*s.su;ctx2.drawImage(sil,-w/2,-h/2,w,h);ctx2.globalAlpha=0.14;ctx2.drawImage(sil,-w/2*1.08,-h/2*1.1,w*1.08,h*1.1);ctx2.restore();}
 ctx2.save();ctx2.translate(s.x,s.y);ctx2.rotate(s.hd);
 /* exhaust flames */
 ctx2.globalCompositeOperation='lighter';[-1,1].forEach(function(j){var nx=-0.43*w,ny=j*0.075*h,L=w*(0.2+0.12*s.su+0.03*Math.sin(t*50+j)),g=ctx2.createLinearGradient(nx,0,nx-L,0);g.addColorStop(0,'rgba(210,235,255,.95)');g.addColorStop(0.3,'rgba(110,170,255,.7)');g.addColorStop(0.7,'rgba(255,150,60,.35)');g.addColorStop(1,'rgba(255,120,40,0)');
  ctx2.fillStyle=g;ctx2.beginPath();ctx2.moveTo(nx,ny-w*0.032);ctx2.lineTo(nx-L,ny);ctx2.lineTo(nx,ny+w*0.032);ctx2.fill();glow2(nx-3,ny,w*0.07,'120,190,255',0.7);});
 ctx2.globalCompositeOperation='source-over';
 ctx2.scale(1,sy);ctx2.drawImage(d.im,-w/2,-h/2,w,h);if(dark>0.02&&silOK){ctx2.globalAlpha=dark;ctx2.drawImage(sil,-w/2,-h/2,w,h);ctx2.globalAlpha=1;}
 /* rim light on the lit wing edge + strafing muzzle flash */
 ctx2.restore();return s;}
var ctx2=null;


function ptOn(a,dx,dy){return[CW/2+(RX+dx)*Math.sin(a),CHt/2-(RY+dy)*Math.cos(a)];}
function buildTrack(){trackPath=new Path2D();trackPath.ellipse(CW/2,CHt/2,RX,RY,0,0,2*PI);edgeIn=new Path2D();edgeIn.ellipse(CW/2,CHt/2,RX-19*SC,RY-19*SC,0,0,2*PI);edgeOut=new Path2D();edgeOut.ellipse(CW/2,CHt/2,RX+19*SC,RY+19*SC,0,0,2*PI);}
var edgeIn=null,edgeOut=null;
function drawTrack(t){if(!trackPath)return;var g=ctx2;g.save();g.setLineDash([]);g.strokeStyle='rgba(226,189,99,.055)';g.lineWidth=38*SC;g.stroke(trackPath);
 g.strokeStyle='rgba(226,189,99,.34)';g.lineWidth=1.3;g.stroke(edgeIn);g.stroke(edgeOut);
 g.setLineDash([10*SC,9*SC]);g.lineDashOffset=-t*46;g.lineWidth=2;g.strokeStyle='rgba(226,189,99,.6)';g.stroke(trackPath);g.restore();}
var MK=[['AIRSPEED','kt'],['ALTITUDE','alt'],['FLAK PROXIMITY','fk'],['BANK ANGLE','bk'],['TARGET LOCK','lk'],['EVASIVE JINK','jk']];
function metrics(t,s){var o={},lockW=false,evW=false,best=1e9;
 evRange(t,0.95,0.3,function(k,tb,kk){if(t<tb-0.32)lockW=true;else evW=true;});
 evRange(t,1.0,1.4,function(k,tb){var L=lite(tb-0.32),d=Math.hypot(L.x-s.x,L.y-s.y);if(d<best)best=d;});
 o.kt=Math.round(560+55*Math.abs(s.bank)/0.75*2+90*s.su+14*Math.sin(t*1.3))+' KT';
 o.alt=Math.round(150+120*s.su+9*Math.sin(t*1.7))+' M';
 o.fk=Math.round(Math.max(12,best/SC*0.22))+' M';
 o.bk=Math.round(Math.abs(s.bank)*57.3)+'\u00b0';
 o.lk=lockW?'LOCKED':'SCANNING';o.jk=evW?'FLARES OUT':'ARMED';o.hot=(lockW?1:0)+(evW?2:0);return o;}
function pill(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function drawMarkers(t,s,m){var g=ctx2,sets=TALL?[[28,0],[152,2],[208,1],[332,5]]:[[30,0],[90,1],[150,2],[210,3],[270,4],[330,5]],pa=mod(psi(t),2*PI),fs=Math.max(10.5,Math.round(11.5*SC+1.5)),h=Math.round(fs*2.05);
 g.save();g.font='700 '+fs+'px "Barlow Condensed",sans-serif';g.textBaseline='middle';g.textAlign='left';
 sets.forEach(function(e){var a=e[0]*PI/180,mk=MK[e[1]],val=m[mk[1]],lab=mk[0]+' \u00b7 ',P0=ptOn(a,0,0),nx=Math.sin(a)/RX,ny=-Math.cos(a)/RY,nl=Math.hypot(nx,ny);nx/=nl;ny/=nl;
  var tw=g.measureText(lab).width,vw=g.measureText(val).width,w=Math.round(tw+vw+fs*1.5),off=24*SC;
  var cx=P0[0]+nx*off+nx*w/2,cy=P0[1]+ny*off+ny*h/2,da=Math.abs(unwrap(a-pa)),lit=da<0.42,k=lit?1-da/0.42:0,hot=(e[1]===4&&(m.hot&1))||(e[1]===5&&(m.hot&2));
  var x0=Math.max(4,Math.min(CW-w-4,cx-w/2)),y0=cy-h/2;cx=x0+w/2;
  g.strokeStyle='rgba(226,189,99,'+(0.3+0.5*k)+')';g.lineWidth=1.2;g.beginPath();g.moveTo(P0[0],P0[1]);g.lineTo(P0[0]+nx*off,P0[1]+ny*off);g.stroke();
  if(lit||hot){g.save();g.globalCompositeOperation='lighter';var gr=g.createRadialGradient(P0[0],P0[1],0,P0[0],P0[1],20*SC);gr.addColorStop(0,'rgba(255,230,160,'+(0.55*Math.max(k,hot?0.6:0))+')');gr.addColorStop(1,'rgba(255,200,90,0)');g.fillStyle=gr;g.beginPath();g.arc(P0[0],P0[1],20*SC,0,2*PI);g.fill();g.restore();}
  g.fillStyle=lit||hot?'#ffe9a8':'rgba(226,189,99,.75)';g.beginPath();g.arc(P0[0],P0[1],(3.2+2.2*k)*SC,0,2*PI);g.fill();
  if(lit){g.save();g.shadowColor='rgba(255,196,92,'+(0.5+0.4*k)+')';g.shadowBlur=14;pill(g,x0,y0,w,h,h/2);g.fillStyle='#2a1d0a';g.fill();g.restore();}else{pill(g,x0,y0,w,h,h/2);g.fillStyle='rgba(18,13,12,.92)';g.fill();}
  pill(g,x0,y0,w,h,h/2);g.strokeStyle=lit||hot?'#ffe9a8':'rgba(226,189,99,.38)';g.lineWidth=lit?1.8:1;g.stroke();
  g.fillStyle=lit?'#e9d9ae':'#a99b83';g.fillText(lab,x0+fs*0.75,cy+0.5);g.fillStyle=lit||hot?(hot&&e[1]===5?'#ffb3a5':'#fff3c8'):'#e2bd63';g.fillText(val,x0+fs*0.75+tw,cy+0.5);});
 g.restore();}
function shStatus(t){var st='Cruising the oval',lock=false;evRange(t,0.95,0.3,function(k,tb,kk){if(t<tb-0.32){st='Target lock \u00b7 weaving';}else{st=kk%4===0?'Barrel roll \u00b7 flak astern':(kk%2?'Altitude surge':'Jink \u00b7 flares out');}lock=true;});return st;}
function composite(t){mctx.setTransform(dpr,0,0,dpr,0,0);mctx.clearRect(0,0,CW,CHt);ctx2=mctx;
 drawTrack(t);
 mctx.save();mctx.shadowColor='rgba(0,0,0,.75)';mctx.shadowBlur=34;mctx.shadowOffsetY=10;mctx.drawImage(bc,MX,MY,M,M);mctx.restore();
 var s0=hstate(t),m=metrics(t,s0);drawMarkers(t,s0,m);drawReticles(t);drawAAFire(t);drawFlak(t);drawFlares(t);
 drawPlane(t);
 setTxt('sh',shStatus(t));setTxt('ev',String(Math.floor(t/T)*20+Math.floor(mod(t,T)/0.8)));setTxt('fl',String(Math.floor(t/T)*20+2*Math.ceil(Math.floor(mod(t,T)/0.8)/2)));}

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
function renderBattle(t){if(!base)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,W);ctx.drawImage(base,0,0,W,W);
 drawScorch(t);drawFront(t);
 units.forEach(function(u){if(u.die!==null)drawFallen(u,t);});
 var liv=[],order=units.filter(function(u){return !isDead(u,t);}).sort(function(a,b){return a.y-b.y;});
 order.forEach(function(u){var sr=sinceRes(u,t),al=u.die!==null&&sr<0.4?sr/0.4:1;
  if(u.die!==null&&sr<0.7){var p=pos(u,t),q=P(p.x,p.y),k=sr/0.7;ctx.strokeStyle=(u.side===IMP?'rgba(232,184,48,':'rgba(255,90,60,')+(1-k)+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(q[0],q[1],S*(0.6+k*2),0,2*PI);ctx.stroke();}
  liv.push(drawLiving(u,t,al));});
 drawTracers(t);drawMeleeSparks(t,liv);drawBooms(t);readouts(t);}
function render(t){if(!base)return;renderBattle(t);composite(t);}
var tAcc=0,last=null,running=false,raf=0,visible=false;
function cur(){return reduce?STATIC_T:tAcc;}
function loop(ts){if(!running)return;if(last!==null)tAcc+=Math.min(0.05,(ts-last)/1000);last=ts;render(tAcc);raf=requestAnimationFrame(loop);}
function start(){if(running||reduce)return;running=true;last=null;raf=requestAnimationFrame(loop);}
function stop(){running=false;cancelAnimationFrame(raf);}
size();render(cur());
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){render(cur());});
window.addEventListener('resize',function(){size();render(cur());});
if('IntersectionObserver' in window){new IntersectionObserver(function(es){es.forEach(function(e){visible=e.isIntersecting;visible?start():stop();});},{rootMargin:'80px'}).observe(box);}else start();
document.addEventListener('visibilitychange',function(){if(document.hidden)stop();else if(visible)start();});
if(reduce){root.classList.add('still');tAcc=STATIC_T;}
window.__orbPlane=function(t){var s=lite(t);return [s.x,s.y,CW,CHt,MX,MY,M];};
window.__orbSeek=function(t){stop();tAcc=t;render(t);};
window.__orbReady=function(){return mapOK&&sprN===5;};
})();
