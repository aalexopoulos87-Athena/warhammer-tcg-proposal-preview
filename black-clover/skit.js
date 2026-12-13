/* Black Clover TCG play loop: a Petit-Clover-style chibi skit (16 s loop, 4 beats = 4 loop steps).
   Deterministic clock; pauses off-screen; reduced motion shows one still frame. */
(function(){
  var root=document.querySelector('.skit');if(!root)return;
  var LAP=16,STATIC_T=5.62;
  var K={
    asta:[[0,-12,0,'run',0],[1.6,30,0,'run',0],[1.6,30,0,'stand',0],[2.15,30,0,'stand',0],[2.15,30,0,'hit',0],[2.55,19,9,'hit',0],[2.9,15,0,'hit',0],[3.7,15,0,'hit',0],[3.7,15,0,'run',0],[4.4,42,0,'run',0],[4.4,42,0,'stand',0],[5.5,42,0,'stand',0],[5.5,42,0,'hit',0],[5.8,39,3,'hit',0],[6.0,38,0,'hit',0],[6.9,38,0,'hit',0],[6.9,38,0,'run',0],[7.5,44,0,'run',0],[7.5,44,0,'stand',0],[7.9,44,0,'stand',0],[7.9,44,0,'cast',0],[9.0,44,0,'cast',0],[9.0,44,0,'stand',0],[10.4,44,0,'stand',0],[10.4,44,0,'hit',0],[10.65,38,7,'hit',0],[10.9,36,0,'hit',0],[11.7,36,0,'hit',0],[11.7,36,0,'stand',0],[12.45,36,0,'stand',0],[12.45,36,0,'run',0],[15.3,122,0,'run',0],[16,122,0,'run',0]],
    yuno:[[0,120,0,'run',1],[1.2,80,0,'run',1],[1.2,80,0,'cast',1],[2.5,80,0,'cast',1],[2.5,80,0,'stand',1],[5.3,80,0,'stand',1],[5.3,80,0,'dodge',1],[5.55,80,10,'dodge',1],[5.85,80,0,'dodge',1],[6.4,80,0,'dodge',1],[6.4,80,0,'run',0],[7.3,122,0,'run',0],[16,122,0,'run',0]],
    noelle:[[0,-22,0,'run',0],[4.0,-22,0,'run',0],[4.9,14,0,'run',0],[4.9,14,0,'stand',0],[5.0,14,0,'stand',0],[5.0,14,0,'cast',0],[6.2,14,0,'cast',0],[6.2,14,0,'stand',0],[10.45,14,0,'stand',0],[10.45,14,0,'dodge',0],[10.68,14,15,'dodge',0],[10.95,14,0,'dodge',0],[11.6,14,0,'dodge',0],[11.6,14,0,'stand',0],[12.7,14,0,'stand',0],[12.7,14,0,'run',0],[15.6,122,0,'run',0],[16,122,0,'run',0]],
    yami:[[0,126,0,'run',1],[7.4,126,0,'run',1],[8.3,81,0,'run',1],[8.3,81,0,'stand',1],[8.7,81,0,'stand',1],[8.7,81,0,'hit',1],[8.95,84,6,'hit',1],[9.15,85,0,'hit',1],[9.85,85,0,'hit',1],[9.85,85,0,'cast',1],[10.8,85,0,'cast',1],[10.8,85,0,'stand',1],[12.6,85,0,'stand',1],[12.6,85,0,'run',0],[14.5,126,0,'run',0],[16,126,0,'run',0]]
  };
  /* fx: selector, t0, t1, x0, x1, b0, b1, anchor ('c' centre | 'b' bottom), flip, scale0, scale1 */
  var FX=[
    ['.wind',1.45,2.2,70,34,26,26,'c',0,.8,1.1],
    ['.b1',2.15,2.5,30,30,30,30,'c',0,.4,1.25],['.x1',2.1,2.9,30,30,70,72,'c',0,.8,1.05],
    ['.water',5.15,5.55,22,40,26,26,'c',0,.7,1.05],
    ['.b2',5.5,5.85,42,42,30,30,'c',0,.4,1.25],['.x2',5.5,6.4,42,42,70,72,'c',0,.8,1.05],
    ['.slash',8.1,8.7,50,74,30,30,'c',0,.8,1.15],
    ['.b3',8.7,9.05,80,80,32,32,'c',0,.4,1.25],['.x3',8.7,9.6,80,80,72,74,'c',0,.8,1.05],
    ['.dark',10.05,10.75,70,18,30,30,'c',1,.8,1.15],
    ['.b4',10.4,10.75,44,44,30,30,'c',0,.4,1.25],['.x4',10.4,11.2,44,44,70,72,'c',0,.8,1.05],
    ['.x5',11.45,12.45,76,76,70,72,'c',0,.8,1.05]
  ];
  var chars={};[].slice.call(root.querySelectorAll('.ch')).forEach(function(el){chars[el.getAttribute('data-k')]={el:el,inner:el.querySelector('.chi'),img:{run:el.querySelector('.s-run'),cast:el.querySelector('.s-cast'),hit:el.querySelector('.s-hit'),dodge:el.querySelector('.s-dodge')},cur:null,fl:-1};});
  var fx=FX.map(function(f){return{el:root.querySelector(f[0]),f:f};});
  var p1=root.querySelector('.p1'),p2=root.querySelector('.pack2wrap'),zoom=root.querySelector('.skzoom');
  var steps=[].slice.call(document.querySelectorAll('.sksteps li'));
  var W=0,H=0;function size(){W=root.clientWidth;H=root.clientHeight;}
  function lerp(a,b,u){return a+(b-a)*u;}
  function keyAt(ks,t){var i=0;while(i<ks.length-1&&ks[i+1][0]<=t)i++;var a=ks[i],b=ks[Math.min(i+1,ks.length-1)];var u=b[0]>a[0]?Math.min(1,Math.max(0,(t-a[0])/(b[0]-a[0]))):0;return{x:lerp(a[1],b[1],u),y:lerp(a[2],b[2],u),s:a[3],fl:a[4]};}
  function place(el,x,b,anchor,sc,fl,rot){var w=el.offsetWidth,h=el.offsetHeight;var px=x*W/100-w/2,py=H-b*H/100-(anchor==='b'?h:h/2);el.style.transform='translate('+px.toFixed(1)+'px,'+py.toFixed(1)+'px) scale('+(fl?-sc:sc).toFixed(3)+','+sc.toFixed(3)+')'+(rot?' rotate('+rot.toFixed(1)+'deg)':'');}
  function render(t){
    if(!W)size();t=((t%LAP)+LAP)%LAP;
    for(var k in chars){var c=chars[k],s=keyAt(K[k],t),img=s.s==='stand'?'run':s.s;
      if(c.cur!==img){for(var n in c.img)c.img[n].classList.toggle('on',n===img);c.cur=img;}
      if(c.fl!==s.fl){c.el.classList.toggle('fl',!!s.fl);c.fl=s.fl;}
      var y=s.y,rot=0,sc=1;
      if(s.s==='run'){y+=Math.abs(Math.sin(t*Math.PI*6.4))*2.2;rot=Math.sin(t*Math.PI*6.4)*3;}
      else if(s.s==='hit'){rot=Math.sin(t*22)*7;}
      else if(s.s==='cast'){sc=1+0.035*Math.sin(t*18);}
      else if(s.s==='stand'){y+=Math.abs(Math.sin(t*Math.PI*1.6))*0.6;}
      c.el.style.transform='translate('+(s.x*W/100).toFixed(1)+'px,'+(-y*H/100).toFixed(1)+'px)';
      c.inner.style.transform='rotate('+rot.toFixed(2)+'deg) scale('+sc.toFixed(3)+')';}
    fx.forEach(function(o){var f=o.f,on=t>=f[1]&&t<=f[2];if(!on){o.el.style.opacity=0;return;}var u=(t-f[1])/(f[2]-f[1]);var a=Math.min(1,Math.min(u,1-u)/0.12);o.el.style.opacity=a.toFixed(3);place(o.el,lerp(f[3],f[4],u),lerp(f[5],f[6],u),f[7],lerp(f[9],f[10],u),f[8]);});
    /* booster pack: waits on the floor, then the wind blows it away */
    if(t<2.95){var u1=Math.max(0,(t-2.2)/0.75),e1=u1*u1;p1.style.opacity=t<2.2?1:Math.max(0,1-u1*1.1).toFixed(3);place(p1,lerp(52,62,u1),lerp(13,104,e1),'b',1,0,u1*200);}else p1.style.opacity=0;
    /* new set: a glowing pack drops in, hovers, then zips away with everyone chasing it */
    if(t>=11.3&&t<13.2){var b,x=55,o=1;if(t<12.0){var u2=(t-11.3)/0.7;b=lerp(112,60,1-Math.pow(1-u2,3));}else if(t<12.4){b=60+Math.sin((t-12)*Math.PI*5)*1.2;}else{var u3=(t-12.4)/0.8;x=lerp(55,128,u3*u3);b=lerp(60,80,u3);}
      p2.style.opacity=o;place(p2,x,b,'b',1,0);}else p2.style.opacity=0;
    var z=t>12.4&&t<15?Math.min(1,(t-12.4)/0.3,(15-t)/0.4)*0.55:0;zoom.style.opacity=z.toFixed(3);
    var ci=Math.min(3,Math.floor(t/4));steps.forEach(function(li,i){if(i===ci)li.setAttribute('data-lit','');else li.removeAttribute('data-lit');});
    root.__state={t:t,chapter:ci};
  }
  var T=0,last=0,raf=0,frozen=false,reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function loop(ts){if(last)T+=Math.min(0.05,(ts-last)/1000);last=ts;render(T);raf=requestAnimationFrame(loop);}
  function start(){if(raf||reduce||frozen)return;last=0;raf=requestAnimationFrame(loop);}
  function stop(){cancelAnimationFrame(raf);raf=0;}
  window.addEventListener('resize',function(){size();if(!raf)render(T);});
  if(reduce){T=STATIC_T;render(T);root.classList.add('static');}
  else{render(0);if('IntersectionObserver'in window){new IntersectionObserver(function(e){e[0].isIntersecting?start():stop();},{threshold:0.05}).observe(root);}else start();}
  window.__skitSeek=function(t){frozen=true;stop();T=t;size();render(t);return root.__state;};
  window.__skitRun=function(){frozen=false;start();};
  window.__skitState=function(){return Object.assign({running:!!raf},root.__state);};
})();
