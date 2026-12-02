/* Página con secciones y menú fijo que sigue el scroll */
(function(){var S=document.querySelector('[data-stage]');if(!S)return;
var P=[].slice.call(S.querySelectorAll('.ppanel')),cur=0;
function mark(i){cur=i;S.querySelectorAll('.psteps [role=tab]').forEach(function(b,k){b.setAttribute('aria-selected',k===i)})}
function go(i,focus){i=Math.max(0,Math.min(P.length-1,i));var y=P[i].getBoundingClientRect().top+scrollY-120;scrollTo({top:i?y:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 if(focus){var f=P[i].querySelector('input');if(f)setTimeout(function(){f.focus({preventScroll:true})},600)}}
S.addEventListener('click',function(e){var b=e.target.closest('[data-go],.psteps [data-p]');if(!b||!S.contains(b))return;go(b.dataset.go!=null?+b.dataset.go:+b.dataset.p,b.dataset.go!=null&&+b.dataset.go===P.length-1)});
document.querySelectorAll('a[href="#contacto"]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();go(P.length-1,true)})});
if('IntersectionObserver'in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('on');mark(P.indexOf(e.target))}})},{rootMargin:'-35% 0px -55% 0px'});P.forEach(function(p){io.observe(p)});
 var rv=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('on');rv.unobserve(e.target)}})},{threshold:.15});P.forEach(function(p){rv.observe(p)})}else P.forEach(function(p){p.classList.add('on')});
P[0].classList.add('on');
var h=location.hash.slice(1),k=P.findIndex(function(p){return p.id&&p.id===h});if(k>0)setTimeout(function(){go(k)},300);
})();
