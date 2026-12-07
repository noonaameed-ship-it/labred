/* PacketPath · Labs 3D dentro del track: 2 por zona, obligatorios, antes de la certificación. */
(function(){
window.D3PASS=70;
window.D3={
 d0a:{z:0,t:'Lab 3D: conecta los escritorios'},d0b:{z:0,t:'Lab 3D: encuentra el cable malo'},
 d1a:{z:1,t:'Lab 3D: configura un switch nuevo'},d1b:{z:1,t:'Lab 3D: el switch del segundo piso'},
 d2a:{z:2,t:'Lab 3D: IP de gestión al switch'},d2b:{z:2,t:'Lab 3D: gestión de ACC2 y verificación'},
 d3a:{z:3,t:'Lab 3D: sube el piso al CORE (trunk)'},d3b:{z:3,t:'Lab 3D: el otro lado del trunk'},
 d4a:{z:4,t:'Lab 3D: el CORE como root bridge'},d4b:{z:4,t:'Lab 3D: root de respaldo'},
 d5a:{z:5,t:'Lab 3D: junta dos cables en un LAG'},d5b:{z:5,t:'Lab 3D: el LAG del lado del CORE'},
 d5c:{z:5,t:'Lab 3D: stack y multichasis en tu fabricante'},
 d6a:{z:6,t:'Lab 3D: el CORE como gateway'},d6b:{z:6,t:'Lab 3D: salida a Internet y DHCP central'},
 d7a:{z:7,t:'Lab 3D: prepara la sucursal (ruta estática)'},d7b:{z:7,t:'Lab 3D: OSPF con la sucursal'},
 d8a:{z:8,t:'Lab 3D: port security en el piso'},d8b:{z:8,t:'Lab 3D: DHCP snooping contra el router casero'},
 d9a:{z:9,t:'Lab 3D: conecta y energiza el AP'},d9b:{z:9,t:'Lab 3D: 802.1X en los escritorios'},
 d10a:{z:10,t:'Lab 3D: gestión segura del switch'},d10b:{z:10,t:'Lab 3D: el piso nuevo de punta a punta'},
 k5:{z:5,t:'Consola a ciegas: stack y multichasis',h:'#consola-ciego',tid:'TK-5060',g:'txt:SOLO'},
 fw11a:{z:11,t:'Lab: salida a Internet con zonas y NAT',h:'#firewall-a',tid:'TK-11001',g:'rack'},fw11b:{z:11,t:'Lab: publica el portal en la DMZ',h:'#firewall-b',tid:'TK-11002',g:'rack'},fw11c:{z:11,t:'Lab: VPN IPsec con la sucursal',h:'#firewall-c',tid:'TK-11003',g:'rack'},fw11t:{z:11,t:'Troubleshooting: la orilla después del viernes',h:'#firewall-t',tid:'TK-11050',g:'txt:FIX'},fw11x:{z:11,t:'A ciegas: la orilla completa',h:'#firewall-ciego',tid:'TK-11004',g:'txt:SOLO'},
 bg12a:{z:12,t:'Lab: levanta BGP con los dos proveedores',h:'#bgp-a',tid:'TK-12001',g:'rack'},bg12b:{z:12,t:'Lab: filtros, salida por A y entrada por A',h:'#bgp-b',tid:'TK-12002',g:'rack'},bg12t:{z:12,t:'Troubleshooting: el viernes de la ventana',h:'#bgp-t',tid:'TK-12050',g:'txt:FIX'},bg12x:{z:12,t:'A ciegas: el borde completo',h:'#bgp-ciego',tid:'TK-12003',g:'txt:SOLO'},
 ad16a:{z:16,t:'Lab: el gateway que no se cae',h:'#altadisp-a',tid:'TK-16001',g:'txt:VRRP'},ad16b:{z:16,t:'Lab: multicast sin inundar',h:'#altadisp-b',tid:'TK-16002',g:'txt:MC'},ad16c:{z:16,t:'Lab: ¿por dónde se va?',h:'#altadisp-c',tid:'TK-16003',g:'txt:SDW'},ad16t:{z:16,t:'Ticket: alta disponibilidad',h:'#altadisp-t',tid:'TK-16050',g:'txt:HA'},
 vq15a:{z:15,t:'Lab: direcciones y plan IPv6',h:'#v6voz-a',tid:'TK-15001',g:'txt:v6'},vq15b:{z:15,t:'Lab: RA, SLAAC y el primer salto',h:'#v6voz-b',tid:'TK-15002',g:'txt:RA'},vq15c:{z:15,t:'Lab: la voz de la sucursal',h:'#v6voz-c',tid:'TK-15003',g:'txt:EF'},vq15t:{z:15,t:'Ticket: dual stack y voz',h:'#v6voz-t',tid:'TK-15050',g:'txt:QoS'},
 at14a:{z:14,t:'Lab: completa el script',h:'#automatiza-a',tid:'TK-14001',g:'txt:PY'},at14b:{z:14,t:'Lab: lee el JSON de la API',h:'#automatiza-b',tid:'TK-14002',g:'txt:API'},at14c:{z:14,t:'Lab: el playbook y sus corridas',h:'#automatiza-c',tid:'TK-14003',g:'txt:YAML'},at14t:{z:14,t:'Revisión de cambio: ¿lo apruebas?',h:'#automatiza-t',tid:'TK-14050',g:'txt:SAFE'},
 mn13a:{z:13,t:'Lab NOC: calcula la utilización',h:'#monitoreo-a',tid:'TK-13001',g:'txt:SNMP'},mn13b:{z:13,t:'Lab NOC: el log del incidente',h:'#monitoreo-b',tid:'TK-13002',g:'txt:LOG'},mn13c:{z:13,t:'Lab NOC: lee la captura',h:'#monitoreo-c',tid:'TK-13003',g:'txt:PCAP'},mn13t:{z:13,t:'Turno de guardia: casos mezclados',h:'#monitoreo-t',tid:'TK-13050',g:'txt:NOC'}};
for(const[id,o]of Object.entries(D3)){const L=LEVELS[o.z];if(!L||!L.items)continue;if(L.items.some(i=>i.id===id))continue;
 const ix=L.items.findIndex(i=>i.exam);const it={id,t:o.t,h:o.h||'#sitio-'+id,d3:true};if(ix<0)L.items.push(it);else L.items.splice(ix,0,it)}
Object.assign(TID,Object.fromEntries(Object.entries(D3).map(([id,o])=>[id,o.tid||'3D-'+id.slice(1).toUpperCase()])));
Object.assign(GLYPH,Object.fromEntries(Object.entries(D3).map(([id,o])=>[id,o.g||'txt:3D'])));
})();
