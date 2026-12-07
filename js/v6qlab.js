/* PacketPath · Zona 15: labs de IPv6 y QoS para voz (sin consola). Casos al azar.
   #v6voz · -a (TK-15001 direcciones y plan) · -b (TK-15002 RA, SLAAC y el primer salto) · -c (TK-15003 la voz de la sucursal)
   · -t (TK-15050 ticket mixto).
   RFC 5952 (forma canónica), RFC 4291 (EUI-64 modificado: se invierte el bit U/L y se inserta fffe; solicited-node ff02::1:ff + 24 bits),
   RFC 4861/4862 (banderas M y O, bandera A del prefijo), RFC 8106 (RDNSS), RFC 4890 (ICMPv6 en tránsito),
   G.711 20 ms = 218 B en Ethernet × 50 pps = 87.2 kbps; G.729 20 ms = 78 B → 31.2 kbps. */
const PASS=70;
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const P3=()=>window.PP3D||{get:()=>({}),open:()=>true,done:()=>{}};
const sfx=k=>{try{window.PPsfx&&window.PPsfx(k)}catch(e){}};
let SEED=Date.now()%2147483647;const rnd=n=>{SEED=(SEED*48271)%2147483647;return SEED%n};const pick=a=>a[rnd(a.length)];
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const opts=(good,bad)=>{const o=shuf([good,...bad]);return{opts:o,ans:o.indexOf(good)}};

/* ---------- IPv6 ---------- */
export function parse6(s){s=String(s).trim().toLowerCase();if(!/^[0-9a-f:]+$/.test(s)||(s.match(/::/g)||[]).length>1)return null;
 let h=s.split('::');const L=h[0]?h[0].split(':'):[],R=h.length>1&&h[1]?h[1].split(':'):[];
 if([...L,...R].some(g=>!/^[0-9a-f]{1,4}$/.test(g)))return null;const miss=8-L.length-R.length;
 if(h.length===1?miss!==0:miss<1)return null;return[...L,...Array(h.length>1?miss:0).fill('0'),...R].map(g=>parseInt(g,16))}
export function fmt6(a){let bs=-1,bl=0;for(let i=0;i<8;){if(a[i]===0){let j=i;while(j<8&&a[j]===0)j++;if(j-i>bl&&j-i>=2){bs=i;bl=j-i}i=j}else i++}
 const g=a.map(x=>x.toString(16));if(bs<0)return g.join(':');return g.slice(0,bs).join(':')+'::'+g.slice(bs+bl).join(':')}
const full6=a=>a.map(x=>x.toString(16).padStart(4,'0')).join(':');
const eq6=(x,y)=>x&&y&&x.every((v,i)=>v===y[i]);
const h4=n=>n.toString(16);

function randAddr(){const kind=pick(['g','g','ula','ll']);let a;
 if(kind==='ll')a=[0xfe80,0,0,0,rnd(65536),rnd(65536),rnd(65536),rnd(65536)];
 else{const p=kind==='g'?[0x2001,0xdb8,rnd(65536)]:[0xfd00+rnd(256),rnd(65536),rnd(65536)];a=[...p,pick([0,0,0x10,0x20,0x99]),0,0,0,0];
  const shape=pick(['tail','mid','two','one']);
  if(shape==='tail')a[7]=1+rnd(255);else if(shape==='mid'){a[4]=1+rnd(4095);a[7]=1+rnd(255)}else if(shape==='two'){a[3]=0;a[5]=1+rnd(255);a[7]=1+rnd(255)}else{a[4]=1+rnd(255);a[5]=1+rnd(255);a[7]=1+rnd(15)}}
 return{a,kind}}
