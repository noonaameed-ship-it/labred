/* PacketPath · Casos de cliente: caminas por el sitio, hablas con el cliente, propones, te aprueba la ventana y lo implementas. */
export function initRPG(X){
 const{THREE,scene,cam,ctl,canvas,stage,view,S,lbl,say,loadM,fly,VIEWS,sfx}=X;
 const R={on:false,c:null,stage:0,score:100,log:[],keys:{},joy:{x:0,y:0},asked:new Set(),npcs:[]};
 const B={x0:-2.85,x1:5.6,z0:-.7,z1:5.0};
 const OB=[[-1.45,1.45,-.55,.55],[1.75,4.45,-.35,1.55],[-.7,.1,1.7,2.3]];
 // ---------- personajes ----------
 const M=c=>new THREE.MeshStandardMaterial({color:c,roughness:.8});
 function person(shirt,pants,hair,skin){const g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.15,.18,.55,14),M(shirt));body.position.y=1.0;g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.15,18,14),M(skin||0xe0ac69));head.position.y=1.45;g.add(head);
  const hr=new THREE.Mesh(new THREE.SphereGeometry(.157,18,10,0,Math.PI*2,0,Math.PI*.55),M(hair));hr.position.y=1.47;hr.rotation.x=-.25;g.add(hr);
  for(const x of[-.055,.055]){const e=new THREE.Mesh(new THREE.SphereGeometry(.018,8,6),M(0x111111));e.position.set(x,1.47,.135);g.add(e)}
  const legs=[],arms=[];for(const x of[-.075,.075]){const p=new THREE.Group();p.position.set(x,.73,0);const l=new THREE.Mesh(new THREE.BoxGeometry(.11,.7,.13),M(pants));l.position.y=-.35;p.add(l);g.add(p);legs.push(p);
   const a=new THREE.Group();a.position.set(x*2.6,1.22,0);const am=new THREE.Mesh(new THREE.BoxGeometry(.08,.5,.09),M(shirt));am.position.y=-.24;a.add(am);g.add(a);arms.push(a)}
  scene.add(g);return{g,legs,arms,t:0}}
 function walkAnim(P,moving,dt){P.t+=dt*(moving?9:0);const k=moving?Math.sin(P.t)*.55:0;P.legs[0].rotation.x=k;P.legs[1].rotation.x=-k;P.arms[0].rotation.x=-k*.8;P.arms[1].rotation.x=k*.8}
 const me=person(0x0f766e,0x1f2937,0x2b1d14);me.g.visible=false;
 const beacon=new THREE.Mesh(new THREE.ConeGeometry(.12,.26,16),new THREE.MeshBasicMaterial({color:0xfacc15}));beacon.rotation.x=Math.PI;beacon.visible=false;scene.add(beacon);
 const ringB=new THREE.Mesh(new THREE.RingGeometry(.35,.45,32),new THREE.MeshBasicMaterial({color:0xfacc15,transparent:true,opacity:.6,side:THREE.DoubleSide}));ringB.rotation.x=-Math.PI/2;ringB.visible=false;scene.add(ringB);
 const meL={el:lbl('Tú','me'),obj:me.g,off:new THREE.Vector3(0,1.85,0)};
 // ---------- UI ----------
 stage.insertAdjacentHTML('beforeend',`<div class="s3joy" id="s3joy" hidden><i></i></div><button class="s3act" id="s3act" hidden>Hablar</button><div class="s3dlg" id="s3dlg" hidden></div><button class="btnl s3exit" id="s3exit" hidden>🚶 Salir del rack</button><div class="s3fade" id="s3fade" hidden></div><div class="s3help" id="s3intro" hidden><div><h3>Cómo funciona un caso de cliente</h3><p>Eres el ingeniero que va al sitio del cliente. Es como un trabajo real, en 5 pasos:</p><ol><li><b>Beto, tu jefe,</b> te explica el caso.</li><li><b>Habla con el cliente:</b> elige qué preguntarle para entender qué necesita. Las buenas preguntas te dan los datos; las innecesarias restan puntos.</li><li><b>Propón la solución</b> y di qué necesitas. Si te la aprueba, te da la <b>ventana</b> (día y hora para hacerlo sin afectar a nadie).</li><li><b>En la ventana, ve al rack:</b> cablea y configura por consola.</li><li><b>Entrega al cliente:</b> explícale qué hiciste. Mínimo 70 puntos para cerrar bien el caso.</li></ol><div class="s3keys"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> o flechas: caminar</span><span>Arrastrar: girar la cámara</span><span><kbd>E</kbd>: hablar / usar</span><span><kbd>1</kbd>-<kbd>4</kbd>: elegir respuesta</span><span>📱 Celular: joystick y botón verde</span></div><p class="small">El <b style="color:#facc15">cono amarillo</b> siempre marca a dónde ir.</p><button class="btn" id="s3go">¡Vamos!</button></div></div>`);
 const intro=stage.querySelector('#s3intro');stage.querySelector('#s3go').addEventListener('click',()=>{intro.hidden=true});
 const joy=stage.querySelector('#s3joy'),act=stage.querySelector('#s3act'),dlg=stage.querySelector('#s3dlg'),exitB=stage.querySelector('#s3exit'),fade=stage.querySelector('#s3fade'),nextEl=view.querySelector('#s3next');
 const topBars=()=>view.querySelectorAll('.s3top');
 // joystick
 {let id=null,cx=0,cy=0;const knob=joy.querySelector('i');
  joy.addEventListener('pointerdown',e=>{id=e.pointerId;joy.setPointerCapture(id);const r=joy.getBoundingClientRect();cx=r.left+r.width/2;cy=r.top+r.height/2;mv(e);e.preventDefault()});
  const mv=e=>{if(e.pointerId!==id)return;let dx=e.clientX-cx,dy=e.clientY-cy;const d=Math.hypot(dx,dy),mx=42;if(d>mx){dx*=mx/d;dy*=mx/d}knob.style.transform=`translate(${dx}px,${dy}px)`;R.joy.x=dx/mx;R.joy.y=dy/mx};
  joy.addEventListener('pointermove',mv);const up=e=>{if(e.pointerId!==id)return;id=null;knob.style.transform='';R.joy.x=R.joy.y=0};joy.addEventListener('pointerup',up);joy.addEventListener('pointercancel',up)}
 const typing=e=>e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA');
 const kd=e=>{if(!R.on||typing(e)||!view.classList.contains('on')||!intro.hidden)return;const k=e.key.toLowerCase();
  if(!dlg.hidden){const n=+e.key;if(n>=1&&n<=6){const b=dlg.querySelectorAll('[data-o]')[n-1];if(b){b.click();e.preventDefault()}}else if((k===' '||k==='enter'||k==='e')&&dlg.querySelector('[data-c]')){dlg.querySelector('[data-c]').click();e.preventDefault()}return}
  if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){R.keys[k]=1;e.preventDefault()}
  if((k==='e'||k===' '||k==='enter')&&!act.hidden){act.click();e.preventDefault()}};
 const ku=e=>{R.keys[e.key.toLowerCase()]=0};addEventListener('keydown',kd);addEventListener('keyup',ku);
 X.onUnmount(()=>{removeEventListener('keydown',kd);removeEventListener('keyup',ku)});
 // ---------- diálogo ----------
 function talk(who,text,opts,cb){dlg.hidden=false;act.hidden=true;
  const isC=R.c&&who===R.c.client.name,md=isC?mood():null;
  dlg.innerHTML=`<p class="s3who">${who}${md?` <span class="s3mood" title="Confianza del cliente" style="--mc:${md[2]}">${md[0]} ${md[1]} <i><b style="width:${Math.max(4,Math.min(100,R.score))}%"></b></i></span>`:''}</p><p class="s3say">${text}</p>`+(opts?`<div class="s3opts">${opts.map((o,i)=>`<button data-o="${i}"><span>${i+1}</span>${o.t}</button>`).join('')}</div>`:`<button class="btn" data-c>Continuar ▸</button>`);
  if(opts)dlg.querySelectorAll('[data-o]').forEach(b=>b.addEventListener('click',()=>cb(opts[+b.dataset.o],+b.dataset.o)));else dlg.querySelector('[data-c]').addEventListener('click',()=>{dlg.hidden=true;cb&&cb()})}
 function seq(list,done){let i=0;const nx=()=>{if(i>=list.length)return done&&done();const[w,t]=list[i++];talk(w,t,null,nx)};nx()}
 const pts=(n,why)=>{R.score+=n;if(n)R.log.push([n,why]);if(n<0)react(-1);else if(n>0)react(1)};
 const sh=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
 const mood=()=>{const s=R.score;return s>=92?['😄','encantado','#33d17f']:s>=80?['🙂','tranquilo','#33d17f']:s>=65?['😐','con dudas','#f5b300']:s>=50?['😟','preocupado','#ff9f43']:['😠','molesto','#ff7a64']};
 function react(k){const P=R.cli;if(!P)return;const h=P.g.children[1];if(!h)return;let t=0;const f=()=>{t+=1;if(k>0)h.position.y=1.45+Math.sin(t/3)*.03;else h.rotation.y=Math.sin(t/2)*.35;if(t<24)requestAnimationFrame(f);else{h.position.y=1.45;h.rotation.y=0}};f()}
 const TW=[{q:'Oiga, ya que está aquí… ¿me conecta también la impresora nueva? Está en la caja, es rapidito.',o:[{t:'Claro, ahorita la conecto donde haya un puerto libre.',a:'¡Gracias! …Oiga, ¿y en qué red quedó?',n:-10,why:'Hiciste un cambio fuera de lo acordado en la ventana'},{t:'Con gusto, pero no estaba en lo que acordamos: lo anoto, le digo en qué red debe ir y lo agendamos.',ok:1,a:'Tiene razón, mejor bien hecho. Agéndelo.',why:'Manejaste un cambio fuera de alcance de forma profesional'},{t:'No, eso no me toca.',a:'Qué cortante… solo preguntaba.',n:-6,why:'Respuesta poco amable al cliente'}]},
  {q:'Hace rato parpadeó la luz del local. ¿No se habrá borrado lo que configuró?',o:[{t:'No pasa nada, los switches no se borran.',a:'Mmm, ¿seguro? Ojalá.',n:-6,why:'No verificaste antes de contestar'},{t:'Lo guardé en la configuración de arranque; aun así, lo reviso ahorita y le muestro que todo sigue funcionando.',ok:1,a:'Así sí me quedo tranquilo.',why:'Verificaste y explicaste por qué no se pierde la configuración'},{t:'Si se borró, regreso mañana.',a:'¿Mañana? Mañana abrimos temprano…',n:-8,why:'Dejaste al cliente con incertidumbre'}]},
  {q:'Mi sobrino dice que le ponga al switch la contraseña 1234 para que todos podamos entrar. ¿Se la cambio?',o:[{t:'Sí, así es más fácil.',a:'Perfecto, se la paso a todos.',n:-10,why:'Aceptaste una práctica insegura'},{t:'Mejor no: déjeme una contraseña fuerte guardada con usted, y solo quien administra la red la usa.',ok:1,a:'Tiene sentido. Gracias por cuidarnos.',why:'Recomendaste una práctica segura'},{t:'Haga lo que quiera, ya terminé.',a:'Pues qué poca disposición…',n:-6,why:'Respuesta poco profesional'}]}];
 // ---------- flujo del caso ----------
 function obj(t){nextEl.innerHTML='🎯 '+t;nextEl.hidden=false}
 function npc(def,pos,rot){const P=person(def.shirt,def.pants||0x334155,def.hair||0x3b2314,def.skin);P.g.position.set(...pos);P.g.rotation.y=rot||0;const L={el:lbl(def.name,'npc'),obj:P.g,off:new THREE.Vector3(0,1.9,0)};S.labels.push(L);P.L=L;P.def=def;R.npcs.push(P);return P}
 function clearNpcs(){R.npcs.forEach(P=>{scene.remove(P.g);P.L.el.remove();S.labels=S.labels.filter(x=>x!==P.L)});R.npcs=[]}
 function start(c){if(R.on)stop(true);R.on=true;R.c=c;R.stage=0;R.score=100;R.log=[];R.asked=new Set();R.prop=null;R.missed=null;R.tw=c.twist||TW[Math.floor(Math.random()*TW.length)];R.twDone=false;R.Q=sh(c.q);R.P=sh(c.p);R.Mt=sh(c.m);R.Wd=sh(c.w);R.So=sh(c.s.o);R.TO=sh(R.tw.o);S.mode='walk';S.onWin=onImplWin;
  me.g.visible=true;me.g.position.set(4.7,0,4.3);me.g.rotation.y=Math.PI;if(!S.labels.includes(meL))S.labels.push(meL);meL.el.style.display='';
  R.boss=npc({name:'Beto · tu jefe',shirt:0x1d4ed8,hair:0x111111},[5.2,0,3.4],-Math.PI/2);
  R.cli=npc(c.client,c.client.pos||[2.3,0,2.35],c.client.rot!=null?c.client.rot:Math.PI*.8);
  R.sign=lbl(c.site,'rk site');S.labels.push(R.sLab={el:R.sign,p:new THREE.Vector3(4.9,2.5,4.95)});
  intro.hidden=false;walkMode();night(false);obj('Habla con Beto, tu jefe, para recibir el caso. Acércate y presiona <b>E</b> (o el botón Hablar).');
  say('Caso: '+c.t+'. Muévete con WASD o las flechas (en el celular, con el joystick). Arrastra para girar la cámara.');rCase()}
 function stop(silent){R.on=false;beacon.visible=ringB.visible=false;intro.hidden=true;stage.classList.remove('walk');S.mode=null;S.onWin=null;me.g.visible=false;meL.el.style.display='none';clearNpcs();if(R.sLab){R.sign.remove();S.labels=S.labels.filter(x=>x!==R.sLab);R.sLab=null}
  dlg.hidden=true;act.hidden=true;joy.hidden=true;exitB.hidden=true;night(false);rackModeUI(true);
  ctl.minAzimuthAngle=-1.15;ctl.maxAzimuthAngle=1.15;ctl.minDistance=.35;ctl.maxDistance=6.5;ctl.maxPolarAngle=Math.PI*.47}
 function walkMode(){S.mode='walk';stage.classList.add('walk');me.g.visible=true;meL.el.style.display='';rackModeUI(false);exitB.hidden=true;joy.hidden=!matchMedia('(pointer:coarse)').matches&&innerWidth>900;
  ctl.minAzimuthAngle=-Infinity;ctl.maxAzimuthAngle=Infinity;ctl.minDistance=2.2;ctl.maxDistance=5.5;ctl.maxPolarAngle=Math.PI*.44;
  const p=me.g.position;fly([p.x+.4,2.9,p.z+3.4].map((v,i)=>i===2?Math.min(v,B.z1+2.5):v),[p.x,1.1,p.z])}
 function rackModeUI(show){topBars().forEach(b=>b.style.display=show?'':'none');view.querySelector('#s3q').style.display=show?'':'none'}
 function night(on){scene.background.setHex(on?0x05080d:(X.dark?0x0b1312:0xdfe7e5));X.lights.forEach(l=>l.intensity=l.userData.base*(on?.55:1))}
 function near(P,d){return me.g.position.distanceTo(P.g.position)<(d||1.25)}
 const RACK=new THREE.Vector3(.4,0,1.0);
 function actionFor(){if(!R.on||S.mode!=='walk'||!dlg.hidden)return null;
  if(near(R.boss)&&R.stage===0)return['Hablar con Beto',brief];
  if(near(R.cli)&&(R.stage===1))return['Hablar con '+R.c.client.short,meet];
  if(near(R.cli)&&R.stage===4)return['Entregar el trabajo',signoff];
  if(near(R.cli)&&R.stage>=2&&R.stage<4)return['Hablar con '+R.c.client.short,()=>talk(R.c.client.name,R.stage===2?'Lo veo en la ventana que acordamos. ¡Gracias!':'¿Ya quedó? Avíseme cuando termine.',null)];
  if(near(R.boss)&&R.stage>0)return['Hablar con Beto',()=>talk('Beto · tu jefe',R.stage<2?'Escucha bien al cliente antes de proponer. Pregunta lo necesario, no vendas de más.':R.stage<4?'Ya tienes la ventana. Ve al rack y hazlo como lo propusiste.':'Ve con el cliente a entregarle.',null)];
  if(me.g.position.distanceTo(RACK)<1.5&&R.stage===2)return['Abrir el rack (empezar la ventana)',goWindow];
  if(me.g.position.distanceTo(RACK)<1.5&&R.stage===3)return['Volver al rack',enterRack];
  return null}
 function brief(){seq(R.c.brief.map(t=>['Beto · tu jefe',t]),()=>{R.stage=1;obj(`Ve con <b>${R.c.client.name}</b> (${R.c.client.where||'junto a los escritorios'}) y averigua qué necesita.`);rCase()})}
 function meet(){seq(R.c.intro.map(t=>[R.c.client.name,t]),ask)}
 function ask(){if(R.score<45)return walkout();const Q=R.Q.filter(x=>!R.asked.has(R.c.q.indexOf(x)));const good=R.c.q.filter((x,i)=>R.asked.has(i)&&x.k==='good').length,need=R.c.q.filter(x=>x.k==='good').length;
  const opts=Q.map(x=>({t:x.t,x})).concat([{t:good>=need?'✅ Ya entendí. Le hago mi propuesta.':'Le hago mi propuesta (aunque me falte preguntar)',prop:1}]);
  talk('Tú','¿Qué le preguntas a '+R.c.client.short+'?',opts,(o)=>{if(o.prop){if(good<need){pts(-10,'Propusiste sin entender todo el requerimiento');talk(R.c.client.name,'Mmm… ¿y no me va a preguntar nada más? Siento que le falta información.',[{t:'Tiene razón, déjeme preguntarle algo más.',back:1},{t:'No, con eso tengo. (Lo que no preguntaste lo vas a descubrir en la ventana)',go:1}],o2=>{if(o2.back)return ask();R.missed=R.c.q.filter((x,i)=>x.k==='good'&&!R.asked.has(i));propose()})}else propose();return}
   const i=R.c.q.indexOf(o.x);R.asked.add(i);if(o.x.k==='bad')pts(-8,'Pregunta o comentario fuera de lugar: '+o.x.t);if(o.x.k==='meh')pts(-3,'Pregunta que no aportaba: '+o.x.t);
   talk(R.c.client.name,o.x.a,null,ask);if(o.x.k==='good')R.log.push([0,'Buen dato: '+o.x.note])})}
 function walkout(){talk(R.c.client.name,'Mire, mejor lo dejamos aquí. Siento que no me está entendiendo; voy a pedir otra cotización.',null,()=>{pts(0,'');R.log.push([-1,'El cliente perdió la confianza y cortó la reunión']);R.score=Math.min(R.score,40);finish()})}
 function propose(){if(R.score<45)return walkout();talk('Tú','¿Qué le propones?',R.P.map(x=>({t:x.t,x})),o=>{if(!o.x.ok){pts(-15,'Propuesta incorrecta: '+o.x.t);talk(R.c.client.name,o.x.a,null,propose);return}
  R.prop=o.x;talk(R.c.client.name,o.x.a,null,()=>needs())})}
 function needs(){if(R.score<45)return walkout();talk('Tú','¿Qué necesitas para hacerlo? (Elige lo que le pides al cliente)',R.Mt.map(x=>({t:x.t,x})),o=>{if(!o.x.ok){pts(-8,'Material mal pedido: '+o.x.t);talk(R.c.client.name,o.x.a,null,needs);return}talk(R.c.client.name,o.x.a,null,when)})}
 function when(){if(R.score<45)return walkout();talk(R.c.client.name,'Va, me convence. ¿Cuándo lo hacen?',R.Wd.map(x=>({t:x.t,x})),o=>{if(!o.x.ok){pts(-10,'Ventana mal elegida: '+o.x.t);talk(R.c.client.name,o.x.a,null,when);return}
  R.win=o.x.when;talk(R.c.client.name,o.x.a,null,()=>{R.stage=2;sfx('ok');obj(`Propuesta aprobada ✔ Ventana: <b>${R.win}</b>. Cuando estés listo, ve al <b>rack</b> y presiona E para empezar la ventana.`);rCase()})})}
 function goWindow(){fade.hidden=false;fade.innerHTML=`<p>${R.win}</p><span>Ventana de mantenimiento autorizada por ${R.c.client.name}</span>`;night(true);setTimeout(()=>{fade.hidden=true;R.stage=3;if(R.missed&&R.missed.length){const M=R.missed;R.missed=null;pts(-6*M.length,'En la ventana tuviste que llamarle al cliente por datos que no preguntaste');seq([['Beto · tu jefe','Ojo: en la reunión no preguntaste '+M.map(x=>'«'+x.t+'»').join(' ni ')+'. Le tuviste que llamar a media ventana y perdiste tiempo.'],[R.c.client.name+' (por teléfono)',M.map(x=>x.a).join(' ')]],enterRack)}else enterRack()},1900)}
 function enterRack(){S.mode='rack';stage.classList.remove('walk');me.g.visible=false;meL.el.style.display='none';dlg.hidden=true;act.hidden=true;joy.hidden=true;rackModeUI(true);exitB.hidden=false;
  ctl.minAzimuthAngle=-1.15;ctl.maxAzimuthAngle=1.15;ctl.minDistance=.35;ctl.maxDistance=6.5;ctl.maxPolarAngle=Math.PI*.47;
  if(!R.implLoaded){R.implLoaded=true;loadM({...R.c.impl,id:'c-'+R.c.id,z:'Caso de cliente',caseBtn:'Ir con el cliente a entregar'})}else fly(VIEWS.all[0],VIEWS.all[1]);
  obj('Implementa lo que propusiste. Cuando termines, sal del rack y entrégale al cliente.')}
 function backFromRack(){walkMode();me.g.position.set(1.2,0,1.6);if(R.stage===4)obj(`Trabajo terminado ✔ Ve con <b>${R.c.client.name}</b> a entregarle.`);else obj('Aún no terminas la implementación. Vuelve al rack (E) cuando quieras.')}
 exitB.addEventListener('click',backFromRack);
 function onImplWin(m,score,pass){R.impl=score;R.stage=4;pts(-Math.round((100-score)*.5),score<100?`Implementación con ${score}/100 (pistas o cables equivocados)`:'');setTimeout(()=>{rCase();obj(`Implementación lista (${score}/100) ✔ Pulsa <b>🚶 Salir del rack</b> y entrégale a ${R.c.client.name}.`)},1200)}
 function twist(next){R.twDone=true;talk(R.c.client.name,R.tw.q,R.TO.map(x=>({t:x.t,x})),o=>{if(o.x.ok)R.log.push([0,o.x.why]);else pts(o.x.n||-6,o.x.why);talk(R.c.client.name,o.x.a,null,next)})}
 function signoff(){if(!R.twDone)return twist(signoff);talk(R.c.client.name,R.c.s.q,R.So.map(x=>({t:x.t,x})),o=>{if(!o.x.ok){pts(-10,'Explicación al cliente poco clara');talk(R.c.client.name,o.x.a,null,signoff);return}
  talk(R.c.client.name,o.x.a,null,finish)})}
 function finish(){R.stage=5;dlg.hidden=true;const sc=Math.max(0,Math.min(100,R.score)),ok=sc>=70;X.prog(R.c.id,sc);sfx(ok?'win':'bad');
  dlg.hidden=false;const st=sc>=95?5:sc>=85?4:sc>=70?3:sc>=50?2:1,RV=(R.c.rev||{})[st]||['','Muy mal. No lo vuelvo a llamar.','Resolvió, pero me dejó con muchas dudas.','Cumplió con lo que acordamos. Buen trabajo.','Muy profesional: escuchó, explicó y lo hizo en la ventana acordada.','¡Excelente! Entendió exactamente lo que necesitábamos y nos explicó todo. Lo recomiendo.'][st];
  dlg.innerHTML=`<p class="s3who">Caso cerrado · ${R.c.site}</p><div class="s3rev"><span class="s3stars" aria-label="${st} de 5 estrellas">${'★'.repeat(st)}<i>${'★'.repeat(5-st)}</i></span><blockquote>“${RV}”<cite>— ${R.c.client.name}</cite></blockquote><p class="small">${st>=4?'👍 Te recomendaría con otros negocios':st>=3?'Te volvería a llamar':'👎 No te recomendaría todavía'}</p></div><p class="s3say"><b style="color:${ok?'var(--ok)':'var(--bad)'}">${sc}/100 ${ok?'· ¡Cliente satisfecho!':'· El cliente quedó con dudas'}</b></p><ul class="s3log">${R.log.filter(l=>l[1]).map(([n,t])=>`<li class="${n<0?'bad':'ok'}">${n<0?n:'✓'} ${t}</li>`).join('')}</ul><div class="s3opts"><button data-o="0"><span>1</span>Repetir el caso</button><button data-o="1"><span>2</span>Volver a las misiones</button></div>`;
  dlg.querySelectorAll('[data-o]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.o==='0')start(R.c);else{stop();X.loadFirst()}}));obj(ok?'Caso cerrado ✔':'Caso cerrado: repítelo para mejorar tu calificación.')}
 function rCase(){const c=R.c;const st=['Recibir el caso con Beto','Entender qué necesita el cliente','Propuesta aprobada: ir al rack en la ventana','Implementar en el rack','Entregar al cliente','Caso cerrado'];
  X.task.innerHTML=`<p class="tid">Caso de cliente · ${c.site}</p><h3>${c.t}</h3><p>${c.sum}</p><ul class="s3tl">${st.map((t,i)=>`<li class="${i<R.stage?'ok':''}">${i<R.stage?'✓':i===R.stage?'▸':'○'} ${t}</li>`).join('')}</ul><p class="small">Muévete con <b>WASD</b> o las <b>flechas</b>, habla con <b>E</b>, elige respuestas con <b>1-4</b>. En el celular: joystick y botón Hablar.</p>`}
 // ---------- ciclo ----------
 const fw=new THREE.Vector3(),rt=new THREE.Vector3();
 function tick(dt){if(!R.on)return;const P=me.g;
  if(S.mode==='walk'&&dlg.hidden){let f=(R.keys.w||R.keys.arrowup?1:0)-(R.keys.s||R.keys.arrowdown?1:0)-R.joy.y,r=(R.keys.d||R.keys.arrowright?1:0)-(R.keys.a||R.keys.arrowleft?1:0)+R.joy.x;
   const m=Math.hypot(f,r);let moving=false;if(m>.1){f/=Math.max(1,m);r/=Math.max(1,m);cam.getWorldDirection(fw);fw.y=0;fw.normalize();rt.set(-fw.z,0,fw.x);
    const v=fw.multiplyScalar(f).add(rt.multiplyScalar(r)),sp=2.4*dt,nx=P.position.x+v.x*sp,nz=P.position.z+v.z*sp;
    const blocked=(x,z)=>x<B.x0||x>B.x1||z<B.z0||z>B.z1||OB.some(o=>x>o[0]-.2&&x<o[1]+.2&&z>o[2]-.2&&z<o[3]+.2)||R.npcs.some(n=>Math.hypot(n.g.position.x-x,n.g.position.z-z)<.45);
    const ox=P.position.x,oz=P.position.z;if(!blocked(nx,oz))P.position.x=nx;if(!blocked(P.position.x,nz))P.position.z=nz;
    moving=Math.hypot(P.position.x-ox,P.position.z-oz)>1e-4;if(moving){const a=Math.atan2(v.x,v.z);let d=a-P.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));P.rotation.y+=d*Math.min(1,dt*12)}
    const dx=P.position.x-ox,dz=P.position.z-oz;cam.position.x+=dx;cam.position.z+=dz;ctl.target.x+=dx;ctl.target.z+=dz}
   walkAnim(me,moving,dt);
   if(!S.anim){ctl.target.lerp(new THREE.Vector3(P.position.x,1.1,P.position.z),.15)}
   const a=actionFor();if(a){act.hidden=false;act.textContent=a[0]+' (E)';act.onclick=a[1]}else act.hidden=true}
  {const tg=R.stage===0?R.boss.g.position:R.stage===1||R.stage===4?R.cli.g.position:R.stage<4?RACK:null;const show=!!tg&&S.mode==='walk'&&dlg.hidden;beacon.visible=ringB.visible=show;if(show){const t=performance.now()/300;beacon.position.set(tg.x,(tg===RACK?2.0:2.25)+Math.sin(t)*.08,tg.z);ringB.position.set(tg.x,.02,tg.z);ringB.material.opacity=.35+.3*Math.sin(t)}}
  R.npcs.forEach(n=>{walkAnim(n,false,dt);if(near(n,2.2)&&S.mode==='walk'){const a=Math.atan2(P.position.x-n.g.position.x,P.position.z-n.g.position.z);let d=a-n.g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));n.g.rotation.y+=d*Math.min(1,dt*5)}});
  if(S.mode==='walk'){cam.position.x=Math.max(B.x0-.2,Math.min(B.x1+3,cam.position.x));cam.position.z=Math.max(-.9,Math.min(B.z1+3,cam.position.z));cam.position.y=Math.max(.8,cam.position.y)}}
 const tp=(x,z)=>{me.g.position.set(x,0,z)};Object.assign(R,{start,stop,tick,backFromRack,tp});return R}
