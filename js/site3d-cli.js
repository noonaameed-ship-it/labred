/* PacketPath · consola del Sitio 3D: mini-simulador de Cisco IOS, Aruba AOS-CX y Juniper Junos sobre un modelo neutro. */
export const VN={cisco:'Cisco IOS',aruba:'Aruba AOS-CX',juniper:'Juniper Junos',exos:'Extreme EXOS',voss:'Extreme VOSS'};
export function pn(v,g){let m=/^(Gi|Te)0\/(\d+)$/.exec(g);if(XOS(v)){if(m)return(v==='voss'?'1/':'')+(m[1]==='Gi'?+m[2]:24+ +m[2]);if(m=/^Po(\d+)$/.exec(g))return v==='voss'?'mlt '+m[1]:m[1];if(m=/^Vl(\d+)$/.exec(g))return(v==='voss'?'Vlan':'vlan ')+m[1];return g}if(m){const n=+m[2];if(m[1]==='Gi')return v==='cisco'?'Gi0/'+n:v==='aruba'?'1/1/'+n:'ge-0/0/'+(n-1);return v==='cisco'?'Te0/'+n:v==='aruba'?'1/1/'+(24+n):'xe-0/1/'+(n-1)}
 if(m=/^Po(\d+)$/.exec(g))return v==='cisco'?'Port-channel'+m[1]:v==='aruba'?'lag'+m[1]:'ae'+m[1];if(m=/^Vl(\d+)$/.exec(g))return v==='juniper'?'irb.'+m[1]:(v==='cisco'?'Vlan':'vlan')+m[1];return g}
function pif(v,s){s=s.toLowerCase().replace(/\s+/g,'');let m;if(XOS(v)){m=v==='voss'?/^1\/(\d+)$/.exec(s):/^(\d+)$/.exec(s);if(!m)return null;const n=+m[1];return n>=1&&n<=24?'Gi0/'+n:n>=25&&n<=28?'Te0/'+(n-24):null}
 if(v==='cisco'){if(m=/^g[a-z]*0\/(\d+)$/.exec(s))return +m[1]>=1&&+m[1]<=24?'Gi0/'+(+m[1]):null;if(m=/^t[a-z]*0\/(\d+)$/.exec(s))return +m[1]>=1&&+m[1]<=4?'Te0/'+(+m[1]):null;if(m=/^po[a-z-]*(\d+)$/.exec(s))return'Po'+(+m[1]);if(m=/^vl[a-z]*(\d+)$/.exec(s))return'Vl'+(+m[1]);return null}
 if(v==='aruba'){if(m=/^1\/1\/(\d+)$/.exec(s)){const n=+m[1];return n>=1&&n<=24?'Gi0/'+n:n>=25&&n<=28?'Te0/'+(n-24):null}if(m=/^lag(\d+)$/.exec(s))return'Po'+(+m[1]);if(m=/^vlan(\d+)$/.exec(s))return'Vl'+(+m[1]);return null}
 if(m=/^ge-0\/0\/(\d+)$/.exec(s))return +m[1]<=23?'Gi0/'+(+m[1]+1):null;if(m=/^xe-0\/1\/(\d+)$/.exec(s))return +m[1]<=3?'Te0/'+(+m[1]+1):null;if(m=/^ae(\d+)$/.exec(s))return'Po'+(+m[1]);return null}
const ALLG=[...Array(24)].map((_,i)=>'Gi0/'+(i+1)).concat([1,2,3,4].map(n=>'Te0/'+n));
const clone=o=>JSON.parse(JSON.stringify(o));
const CORE_F=['host','vlans','ifs','lags','svi','gw','stp','aecount','l3','jx','vcpre','vcm','z7','z8','z9','z10'];
export function mkDev(name,v){const d={name,v,host:v==='cisco'?'Switch':v==='exos'?'X440G2-24t':v==='voss'?'VSP4900':'switch',vlans:{1:'default'},ifs:{},lags:{},svi:{},gw:null,stp:{mode:v==='cisco'?'pvst':v==='aruba'?'off':v==='voss'?'mstp':'rstp',prio:{},on:v==='exos'?true:undefined},aecount:0,l3:{},jx:{},vcpre:false,vcm:{},vsf:{mem:{},sec:null,split:null,num:1,renum:false},vsx:{isl:null,role:null,kp:null,ks:null},swp:{},svl:{dom:null,links:{},dad:{},rel:false},vcp:{},pend:null,saved:true,mode:v==='cisco'?'exec':v==='aruba'?'priv':v==='exos'?'x':v==='voss'?'user':'op',ctx:null,cand:null,ran:{},hist:[]};return d}
export function IF(d,g){return d.ifs[g]||(d.ifs[g]={mode:null,access:1,allowed:null,native:1,desc:'',up:d.v!=='aruba',lag:null,lagMode:null,fam:false})}
export const RI=(d,g)=>d.ifs[g]||{mode:null,access:1,allowed:null,native:1,desc:'',up:d.v!=='aruba',lag:null,lagMode:null};
export function LG(d,n){return d.lags[n]||(d.lags[n]={mode:null,access:1,allowed:null,native:1,up:d.v!=='aruba',lacp:null,desc:''})}
const T=d=>d.v==='juniper'&&d.cand?d.cand:d;
const vlist=a=>{a=[...new Set(a)].sort((x,y)=>x-y);const r=[];for(let i=0;i<a.length;i++){let j=i;while(j+1<a.length&&a[j+1]===a[j]+1)j++;r.push(j>i+1?a[i]+'-'+a[j]:j===i+1?a[i]+','+a[j]:''+a[i]);i=j}return r.join(',')};
const plist=s=>{const r=[];for(const p of String(s).split(',')){const m=/^(\d+)(?:-(\d+))?$/.exec(p.trim());if(!m)return null;const a=+m[1],b=m[2]?+m[2]:a;if(a<1||b>4094||b<a)return null;for(let i=a;i<=b;i++)r.push(i)}return r};
// ---------- estado efectivo ----------
export function prioOf(d,vid){const p=d.stp.prio;return p[vid]!=null?p[vid]:p.all!=null?p.all:32768}
export function lagOf(d,g){const i=d.ifs[g];return i&&i.lag!=null?i.lag:null}
export function eff(d,g){const i=RI(d,g);const L=i.lag!=null&&d.lags[i.lag];if(L&&lagExists(d,i.lag))return{...L,up:L.up&&i.up,lagged:true};return i}
export function lagExists(d,n){return d.v!=='juniper'||d.aecount>n}
export function lagMode(d,g){const i=d.ifs[g];if(!i||i.lag==null)return null;if(d.v==='cisco')return i.lagMode||'on';const L=d.lags[i.lag];return L&&L.lacp||'on'}
function upOf(d,g,env){const i=RI(d,g);return i.up&&env.cabled(d.name,g)}
// ---------- utilidades de parseo ----------
const toks=l=>{const r=[];l.replace(/"([^"]*)"|(\S+)/g,(_,q,w)=>{r.push(q!=null?q:w)});return r};
function mt(tk,pat){const P=pat.split(' '),a=[];for(let i=0;i<P.length;i++){const p=P[i],t=tk[i];if(p==='**'){a.push(tk.slice(i).join(' '));return tk.length>i?a:null}if(t==null)return null;if(p==='*'){a.push(t);continue}const o=p.split('|');const w=o.find(x=>x.startsWith(t.toLowerCase()));if(!w)return null;a.push(w)}return tk.length===P.length?a:null}
const E=t=>({t,c:'err'}),U=t=>({t,c:'tut'});
const ipok=s=>/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.test(s)&&s.split('.').every(x=>+x<=255);
const m2l=m=>{if(!ipok(m))return null;const b=m.split('.').map(x=>(+x).toString(2).padStart(8,'0')).join('');return /^1*0*$/.test(b)?b.indexOf('0')<0?32:b.indexOf('0'):null};
const l2m=l=>[0,1,2,3].map(i=>{const b=Math.max(0,Math.min(8,l-i*8));return 256-Math.pow(2,8-b)}).join('.');
export function prompt(d){const h=d.host;if(d.v==='exos')return(d.saved?'':'* ')+(d.xstk&&d.xstk.en&&d.xstk.slot===1?'Slot-1 '+h:d.xstk&&d.xstk.en&&d.xstk.slot===2?'Slot-2 '+h:h)+'.'+(d.hist.length+1)+' #';if(d.v==='voss')return h+':1'+{user:'>',priv:'#',conf:'(config)#',ospf:'(config-ospf)#',isis:'(config-isis)#',if:d.ctx&&/^Vl/.test(d.ctx[0])?'(config-if)#':d.ctx&&/^Po/.test(d.ctx[0])?'(config-mlt)#':'(config-if)#'}[d.mode];if(d.v==='juniper')return'admin@'+h+(d.mode==='cfg'?'#':'>');
 if(d.v==='cisco')return h+{line:'(config-line)#',rad:'(config-radius-server)#',rtr:'(config-router)#',exec:'>',priv:'#',conf:'(config)#',if:'(config-if)#',range:'(config-if-range)#',vlan:'(config-vlan)#',svl:'(config-stackwise-virtual)#'}[d.mode];
 return h+{d1x:'(config-dot1x-auth)#',d1xif:'(config-if-dot1x-auth)#',psec:'(config-if-port-security)#',ospf:'(config-ospf-1)#',vsfm:'(vsf-member-'+d.ctx+')#',vsx:'(config-vsx)#',priv:'#',conf:'(config)#',if:d.ctx&&/^Po/.test(d.ctx[0])?'(config-lag-if)#':d.ctx&&/^Vl/.test(d.ctx[0])?'(config-if-vlan)#':'(config-if)#',vlan:'(config-vlan-'+(d.ctx||'')+')#'}[d.mode]}
export function banner(d){if(d.v==='exos')return['','ExtremeXOS','Copyright (C) 1996-2026 Extreme Networks. All rights reserved.','','login: admin','password:',U('[tutor] EXOS no tiene modos: escribe los comandos directo (create, configure, enable, show). Al final: save configuration. Escribe ? para ver la lista.')];if(d.v==='voss')return['','* Extreme Networks Fabric Engine (VOSS) 9.4 *','','Login: rwa','Password:',U('[tutor] Entras en modo usuario (>). Escribe enable y luego configure terminal. Escribe ? para ver la lista.')];if(d.v==='cisco')return['','Press RETURN to get started.','',U('[tutor] Consola por cable de consola: 9600 baudios, 8N1. Escribe ? para ver los comandos.')];
 if(d.v==='aruba')return['','(C) Copyright 2017-2026 Hewlett Packard Enterprise Development LP','','We\'d like to keep you up to date about:','  * Software feature updates','','switch login: admin','Password:',U('[tutor] En el laboratorio el usuario admin no tiene contraseña. Escribe ? para ver los comandos.')];
 return['','--- JUNOS 23.4R2 Kernel 64-bit','',U('[tutor] Ya estás en la CLI de Junos (modo operativo, >). Escribe ? para ver los comandos.')]}
/* ===== Extreme EXOS y VOSS (misma lógica neutra) =====
   EXOS: sin modos; VLAN por nombre (create vlan N tag X), puertos con configure vlan … add ports … [tagged|untagged], enable/disable ports,
   LAG con enable sharing M grouping L lacp (las VLAN van en el maestro), STP en s0, IP en la VLAN y enable ipforwarding.
   VOSS: modos como IOS; vlan create N name X type port-mstprstp 0, vlan members add, encapsulation dot1q + default-vlan-id +
   untag-port-default-vlan enable, MLT con LACP por clave, interface vlan, ip route … weight 1. */
const XOS=v=>v==='exos'||v==='voss';
const xPorts=s=>{const r=[];for(const p of String(s).split(',')){const m=/^(\d+)(?:-(\d+))?$/.exec(p.trim());if(!m)return null;for(let n=+m[1];n<=+(m[2]||m[1]);n++){const g=pif('exos',String(n));if(!g)return null;r.push(g)}}return r.length?r:null};
const vPorts=s=>{const r=[];for(const p of String(s).replace(/\s+/g,'').split(',')){const m=/^1\/(\d+)(?:-(?:1\/)?(\d+))?$/.exec(p);if(!m)return null;for(let n=+m[1];n<=+(m[2]||m[1]);n++){const g=pif('voss','1/'+n);if(!g)return null;r.push(g)}}return r.length?r:null};
const xVid=(d,s)=>{if(/^\d+$/.test(s))return d.vlans[+s]?+s:null;const k=Object.keys(d.vlans).find(k=>d.vlans[k].toLowerCase()===String(s).toLowerCase()||(+k===1&&/^default$/i.test(s)));return k!=null?+k:null};
const xName=(d,v)=>+v===1?'Default':d.vlans[v];
/* destino de la configuración de VLAN de un puerto: el propio puerto o su LAG (EXOS: solo el maestro) */
function xTgt(d,g,out){const i=d.ifs[g];if(i&&i.lag!=null&&d.lags[i.lag]){const L=d.lags[i.lag];if(d.v==='exos'&&L.master!==g){out.push(E('Error: Port '+pn('exos',g)+' is a member of a load share group. Use master port '+pn('exos',L.master)+'.'));return null}return L}return IF(d,g)}
function xAddU(d,t,v){if(t.mode==='trunk'){if(t.native&&t.native!==v)t.allowed=(t.allowed||[]).filter(x=>x!==t.native);t.native=v;t.allowed=[...new Set((t.allowed||[]).concat([v]))]}else{t.mode='access';t.access=v}}
function xAddT(d,t,v){if(t.mode!=='trunk'){const nat=t.mode==='access'||t.mode==null?t.access:0;t.mode='trunk';t.native=nat||0;t.allowed=nat?[nat]:[]}t.allowed=[...new Set((t.allowed||[]).concat([v]))]}
function xDel(d,t,v){if(t.mode==='trunk'){t.allowed=(t.allowed||[]).filter(x=>x!==v);if(t.native===v)t.native=0;const tg=t.allowed.filter(x=>x!==t.native);if(!tg.length){t.mode='access';t.access=t.native||0;t.allowed=null;t.native=1}}else if((t.access||1)===v){t.mode='access';t.access=0}}
const xUntagOf=t=>t.mode==='trunk'?(t.native||0):(t.access==null?1:t.access);
const xTagOf=t=>t.mode==='trunk'?(t.allowed||[]).filter(x=>x!==t.native):[];
function xSync9(d){const z=Z9(d),r=z.xr||{};z.rhost=r.ip?{[r.ip]:r.key||null}:{};z.dglob=d.v==='exos'?!!(r.on&&z.xd):!!(r.on&&z.xe)}
function xSync10(d){const z=Z10(d);if(d.v==='exos')z.log=(z.slog||[]).filter(ip=>(z.slogEn||[]).includes(ip));else z.log=Object.values(z.vlog||{}).filter(h=>h.en&&h.ip).map(h=>h.ip)}
function vRelaySync(d){for(const v of Object.keys(d.svi)){const s=d.svi[v];s.helper=null;if(!s.vr||!s.ip)continue;for(const[k,en]of Object.entries(d.vfp||{})){const[ag,srv]=k.split('>');if(en&&ag===s.ip)s.helper=srv}}}
function vMltSync(d){for(const g of ALLG){const i=d.ifs[g];if(!i)continue;const n=i.lacpKey!=null&&i.lacpAgg&&i.lacpOn?Object.keys(d.lags).find(n=>d.lags[n].key===i.lacpKey&&d.lags[n].lacp):null;if(i.lacpKey!=null||i.lagStatic==null)i.lag=n!=null?+n:(i.lagStatic!=null?i.lagStatic:null)}}
function xOspf(d){const z=Z(d);return z.o=z.o||{areas:['0.0.0.0'],ifA:{},ifP:{},pdef:false,en:false}}
function xStpRoot(d,env){const all=env&&Array.isArray(env.devs)?env.devs:[d];let best=d;for(const o of all){if(!o||!o.vlans)continue;if(prioOf(o,10)<prioOf(best,10)||prioOf(o,10)===prioOf(best,10)&&(MAC[o.name]||'')<(MAC[best.name]||''))best=o}return best}
const macX=n=>(MAC[n]||'00:04:96:00:00:00').replace(/\./g,'').replace(/(..)(?!$)/g,'$1:');

/* ===== EXOS: SummitStack (stacking por puertos alternos 27-28 del X440-G2) y MLAG ===== */
const XSTK=d=>d.xstk||(d.xstk={sup:false,supNext:false,en:false,slot:null,role:null});
export function xStack(env){const a=env.D.ACC1,b=env.D.ACC2,c=(x,y)=>env.link(x,y);const l1=c('ACC1:Te0/3','ACC2:Te0/4')||c('ACC1:Te0/3','ACC2:Te0/3'),l2=c('ACC1:Te0/4','ACC2:Te0/3')||c('ACC1:Te0/4','ACC2:Te0/4');const n=(l1?1:0)+(l2?1:0);
 return{links:n,ring:n===2,sup:XSTK(a).sup&&XSTK(b).sup,formed:XSTK(a).en&&XSTK(b).en&&XSTK(a).slot===1&&XSTK(b).slot===2&&n>0&&XSTK(a).sup&&XSTK(b).sup}}
const XML=d=>d.xmlag||(d.xmlag={peers:{},ports:{}});
const XVR=d=>d.xvrrp||(d.xvrrp={});
export function mlagState(env){const a=env.D.CORE,b=env.D.CORE2;const isc=d=>{const v=xVid(d,'isc');if(v==null)return null;const s=d.svi[v];const L=Object.entries(d.lags).find(([n,L])=>L.mode==='trunk'&&(L.allowed||[]).includes(v));return{v,ip:s&&s.ip,lag:L?+L[0]:null,L:L&&L[1]}};
 const ia=isc(a),ib=isc(b);const lagUp=(d,i)=>{if(!i||i.lag==null)return false;const ms=ALLG.filter(g=>d.ifs[g]&&d.ifs[g].lag===i.lag&&d.ifs[g].up);return ms.some(g=>env.cabled(d.name,g))&&!!i.L.lacp};
 const iscUp=!!(ia&&ib&&ia.v===ib.v&&ia.ip&&ib.ip&&lagUp(a,ia)&&lagUp(b,ib));
 const pa=Object.entries(XML(a).peers)[0],pb=Object.entries(XML(b).peers)[0];
 const peerOk=!!(iscUp&&pa&&pb&&pa[1].ip===ib.ip&&pb[1].ip===ia.ip);
 return{isc:iscUp,peer:peerOk,pa,pb,ia,ib}}
function xLagOfPort(d,g){const i=d.ifs[g];return i&&i.lag!=null&&d.lags[i.lag]?i.lag:null}

function xEnStk(d,env,out){const s=XSTK(d);if(!s.sup){out.push(E('ERROR: Stacking support is not enabled on this node.'),U('[tutor] Primero enable stacking-support, save configuration y reboot (en los dos switches).'));return 1}
  out.push('You have not yet configured all required stacking parameters.','Would you like to perform an easy setup for stacking operation? (y/N)');
  d.pend={f:o=>{const X=xStack(env),o2=env.D.ACC2;if(!X.links){o.push(E('ERROR: No se encontró ningún otro nodo en los puertos de stack.'),U('[tutor] Revisa los cables entre los puertos 27/28 de ACC1 y ACC2.'));return}if(!XSTK(o2).sup){o.push(E('ERROR: El nodo vecino no tiene stacking-support activo.'),U('[tutor] En ACC2: enable stacking-support, save configuration y reboot.'));return}
   o.push('Executing "configure stacking easy-setup" command...','For every node in the 2-node stack, this command will:','- enable stacking','- configure a stack MAC address','- choose and configure a slot number (this node will be assigned to slot 1)','- configure redundancy to minimal (slot 1 will be the master node)','- configure master-capability on slots 1 and 2','Upon completion, the stack will automatically be rebooted into the new configuration.','','Rebooting...');
   Object.assign(XSTK(d),{en:true,slot:1,role:'Master'});Object.assign(XSTK(o2),{en:true,slot:2,role:'Backup'});d.hist=[];d.saved=false}};return 1}
export function xosExtra(d,tk,line,env,out){let a;const L=s=>xPorts(s);
 // stacking
 if(/^enable\s+stacking$/i.test(line.trim()))return xEnStk(d,env,out);
 if(mt(tk,'enable stacking-support')){XSTK(d).supNext=true;out.push('This command will take effect at the next reboot of the specified node(s).',U('[tutor] Los puertos 27 y 28 pasarán a ser de stack al reiniciar. Guarda y reinicia: save configuration y reboot.'));return 1}
 if(mt(tk,'disable stacking-support')){XSTK(d).supNext=false;out.push('This command will take effect at the next reboot of the specified node(s).');return 1}
 if(a=mt(tk,'configure stacking-support stack-ports * selection *')){out.push('This command will take effect at the next reboot of the specified node(s).');return 1}
 if(mt(tk,'reboot')){out.push('Are you sure you want to reboot the switch? (y/N)');d.pend={f:o=>{const s=XSTK(d);s.sup=s.supNext;o.push('','Rebooting...','',s.sup?'Stack ports 27 y 28 en modo stacking.':'');d.hist=[]}};return 1}

 if(mt(tk,'show stacking')){d.ran.stk=1;const X=xStack(env),A=XSTK(env.D.ACC1),B=XSTK(env.D.ACC2);out.push('Stack Topology is a '+(X.ring?'Ring':'Daisy-Chain'),'Active Topology is a '+(X.formed?(X.ring?'Ring':'Daisy-Chain'):'Daisy-Chain'),'Node MAC Address    Slot  Stack State  Role     Flags','------------------  ----  -----------  -------  ---',(d===env.D.ACC1?'*':' ')+'00:04:96:9e:5c:01  '+(A.slot||'-')+'     '+(A.en&&X.formed?'Active       '+A.role.padEnd(9)+'CA-':'Disabled     None     ---'));if(X.links)out.push((d===env.D.ACC2?'*':' ')+'00:04:96:9e:5c:02  '+(B.slot||'-')+'     '+(B.en&&X.formed?'Active       '+B.role.padEnd(9)+'CA-':'Disabled     None     ---'));out.push('* - Indicates this node','Flags:  (C) Candidate for this active topology, (A) Active Node','        (O) node may be in Other active topology');return 1}
 if(mt(tk,'show stacking stack-ports')||mt(tk,'show stacking-support')){d.ran.stk=1;const s=XSTK(d);out.push('Stack Topology is a '+(xStack(env).ring?'Ring':'Daisy-Chain'),'Slot Port Select    Node MAC Address  Port State  Flags Speed','---- ---- --------- ----------------- ----------- ----- -----',...['Te0/3','Te0/4'].map((g,i)=>'*'+String(s.slot||1).padEnd(4)+String(i+1).padEnd(5)+'Alt'+(27+i)+'     00:04:96:9e:5c:0'+(d===env.D.ACC1?1:2)+'  '+(s.sup&&env.cabled(d.name,g)?'Operational':s.sup?'Link Down  ':'Disabled   ')+' C-    10G'),'Stacking-support: '+(s.sup?'Enabled':s.supNext?'Enabled (al reiniciar)':'Disabled'));return 1}
 // MLAG
 if(a=mt(tk,'create mlag peer *')){XML(d).peers[a[3]]=XML(d).peers[a[3]]||{ip:null,lacp:null};d.saved=false;return 1}
 if(a=mt(tk,'configure mlag peer * ipaddress *')||mt(tk,'configure mlag peer * ipaddress * vr *')){const p=XML(d).peers[a[3]];if(!p){out.push(E('Error: MLAG peer '+a[3]+' does not exist.'),U('[tutor] Primero: create mlag peer '+a[3]));return 1}if(!ipok(a[5]))return 0;p.ip=a[5];d.saved=false;return 1}
 if(a=mt(tk,'configure mlag peer * lacp-mac *')){const p=XML(d).peers[a[3]];if(!p){out.push(E('Error: MLAG peer '+a[3]+' does not exist.'));return 1}p.lacp=a[5].toLowerCase();d.saved=false;return 1}
 if(a=mt(tk,'enable mlag port * peer * id *')){const g=pif('exos',a[3]),p=XML(d).peers[a[5]];if(!g){out.push(E('Error: Invalid port '+a[3]));return 1}if(!p){out.push(E('Error: MLAG peer '+a[5]+' does not exist.'));return 1}const n=xLagOfPort(d,g);if(n!=null&&d.lags[n].master!==g){out.push(E('Error: Port '+a[3]+' is not the master port of its load share group.'));return 1}XML(d).ports[g]={peer:a[5],id:+a[7]};d.saved=false;return 1}
 if(a=mt(tk,'disable mlag port *')){const g=pif('exos',a[3]);if(g)delete XML(d).ports[g];d.saved=false;return 1}
 if(mt(tk,'show mlag peer')){d.ran.mlag=1;const M=mlagState(env),p=Object.entries(XML(d).peers)[0],me=d===env.D.CORE?M.ia:M.ib;out.push('Multi-switch Link Aggregation Peers:','');if(!p){out.push('(sin peer MLAG)');return 1}out.push('MLAG Peer         : '+p[0],'VLAN              : '+(me?'isc':'-')+'                Virtual Router    : VR-Default','Local IP Address  : '+(me&&me.ip||'None')+'          Peer IP Address   : '+(p[1].ip||'None'),'MLAG ports        : '+Object.keys(XML(d).ports).length+'                  Tx-Interval       : 1000 ms','Checkpoint Status : '+(M.peer?'Up':'Down')+'                 Peer Tx-Interval  : 1000 ms','Rx-Hellos         : '+(M.peer?'2153':'0')+'               Tx-Hellos         : 2153','Rx-Checkpoint Msgs: '+(M.peer?'36':'0')+'                 Tx-Checkpoint Msgs: 36','LACP MAC in use   : '+(p[1].lacp?'Yes':'No')+'                Local LACP MAC    : '+(p[1].lacp||'-'));if(!M.isc)out.push(U('[tutor] El ISC no está arriba: revisa la VLAN isc (misma etiqueta y con IP) en el LAG de los puertos 27-28, con sus dos cables.'));else if(!M.peer)out.push(U('[tutor] El ISC sube, pero cada peer debe apuntar a la IP de la VLAN isc del otro.'));return 1}
 if(mt(tk,'show mlag ports')){d.ran.mlag=1;const M=mlagState(env);out.push('     Local       Local    Remote','MLAG Internal   Local Link     Remote Peer   Fail  Fail','Id   Port      Link Up%  Peer   Link Up%  Count Count','===========================================================');for(const[g,p]of Object.entries(XML(d).ports))out.push(String(p.id).padEnd(5)+pn('exos',g).padEnd(10)+(env.cabled(d.name,g)?'A':'D').padEnd(9)+p.peer.padEnd(8)+(M.peer?'A':'N').padEnd(10)+'0     0');return 1}
 // VRRP
 if(a=mt(tk,'create vrrp vlan * vrid *')){const v=xVid(d,a[3]);if(v==null){out.push(E('Error: VLAN "'+a[3]+'" does not exist.'));return 1}XVR(d)[v]={vrid:+a[5],ips:[],prio:100,en:false};d.saved=false;return 1}
 if(a=mt(tk,'configure vrrp vlan * vrid * add *')){const v=xVid(d,a[3]),r=v!=null&&XVR(d)[v];if(!r){out.push(E('Error: VRRP VR on VLAN '+a[3]+' vrid '+a[5]+' does not exist.'));return 1}if(!ipok(a[7]))return 0;if(!r.ips.includes(a[7]))r.ips.push(a[7]);d.saved=false;return 1}
 if(a=mt(tk,'configure vrrp vlan * vrid * priority *')){const v=xVid(d,a[3]),r=v!=null&&XVR(d)[v];if(!r){out.push(E('Error: VRRP VR does not exist.'));return 1}r.prio=+a[7];d.saved=false;return 1}
 if(a=mt(tk,'enable vrrp vlan * vrid *')){const v=xVid(d,a[3]),r=v!=null&&XVR(d)[v];if(!r){out.push(E('Error: VRRP VR does not exist.'));return 1}if(!r.ips.length){out.push(E('Error: No virtual IP configured.'));return 1}r.en=true;d.saved=false;return 1}
 if(mt(tk,'enable vrrp')){for(const r of Object.values(XVR(d)))if(r.ips.length)r.en=true;d.saved=false;return 1}
 if(mt(tk,'show vrrp')){d.ran.vrrp=1;const o=d===env.D.CORE?env.D.CORE2:env.D.CORE;out.push('VLAN Name        VRID Pri Virtual IP Addr  State   Master Mac Address  TP/TR/TV/P/T',...Object.entries(XVR(d)).map(([v,r])=>{const ro=XVR(o)[v],mas=r.en&&(!ro||!ro.en||r.prio>ro.prio||r.prio===ro.prio&&d===env.D.CORE);return(xName(d,v)+'(En)').padEnd(17)+String(r.vrid).padEnd(5)+String(r.prio).padEnd(4)+(r.ips[0]||'-').padEnd(17)+(r.en?(mas?'MSTR':'BKUP'):'INIT').padEnd(8)+'00:00:5e:00:01:'+r.vrid.toString(16).padStart(2,'0')+'    0/0/1/Y/N'}));return 1}
 return 0}