const KIND={g:'Global unicast',ula:'ULA (local única)',ll:'Link-local'};
function caseCompress(){let A;do{A=randAddr()}while(fmt6(A.a)===full6(A.a));const can=fmt6(A.a);const up=rnd(2)===0;const shown=up?full6(A.a).toUpperCase():full6(A.a);
 const k=opts(KIND[A.kind],Object.values(KIND).filter(x=>x!==KIND[A.kind]).concat(['Multicast']));
 let B;do{B=randAddr()}while(!fmt6(B.a).includes('::')||!fmt6(B.a).replace('::',':').split(':').some(g=>g&&g.length<4&&g!=='0'));const bc=fmt6(B.a),bf=full6(B.a);
 const [Ls,Rs]=bc.split('::'),Lg=Ls?Ls.split(':'):[],Rg=Rs?Rs.split(':'):[],kz=8-Lg.length-Rg.length,P=g=>g.padStart(4,'0'),Z=n=>Array(n).fill('0000');
 const w1=[...Lg.map(P),...Z(kz-1),...Rg.map(P),"0000"].join(':'),w2=["0000",...Lg.map(P),...Z(kz-1),...Rg.map(P)].join(':'),w3=[...Lg.map(g=>g.padEnd(4,'0')),...Z(kz),...Rg.map(g=>g.padEnd(4,'0'))].join(':');
 const e=opts(bf,[...new Set([w1,w2,w3])].filter(x=>x!==bf));
 return{title:'La forma correcta',intro:`El inventario tiene esta dirección tal como la copió alguien de una hoja de cálculo:<pre class="code atjson">${shown}</pre>`,
  qs:[{id:'c1',type:'txt',label:'Escríbela en la forma correcta (RFC 5952).',ph:'Ej. 2001:db8::1',chk:v=>v.trim()===can,why:`${can}: minúsculas, sin ceros a la izquierda, :: en la racha más larga de ceros (la primera si empatan), nunca para un solo grupo.`},
   {id:'c2',type:'pick',label:'¿Qué tipo de dirección es?',opts:k.opts,ans:k.ans,why:A.kind==='ll'?'Empieza con fe80: link-local.':A.kind==='ula'?'Empieza con fd: ULA.':'Empieza con 2: global unicast (2001:db8::/32 es el rango de documentación).'},
   {id:'c3',type:'pick',label:`¿Cuál es la forma completa (8 grupos de 4) de ${bc}?`,opts:e.opts,ans:e.ans,why:`El :: vale por todos los grupos en cero que faltan para llegar a 8: ${bf}.`}]}}
function casePlan(){const site=[0x2001,0xdb8,0x100+rnd(0xfe00)],sp=fmt6([...site,0,0,0,0,0])+'/48';const vl=shuf([10,20,30,40,50,60,70,80,99]).slice(0,2);const v=vl[0];
 const pref=[...site,parseInt(String(v),16),0,0,0,0],gw=[...site,parseInt(String(v),16),0,0,0,1];
 const dec=[...site,v,0,0,0,0];const trap=opts(`No: el plan pone ${v} tal cual; va ${fmt6(pref)}/64`,[`Sí: ${v} en decimal es ${h4(v)} en hexadecimal, así que es lo mismo`,`Sí: el cuarto grupo puede ir en decimal o en hexadecimal`,`No: con el plan la VLAN ${v} va en el tercer grupo del prefijo`]);
 const lk=opts('/127 de un /64 reservado para enlaces',['/64, igual que las VLAN de usuarios del sitio','/126, como el /30 que se usa en IPv4','/48, uno por cada router del sitio']);
 return{title:'El plan del sitio',intro:`El sitio de Puebla recibió <code>${sp}</code>. El plan de la empresa: <b>/64 por VLAN y el cuarto grupo "dice" el número de VLAN</b> (la VLAN 30 lleva <code>:30:</code>). El gateway es <code>::1</code>.`,
  qs:[{id:'p1',type:'txt',label:`Prefijo de la VLAN ${v} (con /64)`,ph:'Ej. 2001:db8:4a:10::/64',chk:v2=>{const m=v2.trim().toLowerCase().split('/');return m[1]==='64'&&eq6(parse6(m[0]),pref)},why:`${fmt6(pref)}/64.`},
   {id:'p2',type:'txt',label:`Dirección del gateway de la VLAN ${v} (sin el /64)`,ph:'Ej. 2001:db8:4a:10::1',chk:v2=>eq6(parse6(v2.replace(/\/\d+$/,'')),gw),why:`${fmt6(gw)}.`},
   {id:'p3',type:'pick',label:`Un compañero propone ${fmt6(dec)}/64 para la VLAN ${v}. ¿Sigue el plan?`,opts:trap.opts,ans:trap.ans,why:`El plan pide que el grupo se LEA como la VLAN: ":${v}:". ${v} decimal = ${h4(v)} hex, que no se lee igual.`},
   {id:'p4',type:'pick',label:'¿Qué prefijo lleva el enlace entre el router y el CORE?',opts:lk.opts,ans:lk.ans,why:'RFC 6164: /127 en enlaces punto a punto, de un /64 reservado.'}]}}
