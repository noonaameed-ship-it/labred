/* Páginas por pantallas: navegación con pestañas, flechas, puntos, teclado y deslizar (sin scroll largo) */
(function(){var S=document.querySelector('[data-stage]');if(!S)return;
var tr=S.querySelector('.ptrack'),P=[].slice.call(S.querySelectorAll('.ppanel')),cur=0,top=document.querySelector('.pubtop');
function fit(){var h=top?top.getBoundingClientRect().height:0;S.style.setProperty('--ph',h+'px')}
function go(i,focus){i=Math.max(0,Math.min(P.length-1,i));cur=i;tr.style.transform='translateX('+(-100*i)+'%)';
 P.forEach(function(p,k){var on=k===i;p.classList.toggle('on',on);p.setAttribute('aria-hidden',on?'false':'true');if(on)p.scrollTop=0;if('inert'in p)p.inert=!on});
 S.querySelectorAll('.psteps [role=tab]').forEach(function(b,k){b.setAttribute('aria-selected',k===i)});
 S.querySelectorAll('.pdots button').forEach(function(b,k){k===i?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current')});
 S.querySelector('.pnav[data-d="-1"]').disabled=i===0;S.querySelector('.pnav[data-d="1"]').disabled=i===P.length-1;
 if(focus){var f=P[i].querySelector('input');if(f)setTimeout(function(){f.focus({preventScroll:true})},450)}
 if(history.replaceState)history.replaceState(null,'',i?'#'+(P[i].id||('p'+i)):location.pathname)}
S.addEventListener('click',function(e){var b=e.target.closest('[data-go],.psteps [data-p],.pdots [data-p],.pnav');if(!b||!S.contains(b))return;
 if(b.dataset.go!=null)go(+b.dataset.go,+b.dataset.go===P.length-1);else if(b.classList.contains('pnav'))go(cur+ +b.dataset.d);else go(+b.dataset.p)});
document.addEventListener('keydown',function(e){if(e.target.closest('input,textarea,select,.eqd-stage'))return;if(e.key==='ArrowRight')go(cur+1);else if(e.key==='ArrowLeft')go(cur-1)});
var x0=null,y0=null;tr.addEventListener('touchstart',function(e){if(e.target.closest('.eqd,input,textarea,select')){x0=null;return}x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});
tr.addEventListener('touchend',function(e){if(x0==null)return;var dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.4)go(cur+(dx<0?1:-1));x0=null},{passive:true});
document.querySelectorAll('a[href="#contacto"]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();go(P.length-1,true)})});
addEventListener('resize',fit);fit();
var h=location.hash.slice(1),k=P.findIndex(function(p){return p.id&&p.id===h});go(k>0?k:0);
})();
