/* PacketPath · genera las páginas públicas (las que Google puede leer):
   /aprende/ (temario y una página por lección), /herramientas/, /juegos/, sitemap.xml y robots.txt.
   Uso: node tools/build-public.js   (desde la raíz del repo) */
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), SITE = 'https://packetpath.com.mx';
const V = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8')).v } catch (e) { return '1' } })();

/* ---------- contenido ---------- */
const files = ['content.js', 'content0.js', 'content2.js', 'content3.js', 'content4.js', 'content5.js', 'content6.js', 'content7.js', 'content8.js', 'content9.js', 'content10.js', 'content11.js', 'content12.js', 'content13.js', 'content14.js', 'content15.js', 'content16.js', 'content17.js', 'd3track.js'];
const src = files.map(f => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')).join('\n;\n') + '\n;globalThis.__X={LES,LEVELS};';
const ctx = { console, document: { addEventListener() { }, querySelector() { return null }, createElement() { return {} } }, localStorage: { getItem() { return null } }, navigator: {} };
ctx.window = ctx; vm.createContext(ctx); vm.runInContext(src, ctx);
const { LES, LEVELS } = ctx.__X;

const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const cut = (t, n) => t.length <= n ? t : t.slice(0, t.lastIndexOf(' ', n - 1)) + '…';
const slug = t => strip(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70).replace(/-[^-]*$/, m => m.length > 1 && strip(t).length > 70 ? '' : m);

/* temario en orden: zona → lecciones */
const ZONES = LEVELS.filter(Boolean).map((L) => ({ L0: L, n: L.n,
  t: L.t, d: L.d,
  les: (L.items || []).filter(i => /^#leccion-/.test(i.h || '')).map(i => { const k = i.h.slice(9); return LES[k] ? { k, L: LES[k] } : null }).filter(Boolean)
})).filter(z => z.les.length);
const ALL = ZONES.flatMap(z => z.les.map(x => ({ ...x, z })));
const used = new Set();
for (const x of ALL) { let s = slug(x.L.t); while (used.has(s)) s += '-2'; used.add(s); x.slug = s }

/* ---------- plantilla ---------- */
const NAV = cur => `<header class="pubtop"><a class="publogo" href="/" aria-label="PacketPath, inicio"><svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0f1d24"/><path d="M8 24V17.5Q8 13 12.5 13H19.5Q24 13 24 8.5" fill="none" stroke="#33d17f" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8" cy="24" r="3.2" fill="#33d17f"/><circle cx="24" cy="8" r="3.2" fill="#33d17f"/><rect x="13.5" y="10.5" width="5" height="5" rx="1.2" fill="#f5b300"/></svg><span>Packet<b>Path</b></span></a>
<nav aria-label="Secciones"><a href="/aprende/"${cur === 'aprende' ? ' aria-current="page"' : ''}>Aprende</a><a href="/juegos/"${cur === 'juegos' ? ' aria-current="page"' : ''}>Juegos</a><a href="/herramientas/"${cur === 'herramientas' ? ' aria-current="page"' : ''}>Herramientas</a><a class="pubcta" href="/#entrar">Entrar</a></nav></header>`;
const FOOT = `<footer class="pubfoot"><div><b>PacketPath</b> · practica redes como si ya trabajaras en ello: fundamentos, VLAN, subredes, Spanning Tree, ruteo, seguridad del acceso y Wi-Fi empresarial con labs de consola en Cisco, Aruba, Juniper y Extreme. Gratis y en español.</div>
<nav aria-label="Más"><a href="/aprende/">Temario</a><a href="/juegos/">Juegos</a><a href="/herramientas/">Herramientas</a><a href="/equipos/">Escuelas y empresas</a><a href="/#ayuda">Ayuda</a><a href="/#privacidad">Privacidad</a></nav><nav aria-label="Contacto y redes" class="psoc"><a href="https://www.instagram.com/packetpathacademy/" target="_blank" rel="noopener">Instagram</a><a href="https://www.tiktok.com/@packetpathacademy" target="_blank" rel="noopener">TikTok</a><a href="https://www.linkedin.com/company/packetpath/" target="_blank" rel="noopener">LinkedIn</a><a href="mailto:packetpathacademy@gmail.com">packetpathacademy@gmail.com</a></nav></footer>`;
function page({ title, desc, url, body, cur, ld, extraHead = '', scripts = '' }) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' https://cloudflareinsights.com https://xjqusoxqtwawvzuzndho.supabase.co wss://xjqusoxqtwawvzuzndho.supabase.co; worker-src 'self' blob:; manifest-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests">
<script src="/js/boot.js?v=${V}"></script>
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:image" content="${SITE}/img/og.png?v=3">
<meta property="og:type" content="article">
<meta property="og:locale" content="es_MX">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0f1d24">
<link rel="icon" type="image/svg+xml" href="/img/mark.svg">
<link rel="apple-touch-icon" href="/img/icon-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/app.css?v=${V}">
<link rel="stylesheet" href="/css/public.css?v=${V}">

${ld ? `<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ''}${extraHead}
</head>
<body class="pub">
${NAV(cur)}
<main id="main">${body}</main>
${FOOT}
${scripts}
<!-- Cloudflare Web Analytics --><script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "2634746b1fbb4860bf17ca12e2ed624f"}'></script><!-- End Cloudflare Web Analytics -->
</body>
</html>
`}
const ORG = { '@type': 'Organization', name: 'PacketPath', url: SITE + '/' };
const crumbsLD = list => ({ '@type': 'BreadcrumbList', itemListElement: list.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })) });
// Sin código dentro de las páginas: cada <script> en línea se guarda como archivo en js/pub/ (la CSP no permite 'unsafe-inline').
const crypto = require('crypto');
const extern = html => html.replace(/<script>([\s\S]*?)<\/script>/g, (m, code) => {
  const h = crypto.createHash('sha1').update(code).digest('hex').slice(0, 10), rel = `js/pub/${h}.js`, f = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true }); if (!fs.existsSync(f)) fs.writeFileSync(f, code);
  return `<script src="/${rel}"></script>`;
});
const write = (rel, html) => { if (rel.endsWith('.html')) html = extern(html); const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html) };

