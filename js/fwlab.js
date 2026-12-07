/* PacketPath · Zona 11: labs de consola del firewall de la orilla (Cisco IOS XE, Juniper SRX, FortiGate).
   #firewall            → lista y fabricante
   #firewall-a          → TK-11001 Salida a Internet (zonas, política con estado y NAT de origen)
   #firewall-b          → TK-11002 Publica el portal (NAT de destino y DMZ)
   #firewall-c          → TK-11003 VPN IPsec con la sucursal (por ruta)
   #firewall-t          → TK-11050 Troubleshooting con fallas al azar
   #firewall-ciego      → TK-11004 A ciegas: la orilla completa
   Reglas modeladas (documentación oficial):
   · Cisco ZBFW: tráfico entre zonas sin zone-pair se descarta; misma zona pasa; interfaz sin zona no habla con zonas;
     inspect guarda la sesión, pass no (la respuesta necesita su propio zone-pair); las ACE usan direcciones pre-NAT
     (inside local / outside global). NAT: ip nat inside/outside + ip nat inside source list … interface … overload;
     ip nat inside source static tcp L lp G gp. VTI: crypto ikev2 proposal/policy/keyring/profile, transform-set,
     ipsec profile, tunnel mode ipsec ipv4 + tunnel protection ipsec profile. El tráfico al router mismo (IKE) va a la self zone.
   · Juniper SRX: interfaz sin zona descarta; entre zonas deny por defecto; políticas en orden; NAT de destino antes de
     la política (la política usa la IP privada); NAT de origen después; IKE necesita host-inbound-traffic system-services ike
     en la zona (o interfaz) externa; st0 en una zona, ruta next-hop st0.0; cambios con commit.
   · FortiGate: políticas por interfaz con deny implícito al final, en orden; NAT de salida con set nat enable en la política;
     la VIP solo traduce si una política la usa como destino; phase1-interface crea la interfaz del túnel;
     ruta con set device; políticas en los dos sentidos. */

const PASS=70;
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const VN={cisco:'Cisco IOS XE',juniper:'Juniper SRX',fortinet:'FortiGate'};
const VNS={cisco:'Cisco',juniper:'Juniper',fortinet:'FortiGate'};
const getV=()=>{try{return localStorage.getItem('ppfwv')||'cisco'}catch(e){return'cisco'}};
const setV=v=>{try{localStorage.setItem('ppfwv',v)}catch(e){}};
const P3=()=>window.PP3D||{get:()=>({}),open:()=>true,passed:()=>true,done:()=>{},own:()=>false};
const sfx=k=>{try{window.PPsfx&&window.PPsfx(k)}catch(e){}};
const clone=o=>JSON.parse(JSON.stringify(o));

/* ---------- red ---------- */
const NET={pub:'203.0.113.10',pubLen:29,isp:'203.0.113.9',core:'192.168.1.2',inIp:'192.168.1.1',dmzIp:'192.168.50.1',srv:'192.168.50.20',
 peer:'198.51.100.20',sucLan:'192.168.210.0/24',sucPc:'192.168.210.20',psk:'PacketPath#11',pc:'192.168.10.57',guest:'192.168.30.40',inet:'8.8.8.8',bot:'198.51.100.77'};
const ip2n=s=>{const p=String(s).split('.').map(Number);if(p.length!==4||p.some(x=>!(x>=0&&x<=255)||isNaN(x)))return null;return((p[0]<<24)>>>0)+(p[1]<<16)+(p[2]<<8)+p[3]};
const isIP=s=>/^\d{1,3}(\.\d{1,3}){3}$/.test(s||'')&&ip2n(s)!==null;
const m2len=m=>{const n=ip2n(m);if(n===null)return null;let l=0;for(let i=31;i>=0;i--){if(n&(2**i))l++;else break}return((2**32-1)-(2**(32-l)-1)>>>0)===n?l:null};
const w2len=w=>{const n=ip2n(w);if(n===null)return null;const m=(~n)>>>0;let l=0;for(let i=31;i>=0;i--){if(m&(2**i))l++;else break}return l};
const inNet=(ip,net,len)=>{const a=ip2n(ip),b=ip2n(net);if(a===null||b===null)return false;if(len===0)return true;const mk=(0xffffffff<<(32-len))>>>0;return((a&mk)>>>0)===((b&mk)>>>0)};
const cidr=s=>{const m=/^([\d.]+)\/(\d+)$/.exec(s||'');if(!m||!isIP(m[1])||+m[2]>32)return null;return{net:m[1],len:+m[2]}};
const inC=(ip,c)=>c==='any'||(c&&inNet(ip,c.net,c.len));
const PORTN={www:80,http:80,https:443,ssh:22,domain:53,telnet:23};
const SVC={ALL:null,HTTPS:['tcp',443],HTTP:['tcp',80],SSH:['tcp',22],DNS:['udp',53],PING:['icmp',0],RDP:['tcp',3389]};
const JAPP={'junos-https':['tcp',443],'junos-http':['tcp',80],'junos-ssh':['tcp',22],'junos-dns-udp':['udp',53],'junos-ping':['icmp',0],'junos-icmp-ping':['icmp',0],'junos-rdp':['tcp',3389]};

/* ---------- equipos y preconfiguración ---------- */
const IFN={cisco:{out:'GigabitEthernet0/0/0',in:'GigabitEthernet0/0/1',dmz:'GigabitEthernet0/0/2'},juniper:{out:'ge-0/0/0.0',in:'ge-0/0/1.0',dmz:'ge-0/0/2.0'},fortinet:{out:'port1',in:'port2',dmz:'port3'}};
const HOST={cisco:'FW-MTY',juniper:'FW-MTY',fortinet:'FGT-MTY'};
function base(v){const I=IFN[v];return{v,host:HOST[v],
 ifs:{[I.out]:{ip:NET.pub,len:29,role:'out'},[I.in]:{ip:NET.inIp,len:30,role:'in'},[I.dmz]:{ip:NET.dmzIp,len:24,role:'dmz'}},
 routes:[{net:'0.0.0.0',len:0,via:NET.isp,dev:I.out,pre:1},{net:'192.168.0.0',len:16,via:NET.core,dev:I.in,pre:1}],
 c:{zones:{},members:{},cmaps:{},pmaps:{},zps:{},acls:{},snat:[],sstat:[],natif:{},ike:{prop:{},pol:{},kr:{},prof:{}},ts:{},ipp:{},tun:{}},
 j:{zones:{},pols:[],ab:{},snat:{},dnat:{pools:{},rs:{}},parp:[],ike:{prop:{},pol:{},gw:{}},ips:{prop:{},pol:{},vpn:{}},st0:false},
 f:{pols:[],addr:{all:'any'},vip:{},p1:{},p2:{},nextId:1}}}

/* soluciones por partes (sirven de preconfiguración y de "solución" para el tutor) */
const SOL={
 cisco:{a:['configure terminal','zone security INSIDE','zone security OUTSIDE','class-map type inspect match-any SALIDA',' match protocol tcp',' match protocol udp',' match protocol icmp','policy-map type inspect PM-SALIDA',' class type inspect SALIDA','  inspect',' class class-default','  drop','zone-pair security IN-OUT source INSIDE destination OUTSIDE',' service-policy type inspect PM-SALIDA','interface GigabitEthernet0/0/1',' zone-member security INSIDE',' ip nat inside','interface GigabitEthernet0/0/0',' zone-member security OUTSIDE',' ip nat outside','ip access-list standard NAT-LAN',' permit 192.168.0.0 0.0.255.255','ip nat inside source list NAT-LAN interface GigabitEthernet0/0/0 overload','end'],
  b:['configure terminal','zone security DMZ','interface GigabitEthernet0/0/2',' zone-member security DMZ',' ip nat inside','ip nat inside source static tcp 192.168.50.20 443 203.0.113.10 443','ip access-list extended WEB',' permit tcp any host 192.168.50.20 eq 443','class-map type inspect match-all PORTAL',' match access-group name WEB','policy-map type inspect PM-PORTAL',' class type inspect PORTAL','  inspect',' class class-default','  drop','zone-pair security OUT-DMZ source OUTSIDE destination DMZ',' service-policy type inspect PM-PORTAL','end'],
  c:['configure terminal','crypto ikev2 proposal P1',' encryption aes-cbc-256',' integrity sha256',' group 14','crypto ikev2 policy POL1',' proposal P1','crypto ikev2 keyring KR',' peer SUC','  address 198.51.100.20','  pre-shared-key PacketPath#11','crypto ikev2 profile PRF',' match identity remote address 198.51.100.20 255.255.255.255',' authentication remote pre-share',' authentication local pre-share',' keyring local KR','crypto ipsec transform-set TS esp-aes 256 esp-sha256-hmac',' mode tunnel','crypto ipsec profile IPS',' set transform-set TS',' set ikev2-profile PRF',' set pfs group14','zone security VPN','interface Tunnel1',' ip address 172.16.0.1 255.255.255.252',' zone-member security VPN',' tunnel source GigabitEthernet0/0/0',' tunnel mode ipsec ipv4',' tunnel destination 198.51.100.20',' tunnel protection ipsec profile IPS','ip route 192.168.210.0 255.255.255.0 Tunnel1','policy-map type inspect PM-VPN',' class type inspect SALIDA','  inspect',' class class-default','  drop','zone-pair security IN-VPN source INSIDE destination VPN',' service-policy type inspect PM-VPN','zone-pair security VPN-IN source VPN destination INSIDE',' service-policy type inspect PM-VPN','end']},
 juniper:{a:['configure','set security zones security-zone trust interfaces ge-0/0/1.0','set security zones security-zone untrust interfaces ge-0/0/0.0','set security policies from-zone trust to-zone untrust policy SALIDA match source-address any destination-address any application any','set security policies from-zone trust to-zone untrust policy SALIDA then permit','set security nat source rule-set SALIDA from zone trust','set security nat source rule-set SALIDA to zone untrust','set security nat source rule-set SALIDA rule LAN match source-address 192.168.0.0/16','set security nat source rule-set SALIDA rule LAN then source-nat interface','commit and-quit'],
  b:['configure','set security zones security-zone dmz interfaces ge-0/0/2.0','set security address-book global address SRV-WEB 192.168.50.20/32','set security nat destination pool WEB address 192.168.50.20/32 port 443','set security nat destination rule-set PUBLICA from zone untrust','set security nat destination rule-set PUBLICA rule R1 match destination-address 203.0.113.10/32','set security nat destination rule-set PUBLICA rule R1 match destination-port 443','set security nat destination rule-set PUBLICA rule R1 then destination-nat pool WEB','set security policies from-zone untrust to-zone dmz policy WEB match source-address any destination-address SRV-WEB application junos-https','set security policies from-zone untrust to-zone dmz policy WEB then permit','commit and-quit'],
  c:['configure','set security ike proposal P1 authentication-method pre-shared-keys dh-group group14 authentication-algorithm sha-256 encryption-algorithm aes-256-cbc','set security ike policy IKE-POL proposals P1','set security ike policy IKE-POL pre-shared-key ascii-text PacketPath#11','set security ike gateway SUC ike-policy IKE-POL address 198.51.100.20 external-interface ge-0/0/0.0 version v2-only','set security zones security-zone untrust host-inbound-traffic system-services ike','set security ipsec proposal P2 protocol esp encryption-algorithm aes-256-cbc authentication-algorithm hmac-sha-256-128','set security ipsec policy IPS-POL proposals P2 perfect-forward-secrecy keys group14','set security ipsec vpn VPN-SUC bind-interface st0.0','set security ipsec vpn VPN-SUC ike gateway SUC ipsec-policy IPS-POL','set security ipsec vpn VPN-SUC establish-tunnels immediately','set interfaces st0 unit 0 family inet','set security zones security-zone vpn interfaces st0.0','set routing-options static route 192.168.210.0/24 next-hop st0.0','set security policies from-zone trust to-zone vpn policy A-SUC match source-address any destination-address any application any','set security policies from-zone trust to-zone vpn policy A-SUC then permit','set security policies from-zone vpn to-zone trust policy DE-SUC match source-address any destination-address any application any','set security policies from-zone vpn to-zone trust policy DE-SUC then permit','commit and-quit']},
 fortinet:{a:['config firewall policy','edit 0','set name "SALIDA"','set srcintf "port2"','set dstintf "port1"','set srcaddr "all"','set dstaddr "all"','set service "ALL"','set schedule "always"','set action accept','set nat enable','next','end'],
  b:['config firewall vip','edit "WEB"','set extip 203.0.113.10','set mappedip "192.168.50.20"','set extintf "port1"','set portforward enable','set extport 443','set mappedport 443','next','end','config firewall policy','edit 0','set name "PORTAL"','set srcintf "port1"','set dstintf "port3"','set srcaddr "all"','set dstaddr "WEB"','set service "HTTPS"','set schedule "always"','set action accept','next','end'],
  c:['config vpn ipsec phase1-interface','edit "SUC"','set interface "port1"','set ike-version 2','set peertype any','set net-device disable','set proposal aes256-sha256','set dhgrp 14','set remote-gw 198.51.100.20','set psksecret PacketPath#11','next','end','config vpn ipsec phase2-interface','edit "SUC"','set phase1name "SUC"','set proposal aes256-sha256','set dhgrp 14','next','end','config router static','edit 0','set dst 192.168.210.0 255.255.255.0','set device "SUC"','next','end','config firewall policy','edit 0','set name "A-SUC"','set srcintf "port2"','set dstintf "SUC"','set srcaddr "all"','set dstaddr "all"','set service "ALL"','set schedule "always"','set action accept','next','edit 0','set name "DE-SUC"','set srcintf "SUC"','set dstintf "port2"','set srcaddr "all"','set dstaddr "all"','set service "ALL"','set schedule "always"','set action accept','next','end']}};

/* ---------- sesión de consola ---------- */
function mkDev(v,parts){const F=base(v);F.mode=v==='juniper'?'op':v==='cisco'?'priv':'top';F.ctx=[];F.hist=[];F.out=[];F.dirty=false;
 if(v==='juniper'){F.cand=null}
 for(const p of parts||[])for(const l of SOL[v][p])run(F,l,true);
 F.mode=v==='juniper'?'op':v==='cisco'?'exec':'top';F.ctx=[];F.out=[];F.hist=[];return F}

function prompt(F){const h=F.host;
 if(F.v==='cisco'){const m={exec:'>',priv:'#',conf:'(config)#',if:'(config-if)#',cmap:'(config-cmap)#',pmap:'(config-pmap)#',pmapc:'(config-pmap-c)#',zp:'(config-sec-zone-pair)#',zone:'(config-sec-zone)#',prop:'(config-ikev2-proposal)#',ipol:'(config-ikev2-policy)#',kr:'(config-ikev2-keyring)#',krp:'(config-ikev2-keyring-peer)#',prof:'(config-ikev2-profile)#',ts:'(cfg-crypto-trans)#',ipp:'(ipsec-profile)#',nacl:'(config-ext-nacl)#',sacl:'(config-std-nacl)#'}[F.mode]||'#';return h+m}
 if(F.v==='juniper')return F.mode==='op'?'netadmin@'+h+'>':'[edit]\nnetadmin@'+h+'#';
 const c=F.ctx;return h+(c.length?' ('+(c[c.length-1].label)+')':'')+' #'}

/* ---------- utilidades de salida ---------- */
const E=t=>({t,c:'err'}),U=t=>({t:'[tutor] '+t,c:'tut'});
function tok(l){const r=[];const re=/"([^"]*)"|(\S+)/g;let m;while((m=re.exec(l)))r.push(m[1]!==undefined?m[1]:m[2]);return r}

/* ======================= CISCO IOS XE ======================= */
const CIF=s=>{if(!s)return null;const m=/^(gi(?:g(?:abit(?:ethernet)?)?)?|g)\s*(\d+\/\d+\/\d+)$/i.exec(s);if(m)return'GigabitEthernet'+m[2];const t=/^tu(?:n(?:nel)?)?\s*(\d+)$/i.exec(s);if(t)return'Tunnel'+t[1];return null};
function cNorm(l){let s=l.trim().replace(/\s+/g,' ');
 s=s.replace(/^do /i,'do ');
 s=s.replace(/^(do )?sh(o|ow)? /i,(m,d)=>(d||'')+'show ').replace(/^(do )?sh(o|ow)?$/i,(m,d)=>(d||'')+'show');
 s=s.replace(/^conf(i(g(u(r(e)?)?)?)?)?( t(e(r(m(i(n(a(l)?)?)?)?)?)?)?)?$/i,'configure terminal').replace(/^en(a(b(l(e)?)?)?)?$/i,'enable');
 s=s.replace(/^int(e(r(f(a(c(e)?)?)?)?)?)?\s+(\S.*)$/i,(m,a,b,c,d,e,f,g)=>'interface '+(CIF(g.replace(/\s+/g,''))||g)).replace(/^int(e(r(f(a(c(e)?)?)?)?)?)?((?:gi|g|tu)\S*)$/i,(m,a,b,c,d,e,f,g)=>'interface '+(CIF(g)||g));
 s=s.replace(/^wr(i(t(e)?)?)?( mem(o(r(y)?)?)?)?$/i,'write memory');
 s=s.replace(/\b(gi(?:gabitethernet)?|g)(\d+\/\d+\/\d+)\b/ig,'GigabitEthernet$2').replace(/\btu(?:n(?:nel)?)?(\d+)\b/ig,'Tunnel$1');
 return s}