function caseEui(){const mac=[rnd(256)&0xfc,rnd(256),rnd(256),rnd(256),rnd(256),rnd(256)];const ms=mac.map(x=>x.toString(16).padStart(2,'0')).join(':');
 const b0=mac[0]^2,iid=[(b0<<8)|mac[1],(mac[2]<<8)|0xff,0xfe00|mac[3],(mac[4]<<8)|mac[5]],ll=[0xfe80,0,0,0,...iid];
 const glob=[0x2001,0xdb8,0x4a,0x20,0,0,rnd(256),(rnd(256)<<8)|rnd(256)],sn=[0xff02,0,0,0,0,1,0xff00|(glob[6]&0xff),glob[7]];
 const w=opts('Usan identificadores aleatorios y direcciones temporales',['Usan EUI-64 con su MAC, igual que los routers','Usan la MAC tal cual en los 64 bits, sin el fffe','Usan la dirección que les asigna el servidor DHCPv6 con estado']);
 return{title:'De la MAC a la dirección',intro:`La SVI de un switch tiene la MAC <code>${ms}</code> y arma su link-local con <b>EUI-64</b>: invierte el 7.º bit del primer byte y mete <code>ff:fe</code> a la mitad.`,
  qs:[{id:'e1',type:'txt',label:'Link-local de la SVI',ph:'Ej. fe80::21a:2bff:fe3c:4d5e',chk:v=>eq6(parse6(v),ll),why:`${ms.slice(0,2)} → ${b0.toString(16).padStart(2,'0')} (bit invertido); con ff:fe a la mitad: ${fmt6(ll)}.`},
   {id:'e2',type:'txt',label:`Un equipo busca a ${fmt6(glob)}. ¿A qué solicited-node manda el NS?`,ph:'Ej. ff02::1:ff12:3456',chk:v=>eq6(parse6(v),sn),why:`ff02::1:ff + los últimos 24 bits: ${fmt6(sn)}.`},
   {id:'e3',type:'pick',label:'¿Y las laptops y celulares de la VLAN?',opts:w.opts,ans:w.ans,why:'Por privacidad usan identificadores aleatorios (RFC 7217/8981) y direcciones temporales para salir.'}]}}