/* ---------- EXOS ---------- */
function exos(d,line,env,out){envZ=env;e9=env;const tk=toks(line);let a;const L=s=>xPorts(s);const bp=s=>{out.push(E('Error: Invalid port list "'+s+'".'),U('[tutor] En EXOS los puertos son números: 1 a 24 cobre y 25 a 28 fibra (Te0/1 = 25). Rangos: 1-2 o 1,3.'))};
 const ok=()=>{d.saved=false};
 if(xosExtra(d,tk,line,env,out))return;
 if(a=mt(tk,'show **'))return exShow(d,a[1].toLowerCase().split(/\s+/),env,out);
 if(mt(tk,'save configuration')||mt(tk,'save')||mt(tk,'save configuration primary')){out.push('Do you want to save configuration to primary.cfg and overwrite it? (y/N) Yes','Saving configuration on master ....... done!','Configuration saved to primary.cfg successfully.');d.saved=true;return}
 if(/^(configure terminal|conf t|enable|end)$/i.test(line)){out.push(E("%% Invalid input detected at '^' marker."),U('[tutor] EXOS no tiene modos: cada comando se escribe tal cual y se aplica al instante (create, configure, enable, disable, show). Al final: save configuration.'));return}
 if(a=mt(tk,'configure snmp sysname *')){d.host=a[3];ok();return}
 if(a=mt(tk,'create vlan * tag *')){const id=+a[4];if(!(id>=2&&id<=4094)){out.push(E('Error: Invalid VLAN tag '+a[4]+'.'));return}if(xVid(d,a[2])!=null&&xVid(d,a[2])!==id){out.push(E('Error: VLAN '+a[2]+' already exists.'));return}if(d.vlans[id]&&d.vlans[id].toLowerCase()!==a[2].toLowerCase()){out.push(E('Error: 802.1Q Tag '+id+' is assigned to VLAN '+d.vlans[id]+'.'));return}d.vlans[id]=a[2];ok();return}
 if(a=mt(tk,'create vlan *')){if(/^\d+$/.test(a[2])){const id=+a[2];if(!d.vlans[id])d.vlans[id]='VLAN_'+String(id).padStart(4,'0');ok();return}if(xVid(d,a[2])!=null){out.push(E('Error: VLAN '+a[2]+' already exists.'));return}d.xpend=d.xpend||{};d.xpend[a[2].toLowerCase()]=a[2];ok();out.push(U('[tutor] Creada sin tag. Asígnale el número: configure vlan '+a[2]+' tag N.'));return}
 if(a=mt(tk,'configure vlan * tag *')){const nm=(d.xpend||{})[a[2].toLowerCase()],id=+a[4];if(nm&&id>=2&&id<=4094){d.vlans[id]=nm;delete d.xpend[a[2].toLowerCase()];ok();return}const v=xVid(d,a[2]);if(v!=null&&v!==id){const n=d.vlans[v];delete d.vlans[v];d.vlans[id]=n;ok();return}out.push(E('Error: VLAN "'+a[2]+'" does not exist.'));return}
 if(a=mt(tk,'configure vlan * name *')){const v=xVid(d,a[2]);if(v==null){out.push(E('Error: VLAN "'+a[2]+'" does not exist.'));return}d.vlans[v]=a[4];ok();return}
 if(a=mt(tk,'delete vlan *')){const v=xVid(d,a[2]);if(v==null||v===1){out.push(E('Error: VLAN "'+a[2]+'" does not exist.'));return}delete d.vlans[v];for(const g of ALLG){const i=d.ifs[g];if(i)xDel(d,i,v)}ok();return}
 // configure vlan X add|delete ports … [tagged|untagged]
 if((a=mt(tk,'configure vlan * add ports * *'))||(a=mt(tk,'configure vlan * add ports *'))||(a=mt(tk,'configure vlan * delete ports *'))){
  const del=a[3]==='delete',vs=String(a[2]).split(',').map(x=>xVid(d,x));if(vs.some(x=>x==null)){out.push(E('Error: VLAN "'+a[2]+'" does not exist.'),U('[tutor] Créala antes: create vlan NOMBRE tag N.'));return}
  const ps=/^all$/i.test(a[5])?ALLG.slice():L(a[5]);if(!ps)return bp(a[5]);const tg=a[6]?['tagged','untagged'].find(x=>x.startsWith(a[6].toLowerCase())):'untagged';if(!tg)return bad(out,line);
  for(const v of vs)for(const g of ps){const t=xTgt(d,g,out);if(!t)return;if(del){xDel(d,t,v);continue}
   if(tg==='untagged'){if(vs.length>1){out.push(E('Error: A port can be untagged in only one VLAN.'));return}const prev=xUntagOf(t);if(prev&&prev!==v){if(d.xam==='off'){out.push(E('Error: Protocol conflict when adding untagged port '+pn('exos',g)+'. Either add this port as tagged or assign another protocol to this VLAN.'));return}out.push('Untagged port '+pn('exos',g)+' was moved from VLAN '+xName(d,prev)+' to VLAN '+xName(d,v)+'.',U('[tutor] Auto-move (inform): EXOS sacó el puerto de '+xName(d,prev)+' para dejarlo sin etiqueta en '+xName(d,v)+'.'))}xAddU(d,t,v)}else xAddT(d,t,v)}
  ok();return}
 if(a=mt(tk,'configure vlan * ipaddress * *')||mt(tk,'configure vlan * ipaddress *')){const v=xVid(d,a[2]);if(v==null){out.push(E('Error: VLAN "'+a[2]+'" does not exist.'));return}let ip,len;const m=/^([\d.]+)\/(\d+)$/.exec(a[4]);if(m){ip=m[1];len=+m[2]}else{ip=a[4];len=a[5]?m2l(a[5]):null}if(!ipok(ip)||len==null||len>32){out.push(E('Error: Invalid IP address.'),U('[tutor] configure vlan '+a[2]+' ipaddress 192.168.99.11/24 (o con máscara 255.255.255.0).'));return}d.svi[v]={...(d.svi[v]||{}),ip,len,up:true};ok();return}
 if(a=mt(tk,'unconfigure vlan * ipaddress')){const v=xVid(d,a[2]);if(v!=null)delete d.svi[v];ok();return}
 if(mt(tk,'enable ipforwarding')||(a=mt(tk,'enable ipforwarding vlan *'))){d.iprt=1;ok();return}
 if(mt(tk,'disable ipforwarding')){d.iprt=0;ok();return}
 if(a=mt(tk,'configure iproute add default *')){if(!ipok(a[4]))return bad(out,line);d.gw=a[4];ok();return}
 if(a=mt(tk,'configure iproute delete default *')){d.gw=null;ok();return}
 if((a=mt(tk,'configure iproute add * *'))||(a=mt(tk,'configure iproute add * * *'))){let net,len,nh;const m=/^([\d.]+)\/(\d+)$/.exec(a[3]);if(m){net=m[1];len=+m[2];nh=a[4]}else{net=a[3];len=m2l(a[4]);nh=a[5]}if(!ipok(net)||len==null||!ipok(nh||'')){out.push(E('Error: Invalid route.'),U('[tutor] configure iproute add 192.168.210.0/24 10.1.0.2'));return}const z=Z(d),n=netO(net,len);if(!z.sr.some(s=>s.net===n&&s.len===len&&s.nh===nh))z.sr.push({net:n,len,nh});ok();if(!d.iprt)out.push(U('[tutor] Sin enable ipforwarding la ruta no se usa para rutear.'));return}
 if(a=mt(tk,'configure ports * display-string *')||mt(tk,'configure ports * description-string *')){const ps=L(a[2]);if(!ps)return bp(a[2]);ps.forEach(g=>IF(d,g).desc=a[4]);ok();return}
 if((a=mt(tk,'enable ports *'))||(a=mt(tk,'enable port *'))){const ps=/^all$/i.test(a[2])?ALLG.slice():L(a[2]);if(!ps)return bp(a[2]);ps.forEach(g=>IF(d,g).up=true);ok();return}
 if((a=mt(tk,'disable ports *'))||(a=mt(tk,'disable port *'))){const ps=L(a[2]);if(!ps)return bp(a[2]);ps.forEach(g=>IF(d,g).up=false);ok();return}
 // LAG
 if((a=mt(tk,'enable sharing * grouping * lacp'))||(a=mt(tk,'enable sharing * grouping * algorithm * lacp'))||(a=mt(tk,'enable sharing * grouping *'))||(a=mt(tk,'enable sharing * grouping * algorithm *'))){const M=pif('exos',a[2]),ps=L(a[4]);if(!M||!ps)return bp(a[4]);if(!ps.includes(M)){out.push(E('Error: The master port must be part of the group.'),U('[tutor] El maestro va dentro de la lista: enable sharing 25 grouping 25-26 lacp.'));return}
  const n=+pn('exos',M),lacp=/\blacp$/i.test(line);if(ps.some(g=>d.ifs[g]&&d.ifs[g].lag!=null&&d.ifs[g].lag!==n)){out.push(E('Error: Port already in a load share group.'));return}const mi=IF(d,M),Lg=LG(d,n);Object.assign(Lg,{mode:mi.mode,access:mi.access,allowed:mi.allowed?mi.allowed.slice():null,native:mi.native,up:true,lacp:lacp?'active':null,master:M});
  ps.forEach(g=>{IF(d,g).lag=n});ok();return}
 if(a=mt(tk,'disable sharing *')){const M=pif('exos',a[2]),n=M&&+pn('exos',M);if(n&&d.lags[n]){ALLG.forEach(g=>{if(d.ifs[g]&&d.ifs[g].lag===n)d.ifs[g].lag=null});delete d.lags[n]}ok();return}
 if(a=mt(tk,'configure sharing * lacp activity-mode *')){const M=pif('exos',a[2]),n=M&&+pn('exos',M);if(!n||!d.lags[n])return bad(out,line);d.lags[n].lacp=/^p/i.test(a[5])?'passive':'active';ok();return}
 // STP
 if(a=mt(tk,'configure stpd s0 mode *')){const m=a[4].toLowerCase();d.stp.mode=m==='dot1w'?'rstp':m==='mstp'?'mstp':'dot1d';ok();return}
 if(a=mt(tk,'configure stpd s0 priority *')){const p=+a[4];if(!(p>=0&&p<=61440&&p%4096===0)){out.push(E('Error: Priority must be a multiple of 4096 between 0 and 61440.'));return}d.stp.prio.all=p;ok();return}
 if(mt(tk,'enable stpd s0')||mt(tk,'enable stpd')){d.stp.on=true;ok();return}
 if(mt(tk,'disable stpd s0')){d.stp.on=false;ok();return}
 if(a=mt(tk,'configure stpd s0 add vlan * ports all')||mt(tk,'configure stpd s0 add vlan *')){ok();return}
 // DHCP relay
 if((a=mt(tk,'configure bootprelay add *'))||(a=mt(tk,'configure bootprelay add * vr vr-default'))){if(!ipok(a[3]))return bad(out,line);d.xbp=d.xbp||{srv:[],vl:[],all:false};if(!d.xbp.srv.includes(a[3]))d.xbp.srv.push(a[3]);xBp(d);ok();return}
 if(mt(tk,'enable bootprelay')||mt(tk,'enable bootprelay ipv4')){d.xbp=d.xbp||{srv:[],vl:[],all:false};d.xbp.all=true;xBp(d);ok();return}
 if((a=mt(tk,'enable bootprelay ipv4 vlan *'))||(a=mt(tk,'enable bootprelay vlan *'))){const v=xVid(d,a[a.length-1]);if(v==null){out.push(E('Error: VLAN "'+a[a.length-1]+'" does not exist.'));return}d.xbp=d.xbp||{srv:[],vl:[],all:false};if(!d.xbp.vl.includes(v))d.xbp.vl.push(v);xBp(d);ok();return}
 // OSPF
 if(a=mt(tk,'configure ospf routerid *')){if(!ipok(a[3]))return bad(out,line);xOspf(d).rid=a[3];ok();return}
 if(mt(tk,'enable ospf')){xOspf(d).en=true;ok();if(!d.iprt)out.push(U('[tutor] Ojo: sin enable ipforwarding el switch no rutea.'));return}
 if(mt(tk,'disable ospf')){xOspf(d).en=false;ok();return}
 if(a=mt(tk,'create ospf area *')){if(!areaOk(a[3]))return bad(out,line);const o=xOspf(d),x=aD(a[3]);if(!o.areas.includes(x))o.areas.push(x);ok();return}
 if((a=mt(tk,'configure ospf add vlan * area *'))||(a=mt(tk,'configure ospf add vlan * area * passive'))){const v=xVid(d,a[4]);if(v==null){out.push(E('Error: VLAN "'+a[4]+'" does not exist.'));return}if(!areaOk(a[6]))return bad(out,line);const o=xOspf(d);o.ifA[v]=aD(a[6]);o.ifP[v]=/passive$/i.test(line);ok();if(!o.areas.includes(aD(a[6])))out.push(U('[tutor] El área '+aD(a[6])+' no existe: create ospf area '+aD(a[6])+'.'));return}
 if(a=mt(tk,'configure ospf delete vlan *')){const v=xVid(d,a[4]),o=xOspf(d);if(v!=null){delete o.ifA[v];delete o.ifP[v]}ok();return}
 // Zona 8
 if((a=mt(tk,'configure ports * vlan * limit-learning *'))||(a=mt(tk,'configure ports * vlan * limit-learning * action *'))){const ps=L(a[2]);if(!ps)return bp(a[2]);if(xVid(d,a[4])==null){out.push(E('Error: VLAN "'+a[4]+'" does not exist.'));return}const n=+a[6];if(!(n>=1&&n<=500000))return bad(out,line);ps.forEach(g=>{Z8(d).ps[g]={on:true,max:n,sticky:false,viol:a[8]?a[8].toLowerCase():'stop-learning'}});ok();return}
 if((a=mt(tk,'configure ports * vlan * lock-learning'))){const ps=L(a[2]);if(!ps)return bp(a[2]);ps.forEach(g=>{const x=Z8(d).ps[g]=Z8(d).ps[g]||{on:true,max:1};x.sticky=true});ok();return}
 if((a=mt(tk,'configure ports * vlan * unlimited-learning'))){const ps=L(a[2]);if(!ps)return bp(a[2]);ps.forEach(g=>{delete Z8(d).ps[g]});ok();return}
 if((a=mt(tk,'enable ip-security dhcp-snooping vlan * ports * violation-action *'))||(a=mt(tk,'enable ip-security dhcp-snooping vlan * ports * violation-action * *'))){const v=xVid(d,a[4]);if(v==null){out.push(E('Error: VLAN "'+a[4]+'" does not exist.'));return}const s=Z8(d).sn;s.on=true;if(!s.vlans.includes(v))s.vlans.push(v);ok();return}
 if(a=mt(tk,'disable ip-security dhcp-snooping vlan *')){const v=xVid(d,a[4]);const s=Z8(d).sn;s.vlans=s.vlans.filter(x=>x!==v);ok();return}
 if(a=mt(tk,'configure trusted-ports * trust-for dhcp-server')){const ps=L(a[2]);if(!ps)return bp(a[2]);const s=Z8(d).sn;ps.forEach(g=>{if(!s.trust.includes(g))s.trust.push(g)});ok();return}
 if(a=mt(tk,'unconfigure trusted-ports * trust-for dhcp-server')){const ps=L(a[2])||[];const s=Z8(d).sn;s.trust=s.trust.filter(g=>!ps.includes(g));ok();return}
 // Zona 9
 if(a=mt(tk,'enable inline-power ports *')||mt(tk,'enable inline-power port *')){const ps=L(a[3]);if(!ps)return bp(a[3]);const z=Z9(d);z.poeoff=z.poeoff.filter(g=>!ps.includes(g));ok();return}
 if(a=mt(tk,'disable inline-power ports *')||mt(tk,'disable inline-power port *')){const ps=L(a[3]);if(!ps)return bp(a[3]);const z=Z9(d);z.poeoff=[...new Set(z.poeoff.concat(ps))];ok();return}
 if((a=mt(tk,'configure radius netlogin primary server * *'))||(a=mt(tk,'configure radius netlogin primary server *'))||(a=mt(tk,'configure radius netlogin primary server * * client-ip * vr *'))){if(!ipok(a[5]))return bad(out,line);const z=Z9(d);z.xr=Object.assign(z.xr||{},{ip:a[5]});xSync9(d);ok();return}
 if(a=mt(tk,'configure radius netlogin primary shared-secret *')){const z=Z9(d);z.xr=Object.assign(z.xr||{},{key:a[5]});xSync9(d);ok();return}
 if(mt(tk,'enable radius netlogin')){const z=Z9(d);z.xr=Object.assign(z.xr||{},{on:true});xSync9(d);ok();return}
 if(mt(tk,'enable netlogin dot1x')){Z9(d).xd=true;xSync9(d);ok();return}
 if(a=mt(tk,'enable netlogin ports * dot1x')){const ps=L(a[3]);if(!ps)return bp(a[3]);const z=Z9(d);ps.forEach(g=>{z.dif[g]={on:true}});ok();if(!z.xd)out.push(U('[tutor] Falta activarlo de forma global: enable netlogin dot1x.'));return}
 if(a=mt(tk,'disable netlogin ports * dot1x')){const ps=L(a[3])||[];const z=Z9(d);ps.forEach(g=>{delete z.dif[g]});ok();return}
 // Zona 10
 if((a=mt(tk,'create account admin *'))||(a=mt(tk,'create account admin * *'))){Z10(d).users[a[3]]=true;ok();if(!a[4])out.push('password: ********','Reenter password: ********');return}
 if(mt(tk,'enable ssh2')){Z10(d).ssh=true;ok();return}if(mt(tk,'disable ssh2')){Z10(d).ssh=false;ok();return}
 if(mt(tk,'configure ssh2 key')){out.push('Generating key, this may take a while...','Key generation complete.');return}
 if(mt(tk,'disable telnet')){Z10(d).telnet=false;ok();return}if(mt(tk,'enable telnet')){Z10(d).telnet=true;ok();return}
 if((a=mt(tk,'configure ntp server add *'))||(a=mt(tk,'configure ntp server add * vr *'))){if(!ipok(a[4]))return bad(out,line);const z=Z10(d);if(!z.ntp.includes(a[4]))z.ntp.push(a[4]);ok();return}
 if(a=mt(tk,'configure ntp server delete *')){const z=Z10(d);z.ntp=z.ntp.filter(x=>x!==a[4]);ok();return}
 if(mt(tk,'enable ntp')){Z10(d).ntpOn=true;ok();return}
 if((a=mt(tk,'configure syslog add * local0'))||(a=mt(tk,'configure syslog add * vr * local0'))){if(!ipok(a[3]))return bad(out,line);const z=Z10(d);z.slog=[...new Set((z.slog||[]).concat([a[3]]))];xSync10(d);ok();return}
 if(a=mt(tk,'enable log target syslog * local0')||mt(tk,'enable log target syslog * vr * local0')){const z=Z10(d);if(!(z.slog||[]).includes(a[4])){out.push(E('Error: Syslog target '+a[4]+' local0 does not exist.'),U('[tutor] Primero: configure syslog add '+a[4]+' local0'));return}z.slogEn=[...new Set((z.slogEn||[]).concat([a[4]]))];xSync10(d);ok();return}
 out.push(E("%% Invalid input detected at '^' marker."),U('[tutor] Escribe ? para ver los comandos. EXOS empieza casi todo con create, configure, enable, disable o show.'))}
function xBp(d){const b=d.xbp||{srv:[],vl:[],all:false};for(const v of Object.keys(d.svi)){const s=d.svi[v];s.helper=(b.all||b.vl.includes(+v))&&b.srv.length?b.srv[0]:null}}
function exShow(d,w,env,out){const k=(...p)=>p.every((x,i)=>w[i]&&x.startsWith(w[i]))&&w.length===p.length;
 if(k('vlan')){d.ran.vlan=1;d.ran.ip=1;out.push('-----------------------------------------------------------------------------------------------','Name            VID  Protocol Addr       Flags                         Proto  Ports  Virtual','                                                                              Active router','                                                                              /Total','-----------------------------------------------------------------------------------------------');
  for(const v of Object.keys(d.vlans).map(Number).sort((a,b)=>a-b)){const ps=ALLG.filter(g=>{const t=d.ifs[g]&&d.ifs[g].lag!=null&&d.lags[d.ifs[g].lag]||d.ifs[g];if(!t)return v===1;return xUntagOf(t)===v||xTagOf(t).includes(v)}),act=ps.filter(g=>RI(d,g).up&&env.cabled(d.name,g)).length,s=d.svi[v];out.push(xName(d,v).slice(0,15).padEnd(16)+String(v).padEnd(5)+(s&&s.ip?(s.ip+' /'+s.len).padEnd(19):'-'.repeat(18)+' ')+(s&&s.ip&&d.iprt?'-f':'--')+'---------------'+(v===1||d.stp.on?'T':'-')+'----------------- ANY    '+(act+' /'+ps.length).padEnd(7)+'VR-Default')}
  out.push('-----------------------------------------------------------------------------------------------','Flags : (f) IP Forwarding enabled, (T) Member of STP Domain','Total number of VLAN(s) : '+Object.keys(d.vlans).length);return}
 if(k('vlan','*')||w[0]==='vlan'&&w.length===2){const v=xVid(d,w[1]);if(v==null){out.push(E('Error: VLAN "'+w[1]+'" does not exist.'));return}d.ran.vlan=1;const un=[],tg=[];for(const g of ALLG){const t=d.ifs[g]&&d.ifs[g].lag!=null&&d.lags[d.ifs[g].lag]||d.ifs[g];if(!t){if(v===1)un.push(g);continue}if(xUntagOf(t)===v)un.push(g);else if(xTagOf(t).includes(v))tg.push(g)}
  out.push('VLAN Interface with name '+xName(d,v)+' created by user','    Admin State:         Enabled','    Tag:                 '+v,'    Virtual router:      VR-Default','    Untagged ports:      '+(un.map(g=>pn('exos',g)).join(', ')||'None'),'    Tagged ports:        '+(tg.map(g=>pn('exos',g)).join(', ')||'None'));return}
 if(k('ports')||k('ports','no-refresh')||k('ports','information')||k('ports','information','detail')){d.ran.ifs=1;out.push('Port      Display              VLAN Name          Port  Link  Speed  Duplex','#         String               (or # VLANs)       State State Actual Actual','==================================================================================');
  for(const g of ALLG){const i=RI(d,g),t=i.lag!=null&&d.lags[i.lag]||i,u=i.up&&env.cabled(d.name,g),n=xTagOf(t).length+(xUntagOf(t)?1:0);out.push(pn('exos',g).padEnd(10)+(i.desc||'').slice(0,20).padEnd(21)+(n>1?'('+String(n).padStart(4,'0')+')':n===1?xName(d,xUntagOf(t)||xTagOf(t)[0])||'':'').slice(0,18).padEnd(19)+(i.up?'E':'D').padEnd(6)+(u?'A':'R').padEnd(6)+(u?(g[0]==='T'?'10G':'1000'):'').padEnd(7)+(u?'FULL':''))}
  out.push('==================================================================================','   Port State: D-Disabled, E-Enabled','   Link State: A-Active, R-Ready, NP-Port Not Present, L-Loopback');return}
 if(k('configuration')||k('config')){out.push('#','# Module devmgr configuration.','#','configure snmp sysName "'+d.host+'"');const vs=Object.keys(d.vlans).map(Number).filter(v=>v!==1);if(vs.length)out.push('#','# Module vlan configuration.','#');vs.forEach(v=>out.push('create vlan "'+d.vlans[v]+'"','configure vlan '+d.vlans[v]+' tag '+v));
  for(const g of ALLG){const i=d.ifs[g];if(!i)continue;if(i.lag!=null&&d.lags[i.lag]&&d.lags[i.lag].master!==g)continue;const t=i.lag!=null&&d.lags[i.lag]||i,u=xUntagOf(t);if(u&&u!==1)out.push('configure vlan '+xName(d,u)+' add ports '+pn('exos',g)+' untagged');xTagOf(t).forEach(v=>out.push('configure vlan '+xName(d,v)+' add ports '+pn('exos',g)+' tagged'));if(i.desc)out.push('configure ports '+pn('exos',g)+' display-string '+i.desc);if(!i.up)out.push('disable port '+pn('exos',g))}
  for(const[n,Lg]of Object.entries(d.lags)){const ms=ALLG.filter(g=>d.ifs[g]&&d.ifs[g].lag===+n).map(g=>pn('exos',g));out.push('enable sharing '+pn('exos',Lg.master)+' grouping '+ms.join(',')+' algorithm address-based L2'+(Lg.lacp?' lacp':''))}
  if(d.stp.mode==='rstp')out.push('configure stpd s0 mode dot1w');if(d.stp.prio.all!=null)out.push('configure stpd s0 priority '+d.stp.prio.all);
  for(const[v,s]of Object.entries(d.svi))if(s.ip)out.push('configure vlan '+xName(d,v)+' ipaddress '+s.ip+' '+l2m(s.len));if(d.iprt)out.push('enable ipforwarding');if(d.gw)out.push('configure iproute add default '+d.gw);
  out.push(...xCfgExtra(d));return}
 if(k('stpd','s0')||k('stpd','s0','ports')||k('stpd')){d.ran.stp=1;const r=xStpRoot(d,env),me=prioOf(d,10);out.push('Stpd: s0          Stp: ENABLED          Number of Ports: '+ALLG.filter(g=>d.ifs[g]).length,'Rapid Root Failover: Disabled','Operational Mode: '+(d.stp.mode==='rstp'?'802.1W':'MSTP'),'802.1Q Tag: (none)','Ports: '+ALLG.filter(g=>d.ifs[g]&&env.cabled(d.name,g)).map(g=>pn('exos',g)).join(','),'Bridge Priority            : '+me,'BridgeID                   : '+(me/4096|0).toString(16).padStart(1,'0')+'0:00:'+macX(d.name),'Designated root            : '+(prioOf(r,10)/4096|0).toString(16)+'0:00:'+macX(r.name),'Root Port                  : '+(r===d?'----':'(hacia '+r.name+')'),r===d?'This bridge is the root bridge':'Root bridge: '+r.name);return}
 if(k('sharing')||k('ports','sharing')||k('lacp')||w[0]==='lacp'){d.ran.lacp=1;out.push('Load Sharing Monitor','Config    Current Agg     Min    Ld Share  Dist  Ld Share  Link  Link Up','Master    Master  Control Active Algorithm Flags Group     State Transitions','==============================================================================');for(const[n,Lg]of Object.entries(d.lags)){const ms=ALLG.filter(g=>d.ifs[g]&&d.ifs[g].lag===+n);ms.forEach((g,i)=>{const u=lagUpPair(d,g,env);out.push((i?'':pn('exos',Lg.master)).padEnd(10)+(i?'':(u?pn('exos',Lg.master):'')).padEnd(8)+(i?'':(Lg.lacp?'LACP':'Static')).padEnd(8)+(i?'':'1').padEnd(7)+(i?'':'L2').padEnd(10)+(u?'A':'-').padEnd(6)+pn('exos',g).padEnd(10)+(u?'A':'R').padEnd(6)+'1')})}if(!Object.keys(d.lags).length)out.push('(no hay grupos de load sharing)');out.push('==============================================================================','Link State: A-Active, D-Disabled, R-Ready, NP-Port not present, L-Loopback');return}
 if(k('iproute')){d.ran.route=1;const R=rt3(d),X=z7routes(d);out.push('Ori  Destination        Gateway         Mtr  Flags         VLAN       Duration');if(d.gw)out.push('#s   Default Route      '+d.gw.padEnd(16)+'1    UG---S-um--f- '+(Object.keys(d.svi).map(v=>d.svi[v]).length?'':'')+'           0d:0h:5m:2s');R.forEach(r=>out.push('#d   '+(r.net+'/'+r.len).padEnd(19)+r.ip.padEnd(16)+'1    U------um--f- '+r.via.slice(0,10).padEnd(11)+'0d:2h:11m:3s'));X.forEach(r=>out.push((r.k==='S'?'#s   ':'#oa  ')+(r.net+'/'+r.len).padEnd(19)+r.nh.padEnd(16)+(r.k==='S'?'1    UG---S-um--f- ':'11   UG-D---um--f- ')+String(r.via||'').slice(0,10).padEnd(11)+'0d:0h:2m:14s'));
  out.push('','Origin(Ori): (b) BlackHole, (be) EBGP, (d) Direct, (oa) OSPFIntra, (s) Static','Flags: (f) Provided to FIB, (G) Gateway, (S) Static, (U) Up');if(!d.iprt)out.push(U('[tutor] IP forwarding está apagado: el switch no rutea entre VLAN. enable ipforwarding.'));return}
 if(k('ipconfig')){d.ran.ip=1;out.push('Router Interface on VLAN        IP Address         Flags','===============================================================');Object.keys(d.svi).forEach(v=>{const s=d.svi[v];out.push(xName(d,v).padEnd(32)+((s.ip||'-')+'/'+(s.len||'')).padEnd(19)+'EU'+(d.iprt?'f':'-'))});return}
 if(k('ospf','neighbor')||k('ospf','neighbors')){d.ran.ospf=1;const me=z7i(d),N=z7nb(d),why=N.length?'':z7why(d);if(!me.on){out.push(U('[tutor] '+(why||'OSPF no está activo: enable ospf.')));return}out.push('Neighbor ID     Pri State               Up/Dead Time       Address         Interface','=========================================================================================',...N.map(n=>n.rid.padEnd(16)+'1   FULL /BDR           00:00:02:14/00:00:00:35  '+n.ip.padEnd(16)+xName(d,n.my.vid)));if(why)out.push(U('[tutor] Sin vecinos. '+why));return}
 if(k('ospf')){const o=Z(d).o||{};out.push('OSPF               : '+(o.en?'Enabled':'Disabled'),'RouterId           : '+(o.rid||'0.0.0.0'));return}
 if(k('fdb')){out.push('MAC                     VLAN Name( Tag)  Age  Flags         Port / Virtual Port List','No hay entradas aprendidas en este laboratorio.');return}
 if(k('ports','information','detail')||(w[0]==='ports'&&w[1]&&/^\d/.test(w[1]))){d.ran.ps=1;const ps=xPorts(w[1])||[];ps.forEach(g=>{const x=Z8R(d).ps[g];out.push('Port: '+pn('exos',g),'  Learning: '+(x&&x.on?'Limited to '+x.max+(x.sticky?' (lock-learning)':''):'Enabled'))});return}
 if(k('ip-security','dhcp-snooping','vlan','*')||w[0]==='ip-security'){d.ran.snoop=1;const s=Z8R(d).sn;out.push('DHCP Snooping enabled on ports: '+(s.on?'all':'(ninguno)'),'VLANs: '+(s.vlans.map(v=>xName(d,v)).join(', ')||'-'),'Trusted ports for DHCP server: '+(s.trust.map(g=>pn('exos',g)).join(', ')||'-'));return}
 if(k('inline-power')||k('inline-power','info')){d.ran.poe=1;const z=Z9R(d);out.push('Port     State          Class     Volts   Curr   Power   Fault','                                          (mA)   (Watts)','----------------------------------------------------------------',...['Gi0/1','Gi0/2','Gi0/3','Gi0/4'].map(g=>{const off=z.poeoff.includes(g),ap=g==='Gi0/3'&&env.cabled(d.name,g);return pn('exos',g).padEnd(9)+(off?'disabled':ap?'delivering':'searching').padEnd(15)+(ap&&!off?'class4':'------').padEnd(10)+(ap&&!off?'53.4    245    13.1':'0.0     0      0.0').padEnd(25)+'None'}));return}
 if(k('netlogin')||k('radius')){d.ran.dot1x=1;const z=Z9R(d),r=z.xr||{};out.push('NetLogin Authentication Mode : '+(z.xd?'802.1x ENABLED':'802.1x DISABLED'),'Netlogin RADIUS: '+(r.on?'enabled':'disabled')+'  Primary server: '+(r.ip||'-')+' (secret '+(r.key?'configurado':'—')+')','','Port   Mode    Clients',...Object.keys(z.dif||{}).map(g=>pn('exos',g).padEnd(7)+'802.1x  0'));return}
 if(k('management')){d.ran.ssh=1;const z=Z10R(d);out.push('Telnet access                : '+(z.telnet===false?'Disabled':'Enabled (tcp port 23 vr all)'),'SSH Access                   : '+(z.ssh?'Enabled (tcp port 22 vr all)':'Disabled'));return}
 if(k('ntp')||k('ntp','association')){d.ran.ntp=1;const z=Z10R(d);out.push('NTP                : '+(z.ntpOn?'Enabled':'Disabled'),...z.ntp.map(ip=>'Server             : '+ip));return}
 if(k('accounts')){out.push('User Name        Access LoginOK  Failed','admin            R/W    1       0',...Object.keys(Z10R(d).users).map(u=>u.padEnd(17)+'R/W    0       0'));return}
 if(k('log','configuration','target')){const z=Z10R(d);out.push('Log Target                 Enabled  Severity','memory-buffer              yes      Debug-Data',...(z.slog||[]).map(ip=>('syslog '+ip+' local0').padEnd(27)+((z.slogEn||[]).includes(ip)?'yes':'no').padEnd(9)+'Info'));return}
 if(k('switch')||k('version')){out.push('SysName:          '+d.host,'System Type:      X440G2-24t-10G4','Image Booted:     primary (33.6.1.b14)','Config Booted:    primary.cfg');return}
 out.push(E("%% Invalid input detected at '^' marker."),U('[tutor] Prueba: show vlan, show ports no-refresh, show configuration, show stpd s0, show sharing, show iproute, show ospf neighbor.'))}