const CPROTO=['tcp','udp','icmp','http','https','ssh','dns'];
function cAddr(t,i){if(t[i]==='any')return[{net:'0.0.0.0',len:0},i+1];if(t[i]==='host'&&isIP(t[i+1]))return[{net:t[i+1],len:32},i+2];if(isIP(t[i])&&isIP(t[i+1])){const l=w2len(t[i+1]);if(l===null)return[null,i];return[{net:t[i],len:l},i+2]}return[null,i]}
function cAce(t){/* permit tcp any host 1.2.3.4 eq 443 */const act=t[0];if(!/^(permit|deny)$/.test(act))return null;const pr=t[1];if(!/^(ip|tcp|udp|icmp)$/.test(pr))return null;let i=2,s,d;[s,i]=cAddr(t,i);if(!s)return null;[d,i]=cAddr(t,i);if(!d)return null;let port=null;if(t[i]==='eq'){const p=t[i+1];port=/^\d+$/.test(p)?+p:PORTN[p];if(!port)return null;i+=2}if(i!==t.length)return null;return{act,pr,s,d,port}}
function cRun(F,raw){const out=[];let l=cNorm(raw);if(!l)return out;const C=F.c;
 if(/^do /i.test(l)&&F.mode!=='exec'&&F.mode!=='priv')return cShow(F,l.slice(3));
 const t=tok(l),k=t[0]?t[0].toLowerCase():'';
 if(l==='end'||l==='\x1a'){if(F.mode!=='exec')F.mode='priv';return out}
 if(F.mode==='exec'){if(l==='enable'){F.mode='priv';return out}if(k==='show')return cShow(F,l);if(l==='configure terminal')return[E('% Invalid input detected at \'^\' marker.'),U('Primero entra a modo privilegiado con enable.')];return[E('% Invalid input detected at \'^\' marker.')]}
 if(F.mode==='priv'){if(l==='configure terminal'){F.mode='conf';return['Enter configuration commands, one per line.  End with CNTL/Z.']}if(k==='show')return cShow(F,l);if(l==='write memory'||l==='copy running-config startup-config'){F.saved=true;return['Building configuration...','[OK]']}if(l==='disable'){F.mode='exec';return out}if(k==='ping')return[U('Usa el botón "Probar tráfico": simula los flujos de la LAN, de Internet y de la sucursal a través del firewall.')];return[E('% Invalid input detected at \'^\' marker.')]}
 if(l==='exit'){F.mode={if:'conf',cmap:'conf',pmap:'conf',pmapc:'pmap',zp:'conf',zone:'conf',prop:'conf',ipol:'conf',kr:'conf',krp:'kr',prof:'conf',ts:'conf',ipp:'conf',nacl:'conf',sacl:'conf',conf:'priv'}[F.mode]||'priv';return out}
 if(k==='show')return[E('% Invalid input detected at \'^\' marker.'),U('En modo de configuración usa do show …')];
 /* globales: se pueden escribir desde cualquier submodo (IOS sale solo al modo global) */
 const g=cGlobal(F,t,l,out);if(g)return out;
 const neg=k==='no',T=neg?t.slice(1):t,K=(T[0]||'').toLowerCase();
 switch(F.mode){
  case'if':{const I=F.ifs[F.cur]||(F.cur.startsWith('Tunnel')?(C.tun[F.cur]=C.tun[F.cur]||{}):null),tu=C.tun[F.cur];
   if(K==='zone-member'&&T[1]==='security'&&T[2]){if(neg){delete C.members[F.cur];return out}if(!C.zones[T[2]])return[E('% Zone '+T[2]+' is not configured.'),U('Primero crea la zona con zone security '+T[2]+'.')];C.members[F.cur]=T[2];return out}
   if(K==='ip'&&T[1]==='nat'&&/^(inside|outside)$/.test(T[2]||'')){if(neg)delete C.natif[F.cur];else C.natif[F.cur]=T[2];return out}
   if(K==='ip'&&T[1]==='address'&&F.cur.startsWith('Tunnel')){if(isIP(T[2])&&m2len(T[3])!==null){tu.ip=T[2];tu.len=m2len(T[3]);return out}return[E('% Invalid input detected at \'^\' marker.')]}
   if(K==='ip'&&T[1]==='address')return[U('Las IP de las interfaces ya vienen configuradas en este lab. No hace falta cambiarlas.')];
   if(K==='ip'&&T[1]==='tcp'&&T[2]==='adjust-mss'&&/^\d+$/.test(T[3]||'')){(tu||I).mss=+T[3];return out}
   if(K==='ip'&&T[1]==='mtu'&&/^\d+$/.test(T[2]||'')){(tu||I).mtu=+T[2];return out}
   if(tu&&K==='tunnel'){if(T[1]==='source'){const n=CIF(T[2]);if(neg){delete tu.src;return out}if(!n||!F.ifs[n])return[E('% Invalid input detected at \'^\' marker.')];tu.src=n;return out}
    if(T[1]==='destination'){if(neg){delete tu.dst;return out}if(!isIP(T[2]))return[E('% Invalid input detected at \'^\' marker.')];tu.dst=T[2];return out}
    if(T[1]==='mode'&&T[2]==='ipsec'&&T[3]==='ipv4'){tu.mode=neg?null:'ipsec';return out}
    if(T[1]==='protection'&&T[2]==='ipsec'&&T[3]==='profile'){if(neg){delete tu.prot;return out}if(!T[4])return[E('% Incomplete command.')];tu.prot=T[4];if(!C.ipp[T[4]])out.push(U('Ojo: el perfil '+T[4]+' todavía no existe; créalo con crypto ipsec profile '+T[4]+'.'));return out}}
   if(K==='shutdown'){(tu||I).down=!neg;return out}if(K==='description')return out;
   break}
  case'zone':if(K==='description')return out;break;
  case'cmap':{const cm=C.cmaps[F.cm];if(K==='match'&&T[1]==='protocol'&&CPROTO.includes(T[2])){if(neg)cm.m=cm.m.filter(x=>x!=='p:'+T[2]);else if(!cm.m.includes('p:'+T[2]))cm.m.push('p:'+T[2]);return out}
   if(K==='match'&&T[1]==='access-group'&&T[2]==='name'&&T[3]){if(neg)cm.m=cm.m.filter(x=>x!=='a:'+T[3]);else if(!cm.m.includes('a:'+T[3]))cm.m.push('a:'+T[3]);return out}break}
  case'pmap':if(K==='class'&&T[1]==='type'&&T[2]==='inspect'&&T[3]){if(!C.cmaps[T[3]])return[E('% class-map '+T[3]+' not configured')];const pm=C.pmaps[F.pm];let c=pm.find(x=>x.cls===T[3]);if(neg){C.pmaps[F.pm]=pm.filter(x=>x.cls!==T[3]);return out}if(!c){c={cls:T[3],act:null};const di=pm.findIndex(x=>x.cls==='class-default');if(di>=0)pm.splice(di,0,c);else pm.push(c)}F.pc=T[3];F.mode='pmapc';return out}
   if(K==='class'&&T[1]==='class-default'){const pm=C.pmaps[F.pm];if(!pm.find(x=>x.cls==='class-default'))pm.push({cls:'class-default',act:'drop'});F.pc='class-default';F.mode='pmapc';return out}break;
  case'pmapc':if(K==='class'){F.mode='pmap';return cRun(F,raw)}if(/^(inspect|pass|drop)$/.test(K)&&T.length<=2){const c=C.pmaps[F.pm].find(x=>x.cls===F.pc);c.act=neg?null:K;return out}break;
  case'zp':if(K==='service-policy'&&T[1]==='type'&&T[2]==='inspect'&&T[3]){if(neg){delete C.zps[F.zp].pm;return out}if(!C.pmaps[T[3]])return[E('% policy-map '+T[3]+' not configured')];C.zps[F.zp].pm=T[3];return out}if(K==='description')return out;break;
  case'prop':{const p=C.ike.prop[F.pp];if(K==='encryption'&&T[1]){p.enc=T.slice(1).join(' ');return out}if(K==='integrity'&&T[1]){p.integ=T.slice(1).join(' ');return out}if(K==='group'&&T[1]){p.group=T.slice(1).join(' ');return out}break}
  case'ipol':if(K==='proposal'&&T[1]){if(!C.ike.prop[T[1]])return[E('% Proposal '+T[1]+' not found')];C.ike.pol[F.ip].prop=T[1];return out}if(K==='match')return out;break;
  case'kr':if(K==='peer'&&T[1]){const kr=C.ike.kr[F.kr];kr[T[1]]=kr[T[1]]||{};F.krp=T[1];F.mode='krp';return out}break;
  case'krp':{const p=C.ike.kr[F.kr][F.krp];if(K==='address'&&isIP(T[1])){p.addr=T[1];return out}if(K==='pre-shared-key'&&T[1]){p.psk=T[T.length-1];return out}if(K==='description')return out;break}
  case'prof':{const p=C.ike.prof[F.pf];if(K==='match'&&T[1]==='identity'&&T[2]==='remote'&&T[3]==='address'&&isIP(T[4])){p.remote=T[4];return out}if(K==='authentication'&&/^(remote|local)$/.test(T[1])&&T[2]==='pre-share'){p['auth'+T[1]]=true;return out}if(K==='keyring'&&T[1]==='local'&&T[2]){p.kr=T[2];return out}break}
  case'ts':if(K==='mode'&&/^(tunnel|transport)$/.test(T[1]||'')){C.ts[F.ts].mode=T[1];return out}break;
  case'ipp':{const p=C.ipp[F.ipf];if(K==='set'&&T[1]==='transform-set'&&T[2]){p.ts=T[2];return out}if(K==='set'&&T[1]==='ikev2-profile'&&T[2]){p.prof=T[2];return out}if(K==='set'&&T[1]==='pfs'&&T[2]){p.pfs=neg?null:T[2];return out}if(neg&&K==='set'&&T[1]==='pfs'){p.pfs=null;return out}break}
  case'nacl':case'sacl':{const A=C.acls[F.acl];let tt=T,seq=null;if(/^\d+$/.test(tt[0]||'')){seq=+tt[0];tt=tt.slice(1)}
   if(F.mode==='sacl'){if(/^(permit|deny)$/.test(tt[0])){let a;if(tt[1]==='any')a={net:'0.0.0.0',len:0};else if(tt[1]==='host'&&isIP(tt[2]))a={net:tt[2],len:32};else if(isIP(tt[1])&&(!tt[2]||isIP(tt[2])))a={net:tt[1],len:tt[2]?w2len(tt[2]):32};if(!a)return[E('% Invalid input detected at \'^\' marker.')];const e={act:tt[0],pr:'ip',s:a,d:{net:'0.0.0.0',len:0},port:null,txt:tt.join(' ')};if(neg)A.e=A.e.filter(x=>x.txt!==e.txt);else A.e.push(e);return out}}
   else{const e=cAce(tt);if(e){e.txt=tt.join(' ');if(neg)A.e=A.e.filter(x=>x.txt!==e.txt);else A.e.push(e);return out}if(/^(permit|deny)$/.test(tt[0]))return[E('% Invalid input detected at \'^\' marker.'),U('Formato: permit tcp any host 192.168.50.20 eq 443')]}
   if(K==='remark')return out;break}}
 return[E('% Invalid input detected at \'^\' marker.')]}
function cGlobal(F,t,l,out){const C=F.c,neg=t[0]==='no',T=neg?t.slice(1):t,K=(T[0]||'').toLowerCase();if(F.mode==='exec'||F.mode==='priv')return false;
 const go=m=>{F.mode=m;return true};
 if(K==='hostname'&&T[1]&&!neg){F.host=T[1];return true}
 if(K==='interface'&&T[1]){const n=CIF(T.slice(1).join(''))||T[1];if(n.startsWith('Tunnel')){if(neg){delete C.tun[n];delete C.members[n];return true}C.tun[n]=C.tun[n]||{};F.cur=n;return go('if')}if(!F.ifs[n]){out.push(E('% Invalid input detected at \'^\' marker.'),U('Las interfaces del lab son '+Object.keys(F.ifs).join(', ')+'.'));return true}F.cur=n;return go('if')}
 if(K==='zone'&&T[1]==='security'&&T[2]){if(neg){delete C.zones[T[2]];return true}C.zones[T[2]]=1;F.z=T[2];return go('zone')}
 if(K==='zone-pair'&&T[1]==='security'&&T[2]){if(neg){delete C.zps[T[2]];return true}const s=T.indexOf('source'),d=T.indexOf('destination');if(s<0||d<0||!T[s+1]||!T[d+1]){out.push(E('% Incomplete command.'),U('zone-pair security NOMBRE source ZONA destination ZONA'));return true}const zs=T[s+1],zd=T[d+1];for(const z of[zs,zd])if(z!=='self'&&!C.zones[z]){out.push(E('% Zone '+z+' is not configured.'));return true}C.zps[T[2]]={src:zs,dst:zd,pm:(C.zps[T[2]]||{}).pm};F.zp=T[2];return go('zp')}
 if(K==='class-map'&&T[1]==='type'&&T[2]==='inspect'){let i=3,any=false;if(T[i]==='match-any'){any=true;i++}else if(T[i]==='match-all')i++;const n=T[i];if(!n){out.push(E('% Incomplete command.'));return true}if(neg){delete C.cmaps[n];return true}C.cmaps[n]=C.cmaps[n]||{any,m:[]};C.cmaps[n].any=any;F.cm=n;return go('cmap')}
 if(K==='policy-map'&&T[1]==='type'&&T[2]==='inspect'&&T[3]){if(neg){delete C.pmaps[T[3]];return true}C.pmaps[T[3]]=C.pmaps[T[3]]||[{cls:'class-default',act:'drop'}];F.pm=T[3];return go('pmap')}
 if(K==='ip'&&T[1]==='access-list'&&/^(standard|extended)$/.test(T[2]||'')&&T[3]){if(neg){delete C.acls[T[3]];return true}C.acls[T[3]]=C.acls[T[3]]||{type:T[2],e:[]};F.acl=T[3];return go(T[2]==='standard'?'sacl':'nacl')}
 if(K==='ip'&&T[1]==='nat'&&T[2]==='inside'&&T[3]==='source'){
  if(T[4]==='list'&&T[5]&&T[6]==='interface'){const n=CIF(T[7]);if(!n||!F.ifs[n]){out.push(E('% Invalid input detected at \'^\' marker.'));return true}const r={acl:T[5],dev:n,ov:T[8]==='overload'};if(neg){C.snat=C.snat.filter(x=>!(x.acl===r.acl&&x.dev===r.dev));return true}C.snat=C.snat.filter(x=>x.acl!==r.acl);C.snat.push(r);if(!r.ov)out.push(U('Sin overload, cada equipo ocuparía la IP completa: con una sola IP solo saldría uno a la vez. Usa overload (PAT).'));return true}
  if(T[4]==='static'&&/^(tcp|udp)$/.test(T[5]||'')&&isIP(T[6])&&/^\d+$/.test(T[7]||'')&&(isIP(T[8])||T[8]==='interface')){let g=T[8],gp=T[9],i=10;if(g==='interface'){const n=CIF(T[9]);if(!n){out.push(E('% Invalid input detected at \'^\' marker.'));return true}g=F.ifs[n].ip;gp=T[10];i=11}if(!/^\d+$/.test(gp||'')){out.push(E('% Incomplete command.'));return true}const r={pr:T[5],priv:T[6],mport:+T[7],pub:g,pport:+gp};if(neg){C.sstat=C.sstat.filter(x=>!(x.priv===r.priv&&x.pport===r.pport));return true}C.sstat=C.sstat.filter(x=>!(x.pub===r.pub&&x.pport===r.pport&&x.pr===r.pr));C.sstat.push(r);return true}
  out.push(E('% Invalid input detected at \'^\' marker.'));return true}
 if(K==='ip'&&T[1]==='route'&&isIP(T[2])&&m2len(T[3])!==null&&T[4]){const len=m2len(T[3]);let via=null,dev=null;if(isIP(T[4]))via=T[4];else{dev=CIF(T[4]);if(!dev){out.push(E('% Invalid input detected at \'^\' marker.'));return true}}if(neg){F.routes=F.routes.filter(r=>!(r.net===T[2]&&r.len===len&&(!r.pre||r.via===via)));return true}if(F.routes.some(r=>r.net===T[2]&&r.len===len&&r.via===via&&r.dev===dev))return true;F.routes.push({net:T[2],len,via,dev});return true}
 if(K==='crypto'&&T[1]==='ikev2'){const n=T[3];if(!n){out.push(E('% Incomplete command.'));return true}
  if(T[2]==='proposal'){if(neg){delete C.ike.prop[n];return true}C.ike.prop[n]=C.ike.prop[n]||{};F.pp=n;return go('prop')}
  if(T[2]==='policy'){if(neg){delete C.ike.pol[n];return true}C.ike.pol[n]=C.ike.pol[n]||{};F.ip=n;return go('ipol')}
  if(T[2]==='keyring'){if(neg){delete C.ike.kr[n];return true}C.ike.kr[n]=C.ike.kr[n]||{};F.kr=n;return go('kr')}
  if(T[2]==='profile'){if(neg){delete C.ike.prof[n];return true}C.ike.prof[n]=C.ike.prof[n]||{};F.pf=n;return go('prof')}}
 if(K==='crypto'&&T[1]==='ipsec'&&T[2]==='transform-set'&&T[3]){if(neg){delete C.ts[T[3]];return true}C.ts[T[3]]={x:T.slice(4).join(' '),mode:'tunnel'};F.ts=T[3];return go('ts')}
 if(K==='crypto'&&T[1]==='ipsec'&&T[2]==='profile'&&T[3]){if(neg){delete C.ipp[T[3]];return true}C.ipp[T[3]]=C.ipp[T[3]]||{};F.ipf=T[3];return go('ipp')}
 return false}

