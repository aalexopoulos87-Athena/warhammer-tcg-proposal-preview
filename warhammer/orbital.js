/* Top-down orbital battlefield: one deterministic battle timeline (t in seconds, 16s loop) */
(function(){
var root=document.querySelector('.orb');if(!root)return;
var stage=root.querySelector('.orbstage'),cv=stage.querySelector('canvas'),ctx=cv.getContext('2d');
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var T=16,H=8,N=10,STATIC_T=5.35;
var IMP={c:'#2F5BFF',hi:'#7FA0FF',tr:'#E8B830',dk:'#0f1d55',name:'imp'},CHS={c:'#D8202A',hi:'#FF6A4C',tr:'#FF3B2E',dk:'#3d080b',name:'chs'};
function rng(s){return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function cl(x){return x<0?0:x>1?1:x;}
function ease(x){x=cl(x);return x*x*(3-2*x);}
function mod(a,b){return ((a%b)+b)%b;}
/* frontline x (normalised to arena radius). Holds during DEPLOY/EQUIP, surges in ASSAULT, settles in BREAK */
function front(t){t=mod(t,T);var A=0.36,w=t<H?t/H:(t-H)/H,p=ease((w-0.3)/0.55),wob=0.022*Math.sin(w*Math.PI*7)*(1-Math.abs(2*w-1));
 return (t<H?(-A+2*A*p):(A-2*A*p))+wob;}
function phaseOf(t){var w=mod(t,H)/H;return w<0.18?0:w<0.36?1:w<0.82?2:3;}
/* units */
var R0=rng(7),units=[];
function mk(side,i){var row=i%2,col=Math.floor(i/2);return{side:side,i:i,y:-0.44+col*0.22+(row?0.1:0)+(R0()-0.5)*0.05,d:0.05+row*0.13+R0()*0.07,ph:R0()*6.28,per:1.05+R0()*0.9,die:null,res:null};}
for(var i=0;i<N;i++){units.push(mk(IMP,i));}for(i=0;i<N;i++){units.push(mk(CHS,i));}
function U(side,i){return units[(side===IMP?0:N)+i];}
/* death schedule: wave A (Imperium push) chaos front rank falls; wave B the reverse. Reinforcements deploy at next wave start */
[[CHS,0,3.0],[CHS,2,3.7],[CHS,4,4.5],[CHS,6,5.2],[CHS,8,6.0],[IMP,1,4.1],[IMP,5,5.6]].forEach(function(a){var u=U(a[0],a[1]);u.die=a[2];u.res=8;});
[[IMP,0,11.0],[IMP,2,11.7],[IMP,4,12.5],[IMP,6,13.2],[IMP,8,14.0],[CHS,3,12.1],[CHS,7,13.6]].forEach(function(a){var u=U(a[0],a[1]);u.die=a[2];u.res=16;});
function deadSpan(u){return mod(u.res-u.die,T);}
function since(u,t){return mod(t-u.die,T);} /* time since death */
function isDead(u,t){return u.die!==null&&since(u,t)<deadSpan(u);}
function sinceRes(u,t){return u.die===null?99:mod(t-u.res,T);}
function pos(u,t){var f=front(t),s=u.side===IMP?-1:1,dep=0,sr=sinceRes(u,t);
 if(u.die!==null&&sr<1.4&&!isDead(u,t))dep=(1-ease(sr/1.4))*0.28;
 return{x:f+s*(0.045+u.d+dep)+0.009*Math.sin(t*2.7+u.ph),y:u.y+0.012*Math.sin(t*1.9+u.ph*1.3),dep:dep};}
/* explosions */
var X=[],R1=rng(31);
for(i=0;i<34;i++){var te=i*T/34+R1()*0.4,pushImp=mod(te,T)<H,s=(R1()<0.72?(pushImp?1:-1):(pushImp?-1:1));
 X.push({t:te,s:s,ox:0.03+R1()*0.2,y:(R1()-0.5)*1.0,r:0.8+R1()*0.6,warp:!pushImp&&s<0&&R1()<0.5});}
[6.85,7.1,7.35,7.55].forEach(function(t,k){X.push({t:t,s:1,ox:0.08+k*0.05,y:-0.3+k*0.2,r:1.7,big:1});});
[14.85,15.1,15.35].forEach(function(t,k){X.push({t:t,s:-1,ox:0.08+k*0.06,y:-0.25+k*0.25,r:1.6,big:1,warp:1});});
X.forEach(function(e){var f=front(e.t),x=f+e.s*e.ox,y=e.y,m=Math.hypot(x,y);if(m>0.82){x*=0.82/m;y*=0.82/m;}e.x=x;e.y=y;});
/* canvas sizing & static terrain */
var W=0,dpr=1,R=0,terr=null;
function size(){var b=cv.getBoundingClientRect();W=Math.max(200,Math.round(b.width));dpr=Math.min(2,window.devicePixelRatio||1);
 cv.width=W*dpr;cv.height=W*dpr;R=W/2;terr=buildTerrain();}
function buildTerrain(){var c=document.createElement('canvas');c.width=W*dpr;c.height=W*dpr;var g=c.getContext('2d');g.scale(dpr,dpr);
 var r=R*0.94,cx=R,cy=R,rnd=rng(99);
 g.save();g.beginPath();g.arc(cx,cy,r,0,7);g.clip();
 var bg=g.createRadialGradient(cx,cy*0.9,r*0.1,cx,cy,r);bg.addColorStop(0,'#cbbd98');bg.addColorStop(0.7,'#a8996f');bg.addColorStop(1,'#5f5238');
 g.fillStyle=bg;g.fillRect(0,0,W,W);
 /* paper grain */
 for(var k=0;k<W*3;k++){g.fillStyle='rgba(40,28,14,'+(rnd()*0.08)+')';g.fillRect(rnd()*W,rnd()*W,1+rnd()*1.5,1+rnd()*1.5);}
 /* roads */
 g.strokeStyle='rgba(60,45,25,.35)';g.lineWidth=r*0.05;g.lineCap='round';
 g.beginPath();g.moveTo(cx-r,cy-r*0.2);g.bezierCurveTo(cx-r*0.3,cy+r*0.15,cx+r*0.3,cy-r*0.35,cx+r,cy+r*0.1);g.stroke();
 g.beginPath();g.moveTo(cx+r*0.1,cy-r);g.bezierCurveTo(cx-r*0.2,cy-r*0.2,cx+r*0.25,cy+r*0.3,cx-r*0.05,cy+r);g.stroke();
 /* ruined city blocks with ink crosshatch */
 var cell=r*0.13;
 for(var gx=-8;gx<=8;gx++)for(var gy=-8;gy<=8;gy++){var bx=cx+gx*cell,by=cy+gy*cell;if(Math.hypot(bx-cx,by-cy)>r*0.98)continue;var q=rnd();if(q<0.38)continue;
  var w=cell*(0.45+rnd()*0.4),h=cell*(0.45+rnd()*0.4),ox=(rnd()-0.5)*cell*0.25,oy=(rnd()-0.5)*cell*0.25;
  g.save();g.translate(bx+ox,by+oy);g.rotate((rnd()-0.5)*0.12);
  if(q<0.55){for(var d=0;d<7;d++){g.fillStyle='rgba(35,25,15,.45)';g.fillRect((rnd()-0.5)*w,(rnd()-0.5)*h,1.5+rnd()*3,1.5+rnd()*3);}}
  else{g.fillStyle='rgba(38,28,18,.5)';g.beginPath();g.moveTo(-w/2,-h/2);g.lineTo(w/2,-h/2);g.lineTo(w/2,h/2*(0.3+rnd()*0.7));g.lineTo(w/2*(rnd()-0.2),h/2);g.lineTo(-w/2,h/2);g.closePath();g.fill();
   g.strokeStyle='rgba(20,14,8,.75)';g.lineWidth=1;g.stroke();
   g.save();g.clip();g.strokeStyle='rgba(15,10,5,.35)';g.lineWidth=0.7;for(var l=-w;l<w;l+=3.2){g.beginPath();g.moveTo(l,-h);g.lineTo(l+h*1.2,h);g.stroke();}g.restore();}
  g.restore();}
 /* craters */
 for(k=0;k<26;k++){var a=rnd()*6.28,m=Math.sqrt(rnd())*r*0.9,x=cx+Math.cos(a)*m,y=cy+Math.sin(a)*m,cr=r*(0.025+rnd()*0.06);
  var cg=g.createRadialGradient(x,y,0,x,y,cr);cg.addColorStop(0,'rgba(30,20,10,.55)');cg.addColorStop(0.75,'rgba(60,45,25,.25)');cg.addColorStop(1,'rgba(230,215,180,0)');
  g.fillStyle=cg;g.beginPath();g.arc(x,y,cr*1.15,0,7);g.fill();g.strokeStyle='rgba(20,14,8,.55)';g.lineWidth=1;g.beginPath();g.arc(x,y,cr*0.8,0.3,5.6);g.stroke();}
 /* range rings + crosshair */
 g.strokeStyle='rgba(20,14,8,.55)';g.lineWidth=1;g.setLineDash([4,5]);
 [0.25,0.5,0.75].forEach(function(f){g.beginPath();g.arc(cx,cy,r*f,0,7);g.stroke();});
 g.setLineDash([2,6]);g.beginPath();g.moveTo(cx-r,cy);g.lineTo(cx+r,cy);g.moveTo(cx,cy-r);g.lineTo(cx,cy+r);g.stroke();g.setLineDash([]);
 g.font='600 '+Math.max(8,r*0.035)+'px "Barlow Condensed",sans-serif';g.fillStyle='rgba(20,14,8,.7)';g.textAlign='left';
 ['250m','500m','750m'].forEach(function(t,j){g.fillText(t,cx+4,cy-r*(0.25*(j+1))+11);});
 /* vignette */
 var vg=g.createRadialGradient(cx,cy,r*0.6,cx,cy,r);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(10,6,3,.55)');g.fillStyle=vg;g.fillRect(0,0,W,W);
 g.restore();
 /* bezel with sector ticks */
 g.lineWidth=R*0.07;g.strokeStyle='#120d0b';g.beginPath();g.arc(cx,cy,R*0.965,0,7);g.stroke();
 g.lineWidth=1.5;g.strokeStyle='rgba(226,189,99,.85)';g.beginPath();g.arc(cx,cy,r,0,7);g.stroke();
 g.strokeStyle='rgba(226,189,99,.35)';g.beginPath();g.arc(cx,cy,R*0.995,0,7);g.stroke();
 for(k=0;k<72;k++){var an=k*Math.PI/36,big=k%6===0,r1=r+2,r2=r+(big?R*0.05:R*0.022);g.strokeStyle=big?'rgba(246,226,166,.95)':'rgba(226,189,99,.55)';g.lineWidth=big?1.6:1;
  g.beginPath();g.moveTo(cx+Math.cos(an)*r1,cy+Math.sin(an)*r1);g.lineTo(cx+Math.cos(an)*r2,cy+Math.sin(an)*r2);g.stroke();}
 return c;}
/* drawing helpers */
function P(x,y){return[R+x*R*0.94,R+y*R*0.94];}
function drawUnit(u,p,t,alpha,flat){var q=P(p.x,p.y),s=R*0.054,side=u.side,face=side===IMP?0:Math.PI;
 face+=0.18*Math.sin(t*1.3+u.ph);
 ctx.save();ctx.translate(q[0],q[1]);ctx.globalAlpha=alpha;
 if(flat){ctx.rotate(face+flat*1.2);ctx.scale(1,1-0.55*flat);}else ctx.rotate(face);
 ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(2,3,s*1.15,s*1.05,0,0,7);ctx.fill();
 ctx.fillStyle=side.dk;ctx.strokeStyle=side.c;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,s,0,7);ctx.fill();ctx.stroke();
 ctx.fillStyle='#2a2522';ctx.fillRect(-s*0.85,-s*0.35,s*0.4,s*0.7);
 ctx.fillStyle=side.c;ctx.strokeStyle=side===IMP?'#E8B830':'#1a0606';ctx.lineWidth=1.2;
 ctx.beginPath();ctx.arc(-s*0.05,-s*0.55,s*0.38,0,7);ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(-s*0.05,s*0.55,s*0.38,0,7);ctx.fill();ctx.stroke();
 ctx.strokeStyle=side===IMP?'#E8B830':'#3a3a3a';ctx.lineWidth=s*0.24;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(s*0.2,s*0.3);ctx.lineTo(s*1.3,s*0.3);ctx.stroke();
 ctx.fillStyle=side.hi;ctx.beginPath();ctx.arc(s*0.12,0,s*0.3,0,7);ctx.fill();
 if(side===CHS){ctx.fillStyle='#e9dcc0';ctx.beginPath();ctx.moveTo(s*0.05,-s*0.2);ctx.lineTo(-s*0.25,-s*0.62);ctx.lineTo(s*0.2,-s*0.28);ctx.fill();ctx.beginPath();ctx.moveTo(s*0.05,s*0.2);ctx.lineTo(-s*0.25,s*0.62);ctx.lineTo(s*0.2,s*0.28);ctx.fill();}
 else{ctx.fillStyle='#E8B830';ctx.fillRect(s*0.3,-s*0.07,s*0.14,s*0.14);}
 ctx.restore();}
function drawCorpse(u,t){var tsd=since(u,t),q=pos(u,u.die),fade=1;var after=mod(t-u.res,T);
 if(!isDead(u,t)){if(after<1.6)fade=1-after/1.6;else return;}
 if(tsd<0.6&&isDead(u,t)){var k=tsd/0.6,pp=P(q.x,q.y);
  ctx.save();ctx.globalAlpha=1-k;ctx.strokeStyle=u.side===IMP?'#ff3b2e':'#ffd75e';ctx.lineWidth=3;ctx.beginPath();ctx.arc(pp[0],pp[1],R*0.03+k*R*0.07,0,7);ctx.stroke();
  ctx.fillStyle='rgba(255,240,200,'+(0.8*(1-k))+')';ctx.beginPath();ctx.arc(pp[0],pp[1],R*0.04*(1-k*0.5),0,7);ctx.fill();ctx.restore();
  drawUnit(u,q,u.die,1,ease(k));return;}
 var pp2=P(q.x,q.y),s=R*0.054;
 ctx.save();ctx.globalAlpha=0.85*fade;ctx.translate(pp2[0],pp2[1]);ctx.rotate((u.side===IMP?0:Math.PI)+1.2);
 ctx.fillStyle='rgba(50,8,8,.45)';ctx.beginPath();ctx.ellipse(s*0.3,s*0.2,s*1.3,s*0.8,0.4,0,7);ctx.fill();
 ctx.fillStyle='#3b3632';ctx.strokeStyle=u.side.c;ctx.lineWidth=1.3;ctx.beginPath();ctx.ellipse(0,0,s*1.05,s*0.48,0,0,7);ctx.fill();ctx.stroke();
 ctx.strokeStyle='rgba(236,228,212,.7)';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(-s*0.3,-s*0.3);ctx.lineTo(s*0.3,s*0.3);ctx.moveTo(s*0.3,-s*0.3);ctx.lineTo(-s*0.3,s*0.3);ctx.stroke();
 ctx.restore();}
function alive(side,t){var a=[];for(var i=0;i<N;i++){var u=U(side,i);if(!isDead(u,t))a.push(u);}return a;}
function drawShots(t){var foes={imp:alive(CHS,t),chs:alive(IMP,t)};
 units.forEach(function(u){if(isDead(u,t))return;var pushing=(mod(t,T)<H)===(u.side===IMP),per=u.per*(pushing?0.75:1.15),k=Math.floor((t+u.ph)/per),st=k*per-u.ph,dt=t-st;
  if(dt>0.28)return;var tg=foes[u.side.name];if(!tg.length)return;var v=tg[(k*7+u.i*3)%tg.length],a=pos(u,t),b=pos(v,t),A=P(a.x,a.y),B=P(b.x,b.y),kk=dt/0.28;
  var plasma=u.side===IMP&&u.i%4===0,hx=A[0]+(B[0]-A[0])*kk,hy=A[1]+(B[1]-A[1])*kk,tx=A[0]+(B[0]-A[0])*Math.max(0,kk-0.22),ty=A[1]+(B[1]-A[1])*Math.max(0,kk-0.22);
  if(dt<0.06){ctx.fillStyle='rgba(255,236,170,.95)';ctx.beginPath();ctx.arc(A[0]+(u.side===IMP?R*0.05:-R*0.05),A[1]+R*0.012,R*0.016,0,7);ctx.fill();}
  ctx.lineCap='round';ctx.strokeStyle='rgba(10,6,4,.55)';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(hx,hy);ctx.stroke();
  ctx.strokeStyle=plasma?'#8fd8ff':u.side.tr;ctx.lineWidth=plasma?3.2:2;ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(hx,hy);ctx.stroke();
  if(plasma){ctx.fillStyle='rgba(160,225,255,.9)';ctx.beginPath();ctx.arc(hx,hy,R*0.013,0,7);ctx.fill();}});}
function drawScorch(t){X.forEach(function(e){var dt=mod(t-e.t,T);if(dt>9)return;var q=P(e.x,e.y),r=R*0.05*e.r,a=dt<0.4?dt/0.4:1-cl((dt-5)/4);
 var g=ctx.createRadialGradient(q[0],q[1],0,q[0],q[1],r);g.addColorStop(0,'rgba(15,8,4,'+(0.6*a)+')');g.addColorStop(1,'rgba(15,8,4,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(q[0],q[1],r,0,7);ctx.fill();});}
function drawBooms(t){X.forEach(function(e){var dt=mod(t-e.t,T);if(dt>3.2)return;var q=P(e.x,e.y),s=R*e.r;
 if(dt<1.3){var k=dt/1.3,core=s*0.12*ease(Math.min(1,dt/0.25))*(1-k*0.4);
  var g=ctx.createRadialGradient(q[0],q[1],0,q[0],q[1],core*1.6);
  if(e.warp){g.addColorStop(0,'rgba(255,220,240,'+(1-k)+')');g.addColorStop(0.4,'rgba(255,60,90,'+(0.9*(1-k))+')');g.addColorStop(1,'rgba(120,0,40,0)');}
  else{g.addColorStop(0,'rgba(255,252,230,'+(1-k)+')');g.addColorStop(0.35,'rgba(255,190,70,'+(0.95*(1-k))+')');g.addColorStop(1,'rgba(200,40,10,0)');}
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(q[0],q[1],core*1.6,0,7);ctx.fill();
  ctx.strokeStyle=(e.warp?'rgba(255,90,120,':'rgba(255,230,170,')+(0.85*(1-k))+')';ctx.lineWidth=Math.max(0.5,3.5*(1-k));ctx.beginPath();ctx.arc(q[0],q[1],s*0.28*ease(k*1.3),0,7);ctx.stroke();
  if(dt<0.7){var kk=dt/0.7;ctx.strokeStyle='rgba(255,200,90,'+(1-kk)+')';ctx.lineWidth=1.6;for(var j=0;j<10;j++){var an=j*0.628+e.t,r1=s*0.04+s*0.17*kk,r2=r1+s*0.06;ctx.beginPath();ctx.moveTo(q[0]+Math.cos(an)*r1,q[1]+Math.sin(an)*r1);ctx.lineTo(q[0]+Math.cos(an)*r2,q[1]+Math.sin(an)*r2);ctx.stroke();}}}
 if(dt>0.2){var ks=(dt-0.2)/3;for(var m=0;m<3;m++){var rr=s*(0.04+0.08*ks)*(1+m*0.3),ox=Math.sin(e.t*3+m)*s*0.05*ks,oy=-s*0.08*ks*(m+1)*0.6;ctx.fillStyle='rgba(45,40,36,'+(0.5*(1-ks))+')';ctx.beginPath();ctx.arc(q[0]+ox,q[1]+oy,rr,0,7);ctx.fill();}}});}
function controlFrac(f){var x=Math.max(-1,Math.min(1,f)),th=2*Math.acos(-x);return (th-Math.sin(th))/(2*Math.PI);} /* area of disc left of chord x=f */
function drawFrontAndTint(t){var f=front(t),q=P(f,0)[0],r=R*0.94,cx=R;
 ctx.save();ctx.beginPath();ctx.arc(cx,R,r,0,7);ctx.clip();
 ctx.fillStyle='rgba(47,91,255,.13)';ctx.fillRect(0,0,q,W);ctx.fillStyle='rgba(216,32,42,.13)';ctx.fillRect(q,0,W-q,W);
 var pushImp=mod(t,T)<H,col=pushImp?'232,184,48':'255,59,46';
 ctx.strokeStyle='rgba('+col+',.35)';ctx.lineWidth=14;ctx.beginPath();for(var y=-1;y<=1.001;y+=0.05){var xx=q+Math.sin(y*9+t*2)*R*0.012+Math.sin(y*23-t*3)*R*0.006,yy=R+y*r;y<=-1?ctx.moveTo(xx,yy):ctx.lineTo(xx,yy);}ctx.stroke();
 ctx.strokeStyle='rgba('+col+',.95)';ctx.lineWidth=2.2;ctx.setLineDash([10,6]);ctx.lineDashOffset=-t*30;ctx.stroke();ctx.setLineDash([]);
 /* push chevrons */
 ctx.fillStyle='rgba('+col+',.9)';for(var k=-2;k<=2;k++){var yy2=R+k*r*0.32,dir=pushImp?1:-1,xx2=q+dir*R*0.03;ctx.beginPath();ctx.moveTo(xx2+dir*R*0.03,yy2);ctx.lineTo(xx2,yy2-R*0.02);ctx.lineTo(xx2,yy2+R*0.02);ctx.fill();}
 /* auspex sweep */
 var sw=t*0.9;var g=ctx.createConicGradient?ctx.createConicGradient(sw,cx,R):null;if(g){g.addColorStop(0,'rgba(226,189,99,.22)');g.addColorStop(0.08,'rgba(226,189,99,0)');g.addColorStop(1,'rgba(226,189,99,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,W);}
 ctx.restore();}
/* readouts */
var el={};root.querySelectorAll('[data-k]').forEach(function(n){el[n.getAttribute('data-k')]=n;});var stn=root.querySelectorAll('.st');
var ROM=['I','II','III','IV','V','VI','VII'];
function deathsBy(side,t,cyc){var c=0;units.forEach(function(u){if(u.side===side&&u.die!==null&&u.die<=mod(t,T))c++;});return cyc*7+c;}
function setTxt(k,v){if(el[k]&&el[k].textContent!==v)el[k].textContent=v;}
function readouts(t){var tm=mod(t,T),cyc=Math.floor(t/T),f=front(t),ic=controlFrac(f),pushImp=tm<H,ph=phaseOf(t),w=mod(t,H)/H;
 setTxt('ic',Math.round(ic*100)+'%');setTxt('cc',Math.round((1-ic)*100)+'%');
 if(el.icb)el.icb.style.width=(ic*100).toFixed(1)+'%';if(el.ccb)el.ccb.style.width=((1-ic)*100).toFixed(1)+'%';
 setTxt('ia',String(alive(IMP,t).length));setTxt('ca',String(alive(CHS,t).length));
 setTxt('ix',String(deathsBy(IMP,t,cyc)));setTxt('cx',String(deathsBy(CHS,t,cyc)));
 var pipsI=pushImp?Math.min(5,Math.floor(w*6)):0,pipsC=pushImp?0:Math.min(5,Math.floor(w*6));
 [['im',pipsI],['cm',pipsC]].forEach(function(a){var n=el[a[0]];if(!n)return;var c=n.children;for(var j=0;j<c.length;j++)c[j].classList.toggle('on',j<a[1]);});
 if(el.iu)el.iu.classList.toggle('fire',pushImp&&ph===3);if(el.cu)el.cu.classList.toggle('fire',!pushImp&&ph===3);
 setTxt('mo',pushImp?'Imperium push \u2192':'\u2190 Chaos counter-push');root.classList.toggle('pimp',pushImp);root.classList.toggle('pchs',!pushImp);
 if(el.mob)el.mob.style.width=(ease((w-0.3)/0.55)*100).toFixed(1)+'%';
 var sec=Math.max(0,Math.min(6,Math.round((f+0.42)/0.84*6)));setTxt('fs','Sector '+ROM[sec]+' \u00b7 '+(f<0?'W':'E')+' '+Math.abs(Math.round(f*750))+'m');
 setTxt('clk','Turn '+(cyc*2+(pushImp?1:2))+' \u00b7 T+'+(tm<10?'0':'')+tm.toFixed(1));
 stn.forEach(function(n,j){n.classList.toggle('on',j===ph);n.classList.toggle('done',j<ph);});}
/* main */
function render(t){if(!terr)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,W);ctx.drawImage(terr,0,0,W,W);
 drawFrontAndTint(t);drawScorch(t);
 ctx.save();ctx.beginPath();ctx.arc(R,R,R*0.94,0,7);ctx.clip();
 units.forEach(function(u){if(u.die!==null)drawCorpse(u,t);});
 units.forEach(function(u){if(isDead(u,t))return;var p=pos(u,t),sr=sinceRes(u,t);
  if(u.die!==null&&sr<0.6){var q=P(p.x,p.y),k=sr/0.6;ctx.strokeStyle=(u.side===IMP?'rgba(232,184,48,':'rgba(255,90,60,')+(1-k)+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(q[0],q[1],R*0.02+k*R*0.06,0,7);ctx.stroke();}
  drawUnit(u,p,t,u.die!==null&&sr<0.4?sr/0.4:1,0);});
 drawShots(t);drawBooms(t);ctx.restore();
 readouts(t);}
var t0=null,tAcc=0,last=null,running=false,raf=0,visible=false;
function loop(ts){if(!running)return;if(last!==null)tAcc+=Math.min(0.05,(ts-last)/1000);last=ts;render(tAcc);raf=requestAnimationFrame(loop);}
function start(){if(running||reduce)return;running=true;last=null;raf=requestAnimationFrame(loop);}
function stop(){running=false;cancelAnimationFrame(raf);}
size();render(reduce?STATIC_T:0);if(!reduce)tAcc=0;
window.addEventListener('resize',function(){size();render(reduce?STATIC_T:tAcc);});
if('IntersectionObserver' in window){new IntersectionObserver(function(es){es.forEach(function(e){visible=e.isIntersecting;visible?start():stop();});},{rootMargin:'80px'}).observe(stage);}else start();
document.addEventListener('visibilitychange',function(){if(document.hidden)stop();else if(visible)start();});
if(reduce){root.classList.add('still');tAcc=STATIC_T;}
/* verification hook: render a fixed moment of the timeline */
window.__orbSeek=function(t){stop();tAcc=t;render(t);};
})();
