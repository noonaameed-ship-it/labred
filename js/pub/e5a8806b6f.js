const ip2n=s=>{const p=String(s).trim().split('.');if(p.length!==4||p.some(x=>!/^\d{1,3}$/.test(x)||+x>255))return null;return p.reduce((a,x)=>a*256+(+x),0)},n2ip=n=>[24,16,8,0].map(s=>Math.floor(n/2**s)%256).join('.'),mask=l=>l===0?0:(2**32-2**(32-l)),bin=n=>[24,16,8,0].map(s=>(Math.floor(n/2**s)%256).toString(2).padStart(8,'0')).join('.');
const f=document.getElementById('f'),r=document.getElementById('r');
function go(){const q=document.getElementById('q').value.trim().replace(/^\//,'');let l=null;
if(/^\d{1,2}$/.test(q)&&+q<=32)l=+q;else{const n=ip2n(q);if(n!==null){const b=bin(n).replace(/\./g,'');if(/^1*0*$/.test(b))l=b.indexOf('0')<0?32:b.indexOf('0');else{r.innerHTML='<span class="bad">Esa no es una máscara válida: los unos deben ir todos juntos a la izquierda.</span>';return}}}
if(l===null){r.innerHTML='<span class="bad">Escribe una máscara (255.255.255.0) o un prefijo (24).</span>';return}
const m=mask(l);r.innerHTML='<b>/'+l+'</b> = <code>'+n2ip(m)+'</code> · wildcard <code>'+n2ip(2**32-1-m)+'</code> · '+(l>=31?(l===31?'2 direcciones (punto a punto)':'1 dirección'):(2**(32-l)-2).toLocaleString('es')+' hosts útiles')}
f.addEventListener('submit',e=>{e.preventDefault();go()});go();