/* ===== VOSS Fabric: SPBM + IS-IS + vIST + SMLT =====
   router isis (system-id, manual-area, spbm 1 nick-name / b-vid / smlt-peer-system-id / smlt-virtual-bmac), vlan create … type spbm-bvlan,
   vlan i-sid, virtual-ist peer-ip … vlan …, interface mlt → isis / isis spbm 1 / isis enable (NNI) o smlt (hacia el acceso),
   lacp smlt-sys-id y router isis enable. */
const VF=d=>d.vfab||(d.vfab={spbm:false,isis:{en:false,sys:null,area:null,sp:{}},isid:{},vist:null,lacpSys:null,bv:{}});
const sysOk=s=>/^[0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4}$/i.test(s||'');
const macOk=s=>/^([0-9a-f]{2}:){5}[0-9a-f]{2}$/i.test(s||'');
const nickOk=s=>/^[0-9a-f]\.[0-9a-f]{2}\.[0-9a-f]{2}$/i.test(s||'');
function vfNni(d){const L=Object.entries(d.lags).find(([n,L])=>L.isis&&L.isisSp&&L.isisEn);return L?+L[0]:null}
export function vfState(env){const a=env.D.CORE,b=env.D.CORE2,A=VF(a),B=VF(b),sa=A.isis.sp,sb=B.isis.sp;
 const nn=(d,n)=>n!=null&&ALLG.some(g=>d.ifs[g]&&d.ifs[g].lag===n&&d.ifs[g].up&&env.cabled(d.name,g));
 const na=vfNni(a),nb=vfNni(b);
 const bvEq=JSON.stringify(sa.bvid||null)===JSON.stringify(sb.bvid||null)&&sa.prim===sb.prim;
 const bvOk=d=>{const s=VF(d).isis.sp;return!!(s.bvid&&s.bvid.length&&s.bvid.every(v=>VF(d).bv[v]))};
 const adj=!!(A.spbm&&B.spbm&&A.isis.en&&B.isis.en&&A.isis.area&&A.isis.area===B.isis.area&&A.isis.sys&&B.isis.sys&&A.isis.sys!==B.isis.sys&&sa.nick&&sb.nick&&sa.nick!==sb.nick&&bvEq&&bvOk(a)&&bvOk(b)&&nn(a,na)&&nn(b,nb));
 const vip=(d)=>{const v=VF(d).vist;return v&&d.svi[v.vlan]&&d.svi[v.vlan].ip};
 const vist=!!(adj&&A.vist&&B.vist&&A.vist.vlan===B.vist.vlan&&A.vist.ip===vip(b)&&B.vist.ip===vip(a)&&A.isid[A.vist.vlan]&&A.isid[A.vist.vlan]===B.isid[B.vist.vlan]&&sa.peer===B.isis.sys&&sb.peer===A.isis.sys&&(sa.vbmac||'')===(sb.vbmac||''));
 return{adj,vist,na,nb}}
function vFab(d,tk,line,env,out){let a;const F=VF(d),ok=()=>{d.saved=false};
 if(d.mode==='isis'){const S=F.isis.sp;
  if(a=mt(tk,'system-id *')){if(!sysOk(a[1])){out.push(E('% Invalid system-id (formato xxxx.xxxx.xxxx)'));return 1}F.isis.sys=a[1].toLowerCase();ok();return 1}
  if(a=mt(tk,'manual-area *')){F.isis.area=a[1];ok();return 1}
  if(mt(tk,'spbm 1')){return 1}
  if(a=mt(tk,'spbm 1 nick-name *')){if(!nickOk(a[3])){out.push(E('% Invalid nick-name (formato x.xx.xx)'));return 1}S.nick=a[3].toLowerCase();ok();return 1}
  if(a=mt(tk,'spbm 1 b-vid * primary *')){const L=[];for(const p of a[3].split(',')){const m=/^(\d+)(?:-(\d+))?$/.exec(p);if(!m)return 0;for(let n=+m[1];n<=+(m[2]||m[1]);n++)L.push(n)}if(!L.includes(+a[5])){out.push(E('% Primary B-VID must be one of the B-VIDs'));return 1}S.bvid=L;S.prim=+a[5];ok();return 1}
  if(a=mt(tk,'spbm 1 smlt-peer-system-id *')){if(!sysOk(a[3])){out.push(E('% Invalid system-id'));return 1}S.peer=a[3].toLowerCase();ok();return 1}
  if(a=mt(tk,'spbm 1 smlt-virtual-bmac *')){if(!macOk(a[3])){out.push(E('% Invalid MAC address'));return 1}S.vbmac=a[3].toLowerCase();ok();return 1}
  if(mt(tk,'spbm 1 ip enable')){S.ip=true;ok();return 1}
  if(mt(tk,'exit')){d.mode='conf';return 1}
  return 0}
 if(d.mode==='if'&&d.ctx&&/^Po/.test(d.ctx[0])){const L=LG(d,+d.ctx[0].slice(2));
  if(mt(tk,'isis')){L.isis=true;ok();return 1}
  if(mt(tk,'isis spbm 1')){if(!L.isis){out.push(E('% Primero: isis'));return 1}L.isisSp=true;ok();return 1}
  if(mt(tk,'isis enable')){if(!L.isisSp){out.push(E('% Primero: isis spbm 1'));return 1}L.isisEn=true;ok();return 1}
  if(mt(tk,'smlt')){if(F.vist==null){out.push(E('Error: Virtual IST must be configured before SMLT.'),U('[tutor] Primero virtual-ist peer-ip … vlan …'));return 1}L.smlt=true;ok();return 1}
  return 0}
 if(d.mode!=='conf')return 0;
 if(mt(tk,'spbm')){F.spbm=true;ok();return 1}
 if(mt(tk,'router isis')){d.mode='isis';return 1}
 if(mt(tk,'router isis enable')){const S=F.isis.sp;if(!F.spbm){out.push(E('Error: SPBM is not enabled.'),U('[tutor] Primero el comando spbm en modo configuración.'));return 1}
  if(F.vist&&!S.peer){out.push(E('Error: Virtual IST requires both SPBM SMLT peer system-id & Virtual IST peer-ip to be configured.'));return 1}
  if(!F.isis.area||!S.nick||!S.bvid){out.push(E('Error: IS-IS needs manual-area, nick-name and b-vid.'),U('[tutor] Dentro de router isis: manual-area, spbm 1 nick-name y spbm 1 b-vid.'));return 1}
  F.isis.en=true;ok();return 1}
 if(mt(tk,'no router isis enable')){F.isis.en=false;ok();return 1}
 if((a=mt(tk,'vlan create * name * type spbm-bvlan'))||(a=mt(tk,'vlan create * type spbm-bvlan'))){const v=+a[2];F.bv[v]=true;d.vlans[v]=a.length===7?a[4]:'BVLAN-'+v;ok();return 1}
 if(a=mt(tk,'vlan i-sid * *')){const v=+a[2];if(!d.vlans[v]){out.push(E('Error: VLAN '+v+' does not exist'));return 1}F.isid[v]=+a[3];ok();return 1}
 if(a=mt(tk,'virtual-ist peer-ip * vlan *')){if(!ipok(a[2]))return 0;const v=+a[4];if(!d.vlans[v]){out.push(E('Error: VLAN '+v+' does not exist'));return 1}if(!F.isid[v]){out.push(E('Error: The vIST VLAN must have an I-SID.'),U('[tutor] vlan i-sid '+v+' <número>'));return 1}F.vist={ip:a[2],vlan:v};ok();return 1}
 if(a=mt(tk,'lacp smlt-sys-id *')){if(!macOk(a[2])){out.push(E('% Invalid MAC address'));return 1}F.lacpSys=a[2].toLowerCase();ok();return 1}
 return 0}
function vFabShow(d,w,env,out,T0){const k=(...p)=>p.every((x,i)=>w[i]&&x.startsWith(w[i]))&&w.length===p.length,F=VF(d),X=vfState(env),o=d===env.D.CORE?env.D.CORE2:env.D.CORE;
 if(k('isis','adjacencies')){d.ran.isis=1;out.push(...T0,'================================================================================','                                ISIS Adjacencies','================================================================================','INTERFACE   L STATE   UPTIME     PRI HOLDTIME SYSID          HOST-NAME','--------------------------------------------------------------------------------');if(X.adj)out.push(('Mlt'+(d===env.D.CORE?X.na:X.nb)).padEnd(12)+'1 UP      0d 00:03:12 127 27       '+(VF(o).isis.sys||'').padEnd(15)+o.host);out.push('','-------------------------------------------------------------------------------','  '+(X.adj?1:0)+' out of '+(X.adj?1:0)+' Total Num of Adjacencies');if(!X.adj)out.push(U('[tutor] Sin adyacencia: revisa en los dos spbm, manual-area igual, nick-name y system-id distintos, las mismas b-vid con sus spbm-bvlan, isis/isis spbm 1/isis enable en el MLT de los puertos 1/27-1/28 y router isis enable.'));return 1}
 if(k('virtual-ist')){d.ran.vist=1;const v=F.vist;out.push(...T0,'================================================================================','                                 IST Info','================================================================================','PEER-IP          VLAN  ENABLE  IST','ADDRESS          ID            STATUS','--------------------------------------------------------------------------------',v?(v.ip.padEnd(17)+String(v.vlan).padEnd(6)+'true'.padEnd(8)+(X.vist?'up':'down')):'(sin vIST)','','================================================================================','                                IST Status','================================================================================','IST            IST','MASTER/SLAVE   STATE','--------------------------------------------------------------------------------',X.vist?((F.isis.sys<VF(o).isis.sys?'Master':'Slave').padEnd(15)+'Up'):'-              Down');if(v&&!X.vist)out.push(U('[tutor] El vIST sube cuando hay adyacencia IS-IS, cada peer-ip apunta a la IP del vIST VLAN del otro, la VLAN tiene la misma I-SID en los dos y cada smlt-peer-system-id es el system-id del otro.'));return 1}
 if(k('isis','spbm')){out.push(...T0,'SPBM INSTANCE 1','  B-VID          : '+((F.isis.sp.bvid||[]).join(',')||'-')+'  primary '+(F.isis.sp.prim||'-'),'  NICK NAME      : '+(F.isis.sp.nick||'-'),'  SMLT-PEER-SYS-ID: '+(F.isis.sp.peer||'-'),'  SMLT-VIRTUAL-BMAC: '+(F.isis.sp.vbmac||'-'),'  SMLT-SPLIT-BEB : '+(F.isis.sys&&VF(o).isis.sys?(F.isis.sys<VF(o).isis.sys?'primary':'secondary'):'-'));return 1}
 if(k('smlt')||k('mlt','smlt')){out.push(...T0,'MLTID  SMLT  VLANS',...Object.entries(d.lags).filter(([n,L])=>L.smlt).map(([n,L])=>String(n).padEnd(7)+'yes   '+(L.allowed||[]).join(',')));return 1}
 return 0}
/* ---------- VOSS ---------- */
function voss(d,line,env,out){envZ=env;e9=env;const tk=toks(line);let a;const ok=()=>{d.saved=false};const bp=s=>{out.push(E('% Invalid port list: '+s),U('[tutor] En VOSS los puertos son slot/puerto: 1/1 a 1/24 cobre y 1/25 a 1/28 fibra (Te0/1 = 1/25). Rango: 1/1-1/2.'))};
 if(a=mt(tk,'show **'))return vShow(d,a[1].toLowerCase().split(/\s+/),env,out);
 if(a=mt(tk,'do show **'))return vShow(d,a[2].toLowerCase().split(/\s+/),env,out);
 if(mt(tk,'save config')||mt(tk,'save configuration')){out.push('Save config to file /intflash/config.cfg successful.');d.saved=true;return}
 if(d.mode==='user'){if(mt(tk,'enable')){d.mode='priv';return}out.push(E("% Invalid input detected at '^' marker."),U('[tutor] Estás en modo usuario (>). Escribe enable.'));return}
 if(d.mode==='priv'){if(mt(tk,'configure terminal')||mt(tk,'conf t')||mt(tk,'configure')){d.mode='conf';out.push('Enter configuration commands, one per line.  End with CNTL/Z.');return}if(mt(tk,'disable')||mt(tk,'exit')){d.mode='user';return}
  if(mt(tk,'reset -y')||mt(tk,'reset')){if(d.stp.next){d.stp.mode=d.stp.next;delete d.stp.next}out.push('','Rebooting...','',U('[tutor] El switch reinició con la configuración guardada.'));d.mode='user';return}
  out.push(E("% Invalid input detected at '^' marker."),U('[tutor] Para configurar: configure terminal.'));return}
 if(mt(tk,'end')){d.mode='priv';d.ctx=null;return}
 if(vFab(d,tk,line,env,out))return;
 if(mt(tk,'exit')){d.mode=d.mode==='conf'?'priv':'conf';d.ctx=null;return}
 if(d.mode==='if'&&vIf(d,tk,line,out,env))return;
 if(d.mode==='ospf'){const o=xOspf(d);if(a=mt(tk,'router-id *')){if(!ipok(a[1]))return bad(out,line);o.rid=a[1];ok();return}if(a=mt(tk,'area *')){if(!areaOk(a[1]))return bad(out,line);const x=aD(a[1]);if(!o.areas.includes(x))o.areas.push(x);ok();return}d.mode='conf'}
 if(a=mt(tk,'sys name *')){d.host=a[2];ok();return}
 if(a=mt(tk,'prompt *')){d.host=a[1];ok();return}
 if((a=mt(tk,'vlan create * name * type port-mstprstp *'))||(a=mt(tk,'vlan create * type port-mstprstp *'))){const id=+a[2];if(!(id>=2&&id<=4059)){out.push(E('% Invalid VLAN id: '+a[2]));return}if(d.vlans[id]&&d.vlans[id]!=='VLAN-'+id&&a.length===8){out.push(E('Error: VLAN '+id+' already exists'));return}d.vlans[id]=a.length===8?a[4]:(d.vlans[id]||'VLAN-'+id);ok();return}
 if(a=mt(tk,'vlan create *')){out.push(E('% Incomplete command.'),U('[tutor] En VOSS se indica el tipo: vlan create '+a[2]+' name NOMBRE type port-mstprstp 0'));return}
 if(a=mt(tk,'vlan name * *')){const id=+a[2];if(!d.vlans[id]){out.push(E('Error: VLAN '+id+' does not exist'));return}d.vlans[id]=a[3];ok();return}
 if(a=mt(tk,'vlan delete *')){const id=+a[2];if(id!==1)delete d.vlans[id];ok();return}
 if((a=mt(tk,'vlan members add * *'))||(a=mt(tk,'vlan members * *'))){const id=+a[a.length-2],ps=vPorts(a[a.length-1]);if(!d.vlans[id]){out.push(E('Error: VLAN '+id+' does not exist'),U('[tutor] Créala antes: vlan create '+id+' name NOMBRE type port-mstprstp 0'));return}if(!ps)return bp(a[a.length-1]);ps.forEach(g=>{const i=IF(d,g);if(i.mode==='trunk')i.allowed=[...new Set((i.allowed||[]).concat([id]))];else{i.mode='access';i.access=id}});ok();return}
 if(a=mt(tk,'vlan members remove * *')){const id=+a[3],ps=vPorts(a[4]);if(!ps)return bp(a[4]);ps.forEach(g=>{const i=IF(d,g);if(i.mode==='trunk'){i.allowed=(i.allowed||[]).filter(x=>x!==id);if(i.native===id)i.native=0}else if(i.access===id)i.access=0});ok();return}
 if(a=mt(tk,'vlan mlt * *')){const id=+a[2],n=+a[3];if(!d.vlans[id]){out.push(E('Error: VLAN '+id+' does not exist'));return}const Lg=LG(d,n);if(Lg.mode!=='trunk'){Lg.mode='trunk';Lg.allowed=[];Lg.native=0}Lg.allowed=[...new Set((Lg.allowed||[]).concat([id]))];ok();return}
 if((a=mt(tk,'mlt * enable'))||(a=mt(tk,'mlt * enable name *'))||(a=mt(tk,'mlt *'))){const Lg=LG(d,+a[1]);Lg.up=true;ok();return}
 if(a=mt(tk,'mlt * encapsulation dot1q')){const Lg=LG(d,+a[1]);if(Lg.mode!=='trunk'){Lg.mode='trunk';Lg.allowed=Lg.allowed||[];Lg.native=0}ok();return}
 if(a=mt(tk,'mlt * member *')){const n=+a[1],ps=vPorts(a[3]);if(!ps)return bp(a[3]);LG(d,n);ps.forEach(g=>{const i=IF(d,g);i.lagStatic=n;i.lag=n});ok();return}
 if(a=mt(tk,'interface gigabitethernet *')||mt(tk,'interface gigabitethernet * *')){const ps=vPorts(tk.slice(2).join(''));if(!ps)return bp(tk.slice(2).join(' '));d.ctx=ps;d.mode='if';return}
 if(a=mt(tk,'interface vlan *')){const v=+a[2];if(!d.vlans[v]){out.push(E('Error: VLAN '+v+' does not exist'));return}d.svi[v]=d.svi[v]||{ip:null,len:null,up:true};d.ctx=['Vl'+v];d.mode='if';return}
 if(a=mt(tk,'interface mlt *')){LG(d,+a[2]);d.ctx=['Po'+(+a[2])];d.mode='if';return}
 if((a=mt(tk,'ip route * * * weight *'))||(a=mt(tk,'ip route * * *'))){const len=m2l(a[3]);if(!ipok(a[2])||len==null||!ipok(a[4]))return bad(out,line);if(a[2]==='0.0.0.0'&&len===0){d.gw=a[4];ok();return}const z=Z(d),n=netO(a[2],len);if(!z.sr.some(s=>s.net===n&&s.len===len&&s.nh===a[4]))z.sr.push({net:n,len,nh:a[4]});ok();if(a.length<6)out.push(U('[tutor] En VOSS se acostumbra indicar el peso: ip route … weight 1.'));return}
 if(a=mt(tk,'no ip route * * *')){const len=m2l(a[4]);if(a[3]==='0.0.0.0'&&len===0)d.gw=null;else{const z=Z(d);z.sr=z.sr.filter(s=>!(s.net===netO(a[3],len||0)&&s.len===len&&s.nh===a[5]))}ok();return}
 if(mt(tk,'ip routing')){ok();return}
 if((a=mt(tk,'ip dhcp-relay fwd-path * *'))||(a=mt(tk,'ip dhcp-relay fwd-path * * enable'))){if(!ipok(a[3])||!ipok(a[4]))return bad(out,line);d.vfp=d.vfp||{};const kk=a[3]+'>'+a[4];d.vfp[kk]=a.length===6||!!d.vfp[kk];vRelaySync(d);ok();return}
 if(a=mt(tk,'boot config flags spanning-tree-mode *')){const m=/^r/i.test(a[4])?'rstp':'mstp';d.stp.next=m;ok();out.push('Warning: Please save the configuration and reboot the switch for this to take effect.');return}
 if((a=mt(tk,'spanning-tree rstp priority *'))||(a=mt(tk,'spanning-tree mstp priority *'))){const p=+a[3];if(!(p>=0&&p<=61440&&p%4096===0)){out.push(E('% Invalid priority: debe ser múltiplo de 4096 (0 a 61440)'));return}d.stp.prio.all=p;ok();if(a[1].toLowerCase()==='rstp'&&d.stp.mode!=='rstp')out.push(U('[tutor] El switch sigue en '+(d.stp.mode||'mstp').toUpperCase()+': para RSTP falta boot config flags spanning-tree-mode rstp, save config y reset.'));return}
 if(a=mt(tk,'router ospf enable')){xOspf(d).en=true;ok();return}
 if(mt(tk,'router ospf')){xOspf(d);d.mode='ospf';return}
 if(mt(tk,'ip dhcp-snooping enable')||mt(tk,'ip dhcp-snooping')){Z8(d).sn.on=true;ok();return}
 if((a=mt(tk,'radius server host * key * used-by eapol'))||(a=mt(tk,'radius server host * key *'))){if(!ipok(a[3]))return bad(out,line);const z=Z9(d);z.xr=Object.assign(z.xr||{},{ip:a[3],key:a[5]});xSync9(d);ok();return}
 if(mt(tk,'radius enable')){const z=Z9(d);z.xr=Object.assign(z.xr||{},{on:true});xSync9(d);ok();return}
 if(mt(tk,'eapol enable')){Z9(d).xe=true;xSync9(d);ok();return}
 if((a=mt(tk,'username add * level rwa enable'))||(a=mt(tk,'username add * level rwa'))){Z10(d).users[a[2]]=true;ok();out.push('Enter password : *******','Re-enter password : *******');return}
 if(mt(tk,'boot config flags sshd')||mt(tk,'ssh')){Z10(d).ssh=true;ok();return}
 if(mt(tk,'boot config flags telnetd')){Z10(d).telnet=true;ok();return}if(mt(tk,'no boot config flags telnetd')){Z10(d).telnet=false;ok();return}
 if((a=mt(tk,'ntp server * enable'))||(a=mt(tk,'ntp server *'))){if(!ipok(a[2]))return bad(out,line);const z=Z10(d);if(!z.ntp.includes(a[2]))z.ntp.push(a[2]);ok();return}
 if(mt(tk,'ntp')||mt(tk,'ntp enable')){Z10(d).ntpOn=true;ok();return}
 if(a=mt(tk,'syslog host * address *')){if(!ipok(a[4]))return bad(out,line);const z=Z10(d);z.vlog=z.vlog||{};z.vlog[a[2]]=Object.assign(z.vlog[a[2]]||{en:false},{ip:a[4]});xSync10(d);ok();return}
 if(a=mt(tk,'syslog host * enable')){const z=Z10(d);if(!(z.vlog||{})[a[2]]){out.push(E('Error: syslog host '+a[2]+' not configured'),U('[tutor] Primero: syslog host '+a[2]+' address <ip>'));return}z.vlog[a[2]].en=true;xSync10(d);ok();return}
 out.push(E("% Invalid input detected at '^' marker."),U('[tutor] Escribe ? para ver los comandos de este modo.'))}
function vIf(d,tk,line,out,env){let a;const C=d.ctx,ok=()=>{d.saved=false},isV=/^Vl/.test(C[0]),isM=/^Po/.test(C[0]);
 if(isV){const v=+C[0].slice(2),s=d.svi[v];
  if((a=mt(tk,'ip address * *'))||(a=mt(tk,'ip address *'))){let ip,len;const m=/^([\d.]+)\/(\d+)$/.exec(a[2]);if(m){ip=m[1];len=+m[2]}else{ip=a[2];len=a[3]?m2l(a[3]):null}if(!ipok(ip)||len==null){out.push(E('% Invalid IP address'));return 1}s.ip=ip;s.len=len;s.up=true;vRelaySync(d);ok();return 1}
  if(mt(tk,'ip dhcp-relay')){s.vr=true;vRelaySync(d);ok();return 1}if(mt(tk,'no ip dhcp-relay')){s.vr=false;vRelaySync(d);ok();return 1}
  if(a=mt(tk,'ip ospf area *')){if(!areaOk(a[3]))return 0;s.oa=aD(a[3]);const o=xOspf(d);if(s.oe)o.ifA[v]=s.oa;ok();return 1}
  if(mt(tk,'ip ospf enable')){s.oe=true;const o=xOspf(d);o.ifA[v]=s.oa||'0.0.0.0';ok();return 1}
  if(mt(tk,'ip ospf network passive')||mt(tk,'ip ospf passive-interface')){xOspf(d).ifP[v]=true;ok();return 1}
  if(mt(tk,'ip dhcp-snooping enable')||mt(tk,'ip dhcp-snooping')){const sn=Z8(d).sn;if(!sn.vlans.includes(v))sn.vlans.push(v);ok();if(!sn.on)out.push(U('[tutor] Falta activarlo de forma global: ip dhcp-snooping enable.'));return 1}
  if(mt(tk,'ip interface enable')||mt(tk,'no shutdown')){s.up=true;return 1}
  return 0}
 const each=f=>{C.forEach(g=>f(isM?LG(d,+g.slice(2)):IF(d,g),g));ok();return 1};
 if(isM){const Lg=LG(d,+C[0].slice(2));if(a=mt(tk,'lacp enable key *')){Lg.lacp='active';Lg.key=+a[3];vMltSync(d);ok();return 1}if(mt(tk,'lacp enable')){Lg.lacp='active';vMltSync(d);ok();return 1}if(a=mt(tk,'lacp key *')){Lg.key=+a[2];vMltSync(d);ok();return 1}if(mt(tk,'encapsulation dot1q')){if(Lg.mode!=='trunk'){Lg.mode='trunk';Lg.allowed=Lg.allowed||[];Lg.native=0}ok();return 1}if(mt(tk,'no shutdown')){Lg.up=true;return 1}return 0}
 if(mt(tk,'no shutdown'))return each(i=>i.up=true);if(mt(tk,'shutdown'))return each(i=>i.up=false);
 if((a=mt(tk,'name *'))||(a=mt(tk,'name **')))return each(i=>i.desc=a[1]);
 if(mt(tk,'encapsulation dot1q'))return each(i=>{if(i.mode!=='trunk'){const v=i.access||1;i.mode='trunk';i.pvid=v;i.allowed=[v];i.native=i.utd?v:0}});
 if(mt(tk,'no encapsulation dot1q'))return each(i=>{if(i.mode==='trunk'){i.mode='access';i.access=i.pvid||1;i.allowed=null;i.native=1}});
 if(a=mt(tk,'default-vlan-id *')){const v=+a[1];if(!d.vlans[v]){out.push(E('Error: VLAN '+v+' does not exist'));return 1}return each(i=>{if(i.mode==='trunk'){i.pvid=v;i.native=i.utd?v:0;if(!(i.allowed||[]).includes(v))out.push(U('[tutor] Ojo: el puerto no es miembro de la VLAN '+v+'. Agrégalo con vlan members add '+v+' …'))}else i.access=v})}
 if(mt(tk,'untag-port-default-vlan enable')||mt(tk,'untag-port-default-vlan'))return each(i=>{i.utd=true;if(i.mode==='trunk')i.native=i.pvid||1});
 if(mt(tk,'no untag-port-default-vlan'))return each(i=>{i.utd=false;if(i.mode==='trunk')i.native=0});
 if(a=mt(tk,'lacp key * aggregation enable'))return each(i=>{i.lacpKey=+a[2];i.lacpAgg=true;vMltSync(d)});
 if(a=mt(tk,'lacp key *'))return each(i=>{i.lacpKey=+a[2];vMltSync(d)});
 if(mt(tk,'lacp aggregation enable'))return each(i=>{i.lacpAgg=true;vMltSync(d)});
 if(mt(tk,'lacp enable'))return each(i=>{i.lacpOn=true;vMltSync(d)});
 if(mt(tk,'no lacp enable'))return each(i=>{i.lacpOn=false;vMltSync(d)});
 if(a=mt(tk,'spanning-tree bpduguard enable'))return each(i=>i.bpg=true);
 if(a=mt(tk,'mac-security limit-learning max-addrs *')){const n=+a[3];return each((i,g)=>{const x=Z8(d).ps[g]=Z8(d).ps[g]||{on:false,max:1};x.max=n})}
 if(mt(tk,'mac-security limit-learning enable'))return each((i,g)=>{const x=Z8(d).ps[g]=Z8(d).ps[g]||{on:false,max:1};x.on=true});
 if(mt(tk,'ip dhcp-snooping trusted'))return each((i,g)=>{const s=Z8(d).sn;if(!s.trust.includes(g))s.trust.push(g)});
 if(mt(tk,'no ip dhcp-snooping trusted'))return each((i,g)=>{const s=Z8(d).sn;s.trust=s.trust.filter(x=>x!==g)});
 if(mt(tk,'poe poe-shutdown'))return each((i,g)=>{const z=Z9(d);if(!z.poeoff.includes(g))z.poeoff.push(g)});
 if(mt(tk,'no poe poe-shutdown'))return each((i,g)=>{const z=Z9(d);z.poeoff=z.poeoff.filter(x=>x!==g)});
 if(mt(tk,'eapol status auto'))return each((i,g)=>{Z9(d).dif[g]={on:true};if(!Z9(d).xe)out.push(U('[tutor] Falta activarlo de forma global: eapol enable.'))});
 if(mt(tk,'eapol status authorized'))return each((i,g)=>{delete Z9(d).dif[g]});
 return 0}
