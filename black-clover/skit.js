/* Black Clover TCG play loop: a Petit-Clover-style chibi skit (16 s loop, 4 beats = the 4 loop steps).
   1 Open packs · 2 Build a deck · 3 Compete weekly · 4 Chase the next set.
   Deterministic clock; pauses off-screen; reduced motion shows one still frame. */
(function(){
  var root=document.querySelector('.skit');if(!root)return;
  var LAP=16,STATIC_T=3.3,A='assets/';
  /* ---------- characters (design x: 0-100 is the stage, -50/150 is off stage) ---------- */
  var K={
    asta:[[0,-50,0,'run',0],[1.3,34,0,'run',0],[1.3,34,0,'stand',0],[1.75,34,0,'stand',0],[1.75,34,0,'hop',0],[3.7,34,0,'hop',0],[3.7,34,0,'stand',0],[6.1,34,0,'stand',0],[6.1,34,0,'cast',0],[6.8,34,0,'cast',0],[6.8,34,0,'stand',0],[7.45,34,0,'stand',0],[7.45,34,0,'hit',0],[7.7,28,8,'hit',0],[7.95,24,0,'hit',0],[8.2,24,0,'hit',0],[8.2,24,0,'stand',0],[8.95,24,0,'stand',0],[8.95,24,0,'cast',0],[9.65,24,0,'cast',0],[9.65,24,0,'stand',0],[9.85,24,0,'stand',0],[9.85,24,0,'dodge',0],[10.1,21,7,'dodge',0],[10.4,24,0,'dodge',0],[10.4,24,0,'stand',0],[10.5,24,0,'stand',0],[10.5,24,0,'cast',0],[11.2,24,0,'cast',0],[11.2,24,0,'hop',0],[12.0,24,0,'hop',0],[12.0,24,0,'stand',0],[12.45,24,0,'stand',0],[12.45,24,0,'run',0],[15.7,150,0,'run',0],[16,150,0,'run',0]],
    yuno:[[0,150,0,'run',1],[1.1,88,0,'run',1],[1.1,88,0,'stand',1],[2.2,88,0,'stand',1],[2.2,88,0,'cast',1],[2.95,88,0,'cast',1],[2.95,88,0,'dodge',1],[3.15,92,8,'dodge',1],[3.4,92,0,'dodge',1],[3.4,92,0,'run',0],[4.2,150,0,'run',0],[12.3,150,0,'run',0],[12.3,-80,0,'run',0],[16,150,0,'run',0]],
    noelle:[[0,150,0,'run',1],[4.2,150,0,'run',1],[4.9,92,0,'run',1],[4.9,92,0,'stand',1],[4.95,92,0,'cast',1],[5.85,92,0,'cast',1],[5.85,92,0,'stand',1],[6.55,92,0,'stand',1],[6.55,92,0,'dodge',1],[6.8,92,9,'dodge',1],[7.05,92,0,'dodge',1],[7.05,92,0,'cast',1],[7.6,92,0,'cast',1],[7.6,92,0,'run',0],[8.2,150,0,'run',0],[12.3,150,0,'run',0],[12.3,-50,0,'run',0],[16,150,0,'run',0]],
    yami:[[0,150,0,'run',1],[8.0,150,0,'run',1],[8.8,76,0,'run',1],[8.8,76,0,'stand',1],[9.4,76,0,'stand',1],[9.4,76,0,'cast',1],[9.85,76,0,'cast',1],[9.85,76,0,'dodge',1],[10.1,79,7,'dodge',1],[10.45,76,0,'dodge',1],[10.45,76,0,'stand',1],[11.2,76,0,'stand',1],[11.2,76,0,'hit',1],[11.5,80,8,'hit',1],[11.8,80,0,'hit',1],[12.0,80,0,'hit',1],[12.0,80,0,'stand',1],[12.55,80,0,'stand',1],[12.55,80,0,'run',0],[14.6,150,0,'run',0],[16,150,0,'run',0]]
  };
  var chars={};[].slice.call(root.querySelectorAll('.ch')).forEach(function(el){chars[el.getAttribute('data-k')]={el:el,inner:el.querySelector('.chi'),img:{run:el.querySelector('.s-run'),cast:el.querySelector('.s-cast'),hit:el.querySelector('.s-hit'),dodge:el.querySelector('.s-dodge')},cur:null,fl:-1};});
  /* ---------- geometry ---------- */
  var W=0,H=0,kx=1,sH=1,FB=13,Hc=0;
  function size(){W=root.clientWidth;H=root.clientHeight;kx=(W/H<1.5)?0.64:1;var c=chars.asta.el;Hc=c.offsetHeight;sH=Hc/(0.4*H);FB=(H-c.offsetTop-Hc)/H*100;}
  function X(d){return 50+(d-50)*kx;}
  function mx(v){return typeof v==='function'?v():X(v);}
  function B(rel){return FB+rel*sH;}
  function lerp(a,b,u){return a+(b-a)*u;}
  function cl(u){return u<0?0:u>1?1:u;}
  function eob(u){var c=1.7;return 1+(c+1)*Math.pow(u-1,3)+c*Math.pow(u-1,2);}
  function bounce(u){var n=7.5625,d=2.75;if(u<1/d)return n*u*u;if(u<2/d){u-=1.5/d;return n*u*u+.75;}if(u<2.5/d){u-=2.25/d;return n*u*u+.9375;}u-=2.625/d;return n*u*u+.984375;}
  /* on the narrow (phone) stage the chibis are wider relative to it, so Asta and Yuno stand a little further apart */
  function adj(k,x){if(kx===1)return x;if(k==='asta'&&x>=24&&x<=34)return 24+(x-24)*0.2;if(k==='noelle'&&x>=70&&x<=150)return x+8*cl((150-x)/50)*cl((x-70)/10);if(k==='yuno'&&x>=70&&x<=150)return x+8*cl((150-x)/50)*cl((x-70)/10);return x;}
  function keyAt(ks,t,k){var i=0;while(i<ks.length-1&&ks[i+1][0]<=t)i++;var a=ks[i],b=ks[Math.min(i+1,ks.length-1)];var u=b[0]>a[0]?cl((t-a[0])/(b[0]-a[0])):0;return{x:adj(k,lerp(a[1],b[1],u)),y:lerp(a[2],b[2],u),s:a[3],fl:a[4]};}
  /* ---------- props ---------- */
  var props=[];
  function mkEl(cls,html){var e=document.createElement('div');e.className='fx '+cls;if(html)e.innerHTML=html;root.appendChild(e);return e;}
  function mkImg(cls,src){var e=document.createElement('img');e.className='fx '+cls;e.src=A+src;e.alt='';e.decoding='async';root.appendChild(e);return e;}
  function add(el,fn){props.push({el:el,fn:fn});return el;}
  function place(el,x,b,anc,sc,rot,fl,op){
    var w=el.offsetWidth,h=el.offsetHeight,cw=w*sc,chh=h*sc;
    var cx=x*W/100,yb=H-b*H/100,cy=anc==='b'?yb-chh/2:yb;
    cx=Math.min(Math.max(cx,cw/2+1),W-cw/2-1);cy=Math.min(Math.max(cy,chh/2+1),H-chh/2-1);
    el.style.opacity=op==null?1:op.toFixed(3);
    el.style.transform='translate('+(cx-w/2).toFixed(1)+'px,'+(cy-h/2).toFixed(1)+'px) rotate('+(rot||0).toFixed(1)+'deg) scale('+(fl?-sc:sc).toFixed(3)+','+sc.toFixed(3)+')';
  }
  /* pack (beat 1) */
  var pk=mkImg('pkw','prod/pack13_bb.webp'),pkTop=mkImg('pktop','prod/pack13_bb.webp'),glow=mkEl('pkglow','<i class="spk k0"></i><i class="spk k1"></i><i class="spk k2"></i><i class="spk k3"></i>');
  function heldX(){var half=0.315*Hc,pw=pk.offsetWidth;return X(adj('asta',34))+(half+pw/2+0.03*H)/W*100;}
  function pkState(t){
    if(t<0||t>=3.35)return null;
    var fx=X(52),sc=1,rot=0,x=fx,b=FB;
    if(t<0.45){var u=t/0.45;sc=Math.max(.01,eob(u));}
    else if(t<1.35){rot=Math.sin(t*5)*3;b=FB+Math.abs(Math.sin(t*3.2))*1.2*sH;}
    else if(t<1.8){var u2=(t-1.35)/0.45;x=lerp(fx,heldX(),u2);b=lerp(FB,B(6),u2)+Math.sin(u2*Math.PI)*14*sH;rot=u2*-12;}
    else if(t<2.6){var u3=(t-1.8)/0.8;x=heldX();b=B(6);sc=1+u3*0.1;rot=Math.sin(t*38)*(2+u3*9);}
    else{x=heldX();b=B(6);rot=Math.sin(t*38)*4;}
    var op=1;if(t>=2.95)op=cl(1-(t-2.95)/0.35),sc*=1-0.3*(1-op);
    return{x:x,b:b,sc:sc,rot:rot,op:op};
  }
  add(pk,function(t){var s=pkState(t);if(!s)return null;pk.classList.toggle('torn',t>=2.55);return{x:s.x,b:s.b,a:'b',sc:s.sc,rot:s.rot,op:s.op};});
  add(pkTop,function(t){if(t<2.55||t>=3.15)return null;var u=(t-2.55)/0.6,h=heldX();return{x:h+u*9,b:B(6)+pk.offsetHeight/H*100*0.9+Math.sin(u*Math.PI)*18*sH+u*10*sH,a:'b',sc:0.9,rot:u*260-10,op:cl((1-u)*2.2)};});
  add(glow,function(t){if(t<0.15||t>1.5)return null;return{x:X(52),b:FB+7*sH,a:'c',sc:1,rot:0,op:cl(Math.min((t-0.15)/0.3,(1.5-t)/0.3))*0.9};});
  /* cards */
  var CARDS=[];
  function card(src,big,tin,tout,segs,lands){var e=mkImg('cd'+(big?' big':''),src);var o={el:e,segs:segs,tin:tin,tout:tout,big:big};CARDS.push(o);add(e,function(t){return cardState(o,t);});return o;}
  function cardState(c,t){
    if(t<c.tin||t>=c.tout)return null;var ss=c.segs,i=0;while(i<ss.length-1&&ss[i+1][0]<=t)i++;var s=ss[i];
    var u=cl((t-s[0])/(s[1]-s[0])),e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
    var x=lerp(mx(s[2]),mx(s[4]),u),r=lerp(s[3],s[5],u)+s[6]*4*u*(1-u),rot=lerp(s[7],s[8],e);
    var sc=Math.min(1,0.4+(t-c.tin)/0.12*0.6),op=1,fo=c.fade||0.12;
    if(t>c.tout-fo){var f=(c.tout-t)/fo;op=f;sc*=0.6+0.4*f;}
    return{x:x,b:B(r),a:'b',sc:sc,rot:rot,op:op};
  }
  var HX=function(){return heldX();};
  /* beat 1: cards burst out of the torn pack and land on the floor; beat 2: swept into the deck box */
  var cA=card('cards/ge_asta-s.webp',1,2.6,7.05,[[2.6,3.35,HX,10,52,0,52,0,-6],[3.35,6.5,52,0,52,0,0,-6,-6],[6.5,7.05,52,0,62,15,40,-6,330]]);
  var cB=card('cards/mk_yuno-s.webp',0,2.6,7.1,[[2.6,3.2,HX,10,48,0,44,0,-14],[3.2,6.5,48,0,48,0,0,-14,-14],[6.5,7.1,48,0,62,15,52,-14,-290]]);
  var cC=card('cards/mk_noelle-s.webp',0,2.6,7.7,[[2.6,3.25,HX,10,54,0,40,0,10],[3.25,6.5,54,0,54,0,0,10,10],[6.5,7.15,54,0,74,0,46,10,190],[7.15,7.2,74,0,74,0,0,190,190],[7.2,7.7,74,0,62,15,22,190,200]]);
  var cD=card('cards/mk_yami-s.webp',0,2.65,7.75,[[2.65,3.3,HX,10,50,0,36,0,-8],[3.3,6.5,50,0,50,0,0,-8,-8],[6.5,7.1,50,0,72,0,30,-8,150],[7.1,7.25,72,0,72,0,0,150,150],[7.25,7.75,72,0,62,15,20,150,160]]);
  var cE=card('cards/gr_noelle-s.webp',0,2.65,7.8,[[2.65,3.35,HX,10,58,0,58,0,16],[3.35,6.5,58,0,58,0,0,16,16],[6.5,7.2,58,0,58,0,66,16,380],[7.2,7.3,58,0,58,0,0,20,20],[7.3,7.8,58,0,62,15,18,20,30]]);
  /* beat 2: Noelle's neat cards */
  var NH=function(){return X(adj('noelle',72));},NW=function(){return X(adj('noelle',82));};
  var NEAT=['cb_noelle','cb_yuno','cb_yami','cb_asta'];
  NEAT.forEach(function(n,i){var s=4.95+i*0.18;card('cards/'+n+'-s.webp',0,s,s+0.45,[[s,s+0.45,NH,8,62,15,24,0,0]]);});
  var LANDS=[5.4,5.58,5.76,5.94,7.0,7.05,7.7,7.75,7.8];
  /* beat 3: cards slapped onto the table */
  var cS1=card('cards/mk_asta-s.webp',0,8.95,12.1,[[8.95,9.12,48,30,46.5,10,0,-25,-6],[9.12,12.1,46.5,10,46.5,10,0,-6,-6]]);cS1.fade=.25;
  var cS2=card('cards/mk_yami-s.webp',0,9.4,12.1,[[9.4,9.57,52,30,53.5,10,0,25,6],[9.57,12.1,53.5,10,53.5,10,0,6,6]]);cS2.fade=.25;
  var cS3=card('cards/ge_asta-s.webp',1,10.45,12.1,[[10.45,10.65,46,36,50,10,0,-30,3],[10.65,12.1,50,10,50,10,0,3,3]]);cS3.fade=.25;
  /* gold shine behind the gold cards */
  var shine=mkEl('gshine','');
  add(shine,function(t){var on=(t>=3.35&&t<4.8)?cardState(cA,t):(t>=10.65&&t<12.0)?cardState(cS3,t):null;if(!on)return null;var a=t<5?cl(Math.min((t-3.35)/0.2,(4.8-t)/0.5)):cl(Math.min((t-10.65)/0.2,(12-t)/0.3));var ph=0.5+0.5*Math.sin(t*9);return{x:on.x,b:on.b+cA.el.offsetHeight/H*50,a:'c',sc:0.9+0.15*ph,rot:t*50,op:a*0.9};});
  /* deck box + progress badge */
  var box=mkImg('bx','prod/deck_asta.webp');
  var bd=mkEl('pbadge','DECK<br><span class="pips"></span>');var pips=bd.querySelector('.pips');for(var pi=0;pi<9;pi++){var pq=document.createElement('i');pips.appendChild(pq);}
  var pipEls=[].slice.call(pips.children);
  function landsAt(t){var n=0;for(var i=0;i<LANDS.length;i++)if(t>=LANDS[i])n++;return n;}
  add(box,function(t){if(t<4.15||t>=8.05)return null;var b,sc=1,op=1,u;
    if(t<4.6){u=(t-4.15)/0.45;b=B(110)*(1-bounce(u))+FB*bounce(u);}else b=FB;
    var sq=0;for(var i=0;i<LANDS.length;i++){var d=t-LANDS[i];if(d>=0&&d<0.15)sq=Math.max(sq,1-d/0.15);}
    sc=1+0.05*sq;if(t>7.8){var f=(t-7.8)/0.25;sc=1+0.25*f;op=1-f;}
    return{x:X(62),b:b,a:'b',sc:sc,rot:0,op:op};});
  add(bd,function(t){if(t<4.7||t>=7.9)return null;var n=landsAt(t);pipEls.forEach(function(p,i){p.classList.toggle('on',i<n);});var r=n>=9;bd.classList.toggle('rdy',r);if(bd.__r!==r){bd.firstChild.nodeValue=r?'READY!':'DECK';bd.__r=r;}
    var u=cl((t-4.7)/0.2);return{x:X(62),b:B(52),a:'b',sc:eob(u)||0.01,rot:0,op:t>7.6?cl((7.9-t)/0.3):1};});
  /* table / playmat */
  var tbl=mkEl('tbl','<i class="tt"></i><i class="tf"></i><i class="tl l1"></i><i class="tl l2"></i><i class="dk d1"><b>&#9827;</b></i><i class="dk d2"><b>&#9827;</b></i>');
  add(tbl,function(t){if(t<7.9||t>=12.15)return null;var sc=1,op=1;if(t<8.3)sc=Math.max(.01,eob((t-7.9)/0.4));if(t>11.8){var f=(t-11.8)/0.3;sc=1-0.35*f;op=1-f;}return{x:X(50),b:FB,a:'b',sc:sc,rot:0,op:op};});
  /* new set pack (beat 4) */
  var p2=mkEl('pack2wrap','<i class="glow"></i><img class="p2" src="'+A+'prod/pack13_gd.webp" alt="" decoding="async"><i class="spk k0"></i><i class="spk k1"></i><i class="spk k2"></i><i class="spk k3"></i>');
  add(p2,function(t){if(t<12.1||t>=13.95)return null;var x=X(50),b,op=1,sc=1;
    if(t<12.8){var u=(t-12.1)/0.7;b=lerp(112,B(60),1-Math.pow(1-u,3));}
    else if(t<13.1){b=B(60)+Math.sin((t-12.8)*Math.PI*6)*1.2;}
    else{var u3=(t-13.1)/0.85;x=lerp(X(50),X(96),u3*u3);b=B(60)+u3*8;op=cl((1-u3)*3);sc=1-0.2*u3;}
    return{x:x,b:b,a:'b',sc:sc,rot:0,op:op};});
  var zoom=root.querySelector('.skzoom');
  /* spells and bursts that already exist in the markup */
  function q(s){return root.querySelector(s);}
  var slash2=q('.slash').cloneNode(true);slash2.className='fx slash';root.appendChild(slash2);
  var FX=[
    [q('.wind'),2.35,2.95,80,50,16,16,0,.8,1.1],[q('.b1'),2.5,2.85,HX,HX,12,12,0,.4,1.15],
    [q('.water'),7.15,7.5,NW,38,16,16,1,.7,1.05],[q('.b2'),7.4,7.75,34,34,18,18,0,.4,1.25],
    [q('.slash'),9.1,9.85,30,52,20,20,0,.8,1.1],[q('.dark'),9.55,9.85,72,52,20,20,1,.8,1.1],[q('.b4'),9.85,10.3,52,52,26,26,0,.8,2.6],
    [slash2,10.7,11.2,30,72,20,20,0,.8,1.1],[q('.b3'),11.2,11.55,76,76,24,24,0,.4,1.25]
  ];
  FX.forEach(function(f){add(f[0],function(t){if(t<f[1]||t>f[2])return null;var u=(t-f[1])/(f[2]-f[1]);return{x:lerp(mx(f[3]),mx(f[4]),u),b:B(lerp(f[5],f[6],u)),a:'c',sc:lerp(f[8],f[9],u),rot:0,fl:f[7],op:Math.min(1,Math.min(u,1-u)/0.12)};});});
  /* comic sound words */
  var SF=[['GOT IT!',1.4,2.05,34,1],['WHOOSH!',2.35,2.95,78,2],['RIP!',2.5,3.0,40,3],['GOLD!',3.3,4.0,52,5],['TIDY!',5.0,5.75,function(){return X(adj('noelle',92));},2],['OOPS!',6.45,7.1,46,3],['SPLASH!',7.45,8.05,32,2],['SLAP!',9.0,9.5,42,1],['SLAM!',9.45,9.85,60,3],['CLASH!',9.9,10.5,50,4],['SLAP!',10.55,11.05,40,5],['BONK!',11.25,11.9,76,3],['NEW SET!',12.15,13.1,34,5]];
  SF.forEach(function(s){var e=mkEl('sfx x'+s[4],s[0]);add(e,function(t){if(t<s[1]||t>s[2])return null;var u=(t-s[1])/(s[2]-s[1]);return{x:mx(s[3]),b:B(60)+Math.sin(u*Math.PI)*2,a:'b',sc:Math.min(1,0.5+u*6)*1.0,rot:(s[3]%2?-5:4),op:Math.min(1,Math.min(u,1-u)/0.15)};});});
  var steps=[].slice.call(document.querySelectorAll('.sksteps li'));
  /* ---------- render ---------- */
  function render(t){
    if(!W)size();t=((t%LAP)+LAP)%LAP;
    for(var k in chars){var c=chars[k],s=keyAt(K[k],t,k),img=s.s==='stand'||s.s==='hop'?'run':s.s;
      if(c.cur!==img){for(var n in c.img)c.img[n].classList.toggle('on',n===img);c.cur=img;}
      if(c.fl!==s.fl){c.el.classList.toggle('fl',!!s.fl);c.fl=s.fl;}
      var y=s.y,rot=0,sc=1;
      if(s.s==='run'){y+=Math.abs(Math.sin(t*Math.PI*6.4))*2.2;rot=Math.sin(t*Math.PI*6.4)*3;}
      else if(s.s==='hop'){y+=Math.abs(Math.sin(t*Math.PI*4.2))*7*sH;rot=Math.sin(t*Math.PI*4.2)*5;}
      else if(s.s==='hit'){rot=Math.sin(t*22)*7;}
      else if(s.s==='dodge'){rot=Math.sin(t*16)*3;}
      else if(s.s==='cast'){sc=1+0.035*Math.sin(t*18);}
      else if(s.s==='stand'){y+=Math.abs(Math.sin(t*Math.PI*1.6))*0.6;}
      c.el.style.transform='translate('+(X(s.x)*W/100).toFixed(1)+'px,'+(-y*H/100).toFixed(1)+'px)';
      c.inner.style.transform='rotate('+rot.toFixed(2)+'deg) scale('+sc.toFixed(3)+')';}
    props.forEach(function(p){var s=p.fn(t);if(!s){p.el.style.opacity=0;return;}place(p.el,s.x,s.b,s.a,s.sc,s.rot,s.fl,s.op);});
    var z=t>12.9&&t<15.4?Math.min(1,(t-12.9)/0.3,(15.4-t)/0.4)*0.55:0;zoom.style.opacity=z.toFixed(3);
    var ci=Math.min(3,Math.floor(t/4));steps.forEach(function(li,i){if(i===ci)li.setAttribute('data-lit','');else li.removeAttribute('data-lit');});
    root.__state={t:t,chapter:ci};
  }
  var T=0,last=0,raf=0,frozen=false,reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function loop(ts){if(last)T+=Math.min(0.05,(ts-last)/1000);last=ts;render(T);raf=requestAnimationFrame(loop);}
  function start(){if(raf||reduce||frozen)return;last=0;raf=requestAnimationFrame(loop);}
  function stop(){cancelAnimationFrame(raf);raf=0;}
  window.addEventListener('resize',function(){size();if(!raf)render(T);});
  function init(){size();if(reduce){T=STATIC_T;render(T);root.classList.add('static');}
    else{render(0);if('IntersectionObserver'in window){new IntersectionObserver(function(e){e[0].isIntersecting?start():stop();},{threshold:0.05}).observe(root);}else start();}}
  if(document.readyState==='complete')init();else window.addEventListener('load',init);
  window.__skitSeek=function(t){frozen=true;stop();T=t;size();render(t);return root.__state;};
  window.__skitRun=function(){frozen=false;start();};
  window.__skitState=function(){return Object.assign({running:!!raf},root.__state);};
})();
