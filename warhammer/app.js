(()=>{const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -6% 0px'});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
const lb=document.getElementById('lb'),li=lb.querySelector('img');
document.addEventListener('click',ev=>{const b=ev.target.closest('.cardbtn');if(b){li.src=b.dataset.full;li.alt=b.getAttribute('aria-label').replace('Enlarge ','');lb.hidden=false;return}if(!lb.hidden&&(ev.target===lb||ev.target.closest('.lbx'))){lb.hidden=true;li.src=''}});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!lb.hidden){lb.hidden=true;li.src=''}});
const links=[...document.querySelectorAll('.nav a')],secs=links.map(a=>document.querySelector(a.getAttribute('href')));
const so=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){links.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id))}}),{rootMargin:'-45% 0px -50% 0px'});secs.forEach(s=>s&&so.observe(s));
if(location.search.includes('static'))document.querySelectorAll('.reveal').forEach(el=>el.classList.add('in'));})();
(()=>{const bf=document.querySelector('.bf');if(!bf)return;const o=new IntersectionObserver(es=>es.forEach(e=>bf.classList.toggle('paused',!e.isIntersecting)),{threshold:0});o.observe(bf);})();