/* ======================= JUNIPER SRX ======================= */
function jEnsure(F){if(!F.cand)F.cand=clone({j:F.j,routes:F.routes})}
function jRun(F,raw){const l=raw.trim().replace(/\s+/g,' ');if(!l)return[];const t=tok(l),k=t[0];
 if(F.mode==='op'){if(/^conf(i(g(u(r(e)?)?)?)?)?$/.test(k)){F.mode='cfg';jEnsure(F);return['Entering configuration mode','']}if(/^sh(o|ow)?$/.test(k))return jShow(F,t.slice(1),false);if(k==='ping')return[U('Usa el botón "Probar tráfico" para simular los flujos.')];return[E('unknown command.')]}
 if(k==='run')return jRun({...F,mode:'op'},t.slice(1).join(' '));
 if(k==='exit'||k==='quit'){if(F.dirty)return[E('The configuration has been changed but not committed'),U('Haz commit para aplicar o rollback 0 para descartar. Luego exit.')];F.mode='op';F.cand=null;return['Exiting configuration mode']}
 if(k==='commit'){const o=jCommitCheck(F);if(o.length)return[...o,E('error: configuration check-out failed')];if(t[1]==='check')return['configuration check succeeds'];F.j=F.cand.j;F.routes=F.cand.routes;F.cand=clone({j:F.j,routes:F.routes});F.dirty=false;if(t[1]==='and-quit'){F.mode='op';F.cand=null;return['commit complete','Exiting configuration mode']}return['commit complete']}
 if(k==='rollback'){F.cand=clone({j:F.j,routes:F.routes});F.dirty=false;return['load complete']}
 if(/^sh(o|ow)?$/.test(k)){if(t[1]==='|'&&t[2]==='compare')return jCompare(F);return jShow(F,t.slice(1),true)}
 if(k==='set'||k==='delete'){jEnsure(F);const r=jSet(F.cand,t.slice(1),k==='delete',F);if(!r.err)F.dirty=true;return r.out||[]}
 return[E('syntax error.')]}
function jCommitCheck(F){const o=[],J=F.cand.j;
 for(const[n,g]of Object.entries(J.ike.gw)){if(g.pol&&!J.ike.pol[g.pol])o.push(E(`[edit security ike gateway ${n}] ike-policy ${g.pol} is not defined`))}
 for(const[n,v]of Object.entries(J.ips.vpn)){if(v.gw&&!J.ike.gw[v.gw])o.push(E(`[edit security ipsec vpn ${n}] ike gateway ${v.gw} is not defined`));if(v.bind&&!J.st0)o.push(E(`[edit security ipsec vpn ${n}] bind-interface ${v.bind}: interface st0.0 does not exist`))}
 for(const r of Object.values(J.dnat.rs))for(const[rn,ru]of Object.entries(r.rules||{}))if(ru.pool&&!J.dnat.pools[ru.pool])o.push(E(`[edit security nat destination rule-set] rule ${rn}: pool ${ru.pool} is not defined`));
 for(const p of J.pols)for(const a of[p.src,p.dst])if(a&&a!=='any'&&!J.ab[a])o.push(E(`[edit security policies from-zone ${p.from} to-zone ${p.to} policy ${p.name}] address ${a} is not defined in the address book`));
 return o}
function jSet(S,t,del,F){const J=S.j,s=t.join(' '),bad=()=>({err:1,out:[E('syntax error.')]}),ok={};let m;
 if((m=/^security zones security-zone (\S+) interfaces (\S+?)(?: host-inbound-traffic system-services (\S+))?$/.exec(s))){const z=J.zones[m[1]]=J.zones[m[1]]||{ifs:{},svc:{}};if(!F.ifs[m[2]]&&m[2]!=='st0.0')return{err:1,out:[E('syntax error.'),U('Usa '+Object.keys(F.ifs).join(', ')+' o st0.0.')]};if(del){if(m[3])delete(z.ifs[m[2]]||{})[m[3]];else delete z.ifs[m[2]];return ok}for(const[zn,zz]of Object.entries(J.zones))if(zn!==m[1])delete zz.ifs[m[2]];z.ifs[m[2]]=z.ifs[m[2]]||{};if(m[3])z.ifs[m[2]][m[3]]=1;return ok}
 if((m=/^security zones security-zone (\S+) host-inbound-traffic system-services (\S+)$/.exec(s))){const z=J.zones[m[1]]=J.zones[m[1]]||{ifs:{},svc:{}};if(del)delete z.svc[m[2]];else z.svc[m[2]]=1;return ok}
 if((m=/^security zones security-zone (\S+)$/.exec(s))&&del){delete J.zones[m[1]];return ok}
 if((m=/^security address-book global address (\S+) ([\d.]+\/\d+)$/.exec(s))){if(del)delete J.ab[m[1]];else{if(!cidr(m[2]))return bad();J.ab[m[1]]=m[2]}return ok}
 if((m=/^security policies from-zone (\S+) to-zone (\S+) policy (\S+)(?: (.*))?$/.exec(s))){const[ ,fz,tz,pn,rest]=m;let p=J.pols.find(x=>x.from===fz&&x.to===tz&&x.name===pn);
  if(del&&!rest){J.pols=J.pols.filter(x=>x!==p);return ok}
  if(!p){if(del)return ok;p={from:fz,to:tz,name:pn,src:null,dst:null,app:null,act:null};J.pols.push(p)}
  if(!rest)return ok;let r=rest;const mm=/^match (.*)$/.exec(r);if(mm){const w=mm[1].split(' ');for(let i=0;i<w.length;i+=2){const key=w[i],val=w[i+1];if(!val)return bad();if(key==='source-address')p.src=del?null:val;else if(key==='destination-address')p.dst=del?null:val;else if(key==='application'){if(val!=='any'&&!JAPP[val])return{err:1,out:[E('syntax error.'),U('Aplicaciones del lab: any, junos-https, junos-http, junos-ssh, junos-dns-udp, junos-ping.')]};p.app=del?null:val}else return bad()}return ok}
  const tm=/^then (permit|deny|reject)(?: .*)?$/.exec(r);if(tm){p.act=del?null:tm[1];return ok}if(/^then log/.test(r))return ok;return bad()}
 if((m=/^security policies from-zone (\S+) to-zone (\S+) policy (\S+) (before|after) policy (\S+)$/.exec(s)))return ok;
 if((m=/^security nat source rule-set (\S+) (from|to) zone (\S+)$/.exec(s))){const r=J.snat[m[1]]=J.snat[m[1]]||{rules:{}};if(del)delete r[m[2]];else r[m[2]]=m[3];return ok}
 if((m=/^security nat source rule-set (\S+) rule (\S+) match source-address ([\d.]+\/\d+)$/.exec(s))){const r=J.snat[m[1]]=J.snat[m[1]]||{rules:{}};const ru=r.rules[m[2]]=r.rules[m[2]]||{src:[]};if(!cidr(m[3]))return bad();if(del)ru.src=ru.src.filter(x=>x!==m[3]);else if(!ru.src.includes(m[3]))ru.src.push(m[3]);return ok}
 if((m=/^security nat source rule-set (\S+) rule (\S+) then source-nat (interface|off)$/.exec(s))){const r=J.snat[m[1]]=J.snat[m[1]]||{rules:{}};const ru=r.rules[m[2]]=r.rules[m[2]]||{src:[]};ru.then=del?null:m[3];return ok}
 if((m=/^security nat source rule-set (\S+)(?: rule (\S+))?$/.exec(s))&&del){if(m[2])delete(J.snat[m[1]]||{rules:{}}).rules[m[2]];else delete J.snat[m[1]];return ok}
 if((m=/^security nat destination pool (\S+) address ([\d.]+\/32)(?: port (\d+))?$/.exec(s))){if(del)delete J.dnat.pools[m[1]];else J.dnat.pools[m[1]]={ip:m[2].split('/')[0],port:m[3]?+m[3]:null};return ok}
 if((m=/^security nat destination rule-set (\S+) from zone (\S+)$/.exec(s))){const r=J.dnat.rs[m[1]]=J.dnat.rs[m[1]]||{rules:{}};r.from=del?null:m[2];return ok}
 if((m=/^security nat destination rule-set (\S+) rule (\S+) match destination-address ([\d.]+\/32)$/.exec(s))){const r=J.dnat.rs[m[1]]=J.dnat.rs[m[1]]||{rules:{}};const ru=r.rules[m[2]]=r.rules[m[2]]||{};ru.dst=del?null:m[3].split('/')[0];return ok}
 if((m=/^security nat destination rule-set (\S+) rule (\S+) match destination-port (\d+)$/.exec(s))){const r=J.dnat.rs[m[1]]=J.dnat.rs[m[1]]||{rules:{}};const ru=r.rules[m[2]]=r.rules[m[2]]||{};ru.port=del?null:+m[3];return ok}
 if((m=/^security nat destination rule-set (\S+) rule (\S+) then destination-nat pool (\S+)$/.exec(s))){const r=J.dnat.rs[m[1]]=J.dnat.rs[m[1]]||{rules:{}};const ru=r.rules[m[2]]=r.rules[m[2]]||{};ru.pool=del?null:m[3];return ok}
 if((m=/^security nat destination rule-set (\S+)(?: rule (\S+))?$/.exec(s))&&del){if(m[2])delete(J.dnat.rs[m[1]]||{rules:{}}).rules[m[2]];else delete J.dnat.rs[m[1]];return ok}
 if((m=/^security nat proxy-arp interface (\S+) address ([\d.]+\/32)$/.exec(s))){if(del)J.parp=J.parp.filter(x=>x!==m[2]);else J.parp.push(m[2]);return ok}
 if((m=/^security ike proposal (\S+) (.+)$/.exec(s))){const p=J.ike.prop[m[1]]=J.ike.prop[m[1]]||{};const w=m[2].split(' ');for(let i=0;i<w.length;i+=2){const key=w[i],val=w[i+1];if(!val)return bad();if(!['authentication-method','dh-group','authentication-algorithm','encryption-algorithm','lifetime-seconds'].includes(key))return bad();if(del)delete p[key];else p[key]=val}return ok}
 if((m=/^security ike policy (\S+) proposals (\S+)$/.exec(s))){const p=J.ike.pol[m[1]]=J.ike.pol[m[1]]||{};p.prop=del?null:m[2];return ok}
 if((m=/^security ike policy (\S+) pre-shared-key ascii-text (\S+)$/.exec(s))){const p=J.ike.pol[m[1]]=J.ike.pol[m[1]]||{};p.psk=del?null:m[2];return ok}
 if((m=/^security ike gateway (\S+) (.+)$/.exec(s))){const g=J.ike.gw[m[1]]=J.ike.gw[m[1]]||{};const w=m[2].split(' ');for(let i=0;i<w.length;i+=2){const key=w[i],val=w[i+1];if(!val)return bad();const map={'ike-policy':'pol',address:'addr','external-interface':'ext',version:'ver'};if(!map[key])return bad();if(del)delete g[map[key]];else g[map[key]]=val}return ok}
 if((m=/^security ipsec proposal (\S+) (.+)$/.exec(s))){const p=J.ips.prop[m[1]]=J.ips.prop[m[1]]||{};const w=m[2].split(' ');for(let i=0;i<w.length;i+=2){const key=w[i],val=w[i+1];if(!val)return bad();if(!['protocol','encryption-algorithm','authentication-algorithm','lifetime-seconds'].includes(key))return bad();if(del)delete p[key];else p[key]=val}return ok}
 if((m=/^security ipsec policy (\S+) proposals (\S+)(?: perfect-forward-secrecy keys (\S+))?$/.exec(s))){const p=J.ips.pol[m[1]]=J.ips.pol[m[1]]||{};if(del){p.prop=null;p.pfs=null}else{p.prop=m[2];if(m[3])p.pfs=m[3]}return ok}
 if((m=/^security ipsec policy (\S+) perfect-forward-secrecy keys (\S+)$/.exec(s))){const p=J.ips.pol[m[1]]=J.ips.pol[m[1]]||{};p.pfs=del?null:m[2];return ok}
 if((m=/^security ipsec vpn (\S+) bind-interface (\S+)$/.exec(s))){const v=J.ips.vpn[m[1]]=J.ips.vpn[m[1]]||{};v.bind=del?null:m[2];return ok}
 if((m=/^security ipsec vpn (\S+) ike gateway (\S+)(?: ipsec-policy (\S+))?$/.exec(s))){const v=J.ips.vpn[m[1]]=J.ips.vpn[m[1]]||{};if(del){v.gw=null;v.pol=null}else{v.gw=m[2];if(m[3])v.pol=m[3]}return ok}
 if((m=/^security ipsec vpn (\S+) ike ipsec-policy (\S+)$/.exec(s))){const v=J.ips.vpn[m[1]]=J.ips.vpn[m[1]]||{};v.pol=del?null:m[2];return ok}
 if((m=/^security ipsec vpn (\S+) establish-tunnels (immediately|on-traffic)$/.exec(s))){const v=J.ips.vpn[m[1]]=J.ips.vpn[m[1]]||{};v.est=del?null:m[2];return ok}
 if((m=/^security ipsec vpn (\S+)$/.exec(s))&&del){delete J.ips.vpn[m[1]];return ok}
 if(/^interfaces st0 unit 0 family inet( address [\d.]+\/\d+)?$/.test(s)){J.st0=!del;return ok}
 if((m=/^routing-options static route ([\d.]+\/\d+) next-hop (\S+)$/.exec(s))){const c=cidr(m[1]);if(!c)return bad();const via=isIP(m[2])?m[2]:null,dev=via?null:m[2];if(!via&&dev!=='st0.0')return bad();if(del){S.routes=S.routes.filter(r=>!(r.net===c.net&&r.len===c.len&&r.via===via&&r.dev===(dev||r.dev)))}else if(!S.routes.some(r=>r.net===c.net&&r.len===c.len&&r.via===via&&(via||r.dev===dev)))S.routes.push({net:c.net,len:c.len,via,dev:dev||(via===NET.isp?IFN.juniper.out:IFN.juniper.in)});return ok}
 if(/^interfaces ge-/.test(s))return{err:1,out:[U('Las IP de las interfaces ya vienen configuradas en este lab.')]};
 return bad()}