/* ---------- RA, SLAAC y el primer salto ---------- */
const DEVS=[['Laptop con Windows 11',1],['Celular Android',0],['iPhone',1],['Teléfono IP',1]];
function caseRA(){const M=rnd(2),O=rnd(2),A=M?rnd(2):1,rd=rnd(2),d=pick(DEVS);const dh=d[1];
 const viaS=A===1,viaD=M===1&&dh===1;const addr=viaS&&viaD?'SLAAC y además una por DHCPv6':viaS?'Solo por SLAAC':viaD?'Solo por DHCPv6':'Ninguna global (solo link-local)';
 const dnsD=(O||M)&&dh,dns=rd&&dnsD?'Del RA (RDNSS) y de DHCPv6':rd?'Del RA (RDNSS)':dnsD?'De DHCPv6':'No obtiene DNS por IPv6';
 const qa=opts(addr,['SLAAC y además una por DHCPv6','Solo por SLAAC','Solo por DHCPv6','Ninguna global (solo link-local)'].filter(x=>x!==addr).slice(0,3)),
 qd=opts(dns,['Del RA (RDNSS) y de DHCPv6','Del RA (RDNSS)','De DHCPv6','No obtiene DNS por IPv6'].filter(x=>x!==dns).slice(0,3)),
 qg=opts('La link-local del router que mandó el RA',['La dirección global del router que mandó el RA','La ::1 del /64, la que entrega el DHCPv6','ff02::2, la dirección de todos los routers']);
 return{title:'¿Qué hace el equipo?',intro:`VLAN DATOS. El RA del gateway trae <b>M=${M}</b>, <b>O=${O}</b>, el prefijo <code>2001:db8:4a:10::/64</code> con <b>A=${A}</b> y ${rd?'<b>sí</b>':'<b>no</b>'} trae RDNSS. Hay servidor DHCPv6 por relay. Se conecta: <b>${d[0]}</b>.`,
  qs:[{id:'r1',type:'pick',label:'¿Cómo obtiene su dirección global?',opts:qa.opts,ans:qa.ans,why:`A=${A} ${A?'permite':'no permite'} SLAAC; M=${M}${M?(dh?' y el equipo usa DHCPv6 con estado':' pero Android no usa DHCPv6 con estado'):''}.`},
   {id:'r2',type:'pick',label:'¿De dónde saca el DNS por IPv6?',opts:qd.opts,ans:qd.ans,why:`RDNSS ${rd?'viene':'no viene'} en el RA; DHCPv6 ${dnsD?'sí se consulta (O o M en 1)':(dh?'no se consulta (M y O en 0)':'no se usa en Android')}.`},
   {id:'r3',type:'pick',label:'¿Cuál es su gateway IPv6?',opts:qg.opts,ans:qg.ans,why:'El gateway siempre sale del RA: la link-local del router. DHCPv6 no tiene opción de gateway.'}]}}
const PORTS=['1/1/7','1/1/12','1/1/18','1/1/23','1/1/31','1/1/40'];
function caseRogue(){const p=pick(PORTS),mac=['3c:52:82','a4:83:e7','f0:18:98'][rnd(3)]+':'+[rnd(256),rnd(256),rnd(256)].map(x=>x.toString(16).padStart(2,'0')).join(':');
 const iid=[0x3e52+rnd(200),0x82ff,0xfe00+rnd(255),rnd(65536)],ll=fmt6([0xfe80,0,0,0,...iid]);
 const others=shuf(PORTS.filter(x=>x!==p)).slice(0,2),om=others.map(()=>[rnd(256),rnd(256),rnd(256),rnd(256),rnd(256),rnd(256)].map(x=>x.toString(16).padStart(2,'0')).join(':'));
 const rows=shuf([[mac,p],[om[0],others[0]],[om[1],others[1]]]);const mx=mac.replace(/:/g,'').replace(/(.{4})(?=.)/g,'$1.');
 const qp=opts(p,PORTS.filter(x=>x!==p).slice(0,3)),qc=opts('Un equipo de usuario manda RA (compartir conexión)',['El gateway real cambió de link-local tras un reinicio','El DHCPv6 entregó un gateway equivocado a la VLAN','Un bucle de capa 2 duplicó los RA del gateway real']),
 qf=opts('RA Guard: solo el puerto del gateway puede mandar RA',['DHCPv6 Guard en todos los puertos de acceso de la VLAN','Port security con una MAC por puerto de usuario','Bajar la prioridad del RA del router a low']);
 return{title:'El gateway que nadie configuró',intro:`Usuarios de la VLAN 10 "sin internet" por IPv6. En una laptop:`,
  pre:`Puerta de enlace predeterminada . . . : fe80::1%12\n                                       ${ll}%12\n                                       10.10.10.1`,
  pre2:`ACC1# show ipv6 neighbors vlan 10\nIPv6 Address              MAC Address        Port\n${('fe80::1').padEnd(27)}00:00:5e:00:02:0a  1/1/49\n${ll.padEnd(27)}${mac}  ${p}\n\nACC1# show mac-address-table vlan 10\n${rows.map(r=>`${r[0]}  10  dynamic  ${r[1]}`).join('\n')}`,
  qs:[{id:'g1',type:'pick',label:'¿En qué puerto está el equipo que manda el RA falso?',opts:qp.opts,ans:qp.ans,why:`La link-local ${ll} es de la MAC ${mac} (${mx}), aprendida en ${p}.`},
   {id:'g2',type:'pick',label:'¿Qué pasó?',opts:qc.opts,ans:qc.ans,why:'Un segundo gateway fe80:: que nadie configuró es un RA de otro equipo: los usuarios mandan tráfico a una laptop.'},
   {id:'g3',type:'pick',label:'¿Cómo evitas que vuelva a pasar?',opts:qf.opts,ans:qf.ans,why:'RA Guard (RFC 6105) descarta RA en puertos que no son de router.'}]}}
