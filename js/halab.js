/* PacketPath · Zona 16: labs de alta disponibilidad (sin consola). Casos al azar.
   #altadisp · -a (TK-16001 el gateway que no se cae) · -b (TK-16002 multicast sin inundar) · -c (TK-16003 ¿por dónde se va?)
   · -t (TK-16050 ticket mixto).
   VRRP (RFC 5798): mayor prioridad gana, empate = IP real más alta, preempt encendido por omisión, MAC 00:00:5e:00:01:XX.
   HSRP: prioridad 100, preempt apagado por omisión, MAC v1 0000.0c07.acXX, v2 0000.0c9f.fXXX.
   Multicast: MAC 01:00:5e + 23 bits bajos; IGMPv2 expira a 260 s; querier = IP más baja; snooping → puertos con join + mrouter.
   SD-WAN: entre los caminos que cumplen el SLA de la aplicación, el preferido (o el más barato); si ninguno cumple, el de menor
   pérdida y luego menor latencia, con acondicionamiento. */
const PASS=70;
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const P3=()=>window.PP3D||{get:()=>({}),open:()=>true,done:()=>{}};
const sfx=k=>{try{window.PPsfx&&window.PPsfx(k)}catch(e){}};
let SEED=Date.now()%2147483647;const rnd=n=>{SEED=(SEED*48271)%2147483647;return SEED%n};const pick=a=>a[rnd(a.length)];
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const opts=(good,bad)=>{const o=shuf([good,...bad]);return{opts:o,ans:o.indexOf(good)}};


/* ---------- gateway redundante ---------- */
const hx2=n=>n.toString(16).padStart(2,'0');
function caseElect(){const proto=pick(['VRRP','HSRP']);const g=1+rnd(40);const p1=pick([100,105,110,120,150]);let p2=pick([100,100,110,120]);if(p2===p1)p2=p1===100?110:100;const pre1=proto==='VRRP'?true:rnd(2)===0,pre2=proto==='VRRP'?true:rnd(2)===0;
 const ip1='10.20.'+g+'.2',ip2='10.20.'+g+'.3';const act0=p1>p2?'CORE1':p2>p1?'CORE2':'CORE2';
 // evento: el activo se reinicia y vuelve
 const other=act0==='CORE1'?'CORE2':'CORE1',actPre=act0==='CORE1'?pre1:pre2;const after=actPre?act0:other;
 const tbl=`<div class="mnrows"><div class="mnrow"><b>CORE1 · ${ip1}</b><span>${proto} grupo ${g} · prioridad ${p1} · preempt ${pre1?'sí':'no'}</span></div><div class="mnrow"><b>CORE2 · ${ip2}</b><span>${proto} grupo ${g} · prioridad ${p2} · preempt ${pre2?'sí':'no'}</span></div></div>`;
 const q1=opts(act0,['CORE1','CORE2','Los dos'].filter(x=>x!==act0)),q2=opts(after,['CORE1','CORE2','Ninguno'].filter(x=>x!==after));
 const mac=proto==='VRRP'?`00:00:5e:00:01:${hx2(g)}`:`0000.0c07.ac${hx2(g)}`;const norm=s=>s.toLowerCase().replace(/[^0-9a-f]/g,'');
 return{title:'¿Quién queda activo?',intro:`Gateway de la VLAN ${g}: IP virtual <code>10.20.${g}.1</code>.${proto==='HSRP'?' HSRP versión 1.':''}`,table:tbl,
  qs:[{id:'e1',type:'pick',label:'Al arrancar los dos, ¿quién es el activo?',opts:q1.opts,ans:q1.ans,why:`Gana la mayor prioridad: ${act0}. (Si empataran, ganaría la IP real más alta.)`},
   {id:'e2',type:'pick',label:`${act0} se reinicia y vuelve a los 3 minutos. ¿Quién queda activo después?`,opts:q2.opts,ans:q2.ans,why:actPre?`${act0} tiene preempt: al volver con mayor prioridad (o ganando el desempate) recupera el rol.`:`${act0} no tiene preempt (HSRP lo trae apagado): ${other} se queda como activo.`},
   {id:'e3',type:'txt',label:'MAC virtual que ven las PC',ph:proto==='VRRP'?'Ej. 00:00:5e:00:01:0a':'Ej. 0000.0c07.ac0a',chk:v=>norm(v)===norm(mac),why:`${proto==='VRRP'?'00:00:5e:00:01':'0000.0c07.ac'} + el grupo ${g} en hexadecimal (${hx2(g)}): ${mac}.`}]}}