function jLines(J,routes){const o=[];
 for(const[r,ru]of Object.entries(routes||[]))void r;
 for(const r of routes)if(!r.pre)o.push(`set routing-options static route ${r.net}/${r.len} next-hop ${r.via||r.dev}`);
 for(const[z,Z]of Object.entries(J.zones)){for(const s of Object.keys(Z.svc))o.push(`set security zones security-zone ${z} host-inbound-traffic system-services ${s}`);for(const[i,sv]of Object.entries(Z.ifs)){o.push(`set security zones security-zone ${z} interfaces ${i}`);for(const s of Object.keys(sv))o.push(`set security zones security-zone ${z} interfaces ${i} host-inbound-traffic system-services ${s}`)}}
 for(const[n,a]of Object.entries(J.ab))o.push(`set security address-book global address ${n} ${a}`);
 for(const p of J.pols){if(p.src||p.dst||p.app)o.push(`set security policies from-zone ${p.from} to-zone ${p.to} policy ${p.name} match source-address ${p.src||'?'} destination-address ${p.dst||'?'} application ${p.app||'?'}`);if(p.act)o.push(`set security policies from-zone ${p.from} to-zone ${p.to} policy ${p.name} then ${p.act}`)}
 for(const[n,r]of Object.entries(J.snat)){if(r.from)o.push(`set security nat source rule-set ${n} from zone ${r.from}`);if(r.to)o.push(`set security nat source rule-set ${n} to zone ${r.to}`);for(const[rn,ru]of Object.entries(r.rules)){for(const s of ru.src)o.push(`set security nat source rule-set ${n} rule ${rn} match source-address ${s}`);if(ru.then)o.push(`set security nat source rule-set ${n} rule ${rn} then source-nat ${ru.then}`)}}
 for(const[n,p]of Object.entries(J.dnat.pools))o.push(`set security nat destination pool ${n} address ${p.ip}/32${p.port?' port '+p.port:''}`);
 for(const[n,r]of Object.entries(J.dnat.rs)){if(r.from)o.push(`set security nat destination rule-set ${n} from zone ${r.from}`);for(const[rn,ru]of Object.entries(r.rules)){if(ru.dst)o.push(`set security nat destination rule-set ${n} rule ${rn} match destination-address ${ru.dst}/32`);if(ru.port)o.push(`set security nat destination rule-set ${n} rule ${rn} match destination-port ${ru.port}`);if(ru.pool)o.push(`set security nat destination rule-set ${n} rule ${rn} then destination-nat pool ${ru.pool}`)}}
 for(const a of J.parp)o.push(`set security nat proxy-arp interface ge-0/0/0.0 address ${a}`);
 for(const[n,p]of Object.entries(J.ike.prop))o.push(`set security ike proposal ${n} `+Object.entries(p).map(([k,v])=>k+' '+v).join(' '));
 for(const[n,p]of Object.entries(J.ike.pol)){if(p.prop)o.push(`set security ike policy ${n} proposals ${p.prop}`);if(p.psk)o.push(`set security ike policy ${n} pre-shared-key ascii-text "$9$…"`)}
 for(const[n,g]of Object.entries(J.ike.gw)){const m={pol:'ike-policy',addr:'address',ext:'external-interface',ver:'version'};o.push(`set security ike gateway ${n} `+Object.entries(g).map(([k,v])=>m[k]+' '+v).join(' '))}
 for(const[n,p]of Object.entries(J.ips.prop))o.push(`set security ipsec proposal ${n} `+Object.entries(p).map(([k,v])=>k+' '+v).join(' '));
 for(const[n,p]of Object.entries(J.ips.pol)){if(p.prop)o.push(`set security ipsec policy ${n} proposals ${p.prop}`);if(p.pfs)o.push(`set security ipsec policy ${n} perfect-forward-secrecy keys ${p.pfs}`)}
 for(const[n,v]of Object.entries(J.ips.vpn)){if(v.bind)o.push(`set security ipsec vpn ${n} bind-interface ${v.bind}`);if(v.gw)o.push(`set security ipsec vpn ${n} ike gateway ${v.gw}`);if(v.pol)o.push(`set security ipsec vpn ${n} ike ipsec-policy ${v.pol}`);if(v.est)o.push(`set security ipsec vpn ${n} establish-tunnels ${v.est}`)}
 if(J.st0)o.push('set interfaces st0 unit 0 family inet');
 return o}
function jCompare(F){const a=new Set(jLines(F.j,F.routes)),b=jLines(F.cand.j,F.cand.routes),bs=new Set(b),o=[];for(const l of a)if(!bs.has(l))o.push({t:'- '+l,c:'err'});for(const l of b)if(!a.has(l))o.push({t:'+ '+l,c:'tut'});return o.length?o:['(sin cambios)']}

/* ======================= FORTIGATE ======================= */
const FTAB={'firewall policy':'policy','firewall vip':'vip','firewall address':'address','vpn ipsec phase1-interface':'phase1-interface','vpn ipsec phase2-interface':'phase2-interface','router static':'static'};
function fRun(F,raw){const l=raw.trim();if(!l)return[];const t=tok(l),k=t[0],f=F.f,c=F.ctx,top=c[c.length-1];
 if(k==='config'){const p=t.slice(1).join(' ');if(c.length){return[E('Command fail. Return code -61'),U('Termina primero con next/end.')]}if(!FTAB[p])return[E('command parse error before \''+t[1]+'\''),E('Command fail. Return code -61')];c.push({tab:p,label:FTAB[p]});return[]}
 if(k==='end'){if(top&&top.ent)fCommit(F,top);F.ctx=[];return[]}
 if(k==='next'){if(top&&top.ent){fCommit(F,top);c.pop()}return[]}
 if(k==='abort'){if(top&&top.ent)c.pop();return[]}
 if(k==='edit'){if(!top||top.ent)return[E('command parse error before \'edit\'')];const tab=top.tab;let id=t[1];if(id===undefined)return[E('Command fail. Return code -61')];
  if(tab==='firewall policy'||tab==='router static'){if(id==='0'){id=String(tab==='router static'?(f.rid=(f.rid||3)+1)-1:f.nextId++)}const ex=tab==='firewall policy'?f.pols.find(p=>p.id===id):(f.st||[]).find(r=>r.id===id);const ent=ex?clone(ex):(tab==='firewall policy'?{id,srcintf:[],dstintf:[],srcaddr:[],dstaddr:[],service:[],action:'deny',nat:false,status:'enable',schedule:''}:{id});c.push({tab,ent,label:id,isNew:!ex});return[]}
  const store=fStore(f,tab);const ex=store[id];c.push({tab,ent:ex?clone(ex):fNew(tab,id),label:id,isNew:!ex,name:id});return[]}
 if(k==='set'||k==='unset'){if(!top||!top.ent)return[E('command parse error before \''+k+'\''),E('Command fail. Return code -61')];return fSet(F,top,k==='unset',t[1],t.slice(2))}
 if(k==='delete'){if(!top||top.ent)return[E('command parse error')];const id=t[1];if(top.tab==='firewall policy')f.pols=f.pols.filter(p=>p.id!==id);else if(top.tab==='router static')f.st=(f.st||[]).filter(r=>r.id!==id);else delete fStore(f,top.tab)[id];return[]}
 if(k==='move'&&top&&!top.ent&&top.tab==='firewall policy'){const a=t[1],w=t[2],b=t[3];const ia=f.pols.findIndex(p=>p.id===a);if(ia<0||!/^(before|after)$/.test(w))return[E('Command fail. Return code -61')];const[x]=f.pols.splice(ia,1);let ib=f.pols.findIndex(p=>p.id===b);if(ib<0){f.pols.splice(ia,0,x);return[E('entry not found')]}if(w==='after')ib++;f.pols.splice(ib,0,x);return[]}
 if(k==='show'&&top){if(top.ent)return fShowEnt(top.tab,top.ent);return fShowTab(F,top.tab)}
 if((k==='show'||k==='get'||k==='diagnose'||k==='diag'||k==='execute')&&!c.length)return fShow(F,t);
 return[E('command parse error before \''+k+'\''),E('Command fail. Return code -1')]}
function fStore(f,tab){return tab==='firewall vip'?f.vip:tab==='firewall address'?f.addr2||(f.addr2={}):tab==='vpn ipsec phase1-interface'?f.p1:f.p2}
function fNew(tab,id){if(tab==='vpn ipsec phase1-interface')return{name:id,ikever:'1',proposal:'aes128-sha256 aes256-sha256 aes128gcm-prfsha384 aes256gcm-prfsha384 chacha20poly1305-prfsha256',dhgrp:'14 5',peertype:'any',netdev:'disable'};if(tab==='vpn ipsec phase2-interface')return{name:id,proposal:'aes128-sha1 aes256-sha1 aes128-sha256 aes256-sha256 aes128gcm aes256gcm chacha20poly1305',pfs:'enable',dhgrp:'14 5'};if(tab==='firewall vip')return{name:id,portforward:'disable',protocol:'tcp'};return{name:id}}
function fCommit(F,top){const f=F.f,e=top.ent;if(top.tab==='firewall policy'){const i=f.pols.findIndex(p=>p.id===e.id);if(i>=0)f.pols[i]=e;else f.pols.push(e)}else if(top.tab==='router static'){f.st=f.st||[];const i=f.st.findIndex(r=>r.id===e.id);if(i>=0)f.st[i]=e;else f.st.push(e)}else fStore(f,top.tab)[e.name]=e}
function fSet(F,top,un,key,vals){const e=top.ent,tab=top.tab,f=F.f,o=[];const v1=vals[0],bad=()=>[E('command parse error before \''+(key||'')+'\''),E('Command fail. Return code -61')];if(!key)return bad();
 const IFS=['port1','port2','port3',...Object.keys(f.p1)];
 if(tab==='firewall policy'){
  if(['srcintf','dstintf'].includes(key)){if(un){e[key]=[];return o}for(const x of vals)if(!IFS.includes(x))return[E('entry not found in datasource'),E('value parse error before \''+x+'\''),E('Command fail. Return code -3')];e[key]=vals.slice();return o}
  if(['srcaddr','dstaddr'].includes(key)){if(un){e[key]=[];return o}for(const x of vals)if(!(x==='all'||f.vip[x]||(f.addr2||{})[x]))return[E('entry not found in datasource'),E('value parse error before \''+x+'\''),E('Command fail. Return code -3')];e[key]=vals.slice();return o}
  if(key==='service'){if(un){e.service=[];return o}for(const x of vals)if(!(x in SVC))return[E('entry not found in datasource'),E('value parse error before \''+x+'\''),U('Servicios del lab: ALL, HTTPS, HTTP, SSH, DNS, PING, RDP.')];e.service=vals.slice();return o}
  if(key==='action'){if(!/^(accept|deny)$/.test(v1||''))return bad();e.action=un?'deny':v1;return o}
  if(key==='nat'){if(!/^(enable|disable)$/.test(v1||'')&&!un)return bad();e.nat=un?false:v1==='enable';return o}
  if(key==='status'){e.status=un?'enable':v1;return o}if(key==='schedule'){e.schedule=un?'':v1;return o}if(key==='name'){e.name=un?'':v1;return o}if(key==='logtraffic'||key==='comments')return o;return bad()}
 if(tab==='router static'){if(key==='dst'){const c=isIP(v1)&&m2len(vals[1])!==null?{net:v1,len:m2len(vals[1])}:cidr(v1);if(!c)return bad();e.net=c.net;e.len=c.len;return o}if(key==='device'){if(!IFS.includes(v1))return[E('entry not found in datasource'),E('Command fail. Return code -3')];e.dev=v1;return o}if(key==='gateway'){if(!isIP(v1))return bad();e.gw=v1;return o}return bad()}
 if(tab==='firewall vip'){const map={extip:'extip',mappedip:'mappedip',extintf:'extintf',portforward:'portforward',extport:'extport',mappedport:'mappedport',protocol:'protocol'};if(!map[key])return bad();if(un){delete e[key];return o}if(key==='extip'&&!isIP(v1))return bad();if(key==='mappedip'&&!isIP(v1))return bad();e[key]=v1;return o}
 if(tab==='firewall address'){if(key==='subnet'){const c=isIP(v1)&&m2len(vals[1])!==null?{net:v1,len:m2len(vals[1])}:cidr(v1);if(!c)return bad();e.subnet=c.net+'/'+c.len;return o}return bad()}
 if(tab==='vpn ipsec phase1-interface'){const map={interface:'iface','ike-version':'ikever',peertype:'peertype','net-device':'netdev',proposal:'proposal',dhgrp:'dhgrp','remote-gw':'rgw',psksecret:'psk','dpd':'dpd','mode':'mode'};if(!map[key])return bad();if(un){delete e[map[key]];return o}if(key==='remote-gw'&&!isIP(v1))return bad();if(key==='interface'&&!['port1','port2','port3'].includes(v1))return[E('entry not found in datasource'),E('Command fail. Return code -3')];e[map[key]]=vals.join(' ');return o}
 if(tab==='vpn ipsec phase2-interface'){const map={phase1name:'p1',proposal:'proposal',dhgrp:'dhgrp',pfs:'pfs','src-subnet':'src','dst-subnet':'dst','auto-negotiate':'auto'};if(!map[key])return bad();if(un){delete e[map[key]];return o}if(key==='phase1name'&&!f.p1[v1])return[E('entry not found in datasource'),E('Command fail. Return code -3')];e[map[key]]=vals.join(' ');return o}
 return bad()}
function fShowEnt(tab,e){return['    edit '+(e.id?e.id:'"'+e.name+'"'),...Object.entries(e).filter(([k])=>!['id','name'].includes(k)).map(([k,v])=>`        set ${k} ${Array.isArray(v)?v.map(x=>'"'+x+'"').join(' '):k==='psk'?'ENC …':v}`),'    next']}
function fShowTab(F,tab){const f=F.f;const L=tab==='firewall policy'?f.pols:tab==='router static'?(f.st||[]):Object.values(fStore(f,tab));return['config '+tab,...L.flatMap(e=>fShowEnt(tab,e)),'end']}

/* ======================= motor de tráfico ======================= */
function routeFor(F,ip){let best=null;const all=[...F.routes];
 if(F.v==='fortinet')for(const r of F.f.st||[])if(r.net)all.push({net:r.net,len:r.len,dev:r.dev,via:r.gw});
 for(const[n,i]of Object.entries(F.ifs))all.push({net:i.ip,len:i.len,dev:n,conn:1});
 if(F.v==='cisco')for(const[n,tu]of Object.entries(F.c.tun))if(tu.ip)all.push({net:tu.ip,len:tu.len,dev:n,conn:1});
 for(const r of all){if(!inNet(ip,r.net,r.len))continue;let dev=r.dev;if(!dev&&r.via){const c=Object.entries(F.ifs).find(([n,i])=>inNet(r.via,i.ip,i.len));dev=c?c[0]:null}if(!dev)continue;if(!best||r.len>best.len||(r.len===best.len&&r.conn))best={...r,dev}}return best}
function ingress(F,src){const I=IFN[F.v];if(inNet(src,'192.168.210.0',24))return{dev:tunDev(F),from:'suc'};if(inNet(src,'192.168.50.0',24))return{dev:I.dmz};if(inNet(src,'192.168.0.0',16))return{dev:I.in};return{dev:I.out}}
function tunDev(F){if(F.v==='cisco'){const n=Object.keys(F.c.tun)[0];return n||'Tunnel1'}if(F.v==='juniper')return'st0.0';return Object.keys(F.f.p1)[0]||'SUC'}
function zoneOf(F,dev){if(F.v==='cisco')return F.c.members[dev]||null;if(F.v==='juniper'){for(const[z,Z]of Object.entries(F.j.zones))if(Z.ifs[dev])return z;return null}return dev}
const appMatch=(app,pr,port)=>{if(app==='any')return true;const a=JAPP[app];return!!a&&a[0]===pr&&(a[0]==='icmp'||a[1]===port)};
/* decide la política. Devuelve {ok, state, why, nat(forti), vip(forti)} */
function policy(F,ctx){const{fromDev,toDev,src,dst,pr,port}=ctx;
 if(F.v==='cisco'){const C=F.c,zf=C.members[fromDev]||null,zt=C.members[toDev]||null;
  if(!zf&&!zt)return{ok:true,state:false,why:'ninguna de las dos interfaces está en una zona: el router no filtra',nofw:1};
  if(!zf||!zt)return{ok:false,why:`${!zf?fromDev:toDev} no está en ninguna zona y la otra sí: IOS descarta el tráfico entre una interfaz con zona y otra sin zona`};
  if(zf===zt)return{ok:true,state:false,why:'misma zona: pasa sin revisar'};
  const zp=Object.entries(C.zps).find(([n,z])=>z.src===zf&&z.dst===zt);if(!zp)return{ok:false,why:`no hay zone-pair de ${zf} a ${zt}: se descarta`};
  if(!zp[1].pm)return{ok:false,why:`el zone-pair ${zp[0]} no tiene service-policy`};
  for(const c of C.pmaps[zp[1].pm]||[]){if(c.cls==='class-default'){return{ok:c.act==='pass'||c.act==='inspect',state:c.act==='inspect',why:`cae en class-default (${c.act||'drop'}) de ${zp[1].pm}`,cls:c.cls,zp:zp[0]}}
   const cm=C.cmaps[c.cls];if(!cm)continue;const tests=cm.m.map(x=>{if(x.startsWith('p:')){const p=x.slice(2);return p===pr||(p==='https'&&pr==='tcp'&&port===443)||(p==='http'&&pr==='tcp'&&port===80)||(p==='ssh'&&pr==='tcp'&&port===22)||(p==='dns'&&pr==='udp'&&port===53)}const A=C.acls[x.slice(2)];if(!A)return false;for(const e of A.e){if((e.pr==='ip'||e.pr===pr)&&inNet(src,e.s.net,e.s.len)&&inNet(dst,e.d.net,e.d.len)&&(e.port==null||e.port===port))return e.act==='permit'}return false});
   const hit=cm.any?tests.some(Boolean):(tests.length>0&&tests.every(Boolean));if(hit){if(!c.act)return{ok:false,why:`la clase ${c.cls} no tiene acción (inspect, pass o drop)`};return{ok:c.act!=='drop',state:c.act==='inspect',why:`clase ${c.cls} → ${c.act} (${zp[1].pm})`,cls:c.cls,zp:zp[0]}}}
  return{ok:false,why:`ninguna clase coincide en ${zp[1].pm}: class-default descarta`}}
 if(F.v==='juniper'){const J=F.j,zf=zoneOf(F,fromDev),zt=zoneOf(F,toDev);
  if(!zf)return{ok:false,why:`${fromDev} no está en ninguna zona: el SRX descarta todo lo que entra por ahí`};if(!zt)return{ok:false,why:`${toDev} no está en ninguna zona: el SRX no saca tráfico por ahí`};
  for(const p of J.pols.filter(x=>x.from===zf&&x.to===zt)){if(!p.src||!p.dst||!p.app||!p.act)continue;const a=x=>x==='any'?'any':cidr(J.ab[x]);if(inC(src,a(p.src))&&inC(dst,a(p.dst))&&appMatch(p.app,pr,port))return{ok:p.act==='permit',state:true,why:`política ${p.name} (${zf} → ${zt}) → ${p.act}`,pol:p.name}}
  return{ok:false,why:`ninguna política de ${zf} a ${zt} coincide: deny por defecto${J.pols.some(x=>x.from===zf&&x.to===zt&&x.dst&&J.ab[x.dst]&&ctx.pub&&inNet(ctx.pub,cidr(J.ab[x.dst]).net,cidr(J.ab[x.dst]).len))?' (ojo: la política usa la IP pública; en el SRX va la privada, ya traducida)':''}`}}
 const f=F.f;for(const p of f.pols){if(p.status==='disable')continue;if(!p.srcintf.includes(fromDev)||!p.dstintf.includes(toDev))continue;
  const addrOk=(L,ip,isDst)=>L.some(n=>n==='all'?!(isDst&&ctx.viaVip):f.vip[n]?(isDst&&ctx.viaVip===n):(f.addr2||{})[n]&&inC(ip,cidr(f.addr2[n].subnet)));
  if(!p.srcaddr.length||!p.dstaddr.length||!p.service.length||!p.schedule)continue;
  if(!addrOk(p.srcaddr,src,false)||!addrOk(p.dstaddr,dst,true))continue;
  if(!p.service.some(s=>{const S=SVC[s];return S===null||(S&&S[0]===pr&&(pr==='icmp'||S[1]===port))}))continue;
  return{ok:p.action==='accept',state:true,nat:!!p.nat,why:`política ${p.id}${p.name?' "'+p.name+'"':''} (${fromDev} → ${toDev}) → ${p.action}`,pol:p.id}}
 return{ok:false,why:`ninguna política de ${fromDev} a ${toDev} coincide: deny implícito (política 0)`}}