const ICMP=[['1 Destination Unreachable',1],['2 Packet Too Big',1],['3 Time Exceeded',1],['4 Parameter Problem',1],['137 Redirect',0],['138 Router Renumbering',0],['139 Node Information Query',0]];
function caseIcmp(){const set=shuf(ICMP).slice(0,6);if(!set.some(x=>x[0].startsWith('2 ')))set[0]=ICMP[1];const ok=set.filter(x=>x[1]).map(x=>x[0]);
 const q2=opts('Lo que manda paquetes grandes se cuelga',['Nada: el router de en medio fragmenta el paquete','Se pierden los vecinos de la VLAN (NS y NA)','Los equipos pierden el gateway IPv6 del RA']);
 return{title:'La regla de ICMPv6 del firewall',intro:'Revisas la política IPv6 del firewall perimetral. Alguien propone "bloquear todo ICMPv6 que venga de internet". Marca los tipos que <b>no deben bloquearse en tránsito</b> (RFC 4890).',
  qs:[{id:'i1',type:'multi',label:'Tipos que deben dejarse pasar',opts:set.map(x=>x[0]),ans:ok,why:`Se dejan: ${ok.join(', ')}. Redirect, Router Renumbering y Node Information no deben cruzar el perímetro.`},
   {id:'i2',type:'pick',label:'Si se bloquea Packet Too Big…',opts:q2.opts,ans:q2.ans,why:'En IPv6 solo el origen fragmenta: sin Packet Too Big, el origen nunca se entera de que debe achicar.'}]}}

/* ---------- QoS para voz ---------- */
const COD={'G.711':218,'G.729':78};
function caseBw(){const c=pick(Object.keys(COD)),n=pick([8,12,15,20,24,30]),per=COD[c]*50*8/1000,tot=+(per*n).toFixed(1),qk=pick([1000,1500,2000]);const fit=Math.floor(qk/per);
 const q3=opts(tot<=qk?'Sí, alcanza':'No: hay más llamadas que lugar en la cola',[tot<=qk?'No: hay más llamadas que lugar en la cola':'Sí, alcanza']);
 return{title:'¿Cuánta cola de voz?',intro:`La sucursal tiene hasta <b>${n} llamadas simultáneas</b> por la WAN con <b>${c}</b> a 20 ms, sobre Ethernet sin etiqueta (18 bytes de cabecera + FCS). Audio: ${c==='G.711'?'160':'20'} bytes; IP/UDP/RTP: 40 bytes; 50 paquetes por segundo.`,
  qs:[{id:'b1',type:'num',label:'kbps de UNA llamada en un sentido',ans:per,tol:0.5,why:`(${c==='G.711'?160:20} + 40 + 18) × 50 × 8 = ${per} kbps.`},
   {id:'b2',type:'num',label:`kbps para las ${n} llamadas`,ans:tot,tol:tot*0.02,why:`${per} × ${n} = ${tot} kbps.`},
   {id:'b3',type:'pick',label:`La cola de prioridad tiene ${qk} kbps. ¿Alcanza?`,opts:q3.opts,ans:q3.ans,why:`Caben ${fit} llamadas de ${per} kbps en ${qk} kbps; se necesitan ${n}.`}]}}