function caseTrack(){const p1=pick([110,115,120,130]),p2=pick([100,105,110]),dec=pick([5,10,20,30]),pre2=rnd(3)>0;const np=p1-dec;const takes=np<p2&&pre2;
 const res=takes?'CORE2 toma el rol':'CORE1 sigue como activo';const q1=opts(res,['CORE2 toma el rol','CORE1 sigue como activo','Los dos quedan activos','Ninguno queda activo'].filter(x=>x!==res).slice(0,3));
 const fixes={ok:'Nada: el tracking funciona como debe',dec:`Subir el decremento a más de ${p1-p2}`,pre:'Encender preempt en CORE2'};const need=takes?'ok':np>=p2?'dec':'pre';
 const q2=opts(fixes[need],Object.keys(fixes).filter(k=>k!==need).map(k=>fixes[k]).concat(['Cambiar la IP virtual']));
 return{title:'Se cayó el uplink del activo',intro:`CORE1 es el activo (prioridad <b>${p1}</b>) con tracking de su enlace a internet: si cae, resta <b>${dec}</b>. CORE2 tiene prioridad <b>${p2}</b> y preempt <b>${pre2?'encendido':'apagado'}</b>. Se cae el uplink de CORE1.`,
  qs:[{id:'t0',type:'num',label:'Prioridad de CORE1 después de la caída',ans:np,tol:0,why:`${p1} − ${dec} = ${np}.`},
   {id:'t1',type:'pick',label:'¿Qué pasa con el gateway?',opts:q1.opts,ans:q1.ans,why:np<p2?(pre2?`${np} < ${p2} y CORE2 tiene preempt: toma el rol.`:`${np} < ${p2}, pero CORE2 no tiene preempt: no toma el rol aunque ya tenga más prioridad.`):`${np} ≥ ${p2}: CORE1 sigue arriba y el tráfico cruza a CORE2 para salir.`},
   {id:'t2',type:'pick',label:'¿Qué corriges?',opts:q2.opts,ans:q2.ans,why:need==='ok'?'Bajó lo suficiente y el otro tomó el rol.':need==='dec'?`El decremento debe dejar a CORE1 por debajo de ${p2}.`:'Sin preempt, CORE2 nunca le quita el rol a un activo vivo.'}]}}
function caseSplit(){const sc=pick(['trunk','grupo','vip','ok']);const g=10+rnd(30);
 const S={trunk:['La VLAN no está permitida en el trunk entre núcleos: no se oyen los anuncios','Agregar la VLAN al trunk entre CORE1 y CORE2',[`CORE1: Master · grupo ${g} · vip 10.${g}.0.1`,`CORE2: Master · grupo ${g} · vip 10.${g}.0.1`,`Trunk CORE1–CORE2: VLAN permitidas ${g+1}-${g+5}`]],
  grupo:['Usan distinto número de grupo: son dos grupos separados','Poner el mismo número de grupo en los dos',[`CORE1: Master · grupo ${g} · vip 10.${g}.0.1`,`CORE2: Master · grupo ${g+1} · vip 10.${g}.0.1`,`Trunk CORE1–CORE2: VLAN permitidas ${g-2}-${g+3}`]],
  vip:['Tienen distinta IP virtual: las PC solo usan una','Poner la misma IP virtual en los dos',[`CORE1: Master · grupo ${g} · vip 10.${g}.0.1`,`CORE2: Backup · grupo ${g} · vip 10.${g}.0.254 (mismatch)`,`Trunk CORE1–CORE2: VLAN permitidas ${g-2}-${g+3}`]],
  ok:['Todo bien: un master y un backup','Nada',[`CORE1: Master · grupo ${g} · vip 10.${g}.0.1`,`CORE2: Backup · grupo ${g} · vip 10.${g}.0.1`,`Trunk CORE1–CORE2: VLAN permitidas ${g-2}-${g+3}`]]};
 const qc=opts(S[sc][0],Object.keys(S).filter(k=>k!==sc).map(k=>S[k][0])),qf=opts(S[sc][1],Object.keys(S).filter(k=>k!==sc).map(k=>S[k][1]));
 return{title:'¿Master y master?',intro:`Revisión del gateway de la VLAN ${g} (VRRP):`,pre:S[sc][2].join('\n'),
  qs:[{id:'s1',type:'pick',label:'¿Qué ves?',opts:qc.opts,ans:qc.ans,why:S[sc][0]+'.'},{id:'s2',type:'pick',label:'¿Qué haces?',opts:qf.opts,ans:qf.ans,why:S[sc][1]+'.'}]}}