function dnatOf(F,dst,pr,port,fromDev){if(F.v==='cisco'){if(F.c.natif[fromDev]!=='outside')return null;const r=F.c.sstat.find(x=>x.pub===dst&&x.pport===port&&x.pr===pr);if(!r)return null;if(F.c.natif[routeFor(F,r.priv)?.dev]!=='inside')return{bad:'la interfaz hacia el servidor no tiene ip nat inside: la traducción estática no se aplica'};return{ip:r.priv,port:r.mport}}
 if(F.v==='juniper'){const J=F.j,zf=zoneOf(F,fromDev);for(const r of Object.values(J.dnat.rs)){if(r.from!==zf)continue;for(const ru of Object.values(r.rules)){if(ru.dst===dst&&(!ru.port||ru.port===port)&&ru.pool&&J.dnat.pools[ru.pool]){const p=J.dnat.pools[ru.pool];return{ip:p.ip,port:p.port||port}}}}return null}
 for(const[n,v]of Object.entries(F.f.vip))if(v.extip===dst&&(!v.extintf||v.extintf===fromDev||v.extintf==='any')&&v.mappedip){if(v.portforward==='enable'){if(+v.extport===port&&(v.protocol||'tcp')===pr)return{ip:v.mappedip,port:+(v.mappedport||v.extport),vip:n}}else return{ip:v.mappedip,port,vip:n}}return null}
function snatOf(F,ctx,pol){const{fromDev,toDev,src}=ctx;if(F.v==='cisco'){const C=F.c;if(C.natif[fromDev]!=='inside'||C.natif[toDev]!=='outside')return null;for(const r of C.snat){if(r.dev!==toDev)continue;const A=C.acls[r.acl];if(!A)continue;for(const e of A.e)if(inNet(src,e.s.net,e.s.len)&&(e.pr==='ip')){if(e.act==='permit')return{ip:F.ifs[r.dev].ip,ov:r.ov};break}}return null}
 if(F.v==='juniper'){const J=F.j,zf=zoneOf(F,fromDev),zt=zoneOf(F,toDev);for(const r of Object.values(J.snat)){if(r.from!==zf||r.to!==zt)continue;for(const ru of Object.values(r.rules))if(ru.src.some(s=>inC(src,cidr(s)))){if(ru.then==='interface')return{ip:F.ifs[toDev]?F.ifs[toDev].ip:'?',ov:true};return null}}return null}
 if(pol&&pol.nat)return{ip:F.ifs[toDev]?F.ifs[toDev].ip:(F.v==='fortinet'&&toDev===tunDev(F)?'0.0.0.0':'?'),ov:true};return null}

/* ---------- VPN ---------- */
const PEER={ver:'2',enc:'aes-256',hash:'sha256',dh:'14',psk:NET.psk,addr:NET.peer,lan:NET.sucLan,p2enc:'aes-256',p2hash:'sha256',pfs:'14'};
function vpn(F){const r={p1:false,p2:false,why:[],dev:null,cfg:false};
 if(F.v==='cisco'){const C=F.c,tn=Object.entries(C.tun).find(([n,t])=>t.mode==='ipsec'||t.prot||t.dst);if(!tn){r.why.push('no hay interfaz de túnel');return r}r.cfg=true;const[n,t]=tn;r.dev=n;
  if(t.mode!=='ipsec')r.why.push(`${n}: falta tunnel mode ipsec ipv4 (sin eso es un túnel GRE)`);if(t.src!==IFN.cisco.out)r.why.push(`${n}: tunnel source debe ser la interfaz de Internet (${IFN.cisco.out})`);if(t.dst!==NET.peer)r.why.push(`${n}: tunnel destination ${t.dst||'(vacío)'} no es la IP pública de la sucursal (${NET.peer})`);if(t.down)r.why.push(`${n} está en shutdown`);
  const ipp=C.ipp[t.prot];if(!t.prot)r.why.push(`${n}: falta tunnel protection ipsec profile`);else if(!ipp)r.why.push(`el ipsec profile ${t.prot} no existe`);
  const prof=ipp&&C.ike.prof[ipp.prof];if(ipp&&!ipp.prof)r.why.push(`el ipsec profile ${t.prot} no tiene set ikev2-profile`);else if(ipp&&!prof)r.why.push(`el ikev2 profile ${ipp.prof} no existe`);
  const p1=[];if(prof){if(prof.remote!==NET.peer)p1.push(`el ikev2 profile no hace match con ${NET.peer} (match identity remote address)`);if(!prof.authremote||!prof.authlocal)p1.push('faltan authentication remote/local pre-share en el ikev2 profile');const kr=C.ike.kr[prof.kr];if(!kr)p1.push('el ikev2 profile no tiene keyring local (o no existe)');else{const pe=Object.values(kr).find(x=>x.addr===NET.peer);if(!pe)p1.push(`el keyring ${prof.kr} no tiene un peer con address ${NET.peer}`);else if(pe.psk!==NET.psk)p1.push('la pre-shared-key no es la misma que la de la sucursal (AUTHENTICATION_FAILED)')}}
  const pols=Object.values(C.ike.pol).map(p=>C.ike.prop[p.prop]).filter(Boolean);if(!pols.length)p1.push('no hay crypto ikev2 policy con una proposal');else if(!pols.some(p=>/aes-cbc-256/.test(p.enc||'')&&/sha256/.test(p.integ||'')&&/\b14\b/.test(p.group||'')))p1.push('ninguna ikev2 proposal coincide con la sucursal (aes-cbc-256, sha256, group 14): NO_PROPOSAL_CHOSEN');
  if(!F.ifs[IFN.cisco.out].ip)p1.push('la interfaz de Internet no tiene IP');
  r.p1=!r.why.length&&!p1.length&&!!prof;r.why.push(...p1);if(!r.p1)return r;
  const ts=C.ts[ipp.ts];if(!ts)r.why.push(`el ipsec profile no tiene transform-set (o no existe ${ipp.ts||''})`);else if(!/esp-aes 256/.test(ts.x)||!/esp-sha256-hmac/.test(ts.x))r.why.push('el transform-set no coincide con la sucursal (esp-aes 256 esp-sha256-hmac)');
  if(ipp.pfs!=='group14')r.why.push(`PFS distinto: la sucursal usa group14 y aquí ${ipp.pfs?ipp.pfs:'no hay set pfs'}`);r.p2=r.p1&&r.why.length===0;return r}
 if(F.v==='juniper'){const J=F.j,v=Object.entries(J.ips.vpn)[0];if(!v){r.why.push('no hay security ipsec vpn');return r}r.cfg=true;const[n,V]=v;r.dev='st0.0';
  const g=J.ike.gw[V.gw];if(!V.gw||!g){r.why.push(`la vpn ${n} no apunta a un ike gateway que exista`);return r}
  if(g.addr!==NET.peer)r.why.push(`el gateway ${V.gw} apunta a ${g.addr||'(sin address)'}, no a ${NET.peer}`);if(g.ext!==IFN.juniper.out)r.why.push(`external-interface debe ser ${IFN.juniper.out}`);if(g.ver!=='v2-only')r.why.push('la sucursal usa IKEv2: falta version v2-only');
  const zu=zoneOf(F,IFN.juniper.out),Z=J.zones[zu];if(!zu)r.why.push(`${IFN.juniper.out} no está en ninguna zona`);else if(!(Z.svc.ike||Z.svc.all||(Z.ifs[IFN.juniper.out]||{}).ike||(Z.ifs[IFN.juniper.out]||{}).all))r.why.push(`la zona ${zu} no permite IKE hacia el firewall: falta host-inbound-traffic system-services ike (el SRX descarta UDP 500)`);
  const ip=J.ike.pol[g.pol];if(!ip)r.why.push('el gateway no tiene ike-policy válida');else{if(ip.psk!==NET.psk)r.why.push('la pre-shared-key no coincide con la de la sucursal');const pr=J.ike.prop[ip.prop];if(!pr)r.why.push('la ike policy no tiene una proposal que exista');else if(pr['encryption-algorithm']!=='aes-256-cbc'||pr['authentication-algorithm']!=='sha-256'||pr['dh-group']!=='group14'||pr['authentication-method']!=='pre-shared-keys')r.why.push('la ike proposal no coincide (pre-shared-keys, group14, sha-256, aes-256-cbc)')}
  r.p1=!r.why.length;if(!r.p1)return r;
  if(!J.st0)r.why.push('falta la interfaz st0 unit 0 family inet');if(V.bind!=='st0.0')r.why.push('la vpn necesita bind-interface st0.0');const pp=J.ips.pol[V.pol];if(!pp)r.why.push('la vpn no tiene ipsec-policy válida');else{const pr=J.ips.prop[pp.prop];if(!pr)r.why.push('la ipsec policy no tiene una proposal que exista');else if(pr.protocol!=='esp'||pr['encryption-algorithm']!=='aes-256-cbc'||pr['authentication-algorithm']!=='hmac-sha-256-128')r.why.push('la ipsec proposal no coincide (esp, aes-256-cbc, hmac-sha-256-128)');if(pp.pfs!=='group14')r.why.push(`PFS distinto: la sucursal usa group14 y aquí ${pp.pfs||'no hay perfect-forward-secrecy'}`)}
  r.p2=!r.why.length;return r}
 const f=F.f,p1e=Object.values(f.p1)[0];if(!p1e){r.why.push('no hay phase1-interface');return r}r.cfg=true;r.dev=p1e.name;
 if(p1e.iface!=='port1')r.why.push('la phase1-interface debe salir por port1 (Internet)');if(p1e.rgw!==NET.peer)r.why.push(`remote-gw ${p1e.rgw||'(vacío)'} no es ${NET.peer}`);if(p1e.ikever!=='2')r.why.push('la sucursal usa IKEv2: falta set ike-version 2 (por defecto es 1)');if(p1e.psk!==NET.psk)r.why.push('la psksecret no coincide con la de la sucursal');if(!/\baes256-sha256\b/.test(p1e.proposal||''))r.why.push('la proposal de fase 1 no incluye aes256-sha256');if(!/\b14\b/.test(p1e.dhgrp||''))r.why.push('el dhgrp de fase 1 no incluye el 14');
 r.p1=!r.why.length;if(!r.p1)return r;const p2e=Object.values(f.p2).find(x=>x.p1===p1e.name);if(!p2e){r.why.push('no hay phase2-interface ligada a '+p1e.name);return r}
 if(!/\baes256-sha256\b/.test(p2e.proposal||''))r.why.push('la proposal de fase 2 no incluye aes256-sha256');if(p2e.pfs==='disable')r.why.push('PFS deshabilitado: la sucursal usa grupo 14');else if(!/\b14\b/.test(p2e.dhgrp||''))r.why.push('el dhgrp de fase 2 no incluye el 14 (PFS)');
 if(p2e.src&&!/^0\.0\.0\.0 0\.0\.0\.0$/.test(p2e.src)&&!/^192\.168\./.test(p2e.src))r.why.push('src-subnet no corresponde a la LAN de la matriz');if(p2e.dst&&!/^(0\.0\.0\.0 0\.0\.0\.0|192\.168\.210\.0 255\.255\.255\.0|192\.168\.210\.0\/24)$/.test(p2e.dst))r.why.push('dst-subnet no coincide con la LAN de la sucursal (192.168.210.0/24)');
 r.p2=!r.why.length;return r}

/* un flujo de punta a punta */
function flow(F,src,dst,pr,port){const steps=[],V=vpn(F);let ing=ingress(F,src);
 if(ing.from==='suc'){if(!V.p2)return{ok:false,steps:['el túnel con la sucursal no está arriba: '+(V.why[0]||'sin VPN')]};ing={dev:V.dev}}
 let d=dst,p=port,dn=dnatOf(F,dst,pr,port,ing.dev);if(dn&&dn.bad)return{ok:false,steps:[dn.bad]};
 if(dn){d=dn.ip;p=dn.port;steps.push(`NAT de destino: ${dst}:${port} → ${d}:${p}`)}
 else if(ing.dev===IFN[F.v].out&&dst===NET.pub)return{ok:false,steps:[`${dst}:${port} es la IP del firewall y no hay NAT de destino para ese puerto: el firewall lo descarta`]};
 const rt=routeFor(F,d);if(!rt)return{ok:false,steps:[...steps,`no hay ruta hacia ${d}`]};let out=rt.dev;
 const tdev=tunDev(F);if(F.v==='juniper'&&out==='st0.0'&&!F.j.st0)return{ok:false,steps:[...steps,'la ruta apunta a st0.0 pero esa interfaz no existe']};
 if(out===tdev||(F.v==='cisco'&&out.startsWith('Tunnel'))){if(!V.p2)return{ok:false,steps:[...steps,`la ruta a ${d} va por el túnel, pero el túnel no está arriba: ${V.why[0]||'revisa la VPN'}`]}}
 steps.push(`ruta: ${d} sale por ${out}`);
 if(inNet(d,'192.168.210.0',24)&&!(out===tdev||String(out).startsWith('Tunnel')))return{ok:false,steps:[...steps,`la ruta hacia la sucursal (192.168.210.0/24) no va por el túnel: el paquete se va por ${out}`]};
 const pol=policy(F,{fromDev:ing.dev,toDev:out,src,dst:d,pr,port:p,pub:dn?dst:null,viaVip:dn&&dn.vip});
 if(F.v==='fortinet'&&dn&&dn.vip&&(!pol.ok||!pol.pol)){return{ok:false,steps:[...steps,pol.why+'. En FortiGate la VIP solo traduce si una política la usa como destino (set dstaddr "'+dn.vip+'")']}}
 steps.push(pol.why);if(!pol.ok)return{ok:false,steps};
 const sn=snatOf(F,{fromDev:ing.dev,toDev:out,src},pol);let s2=src;
 if(sn){s2=sn.ip;steps.push(`NAT de origen: ${src} → ${s2}`)}
 if(out===IFN[F.v].out&&/^192\.168\./.test(s2))return{ok:false,steps:[...steps,`sale a Internet con la IP privada ${s2}: el proveedor la descarta (falta NAT de origen)`]};
 if((out===tdev||String(out).startsWith('Tunnel'))&&s2!==src)return{ok:false,steps:[...steps,`el tráfico a la sucursal se traduce a ${s2}: la sucursal no conoce esa IP y la respuesta nunca regresa (sin NAT hacia el túnel)`]};
 let back=true,bwhy='';
 if(!pol.state&&!pol.nofw){const rp=policy(F,{fromDev:out,toDev:ing.dev,src:d,dst:src,pr,port:0});if(!rp.ok){back=false;bwhy=`la acción no guarda la sesión (pass) y la respuesta de ${out} a ${ing.dev} se descarta: ${rp.why}`}}
 if(!back)return{ok:false,steps:[...steps,bwhy]};
 steps.push(pol.state?'la respuesta regresa por la sesión (firewall con estado)':'la respuesta regresa');return{ok:true,steps,snat:s2,dnat:dn?d:null}}