function vShow(d,w,env,out){const k=(...p)=>p.every((x,i)=>w[i]&&x.startsWith(w[i]))&&w.length===p.length,T0=['','************************************************************************************','                Command Execution Time: Mon Dec 07 10:12:31 2026 CST','************************************************************************************',''];
 if(d.mode==='user'&&!/^(vlan|interfaces|sys|software)/.test(w[0]||'')){out.push(E("% Invalid input detected at '^' marker."),U('[tutor] Primero enable.'));return}
 const vp=g=>pn('voss',g);
 if(vFabShow(d,w,env,out,T0))return;
 if(k('vlan','basic')||k('vlan')){d.ran.vlan=1;out.push(...T0,'================================================================================','                                   Vlan Basic','================================================================================','VLAN                                    MSTP','ID    NAME             TYPE             INST_ID PROTOCOLID   SUBNETADDR      SUBNETMASK      VRFID','--------------------------------------------------------------------------------',...Object.keys(d.vlans).map(Number).sort((a,b)=>a-b).map(v=>String(v).padEnd(6)+(v===1?'Default':d.vlans[v]).slice(0,16).padEnd(17)+'byPort'.padEnd(17)+'0'.padEnd(8)+'none'.padEnd(13)+'N/A'.padEnd(16)+'N/A'.padEnd(16)+'0'));return}
 if(k('vlan','members')){d.ran.vlan=1;out.push(...T0,'================================================================================','                                  Vlan Port','================================================================================','VLAN PORT                                  ACTIVE','ID   MEMBER                                MEMBER','--------------------------------------------------------------------------------');for(const v of Object.keys(d.vlans).map(Number).sort((a,b)=>a-b)){const ps=ALLG.filter(g=>{const i=d.ifs[g];if(!i)return v===1;const t=i.lag!=null&&d.lags[i.lag]||i;return t.mode==='trunk'?(t.allowed||[]).includes(v):t.access===v}).map(vp);out.push(String(v).padEnd(5)+(ps.join(',')||'-').slice(0,37).padEnd(38)+(ps.filter((_,i)=>1).join(',')||'-').slice(0,30))}return}
 if(k('interfaces','gigabitethernet','vlan')){d.ran.ifs=1;out.push(...T0,'================================================================================','                                  Port Vlans','================================================================================','PORT     DISCARD  DISCARD   DEFAULT  VLANIDS','NUM      TAGGED   UNTAGGED  VLANID','--------------------------------------------------------------------------------');for(const g of ALLG){const i=RI(d,g),t=i.lag!=null&&d.lags[i.lag]||i;out.push(vp(g).padEnd(9)+'false'.padEnd(9)+'false'.padEnd(10)+String(t.mode==='trunk'?(t.pvid||t.native||1):(t.access||1)).padEnd(9)+(t.mode==='trunk'?(t.allowed||[]).join(','):String(t.access||1)))}return}
 if(k('interfaces','gigabitethernet')||k('interfaces','gigabitethernet','name')||k('interfaces')){d.ran.ifs=1;out.push(...T0,'================================================================================','                                  Port Interface','================================================================================','PORT                            LINK  PORT           PHYSICAL          STATUS','NUM      INDEX DESCRIPTION      TRAP  LOCK     MTU   ADDRESS           ADMIN  OPERATE','--------------------------------------------------------------------------------',...ALLG.map((g,n)=>{const i=RI(d,g),u=i.up&&env.cabled(d.name,g);return vp(g).padEnd(9)+String(192+n).padEnd(6)+(i.desc||(g[0]==='T'?'10GbSFP':'GbicTx')).slice(0,16).padEnd(17)+'true'.padEnd(6)+'false'.padEnd(9)+'1950'.padEnd(6)+('00:51:00:a1:00:'+n.toString(16).padStart(2,'0')).padEnd(18)+(i.up?'up':'down').padEnd(7)+(u?'up':'down')}));return}
 if(k('running-config')){out.push('Preparing to Display Configuration...','#','# config-file-version 1','#','prompt "'+d.host+'"');if(d.stp.next||d.stp.mode==='rstp')out.push('boot config flags spanning-tree-mode '+(d.stp.next||d.stp.mode));
  Object.keys(d.vlans).map(Number).filter(v=>v!==1).forEach(v=>{out.push('vlan create '+v+' name "'+d.vlans[v]+'" type port-mstprstp 0');const ps=ALLG.filter(g=>{const i=d.ifs[g];if(!i||i.lag!=null)return false;return i.mode==='trunk'?(i.allowed||[]).includes(v):i.access===v}).map(vp);if(ps.length)out.push('vlan members '+v+' '+ps.join(',')+' portmember')});
  for(const[n,Lg]of Object.entries(d.lags)){out.push('mlt '+n+' enable','mlt '+n+' encapsulation dot1q');(Lg.allowed||[]).forEach(v=>out.push('vlan mlt '+v+' '+n));if(Lg.lacp)out.push('interface mlt '+n,'lacp enable key '+(Lg.key||n),'exit')}
  for(const g of ALLG){const i=d.ifs[g];if(!i)continue;const L=[];if(i.mode==='trunk')L.push('encapsulation dot1q');if(i.desc)L.push('name "'+i.desc+'"');if(i.mode==='trunk'&&i.pvid)L.push('default-vlan-id '+i.pvid);if(i.utd)L.push('untag-port-default-vlan enable');if(i.lacpKey!=null)L.push('lacp key '+i.lacpKey+(i.lacpAgg?' aggregation enable':''));if(i.lacpOn)L.push('lacp enable');if(!i.up)L.push('shutdown');if(L.length)out.push('interface GigabitEthernet '+vp(g),...L,'exit')}
  if(d.stp.prio.all!=null)out.push('spanning-tree '+(d.stp.mode==='rstp'?'rstp':'mstp')+' priority '+d.stp.prio.all);
  for(const[v,s]of Object.entries(d.svi)){if(!s.ip)continue;out.push('interface vlan '+v,'ip address '+s.ip+' '+l2m(s.len));if(s.vr)out.push('ip dhcp-relay');out.push('exit')}
  if(d.gw)out.push('ip route 0.0.0.0 0.0.0.0 '+d.gw+' weight 1');for(const[kk,en]of Object.entries(d.vfp||{})){const[a1,b1]=kk.split('>');out.push('ip dhcp-relay fwd-path '+a1+' '+b1,...(en?['ip dhcp-relay fwd-path '+a1+' '+b1+' enable']:[]))}
  out.push(...xCfgExtra(d));return}
 if(k('spanning-tree','rstp','status')||k('spanning-tree','mstp','status')||k('spanning-tree','rstp','config')||k('spanning-tree','mstp','config')||k('spanning-tree','config')){d.ran.stp=1;const r=xStpRoot(d,env),me=prioOf(d,10);out.push(...T0,'================================================================================','                    '+(d.stp.mode==='rstp'?'RSTP':'MSTP CIST')+' Status Information','================================================================================','Bridge Address        : '+macX(d.name),'Bridge Priority       : '+me+' (0x'+me.toString(16)+')','Designated Root       : '+(prioOf(r,10)/4096|0).toString(16)+'0:00:'+macX(r.name),'Root Priority         : '+prioOf(r,10),'Root Port             : '+(r===d?'cpp':'(hacia '+r.name+')'),r===d?'Este switch es el root bridge.':'Root bridge: '+r.name);return}
 if(k('mlt')||k('lacp','interface')||k('lacp')||k('lacp','interface','gigabitethernet')){d.ran.lacp=1;out.push(...T0,'================================================================================','                                  Mlt Info','================================================================================','                                         PORT       MLT     MLT       PORT         VLAN','MLTID IFINDEX NAME             TYPE      ADMIN      CURRENT  MEMBERS      IDS','--------------------------------------------------------------------------------');for(const[n,Lg]of Object.entries(d.lags)){const ms=ALLG.filter(g=>d.ifs[g]&&d.ifs[g].lag===+n),up=ms.some(g=>lagUpPair(d,g,env));out.push(String(n).padEnd(6)+String(6143+ +n).padEnd(8)+('MLT-'+n).padEnd(17)+(Lg.mode==='trunk'?'trunk':'access').padEnd(10)+(Lg.lacp?'norm':'smlt').padEnd(11)+(up?'norm':'down').padEnd(9)+(ms.map(vp).join(',')||'null').padEnd(13)+((Lg.allowed||[]).join(',')||'null'))}if(!Object.keys(d.lags).length)out.push('(sin MLT)');return}
 if(k('ip','route')){d.ran.route=1;const R=rt3(d),X=z7routes(d);out.push(...T0,'================================================================================','                     IP Route - GlobalRouter','================================================================================','    DST           MASK            NEXT            NH VRF/ISID  COST  INTER TYPE PROT AGE PRF','                                                                       FACE','--------------------------------------------------------------------------------');if(d.gw)out.push('0.0.0.0'.padEnd(14)+'0.0.0.0'.padEnd(16)+d.gw.padEnd(16)+'GlobalRouter'.padEnd(13)+'1     -     IB   STAT 0   5');R.forEach(r=>out.push(r.net.padEnd(14)+l2m(r.len).padEnd(16)+r.ip.padEnd(16)+'-'.padEnd(13)+'1     '+r.via.replace(/^vlan/i,'').padEnd(6)+'DB   LOC  0   0'));X.forEach(r=>out.push(r.net.padEnd(14)+l2m(r.len).padEnd(16)+r.nh.padEnd(16)+'GlobalRouter'.padEnd(13)+(r.k==='S'?'1     -     IB   STAT 0   5':'2     -     IB   OSPF 0   20')));return}
 if(k('ip','interface')||k('ip','interface','vrf')){d.ran.ip=1;out.push(...T0,'================================================================================','                                 IP Interface - GlobalRouter','================================================================================','INTERFACE       IP              NET             BCASTADDR  REASM   VLAN   BROUTER  IPSEC   IPSEC','                ADDRESS         MASK            FORMAT     MAXSIZE ID      PORT    STATE   OPER','--------------------------------------------------------------------------------',...Object.keys(d.svi).filter(v=>d.svi[v].ip).map(v=>{const s=d.svi[v];return('Vlan'+v).padEnd(16)+s.ip.padEnd(16)+l2m(s.len).padEnd(16)+'ones'.padEnd(11)+'1500'.padEnd(8)+String(v).padEnd(7)+'false'.padEnd(9)+'disable'}));return}
 if(k('ip','ospf','neighbor')||k('ip','ospf','neighbors')){d.ran.ospf=1;const me=z7i(d),N=z7nb(d),why=N.length?'':z7why(d);if(!me.on){out.push(U('[tutor] '+(why||'OSPF no está activo: router ospf enable.')));return}out.push(...T0,'================================================================================','                   OSPF Neighbors - GlobalRouter','================================================================================','INTERFACE       NBRROUTERID     NBRIPADDR       PRIO_STATE  RTXQLEN PERMANENCE','--------------------------------------------------------------------------------',...N.map(n=>d.svi[n.my.vid].ip.padEnd(16)+n.rid.padEnd(16)+n.ip.padEnd(16)+'1   Full'.padEnd(12)+'0'.padEnd(8)+'Dynamic'),'','Total ospf neighbors: '+N.length);if(why)out.push(U('[tutor] Sin vecinos. '+why));return}
 if(w[0]==='mac-security'||w[0]==='interfaces'&&w.includes('mac-security')){d.ran.ps=1;out.push(...T0,'PORT   LIMIT-LEARNING  MAX-ADDRS',...Object.entries(Z8R(d).ps).map(([g,x])=>vp(g).padEnd(7)+(x.on?'enable':'disable').padEnd(16)+x.max));return}
 if(w[0]==='ip'&&w[1]&&'dhcp-snooping'.startsWith(w[1])){d.ran.snoop=1;const s=Z8R(d).sn;out.push(...T0,'DHCP Snooping: '+(s.on?'enabled':'disabled'),'VLANs: '+(s.vlans.join(', ')||'-'),'Trusted ports: '+(s.trust.map(vp).join(', ')||'-'));return}
 if(k('poe-port-status')||k('poe-main-status')){d.ran.poe=1;const z=Z9R(d);out.push(...T0,'PORT  ADMIN    CURRENT       CLASSIFICATION  DETECTION','NUM   STATUS   STATUS','----------------------------------------------------------------',...['Gi0/1','Gi0/2','Gi0/3','Gi0/4'].map(g=>{const off=z.poeoff.includes(g),ap=g==='Gi0/3'&&env.cabled(d.name,g);return vp(g).padEnd(6)+(off?'Disable':'Enable').padEnd(9)+(off?'Disabled':ap?'Delivering':'Searching').padEnd(14)+(ap&&!off?'4':'0').padEnd(16)+'802.3at'}));return}
 if(k('eapol','port')||k('eapol')||k('radius-server')){d.ran.dot1x=1;const z=Z9R(d),r=z.xr||{};out.push(...T0,'EAPoL global: '+(z.xe?'enabled':'disabled'),'RADIUS: '+(r.on?'enabled':'disabled')+'  host '+(r.ip||'-')+' key '+(r.key?'****':'-'),'PORT   ADMIN-STATUS',...Object.keys(z.dif||{}).map(g=>vp(g).padEnd(7)+'auto'));return}
 if(k('ssh','global')){d.ran.ssh=1;out.push(...T0,'SSH Server: '+(Z10R(d).ssh?'enabled':'disabled'));return}
 if(k('ntp')){d.ran.ntp=1;const z=Z10R(d);out.push(...T0,'NTP Status: '+(z.ntpOn?'Enabled':'Disabled'),...z.ntp.map(ip=>'  server '+ip));return}
 if(k('syslog')){const z=Z10R(d);out.push(...T0,...Object.entries(z.vlog||{}).map(([i,h])=>'host '+i+': '+(h.ip||'-')+' '+(h.en?'enabled':'disabled')));return}
 if(k('sys-info')||k('software')){out.push(...T0,'Sys Name      : '+d.host,'Software      : 9.4.0.0 (Fabric Engine)');return}
 out.push(E("% Invalid input detected at '^' marker."),U('[tutor] Prueba: show vlan basic, show interfaces gigabitEthernet, show running-config, show spanning-tree rstp status, show mlt, show ip route, show ip ospf neighbor.'))}

function xCfgExtra(d){const r=[],z7=ZR(d),o=z7.o,X=d.v==='exos',z8=Z8R(d),z9=Z9R(d),z10=Z10R(d),P=g=>pn(d.v,g),N=v=>X?xName(d,v):v;
 for(const s of z7.sr||[])r.push(X?'configure iproute add '+s.net+'/'+s.len+' '+s.nh:'ip route '+s.net+' '+l2m(s.len)+' '+s.nh+' weight 1');
 if(o){if(X){if(o.rid)r.push('configure ospf routerid '+o.rid);for(const a of o.areas.filter(a=>a!=='0.0.0.0'))r.push('create ospf area '+a);for(const[v,a]of Object.entries(o.ifA||{}))r.push('configure ospf add vlan '+N(v)+' area '+a+((o.ifP||{})[v]?' passive':''));if(o.en)r.push('enable ospf')}
  else{if(o.en)r.push('router ospf enable');if(o.rid)r.push('router ospf','router-id '+o.rid,'exit');for(const[v,a]of Object.entries(o.ifA||{}))r.push('interface vlan '+v,'ip ospf area '+a,'ip ospf enable',...((o.ifP||{})[v]?['ip ospf network passive']:[]),'exit')}}
 for(const[g,x]of Object.entries(z8.ps||{}))if(x.on)r.push(X?'configure ports '+P(g)+' vlan '+N(RI(d,g).access||1)+' limit-learning '+x.max:'interface gigabitEthernet '+P(g)+'\nmac-security limit-learning max-addrs '+x.max+'\nmac-security limit-learning enable\nexit');
 if(z8.sn&&z8.sn.on){for(const v of z8.sn.vlans)r.push(X?'enable ip-security dhcp-snooping vlan '+N(v)+' ports all violation-action drop-packet':'interface vlan '+v+'\nip dhcp-snooping enable\nexit');if(!X)r.push('ip dhcp-snooping enable');for(const g of z8.sn.trust)r.push(X?'configure trusted-ports '+P(g)+' trust-for dhcp-server':'interface gigabitEthernet '+P(g)+'\nip dhcp-snooping trusted\nexit')}
 for(const g of z9.poeoff||[])r.push(X?'disable inline-power ports '+P(g):'interface gigabitEthernet '+P(g)+'\npoe poe-shutdown\nexit');
 const xr=z9.xr||{};if(xr.ip)r.push(X?'configure radius netlogin primary server '+xr.ip+' 1812':'radius server host '+xr.ip+' key **** used-by eapol');if(X&&xr.key)r.push('configure radius netlogin primary shared-secret encrypted ****');if(xr.on)r.push(X?'enable radius netlogin':'radius enable');if(X&&z9.xd)r.push('enable netlogin dot1x');if(!X&&z9.xe)r.push('eapol enable');
 for(const g of Object.keys(z9.dif||{}))r.push(X?'enable netlogin ports '+P(g)+' dot1x':'interface gigabitEthernet '+P(g)+'\neapol status auto\nexit');
 for(const u of Object.keys(z10.users||{}))r.push(X?'create account admin '+u+' encrypted "****"':'username add '+u+' level rwa');if(z10.ssh)r.push(X?'enable ssh2':'boot config flags sshd');if(X&&z10.telnet===false)r.push('disable telnet');
 for(const ip of z10.ntp||[])r.push(X?'configure ntp server add '+ip:'ntp server '+ip+' enable');if(z10.ntpOn)r.push(X?'enable ntp':'ntp');
 if(X)for(const ip of z10.slog||[])r.push('configure syslog add '+ip+' local0',...((z10.slogEn||[]).includes(ip)?['enable log target syslog '+ip+' local0']:[]));else for(const[i,h]of Object.entries(z10.vlog||{}))r.push('syslog host '+i+' address '+h.ip,...(h.en?['syslog host '+i+' enable']:[]));
 return r.join('\n').split('\n')}

// ---------- ejecutar ----------
export function run(d,line,env){line=line.trim();const out=[];if(d.pend){const P=d.pend;d.pend=null;d.hist.push(line);if(/^(y|yes|s|si|sí|)$/i.test(line)){P.f(out)}else out.push('Cancelado.');return out}if(!line)return out;d.hist.push(line);
 if(line==='?'||/\s\?$/.test(line))return help(d);
 try{if(d.v==='exos'){exos(d,line,env,out);return out}if(d.v==='voss'){voss(d,line,env,out);return out}if(z10run(d,line,env,out))return out;if(z9run(d,line,env,out))return out;if(z8run(d,line,env,out))return out;if(z7run(d,line,env,out))return out;if(d.v==='cisco')cisco(d,line,env,out);else if(d.v==='aruba')aruba(d,line,env,out);else junos(d,line,env,out)}catch(e){out.push(E('% Error interno: '+e.message))}
 return out}
function help(d){const H={cisco:{exec:['enable','show interfaces status','show vlan brief'],priv:['configure terminal','show running-config','show vlan brief','show interfaces status','show interfaces trunk','show ip interface brief','show ip route','show spanning-tree','show etherchannel summary','write memory','disable'],conf:['hostname <nombre>','vlan <id>','interface <puerto>','interface range <puertos>','interface vlan <id>','interface port-channel <n>','ip routing','ip route 0.0.0.0 0.0.0.0 <ip>','ip default-gateway <ip>','spanning-tree mode rapid-pvst','spanning-tree vlan <lista> priority <n>','spanning-tree vlan <lista> root primary','end','do <comando>'],vlan:['name <nombre>','exit'],if:['switchport mode access|trunk','switchport access vlan <id>','switchport trunk allowed vlan <lista>','switchport trunk native vlan <id>','channel-group <n> mode active|passive|on','description <texto>','shutdown / no shutdown','ip address <ip> <máscara>','ip helper-address <ip>','exit','end']},
 aruba:{priv:['configure terminal','show running-config','show vlan','show interface brief','show lacp interfaces','show spanning-tree','show ip interface brief','show ip route','write memory'],conf:['hostname <nombre>','vlan <id>','interface <1/1/N>','interface lag <n>','interface vlan <id>','ip route 0.0.0.0/0 <gateway>','dhcp-relay','spanning-tree','spanning-tree priority <0-15>','end'],vlan:['name <nombre>','exit'],if:['no shutdown','vlan access <id>','vlan trunk native <id>','vlan trunk allowed <lista>','lag <n>','lacp mode active|passive','description <texto>','ip address <ip>/<prefijo>','ip helper-address <ip>','exit','end']},
 exos:{x:['show vlan','show ports no-refresh','show configuration','show stpd s0','show sharing','show iproute','show ospf neighbor','configure snmp sysName <nombre>','create vlan <NOMBRE> tag <id>','configure vlan <NOMBRE> add ports <lista> untagged|tagged','configure vlan <NOMBRE> delete ports <lista>','configure ports <lista> display-string <texto>','enable|disable ports <lista>','configure vlan <NOMBRE> ipaddress <ip>/<prefijo>','enable ipforwarding','configure iproute add default <gateway>','configure iproute add <red>/<prefijo> <gateway>','configure stpd s0 mode dot1w','configure stpd s0 priority <0…61440>','enable sharing <maestro> grouping <lista> lacp','configure bootprelay add <ip> · enable bootprelay','configure ospf routerid <ip> · configure ospf add vlan <NOMBRE> area 0.0.0.0 [passive] · enable ospf','save configuration']},
 voss:{user:['enable','show vlan basic'],priv:['configure terminal','show running-config','show vlan basic','show vlan members','show interfaces gigabitEthernet','show spanning-tree rstp status','show mlt','show ip route','show ip interface','show ip ospf neighbor','save config'],conf:['sys name <nombre>','vlan create <id> name <NOMBRE> type port-mstprstp 0','vlan members add <id> <puertos>','vlan members remove <id> <puertos>','vlan mlt <id> <mlt>','interface gigabitEthernet <1/N>','interface vlan <id>','interface mlt <n>','mlt <n> enable · mlt <n> encapsulation dot1q','ip route 0.0.0.0 0.0.0.0 <gateway> weight 1','ip dhcp-relay fwd-path <ip-agente> <servidor> enable','spanning-tree rstp priority <0…61440>','router ospf enable · router ospf','spbm · router isis · router isis enable','vlan create <id> name <n> type spbm-bvlan','vlan i-sid <vlan> <i-sid>','virtual-ist peer-ip <ip> vlan <id>','lacp smlt-sys-id <mac>','mlt <n> member <puertos>','end','save config'],if:['(en interface mlt) isis · isis spbm 1 · isis enable · smlt','no shutdown','name <texto>','encapsulation dot1q','default-vlan-id <id>','untag-port-default-vlan enable','lacp key <k> aggregation enable · lacp enable','(en interface mlt) lacp enable key <k>','(en interface vlan) ip address <ip> <máscara> · ip dhcp-relay · ip ospf area · ip ospf enable','exit','end'],ospf:['router-id <ip>','exit'],isis:['system-id <xxxx.xxxx.xxxx>','manual-area <área>','spbm 1','spbm 1 nick-name <x.xx.xx>','spbm 1 b-vid <lista> primary <vid>','spbm 1 smlt-peer-system-id <id del peer>','spbm 1 smlt-virtual-bmac <mac>','exit']},
 juniper:{op:['configure','show interfaces terse','show vlans','show configuration','show lacp interfaces','show route','show spanning-tree bridge'],cfg:['set system host-name <nombre>','set vlans <NOMBRE> vlan-id <id>','set interfaces <puerto> unit 0 family ethernet-switching interface-mode access|trunk','set interfaces <puerto> unit 0 family ethernet-switching vlan members <vlan>','set interfaces <puerto> native-vlan-id <id>','set interfaces irb unit <id> family inet address <ip>/<prefijo>','set vlans <NOMBRE> l3-interface irb.<id>','set routing-options static route 0.0.0.0/0 next-hop <ip>','set forwarding-options dhcp-relay server-group <NOMBRE> <ip>','set forwarding-options dhcp-relay active-server-group <NOMBRE>','set forwarding-options dhcp-relay group <NOMBRE> interface irb.<id>','set protocols rstp bridge-priority <4k…>','set chassis aggregated-devices ethernet device-count <n>','set interfaces <puerto> ether-options 802.3ad ae<n>','set interfaces ae<n> aggregated-ether-options lacp active','delete <ruta>','commit','run show …','exit']}};
 const k=d.v==='cisco'?(d.mode==='range'?'if':d.mode):d.mode;return[U('Comandos disponibles aquí:')].concat((H[d.v][k]||[]).map(x=>'  '+x))}
function dirty(d){d.saved=false}
/* ===== Cisco IOS ===== */
function cisco(d,line,env,out){env0=env;let tk=toks(line),a;
 if(d.mode!=='exec'&&d.mode!=='priv'&&(a=mt(tk,'do **')))return cShow(d,a[1],env,out,true);
 if(d.mode==='exec'){if(mt(tk,'enable'))return d.mode='priv';if(a=mt(tk,'show **'))return cShow(d,a[1],env,out);if(mt(tk,'exit|logout'))return;if(mt(tk,'configure terminal')||mt(tk,'configure')){out.push(E('% Invalid input detected at \'^\' marker.'),U('[tutor] Primero entra al modo privilegiado con enable (el prompt cambia de > a #).'));return}return bad(out,line)}
 if(d.mode==='priv'&&(a=mt(tk,'switch * renumber *'))){const o=+a[1],n=+a[3];if(!(o>=1&&o<=8)||!(n>=1&&n<=8)){out.push(E('% Invalid input'));return}out.push('WARNING: Changing the switch number may result in a configuration change for that switch.','The interface configuration associated with the old switch number will remain as a provisioned configuration.','New Switch Number will be effective after next reboot. Do you want to continue?[y/n]? [yes]: ');d.pend={f:()=>{d.svl.num=n}};return}
 if(d.mode==='priv'){if(a=mt(tk,'switch * priority *')){const n=+a[1],p=+a[3];if(!(n>=1&&n<=8)||!(p>=1&&p<=15)){out.push(E('% Invalid input'),U('[tutor] Prioridad de 1 a 15; gana la más alta.'));return}out.push('Changing the Switch Priority of Switch Number '+n+' to '+p,'Do you want to continue?[y/n]? [yes]: ');d.pend={f:o=>{d.swp[n]=p;o.push('New Priority has been set successfully')}};return}
   if(mt(tk,'reload')){if(!d.saved){out.push(U('[tutor] Hay cambios sin guardar: con reload se perderían. Primero write memory.'));return}out.push('Proceed with reload? [confirm]');d.pend={f:o=>{if(d.svl.dom!=null)d.svl.rel=true;o.push('','%SYS-5-RELOAD: Reload requested by console.','…','Press RETURN to get started.',U('[tutor] El equipo reinició'+(d.svl.dom!=null?' con StackWise Virtual activo.':'.')))}};return}
   if(mt(tk,'configure terminal')||mt(tk,'configure')){out.push('Enter configuration commands, one per line.  End with CNTL/Z.');return d.mode='conf'}
  if(a=mt(tk,'show **'))return cShow(d,a[1],env,out);if(mt(tk,'write memory')||mt(tk,'write')||mt(tk,'copy running-config startup-config')){out.push('Building configuration...','[OK]');d.saved=true;return}
  if(mt(tk,'disable'))return d.mode='exec';if(mt(tk,'exit|logout'))return d.mode='exec';if(mt(tk,'enable'))return;return bad(out,line)}
 if(mt(tk,'end')){d.mode='priv';d.ctx=null;return}
 if(mt(tk,'exit')){d.mode=d.mode==='conf'?'priv':'conf';d.ctx=null;return}
 if(d.mode==='vlan'&&(a=mt(tk,'name *'))){d.vlans[d.ctx]=a[1];dirty(d);return}
 if(d.mode==='svl'&&(a=mt(tk,'domain *'))){d.svl.dom=+a[1];dirty(d);return}
 if((d.mode==='if'||d.mode==='range')&&cIf(d,tk,out))return;
 if(cConf(d,tk,out,line))return;
 return bad(out,line)}
function bad(out,line){out.push(E('% Invalid input detected at \'^\' marker.'),U('[tutor] Revisa la ortografía o escribe ? para ver los comandos de este modo.'))}
function cConf(d,tk,out,line){let a;
 if(a=mt(tk,'hostname *')){d.host=a[1];dirty(d);d.mode='conf';return 1}
 if(mt(tk,'stackwise-virtual')){d.mode='svl';dirty(d);return 1}
 if(a=mt(tk,'switch * priority *')){out.push(E('% Invalid input detected at \'^\' marker.'),U('[tutor] En Catalyst 9300 la prioridad del stack se cambia en modo privilegiado (#), no en configuración: sal con end.'));return 1}
 if(a=mt(tk,'vlan *')){const l=plist(a[1]);if(!l){out.push(E('% Invalid input'));return 1}l.forEach(v=>{if(!d.vlans[v])d.vlans[v]='VLAN'+String(v).padStart(4,'0')});d.mode='vlan';d.ctx=l[0];dirty(d);return 1}
 if(a=mt(tk,'no vlan *')){(plist(a[2])||[]).forEach(v=>{if(v!==1)delete d.vlans[v]});dirty(d);return 1}
 if(a=mt(tk,'interface range **')){const r=a[2].replace(/\s+/g,''),m=/^([a-z]+)0\/(\d+)-(?:[a-z]+0\/)?(\d+)$/i.exec(r);if(!m){out.push(E('% Invalid input'));return 1}const L=[];for(let n=+m[2];n<=+m[3];n++){const g=pif('cisco',m[1]+'0/'+n);if(!g){out.push(E('% Invalid input'));return 1}L.push(g)}d.ctx=L;d.mode='range';return 1}
 if(a=mt(tk,'interface **')){const g=pif('cisco',a[1]);if(!g){out.push(E('% Invalid input detected at \'^\' marker.'),U('[tutor] En este switch los puertos son g0/1 … g0/24 y te0/1 … te0/4.'));return 1}
  if(/^Po/.test(g))LG(d,+g.slice(2));if(/^Vl/.test(g)){const v=+g.slice(2);d.svi[v]=d.svi[v]||{ip:null,len:null,up:false}}d.ctx=[g];d.mode='if';return 1}
 if(mt(tk,'ip routing')){d.iprt=1;dirty(d);d.mode='conf';return 1}if(mt(tk,'no ip routing')){d.iprt=0;dirty(d);d.mode='conf';return 1}
 if(a=mt(tk,'ip route 0.0.0.0 0.0.0.0 *')){if(!ipok(a[4])){out.push(E('% Invalid input'));return 1}d.gw=a[4];dirty(d);d.mode='conf';if(!d.iprt)out.push(U('[tutor] Sin ip routing esta ruta no se usa para rutear: en un switch que solo se administra se usa ip default-gateway.'));return 1}
 if(a=mt(tk,'ip default-gateway *')){if(!ipok(a[2])){out.push(E('% Invalid input'));return 1}d.gw=a[2];dirty(d);d.mode='conf';if(d.iprt)out.push(U('[tutor] Con ip routing encendido, ip default-gateway no se usa: la salida se pone con ip route 0.0.0.0 0.0.0.0 <siguiente salto>.'));return 1}
 if(a=mt(tk,'spanning-tree mode *')){const m=['pvst','rapid-pvst','mst'].find(x=>x.startsWith(a[2].toLowerCase()));if(!m){out.push(E('% Invalid input'));return 1}d.stp.mode=m;dirty(d);d.mode='conf';return 1}
 if(a=mt(tk,'spanning-tree vlan * priority *')){const l=plist(a[2]),p=+a[4];if(!l||p%4096||p<0||p>61440){out.push(E('% Bridge Priority must be in increments of 4096.'),E('% Allowed values are: 0 4096 8192 … 61440'));return 1}l.forEach(v=>d.stp.prio[v]=p);dirty(d);d.mode='conf';return 1}
 if(a=mt(tk,'spanning-tree vlan * root primary')){const l=plist(a[2]);if(!l){out.push(E('% Invalid input'));return 1}l.forEach(v=>d.stp.prio[v]=24576);dirty(d);d.mode='conf';return 1}
 return 0}
function cIf(d,tk,out){let a;const C=d.ctx;const each=f=>{C.forEach(g=>{if(/^Po/.test(g))f(LG(d,+g.slice(2)),g);else if(/^Gi|^Te/.test(g))f(IF(d,g),g)});dirty(d);return 1};const isV=/^Vl/.test(C[0]);
 if(isV){const s=d.svi[+C[0].slice(2)];if(a=mt(tk,'ip helper-address *')){if(!ipok(a[2])){out.push(E('% Invalid input'));return 1}s.helper=a[2];dirty(d);return 1}if(a=mt(tk,'ip address * *')){const l=m2l(a[3]);if(!ipok(a[2])||l==null){out.push(E('% Invalid input'));return 1}s.ip=a[2];s.len=l;dirty(d);return 1}if(mt(tk,'no shutdown')){s.up=true;dirty(d);out.push('%LINK-5-CHANGED: Interface '+pn('cisco',C[0])+', changed state to up');return 1}if(mt(tk,'shutdown')){s.up=false;dirty(d);return 1}if(mt(tk,'description **'))return 1;return 0}
 if(a=mt(tk,'switchport mode *')){const m=['access','trunk'].find(x=>x.startsWith(a[2].toLowerCase()));if(!m){out.push(E('% Invalid input'));return 1}return each(i=>i.mode=m)}
 if(a=mt(tk,'switchport access vlan *')){const v=+a[3];if(!(v>=1&&v<=4094)){out.push(E('% Invalid input'));return 1}if(!d.vlans[v]){d.vlans[v]='VLAN'+String(v).padStart(4,'0');out.push('% Access VLAN does not exist. Creating vlan '+v)}return each(i=>i.access=v)}
 if(a=mt(tk,'switchport trunk allowed vlan add *')){const l=plist(a[5]);if(!l){out.push(E('% Invalid input'));return 1}return each(i=>i.allowed=[...new Set((i.allowed||[]).concat(l))])}
 if(a=mt(tk,'switchport trunk allowed vlan *')){if(/^all$/i.test(a[4]))return each(i=>i.allowed=null);const l=plist(a[4]);if(!l){out.push(E('% Invalid input'));return 1}return each(i=>i.allowed=l)}
 if(a=mt(tk,'switchport trunk native vlan *')){const v=+a[4];if(!(v>=1&&v<=4094)){out.push(E('% Invalid input'));return 1}return each(i=>i.native=v)}
 if(a=mt(tk,'stackwise-virtual link *')){if(C.some(g=>!/^Te/.test(g))){out.push(E('% Stackwise virtual link must be a 10G or faster interface'));return 1}C.forEach(g=>d.svl.links[g]=+a[2]);dirty(d);return 1}
 if(mt(tk,'stackwise-virtual dual-active-detection')){C.forEach(g=>d.svl.dad[g]=1);dirty(d);return 1}
 if(mt(tk,'switchport trunk encapsulation dot1q')||mt(tk,'switchport')||mt(tk,'switchport nonegotiate'))return 1;
 if(a=mt(tk,'description **'))return each(i=>i.desc=a[1]);
 if(mt(tk,'no shutdown')){each(i=>i.up=true);C.forEach(g=>{if(/^Po/.test(g)||env0.cabled(d.name,g))out.push('%LINK-3-UPDOWN: Interface '+longIf(g)+', changed state to up')});return 1}
 if(mt(tk,'shutdown')){each(i=>i.up=false);C.forEach(g=>out.push('%LINK-5-CHANGED: Interface '+longIf(g)+', changed state to administratively down'));return 1}
 if(mt(tk,'spanning-tree portfast')||mt(tk,'spanning-tree portfast edge'))return each(i=>i.pf=true);
 if(a=mt(tk,'channel-group * mode *')){const n=+a[1],m=['active','passive','on','auto','desirable'].find(x=>x.startsWith(a[3].toLowerCase()));if(!(n>=1&&n<=48)||!m){out.push(E('% Invalid input'));return 1}if(m==='auto'||m==='desirable')out.push(U('[tutor] auto/desirable es PAgP, propietario de Cisco. Para LACP usa active o passive.'));
  if(C.some(g=>/^Po|^Vl/.test(g))){out.push(E('% Invalid input'));return 1}if(!d.lags[n]){const L=LG(d,n);const f=IF(d,C[0]);L.mode=f.mode;L.allowed=f.allowed;L.native=f.native;L.access=f.access;out.push('Creating a port-channel interface Port-channel '+n)}return each(i=>{i.lag=n;i.lagMode=m})}
 if(mt(tk,'no channel-group'))return each(i=>{i.lag=null;i.lagMode=null});
 return 0}
