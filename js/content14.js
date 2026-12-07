/* PacketPath · Zona 13: Monitoreo y operación.
   Verificado: SNMP (agente UDP 161, traps/informs UDP 162); SNMPv3 con USM (noAuthNoPriv, authNoPriv, authPriv) y VACM;
   ifHCInOctets/ifHCOutOctets (IF-MIB, contadores de 64 bits) frente a ifInOctets (32 bits: a 1 Gbps se desborda en ~34 s).
   Cisco IOS XE: snmp-server group … v3 priv [access], snmp-server user … v3 auth sha … priv aes 128 … (el usuario no aparece
   en running-config: show snmp user), snmp-server host … version 3 priv …, logging trap / logging host,
   monitor session N source|destination interface. AOS-CX: snmp-server vrf (SNMP viene apagado), snmpv3 user … auth sha
   auth-pass plaintext … priv aes priv-pass plaintext …, snmp-server host … trap version v3 user …, mirror session.
   Junos: snmp v3 usm local-engine user … authentication-sha / privacy-aes128, vacm security-to-group y access … read-view,
   snmp view … oid … include, system syslog host … any info, forwarding-options analyzer.
   Syslog: severidades 0-7 (RFC 5424). Mensajes Cisco reales: %LINK-3-UPDOWN, %LINEPROTO-5-UPDOWN, %SW_MATM-4-MACFLAP_NOTIF,
   %PM-4-ERR_DISABLE, %SPANTREE-2-BLOCK_BPDUGUARD, %SYS-5-CONFIG_I. Wireshark: filtro dhcp (antes bootp), tcp.analysis.*. */
