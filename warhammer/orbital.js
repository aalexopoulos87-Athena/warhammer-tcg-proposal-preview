/* Stormhawk Interceptor air-combat showcase: an Ultramarines Stormhawk loops a gold-dashed oval over a stormy cloud deck, dropping
   parachuting Space Marines while Chaos anti-air punches up through the clouds and it evades.
   Direction and pace copied from the Mattel Barbie/Hot Wheels circuit: counter-clockwise, 6.0 s per lap on the outer lane.
   One deterministic timeline drives flight, fire, evasion, drops and every readout. */
(function(){
var root=document.querySelector('.orb');if(!root)return;
var box=root.querySelector('.circuit'),cv=box.querySelector('canvas.fx'),sky=box.querySelector('canvas.sky'),ctx2=cv.getContext('2d');
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var T=16,H=6,STATIC_T=4.4,PI=Math.PI;
function cl(x){return x<0?0:x>1?1:x;}
function ease(x){x=cl(x);return x*x*(3-2*x);}
function mod(a,b){return ((a%b)+b)%b;}
function unwrap(a){while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;return a;}
var CW=0,CHt=0,dpr=1,TALL=false,RX=0,RY=0,SC=1,sil=null,silOK=false,trackPath=null,edgeIn=null,edgeOut=null,floor=null,BAT=[];
function seed(k,n){var x=Math.sin(k*12.9898+n*78.233)*43758.5453;return x-Math.floor(x);}
var el={};root.querySelectorAll('[data-k]').forEach(function(n){el[n.getAttribute('data-k')]=n;});
/* ---------- Stormhawk sprite (rendered from the official GW kit reference, nose facing right) ---------- */
var hawk=new Image();
hawk.onload=function(){mkSil();render(cur());};
hawk.src=(box.getAttribute('data-spr')||'')+'stormhawk_v2.webp';
function mkSil(){if(!hawk.naturalWidth)return;sil=document.createElement('canvas');sil.width=hawk.naturalWidth;sil.height=hawk.naturalHeight;var g=sil.getContext('2d');g.drawImage(hawk,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#000';g.fillRect(0,0,sil.width,sil.height);silOK=true;}
function size(){var b=cv.getBoundingClientRect();CW=Math.max(260,Math.round(b.width));CHt=Math.max(260,Math.round(b.height));dpr=Math.min(2,window.devicePixelRatio||1);TALL=CW<=760;
 SC=CHt/(TALL?640:790);RX=TALL?CW*0.335:CW*0.36;RY=TALL?CHt*0.40:CHt*0.42;
 cv.width=Math.round(CW*dpr);cv.height=Math.round(CHt*dpr);buildTrack();buildSky();}
/* ---------- flight ---------- */
function psi(t){return PI-2*PI*t/H;} /* angle clockwise from top; starts bottom-centre and runs counter-clockwise, like the Hot Wheels car */
function baseXY(t){var a=psi(t);return[CW/2+RX*Math.sin(a),CHt/2-RY*Math.cos(a)];}
function bell(x){x=Math.abs(x);return x>=1?0:Math.pow(Math.cos(x*PI/2),2);}
function offs(t){var e=0,su=0,ro=0,A=CHt*(TALL?0.03:0.05),k0=Math.floor(t/0.8);
 for(var k=k0-1;k<=k0+2;k++){var tb=0.8*(k+1),kk=mod(k,20),s=kk%2?1:-1;e+=s*A*bell((t-(tb-0.32))/0.34);
  if(kk%2)su=Math.max(su,bell((t-(tb-0.3))/0.5));
  if(kk%4===0){var x=(t-(tb-0.64))/0.62;if(x>=0&&x<=1)ro=s*2*PI*ease(x);}}
 return{e:e,su:su,ro:ro};}
function finalXY(t){var a=baseXY(t-0.02),b=baseXY(t+0.02),c=baseXY(t),tx=b[0]-a[0],ty=b[1]-a[1],l=Math.hypot(tx,ty)||1,o=offs(t);return[c[0]-ty/l*o.e,c[1]+tx/l*o.e,o];}
function hdAt(t){var a=finalXY(t-0.03),b=finalXY(t+0.03);return Math.atan2(b[1]-a[1],b[0]-a[0]);}
function lite(t){var p=finalXY(t);return{x:p[0],y:p[1],hd:hdAt(t),o:p[2]};}
function hstate(t){var p=lite(t),yaw=unwrap(hdAt(t+0.12)-hdAt(t-0.12))/0.24;p.bank=Math.max(-0.75,Math.min(0.75,yaw*0.32));p.roll=p.o.ro;p.su=p.o.su;return p;}
function pw(){return TALL?Math.min(108,CW*0.27):210*SC;}
function pdims(){var w=pw();return{im:hawk,w:w,h:hawk.naturalWidth?w*hawk.naturalHeight/hawk.naturalWidth:w*0.78};}
function evRange(t,a,b,fn){var k0=Math.floor((t-b)/0.8)-1,k1=Math.floor((t+a)/0.8)+1;for(var k=k0;k<=k1;k++){var tb=0.8*(k+1);if(t>=tb-a&&t<=tb+b)fn(k,tb,mod(k,20));}}
function glow2(x,y,r,rgb,a){var g=ctx2.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,248,225,'+a+')');g.addColorStop(0.35,'rgba('+rgb+','+(a*0.85)+')');g.addColorStop(1,'rgba('+rgb+',0)');ctx2.fillStyle=g;ctx2.beginPath();ctx2.arc(x,y,r,0,2*PI);ctx2.fill();}
/* ---------- stormy cloud deck: generated thunderhead base + drifting parallax mist, lightning, distant fires ---------- */
var stormImg=new Image(),sctx=null,mistMid=null,mistTop=null,mistOut=null,mistMask=null,stormOK=false;
stormImg.onload=function(){stormOK=true;render(cur());};stormImg.src=(box.getAttribute('data-spr')||'')+'storm.webp';
var FIRE=[[0.20,0.70,1],[0.86,0.64,1.1],[0.56,0.93,0.9],[0.09,0.52,0.7]],LIT=[[0.20,0.20],[0.82,0.17],[0.5,0.1]];
function makeMist(w,h,sd,n,rgb,a,r0,r1){var c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);var g=c.getContext('2d');
 for(var i=0;i<n;i++){var x=seed(sd,i*3)*w,y=(0.1+0.8*seed(sd,i*3+1))*h,r=(r0+(r1-r0)*seed(sd,i*3+2))*h,al=a*(0.45+0.55*seed(sd,i*5+9));
  for(var dx=-1;dx<=1;dx++){var X=x+dx*w,gr=g.createRadialGradient(X,y,0,X,y,r);gr.addColorStop(0,'rgba('+rgb+','+al+')');gr.addColorStop(0.55,'rgba('+rgb+','+(al*0.45)+')');gr.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=gr;g.fillRect(X-r,y-r,2*r,2*r);}}
 return c;}
function buildSky(){sctx=sky.getContext('2d');sky.width=Math.round(CW*dpr);sky.height=Math.round(CHt*dpr);
 mistMid=makeMist(CW*1.5,CHt,7,34,'168,176,200',0.34,0.12,0.26);mistTop=makeMist(CW*1.9,CHt,23,26,'205,210,225',0.2,0.1,0.22);
 mistOut=document.createElement('canvas');mistOut.width=Math.round(CW*dpr);mistOut.height=Math.round(CHt*dpr);
 mistMask=document.createElement('canvas');mistMask.width=Math.round(CW*dpr);mistMask.height=Math.round(CHt*dpr);var g=mistMask.getContext('2d');g.scale(dpr,dpr);
 g.save();g.translate(CW/2,CHt/2);g.scale(CW*0.5,CHt*0.5);var gr=g.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(0.62,'rgba(0,0,0,.85)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(-1,-1,2,2);g.restore();
 BAT=[];var cx=CW/2,cy=CHt/2,rx=RX-30*SC,ry=RY-30*SC,A=[198,262,318,18,78,138,170];for(var i=0;i<A.length;i++){var a=A[i]*PI/180,f=i%2?0.62:0.48;BAT.push([cx+rx*f*Math.cos(a),cy+ry*f*Math.sin(a)]);}}
function tile(g,img,off,w,h,y){var o=mod(off,w);for(var x=-o;x<CW;x+=w)g.drawImage(img,x,y,w,h);}
function lightFlash(t){var f=0,k0=Math.floor(t/3.7);for(var k=k0-1;k<=k0;k++){var tl=2.1+k*3.7+seed(k,3)*1.4,d=t-tl;if(d<0||d>0.9)continue;
  var v=d<0.07?d/0.07:(d<0.15?1-(d-0.07)/0.08*0.7:(d<0.22?0.3+0.7*(d-0.15)/0.07:Math.max(0,1-(d-0.22)/0.68)));f=Math.max(f,v);}return f;}
function lightSpot(t){var k=Math.floor((t-2.1)/3.7);if(t<2.1)k=-1;var tl=2.1+k*3.7+seed(k,3)*1.4;if(t<tl)k-=1;return LIT[Math.floor(seed(k,5)*LIT.length)%LIT.length];}
function drawSky(t){var g=sctx;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,CW,CHt);if(!stormOK)return;
 var iw=stormImg.naturalWidth,ih=stormImg.naturalHeight,s=Math.max(CW/iw,CHt/ih)*(TALL?1.0:1.14),w=iw*s,h=ih*s,ox=(CW-w)/2+Math.sin(t*0.07)*CW*0.025,oy=(CHt-h)/2+Math.cos(t*0.05)*CHt*0.02;
 g.globalAlpha=0.95;g.drawImage(stormImg,ox,oy,w,h);g.globalAlpha=1;
 g.globalCompositeOperation='lighter';
 FIRE.forEach(function(f,i){var x=ox+f[0]*w,y=oy+f[1]*h,fl=0.75+0.25*Math.sin(t*3.1+i*2.3)*Math.sin(t*1.7+i),r=(0.2+0.04*f[2])*CW*(TALL?0.9:0.55);var gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,120,40,'+(0.2*fl)+')');gr.addColorStop(0.5,'rgba(200,40,20,'+(0.08*fl)+')');gr.addColorStop(1,'rgba(150,20,10,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r);});
 g.globalCompositeOperation='source-over';
 tile(g,mistMid,t*12*SC,mistMid.width,CHt,0);
 var lf=lightFlash(t);if(lf>0){var sp=lightSpot(t),x=ox+sp[0]*w,y=oy+sp[1]*h,r=CW*(TALL?0.7:0.34);g.globalCompositeOperation='lighter';var gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(190,210,255,'+(0.5*lf)+')');gr.addColorStop(0.4,'rgba(110,140,230,'+(0.2*lf)+')');gr.addColorStop(1,'rgba(60,80,170,0)');g.fillStyle=gr;g.fillRect(0,0,CW,CHt);g.fillStyle='rgba(120,140,220,'+(0.06*lf)+')';g.fillRect(0,0,CW,CHt);g.globalCompositeOperation='source-over';}}
function drawMist(t){var g=mistOut.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,CW,CHt);g.globalCompositeOperation='source-over';tile(g,mistTop,-t*34*SC,mistTop.width,CHt,0);
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='destination-in';g.drawImage(mistMask,0,0);g.globalCompositeOperation='source-over';ctx2.drawImage(mistOut,0,0,CW,CHt);}
/* ---------- parachuting Ultramarines dropped behind the Stormhawk ---------- */
var CH_L=3.8,CH_P=1.8;
function chuteCanopy(g){var ry=0.72,N=8;
 for(var i=0;i<N;i++){var x0=-1+i*2/N,x1=x0+2/N,tx0=x0*0.22,tx1=x1*0.22;g.beginPath();g.moveTo(tx0,-ry*0.98);g.quadraticCurveTo(x0*1.02,-ry*0.55,x0,ry*0.1);g.quadraticCurveTo((x0+x1)/2,ry*0.45,x1,ry*0.1);g.quadraticCurveTo(x1*1.02,-ry*0.55,tx1,-ry*0.98);g.closePath();g.fillStyle=i%2?'#8c97aa':'#ece8dc';g.fill();}
 g.strokeStyle='rgba(28,34,48,.75)';g.lineWidth=0.035;g.beginPath();g.ellipse(0,0,1,ry,0,Math.PI*0.99,Math.PI*2.01);g.stroke();
 for(i=0;i<=N;i++){var x=-1+i*2/N;g.beginPath();g.moveTo(x*0.22,-ry*0.98);g.quadraticCurveTo(x*1.02,-ry*0.55,x,ry*0.1);g.strokeStyle='rgba(30,36,52,.55)';g.lineWidth=0.02;g.stroke();}
 g.fillStyle='#2c56d6';g.beginPath();g.ellipse(0,-ry*0.96,0.07,0.03,0,0,2*PI);g.fill();
 var sh=g.createLinearGradient(0,-ry,0,ry*0.2);sh.addColorStop(0,'rgba(255,255,255,.18)');sh.addColorStop(1,'rgba(10,14,30,.4)');g.fillStyle=sh;g.beginPath();g.ellipse(0,0,1,ry,0,Math.PI,2*Math.PI);g.fill();}
function chuteMarine(g,ph){g.save();g.rotate(0.06*Math.sin(ph));
 g.fillStyle='#16307f';g.fillRect(-0.12,0.04,0.09,0.3);g.fillRect(0.03,0.04,0.09,0.3);g.fillStyle='#1b1d28';g.fillRect(-0.13,0.3,0.11,0.07);g.fillRect(0.02,0.3,0.11,0.07);
 g.fillStyle='#2c56d6';g.strokeStyle='#0f1d55';g.lineWidth=0.02;g.beginPath();g.rect(-0.15,-0.2,0.3,0.27);g.fill();g.stroke();
 g.fillStyle='#e8b830';g.fillRect(-0.04,-0.16,0.08,0.07);
 g.fillStyle='#2c56d6';g.fillRect(-0.24,-0.12,0.08,0.22);g.fillRect(0.16,-0.12,0.08,0.22);
 g.fillStyle='#3a66e6';g.strokeStyle='#e8b830';g.lineWidth=0.025;[-0.2,0.2].forEach(function(x){g.beginPath();g.arc(x,-0.2,0.09,0,2*PI);g.fill();g.stroke();});
 g.fillStyle='#3d6cf0';g.beginPath();g.arc(0,-0.3,0.085,0,2*PI);g.fill();g.fillStyle='#0b1020';g.fillRect(-0.055,-0.32,0.11,0.035);g.fillStyle='#e8b830';g.fillRect(-0.01,-0.4,0.02,0.06);
 g.strokeStyle='#14161d';g.lineWidth=0.04;g.beginPath();g.moveTo(-0.14,0.0);g.lineTo(0.18,-0.2);g.stroke();
 g.restore();}
function chuteState(k,j,t){var td=CH_P*k+0.38*j,d=t-td;if(d<0||d>CH_L)return null;return{k:k,j:j,td:td,d:d};}
function drawChutes(t){var out=[],k0=Math.floor((t-CH_L)/CH_P)-1,k1=Math.floor(t/CH_P)+1,w0=pw();
 for(var k=k0;k<=k1;k++)for(var j=0;j<2;j++){var c=chuteState(k,j,t);if(c)out.push(c);}
 out.sort(function(a,b){return a.d-b.d;});var g=ctx2;
 out.forEach(function(c){var d=c.d,u=d/CH_L,O=lite(c.td),O2=lite(c.td+0.03),O1=lite(c.td-0.03),vx=(O2.x-O1.x)/0.06,vy=(O2.y-O1.y)/0.06,hx=Math.cos(O.hd),hy=Math.sin(O.hd),
  sw=seed(c.k,c.j+40)*6.28,lat=(c.j?1:-1)*0.07*w0*(0.6+seed(c.k,c.j+50)*0.6),tx=O.x-hx*0.42*w0-hy*lat,ty=O.y-hy*0.42*w0+hx*lat,
  gl=(1-Math.exp(-2.1*d))/2.1*0.5,x=tx+vx*gl+(-15*SC)*d+Math.sin(1.9*d+sw)*7*SC,y=ty+vy*gl+(24*SC)*d+Math.cos(1.5*d+sw)*3*SC,
  sc=1-0.78*ease(u),al=u<0.52?1:cl((1-u)/0.48),open=ease((d-0.3)/0.55),rw=0.27*w0*sc;
  if(d<0.2){g.save();g.globalCompositeOperation='lighter';glow2(tx,ty,w0*0.1*(1-d/0.2),'160,200,255',0.8*(1-d/0.2));g.restore();}
  g.save();g.globalAlpha=al;g.translate(x,y);g.rotate(0.14*Math.sin(2.1*d+sw));
  var ds=rw*(0.22+0.78*open),hang=1.38*open+0.55*(1-open);
  if(open>0.02){g.save();g.translate(0,-0.1*rw*(1-open));g.scale(ds,ds);g.save();g.translate(0,-0.2*0);
   g.strokeStyle='rgba(235,235,225,'+(0.65*open)+')';g.lineWidth=0.012;[-0.92,-0.62,-0.32,0.32,0.62,0.92].forEach(function(px){g.beginPath();g.moveTo(px,0.06*(1-Math.abs(px)*0.2)+0.02);g.lineTo(px*0.18,hang-0.3);g.stroke();});g.restore();
   g.globalAlpha=al*(0.25+0.75*open);chuteCanopy(g);g.restore();}
  g.save();g.translate(0,rw*hang*(open>0.02?1:0.55)+(open>0.02?0:0));g.scale(rw*0.95,rw*0.95);chuteMarine(g,2.2*d+sw);g.restore();
  g.restore();});}

/* ---------- anti-air + evasion ---------- */
function drawReticles(t){evRange(t,0.95,-0.3,function(k,tb,kk){var x=(t-(tb-0.95))/0.65,tl=Math.min(t-0.1,tb-0.32),c=lite(tl),r=(1-ease(x))*34*SC+14*SC;
 ctx2.save();ctx2.translate(c.x,c.y);ctx2.strokeStyle='rgba(255,70,50,'+(0.35+0.6*ease(x))+')';ctx2.lineWidth=1.8;ctx2.beginPath();ctx2.arc(0,0,r,0,2*PI);ctx2.stroke();
 for(var j=0;j<4;j++){var a=j*PI/2+PI/4;ctx2.beginPath();ctx2.moveTo(Math.cos(a)*(r-6*SC),Math.sin(a)*(r-6*SC));ctx2.lineTo(Math.cos(a)*(r+7*SC),Math.sin(a)*(r+7*SC));ctx2.stroke();}
 if(x>0.85){ctx2.fillStyle='rgba(255,70,50,.9)';ctx2.font='800 '+Math.round(9*SC+3)+'px "Barlow Condensed",sans-serif';ctx2.textAlign='left';ctx2.fillText('LOCK',r+8*SC,-r*0.2);}
 ctx2.restore();});}
function drawAAFire(t){evRange(t,0.6,0.02,function(k,tb,kk){var ft=0.55,tf=tb-ft,pr=(t-tf)/ft;if(pr<0||pr>1)return;var L=lite(tb-0.32);
 for(var j=0;j<2;j++){var S0=BAT[(kk*3+j*2+1)%BAT.length],B=[L.x+(seed(k,j)-0.5)*14*SC,L.y+(seed(k,j+4)-0.5)*14*SC],p2=Math.max(0,Math.min(1,pr-j*0.05));if(p2<=0)continue;
  var hx=S0[0]+(B[0]-S0[0])*p2,hy=S0[1]+(B[1]-S0[1])*p2,tx=S0[0]+(B[0]-S0[0])*Math.max(0,p2-0.2),ty=S0[1]+(B[1]-S0[1])*Math.max(0,p2-0.2);
  if(pr<0.45){var kk2=1-pr/0.45;ctx2.globalCompositeOperation='lighter';glow2(S0[0],S0[1],34*SC*kk2+8,'255,70,30',0.8*kk2);glow2(S0[0],S0[1],11*SC*kk2+3,'255,200,120',0.9*kk2);ctx2.globalCompositeOperation='source-over';}
  var ramp=0.12+0.88*ease(p2/0.4);ctx2.globalAlpha=ramp;
  ctx2.lineCap='round';ctx2.strokeStyle='rgba(40,6,6,.5)';ctx2.lineWidth=5;ctx2.beginPath();ctx2.moveTo(tx,ty);ctx2.lineTo(hx,hy);ctx2.stroke();
  ctx2.strokeStyle=j?'#ffb347':'#ff4a3a';ctx2.lineWidth=2.6;ctx2.stroke();ctx2.fillStyle='#fff2d0';ctx2.beginPath();ctx2.arc(hx,hy,2.4,0,2*PI);ctx2.fill();ctx2.globalAlpha=1;}});}
function drawFlak(t){evRange(t,0,1.6,function(k,tb,kk){var dt=t-tb,L=lite(tb-0.32),bx=L.x,by=L.y,f=dt/1.6,r0=(30+46*ease(Math.min(1,dt/0.5)))*SC;
 for(var m=0;m<5;m++){var a=seed(k,m+9)*6.28,d=seed(k,m+20)*r0*0.55,sx=bx+Math.cos(a)*d+dt*(seed(k,m)-0.5)*20,sy=by+Math.sin(a)*d-dt*10*SC,rr=r0*(0.38+0.3*seed(k,m+30))*(0.7+0.5*ease(Math.min(1,dt/0.8)));
  var g=ctx2.createRadialGradient(sx,sy,0,sx,sy,rr);g.addColorStop(0,'rgba(90,56,50,'+(0.62*(1-f))+')');g.addColorStop(0.6,'rgba(48,34,34,'+(0.4*(1-f))+')');g.addColorStop(1,'rgba(30,20,20,0)');ctx2.fillStyle=g;ctx2.beginPath();ctx2.arc(sx,sy,rr,0,2*PI);ctx2.fill();}
 if(dt<0.5){var k2=dt/0.5;ctx2.globalCompositeOperation='lighter';var core=r0*(1.1-0.5*k2),g2=ctx2.createRadialGradient(bx,by,0,bx,by,core);g2.addColorStop(0,'rgba(255,250,225,'+(0.95*(1-k2))+')');g2.addColorStop(0.3,'rgba(255,170,60,'+(0.85*(1-k2))+')');g2.addColorStop(0.7,'rgba(210,40,30,'+(0.5*(1-k2))+')');g2.addColorStop(1,'rgba(120,10,10,0)');ctx2.fillStyle=g2;ctx2.beginPath();ctx2.arc(bx,by,core,0,2*PI);ctx2.fill();
  ctx2.strokeStyle='rgba(255,120,70,'+(0.8*(1-k2))+')';ctx2.lineWidth=2.4*(1-k2)+0.5;ctx2.beginPath();ctx2.arc(bx,by,r0*(0.4+1.1*ease(k2)),0,2*PI);ctx2.stroke();
  ctx2.strokeStyle='rgba(255,200,110,'+(1-k2)+')';ctx2.lineWidth=1.5;for(var j=0;j<12;j++){var an=j*0.5236+k,r1=r0*(0.3+0.9*k2),r2=r1+r0*0.28;ctx2.beginPath();ctx2.moveTo(bx+Math.cos(an)*r1,by+Math.sin(an)*r1);ctx2.lineTo(bx+Math.cos(an)*r2,by+Math.sin(an)*r2);ctx2.stroke();}
  ctx2.globalCompositeOperation='source-over';}});}
function drawFlares(t){evRange(t,0,1.5,function(k,tb,kk){if(kk%2)return;var tl=tb-0.22,dt=t-tl;if(dt<0||dt>1.3)return;var O=lite(tl),f=dt/1.3;
 for(var j=-1;j<=1;j+=2){var a=O.hd+PI+j*0.75,v0=(j>0?170:130)*SC,d=v0*(1-Math.exp(-2.2*dt))/2.2,x=O.x+Math.cos(a)*d,y=O.y+Math.sin(a)*d+dt*8*SC;
  ctx2.lineCap='round';ctx2.strokeStyle='rgba(255,210,120,'+(0.35*(1-f))+')';ctx2.lineWidth=3;ctx2.beginPath();ctx2.moveTo(O.x,O.y);ctx2.lineTo(x,y);ctx2.stroke();
  ctx2.globalCompositeOperation='lighter';var fl=0.75+0.25*Math.sin(t*60+j*3+k);glow2(x,y,(11+8*(1-f))*SC*fl,'255,196,70',0.95*(1-f*0.7));ctx2.globalCompositeOperation='source-over';
  ctx2.fillStyle='rgba(255,255,240,'+(1-f)+')';ctx2.beginPath();ctx2.arc(x,y,2.1*SC+0.6,0,2*PI);ctx2.fill();}});}
/* sprite geometry (fractions of sprite width/height from its centre): nacelle exhausts and wingtips */
function nozz(s,d,j){var c=Math.cos(s.hd),sn=Math.sin(s.hd),lx=-0.235*d.w,ly=j*0.27*d.h;return[s.x+c*lx-sn*ly,s.y+sn*lx+c*ly];}
function wingtip(s,d,j){var c=Math.cos(s.hd),sn=Math.sin(s.hd),lx=-0.17*d.w,ly=j*0.49*d.h;return[s.x+c*lx-sn*ly,s.y+sn*lx+c*ly];}
function drawTrails(t,d,bank){var N=26,dt=0.04,prev=null;
 for(var i=0;i<=N;i++){var s=lite(t-i*dt);if(prev){var a=Math.pow(1-i/N,1.5);
  [-1,1].forEach(function(j){var p=nozz(prev,d,j),q=nozz(s,d,j);ctx2.lineCap='round';ctx2.globalCompositeOperation='lighter';ctx2.strokeStyle='rgba(120,185,255,'+(0.5*a)+')';ctx2.lineWidth=(5*(1-i/N)+1)*SC;ctx2.beginPath();ctx2.moveTo(p[0],p[1]);ctx2.lineTo(q[0],q[1]);ctx2.stroke();
   ctx2.strokeStyle='rgba(255,170,80,'+(0.4*a*(i<12?1:0))+')';ctx2.lineWidth=2*SC;ctx2.stroke();ctx2.globalCompositeOperation='source-over';
   var w1=wingtip(prev,d,j),w2=wingtip(s,d,j);ctx2.strokeStyle='rgba(235,245,255,'+((0.06+0.5*Math.abs(bank))*a)+')';ctx2.lineWidth=1.1*SC+0.3;ctx2.beginPath();ctx2.moveTo(w1[0],w1[1]);ctx2.lineTo(w2[0],w2[1]);ctx2.stroke();});}
 prev=s;}}
function drawPlane(t){var s=hstate(t),d=pdims();if(!d.im.naturalWidth)return s;var sc=1+0.3*s.su,w=d.w*sc,h=d.h*sc,roll=s.bank+s.roll,sy=Math.max(0.24,Math.abs(Math.cos(roll))),dark=0.3*Math.abs(Math.sin(roll));
 drawTrails(t,d,s.bank);
 if(silOK){var al=(18+36*s.su)*SC;ctx2.save();ctx2.filter='blur('+Math.round(3+4*s.su)+'px)';ctx2.translate(s.x+al*0.55,s.y+al);ctx2.rotate(s.hd);ctx2.scale(1.04-0.06*s.su,sy*0.98);ctx2.globalAlpha=0.5-0.14*s.su;ctx2.drawImage(sil,-w/2,-h/2,w,h);ctx2.globalAlpha=0.14;ctx2.drawImage(sil,-w/2*1.08,-h/2*1.1,w*1.08,h*1.1);ctx2.filter='none';ctx2.restore();}
 ctx2.save();ctx2.translate(s.x,s.y);ctx2.rotate(s.hd);
 ctx2.globalCompositeOperation='lighter';[-1,1].forEach(function(j){var nx=-0.235*w,ny=j*0.27*h,L=w*(0.2+0.12*s.su+0.03*Math.sin(t*50+j)),hw=h*0.05,g=ctx2.createLinearGradient(nx,0,nx-L,0);g.addColorStop(0,'rgba(210,235,255,.95)');g.addColorStop(0.3,'rgba(110,170,255,.7)');g.addColorStop(0.7,'rgba(255,150,60,.35)');g.addColorStop(1,'rgba(255,120,40,0)');
  ctx2.fillStyle=g;ctx2.beginPath();ctx2.moveTo(nx,ny-hw);ctx2.lineTo(nx-L,ny);ctx2.lineTo(nx,ny+hw);ctx2.fill();glow2(nx-3,ny,w*0.07,'120,190,255',0.7);});
 ctx2.globalCompositeOperation='source-over';
 ctx2.scale(1,sy);ctx2.drawImage(d.im,-w/2,-h/2,w,h);if(dark>0.02&&silOK){ctx2.globalAlpha=dark;ctx2.drawImage(sil,-w/2,-h/2,w,h);ctx2.globalAlpha=1;}
 ctx2.restore();return s;}
/* ---------- oval circuit + perimeter callouts ---------- */
function ptOn(a,dx,dy){return[CW/2+(RX+dx)*Math.sin(a),CHt/2-(RY+dy)*Math.cos(a)];}
function buildTrack(){trackPath=new Path2D();trackPath.ellipse(CW/2,CHt/2,RX,RY,0,0,2*PI);edgeIn=new Path2D();edgeIn.ellipse(CW/2,CHt/2,RX-19*SC,RY-19*SC,0,0,2*PI);edgeOut=new Path2D();edgeOut.ellipse(CW/2,CHt/2,RX+19*SC,RY+19*SC,0,0,2*PI);}
function drawTrack(t){if(!trackPath)return;var g=ctx2;g.save();g.setLineDash([]);g.strokeStyle='rgba(4,3,5,.38)';g.lineWidth=46*SC;g.stroke(trackPath);g.strokeStyle='rgba(226,189,99,.075)';g.lineWidth=38*SC;g.stroke(trackPath);
 g.strokeStyle='rgba(226,189,99,.34)';g.lineWidth=1.3;g.stroke(edgeIn);g.stroke(edgeOut);
 g.setLineDash([10*SC,9*SC]);g.lineDashOffset=t*46*1.33;g.lineWidth=2;g.strokeStyle='rgba(226,189,99,.6)';g.stroke(trackPath);g.restore();}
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
  if(lit){g.save();g.shadowColor='rgba(255,196,92,'+(0.5+0.4*k)+')';g.shadowBlur=14;pill(g,x0,y0,w,h,h/2);g.fillStyle='#2a1d0a';g.fill();g.restore();}else{g.save();g.shadowColor='rgba(0,0,0,.85)';g.shadowBlur=14;pill(g,x0,y0,w,h,h/2);g.fillStyle='rgba(10,7,8,.95)';g.fill();g.restore();}
  pill(g,x0,y0,w,h,h/2);g.strokeStyle=lit||hot?'#ffe9a8':'rgba(226,189,99,.38)';g.lineWidth=lit?1.8:1;g.stroke();
  g.fillStyle=lit?'#e9d9ae':'#a99b83';g.fillText(lab,x0+fs*0.75,cy+0.5);g.fillStyle=lit||hot?(hot&&e[1]===5?'#ffb3a5':'#fff3c8'):'#e2bd63';g.fillText(val,x0+fs*0.75+tw,cy+0.5);});
 g.restore();}