let env0={cabled:()=>true};
const longIf=g=>g.replace(/^Gi/,'GigabitEthernet').replace(/^Te/,'TenGigabitEthernet').replace(/^Po/,'Port-channel');
function rt3(d){const o=[],l3=Object.values(d.l3||{}).map(Number),net=(ip,len)=>{const n=ip.split('.').reduce((a,b)=>a*256+(+b),0),m=len?Math.floor(n/Math.pow(2,32-len))*Math.pow(2,32-len):0;return[24,16,8,0].map(b=>Math.floor(m/Math.pow(2,b))%256).join('.')};
 for(const v of Object.keys(d.svi)){const x=d.svi[v];if(!x.ip||!x.up)continue;if(d.v==='juniper'&&!l3.includes(+v))continue;o.push({net:net(x.ip,x.len),len:x.len,ip:x.ip,via:d.v==='cisco'||d.v==='voss'?'Vlan'+v:d.v==='aruba'?'vlan'+v:d.v==='exos'?(d.vlans[v]||'vlan'+v):'irb.'+v})}return o}
function routeShow(d,out){d.ran.route=1;const R=rt3(d),X=z7routes(d);
 if(d.v==='cisco'){if(!d.iprt){out.push(d.gw?'Default gateway is '+d.gw:'Default gateway is not set','','Host               Gateway           Last Use    Total Uses  Interface','ICMP redirect cache is empty',U('[tutor] El ruteo IP está apagado: el switch se porta como una PC con gateway. Para rutear entre VLAN: ip routing.'));return}
  out.push('Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP','       * - candidate default, U - per-user static route','',d.gw?'Gateway of last resort is '+d.gw+' to network 0.0.0.0':'Gateway of last resort is not set','');if(d.gw)out.push('S*    0.0.0.0/0 [1/0] via '+d.gw);
  R.forEach(r=>out.push('      '+r.net+'/'+r.len+' is variably subnetted, 2 subnets, 2 masks','C        '+r.net+'/'+r.len+' is directly connected, '+r.via,'L        '+r.ip+'/32 is directly connected, '+r.via));X.forEach(r=>out.push(r.k==='S'?'S        '+r.net+'/'+r.len+' [1/0] via '+r.nh:'O        '+r.net+'/'+r.len+' [110/2] via '+r.nh+', 00:02:14, '+r.via));return}
 if(d.v==='aruba'){out.push('','Displaying ipv4 routes selected for forwarding','',"'[x/y]' denotes [distance/metric]",'');if(d.gw)out.push('0.0.0.0/0, vrf default','\tvia  '+d.gw+',  [1/0],  static');R.forEach(r=>out.push(r.net+'/'+r.len+', vrf default','\tvia  '+r.via+',  [0/0],  connected',r.ip+'/32, vrf default','\tvia  '+r.via+',  [0/0],  local'));X.forEach(r=>out.push(r.net+'/'+r.len+', vrf default','\tvia  '+r.nh+',  '+(r.k==='S'?'[1/0],  static':'[110/2],  ospf')));return}
 const n=R.length*2+(d.gw?1:0);out.push('','inet.0: '+n+' destinations, '+n+' routes ('+n+' active, 0 holddown, 0 hidden)','+ = Active Route, - = Last Active, * = Both','');if(d.gw)out.push('0.0.0.0/0'.padEnd(19)+'*[Static/5] 00:03:10','                    >  to '+d.gw);
 R.forEach(r=>out.push((r.net+'/'+r.len).padEnd(19)+'*[Direct/0] 00:12:41','                    >  via '+r.via,(r.ip+'/32').padEnd(19)+'*[Local/0] 00:12:41','                       Local via '+r.via));X.forEach(r=>out.push((r.net+'/'+r.len).padEnd(19)+(r.k==='S'?'*[Static/5] 00:02:14':'*[OSPF/10] 00:02:14, metric 2'),'                    >  to '+r.nh+' via '+r.via))}
function cShow(d,what,env,out,doCmd){env0=env;const w=what.toLowerCase().split(/\s+/),k=(...p)=>p.every((x,i)=>w[i]&&x.startsWith(w[i]))&&w.length===p.length;
 if(k('running-config')||k('run'))return out.push(...cRun(d));
 if(k('vlan','brief')||k('vlan')){d.ran.vlan=1;out.push('','VLAN Name                             Status    Ports','---- -------------------------------- --------- -------------------------------');for(const v of Object.keys(d.vlans).map(Number).sort((a,b)=>a-b)){const ps=ALLG.filter(g=>{const e=eff(d,g);return e.mode!=='trunk'&&!(RI(d,g).lag!=null)&&(e.access||1)===v}).map(g=>pn('cisco',g));const ch=[];for(let i=0;i<Math.max(1,ps.length);i+=4)ch.push(ps.slice(i,i+4).join(', '));ch.forEach((c,i)=>out.push(i?' '.repeat(48)+c:String(v).padEnd(5)+d.vlans[v].slice(0,32).padEnd(33)+'active    '+c))}return}
 if(k('interfaces','status')){d.ran.ifs=1;out.push('','Port      Name               Status       Vlan       Duplex  Speed Type');for(const g of ALLG){const i=RI(d,g),e=eff(d,g),st=!i.up?'disabled':env.cabled(d.name,g)?'connected':'notconnect';out.push(pn('cisco',g).padEnd(10)+(i.desc||'').slice(0,18).padEnd(19)+st.padEnd(13)+(e.mode==='trunk'?'trunk':String(e.access||1)).padEnd(11)+(st==='connected'?'a-full  ':'  auto  ')+(st==='connected'?(g[0]==='T'?'a-10G':'a-1000'):'  auto').padEnd(6)+' '+(g[0]==='T'?'SFP-10GBase-SR':'10/100/1000BaseTX'))}
  Object.keys(d.lags).forEach(n=>out.push(('Po'+n).padEnd(10)+''.padEnd(19)+(ALLG.some(g=>lagOf(d,g)==+n&&lagUpPair(d,g,env))?'connected':'notconnect').padEnd(13)+(d.lags[n].mode==='trunk'?'trunk':String(d.lags[n].access))));return}
 if(k('ip','route'))return routeShow(d,out);
 if(k('ip','interface','brief')){d.ran.ip=1;out.push('Interface              IP-Address      OK? Method Status                Protocol');Object.keys(d.svi).forEach(v=>{const s=d.svi[v];out.push(('Vlan'+v).padEnd(23)+(s.ip||'unassigned').padEnd(16)+'YES '+(s.ip?'manual ':'unset  ')+(s.up?'up':'administratively down').padEnd(22)+(s.up&&Object.values(d.ifs).length?'up':'down'))});ALLG.forEach(g=>{const i=RI(d,g),u=i.up&&env.cabled(d.name,g);out.push(longIf(g).padEnd(23)+'unassigned      YES unset  '+(i.up?u?'up':'down':'administratively down').padEnd(22)+(u?'up':'down'))});return}
 if(k('interfaces','trunk')){d.ran.trunk=1;const tr=ALLG.filter(g=>RI(d,g).lag==null&&RI(d,g).mode==='trunk'&&upOf(d,g,env)).map(g=>[pn('cisco',g),RI(d,g)]).concat(Object.keys(d.lags).filter(n=>d.lags[n].mode==='trunk'&&ALLG.some(g=>lagOf(d,g)==+n&&lagUpPair(d,g,env))).map(n=>['Po'+n,d.lags[n]]));
  out.push('','Port        Mode             Encapsulation  Status        Native vlan');tr.forEach(([n,i])=>out.push(n.padEnd(12)+'on               802.1q         trunking      '+i.native));out.push('','Port        Vlans allowed on trunk');tr.forEach(([n,i])=>out.push(n.padEnd(12)+(i.allowed?vlist(i.allowed):'1-4094')));out.push('','Port        Vlans allowed and active in management domain');tr.forEach(([n,i])=>out.push(n.padEnd(12)+vlist(Object.keys(d.vlans).map(Number).filter(v=>!i.allowed||i.allowed.includes(v)))));return}
 if(k('spanning-tree')||k('spanning-tree','summary')){d.ran.stp=1;return out.push(...stpShow(d,env))}
 if(k('etherchannel','summary')){d.ran.lacp=1;out.push('Flags:  D - down        P - bundled in port-channel','        I - stand-alone s - suspended','        S - Layer2      U - in use','','Number of channel-groups in use: '+Object.keys(d.lags).length,'','Group  Port-channel  Protocol    Ports','------+-------------+-----------+-----------------------------------------------');for(const n of Object.keys(d.lags)){const ms=ALLG.filter(g=>lagOf(d,g)==+n),any=ms.some(g=>lagUpPair(d,g,env));out.push(String(n).padEnd(7)+('Po'+n+'(S'+(any?'U':'D')+')').padEnd(14)+(ms.some(g=>RI(d,g).lagMode!=='on')?'LACP':'-').padEnd(12)+ms.map(g=>pn('cisco',g)+'('+(lagUpPair(d,g,env)?'P':RI(d,g).up?'I':'D')+')').join(' '))}return}
 if(k('switch')||k('switch','detail')){d.ran.sw=1;return out.push(...swShow(d,env))}
 if(k('switch','stack-ports')){d.ran.sw=1;const st=stackRing(env);return out.push('  Switch#    Port1       Port2','  -------    -----       -----','    1        '+(st.c1?'OK  ':'DOWN')+'         '+(st.c2?'OK':'DOWN'),'    2        '+(st.c2?'OK  ':'DOWN')+'         '+(st.c1?'OK':'DOWN'))}
 if(k('stackwise-virtual')||k('stackwise-virtual','link')||k('stackwise-virtual','dual-active-detection')){d.ran.svl=1;return out.push(...svlShow(d,env))}
 if(k('version'))return out.push('Cisco IOS Software, Version 15.2(7)E8','cisco WS-C2960X-24TD-L (APM86XXX) processor','24 Gigabit Ethernet interfaces','4 Ten Gigabit Ethernet interfaces');
 out.push(E('% Invalid input detected at \'^\' marker.'),U('[tutor] Prueba: show running-config, show vlan brief, show interfaces status, show interfaces trunk, show spanning-tree, show etherchannel summary.'))}
export function lagUpPair(d,g,env){const i=RI(d,g);if(!i.up||!env.cabled(d.name,g))return false;if(i.lag==null)return true;const m=lagMode(d,g);if(!lagExists(d,i.lag))return false;const L=d.lags[i.lag];if(L&&!L.up)return false;return env.lagPeerOk?env.lagPeerOk(d,g,m):(m==='active'||m==='passive')}
function cRun(d){const r=['Building configuration...','','Current configuration : 2048 bytes','!','version 15.2','hostname '+d.host,'!'];if(d.stp.mode!=='pvst')r.push('spanning-tree mode '+d.stp.mode);Object.keys(d.stp.prio).forEach(v=>r.push('spanning-tree vlan '+v+' priority '+d.stp.prio[v]));r.push('!');
 for(const v of Object.keys(d.vlans))if(v!=='1')r.push('vlan '+v,' name '+d.vlans[v],'!');
 for(const n of Object.keys(d.lags)){const L=d.lags[n];r.push('interface Port-channel'+n);if(L.mode)r.push(' switchport mode '+L.mode);if(L.mode==='trunk'&&L.allowed)r.push(' switchport trunk allowed vlan '+vlist(L.allowed));if(L.native!==1)r.push(' switchport trunk native vlan '+L.native);r.push('!')}
 for(const g of ALLG){const i=d.ifs[g];r.push('interface '+longIf(g));if(i){if(i.desc)r.push(' description '+i.desc);if(i.mode==='access'||(i.mode==null&&i.access!==1))r.push(' switchport access vlan '+i.access);if(i.mode)r.push(' switchport mode '+i.mode);if(i.allowed)r.push(' switchport trunk allowed vlan '+vlist(i.allowed));if(i.native!==1)r.push(' switchport trunk native vlan '+i.native);if(i.lag!=null)r.push(' channel-group '+i.lag+' mode '+i.lagMode);if(!i.up)r.push(' shutdown')}r.push('!')}
 r.push('interface Vlan1',' no ip address','!');for(const v of Object.keys(d.svi)){const s=d.svi[v];r.push('interface Vlan'+v,s.ip?' ip address '+s.ip+' '+l2m(s.len):' no ip address');if(s.helper)r.push(' ip helper-address '+s.helper);if(!s.up)r.push(' shutdown');r.push('!')}
 if(d.iprt)r.splice(r.findIndex(x=>/^hostname /.test(x))+1,0,'!','ip routing');if(d.gw)r.push(d.iprt?'ip route 0.0.0.0 0.0.0.0 '+d.gw:'ip default-gateway '+d.gw,'!');r.push(...z7cfgLines(d),...z8cfgLines(d),...z9cfgLines(d),...z10cfgLines(d));r.push('end');return r}
/* ===== STP compartido ===== */
export function stpShow(d,env){const r=[];const vs=Object.keys(d.vlans).map(Number).filter(v=>v!==1&&v<999).concat([]).slice(0,4);const all=env.devs;
 if(d.v==='aruba'&&d.stp.mode==='off')return[U('[tutor] Spanning Tree está apagado en este switch. Se enciende con: spanning-tree (en configuración).')];
 for(const v of(vs.length?vs:[1])){const ps=all.map(x=>({x,p:prioOf(x,v)+(x.v==='cisco'?v:0),mac:MAC[x.name]})).sort((a,b)=>a.p-b.p||(a.mac<b.mac?-1:1));const root=ps[0],me=ps.find(p=>p.x===d);
  if(d.v==='cisco')r.push('','VLAN'+String(v).padStart(4,'0'),'  Spanning tree enabled protocol '+(d.stp.mode==='rapid-pvst'?'rstp':'ieee'),'  Root ID    Priority    '+root.p,'             Address     '+root.mac,root.x===d?'             This bridge is the root':'             Cost        2',' ','  Bridge ID  Priority    '+me.p+'  (priority '+(me.p-v)+' sys-id-ext '+v+')','             Address     '+me.mac);
  else if(d.v==='aruba')r.push('','VLAN '+v,'Root ID    Priority   : '+root.p,'           MAC-Address: '+root.mac,root.x===d?'           This bridge is the root':'           Root Port  : uplink','Bridge ID  Priority   : '+me.p,'           MAC-Address: '+me.mac);
  else{r.push('','STP bridge parameters','Routing instance name               : GLOBAL','  Root ID                           : '+(root.p/1024|0)+'K.'+root.mac.replace(/\./g,'').replace(/(..)(?=.)/g,'$1:'),'  Local bridge ID                   : '+(me.p/1024|0)+'K.'+me.mac.replace(/\./g,'').replace(/(..)(?=.)/g,'$1:'),root.x===d?'  This bridge is the root':'  Root port                         : xe-0/1/0');break}}
 return r}
export const MAC={CORE:'0c9d.92a1.3c00',ACC1:'0c9d.92a1.5e00',ACC2:'0018.b9f0.1a00'};
/* ===== Aruba AOS-CX ===== */
function aruba(d,line,env,out){let tk=toks(line),a;
 if(a=mt(tk,'show **'))return aShow(d,a[1],env,out);
 if(mt(tk,'write memory')||mt(tk,'write mem')||mt(tk,'copy running-config startup-config')){out.push('Copying configuration: [Success]');d.saved=true;return}
 if(d.mode==='priv'&&mt(tk,'vsf renumber-to *')){out.push(E('Invalid input: vsf'),U('[tutor] En AOS-CX, vsf renumber-to se escribe en modo configuración: configure terminal y luego vsf renumber-to N.'));return}
 if(d.mode==='conf'&&(a=mt(tk,'vsf renumber-to *'))){const n=+a[2];if(!(n>=2&&n<=10)){out.push(E('Invalid input: '+a[2]));return}out.push('This will save the VSF configuration and reboot the switch.','Do you want to continue (y/n)? ');d.pend={f:o=>{d.vsf.num=n;d.vsf.renum=true;d.saved=true;o.push('','Rebooting…','Switch se unió al stack VSF como miembro '+n+'.',U('[tutor] Desde ahora este switch se administra desde la consola del conductor.'))}};return}
 if(d.mode==='priv'){if(mt(tk,'configure terminal')||mt(tk,'configure')||mt(tk,'conf')){return d.mode='conf'}if(mt(tk,'exit'))return;if(mt(tk,'enable'))return out.push(U('[tutor] En Aruba AOS-CX ya entras con privilegios (#). Sigue con configure terminal.'));return bad(out,line)}
 if(mt(tk,'end')){d.mode='priv';d.ctx=null;return}if(mt(tk,'exit')){d.mode=d.mode==='conf'?'priv':'conf';d.ctx=null;return}
 if(d.mode==='vlan'&&(a=mt(tk,'name *'))){d.vlans[d.ctx]=a[1];dirty(d);return}
 if(d.mode==='if'&&aIf(d,tk,out,env))return;
 if(d.mode==='vsfm'){if(a=mt(tk,'link * **')){const ps=a[2].split(/[\s,]+/).map(x=>{const m=/^(\d+)\/1\/(\d+)$/.exec(x);return m?{mb:+m[1],p:+m[2]}:null});if(ps.some(x=>!x||x.mb!==d.ctx)){out.push(E('Invalid input: '+a[2]),U('[tutor] Los puertos del miembro '+d.ctx+' se escriben '+d.ctx+'/1/N.'));return}const M=d.vsf.mem[d.ctx];M.links[+a[1]]=ps.map(x=>x.p);dirty(d);return}if(a=mt(tk,'type *')){d.vsf.mem[d.ctx].type=a[1].toLowerCase();dirty(d);return}}
 if(d.mode==='vsx'){if(a=mt(tk,'inter-switch-link lag *')){d.vsx.isl=+a[2];dirty(d);return}if(a=mt(tk,'role *')){const r=['primary','secondary'].find(x=>x.startsWith(a[1].toLowerCase()));if(!r)return bad(out,line);d.vsx.role=r;dirty(d);return}if(a=mt(tk,'keepalive peer * source *')||mt(tk,'keepalive peer * source * vrf *')){if(!ipok(a[2])||!ipok(a[4]))return bad(out,line);d.vsx.kp=a[2];d.vsx.ks=a[4];dirty(d);return}if(mt(tk,'vsx-sync **')||mt(tk,'system-mac *'))return}
 if(a=mt(tk,'vsf member *')){const n=+a[2];d.vsf.mem[n]=d.vsf.mem[n]||{links:{}};d.mode='vsfm';d.ctx=n;dirty(d);return}
 if(a=mt(tk,'vsf secondary-member *')){d.vsf.sec=+a[2];dirty(d);return}
 if(mt(tk,'vsf split-detect mgmt')){d.vsf.split='mgmt';dirty(d);return}
 if(mt(tk,'vsx')){d.mode='vsx';return}
 if(mt(tk,'dhcp-relay')){d.relay=1;dirty(d);return}
 if(mt(tk,'ip routing')){out.push(E('Invalid input: routing'),U('[tutor] En Aruba AOS-CX no hay un ip routing global: el switch rutea entre las interfaces vlan con IP.'));return}
 if(a=mt(tk,'hostname *')){d.host=a[1];dirty(d);d.mode='conf';return}
 if(a=mt(tk,'vlan *')){const l=plist(a[1]);if(!l)return bad(out,line);l.forEach(v=>{if(!d.vlans[v])d.vlans[v]='VLAN'+v});d.mode='vlan';d.ctx=l[0];dirty(d);return}
 if(a=mt(tk,'no vlan *')){(plist(a[2])||[]).forEach(v=>{if(v!==1)delete d.vlans[v]});dirty(d);return}
 if(a=mt(tk,'interface **')){const mcF=/\s+multi-chassis$/i.test(a[1]);a[1]=a[1].replace(/\s+multi-chassis$/i,'');const s=a[1].replace(/\s+/g,'');let L;const m=/^1\/1\/(\d+)-1\/1\/(\d+)$/.exec(s);if(m){L=[];for(let n=+m[1];n<=+m[2];n++)L.push(pif('aruba','1/1/'+n))}else{const g=pif('aruba',s);L=g?[g]:null}
  if(!L||L.some(x=>!x)){out.push(E('Invalid input: '+a[1]),U('[tutor] Los puertos de Aruba se escriben 1/1/N (1 a 24 cobre, 25 a 28 SFP); también lag N y vlan N.'));return}
  if(/^Po/.test(L[0])){LG(d,+L[0].slice(2));if(mcF){d.lags[+L[0].slice(2)].mc=true;dirty(d)}}if(/^Vl/.test(L[0])){const v=+L[0].slice(2);if(!d.vlans[v]){out.push(E('VLAN '+v+' does not exist.'),U('[tutor] Primero crea la VLAN con vlan '+v+'.'));return}d.svi[v]=d.svi[v]||{ip:null,len:null,up:true}}d.ctx=L;d.mode='if';return}
 if(a=mt(tk,'ip route * *')){if(a[2]!=='0.0.0.0/0'||!ipok(a[3]))return bad(out,line);d.gw=a[3];dirty(d);d.mode='conf';return}
 if(mt(tk,'spanning-tree')){d.stp.mode='mstp';dirty(d);d.mode='conf';return}
 if(a=mt(tk,'spanning-tree mode *')){d.stp.mode=/^r/.test(a[2])?'rpvst':'mstp';dirty(d);return}
 if(a=mt(tk,'spanning-tree priority *')){const p=+a[2];if(!(p>=0&&p<=15)){out.push(E('Invalid input: '+a[2]),U('[tutor] En Aruba la prioridad va de 0 a 15 y se multiplica por 4096: priority 1 = 4096.'));return}d.stp.prio.all=p*4096;if(d.stp.mode==='off')d.stp.mode='mstp';dirty(d);d.mode='conf';return}
 if(a=mt(tk,'spanning-tree vlan * priority *')){const l=plist(a[2]),p=+a[4];if(!l||!(p>=0&&p<=15))return bad(out,line);l.forEach(v=>d.stp.prio[v]=p*4096);dirty(d);return}
 return bad(out,line)}
function aIf(d,tk,out,env){let a;const C=d.ctx,isV=/^Vl/.test(C[0]);const each=f=>{C.forEach(g=>f(/^Po/.test(g)?LG(d,+g.slice(2)):IF(d,g)));dirty(d);return 1};
 if(isV&&(a=mt(tk,'active-gateway ip * mac *'))){const s=d.svi[+C[0].slice(2)];s.ag={ip:a[2],mac:a[4].toLowerCase()};dirty(d);return 1}
 if(/^Po/.test(C[0])&&mt(tk,'multi-chassis')){LG(d,+C[0].slice(2)).mc=true;dirty(d);return 1}
 if(!isV&&!/^Po/.test(C[0])&&(a=mt(tk,'ip address *'))){const m=/^([\d.]+)\/(\d+)$/.exec(a[2]);if(!m||!ipok(m[1])){out.push(E('Invalid input: '+a[2]));return 1}C.forEach(g=>{IF(d,g).ip=m[1]+'/'+m[2]});dirty(d);return 1}
 if(isV){const s=d.svi[+C[0].slice(2)];if(a=mt(tk,'ip helper-address *')){if(!ipok(a[2])){out.push(E('Invalid input: '+a[2]));return 1}s.helper=a[2];dirty(d);return 1}if(a=mt(tk,'ip address *')){const m=/^([\d.]+)\/(\d+)$/.exec(a[2]);if(!m||!ipok(m[1])||+m[2]>32){out.push(E('Invalid input: '+a[2]),U('[tutor] En Aruba la IP va con prefijo: ip address 192.168.99.11/24'));return 1}s.ip=m[1];s.len=+m[2];dirty(d);return 1}if(mt(tk,'no shutdown')){s.up=true;return 1}if(mt(tk,'shutdown')){s.up=false;dirty(d);return 1}return 0}
 if(mt(tk,'no shutdown'))return each(i=>i.up=true);if(mt(tk,'shutdown'))return each(i=>i.up=false);
 if(mt(tk,'no routing')||mt(tk,'routing'))return 1;
 if(a=mt(tk,'vlan access *')){const v=+a[2];if(!d.vlans[v]){out.push(E('VLAN '+v+' does not exist.'),U('[tutor] En Aruba primero se crea la VLAN (vlan '+v+') y luego se asigna.'));return 1}return each(i=>{i.mode='access';i.access=v})}
 if(a=mt(tk,'vlan trunk native *')){const v=+a[3];if(!d.vlans[v]){out.push(E('VLAN '+v+' does not exist.'),U('[tutor] Crea la VLAN '+v+' antes de usarla como nativa.'));return 1}return each(i=>{i.mode='trunk';i.native=v})}
 if(a=mt(tk,'vlan trunk allowed *')){if(/^all$/i.test(a[3]))return each(i=>{i.mode='trunk';i.allowed=null});const l=plist(a[3]);if(!l){out.push(E('Invalid input: '+a[3]));return 1}const miss=l.filter(v=>!d.vlans[v]);if(miss.length){out.push(E('VLAN '+miss[0]+' does not exist.'));return 1}return each(i=>{i.mode='trunk';i.allowed=[...new Set((i.allowed||[]).concat(l))]})}
 if(a=mt(tk,'description **'))return each(i=>i.desc=a[1]);
 if(a=mt(tk,'lag *')){if(C.some(g=>!/^Gi|^Te/.test(g)))return 0;const n=+a[1];if(!d.lags[n]){out.push(E('LAG '+n+' does not exist.'),U('[tutor] Crea primero la interfaz: interface lag '+n+'.'));return 1}return each(i=>i.lag=n)}
 if(mt(tk,'no lag'))return each(i=>i.lag=null);
 if(a=mt(tk,'lacp mode *')){if(!/^Po/.test(C[0]))return 0;const m=['active','passive'].find(x=>x.startsWith(a[2].toLowerCase()));if(!m)return 0;return each(L=>L.lacp=m)}
 return 0}
function aShow(d,what,env,out){const w=what.toLowerCase().split(/\s+/),k=(...p)=>p.every((x,i)=>w[i]&&x.startsWith(w[i]))&&w.length===p.length;
 if(k('running-config')){out.push('Current configuration:','!','hostname '+d.host);if(d.vsf){const V=d.vsf;if(V.split)out.push('vsf split-detect mgmt');if(V.sec)out.push('vsf secondary-member '+V.sec);for(const[n,M]of Object.entries(V.mem)){out.push('vsf member '+n);if(M.type)out.push('    type '+M.type);for(const[l,ps]of Object.entries(M.links))out.push('    link '+l+' '+ps.map(p=>n+'/1/'+p).join(','))}}if(d.stp.mode!=='off'){out.push('spanning-tree');if(d.stp.prio.all!=null)out.push('spanning-tree priority '+d.stp.prio.all/4096)}
  for(const v of Object.keys(d.vlans))out.push('vlan '+v,'    name '+d.vlans[v]);for(const n of Object.keys(d.lags)){const L=d.lags[n];out.push('interface lag '+n,L.up?'    no shutdown':'    shutdown');if(L.lacp)out.push('    lacp mode '+L.lacp);aVl(L,out)}
  for(const g of ALLG){const i=d.ifs[g];if(!i)continue;out.push('interface '+pn('aruba',g));if(i.desc)out.push('    description '+i.desc);out.push(i.up?'    no shutdown':'    shutdown');if(i.lag!=null)out.push('    lag '+i.lag);else aVl(i,out)}
  for(const v of Object.keys(d.svi)){const s=d.svi[v];out.push('interface vlan '+v);if(s.ip)out.push('    ip address '+s.ip+'/'+s.len);if(s.helper)out.push('    ip helper-address '+s.helper)}if(d.relay)out.push('dhcp-relay');if(d.gw)out.push('ip route 0.0.0.0/0 '+d.gw);out.push(...z7cfgLines(d),...z8cfgLines(d),...z9cfgLines(d),...z10cfgLines(d));return}
 if(k('vlan')){d.ran.vlan=1;out.push('','--------------------------------------------------------------------------------','VLAN  Name                              Status  Reason          Type      Interfaces','--------------------------------------------------------------------------------');for(const v of Object.keys(d.vlans).map(Number).sort((a,b)=>a-b)){const ps=ALLG.filter(g=>{const e=eff(d,g);return d.ifs[g]&&(e.mode==='trunk'?(!e.allowed||e.allowed.includes(v)):e.access===v)}).map(g=>pn('aruba',g)).concat(Object.keys(d.lags).filter(n=>{const L=d.lags[n];return L.mode==='trunk'&&(!L.allowed||L.allowed.includes(v))}).map(n=>'lag'+n));out.push(String(v).padEnd(6)+d.vlans[v].slice(0,32).padEnd(34)+'up      ok              static    '+(ps.join(',')||'-'))}return}
 if(k('interface','brief')){d.ran.ifs=1;out.push('--------------------------------------------------------------------------------------------------','Port       Native  Mode   Type           Enabled Status  Reason                  Speed','           VLAN                                                                    (Mb/s)','--------------------------------------------------------------------------------------------------');
  for(const g of ALLG){const i=RI(d,g),e=eff(d,g),u=i.up&&env.cabled(d.name,g);out.push(pn('aruba',g).padEnd(11)+String(e.mode==='trunk'?e.native:e.access).padEnd(8)+(e.mode||'access').padEnd(7)+(g[0]==='T'?'SFP+DA10':'1GbT').padEnd(15)+(i.up?'yes':'no').padEnd(8)+(u?'up':'down').padEnd(8)+(!i.up?'Administratively down':u?'':'Waiting for link').padEnd(24)+(u?(g[0]==='T'?'10000':'1000'):'--'))}
  for(const n of Object.keys(d.lags)){const L=d.lags[n],u=ALLG.some(g=>lagOf(d,g)==+n&&lagUpPair(d,g,env));out.push(('lag'+n).padEnd(11)+String(L.mode==='trunk'?L.native:L.access).padEnd(8)+(L.mode||'access').padEnd(7)+'--'.padEnd(15)+(L.up?'yes':'no').padEnd(8)+(u?'up':'down').padEnd(8)+(L.up?'':'Administratively down'))}return}
 if(k('lacp','interfaces')||k('lacp','aggregates')){d.ran.lacp=1;const mem=ALLG.filter(g=>lagOf(d,g)!=null);out.push('','State abbreviations :','A - Active        P - Passive      F - Aggregable I - Individual','S - Short-timeout L - Long-timeout N - InSync     O - OutofSync','C - Collecting    D - Distributing','','Intf       Aggr       Port  State','           Name       Id','-----------------------------------');mem.forEach(g=>{const m=lagMode(d,g),u=lagUpPair(d,g,env);out.push(pn('aruba',g).padEnd(11)+('lag'+lagOf(d,g)).padEnd(11)+String(ALLG.indexOf(g)+1).padEnd(6)+(m==='on'?'static':(m==='active'?'A':'P')+'L'+(u?'FNCD':'IO')))});if(!mem.length)out.push('(sin puertos en LAG)');return}
 if(k('spanning-tree')){d.ran.stp=1;return out.push(...stpShow(d,env))}
 if(k('vsf')||k('vsf','detail')){d.ran.vsf=1;return out.push(...vsfShow(d,env))}
 if(k('vsx','status')||k('vsx','status','keepalive')){d.ran.vsx=1;return out.push(...vsxShow(d,env))}
 if(k('ip','route'))return routeShow(d,out);
 if(k('ip','interface','brief')){d.ran.ip=1;out.push('Interface       IP Address          Interface Status','                                    link/admin');Object.keys(d.svi).forEach(v=>{const s=d.svi[v];out.push(('vlan'+v).padEnd(16)+(s.ip?s.ip+'/'+s.len:'No Address').padEnd(20)+(s.up?'up/up':'down/down'))});return}
 out.push(E('Invalid input: '+what),U('[tutor] Prueba: show running-config, show vlan, show interface brief, show lacp interfaces, show spanning-tree.'))}
