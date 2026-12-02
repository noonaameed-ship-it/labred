/* PacketPath · presentación interactiva (escuelas y empresas) */
(function(){
var root=document.querySelector('.eqd');if(!root)return;
var stage=root.querySelector('.eqd-stage'),S=[].slice.call(root.querySelectorAll('.eqd-s')),dots=root.querySelector('.eqd-dots'),num=root.querySelector('.eqd-num'),prog=root.querySelector('.eqd-prog');
var cur=-1,auto=true,timer=null,seen=false,DUR=9000;
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
S.forEach(function(s,i){var b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Ir a la diapositiva '+(i+1));b.onclick=function(){stop();go(i)};dots.appendChild(b)});
var D=[].slice.call(dots.children);
/* consola: el mismo ruteo entre VLAN en los 3 fabricantes */
var CLI={
 cisco:[['CORE(config)#','ip routing'],['CORE(config)#','interface vlan 10'],['CORE(config-if)#','ip address 192.168.10.1 255.255.255.0'],['CORE(config-if)#','no shutdown'],['','! el ruteo viene apagado: una línea lo enciende']],
 aruba:[['CORE(config)#','interface vlan 10'],['CORE(config-if-vlan)#','ip address 192.168.10.1/24'],['CORE(config-if-vlan)#','exit'],['CORE(config)#','show ip route'],['','! aquí rutea en cuanto la interfaz vlan tiene IP']],
 juniper:[['root@CORE#','set interfaces irb unit 10 family inet address 192.168.10.1/24'],['root@CORE#','set vlans v10 vlan-id 10 l3-interface irb.10'],['root@CORE#','commit'],['','commit complete'],['','# nada aplica hasta el commit']]};
var term=root.querySelector('.eqd-term'),tabs=[].slice.call(root.querySelectorAll('.eqd-tabs button')),typing=null;
function esc(t){return t.replace(/[&<>]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})}
function type(v){if(!term)return;clearTimeout(typing);tabs.forEach(function(b){b.setAttribute('aria-selected',b.dataset.v===v)});
 var L=CLI[v],i=0,j=0,out='';
 function line(l){return l[0]?'<span class="pr">'+esc(l[0])+'</span> ':''}
 function step(){if(i>=L.length){term.innerHTML=out+'<span class="cur"></span>';return}
  var l=L[i],isNote=!l[0];
  if(reduce||isNote){out+=(isNote?'<span class="cm">'+esc(l[1])+'</span>':line(l)+esc(l[1]))+'\n';i++;term.innerHTML=out+'<span class="cur"></span>';typing=setTimeout(step,reduce?0:260);return}
  j++;term.innerHTML=out+line(l)+esc(l[1].slice(0,j))+'<span class="cur"></span>';
  if(j>=l[1].length){out+=line(l)+esc(l[1])+'\n';i++;j=0;typing=setTimeout(step,320)}else typing=setTimeout(step,22)}
 step()}
tabs.forEach(function(b){b.onclick=function(){stop();type(b.dataset.v)}});
function go(i){i=(i+S.length)%S.length;if(i===cur)return;
 if(cur>=0){S[cur].classList.remove('on');S[cur].setAttribute('aria-hidden','true');S[cur].querySelectorAll('video').forEach(function(v){v.pause()})}
 cur=i;var s=S[i];s.classList.add('on');s.removeAttribute('aria-hidden');
 D.forEach(function(d,k){d.setAttribute('aria-current',k===i)});num.textContent=(i+1)+' / '+S.length;prog.style.width=((i+1)/S.length*100)+'%';
 s.querySelectorAll('video').forEach(function(v){if(!v.src&&v.dataset.src){v.src=v.dataset.src}v.currentTime=0;var p=v.play();if(p&&p.catch)p.catch(function(){})});
 s.querySelectorAll('.bar i').forEach(function(b){b.style.width='0';setTimeout(function(){b.style.width=b.dataset.w},120)});
 if(s.querySelector('.eqd-term'))type((tabs.filter(function(b){return b.getAttribute('aria-selected')==='true'})[0]||tabs[0]).dataset.v);
 // preload next slide's video
 var n=S[(i+1)%S.length];n.querySelectorAll('video').forEach(function(v){if(!v.src&&v.dataset.src){v.preload='auto';v.src=v.dataset.src}});
 sched()}
function sched(){clearTimeout(timer);if(auto&&seen&&!reduce)timer=setTimeout(function(){go(cur+1)},S[cur].dataset.t?+S[cur].dataset.t:DUR)}
function stop(){auto=false;clearTimeout(timer)}
root.querySelector('[data-a=prev]').onclick=function(){stop();go(cur-1)};
root.querySelector('[data-a=next]').onclick=function(){stop();go(cur+1)};
var fs=root.querySelector('[data-a=fs]');
if(fs){if(!stage.requestFullscreen)fs.hidden=true;else fs.onclick=function(){document.fullscreenElement?document.exitFullscreen():stage.requestFullscreen().catch(function(){})}}
stage.addEventListener('keydown',function(e){if(e.key==='ArrowRight'||e.key===' '){e.preventDefault();stop();go(cur+1)}else if(e.key==='ArrowLeft'){e.preventDefault();stop();go(cur-1)}});
var x0=null,y0=null;stage.addEventListener('touchstart',function(e){x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});
stage.addEventListener('touchend',function(e){if(x0===null)return;var dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.3){stop();go(cur+(dx<0?1:-1))}x0=null},{passive:true});
stage.addEventListener('mouseenter',function(){clearTimeout(timer)});stage.addEventListener('mouseleave',sched);
if('IntersectionObserver'in window){new IntersectionObserver(function(es){es.forEach(function(e){seen=e.isIntersecting;if(seen){sched();S[cur]&&S[cur].querySelectorAll('video').forEach(function(v){var p=v.play();if(p&&p.catch)p.catch(function(){})})}else{clearTimeout(timer);S[cur]&&S[cur].querySelectorAll('video').forEach(function(v){v.pause()})}})},{threshold:.45}).observe(stage)}else seen=true;
S.forEach(function(s){s.setAttribute('aria-hidden','true')});
/* en celular cada diapositiva mide distinto: fija el alto a la más alta para que la página no brinque */
function fit(){if(window.innerWidth>820){stage.style.minHeight='';return}var m=0;S.forEach(function(s){var on=s.classList.contains('on');if(!on){s.style.display='grid';s.style.position='absolute';s.style.visibility='hidden';s.style.left='0';s.style.right='0'}m=Math.max(m,s.offsetHeight);if(!on){s.style.display='';s.style.position='';s.style.visibility='';s.style.left='';s.style.right=''}});stage.style.minHeight=m+'px'}
var rt;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(fit,150)});
root.querySelectorAll('video').forEach(function(v){v.addEventListener('loadedmetadata',fit)});go(0);fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);
})();