/* ---------- labs ---------- */
const T_={
 out:{t:'Una PC de VENTAS (192.168.10.57) abre https://8.8.8.8',f:F=>flow(F,NET.pc,NET.inet,'tcp',443),exp:true,chk:r=>r.ok&&r.snat===NET.pub},
 guest:{t:'Un invitado (192.168.30.40) consulta DNS a 8.8.8.8',f:F=>flow(F,NET.guest,NET.inet,'udp',53),exp:true,chk:r=>r.ok&&r.snat===NET.pub},
 inbot:{t:'Desde Internet (198.51.100.77) intentan RDP a 192.168.10.57',f:F=>flow(F,NET.bot,NET.pc,'tcp',3389),exp:false},
 web:{t:'Desde Internet, https://203.0.113.10 llega al portal 192.168.50.20',f:F=>flow(F,NET.bot,NET.pub,'tcp',443),exp:true,chk:r=>r.ok&&r.dnat===NET.srv},
 ssh:{t:'Desde Internet, SSH a 203.0.113.10 no entra',f:F=>flow(F,NET.bot,NET.pub,'tcp',22),exp:false},
 dmzlan:{t:'El portal (192.168.50.20) intenta abrir RDP a una PC de la LAN',f:F=>flow(F,NET.srv,NET.pc,'tcp',3389),exp:false},
 vpnout:{t:'192.168.10.57 → 192.168.210.20 (sucursal) por la VPN, sin NAT',f:F=>flow(F,NET.pc,NET.sucPc,'tcp',443),exp:true,chk:r=>r.ok&&r.snat===NET.pc},
 vpnin:{t:'La sucursal (192.168.210.20) inicia hacia 192.168.10.57',f:F=>flow(F,NET.sucPc,NET.pc,'tcp',445),exp:true,chk:r=>r.ok&&r.snat===NET.sucPc}};
function testRes(F,k){const T=T_[k],r=T.f(F),pass=T.exp?(T.chk?T.chk(r):r.ok):!r.ok;return{k,t:T.t,exp:T.exp,r,pass}}

const LAB={
 a:{id:'fw11a',tid:'TK-11001',t:'Salida a Internet: zonas, política y NAT',pre:[],tests:['out','guest','inbot'],
  story:'El firewall nuevo ya tiene IP en sus tres interfaces y las rutas al CORE y al proveedor. Todavía no deja pasar nada. Configura que la LAN (192.168.0.0/16) salga a Internet con la IP pública <b>203.0.113.10</b> (PAT), que las respuestas regresen y que desde Internet nadie entre.',
  goals:v=>[{t:'Las interfaces de la LAN y de Internet están en sus zonas',ok:F=>v==='fortinet'?true:!!(zoneOf(F,IFN[v].in)&&zoneOf(F,IFN[v].out)&&zoneOf(F,IFN[v].in)!==zoneOf(F,IFN[v].out))},{t:'VENTAS sale a Internet con 203.0.113.10',test:'out'},{t:'INVITADOS también sale (toda 192.168.0.0/16)',test:'guest'},{t:'Desde Internet nadie entra a la LAN',test:'inbot'}],
  hints:{cisco:['Crea las zonas INSIDE y OUTSIDE, una class-map type inspect con tcp, udp e icmp, una policy-map con inspect y el zone-pair de INSIDE a OUTSIDE. Mete cada interfaz a su zona con zone-member security.','NAT: ip nat inside en Gi0/0/1, ip nat outside en Gi0/0/0, una ACL estándar que permita 192.168.0.0 0.0.255.255 y ip nat inside source list … interface GigabitEthernet0/0/0 overload.','Usa inspect, no pass: pass deja salir pero no guarda la sesión y la respuesta se descarta.'],juniper:['Mete ge-0/0/1.0 a la zona trust y ge-0/0/0.0 a untrust. Una interfaz sin zona descarta todo.','Política from-zone trust to-zone untrust con match any/any/any y then permit.','NAT: rule-set from zone trust to zone untrust, match source-address 192.168.0.0/16, then source-nat interface. Y commit.'],fortinet:['Una política de port2 (LAN) a port1 (Internet) con srcaddr/dstaddr "all", service "ALL", schedule "always" y action accept.','En la misma política: set nat enable. Usa la IP de port1.','Termina cada objeto con next y la tabla con end. Revisa con show firewall policy.']}},
 b:{id:'fw11b',tid:'TK-11002',t:'Publica el portal: NAT de destino y DMZ',pre:['a'],tests:['web','ssh','dmzlan','out'],
  story:'La salida a Internet ya funciona. Ventas necesita que los clientes entren al portal de pedidos <b>192.168.50.20</b> (HTTPS, 443) por la IP pública <b>203.0.113.10</b>. El servidor va en la DMZ (port3 / Gi0/0/2 / ge-0/0/2.0). Solo el 443, y el portal no debe poder abrir nada hacia la LAN.',
  goals:v=>[{t:'La interfaz de la DMZ está en su zona',ok:F=>v==='fortinet'?true:!!zoneOf(F,IFN[v].dmz)&&zoneOf(F,IFN[v].dmz)!==zoneOf(F,IFN[v].in)},{t:'https://203.0.113.10 llega al portal',test:'web'},{t:'SSH desde Internet no entra',test:'ssh'},{t:'El portal no puede abrir conexiones a la LAN',test:'dmzlan'},{t:'La LAN sigue saliendo a Internet',test:'out'}],
  hints:{cisco:['Zona DMZ con Gi0/0/2 (zone-member security DMZ). Gi0/0/2 también lleva ip nat inside.','ip nat inside source static tcp 192.168.50.20 443 203.0.113.10 443.','ACL extendida permit tcp any host 192.168.50.20 eq 443 (la IP privada: Cisco revisa la política con la dirección real), class-map match-all con esa ACL, policy-map con inspect y zone-pair de OUTSIDE a DMZ.'],juniper:['Zona dmz con ge-0/0/2.0 y una dirección SRV-WEB 192.168.50.20/32 en la address-book global.','destination nat: pool WEB address 192.168.50.20/32 port 443; rule-set from zone untrust; rule con match destination-address 203.0.113.10/32 y destination-port 443; then destination-nat pool WEB.','Política from-zone untrust to-zone dmz con destination-address SRV-WEB (la privada) y application junos-https.'],fortinet:['config firewall vip: extip 203.0.113.10, mappedip "192.168.50.20", extintf "port1", portforward enable, extport 443, mappedport 443.','Política de port1 a port3 con dstaddr "WEB" (la VIP) y service "HTTPS". Sin NAT.','No hagas una política de port3 a port2: el deny implícito ya bloquea la DMZ hacia la LAN.']}},
 c:{id:'fw11c',tid:'TK-11003',t:'VPN IPsec con la sucursal (por ruta)',pre:['a','b'],tests:['vpnout','vpnin','out','web'],
  story:'La sucursal ya configuró su lado. Parámetros acordados: IKEv2, peer <b>198.51.100.20</b>, llave <b>PacketPath#11</b>, fase 1 AES-256 / SHA-256 / grupo 14; fase 2 ESP AES-256 / SHA-256 con PFS grupo 14. LAN de la sucursal: <b>192.168.210.0/24</b>. Arma el túnel por ruta y deja que las dos sedes se hablen en los dos sentidos, sin NAT.',
  goals:v=>[{t:'Fase 1 (IKE) arriba con 198.51.100.20',ok:F=>vpn(F).p1},{t:'Fase 2 (IPsec) arriba',ok:F=>vpn(F).p2},{t:'La matriz llega a la sucursal sin NAT',test:'vpnout'},{t:'La sucursal puede iniciar hacia la matriz',test:'vpnin'},{t:'Internet y el portal siguen funcionando',test:'web'}],
  hints:{cisco:['Fase 1: crypto ikev2 proposal (encryption aes-cbc-256, integrity sha256, group 14), crypto ikev2 policy con esa proposal, keyring con peer address 198.51.100.20 y pre-shared-key, y ikev2 profile con match identity remote address, authentication remote/local pre-share y keyring local.','Fase 2: crypto ipsec transform-set TS esp-aes 256 esp-sha256-hmac; crypto ipsec profile IPS con set transform-set, set ikev2-profile y set pfs group14. interface Tunnel1 con IP, tunnel source Gi0/0/0, tunnel mode ipsec ipv4, tunnel destination y tunnel protection ipsec profile IPS.','zone security VPN con Tunnel1 adentro, zone-pairs INSIDE→VPN y VPN→INSIDE con inspect, e ip route 192.168.210.0 255.255.255.0 Tunnel1. El NAT no toca el túnel porque Tunnel1 no es ip nat outside.'],juniper:['IKE: proposal P1 (pre-shared-keys, group14, sha-256, aes-256-cbc), policy con proposals P1 y pre-shared-key ascii-text, gateway con address, external-interface ge-0/0/0.0 y version v2-only. Y en la zona untrust: host-inbound-traffic system-services ike.','IPsec: proposal P2 (esp, aes-256-cbc, hmac-sha-256-128), policy con proposals P2 perfect-forward-secrecy keys group14, vpn con bind-interface st0.0 e ike gateway … ipsec-policy ….','set interfaces st0 unit 0 family inet, st0.0 en una zona vpn, ruta 192.168.210.0/24 next-hop st0.0 y políticas trust→vpn y vpn→trust. commit.'],fortinet:['config vpn ipsec phase1-interface: interface "port1", ike-version 2, proposal aes256-sha256, dhgrp 14, remote-gw 198.51.100.20, psksecret.','phase2-interface con phase1name, proposal aes256-sha256 y dhgrp 14. Ruta: config router static con dst 192.168.210.0 255.255.255.0 y device "SUC".','Dos políticas: port2 → SUC y SUC → port2, action accept y sin NAT.']}},
 t:{id:'fw11t',tid:'TK-11050',t:'Troubleshooting: la orilla después del cambio del viernes',pre:['a','b','c'],tests:['out','guest','web','ssh','dmzlan','vpnout','vpnin'],faults:3,
  story:'El viernes "alguien hizo unos cambios" en el firewall. El lunes llegan tres reportes: problemas con Internet, con el portal o con la sucursal. No sabes qué se movió. Usa los <code>show</code> y el botón de pruebas, encuentra cada causa y corrígela sin romper lo demás.',
  goals:v=>['out','guest','web','ssh','dmzlan','vpnout','vpnin'].map(k=>({t:T_[k].t,test:k})),hints:null},
 ciego:{id:'fw11x',tid:'TK-11004',t:'A ciegas: la orilla completa',pre:[],tests:['out','guest','inbot','web','ssh','dmzlan','vpnout','vpnin'],blind:true,
  story:'Firewall nuevo, solo con IP y rutas. Implementa todo: salida a Internet con PAT para 192.168.0.0/16, el portal 192.168.50.20:443 publicado en 203.0.113.10 desde la DMZ (solo 443, sin acceso de la DMZ a la LAN) y la VPN por ruta con la sucursal (IKEv2, peer 198.51.100.20, llave PacketPath#11, AES-256/SHA-256/grupo 14 en las dos fases con PFS 14, LAN 192.168.210.0/24), en los dos sentidos y sin NAT. Sin pistas. Entregas y se califica.',
  goals:v=>['out','guest','inbot','web','ssh','dmzlan','vpnout','vpnin'].map(k=>({t:T_[k].t,test:k})),hints:null}};

/* fallas del troubleshooting: una de cada grupo */
const FAULTS={
 inet:[{k:'natguest',t:'La red de invitados quedó fuera del NAT',apply:F=>{if(F.v==='cisco'){F.c.acls['NAT-LAN'].e=[{act:'permit',pr:'ip',s:{net:'192.168.10.0',len:24},d:{net:'0.0.0.0',len:0},port:null,txt:'permit 192.168.10.0 0.0.0.255'}]}else if(F.v==='juniper'){F.j.snat.SALIDA.rules.LAN.src=['192.168.10.0/24']}else{F.f.addr2=F.f.addr2||{};F.f.addr2.VENTAS={name:'VENTAS',subnet:'192.168.10.0/24'};const p=F.f.pols.find(x=>x.name==='SALIDA');p.srcaddr=['VENTAS']}}},
  {k:'pass',t:'La salida perdió el estado o la quedó tapada por otra regla',apply:F=>{if(F.v==='cisco'){F.c.pmaps['PM-SALIDA'].find(x=>x.cls==='SALIDA').act='pass'}else if(F.v==='juniper'){F.j.ab['LAN-SUC']='192.168.0.0/16';F.j.pols.unshift({from:'trust',to:'untrust',name:'BLOQUEO-TEMP',src:'any',dst:'any',app:'junos-dns-udp',act:'deny'})}else{const p=F.f.pols.find(x=>x.name==='SALIDA');p.nat=false}}}],
 dmz:[{k:'dnatpol',t:'La política del portal apunta a la IP equivocada',apply:F=>{if(F.v==='cisco'){F.c.acls.WEB.e=[{act:'permit',pr:'tcp',s:{net:'0.0.0.0',len:0},d:{net:NET.pub,len:32},port:443,txt:'permit tcp any host 203.0.113.10 eq 443'}]}else if(F.v==='juniper'){F.j.ab['SRV-WEB']='203.0.113.10/32'}else{const p=F.f.pols.find(x=>x.name==='PORTAL');p.dstaddr=['all']}}},
  {k:'dmzopen',t:'Alguien abrió la DMZ hacia la LAN "para una prueba"',apply:F=>{if(F.v==='cisco'){F.c.zps['DMZ-IN']={src:'DMZ',dst:'INSIDE',pm:'PM-SALIDA'}}else if(F.v==='juniper'){F.j.pols.push({from:'dmz',to:'trust',name:'PRUEBA',src:'any',dst:'any',app:'any',act:'permit'})}else{F.f.pols.push({id:String(F.f.nextId++),name:'PRUEBA',srcintf:['port3'],dstintf:['port2'],srcaddr:['all'],dstaddr:['all'],service:['ALL'],schedule:'always',action:'accept',nat:false,status:'enable'})}}}],
 vpn:[{k:'psk',t:'Cambiaron la llave de la VPN',apply:F=>{if(F.v==='cisco')F.c.ike.kr.KR.SUC.psk='PacketPath#10';else if(F.v==='juniper')F.j.ike.pol['IKE-POL'].psk='PacketPath#10';else F.f.p1.SUC.psk='PacketPath#10'}},
  {k:'route',t:'Borraron la ruta a la sucursal',apply:F=>{if(F.v==='fortinet')F.f.st=(F.f.st||[]).filter(r=>r.dev!=='SUC');else F.routes=F.routes.filter(r=>!(r.net==='192.168.210.0'))}},
  {k:'back',t:'Falta la política de regreso de la sucursal',apply:F=>{if(F.v==='cisco')delete F.c.zps['VPN-IN'];else if(F.v==='juniper')F.j.pols=F.j.pols.filter(p=>p.name!=='DE-SUC');else F.f.pols=F.f.pols.filter(p=>p.name!=='DE-SUC')}},
  {k:'pfs',t:'La fase 2 quedó con otro grupo de PFS',apply:F=>{if(F.v==='cisco')F.c.ipp.IPS.pfs='group5';else if(F.v==='juniper')F.j.ips.pol['IPS-POL'].pfs='group5';else F.f.p2.SUC.dhgrp='5'}},
  {k:'ike',t:'El firewall ya no acepta IKE en la interfaz de Internet',apply:F=>{if(F.v==='cisco')F.c.tun.Tunnel1.dst='198.51.100.2';else if(F.v==='juniper'){delete F.j.zones.untrust.svc.ike}else F.f.p1.SUC.rgw='198.51.100.2'}}]};

function session(id,v,seed){const L=LAB[id];const F=mkDev(v,id==='ciego'?[]:L.pre.concat(id==='t'?['a','b','c']:[]).filter((x,i,a)=>a.indexOf(x)===i));let faults=[];
 if(id==='t'){let s=seed||((Math.random()*1e9)|0);const rnd=n=>{s=(s*1103515245+12345)>>>0;return s%n};faults=['inet','dmz','vpn'].map(g=>FAULTS[g][rnd(FAULTS[g].length)]);for(const f of faults)f.apply(F);if(F.v==='juniper')F.cand=null}
 return{L,F,v,faults,hint:0,goals:()=>L.goals(v).map(g=>g.test?{t:g.t,ok:testRes(F,g.test).pass,test:g.test}:{t:g.t,ok:g.ok(F)})}}