(function(){
var EJ=function(t,h){return '<div class="ejr"><p class="ejh">Ejemplo resuelto · '+t+'</p>'+h+'</div>'};

Object.assign(LES,{
'm1':{id:'o13-1',lv:13,t:'Qué medir en una red y cómo',
 story:'Todas las tardes alguien escribe "el Internet está lento". Beto pregunta "¿desde cuándo?, ¿a quién?, ¿cuánto?" y nadie sabe. Lupita: "Si no lo medimos, cada queja es una opinión. Quiero datos antes de comprar más ancho de banda."',
 body:['Monitorear no es tener una pantalla con luces verdes. Es poder contestar con datos <strong>qué pasó, cuándo, a quién y por qué</strong>, y enterarte antes que los usuarios.',
  '<h3>Lo que se mide</h3><table><tr><th>Qué</th><th>Cómo se ve</th><th>Te dice</th></tr><tr><td><strong>Disponibilidad</strong></td><td>Ping, estado de interfaces, traps de enlace</td><td>¿Está arriba?</td></tr><tr><td><strong>Utilización</strong></td><td>Contadores de bytes de cada interfaz</td><td>¿Cuánto se usa el enlace?</td></tr><tr><td><strong>Errores y descartes</strong></td><td>CRC, errores de entrada, descartes de salida</td><td>Cable o puerto malo, o congestión</td></tr><tr><td><strong>Calidad</strong></td><td>Latencia, pérdida y jitter con sondas</td><td>¿Se siente bien? Clave para voz y video</td></tr><tr><td><strong>Salud del equipo</strong></td><td>CPU, memoria, temperatura, fuentes, ventiladores</td><td>¿Se va a caer?</td></tr><tr><td><strong>Eventos</strong></td><td>Syslog y traps</td><td>Qué cambió y cuándo</td></tr><tr><td><strong>Flujos</strong></td><td>NetFlow, IPFIX o sFlow</td><td><em>Quién</em> usa el ancho de banda y en qué</td></tr></table>',
  '<h3>Cómo llegan los datos</h3><ul class="pasos"><li><strong>Polling:</strong> la plataforma pregunta cada 1 a 5 minutos (SNMP). Sencillo y universal.</li><li><strong>Push de eventos:</strong> el equipo avisa en el momento (traps SNMP y syslog).</li><li><strong>Telemetría en streaming:</strong> el equipo manda sus contadores cada pocos segundos (gNMI y similares). Es lo que usan las redes grandes hoy.</li><li><strong>Flujos:</strong> resúmenes de cada conversación (origen, destino, puerto, bytes).</li></ul>',
  '<h3>Línea base y umbrales</h3><p>Un número solo no dice nada: 60 % en un enlace puede ser normal a las 11 y raro a las 3 de la mañana. Primero mides lo <strong>normal</strong> (la línea base) y luego alertas cuando algo se sale de eso <strong>de forma sostenida</strong>, por ejemplo más de 80 % durante 10 minutos, no por un pico de un segundo.</p>',
  EJ('el Internet lento de las tardes','<p>La gráfica del uplink a Internet muestra 98 % de 15:00 a 17:00 y descartes de salida en la misma hora. Los flujos dicen quién: el respaldo de un servidor hacia la nube empieza a las 15:00. No hacía falta más ancho de banda: se movió el respaldo a la noche y se limitó su velocidad. Las quejas desaparecieron.</p>'),
  'Juega abajo: ¿qué medición te lo dice?'],
 fig:'mon13',
 real:'<h3>Así lo ves en la vida real</h3><p>Las plataformas de monitoreo (comerciales o libres) hacen todas lo mismo: descubren los equipos, les preguntan por SNMP, reciben syslog y traps, guardan el historial y te muestran gráficas y alertas. Lo que distingue a un buen equipo de operación no es la herramienta: es tener línea base, alertas que se atienden y el historial para contestar "¿desde cuándo?".</p>',
 quiz:[
  {q:'"Está lento" y el enlace marca 98 % con descartes de salida',o:['Congestión en ese enlace','Un cable con CRC','Un equipo sin energía','Un problema de DNS'],a:0,why:'Lleno y tirando paquetes.'},
  {q:'¿Qué te dice quién está usando el ancho de banda?',o:['Flujos: NetFlow, IPFIX o sFlow','El ping a la puerta de enlace','La temperatura del switch','El nombre del equipo'],a:0,why:'Origen, destino, puerto y bytes.'},
  {q:'Errores CRC que suben en un puerto',o:['Cable, conector o puerto en mal estado','Congestión normal del enlace','Demasiadas VLAN en el troncal','El DHCP está lento'],a:0,why:'Capa física.'},
  {q:'¿Cuál es un método de push de eventos?',o:['Traps SNMP y syslog','Polling cada 5 minutos','Un ping manual','Revisar la gráfica'],a:0,why:'El equipo avisa.'},
  {q:'¿Para qué sirve la línea base?',o:['Saber qué es normal antes de alertar','Calcular el subnetting','Elegir el root bridge','Cambiar la VLAN nativa'],a:0,why:'Lo normal cambia por hora.'},
  {q:'Buen umbral de alerta de utilización',o:['Más de 80 % sostenido 10 minutos','Cualquier pico de 1 segundo','Siempre que pase de 10 %','Nunca alertar de utilización'],a:0,why:'Sostenido, no picos.'},
  {q:'Latencia, pérdida y jitter son clave para…',o:['Voz y video','El nombre del equipo','El plan de VLAN','La contraseña SSH'],a:0,why:'Calidad percibida.'},
  {q:'Telemetría en streaming…',o:['El equipo manda sus contadores cada pocos segundos','La plataforma pregunta cada hora','Solo sirve para Wi-Fi','Reemplaza al cableado'],a:0,why:'Push frecuente.'},
  {q:'Descartes de salida altos y utilización baja',o:['Ráfagas o buffers chicos: revisa con más detalle','Todo está perfecto: no hay congestión','Seguro es el DNS de los usuarios','Un cable cortado en ese puerto'],a:0,why:'Microrráfagas.'},
  {q:'¿Qué contesta un buen monitoreo?',o:['Qué pasó, cuándo, a quién y por qué','Solo si el equipo prende','Cuánto costó el equipo','Quién lo instaló'],a:0,why:'Datos, no opiniones.'}],
 exp:{q:'Con tus palabras: ¿qué mides en una red, cómo llegan los datos y cuándo alertas?',
  ideas:['Disponibilidad, utilización, errores y descartes, calidad, salud del equipo, eventos y flujos','Polling con SNMP, push con traps y syslog, telemetría en streaming y flujos','Primero una línea base de lo normal','Alertas por algo sostenido que pide acción, no por picos'],
  short:['qué','cómo','línea base','alertas'],
  kw:[['utiliz','errores','disponib','flujo','salud'],['snmp','syslog','trap','telemetr','netflow'],['linea base','normal','base'],['sostenid','umbral','pico','alerta']],
  fix:['Mido disponibilidad, utilización, errores y descartes, calidad (latencia, pérdida, jitter), salud del equipo, eventos y flujos.','Los datos llegan por polling con SNMP, por push con traps y syslog, por telemetría en streaming y por flujos.','Primero saco una línea base de lo que es normal en cada hora.','Alerto cuando algo se sale de lo normal de forma sostenida y requiere acción, no por un pico.'],
  mine:'Mido si está arriba, cuánto se usa cada enlace, los errores y descartes, la calidad (latencia, pérdida y jitter), la salud del equipo, los eventos y los flujos para saber quién usa el ancho de banda. Los datos llegan por SNMP preguntando cada pocos minutos, por traps y syslog cuando algo pasa, por telemetría en streaming en redes grandes y por NetFlow o sFlow. Antes de alertar saco una línea base de lo normal y solo alerto cuando algo se sale de forma sostenida y alguien tiene que hacer algo.',
  model:'Disponibilidad, utilización, errores/descartes, calidad, salud, eventos, flujos. Polling SNMP, traps/syslog, streaming, NetFlow. Línea base + umbral sostenido.'},
 def:[['Línea base','Comportamiento normal de una métrica a lo largo del día y la semana.',''],['Polling','La plataforma pregunta al equipo cada cierto tiempo.',''],['NetFlow / IPFIX / sFlow','Registros de conversaciones para saber quién usa la red.','RFC 7011']]},

'm2':{id:'o13-2',lv:13,t:'SNMPv3 y los contadores: calcular la utilización',
 story:'La plataforma de monitoreo no grafica el switch nuevo. Pepe Toño: "Le puse la comunidad public, como siempre". Beto, serio: "public viaja en texto claro y cualquiera la conoce. Vamos con SNMPv3. Y ya que estamos, te enseño de dónde salen esos porcentajes de las gráficas."',
 body:['<strong>SNMP</strong> es la forma estándar de leer los contadores de un equipo. La plataforma (el <em>manager</em>) pregunta al equipo (el <em>agente</em>) por <strong>UDP 161</strong>; el equipo manda avisos (<em>traps</em> o <em>informs</em>) al <strong>UDP 162</strong> de la plataforma. Cada dato tiene un identificador numérico (<strong>OID</strong>) definido en una <strong>MIB</strong>.',
  '<h3>Las versiones</h3><table><tr><th>Versión</th><th>Seguridad</th><th>Úsala</th></tr><tr><td>v1 / v2c</td><td>Una "comunidad" que viaja en <strong>texto claro</strong> (la clásica es public)</td><td>Solo si no hay otra opción, de solo lectura y con ACL</td></tr><tr><td><strong>v3</strong></td><td>Usuarios con <strong>autenticación</strong> (SHA) y <strong>cifrado</strong> (AES). Niveles: noAuthNoPriv, authNoPriv, <strong>authPriv</strong></td><td>Siempre, con authPriv</td></tr></table>',
  '<h3>Calcular la utilización</h3><p>El equipo no te da "porcentaje": te da un <strong>contador de bytes</strong> que solo crece. Lo lees dos veces y calculas:</p><p><code>bits por segundo = (lectura2 − lectura1) × 8 ÷ segundos entre lecturas</code><br><code>utilización % = bits por segundo ÷ velocidad del puerto × 100</code></p><p>Usa los contadores de <strong>64 bits</strong> (<code>ifHCInOctets</code> / <code>ifHCOutOctets</code>). Los de 32 bits (<code>ifInOctets</code>) llegan a 4,294,967,295 y vuelven a cero: a 1 Gbps eso pasa en unos <strong>34 segundos</strong>, y con lecturas cada 5 minutos la gráfica miente.</p>',
  EJ('el uplink de 1 Gbps','<p>Dos lecturas de <code>ifHCOutOctets</code> con 300 s de diferencia: 4,180,000,000,000 y 4,191,250,000,000. Diferencia: 11,250,000,000 bytes × 8 = 90,000,000,000 bits ÷ 300 s = <strong>300 Mbps</strong>. En un puerto de 1 Gbps: <strong>30 %</strong>.</p>'),
  '<h3>Configuración, de lado a lado</h3><table class="stack"><tr><th>Cisco IOS XE</th><th>Aruba AOS-CX</th><th>Juniper Junos</th></tr><tr><td><code>ip access-list standard NMS</code><br><code> permit 192.168.50.12</code><br><code>snmp-server group MON v3 priv access NMS</code><br><code>snmp-server user monitor MON v3 auth sha … priv aes 128 …</code><br><code>snmp-server host 192.168.50.12 version 3 priv monitor</code><br><code>snmp-server enable traps</code><br><small>El usuario no aparece en running-config: revísalo con <code>show snmp user</code>.</small></td><td><code>snmp-server vrf default</code><br><code>snmpv3 user monitor auth sha auth-pass plaintext … priv aes priv-pass plaintext …</code><br><code>snmp-server host 192.168.50.12 trap version v3 user monitor</code><br><code>snmp-server snmpv3-only</code><br><small>En AOS-CX, SNMP viene apagado hasta que lo habilitas en una VRF.</small></td><td><code>set snmp v3 usm local-engine user monitor authentication-sha authentication-password …</code><br><code>set snmp v3 usm local-engine user monitor privacy-aes128 privacy-password …</code><br><code>set snmp v3 vacm security-to-group security-model usm security-name monitor group MON</code><br><code>set snmp v3 vacm access group MON default-context-prefix security-model usm security-level privacy read-view ALL</code><br><code>set snmp view ALL oid 1 include</code></td></tr></table>',
  'Juega abajo: calcula la utilización.'],
 fig:'snmp13',
 real:'<h3>Así lo ves en la vida real</h3><p>Cuando una gráfica muestra picos absurdos (300 % en un puerto de 1 Gbps) o caídas a cero cada pocos minutos, casi siempre es la plataforma leyendo contadores de 32 bits. Cambia el sensor a los contadores HC. Y si la plataforma no ve el equipo con SNMPv3, revisa en este orden: que SNMP esté habilitado (y en la VRF correcta en AOS-CX), la ACL, el usuario y que el nivel (authPriv) y los algoritmos coincidan en los dos lados.</p>',
 quiz:[
  {q:'¿Por qué puerto pregunta la plataforma al equipo?',o:['UDP 161','UDP 162','TCP 22','UDP 514'],a:0,why:'Traps al 162.'},
  {q:'¿Qué problema tiene SNMPv2c?',o:['La comunidad viaja en texto claro','No funciona con switches','Es más lento que v3','Solo sirve para Wi-Fi'],a:0,why:'Sin cifrado.'},
  {q:'Nivel de seguridad recomendado en SNMPv3',o:['authPriv','noAuthNoPriv','authNoPriv','v2c'],a:0,why:'Autenticación y cifrado.'},
  {q:'Δ de 7,500,000,000 bytes en 300 s, ¿cuántos Mbps?',o:['200 Mbps','25 Mbps','2,000 Mbps','60 Mbps'],a:0,why:'7.5e9 × 8 ÷ 300 = 200e6.'},
  {q:'200 Mbps en un puerto de 1 Gbps',o:['20 %','2 %','200 %','50 %'],a:0,why:'200 ÷ 1000.'},
  {q:'¿Qué contador usas en enlaces de 1 Gbps o más?',o:['ifHCInOctets (64 bits)','ifInOctets (32 bits)','sysUpTime','ifIndex'],a:0,why:'El de 32 bits se desborda.'},
  {q:'¿En cuánto tiempo se desborda un contador de 32 bits a 1 Gbps?',o:['Unos 34 segundos','Unos 34 días','Nunca','Una hora'],a:0,why:'2³² × 8 ÷ 10⁹ ≈ 34 s.'},
  {q:'Cisco: ¿dónde ves los usuarios SNMPv3?',o:['show snmp user','show running-config','show users','show snmp community'],a:0,why:'No salen en running-config.'},
  {q:'AOS-CX: la plataforma no ve el switch por SNMP',o:['Habilitar SNMP en la VRF con snmp-server vrf','Cambiar la VLAN nativa del uplink','Reiniciar el NTP del switch','Poner el puerto de gestión en trunk'],a:0,why:'Viene apagado.'},
  {q:'Las traps llegan a la plataforma por…',o:['UDP 162','UDP 161','TCP 179','UDP 123'],a:0,why:'Notificaciones.'}],
 exp:{q:'Con tus palabras: ¿cómo configurarías SNMP de forma segura y cómo calculas la utilización de un puerto?',
  ideas:['SNMPv3 con authPriv: SHA y AES, nunca v2c con public','Restringido con ACL a la plataforma y de solo lectura','Utilización: diferencia de contadores × 8 ÷ segundos ÷ velocidad × 100','Con contadores HC de 64 bits, porque los de 32 se desbordan rápido'],
  short:['v3','acl','fórmula','64 bits'],
  kw:[['v3','authpriv','sha','aes'],['acl','lectura','plataforma','restring'],['× 8','x 8','*8','segundos','diferencia','bits'],['64','hc','desbord','32']],
  fix:['Uso SNMPv3 con authPriv: autenticación SHA y cifrado AES; nunca v2c con public.','Lo restrinjo con una ACL a la IP de la plataforma y solo de lectura.','Leo el contador dos veces: diferencia × 8 ÷ segundos es bps; entre la velocidad × 100 es el porcentaje.','Uso los contadores ifHC de 64 bits porque los de 32 se desbordan en segundos.'],
  mine:'Configuro SNMPv3 con nivel authPriv, autenticación SHA y cifrado AES, un usuario de solo lectura y una ACL que solo deje preguntar a la plataforma; nada de v2c con public. Para la utilización leo el contador de bytes dos veces: la diferencia por 8 entre los segundos que pasaron me da los bits por segundo, y eso entre la velocidad del puerto por 100 es el porcentaje. Siempre con los contadores ifHC de 64 bits, porque los de 32 se desbordan en unos 34 segundos a 1 Gbps.',
  model:'SNMPv3 authPriv (SHA+AES), solo lectura, ACL. UDP 161/162. bps = Δoctets×8/Δt; % = bps/velocidad×100. Contadores ifHC 64 bits.'},
 def:[['SNMP','Protocolo para leer contadores y recibir avisos de los equipos (UDP 161 y 162).','RFC 3411'],['OID / MIB','Identificador de cada dato / el "diccionario" que los define.',''],['ifHCInOctets','Contador de 64 bits de bytes recibidos por una interfaz.','RFC 2863']]},

'm3':{id:'o13-3',lv:13,t:'Syslog: lo que el equipo te está diciendo',
 story:'A las 10:42 se cayó la red del piso 3 por seis minutos y regresó sola. Dirección quiere saber qué pasó. Beto abre el servidor de syslog: 4,000 líneas en esos seis minutos. "La respuesta está ahí. El truco es no leer la línea más ruidosa, sino la primera."',
 body:['Cada equipo va escribiendo lo que le pasa. <strong>Syslog</strong> manda esos mensajes a un servidor central donde se guardan, se buscan y se correlacionan. Con la hora sincronizada por NTP puedes reconstruir un incidente segundo a segundo en varios equipos.',
  '<h3>Las 8 severidades (de la más grave a la menos)</h3><table><tr><th>#</th><th>Nombre</th><th>Ejemplo</th></tr><tr><td>0</td><td>Emergency</td><td>El equipo no puede funcionar</td></tr><tr><td>1</td><td>Alert</td><td>Acción inmediata (por ejemplo, temperatura crítica)</td></tr><tr><td>2</td><td>Critical</td><td>Falla de una fuente; puerto bloqueado por BPDU guard</td></tr><tr><td>3</td><td>Error</td><td>Una interfaz cambió a down</td></tr><tr><td>4</td><td>Warning</td><td>Puerto en err-disable; MAC moviéndose entre puertos</td></tr><tr><td>5</td><td>Notice</td><td>Cambio de configuración; protocolo de línea up/down</td></tr><tr><td>6</td><td>Informational</td><td>Eventos normales</td></tr><tr><td>7</td><td>Debug</td><td>Solo mientras depuras: genera muchísimo</td></tr></table><p class="small">Al servidor normalmente se manda hasta informational (6). Debug nunca se deja encendido.</p>',
  '<h3>Leer un mensaje de Cisco</h3><p><code>%LINK-3-UPDOWN: Interface GigabitEthernet1/0/24, changed state to down</code> → instalación (<em>facility</em>) LINK, severidad 3, nombre del evento UPDOWN. Algunos que vas a ver mucho:</p><ul class="pasos"><li><code>%SW_MATM-4-MACFLAP_NOTIF</code>: una MAC "brinca" entre dos puertos. Casi siempre es un <strong>bucle</strong>.</li><li><code>%PM-4-ERR_DISABLE</code> con <code>%SPANTREE-2-BLOCK_BPDUGUARD</code>: alguien conectó un switch en un puerto de usuario y BPDU guard lo apagó.</li><li><code>%SYS-5-CONFIG_I: Configured from console by …</code>: alguien cambió la configuración. Si justo después empiezan los problemas, ya tienes una pista.</li><li><code>%LINEPROTO-5-UPDOWN</code> que sube y baja muchas veces: un enlace inestable (<em>flapping</em>), revisa errores CRC.</li></ul>',
  '<h3>Configuración, de lado a lado</h3><table class="stack"><tr><th>Cisco IOS XE</th><th>Aruba AOS-CX</th><th>Juniper Junos</th></tr><tr><td><code>service timestamps log datetime msec localtime show-timezone</code><br><code>logging host 192.168.50.11</code><br><code>logging trap informational</code></td><td><code>logging 192.168.50.11 severity info</code></td><td><code>set system syslog host 192.168.50.11 any info</code></td></tr></table>',
  EJ('las 10:42 del piso 3','<p>Ordenado por hora: 10:41:58 <code>%SYS-5-CONFIG_I</code> por el usuario de un técnico en ACC3; 10:42:03 primer <code>%SW_MATM-4-MACFLAP_NOTIF</code>; después cientos de mensajes de MAC flap y la CPU al 100 %; 10:48 el técnico desconecta un cable y todo regresa. Causa: en el cambio se quitó el spanning tree de dos puertos que estaban conectados entre sí. Las 4,000 líneas eran el síntoma; la primera, la causa.</p>'),
  'Juega abajo: ¿qué severidad es?'],
 fig:'log13',
 real:'<h3>Así lo ves en la vida real</h3><p>Cuando investigues, filtra por el equipo y una ventana de tiempo, ordena por hora y busca el <strong>primer</strong> evento fuera de lo normal: un cambio de configuración, un enlace que cayó, un error de hardware. Lo que viene después suele ser consecuencia. Por eso la hora tiene que coincidir en todos los equipos: sin NTP no hay "primero".</p>',
 quiz:[
  {q:'¿Cuál es la severidad más grave?',o:['0 Emergency','7 Debug','3 Error','5 Notice'],a:0,why:'0 es lo peor.'},
  {q:'%SW_MATM-4-MACFLAP_NOTIF repetido en varios puertos',o:['Probable bucle de capa 2','Un cambio de contraseña','Un respaldo nocturno','Un AP sin PoE'],a:0,why:'La MAC brinca.'},
  {q:'%PM-4-ERR_DISABLE con BPDU guard',o:['Conectaron un switch en un puerto de usuario','El enlace a Internet se cayó','Se venció el certificado del switch','Falta configurar NTP en el switch'],a:0,why:'BPDU guard lo apagó.'},
  {q:'%SYS-5-CONFIG_I justo antes del problema',o:['Alguien cambió la configuración: primera pista','Es ruido normal y se puede ignorar','El equipo se reinició sin razón','Una falla de hardware en la fuente'],a:0,why:'Correlación.'},
  {q:'¿Hasta qué severidad mandas normalmente al servidor?',o:['Informational (6)','Debug (7) siempre','Solo Emergency (0)','Ninguna'],a:0,why:'Debug genera demasiado.'},
  {q:'¿Por qué hace falta NTP para leer logs?',o:['Para saber qué pasó primero en varios equipos','Para cifrar los logs en el camino','Para que el syslog use TCP 514','No hace falta si hay un solo servidor'],a:0,why:'Hora común.'},
  {q:'%LINEPROTO-5-UPDOWN cada pocos segundos',o:['Enlace inestable: revisa CRC y el cable','Es normal en enlaces de fibra','Hay un bucle seguro en la red','Falta una VLAN en el troncal'],a:0,why:'Flapping.'},
  {q:'En %LINK-3-UPDOWN, ¿qué es el 3?',o:['La severidad','El número de puerto','La VLAN','El número de intento'],a:0,why:'Facility-severidad-nombre.'},
  {q:'Juniper: mandar logs desde informational',o:['set system syslog host X any info','logging host X','logging X severity info','set syslog debug'],a:0,why:'Facility any, nivel info.'},
  {q:'4,000 líneas en 6 minutos: ¿cuál lees primero?',o:['La primera fuera de lo normal','La que más se repite','La última','La más larga'],a:0,why:'Causa, no síntoma.'}],
 exp:{q:'Con tus palabras: ¿cómo investigas un incidente con syslog?',
  ideas:['Los logs van a un servidor central con la hora sincronizada por NTP','Filtro por equipo y ventana de tiempo, ordeno por hora','Busco el primer evento fuera de lo normal (cambio, enlace caído), no el más ruidoso','Reconozco mensajes: MAC flap = bucle, err-disable/BPDU guard, CONFIG_I = cambio'],
  short:['central','filtrar','primero','mensajes'],
  kw:[['servidor','central','ntp','hora'],['filtr','ventana','ordeno','equipo'],['primer','causa','ruido','síntoma'],['flap','bucle','err-disable','config_i','bpdu']],
  fix:['Los logs se mandan a un servidor central y todos los equipos tienen la hora por NTP.','Filtro por equipo y por ventana de tiempo y ordeno por hora.','Busco el primer evento fuera de lo normal; lo que sigue suele ser consecuencia.','Reconozco los mensajes: MAC flap indica bucle, err-disable con BPDU guard, CONFIG_I indica un cambio.'],
  mine:'Los equipos mandan sus logs a un servidor central y todos tienen la hora sincronizada por NTP. Cuando hay un incidente filtro por los equipos involucrados y la ventana de tiempo, ordeno por hora y busco el primer evento fuera de lo normal: un cambio de configuración, un enlace que cayó o un error de hardware. Lo que viene después, aunque sea lo más ruidoso, suele ser consecuencia. Y conozco los mensajes clave: MAC flap es casi siempre un bucle, err-disable con BPDU guard es un switch donde no debía, CONFIG_I es alguien cambiando algo.',
  model:'Servidor central + NTP. Filtrar equipo/ventana, ordenar, primer evento anómalo. MACFLAP = bucle; ERR_DISABLE/BPDUGUARD; CONFIG_I = cambio; severidades 0-7, mandar hasta 6.'},
 def:[['Syslog','Mensajes de eventos que los equipos mandan a un servidor central.','RFC 5424'],['Severidad','Qué tan grave es un mensaje, de 0 (emergencia) a 7 (debug).',''],['Correlación','Relacionar eventos de varios equipos por la hora para encontrar la causa.','']]},

'm4':{id:'o13-4',lv:13,t:'Leer una captura con Wireshark',
 story:'"El sistema de nómina no abre desde Ventas, desde Finanzas sí." Ping funciona, la ruta está bien, el firewall dice que permite. Beto: "Cuando todo dice que está bien, deja de opinar y captura. Los paquetes no mienten."',
 body:['Una <strong>captura</strong> guarda cada paquete que pasa por una interfaz para verlos uno por uno. Es la prueba definitiva: muestra lo que <em>realmente</em> pasó, no lo que debería pasar.',
  '<h3>Dónde capturar</h3><p>En la PC del usuario si puedes instalar Wireshark. Si no, en el switch: un <strong>puerto espejo</strong> (SPAN) copia el tráfico de un puerto hacia otro donde conectas tu laptop.</p><table class="stack"><tr><th>Cisco IOS XE</th><th>Aruba AOS-CX</th><th>Juniper Junos</th></tr><tr><td><code>monitor session 1 source interface Gi1/0/5 both</code><br><code>monitor session 1 destination interface Gi1/0/48</code></td><td><code>mirror session 1</code><br><code> source interface 1/1/5 both</code><br><code> destination interface 1/1/48</code><br><code> enable</code></td><td><code>set forwarding-options analyzer CAP input ingress interface ge-0/0/5.0</code><br><code>set forwarding-options analyzer CAP input egress interface ge-0/0/5.0</code><br><code>set forwarding-options analyzer CAP output interface ge-0/0/47.0</code></td></tr></table>',
  '<h3>Filtros de visualización que más usarás</h3><table><tr><td><code>ip.addr == 192.168.10.57</code></td><td>Todo lo de esa IP</td></tr><tr><td><code>tcp.port == 443</code></td><td>Un puerto</td></tr><tr><td><code>dns</code> · <code>dhcp</code> · <code>arp</code> · <code>icmp</code></td><td>Un protocolo (en versiones viejas, DHCP era <code>bootp</code>)</td></tr><tr><td><code>tcp.flags.syn == 1 &amp;&amp; tcp.flags.ack == 0</code></td><td>Intentos de conexión</td></tr><tr><td><code>tcp.analysis.retransmission</code></td><td>Retransmisiones: algo se está perdiendo</td></tr></table>',
  '<h3>Los patrones que resuelven el 80 %</h3><table><tr><th>Ves</th><th>Significa</th></tr><tr><td>DHCP Discover y nunca Offer</td><td>No llega al servidor: relay, VLAN o DHCP snooping</td></tr><tr><td>ARP "Who has" sin respuesta</td><td>El destino (o el gateway) no está en esa VLAN o está apagado</td></tr><tr><td>Consulta DNS sin respuesta, o NXDOMAIN</td><td>El servidor DNS no contesta, o el nombre no existe</td></tr><tr><td>SYN, SYN, SYN… sin SYN-ACK</td><td>Algo en el camino lo bloquea en silencio (firewall, ACL) o el servidor no tiene ruta de regreso</td></tr><tr><td>SYN y responde RST</td><td>Llegaste al servidor, pero nadie escucha en ese puerto</td></tr><tr><td>Retransmisiones y ACK duplicados</td><td>Se pierden paquetes: congestión o un enlace con errores</td></tr></table>',
  EJ('la nómina que no abre desde Ventas','<p>Captura en la PC de Ventas con <code>ip.addr == 192.168.50.30</code>: tres SYN al puerto 443 del servidor, sin respuesta. En Finanzas sí hay SYN-ACK. El firewall permitía, pero el servidor de nómina tenía una ruta vieja hacia 192.168.10.0/24 que apuntaba a otro lado: sus respuestas nunca regresaban. La captura en el servidor lo confirmó: llegaba el SYN y salía el SYN-ACK por el camino equivocado.</p>'),
  'Juega abajo: ¿qué dice la captura?'],
 fig:'cap13',
 real:'<h3>Así lo ves en la vida real</h3><p>Una captura contiene datos sensibles: contraseñas sin cifrar, nombres, correos. Pide autorización antes de capturar, captura solo lo necesario (un filtro de captura por IP o puerto), guarda el archivo en un lugar controlado y bórralo al terminar el caso.</p>',
 quiz:[
  {q:'¿Para qué sirve un puerto espejo (SPAN)?',o:['Copiar el tráfico de un puerto a otro para capturarlo','Duplicar el ancho de banda del puerto','Juntar dos puertos en un LAG','Bloquear un bucle de capa 2'],a:0,why:'Para analizar.'},
  {q:'SYN repetidos sin SYN-ACK',o:['Algo bloquea en silencio o no hay ruta de regreso','El servidor tiene ese puerto cerrado','El DNS no resuelve el nombre','La conexión funciona bien'],a:0,why:'Nadie contesta.'},
  {q:'SYN y el servidor responde RST',o:['Nadie escucha en ese puerto','Un firewall lo bloqueó en silencio','Se perdió en el camino','El cable está mal'],a:0,why:'Llegó, pero cerrado.'},
  {q:'DHCP Discover sin Offer',o:['No llega al servidor: relay, VLAN o snooping','El DNS falla','El puerto está en err-disable','La IP está duplicada'],a:0,why:'DORA incompleto.'},
  {q:'Filtro para ver todo lo de 192.168.10.57',o:['ip.addr == 192.168.10.57','host 192.168.10.57 only','ip = 192.168.10.57','tcp.ip 192.168.10.57'],a:0,why:'Sintaxis de visualización.'},
  {q:'Muchas retransmisiones y ACK duplicados',o:['Pérdida de paquetes en el camino','El nombre no existe','El puerto está cerrado','Falta el gateway'],a:0,why:'Congestión o errores.'},
  {q:'ARP "Who has 192.168.10.1?" sin respuesta',o:['El gateway no está en esa VLAN o no responde','El DNS no resuelve el gateway','El servidor cerró el puerto 443','Es normal: ARP no siempre responde'],a:0,why:'Capa 2.'},
  {q:'Respuesta DNS NXDOMAIN',o:['El nombre no existe','El servidor DNS está caído','Hay pérdida','El firewall bloquea'],a:0,why:'Sí contestó: no existe.'},
  {q:'Juniper: hacia dónde manda la copia el analyzer',o:['output interface','input ingress interface','destination vlan','monitor session'],a:0,why:'Puerto de salida.'},
  {q:'Antes de capturar en producción…',o:['Pide autorización y captura solo lo necesario','Captura todo una semana','Comparte el archivo con todos','Desactiva el cifrado'],a:0,why:'Datos sensibles.'}],
 exp:{q:'Con tus palabras: ¿cuándo y cómo usas una captura, y qué patrones buscas?',
  ideas:['Cuando todo "dice" estar bien: la captura muestra lo que realmente pasó','En la PC o con un puerto espejo en el switch, con autorización','Filtros como ip.addr, tcp.port, dns, dhcp, arp y retransmisiones','Patrones: SYN sin respuesta, RST, DHCP sin Offer, ARP sin respuesta, DNS sin respuesta, retransmisiones'],
  short:['cuándo','dónde','filtros','patrones'],
  kw:[['realmente','prueba','todo dice','paquetes'],['espejo','span','mirror','analyzer','autoriz'],['ip.addr','tcp.port','dns','filtro'],['syn','rst','offer','arp','retransm']],
  fix:['Capturo cuando todo dice estar bien y el problema sigue: los paquetes muestran lo que realmente pasó.','Capturo en la PC o con un puerto espejo en el switch, con autorización y solo lo necesario.','Uso filtros como ip.addr, tcp.port, dns, dhcp, arp y tcp.analysis.retransmission.','Busco patrones: SYN sin SYN-ACK, RST, DHCP sin Offer, ARP sin respuesta, DNS sin respuesta y retransmisiones.'],
  mine:'Capturo cuando las configuraciones dicen que todo está bien y el problema sigue, porque los paquetes muestran lo que de verdad pasa. Lo hago en la PC o con un puerto espejo en el switch, con autorización y solo con lo necesario. Uso filtros como ip.addr, tcp.port, dns, dhcp o arp, y busco patrones conocidos: SYN sin respuesta es un bloqueo silencioso o un regreso que falla; RST es que nadie escucha en el puerto; DHCP sin Offer es que no llega al servidor; ARP sin respuesta es un problema de capa 2; y las retransmisiones son pérdida.',
  model:'Captura = prueba. PC o SPAN/mirror/analyzer con autorización. Filtros ip.addr, tcp.port, dns, dhcp, arp. SYN sin SYN-ACK, RST, Discover sin Offer, ARP sin reply, DNS, retransmisiones.'},
 def:[['Captura','Registro de los paquetes que pasan por una interfaz.',''],['SPAN / mirror','Copia del tráfico de un puerto hacia otro para analizarlo.',''],['Retransmisión','Segmento TCP enviado de nuevo porque no llegó su confirmación.','']]},

'm5':{id:'o13-5',lv:13,t:'Operar: alertas que sirven, capacidad e incidentes',
 story:'El canal de alertas tiene 600 mensajes al día y nadie los lee. El jueves, entre tanto ruido, pasó desapercibida la alerta de "fuente 1 falló" en el CORE. El viernes falló la fuente 2. Lupita: "Tener alertas no sirve si nadie les cree."',
 body:['Operar una red es convertir datos en decisiones a tiempo. Tres cosas separan a un equipo de operación bueno de uno que solo apaga incendios: <strong>alertas que se atienden</strong>, <strong>planeación de capacidad</strong> y un <strong>proceso de incidentes</strong>.',
  '<h3>Alertas que sirven</h3><ul class="pasos"><li><strong>Cada alerta pide una acción.</strong> Si nadie tiene que hacer nada, no es alerta: es un dato para un reporte.</li><li><strong>Severidad clara:</strong> crítica (despierta a alguien), alta (horario laboral), informativa (reporte).</li><li><strong>Sin duplicados:</strong> si cae el CORE, una alerta del CORE, no 300 de los equipos detrás.</li><li><strong>Ventanas de mantenimiento:</strong> lo que vas a apagar a propósito no debe alertar.</li><li><strong>Revisión mensual:</strong> la alerta que nadie atiende se ajusta o se elimina.</li></ul>',
  '<h3>Capacidad</h3><p>Para planear se usa el <strong>percentil 95</strong> de la utilización: ignora el 5 % de los picos más altos y te dice el uso real "en horas ocupadas". Una regla práctica: cuando el p95 de un enlace pasa de <strong>70 %</strong> de forma sostenida, empieza a planear el crecimiento (con la tendencia, no cuando ya está al 100 %).</p>',
  '<h3>Incidentes</h3><table><tr><th>Paso</th><th>Qué haces</th></tr><tr><td>Detectar</td><td>Ojalá por el monitoreo y no por la queja del usuario</td></tr><tr><td>Clasificar</td><td>Impacto (cuántos, qué servicio) y urgencia</td></tr><tr><td>Mitigar</td><td>Restablecer el servicio primero (un rollback, un desvío), la causa raíz después</td></tr><tr><td>Comunicar</td><td>Avisos cortos y con hora del siguiente aviso</td></tr><tr><td>Post-mortem</td><td>Línea de tiempo, causa raíz, acciones para que no se repita. Sin culpables.</td></tr></table><p>Las métricas que se siguen: <strong>MTTD</strong> (tiempo para detectar) y <strong>MTTR</strong> (tiempo para restablecer).</p>',
  EJ('las 600 alertas al día','<p>Se revisaron las alertas de un mes: el 80 % eran "interfaz de usuario down" (las PCs se apagan cada noche). Se quitaron de los puertos de acceso y se dejaron en uplinks, servidores y AP. Las alertas de hardware (fuentes, ventiladores, temperatura) pasaron a crítica con aviso por teléfono. Quedaron 15 al día, y todas se atienden.</p>'),
  'Juega abajo: ¿alerta o reporte?'],
 fig:'ops13',
 real:'<h3>Así lo ves en la vida real</h3><p>El post-mortem más útil es el que se escribe la misma semana, con la línea de tiempo sacada del syslog y del monitoreo (con hora exacta, gracias a NTP) y con 2 o 3 acciones concretas con responsable y fecha. Si las acciones nunca se hacen, el mismo incidente regresa.</p>',
 quiz:[
  {q:'Una alerta sin acción asociada…',o:['Es un dato para reporte, no una alerta','Debe sonar más fuerte para que la vean','Se manda a todo el equipo por si acaso','Es la más importante del tablero'],a:0,why:'Ruido.'},
  {q:'Cae el CORE y llegan 300 alertas de equipos detrás',o:['Falta deduplicar: debe ser una sola alerta','Es lo correcto','Hay 300 fallas distintas','Hay que apagar el monitoreo'],a:0,why:'Correlación.'},
  {q:'¿Qué indica el percentil 95?',o:['El uso real en horas ocupadas, sin el 5 % de picos','El pico máximo absoluto del mes','El promedio de todo el mes','La velocidad nominal del puerto'],a:0,why:'Para capacidad.'},
  {q:'¿Cuándo empiezas a planear crecer un enlace?',o:['Cuando el p95 pasa de ~70 % sostenido','Cuando llega a 100 %','Nunca','Cada vez que hay un pico'],a:0,why:'Con margen.'},
  {q:'En un incidente, lo primero es…',o:['Restablecer el servicio','Encontrar al culpable','Escribir el post-mortem','Cambiar de proveedor'],a:0,why:'Mitigar primero.'},
  {q:'MTTR mide…',o:['El tiempo para restablecer el servicio','El tiempo para comprar un equipo','La utilización media','La temperatura'],a:0,why:'Mean time to restore.'},
  {q:'Un buen post-mortem es…',o:['Sin culpables, con línea de tiempo y acciones','Un regaño documentado al responsable','Opcional y solo para el jefe','Solo la causa raíz en una línea'],a:0,why:'Aprender.'},
  {q:'"Interfaz de usuario down" cada noche',o:['No debe alertar: las PCs se apagan','Debe despertar al NOC','Es una falla crítica','Hay que cambiar el switch'],a:0,why:'Comportamiento normal.'},
  {q:'Falla una de dos fuentes del CORE',o:['Alerta crítica: la redundancia se perdió','Informativa: sigue funcionando','Ignorar hasta que falle la otra','Solo en el reporte mensual'],a:0,why:'Un paso de la caída.'},
  {q:'¿Para qué sirven las ventanas de mantenimiento en el monitoreo?',o:['Que lo planeado no genere alertas','Desactivar SNMP para siempre','Cambiar contraseñas','Acelerar el polling'],a:0,why:'Sin falsas alarmas.'}],
 exp:{q:'Con tus palabras: ¿cómo diseñas las alertas, planeas la capacidad y manejas un incidente?',
  ideas:['Cada alerta pide una acción; severidades claras; sin duplicados; ventanas de mantenimiento','Capacidad con el percentil 95 y planear cuando pasa de ~70 % sostenido','Incidente: detectar, clasificar, mitigar primero, comunicar','Post-mortem sin culpables con línea de tiempo y acciones; medir MTTD y MTTR'],
  short:['alertas','capacidad','incidente','post-mortem'],
  kw:[['accion','severidad','duplic','manten'],['95','percentil','70','capacidad'],['mitig','restablec','comunic','clasific'],['post','culpa','linea de tiempo','mttr']],
  fix:['Cada alerta debe pedir una acción, con severidad clara, sin duplicados y con ventanas de mantenimiento.','Para capacidad uso el percentil 95 y planeo crecer cuando pasa de alrededor de 70 % sostenido.','En un incidente detecto, clasifico, restablezco el servicio primero y comunico con horario.','Después hago un post-mortem sin culpables, con línea de tiempo y acciones, y sigo MTTD y MTTR.'],
  mine:'Diseño alertas que piden una acción, con severidades claras, sin duplicados y con ventanas de mantenimiento, y cada mes quito o ajusto las que nadie atiende. Para capacidad uso el percentil 95 de cada enlace y empiezo a planear cuando pasa de alrededor de 70 % de forma sostenida, viendo la tendencia. En un incidente detecto, clasifico por impacto, restablezco el servicio primero y comunico con la hora del siguiente aviso; después hago un post-mortem sin culpables con la línea de tiempo y acciones con responsable, y mido MTTD y MTTR para mejorar.',
  model:'Alertas accionables, severidad, deduplicación, mantenimiento, revisión. p95 > ~70 % → planear. Detectar, clasificar, mitigar, comunicar, post-mortem sin culpables. MTTD/MTTR.'},
 def:[['Percentil 95','Valor que deja abajo el 95 % de las mediciones; se usa para capacidad.',''],['MTTD / MTTR','Tiempo medio para detectar / para restablecer.',''],['Post-mortem','Análisis de un incidente sin culpables, con causa y acciones.','']]}
});

Object.assign(VOCAB,{
 'm1':[['Baseline','línea base'],['Threshold','umbral'],['Polling','sondeo periódico'],['Streaming telemetry','telemetría en streaming'],['Flow records','registros de flujos'],['Output drops','descartes de salida']],
 'm2':[['Manager / agent','plataforma / agente'],['OID / MIB','identificador / diccionario de datos'],['Community string','comunidad (v1/v2c)'],['authPriv','autenticación y cifrado'],['Counter wrap','desborde del contador'],['Trap / inform','aviso sin / con confirmación']],
 'm3':[['Severity','severidad'],['Facility','instalación'],['Mnemonic','nombre del evento'],['Flapping','subir y bajar repetido'],['Correlation','correlación'],['Root cause','causa raíz']],
 'm4':[['Packet capture','captura de paquetes'],['SPAN / port mirroring','puerto espejo'],['Display filter','filtro de visualización'],['Three-way handshake','SYN, SYN-ACK, ACK'],['Reset (RST)','cierre de conexión'],['Retransmission','retransmisión']],
 'm5':[['Alert fatigue','fatiga de alertas'],['95th percentile','percentil 95'],['Capacity planning','planeación de capacidad'],['Incident','incidente'],['Post-mortem','análisis posterior'],['MTTR','tiempo medio para restablecer']]
});

Object.assign(ALT,{
 'o13-1':{fig:'Vuelve al juego: cada síntoma tiene la medición que lo explica.',analog:'Monitorear una red es como el tablero de un coche: velocidad (utilización), temperatura (salud), luz de aceite (alertas) y el historial del taller (eventos). Sin tablero, te enteras cuando el coche ya se detuvo.',guide:['¿Qué mides?','¿Cómo llegan los datos?','¿Qué es la línea base?','¿Cuándo alertas?']},
 'o13-2':{fig:'Vuelve al juego: diferencia × 8 ÷ segundos ÷ velocidad.',analog:'El contador de bytes es como el odómetro de un coche: no te dice la velocidad, pero si lo lees dos veces y sabes cuánto tiempo pasó, la calculas. Y si el odómetro solo tiene 5 dígitos, da la vuelta a cero y te confunde: por eso se usan los de 64 bits.',guide:['¿Por qué no v2c?','¿Qué es authPriv?','¿Cómo calculas la utilización?','¿Por qué 64 bits?']},
 'o13-3':{fig:'Vuelve al juego: 0 es lo más grave, 7 lo menos.',analog:'Leer syslog es como revisar las cámaras después de un robo: hay horas de grabación, pero te importa el momento en que alguien abrió la puerta. Todo lo demás es la consecuencia.',guide:['¿Qué son las severidades?','¿Cómo lees un mensaje?','¿Qué mensajes conoces?','¿Por qué el primero y no el más ruidoso?']},
 'o13-4':{fig:'Vuelve al juego: cada patrón tiene un significado.',analog:'Una captura es la grabación de la llamada: no importa lo que cada quien diga que pasó, ahí se oye quién habló, quién no contestó y quién colgó.',guide:['¿Cuándo capturas?','¿Dónde?','¿Qué filtros usas?','¿Qué patrones reconoces?']},
 'o13-5':{fig:'Vuelve al juego: si nadie tiene que hacer nada, no es alerta.',analog:'Una alarma de coche que suena cada vez que pasa un camión termina ignorada, y el día del robo nadie voltea. Las alertas igual: pocas, claras y que siempre signifiquen algo.',guide:['¿Qué hace útil una alerta?','¿Cómo planeas capacidad?','¿Qué pasos sigue un incidente?','¿Qué lleva un post-mortem?']}
});

window.FIGDATA=window.FIGDATA||{};
Object.assign(window.FIGDATA,{
 mon13:{type:'pick',title:'¿Qué medición te lo dice?',items:[
  {q:'¿Quién se está comiendo el enlace a Internet?',o:['Flujos (NetFlow/sFlow)','Ping','Temperatura'],a:0,why:'Origen, destino y bytes.'},
  {q:'¿La voz se escucha entrecortada?',o:['Pérdida y jitter','Utilización del mes','Nombre del equipo'],a:0,why:'Calidad.'},
  {q:'¿El cable del puerto 12 está dañado?',o:['Errores CRC','Descartes de salida','Flujos'],a:0,why:'Capa física.'},
  {q:'¿Desde cuándo está lento?',o:['Historial de utilización','Un ping ahora','El syslog de hoy'],a:0,why:'Línea base.'},
  {q:'¿Se va a sobrecalentar el CORE?',o:['Salud: temperatura y ventiladores','Utilización','DNS'],a:0,why:'Hardware.'},
  {q:'¿Quién cambió la configuración ayer?',o:['Syslog / eventos','Contadores de bytes','Latencia'],a:0,why:'CONFIG_I.'}]},
 snmp13:{type:'pick',title:'Calcula la utilización',items:[
  {q:'Δ 3,750,000,000 bytes en 300 s en 1 Gbps',o:['10 %','1 %','37 %'],a:0,why:'3.75e9×8/300 = 100 Mbps.'},
  {q:'Δ 37,500,000,000 bytes en 300 s en 10 Gbps',o:['10 %','100 %','1 %'],a:0,why:'1 Gbps de 10.'},
  {q:'Δ 18,750,000,000 bytes en 300 s en 1 Gbps',o:['50 %','5 %','18 %'],a:0,why:'500 Mbps.'},
  {q:'Δ 1,125,000,000 bytes en 60 s en 1 Gbps',o:['15 %','1.5 %','11 %'],a:0,why:'150 Mbps.'},
  {q:'La gráfica marca 340 % en un puerto de 1 Gbps',o:['Contador de 32 bits desbordado','Es real','El puerto es de 10 Gbps'],a:0,why:'Usa HC.'},
  {q:'Nivel de SNMPv3 para producción',o:['authPriv','noAuthNoPriv','authNoPriv'],a:0,why:'SHA + AES.'}]},
 log13:{type:'pick',title:'¿Qué severidad es?',items:[
  {q:'%LINK-3-UPDOWN',o:['3 Error','5 Notice','7 Debug'],a:0,why:'El número del medio.'},
  {q:'%SYS-5-CONFIG_I',o:['5 Notice','3 Error','0 Emergency'],a:0,why:'Cambio de configuración.'},
  {q:'%SW_MATM-4-MACFLAP_NOTIF',o:['4 Warning','6 Informational','1 Alert'],a:0,why:'Posible bucle.'},
  {q:'%SPANTREE-2-BLOCK_BPDUGUARD',o:['2 Critical','5 Notice','7 Debug'],a:0,why:'BPDU guard.'},
  {q:'¿Qué severidad no dejas encendida?',o:['7 Debug','6 Informational','3 Error'],a:0,why:'Genera muchísimo.'},
  {q:'¿La más grave?',o:['0 Emergency','7 Debug','4 Warning'],a:0,why:'0 es lo peor.'}]},
 cap13:{type:'pick',title:'¿Qué dice la captura?',items:[
  {q:'SYN, SYN, SYN al 443 sin respuesta',o:['Bloqueo silencioso o sin ruta de regreso','Puerto cerrado','DNS'],a:0,why:'Nadie contesta.'},
  {q:'SYN → RST, ACK',o:['Nadie escucha en ese puerto','Firewall en silencio','Pérdida'],a:0,why:'Llegó y cerró.'},
  {q:'DHCP Discover × 4, sin Offer',o:['No llega al servidor (relay, VLAN, snooping)','DNS','ARP'],a:0,why:'DORA incompleto.'},
  {q:'Standard query A nomina.netcorp.local → No such name',o:['El nombre no existe en el DNS','El DNS está caído','Firewall'],a:0,why:'NXDOMAIN.'},
  {q:'ARP Who has 192.168.10.1? × 5 sin respuesta',o:['El gateway no responde en esa VLAN','DNS','Puerto cerrado'],a:0,why:'Capa 2.'},
  {q:'TCP Retransmission y Dup ACK en ráfagas',o:['Pérdida de paquetes','Nombre inexistente','Puerto cerrado'],a:0,why:'Congestión o errores.'}]},
 ops13:{type:'pick',title:'¿Alerta o reporte?',items:[
  {q:'Falla la fuente 1 del CORE',o:['Alerta crítica','Reporte'],a:0,why:'Perdiste redundancia.'},
  {q:'PC de usuario apagada por la noche',o:['Nada (ni alerta)','Alerta crítica'],a:0,why:'Normal.'},
  {q:'Uplink a Internet al 95 % durante 20 min',o:['Alerta alta','Reporte mensual'],a:0,why:'Sostenido y con impacto.'},
  {q:'p95 del mes del uplink: 72 %',o:['Reporte de capacidad: planear','Alerta crítica'],a:0,why:'Tendencia.'},
  {q:'El CORE cae y los 40 switches detrás "desaparecen"',o:['Una alerta del CORE','40 alertas'],a:0,why:'Deduplicar.'},
  {q:'Reinicio programado en la ventana del sábado',o:['Silenciado por mantenimiento','Alerta crítica'],a:0,why:'Planeado.'}]}
});

var it=function(id,t,h){return{id:id,t:t,h:h}},d3=function(id,t,h){return{id:id,t:t,h:h,d3:true}};
LEVELS[13]={n:13,t:'Monitoreo y operación',d:'Medir de verdad: SNMPv3 y contadores, syslog, capturas con Wireshark, alertas que se atienden, capacidad e incidentes. Labs de análisis como en un NOC real, con casos al azar.',items:[
 it('o13-1','Qué medir en una red y cómo','#leccion-m1'),it('o13-2','SNMPv3 y los contadores: calcular la utilización','#leccion-m2'),d3('mn13a','Lab NOC: calcula la utilización','#monitoreo-a'),it('o13-3','Syslog: lo que el equipo te está diciendo','#leccion-m3'),d3('mn13b','Lab NOC: el log del incidente','#monitoreo-b'),it('o13-4','Leer una captura con Wireshark','#leccion-m4'),d3('mn13c','Lab NOC: lee la captura','#monitoreo-c'),it('o13-5','Operar: alertas que sirven, capacidad e incidentes','#leccion-m5'),d3('mn13t','Turno de guardia: casos mezclados','#monitoreo-t'),
 {id:'x13',t:'Certificación de la Zona 13',h:'#examen-13',exam:true}]};
EXAMS.x13={zone:13,t:'Certificación de la Zona 13: Monitoreo y operación',n:25,min:25,pool:[]};
var X=[
 ['Δ ifHCOutOctets de 22,500,000,000 en 300 s en un puerto de 1 Gbps',['60 %','6 %','22 %','75 %'],'o13-2'],
 ['Δ ifHCInOctets de 75,000,000,000 en 300 s en un puerto de 10 Gbps',['20 %','2 %','75 %','7.5 %'],'o13-2'],
 ['La plataforma lee ifInOctets cada 5 min en un enlace de 10 Gbps',['Datos falsos: el contador se desborda entre lecturas','Es lo recomendado para 10 Gbps','Solo falla con tráfico IPv6','Mide la latencia, no los bytes'],'o13-2'],
 ['Cisco: creaste el usuario SNMPv3 pero no lo ves en show running-config',['Es normal: revísalo con show snmp user','Se borró solo','Falta write memory','SNMPv3 no funciona en Cisco'],'o13-2'],
 ['Juniper: ¿qué liga el usuario SNMPv3 con sus permisos?',['vacm security-to-group y vacm access','usm remote-engine con el usuario','snmp community con el grupo','system login class del usuario'],'o13-2'],
 ['¿Qué combinación es authPriv?',['SHA para autenticar y AES para cifrar','Una comunidad de solo lectura','MD5 para autenticar y sin cifrado','Ningún usuario ni contraseña'],'o13-2'],
 ['%PM-4-ERR_DISABLE: bpduguard error detected on Gi1/0/14',['Conectaron un switch en un puerto de usuario','El enlace a Internet se cayó','Hay un problema con el DNS','Una falla en la fuente del switch'],'o13-3'],
 ['Cientos de %SW_MATM-4-MACFLAP_NOTIF en varios switches',['Bucle de capa 2','Respaldo nocturno','Cambio de contraseña','PoE insuficiente'],'o13-3'],
 ['Los logs de dos switches no cuadran en la hora',['Falta NTP: no puedes saber qué pasó primero','Es normal entre marcas distintas','Falta habilitar SNMPv3','Falta una captura con Wireshark'],'o13-3'],
 ['Cisco: ¿qué comando pone hora con milisegundos en los logs?',['service timestamps log datetime msec','logging trap debugging','ntp master','clock set'],'o13-3'],
 ['¿Qué haces con logging debugging hacia el servidor?',['No dejarlo encendido: genera muchísimo','Dejarlo siempre para tener detalle','Usarlo como base de las alertas','Mandarlo a todos los servidores'],'o13-3'],
 ['Captura: SYN a 192.168.50.30:443 y responde RST, ACK',['El servicio no escucha en ese puerto','Un firewall descarta en silencio','Hay pérdida','El DNS falla'],'o13-4'],
 ['Captura: el cliente manda SYN y el servidor manda SYN-ACK por otra interfaz',['Ruteo asimétrico: la respuesta va por otro camino','El puerto del servidor está cerrado','El DNS no resuelve el nombre','Un bucle de capa 2 en el camino'],'o13-4'],
 ['Filtro para ver solo intentos de conexión TCP',['tcp.flags.syn == 1 && tcp.flags.ack == 0','tcp.port == 0 && tcp.len == 0','tcp.syn == true only','ip.flags.syn == 1 && ip.ack == 0'],'o13-4'],
 ['Aruba AOS-CX: ¿qué hace falta al final de la sesión de mirror?',['enable','commit','write memory','start'],'o13-4'],
 ['Captura: DHCP Discover, Offer, Request y ACK',['El DHCP funcionó (DORA completo)','Falta el DHCP relay en el CORE','DHCP snooping bloqueó el Offer','La IP quedó duplicada en la red'],'o13-4'],
 ['El post-mortem identifica que alguien se equivocó',['Se corrige el proceso, sin culpables','Se sanciona a la persona','Se oculta','No se documenta'],'o13-5'],
 ['MTTD mide…',['El tiempo para detectar un problema','El tiempo para restablecer','El ancho de banda','La temperatura'],'o13-5'],
 ['p95 de un enlace: 45 % con tendencia estable',['No urge crecer','Crecer ya','Apagar el monitoreo','Cambiar de proveedor'],'o13-5'],
 ['Comunicación durante un incidente',['Avisos cortos con la hora del siguiente aviso','Silencio hasta tener la causa','Un correo largo al final del día','Solo avisar al director general'],'o13-5'],
 ['¿Qué te dice quién causa la congestión a las 15:00?',['Los flujos (NetFlow/IPFIX/sFlow)','El ping hacia Internet','La gráfica de CPU del router','El syslog del firewall'],'o13-1'],
 ['Alerta cuando el uplink pase de 80 %…',['Sostenido 10 minutos','En cualquier pico','Solo de noche','Nunca'],'o13-1']];
EXAMS.x13.pool=X.map(function(x){return{q:x[0],o:x[1],a:0,topic:x[2]}});
for(var k of ['m1','m2','m3','m4','m5'])for(var q of LES[k].quiz)EXAMS.x13.pool.push({q:q.q,o:q.o,a:q.a,topic:LES[k].id});
Object.assign(TID,{'o13-1':'L13-01','o13-2':'L13-02','o13-3':'L13-03','o13-4':'L13-04','o13-5':'L13-05','x13':'CERT-13'});
Object.assign(GLYPH,{'o13-1':'txt:MON','o13-2':'txt:SNMP','o13-3':'txt:LOG','o13-4':'txt:PCAP','o13-5':'txt:OPS','x13':'cert'});
if(typeof RANKS!=='undefined'&&RANKS.indexOf('Arquitecto de operaciones de red')<0)RANKS.push('Arquitecto de operaciones de red');
})();
