/* PacketPath · Zona 14: labs de automatización (sin consola). Casos al azar.
   #automatiza · -a (TK-14001 el script de Netmiko) · -b (TK-14002 el JSON de la API) · -c (TK-14003 el playbook y sus corridas)
   · -t (TK-14050 revisión de cambios).
   Netmiko: ConnectHandler(**dict, username, password), send_command (lectura; use_textfsm=True → lista de dicts),
   send_config_set (lista de líneas de configuración), disconnect; device_type cisco_ios / aruba_aoscx / juniper_junos.
   Ansible: state merged agrega lo que falte; overridden deja exactamente la lista (borra las demás VLAN, salvo la 1);
   --check no cambia nada; un equipo inalcanzable sale "unreachable" y los demás siguen.
   Códigos HTTP (RFC 9110): 200, 201, 401, 403, 404. RESTCONF (RFC 8040): "/" del nombre de interfaz como %2F. */
const PASS=70;
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const P3=()=>window.PP3D||{get:()=>({}),open:()=>true,done:()=>{}};
const sfx=k=>{try{window.PPsfx&&window.PPsfx(k)}catch(e){}};
let SEED=Date.now()%2147483647;const rnd=n=>{SEED=(SEED*48271)%2147483647;return SEED%n};const pick=a=>a[rnd(a.length)];
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const jfmt=o=>{const one=v=>JSON.stringify(v).replace(/":/g,'": ').replace(/,"/g,', "');if(Array.isArray(o)||typeof o!=='object')return one(o);const ks=Object.keys(o);return'{\n'+ks.map(k=>{const v=o[k];if(Array.isArray(v)&&v.length)return`  "${k}": [\n${v.map(x=>'    '+one(x)).join(',\n')}\n  ]`;return`  "${k}": ${one(v)}`}).join(',\n')+'\n}'};
const opts=(good,bad)=>{const o=shuf([good,...bad]);return{opts:o,ans:o.indexOf(good)}};

/* ---------- Python / Netmiko ---------- */
const DEV=[['Catalyst 9300 (IOS XE)','cisco_ios'],['CX 6300 (AOS-CX)','aruba_aoscx'],['EX4300 (Junos)','juniper_junos']];
const ip=()=>`10.10.0.${11+rnd(80)}`;
function baseScript(o){const hosts=o.hosts||DEV.map(d=>[ip(),d[1],d[0]]);
 const L=['from netmiko import ConnectHandler','from getpass import getpass','',o.pw||'clave = getpass("Contraseña: ")','switches = [',
  ...hosts.flatMap(h=>[`    # ${h[2]}`,`    {"host": "${h[0]}", "device_type": "${h[1]}"},`]),']','','for sw in switches:'];
 const body=o.body||[`con = ConnectHandler(**sw, username="netadmin", password=clave)`,`salida = con.send_command("show version")`,`guardar(sw["host"], salida)`,`con.disconnect()`];
 if(o.noTry)L.push(...body.map(b=>'    '+b));else L.push('    try:',...body.map(b=>'        '+b),'    except Exception as e:','        print("FALLÓ", sw["host"], e)');
 return L}
const F=(L,m)=>L.findIndex(t=>t.includes(m));
const SCRIPTS=[
 {k:'dt',make(){const wrong=pick([['aruba_os',1],['cisco_ios',1],['aruba_osswitch',1],['cisco_ios',2]]);const hosts=DEV.map(d=>[ip(),d[1],d[0]]);hosts[wrong[1]][1]=wrong[0];const L=baseScript({hosts});const good=DEV[wrong[1]][1];
  return{task:'Inventario: guarda el <code>show version</code> de tres switches.',sym:`Dos switches salen bien; el ${DEV[wrong[1]][0].split(' (')[0]} da error de tiempo agotado esperando el prompt.`,L,key:[6+2*wrong[1]],fix:opts(`Cambiar el device_type de ese switch a "${good}"`,['Subir el tiempo de espera a 300 segundos','Quitar el try/except','Cambiar send_command por send_config_set']),why:`Netmiko usa el device_type para reconocer los prompts y comandos de cada sistema. ${DEV[wrong[1]][0]} es "${good}"; con "${wrong[0]}" espera otro prompt y se agota el tiempo.`}}},
 {k:'pw',make(){const L=baseScript({pw:`clave = "${pick(['Netc0rp2026!','Admin#2026','Monterrey.84'])}"`});
  return{task:'Inventario: guarda el <code>show version</code> de tres switches.',sym:'El script funciona. Seguridad lo rechazó en la revisión antes de subirlo a Git.',L,key:[3],fix:opts('Pedirla con getpass o leerla de un gestor de secretos',['Moverla a un archivo config.py aparte dentro del mismo repositorio','Codificarla en base64 dentro del script antes de subirlo','Ponerla en un comentario en lugar de una variable']),why:'La contraseña está escrita en el código: cualquiera con acceso al repositorio la tiene. Va con getpass, una variable de entorno o un gestor de secretos.'}}},
 {k:'try',make(){const L=baseScript({noTry:true});const n=2+rnd(2);
  return{task:'Respaldo nocturno de tres switches.',sym:`El switch ${n} estaba apagado por mantenimiento. El script se detuvo ahí con un error y ${n===2?'el 3 tampoco se respaldó':'se perdió su respaldo sin aviso claro'}.`,L,key:[F(L,'ConnectHandler(**')],fix:opts('Envolver la conexión en try/except y seguir con el siguiente',['Subir el timeout de ConnectHandler para esperar a que encienda','Quitar con.disconnect() para no cerrar la sesión antes','Sacar al switch apagado de la lista de forma permanente']),why:'Sin try/except, la excepción de ConnectHandler (equipo inalcanzable) detiene todo el ciclo. Con try/except se registra "FALLÓ" y el ciclo sigue.'}}},
 {k:'cfg',make(){const hosts=[0,1,2].map(()=>[ip(),'cisco_ios','Catalyst 9300 (IOS XE)']);const L=baseScript({hosts,body:[`con = ConnectHandler(**sw, username="netadmin", password=clave)`,`salida = con.send_command(["vlan 40", "name CAMARAS"])`,`guardar(sw["host"], salida)`,`con.disconnect()`]});
  return{task:'Crear la VLAN 40 (CAMARAS) en tres switches.',sym:'El script termina sin errores de conexión, pero la VLAN 40 no aparece en ningún switch.',L,key:[F(L,'send_command([')],fix:opts('Usar con.send_config_set(["vlan 40", "name CAMARAS"])',['Usar con.send_command("vlan 40") y luego con.send_command("name CAMARAS")','Agregar use_textfsm=True a send_command','Cambiar el device_type a cisco_xe']),why:'send_command es para comandos de lectura en modo privilegiado. Para configurar se usa send_config_set con la lista de líneas: entra a configuración, las manda y sale.'}}},
 {k:'loop',make(){const L=baseScript({body:[`con = ConnectHandler(**sw, username="netadmin", password=clave)`,`salida = con.send_command("show version")`,`guardar(switches["host"], salida)`,`con.disconnect()`]});
  return{task:'Inventario: guarda el <code>show version</code> de tres switches.',sym:'Los tres switches dicen "FALLÓ" con el error: list indices must be integers or slices, not str.',L,key:[F(L,'guardar(switches')],fix:opts('Usar sw["host"]: el switch del ciclo, no la lista completa',['Cambiar la lista de switches por un solo diccionario con todas las IP','Quitar el try/except para ver el error completo','Usar send_config_set en lugar de send_command']),why:'switches es la lista completa; dentro del ciclo cada elemento es sw, un diccionario. switches["host"] intenta leer una lista con una clave de texto.'}}},
 {k:'fsm',make(){const hosts=[0,1,2].map(()=>[ip(),'cisco_ios','Catalyst 9300 (IOS XE)']);const L=baseScript({hosts,body:[`con = ConnectHandler(**sw, username="netadmin", password=clave)`,`puertos = con.send_command("show interfaces status")`,`arriba = [p for p in puertos if p["status"] == "connected"]`,`print(sw["host"], len(arriba))`,`con.disconnect()`]});
  return{task:'Contar cuántos puertos están conectados en cada switch.',sym:'Los tres dicen "FALLÓ" con el error: string indices must be integers.',L,key:[F(L,'send_command("show interfaces')],fix:opts('Agregar use_textfsm=True a send_command',['Cambiar "connected" por "up" en la comparación del if','Usar send_config_set para leer el estado del puerto','Partir la salida con split() y comparar la columna 2']),why:'Sin TextFSM, send_command devuelve texto: el ciclo recorre letras, no puertos. Con use_textfsm=True (hay plantilla para show interfaces status) devuelve una lista de diccionarios con la clave "status".'}}}];
function caseScript(skip){const S=pick(SCRIPTS.filter(s=>!skip||!skip.has(s.k))),c=S.make();
 return{k:S.k,kind:'code',title:'El script de Netmiko',intro:`<b>Objetivo:</b> ${c.task}<br><b>Qué pasó:</b> ${c.sym}`,lines:c.L.map((t,i)=>({i,txt:t})),
  qs:[{id:'line',type:'line',label:'Toca la línea donde está el problema.',ans:c.key,why:'Línea clave: '+c.L[c.key[0]].trim()},{id:'fix',type:'pick',label:'¿Cómo lo arreglas?',opts:c.fix.opts,ans:c.fix.ans,why:c.why}]}}
function caseFill(){const d=pick(DEV),act=pick([['leer la tabla MAC','send_command'],['respaldar la configuración','send_command'],['cambiar la descripción de un puerto','send_config_set'],['agregar un servidor NTP','send_config_set']]);
 const q1=opts(d[1],DEV.filter(x=>x!==d).map(x=>x[1]).concat(['aruba_os']).slice(0,3)),q2=opts(act[1],['send_config_set','send_command','disconnect','getpass'].filter(x=>x!==act[1]).slice(0,3)),
 q3=opts('Con getpass, o de un gestor de secretos',['Escrita en el diccionario de cada switch','En una variable al inicio del script, en texto plano','En un archivo .txt junto al script']);
 return{kind:'fill',title:'Completa el script',intro:`Vas a escribir un script para <b>${act[0]}</b> en un <b>${d[0]}</b>.`,
  qs:[{id:'f1',type:'pick',label:`device_type para ${d[0]}`,opts:q1.opts,ans:q1.ans,why:`${d[0]} en Netmiko es "${d[1]}".`},
   {id:'f2',type:'pick',label:`Método para ${act[0]}`,opts:q2.opts,ans:q2.ans,why:act[1]==='send_command'?'Es lectura: send_command corre un comando y devuelve la salida.':'Es un cambio: send_config_set entra a configuración, manda las líneas y sale.'},
   {id:'f3',type:'pick',label:'¿De dónde sale la contraseña?',opts:q3.opts,ans:q3.ans,why:'Nunca escrita en el código ni en Git.'}]}}

/* ---------- APIs y JSON ---------- */
const DESC=['UPLINK-CORE','AP-SALA-3','IMPRESORA-P2','CAMARA-LOBBY','PC-RECEPCION','TELEFONO-101','SERVIDOR-NAS','LIBRE'];
function caseIf(){const n=6,names=shuf(DESC).slice(0,n),ports=shuf([1,2,3,4,5,6,7,8,9,10,11,12,24,48]).slice(0,n).sort((a,b)=>a-b).map(p=>`1/1/${p}`);
 const st=ports.map(()=>pick([['up','up'],['up','up'],['up','down'],['down','down']]));if(!st.some(s=>s[0]==='up'&&s[1]==='down'))st[rnd(n)]=['up','down'];if(!st.some(s=>s[0]==='down'))st[(st.findIndex(s=>s[0]==='up'&&s[1]==='down')+1)%n]=['down','down'];
 const data={};ports.forEach((p,i)=>data[p]={admin_state:st[i][0],link_state:st[i][1],description:names[i]});
 const bad=ports.filter((p,i)=>st[i][0]==='up'&&st[i][1]==='down'),off=ports.filter((p,i)=>st[i][0]==='down').length,qp=pick(ports);const q3=opts(data[qp].description,shuf(names.filter(x=>x!==data[qp].description)).slice(0,3));
 return{kind:'json',title:'Interfaces por la API de AOS-CX',intro:`Respuesta de <code>GET /rest/v10.13/system/interfaces?attributes=admin_state,link_state,description&depth=2</code> en un CX 6300, ya convertida con <code>datos = r.json()</code>.`,json:data,
  qs:[{id:'j1',type:'multi',label:'¿Qué puertos están habilitados pero sin enlace (revisar cable o equipo)?',opts:ports,ans:bad,why:`admin_state "up" y link_state "down": ${bad.join(', ')}.`},
   {id:'j2',type:'num',label:'¿Cuántos puertos están apagados administrativamente?',ans:off,tol:0,why:`admin_state "down": ${off}.`},
   {id:'j3',type:'pick',label:`datos["${qp}"]["description"] devuelve…`,opts:q3.opts,ans:q3.ans,why:`La clave "${qp}" y dentro "description": "${data[qp].description}".`}]}}
function caseVlans(){const V=shuf([[10,'DATOS'],[20,'VOZ'],[30,'INVITADOS'],[40,'CAMARAS'],[50,'IMPRESORAS'],[60,'IOT'],[99,'GESTION']]).slice(0,4+rnd(3)).sort((a,b)=>a[0]-b[0]);
 const data={count:V.length,next:null,results:V.map(v=>({vid:v[0],name:v[1],status:{value:'active'}}))};const i=rnd(V.length),tv=pick(V);
 const q1=opts(V[i][1],shuf(V.filter((x,j)=>j!==i).map(x=>x[1])).slice(0,3)),q3=opts(`datos["results"][${V.indexOf(tv)}]["vid"]`,[`datos["results"]["${tv[1]}"]`,`datos["vid"][${V.indexOf(tv)}]`,`datos[${V.indexOf(tv)}]["results"]["vid"]`]);
 return{kind:'json',title:'La fuente de verdad',intro:`Respuesta de <code>GET /api/ipam/vlans/?site=mty</code> de la fuente de verdad (NetBox), con <code>datos = r.json()</code>. Tu script va a crear en los switches las VLAN que vengan aquí.`,json:data,
  qs:[{id:'v1',type:'pick',label:`datos["results"][${i}]["name"] devuelve…`,opts:q1.opts,ans:q1.ans,why:`La lista empieza en 0: la posición ${i} es la VLAN ${V[i][0]}, "${V[i][1]}".`},
   {id:'v2',type:'num',label:'¿Cuántas VLAN creará el script (cuántos elementos tiene results)?',ans:V.length,tol:0,why:`results tiene ${V.length} elementos (y count lo confirma).`},
   {id:'v3',type:'pick',label:`¿Qué expresión devuelve el número de la VLAN ${tv[1]}?`,opts:q3.opts,ans:q3.ans,why:'results es una lista: se entra por posición y luego por la clave "vid".'}]}}
const CODES=[[200,'Bien: la respuesta trae los datos pedidos'],[201,'Creado: el recurso nuevo ya quedó en el equipo'],[401,'No autenticado: sin login o la sesión venció'],[403,'Autenticado, pero sin permiso'],[404,'El recurso no existe en esa URL']];
const SCEN=[[401,'Haces GET a /rest/v10.13/system/vlans en un CX sin haber hecho POST a /login.'],[404,'Pides GET /rest/v10.13/system/vlans/77 y la VLAN 77 no existe.'],[201,'POST a /rest/v10.13/system/vlans con {"id": 45, "name": "LAB"}, que no existía.'],[403,'Tu usuario de la API es de solo lectura y haces un PUT.'],[200,'GET /restconf/data/Cisco-IOS-XE-native:native/hostname con usuario válido.'],[401,'Tu script de AOS-CX dejó pasar horas entre peticiones y la sesión venció.']];
function caseRest(){const s=shuf(SCEN).slice(0,2),n=1+rnd(48),h=pick(['MTY-ACC1','MTY-CORE','GDL-ACC2']);
 const qs=s.map((x,j)=>{const o=opts(x[0]+' · '+CODES.find(c=>c[0]===x[0])[1],shuf(CODES.filter(c=>c[0]!==x[0])).slice(0,3).map(c=>c[0]+' · '+c[1]));return{id:'r'+j,type:'pick',label:x[1]+' ¿Qué código esperas?',opts:o.opts,ans:o.ans,why:`${x[0]}: ${CODES.find(c=>c[0]===x[0])[1].toLowerCase()}.`}});
 const u=opts(`…/interface/GigabitEthernet=1%2F0%2F${n}`,[`…/interface/GigabitEthernet=1/0/${n}`,`…/interface/GigabitEthernet=GigabitEthernet1%2F0%2F${n}`,`…/interface=GigabitEthernet%201%2F0%2F${n}`]);
 qs.push({id:'r2',type:'pick',label:`RESTCONF en IOS XE: URL para la interfaz GigabitEthernet1/0/${n}`,opts:u.opts,ans:u.ans,why:'En RESTCONF el "/" del nombre va codificado como %2F; si no, se confunde con la ruta.'});
 return{kind:'json',title:'Peticiones a la API',intro:`Tu script hace estas peticiones a los switches. Así contesta, por ejemplo, el GET de RESTCONF al hostname de ${h}:`,json:{'Cisco-IOS-XE-native:hostname':h},qs}}

/* ---------- Ansible ---------- */
const SWN=['MTY-P1-ACC1','MTY-P2-ACC1','MTY-P3-ACC1','MTY-P4-ACC1','MTY-P5-ACC1','MTY-P6-ACC1'];
function casePlay(mode){mode=mode||pick(['merged','merged','check']);
 if(mode==='over'){const keep=[[10,'DATOS'],[20,'VOZ'],[40,'CAMARAS']],extra=shuf([[30,'INVITADOS'],[60,'IOT'],[99,'GESTION'],[50,'IMPRESORAS'],[70,'PROVEEDOR']]).slice(0,2+rnd(2)).sort((a,b)=>a[0]-b[0]);
  const have=[[1,'default'],...keep.slice(0,2),...extra].sort((a,b)=>a[0]-b[0]),del=extra.map(v=>String(v[0]));
  const o=opts('No: borraría VLAN en uso; usar merged',['Sí: overridden solo agrega lo que falta en el switch','Sí: con --diff y --check se aplica sin riesgo','Sí: overridden respeta las VLAN que tienen puertos']);
  return{kind:'play',title:'Un state que borra',intro:`El switch <b>${SWN[2]}</b> tiene hoy estas VLAN: ${have.map(v=>`<code>${v[0]} ${v[1]}</code>`).join(' ')}.<br>Un compañero propone este playbook para "agregar la 40":`,
   code:`- name: VLAN de cámaras\n  hosts: ${SWN[2]}\n  gather_facts: false\n  tasks:\n    - cisco.ios.ios_vlans:\n        config:\n${keep.map(v=>`          - vlan_id: ${v[0]}\n            name: ${v[1]}`).join('\n')}\n        state: overridden`,
   qs:[{id:'o1',type:'multi',label:'¿Qué VLAN borraría este playbook?',opts:have.filter(v=>v[0]!==1).map(v=>String(v[0])),ans:del,why:`overridden deja exactamente la lista (la VLAN 1 no se borra): se irían ${del.join(', ')}.`},
    {id:'o2',type:'pick',label:'¿Lo aprobarías?',opts:o.opts,ans:o.ans,why:'Para agregar una VLAN se usa merged. overridden solo cuando la lista es la fuente de verdad completa, y siempre con --check --diff antes.'}]}}
 const n=5,sw=SWN.slice(0,n),st=sw.map(()=>pick(['falta','ok','ok','nombre','falta']));if(!st.includes('ok'))st[0]='ok';if(!st.includes('falta'))st[1]='falta';const down=rnd(3)===0?rnd(n):-1;
 const desc={falta:'no tiene la VLAN 40',ok:'ya tiene la VLAN 40 "CAMARAS"',nombre:'tiene la VLAN 40 pero con nombre "VIDEO"'};
 const chg=sw.filter((s,i)=>i!==down&&st[i]!=='ok');const check=mode==='check';
 return{kind:'play',title:check?'Primera corrida con --check':'El playbook de la VLAN 40',intro:`Inventario del grupo <code>acceso</code>:<ul class="atinv">${sw.map((s,i)=>`<li><b>${s}</b> · ${i===down?'apagado por mantenimiento (no contesta)':desc[st[i]]}</li>`).join('')}</ul>Se corre <code>ansible-playbook vlan40.yml${check?' --check --diff':''}</code>:`,
  code:`- name: VLAN de cámaras\n  hosts: acceso\n  gather_facts: false\n  tasks:\n    - name: Asegurar VLAN 40\n      cisco.ios.ios_vlans:\n        config:\n          - vlan_id: 40\n            name: CAMARAS\n        state: merged`,
  qs:[{id:'p1',type:'multi',label:'¿Qué equipos reportan changed?',opts:sw,ans:chg,why:`changed donde falta la VLAN o el nombre es otro: ${chg.join(', ')||'ninguno'}. Donde ya está igual: ok.${down>=0?` ${sw[down]} sale unreachable y los demás siguen.`:''}`},
   check?{id:'p2',type:'num',label:'¿En cuántos switches existe la VLAN 40 "CAMARAS" después de esta corrida?',ans:st.filter(s=>s==='ok').length,tol:0,why:'--check solo simula: no cambió nada. Siguen solo los que ya la tenían.'}
    :{id:'p2',type:'num',label:'Se corre otra vez enseguida, sin que nadie toque nada. ¿Cuántos changed?',ans:0,tol:0,why:'merged es idempotente: la segunda corrida da ok en los que ya quedaron.'}]}}

/* ---------- revisión de cambios ---------- */
const RISK=[['scope','Alcance','Los 84 switches a la vez, en paralelo','Canario: 1 de laboratorio, 1 de producción, 10, y luego el resto'],
 ['bk','Respaldo','No se menciona','El script guarda la configuración de cada equipo antes de tocarlo'],
 ['sim','Simulación','No se hizo','Se corrió con --check --diff y se revisó el resultado'],
 ['rev','Revisión','Lo aprobó quien lo escribió','Pull request revisado por otra persona'],
 ['rb','Reversa','"Si falla, lo vemos"','Playbook de reversa probado en laboratorio'],
 ['win','Horario','Viernes 18:00, fuera de ventana','Martes 23:00, en ventana aprobada'],
 ['post','Verificación','Ninguna; se revisa si alguien se queja','Post check automático: puertos conectados y vecinos iguales que antes; si no, alto'],
 ['sec','Credenciales','Contraseña escrita en el inventario','Ansible Vault']];
function caseReview(){const nb=rnd(2)===0?0:1+rnd(3),bad=new Set(shuf(RISK).slice(0,nb).map(r=>r[0]));const what=pick(['cambiar el servidor NTP','agregar la VLAN 40 (CÁMARAS)','quitar Telnet y dejar solo SSH','cambiar la comunidad de traps por SNMPv3']);
 const o=opts(nb?'No: regresarlo con observaciones':'Sí: está listo',[nb?'Sí: está listo':'No: regresarlo con observaciones']);
 return{kind:'rev',title:'Revisión de cambio',intro:`<b>Solicitud:</b> ${what} en los 84 switches de acceso con Ansible.`,table:`<div class="mnrows">${RISK.map(r=>`<div class="mnrow"><b>${r[1]}</b><span>${esc(bad.has(r[0])?r[2]:r[3])}</span></div>`).join('')}</div>`,
  qs:[{id:'c1',type:'pick',label:'¿Lo apruebas?',opts:o.opts,ans:o.ans,why:nb?'Tiene puntos que pueden multiplicar un error en toda la red.':'Respaldo, simulación, revisión, canario, reversa, ventana, verificación y secretos cifrados: listo.'},
   {id:'c2',type:'multi',label:'Marca los puntos que hay que corregir (ninguno si está listo).',opts:RISK.map(r=>r[1]),ans:RISK.filter(r=>bad.has(r[0])).map(r=>r[1]),why:nb?'A corregir: '+RISK.filter(r=>bad.has(r[0])).map(r=>r[1]).join(', ')+'.':'Ninguno.'}]}}

/* ---------- labs ---------- */
const two=(f)=>()=>{const u=new Set(),o=[];while(o.length<2){const c=f(u);u.add(c.k);o.push(c)}return o};
const LAB={a:{id:'at14a',tid:'TK-14001',t:'Completa el script',story:'Scripts de Netmiko que alguien del equipo escribió. Lee el objetivo y lo que pasó, toca la línea del problema y elige el arreglo.',gen:()=>[...two(caseScript)(),caseFill()]},
 b:{id:'at14b',tid:'TK-14002',t:'Lee el JSON de la API',story:'Respuestas reales de APIs de red ya convertidas a Python. Lee los datos por su nombre y su posición.',gen:()=>shuf([caseIf(),caseVlans(),caseRest()])},
 c:{id:'at14c',tid:'TK-14003',t:'El playbook y sus corridas',story:'Antes de correr un playbook, un buen ingeniero predice qué va a pasar. Predice changed, ok y lo que se borraría.',gen:()=>shuf([casePlay('merged'),casePlay('check'),casePlay('over')])},
 t:{id:'at14t',tid:'TK-14050',t:'Revisión de cambios: ¿lo apruebas?',story:'Eres quien revisa los cambios automatizados del equipo. Cuatro casos: aprueba solo lo que está listo.',gen:()=>shuf([caseReview(),caseReview(),caseScript(),pick([caseIf,caseVlans,()=>casePlay()])()])}};

function grade(c,ans){return c.qs.map(q=>{const a=ans[q.id];let ok=false;if(q.type==='num'){const v=parseFloat(String(a??'').replace(',','.'));ok=!isNaN(v)&&Math.abs(v-q.ans)<=q.tol}else if(q.type==='pick')ok=a!=null&&+a===q.ans;else if(q.type==='multi'){const s=new Set(a||[]);ok=q.ans.length===s.size&&q.ans.every(x=>s.has(x))}else ok=a!=null&&q.ans.includes(+a);return{q,ok}})}

/* ---------- interfaz ---------- */
function head(crumb,h1,p){return`<header class="band hero"><div class="in"><p class="crumb">${crumb}</p><h1>${h1}</h1>${p?`<p>${p}</p>`:''}</div></header>`}
const ORDER=['a','b','c','t'];
export function mount(view,arg){if(arg&&LAB[arg]&&view.dataset.at===arg&&view.querySelector('.mncase'))return;view.dataset.at='';if(arg&&LAB[arg])return lab(view,arg);index(view)}
function index(view){const P=P3(),got=P.get();view.innerHTML=head('<a href="#mapa">Mi red</a> / Zona 14','Labs de automatización','Scripts, APIs y playbooks como los que revisa un equipo de red real. Cada vez que entras, los casos cambian.')+
 `<div class="lecw"><div class="clgrid">${ORDER.map(k=>{const L=LAB[k],sc=got[L.id],open=P.open(L.id);return`<div class="card cli"><span class="tid">${L.tid}${open?'':' · 🔒'}</span><b>${esc(L.t)}</b><span class="small">${sc!=null?(sc>=PASS?'✓ ':'✗ ')+sc+'/100':'Sin intentar'}</span><span class="clact">${open?`<a class="btnl" href="#automatiza-${k}">Empezar</a>`:'<span class="small">Se abre en tu mapa, en orden</span>'}</span></div>`}).join('')}</div></div>`}
function lab(view,k){const P=P3(),L=LAB[k];if(!P.open(L.id)){view.innerHTML=head('<a href="#automatiza">Labs de automatización</a>','🔒 Todavía no se abre','Este ticket se abre cuando llegas a él en tu mapa de la Zona 14.')+'<div class="lecw"><div class="card"><a class="btn" href="#mapa">Ir a mi mapa</a></div></div>';return}
 SEED=(Date.now()%2147483646)+1;const cases=L.gen();let i=0,okParts=0,allParts=0,streak=0;const res=[];view.dataset.at=k;
 function show(){const c=cases[i],ans={};
  view.innerHTML=head(`<a href="#automatiza">Labs de automatización</a> / ${L.tid}`,esc(L.t),i===0?L.story:'')+
  `<div class="lecw"><div class="card mncase"><div class="cprog" aria-label="Avance: caso ${i+1} de ${cases.length}">${cases.map((_,j)=>`<i class="${res[j]||(j===i?'cur':'')}"></i>`).join('')}${streak>1?`<span class="cstreak">🔥 ×${streak}</span>`:''}</div><p class="tid">Caso ${i+1} de ${cases.length} · ${esc(c.title)}</p><p>${c.intro}</p>${c.table||''}
   ${c.json?`<pre class="code atjson">${esc(jfmt(c.json))}</pre>`:''}${c.code?`<pre class="code atjson">${esc(c.code)}</pre>`:''}
   ${c.lines?`<div class="mnlog atcode" role="radiogroup" aria-label="Líneas del script">${c.lines.map(l=>`<button type="button" class="mnl" data-line="${l.i}" role="radio" aria-checked="false"${l.txt.trim()?'':' tabindex="-1"'}><span class="atn">${l.i+1}</span>${esc(l.txt)||' '}</button>`).join('')}</div>`:''}
   <div class="mnqs">${c.qs.map(q=>q.type==='num'?`<label class="mnq"><b>${esc(q.label)}</b><input type="text" inputmode="numeric" data-q="${q.id}" autocomplete="off" autocorrect="off" placeholder="Ej. 3"></label>`:q.type==='pick'?`<fieldset class="mnq"><legend><b>${esc(q.label)}</b></legend>${q.opts.map((o,j)=>`<label class="mnopt"><input type="radio" name="${q.id}" value="${j}"> ${esc(o)}</label>`).join('')}</fieldset>`:q.type==='multi'?`<fieldset class="mnq"><legend><b>${esc(q.label)}</b></legend>${q.opts.map(o=>`<label class="mnopt"><input type="checkbox" name="${q.id}" value="${esc(o)}"> ${esc(o)}</label>`).join('')}</fieldset>`:`<p class="mnq"><b>${esc(q.label)}</b> <span class="small" id="sel-${q.id}">Sin seleccionar</span></p>`).join('')}</div>
   <div class="cta"><button class="btnl" id="mngo">Revisar</button></div><div id="mnres"></div></div></div>`;
  view.querySelectorAll('[data-line]').forEach(b=>b.onclick=()=>{view.querySelectorAll('[data-line]').forEach(x=>{x.classList.remove('on');x.setAttribute('aria-checked','false')});b.classList.add('on');b.setAttribute('aria-checked','true');ans.line=b.dataset.line;const s=view.querySelector('#sel-line');if(s)s.textContent='Línea '+(+b.dataset.line+1)});
  view.querySelector('#mngo').onclick=()=>{for(const q of c.qs){if(q.type==='num')ans[q.id]=view.querySelector(`[data-q="${q.id}"]`).value;else if(q.type==='pick'){const r=view.querySelector(`input[name="${q.id}"]:checked`);ans[q.id]=r?r.value:null}else if(q.type==='multi')ans[q.id]=[...view.querySelectorAll(`input[name="${q.id}"]:checked`)].map(x=>x.value)}
   const G=grade(c,ans);okParts+=G.filter(g=>g.ok).length;allParts+=G.length;const all=G.every(g=>g.ok);sfx(all?'ok':'bad');res[i]=all?'ok':G.some(g=>g.ok)?'mid':'bad';streak=all?streak+1:0;{const pd=view.querySelectorAll('.cprog i')[i];if(pd)pd.className=res[i]}
   view.querySelectorAll('input,[data-line]').forEach(x=>x.disabled=true);view.querySelector('#mngo').remove();
   if(c.lines)for(const ix of G.find(g=>g.q.type==='line').q.ans)view.querySelector(`[data-line="${ix}"]`).classList.add('key');
   const last=i===cases.length-1;view.querySelector('#mnres').innerHTML=`<p class="cverd ${res[i]}">${all?(streak>1?`¡Perfecto! Racha de ${streak} casos 🔥`:'¡Perfecto! Todo bien en este caso.'):res[i]==='mid'?`Casi: ${G.filter(g=>g.ok).length} de ${G.length}. Lee por qué abajo.`:'Este se fue. Lee la explicación: el siguiente sale mejor.'}</p><ul class="fwtests">${G.map(g=>`<li class="${g.ok?'ok':'bad'}"><b>${g.ok?'✓':'✗'} ${esc(g.q.label)}</b><ol><li>${esc(g.q.why)}</li></ol></li>`).join('')}</ul><div class="cta"><button class="btnl" id="mnnext">${last?'Ver calificación':'Siguiente caso →'}</button></div>`;
   view.querySelector('#mnnext').onclick=()=>{if(!last){i++;show();scrollTo(0,0);return}finish()}};}
 function finish(){const sc=Math.round(100*okParts/allParts),pass=sc>=PASS;P.done(L.id,sc);sfx(pass?'win':'bad');const nx=ORDER[ORDER.indexOf(k)+1];
  view.innerHTML=head(`<a href="#automatiza">Labs de automatización</a> / ${L.tid}`,pass?'¡Aprobado!':'Todavía no','')+`<div class="lecw"><div class="card"><div class="s3win${pass?'':' s3fail'}"><b>Calificación: ${sc}/100</b><span>${okParts} de ${allParts} respuestas correctas · mínimo ${PASS}</span>${pass&&nx?`<a class="btnl" href="#automatiza-${nx}">Siguiente: ${esc(LAB[nx].t)}</a>`:''}${pass&&!nx?'<a class="btnl" href="#examen-14">Ir a la certificación</a>':''}<a class="btn" href="#automatiza-${k}" id="mnagain">Otros casos</a><a class="btn" href="#mapa">Volver al mapa</a></div></div></div>`;
  view.querySelector('#mnagain').onclick=e=>{e.preventDefault();view.dataset.at='';lab(view,k)};scrollTo(0,0)}
 show()}

export const __at={LAB,caseScript,caseFill,caseIf,caseVlans,caseRest,casePlay,caseReview,grade,SCRIPTS};