/* ---------- multicast ---------- */
const mmac=(b,c,d)=>`01:00:5e:${hx2(b&0x7f)}:${hx2(c)}:${hx2(d)}`;
function caseMac(){const b=rnd(256),c=rnd(256),d=1+rnd(254),ip=`239.${b}.${c}.${d}`,m=mmac(b,c,d);const norm=s=>s.toLowerCase().replace(/[^0-9a-f]/g,'');
 const twin=`239.${b^0x80}.${c}.${d}`,cands=shuf([twin,`239.${b}.${(c+1)%256}.${d}`,`238.${b}.${c}.${d}`.replace(/^238/,'239').replace(`239.${b}.`,`239.${(b+1)%256}.`),`239.${b}.${c}.${(d%254)+1}`]);
 const sc=pick([['224.0.0.5','Control del enlace: no se enruta'],['239.20.1.1','Interno de la empresa (alcance administrativo)'],['232.1.1.5','SSM: el receptor elige la fuente'],['240.1.1.1','No es multicast']]);const qs2=opts(sc[1],['Control del enlace: no se enruta','Interno de la empresa (alcance administrativo)','SSM: el receptor elige la fuente','No es multicast'].filter(x=>x!==sc[1]));
 return{title:'De la IP a la MAC',intro:`El sistema de voceo manda al grupo <code>${ip}</code>.`,
  qs:[{id:'m1',type:'txt',label:'MAC multicast de ese grupo',ph:'Ej. 01:00:5e:01:01:0a',chk:v=>norm(v)===norm(m),why:`01:00:5e + los 23 bits bajos: ${b} sin su bit alto = ${b&0x7f} (${hx2(b&0x7f)}), ${c} (${hx2(c)}), ${d} (${hx2(d)}) → ${m}.`},
   {id:'m2',type:'multi',label:'¿Cuáles de estos grupos comparten esa MAC?',opts:cands,ans:[twin],why:`Solo ${twin}: difiere en el bit alto del segundo octeto (${b} vs ${b^0x80}), que es uno de los 5 bits que se pierden.`},
   {id:'m3',type:'pick',label:`¿Qué es ${sc[0]}?`,opts:qs2.opts,ans:qs2.ans,why:'224.0.0.0/24 local · 232/8 SSM · 239/8 interno · multicast termina en 239.'}]}}
const PS=['1/1/1','1/1/2','1/1/3','1/1/4','1/1/5','1/1/6','1/1/7','1/1/8'];
function caseSnoop(){const sn=rnd(3)>0,joins=shuf(PS.slice(0,7)).slice(0,2+rnd(3)).sort(),up='1/1/8';const g=`239.10.${10+rnd(50)}.1`;const exp=sn?[...joins,up]:PS.slice();
 const qs=rnd(2)===0;const sym=qs?opts('Falta un querier: el grupo expira',['El snooping se apagó y ahora inunda la VLAN','Hace falta PIM para mantener el grupo','El grupo es de control local y no se renueva']):opts(sn?'Los puertos con join y el del querier':'Todos los puertos de la VLAN (inunda)',[sn?'Todos los puertos de la VLAN (inunda)':'Los puertos con join y el del querier','Solo los puertos con join, sin el del querier','Solo el puerto hacia el querier y el router']);
 return{title:'¿Quién recibe el video?',intro:`Switch de acceso, VLAN 30, IGMP snooping <b>${sn?'encendido':'apagado'}</b>. El querier está arriba, por el uplink <code>${up}</code>. Video al grupo <code>${g}</code>.`,
  pre:`Joins recibidos (IGMP report a ${g}):\n${joins.map(p=>'  '+p).join('\n')}`,
  qs:[{id:'n1',type:'multi',label:'¿Por qué puertos sale el video?',opts:PS,ans:exp,why:sn?`Con snooping: los puertos que pidieron (${joins.join(', ')}) más el puerto hacia el querier/router (${up}).`:'Sin snooping, el switch inunda el multicast a todos los puertos de la VLAN.'},
   qs?{id:'n2',type:'pick',label:'Ahora el querier se apaga. A los ~4 minutos las pantallas se congelan. ¿Por qué?',opts:sym.opts,ans:sym.ans,why:'Sin consultas, los equipos no vuelven a reportar y el switch borra el grupo a los 260 s (IGMPv2).'}
     :{id:'n2',type:'pick',label:'En resumen, ¿a quién le llega?',opts:sym.opts,ans:sym.ans,why:sn?'Snooping filtra por grupo.':'Sin snooping, multicast se comporta como broadcast.'}]}}