function aVl(i,out){if(i.mode==='trunk'){out.push('    vlan trunk native '+i.native,'    vlan trunk allowed '+(i.allowed?vlist(i.allowed):'all'))}else if(i.mode==='access')out.push('    vlan access '+i.access)}
/* ===== Juniper Junos ===== */
function jn(d,v){return d.vlans[v]}
function junos(d,line,env,out){let tk=toks(line.replace(/\[|\]/g,m=>' '+m+' ')),a;
 if(d.mode==='op'){if(mt(tk,'configure')||mt(tk,'edit')){d.cand=clone(pick(d));d.mode='cfg';out.push('Entering configuration mode','',{t:'[edit]',c:'dim'});return}if(a=mt(tk,'request virtual-chassis vc-port set pic-slot * port *')){const n=+a[7];if(+a[5]!==1||!(n>=0&&n<=3)){out.push(E('error: invalid port'));return}d.vcp['Te0/'+(n+1)]=true;out.push(U('[tutor] xe-0/1/'+n+' ahora es puerto de Virtual Chassis (vcp-255/1/'+n+').'));return}
  if(a=mt(tk,'show **'))return jShow(d,a[1],env,out,d);if(mt(tk,'exit|quit'))return;
  if(tk[0]&&/^set|^delete|^commit/.test(tk[0])){out.push(E('unknown command.'),U('[tutor] set, delete y commit se usan en modo configuración: escribe configure.'));return}return out.push(E('unknown command.'))}
 if(a=mt(tk,'run show **'))return jShow(d,a[2],env,out,d);
 if(mt(tk,'show')||mt(tk,'show | compare')||mt(tk,'show configuration')){return jConf(d.cand,out)}
 if(mt(tk,'commit')||mt(tk,'commit check')||mt(tk,'commit and-quit')||mt(tk,'commit confirmed')){const err=jCheck(d.cand);if(err.length){out.push(...err.map(E),E('error: configuration check-out failed'));return}if(/check/.test(line)){out.push('configuration check succeeds');return}Object.assign(d,clone(d.cand));d.cand=clone(pick(d));d.saved=true;out.push('commit complete');if(/and-quit/.test(line)){d.mode='op';d.cand=null;out.push('Exiting configuration mode')}return}
 if(mt(tk,'exit')||mt(tk,'quit')||mt(tk,'exit configuration-mode')){if(JSON.stringify(d.cand)!==JSON.stringify(pick(d)))out.push(U('[tutor] Ojo: hay cambios sin commit. En Junos no se aplican hasta que escribes commit.'));d.mode='op';out.push('Exiting configuration mode');return}
 if(mt(tk,'rollback')||mt(tk,'rollback 0')){d.cand=clone(pick(d));out.push('load complete');return}
 if(tk[0]==='set'){const r=jSet(d,d.cand,tk.slice(1));if(r){out.push(E(r));return}d.saved=false;out.push({t:'[edit]',c:'dim'});return}
 if(tk[0]==='delete'){const r=jDel(d.cand,tk.slice(1));if(r)out.push(E(r));else{d.saved=false;out.push({t:'[edit]',c:'dim'})}return}
 out.push(E('unknown command.'),U('[tutor] En modo configuración usa set …, delete …, commit o run show ….'))}
const pick=d=>{const o={};CORE_F.forEach(k=>o[k]=d[k]);return o};
function jSet(d,c,t){const s=t.join(' ');let m;
 if(m=/^system host-name (\S+)$/.exec(s)){c.host=m[1];return}
 if(m=/^vlans (\S+) vlan-id (\d+)$/.exec(s)){const v=+m[2];if(!(v>=1&&v<=4094))return'syntax error.';for(const k of Object.keys(c.vlans))if(c.vlans[k]===m[1]&&+k!==v&&k!=='1')delete c.vlans[k];c.vlans[v]=m[1];return}
 if(m=/^vlans (\S+) l3-interface irb\.(\d+)$/.exec(s)){c.l3=c.l3||{};c.l3[m[1]]=+m[2];return}
 if(m=/^interfaces (\S+) unit 0 family ethernet-switching interface-mode (access|trunk)$/.exec(s)){const g=pif('juniper',m[1]);if(!g)return'syntax error, expecting <interface-name>.';const i=/^Po/.test(g)?LG(c,+g.slice(2)):IF(c,g);i.mode=m[2];if(!/^Po/.test(g))i.fam=true;return}
 if(m=/^interfaces (\S+) unit 0 family ethernet-switching vlan members (.+)$/.exec(s)){const g=pif('juniper',m[1]);if(!g)return'syntax error, expecting <interface-name>.';const names=m[2].replace(/[\[\]]/g,' ').trim().split(/\s+/);const i=/^Po/.test(g)?LG(c,+g.slice(2)):IF(c,g);if(!/^Po/.test(g))i.fam=true;i.mem=[...new Set((i.mem||[]).concat(names))];return}
 if(m=/^interfaces (\S+) native-vlan-id (\d+)$/.exec(s)){const g=pif('juniper',m[1]);if(!g)return'syntax error.';const i=/^Po/.test(g)?LG(c,+g.slice(2)):IF(c,g);i.native=+m[2];return}
 if(m=/^interfaces (\S+) description (.+)$/.exec(s)){const g=pif('juniper',m[1]);if(!g)return'syntax error.';(/^Po/.test(g)?LG(c,+g.slice(2)):IF(c,g)).desc=m[2];return}
 if(m=/^interfaces (\S+) disable$/.exec(s)){const g=pif('juniper',m[1]);if(!g)return'syntax error.';(/^Po/.test(g)?LG(c,+g.slice(2)):IF(c,g)).up=false;return}
 if(m=/^interfaces (\S+) ether-options 802\.3ad ae(\d+)$/.exec(s)){const g=pif('juniper',m[1]);if(!g||/^Po/.test(g))return'syntax error.';IF(c,g).lag=+m[2];LG(c,+m[2]);return}
 if(m=/^interfaces ae(\d+) aggregated-ether-options lacp (active|passive)$/.exec(s)){LG(c,+m[1]).lacp=m[2];return}
 if(m=/^interfaces irb unit (\d+) family inet address ([\d.]+)\/(\d+)$/.exec(s)){if(!ipok(m[2])||+m[3]>32)return'syntax error.';c.svi[+m[1]]={ip:m[2],len:+m[3],up:true};return}
 if(m=/^routing-options static route 0\.0\.0\.0\/0 next-hop ([\d.]+)$/.exec(s)){if(!ipok(m[1]))return'syntax error.';c.gw=m[1];return}
 if(m=/^protocols rstp bridge-priority (\d+)(k?)$/.exec(s)){const p=+m[1]*(m[2]?1024:1);if(p%4096||p>61440)return'error: bridge-priority must be a multiple of 4k (0 - 60k)';c.stp.prio.all=p;return}
 if(/^protocols rstp( interface \S+)?$/.test(s)){c.stp.mode='rstp';return}
 if(m=/^chassis aggregated-devices ethernet device-count (\d+)$/.exec(s)){c.aecount=+m[1];return}
 if(/^virtual-chassis preprovisioned$/.test(s)){c.vcpre=true;return}
 if(m=/^virtual-chassis member (\d) role (routing-engine|line-card) serial-number (\S+)$/.exec(s)){c.vcm[m[1]]={role:m[2],sn:m[3].toUpperCase()};return}
 if(/^protocols iccp (local-ip-addr \S+|peer \S+ .+)$/.test(s)||/^multi-chassis multi-chassis-protection \S+ interface ae\d+$/.test(s)||/^interfaces ae\d+ aggregated-ether-options (lacp (system-id|admin-key) \S+|mc-ae .+)$/.test(s)||/^interfaces ge-0\/0\/\d+ unit 0 family inet address [\d.]+\/\d+$/.test(s)||/^switch-options service-id \d+$/.test(s)||/^forwarding-options dhcp-relay (server-group \S+ [\d.]+|active-server-group \S+|group \S+ interface irb\.\d+)$/.test(s)){c.jx[s]=1;return}
 return'syntax error.'}
function jDel(c,t){const s=t.join(' ');let m;
 if(m=/^interfaces (\S+) unit 0$/.exec(s)){const g=pif('juniper',m[1]);if(!g)return'syntax error.';const i=/^Po/.test(g)?LG(c,+g.slice(2)):IF(c,g);i.mode=null;i.mem=null;i.fam=false;i.native=1;return}
 if(m=/^interfaces (\S+) disable$/.exec(s)){const g=pif('juniper',m[1]);if(!g)return'syntax error.';(/^Po/.test(g)?LG(c,+g.slice(2)):IF(c,g)).up=true;return}
 if(m=/^interfaces (\S+) ether-options$/.exec(s)){const g=pif('juniper',m[1]);if(!g)return'syntax error.';IF(c,g).lag=null;return}
 if(m=/^interfaces (\S+)$/.exec(s)){const g=pif('juniper',m[1]);if(!g)return'syntax error.';if(/^Po/.test(g))delete c.lags[+g.slice(2)];else delete c.ifs[g];return}
 if(m=/^vlans (\S+)$/.exec(s)){for(const k of Object.keys(c.vlans))if(c.vlans[k]===m[1]&&k!=='1')delete c.vlans[k];return}
 return'warning: statement not found'}
// resuelve vlan members (nombres o números) a ids; devuelve errores de commit
function jCheck(c){const err=[];const byName=n=>{if(/^\d+$/.test(n))return +n;const k=Object.keys(c.vlans).find(k=>c.vlans[k]===n);return k!=null?+k:null};
 const fix=(i,where)=>{if(!i.mem)return;const ids=i.mem.map(byName);const bad=i.mem.filter((n,j)=>ids[j]==null||!c.vlans[ids[j]]);if(bad.length){err.push(`[edit interfaces ${where} unit 0 family ethernet-switching]`,`  'vlan members ${bad[0]}'`,`    VLAN ${bad[0]} no existe: créala con set vlans ${bad[0]} vlan-id <id>`);return}
  if(i.mode==='trunk')i.allowed=ids;else{i.mode=i.mode||'access';i.access=ids[0]}};
 for(const g of Object.keys(c.ifs)){const i=c.ifs[g];if(i.lag!=null&&i.fam){err.push(`[edit interfaces ${pn('juniper',g)}]`,`  '${pn('juniper',g)}' is a member of ae${i.lag}: remove 'unit 0' (delete interfaces ${pn('juniper',g)} unit 0)`,'    Aggregated member interfaces cannot have logical units')}fix(i,pn('juniper',g))}
 for(const n of Object.keys(c.lags))fix(c.lags[n],'ae'+n);return err}
function jConf(c,out){out.push(...jCfgLines(c),...z7cfgLines({v:'juniper'},c),...z8cfgLines({v:'juniper'},c),...z9cfgLines({v:'juniper'},c),...z10cfgLines({v:'juniper'},c))}
function jCfgLines(c){const r=[];r.push('system {','    host-name '+c.host+';','}');if(c.aecount)r.push('chassis {','    aggregated-devices {','        ethernet {','            device-count '+c.aecount+';','        }','    }','}');
 r.push('interfaces {');const ifb=(name,i,isL)=>{r.push('    '+name+' {');if(i.desc)r.push('        description "'+i.desc+'";');if(!i.up)r.push('        disable;');if(i.lag!=null&&!isL)r.push('        ether-options {','            802.3ad ae'+i.lag+';','        }');if(isL&&i.lacp)r.push('        aggregated-ether-options {','            lacp {','                '+i.lacp+';','            }','        }');if(i.native!==1)r.push('        native-vlan-id '+i.native+';');if(i.mode||i.mem)r.push('        unit 0 {','            family ethernet-switching {',...(i.mode?['                interface-mode '+i.mode+';']:[]),...(i.mem?['                vlan {','                    members '+(i.mem.length>1?'[ '+i.mem.join(' ')+' ]':i.mem[0])+';','                }']:[]),'            }','        }');r.push('    }')};
 for(const g of ALLG)if(c.ifs[g])ifb(pn('juniper',g),c.ifs[g]);for(const n of Object.keys(c.lags))ifb('ae'+n,c.lags[n],true);
 if(Object.keys(c.svi).length){r.push('    irb {');for(const v of Object.keys(c.svi))r.push('        unit '+v+' {','            family inet {','                address '+c.svi[v].ip+'/'+c.svi[v].len+';','            }','        }');r.push('    }')}r.push('}');
 if(c.stp.prio.all!=null)r.push('protocols {','    rstp {','        bridge-priority '+(c.stp.prio.all/1024)+'k;','    }','}');if(c.gw)r.push('routing-options {','    static {','        route 0.0.0.0/0 next-hop '+c.gw+';','    }','}');
 if(c.vcpre||Object.keys(c.vcm||{}).length){r.push('virtual-chassis {');if(c.vcpre)r.push('    preprovisioned;');for(const k of Object.keys(c.vcm))r.push('    member '+k+' {','        role '+c.vcm[k].role+';','        serial-number '+c.vcm[k].sn+';','    }');r.push('}')}
 if(Object.keys(c.jx||{}).length){r.push('/* además (formato set): */');Object.keys(c.jx).forEach(x=>r.push('set '+x))}
 r.push('vlans {');for(const v of Object.keys(c.vlans))if(v!=='1'){r.push('    '+c.vlans[v]+' {','        vlan-id '+v+';');const l3=c.l3&&c.l3[c.vlans[v]];if(l3!=null)r.push('        l3-interface irb.'+l3+';');r.push('    }')}r.push('}');return r}
function jShow(d,what,env,out){const w=what.toLowerCase().split(/\s+/),k=(...p)=>p.every((x,i)=>w[i]&&x.startsWith(w[i]))&&w.length===p.length;
 if(k('configuration'))return out.push(...jCfgLines(d));
 if(k('virtual-chassis')||k('virtual-chassis','status')){d.ran.vc=1;return out.push(...vcShow(d,env))}
 if(k('chassis','hardware')){return out.push('Hardware inventory:','Item             Version  Part number  Serial number     Description','Chassis                                '+SN[d.name]+'      EX4300-48P','FPC 0            REV 13   650-044931   '+SN[d.name]+'      EX4300-48P')}
 if(k('iccp')){d.ran.iccp=1;return out.push(...iccpShow(d,env))}
 if(k('route'))return routeShow(d,out);
 if(k('interfaces','terse')){d.ran.ifs=1;out.push('Interface               Admin Link Proto    Local                 Remote');for(const g of ALLG){const i=RI(d,g),u=i.up&&env.cabled(d.name,g);out.push(pn('juniper',g).padEnd(24)+(i.up?'up':'down').padEnd(6)+(u?'up':'down'));if(i.lag!=null)out.push((pn('juniper',g)+'.0').padEnd(24)+(i.up?'up':'down').padEnd(6)+(u?'up':'down').padEnd(5)+'aenet    --> ae'+i.lag);else if(d.ifs[g]&&d.ifs[g].mode)out.push((pn('juniper',g)+'.0').padEnd(24)+(i.up?'up':'down').padEnd(6)+(u?'up':'down').padEnd(5)+'eth-switch')}
  for(const n of Object.keys(d.lags))if(lagExists(d,+n)){const u=ALLG.some(g=>lagOf(d,g)==+n&&lagUpPair(d,g,env));out.push(('ae'+n).padEnd(24)+'up    '+(u?'up':'down'))}
  for(const v of Object.keys(d.svi))out.push(('irb.'+v).padEnd(24)+'up    up   inet     '+d.svi[v].ip+'/'+d.svi[v].len);return}
 if(k('vlans')){d.ran.vlan=1;out.push('','Routing instance        VLAN name             Tag          Interfaces');for(const v of Object.keys(d.vlans).map(Number).sort((a,b)=>a-b)){const ps=ALLG.filter(g=>{const e=eff(d,g);return d.ifs[g]&&e.mode&&(e.mode==='trunk'?(e.allowed||[]).includes(v):e.access===v)&&RI(d,g).lag==null}).map(g=>pn('juniper',g)+'.0').concat(Object.keys(d.lags).filter(n=>{const L=d.lags[n];return L.mode==='trunk'&&(L.allowed||[]).includes(v)}).map(n=>'ae'+n+'.0'));out.push('default-switch'.padEnd(24)+d.vlans[v].padEnd(22)+String(v).padEnd(13)+(ps.join(', ')||''))}return}
 if(k('lacp','interfaces')){d.ran.lacp=1;const mem=ALLG.filter(g=>lagOf(d,g)!=null);if(!mem.length)return out.push('(no hay interfaces agregadas con LACP)');for(const n of new Set(mem.map(g=>lagOf(d,g)))){if(!lagExists(d,n)){out.push('warning: lacp subsystem not running - not needed by configuration.');continue}out.push('Aggregated interface: ae'+n,'    LACP state:       Role   Exp   Def  Dist  Col  Syn  Aggr  Timeout  Activity');mem.filter(g=>lagOf(d,g)===n).forEach(g=>{const u=lagUpPair(d,g,env),m=lagMode(d,g);out.push('      '+pn('juniper',g).padEnd(15)+' Actor    No    No   '+(u?'Yes   Yes  Yes  ':'No    No   No   ')+' Yes     Fast    '+(m==='active'?'Active':m==='passive'?'Passive':'--'))})}return}
 if(k('spanning-tree','bridge')){d.ran.stp=1;return out.push(...stpShow(d,env))}
 out.push(E('syntax error, expecting <command>.'),U('[tutor] Prueba: show interfaces terse, show vlans, show configuration, show lacp interfaces, show spanning-tree bridge.'))}
// ---------- utilidades para metas ----------
export const G={
rt:d=>d.v==='cisco'||d.v==='exos'?!!d.iprt:true,
dr:(d,ip)=>d.gw===ip&&(d.v!=='cisco'&&d.v!=='exos'||!!d.iprt),
helper:(d,v,ip)=>{if(d.v!=='juniper')return!!d.svi[v]&&d.svi[v].helper===ip;const X=Object.keys(d.jx||{});const sg=X.map(x=>/^forwarding-options dhcp-relay server-group (\S+) ([\d.]+)$/.exec(x)).filter(m=>m&&m[2]===ip).map(m=>m[1]);return sg.some(n=>X.includes('forwarding-options dhcp-relay active-server-group '+n))&&X.some(x=>new RegExp('^forwarding-options dhcp-relay group \\S+ interface irb\\.'+v+'$').test(x))&&!!(d.l3&&d.l3[d.vlans[v]]===+v)},
 access:(d,g,v)=>{const i=d.ifs[g];return!!i&&i.lag==null&&i.mode!=='trunk'&&(i.access===v)&&i.up},
 trunk:(d,g,vs,nat)=>{const i=d.ifs[g];return!!i&&i.mode==='trunk'&&!!i.allowed&&vs.every(v=>i.allowed.includes(v))&&(nat==null||i.native===nat)&&i.up},
 vlan:(d,v,n)=>!!d.vlans[v]&&(!n||d.vlans[v].toUpperCase()===n),
 svi:(d,v,ip,len)=>{const s=d.svi[v];return!!s&&s.ip===ip&&s.len===len&&s.up&&(d.v!=='juniper'||(d.l3&&d.l3[d.vlans[v]]===v))},
 lag:(d,gs)=>{const n=lagOf(d,gs[0]);if(n==null||!gs.every(g=>lagOf(d,g)===n&&d.ifs[g].up))return null;if(!lagExists(d,n))return null;const m=lagMode(d,gs[0]);return m==='active'||m==='passive'?n:null},
 lagTrunk:(d,gs,vs)=>{const n=lagOf(d,gs[0]);const L=n!=null&&lagExists(d,n)&&d.lags[n];return!!L&&L.mode==='trunk'&&!!L.allowed&&vs.every(v=>L.allowed.includes(v))&&L.up}};

/* ===== stack y multichasis ===== */
export const SN={ACC1:'NW3720AA0101',ACC2:'NW3720AA0102',CORE:'NW3720AA0201',CORE2:'NW3720AA0202'};
const MAC2={CORE:'0c9d.92a1.3c00',CORE2:'0c9d.92a1.3d00',ACC1:'0c9d.92a1.5e00',ACC2:'0c9d.92a1.5f00'};
export function stackRing(env){return{c1:env.link('ACC1:STK1','ACC2:STK2'),c2:env.link('ACC2:STK1','ACC1:STK2')}}
function swShow(d,env){const r=stackRing(env),n=r.c1||r.c2,D=env.D,p1=D.ACC1.swp[1]||1,p2=D.ACC1.swp[2]||1;const act=p1>=p2?1:2;
 const L=['Switch/Stack Mac Address : '+MAC2.ACC1+' - Local Mac Address','Mac persistency wait time: Indefinite','                                             H/W   Current','Switch#   Role    Mac Address     Priority Version  State','-------------------------------------------------------------'];
 L.push((act===1?'*':' ')+'1       '+(act===1?'Active ':'Standby')+'  '+MAC2.ACC1+'     '+String(p1).padEnd(6)+'   V01     Ready');
 if(n)L.push((act===2?'*':' ')+'2       '+(act===2?'Active ':'Standby')+'  '+MAC2.ACC2+'     '+String(p2).padEnd(6)+'   V01     Ready');
 if(!n)L.push('',U('[tutor] Solo hay un miembro: conecta los cables de stack (STK) entre ACC1 y ACC2.'));else if(!(r.c1&&r.c2))L.push('',U('[tutor] El stack funciona, pero con un solo cable no es anillo: si ese cable falla, el stack se parte.'));return L}
export function svlFormed(env){const a=env.D.CORE,b=env.D.CORE2;const ok=x=>x.svl.dom!=null&&x.svl.links['Te0/3']&&x.svl.links['Te0/4']&&x.svl.rel;return!!(ok(a)&&ok(b)&&a.svl.dom===b.svl.dom&&(a.svl.num||1)!==(b.svl.num||1)&&env.link('CORE:Te0/3','CORE2:Te0/3')&&env.link('CORE:Te0/4','CORE2:Te0/4'))}
function svlShow(d,env){const f=svlFormed(env),me=d.name==='CORE'?1:2,L=['Stackwise Virtual Configuration:','--------------------------------','Stackwise Virtual : Enabled'+(d.svl.rel?'':' (pendiente de reload)'),'Domain Number : '+(d.svl.dom==null?'-':d.svl.dom),'','Switch  Stackwise Virtual Link  Ports','------  ----------------------  ------'];
 const row=(n,x)=>{const ls=Object.keys(x.svl.links);ls.forEach((g,i)=>L.push((i?'      ':String(n).padEnd(6))+'  '+(i?'                      ':String(x.svl.links[g]).padEnd(22))+'  TenGigabitEthernet'+n+'/0/'+g.slice(4)))};
 if(f){row(1,env.D.CORE);row(2,env.D.CORE2);L.push('',' Dual-Active-Detection: '+(env.D.CORE.svl.dad['Gi0/22']&&env.D.CORE2.svl.dad['Gi0/22']&&env.link('CORE:Gi0/22','CORE2:Gi0/22')?'Ready (Gi1/0/22 <-> Gi2/0/22)':'No configurado'))}
 else{row(me,d);L.push('',U('[tutor] El par aún no se forma: los dos necesitan el mismo dominio, los links en Te0/3 y Te0/4 cableados, guardar y reload.'))}return L}
function vsfOk(env){const a=env.D.ACC1,b=env.D.ACC2,m1=a.vsf.mem[1],m2=a.vsf.mem[2],b1=b.vsf.mem[1];return!!(m1&&m1.links[1]&&m1.links[1].includes(27)&&m2&&m2.links[1]&&m2.links[1].includes(27)&&b1&&b1.links[1]&&b1.links[1].includes(27)&&b.vsf.renum&&b.vsf.num===2&&env.link('ACC1:Te0/3','ACC2:Te0/3'))}
export const VSF=vsfOk;
function vsfShow(d,env){const ok=vsfOk(env),a=env.D.ACC1;if(d.name==='ACC2'&&!d.vsf.renum)return['MAC Address          : 02:01:00:00:02:00','Secondary            :','Topology             : Standalone','Status               : No Split','','Mbr  Mac Address        Type    Status','---- ------------------ ------- ----------','1    0c:9d:92:a1:5f:00  JL668A  Conductor'];
 const L=['MAC Address          : 02:01:00:00:01:00','Secondary            : '+(a.vsf.sec||''),'Topology             : '+(ok?'Chain':'Standalone'),'Status               : No Split','Split Detection Method : '+(a.vsf.split||'None'),'','Mbr  Mac Address        Type    Status','ID','---- ------------------ ------- ----------','1    0c:9d:92:a1:5e:00  JL668A  Conductor'];
 if(ok)L.push('2    0c:9d:92:a1:5f:00  JL668A  '+(a.vsf.sec===2?'Standby':'Member'));else L.push('2    -                  JL668A  Not Present',U('[tutor] El miembro 2 no está: revisa el link VSF en los dos, el cable 1/1/27 <-> 1/1/27 y el renumber-to 2 en ACC2.'));return L}
export function vsxState(env){const a=env.D.CORE,b=env.D.CORE2;const isl=x=>{const n=x.vsx.isl;if(n==null||!x.lags[n]||!x.lags[n].up)return false;const ms=Object.keys(x.ifs).filter(g=>x.ifs[g].lag===n&&x.ifs[g].up);return ms.includes('Te0/3')&&ms.includes('Te0/4')};
 const islUp=!!(isl(a)&&isl(b)&&a.vsx.isl===b.vsx.isl&&env.link('CORE:Te0/3','CORE2:Te0/3')&&env.link('CORE:Te0/4','CORE2:Te0/4'));
 const ip=(x)=>((x.ifs['Gi0/22']||{}).ip||'').split('/')[0];
 const ka=!!(a.vsx.kp&&b.vsx.kp&&a.vsx.ks===ip(a)&&b.vsx.ks===ip(b)&&a.vsx.kp===ip(b)&&b.vsx.kp===ip(a)&&a.ifs['Gi0/22'].up&&b.ifs['Gi0/22'].up&&env.link('CORE:Gi0/22','CORE2:Gi0/22'));
 const roles=!!(a.vsx.role&&b.vsx.role&&a.vsx.role!==b.vsx.role);return{islUp,ka,roles}}
function vsxShow(d,env){const S=vsxState(env),o=d.name==='CORE'?env.D.CORE2:env.D.CORE;if(!d.vsx.isl&&!d.vsx.role)return[E('VSX is not configured.')];
 return['VSX Operational State','---------------------','  ISL channel             : '+(S.islUp?'In-Sync':'Out-Of-Sync'),'  ISL mgmt channel        : '+(S.islUp?'operational':'inter_switch_link_down'),'  Config Sync Status      : '+(S.islUp?'In-Sync':'out-of-sync'),'  Keepalive State         : '+(S.ka?'Keepalive-Established':'Keepalive-Init'),'','Attribute           Local               Peer','------------        --------            --------','ISL link            lag'+(d.vsx.isl||'-')+'              '+(S.islUp?'lag'+o.vsx.isl:'-'),'System MAC          02:01:00:00:01:00   '+(S.islUp?'02:01:00:00:01:00':'-'),'Platform            8360                '+(S.islUp?'8360':'-'),'Device Role         '+(d.vsx.role||'-').padEnd(20)+(S.islUp?o.vsx.role||'-':'-')]}
export function vcState(env){const a=env.D.ACC1,b=env.D.ACC2;const pre=a.vcpre&&a.vcm[0]&&a.vcm[1]&&a.vcm[0].sn===SN.ACC1&&a.vcm[1].sn===SN.ACC2&&a.vcm[0].role==='routing-engine'&&a.vcm[1].role==='routing-engine';return{vcp:!!(a.vcp['Te0/3']&&b.vcp['Te0/3']),cab:env.link('ACC1:Te0/3','ACC2:Te0/3'),pre:!!pre}}
function vcShow(d,env){const S=vcState(env),ok=S.vcp&&S.cab&&S.pre;const L=[(d.vcpre?'Preprovisioned ':'')+'Virtual Chassis','Virtual Chassis ID: 5b2c.1a3f.0001','Virtual Chassis Mode: Enabled','                                                Mstr           Mixed Route Neighbor List','Member ID  Status   Serial No    Model          prio  Role      Mode  Mode ID  Interface','0 (FPC 0)  Prsnt    '+SN[d.name==='ACC2'&&!ok?'ACC2':'ACC1']+' ex4300-48p     129  Master*      N  VC   '+(ok?'1  vcp-255/1/2':'')];
 if(ok)L.push('1 (FPC 1)  Prsnt    '+SN.ACC2+' ex4300-48p     129  Backup       N  VC   0  vcp-255/1/2');else L.push('',U('[tutor] Falta: '+[!S.vcp&&'convertir xe-0/1/2 en puerto VC en los dos switches',!S.cab&&'el cable entre los puertos VC',!S.pre&&'el preprovisioned con los dos seriales (show chassis hardware) y commit en ACC1'].filter(Boolean).join('; ')+'.'));return L}