const HOPS={aruba:['Switch de acceso AOS-CX','qos trust dscp en el puerto del teléfono'],cisco:['Switch de distribución Catalyst 9300','quitar el service-policy de entrada que reescribe con set dscp default'],junos:['Firewall SRX (salida a la WAN, aquí se llena)','aplicar el clasificador DSCP en la interfaz de entrada del SRX']};
function caseHops(){const bad=pick(['aruba','cisco','junos']);const path=['Teléfono IP','Switch de acceso AOS-CX','Switch de distribución Catalyst 9300','Firewall SRX (salida a la WAN, aquí se llena)'];
 const idx={aruba:1,cisco:2,junos:3}[bad];
 const row=i=>i===0?'Sale con DSCP 46':i<idx?'Sale con DSCP 46':bad==='junos'?'Llega con DSCP 46, pero el contador de la cola expedited-forwarding está en 0: todo sale por best-effort':'Sale con DSCP 0';
 const tbl=path.map((h,i)=>`<div class="mnrow"><b>${i+1}. ${h}</b><span>${row(i)}</span></div>`).join('');
 const qh=opts(HOPS[bad][0],Object.values(HOPS).map(x=>x[0]).filter(x=>x!==HOPS[bad][0]).concat(['Teléfono IP']));
 const qf=opts(HOPS[bad][1],Object.values(HOPS).map(x=>x[1]).filter(x=>x!==HOPS[bad][1]).concat(['subir la cola de prioridad de la WAN al 100 %']));
 return{title:'¿Dónde se pierde la voz?',intro:'Llamadas entrecortadas en hora pico. Se revisó una llamada en la salida de cada equipo del camino:',table:`<div class="mnrows">${tbl}</div>`,
  qs:[{id:'h1',type:'pick',label:'¿En qué equipo deja de tratarse como voz?',opts:qh.opts,ans:qh.ans,why:bad==='aruba'?'AOS-CX por omisión no confía: sin qos trust dscp el tráfico se trata y sale como DSCP 0.':bad==='cisco'?'El Catalyst confía por omisión; si sale en 0 es porque una política lo reescribe.':'En Junos la marca sigue en el paquete, pero sin clasificador en la interfaz de entrada el tráfico no entra a la clase de voz.'},
   {id:'h2',type:'pick',label:'¿Qué corriges?',opts:qf.opts,ans:qf.ans,why:'Se arregla donde se pierde, no en el último salto.'}]}}
function caseCnt(){const sc=pick(['ok','zero','small','shape']);const pk=4000+rnd(9000),dd=300+rnd(4000),vd=sc==='small'?40+rnd(400):0,vp=sc==='zero'?0:pk;
 const out=`Router-WAN# show policy-map interface GigabitEthernet0/0/0\n Service-policy output: SALIDA-WAN\n  Class-map: VOZ (match-any)\n    ${vp} packets\n    Match: dscp ef (46)\n    Priority: 2000 kbps\n    (total drops) ${vd}\n  Class-map: class-default (match-any)\n    ${180000+rnd(90000)} packets\n    (total drops) ${sc==='shape'?0:dd}`;
 const D={ok:['Normal: el enlace se llena y la voz pasa sin descartes','Nada: dejarlo así y vigilar'],zero:['La voz no llega marcada como EF a este router','Revisar la confianza o la reescritura en los saltos anteriores'],small:['La cola de voz es más chica que las llamadas (o entra otro tráfico)','Recalcular la cola por llamadas y revisar qué cae en VOZ'],shape:['La congestión está en el proveedor: el router manda a 1 Gbps','Shaping al ancho contratado con la política de voz como hija']};
 const qd=opts(D[sc][0],Object.keys(D).filter(k=>k!==sc).map(k=>D[k][0])),qa=opts(D[sc][1],Object.keys(D).filter(k=>k!==sc).map(k=>D[k][1]));
 return{title:'Los contadores del router',intro:`Hora pico en la sucursal. Puerto de 1 Gbps al proveedor, contrato de 50 Mbps.${sc==='shape'?' Los usuarios dicen que las llamadas se cortan.':sc==='ok'?' Nadie se ha quejado de las llamadas.':' Hay quejas de llamadas entrecortadas.'}`,pre:out,
  qs:[{id:'k1',type:'pick',label:'¿Qué dicen los contadores?',opts:qd.opts,ans:qd.ans,why:sc==='ok'?'Descartes en class-default y cero en VOZ: así debe verse.':sc==='zero'?'VOZ en 0 paquetes con llamadas activas: la marca no llega.':sc==='small'?'Descartes en la cola de prioridad: no alcanza.':'Ni un descarte en el router y aun así se corta: el router no ve la congestión, ocurre en el proveedor.'},
   {id:'k2',type:'pick',label:'¿Qué haces?',opts:qa.opts,ans:qa.ans,why:D[sc][1]+'.'}]}}