/* ---------- lección ---------- */
function lessonHTML(L, k) {
  const secs = []; let cur = { t: null, h: '' };
  for (const p of L.body) {
    const m = p.match(/^<h3>([\s\S]*?)<\/h3>([\s\S]*)$/);
    if (m) { if (cur.t || cur.h.trim()) secs.push(cur); cur = { t: m[1], h: m[2] } }
    else if (/^Juega abajo/.test(p)) cur.h += `<p class="pubplay">🎮 ${p.replace(/^Juega abajo:?\s*/, '')} <a href="/#leccion-${k}">Juégalo en la lección interactiva →</a></p>`;
    else cur.h += p.startsWith('<') ? p : `<p>${p}</p>`
  }
  secs.push(cur); let n = 0;
  return secs.map(s => s.t ? `<section class="lsec"><header class="lsh"><span class="lnum">${String(++n).padStart(2, '0')}</span><h2>${s.t}</h2></header><div class="lsb">${s.h}</div></section>` : `<div class="lintro">${s.h}</div>`).join('')
}
function quizHTML(L, k) {
  const qs = (L.quiz || []).slice(0, 4);
  if (!qs.length) return '';
  return `<section class="pubquiz"><h2>Ponte a prueba</h2><p class="small">Piensa tu respuesta y después ábrela. En la <a href="/#leccion-${k}">lección interactiva</a> hay más preguntas y suma puntos.</p>${qs.map((q, i) => `<div class="pq"><p><b>${i + 1}.</b> ${q.q}</p><ol type="a">${(q.o || []).map(o => `<li>${esc(strip(o))}</li>`).join('')}</ol><details><summary>Ver respuesta</summary><p><b>${esc(strip((q.o || [])[q.a] || ''))}</b>. ${q.why || ''}</p></details></div>`).join('')}</section>`
}
function defsHTML(L) {
  if (!L.def || !L.def.length) return '';
  return `<section class="pubdefs"><h2>Palabras clave</h2><dl>${L.def.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(strip(d))}</dd>`).join('')}</dl></section>`
}
for (let i = 0; i < ALL.length; i++) {
  const x = ALL[i], L = x.L, prev = ALL[i - 1], next = ALL[i + 1], url = `/aprende/${x.slug}/`;
  const intro = strip(L.body[0] || L.story || '');
  const desc = cut(`${strip(L.t)}: ${intro}`, 158);
  const title = `${strip(L.t)} · Curso de redes gratis | PacketPath`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'LearningResource', name: strip(L.t), description: desc, inLanguage: 'es', learningResourceType: 'Lesson', educationalLevel: x.z.n < 2 ? 'Principiante' : 'Intermedio', isAccessibleForFree: true, url: SITE + url, provider: ORG, isPartOf: { '@type': 'Course', name: 'Redes desde cero hasta stacking', url: SITE + '/aprende/', provider: ORG } },
    crumbsLD([['Aprende', '/aprende/'], [`Zona ${x.z.n}: ${x.z.t}`, `/aprende/#zona-${x.z.n}`], [strip(L.t), url]])] };
  const body = `<div class="pubwrap"><article class="lec pubart">
<nav class="crumb" aria-label="Ruta"><a href="/aprende/">Aprende</a> / <a href="/aprende/#zona-${x.z.n}">Zona ${x.z.n} · ${esc(x.z.t)}</a></nav>
<h1>${L.t}</h1>
${L.story ? `<div class="pubstory"><span class="tid">El ticket</span><p>${L.story}</p></div>` : ''}
${lessonHTML(L, x.k)}
${L.real ? `<section class="lsec pubreal">${L.real.replace(/^<h3>/, '<h2>').replace(/<\/h3>/, '</h2>')}</section>` : ''}
${defsHTML(L)}
${quizHTML(L, x.k)}
<aside class="pubcard"><h2>Ahora hazlo con tus manos</h2><p>En PacketPath esta lección viene con preguntas que suman puntos, minijuegos y labs en consola de Cisco, Aruba y Juniper. Gratis.</p><p class="pubbtns"><a class="btnl" href="/#leccion-${x.k}">Abrir la lección interactiva</a><a class="btn" href="/juegos/">Ver los juegos</a></p></aside>
<nav class="pubpn" aria-label="Lecciones">${prev ? `<a href="/aprende/${prev.slug}/"><span class="small">← Anterior</span><b>${esc(strip(prev.L.t))}</b></a>` : '<span></span>'}${next ? `<a class="nx" href="/aprende/${next.slug}/"><span class="small">Siguiente →</span><b>${esc(strip(next.L.t))}</b></a>` : ''}</nav>
</article>
<aside class="pubside"><h2>Zona ${x.z.n} · ${esc(x.z.t)}</h2><ol>${x.z.les.map(y => `<li${y.k === x.k ? ' aria-current="page"' : ''}><a href="/aprende/${ALL.find(z => z.k === y.k).slug}/">${esc(strip(y.L.t))}</a></li>`).join('')}</ol><p><a href="/aprende/">Ver todo el temario →</a></p></aside></div>`;
  write(`aprende/${x.slug}/index.html`, page({ title, desc, url, body, cur: 'aprende', ld, scripts: `<script src="/js/ejdata.js?v=${V}" defer></script><script src="/js/ejsim.js?v=${V}" defer></script><script>addEventListener('DOMContentLoaded',()=>{try{window.hydrateEj&&hydrateEj(document.querySelector('.pubart'))}catch(e){}})</script>` }))
}

/* ---------- temario ---------- */
{
  const url = '/aprende/', title = 'Curso de redes gratis en español: de cero a stacking | PacketPath';
  const desc = `Temario completo y gratis: ${ALL.length} lecciones de redes en español, desde qué es una red hasta VLAN, subredes, Spanning Tree, ruteo, seguridad, Wi-Fi empresarial y un proyecto real en Cisco, Aruba y Juniper.`;
  const ld = { '@context': 'https://schema.org', '@type': 'Course', name: 'Redes desde cero hasta stacking', description: desc, inLanguage: 'es', isAccessibleForFree: true, provider: ORG, url: SITE + url, hasPart: ALL.map(x => ({ '@type': 'LearningResource', name: strip(x.L.t), url: `${SITE}/aprende/${x.slug}/` })) };
  const body = `<div class="pubwrap one"><header class="pubhero pban"><div class="pbtxt"><p class="tid">Temario gratis · ${ALL.length} lecciones</p><h1>Aprende <mark>redes</mark> desde cero, en español</h1><p>Lee cualquier lección aquí mismo. Cuando quieras practicar, ábrela en PacketPath: preguntas con puntos, minijuegos, labs en consola de Cisco, Aruba y Juniper, y certificaciones por zona.</p><p class="pubbtns"><a class="btnl" href="/">Empezar gratis</a><a class="btn" href="/juegos/">Jugar un reto</a></p></div><div class="pbvis"><div class="pbmed"><video autoplay muted loop playsinline preload="metadata" poster="/media/equipos/ruta.jpg" src="/media/equipos/ruta.mp4" aria-label="Así se ve la ruta por zonas"></video></div></div></header>
<div class="zacc">${ZONES.map((z,zi) => `<details class="zitem" id="zona-${z.n}"${zi===0?' open':''}><summary><span class="znum">${z.n}</span><span class="ztt"><b>${esc(z.t)}</b><small>${z.les.length} lecciones</small></span><span class="zchev" aria-hidden="true"></span></summary><p class="zdesc">${esc(strip(z.d || ''))}</p><ol class="zles">${z.les.map(y => { const s = ALL.find(a => a.k === y.k); return `<li><a href="/aprende/${s.slug}/"><b>${esc(strip(y.L.t))}</b><span>${esc(cut(strip(y.L.body[0] || ''), 110))}</span></a></li>` }).join('')}</ol></details>`).join('')}</div></div>`;
  write('aprende/index.html', page({ title, desc, url, body, cur: 'aprende', ld }))
}

