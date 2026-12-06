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
function z7Def(id,seed,forceV){const R=rng(seed),pick=a=>a[Math.floor(R()*a.length)],VS=['cisco','aruba','juniper'];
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
 else if(v==='aruba'){sw.ospf={pid:1,rid,areas:['0.0.0.0'],pdef:false};if(Object.values(area).some(a=>a!=='0'))sw.ospf.areas.push('0.0.0.1');for(const vid of vids){const i=sw.ifs['Vlan'+vid];if(!i)continue;i.ospf={pid:1,area:aDot(area[vid]!==undefined?area[vid]:'0'),passive:pas.includes(vid)}}}
 else{const a=sw.act;a.rid=rid;a.ospf={areas:{}};for(const vid of vids){const ar=aDot(area[vid]!==undefined?area[vid]:'0');(a.ospf.areas[ar]=a.ospf.areas[ar]||{})['irb.'+vid]={passive:pas.includes(vid)}}}
 CF.sync(sw)}
function z7Build(t){const d=t,M=z7Sw('MATRIZ'),S=z7Sw('SUCURSAL');
 const lanOn=(sw)=>{for(const v of d.lans[sw.name])z7Svi(sw,v,tnet(v)+'1',24,true);if(sw.vendor==='cisco')sw.iprouting=true;CF.sync(sw)};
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
 if(v==='aruba'){const O=sw.ospf;if(!O)return o;o.on=true;o.rid=O.rid||hiIP();
  for(const x of sv){const I=sw.ifs['Vlan'+x.vid];if(!I||!I.ospf)continue;const ar=aDot(I.ospf.area);o.ifs.push({vid:x.vid,ip:x.ip,len:x.len,area:ar,passive:O.pdef?I.ospf.passive!==false:!!I.ospf.passive,name:'vlan'+x.vid,noarea:!(O.areas||[]).map(aDot).includes(ar)})}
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
 if(r.why==='norouting')return`${n} no está ruteando (en Cisco falta ip routing).`;
 if(r.why==='noroute')return`El paquete llega a ${n}, pero ${n} no tiene ninguna ruta hacia ${arg}. Revisa su tabla: ${r.R.vendor==='juniper'?'show route':'show ip route'}.`;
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
function z7Hint(sw,k,a){const c=sw.vendor,D=T,wl=len=>len2mask(len).split('.').map(n=>255-n).join('.');a=a||{};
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
 r.push({who:M,k:'nbr',t:'MATRIZ y SUCURSAL son vecinos OSPF (estado FULL)',ok:z7Nbrs(M).some(n=>n.sw===S),hint:(M.vendor==='juniper'?'show ospf neighbor':'show ip ospf neighbor'+(M.vendor==='aruba'?'s':''))});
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
 const wrap=(sw,L)=>{if(!L.length)return;const lines=[];for(const h of L)for(const l of h.split('\n'))if(!/^(configure terminal|configure|commit)$/.test(l))lines.push(l);
  let body;if(sw.vendor==='cisco'){const ro=[],rest=[];let inR=false;for(const l of lines){if(l==='router ospf 1'){inR=true;continue}if(inR&&l.startsWith(' ')){if(!ro.includes(l))ro.push(l);continue}inR=false;rest.push(l)}body=rest.concat(ro.length?['router ospf 1',...ro]:[])}
  else if(sw.vendor==='aruba'){const ro=[],rest=[];let inR=false;for(const l of lines){if(l==='router ospf 1'){inR=true;continue}if(inR&&l.startsWith(' ')){if(!ro.includes(l))ro.push(l);continue}inR=false;rest.push(l)}body=(ro.length?['router ospf 1',...ro]:[]).concat(rest)}
  else body=[...new Set(lines)];
  const clr=body.includes('clear ip ospf process');body=body.filter(l=>l!=='clear ip ospf process');
  o.push({t:sw.name+' · '+VEND[sw.vendor].label,s:(sw.vendor==='cisco'?'enable\n':'')+(sw.vendor==='juniper'?'configure\n':'configure terminal\n')+body.join('\n')+(sw.vendor==='juniper'?'\ncommit':'\nend\n'+(clr?'clear ip ospf process\n':'')+'write memory')})};
 if(D.faults.length){for(const sw of D.sws)wrap(sw,D.faults.filter(f=>f.sw===sw.name).map(z7FaultHint));for(const f of D.faults.filter(f=>f.pc))o.push({t:f.pc,s:z7FaultHint(f)});return o}
 const C=z7Checks();for(const sw of D.sws)wrap(sw,C.filter(c=>c.who===sw&&c.k!=='nbr').map(c=>c.hint));
 for(const p of D.pcs)if(D.badGw===p.name)o.push({t:p.name,s:z7PcHint(p)});return o}
function z7Texts(){const D=T,A=D.A,B=D.B,S=D.S,vs=D.sws.map(s=>`${s.name}: ${VEND[s.vendor].label}`).join(' · '),g=D.goals.map(x=>`<li><code>${x.from}</code> → <code>${x.to}</code></li>`).join(''),sN=tnet(S)+'0/24';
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