function caseTicket(){const sc=pick(['trust','shape','queue','far']);
 const M={trust:['38 ms','2.1 %','180 ms','100 % a las 17 h','0 en el router WAN'],shape:['41 ms','3.0 %','170 ms','100 % a las 17 h','46 en todo el camino; el router WAN no descarta'],queue:['22 ms','4.5 %','160 ms','100 % a las 17 h','46 en todo el camino; descartes en la cola VOZ'],far:['6 ms','0 %','245 ms','35 %','46 en todo el camino; la llamada pasa por el VPN del corporativo en otra ciudad']};
 const C={trust:['La marca EF se pierde antes del router','Configurar confianza DSCP en el acceso (puertos de teléfono)'],shape:['La congestión ocurre en el proveedor','Shaping al ancho contratado con la voz como hija'],queue:['La cola de prioridad es chica para las llamadas','Recalcular la cola de voz por número de llamadas'],far:['El retardo del camino pasa de 150 ms, no hay congestión','Cambiar la ruta de la llamada para que no dé la vuelta por el VPN']};
 const m=M[sc],qc=opts(C[sc][0],Object.keys(C).filter(k=>k!==sc).map(k=>C[k][0])),qf=opts(C[sc][1],Object.keys(C).filter(k=>k!==sc).map(k=>C[k][1]));
 return{title:'Ticket: "las llamadas se oyen mal"',intro:'Mediciones del sistema de telefonía durante las quejas:',table:`<div class="mnrows"><div class="mnrow"><b>Jitter</b><span>${m[0]}</span></div><div class="mnrow"><b>Pérdida</b><span>${m[1]}</span></div><div class="mnrow"><b>Retardo en un sentido</b><span>${m[2]}</span></div><div class="mnrow"><b>Uso del enlace WAN</b><span>${m[3]}</span></div><div class="mnrow"><b>DSCP observado</b><span>${m[4]}</span></div></div>`,
  qs:[{id:'t1',type:'pick',label:'¿Causa raíz?',opts:qc.opts,ans:qc.ans,why:{trust:'El enlace se llena y la voz llega con DSCP 0: compite con los datos.',shape:'Marca bien, el router no descarta, pero se pierde: la fila está en el proveedor.',queue:'Marca bien y hay descartes justo en la cola de voz.',far:'Sin jitter ni pérdida, pero 245 ms en un sentido: la gente se interrumpe. Es el camino, no la QoS.'}[sc]},
   {id:'t2',type:'pick',label:'¿Qué propones?',opts:qf.opts,ans:qf.ans,why:C[sc][1]+'.'}]}}

/* ---------- labs ---------- */
const LAB={a:{id:'vq15a',tid:'TK-15001',t:'Direcciones y plan IPv6',story:'El equipo está documentando IPv6 en la fuente de verdad. Escribe las direcciones como se deben y arma el plan de Puebla.',gen:()=>shuf([caseCompress(),casePlan(),caseEui()])},
 b:{id:'vq15b',tid:'TK-15002',t:'RA, SLAAC y el primer salto',story:'Casos reales de VLAN con IPv6: qué hace cada equipo con el RA, un gateway que nadie configuró y la regla de ICMPv6 del firewall.',gen:()=>[caseRA(),caseRA(),shuf([caseRogue,caseIcmp])[0](),]},
 c:{id:'vq15c',tid:'TK-15003',t:'La voz de la sucursal',story:'La sucursal de Guadalajara abre con telefonía IP. Calcula la cola, encuentra dónde se pierde la marca y lee los contadores.',gen:()=>shuf([caseBw(),caseHops(),caseCnt()])},
 t:{id:'vq15t',tid:'TK-15050',t:'Ticket: dual stack y voz',story:'Turno de guardia. Cuatro tickets de la semana: diagnostica y propone la corrección.',gen:()=>shuf([caseTicket(),caseTicket(),caseRogue(),pick([caseCnt,caseRA,casePlan])()])}};