export function mcPairs(d){const o={};for(const st of Object.keys(d.jx||{})){let m;if(m=/^interfaces (ae\d+) aggregated-ether-options mc-ae (.+)$/.exec(st)){const t=m[2].split(/\s+/);for(let i=0;i+1<t.length;i+=2)o[m[1]+'.'+t[i]]=t[i+1]}if(m=/^interfaces (ae\d+) aggregated-ether-options lacp (system-id|admin-key) (\S+)$/.exec(st))o[m[1]+'.'+m[2]]=m[3].toLowerCase();if(m=/^protocols iccp local-ip-addr (\S+)$/.exec(st))o.local=m[1];if(m=/^protocols iccp peer (\S+) (.+)$/.exec(st)){o.peer=m[1];const t=m[2].split(/\s+/);for(let i=0;i<t.length;i++){if(t[i]==='redundancy-group-id-list')o.rg=t[i+1];if(t[i]==='liveness-detection')o.live=1}}if(m=/^multi-chassis multi-chassis-protection (\S+) interface (ae\d+)$/.exec(st)){o.mcpPeer=m[1];o.mcpIf=m[2]}if(m=/^interfaces ge-0\/0\/21 unit 0 family inet address ([\d.]+)\/\d+$/.exec(st))o.ip=m[1];if(m=/^switch-options service-id (\d+)$/.exec(st))o.sid=m[1]}return o}
export function iccpUp(env){const a=mcPairs(env.D.CORE),b=mcPairs(env.D.CORE2);return!!(a.local&&b.local&&a.local===a.ip&&b.local===b.ip&&a.peer===b.local&&b.peer===a.local&&a.live&&b.live&&env.link('CORE:Gi0/22','CORE2:Gi0/22'))}
function iccpShow(d,env){const P=mcPairs(d);if(!P.peer)return[E('error: the iccp subsystem is not running')];const up=iccpUp(env);return['Redundancy Group Information for peer '+P.peer,'  TCP Connection       : '+(up?'Established':'Not Established'),'  Liveliness Detection : '+(up?'Up':'Down'),'Redundancy Group ID          Status','  '+String(P.rg||'-').padEnd(29)+(up?'Up':'Down'),'','Client Application: lacpd','  Redundancy Group IDs Joined: '+(up?P.rg||'-':'None'),'Client Application: MCSNOOPD','  Redundancy Group IDs Joined: '+(up?P.rg||'-':'None')]}
/* ---------- Zona 7: rutas estáticas y OSPF en la consola 3D ----------
   Cisco IOS: ip route, router ospf, network … area, passive-interface. Aruba AOS-CX: ip route <prefijo> <nh>, router ospf,
   area, ip ospf <id> area, ip ospf passive. Junos: routing-options static/router-id, protocols ospf area … interface irb.N [passive]. */
let envZ=null;
const n32=ip=>ip.split('.').reduce((a,b)=>a*256+(+b),0);
const netO=(ip,len)=>{const m=len?Math.floor(n32(ip)/Math.pow(2,32-len))*Math.pow(2,32-len):0;return[24,16,8,0].map(b=>Math.floor(m/Math.pow(2,b))%256).join('.')};
const inNet=(ip,net,len)=>netO(ip,len)===netO(net,len);
const aD=a=>/^\d+$/.test(String(a))?[24,16,8,0].map(b=>Math.floor(+a/Math.pow(2,b))%256).join('.'):String(a);
const areaOk=a=>/^\d+$/.test(a)||ipok(a);
const Z=d=>{const t=T(d);return t.z7||(t.z7={sr:[],o:null})};
const ZR=d=>d.z7||{sr:[],o:null};
const svOn=(d,v)=>{const s=d.svi[v];return!!s&&s.ip&&s.up&&(d.v!=='juniper'||Object.values(d.l3||{}).map(Number).includes(+v))};
export function z7i(d){const z=ZR(d),o=z.o,r={on:false,rid:null,ifs:[]};if(!o)return r;
 const sv=Object.keys(d.svi).filter(v=>svOn(d,v)).map(v=>({vid:+v,ip:d.svi[v].ip,len:d.svi[v].len}));
 r.rid=o.rid||sv.map(x=>x.ip).sort((a,b)=>n32(b)-n32(a))[0]||null;
 if(d.v==='cisco'){r.on=true;for(const x of sv){let ar=(o.ifA||{})[x.vid];if(ar==null)for(const n of o.nets||[]){const w=n32(n.wild),m=4294967295-w;if(((n32(x.ip)&m)>>>0)===((n32(n.net)&m)>>>0)){ar=n.area;break}}if(ar==null)continue;const nm='Vlan'+x.vid,pas=o.pdef?!(o.nop||[]).includes(x.vid):(o.pas||[]).includes(x.vid);r.ifs.push({...x,area:aD(ar),pas,name:nm})}}
 else if(d.v!=='juniper'){r.on=d.v==='aruba'||!!o.en;for(const x of sv){const ar=(o.ifA||{})[x.vid];if(ar==null)continue;r.ifs.push({...x,area:aD(ar),pas:o.pdef?(o.ifP||{})[x.vid]!==false:!!(o.ifP||{})[x.vid],noarea:!(o.areas||[]).includes(aD(ar)),name:'vlan'+x.vid})}}
 else{const A=o.ja||{};if(!Object.keys(A).length)return r;r.on=true;for(const[ar,ifs]of Object.entries(A))for(const[vid,c]of Object.entries(ifs)){const x=sv.find(s=>s.vid===+vid);if(x)r.ifs.push({...x,area:ar,pas:!!c.passive,name:'irb.'+vid})}}
 return r}
function l2ok(a,b,vid){const E=envZ;if(!E||!E.cables)return false;const has=(d,g)=>{const i=eff(d,g);return i.up&&(i.mode==='access'&&+i.access===vid||i.mode==='trunk'&&(!i.allowed||i.allowed.includes(vid)))};
 return E.cables.some(c=>{const[da,ga]=c.a.split(':'),[db,gb]=c.b.split(':');return(da===a.name&&db===b.name&&has(a,ga)&&has(b,gb))||(db===a.name&&da===b.name&&has(a,gb)&&has(b,ga))})}
export function z7nb(d){const me=z7i(d),out=[];if(!me.on||!envZ)return out;const D=envZ.D||{};
 for(const o of Object.values(D)){if(!o||o===d)continue;const ot=z7i(o);if(!ot.on)continue;
  for(const a of me.ifs)for(const b of ot.ifs){if(a.pas||b.pas||a.noarea||b.noarea||a.len!==b.len||!inNet(a.ip,b.ip,a.len)||a.area!==b.area||me.rid===ot.rid)continue;if(!l2ok(d,o,a.vid))continue;out.push({d:o,rid:ot.rid,ip:b.ip,my:a})}}
 return out}
function z7why(d){const me=z7i(d),W=me.ifs.filter(i=>i.vid===900)[0];if(!me.on)return'OSPF no está configurado.';if(!svOn(d,900))return'La interfaz del enlace (VLAN 900) no tiene IP o está abajo.';if(!W)return'La interfaz de la VLAN 900 no está dentro de OSPF.';if(W.pas)return'La interfaz de la VLAN 900 es pasiva: no manda hellos.';if(W.noarea)return'El área '+W.area+' no está creada dentro de router ospf.';
 const D=envZ&&envZ.D||{},o=Object.values(D).find(x=>x&&x!==d&&z7i(x).on);if(!o)return'No hay otro router con OSPF.';if(!l2ok(d,o,900))return'No hay capa 2 hacia el otro router en la VLAN 900: revisa la fibra y que el puerto esté en la VLAN 900.';
 const Wo=z7i(o).ifs.find(i=>i.vid===900);if(Wo&&Wo.area!==W.area)return'Las áreas no coinciden: aquí '+W.area+', del otro lado '+Wo.area+'.';if(z7i(o).rid===me.rid)return'Router-id duplicado.';return''}
export function z7routes(d){const o=[],me=ZR(d),conn=rt3(d);for(const s of me.sr||[]){if(conn.some(c=>inNet(s.nh,c.net,c.len)))o.push({k:'S',net:s.net,len:s.len,nh:s.nh,via:(conn.find(c=>inNet(s.nh,c.net,c.len))||{}).via})}
 for(const n of z7nb(d))for(const i of z7i(n.d).ifs){const net=netO(i.ip,i.len);if(conn.some(c=>c.net===net&&c.len===i.len)||o.some(x=>x.net===net&&x.len===i.len&&x.k==='S'))continue;o.push({k:'O',net,len:i.len,nh:n.ip,via:pn(d.v,'Vl'+n.my.vid)})}
 return o}
function z7show(d,w,out){const k=(...p)=>p.every((x,i)=>w[i]&&x.startsWith(w[i]))&&w.length===p.length,v=d.v,me=z7i(d);
 const nb=k('ip','ospf','neighbor')||k('ip','ospf','neighbors')||(v==='juniper'&&k('ospf','neighbor'));
 if(nb){d.ran.ospf=1;const N=z7nb(d),why=N.length?'':z7why(d);
  if(!me.on){out.push(v==='juniper'?E('error: OSPF instance is not running'):'',U('[tutor] '+(why||'OSPF no está configurado.')));return 1}
  if(v==='cisco')out.push('','Neighbor ID     Pri   State           Dead Time   Address         Interface',...N.map(n=>n.rid.padEnd(16)+'  1   FULL/DR         00:00:35    '+n.ip.padEnd(16)+'Vlan'+n.my.vid));
  else if(v==='aruba')out.push('','OSPF Process ID 1 VRF default','==============================','','Total Number of Neighbors: '+N.length,'','Neighbor ID      Priority  State             Nbr Address       Interface','-------------------------------------------------------------------------',...N.map(n=>n.rid.padEnd(17)+'1'.padEnd(10)+'FULL/DR'.padEnd(18)+n.ip.padEnd(18)+'vlan'+n.my.vid));
  else out.push('Address          Interface              State           ID               Pri  Dead',...N.map(n=>n.ip.padEnd(17)+('irb.'+n.my.vid).padEnd(23)+'Full'.padEnd(16)+n.rid.padEnd(17)+'128    35'));
  if(why)out.push(U('[tutor] Sin vecinos. '+why));return 1}
 if(k('ip','ospf','interface','brief')||k('ip','ospf','interface')||(v==='juniper'&&k('ospf','interface'))){d.ran.ospf=1;if(!me.on){out.push(U('[tutor] OSPF no está configurado.'));return 1}const N=z7nb(d);
  out.push(v==='juniper'?'Interface           State   Area            DR ID           BDR ID          Nbrs':'Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C',...me.ifs.map(i=>{const c=N.filter(n=>n.my.vid===i.vid).length;return v==='juniper'?i.name.padEnd(20)+'DR'.padEnd(8)+i.area.padEnd(16)+String(me.rid).padEnd(16)+'0.0.0.0'.padEnd(16)+c:(v==='cisco'?'Vl'+i.vid:'vlan'+i.vid).padEnd(13)+'1'.padEnd(6)+i.area.padEnd(16)+(i.ip+'/'+i.len).padEnd(19)+'1'.padEnd(6)+(i.pas?'DR (pasiva)':c?'DR':'WAIT').padEnd(6)+' '+c+'/'+c}));return 1}
 return 0}
export function z7cfgLines(d,c){const z=c?(c.z7||{}):ZR(d),o=z.o,v=d.v,r=[];
 if(v==='cisco'){for(const s of z.sr||[])r.push('ip route '+s.net+' '+l2m(s.len)+' '+s.nh);if(o){r.push('router ospf 1');if(o.rid)r.push(' router-id '+o.rid);if(o.pdef)r.push(' passive-interface default');for(const x of o.nop||[])r.push(' no passive-interface Vlan'+x);for(const x of o.pas||[])r.push(' passive-interface Vlan'+x);for(const n of o.nets||[])r.push(' network '+n.net+' '+n.wild+' area '+n.area);r.push('!')}return r}
 if(v==='aruba'){for(const s of z.sr||[])r.push('ip route '+s.net+'/'+s.len+' '+s.nh);if(o){r.push('router ospf 1');if(o.rid)r.push('    router-id '+o.rid);if(o.pdef)r.push('    passive-interface default');for(const a of o.areas||[])r.push('    area '+a);for(const[vid,a]of Object.entries(o.ifA||{}))r.push('interface vlan '+vid,'    ip ospf 1 area '+aD(a),...((o.ifP||{})[vid]?['    ip ospf passive']:[]))}return r}
 for(const s of z.sr||[])r.push('set routing-options static route '+s.net+'/'+s.len+' next-hop '+s.nh);if(o&&o.rid)r.push('set routing-options router-id '+o.rid);for(const[a,ifs]of Object.entries((o&&o.ja)||{}))for(const[vid,x]of Object.entries(ifs))r.push('set protocols ospf area '+a+' interface irb.'+vid+(x.passive?' passive':''));return r}
