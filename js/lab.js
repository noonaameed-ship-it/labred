/* PacketPath: simulador de consola (Cisco IOS, Aruba AOS-CX, Juniper Junos) y vista 3D */
{
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const VEND={
  cisco:{label:'Cisco IOS',pc:'GigabitEthernet0/1',up:'GigabitEthernet0/24',pcS:'Gi0/1',upS:'Gi0/24',phys:{pc:1,up:24},color:0x3c5a78},
  aruba:{label:'Aruba AOS-CX',pc:'1/1/1',up:'1/1/24',pcS:'1/1/1',upS:'1/1/24',phys:{pc:1,up:24},color:0xc9cfd5},
  juniper:{label:'Juniper Junos',pc:'ge-0/0/1',up:'ge-0/0/23',pcS:'ge-0/0/1',upS:'ge-0/0/23',phys:{pc:2,up:24},color:0x2b2e33}
};
const OSL={exos:'Extreme EXOS',voss:'Extreme VOSS'};
const VLAB=d=>OSL[d.os||d.vendor]||VEND[d.vendor].label,OSK=d=>d.os||d.vendor,NEEDRT=sw=>(sw.os||sw.vendor)==='exos'||(!sw.os&&sw.vendor==='cisco');
const VCOL=d=>(d.os||OSL[d.vendor])?0x5b2a86:VEND[d.vendor].color,VCSS=d=>(d.os||OSL[d.vendor])?'#5b2a86':d.vendor==='aruba'?'#d7dce1':d.vendor==='juniper'?'#2b2e33':'#3c5a78';
const iNum=n=>{const m=/^1\/1\/(\d+)$/.exec(n);return m?+m[1]:null};
const dPort=(os,n)=>{const k=iNum(n);return k!==null?(os==='exos'?String(k):'1/'+k):n};
const txo=(d,t)=>d&&d.os&&typeof t==='string'?t.replace(/\b1\/1\/(\d+)\b/g,d.os==='exos'?'$1':'1/$1'):t;
const ports=v=>{const a=[];for(let i=1;i<=24;i++)a.push(v==='cisco'?'GigabitEthernet0/'+i:v==='aruba'?'1/1/'+i:'ge-0/0/'+(i-1));return a};
const shortIf=n=>n.replace('GigabitEthernet','Gi').replace('Port-channel','Po');
function normIf(v,s){
  s=String(s).trim();
  if(v==='cisco'){const m=s.match(/^(g[a-z]*)(\d+\/\d+)$/i);if(!m||!'gigabitethernet'.startsWith(m[1].toLowerCase()))return null;const n='GigabitEthernet'+m[2];return ports(v).includes(n)?n:null}
  if(v==='juniper'){s=s.replace(/\.0$/,'');if(/^ae\d{1,2}$/.test(s))return s}
  return ports(v).includes(s)?s:null;
}
const parseList=s=>{const o=[];for(const p of s.split(',')){const m=p.match(/^(\d+)(?:-(\d+))?$/);if(!m)return null;const a=+m[1],b=+(m[2]||m[1]);for(let i=a;i<=b&&i<=4094;i++)o.push(i)}return [...new Set(o)].sort((a,b)=>a-b)};
const rangeStr=arr=>{const a=[...new Set(arr)].sort((x,y)=>x-y),o=[];for(let i=0;i<a.length;i++){let j=i;while(a[j+1]===a[j]+1)j++;o.push(j>i?a[i]+'-'+a[j]:''+a[i]);i=j}return o.join(',')};
const allows=(i,id)=>i.allowed==='all'||i.allowed.includes(id);
const clone=o=>JSON.parse(JSON.stringify(o));

/* ---------- devices ---------- */
function mkSwitch(name,vendor){
  if(OSL[vendor]){const os=vendor,sw={type:'sw',name,host:name,vendor:'aruba',os,lines:[],hist:[],hp:0,ctx:{},xn:1,dirty:false,vlans:{1:'Default'},ifs:{},xint:[]};sw.mode=os==='exos'?'x':'user';
   for(const n of ports('aruba'))sw.ifs[n]={mode:'access',access:1,allowed:[],native:1,up:true,desc:''};
   tut(sw,`${name} · ${OSL[os]} · consola simulada. Escribe ? para ver comandos.`+(os==='exos'?' EXOS no tiene modos: todo se escribe aquí mismo (create, configure, enable, disable, show).':' Empieza con enable y luego configure terminal. Ojo: en Fabric Engine real (8.3 en adelante) los puertos vienen con auto-sense; antes de configurarlos a mano se apaga en la interfaz con no auto-sense enable. Aquí ya arrancan en manual.'));return sw}
  const sw={type:'sw',name,host:name,vendor,lines:[],hist:[],hp:0,ctx:{}};
  sw.mode={cisco:'user',aruba:'priv',juniper:'op'}[vendor];
  if(vendor==='juniper'){sw.act={vlans:{default:{id:1}},ifs:{}};sw.cand=clone(sw.act)}
  else{sw.vlans={1:vendor==='cisco'?'default':'DEFAULT_VLAN_1'};sw.ifs={};
    for(const n of ports(vendor))sw.ifs[n]=vendor==='cisco'?{mode:'dynamic',access:1,allowed:'all',native:1,up:true,desc:''}:{mode:'access',access:1,allowed:[],native:1,up:false,desc:''}}
  tut(sw,`${name} · ${VLAB({vendor})} · consola simulada. Escribe ? para ver comandos.`);
  return sw;
}
const mkPC=(name,ip,peer)=>{const p={type:'pc',name,ip,len:24,gw:ip.replace(/\d+$/,'1'),peer,lines:[],hist:[],hp:0};tut(p,`${name} · ${ip}/24 · comandos: ping, ipconfig, cls${SC.kind!=='l2'?', netsh':''}`);return p};
let S1,S2,PCA,PCB,devs,cur,done=false,busy=false;
let SC={kind:'l2',vid:10,name:'VENTAS',exam:false};
const L3=()=>SC.kind==='l3';
const NET=()=>'192.168.'+SC.vid+'.';
const LS={err:0,hints:new Set(),fails:0,t0:Date.now(),paste:0};window.LAB_STATS=LS;
const labScore=()=>Math.max(0,100-10*LS.hints.size-5*LS.fails);window.LAB_SCORE=labScore;
function reset(){if(TP()){buildT(topoDef(SC.topo,SC.seed,SC.vend));for(const x of T.sws)if(x.os&&typeof lagOn==='function'&&lagOn())osLagFromGeneric(x);for(const x of T.sws)if(x.os==='voss')vSave(x);if(/^(lab4b|lab4c|sim4)$/.test(SC.topo)){const c=T.sws.find(x=>x.name==='CORE');if(c&&c.os==='voss')tut(c,'Fabric Engine no tiene root guard por puerto, así que en este CORE ese objetivo no aplica. El root se protege con la prioridad más baja y BPDU guard en los puertos de usuario.')}devs=[...T.sws,...T.pcs];S1=T.sws[0];S2=T.sws[1];done=false;LS.err=0;LS.hints=new Set();LS.fails=0;LS.t0=Date.now();LS.paste=0;$('#done').classList.remove('show');cur=null;select(T.sws[0]);return}S1=mkSwitch('SW1',$('#v1').value);S2=mkSwitch('SW2',$('#v2').value);if(L3()){preL2(S1);preL2(S2);PCA=mkPC('PC-A',NET()+'11',NET()+'3');PCB=mkPC('PC-B','192.168.'+(SC.vid+100)+'.12',NET()+'2');PCB.gw='192.168.'+(SC.vid+100)+'.1'}else{PCA=mkPC('PC-A',NET()+'11',NET()+'12');PCB=mkPC('PC-B',NET()+'12',NET()+'11')}devs=[S1,S2,PCA,PCB];done=false;LS.err=0;LS.hints=new Set();LS.fails=0;LS.t0=Date.now();LS.paste=0;$('#done').classList.remove('show');select(cur?devs.find(d=>d.name===cur.name):S1)}
/* Autoguardado del lab en práctica: sobrevive a recargar la página o salir y volver */
const LKEY=()=>'labred_lab_'+(window.LABRED_UID||'')+'_'+(TP()?SC.topo:SC.kind)+(SC.free?'_libre':'');
function saveLab(){if(SC.exam||!S1)return;try{if(done){localStorage.removeItem(LKEY());return}if(TP()){localStorage.setItem(LKEY(),JSON.stringify({seed:SC.seed,T,cur:cur&&cur.name,LS:{err:LS.err,hints:[...LS.hints],fails:LS.fails,t0:LS.t0,paste:LS.paste}}));return}localStorage.setItem(LKEY(),JSON.stringify({vid:SC.vid,name:SC.name,S1,S2,PCA,PCB,cur:cur&&cur.name,LS:{err:LS.err,hints:[...LS.hints],fails:LS.fails,t0:LS.t0,paste:LS.paste}}))}catch(e){}}
function loadLab(){if(SC.exam)return false;try{const o=JSON.parse(localStorage.getItem(LKEY())||'null');if(TP()){if(!o||o.seed!==SC.seed||!o.T)return false;T=o.T;devs=[...T.sws,...T.pcs];S1=T.sws[0];S2=T.sws[1];done=false;Object.assign(LS,o.LS,{hints:new Set(o.LS.hints||[])});$('#done').classList.remove('show');select(devs.find(d=>d.name===o.cur)||T.sws[0]);return true}if(!o||o.vid!==SC.vid||o.name!==SC.name||!o.S1)return false;
  S1=o.S1;S2=o.S2;PCA=o.PCA;PCB=o.PCB;devs=[S1,S2,PCA,PCB];done=false;$('#v1').value=OSK(S1);$('#v2').value=OSK(S2);
  Object.assign(LS,o.LS,{hints:new Set(o.LS.hints||[])});$('#done').classList.remove('show');select(devs.find(d=>d.name===o.cur)||S1);return true}catch(e){return false}}
const clearLab=()=>{try{localStorage.removeItem(LKEY())}catch(e){}};
const other=sw=>sw===S1?S2:S1;
function push(d,t,c){if(SC.exam){t=(Array.isArray(t)?t:[t]).filter(x=>!(x&&typeof x==='object'&&x.c==='tut')&&!(typeof x==='string'&&c==='tut'));if(c==='tut')return}(Array.isArray(t)?t:[t]).forEach(x=>d.lines.push(typeof x==='object'?x:{t:x,c}));if(d.lines.length>600)d.lines.splice(0,d.lines.length-600)}
const tut=(d,t)=>push(d,'[tutor] '+t,'tut');

/* ---------- effective state (vendor-agnostic) ---------- */
function eff(sw){
  if(sw.vendor!=='juniper'){if(!(typeof lagOn==='function'&&lagOn()))return{vlans:sw.vlans,ifs:sw.ifs};const ifs=Object.assign({},sw.ifs);for(const n of ports(sw.vendor)){const L=lagOfPort(sw,n);if(!L)continue;const li=sw.ifs[L.name]||{mode:'access',access:1,allowed:[],native:1,up:true};ifs[n]=Object.assign({},li,{up:sw.ifs[n].up&&li.up!==false&&lagUp(sw,n),lag:L.name})}return{vlans:sw.vlans,ifs}}
  const a=sw.act,ids={},vl={};
  for(const[n,v]of Object.entries(a.vlans))if(v.id){ids[n]=v.id;vl[v.id]=n}
  const ifs={};
  for(const n of ports('juniper')){let c=a.ifs[n]||{};let up=!c.disable;if(c.ad&&typeof lagOn==='function'&&lagOn()){const ae=a.ifs[c.ad]||{};up=up&&!ae.disable&&lagUp(sw,n);c=ae}
    if(!c.es){ifs[n]={up,mode:'access',access:1,allowed:[],native:1};continue}
    const mode=c.mode||'access';const m=(c.members||[]).map(x=>/^\d+$/.test(x)?+x:x==='all'?'all':ids[x]).filter(x=>x!==undefined);
    ifs[n]={up,mode,access:mode==='access'?(m[0]||1):1,allowed:m.includes('all')?'all':m.filter(x=>x!=='all'),native:c.native||1}}
  return{vlans:vl,ifs};
}
function linkUp(sw,n){if(TP())return tLinkUp(sw,n);const v=VEND[sw.vendor];if(!eff(sw).ifs[n]?.up)return false;if(n===v.pc)return true;if(n===v.up){const o=other(sw);return !!eff(o).ifs[VEND[o.vendor].up].up}return false}
/* ---------- Lab 2: capa 3 (SVI, IP de las PCs) ---------- */
function preL2(sw){const V=SC.vid,N=SC.name,v=VEND[sw.vendor];
  if(sw.vendor==='juniper'){sw.act.vlans[N]={id:V};sw.act.ifs[v.pc]={es:true,mode:'access',members:[N]};sw.act.ifs[v.up]={es:true,mode:'trunk',members:[N]};sw.cand=clone(sw.act)}
  else{sw.vlans[V]=N;Object.assign(sw.ifs[v.pc],{mode:'access',access:V,up:true});Object.assign(sw.ifs[v.up],{mode:'trunk',allowed:[V],native:1,up:true})}
  tut(sw,`La capa 2 ya está lista: VLAN ${V} (${N}), puerto de la PC en access y trunk hacia el otro switch. Tu trabajo es la IP.`)}
const ip2n=ip=>ip.split('.').reduce((a,b)=>a*256+(+b),0);
const isIP=s=>/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.test(s)&&s.split('.').every(x=>+x<=255);
const mask2len=m=>{if(!isIP(m))return null;const b=ip2n(m).toString(2).padStart(32,'0');return/^1*0*$/.test(b)?b.indexOf('0')<0?32:b.indexOf('0'):null};
const len2mask=l=>[0,1,2,3].map(i=>{const b=Math.max(0,Math.min(8,l-8*i));return 256-Math.pow(2,8-b)}).join('.');
const sameNet=(a,b,len)=>len===0||Math.floor(ip2n(a)/Math.pow(2,32-len))===Math.floor(ip2n(b)/Math.pow(2,32-len));
function svis(sw){if(sw.vendor!=='juniper')return Object.values(sw.ifs).filter(i=>i.svi).map(i=>({vid:i.vid,ip:i.ip,len:i.len,up:!!(i.up&&i.ip&&sw.vlans[i.vid])}));
  const a=sw.act,o=[];for(const[u,c]of Object.entries(a.irb||{})){const vl=Object.values(a.vlans).find(v=>v.l3==='irb.'+u),ad=c.addr&&c.addr.split('/');o.push({vid:vl?vl.id:+u,ip:ad?ad[0]:null,len:ad?+ad[1]:null,up:!!(ad&&vl)})}return o}
const sviOf=sw=>svis(sw).find(x=>x.up&&x.vid===SC.vid);
function l2c(sw){const e=eff(sw),v=VEND[sw.vendor],p=e.ifs[v.pc],u=e.ifs[v.up],V=SC.vid;return{pc:p.up&&p.mode==='access'&&p.access===V&&!!e.vlans[V],up:u.up&&u.mode==='trunk'&&allows(u,V)&&!!e.vlans[V]}}
function endpoints(){const t=l2c(S1).up&&l2c(S2).up&&linkUp(S1,VEND[S1.vendor].up),o=[];
  if(PCA)o.push({dev:PCA,ip:PCA.ip,len:PCA.len,side:l2c(S1).pc?1:0});if(PCB)o.push({dev:PCB,ip:PCB.ip,len:PCB.len,side:l2c(S2).pc?2:0});
  for(const[sw,n]of[[S1,1],[S2,2]]){const x=sviOf(sw);if(x)o.push({dev:sw,ip:x.ip,len:x.len,side:n})}return{o,t}}
function reach(dev,ip){const{o,t}=endpoints(),src=o.find(e=>e.dev===dev);if(!src)return{ok:false,why:'nosrc'};if(ip===src.ip)return{ok:true};
  if(!sameNet(src.ip,ip,src.len))return{ok:false,why:'offnet'};const dst=o.find(e=>e.ip===ip&&e.dev!==dev);if(!dst||!src.side||!dst.side)return{ok:false,why:'nohost'};
  if(src.side!==dst.side&&!t)return{ok:false,why:'nol2'};if(!sameNet(dst.ip,src.ip,dst.len))return{ok:false,why:'noreply'};return{ok:true}}
function swPing(sw,ip){const x=TP()?svis(sw).find(s=>s.up):sviOf(sw),r=x?(TP()?reachT(sw,ip):reach(sw,ip)):{ok:false},n=sw.vendor==='juniper'?4:5;
  if(sw.vendor==='cisco')return['Type escape sequence to abort.',`Sending 5, 100-byte ICMP Echos to ${ip}, timeout is 2 seconds:`,{t:(r.ok?'!':'.').repeat(5),c:r.ok?'okl':'err'},`Success rate is ${r.ok?100:0} percent (${r.ok?5:0}/5)${r.ok?', round-trip min/avg/max = 1/1/2 ms':''}`].concat(x?[]:[{t:'[tutor] Este switch todavía no tiene una SVI con IP encendida en la VLAN '+SC.vid+'.',c:'tut'}]);
  if(sw.vendor==='aruba')return[`PING ${ip} (${ip}) 100(128) bytes of data.`,...(r.ok?[1,2,3,4,5].map(i=>({t:`108 bytes from ${ip}: icmp_seq=${i} ttl=64 time=0.${400+i*37} ms`,c:'okl'})):[]),'',`--- ${ip} ping statistics ---`,{t:`5 packets transmitted, ${r.ok?5:0} received, ${r.ok?0:100}% packet loss`,c:r.ok?'okl':'err'}].concat(x?[]:[{t:'[tutor] Este switch todavía no tiene una SVI con IP en la VLAN '+SC.vid+'.',c:'tut'}]);
  return[`PING ${ip} (${ip}): 56 data bytes`,...[0,1,2,3].map(i=>r.ok?{t:`64 bytes from ${ip}: icmp_seq=${i} ttl=64 time=1.${200+i*31} ms`,c:'okl'}:{t:`Request timeout for icmp_seq ${i}`,c:'err'}),'',`--- ${ip} ping statistics ---`,`4 packets transmitted, ${r.ok?4:0} packets received, ${r.ok?0:100}% packet loss`].concat(x?[]:[{t:'[tutor] Este switch todavía no tiene una irb con IP ligada a la VLAN '+SC.name+'.',c:'tut'}])}
const SVIHINT=(sw,n)=>{const V=SC.vid,N=SC.name,ip=NET()+n;return{cisco:`enable\nconfigure terminal\ninterface vlan ${V}\n ip address ${ip} 255.255.255.0\n no shutdown`,aruba:`configure terminal\ninterface vlan ${V}\n ip address ${ip}/24`,juniper:`configure\nset interfaces irb unit ${V} family inet address ${ip}/24\nset vlans ${N} l3-interface irb.${V}\ncommit`}[sw.vendor]};
const PCHINT=()=>`netsh interface ip set address "Ethernet0" static ${NET()}12 255.255.255.0 ${NET()}1`;
function checks(){if(TP())return tChecks();
  if(L3()){const r=[];for(const[sw,n]of[[S1,'2'],[S2,'3']]){const x=sviOf(sw);r.push({who:sw,k:'svi',t:`Interfaz VLAN ${SC.vid} (SVI) con IP ${NET()}${n}/24, encendida`,ok:!!x&&x.ip===NET()+n&&x.len===24,hint:sw.os?osSviHint(sw,n):SVIHINT(sw,n)})}
    r.push({who:PCB,k:'pcip',t:`IP de PC-B en la red de su VLAN: ${NET()}12, máscara 255.255.255.0`,ok:PCB.ip===NET()+'12'&&PCB.len===24,hint:PCHINT()});return r}
  const r=[];
  for(const sw of[S1,S2]){const e=eff(sw),v=VEND[sw.vendor],p=e.ifs[v.pc],u=e.ifs[v.up];
    const V=SC.vid,H=sw.os?osSimpleHints(sw):HINTF()[sw.vendor],pS=sw.os?(sw.os==='exos'?'Puerto ':'')+dPort(sw.os,v.pc):v.pcS,uS=sw.os?(sw.os==='exos'?'Puerto ':'')+dPort(sw.os,v.up):v.upS;r.push({who:sw,k:'vlan',t:`VLAN ${V} creada con nombre ${SC.name}`,ok:!!e.vlans[V]&&e.vlans[V].toUpperCase()===SC.name,hint:H.vlan});
    r.push({who:sw,k:'pc',t:`${pS} hacia la PC: acceso, VLAN ${V}, encendido`,ok:p.up&&p.mode==='access'&&p.access===V&&!!e.vlans[V],hint:H.pc});
    r.push({who:sw,k:'up',t:`${uS} hacia el otro switch: trunk que permite la VLAN ${V}`,ok:u.up&&u.mode==='trunk'&&allows(u,V)&&!!e.vlans[V],hint:H.up})}
  return r;
}
const allOk=()=>TP()?tAllOk():L3()?checks().every(c=>c.ok)&&reach(PCB,NET()+'2').ok:checks().every(c=>c.ok)&&linkUp(S1,VEND[S1.vendor].up);
const HINTF=()=>{const V=SC.vid,N=SC.name;return{
  cisco:{vlan:`enable\nconfigure terminal\nvlan ${V}\n name ${N}`,pc:`interface g0/1\n switchport mode access\n switchport access vlan ${V}`,up:`interface g0/24\n switchport mode trunk`},
  aruba:{vlan:`configure terminal\nvlan ${V}\n name ${N}`,pc:`interface 1/1/1\n no shutdown\n vlan access ${V}`,up:`interface 1/1/24\n no shutdown\n vlan trunk allowed ${V}`},
  juniper:{vlan:`configure\nset vlans ${N} vlan-id ${V}\ncommit`,pc:`set interfaces ge-0/0/1 unit 0 family ethernet-switching interface-mode access\nset interfaces ge-0/0/1 unit 0 family ethernet-switching vlan members ${N}\ncommit`,up:`set interfaces ge-0/0/23 unit 0 family ethernet-switching interface-mode trunk\nset interfaces ge-0/0/23 unit 0 family ethernet-switching vlan members ${N}\ncommit`}}};

/* ---------- command tables (Cisco / Aruba) ---------- */
const TY={ip:s=>isIP(s),mask:s=>mask2len(s)!==null,cidr:s=>{const m=s.match(/^([\d.]+)\/(\d{1,2})$/);return!!m&&isIP(m[1])&&+m[2]<=32},svi:s=>/^vlan\d+$/i.test(s)&&+s.slice(4)>=1&&+s.slice(4)<=4094,vid:s=>/^\d+$/.test(s)&&+s>=1&&+s<=4094,word:s=>s.length>0,vlist:s=>!!parseList(s),arange:s=>/^1\/1\/\d+-(1\/1\/)?\d+(,1\/1\/\d+(-(1\/1\/)?\d+)?)*$/.test(s),if:(s,v)=>!!normIf(v,s)};
const linkMsg=(n,up)=>up?[`%LINK-3-UPDOWN: Interface ${n}, changed state to up`,`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${n}, changed state to up`]:[`%LINK-5-CHANGED: Interface ${n}, changed state to administratively down`];
const cIf=sw=>sw.ifs[sw.ctx.if];
const C_SHOW=[['show running-config interface <if>',(sw,[i])=>xRunIf(sw,normIf('cisco',i))],['show interfaces <if>',(sw,[i])=>xIfDetail(sw,normIf('cisco',i))],['show interfaces <if> switchport',(sw,[i])=>xSwitchport(sw,normIf('cisco',i))],['show interfaces <if> status',(sw,[i])=>{const n=normIf('cisco',i);const r=cShowStatus(sw);return r.slice(0,2).concat(r.filter(l=>l.startsWith(shortIf(n)+' ')))}],['show interfaces <if> trunk',(sw,[i])=>{const s=shortIf(normIf('cisco',i));const r=cShowTrunk(sw);return r.filter(l=>typeof l!=='string'||!/^Gi/.test(l)||l.startsWith(s+' '))}],
 ['show interfaces description',sw=>xIfDesc(sw)],['show mac address-table',sw=>xMac(sw)],['show mac address-table dynamic',sw=>xMac(sw)],['show mac address-table vlan <vid>',(sw,[v])=>xMac(sw,{vlan:+v})],['show mac address-table interface <if>',(sw,[i])=>xMac(sw,{port:normIf('cisco',i)})],['show mac-address-table',sw=>xMac(sw)],
 ['show vlan id <vid>',(sw,[v])=>{const r=cShowVlan(sw),row=r.find(l=>l.startsWith(v+' ')&&!/^100[2-5]/.test(l));return row?r.slice(0,3).concat([row]):['VLAN id '+v+' not found in current VLAN database']}],['show vlan name <word>',(sw,[n])=>{const r=cShowVlan(sw),row=r.find(l=>l.slice(5,38).trim().toUpperCase()===n.toUpperCase());return row?r.slice(0,3).concat([row]):['VLAN '+n+' not found in current VLAN database']}],
 ['show cdp neighbors',sw=>xCdp(sw)],['show lldp neighbors',sw=>sw.lldp?xLldp(sw):[{t:'% LLDP is not enabled',c:'err'},{t:'[tutor] En Cisco LLDP viene apagado. Se activa en configuración global con: lldp run',c:'tut'}]],['show version',sw=>xVer(sw)],['show startup-config',sw=>sw.startup||['startup-config is not present']],['show spanning-tree',()=>[{t:'[tutor] Spanning Tree se ve a fondo en la Zona 4. Aquí todavía no hay enlaces redundantes.',c:'tut'}]],['show spanning-tree vlan <vid>',()=>[{t:'[tutor] Spanning Tree se ve a fondo en la Zona 4. Aquí todavía no hay enlaces redundantes.',c:'tut'}]],
 ['ping <ip>',(sw,[ip])=>swPing(sw,ip)],['show ip route',sw=>showRoute(sw)],['show ip interface brief',sw=>ipBrief(sw)],['show vlan brief',sw=>cShowVlan(sw)],['show vlan',sw=>cShowVlan(sw)],['show interfaces trunk',sw=>cShowTrunk(sw)],['show interfaces status',sw=>cShowStatus(sw)],['show running-config',sw=>cRun(sw)]];
const CIS={
  user:[['enable',sw=>{sw.mode='priv'}],['exit',()=>{}],...C_SHOW],
  priv:[['configure terminal',sw=>{sw.mode='config';return['Enter configuration commands, one per line.  End with CNTL/Z.']}],['disable',sw=>{sw.mode='user'}],['write',sw=>{sw.startup=cRun(sw).slice(2);return['Building configuration...','[OK]']}],['write memory',sw=>{sw.startup=cRun(sw).slice(2);return['Building configuration...','[OK]']}],['copy running-config startup-config',sw=>{sw.startup=cRun(sw).slice(2);return['Destination filename [startup-config]? ','Building configuration...','[OK]']}],['exit',sw=>{sw.mode='user'}],...C_SHOW],
  config:[['vlan <vid>',(sw,[id])=>{id=+id;if(!sw.vlans[id])sw.vlans[id]='VLAN'+String(id).padStart(4,'0');sw.ctx.vlan=id;sw.mode='config-vlan'}],
    ['no vlan <vid>',(sw,[id])=>{id=+id;if(id===1)return['%Default VLAN 1 may not be deleted.'];delete sw.vlans[id]}],
    ['interface <if>',(sw,[i])=>{delete sw.ctx.range;sw.ctx.if=normIf('cisco',i);sw.mode='config-if'}],
    ['interface range <rest>',(sw,[r])=>{const L=xRange('cisco',r);if(!L)return[{t:"% Invalid input detected at '^' marker.",c:'err'},{t:'[tutor] Ejemplo: interface range g0/1 - 4  (o g0/1-4, g0/10)',c:'tut'}];sw.ctx.range=L;sw.ctx.if=L[0];sw.mode='config-if'}],
    ['ip routing',sw=>{sw.iprouting=true}],['no ip routing',sw=>{sw.iprouting=false}],['ip default-gateway <ip>',(sw,[g])=>{sw.dgw=g}],
    ['ip route <ip> <mask> <ip>',(sw,[n,m,h])=>{const l=mask2len(m);(sw.sroutes=sw.sroutes||[]).push({net:netOf(n,l),len:l,nh:h})}],['no ip route <ip> <mask> <ip>',(sw,[n,m,h])=>{sw.sroutes=(sw.sroutes||[]).filter(r=>!(r.nh===h&&r.len===mask2len(m)))}],
    ['lldp run',sw=>{sw.lldp=true}],['no lldp run',sw=>{sw.lldp=false}],
    ['interface vlan <vid>',(sw,[id])=>enterSvi(sw,+id)],['interface <svi>',(sw,[x])=>enterSvi(sw,+x.slice(4))],
    ['hostname <word>',(sw,[h])=>{sw.host=h}],['end',sw=>{sw.mode='priv'}],['exit',sw=>{sw.mode='priv'}],
    ['do <rest>',(sw,[r])=>{const m=sw.mode;sw.mode='priv';const o=runTable(sw,r);sw.mode=m;return o}]],
  'config-vlan':[['name <word>',(sw,[n])=>{sw.vlans[sw.ctx.vlan]=n}],['exit',sw=>{sw.mode='config'}],['end',sw=>{sw.mode='priv'}]],
  'config-if':[['switchport mode access',sw=>{cIf(sw).mode='access'}],['switchport mode trunk',sw=>{cIf(sw).mode='trunk'}],
    ['switchport access vlan <vid>',(sw,[id])=>{id=+id;cIf(sw).access=id;if(!sw.vlans[id]){sw.vlans[id]='VLAN'+String(id).padStart(4,'0');return['% Access VLAN does not exist. Creating vlan '+id]}}],
    ['no switchport access vlan',sw=>{cIf(sw).access=1}],
    ['switchport trunk allowed vlan <vlist>',(sw,[l])=>{cIf(sw).allowed=parseList(l)}],
    ['switchport trunk allowed vlan add <vlist>',(sw,[l])=>{const i=cIf(sw);if(i.allowed!=='all')i.allowed=[...new Set(i.allowed.concat(parseList(l)))].sort((a,b)=>a-b)}],
    ['switchport trunk allowed vlan remove <vlist>',(sw,[l])=>{const i=cIf(sw),rm=parseList(l);const base=i.allowed==='all'?parseList('1-4094'):i.allowed;i.allowed=base.filter(x=>!rm.includes(x))}],
    ['switchport trunk allowed vlan all',sw=>{cIf(sw).allowed='all'}],['switchport trunk allowed vlan none',sw=>{cIf(sw).allowed=[]}],
    ['switchport trunk native vlan <vid>',(sw,[id])=>{cIf(sw).native=+id}],['switchport trunk encapsulation dot1q',()=>{}],
    ['shutdown',sw=>{const i=cIf(sw);if(i.up){i.up=false;return linkMsg(sw.ctx.if,false)}}],
    ['no shutdown',sw=>{const i=cIf(sw);if(!i.up){i.up=true;if(i.svi)return linkMsg(sw.ctx.if,true);if(linkUp(sw,sw.ctx.if))return linkMsg(sw.ctx.if,true)}}],
    ['ip address <ip> <mask>',(sw,[ip,m])=>{const i=cIf(sw);if(!i.svi)return[{t:'% IP addresses may not be configured on L2 links.',c:'err'},{t:'[tutor] En un switch de capa 2 la IP va en la interfaz vlan (SVI), no en el puerto físico.',c:'tut'}];i.ip=ip;i.len=mask2len(m)}],
    ['ip address <cidr>',()=>[{t:'% Invalid input detected.',c:'err'},{t:'[tutor] En Cisco IOS la máscara se escribe completa: ip address '+NET()+'2 255.255.255.0',c:'tut'}]],
    ['no ip address',sw=>{const i=cIf(sw);if(i.svi){i.ip=null;i.len=null}}],
    ['ip helper-address <ip>',(sw,[h])=>{const i=cIf(sw);if(!i.svi)return[{t:'% IP addresses may not be configured on L2 links.',c:'err'}];i.helper=h}],['no ip helper-address <ip>',sw=>{delete cIf(sw).helper}],
    ['description <rest>',(sw,[d])=>{cIf(sw).desc=d}],['exit',sw=>{sw.mode='config'}],['end',sw=>{sw.mode='priv'}]]
};
const A_SHOW=[['show running-config interface <if>',(sw,[i])=>xRunIf(sw,normIf('aruba',i))],['show running-config current-context',sw=>sw.mode==='config-if'&&!cIf(sw).svi?xRunIf(sw,sw.ctx.if):aRun(sw)],['show interface <if>',(sw,[i])=>xIfDetail(sw,normIf('aruba',i))],['show vlan <vid>',(sw,[v])=>{const r=aShowVlan(sw),row=r.find(l=>l.startsWith(v+' '));return row?r.slice(0,4).concat([row]):['VLAN '+v+' does not exist.']}],
 ['show mac-address-table',sw=>xMac(sw)],['show mac-address-table vlan <vid>',(sw,[v])=>xMac(sw,{vlan:+v})],['show lldp neighbor-info',sw=>xLldp(sw)],['show version',sw=>xVer(sw)],['show startup-config',sw=>sw.startup||['No saved configuration.']],['show interface description',sw=>xIfDesc(sw)],
 ['ping <ip>',(sw,[ip])=>swPing(sw,ip)],['show ip route',sw=>showRoute(sw)],['show ip helper-address',sw=>['IP Helper Addresses',...Object.values(sw.ifs).filter(i=>i.svi&&i.helper).flatMap(i=>['Interface: vlan'+i.vid,'  IP Helper Address                   VRF','  -----------------                  -----------------','  '+i.helper.padEnd(36)+'default'])]],['show ip interface brief',sw=>ipBrief(sw)],['show vlan',sw=>aShowVlan(sw)],['show interface brief',sw=>aShowBrief(sw)],['show running-config',sw=>aRun(sw)]];
const ARU={
  priv:[['configure terminal',sw=>{sw.mode='config'}],['write memory',sw=>{sw.startup=aRun(sw);return['Copying configuration: [Success]']}],['copy running-config startup-config',sw=>{sw.startup=aRun(sw);return['Copying configuration: [Success]']}],['exit',()=>{}],...A_SHOW],
  config:[['vlan <vid>',(sw,[id])=>{id=+id;if(!sw.vlans[id])sw.vlans[id]='VLAN'+id;sw.ctx.vlan=id;sw.mode='config-vlan'}],
    ['no vlan <vid>',(sw,[id])=>{id=+id;if(id===1)return['VLAN 1 no se puede borrar.'];delete sw.vlans[id]}],
    ['interface <if>',(sw,[i])=>{delete sw.ctx.range;sw.ctx.if=normIf('aruba',i);sw.mode='config-if'}],
    ['interface <arange>',(sw,[r])=>{const L=xRange('aruba',r);if(!L)return[{t:'Invalid input: '+r,c:'err'}];sw.ctx.range=L;sw.ctx.if=L[0];sw.mode='config-if'}],
    ['interface vlan <vid>',(sw,[id])=>enterSvi(sw,+id)],['interface <svi>',(sw,[x])=>enterSvi(sw,+x.slice(4))],
    ['ip route <cidr> <ip>',(sw,[c,h])=>{const[a,l]=c.split('/');(sw.sroutes=sw.sroutes||[]).push({net:netOf(a,+l),len:+l,nh:h})}],['no ip route <cidr> <ip>',(sw,[c,h])=>{sw.sroutes=(sw.sroutes||[]).filter(r=>!(r.nh===h&&r.len===+c.split('/')[1]))}],['dhcp-relay',sw=>{sw.relay=true}],
    ['ip routing',()=>[{t:'Invalid input: routing',c:'err'},{t:'[tutor] En Aruba AOS-CX no hay un "ip routing" global: el switch rutea entre las interfaces vlan que tengan IP.',c:'tut'}]],
    ['hostname <word>',(sw,[h])=>{sw.host=h}],['end',sw=>{sw.mode='priv'}],['exit',sw=>{sw.mode='priv'}],...A_SHOW],
  'config-vlan':[['name <word>',(sw,[n])=>{sw.vlans[sw.ctx.vlan]=n}],['exit',sw=>{sw.mode='config'}],['end',sw=>{sw.mode='priv'}]],
  'config-if':[['no shutdown',sw=>{cIf(sw).up=true}],['shutdown',sw=>{cIf(sw).up=false}],
    ['ip address <cidr>',(sw,[c])=>{const i=cIf(sw);if(!i.svi)return[{t:'Invalid input: ip',c:'err'},{t:'[tutor] En este lab la IP va en la interfaz vlan (SVI), no en el puerto físico.',c:'tut'}];const[a,l]=c.split('/');i.ip=a;i.len=+l}],
    ['ip address <ip> <mask>',()=>[{t:'Invalid input: '+'mask',c:'err'},{t:'[tutor] En Aruba AOS-CX la IP se escribe con prefijo: ip address '+NET()+'2/24',c:'tut'}]],
    ['no ip address',sw=>{const i=cIf(sw);if(i.svi){i.ip=null;i.len=null}}],
    ['ip helper-address <ip>',(sw,[h])=>{cIf(sw).helper=h}],['no ip helper-address <ip>',sw=>{delete cIf(sw).helper}],
    ['vlan access <vid>',(sw,[id])=>{id=+id;if(!sw.vlans[id])return[{t:`[tutor] La VLAN ${id} no existe en este switch. Créala primero con "vlan ${id}".`,c:'tut'}];const i=cIf(sw);i.mode='access';i.access=id}],
    ['no vlan access',sw=>{cIf(sw).access=1}],
    ['vlan trunk allowed <vlist>',(sw,[l])=>{const i=cIf(sw);if(i.mode!=='trunk'){i.mode='trunk';i.allowed=[]}if(i.allowed==='all')i.allowed=[];i.allowed=[...new Set(i.allowed.concat(parseList(l)))].sort((a,b)=>a-b)}],
    ['vlan trunk allowed all',sw=>{const i=cIf(sw);i.mode='trunk';i.allowed='all'}],
    ['no vlan trunk allowed <vlist>',(sw,[l])=>{const i=cIf(sw),rm=parseList(l);if(i.allowed!=='all')i.allowed=i.allowed.filter(x=>!rm.includes(x))}],
    ['vlan trunk native <vid>',(sw,[id])=>{const i=cIf(sw);if(i.mode!=='trunk'){i.mode='trunk';i.allowed='all'}i.native=+id}],
    ['no routing',()=>{}],['description <rest>',(sw,[d])=>{cIf(sw).desc=d}],['exit',sw=>{sw.mode='config'}],['end',sw=>{sw.mode='priv'}]]
};
function enterSvi(sw,id){const k='Vlan'+id;if(!sw.ifs[k])sw.ifs[k]={svi:true,vid:id,ip:null,len:null,up:sw.vendor==='aruba',desc:'',mode:'svi',access:0,allowed:[],native:1};sw.ctx.if=k;sw.mode='config-if';
  if(!sw.vlans[id])return[{t:`[tutor] Ojo: la VLAN ${id} no existe en este switch; la SVI no subirá hasta que exista.`,c:'tut'}]}
const netOf=(ip,len)=>{const n=len===0?0:Math.floor(ip2n(ip)/Math.pow(2,32-len))*Math.pow(2,32-len);return[24,16,8,0].map(b=>Math.floor(n/Math.pow(2,b))%256).join('.')};
const ifName=(sw,vid)=>sw.vendor==='cisco'?'Vlan'+vid:sw.vendor==='aruba'?'vlan'+vid:'irb.'+vid;
function rtab(sw){const o=[];for(const x of svis(sw).filter(x=>x.up))o.push({k:'C',net:netOf(x.ip,x.len),len:x.len,via:ifName(sw,x.vid),ip:x.ip});
 for(const r of(sw.sroutes||[])){const gw=o.find(c=>c.k==='C'&&sameNet(c.ip,r.nh,c.len));if(gw)o.push({k:'S',net:r.net,len:r.len,nh:r.nh,via:gw.via})}return TP()&&T&&T.z7?z7Rtab(sw,o):o}
function showRoute(sw){if(TP()&&T&&T.z7&&!(sw.vendor==='cisco'&&!sw.iprouting))return z7ShowRoute(sw);const R=rtab(sw),v=sw.vendor;
 if(v==='cisco'){if(!sw.iprouting)return[sw.dgw?'Default gateway is '+sw.dgw:'Default gateway is not set','','Host               Gateway           Last Use    Total Uses  Interface','ICMP redirect cache is empty',{t:'[tutor] Así se ve cuando el ruteo IP está apagado: el switch se porta como una PC con gateway. Para rutear entre VLAN: ip routing (modo de configuración global).',c:'tut'}];
  const df=R.find(r=>r.k==='S'&&r.len===0),o=['Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP','       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area','       * - candidate default, U - per-user static route','',df?`Gateway of last resort is ${df.nh} to network 0.0.0.0`:'Gateway of last resort is not set',''];
  if(df)o.push(`S*    0.0.0.0/0 [1/0] via ${df.nh}`);
  for(const r of R.filter(r=>r.k==='C')){o.push(`      ${r.net}/${r.len} is variably subnetted, 2 subnets, 2 masks`);o.push(`C        ${r.net}/${r.len} is directly connected, ${r.via}`,`L        ${r.ip}/32 is directly connected, ${r.via}`)}
  for(const r of R.filter(r=>r.k==='S'&&r.len>0))o.push(`S        ${r.net}/${r.len} [1/0] via ${r.nh}`);return o}
 if(v==='aruba'){const o=['','Displaying ipv4 routes selected for forwarding','',"'[x/y]' denotes [distance/metric]",''];
  for(const r of R.filter(r=>r.k==='S'))o.push(`${r.net}/${r.len}, vrf default`,`	via  ${r.nh},  [1/0],  static`);
  for(const r of R.filter(r=>r.k==='C'))o.push(`${r.net}/${r.len}, vrf default`,`	via  ${r.via},  [0/0],  connected`,`${r.ip}/32, vrf default`,`	via  ${r.via},  [0/0],  local`);
  o.push('','Total Route Count : '+(R.filter(r=>r.k==='C').length*2+R.filter(r=>r.k==='S').length));return o}
 const C=R.filter(r=>r.k==='C'),n=C.length*2;const o=['',`inet.0: ${n} destinations, ${n} routes (${n} active, 0 holddown, 0 hidden)`,'+ = Active Route, - = Last Active, * = Both',''];
 for(const r of C)o.push(`${r.net}/${r.len}`.padEnd(19)+'*[Direct/0] 00:12:41',`                    >  via ${r.via}`,`${r.ip}/32`.padEnd(19)+'*[Local/0] 00:12:41',`                       Local via ${r.via}`);
 if(!C.length)o.push({t:'[tutor] Sin rutas: todavía no hay ninguna irb con IP ligada a una VLAN (l3-interface).',c:'tut'});return o}
function ipBrief(sw){const S=Object.values(sw.ifs).filter(i=>i.svi);if(sw.vendor==='cisco'){const st=i=>!i.up?'administratively down down    ':sw.vlans[i.vid]?'up                    up      ':'up                    down    ';
    return['Interface              IP-Address      OK? Method Status                Protocol','Vlan1                  unassigned      YES unset  administratively down down    ',...S.map(i=>('Vlan'+i.vid).padEnd(23)+(i.ip||'unassigned').padEnd(16)+'YES '+(i.ip?'manual ':'unset  ')+st(i)),...(TP()?Object.keys(T.att[sw.name]):[VEND.cisco.pc,VEND.cisco.up]).map(n=>shortIf(n).padEnd(23)+'unassigned'.padEnd(16)+'YES unset  '+(linkUp(sw,n)?'up                    up      ':'down                  down    '))]}
  return['','Interface       IP Address          Interface Status','                                    link/admin','--------------- ------------------- --------------------',...S.map(i=>('vlan'+i.vid).padEnd(16)+(i.ip?i.ip+'/'+i.len:'No Address').padEnd(20)+(i.up&&sw.vlans[i.vid]?'up/up':i.up?'down/up':'down/down'))]}
const MODE_ES={user:'usuario (>)',priv:'privilegiado (#)',config:'configuración global','config-vlan':'configuración de VLAN','config-if':'configuración de interfaz',op:'operacional (>)',conf:'configuración (#)',x:'único (EXOS no tiene modos)','config-mlt':'configuración de MLT'};
function tbl(sw,mode=sw.mode){const V=sw.os==='exos'?EXO:sw.os==='voss'?VSS:sw.vendor==='cisco'?CIS:ARU;let own=V[mode]||[];if(mode.startsWith('config-')){const ps=new Set(own.map(x=>x[0]));own=own.concat(V.config.filter(x=>!ps.has(x[0])))}return own}
function tokOk(p,t,v){if(p==='<rest>')return true;if(p[0]==='<')return TY[p.slice(1,-1)](t,v);return p.startsWith(t.toLowerCase())}
function tryPat(pat,toks,v){const pt=pat.split(' '),args=[];let score=0;
  for(let i=0;i<pt.length;i++){const p=pt[i],t=toks[i];if(t===undefined)return{inc:true,fail:i};
    if(p==='<rest>'){args.push(toks.slice(i).join(' '));return{args,score}}
    if(!tokOk(p,t,v))return{fail:i};if(p[0]==='<')args.push(t);else score+=p===t.toLowerCase()?2:1}
  if(toks.length>pt.length)return{fail:pt.length};return{args,score}}
function prep(sw,line){return sw.vendor==='cisco'?line.replace(/\b(g[a-z]*)\s+(\d+\/\d+)/gi,'$1$2'):line}
function runTable(sw,line,echoLen){
  line=prep(sw,line.trim());const toks=line.split(/\s+/);let best=[],bs=-1,inc=false,maxFail=0;
  for(const[p,h]of tbl(sw)){const r=tryPat(p,toks,sw.vendor);if(r.args){if(r.score>bs){bs=r.score;best=[[p,h,r.args]]}else if(r.score===bs)best.push([p,h,r.args])}else{if(r.inc)inc=true;maxFail=Math.max(maxFail,r.fail)}}
  const cis=sw.vendor==='cisco'||!!sw.os,pc=sw.os==='exos'?'%%':'%';
  if(best.length===1){const o=best[0][1](sw,best[0][2]);return o||[]}
  if(best.length>1)return[{t:cis?`${pc} Ambiguous command:  "${line}"`:'Ambiguous command.',c:'err'}];
  if(inc)return[{t:sw.os==='voss'?'% Incomplete Command':cis?pc+' Incomplete command.':'Command incomplete.',c:'err'}];
  const out=[];
  if(cis){let pos=0;for(let i=0;i<maxFail&&i<toks.length;i++)pos+=toks[i].length+1;out.push({t:' '.repeat((echoLen||0)+pos)+'^',c:'err'},{t:pc+" Invalid input detected at '^' marker.",c:'err'})}
  else out.push({t:'Invalid input: '+(toks[maxFail]||toks[0]),c:'err'});
  const modes=Object.keys(sw.os==='exos'?EXO:sw.os==='voss'?VSS:sw.vendor==='cisco'?CIS:ARU).filter(m=>m!==sw.mode&&tbl(sw,m).some(([p])=>tryPat(p,toks,sw.vendor).args));
  if(modes.length)out.push({t:`[tutor] Ese comando existe en modo ${MODE_ES[modes[0]]}. Ahora estás en modo ${MODE_ES[sw.mode]}.`,c:'tut'});
  return out;
}

/* ---------- show outputs: Cisco ---------- */
function cShowVlan(sw){const r=['','VLAN Name                             Status    Ports','---- -------------------------------- --------- -------------------------------'];
  for(const id of Object.keys(sw.vlans).map(Number).sort((a,b)=>a-b)){const ps=ports('cisco').filter(n=>{const i=sw.ifs[n];return i.mode!=='trunk'&&i.access===id}).map(shortIf),ch=[];
    for(let k=0;k<ps.length;k+=4)ch.push(ps.slice(k,k+4).join(', '));
    r.push(String(id).padEnd(5)+sw.vlans[id].slice(0,32).padEnd(33)+'active    '+(ch[0]||''));ch.slice(1).forEach(c=>r.push(' '.repeat(48)+c))}
  return r.concat(['1002 fddi-default                     act/unsup','1003 token-ring-default               act/unsup','1004 fddinet-default                  act/unsup','1005 trnet-default                    act/unsup'])}
function cdpMis(sw){if(!TP())return[];const o=[];for(const[n,a]of Object.entries(T.att[sw.name])){if(!a.sw)continue;const nb=swByName(a.sw),i=sw.ifs[n],j=eff(nb).ifs[a.port];if(nb.vendor!=='cisco'||!i||i.mode!=='trunk'||!j||j.mode!=='trunk'||!linkUp(sw,n))continue;if((i.native||1)!==(j.native||1))o.push({t:`%CDP-4-NATIVE_VLAN_MISMATCH: Native VLAN mismatch discovered on ${shortIf(n)} (${i.native||1}), with ${nb.name} ${shortIf(a.port)} (${j.native||1}).`,c:'err'})}return o}
function cShowTrunk(sw){const t=ports('cisco').concat(Object.keys(sw.ifs).filter(k=>/^Port-channel/.test(k))).filter(n=>!(sw.ifs[n].lag!=null&&TP()&&lagOn())).filter(n=>sw.ifs[n].mode==='trunk'&&linkUp(sw,n));if(!t.length)return cdpMis(sw);
  const al=i=>i.allowed==='all'?'1-4094':(rangeStr(i.allowed)||'none');const act=i=>rangeStr(Object.keys(sw.vlans).map(Number).filter(x=>x<1002&&allows(i,x)))||'none';
  return[...cdpMis(sw),'','Port        Mode             Encapsulation  Status        Native vlan',...t.map(n=>shortIf(n).padEnd(12)+'on'.padEnd(17)+'802.1q'.padEnd(15)+'trunking'.padEnd(14)+sw.ifs[n].native),'','Port        Vlans allowed on trunk',...t.map(n=>shortIf(n).padEnd(12)+al(sw.ifs[n])),'','Port        Vlans allowed and active in management domain',...t.map(n=>shortIf(n).padEnd(12)+act(sw.ifs[n])),'','Port        Vlans in spanning tree forwarding state and not pruned',...t.map(n=>shortIf(n).padEnd(12)+(rangeStr(Object.keys(sw.vlans).map(Number).filter(x=>x<1002&&allows(sw.ifs[n],x)&&!(TP()&&typeof stpOn==='function'&&stpOn()&&stpBlocked(sw,n,x))))||'none'))]}
function cShowStatus(sw){return['','Port      Name               Status       Vlan       Duplex  Speed Type',...ports('cisco').map(n=>{const i=sw.ifs[n],c=linkUp(sw,n);return shortIf(n).padEnd(10)+i.desc.slice(0,18).padEnd(19)+(!i.up?(i.errdis?'err-disabled':'disabled'):(typeof stpErr==='function'&&TP()&&stpErr(sw,n))?'err-disabled':c?'connected':'notconnect').padEnd(13)+(i.mode==='trunk'?'trunk':''+i.access).padEnd(11)+(c?'a-full':'auto').padEnd(8)+(c?'a-1000':'auto').padEnd(6)+'10/100/1000BaseTX'})]}
function cRun(sw){const r=['Building configuration...','','Current configuration : 1873 bytes','!','version 15.2','!','hostname '+sw.host,'!'];
  for(const id of Object.keys(sw.vlans).map(Number).sort((a,b)=>a-b))if(id!==1){r.push('vlan '+id);if(sw.vlans[id]!=='VLAN'+String(id).padStart(4,'0'))r.push(' name '+sw.vlans[id]);r.push('!')}
  if(typeof stpOn==='function'&&stpOn())r.push(...cStpRun(sw));
  for(const n of ports('cisco')){const i=sw.ifs[n];r.push('interface '+n);if(i.desc)r.push(' description '+i.desc);if(typeof stpOn==='function'&&stpOn())r.push(...cStpIf(sw,n));if(i.lag!=null)r.push(' channel-group '+i.lag+' mode '+(i.lagMode||'on'));if(i.native!==1)r.push(' switchport trunk native vlan '+i.native);if(i.allowed!=='all')r.push(' switchport trunk allowed vlan '+(rangeStr(i.allowed)||'none'));if(i.access!==1)r.push(' switchport access vlan '+i.access);if(i.mode!=='dynamic')r.push(' switchport mode '+i.mode);if(typeof z8RunA==='function'&&TP()&&T&&T.z8)r.push(...z8RunCIf(sw,n,i));if(typeof z9RunA==='function'&&TP()&&T&&T.z9)r.push(...z9RunCIf(sw,n));if(!i.up)r.push(' shutdown');r.push('!')}
  if(typeof lagOn==='function'&&lagOn())r.push(...cLagRun(sw));
  for(const i of Object.values(sw.ifs).filter(i=>i.svi)){r.push('interface Vlan'+i.vid);if(i.ip)r.push(' ip address '+i.ip+' '+len2mask(i.len));else r.push(' no ip address');if(i.ospfArea!==undefined)r.push(' ip ospf '+(sw.ospf?sw.ospf.pid:1)+' area '+i.ospfArea);if(i.helper)r.push(' ip helper-address '+i.helper);if(typeof z8RunA==='function'&&TP()&&T&&T.z8)r.push(...z8RunCIf(sw,'Vlan'+i.vid,i));if(!i.up)r.push(' shutdown');r.push('!')}
  if(sw.iprouting)r.splice(r.indexOf('hostname '+sw.host)+2,0,'ip routing','!');if(sw.dgw&&!sw.iprouting)r.push('ip default-gateway '+sw.dgw);for(const x of sw.sroutes||[])r.push('ip route '+x.net+' '+len2mask(x.len)+' '+x.nh);if(typeof z8RunA==='function'&&TP()&&T&&T.z8)r.push(...z8RunC(sw));if(typeof z9RunA==='function'&&TP()&&T&&T.z9)r.push(...z9RunC(sw),...z10RunC(sw));
  if(sw.ospf){const O=sw.ospf;r.push('!','router ospf '+O.pid);if(O.rid)r.push(' router-id '+O.rid);if(O.pdef)r.push(' passive-interface default');for(const n of O.nop||[])r.push(' no passive-interface '+n);for(const n of O.passive||[])r.push(' passive-interface '+n);for(const n of O.nets||[])r.push(' network '+n.net+' '+n.wild+' area '+n.area);r.push('!')}
  return r.concat(['line con 0','!','end'])}
/* ---------- show outputs: Aruba ---------- */
const aNum=l=>l.map(n=>+n.split('/')[2]);const aRange=nums=>rangeStr(nums).split(',').filter(Boolean).map(x=>x.split('-').map(y=>'1/1/'+y).join('-')).join(',');
function aShowVlan(sw){const d='-'.repeat(86);const r=['',d,'VLAN  Name                              Status  Reason          Type      Interfaces',d];
  for(const id of Object.keys(sw.vlans).map(Number).sort((a,b)=>a-b)){const m=ports('aruba').filter(n=>{const i=sw.ifs[n];return i.mode==='access'?i.access===id:(allows(i,id)||i.native===id)});
    r.push(String(id).padEnd(6)+sw.vlans[id].slice(0,32).padEnd(34)+'up      ok              '+(id===1?'default':'static').padEnd(10)+aRange(aNum(m)))}
  return r}
function aShowBrief(sw){const d='-'.repeat(92);return['',d,'Port      Native  Mode    Type      Enabled Status  Reason                  Speed','          VLAN                                                            (Mb/s)',d,
  ...ports('aruba').map(n=>{const i=sw.ifs[n],c=linkUp(sw,n);return n.padEnd(10)+String(i.mode==='trunk'?i.native:i.access).padEnd(8)+i.mode.padEnd(8)+'1GbT'.padEnd(10)+(i.up?'yes':'no').padEnd(8)+(c?'up':'down').padEnd(8)+(!i.up?'Administratively down':c?'':'Waiting for link').padEnd(24)+(c?'1000':'--')})]}
function aRun(sw){const r=['Current configuration:','!','!Version ArubaOS-CX (simulado)','hostname '+sw.host,'!'];
  for(const id of Object.keys(sw.vlans).map(Number).sort((a,b)=>a-b)){r.push('vlan '+id);if(id!==1&&sw.vlans[id]!=='VLAN'+id)r.push('    name '+sw.vlans[id])}
  if(typeof stpOn==='function'&&stpOn())r.push(...aStpRun(sw));
  if(typeof lagOn==='function'&&lagOn())r.push(...aLagRun(sw));
  for(const n of ports('aruba')){const i=sw.ifs[n];r.push('interface '+n);if(i.desc)r.push('    description '+i.desc);r.push(i.up?'    no shutdown':'    shutdown');if(typeof stpOn==='function'&&stpOn())r.push(...aStpIf(sw,n));if(i.lag!=null)r.push('    lag '+i.lag);
    if(i.mode==='access')r.push('    vlan access '+i.access);else{r.push('    vlan trunk native '+i.native);r.push('    vlan trunk allowed '+(i.allowed==='all'?'all':rangeStr(i.allowed)))}if(typeof z8RunA==='function'&&TP()&&T&&T.z8)r.push(...z8RunAIf(sw,n,i));if(typeof z9RunA==='function'&&TP()&&T&&T.z9)r.push(...z9RunAIf(sw,n))}
  for(const i of Object.values(sw.ifs).filter(i=>i.svi)){r.push('interface vlan '+i.vid);if(i.ip)r.push('    ip address '+i.ip+'/'+i.len);if(i.ospf&&i.ospf.area)r.push('    ip ospf '+(i.ospf.pid||1)+' area '+i.ospf.area);if(i.ospf&&i.ospf.passive)r.push('    ip ospf passive');if(i.helper)r.push('    ip helper-address '+i.helper);if(typeof z8RunA==='function'&&TP()&&T&&T.z8)r.push(...z8RunAIf(sw,'Vlan'+i.vid,i));if(!i.up)r.push('    shutdown')}
  if(sw.relay)r.splice(4,0,'dhcp-relay');for(const x of sw.sroutes||[])r.push('ip route '+x.net+'/'+x.len+' '+x.nh);if(typeof z8RunA==='function'&&TP()&&T&&T.z8)r.push(...z8RunA(sw));if(typeof z9RunA==='function'&&TP()&&T&&T.z9)r.push(...z9RunA(sw),...z10RunA(sw));
  if(sw.ospf){const O=sw.ospf;r.push('router ospf '+O.pid);if(O.rid)r.push('    router-id '+O.rid);if(O.pdef)r.push('    passive-interface default');for(const a of O.areas||[])r.push('    area '+a)}
  return r}

/* ---------- Juniper ---------- */
const jPrompt=sw=>'admin@'+sw.host+(sw.mode==='op'?'> ':'# ');
function kw(t,opts){if(t===undefined)return undefined;t=t.toLowerCase();if(opts.includes(t))return t;const m=opts.filter(o=>o.startsWith(t));return m.length===1?m[0]:null}
function jPath(toks){
  if(toks[0]&&typeof jZ7Path==='function'){const z=jZ7Path(toks);if(z)return z}
  if(toks[0]&&typeof jZ8Path==='function'){const z=jZ8Path(toks);if(z)return z}
  if(toks[0]&&typeof jZ9Path==='function'){const z=jZ9Path(toks);if(z)return z}
  if(toks[0]&&typeof jZ10Path==='function'){const z=jZ10Path(toks);if(z)return z}
  const a=kw(toks[0],['vlans','interfaces','protocols','chassis']);if(a===undefined)return{inc:1};if(!a)return{err:0};if(a==='protocols')return jRstpPath(toks);
  if(a==='chassis'){if(!kw(toks[1],['aggregated-devices']))return toks[1]===undefined?{inc:1}:{err:1};if(!kw(toks[2],['ethernet']))return toks[2]===undefined?{inc:1}:{err:2};if(!kw(toks[3],['device-count']))return toks[3]===undefined?{inc:1}:{err:3};const n=toks[4];if(n===undefined)return{aecount:-1};if(!/^\d+$/.test(n)||+n>64)return{err:4,msg:'value is not within range (1..64)'};return{aecount:+n}}
  if(a==='vlans'){const name=toks[1];if(!name)return{inc:1};if(toks.length===2)return{vlan:name};
    const b=kw(toks[2],['vlan-id','description','l3-interface']);if(!b)return{err:2};
    if(b==='description')return{vlan:name,desc:toks.slice(3).join(' ')};
    if(b==='l3-interface'){const x=toks[3];if(x===undefined)return{inc:1};if(!/^irb\.\d+$/.test(x))return{err:3,tut:'Se escribe como irb.10 (irb, punto y la unidad).'};return{vlan:name,l3:x}}
    const id=toks[3];if(id===undefined)return{inc:1};if(!TY.vid(id))return{err:3,msg:'value is not within range (1..4094)'};if(toks.length>4)return{err:4};return{vlan:name,vid:+id}}
  if(toks[1]&&toks[1].toLowerCase()==='irb'){if(toks.length===2)return{irb:null};const u=kw(toks[2],['unit']);if(!u)return{err:2};const n=toks[3];if(n===undefined)return{inc:1};if(!/^\d+$/.test(n))return{err:3};
    if(toks.length===4)return{irb:n};if(!kw(toks[4],['family']))return{err:4};const f=kw(toks[5],['inet','inet6']);if(f===undefined)return{inc:1};if(f!=='inet')return{err:5,tut:'En este lab usa family inet (IPv4).'};
    if(toks.length===6)return{irb:n};if(!kw(toks[6],['address']))return{err:6};const ad=toks[7];if(ad===undefined)return{inc:1};if(!TY.cidr(ad))return{err:7,msg:'invalid ip address or prefix',tut:'Se escribe con prefijo: '+NET()+'2/24'};return{irb:n,addr:ad}}
  const ifn=normIf('juniper',toks[1]||'');if(!toks[1])return{inc:1};if(!ifn)return{err:1,msg:`invalid interface type in '${toks[1]}'`};
  if(toks.length===2)return{if:ifn};
  const c=kw(toks[2],['unit','disable','description','native-vlan-id','ether-options','aggregated-ether-options']);if(!c)return{err:2};
  if(c==='ether-options'){if(!kw(toks[3],['802.3ad']))return toks[3]===undefined?{inc:1}:{err:3};const ae=toks[4];if(ae===undefined)return{if:ifn,ad:''};if(!/^ae\d{1,2}$/.test(ae))return{err:4,tut:'Se escribe como ae0, ae1…'};return{if:ifn,ad:ae}}
  if(c==='aggregated-ether-options'){if(!/^ae/.test(ifn))return{err:2,tut:'aggregated-ether-options va en la interfaz ae, no en el puerto físico.'};if(!kw(toks[3],['lacp']))return toks[3]===undefined?{inc:1}:{err:3};const m=kw(toks[4],['active','passive']);if(toks[4]===undefined)return{if:ifn,lacp:''};if(!m)return{err:4};return{if:ifn,lacp:m}}
  if(c==='disable')return{if:ifn,disable:true};if(c==='description')return{if:ifn,desc:toks.slice(3).join(' ')};
  if(c==='native-vlan-id'){const id=toks[3];if(id===undefined)return{if:ifn,native:-1};if(!TY.vid(id))return{err:3,msg:'value is not within range (1..4094)',tut:'native-vlan-id lleva el número de la VLAN, por ejemplo 999.'};if(toks.length>4)return{err:4};return{if:ifn,native:+id}}
  if(toks[3]===undefined)return{inc:1};if(toks[3]!=='0')return{err:3,tut:'En este lab usa unit 0.'};if(toks.length===4)return{if:ifn};
  const d=kw(toks[4],['family']);if(!d)return{err:4};
  const e=kw(toks[5],['ethernet-switching','inet']);if(e===undefined)return{inc:1};if(!e)return{err:5};
  if(e==='inet')return{err:5,tut:'Para switching de capa 2 se usa family ethernet-switching.'};
  if(toks.length===6)return{if:ifn,es:true};
  const f=kw(toks[6],['interface-mode','vlan','port-mode']);if(!f)return{err:6};
  if(f==='port-mode')return{err:6,tut:'port-mode es de Junos sin ELS; en un EX2300 se usa interface-mode.'};
  if(f==='interface-mode'){const g=kw(toks[7],['access','trunk']);if(g===undefined)return{inc:1};if(!g)return{err:7};return{if:ifn,mode:g}}
  const h=kw(toks[7],['members']);if(h===undefined)return{inc:1};if(!h)return{err:7};
  const mem=toks.slice(8).join(' ').replace(/[\[\]]/g,' ').trim().split(/\s+/).filter(Boolean);
  return{if:ifn,members:mem,mpath:true};
}
function jErr(sw,line,toks,r){const out=[];let pos=jPrompt(sw).length+line.indexOf(toks[0]);
  const body=toks.slice(1);let off=line.indexOf(toks[1]??'',toks[0].length);
  if(r.err>=0){let p=line.indexOf(toks[0])+toks[0].length;for(let i=0;i<=r.err&&i<body.length;i++){p=line.indexOf(body[i],p);if(i<r.err)p+=body[i].length}pos=jPrompt(sw).length+p}
  out.push({t:' '.repeat(pos)+'^',c:'err'},{t:r.msg?r.msg:'syntax error.',c:'err'});if(r.tut)out.push({t:'[tutor] '+r.tut,c:'tut'});return out}
function jSetLines(cfg){const o=[];for(const[n,v]of Object.entries(cfg.vlans)){if(v.id)o.push(`set vlans ${n} vlan-id ${v.id}`);else o.push(`set vlans ${n}`);if(v.l3)o.push(`set vlans ${n} l3-interface ${v.l3}`)}
  for(const[u,c]of Object.entries(cfg.irb||{}))o.push(`set interfaces irb unit ${u}`+(c.addr?` family inet address ${c.addr}`:''));
  if(cfg.aecount)o.push('set chassis aggregated-devices ethernet device-count '+cfg.aecount);
  for(const n of ports('juniper').concat(Object.keys(cfg.ifs).filter(k=>/^ae\d/.test(k)))){const c=cfg.ifs[n];if(!c)continue;const b=`set interfaces ${n} unit 0 family ethernet-switching`;if(c.disable)o.push(`set interfaces ${n} disable`);if(c.ad)o.push(`set interfaces ${n} ether-options 802.3ad ${c.ad}`);if(c.lacp)o.push(`set interfaces ${n} aggregated-ether-options lacp ${c.lacp}`);if(c.desc)o.push(`set interfaces ${n} description "${c.desc}"`);if(c.native)o.push(`set interfaces ${n} native-vlan-id ${c.native}`);
    if(c.es&&!c.mode&&!(c.members||[]).length)o.push(b);if(c.mode)o.push(b+' interface-mode '+c.mode);(c.members||[]).forEach(m=>o.push(b+' vlan members '+m))}return o.concat(typeof jRstpLines==='function'?jRstpLines(cfg):[]).concat(typeof jZ7Lines==='function'?jZ7Lines(cfg):[]).concat(typeof jZ8Lines==='function'?jZ8Lines(cfg):[]).concat(typeof jZ9Lines==='function'?jZ9Lines(cfg):[]).concat(typeof jZ10Lines==='function'?jZ10Lines(cfg):[])}
function jTree(cfg,part){const o=[],I=n=>' '.repeat(n*4);
  if(!part&&cfg.aecount)o.push('chassis {','    aggregated-devices {','        ethernet {','            device-count '+cfg.aecount+';','        }','    }','}');
  if(part!=='vlans'){const ifl=ports('juniper').concat(Object.keys(cfg.ifs).filter(k=>/^ae\d/.test(k))).filter(n=>cfg.ifs[n]);if(ifl.length||Object.keys(cfg.irb||{}).length){o.push('interfaces {');for(const n of ifl){const c=cfg.ifs[n];o.push(I(1)+n+' {');if(c.desc)o.push(I(2)+`description "${c.desc}";`);if(c.disable)o.push(I(2)+'disable;');if(c.ad)o.push(I(2)+'ether-options {',I(3)+'802.3ad '+c.ad+';',I(2)+'}');if(c.lacp)o.push(I(2)+'aggregated-ether-options {',I(3)+'lacp {',I(4)+c.lacp+';',I(3)+'}',I(2)+'}');if(c.native)o.push(I(2)+'native-vlan-id '+c.native+';');
    if(c.es){o.push(I(2)+'unit 0 {',I(3)+'family ethernet-switching {');if(c.mode)o.push(I(4)+'interface-mode '+c.mode+';');const m=c.members||[];if(m.length){o.push(I(4)+'vlan {',I(5)+'members '+(m.length>1?'[ '+m.join(' ')+' ]':m[0])+';',I(4)+'}')}o.push(I(3)+'}',I(2)+'}')}o.push(I(1)+'}')}
    const ir=Object.entries(cfg.irb||{});if(ir.length){o.push(I(1)+'irb {');for(const[u,c]of ir){o.push(I(2)+'unit '+u+' {');{const zf=((cfg.z8||{}).fin||{})[u]||{};if(c.addr||zf.in||zf.out){o.push(I(3)+'family inet {');if(zf.in||zf.out){o.push(I(4)+'filter {');if(zf.in)o.push(I(5)+'input '+zf.in+';');if(zf.out)o.push(I(5)+'output '+zf.out+';');o.push(I(4)+'}')}if(c.addr)o.push(I(4)+'address '+c.addr+';');o.push(I(3)+'}')}}o.push(I(2)+'}')}o.push(I(1)+'}')}o.push('}')}}
  if(part!=='interfaces'){o.push('vlans {');for(const[n,v]of Object.entries(cfg.vlans)){o.push(I(1)+n+' {');if(v.id)o.push(I(2)+'vlan-id '+v.id+';');if(v.l3)o.push(I(2)+'l3-interface '+v.l3+';');if(((cfg.z8||{}).dhcpsec||[]).includes(n))o.push(I(2)+'forwarding-options {',I(3)+'dhcp-security;',I(2)+'}');o.push(I(1)+'}')}o.push('}')}
  if(!part&&typeof jRstpTree==='function')o.push(...jRstpTree(cfg));
  if(!part&&typeof jZ7Tree==='function')o.push(...jZ7Tree(cfg));
  if(!part&&typeof jZ8Tree==='function')o.push(...jZ8Tree(cfg));
  if(!part&&typeof jZ9Tree==='function')o.push(...jZ9Tree(cfg));
  if(!part&&typeof jZ10Tree==='function')o.push(...jZ10Tree(cfg));
  return o}
function jCheck(cfg){const e=[];for(const n of ports('juniper')){const c=cfg.ifs[n];if(c&&c.ad&&c.es)e.push(`[edit interfaces ${n}]`,`  '${n}' is a member of ${c.ad}: remove 'unit 0' (delete interfaces ${n} unit 0)`,'    Aggregated member interfaces cannot have logical units');}
  for(const n of Object.keys(cfg.ifs).filter(k=>/^ae\d/.test(k)).concat(ports('juniper'))){const c=cfg.ifs[n];if(!c||!c.es)continue;const m=c.members||[];
    for(const x of m)if(x!=='all'&&!/^\d+$/.test(x)&&!cfg.vlans[x])e.push(`[edit interfaces ${n} unit 0 family ethernet-switching vlan members]`,`  'members ${x}'`,`    VLAN ${x} is not defined`);
    if((c.mode||'access')==='access'&&m.length>1)e.push(`[edit interfaces ${n} unit 0 family ethernet-switching]`,'  Access interface can have only one VLAN member');}
  for(const[n,v]of Object.entries(cfg.vlans))if(!v.id)e.push(`[edit vlans ${n}]`,"  'vlan-id' is required in this lab");
  for(const[n,v]of Object.entries(cfg.vlans))if(v.l3&&!(cfg.irb&&cfg.irb[v.l3.split('.')[1]]))e.push(`[edit vlans ${n}]`,`  'l3-interface ${v.l3}'`,'    Interface not defined');
  return e}
function jShowVlans(sw){const a=sw.act,r=['','Routing instance        VLAN name             Tag          Interfaces'],e=eff(sw);
  for(const[n,v]of Object.entries(a.vlans).sort((x,y)=>x[0].localeCompare(y[0]))){r.push('default-switch'.padEnd(24)+n.padEnd(22)+String(v.id||'').padEnd(13));
    for(const p of ports('juniper')){const i=e.ifs[p];if((i.mode==='access'&&i.access===v.id)||(i.mode==='trunk'&&allows(i,v.id))){const cfgd=a.ifs[p]&&a.ifs[p].es;if(!cfgd&&v.id===1&&p!==VEND.juniper.pc&&p!==VEND.juniper.up)continue;r.push(' '.repeat(59)+p+'.0'+(linkUp(sw,p)?'*':''))}}}
  return r}
function jEsIf(sw){const a=sw.act,e=eff(sw),nm=id=>(Object.entries(a.vlans).find(([k,v])=>v.id===id)||[String(id)])[0],r=['Routing Instance Name : default-switch','','Logical         Vlan          TAG     MAC     STP         Tagging','interface       members               limit   state'];
  for(const p of ports('juniper')){const c=a.ifs[p];if(!c||!c.es)continue;const i=e.ifs[p],up=linkUp(sw,p);r.push((p+'.0').padEnd(48)+(i.mode==='trunk'?'tagged':'untagged'));
    const ids=i.mode==='access'?[i.access]:(i.allowed==='all'?Object.values(a.vlans).map(v=>v.id).filter(Boolean):i.allowed.slice());
    for(const id of ids.sort((x,y)=>x-y))r.push(' '.repeat(16)+nm(id).slice(0,13).padEnd(14)+String(id).padEnd(8)+'294912  '+(up?'Forwarding':'Discarding').padEnd(12)+(i.mode==='trunk'&&id!==i.native?'tagged':'untagged'))}
  return r}
function jTerse(sw){const sv=svis(sw);return['Interface               Admin Link Proto    Local                 Remote',...ports('juniper').flatMap(p=>{const i=eff(sw).ifs[p],l=linkUp(sw,p)?'up':'down',ad=i.up?'up':'down';return[p.padEnd(24)+ad.padEnd(6)+l,(p+'.0').padEnd(24)+ad.padEnd(6)+l.padEnd(5)+'eth-switch']}),...Object.keys(sw.act.ifs).filter(k=>/^ae\d/.test(k)).flatMap(a=>{const up=typeof tLinkUp==='function'&&TP()&&tLinkUp(sw,a)?'up':'down';return[a.padEnd(24)+'up'.padEnd(6)+up,(a+'.0').padEnd(24)+'up'.padEnd(6)+up.padEnd(5)+'eth-switch']}),...(sv.length?['irb'.padEnd(24)+'up    up']:[]),...Object.keys(sw.act.irb||{}).map(u=>{const x=sv.find(y=>String(y.vid)===u||y.ip&&sw.act.irb[u].addr&&sw.act.irb[u].addr.startsWith(y.ip))||{};return('irb.'+u).padEnd(24)+'up    '+(x.up?'up  ':'down')+' inet     '+(sw.act.irb[u].addr||'')})]}
const J_OP=[['show configuration interfaces <if>',(sw,[i])=>jBlock(jTree(sw.act,'interfaces'),normIf('juniper',i))],['show configuration interfaces',sw=>jTree(sw.act,'interfaces')],['show configuration vlans',sw=>jTree(sw.act,'vlans')],['show configuration vlans <word>',(sw,[n])=>jBlock(jTree(sw.act,'vlans'),n)],
 ['show interfaces <if> terse',(sw,[i])=>{const n=normIf('juniper',i);const r=jTerse(sw);return[r[0],...r.filter(l=>typeof l==='string'&&(l.startsWith(n+' ')||l.startsWith(n+'.0')))]}],['show interfaces <if>',(sw,[i])=>xIfDetail(sw,normIf('juniper',i))],['show interfaces descriptions',sw=>xIfDesc(sw)],
 ['show ethernet-switching table',sw=>xMac(sw)],['show ethernet-switching interface <if>',(sw,[i])=>{const n=normIf('juniper',i),r=jEsIf(sw);const k=r.findIndex(l=>l.startsWith(n+'.0'));if(k<0)return r.slice(0,4);let e=k+1;while(e<r.length&&r[e].startsWith(' '))e++;return r.slice(0,4).concat(r.slice(k,e))}],
 ['show vlans <word>',(sw,[n])=>{const r=jShowVlans(sw);const k=r.findIndex(l=>l.slice(24,46).trim().toLowerCase()===n.toLowerCase());if(k<0)return['error: vlan '+n+' does not exist'];let e=k+1;while(e<r.length&&r[e].startsWith(' '))e++;return r.slice(0,2).concat(r.slice(k,e))}],
 ['show lldp neighbors',sw=>xLldp(sw)],['show route',sw=>showRoute(sw)],['show version',sw=>xVer(sw)],['ping <ip>',(sw,[ip])=>swPing(sw,ip)],['ping <ip> count <word>',(sw,[ip])=>swPing(sw,ip)],['configure',sw=>{sw.mode='conf';return['Entering configuration mode','','[edit]']}],['show vlans',jShowVlans],['show configuration',sw=>jTree(sw.act)],['show interfaces terse',jTerse],['show ethernet-switching interfaces',jEsIf],['exit',()=>{}],['quit',()=>{}]];
function jOp(sw,line,echo){const toks=line.split(/\s+/);let best=null;
  for(const[p,h]of J_OP){const r=tryPat(p,toks,'juniper');if(r.args&&(!best||r.score>best.s))best={h,s:r.score,a:r.args}}
  if(best)return best.h(sw,best.a)||[];
  if(/^(set|delete|commit)\b/.test(line))return[{t:'                ^',c:'err'},{t:"unknown command.",c:'err'},{t:"[tutor] Ese comando es de modo configuración. Entra con 'configure'.",c:'tut'}];
  return[{t:' '.repeat(jPrompt(sw).length)+'^',c:'err'},{t:"unknown command.",c:'err'}]}
function jExec(sw,line){
  if(sw.mode==='op')return jOp(sw,line);
  let toks=line.split(/\s+/);const v=kw(toks[0],['set','delete','commit','show','run','exit','quit','rollback','top','edit','up']);const E=sw.jedit||[];const ed=['','[edit'+(E.length?' '+E.join(' '):'')+']'];
  if(v==='edit'){const r=jPath(E.concat(toks.slice(1)));if(r.inc&&!toks[1])return ed;if(r.err!==undefined)return jErr(sw,line,toks,{err:r.err-E.length,msg:r.msg,tut:r.tut}).concat(ed);sw.jedit=E.concat(toks.slice(1).map((t,i)=>i===0&&!E.length?(kw(t,['vlans','interfaces','protocols','routing-options'])||t):t));return['','[edit '+sw.jedit.join(' ')+']']}
  if(v==='top'){sw.jedit=[];return['','[edit]']}
  if(v==='up'){sw.jedit=E.length>2?E.slice(0,-2):E.length?E.slice(0,-1).length===1?[]:E.slice(0,-1):[];return['','[edit'+(sw.jedit.length?' '+sw.jedit.join(' '):'')+']']}
  if((v==='exit'||v==='quit')&&E.length&&!/configuration-mode/.test(line)){sw.jedit=[];return['','[edit]']}
  if((v==='set'||v==='delete')&&E.length)toks=[toks[0],...E,...toks.slice(1)];
  if(v==='commit'&&toks[1]&&/^and-quit$/i.test(toks[1])){const e=jCheck(sw.cand);if(e.length)return e.map(t=>({t,c:'err'})).concat([{t:'error: configuration check-out failed',c:'err'}],ed);(sw.jhist=sw.jhist||[]).unshift(clone(sw.act));sw.jhist.length=Math.min(sw.jhist.length,5);sw.act=clone(sw.cand);sw.jedit=[];sw.mode='op';return['commit complete','Exiting configuration mode']}
  if(v==='commit'&&!(toks[1]&&'check'.startsWith(toks[1].toLowerCase()))){const e=jCheck(sw.cand);if(!e.length){(sw.jhist=sw.jhist||[]).unshift(clone(sw.act));sw.jhist.length=Math.min(sw.jhist.length,5)}
   if(toks[1]&&/^confirmed$/i.test(toks[1])&&!e.length){sw.act=clone(sw.cand);return['commit confirmed will be automatically rolled back in '+(toks[2]||10)+' minutes unless confirmed','commit complete',{t:'[tutor] En producción, si pierdes acceso no confirmas y el equipo regresa solo a la configuración anterior. Confirma con otro commit.',c:'tut'}].concat(ed)}}
  if(v==='rollback'&&toks[1]&&/^[1-5]$/.test(toks[1])){const h=(sw.jhist||[])[+toks[1]-1];if(!h)return[{t:'error: rollback '+toks[1]+' does not exist',c:'err'}].concat(ed);sw.cand=clone(h);return['load complete',{t:'[tutor] Cargaste la versión de hace '+toks[1]+' commit(s). Revisa con show | compare y aplica con commit.',c:'tut'}].concat(ed)}
  if(v==='show'&&E.length&&!toks[1]){return jBlockPath(jTree(sw.cand,E[0]==='vlans'?'vlans':'interfaces'),E).concat(ed)}
  if(!v)return jErr(sw,line,toks,{err:-1}).concat(ed);
  if(v==='run')return jOp(sw,toks.slice(1).join(' ')).concat(ed);
  if(v==='top'||v==='edit')return ed;
  if(v==='exit'||v==='quit'){const ch=JSON.stringify(sw.cand)!==JSON.stringify(sw.act);sw.mode='op';return(ch?['The configuration has been changed but not committed']:[]).concat(['Exiting configuration mode'])}
  if(v==='rollback'){sw.cand=clone(sw.act);return['load complete'].concat(ed)}
  if(v==='commit'){const e=jCheck(sw.cand);if(e.length)return e.map(t=>({t,c:'err'})).concat([{t:'error: configuration check-out failed',c:'err'}],ed);
    if(toks[1]&&'check'.startsWith(toks[1].toLowerCase()))return['configuration check succeeds'].concat(ed);sw.act=clone(sw.cand);return['commit complete'].concat(ed)}
  if(v==='show'&&toks[1]&&!/^\|/.test(toks[1])&&kw(toks[1],['access','poe','firewall','switch-options','system'])){const k=kw(toks[1],['access','poe','firewall','switch-options','system']),tr=(typeof jZ8Tree==='function'?jZ8Tree(sw.cand):[]).concat(typeof jZ9Tree==='function'?jZ9Tree(sw.cand):[]).concat(typeof jZ10Tree==='function'?jZ10Tree(sw.cand):[]),i=tr.indexOf(k+' {');if(i<0)return ed;let j=i+1;while(j<tr.length&&tr[j]!=='}')j++;return tr.slice(i+1,j).map(l=>l.slice(4)).concat(ed)}
  if(v==='show'&&toks[1]&&!/^\|/.test(toks[1])){const k=kw(toks[1],['vlans','interfaces','protocols','routing-options','chassis']);if(!k)return[{t:'syntax error.',c:'err'},{t:'[tutor] Estás en modo configuración: los show operativos van con run, por ejemplo: run '+toks.join(' '),c:'tut'}].concat(ed);if(k==='protocols'||k==='routing-options'){const tr=jZ7Tree(sw.cand).concat(k==='protocols'&&typeof jRstpTree==='function'?jRstpTree(sw.cand):[]);let on=false;return tr.filter(l=>{if(!/^\s/.test(l))on=l.startsWith(k);return on}).concat(ed)}}
  if(v==='show'){const rest=toks.slice(1).join(' ');
    if(/^\|\s*c/.test(rest)){const a=new Set(jSetLines(sw.act)),c=new Set(jSetLines(sw.cand));const d=[...c].filter(x=>!a.has(x)).map(x=>'+ '+x).concat([...a].filter(x=>!c.has(x)).map(x=>'- '+x));return(d.length?['[edit]',...d]:[]).concat(ed)}
    if(/^\|\s*d/.test(rest))return jSetLines(sw.cand).concat(ed);
    const p=kw(toks[1],['vlans','interfaces']);return jTree(sw.cand,p||undefined).concat(p==='vlans'?[{t:"[tutor] Esto es la configuración candidata. Para ver el estado real: run show vlans",c:'tut'}]:[],ed)}
  const r=jPath(toks.slice(1));
  if(r.inc)return[{t:'missing argument.',c:'err'}].concat(ed);
  if(r.err!==undefined)return jErr(sw,line,toks,r).concat(ed);
  const C=sw.cand;
  if(r.z7){return jZ7Apply(C,r,v==='set').concat(ed)}
  if(r.z8){return jZ8Apply(C,r,v==='set').concat(ed)}
  if(r.z9){return jZ9Apply(C,r,v==='set').concat(ed)}
  if(r.z10){return jZ10Apply(C,r,v==='set',line).concat(ed)}
  if(r.rstp){const x=jRstpApply(C,r,v==='set');return(x||[]).concat(ed)}
  if(r.aecount!==undefined){if(v==='set'){if(r.aecount<0)return[{t:'missing argument.',c:'err'}].concat(ed);C.aecount=r.aecount}else delete C.aecount;return ed}
  if(r.ad!==undefined||r.lacp!==undefined){const c=C.ifs[r.if]=C.ifs[r.if]||{};if(v==='set'){if(r.ad==='')return[{t:'missing argument.',c:'err'}].concat(ed);if(r.ad)c.ad=r.ad;if(r.lacp)c.lacp=r.lacp;else if(r.lacp==='')return[{t:'missing argument.',c:'err'}].concat(ed)}else{if(r.ad!==undefined)delete c.ad;if(r.lacp!==undefined)delete c.lacp}return ed}
  if(v==='set'){
    if(r.irb!==undefined){if(r.irb===null)return ed;C.irb=C.irb||{};C.irb[r.irb]=C.irb[r.irb]||{};if(r.addr)C.irb[r.irb].addr=r.addr}
    else if(r.vlan){C.vlans[r.vlan]=C.vlans[r.vlan]||{};if(r.vid)C.vlans[r.vlan].id=r.vid;if(r.l3)C.vlans[r.vlan].l3=r.l3}
    else{if(r.native===-1||(r.mpath&&!r.members.length))return[{t:'missing argument.',c:'err'}].concat(ed);const c=C.ifs[r.if]=C.ifs[r.if]||{};if(r.native)c.native=r.native;if(r.disable)c.disable=true;if(r.desc)c.desc=r.desc.replace(/"/g,'');if(r.es||r.mode||r.members)c.es=true;if(r.mode)c.mode=r.mode;if(r.members)c.members=[...new Set((c.members||[]).concat(r.members))]}
  }else{
    if(r.irb!==undefined){if(C.irb){if(r.irb===null)delete C.irb;else if(r.addr&&C.irb[r.irb])delete C.irb[r.irb].addr;else delete C.irb[r.irb]}}
    else if(r.vlan){if(r.vid)delete(C.vlans[r.vlan]||{}).id;else if(r.l3)delete(C.vlans[r.vlan]||{}).l3;else delete C.vlans[r.vlan]}
    else{const c=C.ifs[r.if];if(c){if(r.native)delete c.native;else if(r.disable)delete c.disable;else if(r.mode)delete c.mode;else if(r.members)c.members=r.members.length?(c.members||[]).filter(x=>!r.members.includes(x)):[];else if(r.es)delete C.ifs[r.if];else if(Object.keys(r).length===1)delete C.ifs[r.if]}}
  }
  return ed;
}

/* ---------- help & completion ---------- */
const DESC={ping:'Probar conectividad',ip:'Configuración IP',address:'Dirección IP','<ip>':'Dirección IP, ej. 192.168.10.2','<mask>':'Máscara, ej. 255.255.255.0','<cidr>':'IP con prefijo, ej. 192.168.10.2/24','<svi>':'Interfaz vlan, ej. vlan10',enable:'Entrar a modo privilegiado',configure:'Entrar a modo de configuración',show:'Mostrar información',vlan:'VLAN',interface:'Seleccionar interfaz',interfaces:'Interfaces',switchport:'Configurar puerto de switch',name:'Nombre de la VLAN',shutdown:'Apagar la interfaz',no:'Negar un comando',exit:'Salir del modo actual',end:'Volver a modo privilegiado',do:'Ejecutar comando de modo privilegiado',mode:'Modo del puerto',access:'Access port (una VLAN)',trunk:'Trunk (varias VLAN con tag)',allowed:'VLANs permitidas',native:'VLAN nativa',add:'Agregar a la lista',remove:'Quitar de la lista',all:'Todas',none:'Ninguna',brief:'Resumen',status:'Estado de puertos','running-config':'Configuración activa',terminal:'Desde la terminal',hostname:'Nombre del equipo',description:'Descripción',write:'Guardar configuración',memory:'En memoria de arranque',copy:'Copiar archivos',disable:'Salir de modo privilegiado',encapsulation:'Encapsulación',dot1q:'IEEE 802.1Q',routing:'Ruteo en la interfaz','<vid>':'ID de VLAN (1-4094)','<if>':'Interfaz','<word>':'Texto','<vlist>':'Lista de VLANs, ej. 10,20-30','<rest>':'Texto o comando','startup-config':'Configuración de arranque'};
const J_HELP={op:[['configure','Entrar a modo configuración'],['show','Mostrar información (vlans, configuration, interfaces terse)'],['exit','Salir']],conf:[['set','Agregar configuración'],['delete','Borrar configuración'],['commit','Aplicar la configuración candidata'],['show','Ver configuración candidata ( | compare para ver cambios)'],['run','Ejecutar comando operacional'],['rollback','Descartar cambios sin commit'],['exit','Salir de modo configuración']]};
function helpList(sw,body){const endsSpace=body===''||/\s$/.test(body);const toks=body.trim()?prep(sw,body.trim()).split(/\s+/):[];const k=endsSpace?toks.length:toks.length-1,part=endsSpace?'':toks[toks.length-1].toLowerCase();const m=new Map();
  for(const[p,hh]of tbl(sw)){if(hh&&hh.hid)continue;const pt=p.split(' ');let ok=true;for(let i=0;i<k;i++){if(!pt[i]||!tokOk(pt[i],toks[i],sw.vendor)){ok=false;break}if(pt[i]==='<rest>'){ok=false;break}}if(!ok)continue;
    if(pt.length===k){if(endsSpace)m.set('<cr>','');continue}const nx=pt[k];
    if(ARGS[nx]){for(const[a,b]of ARGS[nx](sw.vendor,part,endsSpace))m.set(a,b);continue}
    const ds=(sw.os&&DESCX[sw.os][nx])||DESC[nx]||'';if(nx[0]==='<'){if(endsSpace)m.set(nx,ds)}else if(nx.startsWith(part))m.set(nx,ds)}
  return{m,part,endsSpace}}
/* Ayuda real para nombres de interfaz: "interface ?", "interface gi?" y Tab */
const ARGS={'<svi>':()=>[],
 '<if>':(v,part,sp)=>{const P=ports(v);
  if(v==='cisco'){if(sp)return[['GigabitEthernet','Puerto físico: GigabitEthernet0/1 a 0/24 (abreviado: g0/1)']];const m=part.match(/^(g[a-z]*)(\d.*)?$/i);if(!m||!'gigabitethernet'.startsWith(m[1].toLowerCase()))return[];
   if(!m[2])return[['GigabitEthernet','Puerto físico: GigabitEthernet0/1 a 0/24']];return P.filter(n=>n.slice(15).startsWith(m[2])).map(n=>[n,''])}
  if(sp)return[[v==='aruba'?'1/1/<1-24>':'<interfaz>',v==='aruba'?'Puerto físico, ej. 1/1/1':'']];return P.filter(n=>n.startsWith(part)).map(n=>[n,''])}};
/* Junos: árbol de comandos para ? y Tab, según el contexto */
const JT={vlans:{d:'VLANs',arg:{n:'<nombre>',d:'Nombre de la VLAN, por ejemplo VENTAS',list:d=>Object.keys(d.cand.vlans),next:{'vlan-id':{d:'Número de la VLAN',arg:{n:'<1-4094>',d:'VLAN ID'}},'l3-interface':{d:'Interfaz de capa 3 (SVI) de la VLAN',arg:{n:'irb.<unidad>',d:'Por ejemplo irb.10',list:d=>Object.keys(d.cand.irb||{}).map(u=>'irb.'+u)}},description:{d:'Descripción',arg:{n:'<texto>',d:'Texto libre'}}}}},
 interfaces:{d:'Interfaces del equipo',arg:{n:'<interfaz>',d:'De ge-0/0/0 a ge-0/0/23, o irb',list:()=>ports('juniper').concat(['irb']),alt:{irb:{unit:{d:'Unidad lógica (usa el número de la VLAN)',arg:{n:'<unidad>',d:'Por ejemplo 10',next:{family:{d:'Familia de protocolo',next:{inet:{d:'IPv4',next:{address:{d:'Dirección IP con prefijo',arg:{n:'<ip/prefijo>',d:'Por ejemplo 192.168.10.2/24'}}}}}}}}}}},next:{unit:{d:'Unidad lógica de la interfaz',arg:{n:'0',d:'Unidad 0 (la que se usa en switching)',list:()=>['0'],next:{family:{d:'Familia de protocolo',next:{'ethernet-switching':{d:'Switching de capa 2 (VLANs)',next:{'interface-mode':{d:'Modo del puerto',next:{access:{d:'Una sola VLAN, sin tag'},trunk:{d:'Varias VLAN con tag 802.1Q'}}},vlan:{d:'Pertenencia a VLAN',next:{members:{d:'VLANs del puerto',arg:{n:'<vlan>',d:'Nombre o número de VLAN',list:d=>Object.keys(d.cand.vlans)}}}}}}}}}}},disable:{d:'Apagar la interfaz'},'native-vlan-id':{d:'VLAN nativa del trunk (sin tag)',arg:{n:'<1-4094>',d:'VLAN ID, por ejemplo 999'}},description:{d:'Descripción',arg:{n:'<texto>',d:'Texto libre'}}}}}};
function jWalk(d,toks){let node=JT,arg=null;
 for(const t of toks){if(arg){node=(arg.alt&&arg.alt[t.toLowerCase()])||arg.next||null;arg=null;continue}
  if(!node)return{end:true};const ks=Object.keys(node),k=ks.includes(t.toLowerCase())?t.toLowerCase():(ks.filter(x=>x.startsWith(t.toLowerCase())).length===1?ks.find(x=>x.startsWith(t.toLowerCase())):null);
  if(!k)return{bad:t};const e=node[k];if(e.arg){arg=e.arg}else node=e.next||null}
 if(arg)return{arg};if(!node)return{end:true};return{node}}
function jOptions(d,toks,part){
 const top=d.mode==='op'?[['configure','Entrar a modo configuración'],['show','Mostrar información'],['exit','Salir']]:[['set','Agregar configuración'],['delete','Borrar configuración'],['commit','Aplicar la configuración candidata'],['show','Ver la configuración candidata ( | compare para ver los cambios)'],['run','Ejecutar un comando operacional'],['rollback','Descartar los cambios sin commit'],['exit','Salir de modo configuración']];
 const opSub={show:[['vlans','VLANs y sus interfaces (o show vlans <nombre>)'],['configuration','Configuración activa (| display set para verla en líneas set)'],['interfaces','Interfaces: terse, descriptions o una en detalle (ge-0/0/1)'],['ethernet-switching','Capa 2: table (MAC) o interface'],['lldp','Vecinos LLDP: show lldp neighbors'],['route','Tabla de ruteo (inet.0)'],['version','Modelo y versión de Junos']],configure:[]};if(d.mode==='op')top.splice(2,0,['ping','Probar conectividad: ping <ip>']);
 if(!toks.length)return top.filter(([k])=>k.startsWith(part));
 const c0=toks[0].toLowerCase();
 if(d.mode==='conf'&&/^(set|delete)$/.test(c0)){const w=jWalk(d,toks.slice(1));if(w.bad)return null;if(w.end)return[['<Enter>','Ejecutar']];
  if(w.arg){const L=w.arg.list?w.arg.list(d):[];const hits=L.filter(x=>x.toLowerCase().startsWith(part));return hits.length&&part?hits.map(x=>[x,'']):[[w.arg.n,w.arg.d]]}
  return Object.entries(w.node).filter(([k])=>k.startsWith(part)).map(([k,v])=>[k,v.d])}
 if(c0==='show'||(c0==='run'&&toks[1]==='show'))return toks.length===(c0==='run'?2:1)?opSub.show.filter(([k])=>k.startsWith(part)):[['<Enter>','Ejecutar']];
 return[['<Enter>','Ejecutar']]}
function help(d,val){
  push(d,prompt(d)+val+'?','cmd');
  if(d.type==='pc'){push(d,['ping <ip>   Probar conectividad','ipconfig    Ver la IP','cls         Limpiar pantalla'].concat(L3()||TP()?['netsh interface ip set address "Ethernet0" static <ip> <máscara> <gateway>','            Cambiar la IP de la PC']:[]));return}
  if(d.vendor==='juniper'){const endsSpace=val===''||/\s$/.test(val),toks=val.trim()?val.trim().split(/\s+/):[],part=endsSpace?'':toks.pop().toLowerCase();
    const o=jOptions(d,toks,part);if(!o||!o.length){push(d,{t:'syntax error, expecting <command>.',c:'err'});return}
    push(d,['Possible completions:',...o.map(([a,b])=>'  '+a.padEnd(22)+' '+b)]);return}
  const{m}=helpList(d,val);if(!m.size)push(d,{t:'% Unrecognized command',c:'err'});else push(d,[...m].map(([a,b])=>'  '+a.padEnd(Math.max(18,a.length+2))+b))}
function complete(d,val){if(d.type==='pc'||!val||/\s$/.test(val))return val;
  if(d.vendor==='juniper'){const toks=val.trim().split(/\s+/),part=toks.pop();const o=(jOptions(d,toks,part.toLowerCase())||[]).filter(([k])=>k[0]!=='<');
    if(o.length===1)return val.slice(0,val.length-part.length)+o[0][0]+' ';
    if(o.length>1){let p=o[0][0];for(const[k]of o)while(!k.startsWith(p))p=p.slice(0,-1);if(p.length>part.length)return val.slice(0,val.length-part.length)+p}
    return val}
  const{m,part}=helpList(d,val);const ks=[...m.keys()].filter(x=>x[0]!=='<'&&x.toLowerCase().startsWith(part.replace(/^g[a-z]*(?=\d)/i,'gigabitethernet')));
  if(ks.length===1)return val.slice(0,val.length-part.length)+ks[0]+(ks[0]==='GigabitEthernet'?'':' ');
  if(ks.length>1){let p=ks[0];for(const k of ks)while(!k.toLowerCase().startsWith(p.toLowerCase()))p=p.slice(0,-1);if(p.length>part.length)return val.slice(0,val.length-part.length)+p}return val}

/* ================= Extreme Networks: Switch Engine (EXOS) y Fabric Engine (VOSS) =================
   Por dentro usan el mismo modelo de puertos que Aruba (sw.vendor='aruba', puertos 1/1/N); sw.os decide la consola,
   los show, los errores y las pistas. EXOS no tiene modos: todo se escribe desde el prompt. VOSS tiene modos tipo Cisco. */
const xErr=(t,tu)=>[{t,c:'err'}].concat(tu?[{t:'[tutor] '+tu,c:'tut'}]:[]);
const xTu=t=>({t:'[tutor] '+t,c:'tut'});
function xpList(s){const o=[];for(let p of String(s).split(',')){p=p.trim();const m=p.match(/^(?:1:)?(\d+)(?:-(?:1:)?(\d+))?$/);if(!m)return null;for(let k=+m[1];k<=+(m[2]||m[1]);k++){if(k<1||k>24)return null;o.push('1/1/'+k)}}return o.length?[...new Set(o)]:null}
function vpList(s){const o=[];for(let p of String(s).split(',')){p=p.trim();const m=p.match(/^1\/(\d+)(?:-(?:1\/)?(\d+))?$/);if(!m)return null;for(let k=+m[1];k<=+(m[2]||m[1]);k++){if(k<1||k>24)return null;o.push('1/1/'+k)}}return o.length?[...new Set(o)]:null}
TY.xp=s=>!!xpList(s);TY.vp=s=>!!vpList(s);TY.num=s=>/^\d+$/.test(s);
Object.assign(DESC,{'<xp>':'Puertos, ej. 1 · 1-4 · 1,24','<vp>':'Puertos, ej. 1/1 · 1/1-1/4','<num>':'Número',create:'Crear (VLAN, cuenta…)',delete:'Borrar',configure:'Configurar',ports:'Puertos',tagged:'Con etiqueta 802.1Q (troncal)',untagged:'Sin etiqueta (acceso o nativa)',tag:'Número 802.1Q de la VLAN',ipaddress:'IP de la VLAN',ipforwarding:'Ruteo entre VLAN',iproute:'Rutas IP',default:'Ruta por defecto',save:'Guardar la configuración',configuration:'Configuración',fdb:'Tabla de MAC (FDB)','display-string':'Nombre del puerto','no-refresh':'Una sola vez, sin refrescar',unconfigure:'Quitar configuración',members:'Puertos de la VLAN','gigabitethernet':'Puerto físico, ej. 1/1','default-vlan-id':'VLAN sin etiqueta del puerto','untag-port-default-vlan':'Mandar sin etiqueta la VLAN por defecto',basic:'Resumen',weight:'Costo de la ruta',sys:'Sistema',config:'Configuración',snmp:'SNMP y nombre del equipo (sysname)',sysname:'Nombre del equipo','auto-sense':'Autoconfiguración del puerto (Fabric Engine)',vrrp:'VRRP',interface:'Seleccionar interfaz o IP de la VLAN'});
/* ---- puertos: vista EXOS/VOSS sobre el modelo ---- */
const xU=i=>i.mode==='trunk'?((i.native>0&&allows(i,i.native))?i.native:0):(i.access||0);
const xTg=i=>i.mode==='trunk'?(i.allowed==='all'?[]:i.allowed.filter(v=>v!==xU(i))):[];
function xSet(i,u,t){t=[...new Set(t)].filter(v=>v&&v!==u).sort((a,b)=>a-b);if(t.length){i.mode='trunk';i.allowed=[...new Set((u?[u]:[]).concat(t))].sort((a,b)=>a-b);i.native=u||-1}else{i.mode='access';i.access=u||0;i.allowed=[];i.native=1}}
const xvAll=sw=>Object.entries(sw.vlans).map(([id,n])=>({id:+id,name:String(n)})).sort((a,b)=>a.id-b.id);
const xvFind=(sw,n)=>xvAll(sw).find(v=>v.name.toLowerCase()===String(n).toLowerCase());
const xvName=(sw,id)=>(sw.vlans&&sw.vlans[id])||(TP()&&T&&[T.A,T.B,T.C,T.NAT].find(v=>v&&v.id===id)||{}).name||'(VLAN '+id+')';
const xInt=(sw,id)=>!!(sw.xint&&sw.xint.includes(id));
const pPorts=sw=>ports('aruba');
const physUp=(sw,n)=>TP()?tLinkUp(sw,n):linkUp(sw,n);
function xRekey(sw,from,to){sw.vlans[to]=sw.vlans[from];delete sw.vlans[from];sw.xint=(sw.xint||[]).filter(x=>x!==from);
 for(const[k,i]of Object.entries(sw.ifs)){if(i.svi){if(i.vid===from){i.vid=to;sw.ifs['Vlan'+to]=i;delete sw.ifs[k]}continue}
  if(i.access===from)i.access=to;if(i.native===from)i.native=to;if(Array.isArray(i.allowed))i.allowed=i.allowed.map(x=>x===from?to:x).sort((a,b)=>a-b)}}
function xDropVlan(sw,id){for(const[k,i]of Object.entries(sw.ifs)){if(i.svi){if(i.vid===id)delete sw.ifs[k];continue}const u=xU(i),t=xTg(i).filter(x=>x!==id);xSet(i,u===id?0:u,t)}delete sw.vlans[id];sw.xint=(sw.xint||[]).filter(x=>x!==id)}
const rangeP=(os,L)=>{const N=L.map(n=>+n.split('/')[2]).sort((a,b)=>a-b);return rangeStr(N).split(',').filter(Boolean).map(x=>os==='exos'?x:x.split('-').map(y=>'1/'+y).join('-')).join(',')};
/* ---- ping desde el switch (misma lógica que los otros vendors) ---- */
function osPing(sw,ip){const x=TP()?svis(sw).find(s=>s.up):sviOf(sw),r=x?(TP()?reachT(sw,ip):reach(sw,ip)):{ok:false},noip=x?[]:[xTu(sw.os==='exos'?'Este switch todavía no tiene IP en ninguna VLAN: configure vlan <nombre> ipaddress <ip>/<prefijo>.':'Este switch todavía no tiene IP en ninguna interface vlan.')];
 if(sw.os==='exos')return[`Ping(ICMP) ${ip}: 4 packets, 8 data bytes, interval 1 second(s).`,...(r.ok?[0,1,2,3].map(i=>({t:`16 bytes from ${ip}: icmp_seq=${i} ttl=64 time=${(0.8+i*0.07).toFixed(2)} ms`,c:'okl'})):[]),'',`--- ping statistics ---`,{t:`4 packets transmitted, ${r.ok?4:0} packets received, ${r.ok?0:100}% loss`,c:r.ok?'okl':'err'},...(r.ok?['round-trip min/avg/max = 0.80/0.91/1.01 ms']:[])].concat(noip);
 return[r.ok?{t:`${ip} is alive`,c:'okl'}:{t:`no answer from ${ip}`,c:'err'}].concat(noip)}
/* ---- EXOS: show ---- */
const EXFL=['Flags : (B) BFD Enabled, (c) 802.1ad customer VLAN, (C) EAPS Control VLAN,','        (d) Dynamically created VLAN, (D) VLAN Admin Disabled,','        (E) ESRP Enabled, (f) IP Forwarding Enabled,','        (F) Learning Disabled, (i) ISIS Enabled,','        (I) Inter-Switch Connection VLAN for MLAG, (k) PTP Configured,','        (l) MPLS Enabled, (L) Loopback Enabled, (m) IPmc Forwarding Enabled,','        (M) Translation Member VLAN or Subscriber VLAN, (n) IP Multinetting Enabled,','        (N) Network Login VLAN, (o) OSPF Enabled, (O) Virtual Network Overlay,','        (p) PIM Enabled, (P) EAPS protected VLAN, (r) RIP Enabled,','        (R) Sub-VLAN IP Range Configured, (s) Sub-VLAN, (S) Super-VLAN,','        (t) Translation VLAN or Network VLAN, (T) Member of STP Domain,','        (v) VRRP Enabled, (V) VPLS Enabled, (w) Layer 2 Forwarding Disabled,','        (W) VPWS Enabled, (Y) Policy Enabled'];
const XAM={on:'On',off:'Off',inform:'Inform'};
function exShowVlan(sw,nm){const svi=id=>sw.ifs['Vlan'+id],cnt=id=>{const P=pPorts(sw).filter(n=>{const i=sw.ifs[n];return xU(i)===id||xTg(i).includes(id)});return[P.filter(n=>physUp(sw,n)&&sw.ifs[n].up).length,P.length]};
 if(nm){const v=xvFind(sw,nm);if(!v)return xErr(`Error: VLAN "${nm}" does not exist.`);const s=svi(v.id),U=pPorts(sw).filter(n=>xU(sw.ifs[n])===v.id),Tg=pPorts(sw).filter(n=>xTg(sw.ifs[n]).includes(v.id));
  return[`VLAN Interface with name ${v.name} created by user`,`    Admin State:         ${s&&s.up===false?'Disabled':'Enabled '}    Tagging:   ${xInt(sw,v.id)?'Untagged (Internal tag '+v.id+')':'802.1Q Tag '+v.id}`,`    Description:         None`,`    Virtual router:      VR-Default`,`    IPv4 Forwarding:     ${sw.iprouting&&s&&s.ip?'Enabled':'Disabled'}`,`    Primary IP:          ${s&&s.ip?s.ip+'/'+s.len:'None'}`,`    Ports:   ${U.length+Tg.length}. (Number of active ports=${[...U,...Tg].filter(n=>physUp(sw,n)&&sw.ifs[n].up).length})`,`       Untag:      ${U.length?U.map(n=>(physUp(sw,n)&&sw.ifs[n].up?'*':'')+dPort('exos',n)).join(', '):'None'}`,`       Tagged:     ${Tg.length?Tg.map(n=>(physUp(sw,n)&&sw.ifs[n].up?'*':'')+dPort('exos',n)).join(', '):'None'}`,`       Flags:   (*) Active, (!) Disabled`]}
 const fl=(v,s)=>{const f=[...'-'.repeat(47)];if(s&&s.ip){if(sw.iprouting)f[21]='f'}if(s&&s.up===false)f[23]='D';if(v.id===1)f[32]='T';const a=f.join('');return s&&s.ip?(s.ip.padEnd(15)+'/'+s.len).padEnd(20)+a.slice(20):a};
 const L=xvAll(sw).map(v=>{const s=svi(v.id),[a,t]=cnt(v.id);return v.name.slice(0,15).padEnd(16)+String(v.id).padEnd(5)+fl(v,s)+'   ANY    '+(a+' /'+t).padEnd(7)+'VR-Default'});
 const D='-'.repeat(95);return['Untagged ports auto-move: '+XAM[sw.xam||'inform'],D,'Name            VID  Protocol Addr       Flags                         Proto  Ports  Virtual','                                                                              Active router','                                                                              /Total',D,...L,'Mgmt            4095 '+'-'.repeat(47)+'   ANY    1 /1   VR-Mgmt',D,...EXFL,'','Total number of VLAN(s) : '+(L.length+1)]}
function exShowPorts(sw,once){const vl=n=>{const i=sw.ifs[n],u=xU(i),t=xTg(i),k=(u?1:0)+t.length;return k===0?'':k===1?xvName(sw,u||t[0]).slice(0,19):'('+String(k).padStart(4,'0')+')'};
 const d=new Date(),ts=d.toDateString().replace(/ 0(\d) /,'  $1 ').replace(/ (\d{4})$/,' '+d.toTimeString().slice(0,8)+' $1');
 return['Port Summary Monitor                      '+ts,'Port     Display              VLAN Name           Port  Link  Speed  Duplex','#        String               (or # VLANs)        State State Actual Actual','='.repeat(75),...pPorts(sw).map(n=>{const i=sw.ifs[n],c=physUp(sw,n)&&i.up;return dPort('exos',n).padEnd(9)+(i.desc||'').slice(0,20).padEnd(21)+vl(n).padEnd(20)+(i.up?'E':'D').padEnd(6)+(c?'A':'R').padEnd(7)+(c?'1000   FULL':'')}),'='.repeat(75),'   Port State: D-Disabled, E-Enabled, F-Disabled by link-flap detection,','               L-Disabled due to licensing, B-MACsec enabled but blocked awaiting authentication','   Link State: A-Active, R-Ready, NP-Port Not Present, L-Loopback'].concat(once?[]:[xTu('En el equipo real esta pantalla se queda refrescando (sales con q o Esc). Para verla una sola vez: show ports no-refresh')])}
function exShowFdb(sw){const R=xMacRows(sw).sort((a,b)=>a.vlan-b.vlan);return['MAC                     VLAN Name( Tag)  Age  Flags         Port / Virtual Port List','-'.repeat(86),...R.map(r=>xMacOf(r.mac,'aruba').padEnd(24)+(xvName(sw,r.vlan).slice(0,10)+'('+String(r.vlan).padStart(4,'0')+')').padEnd(17)+'0006 d m           '+dPort('exos',r.port)),'','Flags : d - Dynamic, s - Static, m - MAC, i - IP','','Total: '+R.length+' Static: 0  Perm: 0  Dyn: '+R.length]}
function exShowRoute(sw){const R=rtab(sw),vn=via=>{const m=/(\d+)$/.exec(via||'');return m?xvName(sw,+m[1]).slice(0,10):''};const o=['Ori  Destination        Gateway         Mtr  Flags         VLAN       Duration'];
 for(const r of R.filter(r=>r.k==='S'))o.push('#s   '+(r.len===0?'Default Route':r.net+'/'+r.len).padEnd(19)+r.nh.padEnd(16)+'1    UG---S-um--f- '+vn(r.via).padEnd(11)+'0d:0h:12m:4s');
 for(const r of R.filter(r=>r.k==='C'))o.push('#d   '+(r.net+'/'+r.len).padEnd(19)+r.ip.padEnd(16)+'1    U------um--'+(sw.iprouting?'f':'-')+'- '+vn(r.via).padEnd(11)+'0d:0h:12m:4s');
 for(const r of R.filter(r=>r.k!=='C'&&r.k!=='S'))o.push('#oa  '+(r.net+'/'+r.len).padEnd(19)+(r.nh||'').padEnd(16)+'11   UG-D---um--f- '+vn(r.via).padEnd(11)+'0d:0h:3m:11s');
 const by=k=>R.filter(r=>r.k===k).length,ML={};for(const r of R)ML[r.len]=(ML[r.len]||0)+1;
 o.push('','Origin(Ori): (ap) Auto-peering, (b) BlackHole, (be) EBGP, (bg) BGP, (bi) IBGP,','             (bo) BOOTP, (ct) CBT, (d) Direct, (div) DirectInterVr,','             (df) DownIF, (dv) DVMRP, (e1) ISISL1Ext, (e2) ISISL2Ext,','             (evn) EVPN, (h) Hardcoded, (hm) Host-mobility, (i) ICMP,','             (i1) ISISL1, (i2) ISISL2, (is) ISIS, (mb) MBGP, (mbe) MBGPExt,','             (mbi) MBGPInter, (mp) MPLS Lsp,','             (mo) MOSPF, (o) OSPF, (o1) OSPFExt1, (o2) OSPFExt2, (oa) OSPFIntra,','             (oe) OSPFAsExt, (oiv) OSPFInterVr, (or) OSPFInter, (pd) PIM-DM,','             (ps) PIM-SM, (r) RIP, (ra) RtAdvrt, (s) Static, (sv) SLB_VIP,','             (un) Unknown,','             (*) Preferred unicast route, (@) Preferred multicast route,','             (#) Preferred unicast and multicast route.','',
 'Flags: (b) BFD protection requested, (B) BlackHole, (c) Compressed, (D) Dynamic,','       (f) Provided to FIB, (G) Gateway, (H) Host Route,','       (I) ICMP ping protection requested, (l) Calculated LDP LSP,','       (L) Matching LDP LSP, (m) Multicast, (p) BFD protection active,','       (P) LPM-routing, (R) Modified, (s) Static LSP, (S) Static,','       (t) Calculated RSVP-TE LSP, (T) Matching RSVP-TE LSP, (u) Unicast,','        (U) Up, (3) L3VPN Route.','','MPLS Label: (S) Bottom of Label Stack','Mask distribution:',...Object.entries(ML).sort((a,b)=>a[0]-b[0]).map(([l,n])=>`     ${n} routes at length ${l}`),'','Route Origin distribution:',...[['C','Direct'],['S','Static']].filter(([k])=>by(k)).map(([k,t])=>`     ${by(k)} routes from ${t}`),...(R.length-by('C')-by('S')?[`     ${R.length-by('C')-by('S')} routes from OSPFIntra`]:[]),'','Total number of routes = '+R.length,'Total number of compressed routes = 0');
 if(!sw.iprouting&&R.some(r=>r.k==='C'))o.push(xTu('Ojo: sin la bandera f (enable ipforwarding) el switch conoce sus redes pero no pasa tráfico de una VLAN a otra.'));return o}
function exRun(sw){const o=['#','# Module vlan configuration.','#'];if(sw.xam&&sw.xam!=='inform')o.push('configure vlan untagged-ports auto-move '+sw.xam);const V=xvAll(sw).filter(v=>v.id!==1);
 for(const v of V){o.push(`create vlan "${v.name}"`);if(!xInt(sw,v.id))o.push(`configure vlan ${v.name} tag ${v.id}`)}
 const notDef=pPorts(sw).filter(n=>xU(sw.ifs[n])!==1);if(notDef.length)o.push(`configure vlan Default delete ports ${rangeP('exos',notDef)}`);
 for(const v of V){const U=pPorts(sw).filter(n=>xU(sw.ifs[n])===v.id),Tg=pPorts(sw).filter(n=>xTg(sw.ifs[n]).includes(v.id));if(U.length)o.push(`configure vlan ${v.name} add ports ${rangeP('exos',U)} untagged`);if(Tg.length)o.push(`configure vlan ${v.name} add ports ${rangeP('exos',Tg)} tagged`)}
 for(const v of xvAll(sw)){const s=sw.ifs['Vlan'+v.id];if(s&&s.ip)o.push(`configure vlan ${v.name} ipaddress ${s.ip} ${len2mask(s.len)}`)}
 if(sw.iprouting)o.push('enable ipforwarding');
 const dis=pPorts(sw).filter(n=>!sw.ifs[n].up);if(dis.length)o.push('#','# Module vlan configuration (ports).','#',`disable ports ${rangeP('exos',dis)}`);
 const ds=pPorts(sw).filter(n=>sw.ifs[n].desc);if(ds.length)o.push(...ds.map(n=>`configure ports ${dPort('exos',n)} display-string ${sw.ifs[n].desc}`));
 if(typeof stpOn==='function'&&stpOn()){const st=sw.stp||{},L=[];if((st.mode||'mstp')!=='mstp')L.push('configure stpd s0 mode '+st.mode);if(st.on===false)L.push('disable stpd s0');for(const id of st.bind||[])if(id!==1&&sw.vlans[id])L.push(`configure stpd s0 add vlan ${sw.vlans[id]} ports all`);if(st.prio!==undefined)L.push('configure stpd s0 priority '+st.prio);for(const n of Object.keys(st.edge||{}))L.push(`configure stpd s0 ports link-type edge ${dPort('exos',n)}`);for(const n of Object.keys(st.esg||{}))L.push(`configure stpd s0 ports edge-safeguard enable ${dPort('exos',n)}`+((st.bg||{})[n]?' bpdu-restrict':''));for(const n of Object.keys(st.rg||{}))L.push(`configure stpd s0 ports restricted-role enable ${dPort('exos',n)}`);if(L.length)o.push('#','# Module stp configuration.','#',...L)}
 if((sw.sroutes||[]).length)o.push('#','# Module rtmgr configuration.','#',...sw.sroutes.map(r=>r.len===0?`configure iproute add default ${r.nh}`:`configure iproute add ${r.net}/${r.len} ${r.nh}`));
 if(sw.host!==sw.name)o.unshift(`configure snmp sysName "${sw.host}"`);return o}
/* ---- EXOS: comandos (un solo modo) ---- */
const HID=f=>(f.hid=1,f);
const xd=f=>(sw,a)=>{const r=f(sw,a);if(!(r&&r.some&&r.some(x=>x&&x.c==='err')))sw.dirty=true;return r};
function exAdd(sw,vn,pl,tag){const v=xvFind(sw,vn);if(!v)return xErr(`Error: VLAN "${vn}" does not exist.`,`Primero créala: create vlan ${vn} tag <número>`);const P=xpList(pl),o=[],am=sw.xam||'inform';let moved=0;
 if(tag&&xInt(sw,v.id))return xErr(`Error: VLAN ${v.name} has no 802.1Q tag; tagged ports cannot be added.`,`Ponle su número antes: configure vlan ${v.name} tag <id>`);
 for(const n of P){const i=xTgt(sw,n),pn=dPort('exos',n);if(!i){o.push({t:`Error: Port ${pn} is a member of a load sharing group. Configure the master port instead.`,c:'err'});continue}const u=xU(i),t=xTg(i);
  if(!tag){if(u&&u!==v.id){if(am==='off'){o.push({t:`Error: Protocol conflict when adding untagged port ${pn}. Port ${pn} is already untagged in vlan "${xvName(sw,u)}".`,c:'err'},{t:'Either add this port as tagged or assign another protocol to this VLAN.',c:'err'});continue}if(am==='inform')o.push(`Port ${pn} untagged has been auto-moved from VLAN "${xvName(sw,u)}" to "${v.name}".`);moved=u}xSet(i,v.id,t.filter(x=>x!==v.id))}
  else{if(u===v.id){if(am==='off'){o.push({t:`Error: Protocol conflict when adding tagged port ${pn}. Port ${pn} is already untagged in vlan "${v.name}".`,c:'err'});continue}if(am==='inform')o.push(`Port ${pn} untagged has been auto-moved from VLAN "${v.name}" to "${v.name}".`);xSet(i,0,t.concat([v.id]));continue}xSet(i,u,t.concat([v.id]))}}
 if(moved&&am==='inform')o.push(xTu(`Auto-move (viene en Inform desde EXOS 22.4): el puerto salió solo de ${xvName(sw,moved)}. Un puerto va sin etiqueta en una sola VLAN.`));
 if(o.some(x=>x&&x.c==='err'))o.push(xTu('Con auto-move en off hay que sacar el puerto antes: configure vlan <vlan_actual> delete ports <puerto>'));
 return o}
function exDel(sw,vn,pl){const v=xvFind(sw,vn);if(!v)return xErr(`Error: VLAN "${vn}" does not exist.`);for(const n of xpList(pl)){const i=xTgt(sw,n);if(!i)return xErr(`Error: Port ${dPort('exos',n)} is a member of a load sharing group. Configure the master port instead.`);const u=xU(i);xSet(i,u===v.id?0:u,xTg(i).filter(x=>x!==v.id))}}
function exIp(sw,vn,ip,len){const v=xvFind(sw,vn);if(!v)return xErr(`Error: VLAN "${vn}" does not exist.`);if(len===null||len===undefined||len>32)return xErr('Error: Invalid IP address or mask.');const k='Vlan'+v.id,old=sw.ifs[k];sw.ifs[k]={svi:true,vid:v.id,ip,len,up:old?old.up!==false:true,desc:'',mode:'svi',access:0,allowed:[],native:1}}
const EXO_SHOW=[['show vlan',sw=>exShowVlan(sw)],['show vlan <word>',(sw,[n])=>exShowVlan(sw,n)],['show vlan detail',sw=>xvAll(sw).flatMap(v=>exShowVlan(sw,v.name).concat(['']))],
 ['show ports',sw=>exShowPorts(sw)],['show ports no-refresh',sw=>exShowPorts(sw,1)],['show ports information',sw=>exShowPorts(sw,1)],['show ports <xp> information',(sw,[p])=>{const P=xpList(p).map(n=>dPort('exos',n));const r=exShowPorts(sw,1);return r.slice(0,4).concat(r.slice(4).filter(l=>P.includes(String(l).split(' ')[0])))}],
 ['show fdb',sw=>exShowFdb(sw)],['show iproute',sw=>exShowRoute(sw)],['show configuration',sw=>exRun(sw)],['show configuration vlan',sw=>exRun(sw)],['show switch',sw=>[`SysName:          ${sw.host}`,'SysLocation:','System Type:      5320-24T-4X','Primary ver:      33.1.1.31','Config Selected:  primary.cfg',`Config Booted:    primary.cfg`,`${sw.dirty?'Current State:    OPERATIONAL (configuración sin guardar)':'Current State:    OPERATIONAL'}`]],['show version',sw=>['Switch      : 800833-00-01 2219G-01234 Rev 1.0 BootROM: 3.4.2.5    IMG: 33.1.1.31','Image   : Extreme Switch Engine version 33.1.1.31 by release-manager']],
 ['ping <ip>',(sw,[ip])=>osPing(sw,ip)]];
const EXO={x:[...EXO_SHOW,
 ['create vlan <word>',xd((sw,[n])=>{if(/^\d/.test(n))return xErr(`Error: Invalid VLAN name "${n}". VLAN names must begin with an alphabetical character.`,'El nombre va primero y el número después: create vlan VENTAS tag 10');if(xvFind(sw,n))return xErr(`Error: VLAN "${n}" already exists.`);let id=4094;while(sw.vlans[id])id--;sw.vlans[id]=n;(sw.xint=sw.xint||[]).push(id);return[xTu(`VLAN ${n} creada sin número 802.1Q. Pónselo con: configure vlan ${n} tag <id>`)]})],
 ['create vlan <word> tag <vid>',xd((sw,[n,t])=>{if(/^\d/.test(n))return xErr(`Error: Invalid VLAN name "${n}". VLAN names must begin with an alphabetical character.`);if(xvFind(sw,n))return xErr(`Error: VLAN "${n}" already exists.`);t=+t;if(sw.vlans[t])return xErr(`Error: 802.1Q Tag ${t} is assigned to VLAN ${sw.vlans[t]}.`);sw.vlans[t]=n})],
 ['configure vlan <word> tag <vid>',xd((sw,[n,t])=>{const v=xvFind(sw,n);if(!v)return xErr(`Error: VLAN "${n}" does not exist.`);t=+t;if(v.id===t)return;if(sw.vlans[t])return xErr(`Error: 802.1Q Tag ${t} is assigned to VLAN ${sw.vlans[t]}.`);if(v.id===1)return xErr('Error: Cannot change the tag of the Default VLAN.');xRekey(sw,v.id,t)})],
 ['delete vlan <word>',xd((sw,[n])=>{const v=xvFind(sw,n);if(!v)return xErr(`Error: VLAN "${n}" does not exist.`);if(v.id===1)return xErr('Error: Cannot delete the Default VLAN.');xDropVlan(sw,v.id)})],
 ['configure vlan <word> add ports <xp>',xd((sw,[n,p])=>exAdd(sw,n,p,false))],['configure vlan <word> add ports <xp> untagged',xd((sw,[n,p])=>exAdd(sw,n,p,false))],['configure vlan <word> add ports <xp> tagged',xd((sw,[n,p])=>exAdd(sw,n,p,true))],
 ['configure <word> add ports <xp>',xd((sw,[n,p])=>exAdd(sw,n,p,false))],['configure <word> add ports <xp> untagged',xd((sw,[n,p])=>exAdd(sw,n,p,false))],['configure <word> add ports <xp> tagged',xd((sw,[n,p])=>exAdd(sw,n,p,true))],
 ['configure vlan <word> delete ports <xp>',xd((sw,[n,p])=>exDel(sw,n,p))],['configure <word> delete ports <xp>',xd((sw,[n,p])=>exDel(sw,n,p))],
 ['configure vlan <word> ipaddress <cidr>',xd((sw,[n,c])=>{const[a,l]=c.split('/');return exIp(sw,n,a,+l)})],['configure vlan <word> ipaddress <ip> <mask>',xd((sw,[n,a,m])=>exIp(sw,n,a,mask2len(m)))],
 ['configure <word> ipaddress <cidr>',xd((sw,[n,c])=>{const[a,l]=c.split('/');return exIp(sw,n,a,+l)})],['configure <word> ipaddress <ip> <mask>',xd((sw,[n,a,m])=>exIp(sw,n,a,mask2len(m)))],
 ['configure vlan <word> ipaddress <ip>',HID(()=>xErr('%% Incomplete command','Falta la máscara: configure vlan VENTAS ipaddress 192.168.10.1/24 (o 192.168.10.1 255.255.255.0)'))],
 ['unconfigure vlan <word> ipaddress',xd((sw,[n])=>{const v=xvFind(sw,n);if(!v)return xErr(`Error: VLAN "${n}" does not exist.`);delete sw.ifs['Vlan'+v.id]})],
 ['configure vlan untagged-ports auto-move on',xd(sw=>{sw.xam='on'})],['configure vlan untagged-ports auto-move off',xd(sw=>{sw.xam='off'})],['configure vlan untagged-ports auto-move inform',xd(sw=>{sw.xam='inform'})],
 ['enable vlan <word>',xd((sw,[n])=>{const v=xvFind(sw,n);if(!v)return xErr(`Error: VLAN "${n}" does not exist.`);const s2=sw.ifs['Vlan'+v.id];if(s2)s2.up=true})],['disable vlan <word>',xd((sw,[n])=>{const v=xvFind(sw,n);if(!v)return xErr(`Error: VLAN "${n}" does not exist.`);if(v.id===1)return xErr('Error: Cannot disable the Default VLAN.');const s2=sw.ifs['Vlan'+v.id];if(s2)s2.up=false})],
 ['enable ports <xp>',xd((sw,[p])=>{for(const n of xpList(p))sw.ifs[n].up=true})],['disable ports <xp>',xd((sw,[p])=>{for(const n of xpList(p))sw.ifs[n].up=false})],['enable port <xp>',xd((sw,[p])=>{for(const n of xpList(p))sw.ifs[n].up=true})],['disable port <xp>',xd((sw,[p])=>{for(const n of xpList(p))sw.ifs[n].up=false})],
 ['configure ports <xp> display-string <word>',xd((sw,[p,d])=>{for(const n of xpList(p))sw.ifs[n].desc=d})],['unconfigure ports <xp> display-string',xd((sw,[p])=>{for(const n of xpList(p))sw.ifs[n].desc=''})],
 ['enable ipforwarding',xd(sw=>{sw.iprouting=true})],['enable ipforwarding vlan <word>',xd(sw=>{sw.iprouting=true})],['disable ipforwarding',xd(sw=>{sw.iprouting=false})],
 ['configure iproute add default <ip>',xd((sw,[h])=>{(sw.sroutes=sw.sroutes||[]).push({net:'0.0.0.0',len:0,nh:h})})],['configure iproute delete default <ip>',xd((sw,[h])=>{sw.sroutes=(sw.sroutes||[]).filter(r=>!(r.len===0&&r.nh===h))})],
 ['configure iproute add <cidr> <ip>',xd((sw,[c,h])=>{const[a,l]=c.split('/');(sw.sroutes=sw.sroutes||[]).push({net:netOf(a,+l),len:+l,nh:h})})],['configure iproute delete <cidr> <ip>',xd((sw,[c,h])=>{sw.sroutes=(sw.sroutes||[]).filter(r=>!(r.nh===h&&r.len===+c.split('/')[1]))})],
 ['configure snmp sysname <word>',xd((sw,[h])=>{sw.host=h.replace(/"/g,'')})],
 ['save configuration',sw=>{sw.startup=exRun(sw);sw.dirty=false;return['Do you want to save configuration to primary.cfg and overwrite it? (y/N) Yes','Saving configuration on Primary ....... done!','Configuration saved to primary.cfg successfully.']}],['save',sw=>{sw.startup=exRun(sw);sw.dirty=false;return['Do you want to save configuration to primary.cfg and overwrite it? (y/N) Yes','Saving configuration on Primary ....... done!','Configuration saved to primary.cfg successfully.']}],
 ['show running-config',HID(()=>xErr("%% Invalid input detected at '^' marker.",'En EXOS la configuración activa se ve con show configuration.'))],['configure terminal',HID(()=>xErr("%% Invalid input detected at '^' marker.",'En EXOS no hay modo de configuración: escribes create, configure, enable o disable directo desde el prompt.'))],['enable',HID(()=>xErr('%% Incomplete command','EXOS no tiene enable: una cuenta admin ya entra con #. Los comandos empiezan con create, configure, enable, disable o show.'))],
 ['interface <rest>',HID(()=>xErr("%% Invalid input detected at '^' marker.",'EXOS no usa "interface": los puertos se agregan a la VLAN (configure vlan VENTAS add ports 1 untagged).'))],['vlan <rest>',HID(()=>xErr("%% Invalid input detected at '^' marker.",'En EXOS la VLAN se crea con nombre: create vlan VENTAS tag 10'))],
 ['exit',()=>[xTu('Sesión de consola: aquí no hace falta salir de ningún modo.')]]]};
/* ---- VOSS: show ---- */
const vP=n=>dPort('voss',n);
function vShowVlanBasic(sw){return[...vTime(),'='.repeat(96),'                                    Vlan Basic','='.repeat(96),'VLAN                                    MSTP','ID    NAME             TYPE             INST_ID PROTOCOLID   SUBNETADDR      SUBNETMASK      VRFNAME','-'.repeat(96),...xvAll(sw).map(v=>String(v.id).padEnd(6)+v.name.slice(0,16).padEnd(17)+'byPort'.padEnd(17)+'0       none         N/A             N/A             GlobalRouter'),'','All '+xvAll(sw).length+' out of '+xvAll(sw).length+' Total Num of Vlans displayed']}
function vTime(){const d=new Date(),p=n=>String(n).padStart(2,'0'),D=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];return['*'.repeat(84),`                Command Execution Time: ${D[d.getUTCDay()]} ${M[d.getUTCMonth()]} ${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())} ${d.getUTCFullYear()} UTC`,'*'.repeat(84),'']}
function vShowMembers(sw){const V=xvAll(sw);return[...vTime(),'='.repeat(100),'                                   Vlan Port','='.repeat(100),'VLAN PORT               ACTIVE             STATIC             NOT_ALLOW','ID   MEMBER             MEMBER             MEMBER             MEMBER','-'.repeat(107),...V.flatMap(v=>{const P=pPorts(sw).filter(n=>{const i=sw.ifs[n];return i.mode==='trunk'?allows(i,v.id):i.access===v.id}),A=P.filter(n=>physUp(sw,n)&&sw.ifs[n].up);return[(String(v.id).padEnd(5)+(rangeP('voss',P)||'').padEnd(19)+(rangeP('voss',A)||'')).trimEnd(),'']}),'All '+V.length+' out of '+V.length+' Total Num of Port Entries displayed']}
function vShowPortVlan(sw,only){const P=only||pPorts(sw);return[...vTime(),'='.repeat(100),'                                   Port Vlans','='.repeat(100),'PORT             DISCARD DISCARD   DEFAULT VLAN         PORT     UNTAG    DYNAMIC UNTAG  FA/','NUM      TAGGING TAGFRAM UNTAGFRAM VLANID  IDS          TYPE     DEFVLAN  VLANS   VLANS  Flex UNI','-'.repeat(107),...P.map(n=>{const i=sw.ifs[n],tr=i.mode==='trunk',ids=tr?(i.allowed==='all'?[]:i.allowed):(i.access?[i.access]:[]),pv=tr?(i.pvid||(i.native>0?i.native:1)):(i.access||0),ut=tr&&i.native>0&&allows(i,i.native);return vP(n).padEnd(9)+(tr?'enable':'disable').padEnd(8)+'false'.padEnd(8)+'false'.padEnd(10)+String(pv).padEnd(8)+(rangeStr(ids)||'0').padEnd(13)+'normal'.padEnd(9)+(ut?'enable':'disable').padEnd(9)+'P'.padEnd(15)+'disable'}),'-'.repeat(100),'DYNAMIC VLAN Legend:','P=Protocol enabled.']}
function vShowIfs(sw){return[...vTime(),'='.repeat(92),'                                        Port Interface','='.repeat(92),'PORT                            LINK  PORT           PHYSICAL          STATUS','NUM      INDEX DESCRIPTION      TRAP  LOCK     MTU   ADDRESS           ADMIN  OPERATE','-'.repeat(92),...pPorts(sw).map((n,k)=>{const i=sw.ifs[n],c=physUp(sw,n)&&i.up;return vP(n).padEnd(9)+String(192+k).padEnd(6)+(i.desc||'1000BaseTX').slice(0,16).padEnd(17)+'true  false    1950  '+xMacOf(sw.name+n,'aruba').padEnd(18)+(i.up?'up':'down').padEnd(7)+(c?'up':'down')})]}
function vShowIpIf(sw){const S=Object.values(sw.ifs).filter(i=>i.svi);return[...vTime(),'='.repeat(88),'                              IP Interface - GlobalRouter','='.repeat(88),'INTERFACE        IP              NET             BCASTADDR  REASM   VLAN    BROUTER  IPSEC','                 ADDRESS         MASK            FORMAT     MAXSIZE ID      PORT     STATE','-'.repeat(88),...S.filter(i=>i.ip).map(i=>('Vlan'+i.vid).padEnd(17)+i.ip.padEnd(16)+len2mask(i.len).padEnd(16)+'ones       1500    '+String(i.vid).padEnd(8)+'false    disable'),'','All '+S.filter(i=>i.ip).length+' out of '+S.filter(i=>i.ip).length+' Total Num of IP interfaces displayed']}
function vShowRoute(sw){const R=rtab(sw),vid=via=>{const m=/(\d+)$/.exec(via||'');return m?m[1]:'-'};const o=[...vTime(),'='.repeat(96),'                              IP Route - GlobalRouter','='.repeat(96),'                                       NH                       INTER','DST              MASK              NEXT             VRF/ISID  COST  FACE  PROT  AGE  TYPE  PRF','-'.repeat(96)];
 for(const r of R.filter(r=>r.k==='S'))o.push(r.net.padEnd(17)+len2mask(r.len).padEnd(18)+r.nh.padEnd(17)+'GlobalR   '+String(r.w||10).padEnd(6)+vid(r.via).padEnd(6)+'STAT  0    IB    5');
 for(const r of R.filter(r=>r.k==='C'))o.push(r.net.padEnd(17)+len2mask(r.len).padEnd(18)+r.ip.padEnd(17)+'-         1     '+vid(r.via).padEnd(6)+'LOC   0    DB    0');
 for(const r of R.filter(r=>r.k!=='C'&&r.k!=='S'))o.push(r.net.padEnd(17)+len2mask(r.len).padEnd(18)+(r.nh||'').padEnd(17)+'GlobalR   10    '+vid(r.via).padEnd(6)+'OSPF  0    IB    20');
 o.push('','TYPE Legend:','I=Indirect Route, D=Direct Route, B=Best Route');return o}
function vShowMac(sw){const R=xMacRows(sw).sort((a,b)=>a.vlan-b.vlan);return[...vTime(),'='.repeat(80),'                                Vlan Fdb','='.repeat(80),'VLAN    MAC                 INTERFACE      MAC       DEST','ID      ADDRESS                            TYPE      ID','-'.repeat(80),...R.map(r=>String(r.vlan).padEnd(8)+xMacOf(r.mac,'aruba').padEnd(20)+vP(r.port).padEnd(15)+'learned   0'),'',''+R.length+' out of '+R.length+' entries in all fdb(s) displayed.']}
function vSave(sw){sw.startup=vRun(sw);sw.dirty=false;const o={};for(const[k,v]of Object.entries(sw))if(!/^(lines|hist|hp|ctx|mode|snap|startup)$/.test(k))o[k]=v;sw.snap=JSON.stringify(o);return['Save config to file /intflash/config.cfg successful.']}
function vRun(sw){const o=['#','# Fabric Engine (simulado)','#','enable','configure terminal'];const st=sw.stp||{};if((st.next||st.mode||'mstp')!=='mstp')o.push('#','# BOOT CONFIGURATION','#','boot config flags spanning-tree-mode '+(st.next||st.mode));if(st.prio!==undefined)o.push('#','# SPANNING TREE CONFIGURATION','#',`spanning-tree ${st.mode==='rstp'?'rstp':'mstp'} priority ${st.prio}`);if(sw.host!==sw.name)o.push(`sys name "${sw.host}"`);
 o.push('#','# VLAN CONFIGURATION','#');for(const v of xvAll(sw).filter(v=>v.id!==1))o.push(`vlan create ${v.id} name "${v.name}" type port-mstprstp 0`);
 for(const v of xvAll(sw)){const P=pPorts(sw).filter(n=>{const i=sw.ifs[n];return i.mode==='trunk'?allows(i,v.id):i.access===v.id});if(v.id===1){const Q=pPorts(sw).filter(n=>!P.includes(n));if(Q.length)o.push(`vlan members remove 1 ${rangeP('voss',Q)}`)}else if(P.length)o.push(`vlan members add ${v.id} ${rangeP('voss',P)}`)}
 o.push('#','# PORT CONFIGURATION - PHASE II','#');for(const n of pPorts(sw)){const i=sw.ifs[n],L=[];if(i.mode==='trunk')L.push('encapsulation dot1q');if(i.mode==='trunk'&&(i.pvid||(i.native>0?i.native:1))!==1)L.push('default-vlan-id '+(i.pvid||i.native));if(i.mode==='trunk'&&i.native>0&&allows(i,i.native))L.push('untag-port-default-vlan enable');if(i.desc)L.push(`name "${i.desc}"`);if((st.edge||{})[n])L.push(`spanning-tree ${st.mode==='rstp'?'rstp':'mstp'} edge-port true`);if((st.bg||{})[n])L.push('spanning-tree bpduguard enable');if(!i.up)L.push('shutdown');if(L.length)o.push(`interface gigabitEthernet ${vP(n)}`,...L.map(x=>x),'exit')}
 const S=Object.values(sw.ifs).filter(i=>i.svi&&i.ip);if(S.length){o.push('#','# IP CONFIGURATION','#');for(const s of S)o.push(`interface vlan ${s.vid}`,`ip address ${s.ip} ${len2mask(s.len)}`,'exit')}
 if((sw.sroutes||[]).length){o.push('#','# IP ROUTE CONFIGURATION - GlobalRouter','#');for(const r of sw.sroutes)o.push(`ip route ${r.net} ${len2mask(r.len)} ${r.nh} weight ${r.w||10}`)}
 o.push('','end');return o}
/* ---- VOSS: comandos ---- */
const vIf=sw=>sw.ifs[sw.ctx.if];
function vMembers(sw,id,pl,add){id=+id;if(!sw.vlans[id])return xErr(`Error: vlan id ${id} does not exist`,`Créala primero: vlan create ${id} name <NOMBRE> type port-mstprstp 0`);
 for(const n of vpList(pl)){const i=sw.ifs[n];if(i.mode==='trunk'){if(add){if(!allows(i,id))i.allowed=[...new Set((i.allowed==='all'?[]:i.allowed).concat([id]))].sort((a,b)=>a-b)}else{i.allowed=(i.allowed==='all'?[]:i.allowed).filter(x=>x!==id);if(i.native===id)i.native=-1}}
  else{if(add)i.access=id;else if(i.access===id)i.access=0}}
 sw.dirty=true}
const V_SHOW=[['show vlan basic',sw=>vShowVlanBasic(sw)],['show vlan members',sw=>vShowMembers(sw)],['show vlan mac-address-entry',sw=>vShowMac(sw)],['show interfaces gigabitethernet',sw=>vShowIfs(sw)],['show interfaces gigabitethernet vlan',sw=>vShowPortVlan(sw)],['show interfaces gigabitethernet vlan <vp>',(sw,[p])=>vShowPortVlan(sw,vpList(p))],
 ['show ip interface',sw=>vShowIpIf(sw)],['show ip route',sw=>vShowRoute(sw)],['show running-config',sw=>vRun(sw)],['show sys-info',sw=>['General Info :','',`        SysDescr     : 5320-24T-4X (9.1.1.0)`,`        SysName      : ${sw.host}`,'        SysUpTime    : 3 day(s), 04:12:41']],['ping <ip>',(sw,[ip])=>osPing(sw,ip)]];
const VSS={user:[['enable',sw=>{sw.mode='priv'}],['exit',()=>{}],...V_SHOW],
 priv:[['configure terminal',sw=>{sw.mode='config';return['Enter configuration commands, one per line.  End with CNTL/Z.']}],['disable',sw=>{sw.mode='user'}],['save config',sw=>vSave(sw)],['exit',sw=>{sw.mode='user'}],...V_SHOW],
 config:[...V_SHOW,['save config',sw=>vSave(sw)],
  ['vlan create <vid> name <word> type port-mstprstp 0',(sw,[id,n])=>{id=+id;if(sw.vlans[id])return xErr(`Error: vlan id ${id} already exists`);sw.vlans[id]=n.replace(/"/g,'');sw.dirty=true}],
  ['vlan create <vid> type port-mstprstp 0',(sw,[id])=>{id=+id;if(sw.vlans[id])return xErr(`Error: vlan id ${id} already exists`);sw.vlans[id]='VLAN-'+id;sw.dirty=true}],
  ['vlan create <vid> name <word>',HID(()=>xErr('% Incomplete Command','En VOSS la VLAN se crea con su tipo: vlan create 10 name VENTAS type port-mstprstp 0'))],['vlan create <vid>',HID(()=>xErr('% Incomplete Command','Completa el tipo: vlan create 10 name VENTAS type port-mstprstp 0'))],
  ['vlan name <vid> <word>',(sw,[id,n])=>{id=+id;if(!sw.vlans[id])return xErr(`Error: vlan id ${id} does not exist`);sw.vlans[id]=n.replace(/"/g,'');sw.dirty=true}],
  ['vlan delete <vid>',(sw,[id])=>{id=+id;if(id===1)return xErr('Error: Can not delete default vlan');if(!sw.vlans[id])return xErr(`Error: vlan id ${id} does not exist`);xDropVlan(sw,id);sw.dirty=true}],
  ['vlan members add <vid> <vp>',(sw,[id,p])=>vMembers(sw,id,p,true)],['vlan members remove <vid> <vp>',(sw,[id,p])=>vMembers(sw,id,p,false)],['vlan members <vid> <vp>',(sw,[id,p])=>vMembers(sw,id,p,true)],
  ['interface gigabitethernet <vp>',(sw,[p])=>{const L=vpList(p);delete sw.ctx.range;if(L.length>1)sw.ctx.range=L;sw.ctx.if=L[0];sw.mode='config-if'}],
  ['interface vlan <vid>',(sw,[id])=>{id=+id;if(!sw.vlans[id])return xErr(`Error: vlan id ${id} does not exist`);const k='Vlan'+id;if(!sw.ifs[k])sw.ifs[k]={svi:true,vid:id,ip:null,len:null,up:true,desc:'',mode:'svi',access:0,allowed:[],native:1};sw.ctx.if=k;sw.mode='config-if'}],
  ['ip route <ip> <mask> <ip> weight <num>',(sw,[n,m,h,w])=>{const l=mask2len(m);if(l===null)return xErr('% Invalid mask');(sw.sroutes=sw.sroutes||[]).push({net:netOf(n,l),len:l,nh:h,w:+w});sw.dirty=true}],
  ['ip route <ip> <mask> <ip>',HID(()=>xErr('% Incomplete Command','En VOSS la ruta estática lleva su costo: ip route 0.0.0.0 0.0.0.0 10.0.0.2 weight 10'))],
  ['no ip route <ip> <mask> <ip>',(sw,[n,m,h])=>{sw.sroutes=(sw.sroutes||[]).filter(r=>!(r.nh===h&&r.len===mask2len(m)));sw.dirty=true}],
  ['ip routing',()=>{}],['sys name <word>',(sw,[h])=>{sw.host=h.replace(/"/g,'');sw.dirty=true}],['end',sw=>{sw.mode='priv'}],['exit',sw=>{sw.mode='priv'}],
  ['vlan <vid>',HID(()=>xErr("% Invalid input detected at '^' marker.",'En VOSS la VLAN se crea así: vlan create 10 name VENTAS type port-mstprstp 0'))],['switchport <rest>',HID(()=>xErr("% Invalid input detected at '^' marker.",'VOSS no usa switchport: los puertos se agregan con vlan members add 10 1/1'))]],
 'config-if':[['encapsulation dot1q',sw=>{const i=vIf(sw);if(i.svi)return xErr("% Invalid input detected at '^' marker.");if(i.mode!=='trunk'){const a=i.access;i.mode='trunk';i.allowed=a?[a]:[];i.native=-1;i.pvid=a||1}sw.dirty=true}],
  ['no encapsulation dot1q',sw=>{const i=vIf(sw);if(i.svi)return;if(i.mode==='trunk'){const L=i.allowed==='all'?[]:i.allowed;if(L.length>1)return xErr(`Error: port ${vP(sw.ctx.if)} belongs to more than one VLAN`,`Antes quita las VLAN de más: vlan members remove <vlan> ${vP(sw.ctx.if)}`);i.mode='access';i.access=L[0]||0;i.allowed=[];i.native=1;delete i.pvid}sw.dirty=true}],
  ['default-vlan-id <vid>',(sw,[id])=>{const i=vIf(sw);id=+id;if(i.svi)return;if(i.mode!=='trunk')return xErr(`Error: port ${vP(sw.ctx.if)} is not tagged; default-vlan-id is the only VLAN of an untagged port`,'En un puerto sin encapsulation dot1q la VLAN por defecto es la del puerto: cámbiala con vlan members add.');if(!allows(i,id))return xErr(`Error: port ${vP(sw.ctx.if)} is not a member of vlan ${id}`,`Primero: vlan members add ${id} ${vP(sw.ctx.if)}`);const ut=i.native>0&&allows(i,i.native);i.pvid=id;if(ut)i.native=id;sw.dirty=true}],
  ['untag-port-default-vlan enable',sw=>{const i=vIf(sw);if(i.mode!=='trunk')return xErr('Error: untag-port-default-vlan requires encapsulation dot1q','Es para troncales: primero encapsulation dot1q.');const pv=i.pvid||1;if(!allows(i,pv))return xErr(`Error: port ${vP(sw.ctx.if)} is not a member of vlan ${pv}`,`Primero: vlan members add ${pv} ${vP(sw.ctx.if)}`);i.native=pv;sw.dirty=true}],
  ['no untag-port-default-vlan',sw=>{const i=vIf(sw);if(i.mode==='trunk')i.native=-1;sw.dirty=true}],
  ['no auto-sense enable',sw=>{if(vIf(sw).svi)return xErr("% Invalid input detected at '^' marker.");sw.dirty=true;return[xTu('Auto-sense apagado: el puerto queda en configuración manual. En este simulador los puertos ya arrancan así.')]}],['auto-sense enable',sw=>{if(vIf(sw).svi)return xErr("% Invalid input detected at '^' marker.");return[xTu('En un equipo real esto deja que el puerto se configure solo (UNI, NNI o Fabric Attach). Para este lab déjalo manual.')]}],
  ['shutdown',sw=>{vIf(sw).up=false;sw.dirty=true}],['no shutdown',sw=>{vIf(sw).up=true;sw.dirty=true}],['name <word>',(sw,[d])=>{vIf(sw).desc=d.replace(/"/g,'');sw.dirty=true}],
  ['ip address <ip> <mask>',(sw,[a,m])=>{const i=vIf(sw);if(!i.svi)return xErr("% Invalid input detected at '^' marker.",'La IP va en interface vlan, no en el puerto.');const l=mask2len(m);if(l===null)return xErr('% Invalid mask');i.ip=a;i.len=l;sw.dirty=true}],
  ['ip address <cidr>',(sw,[c])=>{const i=vIf(sw);if(!i.svi)return xErr("% Invalid input detected at '^' marker.");const[a,l]=c.split('/');i.ip=a;i.len=+l;sw.dirty=true}],
  ['ip interface enable',sw=>{const i=vIf(sw);if(!i.svi)return xErr("% Invalid input detected at '^' marker.");i.up=true;sw.dirty=true}],['no ip interface enable',sw=>{const i=vIf(sw);if(!i.svi)return xErr("% Invalid input detected at '^' marker.");i.up=false;sw.dirty=true}],
  ['no ip address <ip>',sw=>{const i=vIf(sw);if(i.svi){i.ip=null;i.len=null}sw.dirty=true}],
  ['switchport <rest>',HID(()=>xErr("% Invalid input detected at '^' marker.",'VOSS no usa switchport: troncal con encapsulation dot1q y VLAN con vlan members add (en configuración global).'))],
  ['exit',sw=>{sw.mode='config';delete sw.ctx.range}],['end',sw=>{sw.mode='priv';delete sw.ctx.range}]]};
/* ---- pistas por objetivo ---- */
const osOf=d=>d&&(d.os||(d.vendor==='exos'||d.vendor==='voss'?d.vendor:null));
function osHint(sw,k,a){const os=osOf(sw),V=a.v,n=a.slot?PN(sw,a.slot):null,p=n?dPort(os,n):null,cur=n&&sw.ifs?sw.ifs[n]:null;
 if(os==='exos'){const un=()=>{if((sw.xam||'inform')!=='off')return'';if(!cur)return k==='access'||k==='native'?`configure vlan Default delete ports ${p}\n`:'';const u=xU(cur);return u&&(!V||u!==V.id)?`configure vlan ${xvName(sw,u)} delete ports ${p}\n`:''};
  if(k==='vlan')return`create vlan ${V.name} tag ${V.id}`;if(k==='access'||k==='native')return un()+`configure vlan ${V.name} add ports ${p} untagged`;
  if(k==='trunk'){const u=cur?xU(cur):0,T0=cur?xTg(cur):[];return(u&&(sw.xam||'inform')==='off'&&a.vs.some(v=>v.id===u)?`configure vlan ${xvName(sw,u)} delete ports ${p}\n`:'')+a.vs.filter(v=>!T0.includes(v.id)||!cur).map(v=>`configure vlan ${v.name} add ports ${p} tagged`).join('\n')}if(k==='leak')return`configure vlan ${V.name} delete ports ${p}`;
  if(k==='svi'){const S=sw.ifs&&sw.ifs['Vlan'+V.id];return`configure vlan ${V.name} ipaddress ${a.ip}/24`+(S&&S.up===false?`\nenable vlan ${V.name}`:'')}if(k==='up')return`enable ports ${p}`;if(k==='stproot')return'configure stpd s0 priority 4096';if(k==='stpbackup')return'configure stpd s0 priority 8192';if(k==='stpdef')return'configure stpd s0 priority 32768';if(k==='edge')return`configure stpd s0 ports link-type edge ${p} edge-safeguard enable bpdu-restrict`;if(k==='edgeoff')return`configure stpd s0 ports bpdu-restrict disable ${p}\nconfigure stpd s0 ports edge-safeguard disable ${p}\nconfigure stpd s0 ports link-type auto ${p}`;if(k==='rg')return`configure stpd s0 ports restricted-role enable ${p}`;if(k==='rt')return'enable ipforwarding';return''}
 if(k==='vlan')return`configure terminal\nvlan create ${V.id} name ${V.name} type port-mstprstp 0`;
 if(k==='access')return`configure terminal\n${cur&&cur.mode==='trunk'?`interface gigabitEthernet ${p}\n no encapsulation dot1q\n exit\n`:''}vlan members add ${V.id} ${p}`;
 if(k==='trunk')return`configure terminal\ninterface gigabitEthernet ${p}\n encapsulation dot1q\n exit\n`+a.vs.map(v=>`vlan members add ${v.id} ${p}`).join('\n');
 if(k==='native')return`configure terminal\nvlan members add ${V.id} ${p}\ninterface gigabitEthernet ${p}\n default-vlan-id ${V.id}\n untag-port-default-vlan enable`;
 if(k==='leak')return`configure terminal\nvlan members remove ${V.id} ${p}`;
 if(k==='svi'){const S=sw.ifs&&sw.ifs['Vlan'+V.id];return`configure terminal\ninterface vlan ${V.id}\n ip address ${a.ip} 255.255.255.0`+(S&&S.up===false?'\n ip interface enable':'')}if(k==='up')return`configure terminal\ninterface gigabitEthernet ${p}\n no shutdown`;const VM=sw.stp&&sw.stp.mode==='mstp'?'mstp':'rstp';if(k==='stproot')return`configure terminal\nspanning-tree ${VM} priority 4096`;if(k==='stpbackup')return`configure terminal\nspanning-tree ${VM} priority 8192`;if(k==='stpdef')return`configure terminal\nspanning-tree ${VM} priority 32768`;if(k==='edge')return`configure terminal\ninterface gigabitEthernet ${p}\n spanning-tree ${VM} edge-port true\n spanning-tree bpduguard enable\n exit`;if(k==='edgeoff')return`configure terminal\ninterface gigabitEthernet ${p}\n no spanning-tree bpduguard\n spanning-tree ${VM} edge-port false\n exit`;if(k==='rg')return'';if(k==='rt')return'configure terminal\nip routing';return''}
function osWrap(sw,L){if(sw.os==='exos'){const A=L.join('\n').split('\n'),O=[];for(const l of A){const m=/^configure vlan (\S+) delete ports (\S+)$/.exec(l);if(m&&O.includes(`configure vlan ${m[1]} add ports ${m[2]} tagged`))continue;if(!O.includes(l))O.push(l)}return O.join('\n')+'\nsave configuration'}return'enable\nconfigure terminal\n'+L.map(x=>x.replace(/^configure terminal\n/,'')).join('\n')+'\nend\nsave config'}
function osSimpleHints(sw){const V=SC.vid,N=SC.name,v={id:V,name:N};return{vlan:osHint(sw,'vlan',{v}),pc:osHint(sw,'access',{slot:'p1',v}),up:osHint(sw,'trunk',{slot:'u1',vs:[v]})}}
function osSviHint(sw,n){return osHint(sw,'svi',{v:{id:SC.vid,name:SC.name},ip:NET()+n})}
const DESCX={exos:{enable:'Activar (puertos, ruteo…)',disable:'Desactivar',configure:'Configurar (VLAN, puertos, rutas…)',save:'Guardar en primary.cfg',show:'Mostrar información',vlan:'VLAN (por nombre)',ports:'Puertos, ej. 1-4',ping:'Probar conectividad'},voss:{enable:'Entrar a modo privilegiado',vlan:'VLAN: create, members, name, delete',members:'Puertos de la VLAN',create:'Crear VLAN',save:'Guardar la configuración',name:'Nombre (VLAN o puerto)',ip:'IP, rutas y ruteo',gigabitethernet:'Puerto físico, ej. 1/1'}};
function SOLX(){const V=SC.vid,N=SC.name,fx={os:'exos',vendor:'aruba'},fv={os:'voss',vendor:'aruba'};
 if(L3()){const pc=`\n\n# PC-B:\n${PCHINT()}`;return{exos:`# SW1 (en SW2 usa ${NET()}3)\nconfigure vlan ${N} ipaddress ${NET()}2/24\nsave configuration`+pc,voss:`# SW1 (en SW2 usa ${NET()}3)\nenable\nconfigure terminal\ninterface vlan ${V}\n ip address ${NET()}2 255.255.255.0\n exit\nend\nsave config`+pc}}
 const h=sw=>osSimpleHints(sw);return{exos:osWrap(fx,[h(fx).vlan,h(fx).pc,h(fx).up]),voss:osWrap(fv,[h(fv).vlan,h(fv).pc,h(fv).up])}}

/* ---------- prompt / exec ---------- */
function prompt(d){if(d.type==='pc')return 'C:\\>';if(d.vendor==='juniper')return jPrompt(d);if(d.os==='exos')return(d.dirty?'* ':'')+d.host+'.'+(d.xn||1)+' # ';if(d.os==='voss')return d.host+':1'+{user:'>',priv:'#',config:'(config)#','config-if':'(config-if)#','config-mlt':'(config-mlt)#','config-ospf':'(config-ospf)#'}[d.mode];
  const h=d.host;if(d.vendor==='cisco')return h+{user:'>',priv:'#',config:'(config)#','config-vlan':'(config-vlan)#','config-if':d.ctx.range?'(config-if-range)#':'(config-if)#','config-router':'(config-router)#','config-ext-nacl':'(config-ext-nacl)#','config-radius-server':'(config-radius-server)#'}[d.mode];
  return h+{priv:'#',config:'(config)#','config-vlan':`(config-vlan-${d.ctx.vlan})#`,'config-if':d.ctx.if&&/^Vlan/.test(d.ctx.if)?`(config-if-vlan)#`:'(config-if)#','config-ospf':`(config-ospf-${d.ospf?d.ospf.pid:1})#`,'config-acl-ip':'(config-acl-ip)#','config-if-port-security':'(config-if-port-security)#','config-dot1x-auth':'(config-dot1x-auth)#','config-if-dot1x-auth':'(config-if-dot1x-auth)#'}[d.mode]}
/* ---------- comandos avanzados y atajos reales (para quien ya sabe) ---------- */
const xMacOf=(n,v)=>{let h=7;for(const c of n)h=(h*31+c.charCodeAt(0))>>>0;const b=[0xa4,0xbb,(h>>16)&255,(h>>8)&255,h&255,0x11];return v==='cisco'?[0,2,4].map(k=>(b[k]*256+b[k+1]).toString(16).padStart(4,'0')).join('.'):b.map(x=>x.toString(16).padStart(2,'0')).join(':')};
const xSw=n=>TP()?swByName(n):[S1,S2].find(s=>s&&s.name===n);
function xNb(sw){if(TP())return Object.entries(T.att[sw.name]).map(([port,a])=>({port,sw:a.sw,rport:a.port,pc:a.pc}));const v=VEND[sw.vendor],o=other(sw),pc=sw===S1?PCA:PCB;return[{port:v.pc,pc:pc&&pc.name},{port:v.up,sw:o.name,rport:VEND[o.vendor].up}]}
const xPcVlan=name=>{const p=TP()?pcByName(name):[PCA,PCB].find(x=>x&&x.name===name);return p&&p.vlan};
function xMacRows(sw){const out=[],seen=new Set(),E=eff(sw);
 const walk=(s,inPort,from,depth,vset)=>{for(const nb of xNb(s)){if(!linkUp(s,nb.port))continue;const i=eff(s).ifs[nb.port];if(!i)continue;
   if(nb.pc){const vl=i.mode==='access'?i.access:(i.native||1);if(vset&&!vset(vl))continue;const k=nb.pc;if(!seen.has(k)){seen.add(k);out.push({mac:nb.pc,vlan:vl,port:inPort||nb.port})}}
   else if(nb.sw&&nb.sw!==from&&depth<4&&i.mode==='trunk'){const o=xSw(nb.sw);if(!o)continue;const j=eff(o).ifs[nb.rport];if(!j||j.mode!=='trunk')continue;const ok=vl=>allows(i,vl)&&allows(j,vl)&&(!vset||vset(vl));walk(o,inPort||nb.port,s.name,depth+1,ok)}}};
 walk(sw,null,null,0,null);return out.filter(r=>E.vlans[r.vlan]!==undefined||r.vlan===1)}
function xMac(sw,f={}){const R=xMacRows(sw).filter(r=>(!f.vlan||r.vlan===f.vlan)&&(!f.port||r.port===f.port)).sort((a,b)=>a.vlan-b.vlan),v=sw.vendor;
 if(v==='cisco')return['          Mac Address Table','-------------------------------------------','','Vlan    Mac Address       Type        Ports','----    -----------       --------    -----',...R.map(r=>String(r.vlan).padStart(4)+'    '+xMacOf(r.mac,v)+'    DYNAMIC     '+shortIf(r.port)),'Total Mac Addresses for this criterion: '+R.length];
 if(v==='aruba')return['','MAC age-time            : 300 seconds','Number of MAC addresses : '+R.length,'','MAC Address          VLAN     Type                      Port','--------------------------------------------------------------',...R.map(r=>xMacOf(r.mac,v).padEnd(21)+String(r.vlan).padEnd(9)+'dynamic'.padEnd(26)+r.port)];
 const nm=id=>(Object.entries(sw.act.vlans).find(([k,x])=>x.id===id)||[String(id)])[0];
 return['','MAC flags (S - static MAC, D - dynamic MAC)','Ethernet switching table : '+R.length+' entries, '+R.length+' learned','Routing instance : default-switch','   Vlan                MAC                 MAC      Logical','   name                address             flags    interface',...R.map(r=>'   '+nm(r.vlan).slice(0,19).padEnd(20)+xMacOf(r.mac,v).padEnd(20)+'D        '+r.port+'.0')]}
function xRunIf(sw,n){if(!n)return[];if(sw.vendor==='cisco'){const r=cRun(sw),k=r.indexOf('interface '+n);let e=k+1;while(e<r.length&&r[e]!=='!')e++;return['Building configuration...','','Current configuration : '+(40+r.slice(k,e).join('').length)+' bytes','!',...r.slice(k,e),'end']}
 const r=aRun(sw),k=r.indexOf('interface '+n);let e=k+1;while(e<r.length&&r[e].startsWith(' '))e++;return[...r.slice(k,e),'    exit']}
function xIfDetail(sw,n){if(!n)return[];const i=eff(sw).ifs[n],c=linkUp(sw,n),d=(sw.vendor==='juniper'?((sw.act.ifs[n]||{}).desc):(sw.ifs[n]||{}).desc)||'';
 if(sw.vendor==='cisco')return[`${n} is ${!i.up?'administratively down, line protocol is down (disabled)':c?'up, line protocol is up (connected)':'down, line protocol is down (notconnect)'}`,`  Hardware is Gigabit Ethernet, address is ${xMacOf(sw.name+n,'cisco')} (bia ${xMacOf(sw.name+n,'cisco')})`,...(d?['  Description: '+d]:[]),'  MTU 1500 bytes, BW 1000000 Kbit/sec, DLY 10 usec,',`  ${c?'Full-duplex, 1000Mb/s':'Auto-duplex, Auto-speed'}, media type is 10/100/1000BaseTX`,'  5 minute input rate 0 bits/sec, 0 packets/sec','     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored'];
 if(sw.vendor==='aruba')return[`Interface ${n} is ${c?'up':'down'}`,` Admin state is ${i.up?'up':'down'}`,...(c?[]:[' State information: '+(i.up?'Waiting for link':'Administratively down')]),` Link state: ${c?'up':'down'}`,...(d?[' Description: '+d]:[]),` Hardware: Ethernet, MAC Address: ${xMacOf(sw.name+n,'aruba')}`,' MTU 1500',' Type 1GbT',` Speed ${c?'1000':'0'} Mb/s`,...(i.mode==='trunk'?[' VLAN Mode: native-untagged',` Native VLAN: ${i.native||1}`,` Allowed VLAN List: ${i.allowed==='all'?'all':rangeStr(i.allowed)||'none'}`]:[' VLAN Mode: access',` Access VLAN: ${i.access}`])];
 return[`Physical interface: ${n}, ${i.up?'Enabled':'Administratively down'}, Physical link is ${c?'Up':'Down'}`,...(d?[`  Description: ${d}`]:[]),'  Link-level type: Ethernet, MTU: 1514, Speed: 1000mbps, Duplex: Full-Duplex',`  Current address: ${xMacOf(sw.name+n,'juniper')}`,'',`  Logical interface ${n}.0 (Index 555) (SNMP ifIndex 520)`,`    Flags: ${c?'Up':'Device-Down'} SNMP-Traps 0x0 Encapsulation: Ethernet-Bridge`,`    Protocol eth-switch, MTU: 1514`]}
function xSwitchport(sw,n){if(!n)return[];const i=sw.ifs[n],nm=id=>sw.vlans[id]?` (${sw.vlans[id]})`:' (Inactive)',c=linkUp(sw,n);
 return['Name: '+shortIf(n),'Switchport: Enabled','Administrative Mode: '+(i.mode==='dynamic'?'dynamic auto':i.mode==='trunk'?'trunk':'static access'),'Operational Mode: '+(!c?'down':i.mode==='trunk'?'trunk':'static access'),'Administrative Trunking Encapsulation: dot1q','Negotiation of Trunking: '+(i.mode==='trunk'?'On':'Off'),'Access Mode VLAN: '+i.access+nm(i.access),'Trunking Native Mode VLAN: '+(i.native||1)+nm(i.native||1),'Trunking VLANs Enabled: '+(i.allowed==='all'?'ALL':rangeStr(i.allowed)||'NONE')]}
function xIfDesc(sw){const v=sw.vendor,P=ports(v).filter(n=>{const d=v==='juniper'?(sw.act.ifs[n]||{}).desc:(sw.ifs[n]||{}).desc;return v!=='juniper'||d}),D=n=>(v==='juniper'?(sw.act.ifs[n]||{}).desc:sw.ifs[n].desc)||'';
 if(v==='cisco')return['Interface                      Status         Protocol Description',...P.map(n=>{const i=sw.ifs[n],c=linkUp(sw,n);return shortIf(n).padEnd(31)+(!i.up?'admin down':c?'up':'down').padEnd(15)+(c?'up':'down').padEnd(9)+D(n)})];
 if(v==='aruba')return['','Port      Admin   Link    Description','-------------------------------------------',...P.map(n=>{const i=sw.ifs[n];return n.padEnd(10)+(i.up?'up':'down').padEnd(8)+(linkUp(sw,n)?'up':'down').padEnd(8)+D(n)})];
 return P.length?['Interface       Admin Link Description',...P.map(n=>n.padEnd(16)+(eff(sw).ifs[n].up?'up':'down').padEnd(6)+(linkUp(sw,n)?'up':'down').padEnd(5)+D(n))]:[]}
function xCdp(sw){const L=xNb(sw).filter(x=>x.sw&&linkUp(sw,x.port)),C=L.filter(x=>{const o=xSw(x.sw);return o&&o.vendor==='cisco'});
 const r=['Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge','                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone','','Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID',...C.map(x=>x.sw.padEnd(17)+('Gig '+x.port.slice(15)).padEnd(18)+'150'.padEnd(16)+'S I'.padEnd(6)+'WS-C2960X '+'Gig '+x.rport.slice(15)),'','Total cdp entries displayed : '+C.length];
 if(L.length>C.length)r.push({t:'[tutor] CDP es de Cisco: los vecinos Aruba o Juniper no aparecen aquí. Para verlos se usa LLDP (lldp run y luego show lldp neighbors).',c:'tut'});return r}
function xLldp(sw){const L=xNb(sw).filter(x=>x.sw&&linkUp(sw,x.port)).map(x=>({...x,o:xSw(x.sw)})).filter(x=>x.o&&(x.o.vendor!=='cisco'||x.o.lldp)),v=sw.vendor,pid=x=>x.o.vendor==='cisco'?shortIf(x.rport):x.rport;
 if(v==='cisco')return['Capability codes:','    (R) Router, (B) Bridge, (T) Telephone, (C) DOCSIS Cable Device','','Device ID           Local Intf     Hold-time  Capability      Port ID',...L.map(x=>x.sw.padEnd(20)+shortIf(x.port).padEnd(15)+'120'.padEnd(11)+'B'.padEnd(16)+pid(x)),'','Total entries displayed: '+L.length,...(xNb(sw).some(x=>x.sw&&xSw(x.sw)&&xSw(x.sw).vendor==='cisco'&&!xSw(x.sw).lldp)?[{t:'[tutor] Los vecinos Cisco solo aparecen si también tienen lldp run.',c:'tut'}]:[])];
 if(v==='aruba')return['','LLDP Neighbor Information','=========================','','Total Neighbor Entries          : '+L.length,'','LOCAL-PORT  CHASSIS-ID         PORT-ID                     PORT-DESC     TTL   SYS-NAME','------------------------------------------------------------------------------------------',...L.map(x=>x.port.padEnd(12)+xMacOf(x.sw,'aruba').padEnd(19)+pid(x).padEnd(28)+pid(x).padEnd(14)+'120   '+x.sw)];
 return['Local Interface    Parent Interface    Chassis Id          Port info          System Name',...L.map(x=>x.port.padEnd(19)+'-'.padEnd(20)+xMacOf(x.sw,'juniper').padEnd(20)+pid(x).padEnd(19)+x.sw)]}
function xVer(sw){return sw.vendor==='cisco'?['Cisco IOS Software, C2960X Software (C2960X-UNIVERSALK9-M), Version 15.2(7)E8, RELEASE SOFTWARE (fc1)',sw.host+' uptime is 3 days, 4 hours, 12 minutes','System image file is "flash:c2960x-universalk9-mz.152-7.E8.bin"','','Model number                    : WS-C2960X-24TS-L']:sw.vendor==='aruba'?['-----------------------------------------------------------------------------','ArubaOS-CX','(c) Copyright 2017-2026 Hewlett Packard Enterprise Development LP','-----------------------------------------------------------------------------','Version      : PL.10.13.1000','Build Date   : 2026-06-02','Platform     : 6100 (JL678A)']:['Hostname: '+sw.host,'Model: ex2300-24t','Junos: 22.4R3-S2','JUNOS OS Kernel 64-bit  [20240510]']}
function xRange(v,s){const L=[];for(let p of s.split(',')){p=p.trim();if(!p)continue;
  if(v==='cisco'){const m=p.match(/^(?:g[a-z]*)?\s*0\/(\d+)\s*(?:-\s*(?:(?:g[a-z]*)?\s*0\/)?(\d+))?$/i);if(!m)return null;for(let k=+m[1];k<=+(m[2]||m[1]);k++){const n='GigabitEthernet0/'+k;if(!ports('cisco').includes(n))return null;L.push(n)}}
  else{const m=p.match(/^1\/1\/(\d+)(?:-(?:1\/1\/)?(\d+))?$/);if(!m)return null;for(let k=+m[1];k<=+(m[2]||m[1]);k++){const n='1/1/'+k;if(!ports('aruba').includes(n))return null;L.push(n)}}}
 return L.length?[...new Set(L)]:null}
function jBlock(lines,key){const k=lines.findIndex(l=>typeof l==='string'&&l.trim()===key+' {');if(k<0)return[];const ind=lines[k].match(/^ */)[0].length;let e=k+1;while(e<lines.length&&!(lines[e].match(/^ */)[0].length===ind&&lines[e].trim()==='}'))e++;return lines.slice(k+1,e).map(l=>l.slice(ind+4))}
function jBlockPath(lines,E){let L=lines.slice(1,-1).map(l=>l.slice(4));for(const k of E.slice(1)){const b=jBlock(L,k);if(!b.length)return[];L=b}return L}
/* filtros con | : include/exclude/begin/section (Cisco/Aruba), match/except/count/display set (Junos) */
function xPipe(d,line){
 const parts=line.split(/\s+\|\s+/);if(parts.length<2)return null;
 let base=parts[0],F=parts.slice(1);
 if(d.vendor==='juniper'&&d.mode==='conf'&&/^show$/i.test(base)&&/^(c|co|com|comp|compa|compar|compare|d|di|dis|disp|displ|displa|display)\b/i.test(F[0])){base=base+' | '+F[0];F=F.slice(1);if(!F.length)return null}
 let out;
 if(d.vendor==='juniper'&&F.length&&/^display\s+set$/i.test(F[0])&&/^(run\s+)?sh\w*\s+conf\w*$/i.test(base)){out=jSetLines(d.act);F=F.slice(1)}
 else out=d.vendor==='juniper'?jExec(d,base):runTable(d,base,prompt(d).length);
 if(out.some(x=>x&&x.c==='err'))return out;
 for(const f of F){const m=f.trim().match(/^(\S+)\s*(.*)$/),k=(m[1]||'').toLowerCase(),arg=(m[2]||'').trim().replace(/^"|"$/g,'');const T=x=>typeof x==='string'?x:x.t;const isTxt=x=>typeof x==='string'||(x&&!x.c);
  const re=()=>{try{return new RegExp(arg,'i')}catch(e){return new RegExp(arg.replace(/[.*+?^${}()[\]\\]/g,'\\$&'),'i')}};
  if(/^(i|in|inc|incl|inclu|includ|include|m|ma|mat|matc|match)$/.test(k)){const r=re();out=out.filter(x=>!isTxt(x)||r.test(T(x)))}
  else if(/^(e|ex|exc|excl|exclu|exclud|exclude|except)$/.test(k)){const r=re();out=out.filter(x=>!isTxt(x)||!r.test(T(x)))}
  else if(/^(b|be|beg|begi|begin)$/.test(k)){const r=re(),i=out.findIndex(x=>isTxt(x)&&r.test(T(x)));out=i<0?[]:out.slice(i)}
  else if(/^(s|se|sec|sect|secti|sectio|section)$/.test(k)&&d.vendor!=='juniper'){const r=re(),o=[];let blk=[];const fl=()=>{if(blk.some(x=>r.test(T(x))))o.push(...blk);blk=[]};for(const x of out){if(!isTxt(x))continue;const t=T(x);if(!/^\s/.test(t)){fl();blk=[x]}else blk.push(x)}fl();out=o}
  else if(k==='count'&&d.vendor==='juniper'){out=['Count: '+out.filter(isTxt).filter(x=>T(x)!==''&&!/^\[edit/.test(T(x))).length+' lines']}
  else if(k==='no-more'){}
  else return[{t:d.vendor==='juniper'?'syntax error, expecting <command>.':"% Invalid input detected at '^' marker.",c:'err'},{t:'[tutor] Filtros: '+(d.vendor==='juniper'?'| match texto · | except texto · | count · | display set':d.vendor==='cisco'?'| include texto · | exclude texto · | begin texto · | section texto':'| include texto · | exclude texto · | begin texto'),c:'tut'}]}
 return out}
function exec(d,raw){
  const echo=prompt(d);push(d,echo+raw,'cmd');const line=raw.trim();if(line){d.hist.push(raw);d.hp=d.hist.length}
  if(!line)return;
  if(d.type==='pc'){if(typeof z8Pc==='function'&&TP()&&T&&T.z8&&z8Pc(d,line))return;if(typeof z9Pc==='function'&&TP()&&T&&T.z9&&z9Pc(d,line))return;return pcExec(d,line)}
  let o=xPipe(d,line);
  if(!o&&typeof z8Exec==='function')o=z8Exec(d,line);
  if(!o&&typeof z9Exec==='function')o=z9Exec(d,line);
  if(!o&&d.vendor!=='juniper'&&d.mode==='config-if'&&d.ctx.range&&!/^(int|inte|inter|interf|interfa|interfac|interface|exit|end|do|show|sh)\b/i.test(line)){o=[];const seen=new Set();for(const n of d.ctx.range){d.ctx.if=n;const r=runTable(d,line,echo.length);for(const x of r){const k=typeof x==='string'?x:x.t;if(!seen.has(k)){seen.add(k);o.push(x)}}if(d.mode!=='config-if')break}}
  if(!o)o=d.vendor==='juniper'?jExec(d,line):runTable(d,line,echo.length);
  if(d.mode!=='config-if'&&d.ctx)delete d.ctx.range;
  if(d.os){if(d.os==='exos')d.xn=(d.xn||1)+1;o=o.map(x=>typeof x==='string'?txo(d,x):x&&typeof x.t==='string'?Object.assign({},x,{t:txo(d,x.t)}):x)}
  if(o.some(x=>x&&x.c==='err'))LS.err++;push(d,o);
}
function pcExec(p,line){
  const[c,arg]=line.split(/\s+/);const cl=c.toLowerCase();
  if(cl==='cls'){p.lines=[];return}
  if(cl==='ipconfig'){push(p,['','Ethernet adapter Ethernet0:','','   IPv4 Address. . . . . . . . . . . : '+p.ip,'   Subnet Mask . . . . . . . . . . . : '+len2mask(p.len),'   Default Gateway . . . . . . . . . : '+(L3()||TP()?p.gw||'':'')]);return}
  if(cl==='netsh'&&(L3()||TP())){const m=line.match(/^netsh\s+int(?:erface)?\s+ip(?:v4)?\s+set\s+address\s+(?:name=)?"?[^"]*?"?\s+(?:source=)?static\s+(\S+)\s+(\S+)(?:\s+(\S+))?\s*$/i);
    if(!m){push(p,[{t:'The syntax supplied for this command is not valid. Check help for the correct syntax.',c:'err'},{t:'[tutor] '+(TP()?pcHint(p):PCHINT()),c:'tut'}]);LS.err++;return}
    const[,ip,mk,gw]=m,l=mask2len(mk);if(!isIP(ip)||l===null||(gw&&!isIP(gw))){push(p,{t:'The parameter is incorrect.',c:'err'});LS.err++;return}
    p.ip=ip;p.len=l;p.gw=gw||'';push(p,'');tut(p,`Nueva IP: ${ip}/${l}${gw?' · gateway '+gw:''}. Revisa con ipconfig.`);return}
  if(cl!=='ping'){push(p,`'${c}' is not recognized as an internal or external command.`,'err');return}
  if(!arg||!/^\d+\.\d+\.\d+\.\d+$/.test(arg)){push(p,'Ping request could not find host '+(arg||'')+'. Please check the name and try again.','err');return}
  if(TP())return tPing(p,arg);if(L3())return pcPing3(p,arg);
  const ok=arg===p.ip||(arg===p.peer&&allOk());const inNet=arg.startsWith(NET());
  push(p,['','Pinging '+arg+' with 32 bytes of data:']);busy=true;render();let i=0;
  drawScore();const tick=()=>{if(i<4){push(p,inNet?(ok?`Reply from ${arg}: bytes=32 time=${i?1:2}ms TTL=128`:'Request timed out.'):'PING: transmit failed. General failure.',ok?'okl':'err');i++;render();setTimeout(tick,ok?380:700)}
    else{push(p,['','Ping statistics for '+arg+':',`    Packets: Sent = 4, Received = ${ok?4:0}, Lost = ${ok?0:4} (${ok?0:100}% loss),`]);
      if(!ok&&arg===p.peer){LS.fails++}if(!ok&&arg===p.peer)tut(p,'Sin respuesta. Revisa la lista de objetivos: algo en SW1 o SW2 aún no está listo.');
      busy=false;render();drawScore();if(ok&&arg===p.peer)win()}};
  setTimeout(tick,500);
}

function pcPing3(p,arg){const r=reach(p,arg),goal=p===PCB&&arg===NET()+'2',gwOk=p.gw&&sameNet(p.ip,p.gw,p.len);
  push(p,['','Pinging '+arg+' with 32 bytes of data:']);busy=true;render();let i=0;
  const tick=()=>{if(i<4){push(p,r.ok?{t:`Reply from ${arg}: bytes=32 time=${i?1:2}ms TTL=255`,c:'okl'}:{t:r.why==='offnet'&&!gwOk?'PING: transmit failed. General failure.':'Request timed out.',c:'err'});i++;render();setTimeout(tick,r.ok?380:650)}
    else{push(p,['','Ping statistics for '+arg+':',`    Packets: Sent = 4, Received = ${r.ok?4:0}, Lost = ${r.ok?0:4} (${r.ok?0:100}% loss),`]);
      if(!r.ok&&goal){LS.fails++;tut(p,r.why==='offnet'?`${arg} no está en la red de esta PC (${p.ip}/${p.len}). Revisa su IP con ipconfig.`:'Sin respuesta. Revisa la lista de objetivos: algo en SW1 o SW2 aún no está listo.')}
      busy=false;render();drawScore();if(r.ok&&goal&&allOk())win()}};
  setTimeout(tick,500)}

/* ================= Labs por topología: varios switches y varias VLAN ================= */
const TP=()=>SC.kind==='topo';
let T=null;
const SLOT={cisco:{p1:['GigabitEthernet0/1','Gi0/1',1],p2:['GigabitEthernet0/2','Gi0/2',2],u1:['GigabitEthernet0/24','Gi0/24',24],u2:['GigabitEthernet0/23','Gi0/23',23],u3:['GigabitEthernet0/22','Gi0/22',22],u4:['GigabitEthernet0/21','Gi0/21',21]},
 aruba:{p1:['1/1/1','1/1/1',1],p2:['1/1/2','1/1/2',2],u1:['1/1/24','1/1/24',24],u2:['1/1/23','1/1/23',23],u3:['1/1/22','1/1/22',22],u4:['1/1/21','1/1/21',21]},
 juniper:{p1:['ge-0/0/1','ge-0/0/1',2],p2:['ge-0/0/2','ge-0/0/2',3],u1:['ge-0/0/23','ge-0/0/23',24],u2:['ge-0/0/22','ge-0/0/22',23],u3:['ge-0/0/21','ge-0/0/21',22],u4:['ge-0/0/20','ge-0/0/20',21]}};
const PSt=(sw,s)=>((sw.os||sw.vendor)==='exos'?'Puerto ':'')+PSh(sw,s);const SVN=sw=>OSL[sw.vendor]?'aruba':sw.vendor,PN=(sw,s)=>SLOT[SVN(sw)][s][0],PSh=(sw,s)=>{const o=sw.os||(OSL[sw.vendor]?sw.vendor:null);return o?dPort(o,SLOT[SVN(sw)][s][0]):SLOT[sw.vendor][s][1]};
const VPAIRS=[[10,'VENTAS',20,'RRHH'],[30,'CAMARAS',40,'SOPORTE'],[50,'COMPRAS',60,'CONTABILIDAD'],[70,'VOZ',80,'INVITADOS'],[110,'ALMACEN',120,'GERENCIA']];
const rng=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const swByName=n=>T.sws.find(s=>s.name===n),pcByName=n=>T.pcs.find(p=>p.name===n);
const tnet=v=>'192.168.'+v.id+'.';
/* Definición: posiciones, enlaces, intención (cómo debe quedar), qué viene hecho y qué se rompe */
const Z3=id=>/^(lab3|lab3b|tsh3|pro2|pro3|lab3c|tsh3b)$/.test(id);const L2T=id=>/^(lab1c|tsh1b)$/.test(id);const PRO=id=>/^pro\d$/.test(id),CLK=id=>PRO(id)||id==='plab';
const TKN={tsh1:[1,1050],lab1b:[1,1043],lab2:[2,2001],lab2b:[2,2002],tsh2:[2,2050],lab3:[3,3001],lab3b:[3,3002],tsh3:[3,3050],plab:[0,1000],lab5:[5,5001],lab5b:[5,5002],tsh5:[5,5050],lab5c:[5,5003],lab4:[4,4001],lab4b:[4,4002],tsh4:[4,4050],tsh4b:[4,4060],lab4c:[4,4003],lab1c:[1,1060],tsh1b:[1,1070],lab3c:[3,3060],tsh3b:[3,3070],pro1:[2,9101],pro2:[3,9201],pro3:[3,9301],lab6:[6,6001],tsh6:[6,6050],lab6c:[6,6003],lab7:[7,7001],lab7b:[7,7002],tsh7:[7,7050],lab7c:[7,7003],lab8:[8,8001],lab8b:[8,8002],lab8c:[8,8003],tsh8:[8,8050],lab8d:[8,8004],lab9:[9,9001],lab9b:[9,9002],tsh9:[9,9050],lab9c:[9,9003],lab10:[10,10001],lab10b:[10,10002],tsh10:[10,10050],lab10c:[10,10003]};const BLIND={lab10c:1,lab9c:1,lab8d:1,lab7c:1,lab6c:1,lab5c:1,lab4c:1,plab:1,lab1b:1,lab2b:1,lab3b:1,pro1:1,pro2:1,pro3:1};
const OSNO=id=>/^(lab8|tsh8|lab9|tsh9|lab10|tsh10|sim(8|9|10)$)/.test(id);
const SIMB={sim1:'lab1b',sim2:'lab2',sim3:'lab3',sim4:'lab4c',sim5:'lab5c',sim6:'lab6c',sim7:'lab7c',sim8:'lab8d',sim9:'lab9c',sim10:'lab10c'};
function topoDef(id,seed,forceV){if(forceV&&OSNO(id))forceV=forceV.map(v=>OSL[v]?'cisco':v);if(typeof Z9==='function'&&Z9(id))return z9Def(id,seed,forceV);if(typeof Z8==='function'&&Z8(id))return z8Def(id,seed,forceV);if(Z7(id))return z7Def(id,seed,forceV);if(SIMB[id]){const d=topoDef(SIMB[id],seed,forceV);d.sim=id;d.blind=false;return d}const R=rng(seed),pick=a=>a[Math.floor(R()*a.length)],VS=OSNO(id)?['cisco','aruba','juniper']:['cisco','aruba','juniper','exos','voss'];
 const P=pick(VPAIRS),A={id:P[0],name:P[1]},B={id:P[2],name:P[3]},three=!/^(tsh1|lab1b|plab|lab5)$/.test(id);
 const sws=three?[{name:'CORE',x:300,y:70,lab:'top'},{name:'ACC1',x:160,y:192,lab:'left'},{name:'ACC2',x:440,y:192,lab:'right'}]:[{name:'SW1',x:170,y:78,lab:'top'},{name:'SW2',x:430,y:78,lab:'top'}];
 sws.forEach((s,i)=>s.vendor=forceV&&forceV[i]||pick(VS));
 const acc=three?['ACC1','ACC2']:['SW1','SW2'],pcs=[];
 acc.forEach((s,i)=>{const sx=sws.find(x=>x.name===s);[[A,'p1'],[B,'p2']].forEach(([v,slot],j)=>pcs.push({name:'PC-'+v.name.slice(0,3)+(i+1),sw:s,slot,vlan:v,ip:tnet(v)+(11+i),x:sx.x+(j?58:-58),y:sx.y+(three?118:138)}))});
 const links=three?[{a:'CORE',as:'u1',b:'ACC1',bs:'u1'},{a:'CORE',as:'u2',b:'ACC2',bs:'u1'}]:[{a:'SW1',as:'u1',b:'SW2',bs:'u1'}];
 if(/^(lab4|lab4b|lab4c|tsh4|tsh4b)$/.test(id))links.push({a:'ACC1',as:'u2',b:'ACC2',bs:'u2'});
 if(id==='lab5')links.push({a:'SW1',as:'u2',b:'SW2',bs:'u2'});
 if(/^(lab5b|lab5c|tsh5)$/.test(id)){links.length=0;links.push({a:'CORE',as:'u1',b:'ACC1',bs:'u1'},{a:'CORE',as:'u2',b:'ACC1',bs:'u2'},{a:'CORE',as:'u3',b:'ACC2',bs:'u1'},{a:'CORE',as:'u4',b:'ACC2',bs:'u2'})}
 const intent={};for(const s of sws)intent[s.name]={vlans:[A,B],access:{},trunk:{},svi:{}};
 for(const p of pcs)intent[p.sw].access[p.slot]=p.vlan;
 for(const l of links){intent[l.a].trunk[l.as]=[A,B];intent[l.b].trunk[l.bs]=[A,B]}
 const gwo=Z6(id)?'1':'2';if(three&&id!=='tsh0'&&!L2T(id)){intent.CORE.svi[A.id]=tnet(A)+gwo;intent.CORE.svi[B.id]=tnet(B)+gwo}
 const NAT={id:999,name:'NATIVA',user:true},C={id:150,name:'SERVIDORES'};
 if(Z3(id)){for(const s of sws){const I=intent[s.name];I.vlans=s.name==='CORE'?[A,B,C,NAT]:[A,B,NAT];I.native=NAT;I.deny=[C]}}
 const d={id,seed,gwo,route:Z6(id),A,B,C:Z3(id)?C:null,NAT:Z3(id)?NAT:null,zone:TKN[id][0],tk:TKN[id][1],blind:!!BLIND[id],three,sws,pcs,links,intent,pre:{},faults:[],brokenPC:null,goals:[]};
 const pa=pcs.filter(p=>p.vlan===A),pb=pcs.filter(p=>p.vlan===B);
 d.goals.push({from:pa[0].name,to:pa[1].ip,label:`${pa[0].name} → ${pa[1].name}`},{from:pb[0].name,to:pb[1].ip,label:`${pb[0].name} → ${pb[1].name}`});
 if(id==='lab1b'||id==='plab'){for(const s of sws)d.pre[s.name]={};return d}
 if(id==='lab3'||id==='lab3b'){for(const s of sws)d.pre[s.name]=s.name==='CORE'?{vl:true,svi:true}:{vl:true,acc:true};
  d.goals.push({from:pa[1].name,to:tnet(A)+'2',label:`${pa[1].name} → CORE (${tnet(A)}2)`},{from:pb[0].name,to:tnet(B)+'2',label:`${pb[0].name} → CORE (${tnet(B)}2)`});return d}
 const coreGoals=()=>d.goals.push({from:pa[1].name,to:tnet(A)+'2',label:`${pa[1].name} → CORE (${tnet(A)}2)`},{from:pb[0].name,to:tnet(B)+'2',label:`${pb[0].name} → CORE (${tnet(B)}2)`});
 if(id==='pro3'){for(const s of sws)d.pre[s.name]={};coreGoals();return d}
 if(/^(lab4|lab4b|lab4c|tsh4|tsh4b)$/.test(id)){const low=pick(['ACC1','ACC2']);d.bmac={CORE:0x33,ACC1:low==='ACC1'?0x11:0x22,ACC2:low==='ACC2'?0x11:0x22};coreGoals();
  for(const s of sws)d.pre[s.name]={l2:true,svi:true,stp:/^(lab4b|tsh4|tsh4b)$/.test(id)?'good':'def'};
  d.stpGoal=id==='lab4'?{root:1,backup:1}:id==='lab4b'?{edge:1,rg:1}:id==='lab4c'?{root:1,backup:1,edge:1,rg:1}:null;if(d.stpGoal&&d.stpGoal.rg&&sws.find(x=>x.name==='CORE').vendor==='voss')d.stpGoal.rg=0;
  if(id==='tsh4'||id==='tsh4b'){const coreC=sws.find(x=>x.name==='CORE').vendor==='cisco';
   for(let tries=0;tries<80;tries++){const base=id==='tsh4b'?['bgup','rootacc']:[],pool=(id==='tsh4b'?['trunkprune','portdown']:['rootacc','backupbad','trunkprune','portdown'].concat(coreC?['vprio']:[])).map(x=>[R(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),used=new Set(),ch=[];
    for(const k of base.concat(pool)){if(ch.length>=3)break;const f=mkFault(k,d,R);if(!f||used.has(f.tgt))continue;used.add(f.tgt);ch.push(f)}
    if(ch.length===3&&ch.filter(f=>/^(rootacc|backupbad|vprio|bgup)$/.test(f.k)).length>=2){d.faults=ch;break}}}
  return d}
 if(/^(lab5|lab5b|lab5c|tsh5)$/.test(id)){d.bmac=three?{CORE:0x33,ACC1:0x22,ACC2:0x11}:{SW1:0x11,SW2:0x22};if(three)coreGoals();
  for(const s of sws)d.pre[s.name]={l2:true,svi:three,stp:'good',lag:id==='tsh5'};
  d.lagGoal=three?[{sw:'CORE',slots:['u1','u2'],id:1,to:'ACC1'},{sw:'CORE',slots:['u3','u4'],id:2,to:'ACC2'},{sw:'ACC1',slots:['u1','u2'],id:1,to:'CORE'},{sw:'ACC2',slots:['u1','u2'],id:1,to:'CORE'}]:[{sw:'SW1',slots:['u1','u2'],id:1,to:'SW2'},{sw:'SW2',slots:['u1','u2'],id:1,to:'SW1'}];
  if(id==='tsh5'){const hasJ=d.lagGoal.filter(g=>sws.find(x=>x.name===g.sw).vendor==='juniper');
   for(let tries=0;tries<80;tries++){const pool=['lagpassive','lagstatic','lagmember','lagshut','lagvlan'].concat(hasJ.length?['aecount','aecount']:[]).map(x=>[R(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),used=new Set(),ch=[];
    for(const k of pool){if(ch.length>=3)break;const f=mkFault(k,d,R);if(!f||used.has(f.tgt)||(f.k==='lagpassive'&&used.has(f.tgt2))||ch.some(c=>c.k==='lagpassive'&&c.tgt2===f.tgt))continue;used.add(f.tgt);if(f.tgt2)used.add(f.tgt2);ch.push(f)}if(ch.length===3){d.faults=ch;break}}}
  return d}
 if(Z6(id)){const xg=(p,q)=>({from:p.name,to:q.ip,label:`${p.name} (VLAN ${p.vlan.id}) → ${q.name} (VLAN ${q.vlan.id})`});
  d.goals.length=0;d.goals.push({from:pa[0].name,to:tnet(A)+'1',label:`${pa[0].name} → su gateway (${tnet(A)}1)`},xg(pa[0],pb[1]),xg(pb[0],pa[1]));
  if(id==='lab6'){for(const s of sws)d.pre[s.name]={l2:true};return d}
  if(id==='lab6c'){for(const s of sws)d.pre[s.name]={l2:true};d.badGw=pick(pcs.filter(p=>p.sw==='ACC2')).name;return d}
  for(const s of sws)d.pre[s.name]={l2:true,svi:true,rt:true};const cis=/^(cisco|exos)$/.test(sws.find(x=>x.name==='CORE').vendor),L3K=/^(norouting|pcgw|svishut|sviwrong|corevlan)$/;
  for(let tries=0;tries<80;tries++){const pool=['pcgw','svishut','sviwrong','corevlan','trunkprune','accwrong'].concat(cis?['norouting','norouting']:[]).map(x=>[R(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),used=new Set(),ch=[];
   for(const k of pool){if(ch.length>=3)break;const f=mkFault(k,d,R);if(!f||used.has(f.tgt)||(f.v&&used.has('V'+f.v.id+':'+f.k.slice(0,3))))continue;if(/^(svishut|sviwrong|corevlan)$/.test(f.k)&&ch.some(c=>/^(svishut|sviwrong|corevlan)$/.test(c.k)&&c.v===f.v))continue;used.add(f.tgt);ch.push(f)}
   if(ch.length===3&&ch.filter(f=>L3K.test(f.k)).length>=2){d.faults=ch;break}}
  return d}
 if(id==='lab1c'){for(const s of sws)d.pre[s.name]={};return d}
 if(id==='tsh1b'){for(const s of sws)d.pre[s.name]={l2:true};
  for(let tries=0;tries<60;tries++){const ks=['vlanmiss','accwrong','trunkprune','portdown','uplinkaccess'].map(x=>[R(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),used=new Set(),ch=[];
   for(const k of ks.concat(ks)){if(ch.length>=4)break;const f=mkFault(k,d,R);if(!f||used.has(f.tgt))continue;used.add(f.tgt);ch.push(f)}if(ch.length===4){d.faults=ch;break}}
  return d}
 if(id==='lab3c'){for(const s of sws)d.pre[s.name]={l2:true,svi:true};coreGoals();const F=[];
  for(const s of sws)F.push({k:'vlanmiss',sk:'vlan',tgt:s.name+':vlan999',sw:s.name,v:NAT,lbl:s.name,task:`Crear la VLAN 999 (NATIVA)`,fixed:`${s.name}: VLAN 999 NATIVA creada`,hint:tHint(s,'vlan',{v:NAT})});
  for(const l of links)for(const side of['a','b']){const sn=l[side],slot=l[side+'s'],s=sws.find(x=>x.name===sn),o=side==='a'?l.b:l.a;F.push({k:'nativemis',sk:'nat',tgt:sn+':'+slot+':nat',sw:sn,slot,v:{id:1,name:'default'},lbl:sn,task:`Trunk hacia ${o}: nativa 999 (hoy es la 1)`,fixed:`${sn}: trunk hacia ${o} con nativa 999`,hint:tHint(s,'native',{slot,v:NAT})})}
  const core=sws.find(x=>x.name==='CORE');for(const l of links){const slot=l.as,n=PN(core,slot);F.push({k:'trunkleak',sk:'up',tgt:'CORE:'+slot+':leak',sw:'CORE',slot,v:C,lbl:'CORE',task:`Trunk hacia ${l.b}: quitar la VLAN ${C.id} (${C.name})`,fixed:`CORE: la VLAN ${C.id} ya no baja a ${l.b}`,hint:core.vendor==='cisco'?`configure terminal\ninterface ${PSh(core,slot)}\n switchport trunk allowed vlan ${A.id},${B.id}`:core.vendor==='aruba'?`configure terminal\ninterface ${n}\n no vlan trunk allowed ${C.id}`:`configure\ndelete interfaces ${n} unit 0 family ethernet-switching vlan members ${C.name}\ncommit`})}
  d.faults=F.filter(f=>f.k==='trunkleak').concat(F.filter(f=>f.k!=='trunkleak'));return d}
 if(id==='tsh3b'){for(const s of sws)d.pre[s.name]={l2:true,svi:true};coreGoals();
  for(let tries=0;tries<80;tries++){const ks=['nativemis'].concat(['trunkleak','trunkprune','uplinkaccess','vlanmiss','portdown','svishut','pcip'].map(x=>[R(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])),used=new Set(),ch=[];
   for(const k of ks){if(ch.length>=4)break;const f=mkFault(k,d,R);if(!f||used.has(f.tgt))continue;used.add(f.tgt);ch.push(f)}if(ch.length===4&&ch[0].k==='nativemis'){d.faults=ch;break}}
  return d}
 if(id==='pro1'||id==='pro2'){for(const s of sws)d.pre[s.name]={l2:true,svi:true};coreGoals();
  const L3F=/^(pcip|pcmask|sviwrong|svishut)$/;
  for(let tries=0;tries<80;tries++){const base=id==='pro2'?['nativemis','trunkleak']:[],pool=id==='pro2'?['trunkprune','uplinkaccess','vlanmiss','portdown','pcip','svishut','accwrong']:['vlanmiss','accwrong','trunkprune','portdown','pcip','pcmask','sviwrong','svishut','uplinkaccess'];
   const ks=base.concat(pool.map(x=>[R(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])),used=new Set(),ch=[];
   for(const k of ks){if(ch.length>=4)break;const f=mkFault(k,d,R);if(!f||used.has(f.tgt))continue;if(id==='pro2'&&ch.length<2&&f.k!==k)continue;used.add(f.tgt);ch.push(f)}
   if(ch.length===4&&(id==='pro2'||(ch.some(f=>L3F.test(f.k))&&ch.some(f=>!L3F.test(f.k))))&&(id!=='pro2'||(ch[0].k==='nativemis'&&ch[1].k==='trunkleak'))){d.faults=ch;break}}
  return d}
 if(id==='tsh3'){for(const s of sws)d.pre[s.name]={l2:true,svi:true};
  d.goals.push({from:pa[1].name,to:tnet(A)+'2',label:`${pa[1].name} → CORE (${tnet(A)}2)`},{from:pb[0].name,to:tnet(B)+'2',label:`${pb[0].name} → CORE (${tnet(B)}2)`});
  for(let tries=0;tries<40;tries++){const used=new Set(),ch=[];for(const k of['nativemis','trunkleak',pick(['trunkprune','uplinkaccess','vlanmiss','portdown','pcip'])]){const f=mkFault(k,d,R);if(!f||used.has(f.tgt))break;used.add(f.tgt);ch.push(f)}if(ch.length===3){d.faults=ch;break}}
  return d}
 if(id==='lab2'||id==='lab2b'){const blank=pick(acc);d.blank=blank;for(const s of sws)d.pre[s.name]=s.name===blank?{}:{l2:true};
  const bp=pick(pcs);d.brokenPC=bp.name;d.goals.push({from:bp.name,to:tnet(bp.vlan)+'2',label:`${bp.name} → CORE (${tnet(bp.vlan)}2)`})}
 else{for(const s of sws)d.pre[s.name]={l2:true,svi:true};
  if(three){d.goals.push({from:pa[1].name,to:tnet(A)+'2',label:`${pa[1].name} → CORE (${tnet(A)}2)`},{from:pb[0].name,to:tnet(B)+'2',label:`${pb[0].name} → CORE (${tnet(B)}2)`})}
  const cat=['vlanmiss','accwrong','trunkprune','portdown'].concat(three?['pcip','pcmask','sviwrong','svishut']:[]);
  const chosen=[],used=new Set();const shuffled=cat.map(x=>[R(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  for(const k of shuffled){if(chosen.length>=3)break;const f=mkFault(k,d,R);if(!f||used.has(f.tgt))continue;used.add(f.tgt);chosen.push(f)}
  if(three&&!chosen.some(f=>/^(pcip|pcmask|sviwrong|svishut)$/.test(f.k))){const f=mkFault(pick(['pcip','sviwrong']),d,R);if(f&&!used.has(f.tgt)){chosen.pop();chosen.push(f)}}
  d.faults=chosen}
 return d}
function mkFault(k,d,R){const pick=a=>a[Math.floor(R()*a.length)],acc=d.three?['ACC1','ACC2']:['SW1','SW2'];
 if(k==='vlanmiss'){const s=pick(acc),v=pick([d.A,d.B]);return{k,tgt:s+':vlan'+v.id,sw:s,v,hint:`Revisa las VLAN que existen en ${s} (show vlan / show vlans).`,fixed:`${s}: la VLAN ${v.id} (${v.name}) faltaba`}}
 if(k==='accwrong'){const p=pick(d.pcs),o=p.vlan===d.A?d.B:d.A;return{k,tgt:p.sw+':'+p.slot,pc:p.name,sw:p.sw,slot:p.slot,v:p.vlan,o,hint:`Revisa en qué VLAN está el puerto de ${p.name} en ${p.sw}.`,fixed:`${p.sw}: el puerto de ${p.name} estaba en la VLAN ${o.id}`}}
 if(k==='trunkprune'){const l=pick(d.links),side=pick(['a','b']),s=l[side],slot=l[side+'s'],v=pick([d.A,d.B]);return{k,tgt:s+':'+slot,sw:s,slot,v,hint:`Revisa qué VLAN deja pasar el trunk de ${s} (show interfaces trunk / show vlan / show vlans).`,fixed:`${s}: el trunk no dejaba pasar la VLAN ${v.id}`}}
 if(k==='portdown'){const p=pick(d.pcs);return{k,tgt:p.sw+':'+p.slot,pc:p.name,sw:p.sw,slot:p.slot,hint:`Revisa el estado del puerto de ${p.name} en ${p.sw} (show interfaces status / show interface brief / show interfaces terse).`,fixed:`${p.sw}: el puerto de ${p.name} estaba apagado`}}
 if(k==='pcip'){const p=pick(d.pcs);return{k,tgt:p.name,pc:p.name,bad:'192.168.'+((p.vlan.id+100)%250)+'.'+p.ip.split('.')[3],hint:`Revisa la IP de ${p.name} con ipconfig.`,fixed:`${p.name} tenía una IP de otra red`}}
 if(k==='pcmask'){const p=pick(d.pcs);return{k,tgt:p.name,pc:p.name,len:30,hint:`Revisa la máscara de ${p.name} con ipconfig.`,fixed:`${p.name} tenía la máscara 255.255.255.252`}}
 if(k==='sviwrong'){const v=pick([d.A,d.B]);return{k,tgt:'CORE:svi'+v.id,v,bad:'192.168.'+((v.id+100)%250)+'.'+(d.gwo||'2'),hint:'Revisa las IP de las interfaces vlan del CORE (show ip interface brief / show interfaces terse).',fixed:`CORE: la SVI de la VLAN ${v.id} tenía una IP de otra red`}}
 if(k==='norouting'){const x=d.sws.find(s=>s.name==='CORE').vendor==='exos';return{k,tgt:'CORE:rt',sw:'CORE',hint:`Las PCs llegan a su gateway pero no a la otra VLAN. Revisa la tabla de ruteo del CORE (${x?'show iproute y show vlan: busca la bandera f':'show ip route'}).`,fixed:x?'CORE: el ruteo IP estaba apagado (faltaba enable ipforwarding)':'CORE: el ruteo IP estaba apagado (faltaba ip routing)'}}
 if(k==='pcgw'){const p=pick(d.pcs);return{k,tgt:p.name,pc:p.name,bad:tnet(p.vlan)+'254',hint:`Revisa el gateway de ${p.name} con ipconfig y compáralo con la IP de la SVI de su VLAN.`,fixed:`${p.name} tenía el gateway ${tnet(p.vlan)}254, que no existe`}}
 if(k==='corevlan'){const v=pick([d.A,d.B]);return{k,tgt:'CORE:vlan'+v.id,sw:'CORE',v,hint:'Revisa qué VLAN existen en el CORE (show vlan / show vlans) y si sus SVI están arriba.',fixed:`CORE: no existía la VLAN ${v.id} (${v.name}), así que su SVI no podía subir`}}
 if(k==='nativemis'){const l=pick(d.links),side=pick(['a','b']),s=l[side],slot=l[side+'s'],v=pick([d.A,d.B]);return{k,tgt:s+':'+slot,sw:s,slot,v,hint:`Compara la VLAN nativa en los DOS extremos del trunk de ${s} (show interfaces trunk / show interface brief / show ethernet-switching interfaces).`,fixed:`${s}: la VLAN nativa del trunk era la ${v.id}, no la 999`}}
 if(k==='trunkleak'){const l=pick(d.links),slot=l.as;return{k,tgt:'CORE:'+slot,sw:'CORE',slot,v:d.C,hint:`Revisa qué VLAN deja pasar cada trunk del CORE. ¿Alguno lleva la VLAN ${d.C.id} (${d.C.name}) hacia acceso?`,fixed:`CORE: el trunk hacia ${l.b} dejaba pasar la VLAN ${d.C.id} (${d.C.name})`}}
 if(k==='uplinkaccess'){const l=pick(d.links),side=pick(['a','b']),s=l[side],slot=l[side+'s'],v=pick([d.A,d.B]);return{k,tgt:s+':'+slot,sw:s,slot,v,hint:`Revisa el modo del puerto de ${s} que va hacia el otro switch (show interfaces status / show interface brief / show ethernet-switching interfaces).`,fixed:`${s}: el puerto entre switches estaba en modo access, no trunk`}}
 if(k==='svishut'){const v=pick([d.A,d.B]);return{k,tgt:'CORE:svi'+v.id,v,hint:'Revisa que las interfaces vlan del CORE estén arriba (show ip interface brief / show interfaces terse).',fixed:`CORE: la SVI de la VLAN ${v.id} estaba ${''}apagada o sin ligar`}}
 if(/^(lagpassive|lagstatic|lagmember|lagshut|lagvlan|aecount)$/.test(k)){let G=d.lagGoal;if(k==='aecount')G=G.filter(g=>d.sws.find(x=>x.name===g.sw).vendor==='juniper');if(!G.length)return null;const g=pick(G),sv=d.sws.find(x=>x.name===g.sw).vendor,ln=lagName(sv,sv==='juniper'?g.id-1:g.id);
  const pg=d.lagGoal.find(x=>x.sw===g.to&&x.to===g.sw&&(d.three?(g.sw==='CORE'||x.sw==='CORE'):true)&&(g.sw==='CORE'?x.sw===g.to:x.id===(g.sw==='ACC1'?1:g.sw==='ACC2'?2:1)||x.sw!=='CORE'));
  const H={lagpassive:`Compara el modo LACP de los dos extremos del enlace ${g.sw}–${g.to} (show etherchannel summary / show lacp interfaces).`,lagstatic:`Revisa si los dos extremos del enlace ${g.sw}–${g.to} usan LACP o modo estático.`,lagmember:`Revisa qué puertos están dentro del LAG de ${g.sw} hacia ${g.to}.`,lagshut:`Revisa el estado de la interfaz ${ln} en ${g.sw}.`,lagvlan:`Revisa qué VLAN deja pasar el LAG de ${g.sw} hacia ${g.to}.`,aecount:`En ${g.sw} (Juniper) revisa si el chasis tiene permitido crear la interfaz ${ln} (chassis aggregated-devices).`}[k];
  const F={lagpassive:`${g.sw} y ${g.to}: los dos extremos estaban en LACP pasivo y nadie iniciaba`,lagstatic:`${g.sw}: el LAG hacia ${g.to} estaba en modo estático y el otro lado en LACP`,lagmember:`${g.sw}: un puerto hacia ${g.to} estaba fuera del LAG`,lagshut:`${g.sw}: la interfaz ${ln} estaba apagada`,lagvlan:`${g.sw}: el LAG hacia ${g.to} no dejaba pasar la VLAN ${d.B.id}`,aecount:`${g.sw}: faltaba chassis aggregated-devices ethernet device-count y ${ln} no existía`}[k];
  return{k,g,tgt:'lag:'+g.sw+':'+g.to,tgt2:k==='lagpassive'?'lag:'+g.to+':'+g.sw:null,sw:g.sw,hint:H,fixed:F}}
 if(k==='rootacc'){const s=pick(['ACC1','ACC2']);return{k,tgt:'stp:'+s,sw:s,hint:'Revisa quién es el root bridge (show spanning-tree / show spanning-tree bridge) y la prioridad de cada switch.',fixed:`${s}: tenía prioridad 0 y se robó el root`}}
 if(k==='backupbad')return{k,tgt:'stp:ACC1',sw:'ACC1',hint:'El root de respaldo debe ser ACC1. Compara la prioridad de ACC1 y ACC2.',fixed:'ACC1: tenía la prioridad más alta (61440) y ya no era el respaldo'};
 if(k==='vprio')return{k,tgt:'stp:CORE:vB',sw:'CORE',v:d.B,hint:`Cisco usa un árbol por VLAN. Revisa quién es el root de la VLAN ${d.B.id} (show spanning-tree vlan ${d.B.id}).`,fixed:`CORE: no tenía prioridad en la VLAN ${d.B.id} y no era su root`};
 if(k==='bgup'){const s=pick(['ACC1','ACC2']);return{k,tgt:s+':u1',sw:s,slot:'u1',hint:`Revisa el estado del uplink de ${s} hacia el CORE (show interfaces status / show interface brief / show interfaces terse) y su configuración de Spanning Tree.`,fixed:`${s}: el uplink tenía BPDU guard de puerto de usuario y quedó apagado`}}
 return null}
/* API de configuración por vendor (para dejar cosas hechas y para romperlas) */
const CF={
 vlan(sw,v,on){if(sw.vendor==='juniper'){if(on)sw.act.vlans[v.name]=Object.assign(sw.act.vlans[v.name]||{},{id:v.id});else delete sw.act.vlans[v.name]}else{if(on)sw.vlans[v.id]=v.name;else delete sw.vlans[v.id]}},
 access(sw,slot,v){const n=PN(sw,slot);if(sw.vendor==='juniper'){const c=sw.act.ifs[n]=sw.act.ifs[n]||{};Object.assign(c,{es:true,mode:'access',members:[v.name]})}else Object.assign(sw.ifs[n],{mode:'access',access:v.id,up:true})},
 trunk(sw,slot,vs,nat){const n=PN(sw,slot),nv=nat?nat.id:1;if(sw.vendor==='juniper'){const c=sw.act.ifs[n]=sw.act.ifs[n]||{};Object.assign(c,{es:true,mode:'trunk',members:vs.map(v=>v.name).concat(nat&&!vs.some(v=>v.id===nat.id)?[nat.name]:[])});if(nat)c.native=nv;else delete c.native}else Object.assign(sw.ifs[n],{mode:'trunk',allowed:[...new Set(vs.map(v=>v.id).concat(nat?[nv]:[]))].sort((a,b)=>a-b),native:nv,up:true})},
 native(sw,slot,id){const n=PN(sw,slot);if(sw.vendor==='juniper'){const c=sw.act.ifs[n]=sw.act.ifs[n]||{};c.native=id}else sw.ifs[n].native=id},
 up(sw,slot,on){const n=PN(sw,slot);if(sw.vendor==='juniper'){const c=sw.act.ifs[n]=sw.act.ifs[n]||{};if(on)delete c.disable;else c.disable=true}else sw.ifs[n].up=on},
 svi(sw,v,ip,on){if(sw.vendor==='juniper'){sw.act.irb=sw.act.irb||{};sw.act.irb[v.id]={addr:ip+'/24'};const vl=sw.act.vlans[v.name];if(vl){if(on)vl.l3='irb.'+v.id;else delete vl.l3}}
  else sw.ifs['Vlan'+v.id]={svi:true,vid:v.id,ip,len:24,up:on,desc:'',mode:'svi',access:0,allowed:[],native:1}},
 sync(sw){if(sw.vendor==='juniper')sw.cand=clone(sw.act)}};
function buildT(def){const t={...def,sws:[],pcs:[],att:{},pinged:{}};
 for(const s of def.sws){const sw=mkSwitch(s.name,s.vendor);sw.tx=s.x;sw.ty=s.y;sw.lab=s.lab;t.sws.push(sw);t.att[s.name]={}}
 T=t;
 for(const l of def.links){const a=swByName(l.a),b=swByName(l.b);t.att[l.a][PN(a,l.as)]={sw:l.b,port:PN(b,l.bs)};t.att[l.b][PN(b,l.bs)]={sw:l.a,port:PN(a,l.as)}}
 for(const p of def.pcs){const sw=swByName(p.sw),pc=mkPC(p.name,p.ip,'');pc.len=24;pc.gw=tnet(p.vlan)+'1';pc.vlan=p.vlan;pc.want=p.ip;pc.sw=p.sw;pc.slot=p.slot;pc.tx=p.x;pc.ty=p.y;t.pcs.push(pc);t.att[p.sw][PN(sw,p.slot)]={pc:p.name}}
 if(def.bmac)for(const sw of t.sws)sw.bmac=def.bmac[sw.name];
 for(const sw of t.sws){const I=def.intent[sw.name],pre=def.pre[sw.name]||{};
  if(pre.stp){if(sw.vendor==='aruba')(sw.stp=sw.stp||{}).on=true;if(sw.os){sw.stp.mode=sw.os==='exos'?'dot1w':'rstp';if(sw.os==='exos')sw.stp.bind=I.vlans.map(v=>v.id)}if(pre.stp==='good'){const vs=[def.A.id,def.B.id];if(sw.name==='CORE')stpSetPrio(sw,vs,4096);if(sw.name==='ACC1')stpSetPrio(sw,vs,8192)}}
  if(pre.l2){I.vlans.forEach(v=>CF.vlan(sw,v,true));for(const[s,v]of Object.entries(I.access))CF.access(sw,s,v);for(const[s,vs]of Object.entries(I.trunk))CF.trunk(sw,s,vs,I.native)}
  else{if(pre.vl)I.vlans.filter(v=>!v.user).forEach(v=>CF.vlan(sw,v,true));if(pre.acc)for(const[s,v]of Object.entries(I.access))CF.access(sw,s,v)}
  if(pre.svi)for(const[vid,ip]of Object.entries(I.svi))CF.svi(sw,vid==def.A.id?def.A:def.B,ip,true);
  if(pre.rt&&NEEDRT(sw)&&Object.keys(I.svi).length)sw.iprouting=true;
  if(pre.lag&&def.lagGoal)for(const g of def.lagGoal.filter(g=>g.sw===sw.name))cfLag(sw,g.id,g.slots,'active',I.vlans.filter(v=>!v.user&&v!==def.C).slice(0,2));
  CF.sync(sw)}
 if(def.z7){z7Build(t);return t}
 if(def.z8){z8Build(t);return t}
 if(def.z9){z9Build(t);return t}
 if(def.badGw){const p=pcByName(def.badGw);p.gw=tnet(p.vlan)+'254'}
 if(def.brokenPC){const p=pcByName(def.brokenPC);p.ip='192.168.'+((p.vlan.id+100)%250)+'.'+p.want.split('.')[3];p.gw='192.168.'+((p.vlan.id+100)%250)+'.1'}
 for(const f of def.faults){const sw=f.sw&&swByName(f.sw),pc=f.pc&&pcByName(f.pc);
  if(f.k==='vlanmiss'){CF.vlan(sw,f.v,false)}
  else if(f.k==='accwrong'){CF.access(sw,f.slot,f.o)}
  else if(f.k==='trunkprune'){const I=def.intent[f.sw].trunk[f.slot];CF.trunk(sw,f.slot,I.filter(v=>v!==f.v))}
  else if(f.k==='portdown'){CF.up(sw,f.slot,false)}
  else if(f.k==='nativemis'){if(f.v.id===1&&sw.vendor==='juniper'){const c=sw.act.ifs[PN(sw,f.slot)];if(c)delete c.native}else CF.native(sw,f.slot,f.v.id)}
  else if(f.k==='trunkleak'){const I=def.intent.CORE;CF.trunk(sw,f.slot,I.trunk[f.slot].concat([def.C]),I.native)}
  else if(f.k==='uplinkaccess'){CF.access(sw,f.slot,f.v)}
  else if(f.k==='pcip'){pc.ip=f.bad}
  else if(f.k==='pcmask'){pc.len=f.len}
  else if(f.k==='sviwrong'){CF.svi(swByName('CORE'),f.v,f.bad,true)}
  else if(f.k==='svishut'){CF.svi(swByName('CORE'),f.v,tnet(f.v)+(def.gwo||'2'),false)}
  else if(f.k==='norouting'){swByName('CORE').iprouting=false}
  else if(f.k==='pcgw'){pc.gw=f.bad}
  else if(f.k==='corevlan'){CF.vlan(swByName('CORE'),f.v,false)}
 else if(/^lag/.test(f.k)||f.k==='aecount'){const g=f.g,v=sw.vendor,ln=lagName(v,v==='juniper'?g.id-1:g.id),setMode=(S,G,m)=>{if(S.vendor==='cisco'){for(const s2 of G.slots)S.ifs[PN(S,s2)].lagMode=m}else if(S.vendor==='aruba')S.ifs['lag'+G.id].lacp=m==='on'?null:m;else{const a2=S.act.ifs['ae'+(G.id-1)];if(m==='on')delete a2.lacp;else a2.lacp=m}CF.sync(S)};
   if(f.k==='lagpassive'){setMode(sw,g,'passive');const o=swByName(g.to),og=def.lagGoal.find(x=>x.sw===g.to&&g.slots.some(s2=>T.att[sw.name][PN(sw,s2)].sw===g.to&&x.slots.some(s3=>PN(o,s3)===T.att[sw.name][PN(sw,s2)].port)));if(og)setMode(o,og,'passive')}
   else if(f.k==='lagstatic')setMode(sw,g,'on');
   else if(f.k==='lagmember'){const n=PN(sw,g.slots[1]);if(v==='juniper'){delete sw.act.ifs[n].ad}else sw.ifs[n].lag=null}
   else if(f.k==='lagshut'){if(v==='juniper')sw.act.ifs[ln].disable=true;else sw.ifs[ln].up=false}
   else if(f.k==='lagvlan'){if(v==='juniper'){const a2=sw.act.ifs[ln];a2.members=a2.members.filter(m=>m!==def.B.name)}else{const i=sw.ifs[ln];i.allowed=i.allowed.filter(x=>x!==def.B.id)}}
   else if(f.k==='aecount'){if(g.id-1<=0)delete sw.act.aecount;else sw.act.aecount=g.id-1}}
  else if(f.k==='rootacc'){stpSetPrio(sw,[def.A.id,def.B.id],0)}
  else if(f.k==='backupbad'){stpSetPrio(sw,[def.A.id,def.B.id],61440)}
  else if(f.k==='vprio'){stpSetPrio(sw,[f.v.id],null)}
  else if(f.k==='bgup'){const n=PN(sw,f.slot);stpSetPort(sw,n,'edge',true);stpSetPort(sw,n,'bg',true)}
  if(sw)CF.sync(sw)}
 if(def.id==='plab'){for(const sw of t.sws)tut(sw,'Switch en blanco. Es tu lab de ubicación: sin pistas, solo el objetivo y los pings.')}
 else if(def.id==='lab3c'){for(const sw of t.sws)tut(sw,'Red en producción: funciona, pero no cumple las reglas de Seguridad. Cambia sin tumbar a nadie.')}
 else if(def.id==='lab1b'||def.id==='pro3'||def.id==='lab1c'){for(const sw of t.sws)tut(sw,'Switch en blanco. Solo tienes el objetivo y los pings.')}
 else if(def.id==='lab2'||def.id==='lab2b'){const core=swByName('CORE');tut(core,`Este switch ya tiene la capa 2 lista (VLAN ${def.A.id} y ${def.B.id}, trunks). Te falta su IP en cada VLAN.`);const ok=t.sws.find(s=>s.name!==def.blank&&s.name!=='CORE');if(ok)tut(ok,'Este switch ya está configurado. Úsalo de referencia con show running-config.');tut(swByName(def.blank),'Este switch está en blanco: aquí va tu configuración de capa 2.')}
 else if(def.id==='lab3'||def.id==='lab3b'){for(const sw of t.sws)tut(sw,sw.name==='CORE'?`Ya tiene las VLAN ${def.A.id}, ${def.B.id} y ${def.C.id} (${def.C.name}) y sus IP. Faltan los trunks.`:`Ya tiene las VLAN ${def.A.id} y ${def.B.id} y los puertos de las PCs. Falta el trunk hacia el CORE.`)}
 else for(const sw of t.sws)tut(sw,'Este switch ya estaba configurado… pero algo se movió. Investiga con comandos show.');
 return t}
function tLinkUp(sw,n){if(/^(Port-channel|lag|ae)\d+$/.test(n))return ports(sw.vendor).some(m=>{const L=typeof lagOfPort==='function'&&lagOfPort(sw,m);return L&&L.name===n&&tLinkUp(sw,m)});const e=eff(sw).ifs[n];if(!e||!e.up)return false;if(typeof stpErr==='function'&&stpErr(sw,n))return false;const a=T.att[sw.name][n];if(!a)return false;if(a.pc)return true;const o=swByName(a.sw);return !!(eff(o).ifs[a.port]&&eff(o).ifs[a.port].up)}
/* Cómo sale la VLAN V por el puerto n: 'T' con tag 802.1Q, 'U' sin tag (access o nativa del trunk), null si no sale.
   Un enlace lleva la VLAN solo si los dos lados la mandan igual: si un lado la manda sin tag (nativa) y el otro con tag, se rompe. */
const carry=(sw,n,V)=>{const e=eff(sw),i=e.ifs[n];if(!i||!e.vlans[V])return null;if(i.mode==='trunk'){const nat=i.native||1;if(nat===V)return allows(i,V)?'U':null;return allows(i,V)?'T':null}return(i.access===V)?'U':null};
function comps(V){const par={};const f=x=>par[x]===undefined||par[x]===x?(par[x]=x):(par[x]=f(par[x]));for(const s of T.sws)par[s.name]=s.name;
 for(const s of T.sws)for(const[n,a]of Object.entries(T.att[s.name])){if(!a.sw||!tLinkUp(s,n))continue;const o=swByName(a.sw),c1=carry(s,n,V),c2=carry(o,a.port,V);if(c1&&c1===c2&&!(typeof stpBlocked==='function'&&(stpBlocked(s,n,V)||stpBlocked(o,a.port,V))))par[f(s.name)]=f(o.name)}
 return f}
function tEndpoints(){const o=[],F={};const cf=V=>F[V]||(F[V]=comps(V));
 for(const p of T.pcs){const sw=swByName(p.sw),n=PN(sw,p.slot),e=eff(sw).ifs[n];let V=null;if(tLinkUp(sw,n)&&e.mode!=='trunk'&&eff(sw).vlans[e.access])V=e.access;o.push({dev:p,ip:p.ip,len:p.len,V,comp:V?cf(V)(sw.name):null})}
 for(const sw of T.sws)for(const x of svis(sw))if(x.up)o.push({dev:sw,ip:x.ip,len:x.len,V:x.vid,comp:cf(x.vid)(sw.name)});return o}
const routesOn=sw=>NEEDRT(sw)?!!sw.iprouting:true;
/* Ruteo entre VLAN: la PC manda al gateway (una SVI en su VLAN); el switch de capa 3 sale por la SVI de la red destino; la respuesta regresa por el gateway del destino. */
function routeT(E,src,ip){const dev=src.dev;if(dev.type!=='pc')return{ok:false,why:'offnet'};if(!dev.gw||!sameNet(dev.ip,dev.gw,dev.len))return{ok:false,why:'offnet'};if(!src.V)return{ok:false,why:'nol2'};
 const gw=E.find(e=>e.ip===dev.gw&&e.dev.type==='sw'&&e.V===src.V&&e.comp===src.comp);if(!gw)return{ok:false,why:'nogw'};const R=gw.dev;if(!routesOn(R))return{ok:false,why:'norouting',R};
 const out=E.find(e=>e.dev===R&&sameNet(e.ip,ip,e.len));if(!out)return{ok:false,why:'noroute',R};if(out.ip===ip)return{ok:true,routed:true};
 const dst=E.find(e=>e.ip===ip&&e.dev!==R);if(!dst||dst.V!==out.V||dst.comp!==out.comp)return{ok:false,why:'nohost',R};
 if(dst.dev.type==='pc'&&!E.some(e=>e.dev===R&&e.ip===dst.dev.gw&&e.V===dst.V&&e.comp===dst.comp))return{ok:false,why:'noreturn',R,dst:dst.dev};
 if(!sameNet(dst.ip,out.ip,dst.len))return{ok:false,why:'noreturn',R,dst:dst.dev};return{ok:true,routed:true}}
function reachT(dev,ip){if(T.z9)return z9Reach(dev,ip);if(T.z8)return z8Reach(dev,ip);if(T.z7)return z7Reach(dev,ip);const E=tEndpoints(),mine=E.filter(e=>e.dev===dev);if(!mine.length)return{ok:false,why:'nosrc'};if(mine.some(e=>e.ip===ip))return{ok:true};
 const src=mine.find(e=>sameNet(e.ip,ip,e.len));if(!src)return dev.type==='pc'&&mine[0]?routeT(E,mine[0],ip):{ok:false,why:'offnet'};if(!src.V)return{ok:false,why:'nol2'};
 const dst=E.find(e=>e.ip===ip&&e.dev!==dev);if(!dst)return{ok:false,why:'nohost'};if(dst.V!==src.V||dst.comp!==src.comp)return{ok:false,why:'nol2'};
 if(!sameNet(dst.ip,src.ip,dst.len))return{ok:false,why:'noreply'};return{ok:true}}
/* Objetivos y pistas */
const vlist=vs=>vs.map(v=>v.id).join(',');
function tHint(sw,k,a){if(sw.os)return osHint(sw,k,a);if(OSL[sw.vendor])return osHint({name:sw.name,vendor:'aruba',os:sw.vendor},k,a);const V=a.v,c=sw.vendor;
 if(k==='vlan')return c==='juniper'?`configure\nset vlans ${V.name} vlan-id ${V.id}\ncommit`:`configure terminal\nvlan ${V.id}\n name ${V.name}`;
 if(k==='access'){const n=PN(sw,a.slot);return c==='cisco'?`configure terminal\ninterface ${PSh(sw,a.slot)}\n switchport mode access\n switchport access vlan ${V.id}`:c==='aruba'?`configure terminal\ninterface ${n}\n no shutdown\n vlan access ${V.id}`:`configure\ndelete interfaces ${n} unit 0 family ethernet-switching vlan members\nset interfaces ${n} unit 0 family ethernet-switching interface-mode access\nset interfaces ${n} unit 0 family ethernet-switching vlan members ${V.name}\ncommit`}
 if(k==='trunk'){const n=PN(sw,a.slot);return c==='cisco'?`configure terminal\ninterface ${PSh(sw,a.slot)}\n switchport mode trunk\n switchport trunk allowed vlan ${vlist(a.vs)}`:c==='aruba'?`configure terminal\ninterface ${n}\n no shutdown\n vlan trunk allowed ${vlist(a.vs)}`:`configure\nset interfaces ${n} unit 0 family ethernet-switching interface-mode trunk\n${a.vs.map(v=>`set interfaces ${n} unit 0 family ethernet-switching vlan members ${v.name}`).join('\n')}\ncommit`}
 if(k==='native'){const n=PN(sw,a.slot);return c==='cisco'?`configure terminal\ninterface ${PSh(sw,a.slot)}\n switchport trunk native vlan ${V.id}`:c==='aruba'?`configure terminal\ninterface ${n}\n vlan trunk native ${V.id}\n vlan trunk allowed ${V.id}`:`configure\nset interfaces ${n} native-vlan-id ${V.id}\nset interfaces ${n} unit 0 family ethernet-switching vlan members ${V.name||V.id}\ncommit`}
 if(k==='stproot'||k==='stpbackup'||k==='stpdef'){const p=k==='stproot'?4096:k==='stpbackup'?8192:null,vs=(a.vs||[]).map(v=>v.id).join(',');return p===null?(c==='cisco'?`configure terminal\nno spanning-tree vlan ${vs} priority`:c==='aruba'?`configure terminal\nno spanning-tree priority`:`configure\ndelete protocols rstp bridge-priority\ncommit`):(c==='cisco'?`configure terminal\nspanning-tree vlan ${vs} priority ${p}`:c==='aruba'?`configure terminal\nspanning-tree priority ${p/4096}`:`configure\nset protocols rstp bridge-priority ${p/1024}k\ncommit`)}
 if(k==='edge'){const n=PN(sw,a.slot);return c==='cisco'?`configure terminal\ninterface ${PSh(sw,a.slot)}\n spanning-tree portfast\n spanning-tree bpduguard enable`:c==='aruba'?`configure terminal\ninterface ${n}\n spanning-tree port-type admin-edge\n spanning-tree bpdu-guard`:`configure\nset protocols rstp interface ${n} edge\nset protocols rstp bpdu-block-on-edge\ncommit`}
 if(k==='edgeoff'){const n=PN(sw,a.slot);return c==='cisco'?`configure terminal\ninterface ${PSh(sw,a.slot)}\n no spanning-tree bpduguard enable\n no spanning-tree portfast\n shutdown\n no shutdown`:c==='aruba'?`configure terminal\ninterface ${n}\n no spanning-tree bpdu-guard\n no spanning-tree port-type`:`configure\ndelete protocols rstp interface ${n} edge\ncommit`}
 if(k==='rg'){const n=PN(sw,a.slot);return c==='cisco'?`configure terminal\ninterface ${PSh(sw,a.slot)}\n spanning-tree guard root`:c==='aruba'?`configure terminal\ninterface ${n}\n spanning-tree root-guard`:`configure\nset protocols rstp interface ${n} no-root-port\ncommit`}
 if(k==='svi')return c==='cisco'?`configure terminal\ninterface vlan ${V.id}\n ip address ${a.ip} 255.255.255.0\n no shutdown`:c==='aruba'?`configure terminal\ninterface vlan ${V.id}\n ip address ${a.ip}/24\n no shutdown`:`configure\nset interfaces irb unit ${V.id} family inet address ${a.ip}/24\nset vlans ${V.name} l3-interface irb.${V.id}\ncommit`}
const pcHint=p=>`netsh interface ip set address "Ethernet0" static ${p.want} 255.255.255.0 ${tnet(p.vlan)}1`;
function tChecks(){if(T.z9)return z9Checks();if(T.z8)return z8Checks();if(T.z7)return z7Checks();const r=[];
 if(T.faults.length){T.faults.forEach((f,i)=>{const ok=faultFixed(f);r.push({who:{name:f.lbl||('Falla '+(i+1)),type:'x'},k:f.sk||'fault',t:ok?f.fixed+(f.task?'':' · corregida'):(f.task||'Escondida en algún lugar de la red'),ok,hint:f.hint})});return r}
 for(const sw of T.sws){const I=T.intent[sw.name],pre=T.pre[sw.name]||{},e=eff(sw);
  if(!pre.l2){for(const v of I.vlans){if(pre.vl&&!v.user)continue;r.push({who:sw,k:'vlan',t:v.user?`VLAN ${v.id} (${v.name}) creada: será la nativa de los trunks`:`VLAN ${v.id} creada con nombre ${v.name}`,ok:!!e.vlans[v.id]&&String(e.vlans[v.id]).toUpperCase()===v.name,hint:tHint(sw,'vlan',{v})})}
   if(!pre.acc)for(const[s,v]of Object.entries(I.access)){const p=T.pcs.find(x=>x.sw===sw.name&&x.slot===s),n=PN(sw,s),i=e.ifs[n];r.push({who:sw,k:'pc',t:`${PSt(sw,s)} hacia ${p.name}: acceso, VLAN ${v.id}, encendido`,ok:i.up&&i.mode==='access'&&i.access===v.id&&!!e.vlans[v.id],hint:tHint(sw,'access',{slot:s,v})})}
   for(const[s,vs]of Object.entries(I.trunk)){const n=PN(sw,s),i=e.ifs[n],o=T.att[sw.name][n].sw,dn=I.deny||[];r.push({who:sw,k:'up',t:dn.length?`${PSt(sw,s)} hacia ${o}: trunk solo con las VLAN ${vlist(vs)} (la ${dn.map(v=>v.id).join(',')} no pasa)`:`${PSt(sw,s)} hacia ${o}: trunk con las VLAN ${vlist(vs)}`,ok:i.up&&i.mode==='trunk'&&vs.every(v=>allows(i,v.id)&&!!e.vlans[v.id])&&!dn.some(v=>allows(i,v.id)),hint:tHint(sw,'trunk',{slot:s,vs})});
    if(I.native)r.push({who:sw,k:'nat',t:`${PSt(sw,s)} hacia ${o}: VLAN nativa ${I.native.id}`,ok:i.mode==='trunk'&&(i.native||1)===I.native.id,hint:tHint(sw,'native',{slot:s,v:I.native})})}}
  if(!pre.svi)for(const[vid,ip]of Object.entries(I.svi)){const v=+vid===T.A.id?T.A:T.B;r.push({who:sw,k:'svi',t:`Interfaz VLAN ${v.id} (SVI) con IP ${ip}/24, encendida`,ok:svis(sw).some(x=>x.vid===v.id&&x.up&&x.ip===ip&&x.len===24),hint:tHint(sw,'svi',{v,ip})})}}
 if(T.lagGoal&&!T.faults.length&&typeof lagGoalOk==='function')for(const g of T.lagGoal){const sw=swByName(g.sw),v=sw.vendor;r.push({who:sw,k:'lag',t:`${lagDisp(sw,g)||lagName(v,v==='juniper'?g.id-1:g.id)} con ${g.slots.map(x=>PSh(sw,x)).join(' y ')} hacia ${g.to}: LACP, los dos puertos dentro y trunk con ${T.A.id},${T.B.id}`,ok:lagGoalOk(g),hint:lagHint(sw,g)})}
 if(T.stpGoal&&typeof stpTree==='function'){const G=T.stpGoal,core=swByName('CORE'),a1=swByName('ACC1'),a2=swByName('ACC2'),VS=[T.A,T.B];
  if(G.root)for(const v of (core.vendor==='cisco'?VS:[T.A])){const t=stpTree(v.id);r.push({who:core,k:'stproot',t:`CORE es el root bridge${core.vendor==='cisco'?` de la VLAN ${v.id}`:''}`,ok:!!t&&t.root===core,hint:tHint(core,'stproot',{vs:VS})})}
  if(G.backup)r.push({who:a1,k:'stpbackup',t:'ACC1 es el root de respaldo (prioridad menor que ACC2 y mayor que el CORE)',ok:VS.every(v=>{const pa=stpOf(a1).prio(v.id),pb=stpOf(a2).prio(v.id),pc=stpOf(core).prio(v.id);return pa<pb&&pa>pc}),hint:tHint(a1,'stpbackup',{vs:VS})});
  if(G.edge)for(const p of T.pcs){const sw=swByName(p.sw),n=PN(sw,p.slot);r.push({who:sw,k:'edge',t:`${PSt(sw,p.slot)} hacia ${p.name}: puerto edge con BPDU guard`,ok:stpOf(sw).edge(n)&&stpOf(sw).bg(n),hint:tHint(sw,'edge',{slot:p.slot})})}
  if(G.rg)for(const s2 of['u1','u2']){const n=PN(core,s2),o=T.att.CORE[n].sw;r.push({who:core,k:'rg',t:`${PSt(core,s2)} hacia ${o}: root guard`,ok:stpOf(core).rg(n),hint:tHint(core,'rg',{slot:s2})})}}
 if(T.route){const c=swByName('CORE');if(NEEDRT(c))r.splice(r.findIndex(x=>x.who===c&&x.k==='svi')<0?r.length:r.findIndex(x=>x.who===c&&x.k==='svi'),0,{who:c,k:'rt',t:c.os?'Ruteo IP activado (enable ipforwarding): sin esto EXOS no rutea entre VLAN':'Ruteo IP activado (ip routing): sin esto el Catalyst no rutea entre VLAN',ok:!!c.iprouting,hint:c.os?'enable ipforwarding':'configure terminal\nip routing'})}
 for(const p of T.pcs)if(p.name===T.brokenPC||p.name===T.badGw)r.push({who:p,k:'pcip',t:`IP de ${p.name} en su VLAN: ${p.want}/24, gateway ${tnet(p.vlan)}1`,ok:p.ip===p.want&&p.len===24&&p.gw===tnet(p.vlan)+'1',hint:pcHint(p)});
 return r}
const def0=()=>T;
function faultFixed(f){const sw=f.sw&&swByName(f.sw),pc=f.pc&&pcByName(f.pc),e=sw&&eff(sw);
 if(f.k==='vlanmiss')return!!e.vlans[f.v.id];
 if(f.k==='accwrong'){const i=e.ifs[PN(sw,f.slot)];return i.mode==='access'&&i.access===f.v.id}
 if(f.k==='trunkprune'){const i=e.ifs[PN(sw,f.slot)];return i.mode==='trunk'&&allows(i,f.v.id)}
 if(f.k==='portdown')return!!e.ifs[PN(sw,f.slot)].up;
 if(f.k==='nativemis'){const i=e.ifs[PN(sw,f.slot)];return i.mode==='trunk'&&(i.native||1)===999}
 if(f.k==='trunkleak'){const i=e.ifs[PN(sw,f.slot)];return!allows(i,f.v.id)}
 if(f.k==='uplinkaccess'){const i=e.ifs[PN(sw,f.slot)],I=T.intent[f.sw];return i.mode==='trunk'&&I.trunk[f.slot].every(v=>allows(i,v.id))&&(!I.native||(i.native||1)===I.native.id)}
 if(f.k==='pcip')return pc.ip===pc.want;
 if(f.k==='pcmask')return pc.len===24;
 if(/^lag/.test(f.k)||f.k==='aecount')return lagGoalOk(f.g);
 if(f.k==='rootacc'||f.k==='vprio')return[def0().A,def0().B].every(v=>{const t=stpTree(v.id);return t&&t.root.name==='CORE'});
 if(f.k==='backupbad')return[def0().A,def0().B].every(v=>{const a=swByName('ACC1'),b=swByName('ACC2');return stpOf(a).prio(v.id)<stpOf(b).prio(v.id)});
 if(f.k==='bgup')return!stpErr(sw,PN(sw,f.slot));
 if(f.k==='sviwrong'||f.k==='svishut'||f.k==='corevlan')return svis(swByName('CORE')).some(x=>x.vid===f.v.id&&x.up&&x.ip===tnet(f.v)+(T.gwo||'2')&&x.len===24);
 if(f.k==='norouting')return!!swByName('CORE').iprouting;
 if(f.k==='pcgw')return pc.gw===tnet(pc.vlan)+'1';
 return true}
const tGoalsDone=()=>T.goals.every((g,i)=>T.pinged[i]);
const tAllOk=()=>tChecks().every(c=>c.ok)&&tGoalsDone();
function tSolutions(){if(T.z9)return z9Solutions();if(T.z8)return z8Solutions();if(T.z7)return z7Solutions();const o=[];for(const sw of T.sws){const I=T.intent[sw.name],pre=T.pre[sw.name]||{},L=[];
  if(T.faults.length){for(const f of T.faults.filter(f=>f.sw===sw.name||(f.v&&/svi|corevlan/.test(f.k)&&sw.name==='CORE')||(f.k==='norouting'&&sw.name==='CORE')).sort((x,y)=>(/^(vlanmiss|corevlan)$/.test(x.k)?0:1)-(/^(vlanmiss|corevlan)$/.test(y.k)?0:1))){if(f.k==='vlanmiss')L.push(tHint(sw,'vlan',{v:f.v}));if(f.k==='accwrong')L.push(tHint(sw,'access',{slot:f.slot,v:f.v}));if(f.k==='trunkprune')L.push(tHint(sw,'trunk',{slot:f.slot,vs:I.trunk[f.slot]}));if(f.k==='nativemis')L.push(tHint(sw,'native',{slot:f.slot,v:T.NAT}));if(f.k==='rootacc')L.push(tHint(sw,sw.name==='ACC1'?'stpbackup':'stpdef',{vs:[T.A,T.B]}));if(f.k==='backupbad')L.push(tHint(sw,'stpbackup',{vs:[T.A,T.B]}));if(f.k==='vprio')L.push(tHint(sw,'stproot',{vs:[T.B]}));if(f.k==='bgup')L.push(tHint(sw,'edgeoff',{slot:f.slot}));if(/^lag/.test(f.k)||f.k==='aecount')L.push(lagHint(sw,f.g));if(f.k==='lagshut'&&sw.vendor==='juniper')L.push(`configure\ndelete interfaces ae${f.g.id-1} disable\ncommit`);if(f.k==='uplinkaccess'){L.push(tHint(sw,'trunk',{slot:f.slot,vs:I.trunk[f.slot]}));if(I.native)L.push(tHint(sw,'native',{slot:f.slot,v:I.native}))}if(f.k==='trunkleak')L.push(sw.os?osHint(sw,'leak',{slot:f.slot,v:f.v}):sw.vendor==='cisco'?`configure terminal\ninterface ${PSh(sw,f.slot)}\n switchport trunk allowed vlan ${vlist(I.trunk[f.slot])}`:sw.vendor==='aruba'?`configure terminal\ninterface ${PN(sw,f.slot)}\n no vlan trunk allowed ${f.v.id}`:`configure\ndelete interfaces ${PN(sw,f.slot)} unit 0 family ethernet-switching vlan members ${f.v.name}\ncommit`);if(f.k==='portdown')L.push(sw.os?osHint(sw,'up',{slot:f.slot}):sw.vendor==='cisco'?`configure terminal\ninterface ${PSh(sw,f.slot)}\n no shutdown`:sw.vendor==='aruba'?`configure terminal\ninterface ${PN(sw,f.slot)}\n no shutdown`:`configure\ndelete interfaces ${PN(sw,f.slot)} disable\ncommit`);if(f.k==='corevlan'){L.push(tHint(sw,'vlan',{v:f.v}));if(sw.vendor==='juniper')L.push(`configure\nset vlans ${f.v.name} l3-interface irb.${f.v.id}\ncommit`)}if(f.k==='norouting')L.push(sw.os?osHint(sw,'rt',{}):'configure terminal\nip routing');if(/svi/.test(f.k))L.push(tHint(sw,'svi',{v:f.v,ip:tnet(f.v)+(T.gwo||'2')}))}}
  else{if(!pre.l2){I.vlans.filter(v=>!pre.vl||v.user).forEach(v=>L.push(tHint(sw,'vlan',{v})));if(!pre.acc)for(const[s,v]of Object.entries(I.access))L.push(tHint(sw,'access',{slot:s,v}));for(const[s,vs]of Object.entries(I.trunk)){L.push(tHint(sw,'trunk',{slot:s,vs}));if(I.native)L.push(tHint(sw,'native',{slot:s,v:I.native}))}}if(T.route&&sw.name==='CORE'&&NEEDRT(sw)&&!pre.rt)L.push(sw.os?osHint(sw,'rt',{}):'configure terminal\nip routing');if(!pre.svi)for(const[vid,ip]of Object.entries(I.svi))L.push(tHint(sw,'svi',{v:+vid===T.A.id?T.A:T.B,ip}));if(T.lagGoal)for(const g of T.lagGoal.filter(g=>g.sw===sw.name))L.push(lagHint(sw,g));const G=T.stpGoal;if(G){if(G.root&&sw.name==='CORE')L.push(tHint(sw,'stproot',{vs:[T.A,T.B]}));if(G.backup&&sw.name==='ACC1')L.push(tHint(sw,'stpbackup',{vs:[T.A,T.B]}));if(G.edge)for(const p of T.pcs.filter(p=>p.sw===sw.name))L.push(tHint(sw,'edge',{slot:p.slot}));if(G.rg&&sw.name==='CORE')for(const s2 of['u1','u2'])L.push(tHint(sw,'rg',{slot:s2}))}}
  if(L.length&&sw.os)o.push({t:sw.name+' · '+VLAB(sw),s:osWrap(sw,L)});else if(L.length)o.push({t:sw.name+' · '+VLAB(sw),s:(sw.vendor==='cisco'?'enable\n':'')+L.map(x=>x.replace(/^configure terminal\n|^configure\n/,'').replace(/\ncommit$/,'')).join('\n').replace(/^/,sw.vendor==='juniper'?'configure\n':'configure terminal\n')+(sw.vendor==='juniper'?'\ncommit':'\nend\nwrite memory')})}
 for(const p of T.pcs)if(p.name===T.brokenPC||p.name===T.badGw||T.faults.some(f=>f.pc===p.name&&/pc/.test(f.k)))o.push({t:p.name,s:pcHint(p)});return o}
function tPing(p,arg){const r=reachT(p,arg),gi=T.goals.findIndex(g=>g.from===p.name&&g.to===arg),gwOk=p.gw&&sameNet(p.ip,p.gw,p.len);
 push(p,['','Pinging '+arg+' with 32 bytes of data:']);busy=true;render();let i=0;
 const tick=()=>{if(i<4){push(p,r.ok?{t:`Reply from ${arg}: bytes=32 time=${i?1:2}ms TTL=${r.routed?(T.pcs.some(x=>x.ip===arg)?128-(r.hops||1):256-(r.hops||1)):/\.[12]$/.test(arg)?255:128}`,c:'okl'}:{t:r.why==='offnet'&&!gwOk?'PING: transmit failed. General failure.':'Request timed out.',c:'err'});i++;render();setTimeout(tick,r.ok?330:600)}
  else{push(p,['','Ping statistics for '+arg+':',`    Packets: Sent = 4, Received = ${r.ok?4:0}, Lost = ${r.ok?0:4} (${r.ok?0:100}% loss),`]);
   if(gi>=0){if(r.ok){T.pinged[gi]=true;const left=T.goals.filter((g,k)=>!T.pinged[k]);if(left.length&&!SC.exam)tut(p,`Objetivo cumplido. Te faltan: ${left.map(g=>g.label).join(' · ')}`)}
    else{LS.fails++;if(!SC.exam)tut(p,T.z9?z9PingWhy(r,arg,p):T.z8?z8PingWhy(r,arg,p):T.z7?z7PingWhy(r,arg,p):r.why==='offnet'?(Z6(T.id)?(p.gw&&sameNet(p.ip,p.gw,p.len)?`${arg} está en otra red; la PC se lo manda a su gateway ${p.gw}.`:`${arg} está en otra red y esta PC no tiene un gateway válido en su red (${p.ip}/${p.len}). Revisa ipconfig.`):`${arg} no está en la red de esta PC (${p.ip}/${p.len}). Revisa ipconfig.`):r.why==='nogw'?`${arg} está en otra red, así que la PC se lo manda a su gateway ${p.gw}… y nadie contesta en esa IP dentro de su VLAN. ¿Existe una SVI con esa IP y está encendida?`:r.why==='norouting'?(r.R.os==='exos'?`El gateway ${p.gw} contesta, pero ${r.R.name} no rutea entre VLAN. En EXOS el ruteo viene apagado: falta "enable ipforwarding".`:`El gateway ${p.gw} contesta, pero ${r.R.name} no rutea entre VLAN. En Cisco el ruteo IP viene apagado: falta "ip routing" en modo de configuración global.`):r.why==='noroute'?`${r.R.name} no tiene ninguna interfaz en la red de ${arg}: falta la SVI de esa VLAN (o está apagada).`:r.why==='noreturn'?`El paquete llega a ${r.dst?r.dst.name:arg}, pero la respuesta no regresa: revisa el gateway de ${r.dst?r.dst.name:'ese equipo'} con ipconfig.`:r.why==='nol2'?'No hay camino de capa 2: revisa VLANs, puertos de acceso y trunks en el recorrido.':'Nadie responde con esa IP en esta VLAN. ¿Ya tiene su IP el destino?')}}
   busy=false;render();drawScore();if(r.ok&&tAllOk())win()}};
 setTimeout(tick,450)}
function drawTopoT(){const big=T.three,H=big?380:300;$('#topo').setAttribute('viewBox',big?'12 6 576 372':'40 10 520 290');
 const clip=(a,b,hw,hh)=>{const dx=b.x-a.x,dy=b.y-a.y,s=Math.min(dx?hw/Math.abs(dx):1e9,dy?hh/Math.abs(dy):1e9);return{x:a.x+dx*s,y:a.y+dy*s}};
 const L=[],LED=[],TX=[];
 const tx=(x,y,s,an='middle',sz=12,col='var(--mut)',mono=true)=>`<text x="${x}" y="${y}" text-anchor="${an}" font-size="${sz}" ${mono?'font-family="IBM Plex Mono,monospace"':''} fill="${col}">${s}</text>`;
 const drawn=new Set(),PAR={};for(const l of T.links){const k=[l.a,l.b].sort().join('|');(PAR[k]=PAR[k]||[]).push(l)}
 for(const sw of T.sws)for(const[n,a]of Object.entries(T.att[sw.name])){let A={x:sw.tx,y:sw.ty};let B,up=tLinkUp(sw,n),tr=false,key;
  if(a.pc){const p=pcByName(a.pc);B={x:p.tx,y:p.ty};key=sw.name+n}else{const o=swByName(a.sw);B={x:o.tx,y:o.ty};{const k=[sw.name,o.name].sort().join('|'),G=PAR[k]||[],idx=G.findIndex(l=>(l.a===sw.name&&PN(sw,l.as)===n)||(l.b===sw.name&&PN(sw,l.bs)===n));if(G.length>1&&idx>=0){const off=(idx-(G.length-1)/2)*13,dx=B.x-A.x,dy=B.y-A.y,ln=Math.hypot(dx,dy)||1,nx=-dy/ln*off,ny=dx/ln*off;const s2=sw.name<o.name?1:-1;A={x:A.x+nx*s2,y:A.y+ny*s2};B={x:B.x+nx*s2,y:B.y+ny*s2};if(idx===0&&typeof lagOn==='function'&&lagOn()&&lagUp(sw,n))TX.push(tx((A.x+B.x)/2+nx*s2*1.4+(Math.abs(dy)>Math.abs(dx)?14:0),(A.y+B.y)/2-10,'LAG','middle',11,'var(--ok)'))}}key=[sw.name+n,o.name+a.port].sort().join('|');if(drawn.has(key))continue;tr=!SC.exam&&up&&eff(sw).ifs[n].mode==='trunk'&&eff(o).ifs[a.port].mode==='trunk'}
  drawn.add(key);const p1=clip(A,B,47,17),p2=a.pc?clip(B,A,26,20):clip(B,A,47,17);
  L.push(`<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${up?(tr?'var(--trunk)':'var(--blue)'):'#9aa4ad'}" stroke-width="${tr?6:3.5}" ${up?'':'stroke-dasharray="6 5"'} stroke-linecap="round"/>`);
  const ledC=(s2,pn)=>{if(typeof stpOn==='function'&&stpOn()&&!SC.exam){if(stpErr(s2,pn))return'var(--bad)';if(stpBlocked(s2,pn,T.A.id))return'#f5a623'}return null};
  const bl=(x,y,c)=>{if(c)LED.push(`<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="${c}" stroke-width="2.5"/>`,`<text x="${x}" y="${y+22}" text-anchor="middle" font-size="10" font-weight="700" font-family="IBM Plex Mono,monospace" fill="${c}">${c==='#f5a623'?'BLK':'ERR'}</text>`)};
  LED.push(`<circle cx="${p1.x}" cy="${p1.y}" r="4.5" fill="${ledC(sw,n)||(up?'var(--ok)':'#9aa4ad')}"/>`);if(!a.pc)bl(p1.x,p1.y,ledC(sw,n));
  const m={x:p1.x+(p2.x-p1.x)*(a.pc?.5:.3),y:p1.y+(p2.y-p1.y)*(a.pc?.5:.3)},side=(p2.x>=p1.x?1:-1);TX.push(tx(m.x+(a.pc?side*8:0),m.y+(a.pc?4:-8),PSh(sw,Object.keys(SLOT[sw.vendor]).find(k=>PN(sw,k)===n)),a.pc?(side>0?'start':'end'):'middle',11));
  if(!a.pc){const o=swByName(a.sw),q={x:p2.x+(p1.x-p2.x)*.3,y:p2.y+(p1.y-p2.y)*.3};LED.push(`<circle cx="${p2.x}" cy="${p2.y}" r="4.5" fill="${ledC(o,a.port)||(up?'var(--ok)':'#9aa4ad')}"/>`);bl(p2.x,p2.y,ledC(o,a.port));TX.push(tx(q.x,q.y-8,PSh(o,Object.keys(SLOT[o.vendor]).find(k=>PN(o,k)===a.port)),'middle',11))}}
 const swG=d=>{const x=d.tx,y=d.ty,col=VCSS(d),sv=svis(d).filter(s=>s.up).map(s=>'.'+s.ip.split('.')[3]+'/v'+s.vid).join(' ');
  const lx=d.lab==='left'?x-56:d.lab==='right'?x+56:x,ly=d.lab==='top'?y-46:y-6,an=d.lab==='left'?'end':d.lab==='right'?'start':'middle';
  return`<g class="dev" data-dev="${d.name}" tabindex="0" role="button" aria-label="Abrir consola de ${d.name}"><rect class="hit" x="${x-52}" y="${y-24}" width="104" height="48" rx="9" fill="transparent" stroke="${cur===d?'var(--blue)':'transparent'}" stroke-width="2"/><rect x="${x-46}" y="${y-16}" width="92" height="32" rx="5" fill="${col}"/>${[0,1,2,3,4,5,6,7].map(i=>`<rect x="${x-38+i*9.5}" y="${y-6}" width="6" height="5" fill="#111"/><rect x="${x-38+i*9.5}" y="${y+2}" width="6" height="5" fill="#111"/>`).join('')}
   <text x="${lx}" y="${ly}" text-anchor="${an}" font-size="15" font-weight="600" fill="currentColor">${d.name}</text><text x="${lx}" y="${ly+16}" text-anchor="${an}" font-size="12" fill="var(--mut)">${VLAB(d)}</text>${T.z7&&d.name==='MATRIZ'?tx(300,y+24,'WAN '+T.wn+'0/30 · VLAN 900','middle',11,'var(--mut)'):''}${T.z7?svis(d).filter(s=>s.up).map((s,i,A)=>tx(d.name==='MATRIZ'?x-54:x+54,y-((A.length-1)*13)/2+4+i*13,'.'+s.ip.split('.')[3]+' v'+s.vid,d.name==='MATRIZ'?'end':'start',11,'var(--ok)')).join(''):sv?tx(d.lab==='top'?x+54:lx,d.lab==='top'?y+4:ly+31,'SVI '+sv,d.lab==='top'?'start':an,11,'var(--ok)'):''}</g>`};
 const pcG=d=>{const x=d.tx,y=d.ty;if(T.z9&&typeof z9DevG==='function'){const g=z9DevG(d,tx);if(g)return g}return`<g class="dev" data-dev="${d.name}" tabindex="0" role="button" aria-label="Abrir consola de ${d.name}"><rect class="hit" x="${x-36}" y="${y-26}" width="72" height="80" rx="9" fill="transparent" stroke="${cur===d?'var(--blue)':'transparent'}" stroke-width="2"/><rect x="${x-24}" y="${y-20}" width="48" height="32" rx="3" fill="#1d252c"/><rect x="${x-20}" y="${y-16}" width="40" height="24" fill="${done?'#16a35c':'#2f6fd6'}"/><rect x="${x-4}" y="${y+12}" width="8" height="7" fill="#55606a"/><rect x="${x-14}" y="${y+19}" width="28" height="4" rx="2" fill="#55606a"/><text x="${x}" y="${y+40}" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor">${d.name}</text>${tx(x,y+55,d.ip.replace('192.168.','…')+(d.len!==24?'/'+d.len:''),'middle',11)}</g>`};
 $('#topo').innerHTML=`<g style="color:var(--ink)" font-family="IBM Plex Sans,sans-serif">${T.z9&&typeof z9Air==='function'?z9Air():''}${L.join('')}${LED.join('')}${TX.join('')}${T.sws.map(swG).join('')}${T.pcs.map(pcG).join('')}</g>`}

/* ---------- UI ---------- */
const out=$('#out'),cmd=$('#cmd');
function select(d){cur=d;cmd.value='';render();}
function render(){
  out.innerHTML=cur.lines.map(l=>l.c?`<span class="${l.c}">${esc(l.t)}</span>`:esc(l.t)).join('\n');out.scrollTop=out.scrollHeight;
  $('#pr').textContent=busy?'':prompt(cur);cmd.disabled=busy;
  $('#tinfo').textContent=cur.type==='pc'?cur.name+' · '+cur.ip:cur.name+' · '+VLAB(cur)+' · modo '+MODE_ES[cur.mode];
  $('#tabs').innerHTML=devs.map(d=>`<button role="tab" aria-selected="${d===cur}" data-dev="${d.name}">${d.name}</button>`).join('');
  drawTopo();drawChecks();clearTimeout(render._t);render._t=setTimeout(saveLab,300);
}
function drawTopo(){if(TP())return drawTopoT();$('#topo').setAttribute('viewBox','0 0 560 190');
  const a=VEND[S1.vendor],b=VEND[S2.vendor],e1=eff(S1),e2=eff(S2);
  const l1=linkUp(S1,a.pc),l2=linkUp(S2,b.pc),lt=linkUp(S1,a.up),tr=!SC.exam&&lt&&e1.ifs[a.up].mode==='trunk'&&e2.ifs[b.up].mode==='trunk';
  const ln=(x1,x2,on,col,w)=>`<line x1="${x1}" y1="80" x2="${x2}" y2="80" stroke="${on?col:'#9aa4ad'}" stroke-width="${w}" ${on?'':'stroke-dasharray="6 5"'} stroke-linecap="round"/>`;
  const led=(x,on)=>`<circle cx="${x}" cy="80" r="5" fill="${on?'var(--ok)':'#9aa4ad'}"/>`;
  const sw=(d,x,v)=>`<g class="dev" data-dev="${d.name}" tabindex="0" role="button" aria-label="Abrir consola de ${d.name}"><rect class="hit" x="${x-52}" y="52" width="104" height="56" rx="10" fill="transparent" stroke="${cur===d?'var(--blue)':'transparent'}" stroke-width="2"/><rect x="${x-46}" y="64" width="92" height="32" rx="5" fill="${VCSS(d)}"/>${[0,1,2,3,4,5,6,7].map(i=>`<rect x="${x-38+i*9.5}" y="74" width="6" height="5" fill="#111"/><rect x="${x-38+i*9.5}" y="82" width="6" height="5" fill="#111"/>`).join('')}<text x="${x}" y="130" text-anchor="middle" font-size="16" font-weight="600" fill="currentColor">${d.name}</text><text x="${x}" y="149" text-anchor="middle" font-size="13" fill="var(--mut)">${VLAB(d)}</text>${L3()?`<text x="${x}" y="168" text-anchor="middle" font-size="12" font-family="IBM Plex Mono,monospace" fill="${sviOf(d)?'var(--ok)':'var(--mut)'}">SVI ${sviOf(d)?'.'+sviOf(d).ip.split('.')[3]:'sin IP'}</text>`:''}</g>`;
  const pc=(d,x)=>`<g class="dev" data-dev="${d.name}" tabindex="0" role="button" aria-label="Abrir consola de ${d.name}"><rect class="hit" x="${x-38}" y="50" width="76" height="60" rx="10" fill="transparent" stroke="${cur===d?'var(--blue)':'transparent'}" stroke-width="2"/><rect x="${x-24}" y="58" width="48" height="32" rx="3" fill="#1d252c"/><rect x="${x-20}" y="62" width="40" height="24" fill="${done?'#16a35c':'#2f6fd6'}"/><rect x="${x-4}" y="90" width="8" height="8" fill="#55606a"/><rect x="${x-14}" y="98" width="28" height="4" rx="2" fill="#55606a"/><text x="${x}" y="130" text-anchor="middle" font-size="16" font-weight="600" fill="currentColor">${d.name}</text><text x="${x}" y="149" text-anchor="middle" font-size="13" fill="var(--mut)">${d.ip.replace('192.168.','…')}</text></g>`;
  const t=(x,y,s,an)=>`<text x="${x}" y="${y}" text-anchor="${an}" font-size="13" font-family="IBM Plex Mono,monospace" fill="var(--mut)">${s}</text>`;
  $('#topo').innerHTML=`<g style="color:var(--ink)" font-family="IBM Plex Sans,sans-serif">${ln(76,133,l1,'var(--blue)',4)}${ln(237,323,lt,tr?'var(--trunk)':'var(--blue)',tr?7:4)}${ln(427,484,l2,'var(--blue)',4)}${led(133,l1)}${led(237,lt)}${led(323,lt)}${led(427,l2)}
  ${t(133,40,S1.os?dPort(S1.os,a.pc):a.pcS,'end')}${t(237,40,S1.os?dPort(S1.os,a.up):a.upS,'start')}${t(323,178,S2.os?dPort(S2.os,b.up):b.upS,'end')}${t(427,178,S2.os?dPort(S2.os,b.pc):b.pcS,'start')}
  ${pc(PCA,45)}${sw(S1,185,a)}${sw(S2,375,b)}${pc(PCB,515)}</g>`;
}
const mmss=ms=>{const t=Math.max(0,Math.floor(ms/1000));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
setInterval(()=>{if(TP()&&T&&CLK(T.id)&&!done&&!SC.exam){const e=$('#lclock');if(e)e.textContent=mmss(Date.now()-LS.t0)}},1000);
function drawScore(){const e=$('#lscore');if(e&&TP()&&T&&CLK(T.id)&&!SC.exam){e.innerHTML=`<span class="lclockw">${'⏱'} <b id="lclock" class="mono">${mmss(Date.now()-LS.t0)}</b></span> Puntaje: <strong>${labScore()}/100</strong> · necesitas ${T.id==='plab'?80:90}. Cada ping fallido a la lista resta 5. Equivocarte de comando no resta.`;return}if(e)e.innerHTML=`Puntaje del ticket: <strong>${labScore()}/100</strong> · necesitas 90. Restan: ver un comando en las pistas (−10) y cada ping fallido al objetivo (−5). Abrir la pista y leer la pregunta guía es gratis. Equivocarte de comando no resta: ${LS.err?`llevas ${LS.err} y está bien, así se aprende.`:'así se aprende.'}`}
const SOC={lag:'Un LAG necesita lo mismo en los dos extremos: los mismos puertos dentro, LACP con al menos un lado en activo, y la configuración de VLAN en la interfaz del LAG (Port-channel, lag o ae), no en los puertos sueltos.',stproot:'El root bridge es el de menor Bridge ID: prioridad primero y, si empatan, la MAC más baja. Si no tocas nada, gana el switch con la MAC más baja, que casi nunca es el CORE.',stpbackup:'El respaldo es el segundo Bridge ID más bajo: prioridad menor que la de ACC2, pero mayor que la del CORE.',edge:'Un puerto de PC no debe esperar a que STP converja (edge/PortFast) y nunca debe recibir BPDU (BPDU guard).',rg:'Root guard en los puertos del CORE hacia los pisos: si un switch de piso intenta ser root, ese puerto se bloquea.',vlan:'¿Ya existe esa VLAN en este switch? Revísalo con show vlan (en Juniper: show vlans). La VLAN se crea en cada switch: no viaja sola.',pc:'¿En qué VLAN está el puerto que va hacia la PC? ¿Está en modo access y encendido? El diagrama te dice qué puerto es.',up:'¿El puerto entre switches es trunk? ¿Deja pasar todas las VLAN que necesitas? Si solo lleva una, la otra no cruza.',svi:'¿Este switch ya tiene una interfaz vlan con una IP de esa red? En Cisco nace apagada; en Juniper hay que ligarla a la VLAN.',pcip:'Compara la IP de la PC (ipconfig) con la red de su VLAN: ¿coincide el tercer número? ¿Y la máscara y el gateway?',nat:'La nativa es la VLAN que viaja SIN etiqueta por el trunk. Debe ser la misma en los dos extremos; si no, la VLAN que un lado manda sin etiqueta llega al otro como si fuera de otra VLAN.',fault:'Haz los pings de la lista: ¿cuál falla? Eso te dice qué VLAN y qué tramo revisar. Luego ve de abajo hacia arriba: puerto, VLAN, trunk, IP.'};
function drawChecks(){
  const cs=checks();
  if(TP()&&T.blind&&!SC.exam){const n=cs.filter(c=>c.ok).length;$('#chk').innerHTML=`<li class="${n===cs.length?'ok':''}"><span class="dot"></span><div><div class="sw">Configuración</div>${n} de ${cs.length} requisitos listos. Sin pistas: revisa con show.</div></li>`+T.goals.map((g,i)=>`<li class="${T.pinged[i]?'ok':''}"><span class="dot"></span><div><div class="sw">${g.from} · ping</div>${g.label} <code>${g.to}</code></div></li>`).join('');
   const nn=[];for(const sw of T.sws)if(sw.vendor==='juniper'&&JSON.stringify(sw.cand)!==JSON.stringify(sw.act))nn.push(`<p class="warn">${sw.name} tiene cambios sin commit: aún no se aplican.</p>`);$('#notes').innerHTML=nn.join('');drawScore();return}
  $('#chk').innerHTML=cs.map((c,i)=>`<li class="${c.ok?'ok':''}"><span class="dot" aria-hidden="true"></span><div><div class="sw">${c.who.name}${c.who.type==='sw'?' · '+VLAB(c.who):''}</div>${c.t}<span class="sr">${c.ok?' (listo)':''}</span><details><summary>Pista</summary><p class="soc">${esc(SOC[c.k]||'Revisa este punto con comandos show.')}</p>${LS.hints.has(i)?`<code>${esc(c.hint)}</code>`:`<button class="hcmd" data-h="${i}">${c.k==='fault'?'Dime dónde buscar':'Ver el comando'} (−10)</button>`}</details></div></li>`).join('')+
    (TP()?T.goals.map((g,i)=>`<li class="${T.pinged[i]?'ok':''}"><span class="dot"></span><div><div class="sw">${g.from} · ping</div>${g.label} <code>${g.to}</code></div></li>`).join(''):L3()?`<li class="${done?'ok':''}"><span class="dot"></span><div><div class="sw">PC-B</div>Ping exitoso a SW1 (${NET()}2)</div></li>`:`<li class="${done?'ok':''}"><span class="dot"></span><div><div class="sw">PC-A</div>Ping exitoso a PC-B</div></li>`);
  const n=[];for(const sw of(TP()?T.sws:[S1,S2]))if(sw.vendor==='juniper'&&JSON.stringify(sw.cand)!==JSON.stringify(sw.act))n.push(`<p class="warn">${sw.name} tiene cambios sin commit: aún no se aplican.</p>`);
  if(!done&&cs.every(c=>c.ok))n.push(TP()?`<p class="tip">${T.faults.length?'Corregiste las fallas.':'Todo parece listo.'} Ahora haz los pings de la lista desde cada PC.</p>`:L3()?`<p class="tip">Todo parece listo. Ve a PC-B y escribe <code>ping ${NET()}2</code>.</p>`:`<p class="tip">Todo parece listo. Ve a PC-A y escribe <code>ping ${NET()}12</code>.</p>`);
  $('#notes').innerHTML=n.join('');
  $('#chk').querySelectorAll('details').forEach((dt,i)=>{if(drawChecks.open&&drawChecks.open.has(i))dt.open=true;dt.addEventListener('toggle',()=>{drawChecks.open=drawChecks.open||new Set();dt.open?drawChecks.open.add(i):drawChecks.open.delete(i)})});$('#chk').querySelectorAll('.hcmd').forEach(b=>b.addEventListener('click',()=>{LS.hints.add(+b.dataset.h);drawChecks();drawScore()}));drawScore();
}
document.addEventListener('click',e=>{const t=e.target.closest('[data-dev]');if(t&&!busy){select(devs.find(d=>d.name===t.dataset.dev));if(matchMedia('(min-width:901px)').matches)cmd.focus()}});
$('#topo').addEventListener('keydown',e=>{if(e.key==='Enter'){const t=e.target.closest('[data-dev]');if(t)select(devs.find(d=>d.name===t.dataset.dev))}});
cmd.addEventListener('keydown',e=>{
  if(e.key==='Enter'){e.preventDefault();const v=cmd.value;cmd.value='';exec(cur,v);render()}
  else if(e.key==='Tab'){e.preventDefault();cmd.value=complete(cur,cmd.value)}
  else if(e.key==='ArrowUp'){e.preventDefault();hist(-1)}else if(e.key==='ArrowDown'){e.preventDefault();hist(1)}
  else if(e.key==='z'&&e.ctrlKey&&cur.type==='sw'&&cur.vendor!=='juniper'&&cur.mode.startsWith('config')){e.preventDefault();push(cur,prompt(cur)+'^Z','cmd');cur.mode='priv';render()}
});
cmd.addEventListener('pp-paste',()=>{LS.paste++;tut(cur,'En PacketPath los comandos se escriben, no se pegan: así se te quedan en la memoria.');render()});
['paste','drop'].forEach(ev=>cmd.addEventListener(ev,e=>{e.preventDefault();LS.paste++;tut(cur,'En PacketPath los comandos se escriben, no se pegan: así se te quedan en la memoria.');render()}));
cmd.addEventListener('input',()=>{if(cmd.value.endsWith('?')){const v=cmd.value.slice(0,-1);help(cur,v);cmd.value=v;render()}});
function hist(dir){const h=cur.hist;if(!h.length)return;cur.hp=Math.max(0,Math.min(h.length,cur.hp+dir));cmd.value=h[cur.hp]||''}
for(const b of document.querySelectorAll('.keys button'))b.addEventListener('click',()=>{const k=b.dataset.k;if(k==='?'){help(cur,cmd.value);render()}else if(k==='tab')cmd.value=complete(cur,cmd.value);else hist(k==='up'?-1:1);cmd.focus()});
$('#clr').addEventListener('click',()=>{cur.lines=[];render()});
$('#rst').addEventListener('click',()=>{clearLab();reset()});
addEventListener('lab-reset',()=>{clearLab();reset();scrollTo(0,0)});
const TK0=document.querySelector('.ticket p').innerHTML,GOAL0=document.querySelector('.goal').innerHTML,H0=document.querySelector('#v-lab1 header h1').textContent,TKH0=document.querySelector('.ticket .tk').textContent,
 CR0=$('#labcrumb').innerHTML,GU0=$('#labguide').innerHTML,TB0=$('#labtbl').innerHTML,LG0=$('#lableg').innerHTML;
const GU3=()=>`<summary>Antes de empezar: cómo se resuelve este ticket</summary><ol class="pasos"><li><strong>La capa 2 ya está hecha:</strong> la VLAN ${SC.vid} existe en los dos switches, los puertos de las PCs son access y el enlace entre switches es trunk. No la toques.</li><li><strong>Crea la SVI</strong> de la VLAN ${SC.vid} en cada switch y ponle su IP: SW1 <code>${NET()}2/24</code> y SW2 <code>${NET()}3/24</code>.</li><li><strong>Revisa PC-B con <code>ipconfig</code>:</strong> su IP no es de la subred que el plan le da a su VLAN. Corrígelo con <code>netsh</code>.</li><li><strong>Prueba:</strong> desde PC-B haz <code>ping ${NET()}2</code>. Desde los switches también puedes hacer <code>ping</code>.</li></ol>
 <table class="stack"><thead><tr><th>Vendor</th><th>Crear la SVI con IP</th><th>Detalle importante</th></tr></thead><tbody>
 <tr><td>Cisco IOS</td><td><code>interface vlan ${SC.vid}</code><br><code>ip address ${NET()}2 255.255.255.0</code><br><code>no shutdown</code></td><td>La SVI nace apagada: sin <code>no shutdown</code> no responde. La máscara se escribe completa.</td></tr>
 <tr><td>Aruba AOS-CX</td><td><code>interface vlan ${SC.vid}</code><br><code>ip address ${NET()}2/24</code></td><td>La IP se escribe con prefijo (/24).</td></tr>
 <tr><td>Juniper Junos</td><td><code>set interfaces irb unit ${SC.vid} family inet address ${NET()}2/24</code><br><code>set vlans ${SC.name} l3-interface irb.${SC.vid}</code></td><td>La irb se liga a la VLAN con <code>l3-interface</code> y nada se aplica sin <code>commit</code>.</td></tr></tbody></table>
 <p class="small">Revisa con <code>show ip interface brief</code> (Cisco y Aruba) o <code>show interfaces terse</code> (Juniper).</p>`;
const TB3=`<thead><tr><th>Concepto</th><th>Cisco IOS</th><th>Aruba AOS-CX</th><th>Juniper Junos</th></tr></thead><tbody>
 <tr><td>Crear la SVI</td><td><code>interface vlan 10</code></td><td><code>interface vlan 10</code></td><td><code>irb unit 10</code></td></tr>
 <tr><td>Poner la IP</td><td><code>ip address 192.168.10.2 255.255.255.0</code></td><td><code>ip address 192.168.10.2/24</code></td><td><code>family inet address 192.168.10.2/24</code></td></tr>
 <tr><td>Encenderla / ligarla</td><td><code>no shutdown</code></td><td>Encendida por defecto</td><td><code>set vlans VENTAS l3-interface irb.10</code></td></tr>
 <tr><td>Revisar</td><td><code>show ip interface brief</code></td><td><code>show ip interface brief</code></td><td><code>show interfaces terse</code></td></tr>
 <tr><td>Probar</td><td><code>ping 192.168.10.3</code></td><td><code>ping 192.168.10.3</code></td><td><code>ping 192.168.10.3 count 4</code></td></tr></tbody>`;
function texts(cfg){const V=SC.vid,N=SC.name,lab=cfg&&cfg.label||'Ventas',l3=L3();
 if(!l3)return{p:`"Necesitamos que el área de ${lab} tenga su propia red: la VLAN ${V} (${N}), con una PC en cada piso." Configura SW1 y SW2 para que PC-A (${NET()}11) y PC-B (${NET()}12) se vean${SC.exam?'. Sin pistas ni guía: como en el trabajo.':' a través del enlace entre switches.'}`,goal:`PC-A (${NET()}11) hace ping a PC-B (${NET()}12) en la VLAN ${V} (${N}).`};
 return{p:`"Queremos administrar los switches de ${lab} desde la red, y la PC del segundo piso dice que no ve a nadie." La capa 2 ya está lista (VLAN ${V}, ${N}). Dale a SW1 la IP ${NET()}2/24 y a SW2 la ${NET()}3/24 en la SVI de la VLAN ${V}, y arregla la IP de PC-B.${SC.exam?' Sin pistas ni guía.':' El ticket se cierra cuando PC-B hace ping a SW1 y explicas lo que hiciste.'}`,goal:`PC-B (${NET()}12) hace ping a SW1 (${NET()}2) en la VLAN ${V} (${N}).`}}
const subV=(h,lab)=>SC.vid===10?h:h.replace(/192\.168\.10\./g,NET()).replace(/(VLAN |vlan |vlan-id |access |allowed )10\b/g,'$1'+SC.vid).replace(/VENTAS/g,SC.name).replace(/Gerencia de Ventas|Ventas/g,lab||SC.name);
/* Columnas de Extreme en las tablas de guía, solo cuando el lab tiene un switch Extreme */
const xc=s=>'<code>'+esc(s).replace(/\n/g,'</code><br><code>')+'</code>';
function XCMAP(key,ctx){const V=TP()&&T?T.A:{id:SC.vid,name:SC.name},n=TP()&&T?tnet(V):NET(),B=TP()&&T?T.B:{id:20,name:'RRHH'};
 const m=/^Gateway de la VLAN (\d+)$/.exec(key);if(m)return[xc(`configure vlan ${V.name} ipaddress ${n}1/24`),xc(`interface vlan ${V.id}\nip address ${n}1 255.255.255.0`)];
 const M={'Crear VLAN':[xc(`create vlan ${V.name} tag ${V.id}`),xc(`vlan create ${V.id} name ${V.name} type port-mstprstp 0`)],
 'Access port':[xc(`configure vlan ${V.name} add ports 1 untagged`)+'<br><small>sale solo de Default (auto-move)</small>',xc(`vlan members add ${V.id} 1/1`)+'<br><small>puerto sin encapsulation dot1q</small>'],
 'Trunk':[xc(`configure vlan ${V.name} add ports 24 tagged`),xc(`interface gigabitEthernet 1/24\nencapsulation dot1q\nexit\nvlan members add ${V.id} 1/24`)],
 'Aplicar cambios':['Inmediato','Inmediato'],'Guardar':[xc('save configuration'),xc('save config')],
 'Crear la SVI':['La IP va directo en la VLAN',xc(`interface vlan ${V.id}`)],'Poner la IP':[xc(`configure vlan ${V.name} ipaddress ${n}2/24`),xc(`ip address ${n}2 255.255.255.0`)],
 'Encenderla / ligarla':['Activa en cuanto tiene IP','Activa en cuanto tiene IP'],
 'Revisar|svi':[xc('show vlan'),xc('show ip interface')],'Revisar|trk':[xc(`show vlan ${V.name}`),xc('show interfaces gigabitEthernet vlan')],'Revisar':[xc('show vlan'),xc('show vlan members')],
 'Probar':[xc(`ping ${n}3`),xc(`ping ${n}3`)],
 'Qué VLAN existen y qué puertos tienen':[xc('show vlan'),xc('show vlan basic\nshow vlan members')],'Qué VLAN existen y en qué puertos':[xc('show vlan'),xc('show vlan members')],
 'Trunks y VLAN permitidas':[xc(`show vlan ${V.name}`)+'<br><small>Tagged = troncal</small>',xc('show interfaces gigabitEthernet vlan')],
 'Modo, permitidas y nativa del trunk':[xc(`show vlan ${V.name}`)+'<br><small>Untag = nativa</small>',xc('show interfaces gigabitEthernet vlan')+'<br><small>DEFAULT VLANID y UNTAG DEFVLAN</small>'],
 'Puertos arriba o abajo':[xc('show ports no-refresh'),xc('show interfaces gigabitEthernet')],'IP de las interfaces vlan':[xc('show vlan'),xc('show ip interface')],
 'Toda la configuración':[xc('show configuration'),xc('show running-config')],
 'VLAN nativa dedicada':[xc('create vlan NATIVA tag 999'),xc('vlan create 999 name NATIVA type port-mstprstp 0')],
 'Modo trunk':['No existe: un puerto con VLAN <em>tagged</em> ya es troncal',xc('encapsulation dot1q')],
 'Solo ciertas VLAN':[xc(`configure vlan ${V.name} add ports 24 tagged`)+'<br><small>quita con <code>delete ports</code></small>',xc(`vlan members add ${V.id} 1/24`)+'<br><small>quita con <code>vlan members remove</code></small>'],
 'Nativa':[xc('configure vlan NATIVA add ports 24 untagged'),xc('vlan members add 999 1/24\ninterface gigabitEthernet 1/24\ndefault-vlan-id 999\nuntag-port-default-vlan enable')],
 'Trunk con dos VLAN':[xc(`configure vlan ${V.name} add ports 24 tagged\nconfigure vlan ${B.name} add ports 24 tagged`),xc(`interface gigabitEthernet 1/24\nencapsulation dot1q\nexit\nvlan members add ${V.id} 1/24\nvlan members add ${B.id} 1/24`)],
 'Agregar una VLAN a un trunk':[xc(`configure vlan ${B.name} add ports 24 tagged`),xc(`vlan members add ${B.id} 1/24`)],
 'IP en una VLAN (SVI)':[xc(`configure vlan ${V.name} ipaddress ${n}2/24`),xc(`interface vlan ${V.id}\nip address ${n}2 255.255.255.0`)],
 'Encender un puerto':[xc('enable ports 1'),xc('interface gigabitEthernet 1/1\nno shutdown')],
 'Encender el ruteo':[xc('enable ipforwarding')+' <small>(viene apagado)</small>','No hace falta: rutea entre las interfaces vlan con IP'],
 'Ver la tabla de ruteo':[xc('show iproute'),xc('show ip route')],
 'Crear el LAG':[xc('enable sharing 23 grouping 23-24 lacp')+'<br><small>23 es el master: la LAG se llama como él</small>',xc('mlt 1 enable\ninterface mlt 1\nlacp enable key 1')],'Meter los puertos':['(van en el mismo enable sharing)<br>'+xc('configure sharing 23 add ports 22'),xc('interface gigabitEthernet 1/23-1/24\nlacp key 1 aggregation enable\nlacp enable')],'VLAN en el LAG':[xc(`configure vlan ${V.name} add ports 23 tagged`)+'<br><small>siempre sobre el master</small>',xc(`interface mlt 1\nencapsulation dot1q\nexit\nvlan mlt ${V.id} 1`)],'Verificar':[xc('show ports sharing\nshow lacp lag 23'),xc('show mlt\nshow lacp interface')],
 'Ruta a una red':[xc('configure iproute add 192.168.210.0/24 10.1.0.2'),xc('ip route 192.168.210.0 255.255.255.0 10.1.0.2 weight 10')],'Ruta por defecto':[xc('configure iproute add default 10.1.0.1'),xc('ip route 0.0.0.0 0.0.0.0 10.1.0.1 weight 10')],'Ver la tabla':[xc('show iproute'),xc('show ip route')],'Proceso y router-id':[xc('configure ospf routerid 1.1.1.1\nenable ospf'),xc('router ospf\nrouter-id 1.1.1.1\nexit\nrouter ospf enable')],'Meter una red al área 0':[xc('configure ospf add vlan WAN area 0.0.0.0'),xc('interface vlan 900\nip ospf area 0.0.0.0\nip ospf enable')],'Interfaces en OSPF':[xc('configure ospf add vlan WAN area 0.0.0.0'),xc('interface vlan 900\nip ospf enable')],'LAN pasiva (anuncia sin hellos)':[xc(`configure ospf add vlan ${V.name} area 0.0.0.0 passive`),xc(`interface vlan ${V.id}\nip ospf network passive\nip ospf enable`)],'Vecinos':[xc('show ospf neighbor'),xc('show ip ospf neighbor')],'Rutas aprendidas':[xc('show iproute')+'<br><small>origen #oa = OSPF</small>',xc('show ip route')+'<br><small>PROT OSPF</small>'],
 'Ver el árbol':[xc('show stpd s0\nshow stpd s0 ports'),xc('show spanning-tree rstp status\nshow spanning-tree rstp port role')],'Root (prioridad 4096)':[xc('configure stpd s0 priority 4096'),xc('spanning-tree rstp priority 4096')],'Respaldo (8192)':[xc('configure stpd s0 priority 8192'),xc('spanning-tree rstp priority 8192')],'Puerto de usuario':[xc('configure stpd s0 ports link-type edge 1 edge-safeguard enable bpdu-restrict'),xc('interface gigabitEthernet 1/1\nspanning-tree rstp edge-port true\nspanning-tree bpduguard enable')],'Root guard':[xc('configure stpd s0 ports restricted-role enable 24'),'No existe en Fabric Engine'],'Modo RSTP':[xc('configure stpd s0 mode dot1w')+'<br><small>de fábrica viene MSTP</small>',xc('boot config flags spanning-tree-mode rstp\nsave config\nreset -y')+'<br><small>de fábrica viene MSTP; aplica al reiniciar</small>'],'Ver las interfaces con IP':[xc('show vlan'),xc('show ip interface')]};
 return M[key+'|'+ctx]||M[key]||null}
function extCols(){const has=(TP()&&T?T.sws:[S1,S2]).some(d=>d&&d.os);
 for(const tb of document.querySelectorAll('#labguide table,#labtbl,#v-lab1 .guide table')){if(tb.dataset.vz){const bx=tb.previousElementSibling;if(bx&&bx.classList.contains('vtabs'))bx.remove();delete tb.dataset.vz;tb.hidden=false;tb.classList.remove('tdone')}tb.querySelectorAll('.xc').forEach(e=>e.remove());tb.querySelectorAll('[data-xcs]').forEach(e=>{e.colSpan=+e.dataset.xcs;delete e.dataset.xcs});
  if(!has)continue;const hd=tb.querySelector('thead tr');if(!hd)continue;const hs=[...hd.children].map(x=>x.textContent);
  if(hs[0]==='Vendor'){const tbody=tb.querySelector('tbody');for(const[a,b,c,d]of[['Extreme EXOS','<code>SW1.1 #</code> es el único modo: no hay enable ni configure terminal.','Escribes directo <code>create</code>, <code>configure</code>, <code>enable</code> o <code>disable</code>. La VLAN se maneja por nombre y los puertos son <code>1</code>, <code>2</code>… <code>24</code>.','Al instante. Un <code>*</code> al inicio del prompt avisa que falta <code>save configuration</code>.'],['Extreme VOSS','<code>SW1:1&gt;</code> es el modo usuario. Escribe <code>enable</code> para pasar a <code>SW1:1#</code>.','<code>configure terminal</code> te lleva a <code>SW1:1(config)#</code>. Las VLAN y sus puertos se configuran en modo global (<code>vlan members add</code>); los puertos son <code>1/1</code>…<code>1/24</code>.','Al instante. Se guarda con <code>save config</code>.']]){const tr=document.createElement('tr');tr.className='xc';tr.innerHTML=`<td>${a}</td><td>${b}</td><td>${c}</td><td>${d}</td>`;tbody.appendChild(tr)}continue}
  if(!hs.includes('Cisco IOS'))continue;const ctx=/SVI/.test(tb.textContent.slice(0,300))&&!/nativa/i.test(tb.textContent.slice(0,400))?'svi':/nativa/i.test(tb.textContent)?'trk':'';
  for(const t of['Extreme EXOS','Extreme VOSS']){const th=document.createElement('th');th.className='xc';th.textContent=t;hd.appendChild(th)}
  for(const tr of tb.querySelectorAll('tbody tr')){const c=[...tr.children];const sp=c.find(x=>x.colSpan>1);if(sp){sp.dataset.xcs=sp.colSpan;sp.colSpan=sp.colSpan+2;continue}
   const v=XCMAP(c[0].textContent.trim(),ctx)||['—','—'];for(const h of v){const td=document.createElement('td');td.className='xc';td.innerHTML=h;tr.appendChild(td)}}}}
function setKind(cfg,tkLabel){document.body.classList.toggle('labtopo',TP());if(!TP())document.body.classList.remove('labblind');if(TP()){const X=topoTexts();document.querySelector('.ticket p').innerHTML=X.p;document.querySelector('.goal').innerHTML=X.goal;document.querySelector('#v-lab1 header h1').textContent=X.h;document.querySelector('.ticket .tk').textContent=tkLabel||X.tk;$('#labcrumb').innerHTML=T.sim?`<a href="#examen-${T.zone}">Certificación Zona ${T.zone}</a> / simulacro`:T.id==='plab'?`<a href="#ubicacion">Examen de ubicación</a> / lab práctico`:PRO(T.id)?`<a href="#arena">Arena</a> / labs pro / PRO-${T.id.slice(3)}`:`<a href="#mapa">Mi red</a> / Zona ${T.zone} / TK-${T.tk}`;document.body.classList.toggle('labblind',!!T.blind&&!SC.exam);$('#labguide').innerHTML=X.guide;$('#labguide').open=!SC.exam;$('#labtbl').innerHTML=TBT;$('#lableg').innerHTML=LG0;extCols();return}const l3=L3(),TX=texts(cfg);document.querySelector('.ticket p').innerHTML=(!l3&&!SC.exam&&SC.vid===10)?TK0:TX.p;document.querySelector('.goal').innerHTML=(!l3&&!SC.exam&&SC.vid===10)?GOAL0:TX.goal;
 document.querySelector('#v-lab1 header h1').textContent=SC.exam?'Certificación: parte práctica':l3?'IP de administración en los switches':H0;
 document.querySelector('.ticket .tk').textContent=tkLabel||(l3?'Ticket #2001 · prioridad media · de: '+(cfg&&cfg.label||'Ventas'):subV(TKH0,cfg&&cfg.label));
 $('#labcrumb').innerHTML=l3?'<a href="#mapa">Mi red</a> / Zona 2 / TK-2001':CR0;$('#labguide').innerHTML=l3?GU3():subV(GU0,cfg&&cfg.label);$('#labtbl').innerHTML=l3?TB3:subV(TB0,cfg&&cfg.label);
 $('#lableg').innerHTML=l3?'<span><b style="background:#4f9bff"></b>Frame untagged (access port)</span><span><b style="background:#ffc61a"></b>Frame tagged 802.1Q (trunk)</span><span><b style="background:#e9eef2"></b>Hacia la SVI de SW1 (capa 3)</span>':subV(LG0);
 $('#labguide').open=!SC.exam;extCols()}

const SHOWT=`<table class="stack"><thead><tr><th>Para revisar…</th><th>Cisco IOS</th><th>Aruba AOS-CX</th><th>Juniper Junos</th></tr></thead><tbody>
 <tr><td>Qué VLAN existen y qué puertos tienen</td><td><code>show vlan brief</code></td><td><code>show vlan</code></td><td><code>show vlans</code></td></tr>
 <tr><td>Trunks y VLAN permitidas</td><td><code>show interfaces trunk</code></td><td><code>show running-config</code></td><td><code>show configuration</code></td></tr>
 <tr><td>Puertos arriba o abajo</td><td><code>show interfaces status</code></td><td><code>show interface brief</code></td><td><code>show interfaces terse</code></td></tr>
 <tr><td>IP de las interfaces vlan</td><td><code>show ip interface brief</code></td><td><code>show ip interface brief</code></td><td><code>show interfaces terse</code></td></tr>
 <tr><td>Toda la configuración</td><td><code>show running-config</code></td><td><code>show running-config</code></td><td><code>show configuration</code></td></tr></tbody></table>`;
const TRK3=`<table class="stack"><thead><tr><th>Concepto</th><th>Cisco IOS</th><th>Aruba AOS-CX</th><th>Juniper Junos</th></tr></thead><tbody>
 <tr><td>VLAN nativa dedicada</td><td><code>vlan 999</code><br><code> name NATIVA</code></td><td><code>vlan 999</code><br><code> name NATIVA</code></td><td><code>set vlans NATIVA vlan-id 999</code></td></tr>
 <tr><td>Modo trunk</td><td><code>switchport mode trunk</code></td><td>(lo pone <code>vlan trunk …</code>)<br><code>no shutdown</code></td><td><code>… interface-mode trunk</code></td></tr>
 <tr><td>Solo ciertas VLAN</td><td><code>switchport trunk allowed vlan 10,20</code><br><small>reemplaza la lista</small></td><td><code>vlan trunk allowed 10,20</code><br><small>agrega; quita con <code>no vlan trunk allowed 30</code></small></td><td><code>… vlan members VENTAS</code><br><code>… vlan members RRHH</code></td></tr>
 <tr><td>Nativa</td><td><code>switchport trunk native vlan 999</code></td><td><code>vlan trunk native 999</code></td><td><code>set interfaces ge-0/0/23 native-vlan-id 999</code><br><code>… vlan members NATIVA</code> (la nativa también va en members)</td></tr>
 <tr><td>Revisar</td><td><code>show interfaces trunk</code></td><td><code>show interface brief</code><br><code>show vlan</code></td><td><code>show ethernet-switching interfaces</code></td></tr></tbody></table>`;
const SHOWT3=`<table class="stack"><thead><tr><th>Para revisar…</th><th>Cisco IOS</th><th>Aruba AOS-CX</th><th>Juniper Junos</th></tr></thead><tbody>
 <tr><td>Modo, permitidas y nativa del trunk</td><td><code>show interfaces trunk</code></td><td><code>show interface brief</code> y <code>show running-config</code></td><td><code>show ethernet-switching interfaces</code></td></tr>
 <tr><td>Qué VLAN existen y en qué puertos</td><td><code>show vlan brief</code></td><td><code>show vlan</code></td><td><code>show vlans</code></td></tr>
 <tr><td>Puertos arriba o abajo</td><td><code>show interfaces status</code></td><td><code>show interface brief</code></td><td><code>show interfaces terse</code></td></tr>
 <tr><td>IP de las PCs y del CORE</td><td colspan="3"><code>ipconfig</code> en la PC · <code>show ip interface brief</code> o <code>show interfaces terse</code> en el CORE</td></tr></tbody></table>`;
const TBT=`<thead><tr><th>Concepto</th><th>Cisco IOS</th><th>Aruba AOS-CX</th><th>Juniper Junos</th></tr></thead><tbody>
 <tr><td>Trunk con dos VLAN</td><td><code>switchport mode trunk</code><br><code>switchport trunk allowed vlan 10,20</code></td><td><code>no shutdown</code><br><code>vlan trunk allowed 10,20</code></td><td><code>… interface-mode trunk</code><br><code>… vlan members VENTAS</code><br><code>… vlan members RRHH</code></td></tr>
 <tr><td>Agregar una VLAN a un trunk</td><td><code>switchport trunk allowed vlan add 20</code></td><td><code>vlan trunk allowed 20</code></td><td><code>set … vlan members RRHH</code></td></tr>
 <tr><td>IP en una VLAN (SVI)</td><td><code>interface vlan 10</code><br><code>ip address 192.168.10.2 255.255.255.0</code><br><code>no shutdown</code></td><td><code>interface vlan 10</code><br><code>ip address 192.168.10.2/24</code></td><td><code>set interfaces irb unit 10 family inet address 192.168.10.2/24</code><br><code>set vlans VENTAS l3-interface irb.10</code></td></tr>
 <tr><td>Encender un puerto</td><td><code>no shutdown</code></td><td><code>no shutdown</code></td><td><code>delete interfaces ge-0/0/1 disable</code></td></tr></tbody>`;
function topoTexts(){const X=topoTexts0();if(T.sim&&!SC.exam){X.h='Simulacro: '+X.h.replace(/^A ciegas: /,'');X.tk='Simulacro de la certificación de la Zona '+T.zone;X.guide=`<summary>Cómo funciona el simulacro</summary><p>Es el mismo tipo de lab que la parte práctica de la certificación de la Zona ${T.zone}, con otros vendors y otras VLAN. La diferencia: aquí sí tienes la lista de objetivos y pistas (cada comando que ves resta 10). En el examen no habrá nada de eso.</p><p>Meta: resolverlo sin abrir pistas. Cuando lo logres en los tres simulacros, estás listo.</p>${X.guide.includes('<ol')?X.guide.replace(/^<summary>.*?<\/summary>/,''):''}`}return X}
function topoTexts0(){if(T.z9)return z9Texts();if(T.z8)return z8Texts();if(T.z7)return z7Texts();const A=T.A,B=T.B,vs=T.sws.map(s=>`${s.name}: ${VLAB(s)}`).join(' · '),g=T.goals.map(x=>`<li><code>${x.from}</code> → <code>${x.to}</code></li>`).join('');
 const BLG=n=>`<summary>Modo a ciegas: qué cuenta</summary><p>Aquí no hay pasos, ni checklist, ni pistas: solo el objetivo y los pings. Es la prueba real de que sabes configurar sin copiar. Si te atoras, regresa a ${n} y vuelve.</p><p>Los comandos con error no restan.</p>`;
 const PROG=`<summary>Lab pro: qué cuenta</summary><p>Sin pasos, sin checklist y sin pistas: solo el ticket, los pings y el reloj. El tiempo no te quita puntos, pero queda como tu récord. Cada ping fallido a la lista resta 5.</p><p>Al terminar verás qué estaba mal y la solución de cada switch.</p>`;
 const STPG=`<table class="stack"><thead><tr><th>Para…</th><th>Cisco IOS</th><th>Aruba AOS-CX</th><th>Juniper Junos</th></tr></thead><tbody><tr><td>Modo RSTP</td><td><code>spanning-tree mode rapid-pvst</code> <small>(ya viene así)</small></td><td>MSTP <small>(AOS-CX no tiene RSTP puro; su CIST habla con RSTP)</small></td><td><code>set protocols rstp</code> <small>(ya viene así)</small></td></tr><tr><td>Ver el árbol</td><td><code>show spanning-tree</code></td><td><code>show spanning-tree</code></td><td><code>show spanning-tree bridge</code><br><code>show spanning-tree interface</code></td></tr><tr><td>Root (prioridad 4096)</td><td><code>spanning-tree vlan ${A.id},${B.id} priority 4096</code></td><td><code>spanning-tree priority 1</code></td><td><code>set protocols rstp bridge-priority 4k</code></td></tr><tr><td>Respaldo (8192)</td><td><code>spanning-tree vlan ${A.id},${B.id} priority 8192</code></td><td><code>spanning-tree priority 2</code></td><td><code>set protocols rstp bridge-priority 8k</code></td></tr><tr><td>Puerto de usuario</td><td><code>spanning-tree portfast</code><br><code>spanning-tree bpduguard enable</code></td><td><code>spanning-tree port-type admin-edge</code><br><code>spanning-tree bpdu-guard</code></td><td><code>set protocols rstp interface ge-0/0/1 edge</code><br><code>set protocols rstp bpdu-block-on-edge</code></td></tr><tr><td>Root guard</td><td><code>spanning-tree guard root</code></td><td><code>spanning-tree root-guard</code></td><td><code>set protocols rstp interface ge-0/0/23 no-root-port</code></td></tr></tbody></table><p class="small">En el diagrama, el LED <span style="color:#f5a623">ámbar</span> es un puerto bloqueado por STP y el <span style="color:var(--bad)">rojo</span>, uno apagado por BPDU guard.</p>`;
 const LAGT=`<table class="stack"><thead><tr><th>Para…</th><th>Cisco IOS</th><th>Aruba AOS-CX</th><th>Juniper Junos</th></tr></thead><tbody><tr><td>Crear el LAG</td><td><code>interface range g0/23 - 24</code><br><code>channel-group 1 mode active</code></td><td><code>interface lag 1</code><br><code>no shutdown</code><br><code>lacp mode active</code></td><td><code>set chassis aggregated-devices ethernet device-count 2</code><br><code>set interfaces ae0 aggregated-ether-options lacp active</code></td></tr><tr><td>Meter los puertos</td><td>(el mismo channel-group)</td><td><code>interface 1/1/23</code><br><code>lag 1</code></td><td><code>delete interfaces ge-0/0/22 unit 0</code><br><code>set interfaces ge-0/0/22 ether-options 802.3ad ae0</code></td></tr><tr><td>VLAN en el LAG</td><td><code>interface port-channel 1</code><br><code>switchport mode trunk</code><br><code>switchport trunk allowed vlan ${A.id},${B.id}</code></td><td><code>vlan trunk native 1</code><br><code>vlan trunk allowed ${A.id},${B.id}</code></td><td><code>set interfaces ae0 unit 0 family ethernet-switching interface-mode trunk</code><br><code>… vlan members [ ${A.name} ${B.name} ]</code></td></tr><tr><td>Verificar</td><td><code>show etherchannel summary</code></td><td><code>show lacp interfaces</code></td><td><code>show lacp interfaces</code></td></tr></tbody></table><p class="small">En el diagrama, los dos cables se marcan como <b style="color:var(--ok)">LAG</b> cuando el agregado está arriba. Sin LAG, Spanning Tree bloquea uno (aro ámbar).</p>`;
 const RT6=`<table class="stack"><thead><tr><th>Para…</th><th>Cisco IOS</th><th>Aruba AOS-CX</th><th>Juniper Junos</th></tr></thead><tbody><tr><td>Gateway de la VLAN ${A.id}</td><td><code>interface vlan ${A.id}</code><br><code>ip address ${tnet(A)}1 255.255.255.0</code><br><code>no shutdown</code></td><td><code>interface vlan ${A.id}</code><br><code>ip address ${tnet(A)}1/24</code></td><td><code>set interfaces irb unit ${A.id} family inet address ${tnet(A)}1/24</code><br><code>set vlans ${A.name} l3-interface irb.${A.id}</code></td></tr><tr><td>Encender el ruteo</td><td><code>ip routing</code> <small>(global; viene apagado)</small></td><td>No hace falta: rutea entre las interfaces vlan con IP</td><td>No hace falta: rutea entre las irb</td></tr><tr><td>Ver la tabla de ruteo</td><td><code>show ip route</code></td><td><code>show ip route</code></td><td><code>show route</code></td></tr><tr><td>Ver las interfaces con IP</td><td><code>show ip interface brief</code></td><td><code>show ip interface brief</code></td><td><code>show interfaces terse</code></td></tr><tr><td>Gateway de una PC</td><td colspan="3"><code>ipconfig</code> · <code>netsh interface ip set address "Ethernet0" static &lt;ip&gt; 255.255.255.0 &lt;gateway&gt;</code></td></tr></tbody></table>`;
 const core6=swByName('CORE');
 if(T.id==='lab6')return{h:'Que las VLAN se hablen',tk:`Ticket #${T.tk} · prioridad alta · de: Gerencia de ${A.name[0]+A.name.slice(1).toLowerCase()}`,
  p:`"${A.name} no puede imprimir en la impresora de ${B.name} ni abrir sus carpetas compartidas." Los switches ya tienen las VLAN ${A.id} y ${B.id}, los puertos y los trunks, pero <strong>nadie rutea entre VLAN</strong>. Convierte al CORE en el gateway de las dos: <code>${tnet(A)}1</code> para ${A.name} y <code>${tnet(B)}1</code> para ${B.name}${core6.vendor==='cisco'?', y enciende el ruteo IP':''}. Las PCs ya tienen ese gateway configurado.`,
  goal:`Cada PC llega a la PC de la otra VLAN en el otro piso. Vendors: ${vs}.`,
  guide:`<summary>Antes de empezar: cómo se resuelve este ticket</summary><ol class="pasos"><li><strong>Comprueba el problema:</strong> desde ${T.goals[1].from}, <code>ping ${T.goals[1].to}</code>. La PC ve que el destino está en otra red y se lo manda a su gateway… que todavía no existe.</li><li><strong>Una SVI por VLAN en el CORE</strong>, con la IP que las PCs tienen como gateway (la .1).</li><li>${core6.os==='exos'?'<strong>Extreme EXOS:</strong> la IP va directo en la VLAN (<code>configure vlan &lt;nombre&gt; ipaddress …</code>) y el ruteo viene apagado: sin <code>enable ipforwarding</code> la VLAN responde ping pero no pasa tráfico a otra VLAN. Verifica la bandera <code>f</code> en <code>show vlan</code>.':core6.os==='voss'?'<strong>Extreme VOSS:</strong> con <code>interface vlan N</code> e <code>ip address</code> la VLAN ya rutea; el ruteo global viene encendido.':core6.vendor==='cisco'?'<strong>Cisco:</strong> los Catalyst traen el ruteo IP apagado. Sin <code>ip routing</code> las SVI responden ping, pero no pasan tráfico de una VLAN a otra.':core6.vendor==='aruba'?'<strong>Aruba AOS-CX:</strong> en cuanto las interfaces vlan tienen IP, el switch rutea entre ellas; no hay un comando global extra.':'<strong>Juniper:</strong> cada irb necesita su IP y además ligarse a su VLAN con <code>l3-interface</code>; luego <code>commit</code>.'}</li><li><strong>Verifica</strong> con la tabla de ruteo: debe haber una red <em>conectada</em> por cada VLAN.</li></ol>${RT6}<ul>${g}</ul>`};
 if(T.id==='lab6c'){const blind=!SC.exam;return{h:SC.exam?'Certificación: parte práctica':'A ciegas: el gateway de todo el edificio',tk:`Ticket #${T.tk} · prioridad alta · de: Arquitectura de red`,
  p:`"Migramos el gateway del firewall al CORE." Deja al CORE ruteando entre ${A.name} (${A.id}, red ${tnet(A)}0/24) y ${B.name} (${B.id}, red ${tnet(B)}0/24), con la <strong>.1</strong> de cada red como gateway. Además, una de las PCs de ACC2 se quedó con el gateway viejo: encuéntrala y corrígela. Sin guía ni pistas.`,
  goal:`Los pings entre VLAN funcionan desde los dos pisos. Vendors: ${vs}.`,guide:blind?BLG('TK-6001'):''}}
 if(T.id==='tsh6')return{h:'Troubleshooting: las VLAN ya no se hablan',tk:`Ticket #${T.tk} · prioridad ALTA · de: Mesa de ayuda`,
  p:`"Desde el cambio de anoche, ${A.name} y ${B.name} ya no se ven entre sí. Algunas PCs ni siquiera llegan a su gateway." Hay <strong>3 fallas</strong> entre las PCs, los switches de acceso y el CORE. La mayoría son de capa 3.`,
  goal:`Encuentra y corrige las 3 fallas; los pings entre VLAN vuelven a funcionar. Vendors: ${vs}.`,
  guide:`<summary>Método: de la PC hacia el CORE</summary><ol class="pasos"><li><strong>En la PC:</strong> <code>ipconfig</code>. ¿IP, máscara y gateway correctos para su VLAN?</li><li><strong>Ping al gateway</strong> (la .1 de su red). Si falla, el problema está en la VLAN: puerto, trunk o la SVI.</li><li><strong>Ping a la otra VLAN.</strong> Si el gateway sí contesta pero esto falla, revisa el CORE: <code>show ip route</code> (o <code>show route</code>) debe mostrar las dos redes conectadas${core6.os==='exos'?', y en EXOS el ruteo debe estar encendido (enable ipforwarding)':core6.vendor==='cisco'&&!core6.os?', y en Cisco el ruteo debe estar encendido':''}.</li><li>No olvides el regreso: la PC de destino también necesita un gateway correcto para contestar.</li></ol>${RT6}`};
 if(T.id==='lab5')return{h:'Dos cables, un solo enlace',tk:`Ticket #${T.tk} · prioridad media · de: Arquitectura de red`,
  p:`"Pusimos un segundo cable entre SW1 y SW2 para tener más ancho de banda, pero el monitoreo dice que solo se usa uno." Spanning Tree está bloqueando el segundo cable, como debe ser. Junta los dos cables en un <strong>LAG con LACP</strong> en los dos switches, con trunk de ${A.name} (${A.id}) y ${B.name} (${B.id}). Al final no debe quedar ningún puerto bloqueado.`,
  goal:`LAG con LACP arriba en los dos switches y los pings funcionan. Vendors: ${vs}.`,
  guide:`<summary>Antes de empezar: cómo se resuelve este ticket</summary><ol class="pasos"><li><strong>Mira el estado actual:</strong> <code>show spanning-tree</code>: uno de los dos puertos está bloqueado.</li><li><strong>Crea el LAG en los dos switches</strong>, con los dos puertos dentro y LACP en activo (basta un lado activo, pero en producción se ponen los dos).</li><li><strong>La configuración de VLAN va en el LAG</strong> (Port-channel, lag o ae), no en los puertos sueltos. En Juniper hay que borrar el <code>unit 0</code> de los puertos antes de meterlos al ae, y permitir la interfaz con <code>device-count</code>.</li><li><strong>Verifica</strong> que los dos puertos aparezcan dentro del agregado y prueba los pings.</li></ol>${LAGT}<ul>${g}</ul>`};
 if(T.id==='lab5b'||T.id==='lab5c'){const blind=T.id==='lab5c'&&!SC.exam;return{h:SC.exam?'Certificación: parte práctica':blind?'A ciegas: uplinks dobles en todo el edificio':'Uplinks dobles en todo el edificio',tk:`Ticket #${T.tk} · prioridad alta · de: Arquitectura de red`,
  p:`"Cada piso tiene dos fibras al CORE, pero Spanning Tree bloquea una de cada par." Deja los dos pisos con <strong>LAG con LACP</strong>: en el CORE, <strong>LAG 1</strong> hacia ACC1 (${PSh(swByName('CORE'),'u1')} y ${PSh(swByName('CORE'),'u2')}) y <strong>LAG 2</strong> hacia ACC2 (${PSh(swByName('CORE'),'u3')} y ${PSh(swByName('CORE'),'u4')}); en cada ACC, LAG 1 con sus dos uplinks. Trunk con ${A.id} y ${B.id}.${blind||SC.exam?' Sin guía ni pistas.':''}`,
  goal:`Los 4 extremos con LAG arriba y los pings funcionan. Vendors: ${vs}.`,guide:blind?`<summary>Modo a ciegas: qué cuenta</summary><p>Solo el objetivo y los pings. Si te atoras, regresa a TK-5001.</p>`:`<summary>Antes de empezar</summary><ol class="pasos"><li>Son <strong>cuatro LAG</strong>: dos en el CORE (uno por piso) y uno en cada ACC.</li><li>Cada LAG lleva sus dos puertos, LACP activo y el trunk con las dos VLAN.</li><li>En Juniper: <code>device-count</code> debe alcanzar para ae0 y ae1 (2).</li></ol>${LAGT}<ul>${g}</ul>`}}
 if(T.id==='tsh5')return{h:'Troubleshooting: los LAG que no suben',tk:`Ticket #${T.tk} · prioridad ALTA · de: NOC`,
  p:`"Después de la ventana de cambios del domingo, los LAG del edificio no están completos: un piso no llega al CORE y otro va con un solo cable." Hay <strong>3 fallas</strong> en los agregados. Encuéntralas con <code>show etherchannel summary</code>, <code>show lacp interfaces</code> o <code>show lacp interfaces</code> de Juniper.`,
  goal:`Las 3 fallas corregidas y los pings funcionan. Vendors: ${vs}.`,
  guide:`<summary>Antes de empezar: qué revisar en un LAG</summary><ol class="pasos"><li><strong>¿Los dos puertos están dentro?</strong> En Cisco busca (P) = bundled; (s) o (I) = fuera.</li><li><strong>¿Los modos son compatibles?</strong> activo+activo o activo+pasivo funcionan; pasivo+pasivo no; estático (on) solo con estático.</li><li><strong>¿La interfaz del LAG está encendida y lleva las VLAN?</strong></li><li><strong>Juniper:</strong> sin <code>chassis aggregated-devices ethernet device-count</code>, la ae no existe aunque esté configurada.</li></ol>${LAGT}<ul>${g}</ul>`};
 if(T.id==='lab4')return{h:'El root en su lugar',tk:`Ticket #${T.tk} · prioridad alta · de: Arquitectura de red`,
  p:`"Agregamos un enlace directo entre ACC1 y ACC2 para tener redundancia. Funciona, pero el tráfico entre pisos va por donde no debe." Hoy <strong>nadie configuró Spanning Tree</strong> y el root lo eligió la MAC más baja: un switch de acceso. Haz que el <strong>CORE sea el root</strong> de ${A.name} (VLAN ${A.id}) y ${B.name} (VLAN ${B.id}) y que <strong>ACC1 sea el respaldo</strong>.`,
  goal:`CORE root, ACC1 respaldo y los pings de la lista funcionan. Vendors: ${vs}.`,
  guide:`<summary>Antes de empezar: cómo se resuelve este ticket</summary><ol class="pasos"><li><strong>Mira quién es el root hoy</strong> en cualquier switch: <code>show spanning-tree</code> (Juniper: <code>show spanning-tree bridge</code>). Fíjate en la Root ID y en qué puerto está bloqueado.</li><li><strong>CORE con prioridad 4096</strong>. En Cisco, un árbol por VLAN: pon las dos VLAN.</li><li><strong>ACC1 con prioridad 8192</strong>, para que sea el root si el CORE falla.</li><li><strong>Vuelve a mirar:</strong> ahora el puerto bloqueado (ámbar) debe quedar en el enlace entre ACC1 y ACC2, del lado de ACC2.</li></ol>${STPG}<p>Los pings que deben funcionar:</p><ul>${g}</ul>`};
 if(T.id==='lab4b')return{h:'Protege los puertos de usuario',tk:`Ticket #${T.tk} · prioridad media · de: Seguridad informática`,
  p:`"La semana pasada alguien conectó un switch de casa en una sala de reuniones y robó el root." El root ya está bien (CORE, con ACC1 de respaldo). Ahora protege la red: los <strong>4 puertos de PC</strong> como edge con <strong>BPDU guard</strong>, y <strong>root guard</strong> en los dos puertos del CORE hacia los pisos.`,
  goal:`Puertos de usuario protegidos, root guard en el CORE y los pings funcionan. Vendors: ${vs}.`,
  guide:`<summary>Antes de empezar</summary><ol class="pasos"><li><strong>Edge (PortFast):</strong> el puerto de una PC pasa a forwarding de inmediato, sin esperar a STP.</li><li><strong>BPDU guard:</strong> si por ese puerto llega un BPDU (alguien conectó un switch), el puerto se apaga.</li><li><strong>Root guard</strong> en el CORE hacia los pisos: ningún switch de abajo puede volverse root por ahí.</li><li><strong>Nunca</strong> pongas edge ni BPDU guard en un puerto entre switches: se apagaría.</li></ol>${STPG}<ul>${g}</ul>`};
 if(T.id==='lab4c')return{h:SC.exam?'Certificación: parte práctica':'A ciegas: Spanning Tree completo',tk:`Ticket #${T.tk} · prioridad alta · de: Arquitectura de red`,
  p:`Triángulo CORE, ACC1 y ACC2 con un enlace redundante entre los pisos. Deja Spanning Tree como en producción: <strong>CORE root</strong> de las VLAN ${A.id} y ${B.id} (4096), <strong>ACC1 respaldo</strong> (8192), los <strong>4 puertos de PC</strong> como edge con BPDU guard y <strong>root guard</strong> en los dos puertos del CORE hacia los pisos.${SC.exam?' Sin pistas.':' Sin guía ni pistas.'}`,
  goal:`Diseño completo y los pings funcionan. Vendors: ${vs}.`,guide:`<summary>Modo a ciegas: qué cuenta</summary><p>Solo el objetivo y los pings. Si te atoras, regresa a TK-4001 y TK-4002.</p>`};
 if(T.id==='tsh4')return{h:'Troubleshooting: el árbol torcido',tk:`Ticket #${T.tk} · prioridad ALTA · de: Mesa de ayuda`,
  p:`"Desde el fin de semana la red de ${A.name} y ${B.name} va lenta y el NOC ve cambios de topología." La regla de la casa: CORE root (4096) en las dos VLAN, ACC1 respaldo (8192). Hay <strong>3 fallas</strong>: al menos dos son de Spanning Tree.`,
  goal:`Las 3 fallas corregidas y los pings funcionan. Vendors: ${vs}.`,
  guide:`<summary>Antes de empezar: cómo se diagnostica STP</summary><ol class="pasos"><li><strong>¿Quién es el root?</strong> En cualquier switch, la Root ID. Si no es el CORE, busca quién tiene la prioridad más baja.</li><li><strong>En Cisco, VLAN por VLAN:</strong> cada VLAN tiene su propio árbol; puede estar bien en una y mal en la otra.</li><li><strong>¿Dónde está el bloqueo?</strong> Debe quedar en el enlace ACC1–ACC2. Si bloquea un uplink al CORE, algo está mal.</li><li>Luego lo de siempre: puertos arriba y trunks con las VLAN.</li></ol>${STPG}<ul>${g}</ul>`};
 if(T.id==='tsh4b')return{h:'Troubleshooting: la plantilla equivocada',tk:`Ticket #${T.tk} · prioridad ALTA · de: NOC`,
  p:`"Anoche un técnico aplicó la plantilla de puertos de usuario a todo un switch de piso, incluido el uplink." Ese piso sigue en línea gracias al enlace redundante, pero va por el camino largo. Además alguien movió la prioridad de un switch de acceso. Hay <strong>3 fallas</strong>.`,
  goal:`Las 3 fallas corregidas y los pings funcionan. Vendors: ${vs}.`,
  guide:`<summary>Antes de empezar</summary><ol class="pasos"><li><strong>Busca puertos apagados</strong> entre switches: <code>show interfaces status</code> (err-disabled), <code>show interface brief</code>, <code>show interfaces terse</code>.</li><li><strong>BPDU guard en un uplink</strong> lo apaga en cuanto llega el primer BPDU del otro switch. Quítalo; en Cisco, después haz <code>shutdown</code> y <code>no shutdown</code> para sacarlo de err-disabled.</li><li><strong>Revisa el root</strong> como en TK-4050.</li></ol>${STPG}<ul>${g}</ul>`};
 if(T.id==='plab')return{h:'Examen de ubicación: lab práctico',tk:`Lab de ubicación · ${VEND[T.sws[0].vendor].label}`,
  p:`Dos switches <strong>${VEND[T.sws[0].vendor].label}</strong> en blanco. ${A.name} (VLAN ${A.id}) y ${B.name} (VLAN ${B.id}) tienen una PC en cada switch. Crea las dos VLAN con su nombre en los dos switches, pon cada PC en su VLAN y deja el enlace entre ellos como trunk con las dos. Sin pistas: así se ve si ya sabes configurar.`,
  goal:'Los pings de la lista funcionan. Necesitas 80 o más: cada ping fallido resta 5.',guide:`<summary>Qué cuenta</summary><p>Es el mismo trabajo del lab a ciegas de la Zona 1. Se califica el resultado: que los pings funcionen. Escribe <code>?</code> si olvidas un comando; equivocarte de comando no resta.</p>`};
 if(T.id==='lab1c')return{h:'Tres switches: el edificio',tk:`Ticket #${T.tk} · prioridad media · de: Gerencia de TI`,
  p:`"Ya tenemos el edificio completo: un CORE en el site y un switch de acceso en cada piso." Los tres switches están <strong>en blanco</strong>. ${A.name} (VLAN ${A.id}) y ${B.name} (VLAN ${B.id}) tienen una PC en cada piso. Crea las dos VLAN en los <strong>tres</strong> switches (también en el CORE, aunque no tenga PCs), pon cada PC en su VLAN y deja los dos enlaces hacia el CORE como trunk con las dos VLAN.`,
  goal:`Los pings de la lista funcionan entre pisos. Vendors: ${vs}.`,
  guide:`<summary>Antes de empezar: cómo se resuelve este ticket</summary><ol class="pasos"><li><strong>El CORE también necesita las VLAN:</strong> aunque no tenga PCs, el tráfico de ACC1 a ACC2 pasa por él. Una VLAN que no existe en el CORE no cruza.</li><li><strong>En ACC1 y ACC2:</strong> crea las VLAN, pon el puerto de cada PC en access en su VLAN y el uplink como trunk con las dos.</li><li><strong>En el CORE:</strong> crea las VLAN y pon <em>los dos</em> puertos hacia los pisos como trunk con las dos VLAN.</li><li><strong>Revisa</strong> con <code>show vlan brief</code> / <code>show vlan</code> / <code>show vlans</code> y con <code>show interfaces trunk</code> (Cisco). En Aruba no olvides <code>no shutdown</code>; en Juniper, <code>commit</code>; en EXOS, <code>show vlan</code> y <code>show ports</code>; en VOSS, <code>show vlan members</code>.</li><li><strong>Prueba:</strong><ul>${g}</ul></li></ol>${SHOWT}`};
 if(T.id==='tsh1b')return{h:'Troubleshooting: el edificio',tk:`Ticket #${T.tk} · prioridad ALTA · de: Mesa de ayuda`,
  p:`"${A.name} y ${B.name} no se ven entre pisos." Ayer funcionaba; en la noche alguien hizo cambios en el CORE y en los pisos. Hay <strong>4 fallas</strong> de capa 1 y capa 2 repartidas en los tres switches. Encuéntralas con <code>show</code>, corrígelas y comprueba con los pings.`,
  goal:`Las 4 fallas corregidas y los pings de la lista funcionan. Vendors: ${vs}.`,
  guide:`<summary>Antes de empezar: cómo se busca una falla en tres switches</summary><ol class="pasos"><li><strong>Divide el camino:</strong> PC → ACC → CORE → ACC → PC. Revisa tramo por tramo.</li><li><strong>En cada switch:</strong> ¿el puerto está arriba? (<code>show interfaces status</code>) ¿en la VLAN correcta? ¿la VLAN existe? ¿el uplink es trunk y la deja pasar?</li><li><strong>No olvides el CORE:</strong> si le falta una VLAN o un trunk no la deja pasar, ningún piso la ve.</li><li>Cada pista dice <em>dónde</em> buscar y cuesta 10 puntos.</li></ol>${SHOWT}<p>Los pings que deben funcionar:</p><ul>${g}</ul>`};
 if(T.id==='lab3c')return{h:'Ventana de cambios: nativa 999 y poda',tk:`Cambio #${T.tk} · ventana: domingo 2:00 a 4:00 · de: Seguridad informática`,
  p:`La red de ${A.name} (VLAN ${A.id}) y ${B.name} (VLAN ${B.id}) <strong>funciona</strong>, pero no cumple las reglas: los trunks usan la VLAN 1 como nativa y el CORE deja bajar la VLAN ${T.C.id} (${T.C.name}) a los pisos. Corrígelo en producción: crea la <strong>VLAN 999 NATIVA</strong> en los tres switches, pon la nativa 999 en los <strong>4 extremos</strong> de trunk y quita la ${T.C.id} de los trunks del CORE. Al final, todo debe seguir funcionando.`,
  goal:`Las 9 tareas de la lista hechas y los pings funcionan. Vendors: ${vs}.`,
  guide:`<summary>Antes de empezar: cómo se hace un cambio en producción</summary><ol class="pasos"><li><strong>Primero prueba que todo funciona</strong> (los pings): así sabes que lo que se rompa después lo rompiste tú.</li><li><strong>Crea la VLAN 999</strong> en los tres switches antes de usarla como nativa.</li><li><strong>Cambia la nativa enlace por enlace:</strong> los dos extremos de un trunk, luego el siguiente. Mientras un enlace tenga nativas distintas, lo que viaja sin etiqueta se mezcla.</li><li><strong>Poda en el CORE:</strong> solo ${A.id} y ${B.id} hacia los pisos. En Cisco reescribe la lista; en Aruba <code>no vlan trunk allowed ${T.C.id}</code>; en Juniper borra ese miembro; en EXOS <code>configure vlan ${T.C.name} delete ports …</code>; en VOSS <code>vlan members remove ${T.C.id} …</code>.</li><li><strong>Verifica y vuelve a probar</strong> con los pings. En el trabajo, si algo falla, se regresa al plan anterior (rollback) antes de que acabe la ventana.</li></ol>${SHOWT3}<p>Los pings que deben seguir funcionando:</p><ul>${g}</ul>`};
 if(T.id==='tsh3b')return{h:'Troubleshooting: el reporte de auditoría',tk:`Ticket #${T.tk} · prioridad ALTA · de: Auditoría y Mesa de ayuda`,
  p:`"Seguridad encontró una nativa distinta en un trunk y la mesa de ayuda tiene quejas de ${A.name} y ${B.name}." Las reglas de la casa: trunks solo con ${A.id} y ${B.id}, nativa 999 en los dos extremos, la ${T.C.id} (${T.C.name}) no sale del CORE, y el CORE con IP en cada VLAN. Hay <strong>4 fallas</strong>.`,
  goal:`Las 4 fallas corregidas y los pings de la lista funcionan. Vendors: ${vs}.`,
  guide:`<summary>Antes de empezar: el método</summary><ol class="pasos"><li><strong>Ping primero</strong> para ver qué VLAN y qué tramo fallan.</li><li><strong>Las 3 preguntas</strong> en cada trunk: ¿trunk en los dos lados? ¿permitida y activa? ¿misma nativa?</li><li><strong>Luego capa 1 y capa 3:</strong> ¿puertos arriba? ¿la IP de las PCs y del CORE es de su red? ¿la SVI está encendida?</li><li>Cada pista dice dónde buscar y cuesta 10 puntos.</li></ol>${SHOWT3}<p>Los pings que deben funcionar:</p><ul>${g}</ul>`};
 if(T.id==='pro1')return{h:'Incidente P1: la red completa',tk:`Incidente #${T.tk} · prioridad CRÍTICA · de: Dirección`,
  p:`"Lunes 8:05. Nadie de ${A.name} ni de ${B.name} trabaja: no se ven entre pisos y no llegan al core." El fin de semana tocaron la red y nadie documentó nada. Hay <strong>4 fallas</strong> repartidas entre capa 1, capa 2 y capa 3 (puertos, VLAN, trunks, IP de las PCs y del CORE). Encuéntralas solo con <code>show</code>, <code>ipconfig</code> y <code>ping</code>.`,
  goal:`Las 4 fallas corregidas y los pings de la lista funcionan. Vendors: ${vs}.`,guide:PROG};
 if(T.id==='pro2')return{h:'Incidente P1: auditoría de trunks',tk:`Incidente #${T.tk} · prioridad CRÍTICA · de: Seguridad informática`,
  p:`"Auditoría externa mañana a las 9:00." La regla de la casa: trunks con <strong>solo</strong> las VLAN ${A.id} y ${B.id}, nativa <strong>999</strong> en los dos extremos, y la VLAN ${T.C.id} (${T.C.name}) <strong>nunca</strong> sale del CORE. Hoy hay <strong>4 fallas</strong>: unas rompen pings y otras solo se ven leyendo la configuración. Encuéntralas todas.`,
  goal:`Las 4 fallas corregidas y los pings de la lista funcionan. Vendors: ${vs}.`,guide:PROG};
 if(T.id==='pro3')return{h:'Piso nuevo desde cero',tk:`Proyecto #${T.tk} · entrega hoy · de: Gerencia de TI`,
  p:`"Llegaron tres switches nuevos para el piso de ${A.name} (VLAN ${A.id}) y ${B.name} (VLAN ${B.id})." Los tres vienen <strong>en blanco</strong>. Déjalos listos con las reglas de la casa: las VLAN con su nombre, cada PC en su VLAN, trunks con <strong>solo</strong> ${A.id} y ${B.id}, nativa <strong>999 (NATIVA)</strong> en los dos extremos, la VLAN ${T.C.id} (${T.C.name}) creada en el CORE pero sin salir de él, y el CORE con IP en cada VLAN (${tnet(A)}2 y ${tnet(B)}2).`,
  goal:`Todo configurado según las reglas y los pings de la lista funcionan. Vendors: ${vs}.`,guide:PROG};
 if(T.id==='lab1b')return{h:'A ciegas: dos VLAN, dos switches',tk:`Ticket #${T.tk} · prioridad media · de: Gerencia`,
  p:`"Llegaron ${A.name} (VLAN ${A.id}) y ${B.name} (VLAN ${B.id}): una PC de cada área en cada piso." Los dos switches están <strong>en blanco</strong>. Crea las dos VLAN con su nombre, pon cada PC en su VLAN y deja el enlace entre switches como trunk con las dos. Sin guía ni pistas: como en el trabajo.`,
  goal:`Los pings de la lista funcionan. Vendors: ${vs}.`,guide:BLG('TK-1042 y TK-1050')};
 if(T.id==='lab2b'){const okAcc=T.sws.find(s=>s.name!==T.blank&&s.name!=='CORE').name;return{h:'A ciegas: dos áreas, tres switches',tk:`Ticket #${T.tk} · prioridad alta · de: Gerencia de ${A.name[0]+A.name.slice(1).toLowerCase()}`,
  p:`"Se abrió otro piso: ${A.name} (VLAN ${A.id}) y ${B.name} (VLAN ${B.id})." <strong>${T.blank}</strong> está en blanco; ${okAcc} y el CORE ya tienen la capa 2. Configura ${T.blank}, dale al CORE una IP en cada VLAN (${tnet(A)}2 y ${tnet(B)}2) y encuentra la PC que tiene mal su IP. Sin guía ni pistas.`,
  goal:`Los pings de la lista funcionan. Vendors: ${vs}.`,guide:BLG('TK-2001')}};
 if(T.id==='lab2'){const okAcc=T.sws.find(s=>s.name!==T.blank&&s.name!=='CORE').name;return{h:SC.exam?'Certificación: parte práctica':'Dos áreas, tres switches',tk:`Ticket #2001 · prioridad alta · de: Gerencia de ${A.name[0]+A.name.slice(1).toLowerCase()}`,
  p:`"Abrimos el segundo piso: ${A.name} (VLAN ${A.id}) y ${B.name} (VLAN ${B.id}) en dos switches de acceso conectados a un core." El CORE y ${okAcc} ya tienen la capa 2. Configura <strong>${T.blank}</strong> (las dos VLAN, los puertos de las PCs y el trunk), dale al <strong>CORE</strong> una IP en cada VLAN (${tnet(A)}2 y ${tnet(B)}2) y corrige la IP de <strong>${T.brokenPC}</strong>.${SC.exam?' Sin pistas ni guía.':''}`,
  goal:`Los pings de la lista funcionan. Vendors: ${vs}.`,
  guide:`<summary>Antes de empezar: cómo se resuelve este ticket</summary><ol class="pasos"><li><strong>Mira cómo está ${okAcc}:</strong> abre su consola y usa <code>show running-config</code> (o <code>show configuration</code> en Juniper y en EXOS). ${T.blank} debe quedar igual, pero con su propio vendor.</li><li><strong>En ${T.blank}:</strong> crea las VLAN ${A.id} (${A.name}) y ${B.id} (${B.name}), pon cada PC en su VLAN como access y haz el puerto hacia el CORE un trunk que permita las dos.</li><li><strong>En el CORE:</strong> crea la SVI de cada VLAN con su IP: ${tnet(A)}2/24 y ${tnet(B)}2/24.</li><li><strong>En ${T.brokenPC}:</strong> revisa <code>ipconfig</code>: su IP no es de su VLAN. Corrígela con <code>netsh</code>.</li><li><strong>Prueba</strong> con estos pings:<ul>${g}</ul></li></ol>${SHOWT}`}}
 if(T.id==='lab3'||T.id==='lab3b'){const C=T.C,blind=T.blind&&!SC.exam;return{h:SC.exam?'Certificación: parte práctica':blind?'A ciegas: los trunks del edificio':'Trunks con VLAN nativa y poda',tk:`Ticket #${T.tk} · prioridad alta · de: Seguridad informática`,
  p:`"Auditoría encontró trunks que dejan pasar <em>todas</em> las VLAN y usan la VLAN 1 como nativa. Eso se cierra hoy." ${A.name} (VLAN ${A.id}) y ${B.name} (VLAN ${B.id}) ya están en los switches de acceso, y el CORE tiene además la VLAN ${C.id} (${C.name}), que <strong>no debe salir del CORE</strong>. Configura los <strong>4 extremos de trunk</strong>: solo las VLAN ${A.id} y ${B.id}, y como nativa la <strong>VLAN 999 (NATIVA)</strong>, que debes crear en los tres switches.${SC.exam||blind?' Sin guía ni pistas: como en el trabajo.':''}`,
  goal:`Trunks con solo ${A.id},${B.id}, nativa 999 en ambos extremos y los pings de la lista funcionan. Vendors: ${vs}.`,
  guide:blind?`<summary>Modo a ciegas: qué cuenta</summary><p>Aquí no hay pasos, ni checklist, ni pistas: solo el objetivo y los pings. Es la prueba real de que sabes configurar un trunk sin copiar. Si te atoras, regresa al lab guiado (TK-3001) y vuelve.</p><p>Al terminar verás qué te faltó. Los comandos con error no restan.</p>`
  :`<summary>Antes de empezar: cómo se resuelve este ticket</summary><ol class="pasos"><li><strong>Crea la VLAN 999 con nombre NATIVA</strong> en los tres switches. No lleva PCs: solo existe para ser la nativa y que nada viaje sin etiqueta por la VLAN 1.</li><li><strong>En cada extremo de trunk</strong> (dos en el CORE, uno en cada acceso): modo trunk, permitidas <strong>solo ${A.id} y ${B.id}</strong>, y nativa 999.</li><li><strong>Ojo con Cisco:</strong> un trunk permite <em>todas</em> las VLAN por defecto. Si no escribes la lista, la ${C.id} se escapa. En Aruba los puertos vienen apagados: <code>no shutdown</code>.</li><li><strong>Revisa</strong> con <code>show interfaces trunk</code> (Cisco), <code>show interface brief</code> (Aruba) o <code>show ethernet-switching interfaces</code> (Juniper), <code>show vlan NATIVA</code> (EXOS) o <code>show interfaces gigabitEthernet vlan</code> (VOSS). La nativa debe ser la misma en los dos extremos.</li><li><strong>Prueba</strong> con los pings:<ul>${g}</ul></li></ol>${TRK3}`}}
 if(T.id==='tsh3')return{h:SC.exam?'Certificación: parte práctica':'Troubleshooting: los trunks del edificio',tk:`Ticket #${T.tk} · prioridad ALTA · de: Mesa de ayuda y Seguridad`,
  p:`"${A.name} y ${B.name} no se ven entre pisos y una parte no llega al core. Además, Seguridad reporta que la VLAN ${T.C.id} (${T.C.name}) aparece donde no debe." La regla de la casa: trunks con solo las VLAN ${A.id} y ${B.id}, nativa 999 en los dos extremos. Hay <strong>3 fallas</strong>: encuéntralas con <code>show</code>, corrígelas y comprueba con los pings.`,
  goal:`Las 3 fallas corregidas y los pings de la lista funcionan. Vendors: ${vs}.`,
  guide:`<summary>Antes de empezar: cómo se busca una falla de trunk</summary><ol class="pasos"><li><strong>Ping primero:</strong> si una VLAN cruza y la otra no por el mismo enlace, el problema es de ese trunk (lista de permitidas o nativa).</li><li><strong>Compara los dos extremos</strong> de cada trunk: modo, VLAN permitidas y nativa deben coincidir. Si la nativa no coincide, la VLAN que va sin etiqueta de un lado llega con etiqueta del otro y se pierde.</li><li><strong>Cisco te avisa:</strong> entre dos Cisco verás <code>%CDP-4-NATIVE_VLAN_MISMATCH</code>. Con Aruba o Juniper no hay aviso: tienes que comparar tú.</li><li><strong>Lo de Seguridad no se ve con ping:</strong> revisa qué VLAN lleva cada trunk del CORE.</li></ol>${SHOWT3}<p>Los pings que deben funcionar:</p><ul>${g}</ul>`};
 return{h:SC.exam?'Certificación: parte práctica':T.three?'Troubleshooting: la red del segundo piso':'Troubleshooting: VLANs entre dos switches',tk:`Ticket #${T.three?2050:1050} · prioridad ALTA · de: Mesa de ayuda`,
  p:`"Desde el lunes ${A.name} y ${B.name} se quejan: no se ven entre pisos${T.three?' y no llegan al core':''}." La red estaba funcionando y alguien movió algo. Hay <strong>3 fallas escondidas</strong>: encuéntralas con comandos <code>show</code> y <code>ipconfig</code>, corrígelas y comprueba con los pings.`,
  goal:`Las 3 fallas corregidas y los pings de la lista funcionan. Vendors: ${vs}.`,
  guide:`<summary>Antes de empezar: cómo se busca una falla</summary><ol class="pasos"><li><strong>Empieza por el síntoma:</strong> haz los pings de la lista y fíjate cuáles fallan. Eso te dice qué VLAN y qué parte de la red revisar.</li><li><strong>Revisa de abajo hacia arriba:</strong> ¿el puerto está arriba? (capa 1) ¿está en la VLAN correcta? ¿el trunk la deja pasar? ¿la VLAN existe en ese switch? (capa 2) ¿la IP y la máscara son de su red? (capa 3)</li><li><strong>Compara</strong> un switch que funciona con uno que no: la diferencia suele ser la falla.</li><li>Cada pista dice <em>dónde</em> buscar, no el comando, y cuesta 10 puntos.</li></ol>${SHOWT}<p>Los pings que deben funcionar:</p><ul>${g}</ul>`}}
window.LAB={
 goals(){return TP()&&T?T.goals.map((g,i)=>({from:g.from,to:g.to,ok:!!T.pinged[i]})):[]},
 start(cfg){if(cfg.kind==='topo'){SC={kind:'topo',topo:cfg.topo,seed:cfg.seed,vid:0,name:'',exam:true};document.body.classList.add('labexam');cur=null;reset();setKind(null,`${cfg.cert||'CERT'} · de: Mesa de ayuda`);drawSol();return}SC={kind:cfg.kind||'l2',vid:cfg.vid,name:cfg.name,exam:true};$('#v1').value=cfg.v1;$('#v2').value=cfg.v2;$('#v1').disabled=$('#v2').disabled=true;document.body.classList.add('labexam');
  setKind(cfg,`${cfg.cert||'CERT-1'} · de: ${cfg.label}`);cur=null;reset();drawSol()},
 stop(){if(!SC.exam)return;T=null;SC={kind:'l2',vid:10,name:'VENTAS',exam:false};$('#v1').disabled=$('#v2').disabled=false;document.body.classList.remove('labexam');setKind(null);cur=null;reset()},
 practice(cfg){if(SC.exam)return;if(cfg&&cfg.kind==='topo'){if(TP()&&T&&!done&&SC.topo===cfg.topo&&SC.seed===cfg.seed&&devs.some(d=>d.hist&&d.hist.length)){saveLab();return}SC={kind:'topo',topo:cfg.topo,seed:cfg.seed,vend:cfg.vend||null,vid:0,name:'',exam:false,free:!!cfg.free};cur=null;if(!loadLab())reset();setKind(null);drawSol();return}if(TP()){T=null;SC={kind:'l2',vid:10,name:'VENTAS',exam:false}}const kind=cfg&&cfg.kind||'l2',def=!cfg||!cfg.vid||cfg.vid===10;if(S1&&!done&&devs.some(d=>d.hist&&d.hist.length)&&SC.kind===kind&&SC.vid===(def?10:cfg.vid)&&SC.name===(def?'VENTAS':cfg.name)){saveLab();return}SC={kind,vid:def?10:cfg.vid,name:def?'VENTAS':cfg.name,exam:false};
  setKind(def?null:cfg);cur=null;if(!loadLab())reset();drawSol()},
 setOwnerCheck(fn){if(!OWNCHK&&typeof fn==='function')OWNCHK=fn},dbg(){if(!OWN())return null;return TP()?T.faults.map(f=>({k:f.k,sw:f.sw,pc:f.pc,slot:f.slot,v:f.v&&f.v.id,ok:faultFixed(f)})):null},solution(v){return OWN()||done?SOLF()[v]:null},solutions(){return OWN()||done?(TP()?tSolutions():null):null},preview(id,seed){const d=topoDef(id,seed);return{id,sws:d.sws.map(s=>({name:s.name,vendor:VLAB(s)})),A:d.A,B:d.B,C:d.C,blank:d.blank,broken:d.brokenPC,faults:d.faults.length}},scenario(){return TP()?{...SC,desc:`VLAN ${T.A.id} (${T.A.name}) y ${T.B.id} (${T.B.name})`}:{...SC}},vendors(){return TP()?T.sws.map(OSK):[OSK(S1),OSK(S2)]},
 passed(){return checks().filter(c=>c.ok).length+(TP()?Object.keys(T.pinged).length:0)},total(){return checks().length+(TP()?T.goals.length:0)},score:()=>labScore()};
for(const id of['#v1','#v2'])$(id).addEventListener('change',()=>{if(TP())return;const i=id==='#v1'?0:1,n=mkSwitch(i?'SW2':'SW1',$(id).value);if(L3())preL2(n);devs[i]=n;if(i)S2=n;else S1=n;if(cur.name===n.name)cur=n;done=false;$('#done').classList.remove('show');extCols();render()});

/* ---------- solutions ---------- */
const SOLF=()=>Object.assign(SOLF0(),SOLX());const SOLF0=()=>{const V=SC.vid,N=SC.name;if(L3()){const pc=`\n\n! PC-B:\n${PCHINT()}`;return{cisco:`! SW1 (en SW2 usa ${NET()}3)\nenable\nconfigure terminal\ninterface vlan ${V}\n ip address ${NET()}2 255.255.255.0\n no shutdown\n end\nwrite memory`+pc,aruba:`! SW1 (en SW2 usa ${NET()}3)\nconfigure terminal\ninterface vlan ${V}\n ip address ${NET()}2/24\n end\nwrite memory`+pc,juniper:`# SW1 (en SW2 usa ${NET()}3)\nconfigure\nset interfaces irb unit ${V} family inet address ${NET()}2/24\nset vlans ${N} l3-interface irb.${V}\ncommit`+pc}}return{cisco:`enable
configure terminal
vlan ${V}
 name ${N}
 exit
interface GigabitEthernet0/1
 switchport mode access
 switchport access vlan ${V}
 exit
interface GigabitEthernet0/24
 switchport mode trunk
 switchport trunk allowed vlan ${V}
 end
write memory`,aruba:`configure terminal
vlan ${V}
 name ${N}
 exit
interface 1/1/1
 no shutdown
 vlan access ${V}
 exit
interface 1/1/24
 no shutdown
 vlan trunk native 1
 vlan trunk allowed ${V}
 end
write memory`,juniper:`configure
set vlans ${N} vlan-id ${V}
set interfaces ge-0/0/1 unit 0 family ethernet-switching interface-mode access
set interfaces ge-0/0/1 unit 0 family ethernet-switching vlan members ${N}
set interfaces ge-0/0/23 unit 0 family ethernet-switching interface-mode trunk
set interfaces ge-0/0/23 unit 0 family ethernet-switching vlan members ${N}
commit`}};
let SOL=SOLF();
let OWNCHK=null;const OWN=()=>{try{return!!(OWNCHK&&OWNCHK())}catch(e){return false}};
const drawSol=()=>{if(!done&&!OWN()){$('#sol').innerHTML='';SOL={};return}if(TP()){const L=tSolutions();$('#sol').innerHTML=L.map(x=>`<div><h3>${esc(x.t)}</h3><pre>${esc(x.s)}</pre></div>`).join('');return}SOL=SOLF();$('#sol').innerHTML=Object.entries(SOL).map(([k,s])=>`<div><h3>${VLAB({vendor:k})}<button class="btn" data-copy="${k}">Copiar</button></h3><pre>${esc(s)}</pre></div>`).join('')};drawSol();
$('#sol').addEventListener('click',async e=>{const b=e.target.closest('[data-copy]');if(!b)return;try{await navigator.clipboard.writeText(SOL[b.dataset.copy]);b.textContent='Copiado'}catch{b.textContent='Selecciona el texto'}setTimeout(()=>b.textContent='Copiar',1600)});

/* ---------- 3D ---------- */
let G=null;
function win(){if(done)return;done=true;clearLab();drawSol();if(SC.exam){dispatchEvent(new CustomEvent('lab-done',{detail:{kind:SC.kind,exam:true,score:labScore(),err:LS.err,fails:LS.fails,ms:Date.now()-LS.t0,paste:LS.paste,mixed:TP()?new Set(T.sws.map(OSK)).size>1:OSK(S1)!==OSK(S2)}}));render();return}dispatchEvent(new CustomEvent('lab-done',{detail:{pro:TP()&&PRO(T.id),topo:TP()?T.id:null,kind:SC.kind,mixed:TP()?new Set(T.sws.map(OSK)).size>1:OSK(S1)!==OSK(S2),score:labScore(),err:LS.err,hints:LS.hints.size,fails:LS.fails,ms:Date.now()-LS.t0,paste:LS.paste}}));render();$('#done').classList.add('show');build3D();setTimeout(()=>$('#done').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}),300)}
function textTex(lines,w,h,bg,fg,size){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');if(bg){x.fillStyle=bg;x.fillRect(0,0,w,h)}x.fillStyle=fg;x.font=`500 ${size}px IBM Plex Mono, monospace`;x.textBaseline='top';lines.forEach((l,i)=>x.fillText(l,10,8+i*(size+6)));const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t}

function build3DT(){
  const box=$('#g3d');if(G){cancelAnimationFrame(G.raf);G.ro.disconnect();G.R.dispose();G.R.domElement.remove();G=null}
  if(!window.THREE){box.insertAdjacentHTML('beforeend','<p style="color:#fff;padding:20px">No se pudo cargar la vista 3D.</p>');return}
  const K=THREE,R=new K.WebGLRenderer({antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio,2));box.prepend(R.domElement);
  const sc=new K.Scene(),cam=new K.PerspectiveCamera(38,1,.1,200);sc.add(new K.HemisphereLight(0xdfe9f3,0x1a2026,.85));const dl=new K.DirectionalLight(0xffffff,.75);dl.position.set(6,12,10);sc.add(dl);
  const M=(c,o={})=>new K.MeshStandardMaterial(Object.assign({color:c,roughness:.7,metalness:.2},o)),V3=(x,y,z)=>new K.Vector3(x,y,z);
  const add=(g,m,x,y,z)=>{const o=new K.Mesh(g,m);o.position.set(x,y,z);sc.add(o);return o};
  const fl=add(new K.PlaneGeometry(60,30),M(0x222a31,{roughness:1}),0,0,0);fl.rotation.x=-Math.PI/2;
  const rk=M(0x15191d,{metalness:.6,roughness:.5});for(const x of[-2.7,2.7])for(const z of[-1.5,1.5])add(new K.BoxGeometry(.16,5.4,.16),rk,x,2.7,z);for(const y of[.08,5.4])add(new K.BoxGeometry(5.6,.14,3.2),rk,0,y,0);
  const P={},pp=[];
  T.sws.forEach((d,k)=>{const y=4.2-k*.75,v=VEND[d.vendor];add(new K.BoxGeometry(5,.44,2.7),M(VCOL(d),{metalness:.45,roughness:.45}),0,y,0);
    add(new K.PlaneGeometry(1.7,.34),new K.MeshBasicMaterial({map:textTex([d.name+'  '+VLAB(d)],512,100,null,d.vendor==='aruba'&&!d.os?'#1d252c':'#eef3f7',40),transparent:true}),-1.55,y,1.36);
    const pos=[];for(let i=1;i<=24;i++){const col=(i-1)%12,row=i<=12?0:1,x=-.45+col*.27,py=y+(row?-.09:.09);add(new K.BoxGeometry(.21,.14,.04),M(0x0a0c0e),x,py,1.36);pos[i]=V3(x,py,1.39)}
    P[d.name]={};for(const sl of Object.keys(SLOT[d.vendor])){const ph=SLOT[d.vendor][sl][2];P[d.name][sl]=pos[ph];if(T.att[d.name][PN(d,sl)]){const l=add(new K.BoxGeometry(.06,.03,.02),new K.MeshBasicMaterial({color:0x2cff8a}),pos[ph].x+.07,pos[ph].y+(ph<=12?.09:-.09),1.39);pp.push(l)}}});
  const PCP={};T.pcs.forEach((d,k)=>{const n=T.pcs.length,x=(k-(n-1)/2)*4.2,z=4.2,tm=M(0x6b5844,{roughness:.9});add(new K.BoxGeometry(3,.12,1.8),tm,x,2.0,z);for(const dx of[-1.35,1.35])for(const dz of[-.7,.7])add(new K.BoxGeometry(.1,2,.1),tm,x+dx,1,z+dz);
    add(new K.BoxGeometry(1.7,1.05,.08),M(0x14181c),x,2.75,z-.3);add(new K.PlaneGeometry(1.56,.92),new K.MeshBasicMaterial({map:textTex([d.name,d.ip,'ping OK'],512,300,'#0b1a12','#5fe39a',40)}),x,2.75,z-.255);PCP[d.name]=V3(x,2.3,z-.6)});
  const tube=(pts,col)=>{const c=new K.CatmullRomCurve3(pts);sc.add(new K.Mesh(new K.TubeGeometry(c,60,.04,8,false),M(col,{roughness:.5})));return c};
  const C={};
  for(const d of T.pcs){const a=PCP[d.name],b=P[d.sw][d.slot];C[d.name]=tube([a,V3(a.x*.8,1.6,3.2),V3(b.x+(a.x>0?.6:-.6),b.y-.3,2.2),V3(b.x,b.y,1.8),b],0x2f7bf2)}
  for(const l of T.links){const a=P[l.a][l.as],b=P[l.b][l.bs];C[l.a+'|'+l.b]=tube([a,V3(a.x+.5,a.y,1.9),V3(a.x+1.1,(a.y+b.y)/2,2.2),V3(b.x+.5,b.y,1.9),b],0xf2b705)}
  const swPath=(s1,s2)=>{const q=[[s1]],seen=new Set([s1]);while(q.length){const pth=q.shift(),x=pth[pth.length-1];if(x===s2)return pth;for(const l of T.links){const y=l.a===x?l.b:l.b===x?l.a:null;if(y&&!seen.has(y)){seen.add(y);q.push(pth.concat(y))}}}return[s1]};
  const routes=T.goals.map(g=>{const src=pcByName(g.from),dst=T.pcs.find(p=>p.ip===g.to),dsw=dst?dst.sw:'CORE',path=swPath(src.sw,dsw),pts=[...C[src.name].getPoints(40)];
    for(let i=0;i+1<path.length;i++){const l=T.links.find(l=>(l.a===path[i]&&l.b===path[i+1])||(l.b===path[i]&&l.a===path[i+1])),c=C[l.a+'|'+l.b].getPoints(30);pts.push(...(l.a===path[i]?c:c.reverse()))}
    if(dst)pts.push(...C[dst.name].getPoints(40).reverse());return pts});
  const pk=routes.map(()=>{const m=new K.Mesh(new K.SphereGeometry(.11,16,12),new K.MeshBasicMaterial({color:0xffffff}));sc.add(m);return m});
  const st={th:.2,ph:1.1,r:20,auto:!matchMedia('(prefers-reduced-motion:reduce)').matches,tgt:V3(0,2.6,1.5)},ptrs=new Map();let pd=0;
  R.domElement.addEventListener('pointerdown',e=>{ptrs.set(e.pointerId,[e.clientX,e.clientY]);st.auto=false;R.domElement.setPointerCapture(e.pointerId)});
  R.domElement.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;const[px,py]=ptrs.get(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);if(ptrs.size===1){st.th-=(e.clientX-px)*.008;st.ph=Math.max(.35,Math.min(1.5,st.ph-(e.clientY-py)*.006))}else if(ptrs.size===2){const[a,b]=[...ptrs.values()],dd=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)st.r=Math.max(8,Math.min(34,st.r*(pd/dd)));pd=dd}});
  const up=e=>{ptrs.delete(e.pointerId);pd=0};R.domElement.addEventListener('pointerup',up);R.domElement.addEventListener('pointercancel',up);
  R.domElement.addEventListener('wheel',e=>{e.preventDefault();st.r=Math.max(8,Math.min(34,st.r*(1+e.deltaY*.001)))},{passive:false});
  const ro=new ResizeObserver(()=>{const w=box.clientWidth,h=box.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()});ro.observe(box);
  const loop=now=>{if(st.auto)st.th=.2+Math.sin(now/5000)*.5;cam.position.set(st.tgt.x+st.r*Math.sin(st.ph)*Math.sin(st.th),st.tgt.y+st.r*Math.cos(st.ph),st.tgt.z+st.r*Math.sin(st.ph)*Math.cos(st.th));cam.lookAt(st.tgt);
    pk.forEach((m,i)=>{const r=routes[i],full=r.concat(r.slice().reverse()),f=((now/4600)+i/pk.length)%1;m.position.copy(full[Math.floor(f*(full.length-1))]);m.material.color.setHex(i%2?0xffc61a:0x7fb6ff)});
    pp.forEach((l,i)=>l.material.color.setHex(Math.sin(now/90+i*1.7)>-.2?0x2cff8a:0x0c4020));R.render(sc,cam);G.raf=requestAnimationFrame(loop)};
  G={R,ro,raf:0};G.raf=requestAnimationFrame(loop)}
const loadThree=()=>window.THREE?Promise.resolve():(window.__thr||(window.__thr=new Promise(r=>{const x=document.createElement('script');x.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';x.onload=r;x.onerror=r;document.head.appendChild(x)})));
function build3D(){if(!window.THREE&&!window.__thrTried){window.__thrTried=1;loadThree().then(build3D);return}if(TP())return build3DT();
  const box=$('#g3d');if(G){cancelAnimationFrame(G.raf);G.ro.disconnect();G.R.dispose();G.R.domElement.remove();G=null}
  if(!window.THREE){box.insertAdjacentHTML('beforeend','<p style="color:#fff;padding:20px">No se pudo cargar la vista 3D.</p>');return}
  const T=THREE,R=new T.WebGLRenderer({antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio,2));box.prepend(R.domElement);
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.1,200);
  sc.add(new T.HemisphereLight(0xdfe9f3,0x1a2026,.85));const dl=new T.DirectionalLight(0xffffff,.75);dl.position.set(6,12,10);sc.add(dl);
  const M=(c,o={})=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.7,metalness:.2},o));
  const add=(g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);sc.add(o);return o};
  const fl=add(new T.PlaneGeometry(60,30),M(0x222a31,{roughness:1}),0,0,0);fl.rotation.x=-Math.PI/2;
  const rk=M(0x15191d,{metalness:.6,roughness:.5});
  for(const x of[-2.7,2.7])for(const z of[-1.5,1.5])add(new T.BoxGeometry(.16,5.4,.16),rk,x,2.7,z);
  for(const y of[.08,5.4])add(new T.BoxGeometry(5.6,.14,3.2),rk,0,y,0);
  for(const x of[-2.55,2.55])add(new T.BoxGeometry(.12,5.2,.05),M(0x2a3036,{metalness:.7}),x,2.7,1.45);
  const pp=[];
  function sw(d,y){const v=VEND[d.vendor];add(new T.BoxGeometry(5,.44,2.7),M(VCOL(d),{metalness:.45,roughness:.45}),0,y,0);
    const lb=add(new T.PlaneGeometry(1.7,.34),new T.MeshBasicMaterial({map:textTex([d.name+'  '+VLAB(d)],512,100,null,d.vendor==='aruba'&&!d.os?'#1d252c':'#eef3f7',40),transparent:true}),-1.55,y,1.36);
    const pos=[];for(let i=1;i<=24;i++){const col=(i-1)%12,row=i<=12?0:1,x=-.45+col*.27,py=y+(row?-.09:.09);add(new T.BoxGeometry(.21,.14,.04),M(0x0a0c0e),x,py,1.36);pos[i]=new T.Vector3(x,py,1.39)}
    for(const i of[v.phys.pc,v.phys.up]){const l=add(new T.BoxGeometry(.06,.03,.02),new T.MeshBasicMaterial({color:0x2cff8a}),pos[i].x+.07,pos[i].y+(i<=12?.09:-.09),1.39);pp.push(l)}
    return{pos,v}}
  const A=sw(S1,3.3),B=sw(S2,2.62);
  function pcAt(x,d,ok){const tm=M(0x6b5844,{roughness:.9});add(new T.BoxGeometry(3,.12,1.8),tm,x,2.0,1.6);for(const dx of[-1.35,1.35])for(const dz of[.85,2.35])add(new T.BoxGeometry(.1,2,.1),tm,x+dx,1,dz);
    add(new T.BoxGeometry(1.7,1.05,.08),M(0x14181c),x,2.75,1.3);add(new T.BoxGeometry(.12,.5,.12),M(0x3a4148),x,2.25,1.3);
    add(new T.PlaneGeometry(1.56,.92),new T.MeshBasicMaterial({map:textTex([d.name+'  C:\\>ping '+d.peer,'Reply from '+d.peer+':','  bytes=32 time=1ms TTL=128','Reply from '+d.peer+':','  bytes=32 time=1ms TTL=128'],512,300,'#0b1a12','#5fe39a',30)}),x,2.75,1.345);
    add(new T.BoxGeometry(.5,.9,1),M(0x2b3138),x+1.05,2.51,1.6);return new T.Vector3(x+1.05,2.3,1.1)}
  const pa=pcAt(-7.2,PCA),pb=pcAt(7.2,PCB);
  const V3=(x,y,z)=>new T.Vector3(x,y,z);
  const ca=new T.CatmullRomCurve3([pa,V3(-5.8,1.5,1.9),V3(-3.4,1.9,2.2),V3(A.pos[A.v.phys.pc].x-.3,A.pos[A.v.phys.pc].y-.2,2.0),V3(A.pos[A.v.phys.pc].x,A.pos[A.v.phys.pc].y,1.8),A.pos[A.v.phys.pc]]);
  const pB=B.pos[B.v.phys.pc],cb=new T.CatmullRomCurve3([pb,V3(5.8,1.5,1.9),V3(3.6,1.7,2.3),V3(.8,1.9,2.25),V3(pB.x,pB.y-.25,1.9),pB]);
  const ta=A.pos[A.v.phys.up],tb=B.pos[B.v.phys.up],ct=new T.CatmullRomCurve3([ta,V3(ta.x,ta.y,1.8),V3(ta.x+.7,(ta.y+tb.y)/2,2.1),V3(tb.x,tb.y,1.8),tb]);
  for(const[c,col]of[[ca,0x2f7bf2],[cb,0x2f7bf2],[ct,0xf2b705]])sc.add(new T.Mesh(new T.TubeGeometry(c,80,.045,8,false),M(col,{roughness:.5})));
  const seg=(pts,col)=>pts.map(p=>({p,col}));const lin=(a,b,n)=>Array.from({length:n},(_,i)=>a.clone().lerp(b,i/(n-1)).add(V3(0,0,.06)));
  const path=[...seg(ca.getPoints(90),0x4f9bff),...seg(lin(A.pos[A.v.phys.pc],ta,26),0xe9eef2),...seg(ct.getPoints(50),0xffc61a),...seg(lin(tb,pB,26),0xe9eef2),...seg(cb.getPoints(110).reverse(),0x4f9bff)];
  const full=path.concat(path.slice().reverse());
  const pk=[0,1,2].map(()=>{const m=new T.Mesh(new T.SphereGeometry(.1,16,12),new T.MeshBasicMaterial({color:0xffffff}));sc.add(m);return m});
  const st={th:.35,ph:1.15,r:17,auto:!matchMedia('(prefers-reduced-motion:reduce)').matches,tgt:V3(0,2.4,0)};
  const ptrs=new Map();let pd=0;
  R.domElement.addEventListener('pointerdown',e=>{ptrs.set(e.pointerId,[e.clientX,e.clientY]);st.auto=false;R.domElement.setPointerCapture(e.pointerId)});
  R.domElement.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;const[px,py]=ptrs.get(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);
    if(ptrs.size===1){st.th-=(e.clientX-px)*.008;st.ph=Math.max(.35,Math.min(1.5,st.ph-(e.clientY-py)*.006))}
    else if(ptrs.size===2){const[a,b]=[...ptrs.values()],dd=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)st.r=Math.max(7,Math.min(30,st.r*(pd/dd)));pd=dd}});
  const up=e=>{ptrs.delete(e.pointerId);pd=0};R.domElement.addEventListener('pointerup',up);R.domElement.addEventListener('pointercancel',up);
  R.domElement.addEventListener('wheel',e=>{e.preventDefault();st.r=Math.max(7,Math.min(30,st.r*(1+e.deltaY*.001)))},{passive:false});
  const ro=new ResizeObserver(()=>{const w=box.clientWidth,h=box.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()});ro.observe(box);
  let t0=performance.now();
  const loop=now=>{const dt=(now-t0)/1000;t0=now;if(st.auto)st.th=.35+Math.sin(now/5000)*.45;
    cam.position.set(st.tgt.x+st.r*Math.sin(st.ph)*Math.sin(st.th),st.tgt.y+st.r*Math.cos(st.ph),st.tgt.z+st.r*Math.sin(st.ph)*Math.cos(st.th));cam.lookAt(st.tgt);
    pk.forEach((m,i)=>{const f=((now/4200)+i/3)%1,q=full[Math.floor(f*(full.length-1))];m.position.copy(q.p);m.material.color.setHex(q.col)});
    pp.forEach((l,i)=>{l.material.color.setHex(Math.sin(now/90+i*1.7)>-.2?0x2cff8a:0x0c4020)});
    R.render(sc,cam);G.raf=requestAnimationFrame(loop)};
  G={R,ro,raf:0};G.raf=requestAnimationFrame(loop);
}
/* PacketPath · Spanning Tree en el simulador (Zona 4). Se carga después de lab.js y comparte su ámbito global. */
const STPZ=id=>/^(lab4|lab4b|lab4c|tsh4|tsh4b)$/.test(id);
const stpMacN=sw=>sw.bmac||((([...sw.name].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7))%200)+20);
const stpMac=(sw,v)=>{const b=[0x00,0x1a,0x2b,0x00,0x0a,stpMacN(sw)];return v==='cisco'?[0,2,4].map(k=>(b[k]*256+b[k+1]).toString(16).padStart(4,'0')).join('.'):b.map(x=>x.toString(16).padStart(2,'0')).join(':')};
function stpOf(sw){
 if(sw.vendor==='juniper'){const r=sw.act.rstp||{};return{on:!r.disable,prio:()=>r.prio??32768,edge:n=>!!(r.edge||{})[n],bg:n=>!!r.bpdub&&!!(r.edge||{})[n],rg:n=>!!(r.nrp||{})[n],mode:'RSTP'}}
 const s=(sw.stp=sw.stp||{}),acc=n=>((sw.ifs[n]||{}).mode==='access');
 const edge=n=>!!((s.edge||{})[n]||(sw.vendor==='cisco'&&s.pfdef&&acc(n)));
 return{on:s.on!==false,prio:v=>sw.vendor==='cisco'?((s.vprio||{})[v]??32768):(s.prio??32768),edge,bg:n=>!!((s.bg||{})[n]||(sw.vendor==='cisco'&&s.bgdef&&edge(n))),rg:n=>!!(s.rg||{})[n],mode:sw.vendor==='cisco'?'rstp':'MSTP'}}
const stpOn=()=>TP()&&T&&(STPZ(T.id)||LAGZ(T.id));
/* Puerto apagado por BPDU guard: tiene BPDU guard y del otro lado hay un switch que manda BPDU */
function stpErr(sw,n){if(!stpOn())return false;const a=T.att[sw.name][n];if(!a||!a.sw)return false;const o=swByName(a.sw);return stpOf(sw).bg(n)&&stpOf(o).on}
function stpSetPrio(sw,vs,p){if(sw.vendor==='juniper'){const r=(sw.act.rstp=sw.act.rstp||{});if(p==null)delete r.prio;else r.prio=p;return}const s=(sw.stp=sw.stp||{});if(sw.vendor==='cisco'){s.vprio=s.vprio||{};for(const v of vs){if(p==null)delete s.vprio[v];else s.vprio[v]=p}}else{if(p==null)delete s.prio;else s.prio=p}}
function stpSetPort(sw,n,k,on){if(sw.vendor==='juniper'){const r=(sw.act.rstp=sw.act.rstp||{}),m={edge:'edge',rg:'nrp'}[k];if(k==='bg'){(r.edge=r.edge||{});if(on){r.edge[n]=true;r.bpdub=true}return}const o=(r[m]=r[m]||{});if(on)o[n]=true;else delete o[n];return}
 const s=(sw.stp=sw.stp||{}),o=(s[k]=s[k]||{});if(on)o[n]=true;else delete o[n]}
/* Árbol de una VLAN: root, puerto raíz de cada switch y rol de cada puerto entre switches */
function stpTree(V){const sws=T.sws.filter(s=>eff(s).vlans[V]&&stpOnV(s,V));if(!sws.length)return null;
 const key=s=>[stpOf(s).prio(V),stpMacN(s)],cmp=(a,b)=>a[0]-b[0]||a[1]-b[1];
 const root=sws.slice().sort((a,b)=>cmp(key(a),key(b)))[0];
 const L=[],seenL=new Set();for(const l of T.links){const a=swByName(l.a),b=swByName(l.b);if(!sws.includes(a)||!sws.includes(b))continue;const pa0=PN(a,l.as),pb0=PN(b,l.bs);if(!tLinkUp(a,pa0))continue;const ca=carry(a,pa0,V),cb=carry(b,pb0,V);if(!ca||ca!==cb)continue;const pa=lagLogical(a,pa0),pb=lagLogical(b,pb0),kk=a.name+pa+'|'+b.name+pb;if(seenL.has(kk))continue;seenL.add(kk);L.push({a,b,pa,pb})}
 const dist=new Map([[root,0]]);let ch=true;while(ch){ch=false;for(const l of L)for(const[x,y]of[[l.a,l.b],[l.b,l.a]])if(dist.has(x)&&(!dist.has(y)||dist.get(x)+1<dist.get(y))){dist.set(y,dist.get(x)+1);ch=true}}
 const role={},rp={};
 for(const s of sws){if(s===root||!dist.has(s))continue;const c=[];for(const l of L){if(l.a===s&&dist.has(l.b)&&dist.get(l.b)+1===dist.get(s))c.push({p:l.pa,n:l.b,np:l.pb});if(l.b===s&&dist.has(l.a)&&dist.get(l.a)+1===dist.get(s))c.push({p:l.pb,n:l.a,np:l.pa})}
  c.sort((x,y)=>cmp(key(x.n),key(y.n))||ports(s.vendor).indexOf(x.p)-ports(s.vendor).indexOf(y.p));if(c[0]){rp[s.name]=c[0].p;role[s.name+'|'+c[0].p]='Root'}}
 for(const l of L){const ra=role[l.a.name+'|'+l.pa],rb=role[l.b.name+'|'+l.pb];if(ra==='Root'){role[l.b.name+'|'+l.pb]='Desg';continue}if(rb==='Root'){role[l.a.name+'|'+l.pa]='Desg';continue}
  const da=[dist.get(l.a)??99,...key(l.a)],db=[dist.get(l.b)??99,...key(l.b)],aw=da[0]-db[0]||da[1]-db[1]||da[2]-db[2];
  role[l.a.name+'|'+l.pa]=aw<0?'Desg':'Altn';role[l.b.name+'|'+l.pb]=aw<0?'Altn':'Desg'}
 return{root,rp,role,dist}}
function stpBlocked(sw,n,V){if(!stpOn())return false;const t=stpTree(V);return!!t&&t.role[sw.name+'|'+lagLogical(sw,n)]==='Altn'}
const stpUserV=()=>[T.A.id,T.B.id];
/* ---- show ---- */
const RL={Root:['Root','FWD','Root','Forwarding','ROOT'],Desg:['Desg','FWD','Designated','Forwarding','DESG'],Altn:['Altn','BLK','Alternate','Blocking','ALT']};
function stpPorts(sw,V){const t=stpTree(V)||{role:{}},o=[],E=eff(sw),seen=new Set();for(const n of ports(sw.vendor)){const a=T.att[sw.name][n];if(!a||!tLinkUp(sw,n))continue;const i=E.ifs[n];if(!i||!(i.mode==='trunk'?allows(i,V):i.access===V))continue;const ln=lagLogical(sw,n);if(seen.has(ln))continue;seen.add(ln);o.push({n:ln,r:a.pc?'Desg':(t.role[sw.name+'|'+ln]||'Desg'),edge:stpOf(sw).edge(n)})}return o}
function stpShowC(sw,V){const s=stpOf(sw),t=stpTree(V);if(!eff(sw).vlans[V])return['','Spanning tree instance(s) for vlan '+V+' does not exist.'];if(!t)return['No spanning tree instance exists.'];
 const isR=t.root===sw,rp=t.rp[sw.name],P=s.prio(V),RP=stpOf(t.root).prio(V);
 return['','VLAN'+String(V).padStart(4,'0'),'  Spanning tree enabled protocol rstp',`  Root ID    Priority    ${RP+V}`,`             Address     ${stpMac(t.root,'cisco')}`,...(isR?['             This bridge is the root']:[`             Cost        ${4*(t.dist.get(sw)||0)}`,`             Port        ${ports('cisco').indexOf(rp)+1} (${rp})`]),'             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec','',`  Bridge ID  Priority    ${P+V}  (priority ${P} sys-id-ext ${V})`,`             Address     ${stpMac(sw,'cisco')}`,'             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec','',
  'Interface           Role Sts Cost      Prio.Nbr Type','------------------- ---- --- --------- -------- --------------------------------',...stpPorts(sw,V).map(p=>{const R=RL[p.r];return shortIf(p.n).padEnd(20)+R[0]+' '+R[1]+' '+'4'.padEnd(10)+('128.'+(ports('cisco').indexOf(p.n)+1)).padEnd(9)+'P2p'+(p.edge?' Edge':'')+(s.rg(p.n)?' (root guard)':'')})]}
function stpShowA(sw){const s=stpOf(sw);if(!s.on)return['Spanning tree status          : Disabled'];const V=T.A.id,t=stpTree(V);if(!t)return['Spanning tree status          : Enabled'];const isR=t.root===sw;
 return['','Spanning tree status          : Enabled Protocol: MSTP','MST0','  Root ID    Priority    : '+stpOf(t.root).prio(V),'             MAC-Address : '+stpMac(t.root,'aruba'),...(isR?['             This bridge is the root']:['             Root port   : '+t.rp[sw.name],'             Root cost   : '+20000*(t.dist.get(sw)||0)]),'             Hello time(in seconds):2  Max Age(in seconds):20','','  Bridge ID  Priority    : '+s.prio(V),'             MAC-Address : '+stpMac(sw,'aruba'),'',
  'Port         Role           State      Cost       Priority   Type','------------ -------------- ---------- ---------- ---------- ----------',...stpPorts(sw,V).map(p=>{const R=RL[p.r];return p.n.padEnd(13)+R[2].padEnd(15)+R[3].padEnd(11)+'20000'.padEnd(11)+'128'.padEnd(11)+'P2P'+(p.edge?' Edge':'')})]}
function stpShowJb(sw){const s=stpOf(sw);if(!s.on)return['','STP bridge parameters','  Spanning tree is disabled'];const V=T.A.id,t=stpTree(V);if(!t)return[];const isR=t.root===sw,f=x=>stpOf(x).prio(V)+'.'+stpMac(x,'juniper');
 return['','STP bridge parameters','Routing instance name               : GLOBAL','Context ID                          : 0','Enabled protocol                    : RSTP','  Root ID                           : '+f(t.root),...(isR?[]:['  Root cost                         : '+20000*(t.dist.get(sw)||0),'  Root port                         : '+t.rp[sw.name]]),'  Hello time                        : 2 seconds','  Maximum age                       : 20 seconds','  Local parameters','    Bridge ID                       : '+f(sw)]}
function stpShowJi(sw){const V=T.A.id,t=stpTree(V);if(!t)return[];return['','Spanning tree interface parameters for instance 0','','Interface    Port ID    Designated      Designated         Port    State  Role','                         port ID        bridge ID          Cost',...stpPorts(sw,V).map(p=>{const R=RL[p.r],id='128:'+(ports('juniper').indexOf(p.n)+1);return(p.n+'.0').padEnd(13)+id.padEnd(11)+id.padEnd(8)+(stpOf(t.root).prio(V)+'.'+stpMac(t.root,'juniper').replace(/:/g,'')).padEnd(22)+'20000'.padEnd(8)+R[1].padEnd(7)+R[4]+(p.edge?' (edge)':'')})]}
const noStp=()=>[{t:'[tutor] En este lab no hay enlaces redundantes: Spanning Tree se practica en los labs de la Zona 4.',c:'tut'}];
/* ---- comandos ---- */
const vl=l=>parseList(l)||[];
const okPrio=p=>/^\d+$/.test(p)&&+p<=61440&&+p%4096===0;
function cRootPrim(sw,vs,sec){for(const v of vs){let p=sec?28672:24576;if(!sec){const t=stpTree(v);if(t&&t.root!==sw){const rp=stpOf(t.root).prio(v);if(rp<=p)p=Math.max(0,rp-4096)}}stpSetPrio(sw,[v],p)}}
const C_STP_SHOW=[['show spanning-tree',sw=>stpOn()?[].concat(...Object.keys(eff(sw).vlans).map(Number).filter(v=>v!==1&&v!==999||stpUserV().includes(v)).filter(v=>stpUserV().includes(v)).map(v=>stpShowC(sw,v))):noStp()],
 ['show spanning-tree vlan <vid>',(sw,[v])=>stpOn()?stpShowC(sw,+v):noStp()],
 ['show spanning-tree root',sw=>stpOn()?['','                                        Root    Hello Max Fwd','Vlan                   Root ID          Cost    Time  Age Dly  Root Port','---------------- -------------------- --------- ----- --- ---  ------------',...stpUserV().map(v=>{const t=stpTree(v);if(!t)return'';const R=t.root;return('VLAN'+String(v).padStart(4,'0')).padEnd(17)+(String(stpOf(R).prio(v)+v)+' '+stpMac(R,'cisco')).padEnd(21)+String(4*(t.dist.get(sw)||0)).padStart(9)+'    2   20  15  '+(t.root===sw?'':shortIf(t.rp[sw.name]||''))})]:noStp()]];
function swapShow(arr,news){for(let i=arr.length-1;i>=0;i--)if(/^show spanning-tree/.test(arr[i][0]))arr.splice(i,1);arr.push(...news)}
swapShow(CIS.user,C_STP_SHOW);swapShow(CIS.priv,C_STP_SHOW);
CIS.config.push(['spanning-tree mode rapid-pvst',sw=>{(sw.stp=sw.stp||{}).mode='rapid-pvst'}],['spanning-tree mode mst',()=>[{t:'[tutor] En los labs de NetCorp los Cisco usan Rapid PVST+ (el modo por defecto). Déjalo en rapid-pvst.',c:'tut'}]],
 ['spanning-tree vlan <vlist> priority <word>',(sw,[l,p])=>{if(!okPrio(p))return[{t:'% Bridge Priority must be in increments of 4096.',c:'err'},{t:'% Allowed values are: 0 4096 8192 12288 16384 20480 24576 28672 32768 36864 40960 45056 49152 53248 57344 61440',c:'err'}];stpSetPrio(sw,vl(l),+p)}],
 ['no spanning-tree vlan <vlist> priority',(sw,[l])=>{stpSetPrio(sw,vl(l),null)}],
 ['spanning-tree vlan <vlist> root primary',(sw,[l])=>{cRootPrim(sw,vl(l),false)}],['spanning-tree vlan <vlist> root secondary',(sw,[l])=>{cRootPrim(sw,vl(l),true)}],
 ['spanning-tree portfast default',sw=>{(sw.stp=sw.stp||{}).pfdef=true}],['spanning-tree portfast edge default',sw=>{(sw.stp=sw.stp||{}).pfdef=true}],['spanning-tree portfast bpduguard default',sw=>{(sw.stp=sw.stp||{}).bgdef=true}],['spanning-tree portfast edge bpduguard default',sw=>{(sw.stp=sw.stp||{}).bgdef=true}]);
const bgMsg=(sw,n)=>stpErr(sw,n)?[`%SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on port ${n} with BPDU Guard enabled. Disabling port.`,`%PM-4-ERR_DISABLE: bpduguard error detected on ${shortIf(n)}, putting ${shortIf(n)} in err-disable state`]:undefined;
const onIfs=(sw,f)=>{const L=sw.ctx.range||[sw.ctx.if];let o=[];for(const n of L){const r=f(n);if(r)o=o.concat(r)}return o.length?o:undefined};
CIS['config-if'].push(['spanning-tree portfast',sw=>onIfs(sw,n=>{stpSetPort(sw,n,'edge',true);if((sw.ifs[n]||{}).mode==='trunk')return['%Warning: portfast should only be enabled on ports connected to a single','host. Connecting hubs, concentrators, switches, bridges, etc... to this','interface  when portfast is enabled, can cause temporary bridging loops.']})],['spanning-tree portfast edge',sw=>onIfs(sw,n=>{stpSetPort(sw,n,'edge',true)})],['no spanning-tree portfast',sw=>onIfs(sw,n=>{stpSetPort(sw,n,'edge',false)})],
 ['spanning-tree bpduguard enable',sw=>onIfs(sw,n=>{stpSetPort(sw,n,'bg',true);return bgMsg(sw,n)})],['no spanning-tree bpduguard enable',sw=>onIfs(sw,n=>{stpSetPort(sw,n,'bg',false)})],['spanning-tree bpduguard disable',sw=>onIfs(sw,n=>{stpSetPort(sw,n,'bg',false)})],
 ['spanning-tree guard root',sw=>onIfs(sw,n=>{stpSetPort(sw,n,'rg',true)})],['no spanning-tree guard root',sw=>onIfs(sw,n=>{stpSetPort(sw,n,'rg',false)})]);
const A_STP_SHOW=[['show spanning-tree',sw=>stpOn()?stpShowA(sw):noStp()],['show spanning-tree detail',sw=>stpOn()?stpShowA(sw):noStp()]];
swapShow(ARU.priv,A_STP_SHOW);swapShow(ARU.config,A_STP_SHOW);
ARU.config.push(['spanning-tree',sw=>{(sw.stp=sw.stp||{}).on=true}],['no spanning-tree',sw=>{(sw.stp=sw.stp||{}).on=false;return[{t:'[tutor] Ojo: sin Spanning Tree, un enlace redundante forma un bucle.',c:'tut'}]}],['spanning-tree mode mstp',()=>{}],
 ['spanning-tree priority <word>',(sw,[m])=>{if(!/^\d+$/.test(m)||+m>15)return[{t:'Invalid input: '+m,c:'err'},{t:'[tutor] En AOS-CX la prioridad es un multiplicador de 0 a 15 (x 4096). Por ejemplo: spanning-tree priority 1 = 4096.',c:'tut'}];stpSetPrio(sw,[],+m*4096)}],['no spanning-tree priority',sw=>{stpSetPrio(sw,[],null)}]);
ARU['config-if'].push(['spanning-tree port-type admin-edge',sw=>onIfs(sw,n=>{stpSetPort(sw,n,'edge',true)})],['no spanning-tree port-type',sw=>onIfs(sw,n=>{stpSetPort(sw,n,'edge',false)})],['spanning-tree port-type admin-network',sw=>onIfs(sw,n=>{stpSetPort(sw,n,'edge',false)})],
 ['spanning-tree bpdu-guard',sw=>onIfs(sw,n=>{stpSetPort(sw,n,'bg',true);if(stpErr(sw,n))return['Port '+n+' disabled: BPDU guard']})],['no spanning-tree bpdu-guard',sw=>onIfs(sw,n=>{stpSetPort(sw,n,'bg',false)})],
 ['spanning-tree root-guard',sw=>onIfs(sw,n=>{stpSetPort(sw,n,'rg',true)})],['no spanning-tree root-guard',sw=>onIfs(sw,n=>{stpSetPort(sw,n,'rg',false)})]);
for(let i=J_OP.length-1;i>=0;i--)if(/^show spanning-tree/.test(J_OP[i][0]))J_OP.splice(i,1);
J_OP.push(['show spanning-tree bridge',sw=>stpOn()?stpShowJb(sw):noStp()],['show spanning-tree interface',sw=>stpOn()?stpShowJi(sw):noStp()]);
/* Juniper: set protocols rstp … (lo llama jPath) */
function jRstpPath(toks){const b=kw(toks[1],['rstp']);if(b===undefined)return{inc:1};if(!b)return{err:1,tut:'En los EX con ELS se usa protocols rstp.'};if(toks.length===2)return{rstp:{}};
 const c=kw(toks[2],['bridge-priority','interface','bpdu-block-on-edge','disable']);if(!c)return{err:2};
 if(c==='bpdu-block-on-edge')return{rstp:{bpdub:true}};if(c==='disable')return{rstp:{dis:true}};
 if(c==='bridge-priority'){const v=toks[3];if(v===undefined)return{rstp:{prioDel:true}};const n=/^\d+k$/i.test(v)?parseInt(v)*1024:+v;if(!(n>=0&&n<=61440&&n%4096===0))return{err:3,msg:'value is not within range',tut:'Se escribe en múltiplos de 4k: 0, 4k, 8k … 60k.'};return{rstp:{prio:n}}}
 const ifn=normIf('juniper',toks[3]||'');if(!toks[3])return{inc:1};if(!ifn)return{err:3,msg:`invalid interface type in '${toks[3]}'`};if(toks.length===4)return{rstp:{rif:ifn}};
 const d=kw(toks[4],['edge','no-root-port','cost']);if(!d)return{err:4};if(d==='cost')return{err:4,tut:'En los labs no hace falta cambiar el costo.'};return{rstp:{rif:ifn,[d==='edge'?'edge':'nrp']:true}}}
function jRstpApply(C,r,set){const R=C.rstp=C.rstp||{};const x=r.rstp;if(set&&x.prioDel)return[{t:'missing argument.',c:'err'}];
 if(set){if(x.prio!==undefined)R.prio=x.prio;if(x.bpdub)R.bpdub=true;if(x.dis)R.disable=true;if(x.rif){if(x.edge)(R.edge=R.edge||{})[x.rif]=true;if(x.nrp)(R.nrp=R.nrp||{})[x.rif]=true}}
 else{if(x.prio!==undefined||x.prioDel)delete R.prio;if(x.bpdub)delete R.bpdub;if(x.dis)delete R.disable;if(x.rif){if(x.edge&&R.edge)delete R.edge[x.rif];else if(x.nrp&&R.nrp)delete R.nrp[x.rif];else{if(R.edge)delete R.edge[x.rif];if(R.nrp)delete R.nrp[x.rif]}}if(!Object.keys(x).length)C.rstp={}}}
function jRstpLines(cfg){const R=cfg.rstp||{},o=[];if(R.disable)o.push('set protocols rstp disable');if(R.prio!==undefined)o.push('set protocols rstp bridge-priority '+(R.prio/1024)+'k');if(R.bpdub)o.push('set protocols rstp bpdu-block-on-edge');for(const n of Object.keys(R.edge||{}))o.push(`set protocols rstp interface ${n} edge`);for(const n of Object.keys(R.nrp||{}))o.push(`set protocols rstp interface ${n} no-root-port`);return o}
function jRstpTree(cfg){const L=jRstpLines(cfg);if(!L.length)return[];const R=cfg.rstp||{},I=n=>' '.repeat(n*4),o=['protocols {',I(1)+'rstp {'];if(R.disable)o.push(I(2)+'disable;');if(R.prio!==undefined)o.push(I(2)+'bridge-priority '+(R.prio/1024)+'k;');const ifs=[...new Set(Object.keys(R.edge||{}).concat(Object.keys(R.nrp||{})))];for(const n of ifs){o.push(I(2)+'interface '+n+' {');if((R.edge||{})[n])o.push(I(3)+'edge;');if((R.nrp||{})[n])o.push(I(3)+'no-root-port;');o.push(I(2)+'}')}if(R.bpdub)o.push(I(2)+'bpdu-block-on-edge;');o.push(I(1)+'}','}');return o}
JT.protocols={d:'Protocolos',next:{rstp:{d:'Rapid Spanning Tree',next:{'bridge-priority':{d:'Prioridad del bridge',arg:{n:'<0..60k>',d:'Múltiplos de 4k; el menor gana el root'}},interface:{d:'Opciones por interfaz',arg:{n:'<interfaz>',d:'Por ejemplo ge-0/0/1',list:()=>ports('juniper'),next:{edge:{d:'Puerto de usuario (edge)'},'no-root-port':{d:'Root guard: nunca será root port'}}}},'bpdu-block-on-edge':{d:'BPDU guard en los puertos edge'}}}}};
/* run-config de Cisco y Aruba */
function cStpRun(sw){const s=sw.stp||{},o=['spanning-tree mode rapid-pvst'];if(s.pfdef)o.push('spanning-tree portfast edge default');if(s.bgdef)o.push('spanning-tree portfast edge bpduguard default');const by={};for(const[v,p]of Object.entries(s.vprio||{}))(by[p]=by[p]||[]).push(+v);for(const[p,vs]of Object.entries(by))o.push('spanning-tree vlan '+rangeStr(vs)+' priority '+p);return o.concat(['!'])}
function cStpIf(sw,n){const s=sw.stp||{},o=[];if((s.edge||{})[n])o.push(' spanning-tree portfast');if((s.bg||{})[n])o.push(' spanning-tree bpduguard enable');if((s.rg||{})[n])o.push(' spanning-tree guard root');return o}
function aStpRun(sw){const s=sw.stp||{};if(!stpOn())return[];const o=[];if(s.on!==false)o.push('spanning-tree');if(s.prio!==undefined)o.push('spanning-tree priority '+(s.prio/4096));return o}
function aStpIf(sw,n){const s=sw.stp||{},o=[];if((s.edge||{})[n])o.push('    spanning-tree port-type admin-edge');if((s.bg||{})[n])o.push('    spanning-tree bpdu-guard');if((s.rg||{})[n])o.push('    spanning-tree root-guard');return o}
/* ================= Spanning Tree en Extreme: EXOS (stpd s0) y VOSS/Fabric Engine (RSTP o MSTP por boot flag) =================
   EXOS 33: s0 trae MSTP CIST de fábrica; en los labs ya viene en dot1w (RSTP). La VLAN debe estar ligada a s0
   (configure stpd s0 add vlan X ports all) o STP no la protege. BPDU guard = edge-safeguard + bpdu-restrict;
   root guard = restricted-role. VOSS: el modo se cambia con boot config flags spanning-tree-mode y aplica al reiniciar;
   edge-port y bpduguard por interfaz. VOSS no tiene root guard. */
const xStp=sw=>(sw.stp=sw.stp||{});
const xBound=(sw,V)=>V===1||(xStp(sw).bind||[]).includes(V);
const stpOnV=(s,V)=>stpOf(s).on&&!(s.os==='exos'&&!xBound(s,V));
const bidHex=(p,sw)=>{const h=p.toString(16).padStart(4,'0');return h.slice(0,2)+':'+h.slice(2)+':'+stpMac(sw,'aruba')};
const stpRole=(sw,n,V)=>{const t=stpTree(V);const a=T.att[sw.name][n];if(!a||!tLinkUp(sw,n)&&!stpErr(sw,n))return null;if(stpErr(sw,n))return'Dis';if(a.pc)return'Desg';return(t&&t.role[sw.name+'|'+lagLogical(sw,n)])||'Desg'};
function exStpd(sw){const s=xStp(sw),V=T.A.id,t=stpTree(V),m=s.mode||'mstp',isR=!t||t.root===sw,P=stpOf(sw).prio(V),R=t?t.root:sw,rp=t&&t.rp[sw.name],c=t?20000*(t.dist.get(sw)||0):0;
 const bind=[1,...(s.bind||[])].map(id=>xvName(sw,id)).join(', ');
 return[`Stpd: s0\t\tStp: ${s.on===false?'DISABLED':'ENABLED'}\t\tNumber of Ports: 24`,'Rapid Root Failover: Disabled',`Operational Mode: ${m==='dot1w'?'802.1W':m==='dot1d'?'802.1D':'MSTP'}\t\t\tDefault Binding Mode: 802.1D`,...(m==='mstp'?['MSTI Instance: \tCIST']:[]),'802.1Q Tag: (none)','Ports: 1-24','Participating Vlans: '+bind,'Auto-bind Vlans: Default',`Bridge Priority            : ${P}\t\tBridge Priority Mode: 802.1t`,`Operational Bridge Priority: ${P}\t\tExtended System Identifier: 0`,'BridgeID \t\t   : '+bidHex(P,sw),'Designated root \t   : '+bidHex(stpOf(R).prio(V),R),...(m==='mstp'?['CIST Root \t\t   : '+bidHex(stpOf(R).prio(V),R),'CIST Regional Root \t   : '+bidHex(P,sw),`External RootPathCost      : ${c} \tInternal RootPathCost: 0`]:[`RootPathCost               : ${c}`]),'Root Port   : '+(isR||!rp?'----':dPort('exos',rp)),'MaxAge      : 20s\tHelloTime     : 2s\tForwardDelay     : 15s','CfgBrMaxAge : 20s \tCfgBrHelloTime: 2s\tCfgBrForwardDelay: 15s',...(m==='mstp'?['RemainHopCount: 20\tCfgMaxHopCount: 20']:[]),'Topology Change Time           : 35s\t\tHold time        : 1s','Topology Change Detected       : FALSE\t\tTopology Change  : FALSE','Number of Topology Changes     : 0','Time Since Last Topology Change: 0s','Backup Root               : Off   \tBackup Root Activated  : FALSE','New Root Trap             : On     \tTopology Change Trap   : Off',' Tx Hold Count             : 6'].map(l=>l.replace(/\t/g,'    '))}
function exStpdPorts(sw){const s=xStp(sw),V=T.A.id,t=stpTree(V),m=s.mode||'mstp',S=stpOf(sw),o=['Port     Mode   State      Cost  Flags     Priority Port ID Designated Bridge'];let n0=0;
 for(const n of pPorts(sw)){const a=T.att[sw.name][n];if(!a)continue;const Lg=typeof lagOn==='function'&&lagOn()&&lagOfPort(sw,n);if(Lg&&lagUp(sw,n)&&sw.ifs[Lg.name].master&&sw.ifs[Lg.name].master!==n)continue;const r=stpRole(sw,n,V);if(!r)continue;n0++;const nb=a.sw?swByName(a.sw):null,ed=S.edge(n),bg=S.bg(n);
  const desB=r==='Desg'||!nb?sw:nb,f=[r==='Dis'?'d':'e',{Root:'R',Desg:'D',Altn:'A',Dis:'-'}[r],ed?'e':'a',ed||!nb?'e':'p',r==='Root'?'a':r==='Desg'&&nb?'p':'-',nb?(nb.vendor==='juniper'||nb.os||nb.vendor==='cisco'?'w':'m'):'-','-',bg?'G':(s.esg||{})[n]?'S':'-',m==='mstp'&&nb?'B':'-',S.rg(n)?'r':'-'].join('');
  o.push(dPort('exos',n).padEnd(7)+'802.1D '+(r==='Dis'?'DISABLED':r==='Altn'?'BLOCKING':'FORWARDING').padEnd(11)+'20000 '+f+' 128      '+('80'+iNum(n).toString(16).padStart(2,'0')).padEnd(8)+bidHex(stpOf(desB).prio(V),desB))}
 return o.concat(['','Total Ports: '+n0,'',' ------------------------- Flags: ----------------------------','1:                e=Enable, d=Disable','2: (Port role)    R=Root, D=Designated, A=Alternate, B=Backup, M=Master','3: (Config type)  b=broadcast, p=point-to-point, e=edge, a=auto','4: (Oper. type)   b=broadcast, p=point-to-point, e=edge','5:                p=proposing, a=agree','6: (partner mode) d = 802.1d, w = 802.1w, m = mstp','7:                i = edgeport inconsistency','8:                S = edgeport safe guard active','                  s = edgeport safe guard configured but inactive','8:                G = edgeport safe guard bpdu restrict active in 802.1w and mstp','                  g = edgeport safe guard bpdu restrict active in 802.1d','9:                B = Boundary, I = Internal','10:               r = restricted role, t = active role'])}
const xsp=f=>(sw,a)=>{if(!stpOn())return noStp();return f(sw,a)};
const xPrio=p=>{p=+p;if(!(p>=0&&p<=65535))return null;return Math.min(61440,Math.round(p/4096)*4096)};
const xPortsSet=(sw,pl,k,on)=>{for(const n of xpList(pl))stpSetPort(sw,n,k,on)};
const xEsg=(sw,pl,on)=>{const s=xStp(sw);s.esg=s.esg||{};for(const n of xpList(pl)){if(on)s.esg[n]=true;else{delete s.esg[n];stpSetPort(sw,n,'bg',false)}}};
const xBgMsg=(sw,pl)=>xpList(pl).filter(n=>stpErr(sw,n)).map(n=>`<Warn:STP.Port.BPDURestrictTrig> Port ${dPort('exos',n)} disabled by BPDU restrict on STPD s0`);
EXO.x.push(['show stpd',xsp(sw=>['Name   Tag  Flags    Ports Bridge ID               Designated Root         Rt Port  Rt Cost','s0     0000 D'+(xStp(sw).mode==='mstp'||!xStp(sw).mode?'M':'R')+'----  24    '+bidHex(stpOf(sw).prio(T.A.id),sw)+' '+(t=>bidHex(stpOf(t?t.root:sw).prio(T.A.id),t?t.root:sw))(stpTree(T.A.id))])],['show stpd s0',xsp(sw=>exStpd(sw))],['show stpd s0 ports',xsp(sw=>exStpdPorts(sw))],['show s0 ports',xsp(sw=>exStpdPorts(sw))],
 ['configure stpd s0 mode dot1w',xd(sw=>{xStp(sw).mode='dot1w'})],['configure stpd s0 mode mstp cist',xd(sw=>{xStp(sw).mode='mstp'})],['configure stpd s0 mode dot1d',xd(sw=>{xStp(sw).mode='dot1d';return[xTu('802.1D es el STP clásico: converge en 30-50 s. En los labs usamos dot1w (RSTP).')]})],
 ['configure stpd s0 priority <num>',xd((sw,[p])=>{const v=xPrio(p);if(v===null)return xErr(`Error: Invalid priority value ${p}.`);stpSetPrio(sw,[],v);if(v!==+p)return[`Info: priority rounded to ${v} (802.1t mode).`]})],
 ['configure stpd s0 add vlan <word> ports all',xd((sw,[n])=>{const v=xvFind(sw,n);if(!v)return xErr(`Error: VLAN "${n}" does not exist.`);const s=xStp(sw);s.bind=[...new Set([...(s.bind||[]),v.id])]})],
 ['enable stpd s0 auto-bind vlan <word>',xd((sw,[n])=>{const v=xvFind(sw,n);if(!v)return xErr(`Error: VLAN "${n}" does not exist.`);const s=xStp(sw);s.bind=[...new Set([...(s.bind||[]),v.id])]})],
 ['configure stpd s0 delete vlan <word> ports all',xd((sw,[n])=>{const v=xvFind(sw,n);if(!v)return xErr(`Error: VLAN "${n}" does not exist.`);const s=xStp(sw);s.bind=(s.bind||[]).filter(x=>x!==v.id)})],
 ['enable stpd',xd(sw=>{xStp(sw).on=true})],['enable stpd s0',xd(sw=>{xStp(sw).on=true})],['disable stpd',xd(sw=>{xStp(sw).on=false;return[xTu('Sin STP un enlace redundante forma un bucle.')]})],['disable stpd s0',xd(sw=>{xStp(sw).on=false;return[xTu('Sin STP un enlace redundante forma un bucle.')]})],
 ['configure stpd s0 ports link-type edge <xp>',xd((sw,[p])=>{xPortsSet(sw,p,'edge',true)})],['configure stpd s0 ports link-type auto <xp>',xd((sw,[p])=>{xPortsSet(sw,p,'edge',false)})],['configure stpd s0 ports link-type point-to-point <xp>',xd((sw,[p])=>{xPortsSet(sw,p,'edge',false)})],['configure stpd s0 ports link-type broadcast <xp>',xd((sw,[p])=>{xPortsSet(sw,p,'edge',false)})],
 ['configure stpd s0 ports link-type edge <xp> edge-safeguard enable',xd((sw,[p])=>{xPortsSet(sw,p,'edge',true);xEsg(sw,p,true)})],
 ['configure stpd s0 ports link-type edge <xp> edge-safeguard enable bpdu-restrict',xd((sw,[p])=>{xPortsSet(sw,p,'edge',true);xEsg(sw,p,true);xPortsSet(sw,p,'bg',true);return xBgMsg(sw,p)})],
 ['configure stpd s0 ports edge-safeguard enable <xp>',xd((sw,[p])=>{xEsg(sw,p,true)})],['configure stpd s0 ports edge-safeguard enable <xp> bpdu-restrict',xd((sw,[p])=>{xEsg(sw,p,true);xPortsSet(sw,p,'bg',true);return xBgMsg(sw,p)})],['configure stpd s0 ports edge-safeguard disable <xp>',xd((sw,[p])=>{xEsg(sw,p,false)})],
 ['configure stpd s0 ports bpdu-restrict enable <xp>',xd((sw,[p])=>{const s=xStp(sw),L=xpList(p);if(L.some(n=>!(s.esg||{})[n]))return xErr('Error: Edge safeguard must be enabled on the port before configuring BPDU restrict.','Primero: configure stpd s0 ports edge-safeguard enable '+p);xPortsSet(sw,p,'bg',true);return xBgMsg(sw,p)})],['configure stpd s0 ports bpdu-restrict disable <xp>',xd((sw,[p])=>{xPortsSet(sw,p,'bg',false)})],
 ['configure stpd s0 ports restricted-role enable <xp>',xd((sw,[p])=>{if(xpList(p).some(n=>stpOf(sw).edge(n)))return xErr('Error: Restricted role cannot be enabled on edge ports.');xPortsSet(sw,p,'rg',true)})],['configure stpd s0 ports restricted-role disable <xp>',xd((sw,[p])=>{xPortsSet(sw,p,'rg',false)})]);
/* ---- VOSS ---- */
const vMode=sw=>xStp(sw).mode||'mstp';
const vNeed=(sw,m)=>vMode(sw)===m?null:xErr("% Invalid input detected at '^' marker.",`Este switch corre ${vMode(sw).toUpperCase()}. El modo se cambia con boot config flags spanning-tree-mode ${m}, save config y reset.`);
function vRstpStatus(sw){const V=T.A.id,t=stpTree(V),R=t?t.root:sw,rp=t&&t.rp[sw.name];return[...vTime(),'='.repeat(67),'                     RSTP Status Information','='.repeat(67),'Designated Root                : '+bidHex(stpOf(R).prio(V),R),'Stp Root Cost                  : '+(t?20000*(t.dist.get(sw)||0):0),'Stp Root Port                  : '+(rp&&R!==sw?vP(rp):'cpp'),'Stp Max Age                    : 20 seconds','Stp Hello Time                 : 2 seconds','Stp Forward Delay Time         : 15 seconds']}
function vRstpConfig(sw){const P=stpOf(sw).prio(T.A.id);return[...vTime(),'='.repeat(67),'                     RSTP Configurations','='.repeat(67),'Rstp Module Status             : '+(stpOf(sw).on?'Enabled':'Disabled'),'Priority                       : '+P+' (0x'+P.toString(16)+')','Stp Version                    : Rstp Mode','Bridge Max Age                 : 20 seconds','Bridge Hello Time              : 2 seconds','Bridge Forward Delay Time      : 15 seconds','Tx Hold Count                  : 6','PathCost Default Type          : 32-bit']}
function vRstpRole(sw){const V=T.A.id,o=[...vTime(),'='.repeat(80),'                           RSTP Port Roles and States','='.repeat(80),'Port-Index  Port-Role    Port-State   PortSTPStatus  PortOperStatus','-'.repeat(80)];
 for(const n of pPorts(sw)){const r=stpRole(sw,n,V),up=r&&r!=='Dis';o.push(vP(n).padEnd(11)+(r?{Root:'Root',Desg:'Designated',Altn:'Alternate',Dis:'Disabled'}[r]:'Disabled').padEnd(13)+(r==='Root'||r==='Desg'?'Forwarding':'Discarding').padEnd(13)+'Enabled'.padEnd(15)+(up?'Enabled':'Disabled'))}return o}
function vMstpConfig(sw){const P=stpOf(sw).prio(T.A.id);return[...vTime(),'='.repeat(100),'                              MSTP Configurations','='.repeat(100),'Mstp Module Status            : Enabled','Number of Msti Supported      : 64','Cist Bridge priority          : '+P+' (0x'+P.toString(16)+')','Stp Version                   : Mstp Mode','Cist Bridge Max Age           : 20 seconds','Cist Bridge Forward Delay     : 15 seconds','Tx Hold Count                 : 6','PathCost Default Type         : 32-bit','Max Hop Count                 : 2000','Msti Config Id Selector       : 0','Msti Region Name              : '+stpMac(sw,'aruba'),'Msti Region Version           : 0']}
function vBpdu(sw){return[...vTime(),'='.repeat(64),'                       BPDU Guard Configuration','='.repeat(64),'Port       BPDU Guard  Timeout  Timer Count  Port State','-'.repeat(64),...pPorts(sw).filter(n=>stpOf(sw).bg(n)).map(n=>vP(n).padEnd(11)+'Enabled'.padEnd(12)+'120'.padEnd(9)+'0'.padEnd(13)+(stpErr(sw,n)?'Disabled':'Enabled'))]}
const V_STP=[['show spanning-tree rstp status',xsp(sw=>vNeed(sw,'rstp')||vRstpStatus(sw))],['show spanning-tree rstp config',xsp(sw=>vNeed(sw,'rstp')||vRstpConfig(sw))],['show spanning-tree rstp port role',xsp(sw=>vNeed(sw,'rstp')||vRstpRole(sw))],['show spanning-tree mstp config',xsp(sw=>vNeed(sw,'mstp')||vMstpConfig(sw))],['show spanning-tree bpduguard',xsp(sw=>vBpdu(sw))],['show boot config flags',sw=>['flags spanning-tree-mode '+(xStp(sw).next||vMode(sw))]]];
for(const m of['user','priv','config'])VSS[m].push(...V_STP);
VSS.config.push(['boot config flags spanning-tree-mode rstp',sw=>{xStp(sw).next='rstp';sw.dirty=true;return['Warning: Please save the configuration and reboot the switch','         for this to take effect.']}],['boot config flags spanning-tree-mode mstp',sw=>{xStp(sw).next='mstp';sw.dirty=true;return['Warning: Please save the configuration and reboot the switch','         for this to take effect.']}],
 ['spanning-tree rstp priority <num>',(sw,[p])=>{const e=vNeed(sw,'rstp');if(e)return e;if(+p>61440||+p%4096)return xErr('Error: Priority should be a multiple of 4096 (0-61440)');stpSetPrio(sw,[],+p);sw.dirty=true}],['spanning-tree mstp priority <num>',(sw,[p])=>{const e=vNeed(sw,'mstp');if(e)return e;if(+p>61440||+p%4096)return xErr('Error: Priority should be a multiple of 4096 (0-61440)');stpSetPrio(sw,[],+p);sw.dirty=true}],
 ['default spanning-tree rstp priority',sw=>{stpSetPrio(sw,[],null);sw.dirty=true}]);
VSS.priv.push(['reset',sw=>vReset(sw)],['reset -y',sw=>vReset(sw)]);
function vReset(sw){const keep={lines:sw.lines,hist:sw.hist,hp:sw.hp,name:sw.name,tx:sw.tx,ty:sw.ty,lab:sw.lab,bmac:sw.bmac};const snap=sw.snap?JSON.parse(sw.snap):null;
 for(const k of Object.keys(sw))if(!(k in keep))delete sw[k];
 if(snap)Object.assign(sw,snap);else{const f=mkSwitch(sw.name,'voss');for(const k of Object.keys(f))if(!(k in keep))sw[k]=f[k]}
 Object.assign(sw,keep);const s=xStp(sw);if(s.next){s.mode=s.next;delete s.next}sw.mode='user';sw.ctx={};sw.dirty=false;
 return['Are you sure you want to reset the switch (y/n) ? y','','Rebooting...','Extreme Networks Fabric Engine Release 9.4.0.0','...',`Spanning tree mode: ${s.mode==='rstp'?'RSTP':'MSTP'}`,'',xTu(snap?'Arrancó con la configuración guardada (save config). Lo que no guardaste se perdió.':'Arrancó sin configuración guardada: todo lo que hiciste se perdió.')]}
VSS['config-if'].push(['spanning-tree rstp edge-port true',sw=>{const e=vNeed(sw,'rstp');if(e)return e;onIfs(sw,n=>{stpSetPort(sw,n,'edge',true)});sw.dirty=true}],['spanning-tree rstp edge-port false',sw=>{onIfs(sw,n=>{stpSetPort(sw,n,'edge',false)});sw.dirty=true}],
 ['spanning-tree mstp edge-port true',sw=>{const e=vNeed(sw,'mstp');if(e)return e;onIfs(sw,n=>{stpSetPort(sw,n,'edge',true)});sw.dirty=true}],['spanning-tree mstp edge-port false',sw=>{onIfs(sw,n=>{stpSetPort(sw,n,'edge',false)});sw.dirty=true}],
 ['spanning-tree bpduguard enable',sw=>{sw.dirty=true;return onIfs(sw,n=>{stpSetPort(sw,n,'bg',true);if(stpErr(sw,n))return[`GlobalRouter SW WARNING Port ${vP(n)} is disabled by BPDU Guard`]})}],['no spanning-tree bpduguard',sw=>{onIfs(sw,n=>{stpSetPort(sw,n,'bg',false)});sw.dirty=true}],['spanning-tree bpduguard disable',sw=>{onIfs(sw,n=>{stpSetPort(sw,n,'bg',false)});sw.dirty=true}],
 ['spanning-tree guard root',HID(()=>xErr("% Invalid input detected at '^' marker.",'Fabric Engine no tiene root guard por puerto: la protección del root se cuida con la prioridad del CORE y BPDU guard en los puertos de usuario.'))]);

/* ================= Agregación de enlaces (Zona 5): LACP en Cisco, Aruba y Juniper ================= */
const Z6=id=>/^(lab6|tsh6|lab6c|sim6)$/.test(id);
const LAGZ=id=>/^(lab5|lab5b|lab5c|tsh5)$/.test(id);
const lagOn=()=>TP()&&T&&LAGZ(T.id);
const lagName=(v,id)=>v==='cisco'?'Port-channel'+id:v==='aruba'?'lag'+id:v==='exos'?'LAG '+id:v==='voss'?'MLT '+id:'ae'+id;
function lagOfPort(sw,n){if(sw.vendor==='juniper'){const c=(sw.act.ifs||{})[n]||{};if(!c.ad)return null;const id=+c.ad.slice(2),ae=sw.act.ifs[c.ad]||{};return{id,mode:ae.lacp||'on',name:c.ad,ok:(sw.act.aecount||0)>id}}
 const i=sw.ifs[n];if(!i||i.lag==null)return null;const nm=lagName(sw.vendor,i.lag),L=sw.ifs[nm];return{id:i.lag,mode:sw.vendor==='cisco'?(i.lagMode||'on'):((L&&L.lacp)||'on'),name:nm,ok:!!L}}
function lagUp(sw,n){const L=lagOfPort(sw,n);if(!L||!L.ok)return false;const a=T.att[sw.name][n];if(!a||!a.sw)return false;const o=swByName(a.sw),R=lagOfPort(o,a.port);if(!R||!R.ok)return false;
 const m=[L.mode,R.mode];if(m.includes('on'))return m[0]==='on'&&m[1]==='on';return m.includes('active')}
const lagMembers=(sw,nm)=>ports(sw.vendor).filter(m=>{const L=lagOfPort(sw,m);return L&&L.name===nm});
/* STP: los miembros de un LAG cuentan como un solo enlace */
const lagLogical=(sw,n)=>{if(!lagOn())return n;const L=lagOfPort(sw,n);return L&&lagUp(sw,n)?L.name:n};
/* ---- comandos Cisco ---- */
TY.pcn=s=>/^(port-channel|po)\d+$/i.test(s);
function enterPo(sw,id){const k='Port-channel'+id;if(!sw.ifs[k])sw.ifs[k]={mode:'dynamic',access:1,allowed:'all',native:1,up:true,desc:''};delete sw.ctx.range;sw.ctx.if=k;sw.mode='config-if'}
CIS.config.push(['interface port-channel <word>',(sw,[x])=>{if(!/^\d+$/.test(x))return[{t:"% Invalid input detected at '^' marker.",c:'err'}];enterPo(sw,+x)}],['interface <pcn>',(sw,[x])=>enterPo(sw,+x.replace(/\D/g,''))],['port-channel load-balance <word>',(sw,[m])=>{sw.lb=m}],['no interface port-channel <word>',(sw,[x])=>{delete sw.ifs['Port-channel'+x];for(const n of ports('cisco'))if(sw.ifs[n].lag===+x)sw.ifs[n].lag=null}]);
const chg=(sw,id,mode)=>onIfs(sw,n=>{const i=sw.ifs[n];if(/^Port-channel/.test(n))return[{t:'% Invalid input: channel-group va en los puertos físicos.',c:'err'}];i.lag=+id;i.lagMode=mode;const k='Port-channel'+id;if(!sw.ifs[k]){sw.ifs[k]={mode:i.mode,access:i.access,allowed:Array.isArray(i.allowed)?i.allowed.slice():i.allowed,native:i.native,up:true,desc:''};return['Creating a port-channel interface Port-channel '+id]}});
for(const m of['active','passive','on'])CIS['config-if'].push(['channel-group <word> mode '+m,(sw,[id])=>/^\d+$/.test(id)?chg(sw,id,m):[{t:"% Invalid input detected at '^' marker.",c:'err'}]]);
CIS['config-if'].push(['no channel-group',sw=>onIfs(sw,n=>{sw.ifs[n].lag=null})],['channel-protocol lacp',()=>{}]);
function cEtherSum(sw){const pcs=Object.keys(sw.ifs).filter(k=>/^Port-channel/.test(k));
 return['Flags:  D - down        P - bundled in port-channel','        I - stand-alone s - suspended','        S - Layer2      U - in use      f - failed to allocate aggregator','        M - not in use, minimum links not met','','Number of channel-groups in use: '+pcs.length,'Number of aggregators:           '+pcs.length,'','Group  Port-channel  Protocol    Ports','------+-------------+-----------+-----------------------------------------------',
 ...pcs.map(k=>{const id=k.slice(12),mem=lagMembers(sw,k),up=sw.ifs[k].up&&mem.some(m=>tLinkUp(sw,m)),pr=mem.some(m=>sw.ifs[m].lagMode!=='on')?'LACP':'-';return(id.padEnd(7)+('Po'+id+'('+(up?'SU':'SD')+')').padEnd(14)+pr.padEnd(12)+mem.map(m=>shortIf(m)+'('+(!sw.ifs[m].up?'D':lagUp(sw,m)?'P':sw.ifs[m].lagMode==='on'?'D':'s')+')').join('   '))})]}
const C_LAG=[['show etherchannel summary',sw=>lagOn()?cEtherSum(sw):['No EtherChannel configured.']],['show etherchannel load-balance',sw=>['EtherChannel Load-Balancing Configuration:','        '+(sw.lb||'src-dst-ip')]],['show lacp neighbor',sw=>lagOn()?cEtherSum(sw).slice(9):[]]];
CIS.priv.push(...C_LAG);CIS.user.push(...C_LAG);
/* ---- comandos Aruba ---- */
ARU.config.push(['interface lag <word>',(sw,[x])=>{if(!/^\d+$/.test(x))return[{t:'Invalid input: '+x,c:'err'}];const k='lag'+x;if(!sw.ifs[k])sw.ifs[k]={mode:'access',access:1,allowed:[],native:1,up:false,desc:'',lacp:null};delete sw.ctx.range;sw.ctx.if=k;sw.mode='config-if'}],['no interface lag <word>',(sw,[x])=>{delete sw.ifs['lag'+x];for(const n of ports('aruba'))if(sw.ifs[n].lag===+x)sw.ifs[n].lag=null}]);
ARU['config-if'].push(['lacp mode active',sw=>{const i=cIf(sw);if(!/^lag/.test(sw.ctx.if))return[{t:'[tutor] lacp mode va dentro de interface lag.',c:'tut'}];i.lacp='active'}],['lacp mode passive',sw=>{const i=cIf(sw);if(!/^lag/.test(sw.ctx.if))return[{t:'[tutor] lacp mode va dentro de interface lag.',c:'tut'}];i.lacp='passive'}],['no lacp mode',sw=>{cIf(sw).lacp=null}],
 ['lag <word>',(sw,[x])=>onIfs(sw,n=>{if(!sw.ifs['lag'+x])return[{t:'LAG lag'+x+' does not exist.',c:'err'},{t:'[tutor] Primero crea la interfaz: interface lag '+x,c:'tut'}];sw.ifs[n].lag=+x})],['no lag <word>',sw=>onIfs(sw,n=>{sw.ifs[n].lag=null})]);
function aLacp(sw){const lg=Object.keys(sw.ifs).filter(k=>/^lag\d/.test(k));return lg.flatMap(k=>{const L=sw.ifs[k],mem=lagMembers(sw,k);return['','Aggregate name   : '+k,'Interfaces       : '+mem.join(' '),'Heartbeat rate   : Slow','Hash             : l3-src-dst','Aggregate mode   : '+(L.lacp?L.lacp[0].toUpperCase()+L.lacp.slice(1):'Static (sin LACP)')]})}
function aLacpIf(sw){const mem=ports('aruba').filter(n=>sw.ifs[n].lag!=null);return['','State abbreviations :','A - Active        P - Passive      F - Aggregable I - Individual','S - Short-timeout L - Long-timeout N - InSync     O - OutofSync','C - Collecting    D - Distributing','','Intf       Aggr       Port  State','           Name       Id','-----------------------------------',...mem.map(n=>{const L=lagOfPort(sw,n),u=lagUp(sw,n)&&sw.ifs[n].up;return n.padEnd(11)+('lag'+sw.ifs[n].lag).padEnd(11)+String(ports('aruba').indexOf(n)+1).padEnd(6)+(L.mode==='on'?'static':(L.mode==='active'?'A':'P')+'L'+(u?'FNCD':'IO'))})]}
const A_LAG=[['show lacp aggregates',sw=>lagOn()?aLacp(sw):[]],['show lacp interfaces',sw=>lagOn()?aLacpIf(sw):[]]];
ARU.priv.push(...A_LAG);ARU.config.push(...A_LAG);
/* ---- Juniper ---- */
function jLacp(sw){const aes=Object.keys(sw.act.ifs).filter(k=>/^ae\d/.test(k));if(!aes.length)return['warning: lacp subsystem not running - not needed by configuration.'];
 return aes.flatMap(a=>{const ae=sw.act.ifs[a],mem=lagMembers(sw,a);if(!ae.lacp)return['Aggregated interface: '+a,'    (estático: sin LACP)'];return['Aggregated interface: '+a,'    LACP state:       Role   Exp   Def  Dist  Col  Syn  Aggr  Timeout  Activity',...mem.flatMap(n=>{const u=lagUp(sw,n);return['      '+n.padEnd(14)+'Actor'.padEnd(7)+'No'.padEnd(6)+(u?'No ':'Yes').padEnd(5)+(u?'Yes':'No ').padEnd(6)+(u?'Yes':'No ').padEnd(5)+(u?'Yes':'No ').padEnd(5)+'Yes'.padEnd(6)+'Fast'.padEnd(9)+(ae.lacp==='active'?'Active':'Passive'),'      '+n.padEnd(14)+'Partner'.padEnd(7)+'No'.padEnd(6)+(u?'No ':'Yes').padEnd(5)+(u?'Yes':'No ').padEnd(6)+(u?'Yes':'No ').padEnd(5)+(u?'Yes':'No ').padEnd(5)+'Yes'.padEnd(6)+'Fast'.padEnd(9)+(u?'Active':'Passive')]}),'    LACP protocol:        Receive State  Transmit State          Mux State',...mem.map(n=>'      '+n.padEnd(22)+(lagUp(sw,n)?'Current':'Defaulted').padEnd(15)+'Fast periodic'.padEnd(24)+(lagUp(sw,n)?'Collecting distributing':'Detached'))]})}
J_OP.push(['show lacp interfaces',sw=>lagOn()?jLacp(sw):[]],['show interfaces ae0 terse',sw=>jTerse(sw).filter((l,i)=>!i||String(l).startsWith('ae0'))],['show interfaces ae1 terse',sw=>jTerse(sw).filter((l,i)=>!i||String(l).startsWith('ae1'))]);
JT.chassis={d:'Chasis',next:{'aggregated-devices':{d:'Interfaces agregadas',next:{ethernet:{d:'Ethernet',next:{'device-count':{d:'Cuántas ae puede crear el switch',arg:{n:'<1..64>',d:'Número de interfaces ae'}}}}}}}};
/* ---- run-config ---- */
function cLagRun(sw){const o=[];for(const k of Object.keys(sw.ifs).filter(k=>/^Port-channel/.test(k))){const i=sw.ifs[k];o.push('interface '+k);if(i.desc)o.push(' description '+i.desc);if(i.native!==1)o.push(' switchport trunk native vlan '+i.native);if(i.allowed!=='all')o.push(' switchport trunk allowed vlan '+(rangeStr(i.allowed)||'none'));if(i.access!==1)o.push(' switchport access vlan '+i.access);if(i.mode!=='dynamic')o.push(' switchport mode '+i.mode);if(!i.up)o.push(' shutdown');o.push('!')}return o}
function aLagRun(sw){const o=[];for(const k of Object.keys(sw.ifs).filter(k=>/^lag\d/.test(k))){const i=sw.ifs[k];o.push('interface '+k.replace('lag','lag '));o.push(i.up?'    no shutdown':'    shutdown');if(i.lacp)o.push('    lacp mode '+i.lacp);if(i.mode==='access')o.push('    vlan access '+i.access);else{o.push('    vlan trunk native '+i.native);o.push('    vlan trunk allowed '+(i.allowed==='all'?'all':rangeStr(i.allowed)))}}return o}
/* ---- configuración para armar escenarios ---- */
function cfLag(sw,id,slots,mode,vs){const ids=vs.map(v=>v.id).sort((a,b)=>a-b);
 if(sw.vendor==='juniper'){sw.act.aecount=Math.max(sw.act.aecount||0,id);const ae='ae'+(id-1);for(const s of slots){const n=PN(sw,s);sw.act.ifs[n]={ad:ae}}sw.act.ifs[ae]={es:true,mode:'trunk',members:vs.map(v=>v.name),lacp:mode==='on'?undefined:mode};return}
 const k=lagName(sw.vendor,id);sw.ifs[k]=sw.vendor==='cisco'?{mode:'trunk',access:1,allowed:ids,native:1,up:true,desc:''}:{mode:'trunk',access:1,allowed:ids,native:1,up:true,desc:'',lacp:mode==='on'?null:mode};
 for(const s of slots){const i=sw.ifs[PN(sw,s)];i.lag=id;if(sw.vendor==='cisco')i.lagMode=mode;i.up=true}}
function lagGoalOk(g){const sw=swByName(g.sw),A=T.A.id,B=T.B.id;return g.slots.every(s=>{const n=PN(sw,s),L=lagOfPort(sw,n);if(!L||L.mode==='on'||!lagUp(sw,n))return false;const i=eff(sw).ifs[n];return i.up&&i.mode==='trunk'&&allows(i,A)&&allows(i,B)})}
function lagHint(sw,g){if(sw.os)return osLagHint(sw,g);const c=sw.vendor,ns=g.slots.map(s=>PN(sw,s)),sh=g.slots.map(s=>PSh(sw,s)),id=g.id,A=T.A,B=T.B;
 if(c==='cisco'){const nums=sh.map(x=>+x.split('/')[1]).sort((a,b)=>a-b);return`configure terminal\ninterface range g0/${nums[0]} - ${nums[nums.length-1]}\n channel-group ${id} mode active\n exit\ninterface port-channel ${id}\n switchport mode trunk\n switchport trunk allowed vlan ${A.id},${B.id}\n no shutdown`}
 if(c==='aruba')return`configure terminal\ninterface lag ${id}\n no shutdown\n lacp mode active\n vlan trunk native 1\n vlan trunk allowed ${A.id},${B.id}\n exit\n`+ns.map(n=>`interface ${n}\n no shutdown\n lag ${id}\n exit`).join('\n');
 const ae='ae'+(id-1);return`configure\nset chassis aggregated-devices ethernet device-count 2\n`+ns.map(n=>`delete interfaces ${n} unit 0\nset interfaces ${n} ether-options 802.3ad ${ae}`).join('\n')+`\nset interfaces ${ae} aggregated-ether-options lacp active\nset interfaces ${ae} unit 0 family ethernet-switching interface-mode trunk\nset interfaces ${ae} unit 0 family ethernet-switching vlan members [ ${A.name} ${B.name} ]\ncommit`}

/* ================= LAG en Extreme =================
   EXOS: enable sharing <master> grouping <lista> [algorithm address-based L2|L3|L3_L4] [lacp]; la VLAN se configura en el
   puerto master (la LAG es ese puerto lógico); configure sharing <master> lacp activity-mode passive; disable sharing <master>.
   VOSS: MLT. Estática: mlt N member P. LACP: interface mlt N / lacp enable key K, y en los puertos lacp key K aggregation
   enable + lacp enable. VLAN de la MLT: vlan mlt V N; troncal: encapsulation dot1q en interface mlt. Por dentro se usa el
   mismo modelo que Aruba (puertos con i.lag, interfaz lógica lagN). */
const xLags=sw=>Object.keys(sw.ifs).filter(k=>/^lag\d+$/.test(k)).map(k=>({k,id:+k.slice(3),L:sw.ifs[k]}));
const xLagByMaster=(sw,num)=>xLags(sw).find(x=>x.L.master==='1/1/'+num);
const xFreeLag=sw=>{let i=1;while(sw.ifs['lag'+i])i++;return i};
const xMem=(sw,id)=>pPorts(sw).filter(n=>sw.ifs[n].lag===id);
function xTgt(sw,n){const i=sw.ifs[n];if(i.lag==null)return i;const L=sw.ifs['lag'+i.lag];if(!L)return i;return L.master===n?L:null}
function exSharing(sw,m,pl,alg,lacp){if(!xpList(pl).includes('1/1/'+m))return xErr(`Error: Master port ${m} must be part of the port list.`,'El master va dentro de la lista: enable sharing 23 grouping 23-24 lacp');
 const P=xpList(pl),busy=P.find(n=>sw.ifs[n].lag!=null);if(busy)return xErr(`Error: Port ${dPort('exos',busy)} is already a member of a load sharing group.`);
 const id=xFreeLag(sw),mi=sw.ifs['1/1/'+m];sw.ifs['lag'+id]={mode:mi.mode,access:mi.access,allowed:Array.isArray(mi.allowed)?mi.allowed.slice():mi.allowed,native:mi.native,up:true,desc:'',lacp:lacp?'active':null,master:'1/1/'+m,alg:alg||'L2'};
 for(const n of P)sw.ifs[n].lag=id;sw.dirty=true;return['Warning: Any config on the master port is lost (STP, IGMP Filter, IGMP Static Group, MAC-Security, CFM, TRILL, etc.)']}
function exUnshare(sw,m){const x=xLagByMaster(sw,m);if(!x)return xErr('Error: LAG does not exist');const mi=sw.ifs[x.L.master];for(const n of xMem(sw,x.id)){sw.ifs[n].lag=null;if(n!==x.L.master)xSet(sw.ifs[n],0,[])}Object.assign(mi,{mode:x.L.mode,access:x.L.access,allowed:x.L.allowed,native:x.L.native});delete sw.ifs[x.k];sw.dirty=true}
function exShowSharing(sw){const o=['Load Sharing Monitor','Config    Current Agg     Min    Ld Share        Ld Share  Agg Link  Link Up','Master    Master  Control Active Algorithm Flags Group     Mbr State Transitions','='.repeat(80)];const X=xLags(sw);
 for(const x of X){const M=xMem(sw,x.id).sort((a,b)=>iNum(a)-iNum(b)),up=M.some(n=>lagUp(sw,n)&&sw.ifs[n].up),mn=dPort('exos',x.L.master);
  M.forEach((n,k)=>{const ag=(x.L.lacp?lagUp(sw,n):tLinkUp(sw,n))&&sw.ifs[n].up&&x.L.up!==false,ls=!sw.ifs[n].up?'D':T.att[sw.name][n]?'A':'R';
   o.push(k===0?(mn.padStart(5)+'     '+(up?mn:'').padEnd(8)+(x.L.lacp?'LACP':'Static').padEnd(8)+'1'.padEnd(7)+x.L.alg.padEnd(10)+'A'.padEnd(6)+dPort('exos',n).padEnd(10)+(ag?'Y':'-').padEnd(4)+ls.padEnd(6)+'1'):(' '.repeat(38)+x.L.alg.padEnd(16)+dPort('exos',n).padEnd(10)+(ag?'Y':'-').padEnd(4)+ls.padEnd(6)+'1'))})}
 return o.concat(['='.repeat(80),'Link State: A-Active, D-Disabled, R-Ready, NP-Port not present, L-Loopback','Minimum Active: (<) Group is down. # active links less than configured minimum','Load Sharing Algorithm: (L2) Layer 2 address based','                        (L3_L4) Layer 3 address and Layer 4 port based','Flags:','    A - All: Distribute to all members,','    d - Dynamically created shared port,','    L - Local Slot: Distribute to members local to ingress slot,','    P - Port Lists: Distribute to per-slot configurable subset of members,','    R - Resilient Hashing enabled.','Number of load sharing trunks: '+X.length])}
function exShowLacpLag(sw,m){const x=xLagByMaster(sw,m);if(!x||!x.L.lacp)return[{t:'Error: LAG does not exist',c:'err'},''];const M=xMem(sw,x.id).sort((a,b)=>iNum(a)-iNum(b)),a=T.att[sw.name][x.L.master],nb=a&&a.sw?swByName(a.sw):null,up=M.some(n=>lagUp(sw,n)),key='0x'+(1000+iNum(x.L.master)).toString(16).padStart(4,'0');
 return['Lag   Actor    Actor  Partner           Partner  Partner Agg   Actor','      Sys-Pri  Key    MAC               Sys-Pri  Key     Count MAC','-'.repeat(80),dPort('exos',x.L.master).padEnd(6)+'0'.padEnd(9)+key.padEnd(7)+(up&&nb?stpMac(nb,'aruba'):'00:00:00:00:00:00').padEnd(18)+(up?'32768':'0').padEnd(9)+(up?'0x0001':'0x0000').padEnd(8)+String(M.filter(n=>lagUp(sw,n)).length).padEnd(6)+stpMac(sw,'aruba'),'','Up               : '+(up?'Yes':'No'),'Enabled          : Yes','LAG State        : '+(up?'Up':'Down'),'Activity mode    : '+(x.L.lacp==='passive'?'Passive':'Active'),'Receive state    : Enabled','Transmit state   : Enabled','Minimum active   : 1','Selected count   : '+M.filter(n=>lagUp(sw,n)).length,'Standby count    : 0','','Port list:','','Member     Port      Rx           Sel          Mux            Actor     Partner','Port       Priority  State        Logic        State          Flags     Port','-'.repeat(80),...M.map(n=>{const u=lagUp(sw,n)&&sw.ifs[n].up;return dPort('exos',n).padEnd(11)+'0'.padEnd(10)+(u?'Current':'Defaulted').padEnd(13)+(u?'Selected':'Unselected').padEnd(13)+(u?'Collect-Dist':'Detached').padEnd(15)+((x.L.lacp==='active'?'A':'-')+'-G'+(u?'SCD':'---')+'--').padEnd(10)+(u&&a?String(1000+iNum(T.att[sw.name][n].port.includes('/1/')?T.att[sw.name][n].port:'1/1/1')||0):'0')}),'-'.repeat(80),'Actor Flags: A-Activity, T-Timeout, G-Aggregation, S-Synchronization','             C-Collecting, D-Distributing, F-Defaulted, E-Expired']}
EXO.x.push(...[['enable sharing <num> grouping <xp>',(sw,[m,p])=>exSharing(sw,m,p,'L2',false)],['enable sharing <num> grouping <xp> lacp',(sw,[m,p])=>exSharing(sw,m,p,'L2',true)],
 ...['L2','L3','L3_L4'].flatMap(A=>[['enable sharing <num> grouping <xp> algorithm address-based '+A,(sw,[m,p])=>exSharing(sw,m,p,A,false)],['enable sharing <num> grouping <xp> algorithm address-based '+A+' lacp',(sw,[m,p])=>exSharing(sw,m,p,A,true)]]),
 ['disable sharing <num>',(sw,[m])=>exUnshare(sw,m)],
 ['configure sharing <num> lacp activity-mode active',xd((sw,[m])=>{const x=xLagByMaster(sw,m);if(!x||!x.L.lacp)return xErr('ERROR: LAG group Id does not exist');x.L.lacp='active'})],['configure sharing <num> lacp activity-mode passive',xd((sw,[m])=>{const x=xLagByMaster(sw,m);if(!x||!x.L.lacp)return xErr('ERROR: LAG group Id does not exist');x.L.lacp='passive'})],
 ['configure sharing <num> add ports <xp>',xd((sw,[m,p])=>{const x=xLagByMaster(sw,m);if(!x)return xErr('ERROR: LAG group Id does not exist');const b=xpList(p).find(n=>sw.ifs[n].lag!=null&&sw.ifs[n].lag!==x.id);if(b)return xErr(`Error: Port ${dPort('exos',b)} is already a member of a load sharing group.`);for(const n of xpList(p))sw.ifs[n].lag=x.id;return['Warning: Any config on the master port is lost (STP, IGMP Filter, IGMP Static Group, MAC-Security, CFM, TRILL, etc.)']})],
 ['configure sharing <num> delete ports <xp>',xd((sw,[m,p])=>{const x=xLagByMaster(sw,m);if(!x)return xErr('ERROR: LAG group Id does not exist');if(xpList(p).includes(x.L.master))return xErr('Error: Cannot delete the master port from the load sharing group. Use disable sharing.');for(const n of xpList(p))if(sw.ifs[n].lag===x.id){sw.ifs[n].lag=null;xSet(sw.ifs[n],0,[])}})],
 ['show ports sharing',sw=>exShowSharing(sw)],['show sharing',sw=>exShowSharing(sw)],['show lacp lag <num>',(sw,[m])=>exShowLacpLag(sw,m)],
 ['show lacp',sw=>['','LACP Up                             : '+(xLags(sw).some(x=>x.L.lacp)?'Yes':'No'),'LACP Enabled                        : Yes','System MAC                          : '+stpMac(sw,'aruba'),'LACP PDUs dropped on non-LACP ports : 0','','Lag   Actor    Actor  Partner           Partner  Partner Agg','      Sys-Pri  Key    MAC               Sys-Pri  Key     Count','-'.repeat(64),...xLags(sw).filter(x=>x.L.lacp).map(x=>{const M=xMem(sw,x.id),up=M.some(n=>lagUp(sw,n)),a=T.att[sw.name][x.L.master],nb=a&&a.sw?swByName(a.sw):null;return dPort('exos',x.L.master).padEnd(6)+'0'.padEnd(9)+('0x'+(1000+iNum(x.L.master)).toString(16).padStart(4,'0')).padEnd(7)+(up&&nb?stpMac(nb,'aruba'):'00:00:00:00:00:00').padEnd(18)+(up?'32768':'0').padEnd(9)+(up?'0x0001':'0x0000').padEnd(8)+M.filter(n=>lagUp(sw,n)).length})]]]);
/* ---- VOSS: MLT ---- */
const vIfIdx=n=>191+iNum(n),vMltIdx=id=>6143+id;
function vMltSync(sw){for(const x of xLags(sw)){const L=x.L;if(!L.vm)continue;L.up=L.en!==false;
  for(const n of pPorts(sw)){const i=sw.ifs[n],mem=(L.mem||[]).includes(n)||(L.lacpEn&&i.lacpEn&&i.lagg&&i.lkey===L.key);if(mem)i.lag=x.id;else if(i.lag===x.id)i.lag=null}
  const M=xMem(sw,x.id);L.lacp=L.lacpEn?(M.length?(sw.ifs[M[0]].lmode||'active'):'active'):null}}
function vMltGet(sw,id,mk){id=+id;if(!(id>=1&&id<=512))return null;const k='lag'+id;if(!sw.ifs[k]&&mk)sw.ifs[k]={vm:true,mode:'access',access:0,allowed:[],native:1,up:true,en:true,desc:'',lacp:null,mem:[]};return sw.ifs[k]?{k,id,L:sw.ifs[k]}:null}
const vMltErr=id=>xErr(`Error: MLT ${id} does not exist`,`Créala primero: mlt ${id} enable`);
function vShowMlt(sw){const X=xLags(sw).filter(x=>x.L.vm),W=170,P=x=>rangeP('voss',xMem(sw,x.id));return[...vTime(),'='.repeat(W),' '.repeat(81)+'Mlt Info','='.repeat(W),'                                     PORT    MLT   MLT       PORT                                                  VLAN','MLTID IFINDEX NAME                   TYPE   ADMIN CURRENT   MEMBERS                                   ORIGIN        IDS','-'.repeat(W),...X.map(x=>String(x.id).padEnd(6)+String(vMltIdx(x.id)).padEnd(8)+('MLT-'+x.id).padEnd(23)+(x.L.mode==='trunk'?'trunk':'access').padEnd(7)+'norm'.padEnd(6)+'norm'.padEnd(10)+(P(x)||'null').padEnd(42)+(x.L.lacpEn?'config':'config').padEnd(14)+(rangeStr(x.L.mode==='trunk'?(x.L.allowed==='all'?[]:x.L.allowed):(x.L.access?[x.L.access]:[]))||'null')),'',`All ${X.length} out of ${X.length} Total Num of mlt displayed`,'','               DESIGNATED   LACP      LACP','MLTID IFINDEX  PORTS        ADMIN     OPER','-'.repeat(W),...X.map(x=>{const M=xMem(sw,x.id).filter(n=>x.L.lacp?lagUp(sw,n):tLinkUp(sw,n));return String(x.id).padEnd(6)+String(vMltIdx(x.id)).padEnd(9)+(M[0]?vP(M[0]):'null').padEnd(13)+(x.L.lacpEn?'enable':'disable').padEnd(10)+(x.L.lacpEn&&M.length?'up':x.L.lacpEn?'down':'disable')}),'',`All ${X.length} out of ${X.length} Total Num of mlt displayed`,'','               ENCAP                          PVLAN        VID','MLTID IFINDEX  DOT1Q     LOSSLESS   PVLAN     TYPE         TYPE         FLEX-UNI','-'.repeat(W),...X.map(x=>String(x.id).padEnd(6)+String(vMltIdx(x.id)).padEnd(9)+(x.L.mode==='trunk'?'enable':'disable').padEnd(10)+'disable'.padEnd(11)+'disable'.padEnd(10)+'normal'.padEnd(13)+'cvid'.padEnd(13)+'disable'),'',`All ${X.length} out of ${X.length} Total Num of mlt displayed`,'']}
function vShowLacpIf(sw,only){const P=only||pPorts(sw),mac=stpMac(sw,'aruba'),D='-'.repeat(107),H=t=>['='.repeat(100),t,'='.repeat(100)],st=(i,u)=>(i.lacpEn?(i.lmode==='passive'?'pas':'act'):'act')+' long '+(i.lagg?'aggr':'indi')+(u?' sync col dis':'');
 const key=(n,i)=>i.lkey!=null?i.lkey:1215+iNum(n),nb=n=>{const a=T.att[sw.name][n];return a&&a.sw?{o:swByName(a.sw),p:a.port}:null};
 return[...vTime(),...H('                                  Actor Admin'),'INDEX    SYS   SYS               KEY   PORT    PORT  STATE','         PRIO  ID                              PRIO',D,...P.map(n=>{const i=sw.ifs[n];return vP(n).padEnd(9)+'32768'.padEnd(6)+mac.padEnd(18)+String(key(n,i)).padEnd(6)+('0x'+vIfIdx(n).toString(16)).padEnd(8)+'32768'.padEnd(6)+st(i)}),'','',
  ...H('                                   Actor Oper'),'INDEX KEY   SELECTED ATTACHED AGGR  STATE','            AGGR ID  AGGR ID',D,...P.map(n=>{const i=sw.ifs[n],u=i.lacpEn&&lagUp(sw,n),ag=u?String(vMltIdx(i.lag)):'0';return vP(n).padEnd(9)+String(key(n,i)).padEnd(6)+ag.padEnd(9)+ag.padEnd(9)+String(!!i.lagg).padEnd(6)+st(i,u)}),'','',
  ...H('                              Partner Operational'),'INDEX    SYS   SYS               KEY   PORT    PORT  STATE','         PRIO  ID                              PRIO',D,...P.map(n=>{const i=sw.ifs[n],u=i.lacpEn&&lagUp(sw,n),b=nb(n);return vP(n).padEnd(9)+(u?'32768':'0').padEnd(6)+(u&&b?stpMac(b.o,'aruba'):'00:00:00:00:00:00').padEnd(18)+(u?'1':'0').padEnd(6)+(u?'0x'+(0xc0+(iNum(b.p.includes('/1/')?b.p:'1/1/1')||1)-1).toString(16):'0x0').padEnd(8)+(u?'32768':'0').padEnd(6)+(u?'act long aggr sync col dis':'pas long indi')}),'','',
  ...H('                                 LACP Extension'),'INDEX    ADMIN   OPER    FAST   SLOW   AGGRWAIT TIMEOUT FAST   SLOW   AGGRWAIT TIMEOUT','         ENABLED ENABLED TIME   TIME   TIME     SCALE   TIME   TIME   TIME     SCALE','                         ADMIN  ADMIN  ADMIN    ADMIN   OPER   OPER   OPER     OPER',D,...P.map(n=>{const i=sw.ifs[n];return vP(n).padEnd(9)+String(!!i.lacpEn).padEnd(8)+String(!!i.lacpEn&&sw.ifs[n].up).padEnd(8)+'1000   30000  2000     3       1000   30000  2000     3'})]}
const vS=f=>(sw,a)=>{const r=f(sw,a);sw.dirty=true;vMltSync(sw);return r};
const V_LAG=[['show mlt',sw=>vShowMlt(sw)],['show lacp interface',sw=>vShowLacpIf(sw)],['show lacp interface gigabitethernet <vp>',(sw,[p])=>vShowLacpIf(sw,vpList(p))]];
for(const m of['user','priv','config'])VSS[m].push(...V_LAG);
VSS.config.push(['mlt <num> enable',vS((sw,[id])=>{const x=vMltGet(sw,id,true);if(!x)return xErr('% Invalid MLT id (1-512)');x.L.en=true})],['no mlt <num> enable',vS((sw,[id])=>{const x=vMltGet(sw,id);if(!x)return vMltErr(id);x.L.en=false})],['mlt <num>',vS((sw,[id])=>{if(!vMltGet(sw,id,true))return xErr('% Invalid MLT id (1-512)')})],
 ['no mlt <num>',vS((sw,[id])=>{const x=vMltGet(sw,id);if(!x)return vMltErr(id);for(const n of xMem(sw,x.id))sw.ifs[n].lag=null;delete sw.ifs[x.k]})],
 ['mlt <num> member <vp>',vS((sw,[id,p])=>{const x=vMltGet(sw,id,true);if(!x)return xErr('% Invalid MLT id (1-512)');if(x.L.lacpEn)return xErr(`Error: MLT ${id} is LACP enabled; members are added by LACP key`,'En una MLT con LACP los puertos entran solos si tienen la misma key: lacp key '+x.L.key+' aggregation enable y lacp enable en el puerto.');x.L.mem=[...new Set([...(x.L.mem||[]),...vpList(p)])]})],
 ['no mlt <num> member <vp>',vS((sw,[id,p])=>{const x=vMltGet(sw,id);if(!x)return vMltErr(id);x.L.mem=(x.L.mem||[]).filter(n=>!vpList(p).includes(n))})],
 ['interface mlt <num>',(sw,[id])=>{const x=vMltGet(sw,id);if(!x)return vMltErr(id);sw.ctx.mlt=x.k;sw.mode='config-mlt'}],
 ['vlan mlt <vid> <num>',vS((sw,[v,id])=>{v=+v;if(!sw.vlans[v])return xErr(`Error: vlan id ${v} does not exist`);const x=vMltGet(sw,id);if(!x)return vMltErr(id);const L=x.L;if(L.mode==='trunk'){if(!allows(L,v))L.allowed=[...new Set((L.allowed==='all'?[]:L.allowed).concat([v]))].sort((a,b)=>a-b)}else L.access=v})],
 ['no vlan mlt <vid> <num>',vS((sw,[v,id])=>{v=+v;const x=vMltGet(sw,id);if(!x)return vMltErr(id);const L=x.L;if(L.mode==='trunk')L.allowed=(L.allowed==='all'?[]:L.allowed).filter(y=>y!==v);else if(L.access===v)L.access=0})]);
const vML=sw=>sw.ifs[sw.ctx.mlt];
VSS['config-mlt']=[['lacp enable key <num>',vS((sw,[k])=>{const L=vML(sw);if((L.mem||[]).length)return xErr('Error: MLT has static members. Remove them before enabling LACP');L.lacpEn=true;L.key=+k})],['lacp key <num>',vS((sw,[k])=>{vML(sw).key=+k})],['lacp enable',vS(sw=>{const L=vML(sw);if(L.key==null)L.key=0;L.lacpEn=true})],['no lacp enable',vS(sw=>{vML(sw).lacpEn=false})],['no lacp',vS(sw=>{const L=vML(sw);L.lacpEn=false;L.key=null})],
 ['encapsulation dot1q',vS(sw=>{const L=vML(sw);if(L.mode!=='trunk'){const a=L.access;L.mode='trunk';L.allowed=a?[a]:[];L.native=-1;L.pvid=a||1}})],['no encapsulation dot1q',vS(sw=>{const L=vML(sw);if(L.mode==='trunk'){const A=L.allowed==='all'?[]:L.allowed;if(A.length>1)return xErr('Error: MLT belongs to more than one VLAN');L.mode='access';L.access=A[0]||0;L.allowed=[]}})],
 ['exit',sw=>{sw.mode='config';delete sw.ctx.mlt}],['end',sw=>{sw.mode='priv';delete sw.ctx.mlt}],...V_LAG];
VSS['config-if'].push(['lacp key <num>',vS((sw,[k])=>{onIfs(sw,n=>{sw.ifs[n].lkey=+k})})],['lacp aggregation enable',vS(sw=>{onIfs(sw,n=>{sw.ifs[n].lagg=true})})],['lacp key <num> aggregation enable',vS((sw,[k])=>{onIfs(sw,n=>{sw.ifs[n].lkey=+k;sw.ifs[n].lagg=true})})],
 ['no lacp aggregation enable',vS(sw=>{onIfs(sw,n=>{sw.ifs[n].lagg=false})})],['lacp enable',vS(sw=>{onIfs(sw,n=>{sw.ifs[n].lacpEn=true})})],['no lacp enable',vS(sw=>{onIfs(sw,n=>{sw.ifs[n].lacpEn=false})})],['lacp mode active',vS(sw=>{onIfs(sw,n=>{sw.ifs[n].lmode='active'})})],['lacp mode passive',vS(sw=>{onIfs(sw,n=>{sw.ifs[n].lmode='passive'})})]);
/* modelo genérico (escenarios armados y fallas) → campos de EXOS/VOSS */
function osLagFromGeneric(sw){for(const x of xLags(sw)){const L=x.L,M=xMem(sw,x.id).sort((a,b)=>iNum(a)-iNum(b));
 if(sw.os==='exos'){L.master=L.master||M[0]||null;L.alg=L.alg||'L2';if(L.up===false){L.up=true;for(const n of M)sw.ifs[n].up=false}if(!L.master)delete sw.ifs[x.k];continue}
 L.vm=true;L.en=L.up!==false;if(L.lacp){L.lacpEn=true;L.key=x.id;L.mem=[];for(const n of M){const i=sw.ifs[n];i.lacpEn=true;i.lagg=true;i.lkey=x.id;i.lmode=L.lacp}}else{L.lacpEn=false;L.mem=M.slice()}
 if(L.mode==='trunk'&&L.native===1&&!allows(L,1))L.native=-1}if(sw.os==='voss')vMltSync(sw)}

function osLagHint(sw,g){const ns=g.slots.map(s=>PN(sw,s)).sort((a,b)=>iNum(a)-iNum(b)),A=T.A,B=T.B,L0=ns.map(n=>sw.ifs[n].lag).find(x=>x!=null),L=L0!=null?sw.ifs['lag'+L0]:null,o=[];
 if(sw.os==='exos'){const m=iNum(ns[0]),grp=rangeP('exos',ns);
  if(!L)return`enable sharing ${m} grouping ${grp} lacp`;const M=iNum(L.master);
  if(!L.lacp)o.push(`disable sharing ${M}`,`enable sharing ${M} grouping ${grp} lacp`);
  else{if(L.lacp==='passive')o.push(`configure sharing ${M} lacp activity-mode active`);const miss=ns.filter(n=>sw.ifs[n].lag==null);if(miss.length)o.push(`configure sharing ${M} add ports ${rangeP('exos',miss)}`)}
  for(const v of[A,B])if(!(L.mode==='trunk'&&allows(L,v.id)))o.push(`configure vlan ${v.name} add ports ${M} tagged`);
  const dn=ns.filter(n=>!sw.ifs[n].up);if(dn.length)o.push(`enable ports ${rangeP('exos',dn)}`);return o.join('\n')}
 const id=L0!=null?L0:g.id,pr=`interface gigabitEthernet ${rangeP('voss',ns)}\n lacp key ${id} aggregation enable\n lacp enable\n exit`;
 if(!L)return`configure terminal\nmlt ${id} enable\ninterface mlt ${id}\n encapsulation dot1q\n lacp enable key ${id}\n exit\nvlan mlt ${A.id} ${id}\nvlan mlt ${B.id} ${id}\n${pr}`;
 o.push('configure terminal');if(L.en===false)o.push(`mlt ${id} enable`);
 if(!L.lacpEn){if((L.mem||[]).length)o.push(`no mlt ${id} member ${rangeP('voss',L.mem)}`);o.push(`interface mlt ${id}\n lacp enable key ${L.key!=null?L.key:id}\n exit`);o.push(pr.replace(` lacp key ${id}`,` lacp key ${L.key!=null?L.key:id}`))}
 else{const k=L.key;const bad=ns.filter(n=>{const i=sw.ifs[n];return!(i.lacpEn&&i.lagg&&i.lkey===k)});if(bad.length)o.push(`interface gigabitEthernet ${rangeP('voss',bad)}\n lacp key ${k} aggregation enable\n lacp enable\n exit`);const pas=ns.filter(n=>sw.ifs[n].lmode==='passive');if(pas.length&&!bad.length)o.push(`interface gigabitEthernet ${rangeP('voss',pas)}\n lacp mode active\n exit`)}
 if(L.mode!=='trunk')o.push(`interface mlt ${id}\n encapsulation dot1q\n exit`);for(const v of[A,B])if(!(L.mode==='trunk'&&allows(L,v.id)))o.push(`vlan mlt ${v.id} ${id}`);return o.join('\n')}
const lagDisp=(sw,g)=>{const o=sw.os||(OSL[sw.vendor]?sw.vendor:null);if(o==='exos')return'LAG (master '+Math.min(...g.slots.map(s=>iNum(PN(sw,s))))+')';if(o==='voss')return'MLT '+g.id;return null};
/* ---------- Zona 7: ruteo entre sedes (rutas estáticas y OSPF) ----------
   Comandos revisados contra la documentación oficial:
   Cisco IOS: ip route, router ospf, network … area, passive-interface, show ip ospf neighbor.
   HPE Aruba Networking AOS-CX (IP Routing Guide): ip route <prefijo> <next-hop>, router ospf <id>, area <id>,
     ip ospf <id> area <área> (en la interfaz), ip ospf passive, show ip ospf neighbors.
   Juniper Junos: set routing-options static route … next-hop, set routing-options router-id,
     set protocols ospf area 0.0.0.0 interface irb.N [passive], show ospf neighbor, show route. */
const Z7=id=>/^(lab7|lab7b|tsh7|lab7c|sim7)$/.test(id);
const Z7S=[{id:210,name:'TIENDA'},{id:220,name:'BODEGA'},{id:230,name:'CEDIS'}];
const aDot=a=>{a=String(a);if(/^\d+$/.test(a)){const n=+a;return[24,16,8,0].map(b=>Math.floor(n/Math.pow(2,b))%256).join('.')}return a};
const z7Wild=len=>len2mask(len).split('.').map(n=>255-n).join('.');
const aShort=a=>{const d=aDot(a);return String(ip2n(d))};
function z7Def(id,seed,forceV){const R=rng(seed),pick=a=>a[Math.floor(R()*a.length)],VS=['cisco','aruba','juniper','exos','voss'];
 const P=pick(VPAIRS.slice(0,4)),A={id:P[0],name:P[1]},B={id:P[2],name:P[3]},S=pick(Z7S),W={id:900,name:'WAN'},wn='10.'+(1+Math.floor(R()*9))+'.0.';
 const sws=[{name:'MATRIZ',x:170,y:78,lab:'top'},{name:'SUCURSAL',x:430,y:78,lab:'top'}];sws.forEach((s,i)=>s.vendor=forceV&&forceV[i]||pick(VS));
 const pcs=[{name:'PC-'+A.name.slice(0,3)+'1',sw:'MATRIZ',slot:'p1',vlan:A,ip:tnet(A)+'11',x:112,y:216},{name:'PC-'+B.name.slice(0,3)+'1',sw:'MATRIZ',slot:'p2',vlan:B,ip:tnet(B)+'11',x:228,y:216},
  {name:'PC-'+S.name.slice(0,3)+'1',sw:'SUCURSAL',slot:'p1',vlan:S,ip:tnet(S)+'11',x:372,y:216},{name:'PC-'+S.name.slice(0,3)+'2',sw:'SUCURSAL',slot:'p2',vlan:S,ip:tnet(S)+'12',x:488,y:216}];
 const links=[{a:'MATRIZ',as:'u1',b:'SUCURSAL',bs:'u1'}];
 const intent={MATRIZ:{vlans:[A,B,W],access:{p1:A,p2:B,u1:W},trunk:{},svi:{}},SUCURSAL:{vlans:[S,W],access:{p1:S,p2:S,u1:W},trunk:{},svi:{}}};
 const base=SIMB[id]?SIMB[id]:id;
 const d={id,seed,z7:true,A,B,S,W,wn,gwo:'1',zone:7,tk:TKN[base][1],blind:!!BLIND[base],three:false,sws,pcs,links,intent,pre:{MATRIZ:{l2:true},SUCURSAL:{l2:true}},faults:[],goals:[],
  rid:{MATRIZ:'1.1.1.1',SUCURSAL:'2.2.2.2'},wan:{MATRIZ:wn+'1',SUCURSAL:wn+'2'},lans:{MATRIZ:[A,B],SUCURSAL:[S]}};
 if(SIMB[id]){d.sim=id;d.blind=false}
 const pA=pcs[0],pB=pcs[1],s1=pcs[2],s2=pcs[3];
 d.goals.push({from:pA.name,to:s1.ip,label:`${pA.name} (matriz) → ${s1.name} (sucursal)`},{from:s2.name,to:pB.ip,label:`${s2.name} (sucursal) → ${pB.name} (matriz)`},{from:pB.name,to:wn+'2',label:`${pB.name} → SUCURSAL por el enlace WAN (${wn}2)`});
 d.mode=base==='lab7'?'static':base==='lab7b'?'ospf':base==='tsh7'?'tsh':'blind';
 if(base==='tsh7'){for(let tries=0;tries<80;tries++){const pool=['oarea','opass','wanip','lanadv','wanvlan','pcgw','rid'].map(x=>[R(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),ch=[],used=new Set();
   for(const k of pool){if(ch.length>=3)break;const f=z7Fault(k,d,R);if(!f||used.has(f.tgt))continue;used.add(f.tgt);ch.push(f)}
   if(ch.length===3&&ch.filter(f=>/^(oarea|opass|lanadv|rid)$/.test(f.k)).length>=2&&!(ch.some(f=>f.k==='wanip')&&ch.some(f=>f.k==='wanvlan'))){d.faults=ch;break}}}
 return d}
function z7Fault(k,d,R){const side=R()<.5?'MATRIZ':'SUCURSAL',o=side==='MATRIZ'?'SUCURSAL':'MATRIZ',sv=d.sws.find(s=>s.name===side);
 if(k==='oarea')return{k,tgt:side+':wanarea',sw:side,lbl:side,fixed:`${side}: el enlace WAN vuelve al área 0`};
 if(k==='opass')return{k,tgt:side+':wanpass',sw:side,lbl:side,fixed:`${side}: el enlace WAN ya no es pasivo en OSPF`};
 if(k==='wanip')return{k,tgt:side+':wanip',sw:side,lbl:side,bad:d.wn.replace(/\.0\.$/,'.4.')+(side==='MATRIZ'?'1':'2'),fixed:`${side}: IP del enlace WAN corregida (${d.wan[side]}/30)`};
 if(k==='lanadv'){const v=d.lans.MATRIZ[R()<.5?0:1];return{k,tgt:'MATRIZ:lan'+v.id,sw:'MATRIZ',v,lbl:'MATRIZ',fixed:`MATRIZ: la red de ${v.name} (${tnet(v)}0/24) ya se anuncia en OSPF`}}
 if(k==='wanvlan')return{k,tgt:side+':wanvlan',sw:side,lbl:side,fixed:`${side}: el puerto WAN vuelve a la VLAN 900`};
 if(k==='pcgw'){const p=d.pcs.filter(x=>x.sw==='SUCURSAL')[R()<.5?0:1];return{k,tgt:'pc:'+p.name,pc:p.name,lbl:p.name,bad:tnet(p.vlan)+'254',fixed:`${p.name}: gateway corregido`}}
 if(k==='rid')return{k,tgt:'rid',sw:'SUCURSAL',lbl:'SUCURSAL',fixed:'SUCURSAL: router-id único (2.2.2.2)'};
 return null}
const z7Sw=n=>swByName(n);
function z7Svi(sw,v,ip,len,on){if(sw.vendor==='juniper'){sw.act.irb=sw.act.irb||{};if(ip===null){delete sw.act.irb[v.id];const vl=sw.act.vlans[v.name];if(vl)delete vl.l3;return}sw.act.irb[v.id]={addr:ip+'/'+len};const vl=sw.act.vlans[v.name];if(vl){if(on)vl.l3='irb.'+v.id;else delete vl.l3}}
 else{if(ip===null){delete sw.ifs['Vlan'+v.id];return}sw.ifs['Vlan'+v.id]={svi:true,vid:v.id,ip,len,up:on,desc:'',mode:'svi',access:0,allowed:[],native:1}}}
/* OSPF programático (para lo que ya viene hecho o para meter fallas) */
function z7Ospf(sw,rid,vids,opts){opts=opts||{};const pas=opts.passive||[],area=opts.area||{};const v=sw.vendor;
 if(v==='cisco'){sw.ospf={pid:1,rid,nets:[],passive:[],pdef:false};for(const vid of vids){const x=svis(sw).find(s=>s.vid===vid);if(!x||!x.ip)continue;sw.ospf.nets.push({net:netOf(x.ip,x.len),wild:z7Wild(x.len),area:area[vid]!==undefined?area[vid]:'0'})}sw.ospf.passive=pas.map(vid=>'Vlan'+vid)}
 else if(v==='aruba'){sw.ospf={pid:1,rid,areas:['0.0.0.0'],pdef:false};if(Object.values(area).some(a=>a!=='0'))sw.ospf.areas.push('0.0.0.1');for(const vid of vids){const i=sw.ifs['Vlan'+vid];if(!i)continue;i.ospf={pid:1,area:aDot(area[vid]!==undefined?area[vid]:'0'),passive:pas.includes(vid),en:true}}if(sw.os)sw.ospf.en=true}
 else{const a=sw.act;a.rid=rid;a.ospf={areas:{}};for(const vid of vids){const ar=aDot(area[vid]!==undefined?area[vid]:'0');(a.ospf.areas[ar]=a.ospf.areas[ar]||{})['irb.'+vid]={passive:pas.includes(vid)}}}
 CF.sync(sw)}
function z7Build(t){const d=t,M=z7Sw('MATRIZ'),S=z7Sw('SUCURSAL');
 const lanOn=(sw)=>{for(const v of d.lans[sw.name])z7Svi(sw,v,tnet(v)+'1',24,true);if(NEEDRT(sw))sw.iprouting=true;CF.sync(sw)};
 const wanOn=(sw)=>{z7Svi(sw,d.W,d.wan[sw.name],30,true);CF.sync(sw)};
 const ospfOn=(sw,o)=>z7Ospf(sw,d.rid[sw.name],d.lans[sw.name].map(v=>v.id).concat([900]),Object.assign({passive:d.lans[sw.name].map(v=>v.id)},o||{}));
 if(d.mode==='static'||d.mode==='ospf'){for(const sw of[M,S]){lanOn(sw);wanOn(sw)}}
 else if(d.mode==='blind'){lanOn(M);wanOn(M);ospfOn(M);lanOn(S)}
 else{for(const sw of[M,S]){lanOn(sw);wanOn(sw);ospfOn(sw)}
  for(const f of d.faults){const sw=f.sw&&z7Sw(f.sw),pc=f.pc&&pcByName(f.pc);
   if(f.k==='oarea')ospfOn(sw,{area:{900:'1'}});
   else if(f.k==='opass')ospfOn(sw,{passive:d.lans[sw.name].map(v=>v.id).concat([900])});
   else if(f.k==='wanip'){z7Svi(sw,d.W,f.bad,30,true);CF.sync(sw)}
   else if(f.k==='lanadv')z7Ospf(sw,d.rid[sw.name],d.lans.MATRIZ.filter(v=>v!==f.v).map(v=>v.id).concat([900]),{passive:d.lans.MATRIZ.map(v=>v.id)});
   else if(f.k==='wanvlan'){CF.access(sw,'u1',{id:1,name:'default'});CF.sync(sw)}
   else if(f.k==='pcgw')pc.gw=f.bad;
   else if(f.k==='rid'){const o=S;if(o.vendor==='cisco')o.ospf.rid='1.1.1.1';else if(o.vendor==='aruba')o.ospf.rid='1.1.1.1';else{o.act.rid='1.1.1.1';CF.sync(o)}}}}
 for(const sw of t.sws)tut(sw,d.mode==='static'?(sw.name==='MATRIZ'?`Matriz lista: LAN ${d.A.id} y ${d.B.id} con gateway .1 y el enlace WAN ${d.wan.MATRIZ}/30. No sabe llegar a la sucursal.`:`Sucursal lista: LAN ${d.S.id} y enlace WAN ${d.wan.SUCURSAL}/30. No sabe llegar a la matriz.`)
  :d.mode==='ospf'?`Interfaces listas, sin rutas. Aquí va OSPF en el área 0.`:d.mode==='blind'?(sw.name==='MATRIZ'?'Matriz en producción: ya corre OSPF en el área 0. No la toques.':'Sucursal nueva: solo tiene su LAN. Te falta el enlace WAN y OSPF.'):'Este router ya corría OSPF… pero algo cambió. Investiga con comandos show.')}
/* Lo que el router sabe de OSPF */
function z7Info(sw){const sv=svis(sw).filter(x=>x.up&&x.ip),v=sw.vendor,o={on:false,rid:null,ifs:[]};
 const hiIP=()=>sv.map(x=>x.ip).sort((a,b)=>ip2n(b)-ip2n(a))[0]||null;
 if(v==='cisco'){const O=sw.ospf;if(!O)return o;o.on=true;o.rid=O.rid||hiIP();
  for(const x of sv){const nm='Vlan'+x.vid,I=sw.ifs[nm]||{};let ar=I.ospfArea!==undefined?I.ospfArea:null;
   if(ar===null)for(const n of O.nets||[]){const w=ip2n(n.wild),m=4294967295-w;if(((ip2n(x.ip)&m)>>>0)===((ip2n(n.net)&m)>>>0)){ar=n.area;break}}
   if(ar===null)continue;const pas=O.pdef?!(O.nop||[]).includes(nm):(O.passive||[]).includes(nm);o.ifs.push({vid:x.vid,ip:x.ip,len:x.len,area:aDot(ar),passive:pas,name:nm})}
  return o}
 if(v==='aruba'){const O=sw.ospf;if(!O||(sw.os&&!O.en))return o;o.on=true;o.rid=O.rid||hiIP();
  for(const x of sv){const I=sw.ifs['Vlan'+x.vid];if(!I||!I.ospf||(sw.os&&!I.ospf.en))continue;const ar=aDot(I.ospf.area||'0');o.ifs.push({vid:x.vid,ip:x.ip,len:x.len,area:ar,passive:O.pdef?I.ospf.passive!==false:!!I.ospf.passive,name:'vlan'+x.vid,noarea:!(O.areas||[]).map(aDot).includes(ar)})}
  return o}
 const a=sw.act;if(!a.ospf||!Object.keys(a.ospf.areas||{}).length)return o;o.on=true;o.rid=a.rid||sv.map(x=>x.ip).sort((p,q)=>ip2n(p)-ip2n(q))[0]||null;
 for(const[ar,ifs]of Object.entries(a.ospf.areas))for(const[n,c]of Object.entries(ifs)){const u=+n.split('.')[1],x=sv.find(s=>String(s.vid)===String(u)||(a.irb&&a.irb[u]&&a.irb[u].addr&&a.irb[u].addr.startsWith(s.ip+'/')));if(x)o.ifs.push({vid:x.vid,ip:x.ip,len:x.len,area:aDot(ar),passive:!!c.passive,name:n})}
 return o}
/* Vecinos: interfaces no pasivas, misma subred, mismo segmento de capa 2, misma área y router-id distinto */
function z7Nbrs(sw){const E=tEndpoints(),me=z7Info(sw),out=[];if(!me.on||!me.rid)return out;
 for(const o of T.sws){if(o===sw)continue;const ot=z7Info(o);if(!ot.on||!ot.rid)continue;
  for(const a of me.ifs)for(const b of ot.ifs){if(a.passive||b.passive||a.noarea||b.noarea)continue;if(!sameNet(a.ip,b.ip,a.len)||a.len!==b.len)continue;
   const ea=E.find(e=>e.dev===sw&&e.ip===a.ip),eb=E.find(e=>e.dev===o&&e.ip===b.ip);if(!ea||!eb||ea.V!==eb.V||ea.comp!==eb.comp)continue;
   if(a.area!==b.area||me.rid===ot.rid)continue;out.push({sw:o,rid:ot.rid,ip:b.ip,myIf:a,area:a.area})}}
 return out}
/* Por qué no hay vecino (para el tutor y para los show) */
function z7Why(sw){const E=tEndpoints(),me=z7Info(sw),o=T.sws.find(x=>x!==sw),ot=z7Info(o),W=me.ifs.find(i=>i.vid===900),Wo=ot.ifs.find(i=>i.vid===900);
 const myW=svis(sw).find(x=>x.vid===900&&x.up&&x.ip),oW=svis(o).find(x=>x.vid===900&&x.up&&x.ip);
 if(!me.on)return'OSPF no está activo en este router.';if(!myW)return'La interfaz del enlace WAN (VLAN 900) no tiene IP o está abajo.';if(!W)return'La interfaz WAN no está dentro de OSPF.';if(W.passive)return'La interfaz WAN es pasiva: con passive no se mandan hellos y no puede haber vecino.';if(W.noarea)return`El área ${W.area} no está creada en router ospf.`;
 if(!oW)return`Del otro lado (${o.name}) la interfaz WAN no tiene IP o está abajo.`;if(!sameNet(myW.ip,oW.ip,myW.len))return`Las IP del enlace WAN no están en la misma subred (${myW.ip}/${myW.len} y ${oW.ip}/${oW.len}).`;
 const ea=E.find(e=>e.dev===sw&&e.ip===myW.ip),eb=E.find(e=>e.dev===o&&e.ip===oW.ip);if(!ea||!eb||ea.comp!==eb.comp)return'No hay capa 2 entre los dos lados del WAN: revisa el puerto (VLAN 900) en los dos routers.';
 if(!ot.on)return`${o.name} no tiene OSPF activo.`;if(!Wo)return`En ${o.name} la interfaz WAN no está dentro de OSPF.`;if(Wo.passive)return`En ${o.name} la interfaz WAN es pasiva.`;if(Wo.area!==W.area)return`Las áreas no coinciden: aquí ${W.area}, en ${o.name} ${Wo.area}. Los hellos con área distinta se descartan.`;
 if(me.rid===ot.rid)return`Los dos routers tienen el mismo router-id (${me.rid}). Debe ser único.`;return''}
/* Rutas aprendidas por OSPF (todas las interfaces OSPF de los demás routers, pasivas incluidas) */
function z7OspfRoutes(sw){const r=[],conn=svis(sw).filter(x=>x.up&&x.ip),seen=new Set([sw]),q=z7Nbrs(sw).map(n=>({sw:n.sw,nh:n.ip,via:n.myIf,cost:2}));
 while(q.length){const x=q.shift();if(seen.has(x.sw))continue;seen.add(x.sw);const I=z7Info(x.sw);
  for(const i of I.ifs){const net=netOf(i.ip,i.len);if(conn.some(c=>netOf(c.ip,c.len)===net&&c.len===i.len)||r.some(y=>y.net===net&&y.len===i.len))continue;r.push({k:'O',net,len:i.len,nh:x.nh,via:ifName(sw,x.via.vid),metric:x.cost,ia:i.area!==x.via.area})}
  for(const n of z7Nbrs(x.sw))if(!seen.has(n.sw))q.push({sw:n.sw,nh:x.nh,via:x.via,cost:x.cost+1})}
 return r}
const z7Static=sw=>sw.vendor==='juniper'?(sw.act.statics||[]):(sw.sroutes||[]);
const AD={C:0,S:1,O:110};
function z7Lookup(sw,ip){const R=rtab(sw).filter(r=>r.k!=='C'&&sameNet(ip,r.net,r.len));if(!R.length)return null;R.sort((a,b)=>b.len-a.len||AD[a.k]-AD[b.k]);return R[0]}
/* Reenvío salto por salto */
function z7Fwd(E,R,ip,d){if(d>6)return{ok:false,why:'loop',R};if(E.some(e=>e.dev===R&&e.ip===ip))return{ok:true,hops:0,dst:R};
 const conn=E.find(e=>e.dev===R&&sameNet(e.ip,ip,e.len));
 if(conn){const dst=E.find(e=>e.ip===ip&&e.dev!==R&&e.V===conn.V&&e.comp===conn.comp);return dst?{ok:true,hops:0,dst:dst.dev}:{ok:false,why:'nohost',R}}
 if(!routesOn(R))return{ok:false,why:'norouting',R};
 const rt=z7Lookup(R,ip);if(!rt)return{ok:false,why:'noroute',R,ip};
 const out=E.find(e=>e.dev===R&&sameNet(e.ip,rt.nh,e.len)),nh=out&&E.find(e=>e.ip===rt.nh&&e.dev.type==='sw'&&e.V===out.V&&e.comp===out.comp);
 if(!nh)return{ok:false,why:'nhdown',R,nh:rt.nh};
 const N=nh.dev;if(!E.some(e=>e.dev===N&&e.ip===ip)&&!routesOn(N))return{ok:false,why:'norouting',R:N};
 const r=z7Fwd(E,N,ip,d+1);if(r.ok)r.hops++;return r}
function z7Reach(dev,ip){const E=tEndpoints(),mine=E.filter(e=>e.dev===dev);if(!mine.length)return{ok:false,why:'nosrc'};if(mine.some(e=>e.ip===ip))return{ok:true};
 let go,srcIP;
 if(dev.type==='pc'){const src=mine[0];if(!src.V)return{ok:false,why:'nol2'};srcIP=dev.ip;
  if(sameNet(src.ip,ip,src.len)){const dst=E.find(e=>e.ip===ip&&e.dev!==dev);if(!dst)return{ok:false,why:'nohost'};if(dst.V!==src.V||dst.comp!==src.comp)return{ok:false,why:'nol2'};return{ok:true}}
  if(!dev.gw||!sameNet(dev.ip,dev.gw,dev.len))return{ok:false,why:'offnet'};const gw=E.find(e=>e.ip===dev.gw&&e.dev.type==='sw'&&e.V===src.V&&e.comp===src.comp);if(!gw)return{ok:false,why:'nogw'};
  const R=gw.dev;if(!E.some(e=>e.dev===R&&e.ip===ip)&&!routesOn(R))return{ok:false,why:'norouting',R};go=z7Fwd(E,R,ip,0);if(go.ok)go.hops++}
 else{go=z7Fwd(E,dev,ip,0);const rt=z7Lookup(dev,ip),out=E.find(e=>e.dev===dev&&(sameNet(e.ip,ip,e.len)||(rt&&sameNet(e.ip,rt.nh,e.len))));srcIP=out?out.ip:mine[0].ip}
 if(!go.ok)return go;
 const D=go.dst;let back;
 if(D.type==='pc'){const de=E.find(e=>e.dev===D);if(sameNet(D.ip,srcIP,D.len))return{ok:true,routed:go.hops>0,hops:go.hops};const g=de&&E.find(e=>e.ip===D.gw&&e.dev.type==='sw'&&e.V===de.V&&e.comp===de.comp);if(!g)return{ok:false,why:'noreturn',R:null,dst:D,pcgw:true};back=z7Fwd(E,g.dev,srcIP,0)}
 else back=z7Fwd(E,D,srcIP,0);
 if(!back.ok)return{ok:false,why:'noreturn',R:back.R,dst:D,inner:back.why};return{ok:true,routed:go.hops>0,hops:go.hops}}
function z7PingWhy(r,arg,p){const n=r.R&&r.R.name;
 if(r.why==='offnet')return`${arg} está en otra red y esta PC no tiene un gateway válido. Revisa ipconfig.`;
 if(r.why==='nogw')return`La PC se lo manda a su gateway ${p.gw}… y nadie contesta en esa IP dentro de su VLAN.`;
 if(r.why==='norouting')return`${n} no está ruteando (${r.R&&r.R.os==='exos'?'en EXOS falta enable ipforwarding':'en Cisco falta ip routing'}).`;
 if(r.why==='noroute')return`El paquete llega a ${n}, pero ${n} no tiene ninguna ruta hacia ${arg}. Revisa su tabla: ${r.R.os==='exos'?'show iproute':r.R.vendor==='juniper'?'show route':'show ip route'}.`;
 if(r.why==='nhdown')return`${n} tiene una ruta hacia ${arg} por ${r.nh}, pero ese next-hop no contesta en su red (¿enlace WAN, IP o VLAN 900?).`;
 if(r.why==='nohost')return`El paquete llega a la red de ${arg}, pero ahí no contesta nadie con esa IP.`;
 if(r.why==='noreturn')return r.pcgw?`El ping llega a ${r.dst.name}, pero su gateway no sirve para contestar. Revisa su ipconfig.`:`El ping sí llega a ${r.dst.name}, pero la respuesta se pierde en ${n||'el camino'}: no tiene ruta de regreso hacia la red de origen. El ruteo es de ida y vuelta.`;
 if(r.why==='loop')return'El paquete da vueltas entre los routers: hay rutas que se apuntan entre sí.';
 if(r.why==='nol2')return`${arg} está en la misma red, pero no hay camino de capa 2.`;
 return'No hubo respuesta.'}
/* Tabla de ruteo extendida: conectadas, estáticas (Cisco/Aruba/Juniper) y OSPF */
function z7Rtab(sw,o){const st=z7Static(sw);for(const r of st){if(o.some(x=>x.k==='S'&&x.net===r.net&&x.len===r.len&&x.nh===r.nh))continue;const gw=o.find(c=>c.k==='C'&&sameNet(c.ip,r.nh,c.len));if(gw)o.push({k:'S',net:r.net,len:r.len,nh:r.nh,via:gw.via})}
 if(T&&T.z7)for(const r of z7OspfRoutes(sw))if(!o.some(x=>x.k==='S'&&x.net===r.net&&x.len===r.len))o.push(r);return o}
function z7ShowRoute(sw,filt){const R=rtab(sw).filter(r=>!filt||r.k===filt),v=sw.vendor,age='00:0'+(3+(T.seed%6))+':1'+(T.seed%10);
 if(v==='cisco'){const df=R.find(r=>r.k==='S'&&r.len===0),o=filt?[]:['Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP','       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area','       * - candidate default, U - per-user static route','',df?`Gateway of last resort is ${df.nh} to network 0.0.0.0`:'Gateway of last resort is not set',''];
  if(df)o.push(`S*    0.0.0.0/0 [1/0] via ${df.nh}`);
  for(const r of R.filter(r=>r.len>0).sort((a,b)=>ip2n(a.net)-ip2n(b.net)||b.len-a.len)){if(r.k==='C')o.push(`C        ${r.net}/${r.len} is directly connected, ${r.via}`,`L        ${r.ip}/32 is directly connected, ${r.via}`);else if(r.k==='S')o.push(`S        ${r.net}/${r.len} [1/0] via ${r.nh}`);else o.push(`O${r.ia?' IA':'   '}     ${r.net}/${r.len} [110/${r.metric}] via ${r.nh}, ${age}, ${r.via}`)}
  return o.length?o:['']}
 if(v==='aruba'){const o=['','Displaying ipv4 routes selected for forwarding','',"'[x/y]' denotes [distance/metric]",''];
  for(const r of R.sort((a,b)=>ip2n(a.net)-ip2n(b.net))){if(r.k==='S')o.push(`${r.net}/${r.len}, vrf default`,`	via  ${r.nh},  [1/0],  static`);else if(r.k==='O')o.push(`${r.net}/${r.len}, vrf default`,`	via  ${r.nh},  [110/${r.metric}],  ospf`);else o.push(`${r.net}/${r.len}, vrf default`,`	via  ${r.via},  [0/0],  connected`,`${r.ip}/32, vrf default`,`	via  ${r.via},  [0/0],  local`)}
  o.push('','Total Route Count : '+R.reduce((n,r)=>n+(r.k==='C'?2:1),0));return o}
 const n=R.reduce((k,r)=>k+(r.k==='C'?2:1),0),o=['',`inet.0: ${n} destinations, ${n} routes (${n} active, 0 holddown, 0 hidden)`,'+ = Active Route, - = Last Active, * = Both',''];
 for(const r of R.sort((a,b)=>ip2n(a.net)-ip2n(b.net)||a.len-b.len)){if(r.k==='C')o.push(`${r.net}/${r.len}`.padEnd(19)+'*[Direct/0] '+age,`                    >  via ${r.via}`,`${r.ip}/32`.padEnd(19)+'*[Local/0] '+age,`                       Local via ${r.via}`);
  else if(r.k==='S')o.push(`${r.net}/${r.len}`.padEnd(19)+'*[Static/5] '+age,`                    >  to ${r.nh} via ${r.via}`);else o.push(`${r.net}/${r.len}`.padEnd(19)+'*[OSPF/10] '+age+', metric '+r.metric,`                    >  to ${r.nh} via ${r.via}`)}
 return o}
/* show de OSPF por fabricante */
function z7ShowNbr(sw){const N=z7Nbrs(sw),v=sw.vendor,I=z7Info(sw),why=!N.length&&!SC.exam?z7Why(sw):'';const tip=why?[{t:'[tutor] Sin vecinos. '+why,c:'tut'}]:[];
 if(!I.on)return v==='cisco'?[]:v==='aruba'?['No OSPF process is configured.']:[{t:'error: OSPF instance is not running',c:'err'}].concat(tip);
 if(v==='cisco')return['','Neighbor ID     Pri   State           Dead Time   Address         Interface',...N.map(n=>n.rid.padEnd(16)+'  1   FULL/'+(ip2n(n.rid)>ip2n(I.rid)?'DR    ':'BDR   ')+'     00:00:3'+(3+(T.seed%6))+'    '+n.ip.padEnd(16)+n.myIf.name)].concat(tip);
 if(v==='aruba')return['','OSPF Process ID 1 VRF default','==============================','',`Total Number of Neighbors: ${N.length}`,'','Neighbor ID      Priority  State             Nbr Address       Interface','-------------------------------------------------------------------------',...N.map(n=>n.rid.padEnd(17)+'1'.padEnd(10)+('FULL/'+(ip2n(n.rid)>ip2n(I.rid)?'DR':'BDR')).padEnd(18)+n.ip.padEnd(18)+n.myIf.name)].concat(tip);
 return['Address          Interface              State           ID               Pri  Dead',...N.map(n=>n.ip.padEnd(17)+n.myIf.name.padEnd(23)+'Full'.padEnd(16)+n.rid.padEnd(17)+'128    3'+(3+(T.seed%6)))].concat(tip)}
function z7ShowOIf(sw){const I=z7Info(sw),N=z7Nbrs(sw),v=sw.vendor,nb=i=>N.filter(n=>n.myIf.vid===i.vid).length;
 if(!I.on)return v==='juniper'?[{t:'error: OSPF instance is not running',c:'err'}]:['No OSPF process is configured.'];
 if(v==='cisco')return['Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C',...I.ifs.map(i=>('Vl'+i.vid).padEnd(13)+'1'.padEnd(6)+aShort(i.area).padEnd(16)+(i.ip+'/'+i.len).padEnd(19)+'1'.padEnd(6)+(i.passive?'DR':nb(i)?'DR':'WAIT').padEnd(6)+nb(i)+'/'+nb(i))].concat(I.ifs.some(i=>i.passive)&&!SC.exam?[{t:'[tutor] Las interfaces pasivas aparecen aquí (sus redes se anuncian), pero nunca tendrán vecinos.',c:'tut'}]:[]);
 if(v==='aruba')return['','Interface       Area             IP Address/Mask     Cost  State     Status',...I.ifs.map(i=>i.name.padEnd(16)+i.area.padEnd(17)+(i.ip+'/'+i.len).padEnd(20)+'1'.padEnd(6)+(nb(i)?'DR':i.passive?'DR':'Waiting').padEnd(10)+(i.passive?'passive':'up'))];
 return['Interface           State   Area            DR ID           BDR ID          Nbrs',...I.ifs.map(i=>i.name.padEnd(20)+(i.passive?'DR':nb(i)?'DR':'Waiting').padEnd(8)+i.area.padEnd(16)+(I.rid||'0.0.0.0').padEnd(16)+'0.0.0.0'.padEnd(16)+nb(i))]}
function z7ShowProto(sw){const I=z7Info(sw);if(!I.on)return[];const nets=(sw.ospf&&sw.ospf.nets)||[];return['*** IP Routing is NSF aware ***','','Routing Protocol is "ospf 1"',`  Router ID ${I.rid}`,'  Number of areas in this router is 1. 1 normal 0 stub 0 nssa','  Routing for Networks:',...nets.map(n=>`    ${n.net} ${n.wild} area ${n.area}`),...((sw.ospf&&sw.ospf.passive||[]).length?['  Passive Interface(s):',...sw.ospf.passive.map(p=>'    '+p)]:[]),'  Distance: (default is 110)']}
/* Cisco: router ospf */
const z7Area=s=>/^\d+$/.test(s)?+s<=4294967295:isIP(s);
const cO=sw=>sw.ospf;
CIS.config.push(['router ospf <word>',(sw,[p])=>{if(!/^\d+$/.test(p)||+p<1||+p>65535)return[{t:"% Invalid input detected at '^' marker.",c:'err'}];sw.ospf=sw.ospf||{pid:+p,nets:[],passive:[],pdef:false};sw.mode='config-router';if(!sw.iprouting&&!SC.exam)return[{t:'[tutor] Ojo: el ruteo IP está apagado (ip routing). OSPF se configura, pero el switch no va a rutear.',c:'tut'}]}],
 ['no router ospf <word>',sw=>{delete sw.ospf}]);
CIS['config-router']=[['network <ip> <ip> area <word>',(sw,[n,w,a])=>{if(!z7Area(a))return[{t:"% Invalid input detected at '^' marker.",c:'err'}];const O=cO(sw);O.nets=O.nets.filter(x=>!(x.net===n&&x.wild===w));O.nets.push({net:n,wild:w,area:a});if(/^255\./.test(w)&&!SC.exam)return[{t:'[tutor] En "network" va la wildcard, no la máscara: para una /24 es 0.0.0.255 y para una /30 es 0.0.0.3. Bórrala con "no network '+n+' '+w+' area '+a+'".',c:'tut'}]}],
 ['no network <ip> <ip> area <word>',(sw,[n,w])=>{const O=cO(sw);O.nets=O.nets.filter(x=>!(x.net===n&&x.wild===w))}],
 ['router-id <ip>',(sw,[r])=>{const O=cO(sw);if(!O.rid&&!z7Nbrs(sw).length){O.rid=r;return}O.ridNew=r;return['% OSPF: Reload or use "clear ip ospf process" command, for this to take effect']}],['no router-id',sw=>{delete cO(sw).rid}],
 ['passive-interface default',sw=>{cO(sw).pdef=true;cO(sw).nop=[]}],['no passive-interface default',sw=>{cO(sw).pdef=false}],
 ['passive-interface <word>',(sw,[i])=>z7CPas(sw,i,true)],['passive-interface vlan <vid>',(sw,[v])=>z7CPas(sw,'Vlan'+v,true)],
 ['no passive-interface <word>',(sw,[i])=>z7CPas(sw,i,false)],['no passive-interface vlan <vid>',(sw,[v])=>z7CPas(sw,'Vlan'+v,false)],
 ['exit',sw=>{sw.mode='config'}],['end',sw=>{sw.mode='priv'}]];
function z7CPas(sw,i,on){const m=String(i).match(/^v(?:l(?:a(?:n)?)?)?\s*(\d+)$/i);if(!m)return[{t:"% Invalid input detected at '^' marker.",c:'err'},{t:'[tutor] En este lab las interfaces son las SVI: passive-interface Vlan10',c:'tut'}];const n='Vlan'+m[1],O=cO(sw);
 if(O.pdef){O.nop=O.nop||[];if(on)O.nop=O.nop.filter(x=>x!==n);else if(!O.nop.includes(n))O.nop.push(n)}else{if(on){if(!O.passive.includes(n))O.passive.push(n)}else O.passive=O.passive.filter(x=>x!==n)}}
CIS['config-if'].push(['ip ospf <word> area <word>',(sw,[p,a])=>{const i=cIf(sw);if(!i.svi)return[{t:'% IP addresses may not be configured on L2 links.',c:'err'}];if(!z7Area(a))return[{t:"% Invalid input detected at '^' marker.",c:'err'}];i.ospfArea=a;if(!sw.ospf)sw.ospf={pid:+p,nets:[],passive:[],pdef:false}}],['no ip ospf <word> area <word>',sw=>{delete cIf(sw).ospfArea}]);
CIS.priv.push(['clear ip ospf process',sw=>{if(!sw.ospf)return[];if(sw.ospf.ridNew){sw.ospf.rid=sw.ospf.ridNew;delete sw.ospf.ridNew}return['Reset ALL OSPF processes? [no]: yes']}]);
const C7=[['show ip ospf neighbor',sw=>z7ShowNbr(sw)],['show ip ospf neighbors',sw=>z7ShowNbr(sw)],['show ip ospf interface brief',sw=>z7ShowOIf(sw)],['show ip protocols',sw=>z7ShowProto(sw)],['show ip route ospf',sw=>z7ShowRoute(sw,'O')],['show ip route static',sw=>z7ShowRoute(sw,'S')]];
CIS.user.push(...C7);CIS.priv.push(...C7);
/* Aruba AOS-CX */
ARU.config.push(['router ospf <word>',(sw,[p])=>{if(!/^\d+$/.test(p))return[{t:'Invalid input: '+p,c:'err'}];sw.ospf=sw.ospf||{pid:+p,areas:[],pdef:false};sw.mode='config-ospf'}],['no router ospf <word>',sw=>{delete sw.ospf}]);
ARU['config-ospf']=[['router-id <ip>',(sw,[r])=>{sw.ospf.rid=r}],['no router-id',sw=>{delete sw.ospf.rid}],['area <word>',(sw,[a])=>{if(!z7Area(a))return[{t:'Invalid input: '+a,c:'err'}];const d=aDot(a);if(!sw.ospf.areas.includes(d))sw.ospf.areas.push(d)}],['no area <word>',(sw,[a])=>{sw.ospf.areas=sw.ospf.areas.filter(x=>x!==aDot(a))}],
 ['passive-interface default',sw=>{sw.ospf.pdef=true}],['no passive-interface default',sw=>{sw.ospf.pdef=false}],['exit',sw=>{sw.mode='config'}],['end',sw=>{sw.mode='priv'}]];
ARU['config-if'].push(['ip ospf <word> area <word>',(sw,[p,a])=>{const i=cIf(sw);if(!i.svi)return[{t:'Invalid input: ospf',c:'err'},{t:'[tutor] En este lab OSPF va en las interfaces vlan.',c:'tut'}];if(!z7Area(a))return[{t:'Invalid input: '+a,c:'err'}];i.ospf=Object.assign(i.ospf||{},{pid:+p,area:aDot(a)});
  if(!sw.ospf&&!SC.exam)return[{t:'[tutor] Todavía no existe "router ospf '+p+'". Créalo en configuración global (con su área).',c:'tut'}];if(sw.ospf&&!sw.ospf.areas.includes(aDot(a))&&!SC.exam)return[{t:`[tutor] El área ${aDot(a)} no existe en router ospf ${p}: agrégala con "area ${aDot(a)}".`,c:'tut'}]}],
 ['no ip ospf <word> area <word>',sw=>{delete cIf(sw).ospf}],['ip ospf passive',sw=>{const i=cIf(sw);i.ospf=i.ospf||{};i.ospf.passive=true}],['no ip ospf passive',sw=>{const i=cIf(sw);i.ospf=i.ospf||{};i.ospf.passive=false}]);
const A7=[['show ip ospf neighbors',sw=>z7ShowNbr(sw)],['show ip ospf neighbor',sw=>z7ShowNbr(sw)],['show ip ospf interface brief',sw=>z7ShowOIf(sw)],['show ip ospf interface',sw=>z7ShowOIf(sw)],['show ip route ospf',sw=>z7ShowRoute(sw,'O')],['show ip route static',sw=>z7ShowRoute(sw,'S')]];
ARU.priv.push(...A7);ARU.config.push(...A7);
/* Juniper: routing-options y protocols ospf */
function jZ7Path(toks){const a=toks[0].toLowerCase();
 if('routing-options'.startsWith(a)&&a.length>2){const b=kw(toks[1],['static','router-id']);if(b===undefined)return{inc:1};if(!b)return{err:1};
  if(b==='router-id'){const r=toks[2];if(r===undefined)return{z7:{rid:null}};if(!isIP(r))return{err:2,msg:'invalid value'};return{z7:{rid:r}}}
  if(!kw(toks[2],['route']))return toks[2]===undefined?{inc:1}:{err:2};const c=toks[3];if(c===undefined)return{inc:1};if(!TY.cidr(c))return{err:3,msg:'invalid prefix',tut:'Se escribe con prefijo: 192.168.210.0/24 (o 0.0.0.0/0 para la ruta por defecto).'};
  if(toks.length===4)return{z7:{st:c}};if(!kw(toks[4],['next-hop']))return{err:4};const h=toks[5];if(h===undefined)return{inc:1};if(!isIP(h))return{err:5,msg:'invalid value'};return{z7:{st:c,nh:h}}}
 if(kw(toks[0],['vlans','interfaces','protocols','chassis'])!=='protocols')return null;const b=kw(toks[1],['rstp','ospf']);if(b!=='ospf')return null;if(toks.length===2)return{z7:{ospf:true}};if(!kw(toks[2],['area']))return{err:2};const ar=toks[3];if(ar===undefined)return{inc:1};if(!z7Area(ar))return{err:3,msg:'invalid value'};
 if(toks.length===4)return{z7:{area:aDot(ar)}};if(!kw(toks[4],['interface']))return{err:4};const n=toks[5];if(n===undefined)return{inc:1};if(!/^irb\.\d+$/.test(n))return{err:5,tut:'En este lab OSPF va en las interfaces irb: irb.900'};
 if(toks.length===6)return{z7:{area:aDot(ar),oif:n}};if(!kw(toks[6],['passive']))return{err:6};return{z7:{area:aDot(ar),oif:n,passive:true}}}
function jZ7Apply(C,r,set){const x=r.z7;
 if(x.rid!==undefined){if(set){if(!x.rid)return[{t:'missing argument.',c:'err'}];C.rid=x.rid}else delete C.rid;return[]}
 if(x.st){const[a,l]=x.st.split('/'),net=netOf(a,+l);C.statics=C.statics||[];if(set){if(!x.nh)return[{t:'missing argument.',c:'err'}];if(!C.statics.some(s=>s.net===net&&s.len===+l&&s.nh===x.nh))C.statics.push({net,len:+l,nh:x.nh})}else C.statics=C.statics.filter(s=>!(s.net===net&&s.len===+l&&(!x.nh||s.nh===x.nh)));return[]}
 if(x.ospf){if(!set)delete C.ospf;return[]}
 C.ospf=C.ospf||{areas:{}};const A=C.ospf.areas;
 if(set){A[x.area]=A[x.area]||{};if(x.oif){A[x.area][x.oif]=A[x.area][x.oif]||{};if(x.passive)A[x.area][x.oif].passive=true}}
 else{if(!A[x.area])return[];if(x.oif){if(x.passive&&A[x.area][x.oif])delete A[x.area][x.oif].passive;else delete A[x.area][x.oif]}else delete A[x.area]}return[]}
function jZ7Lines(c){const o=[];if(c.rid)o.push('set routing-options router-id '+c.rid);for(const s of c.statics||[])o.push(`set routing-options static route ${s.net}/${s.len} next-hop ${s.nh}`);for(const[a,ifs]of Object.entries((c.ospf||{}).areas||{}))for(const[n,v]of Object.entries(ifs))o.push(`set protocols ospf area ${a} interface ${n}`+(v.passive?' passive':''));return o}
function jZ7Tree(c){const I=n=>' '.repeat(n*4),o=[];if(c.rid||(c.statics||[]).length){o.push('routing-options {');if((c.statics||[]).length){o.push(I(1)+'static {');for(const s of c.statics)o.push(I(2)+`route ${s.net}/${s.len} next-hop ${s.nh};`);o.push(I(1)+'}')}if(c.rid)o.push(I(1)+'router-id '+c.rid+';');o.push('}')}
 const A=(c.ospf||{}).areas||{};if(Object.keys(A).length){o.push('protocols {',I(1)+'ospf {');for(const[a,ifs]of Object.entries(A)){o.push(I(2)+'area '+a+' {');for(const[n,v]of Object.entries(ifs))o.push(v.passive?I(3)+n+' {':I(3)+'interface '+n+';',...(v.passive?[I(4)+'passive;',I(3)+'}']:[]));o.push(I(2)+'}')}o.push(I(1)+'}','}')}
 return o.map(l=>l.replace(/^(\s+)(irb\.\d+) \{$/,'$1interface $2 {'))}
J_OP.push(['show ospf neighbor',sw=>z7ShowNbr(sw)],['show ospf interface',sw=>z7ShowOIf(sw)],['show route protocol ospf',sw=>z7ShowRoute(sw,'O')],['show route protocol static',sw=>z7ShowRoute(sw,'S')],['show configuration protocols',sw=>jZ7Tree(sw.act).filter((l,i,a)=>true)],['show configuration routing-options',sw=>jZ7Tree(sw.act)]);
JT['routing-options']={d:'Opciones de ruteo',next:{static:{d:'Rutas estáticas',next:{route:{d:'Una ruta',arg:{n:'<prefijo>',d:'Por ejemplo 192.168.210.0/24 o 0.0.0.0/0',next:{'next-hop':{d:'Siguiente salto',arg:{n:'<ip>',d:'IP del router vecino'}}}}}}},'router-id':{d:'Router ID',arg:{n:'<ip>',d:'Por ejemplo 1.1.1.1'}}}};
if(JT.protocols&&JT.protocols.next)JT.protocols.next.ospf={d:'OSPF',next:{area:{d:'Área',arg:{n:'<área>',d:'0.0.0.0 es el backbone',next:{interface:{d:'Interfaz en OSPF',arg:{n:'<interfaz>',d:'Por ejemplo irb.900',next:{passive:{d:'Anuncia la red sin mandar hellos'}}}}}}}}};
Object.assign(DESC,{router:'Proceso de ruteo',ospf:'Open Shortest Path First',network:'Redes que entran a OSPF',area:'Área de OSPF','router-id':'Identificador del router',passive:'Sin hellos (solo anuncia)','passive-interface':'Interfaz pasiva',neighbor:'Vecinos',neighbors:'Vecinos',protocols:'Protocolos de ruteo',route:'Ruta',static:'Rutas estáticas'});
MODE_ES['config-router']='configuración de OSPF (config-router)';MODE_ES['config-ospf']='configuración de OSPF (config-ospf)';
/* Objetivos y pistas */
function z7Hint(sw,k,a){if(sw.os)return z7OsHint(sw,k,a);const c=sw.vendor,D=T,wl=len=>len2mask(len).split('.').map(n=>255-n).join('.');a=a||{};
 if(k==='static'){const[net,len]=[a.net,a.len];return c==='cisco'?`configure terminal\nip route ${net} ${len2mask(len)} ${a.nh}`:c==='aruba'?`configure terminal\nip route ${net}/${len} ${a.nh}`:`configure\nset routing-options static route ${net}/${len} next-hop ${a.nh}\ncommit`}
 if(k==='wansvi'){const ip=D.wan[sw.name];return c==='cisco'?`configure terminal\ninterface vlan 900\n ip address ${ip} 255.255.255.252\n no shutdown`:c==='aruba'?`configure terminal\ninterface vlan 900\n ip address ${ip}/30\n no shutdown`:`configure\nset interfaces irb unit 900 family inet address ${ip}/30\nset vlans WAN l3-interface irb.900\ncommit`}
 if(k==='wanport')return c==='cisco'?`configure terminal\ninterface ${PSh(sw,'u1')}\n switchport mode access\n switchport access vlan 900`:c==='aruba'?`configure terminal\ninterface ${PN(sw,'u1')}\n no shutdown\n vlan access 900`:`configure\ndelete interfaces ${PN(sw,'u1')} unit 0 family ethernet-switching vlan members\nset interfaces ${PN(sw,'u1')} unit 0 family ethernet-switching vlan members WAN\ncommit`;
 if(k==='rid')return c==='cisco'?`configure terminal\nrouter ospf 1\n router-id ${D.rid[sw.name]}`:c==='aruba'?`configure terminal\nrouter ospf 1\n router-id ${D.rid[sw.name]}\n area 0.0.0.0`:`configure\nset routing-options router-id ${D.rid[sw.name]}\ncommit`;
 if(k==='oif'){const v=a.v,pas=a.passive,ip=v.id===900?D.wan[sw.name]:tnet(v)+'1',len=v.id===900?30:24,net=netOf(ip,len);
  return c==='cisco'?`configure terminal\nrouter ospf 1\n network ${net} ${wl(len)} area 0`+(pas?`\n passive-interface Vlan${v.id}`:(a.unpas?`\n no passive-interface Vlan${v.id}`:'')):c==='aruba'?`configure terminal\nrouter ospf 1\n area 0.0.0.0\ninterface vlan ${v.id}\n ip ospf 1 area 0.0.0.0`+(pas?'\n ip ospf passive':(a.unpas?'\n no ip ospf passive':'')):`configure\n`+(a.fixArea?`delete protocols ospf area ${a.fixArea} interface irb.${v.id}\n`:'')+(a.unpas?`delete protocols ospf area 0.0.0.0 interface irb.${v.id} passive\n`:'')+`set protocols ospf area 0.0.0.0 interface irb.${v.id}`+(pas?' passive':'')+'\ncommit'}
 if(k==='oarea'){const ip=D.wan[sw.name],net=netOf(ip,30);return c==='cisco'?`configure terminal\nrouter ospf 1\n no network ${net} 0.0.0.3 area 1\n network ${net} 0.0.0.3 area 0`:c==='aruba'?`configure terminal\ninterface vlan 900\n no ip ospf 1 area 0.0.0.1\n ip ospf 1 area 0.0.0.0`:`configure\ndelete protocols ospf area 0.0.0.1 interface irb.900\nset protocols ospf area 0.0.0.0 interface irb.900\ncommit`}
 if(k==='opass')return c==='cisco'?`configure terminal\nrouter ospf 1\n no passive-interface Vlan900`:c==='aruba'?`configure terminal\ninterface vlan 900\n no ip ospf passive`:`configure\ndelete protocols ospf area 0.0.0.0 interface irb.900 passive\ncommit`;
 if(k==='ridfix')return c==='cisco'?`configure terminal\nrouter ospf 1\n router-id 2.2.2.2\nclear ip ospf process`:c==='aruba'?`configure terminal\nrouter ospf 1\n router-id 2.2.2.2`:`configure\nset routing-options router-id 2.2.2.2\ncommit`;
 return''}
const z7PcHint=p=>`netsh interface ip set address "Ethernet0" static ${p.want} 255.255.255.0 ${tnet(p.vlan)}1`;
/* ---- Zona 7 en Extreme ----
   EXOS (Switch Engine): enable ospf, configure ospf routerid, create ospf area, configure ospf add vlan X area A [passive],
     configure ospf delete vlan X, configure ospf vlan X area A; rutas: configure iproute add. show ospf / neighbor / interfaces.
   VOSS (Fabric Engine): router ospf enable, router ospf → router-id; interface vlan N → ip ospf area A, ip ospf enable,
     ip ospf network passive|broadcast; ip route … weight. show ip ospf neighbor / interface.
   Por dentro usan la estructura de Aruba (sw.ospf y i.ospf en la SVI), con on/off propio (en). */
const xO=sw=>sw.ospf||(sw.ospf={pid:1,areas:['0.0.0.0'],pdef:false,en:false});
const xVlanSvi=(sw,n)=>{const v=xvFind(sw,n);if(!v)return{err:xErr(`Error: VLAN "${n}" does not exist.`)};const i=sw.ifs['Vlan'+v.id];if(!i||!i.ip)return{err:xErr(`Error: VLAN ${v.name} does not have an IP address configured.`,`Primero la IP: configure vlan ${v.name} ipaddress …`)};return{v,i}};
function exOspfAdd(sw,n,a,pas){const r=xVlanSvi(sw,n);if(r.err)return r.err;const O=xO(sw),A=aDot(a);if(!O.areas.includes(A))return xErr(`Error: Area ${A} does not exist.`,`Créala: create ospf area ${A}`);if(r.i.ospf&&r.i.ospf.area)return xErr(`Error: VLAN ${r.v.name} is already configured for OSPF.`,`Para cambiarla: configure ospf delete vlan ${r.v.name} y vuelve a agregarla.`);r.i.ospf={pid:1,area:A,passive:!!pas,en:true};sw.dirty=true}
function exShowOspf(sw){const O=sw.ospf||{},I=z7Info(sw);return['','OSPF             : '+(O.en?'Enabled':'Disabled')+'     MPLS LSP as Next-Hop: No','RouterId         : '+(I.rid||'0.0.0.0').padEnd(14)+' RouterId Selection  : '+(O.rid?'Configured':'Automatic'),'ASBR             : No             ABR                 : '+(new Set(I.ifs.map(i=>i.area)).size>1?'Yes':'No'),'ExtLSA           : 0              ExtLSAChecksum      : 0x0','OriginateNewLSA  : 1              ReceivedNewLSA      : '+z7Nbrs(sw).length,'SpfHoldTime      : 3s             Num of Areas        : '+(O.areas||['0.0.0.0']).length,'Single Area      : '+((O.areas||[]).length>1?'No':'Yes')+'            Interfaces          : '+I.ifs.length]}
function exShowONbr(sw){const N=z7Nbrs(sw),I=z7Info(sw),why=!N.length&&!SC.exam?z7Why(sw):'';if(!(sw.ospf&&sw.ospf.en))return[{t:'Error: OSPF is not enabled.',c:'err'}].concat(why?[xTu(why)]:[]);
 return['Neighbor ID     Pri State              Up/Dead Time             Address        Interface','          BFD Session State','='.repeat(89),...N.flatMap(n=>[n.rid.padEnd(16)+'  1 FULL      /'+(ip2n(n.rid)>ip2n(I.rid)?'DR ':'BDR')+'     00:00:1'+(T.seed%10)+':0'+(3+T.seed%6)+'/00:00:00:3'+(T.seed%9)+'  '+n.ip.padEnd(16)+xvName(sw,n.myIf.vid),'            None']),`Total number of neighbors: ${N.length} (All neighbors in Full state)`].concat(why?[xTu('Sin vecinos. '+why)]:[])}
function exShowOIf(sw){const I=z7Info(sw),N=z7Nbrs(sw),en=sw.ospf&&sw.ospf.en,nb=i=>N.filter(n=>n.myIf.vid===i.vid).length;
 const all=Object.values(sw.ifs).filter(i=>i.svi&&i.ospf&&i.ip);return['VLAN      IP Address         AREA ID        Flags      Cost State   Neighbors',...all.map(i=>{const x=I.ifs.find(y=>y.vid===i.vid);return xvName(sw,i.vid).slice(0,10).padEnd(10)+(i.ip.padEnd(15)+'/'+i.len).padEnd(19)+aDot(i.ospf.area||'0').padEnd(16)+('-'+(en?'r':'-')+'if'+(i.ospf.passive?'p':'-')+'--').padEnd(11)+'4/A'.padEnd(5)+(x?(i.ospf.passive?'DR':nb(x)?(ip2n(I.rid||'0.0.0.0')>ip2n((N.find(n=>n.myIf.vid===i.vid)||{}).rid||'0.0.0.0')?'DR':'BDR'):'WAIT'):'DOWN').padEnd(8)+(x?nb(x):0)}),'','Flags:  b - BFD protection configured, f - Interface Forwarding Enabled,','        i - Interface OSPF Enabled, n - Multinetted VLAN,','        p - Passive Interface, r - Router OSPF Enable,','Cost:   A - Automatic Cost, C - Configured Cost.','','Total number of interfaces: '+all.length]}
EXO.x.push(['enable ospf',xd(sw=>{xO(sw).en=true;if(!sw.iprouting)return[xTu('Ojo: sin enable ipforwarding las VLAN no rutean aunque OSPF arme vecinos.')]})],['disable ospf',xd(sw=>{xO(sw).en=false})],
 ['configure ospf routerid <ip>',xd((sw,[r])=>{xO(sw).rid=r})],['configure ospf routerid automatic',xd(sw=>{delete xO(sw).rid})],
 ['create ospf area <ip>',xd((sw,[a])=>{const O=xO(sw),A=aDot(a);if(O.areas.includes(A))return xErr(`Error: Area ${A} already exists.`);O.areas.push(A)})],['delete ospf area <ip>',xd((sw,[a])=>{const O=xO(sw),A=aDot(a);if(A==='0.0.0.0')return xErr('Error: Cannot delete the backbone area.');O.areas=O.areas.filter(x=>x!==A)})],
 ['configure ospf add vlan <word> area <ip>',(sw,[n,a])=>exOspfAdd(sw,n,a,false)],['configure ospf add vlan <word> area <ip> passive',(sw,[n,a])=>exOspfAdd(sw,n,a,true)],
 ['configure ospf delete vlan <word>',xd((sw,[n])=>{const v=xvFind(sw,n);if(!v)return xErr(`Error: VLAN "${n}" does not exist.`);const i=sw.ifs['Vlan'+v.id];if(i)delete i.ospf})],
 ['configure ospf vlan <word> area <ip>',xd((sw,[n,a])=>{const r=xVlanSvi(sw,n);if(r.err)return r.err;const O=xO(sw),A=aDot(a);if(!O.areas.includes(A))return xErr(`Error: Area ${A} does not exist.`);if(!r.i.ospf)return xErr(`Error: VLAN ${r.v.name} is not configured for OSPF.`);r.i.ospf.area=A})],
 ['show ospf',sw=>exShowOspf(sw)],['show ospf neighbor',sw=>exShowONbr(sw)],['show ospf interfaces',sw=>exShowOIf(sw)],['show ospf interface',sw=>exShowOIf(sw)]);
/* VOSS */
function vShowONbr(sw){const N=z7Nbrs(sw),why=!N.length&&!SC.exam?z7Why(sw):'';return[...vTime(),'='.repeat(80),'                         OSPF Neighbors - GlobalRouter','='.repeat(80),'INTERFACE       NBRROUTERID     NBRIPADDR       PRIO_STATE    RTXQLEN PERM TTL','-'.repeat(80),...N.map(n=>n.myIf.ip.padEnd(16)+n.rid.padEnd(16)+n.ip.padEnd(16)+'1    Full     0       Dyn   3'+(T.seed%9)),'','Total ospf neighbors: '+N.length].concat(why?[xTu('Sin vecinos. '+why)]:[])}
function vShowOIf(sw){const I=z7Info(sw),N=z7Nbrs(sw),all=Object.values(sw.ifs).filter(i=>i.svi&&i.ospf&&i.ip);return[...vTime(),'='.repeat(100),'                                   OSPF Interface - GlobalRouter','='.repeat(100),'INTERFACE       AREAID          ADM  IFST    MET  PRIO DESIGRTR        BACKUPDESIGRTR  TYPE     AUTHTYPE','-'.repeat(100),
 ...all.map(i=>{const x=I.ifs.find(y=>y.vid===i.vid),nb=x&&N.find(n=>n.myIf.vid===i.vid),me=I.rid||'0.0.0.0';return i.ip.padEnd(16)+aDot(i.ospf.area||'0').padEnd(16)+(i.ospf.en?'en':'dis').padEnd(5)+(x?(i.ospf.passive?'DR':nb?'DR':'Waiting'):'Down').padEnd(8)+'1'.padEnd(5)+'1'.padEnd(5)+(x?i.ip:'0.0.0.0').padEnd(16)+(nb?nb.ip:'0.0.0.0').padEnd(16)+(i.ospf.passive?'passive':'brdcst').padEnd(9)+'none'}),'','All '+all.length+' out of '+all.length+' Total Num of OSPF interfaces displayed']}
function vShowOspf(sw){const O=sw.ospf||{},I=z7Info(sw);return[...vTime(),'='.repeat(64),'                    OSPF General - GlobalRouter','='.repeat(64),'   RouterId: '+(I.rid||'0.0.0.0'),'   AdminStat: '+(O.en?'enabled':'disabled'),'   VersionNumber: 2','   AreaBdrRtrStatus: '+(new Set(I.ifs.map(i=>i.area)).size>1?'true':'false'),'   ASBdrRtrStatus: false','   Number of Areas: '+(O.areas||['0.0.0.0']).length,'   Number of neighbors: '+z7Nbrs(sw).length]}
const V7=[['show ip ospf neighbor',sw=>vShowONbr(sw)],['show ip ospf interface',sw=>vShowOIf(sw)],['show ip ospf',sw=>vShowOspf(sw)]];
for(const m of['user','priv','config'])VSS[m].push(...V7);
VSS.config.push(['router ospf enable',sw=>{xO(sw).en=true;sw.dirty=true}],['no router ospf enable',sw=>{xO(sw).en=false;sw.dirty=true}],['router ospf',sw=>{xO(sw);sw.mode='config-ospf'}]);
VSS['config-ospf']=[['router-id <ip>',(sw,[r])=>{const O=xO(sw);if(O.en&&z7Nbrs(sw).length&&O.rid!==r)return xErr('Error: Disable OSPF before changing the router ID','Apágalo antes: no router ospf enable (en configuración global), cambia el router-id y vuelve a router ospf enable.');O.rid=r;sw.dirty=true}],['no router-id',sw=>{delete xO(sw).rid}],
 ['area <ip>',(sw,[a])=>{const O=xO(sw),A=aDot(a);if(!O.areas.includes(A))O.areas.push(A);sw.dirty=true}],['no area <ip>',(sw,[a])=>{const O=xO(sw),A=aDot(a);if(A!=='0.0.0.0')O.areas=O.areas.filter(x=>x!==A)}],['exit',sw=>{sw.mode='config'}],['end',sw=>{sw.mode='priv'}],...V7];
const vOif=(sw,f)=>{const i=vIf(sw);if(!i.svi)return xErr("% Invalid input detected at '^' marker.",'En este lab OSPF va en interface vlan.');i.ospf=i.ospf||{pid:1,area:'0.0.0.0',passive:false,en:false};const r=f(i.ospf);sw.dirty=true;return r};
VSS['config-if'].push(['ip ospf area <ip>',(sw,[a])=>vOif(sw,o=>{if(o.en)return xErr('Error: Disable OSPF on the interface before changing the area','Primero: no ip ospf enable; luego ip ospf area …; y otra vez ip ospf enable.');o.area=aDot(a)})],['ip ospf enable',sw=>vOif(sw,o=>{o.en=true;if(!xO(sw).en)return[xTu('OSPF global todavía está apagado: router ospf enable en configuración global.')];if(!xO(sw).areas.includes(aDot(o.area||'0')))return[xTu(`El área ${aDot(o.area)} no existe en router ospf: agrégala con area ${aDot(o.area)}.`)]})],['no ip ospf enable',sw=>vOif(sw,o=>{o.en=false})],
 ['ip ospf network passive',sw=>vOif(sw,o=>{o.passive=true})],['ip ospf network broadcast',sw=>vOif(sw,o=>{o.passive=false})]);
function z7OsHint(sw,k,a){const D=T,os=sw.os,vn=sw.vlans[900]||'WAN';a=a||{};
 const exAddL=(v,pas)=>{const nm=xvName(sw,v.id),i=sw.ifs['Vlan'+v.id];return(i&&i.ospf&&i.ospf.area?`configure ospf delete vlan ${nm}\n`:'')+`configure ospf add vlan ${nm} area 0.0.0.0`+(pas?' passive':'')};
 if(os==='exos'){if(k==='static')return a.len===0?`configure iproute add default ${a.nh}`:`configure iproute add ${a.net}/${a.len} ${a.nh}`;if(k==='wansvi')return`configure vlan ${vn} ipaddress ${D.wan[sw.name]}/30`;if(k==='wanport')return`configure vlan ${vn} add ports ${dPort('exos',PN(sw,'u1'))} untagged`;
  if(k==='rid')return`configure ospf routerid ${D.rid[sw.name]}\nenable ospf`;if(k==='oif')return exAddL(a.v,a.passive);if(k==='oarea'||k==='opass')return exAddL(D.W,false);if(k==='ridfix')return'disable ospf\nconfigure ospf routerid 2.2.2.2\nenable ospf';return''}
 const vo=(id,L)=>`configure terminal\ninterface vlan ${id}\n${L.map(x=>' '+x).join('\n')}\n exit`;
 if(k==='static')return`configure terminal\nip route ${a.net} ${len2mask(a.len)} ${a.nh} weight 10`;if(k==='wansvi')return vo(900,[`ip address ${D.wan[sw.name]} 255.255.255.252`]);if(k==='wanport')return`configure terminal\nvlan members add 900 ${dPort('voss',PN(sw,'u1'))}`;
 if(k==='rid')return`configure terminal\nrouter ospf\n router-id ${D.rid[sw.name]}\n exit\nrouter ospf enable`;if(k==='ridfix')return'configure terminal\nno router ospf enable\nrouter ospf\n router-id 2.2.2.2\n exit\nrouter ospf enable';
 if(k==='oif'){const i=sw.ifs['Vlan'+a.v.id],on=i&&i.ospf&&i.ospf.en;return vo(a.v.id,[...(on?['no ip ospf enable']:[]),'ip ospf area 0.0.0.0',...(a.passive?['ip ospf network passive']:(a.unpas?['ip ospf network broadcast']:[])),'ip ospf enable'])}
 if(k==='oarea')return vo(900,['no ip ospf enable','ip ospf area 0.0.0.0','ip ospf enable']);if(k==='opass')return vo(900,['ip ospf network broadcast']);return''}
function z7Checks(){const D=T,r=[],M=z7Sw('MATRIZ'),S=z7Sw('SUCURSAL');
 if(D.faults.length){D.faults.forEach((f,i)=>{const ok=z7Fixed(f);r.push({who:{name:f.lbl||('Falla '+(i+1)),type:'x'},k:'fault',t:ok?f.fixed:'Escondida en algún lugar de la red',ok,hint:z7FaultHint(f)})});return r}
 if(D.mode==='static'){const sN=netOf(tnet(D.S)+'0',24);
  r.push({who:M,k:'static',t:`Ruta estática a la sucursal: ${sN}/24 por ${D.wan.SUCURSAL}`,ok:rtab(M).some(x=>x.k==='S'&&x.len===24&&x.net===sN&&x.nh===D.wan.SUCURSAL),hint:z7Hint(M,'static',{net:sN,len:24,nh:D.wan.SUCURSAL})});
  r.push({who:S,k:'static',t:`Ruta por defecto (0.0.0.0/0) hacia la matriz: ${D.wan.MATRIZ}`,ok:rtab(S).some(x=>x.k==='S'&&x.len===0&&x.nh===D.wan.MATRIZ),hint:z7Hint(S,'static',{net:'0.0.0.0',len:0,nh:D.wan.MATRIZ})});return r}
 const routers=D.mode==='blind'?[S]:[M,S];
 for(const sw of routers){const I=z7Info(sw);
  if(D.mode==='blind'){const w=svis(sw).find(x=>x.vid===900);r.push({who:sw,k:'wansvi',t:`Interfaz WAN (VLAN 900) con ${D.wan[sw.name]}/30, encendida`,ok:!!w&&w.up&&w.ip===D.wan[sw.name]&&w.len===30,hint:z7Hint(sw,'wansvi')})}
  r.push({who:sw,k:'rid',t:`OSPF activo con router-id ${D.rid[sw.name]}`,ok:I.on&&I.rid===D.rid[sw.name],hint:z7Hint(sw,'rid')});
  const W=I.ifs.find(i=>i.vid===900);r.push({who:sw,k:'oif',t:'Enlace WAN (VLAN 900) en OSPF área 0, sin passive: aquí se forma el vecino',ok:!!W&&W.area==='0.0.0.0'&&!W.passive&&!W.noarea,hint:z7Hint(sw,'oif',{v:D.W,passive:false,unpas:!!W&&W.passive})});
  for(const v of D.lans[sw.name]){const L=I.ifs.find(i=>i.vid===v.id);r.push({who:sw,k:'oif',t:`LAN ${v.id} (${v.name}) en OSPF área 0 como pasiva: se anuncia sin mandar hellos a las PCs`,ok:!!L&&L.area==='0.0.0.0'&&L.passive&&!L.noarea,hint:z7Hint(sw,'oif',{v,passive:true})})}}
 r.push({who:M,k:'nbr',t:'MATRIZ y SUCURSAL son vecinos OSPF (estado FULL)',ok:z7Nbrs(M).some(n=>n.sw===S),hint:(M.os==='exos'?'show ospf neighbor':M.os==='voss'?'show ip ospf neighbor':M.vendor==='juniper'?'show ospf neighbor':'show ip ospf neighbor'+(M.vendor==='aruba'?'s':''))});
 for(const p of D.pcs)if(D.badGw===p.name)r.push({who:p,k:'pcip',t:`Gateway de ${p.name}: ${tnet(p.vlan)}1`,ok:p.gw===tnet(p.vlan)+'1',hint:z7PcHint(p)});
 return r}
function z7Fixed(f){const sw=f.sw&&z7Sw(f.sw),I=sw&&z7Info(sw),W=I&&I.ifs.find(i=>i.vid===900);
 if(f.k==='oarea')return!!W&&W.area==='0.0.0.0'&&!W.noarea;
 if(f.k==='opass')return!!W&&!W.passive;
 if(f.k==='wanip'){const w=svis(sw).find(x=>x.vid===900);return!!w&&w.up&&w.ip===T.wan[sw.name]&&w.len===30}
 if(f.k==='lanadv')return I.ifs.some(i=>i.vid===f.v.id&&i.area==='0.0.0.0');
 if(f.k==='wanvlan'){const i=eff(sw).ifs[PN(sw,'u1')];return i.up&&i.mode==='access'&&i.access===900}
 if(f.k==='pcgw'){const p=pcByName(f.pc);return p.gw===tnet(p.vlan)+'1'}
 if(f.k==='rid'){const a=z7Info(z7Sw('MATRIZ')).rid,b=z7Info(z7Sw('SUCURSAL')).rid;return!!a&&!!b&&a!==b}
 return true}
function z7FaultHint(f){const sw=f.sw&&z7Sw(f.sw);
 if(f.k==='oarea')return z7Hint(sw,'oarea');if(f.k==='opass')return z7Hint(sw,'opass');if(f.k==='wanip')return z7Hint(sw,'wansvi');
 if(f.k==='lanadv')return z7Hint(sw,'oif',{v:f.v,passive:true});if(f.k==='wanvlan')return z7Hint(sw,'wanport');if(f.k==='pcgw')return z7PcHint(pcByName(f.pc));if(f.k==='rid')return z7Hint(sw,'ridfix');return''}
function z7Solutions(){const D=T,o=[];
 const wrap=(sw,L)=>{if(!L.length)return;if(sw.os){o.push({t:sw.name+' · '+VLAB(sw),s:osWrap(sw,L.filter(Boolean))});return}const lines=[];for(const h of L)for(const l of h.split('\n'))if(!/^(configure terminal|configure|commit)$/.test(l))lines.push(l);
  let body;if(sw.vendor==='cisco'){const ro=[],rest=[];let inR=false;for(const l of lines){if(l==='router ospf 1'){inR=true;continue}if(inR&&l.startsWith(' ')){if(!ro.includes(l))ro.push(l);continue}inR=false;rest.push(l)}body=rest.concat(ro.length?['router ospf 1',...ro]:[])}
  else if(sw.vendor==='aruba'){const ro=[],rest=[];let inR=false;for(const l of lines){if(l==='router ospf 1'){inR=true;continue}if(inR&&l.startsWith(' ')){if(!ro.includes(l))ro.push(l);continue}inR=false;rest.push(l)}body=(ro.length?['router ospf 1',...ro]:[]).concat(rest)}
  else body=[...new Set(lines)];
  const clr=body.includes('clear ip ospf process');body=body.filter(l=>l!=='clear ip ospf process');
  o.push({t:sw.name+' · '+VLAB(sw),s:(sw.vendor==='cisco'?'enable\n':'')+(sw.vendor==='juniper'?'configure\n':'configure terminal\n')+body.join('\n')+(sw.vendor==='juniper'?'\ncommit':'\nend\n'+(clr?'clear ip ospf process\n':'')+'write memory')})};
 if(D.faults.length){for(const sw of D.sws)wrap(sw,D.faults.filter(f=>f.sw===sw.name).map(z7FaultHint));for(const f of D.faults.filter(f=>f.pc))o.push({t:f.pc,s:z7FaultHint(f)});return o}
 const C=z7Checks();for(const sw of D.sws)wrap(sw,C.filter(c=>c.who===sw&&c.k!=='nbr').map(c=>c.hint));
 for(const p of D.pcs)if(D.badGw===p.name)o.push({t:p.name,s:z7PcHint(p)});return o}
function z7Texts(){const D=T,A=D.A,B=D.B,S=D.S,vs=D.sws.map(s=>`${s.name}: ${VLAB(s)}`).join(' · '),g=D.goals.map(x=>`<li><code>${x.from}</code> → <code>${x.to}</code></li>`).join(''),sN=tnet(S)+'0/24';
 const RT7=`<table class="stack"><thead><tr><th>Para…</th><th>Cisco IOS</th><th>Aruba AOS-CX</th><th>Juniper Junos</th></tr></thead><tbody><tr><td>Ruta a una red</td><td><code>ip route ${tnet(S)}0 255.255.255.0 ${D.wan.SUCURSAL}</code></td><td><code>ip route ${sN} ${D.wan.SUCURSAL}</code></td><td><code>set routing-options static route ${sN} next-hop ${D.wan.SUCURSAL}</code></td></tr><tr><td>Ruta por defecto</td><td><code>ip route 0.0.0.0 0.0.0.0 ${D.wan.MATRIZ}</code></td><td><code>ip route 0.0.0.0/0 ${D.wan.MATRIZ}</code></td><td><code>set routing-options static route 0.0.0.0/0 next-hop ${D.wan.MATRIZ}</code></td></tr><tr><td>Ver la tabla</td><td><code>show ip route</code></td><td><code>show ip route</code></td><td><code>show route</code></td></tr></tbody></table>`;
 const OS7=`<table class="stack"><thead><tr><th>Para…</th><th>Cisco IOS</th><th>Aruba AOS-CX</th><th>Juniper Junos</th></tr></thead><tbody><tr><td>Proceso y router-id</td><td><code>router ospf 1</code><br><code>router-id 1.1.1.1</code></td><td><code>router ospf 1</code><br><code>router-id 1.1.1.1</code><br><code>area 0.0.0.0</code></td><td><code>set routing-options router-id 1.1.1.1</code></td></tr><tr><td>Meter una red al área 0</td><td><code>network ${D.wn}0 0.0.0.3 area 0</code><br><small>(wildcard, no máscara)</small></td><td><code>interface vlan 900</code><br><code>ip ospf 1 area 0.0.0.0</code></td><td><code>set protocols ospf area 0.0.0.0 interface irb.900</code></td></tr><tr><td>LAN pasiva (anuncia sin hellos)</td><td><code>passive-interface Vlan${A.id}</code></td><td><code>interface vlan ${A.id}</code><br><code>ip ospf passive</code></td><td><code>set protocols ospf area 0.0.0.0 interface irb.${A.id} passive</code></td></tr><tr><td>Vecinos</td><td><code>show ip ospf neighbor</code></td><td><code>show ip ospf neighbors</code></td><td><code>show ospf neighbor</code></td></tr><tr><td>Rutas aprendidas</td><td><code>show ip route ospf</code></td><td><code>show ip route ospf</code></td><td><code>show route protocol ospf</code></td></tr><tr><td>Interfaces en OSPF</td><td><code>show ip ospf interface brief</code></td><td><code>show ip ospf interface brief</code></td><td><code>show ospf interface</code></td></tr></tbody></table>`;
 const map=`<p class="small">Matriz: ${A.name} ${tnet(A)}0/24 y ${B.name} ${tnet(B)}0/24 · Sucursal: ${S.name} ${sN} · Enlace WAN (VLAN 900): ${D.wn}0/30, MATRIZ .1 y SUCURSAL .2</p>`;
 if(D.mode==='static')return{h:'Dos sedes con rutas estáticas',tk:`Ticket #${D.tk} · prioridad alta · de: Gerencia de sucursales`,
  p:`"Abrimos la sucursal nueva (${S.name}) y ya tiene su enlace con la matriz, pero nadie de la sucursal llega a los sistemas." Los dos routers tienen sus LAN y el enlace WAN listos, pero <strong>ninguno sabe llegar a la red del otro</strong>. En MATRIZ pon una ruta estática hacia la red de la sucursal; en SUCURSAL, una <strong>ruta por defecto</strong> hacia la matriz.`,
  goal:`Las PCs de una sede llegan a las de la otra. Vendors: ${vs}.`,
  guide:`<summary>Antes de empezar: cómo se resuelve este ticket</summary><ol class="pasos"><li><strong>Comprueba el problema:</strong> desde ${D.goals[0].from}, <code>ping ${D.goals[0].to}</code>. Luego mira la tabla de MATRIZ: solo tiene sus redes conectadas.</li><li><strong>MATRIZ:</strong> ruta a ${sN} con next-hop ${D.wan.SUCURSAL} (la IP del otro lado del WAN).</li><li><strong>SUCURSAL:</strong> como solo tiene una salida, basta una ruta por defecto 0.0.0.0/0 hacia ${D.wan.MATRIZ}.</li><li><strong>Ida y vuelta:</strong> si solo pones una de las dos, el ping llega pero la respuesta no sabe regresar.</li></ol>${map}${RT7}<ul>${g}</ul>`};
 if(D.mode==='ospf')return{h:'OSPF entre matriz y sucursal',tk:`Ticket #${D.tk} · prioridad media · de: Arquitectura de red`,
  p:`"Vamos a abrir más sucursales y no queremos escribir rutas a mano en cada una." Configura <strong>OSPF en el área 0</strong> en los dos routers: router-id ${D.rid.MATRIZ} en MATRIZ y ${D.rid.SUCURSAL} en SUCURSAL, el enlace WAN activo para formar vecinos y las LAN como <strong>pasivas</strong>. Ya no hay rutas estáticas.`,
  goal:`Los routers son vecinos FULL y cada uno aprende las redes del otro. Vendors: ${vs}.`,
  guide:`<summary>Antes de empezar: cómo se resuelve este ticket</summary><ol class="pasos"><li><strong>Router-id</strong> fijo en cada router: así lo identificas en los show y no cambia si una interfaz se cae.</li><li><strong>Enlace WAN en el área 0</strong> y sin passive: por ahí viajan los hellos y se forma el vecino.</li><li><strong>LAN en el área 0 como pasivas:</strong> sus redes se anuncian, pero no se mandan hellos hacia las PCs.</li><li><strong>Verifica:</strong> vecino en FULL y rutas <em>O</em> en la tabla. Luego, los pings.</li></ol>${map}${OS7}<ul>${g}</ul>`};
 if(D.mode==='tsh')return{h:'Troubleshooting: la sucursal se quedó sola',tk:`Ticket #${D.tk} · prioridad ALTA · de: Mesa de ayuda`,
  p:`"Desde la ventana de cambios de anoche, la sucursal no llega a la matriz." Los dos routers corrían OSPF y funcionaba. Hay <strong>3 fallas</strong> entre las PCs, el enlace WAN y OSPF.`,
  goal:`Encuentra y corrige las 3 fallas; las dos sedes se vuelven a ver. Vendors: ${vs}.`,
  guide:`<summary>Método: de abajo hacia arriba</summary><ol class="pasos"><li><strong>¿Hay vecino?</strong> <code>show ip ospf neighbor</code> (Juniper: <code>show ospf neighbor</code>). Si no hay, la falla está en el WAN o en OSPF.</li><li><strong>Capa 2 y 3 del WAN:</strong> ¿el puerto está en la VLAN 900? ¿Las dos IP están en la misma /30? <code>ping</code> al otro lado.</li><li><strong>OSPF en el WAN:</strong> misma área en los dos lados, sin passive y router-id distintos.</li><li><strong>¿Se anuncian todas las LAN?</strong> Compara la tabla de cada router con las redes del otro.</li><li><strong>Las PCs:</strong> <code>ipconfig</code>, el gateway debe ser la .1 de su red.</li></ol>${map}${OS7}`};
 const blind=!SC.exam;return{h:SC.exam?'Certificación: parte práctica':'A ciegas: conecta la nueva sucursal',tk:`Ticket #${D.tk} · prioridad alta · de: Arquitectura de red`,
  p:`"La sucursal nueva (${S.name}) ya tiene su LAN funcionando. Súmala a la red." La MATRIZ ya corre OSPF en el área 0 con router-id ${D.rid.MATRIZ} y su lado del WAN es ${D.wan.MATRIZ}/30. En SUCURSAL configura el enlace WAN (VLAN 900, ${D.wan.SUCURSAL}/30) y OSPF en el área 0 con router-id ${D.rid.SUCURSAL}: WAN activa y LAN pasiva. No toques la matriz. Sin guía ni pistas.`,
  goal:`Las dos sedes se ven por OSPF. Vendors: ${vs}.`,guide:blind?`<summary>Modo a ciegas: qué cuenta</summary><p>Aquí no hay pasos, ni checklist, ni pistas: solo el objetivo y los pings. Si te atoras, regresa a TK-7002 y vuelve.</p><p>Los comandos con error no restan.</p>`:''}}

/* ---------- Zona 8: seguridad del acceso (port security, DHCP snooping, ACL) ----------
   Comandos revisados contra la documentación oficial:
   Cisco IOS: switchport port-security [maximum|mac-address sticky|violation], ip dhcp snooping [vlan], ip dhcp snooping trust,
     ip access-list extended, ip access-group … in|out.
   HPE Aruba Networking AOS-CX: port-access port-security enable; interface → port-access port-security → enable, client-limit, sticky-learn enable;
     port-access security violation action shutdown; dhcpv4-snooping (global y en vlan), dhcpv4-snooping trust; access-list ip; apply access-list ip … routed-in.
   Juniper Junos (ELS): switch-options interface … interface-mac-limit N packet-action shutdown, persistent-learning;
     vlans … forwarding-options dhcp-security (troncales confiables por defecto); firewall family inet filter …; interfaces irb unit N family inet filter input. */
const Z8=id=>/^(lab8|lab8b|lab8c|tsh8|lab8d|sim8)$/.test(id);
Object.assign(SLOT.cisco,{p3:['GigabitEthernet0/3','Gi0/3',3],p4:['GigabitEthernet0/4','Gi0/4',4]});Object.assign(SLOT.aruba,{p3:['1/1/3','1/1/3',3],p4:['1/1/4','1/1/4',4]});Object.assign(SLOT.juniper,{p3:['ge-0/0/3','ge-0/0/3',4],p4:['ge-0/0/4','ge-0/0/4',5]});
function z8Def(id,seed,forceV){const R=rng(seed),pick=a=>a[Math.floor(R()*a.length)],VS=['cisco','aruba','juniper'];
 const A={id:10,name:'VENTAS'},B={id:30,name:'INVITADOS'};
 const sws=[{name:'CORE',x:300,y:46,lab:'right'},{name:'ACC1',x:300,y:150,lab:'right'}];sws.forEach((s,i)=>s.vendor=forceV&&forceV[i]||pick(VS));
 const base=SIMB[id]?SIMB[id]:id;
 const mac=i=>'00:1a:2b:'+(16+i).toString(16)+':'+(40+Math.floor(R()*150)).toString(16)+':'+(16+Math.floor(R()*200)).toString(16);
 const pcs=[{name:'PC-VEN1',sw:'ACC1',slot:'p1',vlan:A,ip:tnet(A)+'11',x:150,y:240,mac:mac(1)},{name:'PC-VEN2',sw:'ACC1',slot:'p2',vlan:A,ip:tnet(A)+'12',x:250,y:240,mac:mac(2)},{name:'PC-INV1',sw:'ACC1',slot:'p4',vlan:B,ip:tnet(B)+'11',x:450,y:240,mac:mac(4)}];
 const rogue=/^(lab8b|lab8d|sim8)$/.test(base);
 if(rogue||base==='tsh8')pcs.push({name:'ROUTER-CASA',sw:'ACC1',slot:'p3',vlan:A,ip:'192.168.0.1',x:350,y:240,mac:'c8:3a:35:0b:7e:01',rogue:true,gw:''});
 const links=[{a:'CORE',as:'u1',b:'ACC1',bs:'u1'}];
 const intent={CORE:{vlans:[A,B],access:{},trunk:{u1:[A,B]},svi:{}},ACC1:{vlans:[A,B],access:{p1:A,p2:A,p4:B},trunk:{u1:[A,B]},svi:{}}};
 if(pcs.some(p=>p.rogue))intent.ACC1.access.p3=A;
 const d={id,seed,z8:true,pdefs:pcs,A,B,zone:8,tk:TKN[base][1],blind:!!BLIND[base],three:false,sws,pcs,links,intent,pre:{CORE:{l2:true},ACC1:{l2:true}},faults:[],goals:[],base};
 if(SIMB[id]){d.sim=id;d.blind=false}
 d.mode=base==='lab8'?'ps':base==='lab8b'?'snoop':base==='lab8c'?'acl':base==='tsh8'?'tsh':'blind';
 const[a1,a2,b1]=pcs;
 if(d.mode==='acl')d.goals.push({from:b1.name,to:tnet(B)+'1',label:`${b1.name} llega a su gateway (sigue teniendo salida)`},{from:a1.name,to:a2.ip,label:`${a1.name} → ${a2.name}`},{from:a1.name,to:tnet(B)+'1',label:`${a1.name} → gateway de INVITADOS`});
 else d.goals.push({from:a1.name,to:tnet(A)+'1',label:`${a1.name} llega a su gateway`},{from:a2.name,to:tnet(A)+'1',label:`${a2.name} llega a su gateway`},{from:b1.name,to:tnet(B)+'1',label:`${b1.name} llega a su gateway`});
 if(d.mode==='tsh'){const acc=sws[1].vendor;for(let t=0;t<80;t++){const pool=['errdis','notrust','rogue','aclall','aclwrong','pcgw'].filter(k=>!(k==='errdis'&&acc!=='cisco')&&!(k==='notrust'&&acc==='juniper')).map(x=>[R(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);const ch=[];
   for(const k of pool){if(ch.length>=3)break;if(ch.some(f=>(f.g==='dhcp'&&/^(notrust|rogue)$/.test(k))||(f.g==='acl'&&/^acl/.test(k))))continue;ch.push(z8Fault(k,d))}
   if(ch.length===3){d.faults=ch;break}}}
 return d}
function z8Fault(k,d){
 if(k==='errdis')return{k,g:'ps',sw:'ACC1',lbl:'ACC1',fixed:'ACC1: el puerto de PC-VEN2 volvió a la vida (shutdown y no shutdown)'};
 if(k==='notrust')return{k,g:'dhcp',sw:'ACC1',lbl:'ACC1',fixed:'ACC1: el uplink es confiable para DHCP y las PCs de VENTAS ya tienen IP'};
 if(k==='rogue')return{k,g:'dhcp',sw:'ACC1',lbl:'ACC1',fixed:'El router casero ya no reparte IP y las PCs de VENTAS tienen la IP correcta'};
 if(k==='aclall')return{k,g:'acl',sw:'CORE',lbl:'CORE',fixed:'CORE: la ACL de INVITADOS ya permite lo demás (sin el deny implícito de todo)'};
 if(k==='aclwrong')return{k,g:'acl',sw:'CORE',lbl:'CORE',fixed:'CORE: la ACL está aplicada en la interfaz de INVITADOS, de entrada'};
 return{k:'pcgw',g:'pc',pc:'PC-INV1',lbl:'PC-INV1',bad:tnet(d.B)+'254',fixed:'PC-INV1: gateway corregido'}}
const z8S=n=>swByName(n);
const Z8C=sw=>sw.vendor==='juniper'?(sw.act.z8||{}):(sw.z8||{});
const Z8W=sw=>sw.vendor==='juniper'?(sw.act.z8=sw.act.z8||{}):(sw.z8=sw.z8||{});
/* ---------- estado de seguridad ---------- */
function z8PS(sw,slot){const c=Z8C(sw),n=PN(sw,slot);if(sw.vendor==='juniper'){const x=(c.ps||{})[n]||{};return{on:!!x.max,max:x.max||0,sticky:!!x.persist,viol:x.act||'',n}}
 const x=(c.ps||{})[n]||{};if(sw.vendor==='aruba')return{on:!!c.apsg&&!!x.on,max:x.max||1,sticky:!!x.sticky,viol:x.viol||'notify',n,gl:!!c.apsg,ifon:!!x.on};
 return{on:!!x.on,max:x.max||1,sticky:!!x.sticky,viol:x.viol||'shutdown',n}}
function z8Snoop(sw,vid){const c=Z8C(sw);if(sw.vendor==='juniper'){const v=Object.entries(sw.act.vlans||{}).find(([nm,o])=>+o.id===vid||+o.vid===vid||+o['vlan-id']===vid);const nm=v?v[0]:null;return!!nm&&(c.dhcpsec||[]).includes(nm)}
 return!!(c.snoop&&c.snoop.on&&(c.snoop.vlans||[]).includes(vid))}
function z8Trust(sw,slot){const c=Z8C(sw),n=PN(sw,slot);if(sw.vendor==='juniper'){const i=eff(sw).ifs[n];return!!i&&i.mode==='trunk'}return!!(c.snoop&&(c.snoop.trust||[]).includes(n))}
/* ---------- DHCP en las PCs ---------- */
function z8Renew(p){const D=T,acc=z8S('ACC1'),E=tEndpoints(),me=E.find(e=>e.dev===p);
 const port=acc&&eff(acc).ifs[PN(acc,p.slot)];if(!me||!port||!port.up)return{ok:false,why:'link'};const vid=p.vlan.id,sn=z8Snoop(acc,vid);
 const offers=[];
 const rg=D.pcs.find(x=>x.rogue);if(rg&&rg!==p){const re=E.find(e=>e.dev===rg);if(re&&me.V===re.V&&me.comp===re.comp){if(!sn||z8Trust(acc,rg.slot))offers.push({rogue:true});else offers.push({blocked:'rogue'})}}
 const core=z8S('CORE'),sv=svis(core).find(s=>s.vid===vid&&s.up&&s.ip);const ce=sv&&E.find(e=>e.dev===core&&e.ip===sv.ip);
 if(ce&&ce.V===me.V&&ce.comp===me.comp){if(!sn||z8Trust(acc,'u1'))offers.push({legit:true});else offers.push({blocked:'legit'})}
 const ok=offers.find(o=>o.rogue)||offers.find(o=>o.legit),idx=D.pcs.filter(x=>!x.rogue&&x.vlan===p.vlan).indexOf(p);
 if(ok&&ok.rogue){p.ip='192.168.0.'+(100+idx);p.len=24;p.gw='192.168.0.1';p.dhcpSrv='192.168.0.1'}
 else if(ok){p.ip=tnet(p.vlan)+(50+idx);p.len=24;p.gw=tnet(p.vlan)+'1';p.dhcpSrv=tnet(p.vlan)+'1'}
 else{p.ip='169.254.'+(17+idx*13)+'.'+(40+idx*7);p.len=16;p.gw='';p.dhcpSrv=''}
 return{ok:!!ok,rogue:!!(ok&&ok.rogue),blocked:offers.filter(o=>o.blocked).map(o=>o.blocked)}}
const z8Legit=p=>p.ip.startsWith(tnet(p.vlan))&&p.gw===tnet(p.vlan)+'1';
/* ---------- ACL ---------- */
function z8Ace(v,toks){// devuelve {act,proto,src,dst} o null
 let i=0;if(/^\d+$/.test(toks[0]))i=1;const act=(toks[i]||'').toLowerCase();if(act!=='permit'&&act!=='deny')return null;
 const proto=(toks[i+1]||'').toLowerCase();if(!/^(ip|icmp|tcp|udp|any)$/.test(proto))return null;let j=i+2;
 const addr=()=>{const t=toks[j];if(t===undefined)return null;
  if(t.toLowerCase()==='any'){j++;return{net:'0.0.0.0',len:0}}
  if(v==='cisco'){if(t.toLowerCase()==='host'){const ip=toks[j+1];if(!isIP(ip||''))return null;j+=2;return{net:ip,len:32}}
   const w=toks[j+1];if(!isIP(t)||!isIP(w||''))return null;const len=mask2len(w.split('.').map(n=>255-n).join('.'));if(len===null)return null;j+=2;return{net:netOf(t,len),len}}
  const m=t.match(/^([\d.]+)(?:\/([\d.]+))?$/);if(!m||!isIP(m[1]))return null;let len=32;if(m[2]){len=/^\d+$/.test(m[2])?+m[2]:mask2len(m[2]);if(len===null||len>32)return null}j++;return{net:netOf(m[1],len),len}};
 const src=addr();if(!src)return null;const dst=addr();if(!dst)return null;return{act,proto,src,dst,seq:i?+toks[0]:null,txt:toks.slice(i).join(' ')}}
function z8AclOf(sw,vid,dir){const c=Z8C(sw);if(sw.vendor==='juniper'){const f=((c.fin||{})[vid]||{})[dir];return f?{name:f,jun:true,terms:(c.fw||{})[f]||null}:null}
 const n=((c.aclIf||{})[vid]||{})[dir];return n?{name:n,aces:(c.acl||{})[n]||null}:null}
function z8AclPass(sw,vid,dir,src,dst){const a=z8AclOf(sw,vid,dir);if(!a)return{ok:true};
 if(a.jun){if(!a.terms)return{ok:true};for(const t of Object.values(a.terms)){const m=(!t.src||sameNet(src,t.src.net,t.src.len))&&(!t.dst||sameNet(dst,t.dst.net,t.dst.len))&&(!t.proto||t.proto==='icmp');if(m){if(!t.act)continue;return{ok:t.act==='accept',name:a.name,why:t.act==='accept'?'':'term '+t.name}}}return{ok:false,name:a.name,why:'descarte implícito al final del filtro'}}
 if(!a.aces)return{ok:true};for(const e of a.aces){if(!/^(ip|icmp|any)$/.test(e.proto))continue;if(sameNet(src,e.src.net,e.src.len)&&sameNet(dst,e.dst.net,e.dst.len))return{ok:e.act==='permit',name:a.name,why:e.act==='permit'?'':e.txt}}
 return{ok:false,name:a.name,why:'deny implícito al final de la lista'}}
/* ---------- alcance: L2 + ruteo en el CORE + ACL ---------- */
function z8Reach(dev,ip){const E=tEndpoints(),mine=E.filter(e=>e.dev===dev);if(!mine.length)return{ok:false,why:'nosrc'};if(mine.some(e=>e.ip===ip))return{ok:true};
 const src=mine[0];if(!src.V)return{ok:false,why:'nol2'};
 if(sameNet(src.ip,ip,src.len)){const dst=E.find(e=>e.ip===ip&&e.dev!==dev);if(!dst)return{ok:false,why:'nohost'};if(dst.V!==src.V||dst.comp!==src.comp)return{ok:false,why:'nol2'};
  if(dst.dev.type==='sw'){const vin=src.V;const a=z8AclPass(dst.dev,vin,'in',dev.ip,ip);if(!a.ok)return{ok:false,why:'acl',a,R:dst.dev,dir:'in',vid:vin}}return{ok:true}}
 if(dev.type!=='pc')return{ok:false,why:'nohost'};
 if(!dev.gw||!sameNet(dev.ip,dev.gw,dev.len))return{ok:false,why:'offnet'};const gw=E.find(e=>e.ip===dev.gw&&e.dev.type==='sw'&&e.V===src.V&&e.comp===src.comp);if(!gw)return{ok:false,why:'nogw'};
 const R=gw.dev;if(!routesOn(R))return{ok:false,why:'norouting',R};const out=E.find(e=>e.dev===R&&sameNet(e.ip,ip,e.len));if(!out)return{ok:false,why:'noroute',R};
 const vi=src.V,vo=out.V;let a=z8AclPass(R,vi,'in',dev.ip,ip);if(!a.ok)return{ok:false,why:'acl',a,R,dir:'in',vid:vi};
 if(out.ip===ip)return{ok:true,routed:true,hops:1};
 a=z8AclPass(R,vo,'out',dev.ip,ip);if(!a.ok)return{ok:false,why:'acl',a,R,dir:'out',vid:vo};
 const dst=E.find(e=>e.ip===ip&&e.dev!==R&&e.V===out.V&&e.comp===out.comp);if(!dst)return{ok:false,why:'nohost'};
 if(dst.dev.type==='pc'&&(!dst.dev.gw||E.find(e=>e.ip===dst.dev.gw&&e.dev===R)==null))return{ok:false,why:'noreturn'};
 a=z8AclPass(R,vo,'in',ip,dev.ip);if(!a.ok)return{ok:false,why:'acl',a,R,dir:'in',vid:vo,reply:true};
 a=z8AclPass(R,vi,'out',ip,dev.ip);if(!a.ok)return{ok:false,why:'acl',a,R,dir:'out',vid:vi,reply:true};
 return{ok:true,routed:true,hops:1}}
function z8PingWhy(r,arg,p){if(r.why==='acl')return`El paquete ${r.reply?'de regreso ':''}lo bloquea la ACL ${r.a.name} (${r.dir==='in'?'de entrada':'de salida'} en la VLAN ${r.vid} de ${r.R.name}): ${r.a.why}. Para una ACL nada es "por default permitido".`;
 if(r.why==='offnet'||r.why==='nogw')return p.ip.startsWith('169.254')?'La PC no tiene IP: no recibió respuesta de ningún DHCP (169.254 = APIPA).':p.gw==='192.168.0.1'?'La PC tiene una IP 192.168.0.x: se la dio un DHCP que no es el de la empresa. Mira ipconfig /all.':`${arg} está en otra red y la PC no tiene un gateway válido. Revisa ipconfig.`;
 if(r.why==='nol2')return'No hay camino de capa 2: ¿el puerto está apagado o en otra VLAN?';
 return'No hubo respuesta.'}
/* ---------- construcción ---------- */
function z8Svi(sw,v,ip){if(sw.vendor==='juniper'){sw.act.irb=sw.act.irb||{};sw.act.irb[v.id]={addr:ip+'/24'};const vl=sw.act.vlans[v.name];if(vl)vl.l3='irb.'+v.id}else sw.ifs['Vlan'+v.id]={svi:true,vid:v.id,ip,len:24,up:true,desc:'',mode:'svi',access:0,allowed:[],native:1};CF.sync(sw)}
function z8SetPS(sw,slot){const c=Z8W(sw),n=PN(sw,slot);c.ps=c.ps||{};if(sw.vendor==='juniper')c.ps[n]={max:1,act:'shutdown',persist:true};else if(sw.vendor==='aruba'){c.apsg=true;c.ps[n]={on:true,max:1,sticky:true,viol:'shutdown'}}else c.ps[n]={on:true,max:1,sticky:true,viol:'shutdown',macs:[]};CF.sync(sw)}
function z8SetSnoop(sw,vid,trust){const c=Z8W(sw);if(sw.vendor==='juniper'){const nm=Object.keys(sw.act.vlans).find(k=>+sw.act.vlans[k].id===vid);c.dhcpsec=[...new Set((c.dhcpsec||[]).concat([nm]))]}else{c.snoop={on:true,vlans:[vid],trust:trust?[PN(sw,'u1')]:[]}}CF.sync(sw)}
function z8SetAcl(sw,vid,opts){opts=opts||{};const c=Z8W(sw),A=T.A,B=T.B;
 if(sw.vendor==='juniper'){c.fw={'NO-INVITADOS':{BLOQUEO:{name:'BLOQUEO',src:{net:tnet(B)+'0',len:24},dst:{net:tnet(A)+'0',len:24},act:'discard'}}};if(!opts.noPermit)c.fw['NO-INVITADOS'].RESTO={name:'RESTO',act:'accept'};c.fin={[vid]:{in:'NO-INVITADOS'}}}
 else{const ace=sw.vendor==='cisco'?[z8Ace('cisco',['deny','ip',tnet(B)+'0','0.0.0.255',tnet(A)+'0','0.0.0.255'])]:[z8Ace('aruba',['10','deny','any',tnet(B)+'0/255.255.255.0',tnet(A)+'0/255.255.255.0'])];
  if(!opts.noPermit)ace.push(sw.vendor==='cisco'?z8Ace('cisco',['permit','ip','any','any']):z8Ace('aruba',['20','permit','any','any','any']));c.acl={'NO-INVITADOS':ace};c.aclIf={[vid]:{in:'NO-INVITADOS'}}}
 CF.sync(sw)}
function z8Build(t){const d=t,C=z8S('CORE'),A1=z8S('ACC1');
 z8Svi(C,d.A,tnet(d.A)+'1');z8Svi(C,d.B,tnet(d.B)+'1');if(C.vendor==='cisco')C.iprouting=true;
 for(const p of d.pcs){const q=d.pdefs.find(x=>x.name===p.name);p.mac=q.mac;p.rogue=!!q.rogue;if(!p.rogue){p.dhcp=true;p.dhcpSrv=tnet(p.vlan)+'1';p.lines=[];tut(p,`${p.name} · IP por DHCP · comandos: ipconfig, ipconfig /all, ipconfig /renew, ping, cls`)}else{p.len=24;p.gw='';p.lines=[];tut(p,'Este no es una PC: es un router casero que alguien conectó en la toma de la sala de juntas.')}}
 const ven=d.pcs.filter(p=>!p.rogue&&p.vlan===d.A);
 if(d.mode==='snoop'||d.mode==='blind'){ven.forEach((p,i)=>{p.ip='192.168.0.'+(100+i);p.gw='192.168.0.1';p.dhcpSrv='192.168.0.1'})}
 if(d.mode==='tsh'){z8SetAcl(C,d.B.id);if(A1.vendor!=='juniper'){z8SetPS(A1,'p1');z8SetPS(A1,'p2')}
  for(const f of d.faults){
   if(f.k==='errdis'){const i=A1.ifs[PN(A1,'p2')];i.up=false;i.errdis=true;tut(A1,'%PM-4-ERR_DISABLE: psecure-violation error detected on '+PN(A1,'p2')+', putting '+PN(A1,'p2')+' in err-disable state')}
   if(f.k==='notrust'){z8SetSnoop(A1,d.A.id,false);ven.forEach((p,i)=>{p.ip='169.254.'+(17+i*13)+'.'+(40+i*7);p.len=16;p.gw='';p.dhcpSrv=''})}
   if(f.k==='rogue'){ven.forEach((p,i)=>{p.ip='192.168.0.'+(100+i);p.gw='192.168.0.1';p.dhcpSrv='192.168.0.1'})}
   if(f.k==='aclall')z8SetAcl(C,d.B.id,{noPermit:true});
   if(f.k==='aclwrong')z8SetAcl(C,d.A.id);
   if(f.k==='pcgw'){const p=pcByName(f.pc);p.gw=f.bad}}
  if(!d.faults.some(f=>f.k==='rogue')&&d.pcs.some(p=>p.rogue))z8Disable(A1,'p3')}
 for(const sw of t.sws)tut(sw,d.mode==='ps'?(sw.name==='ACC1'?'ACC1 de ventas: los puertos funcionan, pero cualquiera puede conectar lo que quiera.':'CORE: gateway de VENTAS y de INVITADOS. No hace falta tocarlo.'):d.mode==='snoop'?(sw.name==='ACC1'?'Algo en este piso está repartiendo IP que no son de la empresa…':'CORE: es el DHCP legítimo de las VLAN 10 y 30.'):d.mode==='acl'?(sw.name==='CORE'?'CORE: rutea entre VENTAS e INVITADOS… y eso es justo el problema.':'ACC1: sin cambios aquí.'):d.mode==='blind'?(sw.name==='ACC1'?'Piso de ventas recién instalado. Asegúralo.':'CORE: DHCP y gateway. No lo toques.'):'Esto funcionaba ayer. Investiga con comandos show.')}
function z8Disable(sw,slot){CF.up(sw,slot,false);CF.sync(sw)}
const z8Down=(sw,slot)=>{const i=eff(sw).ifs[PN(sw,slot)];return!i||!i.up};
/* ---------- comandos: Cisco ---------- */
const zc=sw=>Z8W(sw);
CIS['config-if'].push(
 ['switchport port-security',sw=>{const i=cIf(sw);if(i.mode!=='access')return[{t:`Command rejected: ${sw.ctx.if} is a dynamic port.`,c:'err'},{t:'[tutor] Port security solo va en puertos de acceso: primero switchport mode access.',c:'tut'}];const c=zc(sw);c.ps=c.ps||{};c.ps[sw.ctx.if]=Object.assign(c.ps[sw.ctx.if]||{max:1,viol:'shutdown',macs:[]},{on:true})}],
 ['no switchport port-security',sw=>{const c=zc(sw);if(c.ps&&c.ps[sw.ctx.if])c.ps[sw.ctx.if].on=false}],
 ['switchport port-security maximum <word>',(sw,[n])=>{if(!/^\d+$/.test(n)||+n<1||+n>8192)return[{t:"% Invalid input detected at '^' marker.",c:'err'}];const c=zc(sw);c.ps=c.ps||{};(c.ps[sw.ctx.if]=c.ps[sw.ctx.if]||{viol:'shutdown',macs:[]}).max=+n}],
 ['switchport port-security mac-address sticky',sw=>{const c=zc(sw);c.ps=c.ps||{};(c.ps[sw.ctx.if]=c.ps[sw.ctx.if]||{max:1,viol:'shutdown',macs:[]}).sticky=true}],
 ['no switchport port-security mac-address sticky',sw=>{const c=zc(sw);if(c.ps&&c.ps[sw.ctx.if])c.ps[sw.ctx.if].sticky=false}],
 ['switchport port-security violation <word>',(sw,[v])=>{const w=['shutdown','restrict','protect'].find(x=>x.startsWith(v.toLowerCase()));if(!w)return[{t:"% Invalid input detected at '^' marker.",c:'err'}];const c=zc(sw);c.ps=c.ps||{};(c.ps[sw.ctx.if]=c.ps[sw.ctx.if]||{max:1,macs:[]}).viol=w}],
 ['ip dhcp snooping trust',sw=>{const c=zc(sw);c.snoop=c.snoop||{on:false,vlans:[],trust:[]};if(!c.snoop.trust.includes(sw.ctx.if))c.snoop.trust.push(sw.ctx.if)}],
 ['no ip dhcp snooping trust',sw=>{const c=zc(sw);if(c.snoop)c.snoop.trust=c.snoop.trust.filter(x=>x!==sw.ctx.if)}],
 ['ip access-group <word> <word>',(sw,[n,dir])=>{const i=cIf(sw);if(!i.svi)return[{t:'[tutor] En este lab la ACL se aplica en la interfaz vlan (SVI).',c:'tut'}];const dd=['in','out'].find(x=>x===dir.toLowerCase());if(!dd)return[{t:"% Invalid input detected at '^' marker.",c:'err'}];const c=zc(sw);c.aclIf=c.aclIf||{};(c.aclIf[i.vid]=c.aclIf[i.vid]||{})[dd]=n;if(!(c.acl||{})[n]&&!SC.exam)return[{t:`[tutor] Ojo: la ACL ${n} todavía no existe. Aplicada vacía no filtra nada.`,c:'tut'}]}],
 ['no ip access-group <word> <word>',(sw,[n,dir])=>{const i=cIf(sw),c=zc(sw);if(c.aclIf&&c.aclIf[i.vid])delete c.aclIf[i.vid][dir.toLowerCase()]}]);
CIS.config.push(['ip dhcp snooping',sw=>{const c=zc(sw);c.snoop=c.snoop||{vlans:[],trust:[]};c.snoop.on=true}],['no ip dhcp snooping',sw=>{const c=zc(sw);if(c.snoop)c.snoop.on=false}],
 ['ip dhcp snooping vlan <vlist>',(sw,[l])=>{const c=zc(sw);c.snoop=c.snoop||{on:false,vlans:[],trust:[]};c.snoop.vlans=[...new Set(c.snoop.vlans.concat(parseList(l)))];if(!c.snoop.on&&!SC.exam)return[{t:'[tutor] Falta encenderlo de forma global: ip dhcp snooping.',c:'tut'}]}],
 ['no ip dhcp snooping vlan <vlist>',(sw,[l])=>{const c=zc(sw);if(c.snoop)c.snoop.vlans=c.snoop.vlans.filter(v=>!parseList(l).includes(v))}],
 ['ip access-list extended <word>',(sw,[n])=>{const c=zc(sw);c.acl=c.acl||{};c.acl[n]=c.acl[n]||[];sw.ctx.acl=n;sw.mode='config-ext-nacl'}],
 ['no ip access-list extended <word>',(sw,[n])=>{const c=zc(sw);if(c.acl)delete c.acl[n]}]);
CIS['config-ext-nacl']=[['exit',sw=>{sw.mode='config'}],['end',sw=>{sw.mode='priv'}]];
const C8=[['show port-security',sw=>z8ShowPS(sw)],['show port-security interface <if>',(sw,[i])=>z8ShowPS(sw,normIf('cisco',i))],['show ip dhcp snooping',sw=>z8ShowSnoop(sw)],['show access-lists',sw=>z8ShowAcl(sw)],['show ip access-lists',sw=>z8ShowAcl(sw)],['show interfaces status err-disabled',sw=>z8ShowErr(sw)]];
CIS.user.push(...C8);CIS.priv.push(...C8);
/* ---------- comandos: Aruba AOS-CX ---------- */
ARU.config.push(['port-access port-security enable',sw=>{zc(sw).apsg=true}],['no port-access port-security enable',sw=>{zc(sw).apsg=false}],
 ['dhcpv4-snooping',sw=>{const c=zc(sw);c.snoop=c.snoop||{vlans:[],trust:[]};c.snoop.on=true}],['no dhcpv4-snooping',sw=>{const c=zc(sw);if(c.snoop)c.snoop.on=false}],
 ['access-list ip <word>',(sw,[n])=>{const c=zc(sw);c.acl=c.acl||{};c.acl[n]=c.acl[n]||[];sw.ctx.acl=n;sw.mode='config-acl-ip'}],['no access-list ip <word>',(sw,[n])=>{const c=zc(sw);if(c.acl)delete c.acl[n]}]);
ARU['config-vlan'].push(['dhcpv4-snooping',sw=>{const c=zc(sw);c.snoop=c.snoop||{on:false,vlans:[],trust:[]};const v=+sw.ctx.vlan;if(!c.snoop.vlans.includes(v))c.snoop.vlans.push(v);if(!c.snoop.on&&!SC.exam)return[{t:'[tutor] Falta encenderlo de forma global: dhcpv4-snooping (en configuración global).',c:'tut'}]}],['no dhcpv4-snooping',sw=>{const c=zc(sw);if(c.snoop)c.snoop.vlans=c.snoop.vlans.filter(x=>x!==+sw.ctx.vlan)}]);
ARU['config-if'].push(['port-access port-security',sw=>{if(cIf(sw).svi)return[{t:'Invalid input: port-access',c:'err'}];const c=zc(sw);c.ps=c.ps||{};c.ps[sw.ctx.if]=c.ps[sw.ctx.if]||{on:false,max:1,sticky:false,viol:'notify'};sw.mode='config-if-port-security'}],
 ['port-access security violation action shutdown',sw=>{const c=zc(sw);c.ps=c.ps||{};(c.ps[sw.ctx.if]=c.ps[sw.ctx.if]||{on:false,max:1}).viol='shutdown'}],
 ['no port-access security violation action shutdown',sw=>{const c=zc(sw);if(c.ps&&c.ps[sw.ctx.if])c.ps[sw.ctx.if].viol='notify'}],
 ['dhcpv4-snooping trust',sw=>{const c=zc(sw);c.snoop=c.snoop||{on:false,vlans:[],trust:[]};if(!c.snoop.trust.includes(sw.ctx.if))c.snoop.trust.push(sw.ctx.if)}],['no dhcpv4-snooping trust',sw=>{const c=zc(sw);if(c.snoop)c.snoop.trust=c.snoop.trust.filter(x=>x!==sw.ctx.if)}],
 ['apply access-list ip <word> <word>',(sw,[n,d])=>{const i=cIf(sw);if(!i.svi)return[{t:'[tutor] En este lab la ACL se aplica en la interface vlan con routed-in o routed-out.',c:'tut'}];const dd={'routed-in':'in','routed-out':'out'}[d.toLowerCase()];if(!dd)return[{t:'Invalid input: '+d,c:'err'},{t:'[tutor] En una interface vlan se usa routed-in o routed-out.',c:'tut'}];const c=zc(sw);c.aclIf=c.aclIf||{};(c.aclIf[i.vid]=c.aclIf[i.vid]||{})[dd]=n}],
 ['no apply access-list ip <word> <word>',(sw,[n,d])=>{const i=cIf(sw),c=zc(sw),dd={'routed-in':'in','routed-out':'out'}[d.toLowerCase()];if(c.aclIf&&c.aclIf[i.vid])delete c.aclIf[i.vid][dd]}]);
ARU['config-if-port-security']=[['enable',sw=>{zc(sw).ps[sw.ctx.if].on=true;if(!zc(sw).apsg&&!SC.exam)return[{t:'[tutor] Falta activarlo de forma global: port-access port-security enable.',c:'tut'}]}],['no enable',sw=>{zc(sw).ps[sw.ctx.if].on=false}],
 ['client-limit <word>',(sw,[n])=>{if(!/^\d+$/.test(n)||+n<1||+n>64)return[{t:'Invalid input: '+n,c:'err'}];zc(sw).ps[sw.ctx.if].max=+n}],['sticky-learn enable',sw=>{zc(sw).ps[sw.ctx.if].sticky=true}],['no sticky-learn enable',sw=>{zc(sw).ps[sw.ctx.if].sticky=false}],
 ['exit',sw=>{sw.mode='config-if'}],['end',sw=>{sw.mode='priv'}]];
ARU['config-acl-ip']=[['exit',sw=>{sw.mode='config'}],['end',sw=>{sw.mode='priv'}]];
const A8=[['show port-access port-security interface all client-status',sw=>z8ShowPS(sw)],['show port-access port-security interface <if> client-status',(sw,[i])=>z8ShowPS(sw,normIf('aruba',i))],['show dhcpv4-snooping',sw=>z8ShowSnoop(sw)],['show access-list',sw=>z8ShowAcl(sw)],['show access-list ip <word>',(sw,[n])=>z8ShowAcl(sw,n)]];
ARU.priv.push(...A8);ARU.config.push(...A8);
/* ACE en modo lista (Cisco/Aruba): se procesan antes de la tabla */
function z8Exec(sw,line){if(!TP()||!T||!T.z8||sw.vendor==='juniper')return null;if(sw.mode!=='config-ext-nacl'&&sw.mode!=='config-acl-ip')return null;
 const tk=line.trim().split(/\s+/),c=zc(sw),L=c.acl[sw.ctx.acl]=c.acl[sw.ctx.acl]||[];
 if(/^(exit|end|do|show)$/i.test(tk[0]))return null;if(!/^(\d+|permit|deny|no|remark)$/i.test(tk[0])){sw.mode='config';delete sw.ctx.acl;return null}if(/^remark$/i.test(tk[0])||(/^\d+$/.test(tk[0])&&/^remark$/i.test(tk[1]||'')))return[];
 if(tk[0].toLowerCase()==='no'&&/^\d+$/.test(tk[1]||'')){const s=+tk[1];const i=L.findIndex((e,k)=>(e.seq||(k+1)*10)===s);if(i>=0)L.splice(i,1);return[]}
 if(sw.vendor==='aruba'&&/^(permit|deny)$/i.test(tk[0]))tk.unshift(String((L.length+1)*10));
 const e=z8Ace(sw.vendor,tk);if(!e)return sw.vendor==='cisco'?[{t:"% Invalid input detected at '^' marker.",c:'err'},{t:'[tutor] Formato: deny ip <origen> <wildcard> <destino> <wildcard>, o permit ip any any.',c:'tut'}]:[{t:'Invalid input: '+tk.slice(1).join(' '),c:'err'},{t:'[tutor] Formato: 10 deny any 192.168.30.0/255.255.255.0 192.168.10.0/255.255.255.0, o 20 permit any any any.',c:'tut'}];
 if(e.seq==null)e.seq=(L.length?Math.max(...L.map((x,k)=>x.seq||(k+1)*10)):0)+10;const at=L.findIndex(x=>(x.seq||0)>e.seq);if(at<0)L.push(e);else L.splice(at,0,e);
 if(sw.vendor==='cisco'&&e.act==='permit'&&e.src.len===0&&e.dst.len===0)return[];return[]}
/* ---------- comandos: Juniper ---------- */
function jZ8Path(toks){const a=toks[0].toLowerCase(),L=toks.length;
 if('switch-options'.startsWith(a)&&a.length>3){if(!kw(toks[1],['interface']))return toks[1]===undefined?{inc:1}:{err:1};const n=toks[2];if(n===undefined)return{inc:1};if(!/^(ge|xe)-\d+\/\d+\/\d+$/.test(n))return{err:2,tut:'Sin unidad: ge-0/0/0'};
  const b=kw(toks[3],['interface-mac-limit','persistent-learning']);if(b===undefined)return{z8:{ps:n}};if(!b)return{err:3};if(b==='persistent-learning')return{z8:{ps:n,persist:true}};
  const m=toks[4];if(m===undefined)return{inc:1};if(!/^\d+$/.test(m))return{err:4,msg:'invalid value'};if(L===5)return{z8:{ps:n,max:+m}};if(!kw(toks[5],['packet-action']))return{err:5};const pa=kw(toks[6],['drop','drop-and-log','log','none','shutdown']);if(!pa)return toks[6]===undefined?{inc:1}:{err:6};return{z8:{ps:n,max:+m,act:pa}}}
 if('firewall'.startsWith(a)&&a.length>2){if(!kw(toks[1],['family'])||!kw(toks[2],['inet'])||!kw(toks[3],['filter']))return toks.length<5?{inc:1}:{err:1};const f=toks[4];if(f===undefined)return{inc:1};if(L===5)return{z8:{fw:f}};if(!kw(toks[5],['term']))return{err:5};const t=toks[6];if(t===undefined)return{inc:1};if(L===7)return{z8:{fw:f,term:t}};
  const w=kw(toks[7],['from','then']);if(!w)return{err:7};if(w==='then'){const x=kw(toks[8],['accept','discard','reject']);if(!x)return toks[8]===undefined?{inc:1}:{err:8};return{z8:{fw:f,term:t,then:x}}}
  const k=kw(toks[8],['source-address','destination-address','protocol']);if(!k)return toks[8]===undefined?{inc:1}:{err:8};const v=toks[9];if(v===undefined)return{inc:1};if(k==='protocol')return{z8:{fw:f,term:t,proto:v.toLowerCase()}};if(!TY.cidr(v))return{err:9,msg:'invalid prefix',tut:'Con prefijo: 192.168.30.0/24'};const[ip,l]=v.split('/');return{z8:{fw:f,term:t,[k==='source-address'?'src':'dst']:{net:netOf(ip,+l),len:+l}}}}
 if(kw(toks[0],['vlans','interfaces','protocols','chassis'])==='vlans'&&toks[2]&&kw(toks[2],['forwarding-options','vlan-id','l3-interface','description'])==='forwarding-options'){if(!kw(toks[3],['dhcp-security']))return toks[3]===undefined?{inc:1}:{err:3};return{z8:{dhcpsec:toks[1]}}}
 if(kw(toks[0],['vlans','interfaces','protocols','chassis'])==='interfaces'&&/^irb$/i.test(toks[1]||'')&&L>=7&&kw(toks[2],['unit'])&&kw(toks[4],['family'])&&kw(toks[5],['inet'])&&kw(toks[6],['filter','address'])==='filter'){const dir=kw(toks[7],['input','output']);if(!dir)return toks[7]===undefined?{inc:1}:{err:7};const f=toks[8];return{z8:{fin:+toks[3],dir:dir==='input'?'in':'out',f}}}
 return null}
function jZ8Apply(C,r,set){const x=r.z8,Z=C.z8=C.z8||{};
 if(x.ps){Z.ps=Z.ps||{};const p=Z.ps[x.ps]=Z.ps[x.ps]||{};if(set){if(x.persist)p.persist=true;if(x.max)p.max=x.max;if(x.act)p.act=x.act}else{if(x.persist)delete p.persist;else if(x.max){delete p.max;delete p.act}else delete Z.ps[x.ps]}return[]}
 if(x.dhcpsec){if(!(C.vlans||{})[x.dhcpsec])return[{t:'error: VLAN '+x.dhcpsec+' does not exist',c:'err'}];Z.dhcpsec=Z.dhcpsec||[];if(set){if(!Z.dhcpsec.includes(x.dhcpsec))Z.dhcpsec.push(x.dhcpsec)}else Z.dhcpsec=Z.dhcpsec.filter(n=>n!==x.dhcpsec);return[]}
 if(x.fin!==undefined){if(set&&!x.f)return[{t:'missing argument.',c:'err'}];Z.fin=Z.fin||{};const o=Z.fin[x.fin]=Z.fin[x.fin]||{};if(set)o[x.dir]=x.f;else delete o[x.dir];return[]}
 if(x.fw){Z.fw=Z.fw||{};if(!set){if(x.term&&Z.fw[x.fw])delete Z.fw[x.fw][x.term];else if(!x.term)delete Z.fw[x.fw];return[]}const F=Z.fw[x.fw]=Z.fw[x.fw]||{};if(!x.term)return[];const t=F[x.term]=F[x.term]||{name:x.term};if(x.then)t.act=x.then;if(x.src)t.src=x.src;if(x.dst)t.dst=x.dst;if(x.proto)t.proto=x.proto;return[]}
 return[]}
function jZ8Lines(c){const Z=c.z8||{},o=[];for(const[n,p]of Object.entries(Z.ps||{})){if(p.max)o.push(`set switch-options interface ${n} interface-mac-limit ${p.max}`+(p.act?` packet-action ${p.act}`:''));if(p.persist)o.push(`set switch-options interface ${n} persistent-learning`)}
 for(const v of Z.dhcpsec||[])o.push(`set vlans ${v} forwarding-options dhcp-security`);
 for(const[f,T0]of Object.entries(Z.fw||{}))for(const t of Object.values(T0)){if(t.src)o.push(`set firewall family inet filter ${f} term ${t.name} from source-address ${t.src.net}/${t.src.len}`);if(t.dst)o.push(`set firewall family inet filter ${f} term ${t.name} from destination-address ${t.dst.net}/${t.dst.len}`);if(t.proto)o.push(`set firewall family inet filter ${f} term ${t.name} from protocol ${t.proto}`);if(t.act)o.push(`set firewall family inet filter ${f} term ${t.name} then ${t.act}`)}
 for(const[u,d]of Object.entries(Z.fin||{}))for(const[k,f]of Object.entries(d))o.push(`set interfaces irb unit ${u} family inet filter ${k==='in'?'input':'output'} ${f}`);return o}
function jZ8Tree(c){const Z=c.z8||{},I=n=>' '.repeat(n*4),o=[];
 const ps=Object.entries(Z.ps||{}).filter(([n,p])=>p.max||p.persist);if(ps.length){o.push('switch-options {');for(const[n,p]of ps){o.push(I(1)+'interface '+n+' {');if(p.max){o.push(I(2)+'interface-mac-limit {',I(3)+p.max+';');if(p.act)o.push(I(3)+'packet-action '+p.act+';');o.push(I(2)+'}')}if(p.persist)o.push(I(2)+'persistent-learning;');o.push(I(1)+'}')}o.push('}')}
 const fw=Object.entries(Z.fw||{});if(fw.length){o.push('firewall {',I(1)+'family inet {');for(const[f,T0]of fw){o.push(I(2)+'filter '+f+' {');for(const t of Object.values(T0)){o.push(I(3)+'term '+t.name+' {');if(t.src||t.dst||t.proto){o.push(I(4)+'from {');if(t.src)o.push(I(5)+'source-address {',I(6)+t.src.net+'/'+t.src.len+';',I(5)+'}');if(t.dst)o.push(I(5)+'destination-address {',I(6)+t.dst.net+'/'+t.dst.len+';',I(5)+'}');if(t.proto)o.push(I(5)+'protocol '+t.proto+';');o.push(I(4)+'}')}if(t.act)o.push(I(4)+'then '+t.act+';');o.push(I(3)+'}')}o.push(I(2)+'}')}o.push(I(1)+'}','}')}
 return o}
J_OP.push(['clear ethernet-switching recovery-timeout',()=>[]],['clear ethernet-switching recovery-timeout interface <word>',()=>[]],['show dhcp-security binding',sw=>z8ShowSnoop(sw)],['show ethernet-switching table persistent-learning',sw=>z8ShowPS(sw)],['show firewall',sw=>z8ShowAcl(sw)],['show configuration firewall',sw=>jZ8Lines(sw.act).filter(l=>/firewall/.test(l))]);
if(JT)Object.assign(JT,{'switch-options':{d:'Opciones de switching (MAC limit)',next:{interface:{d:'Interfaz',arg:{n:'<interfaz>',d:'Por ejemplo ge-0/0/0',next:{'interface-mac-limit':{d:'Límite de MAC',arg:{n:'<n>',d:'Cuántas MAC',next:{'packet-action':{d:'Qué hacer al exceder',next:{shutdown:{d:'Apagar el puerto'},drop:{d:'Tirar el tráfico'}}}}}},'persistent-learning':{d:'Sticky MAC'}}}}}},firewall:{d:'Filtros de firewall',next:{family:{d:'Familia',next:{inet:{d:'IPv4',next:{filter:{d:'Filtro',arg:{n:'<nombre>',d:'Nombre del filtro',next:{term:{d:'Regla',arg:{n:'<nombre>',d:'Nombre del term',next:{from:{d:'Condición',next:{'source-address':{d:'Origen',arg:{n:'<prefijo>',d:'192.168.30.0/24'}},'destination-address':{d:'Destino',arg:{n:'<prefijo>',d:'192.168.10.0/24'}},protocol:{d:'Protocolo',arg:{n:'<proto>',d:'icmp, tcp…'}}}},then:{d:'Acción',next:{accept:{d:'Permitir'},discard:{d:'Descartar sin avisar'},reject:{d:'Rechazar'}}}}}}}}}}}}}}}});
Object.assign(DESC,{'port-security':'Seguridad de puerto','port-access':'Control de acceso al puerto',snooping:'DHCP snooping','dhcpv4-snooping':'DHCP snooping',trust:'Puerto confiable','access-list':'Lista de acceso','access-group':'Aplicar ACL',sticky:'Aprende y guarda la MAC',violation:'Qué hacer si hay violación','client-limit':'Máximo de clientes','sticky-learn':'MAC pegajosa'});
MODE_ES['config-ext-nacl']='lista de acceso extendida (config-ext-nacl)';MODE_ES['config-acl-ip']='lista de acceso (config-acl-ip)';MODE_ES['config-if-port-security']='port security de la interfaz';
/* ---------- show ---------- */
function z8ShowPS(sw,only){const v=sw.vendor,D=T,ports=['p1','p2','p3','p4'].map(s=>({s,ps:z8PS(sw,s),pc:D.pcs.find(p=>p.sw===sw.name&&p.slot===s)})).filter(x=>!only||x.ps.n===only);
 if(v==='cisco')return['Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action','                (Count)       (Count)          (Count)','---------------------------------------------------------------------------',...ports.filter(x=>x.ps.on).map(x=>shortIf(x.ps.n).padStart(11)+String(x.ps.max).padStart(15)+String(x.pc&&!x.pc.rogue?1:0).padStart(13)+String(sw.ifs[x.ps.n]&&sw.ifs[x.ps.n].errdis?1:0).padStart(19)+'         '+x.ps.viol.charAt(0).toUpperCase()+x.ps.viol.slice(1)),'---------------------------------------------------------------------------','Total Addresses in System (excluding one mac per port)     : 0','Max Addresses limit in System (excluding one mac per port) : 4096'];
 if(v==='aruba')return[...ports.flatMap(x=>['','Port '+x.ps.n,'  Port security : '+(x.ps.on?'enabled':x.ps.ifon?'enabled (sin activar global)':'disabled'),'  Client limit  : '+x.ps.max,'  Sticky learn  : '+(x.ps.sticky?'enabled':'disabled'),'  Violation     : '+x.ps.viol,...(x.ps.on&&x.pc?['  Clients       : '+x.pc.mac+(x.ps.sticky?' (sticky)':'')]:[])])].concat(!SC.exam&&ports.some(x=>x.ps.ifon&&!x.ps.gl)?[{t:'[tutor] Port security está configurado en la interfaz, pero falta activarlo global: port-access port-security enable.',c:'tut'}]:[]);
 return['','MAC flags (S - static MAC, D - dynamic MAC, P - Persistent static, C - Control MAC)','','Ethernet switching table : '+D.pcs.filter(p=>p.sw===sw.name).length+' entries','   Vlan name           MAC address        MAC flags    Logical interface',...D.pcs.filter(p=>p.sw===sw.name).map(p=>{const x=z8PS(sw,p.slot);return'   '+p.vlan.name.padEnd(20)+p.mac.padEnd(19)+(x.sticky?'P':'D').padEnd(13)+PN(sw,p.slot)+'.0'})]}
function z8ShowSnoop(sw){const v=sw.vendor,c=Z8C(sw);
 if(v==='cisco'){const s=c.snoop||{};return['Switch DHCP snooping is '+(s.on?'enabled':'disabled'),'Switch DHCP gleaning is disabled','DHCP snooping is configured on following VLANs:',(s.vlans||[]).join(',')||'none','DHCP snooping is operational on following VLANs:',s.on?(s.vlans||[]).join(',')||'none':'none','Insertion of option 82 is enabled','','Interface                  Trusted    Allow option    Rate limit (pps)','-----------------------    -------    ------------    ----------------',...(s.trust||[]).map(n=>n.padEnd(27)+'yes        yes             unlimited')]}
 if(v==='aruba'){const s=c.snoop||{};return['','DHCPv4-Snooping Information','','DHCPv4-Snooping     : '+(s.on?'Yes':'No'),'Verify MAC Address  : Yes','Allow Overwrite Binding : No','Enabled VLANs       : '+((s.vlans||[]).join(',')||''),'','Ports Information:','',' Port      Trust',' --------  -----',...['u1','p1','p2','p3','p4'].map(sl=>' '+PN(sw,sl).padEnd(10)+((s.trust||[]).includes(PN(sw,sl))?'Yes':'No'))]}
 const vl=c.dhcpsec||[];if(!vl.length)return['',{t:'[tutor] dhcp-security no está activo en ninguna VLAN.',c:'tut'}];return['','IP address       MAC address        Vlan        Expires   State   Interface',...T.pcs.filter(p=>p.sw===sw.name&&!p.rogue&&vl.includes(p.vlan.name)&&z8Legit(p)).map(p=>p.ip.padEnd(17)+p.mac.padEnd(19)+p.vlan.name.padEnd(12)+'85899'.padEnd(10)+'BOUND   '+PN(sw,p.slot)+'.0')]}
function z8ShowAcl(sw,only){const v=sw.vendor,c=Z8C(sw);
 if(v==='juniper'){const o=['Filter: __default_bpdu_filter__'];for(const f of Object.keys(c.fw||{}))o.push('Filter: '+f,'Counters:','Name                                                Bytes              Packets');return o}
 const o=[];for(const[n,L]of Object.entries(c.acl||{})){if(only&&n!==only)continue;if(v==='cisco'){o.push('Extended IP access list '+n);L.forEach((e,k)=>o.push('    '+(e.seq||(k+1)*10)+' '+z8AceTxt(sw,e)))}else{o.push('Type       Name','  Sequence Comment','           Action                          L3 Protocol','           Source IP Address               Source L4 Port(s)','           Destination IP Address          Destination L4 Port(s)','-------------------------------------------------------------------------------','IPv4       '+n);L.forEach((e,k)=>o.push('  '+(e.seq||(k+1)*10),'           '+e.act.padEnd(32)+(e.proto==='ip'?'any':e.proto),'           '+(e.src.len?e.src.net+'/'+len2mask(e.src.len):'any'),'           '+(e.dst.len?e.dst.net+'/'+len2mask(e.dst.len):'any')))}}
 return o.length?o:['']}
function z8AceTxt(sw,e){const a=x=>x.len===0?'any':x.len===32?'host '+x.net:x.net+' '+len2mask(x.len).split('.').map(n=>255-n).join('.');return e.act+' '+e.proto+' '+a(e.src)+' '+a(e.dst)}
function z8ShowErr(sw){return['','Port      Name               Status       Reason               Err-disabled Vlans',...Object.entries(sw.ifs).filter(([n,i])=>i.errdis).map(([n,i])=>shortIf(n).padEnd(10)+''.padEnd(19)+'err-disabled psecure-violation')]}
/* running-config */
function z8RunC(sw){const c=sw.z8||{},o=[];if(c.snoop&&c.snoop.on)o.push('ip dhcp snooping');if(c.snoop&&c.snoop.vlans&&c.snoop.vlans.length)o.push('ip dhcp snooping vlan '+c.snoop.vlans.join(','));for(const[n,L]of Object.entries(c.acl||{})){o.push('ip access-list extended '+n);L.forEach(e=>o.push(' '+z8AceTxt(sw,e)))}return o}
function z8RunCIf(sw,n,i){const c=sw.z8||{},o=[],p=(c.ps||{})[n];if(p&&p.on){o.push(' switchport port-security');if(p.max&&p.max!==1)o.push(' switchport port-security maximum '+p.max);if(p.viol&&p.viol!=='shutdown')o.push(' switchport port-security violation '+p.viol);if(p.sticky){o.push(' switchport port-security mac-address sticky');const pc=T.pcs.find(x=>x.sw===sw.name&&PN(sw,x.slot)===n);if(pc)o.push(' switchport port-security mac-address sticky '+pc.mac.replace(/:/g,'').replace(/(.{4})(?=.)/g,'$1.'))}}
 if(c.snoop&&(c.snoop.trust||[]).includes(n))o.push(' ip dhcp snooping trust');if(i.svi){const a=(c.aclIf||{})[i.vid]||{};if(a.in)o.push(' ip access-group '+a.in+' in');if(a.out)o.push(' ip access-group '+a.out+' out')}return o}
function z8RunA(sw){const c=sw.z8||{},o=[];if(c.apsg)o.push('port-access port-security enable');if(c.snoop&&c.snoop.on)o.push('dhcpv4-snooping');for(const[n,L]of Object.entries(c.acl||{})){o.push('access-list ip '+n);L.forEach((e,k)=>o.push('    '+(e.seq||(k+1)*10)+' '+e.act+' '+(e.proto==='ip'?'any':e.proto)+' '+(e.src.len?e.src.net+'/'+len2mask(e.src.len):'any')+' '+(e.dst.len?e.dst.net+'/'+len2mask(e.dst.len):'any')))}return o}
function z8RunAIf(sw,n,i){const c=sw.z8||{},o=[],p=(c.ps||{})[n];if(p){if(p.viol==='shutdown')o.push('    port-access security violation action shutdown');o.push('    port-access port-security');if(p.on)o.push('        enable');if(p.max&&p.max!==1)o.push('        client-limit '+p.max);if(p.sticky)o.push('        sticky-learn enable')}if(c.snoop&&(c.snoop.trust||[]).includes(n))o.push('    dhcpv4-snooping trust');if(i.svi){const a=(c.aclIf||{})[i.vid]||{};if(a.in)o.push('    apply access-list ip '+a.in+' routed-in');if(a.out)o.push('    apply access-list ip '+a.out+' routed-out')}return o}
/* ---------- objetivos y pistas ---------- */
function z8Hint(sw,k,a){const v=sw.vendor,D=T;a=a||{};
 if(k==='ps'){const n=PN(sw,a.slot);return v==='cisco'?`configure terminal\ninterface ${PSh(sw,a.slot)}\n switchport mode access\n switchport port-security\n switchport port-security maximum 1\n switchport port-security mac-address sticky\n switchport port-security violation shutdown`:v==='aruba'?`configure terminal\nport-access port-security enable\ninterface ${n}\n port-access security violation action shutdown\n port-access port-security\n enable\n client-limit 1\n sticky-learn enable`:`configure\nset switch-options interface ${n} interface-mac-limit 1 packet-action shutdown\nset switch-options interface ${n} persistent-learning\ncommit`}
 if(k==='down'){const n=PN(sw,a.slot);return v==='cisco'?`configure terminal\ninterface ${PSh(sw,a.slot)}\n description SIN USO\n shutdown`:v==='aruba'?`configure terminal\ninterface ${n}\n description SIN USO\n shutdown`:`configure\nset interfaces ${n} disable\ncommit`}
 if(k==='snoop')return v==='cisco'?`configure terminal\nip dhcp snooping\nip dhcp snooping vlan ${D.A.id}\ninterface ${PSh(sw,'u1')}\n ip dhcp snooping trust`:v==='aruba'?`configure terminal\ndhcpv4-snooping\nvlan ${D.A.id}\n dhcpv4-snooping\ninterface ${PN(sw,'u1')}\n dhcpv4-snooping trust`:`configure\nset vlans ${D.A.name} forwarding-options dhcp-security\ncommit`;
 if(k==='trust')return v==='cisco'?`configure terminal\ninterface ${PSh(sw,'u1')}\n ip dhcp snooping trust`:`configure terminal\ninterface ${PN(sw,'u1')}\n dhcpv4-snooping trust`;
 if(k==='renew')return'ipconfig /renew';
 if(k==='errdis')return`configure terminal\ninterface ${PSh(sw,'p2')}\n shutdown\n no shutdown`;
 const A=D.A,B=D.B,an=tnet(A)+'0',bn=tnet(B)+'0';
 if(k==='acl')return v==='cisco'?`configure terminal\nip access-list extended NO-INVITADOS\n deny ip ${bn} 0.0.0.255 ${an} 0.0.0.255\n permit ip any any\ninterface vlan ${B.id}\n ip access-group NO-INVITADOS in`:v==='aruba'?`configure terminal\naccess-list ip NO-INVITADOS\n 10 deny any ${bn}/255.255.255.0 ${an}/255.255.255.0\n 20 permit any any any\ninterface vlan ${B.id}\n apply access-list ip NO-INVITADOS routed-in`:`configure\nset firewall family inet filter NO-INVITADOS term BLOQUEO from source-address ${bn}/24\nset firewall family inet filter NO-INVITADOS term BLOQUEO from destination-address ${an}/24\nset firewall family inet filter NO-INVITADOS term BLOQUEO then discard\nset firewall family inet filter NO-INVITADOS term RESTO then accept\nset interfaces irb unit ${B.id} family inet filter input NO-INVITADOS\ncommit`;
 if(k==='aclpermit')return v==='cisco'?`configure terminal\nip access-list extended NO-INVITADOS\n permit ip any any`:v==='aruba'?`configure terminal\naccess-list ip NO-INVITADOS\n 20 permit any any any`:`configure\nset firewall family inet filter NO-INVITADOS term RESTO then accept\ncommit`;
 if(k==='aclmove')return v==='cisco'?`configure terminal\ninterface vlan ${A.id}\n no ip access-group NO-INVITADOS in\ninterface vlan ${B.id}\n ip access-group NO-INVITADOS in`:v==='aruba'?`configure terminal\ninterface vlan ${A.id}\n no apply access-list ip NO-INVITADOS routed-in\ninterface vlan ${B.id}\n apply access-list ip NO-INVITADOS routed-in`:`configure\ndelete interfaces irb unit ${A.id} family inet filter input\nset interfaces irb unit ${B.id} family inet filter input NO-INVITADOS\ncommit`;
 return''}
const z8Blocked=()=>{const b=T.pcs.find(p=>p.vlan===T.B&&!p.rogue),a=T.pcs.find(p=>p.vlan===T.A&&!p.rogue);return!z8Reach(b,a.ip).ok};
const z8Open=()=>{const b=T.pcs.find(p=>p.vlan===T.B&&!p.rogue);return z8Reach(b,tnet(T.B)+'1').ok};
function z8Checks(){const D=T,r=[],C=z8S('CORE'),A1=z8S('ACC1'),ven=D.pcs.filter(p=>!p.rogue&&p.vlan===D.A);
 if(D.faults.length){D.faults.forEach((f,i)=>{const ok=z8Fixed(f);r.push({who:{name:f.lbl,type:'x'},k:'fault',t:ok?f.fixed:'Escondida en algún lugar de la red',ok,hint:z8FaultHint(f)})});return r}
 const psOk=s=>{const x=z8PS(A1,s);return x.on&&x.max===1&&x.sticky&&x.viol==='shutdown'};
 if(D.mode==='ps'||D.mode==='blind'){for(const s of['p1','p2'])r.push({who:A1,k:'ps',t:`Port security en ${PN(A1,s)} (${D.pcs.find(p=>p.slot===s).name}): máximo 1 MAC, sticky y shutdown si hay violación`,ok:psOk(s),hint:z8Hint(A1,'ps',{slot:s})});
  if(D.mode==='ps')r.push({who:A1,k:'down',t:`${PN(A1,'p3')} (toma de la sala de juntas, sin uso) apagado`,ok:z8Down(A1,'p3'),hint:z8Hint(A1,'down',{slot:'p3'})})}
 if(D.mode==='snoop'||D.mode==='blind'){r.push({who:A1,k:'snoop',t:`DHCP snooping en la VLAN ${D.A.id}`+(A1.vendor==='juniper'?' (en Junos las troncales ya son confiables)':` y el uplink ${PN(A1,'u1')} como confiable`),ok:z8Snoop(A1,D.A.id)&&z8Trust(A1,'u1'),hint:z8Hint(A1,'snoop')});
  r.push({who:A1,k:'down',t:`${PN(A1,'p3')} apagado: ahí está el router casero`,ok:z8Down(A1,'p3'),hint:z8Hint(A1,'down',{slot:'p3'})});
  for(const p of ven)r.push({who:p,k:'renew',t:`${p.name} renueva su IP y recibe una de ${tnet(D.A)}0/24 (ipconfig /renew)`,ok:z8Legit(p),hint:'ipconfig /renew'})}
 if(D.mode==='acl'){r.push({who:C,k:'acl',t:`ACL NO-INVITADOS: INVITADOS (${tnet(D.B)}0/24) no llega a VENTAS (${tnet(D.A)}0/24)`,ok:z8Blocked(),hint:z8Hint(C,'acl')});
  r.push({who:C,k:'acl',t:'…pero INVITADOS sigue teniendo salida: la ACL termina con un permit para lo demás',ok:z8Blocked()&&z8Open(),hint:z8Hint(C,'aclpermit'),nosol:true});
  const a=z8AclOf(C,D.B.id,'in');r.push({who:C,k:'acl',t:`Aplicada de entrada en la interfaz de INVITADOS (VLAN ${D.B.id}), cerca del origen`,ok:!!a,hint:z8Hint(C,'acl')})}
 return r}
function z8Fixed(f){const A1=z8S('ACC1'),C=z8S('CORE'),ven=T.pcs.filter(p=>!p.rogue&&p.vlan===T.A);
 if(f.k==='errdis'){const i=A1.ifs[PN(A1,'p2')];return!i.errdis&&i.up}
 if(f.k==='notrust')return z8Trust(A1,'u1')&&ven.every(z8Legit);
 if(f.k==='rogue')return(z8Down(A1,'p3')||(z8Snoop(A1,T.A.id)&&!z8Trust(A1,'p3')))&&ven.every(z8Legit);
 if(f.k==='aclall')return z8Blocked()&&z8Open();
 if(f.k==='aclwrong')return z8Blocked()&&!!z8AclOf(C,T.B.id,'in')&&!z8AclOf(C,T.A.id,'in');
 if(f.k==='pcgw'){const p=pcByName(f.pc);return p.gw===tnet(p.vlan)+'1'}return true}
function z8FaultHint(f){const A1=z8S('ACC1'),C=z8S('CORE');
 if(f.k==='errdis')return z8Hint(A1,'errdis');if(f.k==='notrust')return z8Hint(A1,'trust')+'\n(y en cada PC de VENTAS: ipconfig /renew)';if(f.k==='rogue')return z8Hint(A1,'down',{slot:'p3'})+'\n(y en cada PC de VENTAS: ipconfig /renew)';
 if(f.k==='aclall')return z8Hint(C,'aclpermit');if(f.k==='aclwrong')return z8Hint(C,'aclmove');return`netsh interface ip set address "Ethernet0" static ${tnet(T.B)}11 255.255.255.0 ${tnet(T.B)}1`}
function z8Solutions(){const D=T,o=[];const wrap=(sw,L)=>{if(!L.length)return;const lines=[];for(const h of L)for(const l of h.split('\n'))if(!/^(configure terminal|configure|commit)$/.test(l)&&!/^\(/.test(l)&&!lines.includes(l)||/^ /.test(l))lines.push(l);
  o.push({t:sw.name+' · '+VLAB(sw),s:(sw.vendor==='cisco'?'enable\n':'')+(sw.vendor==='juniper'?'configure\n':'configure terminal\n')+lines.join('\n')+(sw.vendor==='juniper'?'\ncommit':'\nend\nwrite memory')})};
 const pcsRenew=[];
 if(D.faults.length){for(const sw of D.sws)wrap(sw,D.faults.filter(f=>f.sw===sw.name).map(f=>z8FaultHint(f).replace(/\n\(.*\)$/,'')));for(const f of D.faults.filter(f=>f.pc))o.push({t:f.pc,s:z8FaultHint(f)});if(D.faults.some(f=>/^(notrust|rogue)$/.test(f.k)))pcsRenew.push(...D.pcs.filter(p=>!p.rogue&&p.vlan===D.A))}
 else{const C=z8Checks();for(const sw of D.sws)wrap(sw,C.filter(c=>c.who===sw&&!c.nosol).map(c=>c.hint).filter((h,i,a)=>a.indexOf(h)===i));if(D.mode==='snoop'||D.mode==='blind')pcsRenew.push(...D.pcs.filter(p=>!p.rogue&&p.vlan===D.A))}
 for(const p of pcsRenew)o.push({t:p.name,s:'ipconfig /renew'});return o}
function z8Texts(){const D=T,vs=D.sws.map(s=>`${s.name}: ${VLAB(s)}`).join(' · '),g=D.goals.map(x=>`<li><code>${x.from}</code> → <code>${x.to}</code></li>`).join(''),A1=z8S('ACC1'),an=tnet(D.A)+'0/24',bn=tnet(D.B)+'0/24';
 const PS8=`<table class="stack"><thead><tr><th>Para…</th><th>Cisco IOS</th><th>Aruba AOS-CX</th><th>Juniper Junos</th></tr></thead><tbody><tr><td>Port security (1 MAC, sticky, apagar si hay violación)</td><td><code>switchport port-security</code><br><code>switchport port-security maximum 1</code><br><code>switchport port-security mac-address sticky</code><br><code>switchport port-security violation shutdown</code></td><td><code>port-access port-security enable</code> <small>(global)</small><br><code>interface 1/1/1</code><br><code>port-access security violation action shutdown</code><br><code>port-access port-security</code><br><code>enable</code> · <code>client-limit 1</code> · <code>sticky-learn enable</code></td><td><code>set switch-options interface ge-0/0/0 interface-mac-limit 1 packet-action shutdown</code><br><code>set switch-options interface ge-0/0/0 persistent-learning</code></td></tr><tr><td>Apagar un puerto sin uso</td><td><code>shutdown</code></td><td><code>shutdown</code></td><td><code>set interfaces ge-0/0/2 disable</code></td></tr><tr><td>Ver</td><td><code>show port-security</code></td><td><code>show port-access port-security interface all client-status</code></td><td><code>show ethernet-switching table persistent-learning</code></td></tr></tbody></table>`;
 const SN8=`<table class="stack"><thead><tr><th>Para…</th><th>Cisco IOS</th><th>Aruba AOS-CX</th><th>Juniper Junos</th></tr></thead><tbody><tr><td>Encender</td><td><code>ip dhcp snooping</code><br><code>ip dhcp snooping vlan ${D.A.id}</code></td><td><code>dhcpv4-snooping</code><br><code>vlan ${D.A.id}</code> → <code>dhcpv4-snooping</code></td><td><code>set vlans ${D.A.name} forwarding-options dhcp-security</code></td></tr><tr><td>Uplink confiable</td><td><code>ip dhcp snooping trust</code> <small>(en el uplink)</small></td><td><code>dhcpv4-snooping trust</code> <small>(en el uplink)</small></td><td><small>Las troncales ya son confiables y los accesos no</small></td></tr><tr><td>Ver</td><td><code>show ip dhcp snooping</code></td><td><code>show dhcpv4-snooping</code></td><td><code>show dhcp-security binding</code></td></tr><tr><td>En la PC</td><td colspan="3"><code>ipconfig /renew</code> para pedir IP otra vez · <code>ipconfig /all</code> para ver quién se la dio</td></tr></tbody></table>`;
 const AC8=`<table class="stack"><thead><tr><th>Para…</th><th>Cisco IOS</th><th>Aruba AOS-CX</th><th>Juniper Junos</th></tr></thead><tbody><tr><td>Crear la lista</td><td><code>ip access-list extended NO-INVITADOS</code><br><code>deny ip ${tnet(D.B)}0 0.0.0.255 ${tnet(D.A)}0 0.0.0.255</code><br><code>permit ip any any</code></td><td><code>access-list ip NO-INVITADOS</code><br><code>10 deny any ${tnet(D.B)}0/255.255.255.0 ${tnet(D.A)}0/255.255.255.0</code><br><code>20 permit any any any</code></td><td><code>set firewall family inet filter NO-INVITADOS term BLOQUEO from source-address ${bn}</code><br><code>… term BLOQUEO from destination-address ${an}</code><br><code>… term BLOQUEO then discard</code><br><code>… term RESTO then accept</code></td></tr><tr><td>Aplicarla de entrada en la VLAN ${D.B.id}</td><td><code>interface vlan ${D.B.id}</code><br><code>ip access-group NO-INVITADOS in</code></td><td><code>interface vlan ${D.B.id}</code><br><code>apply access-list ip NO-INVITADOS routed-in</code></td><td><code>set interfaces irb unit ${D.B.id} family inet filter input NO-INVITADOS</code></td></tr><tr><td>Ver</td><td><code>show access-lists</code></td><td><code>show access-list</code></td><td><code>show firewall</code></td></tr></tbody></table>`;
 const map=`<p class="small">VENTAS: VLAN ${D.A.id}, ${an} · INVITADOS: VLAN ${D.B.id}, ${bn} · Gateway de cada VLAN: la .1 en el CORE (también es el DHCP de la empresa).</p>`;
 if(D.mode==='ps')return{h:'Cierra la puerta: port security',tk:`Ticket #${D.tk} · prioridad media · de: Seguridad de la información`,p:`"Auditoría encontró que cualquiera puede conectar lo que quiera en el piso de ventas." En ACC1 activa <strong>port security</strong> en los puertos de las dos PCs de VENTAS (1 MAC, aprendida con sticky y apagar el puerto si hay violación) y <strong>apaga la toma de la sala de juntas</strong> (${PN(A1,'p3')}), que nadie usa.`,goal:`Las PCs siguen funcionando, pero ya no se puede colgar otro equipo. Vendors: ${vs}.`,guide:`<summary>Antes de empezar: cómo se resuelve este ticket</summary><ol class="pasos"><li><strong>Port security</strong> en el puerto de cada PC: máximo 1 MAC, sticky (aprende la que ya está conectada) y shutdown si llega otra.</li><li><strong>Puertos sin uso apagados</strong>: un puerto vivo sin nadie es una invitación. Ponle una descripción para que se sepa por qué está apagado.</li><li><strong>Verifica</strong> con el show de port security y con un ping de cada PC a su gateway.</li></ol>${map}${PS8}<ul>${g}</ul>`};
 if(D.mode==='snoop')return{h:'El router casero: DHCP snooping',tk:`Ticket #${D.tk} · prioridad ALTA · de: Mesa de ayuda`,p:`"Las PCs de ventas no abren nada desde la mañana." Tienen IP <code>192.168.0.x</code>, que no es de la empresa: alguien conectó un <strong>router casero</strong> y está repartiendo IP. En ACC1 activa <strong>DHCP snooping</strong> en la VLAN ${D.A.id} con el uplink como confiable, apaga el puerto del intruso y haz que las PCs pidan IP otra vez.`,goal:`Las PCs de VENTAS reciben IP del DHCP de la empresa y el intruso ya no puede repartir. Vendors: ${vs}.`,guide:`<summary>Antes de empezar: cómo se resuelve este ticket</summary><ol class="pasos"><li><strong>Comprueba:</strong> en una PC, <code>ipconfig /all</code>. ¿Quién es el "Servidor DHCP"?</li><li><strong>DHCP snooping</strong> en la VLAN de VENTAS: las respuestas de DHCP solo se aceptan por puertos <strong>confiables</strong> (el uplink hacia el DHCP real).</li><li><strong>Apaga el puerto</strong> donde está el router casero.</li><li><strong>Renueva</strong> en cada PC: <code>ipconfig /renew</code>.</li></ol>${map}${SN8}<ul>${g}</ul>`};
 if(D.mode==='acl')return{h:'Invitados sin acceso a ventas: ACL',tk:`Ticket #${D.tk} · prioridad alta · de: Seguridad de la información`,p:`"Un visitante en el Wi-Fi de invitados pudo hacer ping a las computadoras de ventas." El CORE rutea entre las dos VLAN. Crea la ACL <strong>NO-INVITADOS</strong> que bloquee INVITADOS (${bn}) hacia VENTAS (${an}) y permita todo lo demás, y aplícala <strong>de entrada en la interfaz de INVITADOS</strong>.`,goal:`INVITADOS ya no llega a VENTAS, pero sigue saliendo a su gateway. Vendors: ${vs}.`,guide:`<summary>Antes de empezar: cómo se resuelve este ticket</summary><ol class="pasos"><li><strong>Comprueba el problema:</strong> desde PC-INV1, <code>ping ${tnet(D.A)}11</code>. Hoy responde.</li><li><strong>La lista se lee de arriba abajo</strong> y la primera regla que coincide gana. Al final hay un <strong>deny implícito</strong>: si no pones un permit para lo demás, bloqueas todo.</li><li><strong>Aplícala cerca del origen</strong>: de entrada en la interfaz de INVITADOS.</li><li><strong>Verifica</strong>: el ping a VENTAS falla y el ping al gateway de INVITADOS funciona.</li></ol>${map}${AC8}<ul>${g}</ul>`};
 if(D.mode==='tsh')return{h:'Troubleshooting: el piso de ventas',tk:`Ticket #${D.tk} · prioridad ALTA · de: Mesa de ayuda`,p:'"Después del cambio de seguridad de anoche, varias cosas dejaron de funcionar." Hay <strong>3 fallas</strong> entre port security, DHCP snooping, la ACL de invitados y las PCs.',goal:`Corrige las 3 fallas sin quitar la seguridad. Vendors: ${vs}.`,guide:`<summary>Método: de la PC hacia el CORE</summary><ol class="pasos"><li><strong>La PC:</strong> <code>ipconfig /all</code>. ¿IP 169.254? Nadie le contestó el DHCP. ¿192.168.0.x? Le contestó un DHCP falso.</li><li><strong>El puerto:</strong> ¿está err-disabled por una violación de port security?</li><li><strong>DHCP snooping:</strong> ¿el uplink es confiable? ¿Hay un puerto con un intruso?</li><li><strong>La ACL:</strong> ¿termina con un permit para lo demás? ¿Está en la interfaz correcta y en la dirección correcta?</li></ol>${map}${PS8}${SN8}${AC8}`};
 return{h:SC.exam?'Certificación: parte práctica':'A ciegas: blinda el piso de ventas',tk:`Ticket #${D.tk} · prioridad alta · de: Seguridad de la información`,p:`En ACC1: port security en los puertos de las dos PCs de VENTAS (1 MAC, sticky, shutdown), DHCP snooping en la VLAN ${D.A.id} con el uplink confiable y el puerto del router casero apagado. Luego, que las PCs de VENTAS renueven su IP. Sin guía ni pistas.`,goal:`El piso queda blindado y las PCs reciben IP del DHCP de la empresa. Vendors: ${vs}.`,guide:SC.exam?'':`<summary>Modo a ciegas: qué cuenta</summary><p>Aquí no hay pasos ni pistas: solo el objetivo. Si te atoras, regresa a TK-8001 y TK-8002.</p>`}}

{const ci=CIS['config-if'],fs=ci.find(e=>e[0]==='shutdown'),fn=ci.find(e=>e[0]==='no shutdown'),o1=fs[1],o2=fn[1];
 fs[1]=sw=>{const i=cIf(sw);if(i.errdis){delete i.errdis;i.up=false;return[`%LINK-5-CHANGED: Interface ${sw.ctx.if}, changed state to administratively down`]}return o1(sw)};
 fn[1]=sw=>{const i=cIf(sw);if(i.errdis)return SC.exam?[]:[{t:'[tutor] El puerto está err-disabled: no basta con no shutdown. Haz shutdown y luego no shutdown.',c:'tut'}];return o2(sw)}}
function z8Pc(p,line){const m=line.trim().match(/^ipconfig\s+\/(renew|all|release)\s*$/i);if(!m)return false;const k=m[1].toLowerCase();
 if(p.rogue){push(p,[{t:"'"+line.split(/\s+/)[0]+"' is not recognized as an internal or external command.",c:'err'}]);return true}
 if(k==='release'){push(p,['','Windows IP Configuration','',{t:'[tutor] En este lab no hace falta: ipconfig /renew pide una IP nueva directamente.',c:'tut'}]);return true}
 if(k==='all'){const apipa=p.ip.startsWith('169.254');push(p,['','Windows IP Configuration','','Ethernet adapter Ethernet0:','','   Physical Address. . . . . . . . . : '+p.mac.toUpperCase().replace(/:/g,'-'),'   DHCP Enabled. . . . . . . . . . . : '+(p.dhcp?'Yes':'No'),(apipa?'   Autoconfiguration IPv4 Address. . : ':'   IPv4 Address. . . . . . . . . . . : ')+p.ip+(apipa?'(Preferred)':''),'   Subnet Mask . . . . . . . . . . . : '+len2mask(p.len),'   Default Gateway . . . . . . . . . : '+(p.gw||''),...(p.dhcp&&p.dhcpSrv?['   DHCP Server . . . . . . . . . . . : '+p.dhcpSrv]:[])]);
  if(!SC.exam&&p.dhcpSrv==='192.168.0.1')tut(p,'El servidor DHCP es 192.168.0.1: no es el CORE. Hay un DHCP falso en la red.');return true}
 if(!p.dhcp){push(p,['','Windows IP Configuration','',{t:'An error occurred while renewing interface Ethernet0 : DHCP is not enabled on this adapter.',c:'err'}]);return true}
 const r=z8Renew(p);
 if(!r.ok){push(p,['','Windows IP Configuration','',{t:'An error occurred while renewing interface Ethernet0 : unable to contact your DHCP server. Request has timed out.',c:'err'}]);LS.err++;
  if(!SC.exam)tut(p,r.why==='link'?'El puerto de esta PC está apagado.':r.blocked.includes('legit')?'El switch tiró la respuesta del DHCP de la empresa: con DHCP snooping, el puerto por donde llega (el uplink) tiene que ser confiable.':'Nadie respondió la solicitud de DHCP.');return true}
 push(p,['','Windows IP Configuration','','Ethernet adapter Ethernet0:','','   IPv4 Address. . . . . . . . . . . : '+p.ip,'   Subnet Mask . . . . . . . . . . . : '+len2mask(p.len),'   Default Gateway . . . . . . . . . : '+p.gw]);
 if(!SC.exam)tut(p,r.rogue?'Recibió 192.168.0.x otra vez: el router casero sigue contestando primero. Bloquéalo antes de renovar.':`IP correcta de la empresa (DHCP: ${p.dhcpSrv}). Prueba con ping a ${p.gw}.`);return true}

/* ---------- Zona 9: Wi-Fi empresarial (puerto del AP, PoE, SSID↔VLAN y 802.1X con RADIUS) ----------
   Comandos revisados contra la documentación oficial:
   Cisco IOS: switchport trunk native vlan, power inline auto|never, aaa new-model, radius server / address ipv4 / key,
     aaa authentication dot1x default group radius, dot1x system-auth-control, authentication port-control auto, dot1x pae authenticator.
   HPE Aruba Networking AOS-CX: vlan trunk native/allowed, [no] power-over-ethernet, radius-server host … key plaintext …,
     aaa authentication port-access dot1x authenticator (global y en la interfaz) + enable.
   Juniper Junos (EX, ELS): native-vlan-id, set poe interface … disable, set access radius-server … secret …,
     set access profile … authentication-order radius / radius authentication-server …,
     set protocols dot1x authenticator authentication-profile-name … / interface … supplicant single. */
const Z9=id=>/^(lab9|lab9b|tsh9|lab9c|sim9|lab10|lab10b|tsh10|lab10c|sim10)$/.test(id);
const Z9R={ip:'192.168.50.20',key:'PacketPath#9'};
function z9Def(id,seed,forceV){const R=rng(seed),pick=a=>a[Math.floor(R()*a.length)],VS=['cisco','aruba','juniper'];
 const set=pick([[10,30,50],[20,40,60],[110,130,150]]);const A={id:set[0],name:'CORP'},B={id:set[1],name:'INVITADOS'},M={id:set[2],name:'AP-MGMT'};
 const sws=[{name:'CORE',x:300,y:46,lab:'right'},{name:'ACC1',x:300,y:150,lab:'right'}];sws.forEach((s,i)=>s.vendor=forceV&&forceV[i]||pick(VS));
 const base=SIMB[id]?SIMB[id]:id,mode={lab9:'ap',lab9b:'dot1x',tsh9:'tsh',lab9c:'blind',lab10:'ops',lab10b:'proj',tsh10:'tsh10',lab10c:'final'}[base];
 const mac=i=>'00:1a:2b:'+(32+i).toString(16)+':'+(40+Math.floor(R()*150)).toString(16)+':'+(16+Math.floor(R()*200)).toString(16);
 const pcs=[{name:'PC-CORP1',sw:'ACC1',slot:'p1',vlan:A,ip:tnet(A)+'11',x:100,y:240,mac:mac(1),creds:true}];
 if(mode!=='ap'&&mode!=='ops')pcs.push({name:'LAP-VISITA',sw:'ACC1',slot:'p2',vlan:A,ip:tnet(A)+'12',x:200,y:240,mac:mac(2),creds:false});
 if(mode!=='dot1x'&&mode!=='ops'){pcs.push({name:'AP-PISO1',sw:'ACC1',slot:'p3',vlan:M,ip:'0.0.0.0',x:mode==='ap'?250:310,y:240,mac:mac(3),kind:'ap'});
  pcs.push({name:'LAP-CORP',sw:'ACC1',slot:'p3',vlan:A,ip:'0.0.0.0',x:mode==='ap'?390:420,y:232,mac:mac(4),wifi:'CORP'},{name:'CEL-INV',sw:'ACC1',slot:'p3',vlan:B,ip:'0.0.0.0',x:mode==='ap'?500:515,y:232,mac:mac(5),wifi:'INVITADOS'})}
 const links=[{a:'CORE',as:'u1',b:'ACC1',bs:'u1'}];
 const acc={p1:A};if(mode!=='ap'&&mode!=='ops')acc.p2=A;
 const intent={CORE:{vlans:[A,B,M],access:{},trunk:{u1:[A,B,M]},svi:{}},ACC1:{vlans:[A,B,M],access:acc,trunk:{u1:[A,B,M]},svi:{}}};
 const d={id,seed,z9:true,pdefs:pcs,A,B,M,zone:TKN[base][0],tk:TKN[base][1],blind:!!BLIND[base],three:false,sws,pcs,links,intent,pre:{CORE:{l2:true},ACC1:/^(proj|final)$/.test(mode)?{}:{l2:true}},faults:[],goals:[],base,mode};
 if(SIMB[id]){d.sim=id;d.blind=false}
 const gw=v=>tnet(v)+'1';
 if(!/^(dot1x|ops)$/.test(mode))d.goals.push({from:'LAP-CORP',to:gw(A),label:'LAP-CORP (Wi-Fi CORP) llega a su gateway'},{from:'CEL-INV',to:gw(B),label:'CEL-INV (Wi-Fi INVITADOS) llega a su gateway'});
 if(mode!=='ap'&&mode!=='ops')d.goals.unshift({from:'PC-CORP1',to:gw(A),label:'PC-CORP1 se autentica y llega a su gateway'});
 else d.goals.unshift({from:'PC-CORP1',to:gw(A),label:'PC-CORP1 llega a su gateway'});
 if(mode==='tsh10'){for(let t=0;t<80;t++){const grp={ap:pick(['poe','apnative','uplinkB']),sec:pick(['radkey','deskvlan']),ops:pick(sws[1].vendor==='aruba'?['syslog','ntpwrong']:['telnet','syslog','ntpwrong'])};d.faults=Object.values(grp).map(k=>z9Fault(k,d));if(d.faults.length===3)break}}
 if(mode==='tsh'){const acc1=sws[1].vendor;for(let t=0;t<80;t++){const grp={ap:pick(['apaccess','apnative','ssidprune']),poe:'poe',up:'uplinkB',rad:'radkey'};const ks=Object.keys(grp).map(k=>[R(),k]).sort((a,b)=>a[0]-b[0]).slice(0,3).map(x=>grp[x[1]]);d.faults=ks.map(k=>z9Fault(k,d));if(d.faults.length===3)break}}
 return d}
function z9Fault(k,d){const F={apaccess:'ACC1: el puerto del AP estaba en acceso; ahora es troncal con la VLAN de gestión nativa y las de los SSID etiquetadas',apnative:`ACC1: la VLAN nativa del puerto del AP no era la ${d.M.id} (AP-MGMT)`,ssidprune:`ACC1: el puerto del AP no dejaba pasar la VLAN ${d.B.id} (INVITADOS)`,poe:'ACC1: el PoE del puerto del AP estaba apagado',uplinkB:`ACC1: el uplink al CORE no llevaba la VLAN ${d.B.id} (INVITADOS)`,radkey:'ACC1: la clave del servidor RADIUS no coincidía',deskvlan:`ACC1: el escritorio D-02 estaba en la VLAN ${d.B.id} en vez de la ${d.A.id}`,telnet:'ACC1: la administración remota aceptaba Telnet; ahora solo SSH',syslog:'ACC1: el syslog apuntaba a un servidor que no existe',ntpwrong:'ACC1: el NTP apuntaba a un servidor que no existe'};
 return{k,sw:'ACC1',lbl:'ACC1',g:k,fixed:F[k]}}
/* ---------- estado por vendor ---------- */
const Z9C=sw=>sw.vendor==='juniper'?(sw.act.z9||{}):(sw.z9||{});
const Z9W=sw=>sw.vendor==='juniper'?(sw.act.z9=sw.act.z9||{}):(sw.z9=sw.z9||{});
const z9S=n=>swByName(n);
function z9Poe(sw,slot){const n=PN(sw,slot),c=Z9C(sw);return!(c.poeoff||[]).includes(n)}
function z9Rad(sw){const c=Z9C(sw);if(sw.vendor==='juniper'){const P=(c.prof||{})[c.dprof];const srv=P&&P.order==='radius'&&P.srv;return{glob:!!P&&P.order==='radius'&&!!srv,ip:srv||null,key:srv?((c.rads||{})[srv]||null):null}}
 if(sw.vendor==='cisco'){const s=Object.values(c.rsrv||{}).find(x=>x.ip)||null;const ip=s?s.ip:(c.rlegacy||{}).ip||null,key=s?s.key:(c.rlegacy||{}).key||null;return{glob:!!(c.aaa&&c.authdot1x&&c.sysauth),ip,key}}
 const h=Object.entries(c.rhost||{})[0];return{glob:!!c.dglob,ip:h?h[0]:null,key:h?h[1]:null}}
function z9PortD(sw,slot){const n=PN(sw,slot),c=Z9C(sw);if(sw.vendor==='juniper')return!!(c.dif||{})[n];if(sw.vendor==='cisco'){const x=(c.dif||{})[n]||{};return!!(x.pc&&x.pae)}return!!((c.dif||{})[n]||{}).on}
function z9Auth(p){const acc=z9S('ACC1');if(!z9PortD(acc,p.slot))return'open';const r=z9Rad(acc);if(!r.glob||r.ip!==Z9R.ip||r.key!==Z9R.key)return'fail';return p.creds?'ok':'deny'}
/* ---------- endpoints: AP, clientes Wi-Fi y 802.1X ---------- */
const z9Ap=()=>T.pcs.find(p=>p.kind==='ap');
function z9ApState(){const ap=z9Ap(),acc=z9S('ACC1');if(!ap)return{on:false};const n=PN(acc,'p3'),e=eff(acc).ifs[n];
 if(!z9Poe(acc,'p3'))return{on:false,why:'poe'};if(!e||!e.up)return{on:true,link:false,why:'down'};
 const nat=carry(acc,n,T.M.id);const core=z9S('CORE'),sv=svis(core).find(s=>s.vid===T.M.id&&s.up);const E0=tEndpoints(),ce=sv&&E0.find(x=>x.dev===core&&x.ip===sv.ip);
 const comps0=comps(T.M.id);const joined=nat==='U'&&ce&&comps0('ACC1')===comps0('CORE');return{on:true,link:true,mgmt:joined,nat,why:joined?'':nat==='T'?'tagged':'nomgmt'}}
function z9Sync(){if(!T||!T.z9)return;{const a=z9S('ACC1');if(a&&a.vendor==='juniper'&&a.act.z10&&a.act.z10.host)a.host=a.act.z10.host}const st=z9ApState(),ap=z9Ap(),acc=z9S('ACC1');if(!ap)return;
 ap.ip=st.mgmt?tnet(T.M)+'20':st.on&&st.link?'169.254.61.20':'0.0.0.0';ap.len=st.mgmt?24:16;ap.gw=st.mgmt?tnet(T.M)+'1':'';
 const core=z9S('CORE');for(const p of T.pcs.filter(x=>x.wifi)){const V=p.vlan.id,c=carry(acc,PN(acc,'p3'),V),sv=svis(core).find(s=>s.vid===V&&s.up),cf=comps(V);
  p.assoc=!!st.mgmt;if(!st.mgmt){p.ip='0.0.0.0';p.len=24;p.gw='';continue}
  if(c==='T'&&sv&&cf('ACC1')===cf('CORE')){p.ip=tnet(p.vlan)+(p.wifi==='CORP'?'101':'151');p.len=24;p.gw=tnet(p.vlan)+'1'}else{p.ip='169.254.'+(p.wifi==='CORP'?88:99)+'.7';p.len=16;p.gw=''}}}
function z9E(){z9Sync();const E=tEndpoints(),acc=z9S('ACC1'),st=z9ApState();const cfOf={};const cf=V=>cfOf[V]||(cfOf[V]=comps(V));
 return E.map(e=>{const p=e.dev;if(p.type!=='pc')return e;
  if(p.kind==='ap')return st.mgmt?{...e,V:T.M.id,comp:cf(T.M.id)('ACC1')}:{...e,V:null,comp:null};
  if(p.wifi){if(!st.mgmt||p.ip.startsWith('169.254')||p.ip==='0.0.0.0')return{...e,V:null,comp:null};return{...e,V:p.vlan.id,comp:cf(p.vlan.id)('ACC1')}}
  const a=z9Auth(p);if(a==='fail'||a==='deny')return{...e,V:null,comp:null};return e})}
function z9Reach(dev,ip){const E=z9E(),mine=E.filter(e=>e.dev===dev);if(!mine.length)return{ok:false,why:'nosrc'};if(mine.some(e=>e.ip===ip))return{ok:true};
 const src=mine[0];if(!src.V)return{ok:false,why:dev.type==='pc'?(dev.wifi?'wifi':dev.kind==='ap'?'apdown':(z9Auth(dev)!=='open'?'dot1x':'nol2')):'nol2',a:dev.type==='pc'&&!dev.wifi&&!dev.kind?z9Auth(dev):null};
 if(sameNet(src.ip,ip,src.len)){const dst=E.find(e=>e.ip===ip&&e.dev!==dev);if(!dst)return{ok:false,why:'nohost'};if(dst.V!==src.V||dst.comp!==src.comp)return{ok:false,why:'nol2'};return{ok:true}}
 if(dev.type!=='pc')return{ok:false,why:'nohost'};if(!dev.gw||!sameNet(dev.ip,dev.gw,dev.len))return{ok:false,why:'offnet'};
 const gw=E.find(e=>e.ip===dev.gw&&e.dev.type==='sw'&&e.V===src.V&&e.comp===src.comp);if(!gw)return{ok:false,why:'nogw'};const R=gw.dev;if(!routesOn(R))return{ok:false,why:'norouting',R};
 const out=E.find(e=>e.dev===R&&sameNet(e.ip,ip,e.len));if(!out)return{ok:false,why:'noroute',R};if(out.ip===ip)return{ok:true,routed:true,hops:1};
 const dst=E.find(e=>e.ip===ip&&e.dev!==R&&e.V===out.V&&e.comp===out.comp);if(!dst)return{ok:false,why:'nohost'};return{ok:true,routed:true,hops:1}}
function z9PingWhy(r,arg,p){if(r.why==='dot1x')return r.a==='deny'?'El puerto pidió 802.1X y esta laptop no tiene credenciales de la empresa: el switch no la deja pasar. Así debe ser.':'El puerto pide 802.1X, pero el switch no pudo validar con el RADIUS (servidor, clave o configuración global). Revisa la configuración de 802.1X y del RADIUS.';
 if(r.why==='wifi')return p.assoc?'Se conectó al SSID pero no recibió IP: la VLAN de este SSID no llega por el puerto del AP o por el uplink.':'No hay Wi-Fi: el AP no está en línea (PoE, puerto o VLAN de gestión).';
 if(r.why==='apdown')return'El AP no tiene IP de gestión: revisa el PoE y que la VLAN de gestión sea la nativa del puerto.';
 if(r.why==='nol2')return'No hay camino de capa 2: ¿el puerto está apagado o en otra VLAN?';if(r.why==='offnet'||r.why==='nogw')return'La PC no tiene un gateway válido en su red. Revisa ipconfig.';return'No hubo respuesta.'}
/* ---------- construcción ---------- */
function z9Svi(sw,v,ip){if(sw.vendor==='juniper'){sw.act.irb=sw.act.irb||{};sw.act.irb[v.id]={addr:ip+'/24'};const vl=sw.act.vlans[v.name];if(vl)vl.l3='irb.'+v.id}else sw.ifs['Vlan'+v.id]={svi:true,vid:v.id,ip,len:24,up:true,desc:'',mode:'svi',access:0,allowed:[],native:1}}
function z9SetDot1x(sw,key){const c=Z9W(sw),ns=['p1','p2'].map(s=>PN(sw,s));
 if(sw.vendor==='cisco'){Object.assign(c,{aaa:true,authdot1x:true,sysauth:true,rsrv:{RAD1:{ip:Z9R.ip,key}},dif:Object.fromEntries(ns.map(n=>[n,{pc:true,pae:true}]))})}
 else if(sw.vendor==='aruba'){Object.assign(c,{dglob:true,rhost:{[Z9R.ip]:key},dif:Object.fromEntries(ns.map(n=>[n,{on:true}]))})}
 else Object.assign(c,{rads:{[Z9R.ip]:key},prof:{DOT1X:{order:'radius',srv:Z9R.ip}},dprof:'DOT1X',dif:Object.fromEntries(ns.map(n=>[n,{sup:'single'}]))})}
function z9SetAp(sw,how){if(how==='access'){CF.access(sw,'p3',T.M)}else{const vs=how==='prune'?[T.A,T.M]:[T.A,T.B,T.M];CF.trunk(sw,'p3',vs,how==='nonat'?null:T.M)}
 if(sw.vendor!=='juniper'){const i=sw.ifs[PN(sw,'p3')];i.up=true;i.desc='AP-PISO1'}else{const c=sw.act.ifs[PN(sw,'p3')];c.desc='AP-PISO1'}}
function z9Build(t){const d=t,C=z9S('CORE'),A1=z9S('ACC1');
 if(d.pcs.some(p=>p.name==='AP-PISO1'))t.att.ACC1[PN(A1,'p3')]={pc:'AP-PISO1'};
 for(const v of[d.A,d.B,d.M])z9Svi(C,v,tnet(v)+'1');if(C.vendor==='cisco')C.iprouting=true;
 for(const p of d.pcs){const q=d.pdefs.find(x=>x.name===p.name);Object.assign(p,{mac:q.mac,kind:q.kind||null,wifi:q.wifi||null,creds:!!q.creds});p.lines=[];
  if(p.kind==='ap')tut(p,'AP-PISO1 · access point del piso. Comandos: status, show wlan, show ip. Toma corriente por PoE del switch.');
  else if(p.wifi)tut(p,`${p.name} · conectado por Wi-Fi al SSID ${p.wifi} · comandos: ipconfig, netsh wlan show interfaces, ping, cls`);
  else tut(p,`${p.name} · ${p.creds?'laptop de la empresa con certificado para 802.1X':'laptop de un visitante, sin credenciales de la empresa'} · comandos: ipconfig, ping, cls`)}
 if(d.mode==='ap')Z9W(A1).poeoff=[PN(A1,'p3')];
 if(d.mode==='tsh10'){z9SetAp(A1,'ok');z9SetDot1x(A1,Z9R.key);z10SetOps(A1);for(const f of d.faults){if(f.k==='apnative')z9SetAp(A1,'nonat');if(f.k==='poe')Z9W(A1).poeoff=[PN(A1,'p3')];if(f.k==='uplinkB')CF.trunk(A1,'u1',[d.A,d.M]);if(f.k==='radkey')z9SetDot1x(A1,'PacketPath9');z10Break(A1,f)}}
 if(d.mode==='tsh'){z9SetAp(A1,'ok');z9SetDot1x(A1,Z9R.key);
  for(const f of d.faults){if(f.k==='apaccess')z9SetAp(A1,'access');if(f.k==='apnative')z9SetAp(A1,'nonat');if(f.k==='ssidprune')z9SetAp(A1,'prune');if(f.k==='poe')Z9W(A1).poeoff=[PN(A1,'p3')];if(f.k==='uplinkB')CF.trunk(A1,'u1',[d.A,d.M]);if(f.k==='radkey')z9SetDot1x(A1,'PacketPath9')}}
 for(const sw of t.sws)CF.sync(sw);
 for(const sw of t.sws)tut(sw,d.mode==='ap'?(sw.name==='ACC1'?'ACC1: aquí se conecta el AP nuevo (tercer puerto). El técnico anterior lo dejó como estaba para una cámara.':'CORE: gateway y DHCP de CORP, INVITADOS y AP-MGMT. No hace falta tocarlo.'):d.mode==='dot1x'?(sw.name==='ACC1'?'ACC1: hoy cualquiera que conecte un cable tiene red.':`CORE: no hace falta tocarlo. El RADIUS es ${Z9R.ip}.`):d.mode==='blind'?(sw.name==='ACC1'?'ACC1: AP nuevo en el tercer puerto y escritorios sin 802.1X.':'CORE: no lo toques.'):d.mode==='ops'?(sw.name==='ACC1'?'ACC1: funciona, pero no cumple el estándar de operación.':'CORE: no hace falta tocarlo.'):/^(proj|final)$/.test(d.mode)?(sw.name==='ACC1'?'ACC1: recién sacado de la caja. Todo el piso depende de este switch.':'CORE: ya está listo con gateway y DHCP de las tres VLAN.'):d.mode==='tsh10'?'El piso se entregó ayer. Compara contra el plan.':'Esto funcionaba ayer. Investiga con comandos show.')
 z9Sync()}
/* ---------- comandos: Cisco ---------- */
const zw9=sw=>Z9W(sw);
CIS.config.push(['aaa new-model',sw=>{zw9(sw).aaa=true}],['no aaa new-model',sw=>{zw9(sw).aaa=false}],
 ['aaa authentication dot1x default group radius',sw=>{const c=zw9(sw);c.authdot1x=true;if(!c.aaa)return[{t:'% AAA must be configured.',c:'err'},{t:'[tutor] Primero aaa new-model.',c:'tut'}]}],
 ['dot1x system-auth-control',sw=>{zw9(sw).sysauth=true}],['no dot1x system-auth-control',sw=>{zw9(sw).sysauth=false}],
 ['radius server <word>',(sw,[n])=>{const c=zw9(sw);c.rsrv=c.rsrv||{};c.rsrv[n]=c.rsrv[n]||{};sw.ctx.rad=n;sw.mode='config-radius-server'}],['no radius server <word>',(sw,[n])=>{const c=zw9(sw);if(c.rsrv)delete c.rsrv[n]}],
 ['radius-server host <ip> key <word>',(sw,[ip,k])=>{zw9(sw).rlegacy={ip,key:k}}]);
CIS['config-radius-server']=[['address ipv4 <ip>',(sw,[ip])=>{zw9(sw).rsrv[sw.ctx.rad].ip=ip}],['address ipv4 <ip> auth-port <word> acct-port <word>',(sw,[ip])=>{zw9(sw).rsrv[sw.ctx.rad].ip=ip}],['key <word>',(sw,[k])=>{zw9(sw).rsrv[sw.ctx.rad].key=k}],['exit',sw=>{sw.mode='config'}],['end',sw=>{sw.mode='priv'}]];
CIS['config-if'].push(['authentication port-control auto',sw=>{const c=zw9(sw);c.dif=c.dif||{};(c.dif[sw.ctx.if]=c.dif[sw.ctx.if]||{}).pc=true;if(cIf(sw).mode!=='access')return[{t:'% Error: 802.1X can not be configured on a dynamic port',c:'err'},{t:'[tutor] Primero switchport mode access.',c:'tut'}]}],['no authentication port-control auto',sw=>{const c=zw9(sw);if(c.dif&&c.dif[sw.ctx.if])c.dif[sw.ctx.if].pc=false}],
 ['dot1x pae authenticator',sw=>{const c=zw9(sw);c.dif=c.dif||{};(c.dif[sw.ctx.if]=c.dif[sw.ctx.if]||{}).pae=true}],['no dot1x pae authenticator',sw=>{const c=zw9(sw);if(c.dif&&c.dif[sw.ctx.if])c.dif[sw.ctx.if].pae=false}],
 ['power inline auto',sw=>{const c=zw9(sw);c.poeoff=(c.poeoff||[]).filter(x=>x!==sw.ctx.if)}],['power inline never',sw=>{const c=zw9(sw);c.poeoff=[...new Set((c.poeoff||[]).concat([sw.ctx.if]))]}]);
const C9=[['show power inline',sw=>z9ShowPoe(sw)],['show dot1x all',sw=>z9ShowDot(sw)],['show authentication sessions',sw=>z9ShowDot(sw)],['show radius server-group all',sw=>z9ShowRad(sw)],['show aaa servers',sw=>z9ShowRad(sw)]];
CIS.user.push(...C9);CIS.priv.push(...C9);
/* ---------- comandos: Aruba ---------- */
ARU.config.push(['radius-server host <ip> key plaintext <word>',(sw,[ip,k])=>{const c=zw9(sw);c.rhost={[ip]:k}}],['no radius-server host <ip>',(sw,[ip])=>{const c=zw9(sw);if(c.rhost)delete c.rhost[ip]}],
 ['aaa authentication port-access dot1x authenticator enable',sw=>{zw9(sw).dglob=true}],['no aaa authentication port-access dot1x authenticator enable',sw=>{zw9(sw).dglob=false}],
 ['aaa authentication port-access dot1x authenticator',sw=>{sw.mode='config-dot1x-auth'}]);
ARU['config-dot1x-auth']=[['enable',sw=>{zw9(sw).dglob=true}],['no enable',sw=>{zw9(sw).dglob=false}],['exit',sw=>{sw.mode='config'}],['end',sw=>{sw.mode='priv'}]];
ARU['config-if'].push(['aaa authentication port-access dot1x authenticator',sw=>{if(cIf(sw).svi)return[{t:'Invalid input: aaa',c:'err'}];sw.mode='config-if-dot1x-auth'}],
 ['power-over-ethernet',sw=>{const c=zw9(sw);c.poeoff=(c.poeoff||[]).filter(x=>x!==sw.ctx.if)}],['no power-over-ethernet',sw=>{const c=zw9(sw);c.poeoff=[...new Set((c.poeoff||[]).concat([sw.ctx.if]))]}]);
ARU['config-if-dot1x-auth']=[['enable',sw=>{const c=zw9(sw);c.dif=c.dif||{};c.dif[sw.ctx.if]={on:true};if(!c.dglob&&!SC.exam)return[{t:'[tutor] Falta activarlo de forma global: aaa authentication port-access dot1x authenticator enable.',c:'tut'}]}],['no enable',sw=>{const c=zw9(sw);if(c.dif)delete c.dif[sw.ctx.if]}],['exit',sw=>{sw.mode='config-if'}],['end',sw=>{sw.mode='priv'}]];
const A9=[['show power-over-ethernet',sw=>z9ShowPoe(sw)],['show port-access clients',sw=>z9ShowDot(sw)],['show radius-server',sw=>z9ShowRad(sw)]];
ARU.priv.push(...A9);ARU.config.push(...A9);
MODE_ES['config-radius-server']='servidor RADIUS (config-radius-server)';MODE_ES['config-dot1x-auth']='802.1X global (config-dot1x-auth)';MODE_ES['config-if-dot1x-auth']='802.1X de la interfaz (config-if-dot1x-auth)';
Object.assign(DESC,{aaa:'Autenticación, autorización y registro',dot1x:'802.1X',radius:'Servidor RADIUS','radius-server':'Servidor RADIUS','power-over-ethernet':'PoE del puerto',power:'PoE',authentication:'Autenticación del puerto','port-access':'Control de acceso al puerto'});
/* ---------- comandos: Juniper ---------- */
function jZ9Path(toks){const a=(toks[0]||'').toLowerCase();
 if('access'.startsWith(a)&&a.length>2){const b=kw(toks[1],['radius-server','profile']);if(!b)return toks[1]===undefined?{inc:1}:{err:1};
  if(b==='radius-server'){const ip=toks[2];if(ip===undefined)return{inc:1};if(!isIP(ip))return{err:2,msg:'invalid value'};if(toks.length===3)return{z9:{rs:ip}};if(!kw(toks[3],['secret','port','timeout','retry']))return{err:3};if(toks[4]===undefined)return{inc:1};return kw(toks[3],['secret'])?{z9:{rs:ip,secret:toks[4].replace(/^"|"$/g,'')}}:{z9:{rs:ip}}}
  const n=toks[2];if(n===undefined)return{inc:1};if(toks.length===3)return{z9:{prof:n}};const c=kw(toks[3],['authentication-order','radius']);if(!c)return{err:3};
  if(c==='authentication-order'){const o=kw(toks[4],['radius','password']);if(!o)return toks[4]===undefined?{inc:1}:{err:4};return{z9:{prof:n,order:o}}}
  if(!kw(toks[4],['authentication-server','accounting-server']))return toks[4]===undefined?{inc:1}:{err:4};const ip=toks[5];if(ip===undefined)return{inc:1};if(!isIP(ip))return{err:5,msg:'invalid value'};return kw(toks[4],['authentication-server'])?{z9:{prof:n,srv:ip}}:{z9:{prof:n}}}
 if(kw(toks[0],['vlans','interfaces','protocols','chassis','poe'])==='poe'||'poe'===a){if(!kw(toks[1],['interface']))return toks[1]===undefined?{inc:1}:{err:1};const n=toks[2];if(n===undefined)return{inc:1};if(!/^(ge|xe|mge)-\d+\/\d+\/\d+$/.test(n)&&n!=='all')return{err:2};if(toks.length===3)return{z9:{poe:n}};if(!kw(toks[3],['disable','priority','maximum-power','telemetries']))return{err:3};return kw(toks[3],['disable'])?{z9:{poe:n,dis:true}}:{z9:{poe:n}}}
 if(kw(toks[0],['vlans','interfaces','protocols','chassis'])==='protocols'&&kw(toks[1],['rstp','ospf','dot1x'])==='dot1x'){if(!kw(toks[2],['authenticator']))return toks[2]===undefined?{inc:1}:{err:2};const b=kw(toks[3],['authentication-profile-name','interface']);if(!b)return toks[3]===undefined?{inc:1}:{err:3};const v=toks[4];if(v===undefined)return{inc:1};
  if(b==='authentication-profile-name')return{z9:{dprof:v}};if(!/^(ge|xe|mge)-\d+\/\d+\/\d+$/.test(v))return{err:4,tut:'Sin unidad: ge-0/0/1'};if(toks.length===5)return{z9:{dif:v}};if(!kw(toks[5],['supplicant']))return{err:5};const s=kw(toks[6],['single','single-secure','multiple']);if(!s)return toks[6]===undefined?{inc:1}:{err:6};return{z9:{dif:v,sup:s}}}
 return null}
function jZ9Apply(C,r,set){const x=r.z9,Z=C.z9=C.z9||{};
 if(x.rs){Z.rads=Z.rads||{};if(set){if(x.secret!==undefined)Z.rads[x.rs]=x.secret;else if(!(x.rs in Z.rads))Z.rads[x.rs]=null}else delete Z.rads[x.rs];return[]}
 if(x.prof){Z.prof=Z.prof||{};const P=Z.prof[x.prof]=Z.prof[x.prof]||{};if(set){if(x.order)P.order=x.order;if(x.srv)P.srv=x.srv}else{if(x.order)delete P.order;else if(x.srv)delete P.srv;else delete Z.prof[x.prof]}return[]}
 if(x.poe){Z.poeoff=Z.poeoff||[];if(x.dis){if(set){if(!Z.poeoff.includes(x.poe))Z.poeoff.push(x.poe)}else Z.poeoff=Z.poeoff.filter(n=>n!==x.poe)}else if(!set)Z.poeoff=Z.poeoff.filter(n=>n!==x.poe);return[]}
 if(x.dprof){if(set)Z.dprof=x.dprof;else delete Z.dprof;return[]}
 if(x.dif){Z.dif=Z.dif||{};if(set)Z.dif[x.dif]={sup:x.sup||'single'};else delete Z.dif[x.dif];return[]}return[]}
function jZ9Lines(c){const Z=c.z9||{},o=[];for(const[ip,k]of Object.entries(Z.rads||{}))o.push(`set access radius-server ${ip}`+(k!=null?` secret "${k}"`:''));for(const[n,P]of Object.entries(Z.prof||{})){if(P.order)o.push(`set access profile ${n} authentication-order ${P.order}`);if(P.srv)o.push(`set access profile ${n} radius authentication-server ${P.srv}`)}
 if(Z.dprof)o.push('set protocols dot1x authenticator authentication-profile-name '+Z.dprof);for(const[n,x]of Object.entries(Z.dif||{}))o.push(`set protocols dot1x authenticator interface ${n} supplicant ${x.sup}`);for(const n of Z.poeoff||[])o.push(`set poe interface ${n} disable`);return o}
function jZ9Tree(c){const Z=c.z9||{},I=n=>' '.repeat(n*4),o=[];
 if(Object.keys(Z.rads||{}).length||Object.keys(Z.prof||{}).length){o.push('access {');for(const[ip,k]of Object.entries(Z.rads||{})){o.push(I(1)+'radius-server {',I(2)+ip+' {');if(k!=null)o.push(I(3)+'secret "$9$'+btoa(k).replace(/=/g,'').slice(0,14)+'"; ## SECRET-DATA');o.push(I(2)+'}',I(1)+'}')}
  for(const[n,P]of Object.entries(Z.prof||{})){o.push(I(1)+'profile '+n+' {');if(P.order)o.push(I(2)+'authentication-order '+P.order+';');if(P.srv)o.push(I(2)+'radius {',I(3)+'authentication-server '+P.srv+';',I(2)+'}');o.push(I(1)+'}')}o.push('}')}
 if((Z.poeoff||[]).length){o.push('poe {');for(const n of Z.poeoff)o.push(I(1)+'interface '+n+' {',I(2)+'disable;',I(1)+'}');o.push('}')}
 if(Z.dprof||Object.keys(Z.dif||{}).length){o.push('protocols {',I(1)+'dot1x {',I(2)+'authenticator {');if(Z.dprof)o.push(I(3)+'authentication-profile-name '+Z.dprof+';');for(const[n,x]of Object.entries(Z.dif||{}))o.push(I(3)+'interface {',I(4)+n+' {',I(5)+'supplicant '+x.sup+';',I(4)+'}',I(3)+'}');o.push(I(2)+'}',I(1)+'}','}')}
 return o}
J_OP.push(['show poe interface',sw=>z9ShowPoe(sw)],['show dot1x interface',sw=>z9ShowDot(sw)],['show dot1x interface detail',sw=>z9ShowDot(sw)],['show network-access aaa statistics authentication',sw=>z9ShowRad(sw)]);
if(JT)Object.assign(JT,{access:{d:'RADIUS y perfiles de acceso',next:{'radius-server':{d:'Servidor RADIUS',arg:{n:'<ip>',d:'IP del servidor',next:{secret:{d:'Clave compartida',arg:{n:'<clave>',d:'La misma que en el RADIUS'}}}}},profile:{d:'Perfil de acceso',arg:{n:'<nombre>',d:'Por ejemplo DOT1X',next:{'authentication-order':{d:'Orden',next:{radius:{d:'RADIUS'}}},radius:{d:'Servidores',next:{'authentication-server':{d:'Servidor',arg:{n:'<ip>',d:'IP del RADIUS'}}}}}}}}},poe:{d:'Power over Ethernet',next:{interface:{d:'Interfaz',arg:{n:'<interfaz>',d:'Por ejemplo ge-0/0/3',next:{disable:{d:'Apagar el PoE del puerto'}}}}}}});
/* ---------- show ---------- */
function z9ShowPoe(sw){const v=sw.vendor,ap=z9Ap(),rows=['p1','p2','p3','p4'].map(s=>({s,n:PN(sw,s),on:z9Poe(sw,s),pd:ap&&ap.sw===sw.name&&ap.slot===s}));
 if(v==='cisco')return['Interface Admin  Oper       Power   Device              Class Max','                           (Watts)','--------- ------ ---------- ------- ------------------- ----- ----',...rows.map(r=>shortIf(r.n).padEnd(10)+(r.on?'auto':'off').padEnd(7)+(r.on&&r.pd?'on':'off').padEnd(11)+(r.on&&r.pd?'13.4':'0.0').padEnd(8)+(r.on&&r.pd?'AP-PISO1':'n/a').padEnd(20)+(r.on&&r.pd?'4':'n/a').padEnd(6)+'30.0')];
 if(v==='aruba')return[...rows.flatMap(r=>['','Status and Configuration Information for port '+r.n,'  Power Enable      : '+(r.on?'Yes':'No'),'  PoE Port Status   : '+(!r.on?'disabled':r.pd?'Delivering':'Searching'),'  PSE Allocated Power Value : '+(r.on&&r.pd?'13.40 W':'0.00 W')])];
 return['Interface    Admin       Oper    Max       Priority       Power          Class','                                  power                    consumption',...rows.map(r=>r.n.padEnd(13)+(r.on?'Enabled':'Disabled').padEnd(12)+(r.on&&r.pd?'ON':'OFF').padEnd(8)+'30.0W'.padEnd(10)+'Low'.padEnd(15)+(r.on&&r.pd?'13.4W':'0.0W').padEnd(15)+(r.on&&r.pd?'4':'not-applicable'))]}
function z9ShowDot(sw){const v=sw.vendor,ps=T.pcs.filter(p=>p.sw===sw.name&&!p.kind&&!p.wifi),st=p=>{const a=z9Auth(p);return a==='open'?(v==='cisco'?'N/A':'none'):a==='ok'?'Authorized':'Unauthorized'};
 if(v==='cisco')return['Interface  MAC Address     Method  Domain  Status Fg  Session ID','---------------------------------------------------------------',...ps.filter(p=>z9PortD(sw,p.slot)).map(p=>shortIf(PN(sw,p.slot)).padEnd(11)+p.mac.replace(/:/g,'').replace(/(.{4})(?=.)/g,'$1.').padEnd(16)+'dot1x'.padEnd(8)+'DATA'.padEnd(8)+(z9Auth(p)==='ok'?'Auth':'Unauth').padEnd(10)+'0A00000'+p.slot.slice(1))].concat(ps.some(p=>z9PortD(sw,p.slot))?[]:[{t:'[tutor] Ningún puerto tiene 802.1X activo.',c:'tut'}]);
 if(v==='aruba')return['','Port Access Clients','','Status Codes: d device-mode, c client-mode, m multi-domain','','---------------------------------------------------------------------------','     Port      MAC-Address        Onboarding    Status        Role','               Method','---------------------------------------------------------------------------',...ps.filter(p=>z9PortD(sw,p.slot)).map(p=>'c    '+PN(sw,p.slot).padEnd(10)+p.mac.padEnd(19)+'dot1x'.padEnd(14)+(z9Auth(p)==='ok'?'Success':'Failed').padEnd(14)+(z9Auth(p)==='ok'?'RADIUS':''))];
 return['802.1X Information:','Interface     Role           State           MAC address          User','',...ps.filter(p=>z9PortD(sw,p.slot)).map(p=>(PN(sw,p.slot)+'.0').padEnd(14)+'Authenticator'.padEnd(15)+(z9Auth(p)==='ok'?'Authenticated':'Held').padEnd(16)+p.mac.padEnd(21)+(p.creds?'corp\\'+p.name.toLowerCase():'visita'))]}
function z9ShowRad(sw){const r=z9Rad(sw),ok=r.ip===Z9R.ip&&r.key===Z9R.key;const o=['RADIUS: '+(r.ip||'(ninguno)'),'  Auth port 1812, acct port 1813','  Requests '+(r.ip?7:0)+', Accepts '+(ok?3:0)+', Rejects '+(r.ip&&!ok?0:ok?1:0)+', Timeouts/Bad authenticators '+(r.ip&&!ok?7:0)];
 if(!SC.exam&&r.ip&&!ok)o.push({t:r.ip!==Z9R.ip?'[tutor] El RADIUS no contesta en esa IP.':'[tutor] El RADIUS descarta las respuestas: "bad authenticator" casi siempre es una clave compartida distinta.',c:'tut'});return o}
/* running-config */
function z9RunC(sw){const c=sw.z9||{},o=[];if(c.aaa)o.push('aaa new-model');if(c.authdot1x)o.push('aaa authentication dot1x default group radius');if(c.sysauth)o.push('dot1x system-auth-control');for(const[n,s]of Object.entries(c.rsrv||{})){o.push('radius server '+n);if(s.ip)o.push(' address ipv4 '+s.ip+' auth-port 1812 acct-port 1813');if(s.key)o.push(' key '+s.key)}if(c.rlegacy)o.push('radius-server host '+c.rlegacy.ip+' key '+c.rlegacy.key);return o}
function z9RunCIf(sw,n){const c=sw.z9||{},o=[],x=(c.dif||{})[n]||{};if(x.pc)o.push(' authentication port-control auto');if(x.pae)o.push(' dot1x pae authenticator');if((c.poeoff||[]).includes(n))o.push(' power inline never');return o}
function z9RunA(sw){const c=sw.z9||{},o=[];for(const[ip,k]of Object.entries(c.rhost||{}))o.push('radius-server host '+ip+' key ciphertext AQBapW'+btoa(k).slice(0,10));if(c.dglob)o.push('aaa authentication port-access dot1x authenticator','    enable');return o}
function z9RunAIf(sw,n){const c=sw.z9||{},o=[];if(((c.dif||{})[n]||{}).on)o.push('    aaa authentication port-access dot1x authenticator','        enable');if((c.poeoff||[]).includes(n))o.push('    no power-over-ethernet');return o}
/* ---------- PCs, AP y clientes Wi-Fi ---------- */
function z9Pc(p,line){z9Sync();const l=line.trim(),lw=l.toLowerCase();
 if(p.kind==='ap'){const st=z9ApState();
  if(/^(status|show ap|show status)$/.test(lw)){push(p,['','AP-PISO1','  Energía (PoE)  : '+(st.on?'sí':'no'),'  Enlace         : '+(st.on&&st.link?'arriba':'abajo'),'  IP de gestión  : '+(st.mgmt?p.ip+' (DHCP de la VLAN '+T.M.id+')':st.on&&st.link?'sin IP':'—'),'  Estado         : '+(st.mgmt?'en línea, SSID publicados':'sin conexión con la red de gestión'),'  Clientes       : '+(st.mgmt?T.pcs.filter(x=>x.wifi).length:0)]);
   if(!SC.exam&&!st.mgmt)tut(p,st.why==='poe'?'El AP no enciende: el puerto del switch no le está dando PoE.':st.why==='down'?'El puerto del switch está apagado.':st.why==='tagged'?'La VLAN de gestión llega etiquetada. El AP pide su IP sin etiqueta: tiene que ser la nativa del troncal.':'El AP no consigue IP de gestión: la VLAN '+T.M.id+' no le llega sin etiqueta por ese puerto.');return true}
  if(/^show wlan$/.test(lw)){push(p,['','SSID         VLAN   Seguridad           Estado','CORP         '+String(T.A.id).padEnd(7)+'WPA3-Enterprise     '+(st.mgmt?'publicado':'—'),'INVITADOS    '+String(T.B.id).padEnd(7)+'WPA3-Personal/OWE   '+(st.mgmt?'publicado':'—')]);if(!SC.exam)tut(p,'Cada SSID sale por el puerto del AP con la etiqueta de su VLAN: por eso el puerto del switch es troncal.');return true}
  if(/^show ip$/.test(lw)){push(p,['','IP '+p.ip+'/'+p.len+'  gateway '+(p.gw||'—')]);return true}
  if(/^(cls|clear)$/.test(lw)){p.lines=[];return true}
  if(/^ping\s/.test(lw))return false;
  push(p,[{t:"Comando no reconocido. Prueba: status, show wlan, show ip, ping <ip>",c:'err'}]);return true}
 if(p.wifi){if(/^netsh\s+wlan\s+show\s+interfaces?$/.test(lw)){push(p,['','There is 1 interface on the system:','','    Name                   : Wi-Fi','    State                  : '+(p.assoc?'connected':'disconnected'),...(p.assoc?['    SSID                   : '+p.wifi,'    Authentication         : '+(p.wifi==='CORP'?'WPA3-Enterprise':'WPA3-Personal'),'    Radio type             : 802.11ax','    Channel                : '+(p.wifi==='CORP'?36:36),'    Signal                 : 82%']:[])]);if(!SC.exam&&!p.assoc)tut(p,'No hay ningún SSID de la empresa al aire: el AP no está en línea.');return true}
  if(/^ipconfig(\s+\/all)?$/.test(lw)){push(p,['','Wireless LAN adapter Wi-Fi:','',...(p.assoc?['   Connection-specific DNS Suffix  . : empresa.local','   IPv4 Address. . . . . . . . . . . : '+p.ip,'   Subnet Mask . . . . . . . . . . . : '+len2mask(p.len),'   Default Gateway . . . . . . . . . : '+(p.gw||'')]:['   Media State . . . . . . . . . . . : Media disconnected'])]);
   if(!SC.exam&&p.assoc&&p.ip.startsWith('169.254'))tut(p,`Se conectó al SSID ${p.wifi} pero el DHCP no contestó: la VLAN ${p.vlan.id} no llega hasta el CORE por algún tramo.`);return true}
  if(/^ipconfig\s+\/renew$/.test(lw)){push(p,['','Windows IP Configuration','',p.assoc&&!p.ip.startsWith('169.254')?'   IPv4 Address. . . . . . . . . . . : '+p.ip:{t:'An error occurred while renewing interface Wi-Fi : unable to contact your DHCP server.',c:'err'}]);return true}
  return false}
 if(/^ipconfig\s+\/all$/i.test(l)){const a=z9Auth(p);push(p,['','Ethernet adapter Ethernet0:','','   Physical Address. . . . . . . . . : '+p.mac.toUpperCase().replace(/:/g,'-'),'   IPv4 Address. . . . . . . . . . . : '+p.ip,'   Default Gateway . . . . . . . . . : '+p.gw,'   802.1X (Wired AutoConfig) . . . . : '+(a==='open'?'no se pidió autenticación':a==='ok'?'autenticado':'autenticación fallida')]);return true}
 return false}
function z9DevG(d,tx){const x=d.tx,y=d.ty;if(d.kind==='ap'){const st=z9ApState(),on=st.on;return`<g class="dev" data-dev="${d.name}" tabindex="0" role="button" aria-label="Abrir ${d.name}"><rect class="hit" x="${x-36}" y="${y-26}" width="72" height="80" rx="9" fill="transparent" stroke="${cur===d?'var(--blue)':'transparent'}" stroke-width="2"/><ellipse cx="${x}" cy="${y}" rx="26" ry="11" fill="${on?'#e8eef3':'#9aa4ad'}" stroke="#55606a"/><circle cx="${x}" cy="${y-1}" r="3.5" fill="${st.mgmt?'#16a35c':on?'#f5a623':'#55606a'}"/>${st.mgmt?`<path d="M${x-14} ${y-18} q14 -12 28 0 M${x-8} ${y-13} q8 -7 16 0" fill="none" stroke="var(--ok)" stroke-width="2.2" stroke-linecap="round"/>`:''}<text x="${x}" y="${y+40}" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor">${d.name}</text>${tx(x,y+55,st.mgmt?d.ip.replace('192.168.','…'):on?'sin IP':'sin energía','middle',11)}</g>`}
 if(d.wifi){const ph=d.wifi!=='CORP';return`<g class="dev" data-dev="${d.name}" tabindex="0" role="button" aria-label="Abrir consola de ${d.name}"><rect class="hit" x="${x-36}" y="${y-26}" width="72" height="88" rx="9" fill="transparent" stroke="${cur===d?'var(--blue)':'transparent'}" stroke-width="2"/>${ph?`<rect x="${x-10}" y="${y-18}" width="20" height="34" rx="4" fill="#1d252c"/><rect x="${x-7}" y="${y-14}" width="14" height="24" fill="${done?'#16a35c':'#2f6fd6'}"/>`:`<rect x="${x-22}" y="${y-14}" width="44" height="26" rx="3" fill="#1d252c"/><rect x="${x-18}" y="${y-11}" width="36" height="20" fill="${done?'#16a35c':'#2f6fd6'}"/><rect x="${x-28}" y="${y+12}" width="56" height="5" rx="2" fill="#55606a"/>`}<text x="${x}" y="${y+36}" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor">${d.name}</text>${tx(x,y+50,'SSID '+d.wifi,'middle',11,'var(--mut)')}${tx(x,y+63,d.assoc?d.ip.replace('192.168.','…'):'sin Wi-Fi','middle',11)}</g>`}
 return null}
function z9Air(){const ap=z9Ap();if(!ap)return'';const st=z9ApState();return T.pcs.filter(p=>p.wifi).map(p=>`<path d="M${ap.tx+28} ${ap.ty-6} Q${(ap.tx+p.tx)/2} ${ap.ty-48} ${p.tx-26} ${p.ty-8}" fill="none" stroke="${st.mgmt?(p.ip.startsWith('169.254')?'#f5a623':'var(--ok)'):'#9aa4ad'}" stroke-width="2.5" stroke-dasharray="3 6" stroke-linecap="round"/>`).join('')}
/* ---------- objetivos, pistas y textos ---------- */
function z9Hint(sw,k){const v=sw.vendor,D=T,n=PN(sw,'p3'),A=D.A,B=D.B,M=D.M;
 if(k==='apport')return v==='cisco'?`configure terminal\ninterface ${PSh(sw,'p3')}\n description AP-PISO1\n switchport mode trunk\n switchport trunk native vlan ${M.id}\n switchport trunk allowed vlan ${A.id},${B.id},${M.id}`:v==='aruba'?`configure terminal\ninterface ${n}\n description AP-PISO1\n no shutdown\n vlan trunk native ${M.id}\n vlan trunk allowed ${A.id},${B.id},${M.id}`:`configure\nset interfaces ${n} description AP-PISO1\nset interfaces ${n} native-vlan-id ${M.id}\nset interfaces ${n} unit 0 family ethernet-switching interface-mode trunk\nset interfaces ${n} unit 0 family ethernet-switching vlan members ${A.name}\nset interfaces ${n} unit 0 family ethernet-switching vlan members ${B.name}\nset interfaces ${n} unit 0 family ethernet-switching vlan members ${M.name}\ncommit`;
 if(k==='poe')return v==='cisco'?`configure terminal\ninterface ${PSh(sw,'p3')}\n power inline auto`:v==='aruba'?`configure terminal\ninterface ${n}\n power-over-ethernet`:`configure\ndelete poe interface ${n} disable\ncommit`;
 if(k==='uplink')return v==='cisco'?`configure terminal\ninterface ${PSh(sw,'u1')}\n switchport trunk allowed vlan add ${B.id}`:v==='aruba'?`configure terminal\ninterface ${PN(sw,'u1')}\n vlan trunk allowed ${B.id}`:`configure\nset interfaces ${PN(sw,'u1')} unit 0 family ethernet-switching vlan members ${B.name}\ncommit`;
 const p1=PN(sw,'p1'),p2=PN(sw,'p2');
 if(k==='radius')return v==='cisco'?`configure terminal\naaa new-model\nradius server RAD1\n address ipv4 ${Z9R.ip} auth-port 1812 acct-port 1813\n key ${Z9R.key}\nexit\naaa authentication dot1x default group radius\ndot1x system-auth-control`:v==='aruba'?`configure terminal\nradius-server host ${Z9R.ip} key plaintext ${Z9R.key}\naaa authentication port-access dot1x authenticator enable`:`configure\nset access radius-server ${Z9R.ip} secret ${Z9R.key}\nset access profile DOT1X authentication-order radius\nset access profile DOT1X radius authentication-server ${Z9R.ip}\nset protocols dot1x authenticator authentication-profile-name DOT1X\ncommit`;
 if(k==='radkey')return v==='cisco'?`configure terminal\nradius server RAD1\n key ${Z9R.key}`:v==='aruba'?`configure terminal\nradius-server host ${Z9R.ip} key plaintext ${Z9R.key}`:`configure\nset access radius-server ${Z9R.ip} secret ${Z9R.key}\ncommit`;
 if(k==='ports')return v==='cisco'?`configure terminal\ninterface range ${PSh(sw,'p1')} - ${PSh(sw,'p2').split('/').pop()}\n switchport mode access\n authentication port-control auto\n dot1x pae authenticator`:v==='aruba'?`configure terminal\ninterface ${p1}\n aaa authentication port-access dot1x authenticator\n enable\n exit\ninterface ${p2}\n aaa authentication port-access dot1x authenticator\n enable`:`configure\nset protocols dot1x authenticator interface ${p1} supplicant single\nset protocols dot1x authenticator interface ${p2} supplicant single\ncommit`;
 return''}
function z9Checks(){z9Sync();const D=T,r=[],A1=z9S('ACC1'),st=z9ApState();
 if(D.faults.length){D.faults.forEach(f=>{const ok=z9Fixed(f);r.push({who:{name:f.lbl,type:'x'},k:'fault',t:ok?f.fixed:'Escondida en algún lugar de la red',ok,hint:z9FaultHint(f)})});return r}
 const e=eff(A1).ifs[PN(A1,'p3')]||{};z10Checks(r,A1,'l2');
 if(/^(ap|blind|proj|final)$/.test(D.mode)){r.push({who:A1,k:'poe',t:`PoE encendido en ${PN(A1,'p3')}, el puerto del AP`,ok:z9Poe(A1,'p3'),hint:z9Hint(A1,'poe')});
  r.push({who:A1,k:'apport',t:`${PN(A1,'p3')} troncal con la VLAN ${D.M.id} (AP-MGMT) como nativa: el AP pide su IP sin etiqueta`,ok:e.mode==='trunk'&&carry(A1,PN(A1,'p3'),D.M.id)==='U',hint:z9Hint(A1,'apport')});
  r.push({who:A1,k:'apport',t:`…y deja pasar etiquetadas las VLAN ${D.A.id} (CORP) y ${D.B.id} (INVITADOS), una por SSID`,ok:carry(A1,PN(A1,'p3'),D.A.id)==='T'&&carry(A1,PN(A1,'p3'),D.B.id)==='T',hint:z9Hint(A1,'apport'),nosol:true});
  r.push({who:z9Ap(),k:'ap',t:'AP-PISO1 en línea con IP de gestión',ok:!!st.mgmt,hint:'status'})}
 if(/^(dot1x|blind|proj|final)$/.test(D.mode)){const R=z9Rad(A1);r.push({who:A1,k:'radius',t:`Servidor RADIUS ${Z9R.ip} con la clave ${Z9R.key} y 802.1X activado de forma global`,ok:R.glob&&R.ip===Z9R.ip&&R.key===Z9R.key,hint:z9Hint(A1,'radius')});
  r.push({who:A1,k:'ports',t:`802.1X en ${PN(A1,'p1')} y ${PN(A1,'p2')}, los puertos de escritorio`,ok:z9PortD(A1,'p1')&&z9PortD(A1,'p2'),hint:z9Hint(A1,'ports')});
  const v=pcByName('LAP-VISITA');r.push({who:v,k:'deny',t:'LAP-VISITA (sin credenciales) ya no tiene red',ok:z9Auth(v)==='deny',hint:'ping '+tnet(D.A)+'1',nosol:true})}
 z10Checks(r,A1,'ops');return r}
function z9Fixed(f){{const x=z10Fixed(f);if(x!==null)return x}const A1=z9S('ACC1'),st=z9ApState(),lap=pcByName('LAP-CORP'),cel=pcByName('CEL-INV');
 if(f.k==='poe')return z9Poe(A1,'p3');if(/^ap/.test(f.k))return!!st.mgmt&&lap&&lap.ip.startsWith(tnet(T.A))&&cel&&cel.ip.startsWith(tnet(T.B));if(f.k==='ssidprune'||f.k==='uplinkB')return!!st.mgmt&&cel&&cel.ip.startsWith(tnet(T.B));if(f.k==='radkey')return z9Auth(pcByName('PC-CORP1'))==='ok';return true}
function z9FaultHint(f){{const x=z10FaultHint(f);if(x)return x}const A1=z9S('ACC1');if(f.k==='poe')return z9Hint(A1,'poe');if(/^(apaccess|apnative|ssidprune)$/.test(f.k))return z9Hint(A1,'apport');if(f.k==='uplinkB')return z9Hint(A1,'uplink');return z9Hint(A1,'radkey')}
function z9Solutions(){const D=T,o=[];const wrap=(sw,L)=>{if(!L.length)return;const lines=[];for(const h of L)for(const l of h.split('\n'))if(!/^(configure terminal|configure|commit)$/.test(l))lines.push(l);o.push({t:sw.name+' · '+VLAB(sw),s:(sw.vendor==='cisco'?'enable\n':'')+(sw.vendor==='juniper'?'configure\n':'configure terminal\n')+lines.join('\n')+(sw.vendor==='juniper'?'\ncommit':'\nend\nwrite memory')})};
 if(D.faults.length){for(const sw of D.sws)wrap(sw,D.faults.filter(f=>f.sw===sw.name).map(z9FaultHint).filter((h,i,a)=>a.indexOf(h)===i));return o}
 const C=z9Checks();for(const sw of D.sws)wrap(sw,C.filter(c=>c.who===sw&&!c.nosol).map(c=>c.hint).filter((h,i,a)=>a.indexOf(h)===i));return o}
function z9Texts(){if(/^(ops|proj|tsh10|final)$/.test(T.mode))return z10Texts();const D=T,vs=D.sws.map(s=>`${s.name}: ${VLAB(s)}`).join(' · '),g=D.goals.map(x=>`<li><code>${x.from}</code> → <code>${x.to}</code></li>`).join(''),A1=z9S('ACC1'),A=D.A,B=D.B,M=D.M;
 const map=`<p class="small">CORP: VLAN ${A.id} (${tnet(A)}0/24) · INVITADOS: VLAN ${B.id} (${tnet(B)}0/24) · AP-MGMT: VLAN ${M.id} (${tnet(M)}0/24) · Gateway y DHCP de cada VLAN: la .1 en el CORE.</p>`;
 const AP9=`<table class="stack"><thead><tr><th>Para…</th><th>Cisco IOS</th><th>Aruba AOS-CX</th><th>Juniper Junos</th></tr></thead><tbody><tr><td>Puerto del AP: troncal, gestión nativa, SSID etiquetados</td><td><code>switchport mode trunk</code><br><code>switchport trunk native vlan ${M.id}</code><br><code>switchport trunk allowed vlan ${A.id},${B.id},${M.id}</code></td><td><code>vlan trunk native ${M.id}</code><br><code>vlan trunk allowed ${A.id},${B.id},${M.id}</code></td><td><code>set interfaces ge-0/0/3 native-vlan-id ${M.id}</code><br><code>… unit 0 family ethernet-switching interface-mode trunk</code><br><code>… vlan members [ CORP INVITADOS AP-MGMT ]</code></td></tr><tr><td>PoE del puerto</td><td><code>power inline auto</code> <small>(apagar: power inline never)</small></td><td><code>power-over-ethernet</code> <small>(apagar: no power-over-ethernet)</small></td><td><small>Encendido por defecto; se apaga con</small> <code>set poe interface ge-0/0/3 disable</code></td></tr><tr><td>Ver</td><td><code>show power inline</code></td><td><code>show power-over-ethernet</code></td><td><code>show poe interface</code></td></tr></tbody></table>`;
 const DX9=`<table class="stack"><thead><tr><th>Para…</th><th>Cisco IOS</th><th>Aruba AOS-CX</th><th>Juniper Junos</th></tr></thead><tbody><tr><td>Servidor RADIUS</td><td><code>aaa new-model</code><br><code>radius server RAD1</code><br><code>address ipv4 ${Z9R.ip} auth-port 1812 acct-port 1813</code><br><code>key ${Z9R.key}</code></td><td><code>radius-server host ${Z9R.ip} key plaintext ${Z9R.key}</code></td><td><code>set access radius-server ${Z9R.ip} secret ${Z9R.key}</code><br><code>set access profile DOT1X authentication-order radius</code><br><code>set access profile DOT1X radius authentication-server ${Z9R.ip}</code></td></tr><tr><td>802.1X global</td><td><code>aaa authentication dot1x default group radius</code><br><code>dot1x system-auth-control</code></td><td><code>aaa authentication port-access dot1x authenticator enable</code></td><td><code>set protocols dot1x authenticator authentication-profile-name DOT1X</code></td></tr><tr><td>En el puerto</td><td><code>switchport mode access</code><br><code>authentication port-control auto</code><br><code>dot1x pae authenticator</code></td><td><code>aaa authentication port-access dot1x authenticator</code><br><code>enable</code></td><td><code>set protocols dot1x authenticator interface ge-0/0/1 supplicant single</code></td></tr><tr><td>Ver</td><td><code>show authentication sessions</code></td><td><code>show port-access clients</code></td><td><code>show dot1x interface</code></td></tr></tbody></table>`;
 if(D.mode==='ap')return{h:'El AP nuevo no da Wi-Fi',tk:`Ticket #${D.tk} · prioridad alta · de: Mesa de ayuda`,p:`"Instalaron el access point del piso y no aparece ninguna red." El AP-PISO1 está en ${PN(A1,'p3')} de ACC1, que antes era de una cámara. Haz que el puerto le dé <strong>PoE</strong>, que sea <strong>troncal</strong> con la VLAN ${M.id} (AP-MGMT) como <strong>nativa</strong> para su gestión, y que deje pasar etiquetadas la ${A.id} (SSID CORP) y la ${B.id} (SSID INVITADOS).`,goal:`El AP se pone en línea y los dos SSID dan IP en su VLAN. Vendors: ${vs}.`,guide:`<summary>Antes de empezar: cómo se resuelve este ticket</summary><ol class="pasos"><li><strong>Energía:</strong> el AP vive del PoE del switch. Sin PoE, ni siquiera enciende. Revisa con el show de PoE.</li><li><strong>Gestión:</strong> el AP pide su IP sin etiqueta, así que su VLAN de gestión va como <strong>nativa</strong> del troncal.</li><li><strong>SSID:</strong> cada SSID sale del AP con la etiqueta de su VLAN. El puerto del switch tiene que permitirlas.</li><li><strong>Verifica</strong> en el AP con <code>status</code> y en cada cliente con <code>ipconfig</code> y ping a su gateway.</li></ol>${map}${AP9}<ul>${g}</ul>`};
 if(D.mode==='dot1x')return{h:'Cualquiera se conecta: 802.1X',tk:`Ticket #${D.tk} · prioridad alta · de: Seguridad de la información`,p:`"Un visitante conectó su laptop a la toma del escritorio vacío y tuvo red." En ACC1 activa <strong>802.1X</strong> en los dos puertos de escritorio (${PN(A1,'p1')} y ${PN(A1,'p2')}) contra el RADIUS <strong>${Z9R.ip}</strong> con la clave <strong>${Z9R.key}</strong>. La PC de la empresa tiene certificado; la laptop del visitante no.`,goal:`PC-CORP1 se autentica y tiene red; LAP-VISITA se queda sin red. Vendors: ${vs}.`,guide:`<summary>Antes de empezar: cómo se resuelve este ticket</summary><ol class="pasos"><li><strong>El RADIUS</strong> es quien decide: el switch solo pregunta. Necesita su IP y la <strong>clave compartida</strong>, que debe ser idéntica en los dos lados.</li><li><strong>Actívalo global</strong> y después <strong>en cada puerto</strong> de escritorio.</li><li><strong>Verifica</strong>: PC-CORP1 hace ping a su gateway y LAP-VISITA ya no. Revisa las sesiones con el show de 802.1X.</li></ol>${map}${DX9}<ul>${g}</ul>`};
 if(D.mode==='tsh')return{h:'Troubleshooting: Wi-Fi y 802.1X del piso',tk:`Ticket #${D.tk} · prioridad ALTA · de: Mesa de ayuda`,p:'"Desde el mantenimiento de anoche hay quejas del Wi-Fi y de los escritorios." Hay <strong>3 fallas</strong> entre el PoE y el puerto del AP, el uplink y el 802.1X.',goal:`Corrige las 3 fallas sin quitar la seguridad. Vendors: ${vs}.`,guide:`<summary>Método: del síntoma al tramo</summary><ol class="pasos"><li><strong>¿El AP enciende?</strong> Sin energía no hay nada: PoE.</li><li><strong>¿Tiene IP de gestión?</strong> En el AP, <code>status</code>. Si no, la VLAN de gestión no le llega como nativa.</li><li><strong>¿Un SSID da 169.254?</strong> Su VLAN no llega: puerto del AP o uplink.</li><li><strong>¿La PC cableada no pasa el 802.1X?</strong> RADIUS: IP y clave.</li></ol>${map}${AP9}${DX9}`};
 return{h:SC.exam?'Certificación: parte práctica':'A ciegas: el piso completo',tk:`Ticket #${D.tk} · prioridad alta · de: Arquitectura de red`,p:`En ACC1: el AP-PISO1 en ${PN(A1,'p3')} (PoE, troncal con la ${M.id} nativa y la ${A.id} y ${B.id} etiquetadas) y 802.1X en los escritorios ${PN(A1,'p1')} y ${PN(A1,'p2')} contra el RADIUS ${Z9R.ip} con la clave ${Z9R.key}. Sin guía ni pistas.`,goal:`Wi-Fi en línea, la PC de la empresa autenticada y el visitante sin red. Vendors: ${vs}.`,guide:SC.exam?'':`<summary>Modo a ciegas: qué cuenta</summary><p>Aquí no hay pasos ni pistas: solo el objetivo. Si te atoras, regresa a TK-9001 y TK-9002.</p>`}}

function z9Exec(sw,line){if(!TP()||!T||!T.z9||sw.vendor==='juniper')return null;const sub={'config-line':/^(transport|login|exit|end|no|password|exec-timeout)$/i,'config-radius-server':/^(address|key|exit|end|no)$/i,'config-dot1x-auth':/^(enable|no|exit|end)$/i,'config-if-dot1x-auth':/^(enable|no|exit|end)$/i}[sw.mode];if(!sub)return null;const t=line.trim().split(/\s+/)[0];if(sub.test(t)||/^(do|show)$/i.test(t))return null;sw.mode=/^int/i.test(t)||sw.mode!=='config-if-dot1x-auth'?'config':'config-if';return null}

/* ---------- Zona 10: proyecto real completo (gestión segura + piso nuevo de punta a punta) ----------
   Comandos revisados contra la documentación oficial:
   Cisco IOS: hostname, ip domain-name, crypto key generate rsa modulus 2048, ip ssh version 2, username … privilege 15 secret …,
     line vty 0 4 / transport input ssh / login local, ntp server, logging host.
   HPE Aruba Networking AOS-CX: hostname, ssh server vrf default, user … group administrators password plaintext …, ntp server, logging <ip>.
   Juniper Junos: set system host-name, set system login user … class super-user authentication plain-text-password,
     set system services ssh, set system ntp server, set system syslog host … any any. */
const Z10={host:'MTY-P2-ACC1',user:'netadmin',ntp:'192.168.50.10',log:'192.168.50.11'};
const Z10C=sw=>sw.vendor==='juniper'?(sw.act.z10||{}):(sw.z10||{});
const Z10W=sw=>sw.vendor==='juniper'?(sw.act.z10=sw.act.z10||{}):(sw.z10=sw.z10||{});
function z10Host(sw){return sw.vendor==='juniper'?(Z10C(sw).host||sw.host):sw.host}
function z10Ssh(sw){const c=Z10C(sw);if(sw.vendor==='cisco')return!!(c.domain&&c.rsa>=2048&&c.vty&&c.vty.tr==='ssh'&&c.vty.local);if(sw.vendor==='aruba')return!!c.ssh;return!!c.ssh&&!c.telnet}
function z10User(sw){const c=Z10C(sw);return!!(c.users||{})[Z10.user]}
function z10Ops(sw){const c=Z10C(sw);return{host:z10Host(sw)===Z10.host,ssh:z10Ssh(sw),user:z10User(sw),ntp:(c.ntp||[]).includes(Z10.ntp)&&(sw.vendor!=='aruba'||!!c.ntpOn),log:(c.log||[]).includes(Z10.log)}}
function z10SetOps(sw){const c=Z10W(sw);if(sw.vendor==='juniper'){c.host=Z10.host;sw.host=Z10.host;c.ssh=true}else{sw.host=Z10.host;if(sw.vendor==='cisco'){c.domain='empresa.local';c.rsa=2048;c.vty={tr:'ssh',local:true};c.sshv=2}else c.ssh=true}
 c.users={[Z10.user]:true};c.ntp=[Z10.ntp];c.ntpOn=true;c.log=[Z10.log]}
/* comandos: Cisco */
const zw10=sw=>Z10W(sw);
CIS.config.push(['ip domain-name <word>',(sw,[n])=>{zw10(sw).domain=n}],['ip domain name <word>',(sw,[n])=>{zw10(sw).domain=n}],
 ['crypto key generate rsa modulus <word>',(sw,[m])=>z10Rsa(sw,m)],['crypto key generate rsa general-keys modulus <word>',(sw,[m])=>z10Rsa(sw,m)],
 ['crypto key generate rsa',()=>[{t:'% Falta el tamaño de la llave.',c:'err'},{t:'[tutor] En el simulador escríbelo completo: crypto key generate rsa modulus 2048',c:'tut'}]],
 ['ip ssh version 2',sw=>{zw10(sw).sshv=2}],
 ['username <word> privilege 15 secret <word>',(sw,[u])=>{const c=zw10(sw);c.users=c.users||{};c.users[u]=true}],['username <word> secret <word>',(sw,[u])=>{const c=zw10(sw);c.users=c.users||{};c.users[u]=true;if(!SC.exam)return[{t:'[tutor] Sin privilege 15 el usuario entra con privilegio 1 y tiene que usar enable.',c:'tut'}]}],
 ['no username <word>',(sw,[u])=>{const c=zw10(sw);if(c.users)delete c.users[u]}],
 ['ntp server <ip>',(sw,[ip])=>{const c=zw10(sw);c.ntp=[...new Set((c.ntp||[]).concat([ip]))]}],['no ntp server <ip>',(sw,[ip])=>{const c=zw10(sw);c.ntp=(c.ntp||[]).filter(x=>x!==ip)}],
 ['logging host <ip>',(sw,[ip])=>{const c=zw10(sw);c.log=[...new Set((c.log||[]).concat([ip]))]}],['logging <ip>',(sw,[ip])=>{const c=zw10(sw);c.log=[...new Set((c.log||[]).concat([ip]))]}],['no logging host <ip>',(sw,[ip])=>{const c=zw10(sw);c.log=(c.log||[]).filter(x=>x!==ip)}],
 ['line vty <word> <word>',sw=>{const c=zw10(sw);c.vty=c.vty||{tr:'telnet',local:false};sw.mode='config-line'}]);
function z10Rsa(sw,m){const c=zw10(sw);if(!c.domain)return[{t:'% Please define a domain-name first.',c:'err'}];if(!/^\d+$/.test(m)||+m<360||+m>4096)return[{t:"% Invalid input detected at '^' marker.",c:'err'}];c.rsa=+m;return['The name for the keys will be: '+sw.host+'.'+c.domain,'% The key modulus size is '+m+' bits','% Generating '+m+' bit RSA keys, keys will be non-exportable...','[OK] (elapsed time was 1 seconds)',...(+m<2048&&!SC.exam?[{t:'[tutor] Hoy lo mínimo aceptable es 2048 bits.',c:'tut'}]:[])]}
CIS['config-line']=[['transport input ssh',sw=>{zw10(sw).vty.tr='ssh'}],['transport input telnet ssh',sw=>{zw10(sw).vty.tr='all'}],['transport input ssh telnet',sw=>{zw10(sw).vty.tr='all'}],['transport input telnet',sw=>{zw10(sw).vty.tr='telnet'}],['transport input all',sw=>{zw10(sw).vty.tr='all'}],
 ['login local',sw=>{zw10(sw).vty.local=true}],['login',sw=>{zw10(sw).vty.local=false}],['exit',sw=>{sw.mode='config'}],['end',sw=>{sw.mode='priv'}]];
const C10=[['show ip ssh',sw=>{const c=Z10C(sw);return c.rsa?['SSH Enabled - version '+(c.sshv===2?'2.0':'1.99'),'Authentication timeout: 120 secs; Authentication retries: 3','Minimum expected Diffie Hellman key size : 2048 bits','IOS Keys in SECSH format(ssh-rsa, base64 encoded): '+sw.host+'.'+c.domain]:['SSH Disabled - version 1.99','%Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).']}],
 ['show ntp associations',sw=>z10ShowNtp(sw)],['show logging',sw=>{const c=Z10C(sw);return['Syslog logging: enabled','    Console logging: level debugging','    Trap logging: level informational',...(c.log||[]).map(ip=>'        Logging to '+ip+'  (udp port 514, audit disabled, link up)')]}]];
CIS.priv.push(...C10);
/* comandos: Aruba */
ARU.config.push(['ssh server vrf default',sw=>{zw10(sw).ssh=true}],['no ssh server vrf default',sw=>{zw10(sw).ssh=false}],
 ['user <word> group administrators password plaintext <word>',(sw,[u])=>{const c=zw10(sw);c.users=c.users||{};c.users[u]=true}],['no user <word>',(sw,[u])=>{const c=zw10(sw);if(c.users)delete c.users[u]}],
 ['ntp server <ip>',(sw,[ip])=>{const c=zw10(sw);c.ntp=[...new Set((c.ntp||[]).concat([ip]))]}],['ntp server <ip> iburst',(sw,[ip])=>{const c=zw10(sw);c.ntp=[...new Set((c.ntp||[]).concat([ip]))]}],['no ntp server <ip>',(sw,[ip])=>{const c=zw10(sw);c.ntp=(c.ntp||[]).filter(x=>x!==ip)}],['ntp enable',sw=>{zw10(sw).ntpOn=true}],['no ntp enable',sw=>{zw10(sw).ntpOn=false}],
 ['logging <ip>',(sw,[ip])=>{const c=zw10(sw);c.log=[...new Set((c.log||[]).concat([ip]))]}],['no logging',sw=>{zw10(sw).log=[]}],['no logging <ip>',(sw,[ip])=>{const c=zw10(sw);c.log=(c.log||[]).filter(x=>x!==ip)}]);
const A10=[['show ssh server',sw=>Z10C(sw).ssh?['SSH server configuration on VRF default :','','IP Version  : IPv4 and IPv6','SSH Version : 2.0','TCP Port    : 22']:['SSH server is not enabled on VRF default.']],['show ntp servers',sw=>z10ShowNtp(sw)]];
ARU.priv.push(...A10);ARU.config.push(...A10);
MODE_ES['config-line']='líneas de acceso remoto (config-line)';
Object.assign(DESC,{ssh:'Acceso remoto cifrado',ntp:'Servidor de hora',logging:'Servidor de syslog',username:'Usuario local',crypto:'Llaves de cifrado',line:'Líneas de consola o remotas',transport:'Protocolos de acceso permitidos'});
/* comandos: Juniper */
function jZ10Path(toks){if(kw(toks[0],['system','vlans','interfaces'])!=='system'||!/^sy/i.test(toks[0]||''))return null;const b=kw(toks[1],['host-name','login','services','ntp','syslog']);if(!b)return toks[1]===undefined?{inc:1}:{err:1};
 if(b==='host-name'){const h=toks[2];if(h===undefined)return{inc:1};return{z10:{host:h}}}
 if(b==='login'){if(!kw(toks[2],['user']))return toks[2]===undefined?{inc:1}:{err:2};const u=toks[3];if(u===undefined)return{inc:1};if(toks.length===4)return{z10:{user:u}};if(!kw(toks[4],['class','authentication']))return{err:4};return{z10:{user:u}}}
 if(b==='services'){const s=kw(toks[2],['ssh','telnet','netconf','web-management']);if(!s)return toks[2]===undefined?{inc:1}:{err:2};return{z10:{svc:s}}}
 if(b==='ntp'){if(!kw(toks[2],['server']))return toks[2]===undefined?{inc:1}:{err:2};const ip=toks[3];if(ip===undefined)return{inc:1};if(!isIP(ip))return{err:3,msg:'invalid value'};return{z10:{ntp:ip}}}
 if(!kw(toks[2],['host','file','user']))return toks[2]===undefined?{inc:1}:{err:2};if(!kw(toks[2],['host']))return{z10:{}};const ip=toks[3];if(ip===undefined)return{inc:1};if(!isIP(ip))return{err:3,msg:'invalid value'};return{z10:{log:ip}}}
function jZ10Apply(C,r,set,line){const x=r.z10,Z=C.z10=C.z10||{};
 if(x.host!==undefined){if(set)Z.host=x.host;else delete Z.host;return[]}
 if(x.user!==undefined){Z.users=Z.users||{};if(set){Z.users[x.user]=true;if(/plain-text-password/i.test(line))return['New password: ********','Retype new password: ********']}else delete Z.users[x.user];return[]}
 if(x.svc){if(x.svc==='ssh')Z.ssh=set;else if(x.svc==='telnet')Z.telnet=set;return[]}
 if(x.ntp){Z.ntp=(Z.ntp||[]).filter(i=>i!==x.ntp);if(set)Z.ntp.push(x.ntp);return[]}
 if(x.log){Z.log=(Z.log||[]).filter(i=>i!==x.log);if(set)Z.log.push(x.log);return[]}return[]}
function jZ10Lines(c){const Z=c.z10||{},o=[];if(Z.host)o.push('set system host-name '+Z.host);for(const u of Object.keys(Z.users||{}))o.push(`set system login user ${u} class super-user authentication encrypted-password "$6$pp$…"`);if(Z.ssh)o.push('set system services ssh');if(Z.telnet)o.push('set system services telnet');for(const ip of Z.ntp||[])o.push('set system ntp server '+ip);for(const ip of Z.log||[])o.push('set system syslog host '+ip+' any any');return o}
function jZ10Tree(c){const Z=c.z10||{},I=n=>' '.repeat(n*4),o=[];if(!Object.keys(Z).length)return o;o.push('system {');if(Z.host)o.push(I(1)+'host-name '+Z.host+';');const us=Object.keys(Z.users||{});if(us.length){o.push(I(1)+'login {');for(const u of us)o.push(I(2)+'user '+u+' {',I(3)+'class super-user;',I(3)+'authentication {',I(4)+'encrypted-password "$6$pp$…"; ## SECRET-DATA',I(3)+'}',I(2)+'}');o.push(I(1)+'}')}
 if(Z.ssh||Z.telnet){o.push(I(1)+'services {');if(Z.ssh)o.push(I(2)+'ssh;');if(Z.telnet)o.push(I(2)+'telnet;');o.push(I(1)+'}')}if((Z.ntp||[]).length){o.push(I(1)+'ntp {');for(const ip of Z.ntp)o.push(I(2)+'server '+ip+';');o.push(I(1)+'}')}
 if((Z.log||[]).length){o.push(I(1)+'syslog {');for(const ip of Z.log)o.push(I(2)+'host '+ip+' {',I(3)+'any any;',I(2)+'}');o.push(I(1)+'}')}o.push('}');return o}
J_OP.push(['show configuration system',sw=>jZ10Tree(sw.act).slice(1,-1).map(l=>l.slice(4))],['show ntp associations',sw=>z10ShowNtp(sw)],['show system users',sw=>['  6:15PM  up 12 days, 3 users, load averages: 0.08, 0.05, 0.01','USER     TTY      FROM                              LOGIN@  IDLE WHAT',Z10C(sw).users&&Z10C(sw).users[Z10.user]?Z10.user.padEnd(9)+'pts/0    192.168.50.30                     6:12PM     - -cli':'']]);
if(JT)JT.system={d:'Sistema: nombre, usuarios, servicios, hora y syslog',next:{'host-name':{d:'Nombre del equipo',arg:{n:'<nombre>',d:'Por ejemplo MTY-P2-ACC1'}},login:{d:'Usuarios',next:{user:{d:'Usuario',arg:{n:'<usuario>',d:'Por ejemplo netadmin',next:{class:{d:'Clase',next:{'super-user':{d:'Todos los permisos'}}}}}}}},services:{d:'Servicios',next:{ssh:{d:'SSH'},telnet:{d:'Telnet (no lo uses)'}}},ntp:{d:'Hora',next:{server:{d:'Servidor NTP',arg:{n:'<ip>',d:'IP del servidor'}}}},syslog:{d:'Registro',next:{host:{d:'Servidor de syslog',arg:{n:'<ip>',d:'IP del servidor',next:{any:{d:'Todas las facilidades',next:{any:{d:'Todas las severidades'}}}}}}}}}};
function z10ShowNtp(sw){const c=Z10C(sw),L=c.ntp||[];if(!L.length)return[{t:'[tutor] No hay ningún servidor NTP configurado.',c:'tut'}];return['     remote           refid      st t when poll reach   delay   offset  jitter','==============================================================================',...L.map(ip=>(ip===Z10.ntp?'*':' ')+ip.padEnd(16)+(ip===Z10.ntp?' .GPS.            1 u   33   64  377    0.412   -0.081   0.022':' .INIT.          16 u    -   64    0    0.000    0.000   0.000'))].concat(!SC.exam&&!L.includes(Z10.ntp)?[{t:'[tutor] Ese servidor no contesta (reach 0). Revisa la IP del NTP.',c:'tut'}]:[])}
/* running-config */
function z10RunC(sw){const c=sw.z10||{},o=[];if(c.domain)o.push('ip domain name '+c.domain);if(c.sshv===2)o.push('ip ssh version 2');for(const u of Object.keys(c.users||{}))o.push('username '+u+' privilege 15 secret 9 $9$pp$…');for(const ip of c.ntp||[])o.push('ntp server '+ip);for(const ip of c.log||[])o.push('logging host '+ip);if(c.vty)o.push('line vty 0 4',...(c.vty.local?[' login local']:[' login']),' transport input '+(c.vty.tr==='all'?'telnet ssh':c.vty.tr));return o}
function z10RunA(sw){const c=sw.z10||{},o=[];if(c.ssh)o.push('ssh server vrf default');for(const u of Object.keys(c.users||{}))o.push('user '+u+' group administrators password ciphertext AQBapZ…');for(const ip of c.ntp||[])o.push('ntp server '+ip);if(c.ntpOn)o.push('ntp enable');for(const ip of c.log||[])o.push('logging '+ip);return o}
function z10Hint(sw,k){const v=sw.vendor,D=T;
 if(k==='host')return v==='juniper'?`configure\nset system host-name ${Z10.host}\ncommit`:`configure terminal\nhostname ${Z10.host}`;
 if(k==='ssh')return v==='cisco'?`configure terminal\nip domain-name empresa.local\ncrypto key generate rsa modulus 2048\nip ssh version 2\nline vty 0 4\n login local\n transport input ssh\nexit`:v==='aruba'?`configure terminal\nssh server vrf default`:`configure\nset system services ssh\ndelete system services telnet\ncommit`;
 if(k==='user')return v==='cisco'?`configure terminal\nusername ${Z10.user} privilege 15 secret Cl4ve-Segura!`:v==='aruba'?`configure terminal\nuser ${Z10.user} group administrators password plaintext Cl4ve-Segura!`:`configure\nset system login user ${Z10.user} class super-user authentication plain-text-password\ncommit`;
 if(k==='ntp')return v==='cisco'?`configure terminal\nntp server ${Z10.ntp}`:v==='aruba'?`configure terminal\nntp server ${Z10.ntp}\nntp enable`:`configure\nset system ntp server ${Z10.ntp}\ncommit`;
 if(k==='log')return v==='cisco'?`configure terminal\nlogging host ${Z10.log}`:v==='aruba'?`configure terminal\nlogging ${Z10.log}`:`configure\nset system syslog host ${Z10.log} any any\ncommit`;
 if(k==='ntpfix')return v==='juniper'?`configure\ndelete system ntp server 192.168.50.99\nset system ntp server ${Z10.ntp}\ncommit`:`configure terminal\nno ntp server 192.168.50.99\nntp server ${Z10.ntp}`+(v==='aruba'?'\nntp enable':'');
 if(k==='logfix')return v==='juniper'?`configure\ndelete system syslog host 192.168.50.99\nset system syslog host ${Z10.log} any any\ncommit`:v==='aruba'?`configure terminal\nno logging 192.168.50.99\nlogging ${Z10.log}`:`configure terminal\nno logging host 192.168.50.99\nlogging host ${Z10.log}`;
 if(k==='telnet')return v==='juniper'?`configure\ndelete system services telnet\ncommit`:`configure terminal\nline vty 0 4\n transport input ssh\nexit`;
 if(k==='vlans')return v==='juniper'?`configure\nset vlans ${D.A.name} vlan-id ${D.A.id}\nset vlans ${D.B.name} vlan-id ${D.B.id}\nset vlans ${D.M.name} vlan-id ${D.M.id}\ncommit`:`configure terminal\nvlan ${D.A.id}\n name ${D.A.name}\nvlan ${D.B.id}\n name ${D.B.name}\nvlan ${D.M.id}\n name ${D.M.name}\nexit`;
 if(k==='uplink')return tHint(sw,'trunk',{slot:'u1',vs:[D.A,D.B,D.M]});
 if(k==='desks')return tHint(sw,'access',{slot:'p1',v:D.A})+'\n'+tHint(sw,'access',{slot:'p2',v:D.A}).replace(/^(configure terminal|configure)\n/,'');
 return''}
const z10VlanOk=(sw,v)=>sw.vendor==='juniper'?!!sw.act.vlans[v.name]&&+sw.act.vlans[v.name].id===v.id:sw.vlans[v.id]===v.name;
function z10Checks(r,A1,part){const D=T,M=D.mode;
 if((M==='proj'||M==='final')&&part==='l2'){r.push({who:A1,k:'vlans',t:`VLAN ${D.A.id} ${D.A.name}, ${D.B.id} ${D.B.name} y ${D.M.id} ${D.M.name}, con su nombre`,ok:[D.A,D.B,D.M].every(v=>z10VlanOk(A1,v)),hint:z10Hint(A1,'vlans')});
  r.push({who:A1,k:'uplink',t:`Uplink ${PN(A1,'u1')} troncal con las tres VLAN hacia el CORE`,ok:[D.A,D.B,D.M].every(v=>carry(A1,PN(A1,'u1'),v.id)==='T'),hint:z10Hint(A1,'uplink')});
  r.push({who:A1,k:'desks',t:`Escritorios ${PN(A1,'p1')} y ${PN(A1,'p2')} en acceso a la VLAN ${D.A.id}`,ok:['p1','p2'].every(s=>{const e=eff(A1).ifs[PN(A1,s)];return e&&e.mode!=='trunk'&&e.up&&carry(A1,PN(A1,s),D.A.id)==='U'}),hint:z10Hint(A1,'desks')})}
 if((M==='ops'||M==='final')&&part==='ops'){const o=z10Ops(A1);
  r.push({who:A1,k:'host',t:`Nombre según el estándar: ${Z10.host}`,ok:o.host,hint:z10Hint(A1,'host')});
  r.push({who:A1,k:'user',t:`Usuario local ${Z10.user} con permisos de administrador`,ok:o.user,hint:z10Hint(A1,'user')});
  r.push({who:A1,k:'ssh',t:A1.vendor==='cisco'?'Acceso remoto solo por SSH (llaves RSA de 2048, vty con login local y transport input ssh)':A1.vendor==='aruba'?'Servidor SSH activo en la VRF default':'SSH activo y sin Telnet',ok:o.ssh,hint:z10Hint(A1,'ssh')});
  r.push({who:A1,k:'ntp',t:`Hora por NTP desde ${Z10.ntp}`,ok:o.ntp,hint:z10Hint(A1,'ntp')});
  r.push({who:A1,k:'log',t:`Bitácora al syslog ${Z10.log}`,ok:o.log,hint:z10Hint(A1,'log')})}}
function z10Fixed(f){const A1=z9S('ACC1'),o=z10Ops(A1),c=Z10C(A1);if(f.k==='deskvlan')return carry(A1,PN(A1,'p2'),T.A.id)==='U';if(f.k==='telnet')return o.ssh;if(f.k==='syslog')return o.log&&!(c.log||[]).includes('192.168.50.99');if(f.k==='ntpwrong')return o.ntp&&!(c.ntp||[]).includes('192.168.50.99');return null}
function z10FaultHint(f){const A1=z9S('ACC1');if(f.k==='deskvlan')return tHint(A1,'access',{slot:'p2',v:T.A});if(f.k==='telnet')return z10Hint(A1,'telnet');if(f.k==='syslog')return z10Hint(A1,'logfix');if(f.k==='ntpwrong')return z10Hint(A1,'ntpfix');return null}
function z10Break(A1,f){const c=Z10W(A1);if(f.k==='deskvlan')CF.access(A1,'p2',T.B);if(f.k==='telnet'){if(A1.vendor==='juniper')c.telnet=true;else c.vty={tr:'all',local:true}}if(f.k==='syslog')c.log=['192.168.50.99'];if(f.k==='ntpwrong')c.ntp=['192.168.50.99']}
function z10Texts(){const D=T,vs=D.sws.map(s=>`${s.name}: ${VLAB(s)}`).join(' · '),A1=z9S('ACC1'),A=D.A,B=D.B,M=D.M,g=D.goals.map(x=>`<li><code>${x.from}</code> → <code>${x.to}</code></li>`).join('');
 const OP=`<table class="stack"><thead><tr><th>Para…</th><th>Cisco IOS</th><th>Aruba AOS-CX</th><th>Juniper Junos</th></tr></thead><tbody><tr><td>Nombre</td><td><code>hostname ${Z10.host}</code></td><td><code>hostname ${Z10.host}</code></td><td><code>set system host-name ${Z10.host}</code></td></tr><tr><td>Usuario administrador</td><td><code>username ${Z10.user} privilege 15 secret …</code></td><td><code>user ${Z10.user} group administrators password plaintext …</code></td><td><code>set system login user ${Z10.user} class super-user authentication plain-text-password</code></td></tr><tr><td>Solo SSH</td><td><code>ip domain-name empresa.local</code><br><code>crypto key generate rsa modulus 2048</code><br><code>ip ssh version 2</code><br><code>line vty 0 4</code> → <code>login local</code> · <code>transport input ssh</code></td><td><code>ssh server vrf default</code> <small>(AOS-CX no ofrece Telnet)</small></td><td><code>set system services ssh</code><br><small>y sin</small> <code>services telnet</code></td></tr><tr><td>NTP</td><td><code>ntp server ${Z10.ntp}</code></td><td><code>ntp server ${Z10.ntp}</code><br><code>ntp enable</code></td><td><code>set system ntp server ${Z10.ntp}</code></td></tr><tr><td>Syslog</td><td><code>logging host ${Z10.log}</code></td><td><code>logging ${Z10.log}</code></td><td><code>set system syslog host ${Z10.log} any any</code></td></tr><tr><td>Ver</td><td><code>show ip ssh</code> · <code>show ntp associations</code> · <code>show logging</code></td><td><code>show ssh server</code> · <code>show ntp servers</code></td><td><code>show ntp associations</code> · <code>show configuration system</code></td></tr></tbody></table>`;
 const plan=`<table class="stack"><thead><tr><th>VLAN</th><th>Nombre</th><th>Red</th><th>Dónde</th></tr></thead><tbody><tr><td>${A.id}</td><td>${A.name}</td><td>${tnet(A)}0/24</td><td>Escritorios ${PN(A1,'p1')} y ${PN(A1,'p2')} (con 802.1X) y SSID CORP</td></tr><tr><td>${B.id}</td><td>${B.name}</td><td>${tnet(B)}0/24</td><td>SSID INVITADOS</td></tr><tr><td>${M.id}</td><td>${M.name}</td><td>${tnet(M)}0/24</td><td>Gestión del AP (nativa en ${PN(A1,'p3')}); servidores: RADIUS ${Z9R.ip}, NTP ${Z10.ntp}, syslog ${Z10.log}</td></tr></tbody></table><p class="small">Uplink ${PN(A1,'u1')} al CORE: troncal con las tres VLAN. El CORE ya tiene gateway y DHCP (.1) de cada una. RADIUS: clave ${Z9R.key}.</p>`;
 if(D.mode==='ops')return{h:'Gestión segura del switch nuevo',tk:`Ticket #${D.tk} · prioridad media · de: Operaciones`,p:`"Antes de entregar el piso, ACC1 tiene que cumplir el estándar de operación." Nombre <strong>${Z10.host}</strong>, usuario <strong>${Z10.user}</strong> con permisos de administrador, acceso remoto <strong>solo por SSH</strong>, hora por <strong>NTP</strong> (${Z10.ntp}) y bitácora al <strong>syslog</strong> (${Z10.log}). Guarda al final.`,goal:`ACC1 queda listo para operarse de forma segura y la PC sigue con red. Vendors: ${vs}.`,guide:`<summary>Antes de empezar: el estándar de operación</summary><ol class="pasos"><li><strong>Nombre con estándar</strong> (ciudad-piso-rol): en un incidente a las 3 a. m. el nombre te dice dónde está.</li><li><strong>Usuario propio</strong>, nunca el de fábrica.</li><li><strong>Solo SSH</strong>: Telnet manda todo en texto claro, contraseñas incluidas.</li><li><strong>NTP</strong>: sin la hora correcta, los logs de varios equipos no se pueden comparar.</li><li><strong>Syslog</strong>: los logs se guardan fuera del switch, aunque se reinicie.</li></ol>${OP}<ul>${g}</ul>`};
 if(D.mode==='proj')return{h:'Proyecto: el piso nuevo de punta a punta',tk:`Ticket #${D.tk} · proyecto · de: Arquitectura de red`,p:`ACC1 llegó en blanco para el piso nuevo. Con el plan de abajo: las tres VLAN con su nombre, el uplink al CORE, los dos escritorios en ${A.name} con <strong>802.1X</strong> contra el RADIUS, y el AP en ${PN(A1,'p3')} (PoE, troncal con la ${M.id} nativa y la ${A.id} y la ${B.id} etiquetadas).`,goal:`Todo el plan funcionando: Wi-Fi, escritorios autenticados y el visitante sin red. Vendors: ${vs}.`,guide:`<summary>Antes de empezar: el plan del piso</summary><ol class="pasos"><li><strong>Capa 2 primero:</strong> VLAN, uplink y escritorios. Sin esto nada más funciona.</li><li><strong>El AP:</strong> PoE, troncal, gestión nativa, SSID etiquetados.</li><li><strong>La seguridad al final:</strong> 802.1X, cuando ya comprobaste que todo lo demás funciona. Si lo pones primero y algo falla, no sabrás si es la VLAN o el RADIUS.</li><li><strong>Pruebas de aceptación:</strong> lo que debe funcionar y lo que debe fallar.</li></ol>${plan}<ul>${g}</ul>`};
 if(D.mode==='tsh10')return{h:'Troubleshooting: la entrega del piso',tk:`Ticket #${D.tk} · prioridad ALTA · de: Operaciones`,p:'"El piso se entregó ayer y la auditoría de operación encontró problemas." Hay <strong>3 fallas</strong>: una en el Wi-Fi o el uplink, una en los escritorios y una en la gestión del switch.',goal:`Corrige las 3 fallas sin quitar nada del estándar. Vendors: ${vs}.`,guide:`<summary>Método: compara contra el plan</summary><ol class="pasos"><li>Lee el plan y la configuración real (<code>show running-config</code> o <code>show configuration</code>).</li><li><strong>Wi-Fi:</strong> PoE, nativa del AP, VLAN en el uplink.</li><li><strong>Escritorios:</strong> VLAN del puerto y RADIUS.</li><li><strong>Gestión:</strong> SSH sin Telnet, NTP y syslog a los servidores correctos.</li></ol>${plan}${OP}`};
 return{h:SC.exam?'Certificación final: el proyecto completo':'A ciegas: el proyecto completo',tk:`Ticket #${D.tk} · proyecto · de: Dirección de TI`,p:`ACC1 en blanco. Implementa el plan completo del piso (VLAN, uplink, escritorios con 802.1X, AP con PoE y sus SSID) y déjalo con el estándar de operación (${Z10.host}, usuario ${Z10.user}, solo SSH, NTP ${Z10.ntp}, syslog ${Z10.log}). Sin guía ni pistas.`,goal:`El piso funciona, es seguro y se puede operar. Vendors: ${vs}.`,guide:SC.exam?plan:`<summary>Modo a ciegas: qué cuenta</summary><p>Solo el plan y el objetivo. Si te atoras, regresa a TK-10001 y TK-10002.</p>${plan}`}}

reset();
}