/* ---------- show ---------- */
function cShow(F,l){const t=l.split(' ').slice(1).join(' ').replace(/\s+/g,' '),C=F.c,o=[];
 if(/^run(ning-config)?/.test(t))return cRunCfg(F);
 if(/^ip int(erface)? br(ief)?/.test(t)){o.push('Interface              IP-Address      OK? Method Status                Protocol');for(const[n,i]of Object.entries(F.ifs))o.push(n.padEnd(23)+i.ip.padEnd(16)+'YES manual up                    up');for(const[n,tu]of Object.entries(C.tun))o.push(n.padEnd(23)+(tu.ip||'unassigned').padEnd(16)+'YES manual '+(vpn(F).p2?'up                    up':'up                    down'));return o}
 if(/^ip nat trans/.test(t)){o.push('Pro  Inside global         Inside local          Outside local         Outside global');for(const k of['out','guest']){const r=T_[k].f(F);if(r.ok&&r.snat!==(k==='out'?NET.pc:NET.guest))o.push(`${k==='out'?'tcp':'udp'}  ${(r.snat+':'+(k==='out'?'1024':'1025')).padEnd(22)}${((k==='out'?NET.pc:NET.guest)+(k==='out'?':51515':':53122')).padEnd(22)}${('8.8.8.8:'+(k==='out'?443:53)).padEnd(22)}8.8.8.8:${k==='out'?443:53}`)}for(const s of C.sstat)o.push(`${s.pr}  ${(s.pub+':'+s.pport).padEnd(22)}${(s.priv+':'+s.mport).padEnd(22)}---                   ---`);if(o.length===1)o.push(U('No hay traducciones: revisa ip nat inside/outside, la ACL y la regla de NAT.'));return o}
 if(/^ip route/.test(t)){o.push('Gateway of last resort is 203.0.113.9 to network 0.0.0.0','');for(const r of F.routes)o.push(`S${r.len===0?'*':' '}    ${r.net}/${r.len} ${r.via?'[1/0] via '+r.via:'is directly connected, '+r.dev}`);for(const[n,i]of Object.entries(F.ifs))o.push(`C     ${i.ip}/${i.len} is directly connected, ${n}`);for(const[n,tu]of Object.entries(C.tun))if(tu.ip)o.push(`C     ${tu.ip}/${tu.len} is directly connected, ${n}`);return o}
 if(/^zone security/.test(t)){for(const z of Object.keys(C.zones)){o.push('zone '+z);const m=Object.entries(C.members).filter(([i,zz])=>zz===z).map(([i])=>i);o.push('  Member Interfaces:',...(m.length?m.map(x=>'    '+x):['    (ninguna)']))}return o.length?o:[U('No hay zonas.')]}
 if(/^zone-pair security/.test(t)){for(const[n,z]of Object.entries(C.zps))o.push(`Zone-pair name ${n}`,`    Source-Zone ${z.src}  Destination-Zone ${z.dst}`,`    service-policy ${z.pm||'(ninguna)'}`);return o.length?o:[U('No hay zone-pairs.')]}
 if(/^policy-map type inspect zone-pair( sessions)?/.test(t)){for(const[n,z]of Object.entries(C.zps)){o.push(`Zone-pair: ${n}`,`  Service-policy inspect : ${z.pm||'-'}`);for(const c of C.pmaps[z.pm]||[])o.push(`    Class-map: ${c.cls}`,`      ${c.act==='inspect'?'Inspect':c.act==='pass'?'Pass':'Drop'}`)}return o.length?o:[U('No hay zone-pairs.')]}
 if(/^access-lists?/.test(t)){for(const[n,A]of Object.entries(C.acls)){o.push(`${A.type==='standard'?'Standard':'Extended'} IP access list ${n}`);A.e.forEach((e,i)=>o.push(`    ${(i+1)*10} ${e.txt}`))}return o.length?o:[U('No hay ACL.')]}
 if(/^crypto ikev2 sa/.test(t)){const V=vpn(F);if(!V.cfg)return[U('No hay VPN configurada.')];o.push(' IPv4 Crypto IKEv2  SA','','Tunnel-id Local                 Remote                fvrf/ivrf            Status');o.push(`1         ${NET.pub}/500      ${NET.peer}/500     none/none            ${V.p1?'READY':'DELETE'}`);if(V.p1)o.push('      Encr: AES-CBC, keysize: 256, PRF: SHA256, Hash: SHA256, DH Grp:14, Auth sign: PSK, Auth verify: PSK');else o.push(U('Fase 1 caída: '+V.why[0]));return o}
 if(/^crypto ipsec sa/.test(t)){const V=vpn(F);if(!V.cfg)return[U('No hay VPN configurada.')];const a=T_.vpnout.f(F),b=T_.vpnin.f(F);const enc=V.p2&&(a.ok||b.ok||a.steps.some(s=>/túnel|sale por Tunnel/.test(s)))?(a.ok?120:a.steps.some(s=>/sale por Tunnel/.test(s))?120:0):0,dec=V.p2&&b.ok?118:V.p2&&a.ok?118:0;
  o.push(`interface: ${V.dev||'Tunnel1'}`,`    Crypto map tag: ${V.dev||'Tunnel1'}-head-0, local addr ${NET.pub}`,'   protected vrf: (none)','   local  ident (addr/mask/prot/port): (0.0.0.0/0.0.0.0/0/0)','   remote ident (addr/mask/prot/port): (0.0.0.0/0.0.0.0/0/0)',`   current_peer ${NET.peer} port 500`,`    #pkts encaps: ${enc}, #pkts encrypt: ${enc}, #pkts digest: ${enc}`,`    #pkts decaps: ${dec}, #pkts decrypt: ${dec}, #pkts verify: ${dec}`,`     inbound esp sas: ${V.p2?'1 (ACTIVE)':'(none)'}`);if(!V.p2)o.push(U(V.p1?'Fase 2 caída: '+V.why[0]:'Fase 1 caída: '+V.why[0]));return o}
 if(/^crypto ikev2 (proposal|policy|profile)/.test(t))return cRunCfg(F).filter(x=>/^(crypto ikev2|\s)/.test(x));
 return[E('% Invalid input detected at \'^\' marker.')]}
function cRunCfg(F){const C=F.c,o=['Building configuration...','','hostname '+F.host,'!'];
 for(const z of Object.keys(C.zones))o.push('zone security '+z);
 for(const[n,cm]of Object.entries(C.cmaps)){o.push(`class-map type inspect ${cm.any?'match-any':'match-all'} ${n}`);for(const m of cm.m)o.push(m.startsWith('p:')?' match protocol '+m.slice(2):' match access-group name '+m.slice(2))}
 for(const[n,pm]of Object.entries(C.pmaps)){o.push('policy-map type inspect '+n);for(const c of pm){o.push(c.cls==='class-default'?' class class-default':' class type inspect '+c.cls);if(c.act)o.push('  '+c.act)}}
 for(const[n,z]of Object.entries(C.zps)){o.push(`zone-pair security ${n} source ${z.src} destination ${z.dst}`);if(z.pm)o.push(' service-policy type inspect '+z.pm)}
 for(const[n,p]of Object.entries(C.ike.prop)){o.push('crypto ikev2 proposal '+n);if(p.enc)o.push(' encryption '+p.enc);if(p.integ)o.push(' integrity '+p.integ);if(p.group)o.push(' group '+p.group)}
 for(const[n,p]of Object.entries(C.ike.pol)){o.push('crypto ikev2 policy '+n);if(p.prop)o.push(' proposal '+p.prop)}
 for(const[n,kr]of Object.entries(C.ike.kr)){o.push('crypto ikev2 keyring '+n);for(const[pn,p]of Object.entries(kr)){o.push(' peer '+pn);if(p.addr)o.push('  address '+p.addr);if(p.psk)o.push('  pre-shared-key '+p.psk)}}
 for(const[n,p]of Object.entries(C.ike.prof)){o.push('crypto ikev2 profile '+n);if(p.remote)o.push(' match identity remote address '+p.remote+' 255.255.255.255');if(p.authremote)o.push(' authentication remote pre-share');if(p.authlocal)o.push(' authentication local pre-share');if(p.kr)o.push(' keyring local '+p.kr)}
 for(const[n,ts]of Object.entries(C.ts)){o.push(`crypto ipsec transform-set ${n} ${ts.x}`,' mode '+ts.mode)}
 for(const[n,p]of Object.entries(C.ipp)){o.push('crypto ipsec profile '+n);if(p.ts)o.push(' set transform-set '+p.ts);if(p.pfs)o.push(' set pfs '+p.pfs);if(p.prof)o.push(' set ikev2-profile '+p.prof)}
 for(const[n,i]of Object.entries(F.ifs)){o.push('!','interface '+n,` ip address ${i.ip} ${lenMask(i.len)}`);if(C.natif[n])o.push(' ip nat '+C.natif[n]);if(C.members[n])o.push(' zone-member security '+C.members[n])}
 for(const[n,tu]of Object.entries(C.tun)){o.push('!','interface '+n);if(tu.ip)o.push(` ip address ${tu.ip} ${lenMask(tu.len)}`);if(C.members[n])o.push(' zone-member security '+C.members[n]);if(tu.src)o.push(' tunnel source '+tu.src);if(tu.mode)o.push(' tunnel mode ipsec ipv4');if(tu.dst)o.push(' tunnel destination '+tu.dst);if(tu.prot)o.push(' tunnel protection ipsec profile '+tu.prot)}
 o.push('!');for(const r of C.snat)o.push(`ip nat inside source list ${r.acl} interface ${r.dev}${r.ov?' overload':''}`);for(const s of C.sstat)o.push(`ip nat inside source static ${s.pr} ${s.priv} ${s.mport} ${s.pub} ${s.pport}`);
 for(const r of F.routes)o.push(`ip route ${r.net} ${lenMask(r.len)} ${r.via||r.dev}`);
 for(const[n,A]of Object.entries(C.acls)){o.push(`ip access-list ${A.type} ${n}`);for(const e of A.e)o.push(' '+e.txt)}
 o.push('end');return o}
const lenMask=l=>{const m=l===0?0:(0xffffffff<<(32-l))>>>0;return[m>>>24,(m>>>16)&255,(m>>>8)&255,m&255].join('.')};
function jShow(F,t,cfg){const s=t.join(' '),J=cfg&&F.cand?F.cand.j:F.j,o=[];
 if(/^configuration/.test(s)||(cfg&&!s)){const L=jLines(J,cfg&&F.cand?F.cand.routes:F.routes);return L.length?L:[U('Sin configuración de seguridad todavía.')]}
 if(/^security zones/.test(s)){for(const[z,Z]of Object.entries(J.zones)){o.push('Security zone: '+z,'  Interfaces bound: '+Object.keys(Z.ifs).length,'  Interfaces:',...Object.keys(Z.ifs).map(i=>'    '+i),'  Host inbound: '+(Object.keys(Z.svc).join(' ')||'(nada)'),'')}return o.length?o:[U('No hay zonas.')]}
 if(/^security policies/.test(s)){const by={};for(const p of J.pols)(by[p.from+'>'+p.to]=by[p.from+'>'+p.to]||[]).push(p);for(const[k,L]of Object.entries(by)){const[a,b]=k.split('>');o.push(`From zone: ${a}, To zone: ${b}`);L.forEach((p,i)=>o.push(`  Policy: ${p.name}, State: enabled, Index: ${i+4}, Sequence number: ${i+1}`,`    Source addresses: ${p.src}`,`    Destination addresses: ${p.dst}`,`    Applications: ${p.app}`,`    Action: ${p.act}`))}o.push('Default policy: deny-all');return o}
 if(/^security nat source summary/.test(s)){o.push('Total pools: 0','Total rules: '+Object.values(J.snat).reduce((a,r)=>a+Object.keys(r.rules).length,0));for(const[n,r]of Object.entries(J.snat))for(const[rn,ru]of Object.entries(r.rules))o.push(`rule ${rn} (${n}) from ${r.from||'?'} to ${r.to||'?'}  src ${ru.src.join(',')}  action ${ru.then||'?'}`);return o}
 if(/^security nat destination summary/.test(s)){for(const[n,p]of Object.entries(J.dnat.pools))o.push(`Pool ${n}: ${p.ip}${p.port?' port '+p.port:''}`);for(const[n,r]of Object.entries(J.dnat.rs))for(const[rn,ru]of Object.entries(r.rules))o.push(`rule ${rn} (${n}) from zone ${r.from||'?'} dst ${ru.dst||'?'}:${ru.port||'any'} → pool ${ru.pool||'?'}`);return o.length?o:[U('No hay NAT de destino.')]}
 if(/^security flow session/.test(s)){for(const k of['out','web','vpnout']){const r=T_[k].f(F);if(r.ok)o.push(`Session ID: ${1000+o.length}, Policy name: ${(r.steps.find(x=>/política/.test(x))||'').replace(/^política (\S+).*/,'$1')}, Timeout: 1800`,`  In: ${k==='web'?NET.bot+'/51111 --> '+NET.pub+'/443':k==='vpnout'?NET.pc+'/50000 --> '+NET.sucPc+'/443':NET.pc+'/51515 --> 8.8.8.8/443'};tcp`,`  Out: ${k==='web'?NET.srv+'/443 --> '+NET.bot+'/51111':k==='vpnout'?NET.sucPc+'/443 --> '+NET.pc+'/50000':'8.8.8.8/443 --> '+r.snat+'/1024'};tcp`,'')}return o.length?o:['0 sessions displayed']}
 if(/^security ike security-associations/.test(s)){const V=vpn(F);if(!V.cfg)return[U('No hay VPN configurada.')];if(!V.p1)return['',U('Sin SA de fase 1: '+V.why[0])];return['Index   State  Initiator cookie  Responder cookie  Mode           Remote Address',`1234567 UP     8e2b1c0a9f3d4e51  51c3a7b2d0e9f612  IKEv2          ${NET.peer}`]}
 if(/^security ipsec (security-associations|statistics)/.test(s)){const V=vpn(F);if(!V.cfg)return[U('No hay VPN configurada.')];if(!V.p2)return[U(V.p1?'Fase 2 caída: '+V.why[0]:'Fase 1 caída: '+V.why[0])];const a=T_.vpnout.f(F),b=T_.vpnin.f(F);if(/statistics/.test(s))return['ESP Statistics:',`  Encrypted bytes: ${a.ok?184320:0}`,`  Decrypted bytes: ${b.ok||a.ok?179200:0}`];return['Total active tunels: 1','ID    Algorithm       SPI      Life:sec/kb  Mon lsys Port  Gateway',`<131073 ESP:aes-cbc-256/sha256 9a1b2c3d 3400/ unlim - root 500 ${NET.peer}`,`>131073 ESP:aes-cbc-256/sha256 4f5e6d7c 3400/ unlim - root 500 ${NET.peer}`]}
 if(/^route/.test(s)){const R=cfg&&F.cand?F.cand.routes:F.routes;o.push('inet.0: routes','');for(const r of R)o.push(`${(r.net+'/'+r.len).padEnd(19)}*[Static/5]  > ${r.via?'to '+r.via+' via '+r.dev:'via '+r.dev}`);for(const[n,i]of Object.entries(F.ifs))o.push(`${(i.ip+'/'+i.len).padEnd(19)}*[Direct/0]  > via ${n}`);return o}
 if(/^interfaces terse/.test(s)){o.push('Interface               Admin Link Proto    Local');for(const[n,i]of Object.entries(F.ifs))o.push(n.padEnd(24)+'up    up   inet     '+i.ip+'/'+i.len);if(J.st0)o.push('st0.0'.padEnd(24)+'up    '+(vpn(F).p2?'up':'down')+' inet');return o}
 return[E('syntax error, expecting <command>.')]}
