/* Top-down burnt-parchment battlefield: Marneus Calgar's Space Marines vs Abaddon's Chaos Space Marines.
   One deterministic 16s timeline drives units, fire, melee, falls, explosions and every readout. */
(function(){
var root=document.querySelector('.orb');if(!root)return;
var box=root.querySelector('.mapbox'),cv=box.querySelector('canvas'),ctx=cv.getContext('2d');
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var T=16,H=8,N=10,STATIC_T=5.35,PI=Math.PI;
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
function mk(side,i){var hero=i===N-1,row=i%2,col=Math.floor(i/2);
 return{side:side,i:i,hero:hero,y:hero?0.0:(-0.62+col*0.31+(row?0.155:0)+(R0()-0.5)*0.03),d:hero?0.43:(row?0.24:0.03)+R0()*0.03,ph:R0()*6.28,per:0.95+R0()*0.6,die:null,res:null};}
for(var i=0;i<N;i++)units.push(mk(IMP,i));for(i=0;i<N;i++)units.push(mk(CHS,i));
function U(side,i){return units[(side===IMP?0:N)+i];}
[[CHS,0,3.0],[CHS,2,3.7],[CHS,4,4.5],[CHS,6,5.2],[CHS,8,6.0],[IMP,1,4.1],[IMP,5,5.6]].forEach(function(a){var u=U(a[0],a[1]);u.die=a[2];u.res=8;});
[[IMP,0,11.0],[IMP,2,11.7],[IMP,4,12.5],[IMP,6,13.2],[IMP,8,14.0],[CHS,3,12.1],[CHS,7,13.6]].forEach(function(a){var u=U(a[0],a[1]);u.die=a[2];u.res=16;});
function since(u,t){return mod(t-u.die,T);}
function isDead(u,t){return u.die!==null&&since(u,t)<mod(u.res-u.die,T);}
function sinceRes(u,t){return u.die===null?99:mod(t-u.res,T);}
function pushing(side,t){return (mod(t,T)<H)===(side===IMP);}
function swingPh(u,t){return mod(t*1.0/u.per+u.ph,1);} /* chaos melee cycle 0..1 */
function pos(u,t){var f=front(t),s=u.side===IMP?-1:1,dep=0,sr=sinceRes(u,t);
 if(u.die!==null&&sr<1.4&&!isDead(u,t))dep=(1-ease(sr/1.4))*0.18;
 var gap=u.side===IMP?0.1:0.03,lunge=0;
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
 cv.width=fx.width=W*dpr;cv.height=fx.height=W*dpr;K=W*0.44;S=W*(W<450?0.04:0.034);base=buildBase();}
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
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function oval(g,x,y,rx,ry,fill,stroke,lw){g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*PI);if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||1;g.stroke();}}
function limb(g,x1,y1,x2,y2,w,col){g.lineCap='round';g.strokeStyle='#120c08';g.lineWidth=w+1.6;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.strokeStyle=col;g.lineWidth=w;g.stroke();}
function spikes(g,x,y,r,dir,n,col){g.fillStyle=col;for(var k=0;k<n;k++){var a=dir+(k-(n-1)/2)*0.55,bx=x+Math.cos(a)*r,by=y+Math.sin(a)*r;g.beginPath();g.moveTo(bx+Math.cos(a+PI/2)*r*0.22,by+Math.sin(a+PI/2)*r*0.22);g.lineTo(x+Math.cos(a)*r*1.75,y+Math.sin(a)*r*1.75);g.lineTo(bx-Math.cos(a+PI/2)*r*0.22,by-Math.sin(a+PI/2)*r*0.22);g.fill();}}
function marine(g,s,u,t,fire){var hero=u.hero,c=IMP,sway=Math.sin(t*6+u.ph)*0.05,rec=fire>0?-0.16*s*(1-fire):0;
 /* cape / tabard */
 g.save();g.rotate(sway*0.6);g.beginPath();g.moveTo(-0.2*s,-0.75*s);g.quadraticCurveTo(-1.5*s,-0.9*s,(-1.75+0.08*Math.sin(t*3+u.ph))*s,-0.2*s);g.lineTo((-1.8+0.1*Math.sin(t*3.4+u.ph))*s,0.3*s);g.quadraticCurveTo(-1.5*s,0.95*s,-0.2*s,0.75*s);g.closePath();
 g.fillStyle=hero?'#9e1b20':'#1f3c96';g.fill();g.strokeStyle=hero?'#e8b830':'#0b1640';g.lineWidth=hero?1.6:1;g.stroke();g.restore();
 /* backpack + exhausts */
 rr(g,-0.98*s,-0.5*s,0.62*s,1.0*s,0.18*s);g.fillStyle=c.a2;g.fill();g.strokeStyle='#0a1236';g.lineWidth=1;g.stroke();
 oval(g,-0.95*s,-0.27*s,0.14*s,0.14*s,'#3a3a3a','#111',1);oval(g,-0.95*s,0.27*s,0.14*s,0.14*s,'#3a3a3a','#111',1);
 /* torso */
 oval(g,-0.05*s,0,0.55*s,0.7*s,c.a,'#0a1236',1.2);
 if(hero){/* twin Gauntlets of Ultramar with storm bolters, arms spread */
  limb(g,0,-0.7*s,0.85*s+rec,-0.62*s,0.34*s,c.a);limb(g,0,0.7*s,0.85*s+rec,0.62*s,0.34*s,c.a);
  [-1,1].forEach(function(k){oval(g,0.95*s+rec,k*0.62*s,0.27*s,0.24*s,'#e8b830','#5a3d08',1.2);rr(g,1.05*s+rec,k*0.62*s-0.1*s,0.62*s,0.2*s,0.05*s);g.fillStyle='#1d1d1f';g.fill();g.strokeStyle='#e8b830';g.lineWidth=0.8;g.stroke();});
 }else{/* two hands on the bolter */
  limb(g,-0.05*s,-0.66*s,0.62*s+rec,-0.14*s,0.3*s,c.a);limb(g,-0.05*s,0.66*s,0.95*s+rec,0.1*s,0.3*s,c.a);
  rr(g,0.3*s+rec,-0.14*s,1.35*s,0.28*s,0.06*s);g.fillStyle='#1c1c1e';g.fill();g.strokeStyle='#0a0a0a';g.lineWidth=1;g.stroke();
  g.fillStyle='#e8b830';g.fillRect(0.45*s+rec,-0.035*s,0.9*s,0.07*s);g.fillStyle='#2d2d30';g.fillRect(0.75*s+rec,0.14*s,0.26*s,0.3*s);
  oval(g,0.62*s+rec,-0.14*s,0.13*s,0.13*s,c.a2,null);oval(g,0.95*s+rec,0.1*s,0.13*s,0.13*s,c.a2,null);}
 /* pauldrons */
 [-1,1].forEach(function(k){oval(g,-0.05*s,k*0.72*s,0.48*s,0.44*s,c.a,c.trim,hero?2:1.5);
  g.strokeStyle='rgba(10,20,60,.55)';g.lineWidth=Math.max(1,s*0.06);g.beginPath();g.ellipse(-0.05*s,k*0.72*s,0.33*s,0.29*s,0,0,2*PI);g.stroke();
  g.save();g.translate(-0.05*s,k*0.72*s);g.fillStyle='#ece6d6';g.font='900 '+(0.42*s)+'px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.rotate(PI);g.fillText('Ω',0,0);g.restore();});
 /* head */
 if(hero){oval(g,0.12*s,0,0.32*s,0.3*s,'#c79b7a','#5a3a22',1);oval(g,0.05*s,0,0.22*s,0.24*s,'#3a2a1c',null);
  g.strokeStyle='#e8b830';g.lineWidth=s*0.1;g.beginPath();g.arc(0.12*s,0,0.33*s,PI*0.55,PI*1.45,false);g.stroke();
  g.fillStyle='#ffd65a';for(var k2=0;k2<7;k2++){var aa=PI*0.6+k2*0.13*PI,lx=0.12*s+Math.cos(aa)*0.35*s,ly=Math.sin(aa)*0.35*s;oval(g,lx,ly,0.09*s,0.05*s,'#ffd65a',null);}
 }else{rr(g,-0.16*s,-0.28*s,0.6*s,0.56*s,0.22*s);g.fillStyle=c.hi;g.fill();g.strokeStyle='#0a1236';g.lineWidth=1.2;g.stroke();
  g.fillStyle='#16224f';g.beginPath();g.moveTo(0.44*s,-0.12*s);g.lineTo(0.6*s,0);g.lineTo(0.44*s,0.12*s);g.closePath();g.fill();g.fillStyle='rgba(255,255,255,.35)';g.fillRect(-0.08*s,-0.2*s,0.3*s,0.07*s);
  g.fillStyle='#ff2a2a';g.fillRect(0.34*s,-0.2*s,0.08*s,0.1*s);g.fillRect(0.34*s,0.1*s,0.08*s,0.1*s);
  if(u.i===4){g.fillStyle='#d7262e';g.fillRect(-0.3*s,-0.07*s,0.62*s,0.14*s);} /* sergeant crest */}
}
function warrior(g,s,u,t){var hero=u.hero,c=CHS,w=swingPh(u,t),sw;
 /* swing angle of the weapon arm: wind-up out to the side, then a fast arc across the front */
 if(w<0.45)sw=1.25-0.25*ease(w/0.45);else if(w<0.62)sw=1.0-2.2*ease((w-0.45)/0.17);else sw=-1.2+2.45*ease((w-0.62)/0.38);
 var body=hero?'#151213':c.a,body2=hero?'#2a0d0f':c.a2,trim=hero?'#c9962e':'#1a0f0a';
 /* tattered tabard */
 g.beginPath();g.moveTo(-0.2*s,-0.6*s);for(var k=0;k<=6;k++){var yy=-0.6*s+k*0.2*s,xx=(-1.35-(k%2)*0.3+0.06*Math.sin(t*4+k+u.ph))*s;g.lineTo(xx,yy);}g.lineTo(-0.2*s,0.6*s);g.closePath();g.fillStyle=hero?'#5a0b10':'#3b0a0d';g.fill();
 /* backpack with spiked exhausts */
 rr(g,-0.98*s,-0.48*s,0.6*s,0.96*s,0.16*s);g.fillStyle=body2;g.fill();g.strokeStyle='#120404';g.lineWidth=1;g.stroke();
 spikes(g,-0.95*s,-0.25*s,0.16*s,PI,2,'#3a2a20');spikes(g,-0.95*s,0.25*s,0.16*s,PI,2,'#3a2a20');
 oval(g,-0.05*s,0,0.56*s,0.7*s,body,'#120404',1.2);
 /* free arm: fist / Talon of Horus */
 if(hero){limb(g,0,-0.72*s,0.9*s,-0.55*s,0.36*s,body);oval(g,0.95*s,-0.55*s,0.26*s,0.24*s,'#2a2222','#c9962e',1.2);
  g.strokeStyle='#d9d2c0';g.lineWidth=s*0.08;for(var k3=-1.5;k3<=1.5;k3++){g.beginPath();g.moveTo(1.1*s,-0.55*s+k3*0.11*s);g.lineTo(1.75*s,-0.6*s+k3*0.16*s);g.stroke();}
 }else{limb(g,0,-0.68*s,0.75*s,-0.42*s,0.3*s,body);oval(g,0.8*s,-0.42*s,0.15*s,0.15*s,body2,'#120404',1);}
 /* weapon arm + axe / daemon blade */
 g.save();g.translate(-0.05*s,0.66*s);g.rotate(sw);
 limb(g,0,0,0.85*s,0,0.32*s,body);oval(g,0.88*s,0,0.16*s,0.16*s,body2,null);
 if(hero){/* Drach'nyen: glowing daemon blade */
  g.shadowColor='rgba(255,40,40,.9)';g.shadowBlur=s*0.6;g.fillStyle='#ff3b2e';g.beginPath();g.moveTo(0.95*s,-0.1*s);g.lineTo(2.55*s,-0.05*s);g.lineTo(2.75*s,0);g.lineTo(2.55*s,0.08*s);g.lineTo(0.95*s,0.1*s);g.closePath();g.fill();g.shadowBlur=0;
  g.fillStyle='#ffd9c8';g.fillRect(1.0*s,-0.025*s,1.5*s,0.05*s);g.fillStyle='#c9962e';g.fillRect(0.85*s,-0.22*s,0.12*s,0.44*s);
 }else{/* chainaxe: haft + toothed crescent head */
  g.strokeStyle='#2b1d14';g.lineWidth=s*0.13;g.beginPath();g.moveTo(0.85*s,0);g.lineTo(2.05*s,0);g.stroke();
  g.beginPath();g.moveTo(1.5*s,0);g.quadraticCurveTo(1.7*s,-0.9*s,2.35*s,-0.68*s);g.quadraticCurveTo(2.05*s,-0.25*s,2.1*s,0.08*s);g.closePath();g.fillStyle='#a9a39a';g.fill();g.strokeStyle='#2a2420';g.lineWidth=1;g.stroke();
  g.fillStyle='#d23a2a';for(var k4=0;k4<5;k4++){var tt=k4/4,ax=1.72*s+tt*0.5*s,ay=-0.68*s+tt*0.12*s+(tt*tt)*0.1*s;g.fillRect(ax-0.04*s,ay-0.04*s,0.08*s,0.08*s);}}
 g.restore();
 /* spiked pauldrons */
 [-1,1].forEach(function(k){oval(g,-0.05*s,k*0.72*s,(hero?0.52:0.45)*s,0.42*s,body,trim==='#1a0f0a'?'#2a0a0a':trim,hero?2:1.5);spikes(g,-0.05*s,k*0.72*s,0.4*s,k*PI/2,hero?3:3,hero?'#c9962e':'#d6cbb3');
  oval(g,-0.05*s,k*0.72*s,0.12*s,0.12*s,hero?'#c9962e':'#e3d6b8',null);});
 /* head: horns / topknot */
 if(hero){g.strokeStyle='#1a1414';g.lineWidth=s*0.16;g.lineCap='round';g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-0.6*s,0.1*s,(-0.95+0.08*Math.sin(t*5))*s,0.25*s);g.stroke();
  oval(g,0.12*s,0,0.32*s,0.3*s,'#6b5148','#120404',1);oval(g,0.0*s,0,0.12*s,0.12*s,'#1a1414',null);g.fillStyle='#ff2a2a';g.fillRect(0.34*s,-0.12*s,0.06*s,0.07*s);g.fillRect(0.34*s,0.05*s,0.06*s,0.07*s);
 }else{rr(g,-0.14*s,-0.27*s,0.58*s,0.54*s,0.2*s);g.fillStyle='#3a0a0e';g.fill();g.strokeStyle='#b8862a';g.lineWidth=1.3;g.stroke();g.fillStyle='#b8862a';g.fillRect(0.3*s,-0.05*s,0.16*s,0.1*s);
  g.fillStyle='#efe2c4';g.strokeStyle='#2a1a10';g.lineWidth=0.8;[-1,1].forEach(function(k){g.beginPath();g.moveTo(-0.02*s,k*0.16*s);g.quadraticCurveTo(0.1*s,k*0.75*s,0.78*s,k*0.62*s);g.lineTo(0.16*s,k*0.32*s);g.closePath();g.fill();g.stroke();});
  g.fillStyle='#ffb02e';g.fillRect(0.34*s,-0.1*s,0.06*s,0.06*s);g.fillRect(0.34*s,0.04*s,0.06*s,0.06*s);}
 return{sw:sw,w:w};}
/* prone figure lying on the map (local: head toward +x) */
function fallen(g,s,u,k){var imp=u.side===IMP,body=imp?IMP.a:CHS.a,body2=imp?IMP.a2:CHS.a2;
 var L=k;/* legs extend as the body topples flat */
 limb(g,-0.5*s,-0.22*s,(-0.5-1.2*L)*s,-0.3*s,0.3*s,body2);limb(g,-0.5*s,0.22*s,(-0.5-1.15*L)*s,0.38*s,0.3*s,body2);
 rr(g,-0.7*s,-0.55*s,1.1*s,1.1*s,0.3*s);g.fillStyle=body;g.fill();g.strokeStyle='#120c08';g.lineWidth=1.2;g.stroke();
 oval(g,-0.25*s,-0.62*s,0.42*s,0.32*s,body,imp?IMP.trim:'#2a0a0a',1.3);oval(g,-0.25*s,0.62*s,0.42*s,0.32*s,body,imp?IMP.trim:'#2a0a0a',1.3);
 limb(g,0.0,-0.6*s,0.55*s,(-1.0+0.1*L)*s,0.26*s,body);
 oval(g,0.6*s,0.05*s,0.3*s,0.27*s,imp?IMP.hi:'#8e1018','#120c08',1.2);
 /* dropped weapon */
 g.save();g.translate(0.4*s,1.05*s);g.rotate(0.5);
 if(imp){rr(g,0,-0.12*s,1.3*s,0.24*s,0.05*s);g.fillStyle='#1c1c1e';g.fill();g.fillStyle='#e8b830';g.fillRect(0.15*s,-0.03*s,0.8*s,0.06*s);}
 else{g.strokeStyle='#2b1d14';g.lineWidth=s*0.12;g.beginPath();g.moveTo(0,0);g.lineTo(1.2*s,0);g.stroke();g.beginPath();g.moveTo(0.8*s,0);g.quadraticCurveTo(0.95*s,-0.65*s,1.4*s,-0.5*s);g.quadraticCurveTo(1.2*s,-0.2*s,1.2*s,0.05*s);g.closePath();g.fillStyle='#8f8a82';g.fill();}
 g.restore();}
function face(u,t){var f=u.side===IMP?0:PI;return f+(u.hero?0:0.14*Math.sin(t*1.3+u.ph));}
function drawLiving(u,t,alpha){var p=pos(u,t),q=P(p.x,p.y),s=S*(u.hero?1.38:1),fire=0;
 if(u.side===IMP){var per=u.per*(pushing(IMP,t)?0.62:0.95),dt=mod(t+u.ph,per);if(dt<0.12)fire=1-dt/0.12;}
 ctx.save();ctx.globalAlpha=alpha;
 /* cast shadow on the parchment (light from top-left) */
 ctx.save();ctx.translate(q[0]+s*0.35,q[1]+s*0.45);ctx.rotate(face(u,t));ctx.fillStyle='rgba(20,10,4,.38)';ctx.beginPath();ctx.ellipse(-0.2*s,0,1.25*s,1.15*s,0,0,2*PI);ctx.fill();ctx.restore();
 if(u.hero){ctx.strokeStyle=u.side===IMP?'rgba(232,184,48,.75)':'rgba(255,50,40,.75)';ctx.lineWidth=1.5;ctx.setLineDash([4,3]);ctx.beginPath();ctx.arc(q[0],q[1],s*2.0,0,2*PI);ctx.stroke();ctx.setLineDash([]);}
 ctx.translate(q[0],q[1]);ctx.rotate(face(u,t));
 var info=u.side===IMP?(marine(ctx,s,u,t,fire),null):warrior(ctx,s,u,t);
 if(u.side===IMP&&fire>0){ctx.fillStyle='rgba(255,236,160,'+fire+')';var mz=u.hero?[[1.75,-0.62],[1.75,0.62]]:[[1.75,0]];mz.forEach(function(m){ctx.beginPath();ctx.moveTo(m[0]*s,m[1]*s-0.2*s);ctx.lineTo((m[0]+0.7)*s,m[1]*s);ctx.lineTo(m[0]*s,m[1]*s+0.2*s);ctx.fill();ctx.beginPath();ctx.arc(m[0]*s,m[1]*s,0.24*s,0,2*PI);ctx.fill();});}
 /* crimson slash arc during the fast swing */
 if(info&&info.w>0.45&&info.w<0.7){var k=(info.w-0.45)/0.25,a1=1.0-2.2*ease(k*0.68/0.68),rad=(u.hero?2.6:2.15)*s;
  ctx.save();ctx.translate(-0.05*s,0.66*s);ctx.strokeStyle='rgba(255,60,40,'+(0.85*(1-k))+')';ctx.lineWidth=s*0.28*(1-k*0.5);ctx.lineCap='round';ctx.beginPath();ctx.arc(0,0,rad,Math.max(-1.2,a1),Math.min(1.25,a1+1.1),false);ctx.stroke();
  ctx.strokeStyle='rgba(255,220,180,'+(0.7*(1-k))+')';ctx.lineWidth=s*0.08;ctx.stroke();ctx.restore();}
 ctx.restore();
 return{p:p,q:q,s:s,info:info,fire:fire};}
function drawFallen(u,t){var tsd=since(u,t),q=pos(u,u.die),pp=P(q.x,q.y),fade=1,s=S;
 if(!isDead(u,t)){var after=mod(t-u.res,T);if(after<1.8)fade=1-after/1.8;else return;}
 var dying=isDead(u,t)&&tsd<0.7,k=dying?ease(tsd/0.7):1;
 ctx.save();ctx.globalAlpha=fade;
 /* scorch + blood pool under the body */
 var g=ctx.createRadialGradient(pp[0],pp[1],0,pp[0],pp[1],s*2.2);g.addColorStop(0,'rgba(60,8,6,'+(0.55*k)+')');g.addColorStop(1,'rgba(20,10,4,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(pp[0],pp[1],s*2.2,0,2*PI);ctx.fill();
 ctx.translate(pp[0],pp[1]);ctx.rotate(face(u,u.die)+PI*(u.side===IMP?0.85:-0.85)*k+(u.side===IMP?PI:0)*0);
 if(dying&&k<0.35){ctx.globalAlpha=fade*(1-k/0.35);ctx.rotate(-PI*0.85*(u.side===IMP?1:-1)*k);if(u.side===IMP)marine(ctx,s,u,u.die,0);else warrior(ctx,s,u,u.die);ctx.globalAlpha=fade;ctx.restore();ctx.save();ctx.globalAlpha=fade*k/0.35;ctx.translate(pp[0],pp[1]);ctx.rotate(face(u,u.die)+PI*(u.side===IMP?0.85:-0.85)*k);}
 ctx.filter='none';fallen(ctx,s,u,k);
 if(!dying||k>=0.35){ctx.fillStyle='rgba(30,20,12,.28)';ctx.beginPath();ctx.ellipse(-0.4*s,0,1.6*s,0.9*s,0,0,2*PI);ctx.fill();}
 ctx.restore();
 if(dying){var h=tsd/0.7;ctx.save();ctx.globalAlpha=1-h;ctx.strokeStyle=u.side===IMP?'#ff3b2e':'#ffd65a';ctx.lineWidth=3;ctx.beginPath();ctx.arc(pp[0],pp[1],s*(0.8+h*2.4),0,2*PI);ctx.stroke();
  ctx.fillStyle='rgba(255,240,200,'+(0.85*(1-h))+')';ctx.beginPath();ctx.arc(pp[0],pp[1],s*1.1*(1-h*0.5),0,2*PI);ctx.fill();
  ctx.fillStyle='rgba(50,44,40,'+(0.55*(1-h))+')';ctx.beginPath();ctx.arc(pp[0]+s*0.4,pp[1]-s*(0.6+h*1.6),s*(0.6+h*1.3),0,2*PI);ctx.fill();ctx.restore();}}
function alive(side,t){var a=[];for(var i=0;i<N;i++){var u=U(side,i);if(!isDead(u,t))a.push(u);}return a;}
function drawTracers(t){var foes=alive(CHS,t);if(!foes.length)return;
 alive(IMP,t).forEach(function(u){var per=u.per*(pushing(IMP,t)?0.62:0.95),kk=Math.floor((t+u.ph)/per),dt=mod(t+u.ph,per);if(dt>0.3)return;
  var a=pos(u,t),v=foes[(kk*7+u.i*3)%foes.length],b=pos(v,t),A=P(a.x,a.y),B=P(b.x,b.y),s=S*(u.hero?1.38:1);A=[A[0]+1.9*s,A[1]+(u.hero?0.62*s*(kk%2?1:-1):0)];
  var k=dt/0.3,hx=A[0]+(B[0]-A[0])*k,hy=A[1]+(B[1]-A[1])*k,tx=A[0]+(B[0]-A[0])*Math.max(0,k-0.25),ty=A[1]+(B[1]-A[1])*Math.max(0,k-0.25);
  ctx.lineCap='round';ctx.strokeStyle='rgba(20,10,4,.5)';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(hx,hy);ctx.stroke();
  ctx.strokeStyle=u.i%3===0?'#9fd0ff':IMP.tr;ctx.lineWidth=2.4;ctx.stroke();ctx.fillStyle='#fff6d0';ctx.beginPath();ctx.arc(hx,hy,2.2,0,2*PI);ctx.fill();
  if(k>0.85){ctx.fillStyle='rgba(255,200,90,'+((1-k)/0.15)+')';ctx.beginPath();ctx.arc(B[0],B[1],S*0.55,0,2*PI);ctx.fill();}});}
function drawMeleeSparks(t,liv){var imps=alive(IMP,t).map(function(u){return pos(u,t);});
 liv.forEach(function(L){if(!L.info||L.info.w<0.5||L.info.w>0.62)return;var hx=L.p.x-0.11*(L.s/S),hy=L.p.y+0.02,near=imps.some(function(p){return Math.hypot(p.x-hx,p.y-hy)<0.17;});if(!near)return;
  var q=P(hx,hy),k=(L.info.w-0.5)/0.12;ctx.strokeStyle='rgba(255,210,120,'+(1-k)+')';ctx.lineWidth=1.5;for(var j=0;j<8;j++){var a=j*0.785+L.p.y*9,r1=S*(0.2+k*0.9),r2=r1+S*0.5;ctx.beginPath();ctx.moveTo(q[0]+Math.cos(a)*r1,q[1]+Math.sin(a)*r1);ctx.lineTo(q[0]+Math.cos(a)*r2,q[1]+Math.sin(a)*r2);ctx.stroke();}});}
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
function deaths(side,t){var c=0;units.forEach(function(u){if(u.side===side&&u.die!==null&&u.die<=mod(t,T))c++;});return Math.floor(t/T)*7+c;}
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
window.__orbReady=function(){return mapOK;};
})();
