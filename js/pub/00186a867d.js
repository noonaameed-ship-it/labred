const f=document.getElementById('f'),r=document.getElementById('r');
function go(){const s=document.getElementById('q').value.trim();let h='';
if(/^\d{1,3}(\.\d{1,3}){3}$/.test(s)){const p=s.split('.').map(Number);if(p.some(x=>x>255)){r.innerHTML='<p class="bad">Cada octeto va de 0 a 255.</p>';return}
h='<table class="tooltab"><tr><th>Decimal</th><td><code>'+p.join('.')+'</code></td></tr><tr><th>Binario</th><td><code>'+p.map(x=>x.toString(2).padStart(8,'0')).join('.')+'</code></td></tr><tr><th>Hexadecimal</th><td><code>'+p.map(x=>x.toString(16).toUpperCase().padStart(2,'0')).join('.')+'</code></td></tr></table>'}
else{let n=null;if(/^0x[0-9a-f]+$/i.test(s))n=parseInt(s,16);else if(/^0b[01]+$/i.test(s))n=parseInt(s.slice(2),2);else if(/^[01]{5,}$/.test(s))n=parseInt(s,2);else if(/^\d+$/.test(s))n=+s;
if(n===null||!isFinite(n)||n>4294967295){r.innerHTML='<p class="bad">Escribe un número (200), binario (0b11001000 o 11001000), hexadecimal (0xC8) o una IP.</p>';return}
h='<table class="tooltab"><tr><th>Decimal</th><td><code>'+n+'</code></td></tr><tr><th>Binario</th><td><code>'+n.toString(2)+'</code></td></tr><tr><th>Hexadecimal</th><td><code>0x'+n.toString(16).toUpperCase()+'</code></td></tr></table>'}
r.innerHTML=h}
f.addEventListener('submit',e=>{e.preventDefault();go()});go();