/* ---------- readouts ---------- */
function shStatus(t){var st='Cruising the oval',lock=false;evRange(t,0.95,0.3,function(k,tb,kk){if(t<tb-0.32){st='Target lock \u00b7 weaving';}else{st=kk%4===0?'Barrel roll \u00b7 flak astern':(kk%2?'Altitude surge':'Jink \u00b7 flares out');}lock=true;});return st;}
function setTxt(k,v){if(el[k]&&el[k].textContent!==v)el[k].textContent=v;}
function readouts(t){var tm=mod(t,T),n=Math.floor(t/T)*20+Math.floor(tm/0.8);
 setTxt('sh',shStatus(t));setTxt('mr',String(Math.floor(t/CH_P)*2+(mod(t,CH_P)>=0.38?2:1)));setTxt('ev',String(n));setTxt('fl',String(Math.floor(t/T)*10+Math.ceil(Math.floor(tm/0.8)/2)));
 var s=Math.floor(t),mm=Math.floor(s/60),ss=s%60;setTxt('clk','T+'+(mm<10?'0':'')+mm+':'+(ss<10?'0':'')+ss);}
function render(t){if(!cv.width)return;drawSky(t);ctx2.setTransform(dpr,0,0,dpr,0,0);ctx2.clearRect(0,0,CW,CHt);
 drawTrack(t);drawChutes(t);drawMist(t);var s0=hstate(t),m=metrics(t,s0);drawMarkers(t,s0,m);drawReticles(t);drawAAFire(t);drawFlak(t);drawFlares(t);drawPlane(t);readouts(t);}