function grade(c,ans){return c.qs.map(q=>{const a=ans[q.id];let ok=false;if(q.type==='num'){const v=parseFloat(String(a??'').replace(',','.'));ok=!isNaN(v)&&Math.abs(v-q.ans)<=q.tol}else if(q.type==='pick')ok=a!=null&&+a===q.ans;else if(q.type==='multi'){const s=new Set(a||[]);ok=q.ans.length===s.size&&q.ans.every(x=>s.has(x))}else if(q.type==='txt')ok=a!=null&&!!q.chk(String(a));return{q,ok}})}

/* ---------- interfaz ---------- */
function head(crumb,h1,p){return`<header class="band hero"><div class="in"><p class="crumb">${crumb}</p><h1>${h1}</h1>${p?`<p>${p}</p>`:''}</div></header>`}
const ORDER=['a','b','c','t'];
export function mount(view,arg){if(arg&&LAB[arg]&&view.dataset.vq===arg&&view.querySelector('.mncase'))return;view.dataset.vq='';if(arg&&LAB[arg])return lab(view,arg);index(view)}
function index(view){const P=P3(),got=P.get();view.innerHTML=head('<a href="#mapa">Mi red</a> / Zona 15','Labs de IPv6 y voz','Direcciones, anuncios del router, primer salto y QoS de voz, con casos reales. Cada vez que entras, los casos cambian.')+
 `<div class="lecw"><div class="clgrid">${ORDER.map(k=>{const L=LAB[k],sc=got[L.id],open=P.open(L.id);return`<div class="card cli"><span class="tid">${L.tid}${open?'':' · 🔒'}</span><b>${esc(L.t)}</b><span class="small">${sc!=null?(sc>=PASS?'✓ ':'✗ ')+sc+'/100':'Sin intentar'}</span><span class="clact">${open?`<a class="btnl" href="#v6voz-${k}">Empezar</a>`:'<span class="small">Se abre en tu mapa, en orden</span>'}</span></div>`}).join('')}</div></div>`}
function lab(view,k){const P=P3(),L=LAB[k];if(!P.open(L.id)){view.innerHTML=head('<a href="#v6voz">Labs de IPv6 y voz</a>','🔒 Todavía no se abre','Este ticket se abre cuando llegas a él en tu mapa de la Zona 15.')+'<div class="lecw"><div class="card"><a class="btn" href="#mapa">Ir a mi mapa</a></div></div>';return}
 SEED=(Date.now()%2147483646)+1;const cases=L.gen();let i=0,okParts=0,allParts=0,streak=0;const res=[];view.dataset.vq=k;
 function show(){const c=cases[i],ans={};
  view.innerHTML=head(`<a href="#v6voz">Labs de IPv6 y voz</a> / ${L.tid}`,esc(L.t),i===0?L.story:'')+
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
  view.innerHTML=head(`<a href="#v6voz">Labs de IPv6 y voz</a> / ${L.tid}`,pass?'¡Aprobado!':'Todavía no','')+`<div class="lecw"><div class="card"><div class="s3win${pass?'':' s3fail'}"><b>Calificación: ${sc}/100</b><span>${okParts} de ${allParts} respuestas correctas · mínimo ${PASS}</span>${pass&&nx?`<a class="btnl" href="#v6voz-${nx}">Siguiente: ${esc(LAB[nx].t)}</a>`:''}${pass&&!nx?'<a class="btnl" href="#examen-15">Ir a la certificación</a>':''}<a class="btn" href="#v6voz-${k}" id="mnagain">Otros casos</a><a class="btn" href="#mapa">Volver al mapa</a></div></div></div>`;
  view.querySelector('#mnagain').onclick=e=>{e.preventDefault();view.dataset.vq='';lab(view,k)};scrollTo(0,0)}
 show()}

export const __vq={LAB,parse6,fmt6,full6,caseCompress,casePlan,caseEui,caseRA,caseRogue,caseIcmp,caseBw,caseHops,caseCnt,caseTicket,grade};