function fShow(F,t){const s=t.join(' '),f=F.f,o=[];
 if(/^(show|get) firewall policy/.test(s))return fShowTab(F,'firewall policy');if(/^show firewall vip/.test(s))return fShowTab(F,'firewall vip');if(/^show firewall address/.test(s))return fShowTab(F,'firewall address');
 if(/^show vpn ipsec phase1-interface/.test(s))return fShowTab(F,'vpn ipsec phase1-interface');if(/^show vpn ipsec phase2-interface/.test(s))return fShowTab(F,'vpn ipsec phase2-interface');if(/^show router static/.test(s))return fShowTab(F,'router static');
 if(/^(show|show full-configuration)$/.test(s))return['config firewall policy',...f.pols.flatMap(e=>fShowEnt('firewall policy',e)),'end',...fShowTab(F,'firewall vip'),...fShowTab(F,'vpn ipsec phase1-interface'),...fShowTab(F,'vpn ipsec phase2-interface'),...fShowTab(F,'router static')];
 if(/^get router info routing-table/.test(s)){o.push('Routing table for VRF=0');for(const r of F.routes)o.push(`S${r.len===0?'*':' '}      ${r.net}/${r.len} [10/0] via ${r.via}, ${r.dev}`);for(const r of f.st||[])if(r.net)o.push(`S       ${r.net}/${r.len} [10/0] ${r.gw?'via '+r.gw+', ':'is directly connected, '}${r.dev}`);for(const[n,i]of Object.entries(F.ifs))o.push(`C       ${i.ip}/${i.len} is directly connected, ${n}`);return o}
 if(/^get vpn ipsec tunnel summary/.test(s)){const V=vpn(F);if(!V.cfg)return[U('No hay VPN configurada.')];const a=T_.vpnout.f(F),b=T_.vpnin.f(F);return[`'${V.dev}' ${NET.peer}:0  selectors(total,up): 1/${V.p2?1:0}  rx(pkt,err): ${V.p2&&(a.ok||b.ok)?118:0}/0  tx(pkt,err): ${V.p2&&a.ok?120:0}/0`]}
 if(/^diag(nose)? vpn ike gateway list/.test(s)){const V=vpn(F);if(!V.cfg)return[U('No hay VPN configurada.')];return['vd: root/0',`name: ${V.dev}`,`version: 2`,`addr: ${NET.pub}:500 -> ${NET.peer}:500`,`IKE SA: created 1/${V.p1?1:0}  established ${V.p1?'1/1':'0/0'}`,`IPsec SA: created ${V.p2?'1/1':'0/0'}  established ${V.p2?'1/1':'0/0'}`,...(V.p2?[]:[U((V.p1?'Fase 2: ':'Fase 1: ')+V.why[0])])]}
 if(/^diag(nose)? sys session list/.test(s)){for(const k of['out','web','vpnout']){const r=T_[k].f(F);if(r.ok)o.push(`session info: proto=6 proto_state=01 duration=12 expire=3588`,`policy_id=${(r.steps.find(x=>/política/.test(x))||'').replace(/^política (\d+).*/,'$1')}`,`orgin->sink: org pre->post, reply pre->post`,`hook=${k==='out'?'post dir=org act=snat '+NET.pc+':51515->8.8.8.8:443('+r.snat+':1024)':k==='web'?'pre dir=org act=dnat '+NET.bot+':51111->'+NET.pub+':443('+NET.srv+':443)':'out '+NET.pc+':50000->'+NET.sucPc+':443'}`,'')}return o.length?o:['total session 0']}
 if(/^diag(nose)? debug flow/.test(s))return[U('En este lab el botón "Probar tráfico" hace lo que diagnose debug flow: muestra cada paso y la política que decidió.')];
 if(/^get system status/.test(s))return['Version: FortiGate-VM64 v7.4.4','Hostname: '+F.host,'Operation Mode: NAT'];
 return[E('command parse error before \''+(t[1]||t[0])+'\''),E('Command fail. Return code -1')]}

export function run(F,l,silent){const out=F.v==='cisco'?cRun(F,l):F.v==='juniper'?jRun(F,l):fRun(F,l);if(!silent&&l.trim())F.hist.push(l);return out}

/* ---------- interfaz ---------- */
function head(crumb,h1,p){return`<header class="band hero"><div class="in"><p class="crumb">${crumb}</p><h1>${h1}</h1>${p?`<p>${p}</p>`:''}</div></header>`}
const TOPO=v=>{const I0=IFN[v],sh=n=>n.replace('GigabitEthernet','Gi'),I={out:sh(I0.out),in:sh(I0.in),dmz:sh(I0.dmz)};return`<svg class="fwtopo" viewBox="0 0 560 210" role="img" aria-label="Topología: Internet, firewall, CORE, DMZ y sucursal por VPN">
 <g class="fwl"><line x1="280" y1="60" x2="280" y2="105"/><line x1="280" y1="135" x2="140" y2="180"/><line x1="280" y1="135" x2="420" y2="180"/></g>
 <path class="fwvpn" d="M300 40 C 400 20, 470 20, 500 60"/>
 <g class="fwn"><rect x="225" y="20" width="110" height="40" rx="8"/><text x="280" y="38">Internet</text><text x="280" y="52" class="s">ISP ${NET.isp}</text></g>
 <g class="fwn fw"><rect x="215" y="105" width="130" height="32" rx="6"/><text x="280" y="125">${HOST[v]}</text></g>
 <g class="fwn"><rect x="70" y="170" width="140" height="34" rx="6"/><text x="140" y="185">CORE · LAN</text><text x="140" y="198" class="s">192.168.0.0/16</text></g>
 <g class="fwn"><rect x="350" y="170" width="140" height="34" rx="6"/><text x="420" y="185">DMZ · portal</text><text x="420" y="198" class="s">${NET.srv}</text></g>
 <g class="fwn"><rect x="455" y="60" width="100" height="34" rx="6"/><text x="505" y="75">Sucursal</text><text x="505" y="88" class="s">${NET.peer}</text></g>
 <text x="288" y="88" class="p">${I.out} · ${NET.pub}/29</text><text x="160" y="150" class="p">${I.in} · ${NET.inIp}/30</text><text x="345" y="150" class="p">${I.dmz} · ${NET.dmzIp}/24</text><text x="400" y="18" class="p">VPN IPsec</text></svg>`};
function termHTML(F){return`<div class="clterm"><div class="cltt">PuTTY · consola · ${F.host} · ${VN[F.v]}</div><div class="clout" aria-live="polite"></div><label class="clrow"><span class="clpr"></span><input class="clin" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" aria-label="Comando"></label></div>`}
function banner(F){if(F.v==='cisco')return['','Cisco IOS XE Software, Version 17.12.03','FW-MTY con interfaces ya configuradas. Escribe enable para empezar.',''];if(F.v==='juniper')return['--- JUNOS 23.4R1 Kernel 64-bit','netadmin@FW-MTY> (escribe configure para entrar a configuración)',''];return['FortiGate-VM64 v7.4.4','FGT-MTY con interfaces ya configuradas. Los cambios se aplican con next/end.','']}
function term(view,F,onCmd){const box=view.querySelector('.clterm'),out=box.querySelector('.clout'),inp=box.querySelector('.clin'),pr=box.querySelector('.clpr');
 if(!F.out.length)F.out.push(...banner(F));
 function paint(){pr.textContent=prompt(F).split('\n').pop()+' ';out.innerHTML='';for(const l of F.out){const e=document.createElement('div');if(typeof l==='string')e.textContent=l;else{e.textContent=l.t;e.className=l.c||''}out.appendChild(e)}out.scrollTop=out.scrollHeight}
 function exec(l){const p=prompt(F);F.out.push({t:p.split('\n').pop()+' '+l,c:'cmdl'});if(l.trim()==='?')F.out.push(...help(F));else F.out.push(...run(F,l));if(F.out.length>700)F.out.splice(0,F.out.length-700);paint();onCmd&&onCmd()}
 let hi=-1;inp.addEventListener('keydown',e=>{if(e.key==='Enter'){const l=inp.value;inp.value='';hi=-1;exec(l)}else if(e.key==='ArrowUp'){const h=F.hist;if(!h.length)return;hi=hi<0?h.length-1:Math.max(0,hi-1);inp.value=h[hi];e.preventDefault()}else if(e.key==='ArrowDown'){if(hi<0)return;hi=Math.min(F.hist.length,hi+1);inp.value=F.hist[hi]||'';e.preventDefault()}});
 out.addEventListener('click',()=>inp.focus({preventScroll:true}));paint();return{paint,exec}}
function help(F){if(F.v==='cisco')return[U('Modos: enable → configure terminal. Comandos del lab: zone security, class-map type inspect, policy-map type inspect, zone-pair security, interface …, zone-member security, ip nat inside/outside, ip access-list, ip nat inside source …, crypto ikev2 …, crypto ipsec …, interface Tunnel1, ip route. Verifica con show running-config, show ip nat translations, show zone-pair security, show crypto ikev2 sa, show crypto ipsec sa.')];
 if(F.v==='juniper')return[U('configure → set …/delete … → commit (o commit check). show | compare muestra lo que vas a aplicar; rollback 0 descarta. Verifica con run show security zones, show security policies, show security nat source summary, show security nat destination summary, show security ike security-associations, show security ipsec security-associations, show route.')];
 return[U('config firewall policy / vip / address · config vpn ipsec phase1-interface / phase2-interface · config router static → edit … → set … → next → end. Verifica con show firewall policy, show firewall vip, get router info routing-table all, diagnose vpn ike gateway list, get vpn ipsec tunnel summary, diagnose sys session list.')]}
function testsHTML(F,keys){return`<ul class="fwtests">${keys.map(k=>{const R=testRes(F,k);return`<li class="${R.pass?'ok':'bad'}"><b>${R.pass?'✓':'✗'} ${esc(R.t)}</b><span class="small">Esperado: ${R.exp?'pasa':'se bloquea'} · ${R.r.ok?'pasó':'se bloqueó'}</span><ol>${R.r.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol></li>`}).join('')}</ul>`}

const ORDER=['a','b','c','t','ciego'];
export function mount(view,arg){if(arg&&LAB[arg]&&view.dataset.fw===arg&&view.querySelector('.clterm'))return;view.dataset.fw='';view.innerHTML='';if(!arg)return index(view);if(LAB[arg])return lab(view,arg);return index(view)}
function index(view){const P=P3(),got=P.get(),v=getV();
 const card=k=>{const L=LAB[k],sc=got[L.id],open=P.open(L.id);return`<div class="card cli"><span class="tid">${L.tid}${open?'':' · 🔒'}</span><b>${esc(L.t)}</b><span class="small">${sc!=null?(sc>=PASS?'✓ ':'✗ ')+sc+'/100':'Sin intentar'}</span><span class="clact">${open?`<a class="btnl" href="#firewall-${k}">Abrir consola</a>`:'<span class="small">Se abre en tu mapa, en orden</span>'}</span></div>`};
 view.innerHTML=head('<a href="#mapa">Mi red</a> / Zona 11','Labs de consola: el firewall de la orilla','El mismo firewall en tres fabricantes. Configuras zonas, políticas, NAT y la VPN con la sucursal; el botón <b>Probar tráfico</b> te enseña paso por paso qué hace el firewall con cada paquete.')+
 `<div class="lecw"><div class="card"><h3>Tu fabricante</h3><div class="z5v">${Object.keys(VN).map(k=>`<button class="btn${k===v?' on':''}" data-v="${k}" aria-pressed="${k===v}">${VN[k]}</button>`).join('')}</div><p class="small">Cada lab se aprueba una vez en cualquier fabricante (mínimo ${PASS}/100). Si quieres dominar la orilla, repítelos en los tres: así se ve en el trabajo real.</p></div>
 <div class="clgrid">${ORDER.map(card).join('')}</div></div>`;
 view.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{setV(b.dataset.v);index(view)})}
function lab(view,k,keepV){const P=P3(),L=LAB[k];if(!P.open(L.id)){view.innerHTML=head('<a href="#firewall">Labs del firewall</a>','🔒 Todavía no se abre','Este ticket se abre cuando llegas a él en tu mapa de la Zona 11.')+'<div class="lecw"><div class="card"><a class="btn" href="#mapa">Ir a mi mapa</a></div></div>';return}
 const v=keepV||getV(),S=session(k,v),blind=!!L.blind,t0=Date.now();view.dataset.fw=k;let won=false,showSol=false;
 view.innerHTML=head(`<a href="#firewall">Labs del firewall</a> / ${L.tid}`,esc(L.t),'')+
 `<div class="lecw clw"><div class="card cls"><p class="tid">${L.tid} · ${VN[v]}${blind?' · sin pistas':''}</p><p>${L.story}</p>${TOPO(v)}<div class="z5v fwvs">${Object.keys(VN).map(x=>`<button class="btn${x===v?' on':''}" data-v="${x}">${VNS[x]}</button>`).join('')}</div><p class="small">Cambiar de fabricante reinicia el lab.</p></div>
  <div class="card clk"><h3>${blind?'Entrega':'Tareas'}</h3>${blind?`<p class="small">No hay lista de tareas ni pistas. Verifica con show y con las pruebas antes de entregar.</p>`:'<ul class="s3tl" id="fwgoals"></ul>'}<div class="cta"><button class="btnl" id="fwtest">▶ Probar tráfico</button>${blind?'<button class="btnl" id="fwsend">Entregar</button>':''}</div><div id="fwtres"></div><div id="fwhints"></div><div id="fwres"></div></div>
  <div class="clmain">${termHTML(S.F)}<p class="small">Tip: <kbd>↑</kbd> repite comandos y <code>?</code> muestra los comandos del lab. ${v==='juniper'?'En Junos nada se aplica hasta el <code>commit</code>.':v==='fortinet'?'En FortiGate cada objeto se guarda con <code>next</code> y la tabla con <code>end</code>.':'Si te pierdes en los modos, <code>end</code> te regresa a privilegiado.'}</p></div></div>`;
 view.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{if(b.dataset.v===v)return;setV(b.dataset.v);lab(view,k)});
 const T=term(view,S.F,()=>check());
 const score=()=>Math.max(0,100-(S.hint>=2?15:0)-(S.hint>=3?25:0));
 view.querySelector('#fwtest').onclick=()=>{view.querySelector('#fwtres').innerHTML=`<h4>Pruebas de tráfico</h4>${testsHTML(S.F,L.tests)}`;sfx('click');check()};
 function check(){if(blind)return;const gs=S.goals(),all=gs.every(g=>g.ok);
  view.querySelector('#fwgoals').innerHTML=gs.map(g=>`<li class="${g.ok?'ok':''}">${g.ok?'✓':'○'} ${esc(g.t)}</li>`).join('');
  const H=L.hints&&L.hints[v];
  if(H)view.querySelector('#fwhints').innerHTML=`<div class="s3h">${H.map((h,i)=>i<S.hint?`<div><b>Pista ${i+1}:</b> ${esc(h)}</div>`:'').join('')}${S.hint<3&&!all?`<button class="btnl" id="fwhint">Ver pista ${S.hint+1} de 3</button><span class="small"> La 1 es gratis; la 2 resta 15 y la 3, 25.</span>`:''}${S.hint>=3&&!all?`<details><summary>Ver la configuración completa de referencia</summary><pre class="fwsol">${esc((L.pre.includes('b')?SOL[v].c:L.pre.includes('a')?SOL[v].b:SOL[v].a).join('\n'))}</pre></details>`:''}</div>`;
  else if(k==='t'&&!all)view.querySelector('#fwhints').innerHTML=`<p class="small">Hay ${S.faults.length} fallas, una en cada parte: Internet, portal y VPN. Empieza por <b>Probar tráfico</b>: cada prueba te dice en qué paso se detuvo el paquete.</p>`;
  const hb=view.querySelector('#fwhint');if(hb)hb.onclick=()=>{S.hint++;check()};
  if(all&&!won){won=true;const sc=k==='t'?100:score();P.done(L.id,sc);sfx(sc>=PASS?'win':'bad');
   const nx=ORDER[ORDER.indexOf(k)+1];
   view.querySelector('#fwres').innerHTML=`<div class="s3win${sc>=PASS?'':' s3fail'}"><b>${sc>=PASS?'¡Todo funciona!':'Terminado, pero con muchas pistas'}</b><span>Calificación: <b>${sc}/100</b> · mínimo ${PASS}</span>${k==='t'?`<p>Las fallas eran: ${S.faults.map(f=>esc(f.t)).join('; ')}.</p>`:''}${nx?`<a class="btnl" href="#firewall-${nx}">Siguiente: ${esc(LAB[nx].t)}</a>`:''}<a class="btn" href="#mapa">Volver al mapa</a></div>`;
   S.F.out.push({t:`[tutor] ✔ ${L.tid} resuelto: ${sc}/100.`,c:'win'});T.paint()}}
 if(blind){view.querySelector('#fwsend').onclick=()=>{if(!confirm('¿Entregar? Se califica la configuración tal como está.'))return;const rs=L.tests.map(t=>testRes(S.F,t)),ok=rs.filter(r=>r.pass).length,sc=Math.round(100*ok/rs.length),pass=sc>=PASS;P.done(L.id,sc);sfx(pass?'win':'bad');const m=Math.round((Date.now()-t0)/60000);
  view.querySelector('#fwres').innerHTML=`<div class="s3win${pass?'':' s3fail'}"><b>${pass?'¡Aprobado!':'Todavía no'} · ${sc}/100</b><span>${ok} de ${rs.length} pruebas correctas · ${m} min · mínimo ${PASS}</span><ul class="s3tl">${rs.map(r=>`<li class="${r.pass?'ok':'bad'}">${r.pass?'✓':'✗'} ${esc(r.t)}</li>`).join('')}</ul>${pass?'<a class="btnl" href="#examen-11">Ir a la certificación</a>':'<span class="small">Corrige y vuelve a entregar: cuenta tu mejor calificación.</span>'}</div>`}}
 check()}

/* gancho para pruebas */
export const __fw={LAB,SOL,FAULTS,session,mkDev,run,vpn,flow,testRes,T_,IFN};
