/* Scroll reveal and number count-up for the page sections. */
(function(){
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const els=[...document.querySelectorAll('main > h2, main > .lead:not(:first-of-type), main > .three > .card, main > .grid:not(:first-of-type) > .card, #idea + .grid > .card, #next + .grid > .card, .steps > div, main > p')];
const items=[...new Set(els)].filter(e=>!e.closest('#sim'));
items.forEach(e=>{e.classList.add('rv');const sib=[...e.parentElement.children].filter(x=>x.tagName===e.tagName);const i=sib.indexOf(e);if(i>0&&e.tagName!=='H2')e.style.transitionDelay=(i*0.12)+'s';});
function count(b){const to=+b.dataset.count,from=b.dataset.from?+b.dataset.from:0,pre=b.dataset.pre||'',suf=b.dataset.suf||'',t0=performance.now(),dur=1600;
 const fmt=n=>pre+Math.round(n).toLocaleString('en-US')+suf;
 (function f(t){const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3);b.textContent=fmt(from+(to-from)*e);if(k<1)requestAnimationFrame(f);})(t0);}
if(reduce||!('IntersectionObserver' in window)){items.forEach(e=>e.classList.add('in'));return;}
const io=new IntersectionObserver(es=>es.forEach(en=>{if(!en.isIntersecting)return;const e=en.target;e.classList.add('in');io.unobserve(e);e.querySelectorAll('[data-count]').forEach(count);}),{threshold:0.18,rootMargin:'0px 0px -40px 0px'});
items.forEach(e=>io.observe(e));
})();