/* ---------- herramientas ---------- */
const TOOLS = [
  { s: 'calculadora-subredes', t: 'Calculadora de subredes IPv4', d: 'Escribe una IP y su prefijo: te da la red, el broadcast, la máscara, el rango de hosts y cuántos caben, con la explicación paso a paso.' },
  { s: 'mascaras', t: 'Tabla de máscaras y prefijos CIDR', d: 'De /8 a /32: máscara decimal, wildcard, tamaño de bloque y hosts útiles. Con convertidor de máscara a prefijo.' },
  { s: 'comandos-cisco-aruba-juniper', t: 'Comandos equivalentes: Cisco, Aruba y Juniper', d: 'Los comandos de switching más usados lado a lado en Cisco IOS, Aruba AOS-CX y Juniper Junos: VLAN, trunks, guardar, STP, LAG y diagnóstico.' },
  { s: 'binario', t: 'Convertidor binario, decimal y hexadecimal', d: 'Convierte números y direcciones IP entre decimal, binario y hexadecimal, bit por bit.' }];
const toolWrap = (T, inner, extra = '') => {
  const url = `/herramientas/${T.s}/`;
  return page({ title: `${T.t} | PacketPath`, desc: T.d, url, cur: 'herramientas', ld: { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebApplication', name: T.t, description: T.d, applicationCategory: 'EducationalApplication', operatingSystem: 'Web', isAccessibleForFree: true, inLanguage: 'es', url: SITE + url, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } }, crumbsLD([['Herramientas', '/herramientas/'], [T.t, url]])] },
    body: `<div class="pubwrap one"><nav class="crumb" aria-label="Ruta"><a href="/herramientas/">Herramientas</a></nav><h1>${T.t}</h1><p class="pubdesc">${T.d}</p>${inner}
<aside class="pubcard"><h2>¿Quieres dominarlo?</h2><p>En PacketPath lo practicas con retos de tiempo, labs en consola y certificaciones por zona. Gratis.</p><p class="pubbtns"><a class="btnl" href="/">Empezar gratis</a><a class="btn" href="/juegos/">Jugar el sprint de subredes</a></p></aside></div>`, scripts: extra })
};
const ipJS = `const ip2n=s=>{const p=String(s).trim().split('.');if(p.length!==4||p.some(x=>!/^\\d{1,3}$/.test(x)||+x>255))return null;return p.reduce((a,x)=>a*256+(+x),0)},n2ip=n=>[24,16,8,0].map(s=>Math.floor(n/2**s)%256).join('.'),mask=l=>l===0?0:(2**32-2**(32-l)),bin=n=>[24,16,8,0].map(s=>(Math.floor(n/2**s)%256).toString(2).padStart(8,'0')).join('.');`;
write('herramientas/calculadora-subredes/index.html', toolWrap(TOOLS[0], `
<form class="tool" id="f" autocomplete="off"><label>Dirección IP <input id="ip" value="192.168.10.77" inputmode="decimal" spellcheck="false" aria-describedby="err"></label><label>Prefijo <select id="pl">${Array.from({ length: 31 }, (_, i) => i + 1).map(l => `<option value="${l}"${l === 26 ? ' selected' : ''}>/${l}</option>`).join('')}<option value="32">/32</option></select></label><button class="btnl">Calcular</button></form>
<p id="err" class="bad" role="alert"></p><div id="out" aria-live="polite"></div>
<section class="pubtext"><h2>Cómo se calcula (sin calculadora)</h2><ol class="pasos"><li><strong>Bloque:</strong> 256 menos el número de la máscara en el octeto que no es 255 ni 0. Con /26 la máscara es 255.255.255.192 y el bloque es 256 − 192 = 64.</li><li><strong>Red:</strong> el múltiplo del bloque que queda justo debajo de tu IP. Para .77 con bloque 64, la red es .64.</li><li><strong>Broadcast:</strong> la siguiente red menos 1: .128 − 1 = .127. Los hosts van de .65 a .126: 62 útiles (2<sup>6</sup> − 2).</li></ol><p>¿Quieres practicarlo contra reloj? Juega el <a href="/#juego-subred">Sprint de subredes</a>.</p></section>`,
  `<script>${ipJS}
const f=document.getElementById('f'),out=document.getElementById('out'),err=document.getElementById('err');
function calc(){const n=ip2n(document.getElementById('ip').value),l=+document.getElementById('pl').value;err.textContent='';if(n===null){err.textContent='Escribe una IP válida, por ejemplo 192.168.10.77';out.innerHTML='';return}
const m=mask(l),net=n-(n%2**(32-l)),bc=net+2**(32-l)-1,tot=2**(32-l),hosts=l>=31?(l===31?2:1):tot-2,first=l>=31?net:net+1,last=l>=31?bc:bc-1;
const rows=[['Red',n2ip(net)+'/'+l],['Máscara',n2ip(m)],['Wildcard',n2ip(2**32-1-m)],['Broadcast',l>=31?'—':n2ip(bc)],['Primer host',n2ip(first)],['Último host',n2ip(last)],['Hosts útiles',hosts.toLocaleString('es')+(l===31?' (enlace punto a punto, RFC 3021)':l===32?' (una sola dirección)':'')],['Direcciones en el bloque',tot.toLocaleString('es')]];
out.innerHTML='<table class="tooltab">'+rows.map(r=>'<tr><th>'+r[0]+'</th><td><code>'+r[1]+'</code></td></tr>').join('')+'</table><p class="small">En binario (la parte de red en color):</p><pre class="binview">'+[['IP',n],['Máscara',m]].map(([t,v])=>{const b=bin(v).replace(/\\./g,'');let s='',i=0;for(const c of b){s+=(i<l?'<b>'+c+'</b>':c)+((i%8===7&&i<31)?'.':'');i++}return t.padEnd(8)+s}).join('\\n')+'</pre>'}
f.addEventListener('submit',e=>{e.preventDefault();calc()});calc();
</script>`));
{
  const rows = []; for (let l = 8; l <= 32; l++) { const m = 2 ** 32 - 2 ** (32 - l), ip = n => [24, 16, 8, 0].map(s => Math.floor(n / 2 ** s) % 256).join('.'), tot = 2 ** (32 - l); rows.push(`<tr><td>/${l}</td><td><code>${ip(m)}</code></td><td><code>${ip(2 ** 32 - 1 - m)}</code></td><td>${tot.toLocaleString('es')}</td><td>${l === 32 ? 1 : l === 31 ? '2*' : (tot - 2).toLocaleString('es')}</td></tr>`) }
  write('herramientas/mascaras/index.html', toolWrap(TOOLS[1], `
<form class="tool" id="f" autocomplete="off"><label>Máscara o prefijo <input id="q" value="255.255.255.224" spellcheck="false"></label><button class="btnl">Convertir</button></form><p id="r" aria-live="polite"></p>
<div class="tablewrap"><table class="tooltab wide"><thead><tr><th>Prefijo</th><th>Máscara</th><th>Wildcard</th><th>Direcciones</th><th>Hosts útiles</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
<p class="small">* Un /31 se usa en enlaces punto a punto entre routers: sus 2 direcciones son útiles (RFC 3021). Un /32 es una sola dirección, típico de loopbacks.</p>
<section class="pubtext"><h2>Truco para recordarlos</h2><p>En el octeto que corta la máscara, los valores posibles son 128, 192, 224, 240, 248, 252, 254 y 255. El bloque es 256 menos ese número: 224 → bloque de 32, 240 → de 16, 252 → de 4.</p></section>`,
    `<script>${ipJS}
const f=document.getElementById('f'),r=document.getElementById('r');
function go(){const q=document.getElementById('q').value.trim().replace(/^\\//,'');let l=null;
if(/^\\d{1,2}$/.test(q)&&+q<=32)l=+q;else{const n=ip2n(q);if(n!==null){const b=bin(n).replace(/\\./g,'');if(/^1*0*$/.test(b))l=b.indexOf('0')<0?32:b.indexOf('0');else{r.innerHTML='<span class="bad">Esa no es una máscara válida: los unos deben ir todos juntos a la izquierda.</span>';return}}}
if(l===null){r.innerHTML='<span class="bad">Escribe una máscara (255.255.255.0) o un prefijo (24).</span>';return}
const m=mask(l);r.innerHTML='<b>/'+l+'</b> = <code>'+n2ip(m)+'</code> · wildcard <code>'+n2ip(2**32-1-m)+'</code> · '+(l>=31?(l===31?'2 direcciones (punto a punto)':'1 dirección'):(2**(32-l)-2).toLocaleString('es')+' hosts útiles')}
f.addEventListener('submit',e=>{e.preventDefault();go()});go();
</script>`))
}
{
  const R = [
    ['Entrar a configuración', 'configure terminal', 'configure terminal', 'configure'],
    ['Crear una VLAN', 'vlan 10\n name VENTAS', 'vlan 10\n name VENTAS', 'set vlans VENTAS vlan-id 10'],
    ['Puerto de acceso', 'interface g0/1\n switchport mode access\n switchport access vlan 10', 'interface 1/1/1\n no shutdown\n vlan access 10', 'set interfaces ge-0/0/1 unit 0 family ethernet-switching interface-mode access\nset interfaces ge-0/0/1 unit 0 family ethernet-switching vlan members VENTAS'],
    ['Trunk con VLAN permitidas', 'interface g0/24\n switchport mode trunk\n switchport trunk allowed vlan 10,20', 'interface 1/1/24\n no shutdown\n vlan trunk allowed 10,20', 'set interfaces ge-0/0/23 unit 0 family ethernet-switching interface-mode trunk\nset interfaces ge-0/0/23 unit 0 family ethernet-switching vlan members [ VENTAS RRHH ]'],
    ['VLAN nativa', 'switchport trunk native vlan 999', 'vlan trunk native 999\n(al definirla, se permiten todas hasta que pongas tu lista)', 'set interfaces ge-0/0/23 native-vlan-id 999\n(y la VLAN nativa también en vlan members)'],
    ['Apagar / encender un puerto', 'shutdown / no shutdown', 'shutdown / no shutdown', 'set interfaces ge-0/0/1 disable\ndelete interfaces ge-0/0/1 disable'],
    ['Guardar la configuración', 'copy running-config startup-config\n(o write memory)', 'write memory', 'commit\n(rollback 1 + commit para deshacer)'],
    ['Ver las VLAN', 'show vlan brief', 'show vlan', 'show vlans'],
    ['Ver el estado de los puertos', 'show interfaces status', 'show interface brief', 'show interfaces terse'],
    ['Ver los trunks', 'show interfaces trunk', 'show interface brief\nshow vlan', 'show ethernet-switching interfaces'],
    ['Tabla MAC', 'show mac address-table', 'show mac-address-table', 'show ethernet-switching table'],
    ['Vecinos (LLDP)', 'show lldp neighbors\n(o show cdp neighbors)', 'show lldp neighbor-info', 'show lldp neighbors'],
    ['Ver la configuración', 'show running-config', 'show running-config', 'show configuration'],
    ['Un show desde configuración', 'do show vlan brief', 'show vlan\n(se escribe directo)', 'run show vlans'],
    ['Prioridad de STP (ser root)', 'spanning-tree vlan 10 priority 4096', 'spanning-tree priority 1\n(multiplica por 4096)', 'set protocols rstp bridge-priority 4k'],
    ['Puerto de usuario (edge)', 'spanning-tree portfast\nspanning-tree bpduguard enable', 'spanning-tree port-type admin-edge\nspanning-tree bpdu-guard', 'set protocols rstp interface ge-0/0/1 edge\nset protocols rstp bpdu-block-on-edge'],
    ['Ver Spanning Tree', 'show spanning-tree', 'show spanning-tree', 'show spanning-tree bridge\nshow spanning-tree interface'],
    ['LAG con LACP', 'interface range g0/23 - 24\n channel-group 1 mode active', 'interface lag 1\n no shutdown\n no routing\n lacp mode active\n vlan trunk allowed 10,20\ninterface 1/1/23\n no shutdown\n lag 1', 'set chassis aggregated-devices ethernet device-count 1\nset interfaces ge-0/0/23 ether-options 802.3ad ae0\nset interfaces ae0 aggregated-ether-options lacp active\nset interfaces ae0 unit 0 family ethernet-switching interface-mode trunk'],
    ['Ver el LAG', 'show etherchannel summary', 'show lacp interfaces', 'show lacp interfaces']];
  const td = c => `<td><pre>${esc(c)}</pre></td>`;
  write('herramientas/comandos-cisco-aruba-juniper/index.html', toolWrap(TOOLS[2], `
<label class="tool one">Buscar <input id="q" type="search" placeholder="vlan, trunk, guardar, lacp…" spellcheck="false"></label>
<div class="tablewrap"><table class="tooltab wide cmdtab" id="t"><thead><tr><th>Tarea</th><th>Cisco IOS</th><th>Aruba AOS-CX</th><th>Juniper Junos</th></tr></thead><tbody>${R.map(r => `<tr><th scope="row">${esc(r[0])}</th>${td(r[1])}${td(r[2])}${td(r[3])}</tr>`).join('')}</tbody></table></div>
<p class="small">Interfaces de ejemplo: Cisco <code>g0/1</code>, Aruba <code>1/1/1</code>, Juniper <code>ge-0/0/1</code> (Juniper cuenta los puertos desde 0). En Juniper los cambios se aplican hasta el <code>commit</code>.</p>`,
    `<script>const q=document.getElementById('q'),rows=[...document.querySelectorAll('#t tbody tr')];q.addEventListener('input',()=>{const s=q.value.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');rows.forEach(r=>{r.hidden=s&&!r.textContent.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').includes(s)})})</script>`))
}
write('herramientas/binario/index.html', toolWrap(TOOLS[3], `
<form class="tool" id="f" autocomplete="off"><label>Número o IP <input id="q" value="192.168.10.1" spellcheck="false"></label><button class="btnl">Convertir</button></form><div id="r" aria-live="polite"></div>
<section class="pubtext"><h2>Los 8 bits de un octeto</h2><p>Cada bit vale el doble que el de su derecha: <code>128 64 32 16 8 4 2 1</code>. Para pasar 192 a binario, ve de izquierda a derecha restando: 192 = 128 + 64 → <code>11000000</code>.</p><p>Practícalo jugando: <a href="/#juego-binario">enciende los bits</a>.</p></section>`,
  `<script>const f=document.getElementById('f'),r=document.getElementById('r');
function go(){const s=document.getElementById('q').value.trim();let h='';
if(/^\\d{1,3}(\\.\\d{1,3}){3}$/.test(s)){const p=s.split('.').map(Number);if(p.some(x=>x>255)){r.innerHTML='<p class="bad">Cada octeto va de 0 a 255.</p>';return}
h='<table class="tooltab"><tr><th>Decimal</th><td><code>'+p.join('.')+'</code></td></tr><tr><th>Binario</th><td><code>'+p.map(x=>x.toString(2).padStart(8,'0')).join('.')+'</code></td></tr><tr><th>Hexadecimal</th><td><code>'+p.map(x=>x.toString(16).toUpperCase().padStart(2,'0')).join('.')+'</code></td></tr></table>'}
else{let n=null;if(/^0x[0-9a-f]+$/i.test(s))n=parseInt(s,16);else if(/^0b[01]+$/i.test(s))n=parseInt(s.slice(2),2);else if(/^[01]{5,}$/.test(s))n=parseInt(s,2);else if(/^\\d+$/.test(s))n=+s;
if(n===null||!isFinite(n)||n>4294967295){r.innerHTML='<p class="bad">Escribe un número (200), binario (0b11001000 o 11001000), hexadecimal (0xC8) o una IP.</p>';return}
h='<table class="tooltab"><tr><th>Decimal</th><td><code>'+n+'</code></td></tr><tr><th>Binario</th><td><code>'+n.toString(2)+'</code></td></tr><tr><th>Hexadecimal</th><td><code>0x'+n.toString(16).toUpperCase()+'</code></td></tr></table>'}
r.innerHTML=h}
f.addEventListener('submit',e=>{e.preventDefault();go()});go();</script>`));
write('herramientas/index.html', page({ title: 'Herramientas gratis para redes: subredes, máscaras, comandos | PacketPath', desc: 'Calculadora de subredes, tabla de máscaras CIDR, convertidor binario y comandos equivalentes entre Cisco, Aruba y Juniper. Gratis y en español.', url: '/herramientas/', cur: 'herramientas',
  body: `<div class="pubwrap one"><header class="pubhero pban"><div class="pbtxt"><p class="tid">Gratis · sin cuenta</p><h1>Herramientas para el <mark>día a día</mark> en <mark>redes</mark></h1><p>Úsalas en el trabajo o mientras estudias. Cada una explica el cómo, no solo el resultado.</p></div><div class="pbvis"><div class="pbmed pbtool"><svg class="pbsvg" viewBox="0 0 360 240" aria-hidden="true"><rect x="10" y="10" width="340" height="220" rx="16" fill="#0b1513" stroke="rgba(74,222,128,.35)"/><text x="30" y="46" fill="#6b8f80" font-family="IBM Plex Mono, ui-monospace, monospace" font-size="13">IP / prefijo</text><rect x="30" y="56" width="300" height="38" rx="9" fill="#101e1b" stroke="#2dd4bf"/><text x="44" y="81" fill="#e8f3ee" font-family="IBM Plex Mono, ui-monospace, monospace" font-size="17">192.168.10.77 /27<tspan class="cur">▍</tspan></text><g font-family="IBM Plex Mono, ui-monospace, monospace" font-size="14"><text x="30" y="126" fill="#6b8f80">Red</text><text x="150" y="126" fill="#4ade80" class="r1">192.168.10.64</text><text x="30" y="154" fill="#6b8f80">Broadcast</text><text x="150" y="154" fill="#4ade80" class="r2">192.168.10.95</text><text x="30" y="182" fill="#6b8f80">Máscara</text><text x="150" y="182" fill="#4ade80" class="r3">255.255.255.224</text><text x="30" y="210" fill="#6b8f80">Hosts</text><text x="150" y="210" fill="#facc15" class="r4">30 útiles</text></g></svg></div></div></header><div class="prows">${TOOLS.map((T,i) => `<a class="prow" href="/herramientas/${T.s}/"><i>${String(i+1).padStart(2,'0')}</i><span><b>${T.t}</b><small>${T.d}</small></span><em aria-hidden="true">→</em></a>`).join('')}</div></div>` }));

/* ---------- juegos ---------- */
const GAMES = [
  ['puertos', '⚡ Puertos relámpago', '60 segundos: ¿qué puerto usa cada servicio? SSH, DNS, HTTPS, DHCP…'],
  ['subred', '🧮 Sprint de subredes', 'Red, broadcast, hosts y máscara contra reloj. El entrenamiento de las certificaciones.'],
  ['osi', '🧱 ¿En qué capa va?', 'Switch, router, MAC, TCP, HTTP… acomoda cada cosa en su capa del modelo OSI.'],
  ['vendor', '🏷️ ¿De qué fabricante?', 'Un comando en pantalla: ¿es de Cisco, Aruba o Juniper?'],
  ['binario', '💡 Enciende los bits', 'Forma números prendiendo y apagando bits. Así se entienden las máscaras.'],
  ['cable', '🔌 El cable correcto', 'Cobre o fibra, directo o cruzado, y el orden T568B.'],
  ['switch', '🔀 Piensa como switch', 'Aprende, reenvía, inunda: decide qué hace el switch con cada frame.'],
  ['paquete', '📦 Viaje del paquete', 'Sigue un ping salto por salto: ARP, switch, router.'],
  ['comando', '⌨️ El comando exacto', 'Escribe el comando correcto en Cisco, Aruba o Juniper.'],
  ['traductor', '🔁 Traductor de comandos', 'Pasa un comando de Cisco a Aruba o Juniper.'],
  ['error', '🔍 Encuentra el error', 'Una configuración con un detalle mal. ¿Lo ves?'],
  ['orden', '🧩 Ordena los pasos', 'Pon en orden los pasos de una configuración real.'],
  ['trunk', '🏷️ ¿Con etiqueta o sin etiqueta?', 'Trunks 802.1Q: VLAN nativa, permitidas y qué sale por el cable.'],
  ['stp', '🌳 ¿Quién es el root?', 'Spanning Tree: prioridades, MAC y quién gana la elección del root bridge.'],
  ['lacp', '🔗 ¿Sube el LAG?', 'LACP active, passive y on: ¿se ponen de acuerdo?'],
  ['ruta', '🧭 ¿Qué ruta gana?', 'Tablas de ruteo: prefijo más largo y distancia administrativa.'],
  ['acl', '🚧 ¿Pasa o no pasa?', 'ACL de arriba abajo, primera coincidencia y deny implícito.'],
  ['wifi', '📶 Canales y PoE', 'Canales de 2.4 GHz que no se enciman y cuánta energía pide cada equipo.'],
  ['borde', '🛡️ Borde y BGP', 'Firewall con estado, NAT, puertos de VPN y qué ruta BGP gana.'],
  ['ops', '📊 Turno de operación', 'Syslog, bytes a Mbps, códigos de API, Netmiko y Ansible contra reloj.'],
  ['v6q', '📞 IPv6 y voz', 'Tipos de IPv6, la forma correcta, el RA, las marcas DSCP y el ancho de banda de una llamada.'],
  ['ha', '🛟 Alta disponibilidad', 'MAC virtuales de VRRP y HSRP, tracking, multicast e IGMP, y qué camino elige una SD-WAN.']];
write('juegos/index.html', page({ title: 'Juegos para aprender redes gratis: subredes, puertos, OSI, comandos | PacketPath', desc: 'Juegos gratis en español para aprender redes: sprint de subredes, puertos relámpago, capas OSI, bits, cables y comandos de Cisco, Aruba y Juniper.', url: '/juegos/', cur: 'juegos',
  ld: { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Juegos para aprender redes', itemListElement: GAMES.map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g[1].replace(/^\S+\s/, ''), url: `${SITE}/#juego-${g[0]}` })) },
  body: `<div class="pubwrap one"><header class="pubhero pban"><div class="pbtxt"><p class="tid">Juega y aprende · sin cuenta</p><h1>Aprende redes <mark>jugando</mark></h1><p>Rondas cortas, con explicación en cada respuesta. Juega sin registrarte; con cuenta guardas tu récord y subes en el ranking.</p></div><div class="pbvis"><div class="pbmed pbphone"><video autoplay muted loop playsinline preload="metadata" poster="/media/equipos/juego.jpg" src="/media/equipos/juego.mp4" aria-label="Así se ve un juego"></video></div></div></header><div class="prows">${GAMES.map((g,i) => `<a class="prow" href="/#juego-${g[0]}"><i>${String(i+1).padStart(2,'0')}</i><span><b>${g[1]}</b><small>${g[2]}</small></span><em aria-hidden="true">Jugar →</em></a>`).join('')}</div></div>` }));


/* ---------- escuelas y empresas ---------- */
{const CFG=fs.readFileSync(path.join(ROOT,'js/config.js'),'utf8'),SBU=(CFG.match(/supabaseUrl:\s*'([^']+)'/)||[])[1],SBK=(CFG.match(/supabaseKey:\s*'([^']+)'/)||[])[1];
const ZN=['¿Qué es una red?','Switching','IP y subredes','Trunks y VLAN nativa','Spanning Tree','Agregación de enlaces','Ruteo entre VLAN','Ruteo entre sedes'];
const DECK='\n<section class="eqd" aria-roledescription="presentación" aria-label="Presentación de PacketPath para escuelas y empresas">\n<div class="eqd-stage" tabindex="0">\n<div class="eqd-prog"></div>\n<div class="eqd-s" data-t="7000" aria-roledescription="diapositiva">\n <svg class="eqd-net" viewBox="0 0 400 300" aria-hidden="true"><path id="eqp1" class="ln" d="M40 150 L150 70 L270 90 L360 160 L250 230 L130 220 Z M150 70 L250 230 M270 90 L130 220"/><circle class="pk" r="6"><animateMotion dur="5s" repeatCount="indefinite"><mpath href="#eqp1"/></animateMotion></circle><circle class="pk" r="5" style="fill:#2dd4bf;filter:drop-shadow(0 0 6px #2dd4bf)"><animateMotion dur="7s" begin="1.5s" repeatCount="indefinite"><mpath href="#eqp1"/></animateMotion></circle><circle class="nd" cx="40" cy="150" r="13"/><circle class="nd" cx="150" cy="70" r="13"/><circle class="nd" cx="270" cy="90" r="13"/><circle class="nd" cx="360" cy="160" r="13"/><circle class="nd" cx="250" cy="230" r="13"/><circle class="nd" cx="130" cy="220" r="13"/></svg>\n <div class="eqd-cover"><span class="eqd-k">Presentación · 8 diapositivas</span><h3>Tus alumnos practican <em>como si ya trabajaran en redes.</em></h3><p>Tickets reales, consola de switch y un cuarto de telecom en 3D. Y tú ves quién de verdad entiende.</p><div class="eqd-chips"><span>Gratis</span><span>En español</span><span>Cisco · Aruba · Juniper</span><span>Sin instalar nada</span></div></div>\n</div>\n<div class="eqd-s" aria-roledescription="diapositiva">\n <span class="eqd-k">El reto</span><h3>Enseñar redes sin equipo <em>es cuesta arriba.</em></h3>\n <div class="eqd-cards"><div class="eqd-card"><i>🧰</i><b>El equipo físico es caro</b><span>Un rack de práctica cuesta mucho y alcanza para pocos alumnos a la vez.</span></div><div class="eqd-card"><i>🔁</i><b>Se practica en un solo fabricante</b><span>Y en el trabajo les toca otro: cambian la sintaxis, los defaults y la forma de guardar.</span></div><div class="eqd-card"><i>🤔</i><b>No sabes quién entendió</b><span>Las prácticas se copian y el examen escrito no muestra si alguien sabe configurar.</span></div></div>\n</div>\n<div class="eqd-s" aria-roledescription="diapositiva">\n <span class="eqd-k">La ruta</span><h3>De cero a un proyecto real completo, <em>en 11 zonas.</em></h3><p>Cada zona termina con un examen y un lab sin ayuda. Si lo pasa, gana un certificado.</p>\n <div class="eqd-path">__ZONES__</div>\n <div class="eqd-stats"><div><b>__NLES__</b><span>lecciones</span></div><div><b>40+</b><span>labs de consola y 3D</span></div><div><b>11</b><span>certificados por zona</span></div></div>\n</div>\n<div class="eqd-s two" aria-roledescription="diapositiva">\n <div class="col"><span class="eqd-k">Práctica física, sin hardware</span><h3>Un cuarto de telecom <em>en 3D.</em></h3><p>Llevan patch cords, fibra y cable de consola entre racks, patch panel y escritorios. Después configuran el switch que acaban de conectar.</p><ul class="eqd-list"><li>Funciona en el navegador, también en celular</li><li>Misiones con fallas que hay que encontrar</li></ul></div>\n <div class="eqd-media"><span class="tag">Grabación real</span><video data-src="/media/equipos/cuarto3d.mp4" poster="/media/equipos/cuarto3d.jpg" muted loop playsinline preload="none" aria-label="Video del cuarto de telecom en 3D"></video></div>\n</div>\n<div class="eqd-s two" data-t="11000" aria-roledescription="diapositiva">\n <div class="col"><span class="eqd-k">3 fabricantes, un mismo tema</span><h3>Lo mismo, <em>con la sintaxis real</em> de cada uno.</h3><p>Así se ve el ruteo entre VLAN en cada fabricante. Toca uno para verlo:</p><div class="eqd-tabs" role="tablist"><button type="button" data-v="cisco" aria-selected="true">Cisco</button><button type="button" data-v="aruba" aria-selected="false">Aruba</button><button type="button" data-v="juniper" aria-selected="false">Juniper</button></div></div>\n <div class="eqd-term" aria-live="off"></div>\n</div>\n<div class="eqd-s two" aria-roledescription="diapositiva">\n <div class="col"><span class="eqd-k">Para el instructor</span><h3>Ves el avance real <em>de cada alumno.</em></h3><ul class="eqd-list"><li>Calificaciones y explicaciones con sus propias palabras</li><li>Alertas cuando alguien intenta pegar comandos</li><li>Labs con fallas al azar: cada quien recibe uno distinto</li><li>Clases privadas para abrir temas avanzados a tu grupo</li></ul></div>\n <div class="eqd-dash" aria-label="Ejemplo del panel con datos de muestra"><div class="hd"><span>Grupo de ejemplo · Redes 2</span><span>datos de muestra</span></div>\n  <div class="eqd-row"><span>Alumno A</span><span class="bar"><i data-w="92%"></i></span><em>Zona 4</em></div>\n  <div class="eqd-row"><span>Alumno B</span><span class="bar"><i data-w="74%"></i></span><em>Zona 3</em></div>\n  <div class="eqd-row"><span>Alumno C</span><span class="bar"><i data-w="58%"></i></span><em class="w">pegó comandos</em></div>\n  <div class="eqd-row"><span>Alumno D</span><span class="bar"><i data-w="41%"></i></span><em>Zona 2</em></div>\n  <div class="eqd-row"><span>Alumno E</span><span class="bar"><i data-w="23%"></i></span><em class="w">revisar explicación</em></div></div>\n</div>\n<div class="eqd-s two" aria-roledescription="diapositiva">\n <div class="col"><span class="eqd-k">Motivación que se nota</span><h3>Certificados verificables <em>y juegos de 90 segundos.</em></h3><p>Cada certificado se verifica con un código y se agrega a LinkedIn. Entre clases practican con juegos y ranking del grupo.</p><div class="eqd-cert"><small>CERTIFICADO · ZONA 1</small><b>Switching</b><span>Lab aprobado sin ayuda · 90/100 o más</span><code>Verificable en packetpath.com.mx</code></div></div>\n <div class="eqd-media eqd-phone"><video data-src="/media/equipos/juego.mp4" poster="/media/equipos/juego.jpg" muted loop playsinline preload="none" aria-label="Video del juego de subredes"></video></div>\n</div>\n<div class="eqd-s" data-t="12000" aria-roledescription="diapositiva">\n <span class="eqd-k">Cómo empezar</span><h3>Tu grupo puede empezar <em>esta semana.</em></h3>\n <div class="eqd-steps"><div><b>Nos escribes</b><span>Cuántas personas son y qué necesitan aprender.</span></div><div><b>Te damos acceso de instructor</b><span>Para ver el avance y abrir clases privadas.</span></div><div><b>Tus alumnos entran gratis</b><span>Crean su cuenta y empiezan por su zona.</span></div></div>\n <div class="eqd-cta"><a class="p" href="#contacto">Quiero usarlo con mi grupo</a><a class="s" href="/">Probarlo yo primero</a></div>\n</div>\n<div class="eqd-ctl"><button type="button" data-a="prev" aria-label="Anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="eqd-dots"></div><span class="eqd-num"></span><button type="button" data-a="fs" aria-label="Pantalla completa"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button><button type="button" data-a="next" aria-label="Siguiente"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>\n</div>\n<p class="eqd-hint"><span class="lg">Avanza sola · usa las flechas, desliza en el celular o toca los puntos</span><span class="sm">Avanza sola · desliza para cambiar</span></p>\n</section>'.replace('__ZONES__',ZN.map((t,i)=>`<div class="eqd-z"><u style="animation-delay:${(0.5+i*0.4).toFixed(1)}s">${i}</u><b>${t}</b></div>`).join('')).replace('__NLES__',String(ALL.length));
const F=[['📊','Panel de instructor','Ves el avance de cada alumno, sus calificaciones, sus explicaciones con sus palabras y alertas cuando alguien intenta pegar comandos.'],['🎓','Certificados verificables','Un examen por zona con lab práctico sin ayuda. Cada certificado tiene un código que cualquiera puede verificar y se agrega a LinkedIn.'],['🔀','Cisco, Aruba y Juniper','Los mismos temas en los tres fabricantes, con su sintaxis real. Tus alumnos llegan al trabajo sabiendo moverse en el equipo que les toque.'],['🧪','Labs con fallas reales','Tickets de troubleshooting con fallas escondidas al azar: cada alumno recibe un lab distinto, así no se copian la respuesta.'],['🔓','Clases privadas','Abres un tema avanzado (por ejemplo, stacking VSF de 5 switches) solo a los alumnos de un proyecto, aunque no hayan llegado a esa zona.'],['💻','Sin instalar nada','Funciona en el navegador, en computadora y en celular. No hace falta Packet Tracer ni equipo físico.']];
write('equipos/index.html', page({ title: 'PacketPath para escuelas y empresas: forma a tu grupo en redes | PacketPath', desc: 'Usa PacketPath con tu grupo o tus becarios: panel de instructor, labs de consola en Cisco, Aruba, Juniper y Extreme, certificados verificables y clases privadas. Gratis y en español.', url: '/equipos/', cur: 'equipos', extraHead: `<link rel="stylesheet" href="/css/eqdeck.css?v=${V}"><link rel="stylesheet" href="/css/pstage.css?v=${V}">`,
 body: `<div class="pstage" data-stage>
<nav class="psteps" role="tablist" aria-label="Secciones"><button type="button" role="tab" data-p="0" aria-selected="true"><i>1</i><span>Inicio</span></button><button type="button" role="tab" data-p="1" aria-selected="false"><i>2</i><span>Presentación</span></button><button type="button" role="tab" data-p="2" aria-selected="false"><i>3</i><span>Qué incluye</span></button><button type="button" role="tab" data-p="3" aria-selected="false"><i>4</i><span>Contacto</span></button></nav>
<div class="pview"><div class="ptrack">
<section class="ppanel" data-p="0" aria-label="Inicio"><div class="pin phero"><p class="tid">Para escuelas y empresas</p><h1>Forma a tu grupo en redes con <mark>práctica de verdad</mark></h1><p class="plead">Para profesores, coordinadores y empresas que reciben becarios: <b>un mismo método</b>, <b>avance medible</b> y <b>labs en los tres fabricantes</b> que van a encontrar en el trabajo.</p><div class="pcta"><button type="button" class="btnl" data-go="1">Ver la presentación →</button><button type="button" class="btn" data-go="3">Quiero usarlo con mi grupo</button></div><ul class="pmini"><li><b>Gratis</b> para tus alumnos</li><li><b>Panel</b> para el instructor</li><li><b>Certificados</b> verificables</li></ul></div></section>
<section class="ppanel" data-p="1" id="presentacion" aria-label="Presentación"><div class="pin">${DECK}</div></section>
<section class="ppanel" data-p="2" aria-label="Qué incluye"><div class="pin"><p class="tid">Qué incluye</p><h2>Todo lo que necesitas para <mark>tu grupo</mark></h2><ul class="pfeat">${F.map(f=>`<li><i aria-hidden="true">${f[0]}</i><span><b>${f[1]}</b><small>${f[2]}</small></span></li>`).join('')}</ul><ol class="pthree"><li><b>Nos escribes</b> cuántos son y qué necesitan</li><li><b>Te damos acceso</b> de instructor</li><li><b>Tus alumnos entran</b> gratis y empiezan</li></ol><div class="pcta"><button type="button" class="btnl" data-go="3">Escríbenos →</button></div></div></section>
<section class="ppanel" data-p="3" id="contacto" aria-label="Contacto"><div class="pin eqform"><div class="eqfi"><span class="eqk">Contacto</span><h2>Cuéntanos de <mark>tu grupo</mark></h2><p>Te respondemos al contacto que dejes. No compartimos tus datos.</p><p class="small">¿Prefieres correo? <a href="mailto:packetpathacademy@gmail.com">packetpathacademy@gmail.com</a></p></div>
<form id="lf" novalidate><label>Tu nombre<input name="name" required minlength="2" maxlength="80" autocomplete="name"></label>
<label>Escuela o empresa<input name="org" required minlength="2" maxlength="120" autocomplete="organization"></label>
<div class="eqrow"><label>Tipo<select name="kind"><option value="escuela">Escuela o universidad</option><option value="empresa">Empresa</option><option value="otro">Otro</option></select></label><label>¿Cuántas personas?<input name="size" maxlength="20" inputmode="numeric" placeholder="Ej. 25"></label></div>
<label>Correo o WhatsApp<input name="contact" required minlength="5" maxlength="120" placeholder="tu@correo.com o 55 1234 5678"></label>
<label>¿Qué necesitan aprender? <span class="small">(opcional)</span><textarea name="message" maxlength="1000" rows="4"></textarea></label>
<label class="hp" aria-hidden="true">No llenar<input name="website" tabindex="-1" autocomplete="off"></label>
<button class="btnl" type="submit">Enviar</button><p id="lfm" class="small" role="status"></p></form></div></section>
</div></div>
<div class="pctl"><button type="button" class="pnav" data-d="-1" aria-label="Anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><span class="pdots"><button type="button" data-p="0" aria-label="Inicio" aria-current="true"></button><button type="button" data-p="1" aria-label="Presentación"></button><button type="button" data-p="2" aria-label="Qué incluye"></button><button type="button" data-p="3" aria-label="Contacto"></button></span><button type="button" class="pnav" data-d="1" aria-label="Siguiente"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
</div>`,
 scripts: `<script src="/js/eqdeck.js?v=${V}" defer></script><script src="/js/pstage.js?v=${V}" defer></script><script>(function(){var f=document.getElementById('lf'),m=document.getElementById('lfm');f.addEventListener('submit',function(e){e.preventDefault();if(f.website.value)return;
var d={name:f.name.value.trim(),org:f.org.value.trim(),kind:f.kind.value,size:f.size.value.trim()||null,contact:f.contact.value.trim(),message:f.message.value.trim()||null};
if(d.name.length<2||d.org.length<2||d.contact.length<5){m.textContent='Completa tu nombre, tu escuela o empresa y un correo o WhatsApp.';return}
var b=f.querySelector('button');b.disabled=true;m.textContent='Enviando…';
fetch(${JSON.stringify((SBU||'')+'/rest/v1/leads')},{method:'POST',headers:{'apikey':${JSON.stringify(SBK||'')},'Authorization':'Bearer '+${JSON.stringify(SBK||'')},'Content-Type':'application/json','Prefer':'return=minimal'},body:JSON.stringify(d)}).then(function(r){if(!r.ok)throw r;f.innerHTML='<p><b>¡Listo, recibimos tu mensaje!</b></p><p>Te escribimos pronto al contacto que dejaste.</p>'}).catch(function(){b.disabled=false;m.textContent='No se pudo enviar. Intenta de nuevo en un momento.'})})})();</script>` }));}
/* ---------- sitemap y robots ---------- */
const today = new Date().toISOString().slice(0, 10);
const urls = ['/', '/aprende/', ...ALL.map(x => `/aprende/${x.slug}/`), '/herramientas/', ...TOOLS.map(T => `/herramientas/${T.s}/`), '/juegos/', '/equipos/'];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /supabase/\nDisallow: /tools/\n\nSitemap: ${SITE}/sitemap.xml\n`);
fs.writeFileSync(path.join(ROOT, 'aprende', 'slugs.json'), JSON.stringify(Object.fromEntries(ALL.map(x => [x.k, x.slug]))));
{ const ap = path.join(ROOT, 'js', 'app.js'); let a = fs.readFileSync(ap, 'utf8'); a = a.replace(/const PUBSLUG=\{[^\n]*\};/, 'const PUBSLUG=' + JSON.stringify(Object.fromEntries(ALL.map(x => [x.k, x.slug]))) + ';'); fs.writeFileSync(ap, a) }
console.log('ok', ALL.length, 'lecciones,', urls.length, 'URLs');