const OK=()=>1;
export function z7run(d,line,env,out){envZ=env;const tk=toks(line),v=d.v;let a;const lw=tk.map(x=>x.toLowerCase());
 const showW=s=>s.toLowerCase().split(/\s+/);
 // show (todos los modos operativos y do/run)
 {let w=null;if(v!=='juniper'&&(a=mt(tk,'show **'))&&d.mode!=='exec'||v==='cisco'&&d.mode==='exec'&&(a=mt(tk,'show **')))w=a[1];else if(v!=='juniper'&&(a=mt(tk,'do show **')))w=a[2];else if(v==='juniper'&&d.mode==='op'&&(a=mt(tk,'show **')))w=a[1];else if(v==='juniper'&&(a=mt(tk,'run show **')))w=a[2];
  if(w!=null){if(z7show(d,showW(w),out))return 1;return 0}}
 if(v!=='juniper'&&d.mode==='if'&&/^(no )?(ip route |router ospf )/i.test(line))d.mode='conf';
 if(v==='cisco'){
  if(d.mode==='rtr'){const o=Z(d).o;
   if(a=mt(tk,'router-id *')){if(!ipok(a[1])){out.push(E('% Invalid input'));return 1}o.rid=a[1];dirty(d);return 1}
   if(a=mt(tk,'network * * area *')){if(!ipok(a[1])||!ipok(a[2])||!areaOk(a[4])){out.push(E("% Invalid input detected at '^' marker."));return 1}o.nets=o.nets.filter(n=>!(n.net===a[1]&&n.wild===a[2]));o.nets.push({net:a[1],wild:a[2],area:a[4]});dirty(d);if(/^255\./.test(a[2]))out.push(U('[tutor] En network va la wildcard, no la máscara: /24 → 0.0.0.255, /30 → 0.0.0.3.'));return 1}
   if(a=mt(tk,'no network * * area *')){o.nets=o.nets.filter(n=>!(n.net===a[2]&&n.wild===a[3]));dirty(d);return 1}
   if(mt(tk,'passive-interface default')){o.pdef=true;o.nop=[];dirty(d);return 1}
   if((a=mt(tk,'passive-interface *'))||(a=mt(tk,'passive-interface vlan *'))){const g=pif('cisco',a.slice(1).join(''))||pif('cisco','vlan'+a[a.length-1]);const m=g&&/^Vl(\d+)$/.exec(g);if(!m){out.push(E("% Invalid input detected at '^' marker."));return 1}const x=+m[1];if(o.pdef)o.nop=(o.nop||[]).filter(y=>y!==x);else if(!o.pas.includes(x))o.pas.push(x);dirty(d);return 1}
   if((a=mt(tk,'no passive-interface *'))||(a=mt(tk,'no passive-interface vlan *'))){const g=pif('cisco',a.slice(2).join(''))||pif('cisco','vlan'+a[a.length-1]);const m=g&&/^Vl(\d+)$/.exec(g);if(!m){out.push(E("% Invalid input detected at '^' marker."));return 1}const x=+m[1];if(o.pdef){o.nop=o.nop||[];if(!o.nop.includes(x))o.nop.push(x)}else o.pas=o.pas.filter(y=>y!==x);dirty(d);return 1}
   if(mt(tk,'exit')){d.mode='conf';return 1}if(mt(tk,'end')){d.mode='priv';return 1}
   d.mode='conf';return 0}
  if(d.mode==='conf'){
   if(a=mt(tk,'router ospf *')){if(!/^\d+$/.test(a[2])){out.push(E('% Invalid input'));return 1}const z=Z(d);z.o=z.o||{nets:[],pas:[],pdef:false};d.mode='rtr';dirty(d);if(!d.iprt)out.push(U('[tutor] Ojo: ip routing está apagado. OSPF se configura, pero el switch no va a rutear.'));return 1}
   if(mt(tk,'no router ospf *')){Z(d).o=null;dirty(d);return 1}
   if((a=mt(tk,'ip route * * *'))&&!(a[2]==='0.0.0.0'&&a[3]==='0.0.0.0')){const len=m2l(a[3]);if(!ipok(a[2])||len==null||!ipok(a[4])){out.push(E('% Invalid input detected at \'^\' marker.'));if(/\//.test(a[2]))out.push(U('[tutor] En Cisco la ruta lleva máscara completa: ip route 192.168.210.0 255.255.255.0 10.1.0.2'));return 1}const z=Z(d),net=netO(a[2],len);if(!z.sr.some(s=>s.net===net&&s.len===len&&s.nh===a[4]))z.sr.push({net,len,nh:a[4]});dirty(d);if(!d.iprt)out.push(U('[tutor] Sin ip routing la ruta no se usa para rutear.'));return 1}
   if((a=mt(tk,'no ip route * * *'))&&!(a[3]==='0.0.0.0'&&a[4]==='0.0.0.0')){const len=m2l(a[4]),z=Z(d);z.sr=z.sr.filter(s=>!(s.net===netO(a[3],len||0)&&s.len===len&&s.nh===a[5]));dirty(d);return 1}
   return 0}
  if(d.mode==='if'&&d.ctx&&d.ctx.length===1&&/^Vl\d+$/.test(d.ctx[0])){const vid=+d.ctx[0].slice(2);
   if(a=mt(tk,'ip ospf * area *')){if(!areaOk(a[4])){out.push(E('% Invalid input'));return 1}const z=Z(d);z.o=z.o||{nets:[],pas:[],pdef:false};z.o.ifA=z.o.ifA||{};z.o.ifA[vid]=a[4];dirty(d);return 1}
   if(mt(tk,'no ip ospf * area *')){const z=Z(d);if(z.o&&z.o.ifA)delete z.o.ifA[vid];dirty(d);return 1}}
  return 0}
 if(v==='aruba'){
  if(d.mode==='ospf'){const o=Z(d).o;
   if(a=mt(tk,'router-id *')){if(!ipok(a[1])){out.push(E('Invalid input: '+a[1]));return 1}o.rid=a[1];dirty(d);return 1}
   if(a=mt(tk,'area *')){if(!areaOk(a[1])){out.push(E('Invalid input: '+a[1]));return 1}const x=aD(a[1]);if(!o.areas.includes(x))o.areas.push(x);dirty(d);return 1}
   if(a=mt(tk,'no area *')){o.areas=o.areas.filter(x=>x!==aD(a[2]));dirty(d);return 1}
   if(mt(tk,'passive-interface default')){o.pdef=true;dirty(d);return 1}if(mt(tk,'no passive-interface default')){o.pdef=false;dirty(d);return 1}
   if(mt(tk,'exit')){d.mode='conf';return 1}if(mt(tk,'end')){d.mode='priv';return 1}
   d.mode='conf';return 0}
  if(d.mode==='conf'){
   if(a=mt(tk,'router ospf *')){if(!/^\d+$/.test(a[2])){out.push(E('Invalid input: '+a[2]));return 1}const z=Z(d);z.o=z.o||{areas:[],ifA:{},ifP:{},pdef:false};d.mode='ospf';dirty(d);return 1}
   if(mt(tk,'no router ospf *')){Z(d).o=null;dirty(d);return 1}
   if((a=mt(tk,'ip route * *'))&&a[2]!=='0.0.0.0/0'){const m=/^([\d.]+)\/(\d+)$/.exec(a[2]);if(!m||!ipok(m[1])||+m[2]>32||!ipok(a[3])){out.push(E('Invalid input: '+a[2]));if(!m)out.push(U('[tutor] En AOS-CX la ruta lleva prefijo: ip route 192.168.210.0/24 10.1.0.2'));return 1}const z=Z(d),len=+m[2],net=netO(m[1],len);if(!z.sr.some(s=>s.net===net&&s.len===len&&s.nh===a[3]))z.sr.push({net,len,nh:a[3]});dirty(d);return 1}
   if((a=mt(tk,'no ip route * *'))&&a[3]!=='0.0.0.0/0'){const m=/^([\d.]+)\/(\d+)$/.exec(a[3]);if(m){const z=Z(d);z.sr=z.sr.filter(s=>!(s.net===netO(m[1],+m[2])&&s.len===+m[2]&&s.nh===a[4]))}dirty(d);return 1}
   return 0}
  if(d.mode==='if'&&d.ctx&&d.ctx.length===1&&/^Vl\d+$/.test(d.ctx[0])){const vid=+d.ctx[0].slice(2),z=Z(d);
   if(a=mt(tk,'ip ospf * area *')){if(!areaOk(a[4])){out.push(E('Invalid input: '+a[4]));return 1}if(!z.o){out.push(U('[tutor] Primero crea el proceso: router ospf 1 (con su router-id y su área).'));z.o={areas:[],ifA:{},ifP:{},pdef:false}}z.o.ifA[vid]=aD(a[4]);dirty(d);if(!z.o.areas.includes(aD(a[4])))out.push(U('[tutor] El área '+aD(a[4])+' todavía no existe en router ospf 1: agrégala con area '+aD(a[4])+'.'));return 1}
   if(mt(tk,'no ip ospf * area *')){if(z.o)delete z.o.ifA[vid];dirty(d);return 1}
   if(mt(tk,'ip ospf passive')){z.o=z.o||{areas:[],ifA:{},ifP:{},pdef:false};z.o.ifP[vid]=true;dirty(d);return 1}
   if(mt(tk,'no ip ospf passive')){if(z.o)z.o.ifP[vid]=false;dirty(d);return 1}}
  return 0}
 // Junos (modo configuración)
 if(d.mode!=='cfg')return 0;const set=lw[0]==='set',del=lw[0]==='delete';if(!set&&!del)return 0;const r=tk.slice(1),z=Z(d);
 if(a=mt(r,'routing-options router-id *')){if(set){if(!ipok(a[2])){out.push(E('invalid value'));return 1}z.o=z.o||{ja:{}};z.o.rid=a[2]}else if(z.o)delete z.o.rid;d.saved=false;out.push({t:'[edit]',c:'dim'});return 1}
 if((a=mt(r,'routing-options static route * next-hop *'))&&a[3]!=='0.0.0.0/0'){const m=/^([\d.]+)\/(\d+)$/.exec(a[3]);if(!m||!ipok(a[5])){out.push(E('invalid prefix'),U('[tutor] Con prefijo: 192.168.210.0/24'));return 1}const len=+m[2],net=netO(m[1],len);if(set){if(!z.sr.some(s=>s.net===net&&s.len===len&&s.nh===a[5]))z.sr.push({net,len,nh:a[5]})}else z.sr=z.sr.filter(s=>!(s.net===net&&s.len===len&&s.nh===a[5]));d.saved=false;out.push({t:'[edit]',c:'dim'});return 1}
 if((a=mt(r,'protocols ospf area * interface *'))||(a=mt(r,'protocols ospf area * interface * passive'))){const ar=aD(a[3]),m=/^irb\.(\d+)$/.exec(a[5]);if(!areaOk(a[3])){out.push(E('invalid value'));return 1}if(!m){out.push(E('invalid interface'),U('[tutor] En este laboratorio OSPF va en las irb: irb.900'));return 1}const vid=+m[1],pas=r.length===7;
  z.o=z.o||{ja:{}};z.o.ja=z.o.ja||{};if(set){(z.o.ja[ar]=z.o.ja[ar]||{})[vid]=Object.assign((z.o.ja[ar]||{})[vid]||{},pas?{passive:true}:{})}else if(z.o.ja[ar]){if(pas&&z.o.ja[ar][vid])delete z.o.ja[ar][vid].passive;else delete z.o.ja[ar][vid];if(!Object.keys(z.o.ja[ar]).length)delete z.o.ja[ar]}
  d.saved=false;out.push({t:'[edit]',c:'dim'});return 1}
 if(del&&mt(r,'protocols ospf')){if(z.o)z.o.ja={};d.saved=false;out.push({t:'[edit]',c:'dim'});return 1}
 return 0}
/* ---------- Zona 8: port security y DHCP snooping en la consola 3D ----------
   Cisco IOS: switchport port-security [maximum|mac-address sticky|violation], ip dhcp snooping [vlan], ip dhcp snooping trust.
   Aruba AOS-CX: port-access port-security enable; interface → port-access port-security (enable, client-limit, sticky-learn enable),
   port-access security violation action shutdown; dhcpv4-snooping (global y en vlan), dhcpv4-snooping trust.
   Junos ELS: switch-options interface … interface-mac-limit N packet-action shutdown, persistent-learning; vlans … forwarding-options dhcp-security. */
const Z8=d=>{const t=T(d);return t.z8||(t.z8={ps:{},apsg:false,sn:{on:false,vlans:[],trust:[]},jdh:[]})};
const Z8R=d=>d.z8||{ps:{},apsg:false,sn:{on:false,vlans:[],trust:[]},jdh:[]};
export function z8ps(d,g){const z=Z8R(d),x=z.ps[g]||{};if(d.v==='juniper')return{on:!!x.max,max:x.max||0,sticky:!!x.sticky,viol:x.act||''};
 if(d.v==='aruba')return{on:!!z.apsg&&!!x.on,ifon:!!x.on,max:x.max||1,sticky:!!x.sticky,viol:x.viol||'notify'};return{on:!!x.on,max:x.max||1,sticky:!!x.sticky,viol:x.viol||'shutdown'}}
export function z8snoop(d,vid){const z=Z8R(d);if(d.v==='juniper')return(z.jdh||[]).includes(d.vlans[vid]);return!!(z.sn.on&&z.sn.vlans.includes(+vid))}
export function z8trust(d,g){if(d.v==='juniper'){const i=d.ifs[g];return!!i&&i.mode==='trunk'}return Z8R(d).sn.trust.includes(g)}
const Z8G=['Gi0/1','Gi0/2','Gi0/3','Gi0/4'];
function z8show(d,w,out){const k=(...p)=>p.every((x,i)=>w[i]&&x.startsWith(w[i]))&&w.length===p.length,v=d.v,z=Z8R(d);
 if(v==='cisco'&&k('port-security')){d.ran.ps=1;out.push('Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action','                (Count)       (Count)          (Count)','---------------------------------------------------------------------------',...Z8G.filter(g=>z8ps(d,g).on).map(g=>{const x=z8ps(d,g);return g.padStart(11)+String(x.max).padStart(15)+String(x.sticky?1:0).padStart(13)+'0'.padStart(19)+'         '+x.viol[0].toUpperCase()+x.viol.slice(1)}),'---------------------------------------------------------------------------');if(!Z8G.some(g=>z8ps(d,g).on))out.push(U('[tutor] Ningún puerto tiene port security todavía.'));return 1}
 if(v==='aruba'&&(k('port-access','port-security','interface','all','client-status')||k('port-access','port-security'))){d.ran.ps=1;for(const g of Z8G){const x=z8ps(d,g);out.push('','Port '+pn('aruba',g),'  Port security : '+(x.on?'enabled':x.ifon?'enabled (sin activar global)':'disabled'),'  Client limit  : '+x.max,'  Sticky learn  : '+(x.sticky?'enabled':'disabled'),'  Violation     : '+x.viol)}if(Z8G.some(g=>z8ps(d,g).ifon)&&!z.apsg)out.push(U('[tutor] Falta activarlo global: port-access port-security enable.'));return 1}
 if(v==='juniper'&&k('ethernet-switching','table','persistent-learning')){d.ran.ps=1;out.push('MAC flags (S - static MAC, D - dynamic MAC, P - Persistent static)','','   Vlan name           MAC address        MAC flags    Logical interface');for(const g of ['Gi0/1','Gi0/2']){const i=d.ifs[g];if(!i)continue;const x=z8ps(d,g);out.push('   '+String(d.vlans[i.access]||'default').padEnd(20)+('0c:9d:92:a1:5e:0'+g.slice(-1)).padEnd(19)+(x.sticky?'P':'D').padEnd(13)+pn('juniper',g)+'.0')}return 1}
 if(v==='cisco'&&k('ip','dhcp','snooping')){d.ran.snoop=1;const s=z.sn;out.push('Switch DHCP snooping is '+(s.on?'enabled':'disabled'),'DHCP snooping is configured on following VLANs:',s.vlans.join(',')||'none','DHCP snooping is operational on following VLANs:',s.on&&s.vlans.length?s.vlans.join(','):'none','Insertion of option 82 is enabled','','Interface                  Trusted    Allow option    Rate limit (pps)','-----------------------    -------    ------------    ----------------',...s.trust.map(g=>pif('cisco',g)?(g.replace(/^Te/,'TenGigabitEthernet').replace(/^Gi/,'GigabitEthernet')).padEnd(27)+'yes        yes             unlimited':''));if(s.on&&s.vlans.length&&!s.trust.length)out.push(U('[tutor] Ningún puerto es confiable: también se tiran las respuestas del DHCP real.'));return 1}
 if(v==='aruba'&&k('dhcpv4-snooping')){d.ran.snoop=1;const s=z.sn;out.push('','DHCPv4-Snooping Information','','DHCPv4-Snooping     : '+(s.on?'Yes':'No'),'Enabled VLANs       : '+s.vlans.join(','),'','Ports Information:','',' Port      Trust',' --------  -----',...['Te0/1','Gi0/1','Gi0/2','Gi0/3'].map(g=>' '+pn('aruba',g).padEnd(10)+(s.trust.includes(g)?'Yes':'No')));return 1}
 if(v==='juniper'&&k('dhcp-security','binding')){d.ran.snoop=1;const L=z.jdh||[];if(!L.length){out.push(U('[tutor] dhcp-security no está activo en ninguna VLAN.'));return 1}out.push('IP address       MAC address        Vlan        Expires   State   Interface',...['Gi0/1','Gi0/2'].filter(g=>d.ifs[g]&&L.includes(d.vlans[d.ifs[g].access])).map(g=>('192.168.'+d.ifs[g].access+'.'+(50+ +g.slice(-1))).padEnd(17)+('0c:9d:92:a1:5e:0'+g.slice(-1)).padEnd(19)+String(d.vlans[d.ifs[g].access]).padEnd(12)+'85899'.padEnd(10)+'BOUND   '+pn('juniper',g)+'.0'));return 1}
 return 0}
export function z8cfgLines(d,c){const z=c?(c.z8||Z8R({})):Z8R(d),v=d.v,r=[];
 if(v==='juniper'){for(const[g,x]of Object.entries(z.ps)){const n=pn('juniper',g);if(x.max)r.push('set switch-options interface '+n+' interface-mac-limit '+x.max+(x.act?' packet-action '+x.act:''));if(x.sticky)r.push('set switch-options interface '+n+' persistent-learning')}for(const n of z.jdh||[])r.push('set vlans '+n+' forwarding-options dhcp-security');return r}
 if(v==='cisco'){if(z.sn.on)r.push('ip dhcp snooping');if(z.sn.vlans.length)r.push('ip dhcp snooping vlan '+z.sn.vlans.join(','));for(const g of [...new Set(Object.keys(z.ps).concat(z.sn.trust))]){const x=z.ps[g];r.push('interface '+pn('cisco',g));if(x&&x.on){r.push(' switchport port-security');if(x.max&&x.max!==1)r.push(' switchport port-security maximum '+x.max);if(x.sticky)r.push(' switchport port-security mac-address sticky');if(x.viol&&x.viol!=='shutdown')r.push(' switchport port-security violation '+x.viol)}if(z.sn.trust.includes(g))r.push(' ip dhcp snooping trust');r.push('!')}return r}
 if(z.apsg)r.push('port-access port-security enable');if(z.sn.on)r.push('dhcpv4-snooping');for(const vid of z.sn.vlans)r.push('vlan '+vid,'    dhcpv4-snooping');for(const g of [...new Set(Object.keys(z.ps).concat(z.sn.trust))]){const x=z.ps[g];r.push('interface '+pn('aruba',g));if(x){if(x.viol==='shutdown')r.push('    port-access security violation action shutdown');r.push('    port-access port-security');if(x.on)r.push('        enable');if(x.max&&x.max!==1)r.push('        client-limit '+x.max);if(x.sticky)r.push('        sticky-learn enable')}if(z.sn.trust.includes(g))r.push('    dhcpv4-snooping trust')}return r}
export function z8run(d,line,env,out){const tk=toks(line),v=d.v;let a;const lw=tk.map(x=>x.toLowerCase());
 {let w=null;if(v!=='juniper'&&(a=mt(tk,'show **'))&&(d.mode==='priv'||d.mode==='exec'||v==='aruba'))w=a[1];else if(v!=='juniper'&&(a=mt(tk,'do show **')))w=a[2];else if(v==='juniper'&&d.mode==='op'&&(a=mt(tk,'show **')))w=a[1];else if(v==='juniper'&&(a=mt(tk,'run show **')))w=a[2];
  if(w!=null)return z8show(d,w.toLowerCase().split(/\s+/),out)}
 if(v==='juniper'){if(d.mode==='op'&&/^clear ethernet-switching recovery-timeout/i.test(line))return 1;if(d.mode!=='cfg')return 0;const set=lw[0]==='set',del=lw[0]==='delete';if(!set&&!del)return 0;const r=tk.slice(1),z=Z8(d);
  if((a=mt(r,'switch-options interface * interface-mac-limit *'))||(a=mt(r,'switch-options interface * interface-mac-limit * packet-action *'))||(a=mt(r,'switch-options interface * persistent-learning'))){const g=pif('juniper',a[2]);if(!g){out.push(E('syntax error.'),U('[tutor] Sin unidad: ge-0/0/0'));return 1}
   const x=z.ps[g]=z.ps[g]||{};if(/persistent-learning$/i.test(line)){if(set)x.sticky=true;else delete x.sticky}else{if(set){if(!/^\d+$/.test(a[4])){out.push(E('invalid value'));return 1}x.max=+a[4];if(a[6]){const p=['drop','drop-and-log','log','none','shutdown'].find(q=>q.startsWith(a[6].toLowerCase()));if(!p){out.push(E('syntax error.'));return 1}x.act=p}}else{delete x.max;delete x.act}}
   d.saved=false;out.push({t:'[edit]',c:'dim'});return 1}
  if(a=mt(r,'vlans * forwarding-options dhcp-security')){const n=a[1];if(!Object.values(T(d).vlans).includes(n)&&set){out.push(E('error: VLAN '+n+' does not exist'),U('[tutor] Usa el nombre de la VLAN, por ejemplo VENTAS.'));return 1}z.jdh=z.jdh||[];if(set){if(!z.jdh.includes(n))z.jdh.push(n)}else z.jdh=z.jdh.filter(x=>x!==n);d.saved=false;out.push({t:'[edit]',c:'dim'});return 1}
  return 0}
 const z=()=>Z8(d),C=d.ctx||[];
 if(v==='cisco'){
  if(d.mode==='conf'){if(mt(tk,'ip dhcp snooping')){z().sn.on=true;dirty(d);return 1}if(mt(tk,'no ip dhcp snooping')){z().sn.on=false;dirty(d);return 1}
   if(a=mt(tk,'ip dhcp snooping vlan *')){const L=String(a[4]).split(',').map(Number).filter(x=>x>0&&x<4095);if(!L.length){out.push(E("% Invalid input detected at '^' marker."));return 1}const s=z().sn;s.vlans=[...new Set(s.vlans.concat(L))];dirty(d);if(!s.on)out.push(U('[tutor] Falta encenderlo de forma global: ip dhcp snooping.'));return 1}
   if(a=mt(tk,'no ip dhcp snooping vlan *')){const s=z().sn;s.vlans=s.vlans.filter(x=>x!==+a[5]);dirty(d);return 1}return 0}
  if(d.mode==='if'||d.mode==='range'){const each=f=>{for(const g of C)f(g);dirty(d);return 1},P=g=>z().ps[g]=z().ps[g]||{max:1,viol:'shutdown'};
   if(mt(tk,'switchport port-security')){const bad=C.find(g=>IF(d,g).mode!=='access');if(bad){out.push(E('Command rejected: '+pn('cisco',bad)+' is a dynamic port.'),U('[tutor] Port security solo va en puertos de acceso fijos: primero switchport mode access.'));return 1}return each(g=>P(g).on=true)}
   if(mt(tk,'no switchport port-security'))return each(g=>P(g).on=false);
   if(a=mt(tk,'switchport port-security maximum *')){if(!/^\d+$/.test(a[3])||+a[3]<1){out.push(E("% Invalid input detected at '^' marker."));return 1}return each(g=>P(g).max=+a[3])}
   if(mt(tk,'switchport port-security mac-address sticky'))return each(g=>P(g).sticky=true);
   if(mt(tk,'no switchport port-security mac-address sticky'))return each(g=>P(g).sticky=false);
   if(a=mt(tk,'switchport port-security violation *')){const m=['protect','restrict','shutdown'].find(q=>q.startsWith(a[3].toLowerCase()));if(!m){out.push(E("% Invalid input detected at '^' marker."));return 1}return each(g=>P(g).viol=m)}
   if(mt(tk,'ip dhcp snooping trust'))return each(g=>{const s=z().sn;if(!s.trust.includes(g))s.trust.push(g)});
   if(mt(tk,'no ip dhcp snooping trust'))return each(g=>{const s=z().sn;s.trust=s.trust.filter(x=>x!==g)});return 0}
  return 0}
 if(d.mode==='psec'){const x=z().ps[C[0]];
  if(mt(tk,'enable')){x.on=true;dirty(d);if(!z().apsg)out.push(U('[tutor] Falta activarlo de forma global: port-access port-security enable.'));return 1}if(mt(tk,'no enable')){x.on=false;dirty(d);return 1}
  if(a=mt(tk,'client-limit *')){if(!/^\d+$/.test(a[1])||+a[1]<1||+a[1]>64){out.push(E('Invalid input: '+a[1]));return 1}x.max=+a[1];dirty(d);return 1}
  if(mt(tk,'sticky-learn enable')){x.sticky=true;dirty(d);return 1}if(mt(tk,'no sticky-learn enable')){x.sticky=false;dirty(d);return 1}
  if(mt(tk,'exit')){d.mode='if';return 1}if(mt(tk,'end')){d.mode='priv';d.ctx=null;return 1}d.mode='if';return 0}
 if(d.mode==='conf'){if(mt(tk,'port-access port-security enable')){z().apsg=true;dirty(d);return 1}if(mt(tk,'no port-access port-security enable')){z().apsg=false;dirty(d);return 1}
  if(mt(tk,'dhcpv4-snooping')){z().sn.on=true;dirty(d);return 1}if(mt(tk,'no dhcpv4-snooping')){z().sn.on=false;dirty(d);return 1}return 0}
 if(d.mode==='vlan'){const vid=+d.ctx;if(mt(tk,'dhcpv4-snooping')){const s=z().sn;if(!s.vlans.includes(vid))s.vlans.push(vid);dirty(d);if(!s.on)out.push(U('[tutor] Falta encenderlo de forma global: dhcpv4-snooping (en configuración global).'));return 1}if(mt(tk,'no dhcpv4-snooping')){const s=z().sn;s.vlans=s.vlans.filter(x=>x!==vid);dirty(d);return 1}return 0}
 if(d.mode==='if'&&C.length&&!/^(Vl|Po)/.test(C[0])){const P=g=>z().ps[g]=z().ps[g]||{on:false,max:1,viol:'notify'};
  if(mt(tk,'port-access port-security')){if(C.length>1){out.push(U('[tutor] Configúralo puerto por puerto.'));return 1}P(C[0]);d.mode='psec';dirty(d);return 1}
  if(mt(tk,'port-access security violation action shutdown')){C.forEach(g=>P(g).viol='shutdown');dirty(d);return 1}
  if(mt(tk,'no port-access security violation action shutdown')){C.forEach(g=>P(g).viol='notify');dirty(d);return 1}
  if(mt(tk,'dhcpv4-snooping trust')){C.forEach(g=>{const s=z().sn;if(!s.trust.includes(g))s.trust.push(g)});dirty(d);return 1}
  if(mt(tk,'no dhcpv4-snooping trust')){C.forEach(g=>{const s=z().sn;s.trust=s.trust.filter(x=>x!==g)});dirty(d);return 1}}
 return 0}
/* ---------- Zona 9: PoE y 802.1X con RADIUS en la consola 3D ----------
   Cisco IOS: power inline auto|never, aaa new-model, radius server / address ipv4 / key, aaa authentication dot1x default group radius,
   dot1x system-auth-control, authentication port-control auto, dot1x pae authenticator. Aruba AOS-CX: [no] power-over-ethernet,
   radius-server host … key plaintext …, aaa authentication port-access dot1x authenticator [enable] (global e interfaz).
   Junos EX: poe interface … disable, access radius-server … secret, access profile …, protocols dot1x authenticator. */
const Z9=d=>{const t=T(d);return t.z9||(t.z9={poeoff:[],rsrv:{},rhost:{},rads:{},prof:{},dif:{}})};
const Z9R=d=>d.z9||{poeoff:[],rsrv:{},rhost:{},rads:{},prof:{},dif:{}};
export function z9poe(d,g){return!Z9R(d).poeoff.includes(g)}
export function z9rad(d){const z=Z9R(d);if(d.v==='juniper'){const P=(z.prof||{})[z.dprof];const s=P&&P.order==='radius'&&P.srv;return{glob:!!s,ip:s||null,key:s?(z.rads||{})[s]||null:null}}
 if(d.v==='cisco'){const s=Object.values(z.rsrv||{}).find(x=>x.ip)||{};return{glob:!!(z.aaa&&z.authdot1x&&z.sysauth),ip:s.ip||null,key:s.key||null}}const h=Object.entries(z.rhost||{})[0]||[];return{glob:!!z.dglob,ip:h[0]||null,key:h[1]||null}}
export function z9port(d,g){const x=(Z9R(d).dif||{})[g];if(!x)return false;return d.v==='cisco'?!!(x.pc&&x.pae):d.v==='aruba'?!!x.on:true}
function z9show(d,w,out){const k=(...p)=>p.every((x,i)=>w[i]&&x.startsWith(w[i]))&&w.length===p.length,v=d.v,G4=['Gi0/1','Gi0/2','Gi0/3','Gi0/4'];
 if((v==='cisco'&&k('power','inline'))||(v==='aruba'&&k('power-over-ethernet'))||(v==='juniper'&&k('poe','interface'))){d.ran.poe=1;
  if(v==='cisco')out.push('Interface Admin  Oper       Power   Device','--------- ------ ---------- ------- -------------------',...G4.map(g=>g.padEnd(10)+(z9poe(d,g)?'auto':'off').padEnd(7)+(z9poe(d,g)&&g==='Gi0/3'&&AP9(d)?'on':'off').padEnd(11)+(z9poe(d,g)&&g==='Gi0/3'&&AP9(d)?'13.4':'0.0').padEnd(8)+(z9poe(d,g)&&g==='Gi0/3'&&AP9(d)?'AP':'n/a')));
  else if(v==='aruba')G4.forEach(g=>out.push('','Status and Configuration Information for port '+pn('aruba',g),'  Power Enable      : '+(z9poe(d,g)?'Yes':'No'),'  PoE Port Status   : '+(!z9poe(d,g)?'disabled':g==='Gi0/3'&&AP9(d)?'Delivering':'Searching')));
  else out.push('Interface    Admin       Oper    Power','',...G4.map(g=>pn('juniper',g).padEnd(13)+(z9poe(d,g)?'Enabled':'Disabled').padEnd(12)+(z9poe(d,g)&&g==='Gi0/3'&&AP9(d)?'ON':'OFF').padEnd(8)+(z9poe(d,g)&&g==='Gi0/3'&&AP9(d)?'13.4W':'0.0W')));return 1}
 if((v==='cisco'&&(k('authentication','sessions')||k('dot1x','all')))||(v==='aruba'&&k('port-access','clients'))||(v==='juniper'&&k('dot1x','interface'))){d.ran.dot1x=1;const r=z9rad(d),ok=r.glob&&r.ip==='192.168.50.20'&&r.key==='PacketPath#9';const P=['Gi0/1','Gi0/2'].filter(g=>z9port(d,g));
  if(!P.length){out.push(U('[tutor] Ningún puerto tiene 802.1X activo.'));return 1}
  out.push(v==='juniper'?'Interface     Role           State':'Interface  Method  Status',...P.map(g=>(v==='juniper'?pn(v,g)+'.0':pn(v,g)).padEnd(v==='juniper'?14:11)+(v==='juniper'?'Authenticator  ':'dot1x   ')+(ok?(g==='Gi0/1'?(v==='juniper'?'Authenticated':'Authorized'):(v==='juniper'?'Held':'Unauthorized')):(v==='juniper'?'Connecting':'Unauthorized'))));
  if(!ok&&r.ip)out.push(U('[tutor] El RADIUS no valida: revisa su IP, la clave compartida y que 802.1X esté activo de forma global.'));return 1}
 return 0}
export function z9cfgLines(d,c){const z=c?(c.z9||Z9R({})):Z9R(d),v=d.v,r=[];
 if(v==='juniper'){for(const[ip,k]of Object.entries(z.rads||{}))r.push('set access radius-server '+ip+(k?' secret "'+k+'"':''));for(const[n,P]of Object.entries(z.prof||{})){if(P.order)r.push('set access profile '+n+' authentication-order '+P.order);if(P.srv)r.push('set access profile '+n+' radius authentication-server '+P.srv)}if(z.dprof)r.push('set protocols dot1x authenticator authentication-profile-name '+z.dprof);for(const g of Object.keys(z.dif||{}))r.push('set protocols dot1x authenticator interface '+pn('juniper',g)+' supplicant single');for(const g of z.poeoff||[])r.push('set poe interface '+pn('juniper',g)+' disable');return r}
 if(v==='cisco'){if(z.aaa)r.push('aaa new-model');if(z.authdot1x)r.push('aaa authentication dot1x default group radius');if(z.sysauth)r.push('dot1x system-auth-control');for(const[n,s]of Object.entries(z.rsrv||{})){r.push('radius server '+n);if(s.ip)r.push(' address ipv4 '+s.ip+' auth-port 1812 acct-port 1813');if(s.key)r.push(' key '+s.key)}
  for(const g of [...new Set(Object.keys(z.dif||{}).concat(z.poeoff||[]))]){const x=(z.dif||{})[g]||{};r.push('interface '+pn('cisco',g));if(x.pc)r.push(' authentication port-control auto');if(x.pae)r.push(' dot1x pae authenticator');if((z.poeoff||[]).includes(g))r.push(' power inline never');r.push('!')}return r}
 for(const[ip,k]of Object.entries(z.rhost||{}))r.push('radius-server host '+ip+' key plaintext '+k);if(z.dglob)r.push('aaa authentication port-access dot1x authenticator','    enable');
 for(const g of [...new Set(Object.keys(z.dif||{}).concat(z.poeoff||[]))]){r.push('interface '+pn('aruba',g));if(((z.dif||{})[g]||{}).on)r.push('    aaa authentication port-access dot1x authenticator','        enable');if((z.poeoff||[]).includes(g))r.push('    no power-over-ethernet')}return r}
let e9=null;const AP9=d=>!!(e9&&e9.cabled&&e9.cabled(d.name,'Gi0/3'));
export function z9run(d,line,env,out){e9=env;const tk=toks(line),v=d.v;let a;const lw=tk.map(x=>x.toLowerCase());
 {let w=null;if(v!=='juniper'&&(a=mt(tk,'show **'))&&(d.mode==='priv'||d.mode==='exec'||v==='aruba'))w=a[1];else if(v!=='juniper'&&(a=mt(tk,'do show **')))w=a[2];else if(v==='juniper'&&d.mode==='op'&&(a=mt(tk,'show **')))w=a[1];else if(v==='juniper'&&(a=mt(tk,'run show **')))w=a[2];
  if(w!=null)return z9show(d,w.toLowerCase().split(/\s+/),out)}
 const C=d.ctx||[],z=()=>Z9(d),ok=()=>{dirty(d);return 1};
 if(v==='juniper'){if(d.mode!=='cfg')return 0;const set=lw[0]==='set',del=lw[0]==='delete';if(!set&&!del)return 0;const r=tk.slice(1),Z=z(),jd=()=>{d.saved=false;out.push({t:'[edit]',c:'dim'});return 1};
  if(a=mt(r,'poe interface * disable')){const g=pif('juniper',a[2]);if(!g){out.push(E('syntax error.'));return 1}if(set){if(!Z.poeoff.includes(g))Z.poeoff.push(g)}else Z.poeoff=Z.poeoff.filter(x=>x!==g);return jd()}
  if(a=mt(r,'access radius-server * secret *')){if(!ipok(a[2])){out.push(E('invalid value'));return 1}if(set)Z.rads[a[2]]=a[4];else delete Z.rads[a[2]];return jd()}
  if(a=mt(r,'access profile * authentication-order *')){const P=Z.prof[a[2]]=Z.prof[a[2]]||{};if(set)P.order=a[4].toLowerCase();else delete P.order;return jd()}
  if(a=mt(r,'access profile * radius authentication-server *')){if(!ipok(a[5])){out.push(E('invalid value'));return 1}const P=Z.prof[a[2]]=Z.prof[a[2]]||{};if(set)P.srv=a[5];else delete P.srv;return jd()}
  if(a=mt(r,'protocols dot1x authenticator authentication-profile-name *')){if(set)Z.dprof=a[4];else delete Z.dprof;return jd()}
  if((a=mt(r,'protocols dot1x authenticator interface *'))||(a=mt(r,'protocols dot1x authenticator interface * supplicant *'))){const g=pif('juniper',a[4]);if(!g){out.push(E('syntax error.'),U('[tutor] Sin unidad: ge-0/0/0'));return 1}if(set)Z.dif[g]={sup:a[6]||'single'};else delete Z.dif[g];return jd()}
  return 0}
 if(v==='cisco'){
  if(d.mode==='rad'){const s=z().rsrv[d.radn];if(a=mt(tk,'address ipv4 *')||mt(tk,'address ipv4 * auth-port * acct-port *')){if(!ipok(a[2])){out.push(E('% Invalid input'));return 1}s.ip=a[2];return ok()}
   if(a=mt(tk,'key *')){s.key=a[1];return ok()}if(mt(tk,'exit')){d.mode='conf';return 1}if(mt(tk,'end')){d.mode='priv';return 1}d.mode='conf';return 0}
  if(d.mode==='conf'){if(mt(tk,'aaa new-model')){z().aaa=true;return ok()}
   if(mt(tk,'aaa authentication dot1x default group radius')){if(!z().aaa){out.push(E('% AAA must be configured.'),U('[tutor] Primero aaa new-model.'));return 1}z().authdot1x=true;return ok()}
   if(mt(tk,'dot1x system-auth-control')){z().sysauth=true;return ok()}if(mt(tk,'no dot1x system-auth-control')){z().sysauth=false;return ok()}
   if(a=mt(tk,'radius server *')){z().rsrv[a[2]]=z().rsrv[a[2]]||{};d.radn=a[2];d.mode='rad';return ok()}return 0}
  if(d.mode==='if'||d.mode==='range'){const each=f=>{for(const g of C)f(g);return ok()},X=g=>z().dif[g]=z().dif[g]||{};
   if(mt(tk,'power inline auto'))return each(g=>{z().poeoff=z().poeoff.filter(x=>x!==g)});if(mt(tk,'power inline never'))return each(g=>{if(!z().poeoff.includes(g))z().poeoff.push(g)});
   if(mt(tk,'authentication port-control auto')){const bad=C.find(g=>IF(d,g).mode!=='access');if(bad){out.push(E('% Error: 802.1X can not be configured on a dynamic port'),U('[tutor] Primero switchport mode access.'));return 1}return each(g=>X(g).pc=true)}
   if(mt(tk,'dot1x pae authenticator'))return each(g=>X(g).pae=true);if(mt(tk,'no authentication port-control auto'))return each(g=>X(g).pc=false)}
  return 0}
 if(d.mode==='d1x'){if(mt(tk,'enable')){z().dglob=true;return ok()}if(mt(tk,'no enable')){z().dglob=false;return ok()}if(mt(tk,'exit')){d.mode='conf';return 1}if(mt(tk,'end')){d.mode='priv';return 1}d.mode='conf';return 0}
 if(d.mode==='d1xif'){if(mt(tk,'enable')){z().dif[C[0]]={on:true};if(!z().dglob)out.push(U('[tutor] Falta activarlo de forma global: aaa authentication port-access dot1x authenticator enable.'));return ok()}if(mt(tk,'no enable')){delete z().dif[C[0]];return ok()}if(mt(tk,'exit')){d.mode='if';return 1}if(mt(tk,'end')){d.mode='priv';d.ctx=null;return 1}d.mode='conf';return 0}
 if(d.mode==='conf'){if(a=mt(tk,'radius-server host * key plaintext *')){if(!ipok(a[2])){out.push(E('Invalid input: '+a[2]));return 1}z().rhost={[a[2]]:a[5]};return ok()}
  if(mt(tk,'aaa authentication port-access dot1x authenticator enable')){z().dglob=true;return ok()}if(mt(tk,'aaa authentication port-access dot1x authenticator')){d.mode='d1x';return 1}return 0}
 if(d.mode==='if'&&C.length&&!/^(Vl|Po)/.test(C[0])){if(mt(tk,'power-over-ethernet')){C.forEach(g=>{z().poeoff=z().poeoff.filter(x=>x!==g)});return ok()}if(mt(tk,'no power-over-ethernet')){C.forEach(g=>{if(!z().poeoff.includes(g))z().poeoff.push(g)});return ok()}
  if(mt(tk,'aaa authentication port-access dot1x authenticator')){if(C.length>1){out.push(U('[tutor] Configúralo puerto por puerto.'));return 1}d.mode='d1xif';return 1}}
 return 0}
/* ---------- Zona 10: gestión segura (usuario, SSH, NTP, syslog) en la consola 3D ----------
   Cisco IOS: username … privilege 15 secret, ip domain-name, crypto key generate rsa modulus 2048, ip ssh version 2,
   line vty 0 4 / login local / transport input ssh, ntp server, logging host. Aruba AOS-CX: user … group administrators password plaintext,
   ssh server vrf default, ntp server, logging. Junos: system login user … class super-user, system services ssh, system ntp server, system syslog host … any any. */
const Z10=d=>{const t=T(d);return t.z10||(t.z10={users:{},ntp:[],log:[]})};
const Z10R=d=>d.z10||{users:{},ntp:[],log:[]};
export function z10ops(d){const z=Z10R(d);const ssh=d.v==='cisco'?!!(z.domain&&z.rsa>=2048&&z.vty&&z.vty.tr==='ssh'&&z.vty.local):d.v==='aruba'?!!z.ssh:!!z.ssh&&(d.v==='exos'?z.telnet===false:!z.telnet);
 return{user:!!z.users.netadmin,ssh,ntp:z.ntp.includes('192.168.50.10')&&(!['aruba','exos','voss'].includes(d.v)||!!z.ntpOn),log:z.log.includes('192.168.50.11')}}
function z10show(d,w,out){const k=(...p)=>p.every((x,i)=>w[i]&&x.startsWith(w[i]))&&w.length===p.length,z=Z10R(d),v=d.v;
 if((v==='cisco'&&k('ip','ssh'))||(v==='aruba'&&k('ssh','server'))){d.ran.ssh=1;const o=z10ops(d);out.push(o.ssh||(v==='cisco'&&z.rsa)?(v==='cisco'?'SSH Enabled - version '+(z.sshv===2?'2.0':'1.99'):'SSH server configuration on VRF default : SSH Version 2.0, TCP Port 22'):(v==='cisco'?'SSH Disabled - version 1.99':'SSH server is not enabled on VRF default.'));return 1}
 if((v!=='aruba'&&k('ntp','associations'))||(v==='aruba'&&k('ntp','servers'))){d.ran.ntp=1;if(!z.ntp.length){out.push(U('[tutor] No hay ningún servidor NTP configurado.'));return 1}out.push('     remote           refid      st t when poll reach','==========================================================',...z.ntp.map(ip=>(ip==='192.168.50.10'?'*':' ')+ip.padEnd(16)+(ip==='192.168.50.10'?' .GPS.            1 u   33   64  377':' .INIT.          16 u    -   64    0')));return 1}
 return 0}
export function z10cfgLines(d,c){const z=c?(c.z10||Z10R({})):Z10R(d),v=d.v,r=[];
 if(v==='juniper'){for(const u of Object.keys(z.users))r.push('set system login user '+u+' class super-user authentication encrypted-password "$6$pp$…"');if(z.ssh)r.push('set system services ssh');if(z.telnet)r.push('set system services telnet');z.ntp.forEach(ip=>r.push('set system ntp server '+ip));z.log.forEach(ip=>r.push('set system syslog host '+ip+' any any'));return r}
 if(v==='cisco'){if(z.domain)r.push('ip domain name '+z.domain);if(z.sshv===2)r.push('ip ssh version 2');for(const u of Object.keys(z.users))r.push('username '+u+' privilege 15 secret 9 $9$pp$…');z.ntp.forEach(ip=>r.push('ntp server '+ip));z.log.forEach(ip=>r.push('logging host '+ip));if(z.vty)r.push('line vty 0 4',z.vty.local?' login local':' login',' transport input '+(z.vty.tr==='all'?'telnet ssh':z.vty.tr));return r}
 if(z.ssh)r.push('ssh server vrf default');for(const u of Object.keys(z.users))r.push('user '+u+' group administrators password ciphertext AQBapZ…');z.ntp.forEach(ip=>r.push('ntp server '+ip));if(z.ntpOn)r.push('ntp enable');z.log.forEach(ip=>r.push('logging '+ip));return r}
export function z10run(d,line,env,out){const tk=toks(line),v=d.v;let a;const lw=tk.map(x=>x.toLowerCase());
 {let w=null;if(v!=='juniper'&&(a=mt(tk,'show **'))&&(d.mode==='priv'||d.mode==='exec'||v==='aruba'))w=a[1];else if(v!=='juniper'&&(a=mt(tk,'do show **')))w=a[2];else if(v==='juniper'&&d.mode==='op'&&(a=mt(tk,'show **')))w=a[1];else if(v==='juniper'&&(a=mt(tk,'run show **')))w=a[2];
  if(w!=null)return z10show(d,w.toLowerCase().split(/\s+/),out)}
 const ok=()=>{dirty(d);return 1},z=()=>Z10(d),add=(L,ip)=>{if(!L.includes(ip))L.push(ip)};
 if(v==='juniper'){if(d.mode!=='cfg')return 0;const set=lw[0]==='set',del=lw[0]==='delete';if(!set&&!del)return 0;const r=tk.slice(1),Z=z(),jd=(x)=>{d.saved=false;if(x)out.push(...x);out.push({t:'[edit]',c:'dim'});return 1};
  if((a=mt(r,'system login user * class * authentication plain-text-password'))||(a=mt(r,'system login user * class *'))){if(set)Z.users[a[3]]=true;else delete Z.users[a[3]];return jd(set&&/plain-text-password/i.test(line)?['New password: ********','Retype new password: ********']:null)}
  if(a=mt(r,'system services *')){const s=a[2].toLowerCase();if(s==='ssh')Z.ssh=set;else if(s==='telnet')Z.telnet=set;else return 0;return jd()}
  if(a=mt(r,'system ntp server *')){if(!ipok(a[3])){out.push(E('invalid value'));return 1}Z.ntp=Z.ntp.filter(x=>x!==a[3]);if(set)Z.ntp.push(a[3]);return jd()}
  if(a=mt(r,'system syslog host * any any')){if(!ipok(a[3])){out.push(E('invalid value'));return 1}Z.log=Z.log.filter(x=>x!==a[3]);if(set)Z.log.push(a[3]);return jd()}
  return 0}
 if(v==='cisco'){
  if(d.mode==='line'){if(mt(tk,'transport input ssh')){z().vty.tr='ssh';return ok()}if(mt(tk,'transport input telnet ssh')||mt(tk,'transport input all')){z().vty.tr='all';return ok()}if(mt(tk,'transport input telnet')){z().vty.tr='telnet';return ok()}
   if(mt(tk,'login local')){z().vty.local=true;return ok()}if(mt(tk,'exit')){d.mode='conf';return 1}if(mt(tk,'end')){d.mode='priv';return 1}d.mode='conf';return 0}
  if(d.mode!=='conf')return 0;
  if((a=mt(tk,'ip domain-name *'))||(a=mt(tk,'ip domain name *'))){z().domain=a[a.length-1];return ok()}
  if(a=mt(tk,'crypto key generate rsa modulus *')){if(!z().domain){out.push(E('% Please define a domain-name first.'));return 1}if(!/^\d+$/.test(a[5])){out.push(E("% Invalid input detected at '^' marker."));return 1}z().rsa=+a[5];out.push('The name for the keys will be: '+d.host+'.'+z().domain,'% Generating '+a[5]+' bit RSA keys, keys will be non-exportable...','[OK] (elapsed time was 1 seconds)');if(+a[5]<2048)out.push(U('[tutor] Hoy lo mínimo aceptable es 2048 bits.'));return ok()}
  if(mt(tk,'crypto key generate rsa')){out.push(E('% Falta el tamaño de la llave.'),U('[tutor] Escríbelo completo: crypto key generate rsa modulus 2048'));return 1}
  if(mt(tk,'ip ssh version 2')){z().sshv=2;return ok()}
  if(a=mt(tk,'username * privilege 15 secret *')){z().users[a[1]]=true;return ok()}
  if(a=mt(tk,'ntp server *')){if(!ipok(a[2])){out.push(E('% Invalid input'));return 1}add(z().ntp,a[2]);return ok()}
  if(a=mt(tk,'logging host *')){if(!ipok(a[2])){out.push(E('% Invalid input'));return 1}add(z().log,a[2]);return ok()}
  if(mt(tk,'line vty * *')){z().vty=z().vty||{tr:'telnet',local:false};d.mode='line';return 1}return 0}
 if(d.mode!=='conf')return 0;
 if(mt(tk,'ssh server vrf default')){z().ssh=true;return ok()}
 if(a=mt(tk,'user * group administrators password plaintext *')){z().users[a[1]]=true;return ok()}
 if((a=mt(tk,'ntp server *'))||(a=mt(tk,'ntp server * iburst'))){if(!ipok(a[2])){out.push(E('Invalid input: '+a[2]));return 1}add(z().ntp,a[2]);return ok()}
 if(mt(tk,'ntp enable')){z().ntpOn=true;return ok()}
 if(mt(tk,'no ntp enable')){z().ntpOn=false;return ok()}
 if(a=mt(tk,'logging *')){if(!ipok(a[1]))return 0;add(z().log,a[1]);return ok()}
 return 0}