function caseMcFix(){const sc=pick(['querier','aoscx','pim','trunk']);
 const S={querier:['Se congela a los ~4 minutos y vuelve al cambiar de canal','Configurar un querier en la VLAN'],aoscx:['Un switch AOS-CX nuevo manda el video a todos sus puertos','ip igmp snooping enable en la VLAN'],pim:['Las pantallas de la VLAN 40 no reciben el video de la VLAN 30','Enrutamiento multicast (PIM) entre las VLAN'],trunk:['Piso 1 lo recibe; piso 2 (misma VLAN) no','Revisar que la VLAN esté en el trunk y el puerto mrouter']};
 const q=opts(S[sc][1],Object.keys(S).filter(k=>k!==sc).map(k=>S[k][1]));
 return{title:'Ticket de multicast',intro:`Reporte: <b>${S[sc][0]}</b>.`,qs:[{id:'f1',type:'pick',label:'¿Qué corriges?',opts:q.opts,ans:q.ans,why:S[sc][1]+'.'}]}}

/* ---------- SD-WAN ---------- */
const APPS={voz:{n:'Voz',sla:{l:1,ms:150,j:30},pref:'MPLS'},video:{n:'Videoconferencia',sla:{l:2,ms:200,j:40},pref:'Internet'},erp:{n:'ERP del corporativo',sla:{l:2,ms:250,j:100},pref:'MPLS'},resp:{n:'Respaldos',sla:null,pref:'cheap'}};
const COST={MPLS:3,Internet:1,LTE:2};
function choose(app,L){const A=APPS[app],up=L.filter(x=>!x.down);if(!A.sla){return up.slice().sort((a,b)=>COST[a.n]-COST[b.n])[0].n}
 const ok=up.filter(x=>x.l<A.sla.l&&x.ms<A.sla.ms&&x.j<A.sla.j);if(ok.find(x=>x.n===A.pref))return A.pref;if(ok.length)return ok.slice().sort((a,b)=>COST[a.n]-COST[b.n])[0].n;
 return up.slice().sort((a,b)=>a.l-b.l||a.ms-b.ms)[0].n}
function links(){const L=[{n:'MPLS',l:+(rnd(3)/10).toFixed(1),ms:25+rnd(30),j:2+rnd(6)},{n:'Internet',l:+(rnd(4)/10).toFixed(1),ms:20+rnd(40),j:3+rnd(10)},{n:'LTE',l:+(0.3+rnd(10)/10).toFixed(1),ms:60+rnd(80),j:10+rnd(25)}];
 const ev=pick(['none','mplsbrown','inetbrown','mplsdown','allbad']);
 if(ev==='mplsbrown')Object.assign(L[0],{l:+(1.5+rnd(30)/10).toFixed(1)});if(ev==='inetbrown')Object.assign(L[1],{l:+(2+rnd(30)/10).toFixed(1),ms:180+rnd(150)});if(ev==='mplsdown')L[0].down=true;
 if(ev==='allbad'){L[0].l=+(1.2+rnd(10)/10).toFixed(1);L[1].l=+(1.5+rnd(20)/10).toFixed(1);L[2].l=+(2+rnd(20)/10).toFixed(1)}return{L,ev}}