var tAcc=0,last=null,running=false,raf=0,visible=false,frozen=false;
function cur(){return reduce?STATIC_T:tAcc;}
function loop(ts){if(!running)return;if(last!==null)tAcc+=Math.min(0.05,(ts-last)/1000);last=ts;render(tAcc);raf=requestAnimationFrame(loop);}
function start(){if(running||reduce||frozen)return;running=true;last=null;raf=requestAnimationFrame(loop);}
function stop(){running=false;cancelAnimationFrame(raf);}
size();render(cur());
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){render(cur());});
window.addEventListener('resize',function(){size();render(cur());});
if('IntersectionObserver' in window){new IntersectionObserver(function(es){es.forEach(function(e){visible=e.isIntersecting;visible?start():stop();});},{rootMargin:'80px'}).observe(box);}else start();
document.addEventListener('visibilitychange',function(){if(document.hidden)stop();else if(visible)start();});
if(reduce){root.classList.add('still');tAcc=STATIC_T;}
window.__orbPlane=function(t){var s=lite(t);return [s.x,s.y,CW,CHt,0,0,0];};
window.__orbSeek=function(t){frozen=true;stop();tAcc=t;render(t);};
window.__orbReady=function(){return hawk.complete&&hawk.naturalWidth>0&&stormOK;};
})();