function caseSdwan(){const {L,ev}=links();const apps=shuf(Object.keys(APPS)).slice(0,3);
 const tbl=`<div class="mnrows">${L.map(x=>`<div class="mnrow"><b>${x.n}</b><span>${x.down?'Caído':`pérdida ${x.l} % · latencia ${x.ms} ms · jitter ${x.j} ms`}</span></div>`).join('')}</div>`;
 const pol=apps.map(a=>{const A=APPS[a];return`<li><b>${A.n}</b>: ${A.sla?`SLA pérdida &lt; ${A.sla.l} %, latencia &lt; ${A.sla.ms} ms, jitter &lt; ${A.sla.j} ms; prefiere ${A.pref}`:'el enlace más barato que funcione'}</li>`}).join('');
 const qs=apps.map((a,i)=>{const c=choose(a,L),A=APPS[a];const o=opts(c,['MPLS','Internet','LTE'].filter(x=>x!==c));
  const up=L.filter(x=>!x.down),ok=A.sla?up.filter(x=>x.l<A.sla.l&&x.ms<A.sla.ms&&x.j<A.sla.j).map(x=>x.n):[];
  return{id:'w'+i,type:'pick',label:`¿Por dónde va ${A.n}?`,opts:o.opts,ans:o.ans,why:A.sla?(ok.length?`Cumplen el SLA: ${ok.join(', ')}. ${ok.includes(A.pref)?`Gana la preferencia (${A.pref}).`:`La preferida (${A.pref}) ${up.some(x=>x.n===A.pref)?"no cumple":"está caída"}; de los que cumplen, el más barato: ${c}.`}`:`Ninguno cumple: va por el menos malo (menor pérdida, luego menor latencia): ${c}, con FEC o duplicado si la política lo permite.`):`Sin SLA: el más barato disponible (costo internet < LTE < MPLS): ${c}.`}});
 if(ev==='allbad'){const q=opts('Acondicionar: FEC o duplicar',['Mandar la voz por el enlace más caro','Cambiar la política a "más barato"','Apagar el LTE para que no estorbe']);qs.push({id:'wc',type:'pick',label:'Ningún enlace cumple el SLA de voz. ¿Qué ayuda?',opts:q.opts,ans:q.ans,why:'Acondicionamiento: corregir pérdidas con FEC o mandar copia por otro enlace.'})}
 return{title:'¿Por dónde se va?',intro:`Medición de los túneles de la sucursal ahora mismo:`,table:tbl+`<p><b>Políticas</b> (costo: internet el más barato, luego LTE, luego MPLS):</p><ul class="atinv">${pol}</ul>`,qs}}
function caseSdConcept(){const s=pick([['El MPLS pasa de 0.1 % a 2.5 % de pérdida sin caerse','Brownout: mover los flujos sensibles a otro camino que cumpla'],['La videoconferencia de nube viaja al corporativo para salir a internet','Salida local (breakout) en la sucursal para esa aplicación'],['Los dos internet son del mismo proveedor y van por el mismo ducto','Contratar un proveedor distinto por otra ruta física'],['Hay que instalar 40 sucursales sin técnico en sitio','Alta zero-touch desde el orquestador']]);
 const q=opts(s[1],['Brownout: mover los flujos sensibles a otro camino que cumpla','Salida local (breakout) en la sucursal para esa aplicación','Contratar un proveedor distinto por otra ruta física','Alta zero-touch desde el orquestador'].filter(x=>x!==s[1]));
 return{title:'Diseño de SD-WAN',intro:`Situación: <b>${s[0]}</b>.`,qs:[{id:'d1',type:'pick',label:'¿Qué corresponde?',opts:q.opts,ans:q.ans,why:s[1]+'.'}]}}

/* ---------- labs ---------- */
const LAB={a:{id:'ad16a',tid:'TK-16001',t:'El gateway que no se cae',story:'Revisas el gateway redundante de varias VLAN de NetCorp: quién queda activo, qué pasa al fallar y por qué dos núcleos dicen ser master.',gen:()=>shuf([caseElect(),caseTrack(),caseSplit()])},
 b:{id:'ad16b',tid:'TK-16002',t:'Multicast sin inundar',story:'Llegan las pantallas y el voceo por IP. Calcula direcciones, decide a qué puertos llega cada grupo y arregla los tickets.',gen:()=>shuf([caseMac(),caseSnoop(),caseMcFix()])},
 c:{id:'ad16c',tid:'TK-16003',t:'¿Por dónde se va?',story:'Simulador de decisión de una SD-WAN: con la medición de cada túnel y las políticas, decide por dónde va cada aplicación.',gen:()=>shuf([caseSdwan(),caseSdwan(),caseSdConcept()])},
 t:{id:'ad16t',tid:'TK-16050',t:'Ticket: alta disponibilidad',story:'Turno de guardia: gateway, multicast y SD-WAN mezclados, como llegan en la vida real.',gen:()=>shuf([pick([caseTrack,caseSplit])(),pick([caseSnoop,caseMcFix])(),caseSdwan(),pick([caseElect,caseMac,caseSdConcept])()])}};

function grade(c,ans){return c.qs.map(q=>{const a=ans[q.id];let ok=false;if(q.type==='num'){const v=parseFloat(String(a??'').replace(',','.'));ok=!isNaN(v)&&Math.abs(v-q.ans)<=q.tol}else if(q.type==='pick')ok=a!=null&&+a===q.ans;else if(q.type==='multi'){const s=new Set(a||[]);ok=q.ans.length===s.size&&q.ans.every(x=>s.has(x))}else if(q.type==='txt')ok=a!=null&&!!q.chk(String(a));return{q,ok}})}

/* ---------- interfaz ---------- */
function head(crumb,h1,p){return`<header class="band hero"><div class="in"><p class="crumb">${crumb}</p><h1>${h1}</h1>${p?`<p>${p}</p>`:''}</div></header>`}
const ORDER=['a','b','c','t'];
export function mount(view,arg){if(arg&&LAB[arg]&&view.dataset.ad===arg&&view.querySelector('.mncase'))return;view.dataset.ad='';if(arg&&LAB[arg])return lab(view,arg);index(view)}
function index(view){const P=P3(),got=P.get();view.innerHTML=head('<a href="#mapa">Mi red</a> / Zona 16','Labs de alta disponibilidad','Gateway redundante, multicast y SD-WAN con casos reales. Cada vez que entras, los casos cambian.')+
 `<div class="lecw"><div class="clgrid">${ORDER.map(k=>{const L=LAB[k],sc=got[L.id],open=P.open(L.id);return`<div class="card cli"><span class="tid">${L.tid}${open?'':' · 🔒'}</span><b>${esc(L.t)}</b><span class="small">${sc!=null?(sc>=PASS?'✓ ':'✗ ')+sc+'/100':'Sin intentar'}</span><span class="clact">${open?`<a class="btnl" href="#altadisp-${k}">Empezar</a>`:'<span class="small">Se abre en tu mapa, en orden</span>'}</span></div>`}).join('')}</div></div>`}
function lab(view,k){const P=P3(),L=LAB[k];if(!P.open(L.id)){view.innerHTML=head('<a href="#altadisp">Labs de alta disponibilidad</a>','🔒 Todavía no se abre','Este ticket se abre cuando llegas a él en tu mapa de la Zona 16.')+'<div class="lecw"><div class="card"><a class="btn" href="#mapa">Ir a mi mapa</a></div></div>';return}
 SEED=(Date.now()%2147483646)+1;const cases=L.gen();let i=0,okParts=0,allParts=0,streak=0;const res=[];view.dataset.ad=k;
 function show(){const c=cases[i],ans={};
  view.innerHTML=head(`<a href="#altadisp">Labs de alta disponibilidad</a> / ${L.tid}`,esc(L.t),i===0?L.story:'')+
  `<div class="lecw"><div class="card mncase"><div class="cprog" aria-label="Avance: caso ${i+1} de ${cases.length}">${cases.map((_,j)=>`<i class="${res[j]||(j===i?'cur':'')}"></i>`).join('')}${streak>1?`<span class="cstreak">🔥 ×${streak}</span>`:''}</div><p class="tid">Caso ${i+1} de ${cases.length} · ${esc(c.title)}</p><p>${c.intro}</p>${c.table||''}
   ${c.pre?`<pre class="code atjson">${esc(c.pre)}</pre>`:''}${c.pre2?`<pre class="code atjson">${esc(c.pre2)}</pre>`:''}
   <div class="mnqs">${c.qs.map(q=>q.type==='num'?`<label class="mnq"><b>${esc(q.label)}</b><input type="text" inputmode="decimal" data-q="${q.id}" autocomplete="off" autocorrect="off" placeholder="Ej. 3"></label>`:q.type==='txt'?`<label class="mnq"><b>${esc(q.label)}</b><input type="text" class="mono" data-q="${q.id}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" placeholder="${esc(q.ph||'')}"></label>`:q.type==='pick'?`<fieldset class="mnq"><legend><b>${esc(q.label)}</b></legend>${q.opts.map((o,j)=>`<label class="mnopt"><input type="radio" name="${q.id}" value="${j}"> ${esc(o)}</label>`).join('')}</fieldset>`:`<fieldset class="mnq"><legend><b>${esc(q.label)}</b></legend>${q.opts.map(o=>`<label class="mnopt"><input type="checkbox" name="${q.id}" value="${esc(o)}"> ${esc(o)}</label>`).join('')}</fieldset>`).join('')}</div>
   <div class="cta"><button class="btnl" id="mngo">Revisar</button></div><div id="mnres"></div></div></div>`;
  view.querySelector('#mngo').onclick=()=>{for(const q of c.qs){if(q.type==='num'||q.type==='txt')ans[q.id]=view.querySelector(`[data-q="${q.id}"]`).value;else if(q.type==='pick'){const r=view.querySelector(`input[name="${q.id}"]:checked`);ans[q.id]=r?r.value:null}else ans[q.id]=[...view.querySelectorAll(`input[name="${q.id}"]:checked`)].map(x=>x.value)}
   const G=grade(c,ans);okParts+=G.filter(g=>g.ok).length;allParts+=G.length;const all=G.every(g=>g.ok);sfx(all?'ok':'bad');res[i]=all?'ok':G.some(g=>g.ok)?'mid':'bad';streak=all?streak+1:0;{const pd=view.querySelectorAll('.cprog i')[i];if(pd)pd.className=res[i]}
   view.querySelectorAll('input').forEach(x=>x.disabled=true);view.querySelector('#mngo').remove();
   const last=i===cases.length-1;view.querySelector('#mnres').innerHTML=`<p class="cverd ${res[i]}">${all?(streak>1?`¡Perfecto! Racha de ${streak} casos 🔥`:'¡Perfecto! Todo bien en este caso.'):res[i]==='mid'?`Casi: ${G.filter(g=>g.ok).length} de ${G.length}. Lee por qué abajo.`:'Este se fue. Lee la explicación: el siguiente sale mejor.'}</p><ul class="fwtests">${G.map(g=>`<li class="${g.ok?'ok':'bad'}"><b>${g.ok?'✓':'✗'} ${esc(g.q.label)}</b><ol><li>${esc(g.q.why)}</li></ol></li>`).join('')}</ul><div class="cta"><button class="btnl" id="mnnext">${last?'Ver calificación':'Siguiente caso →'}</button></div>`;
   view.querySelector('#mnnext').onclick=()=>{if(!last){i++;show();scrollTo(0,0);return}finish()}};}
 function finish(){const sc=Math.round(100*okParts/allParts),pass=sc>=PASS;P.done(L.id,sc);sfx(pass?'win':'bad');const nx=ORDER[ORDER.indexOf(k)+1];
  view.innerHTML=head(`<a href="#altadisp">Labs de alta disponibilidad</a> / ${L.tid}`,pass?'¡Aprobado!':'Todavía no','')+`<div class="lecw"><div class="card"><div class="s3win${pass?'':' s3fail'}"><b>Calificación: ${sc}/100</b><span>${okParts} de ${allParts} respuestas correctas · mínimo ${PASS}</span>${pass&&nx?`<a class="btnl" href="#altadisp-${nx}">Siguiente: ${esc(LAB[nx].t)}</a>`:''}${pass&&!nx?'<a class="btnl" href="#examen-16">Ir a la certificación</a>':''}<a class="btn" href="#altadisp-${k}" id="mnagain">Otros casos</a><a class="btn" href="#mapa">Volver al mapa</a></div></div></div>`;
  view.querySelector('#mnagain').onclick=e=>{e.preventDefault();view.dataset.ad='';lab(view,k)};scrollTo(0,0)}
 show()}

export const __ad={LAB,caseElect,caseTrack,caseSplit,caseMac,caseSnoop,caseMcFix,caseSdwan,caseSdConcept,choose,grade};
