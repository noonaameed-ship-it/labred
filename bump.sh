#!/bin/sh
# Cambia la versión de css/js en index.html para que los navegadores descarguen lo nuevo.
V=$(date +%Y%m%d%H%M)
sed -i -E "s#(css/app\.css|js/config\.js|js/content\.js|js/content0\.js|js/content2\.js|js/content3\.js|js/content4\.js|js/content5\.js|js/content6\.js|js/content7\.js|js/content8\.js|js/content9\.js|js/content10\.js|js/content11\.js|js/content12\.js|js/content13\.js|js/content14\.js|js/content15\.js|js/content16\.js|js/content17\.js|js/d3track\.js|js/ejsim\.js|js/ejdata\.js|js/place\.js|js/lab\.js|js/app\.js|js/boot\.js|js/stackl\.js)(\?v=[0-9]+)?\"#\1?v=$V\"#g" index.html
sed -i -E "s#(site3d-(cli|mis|rpg|xsol)\.js)(\?v=[0-9]+)?'#\1?v=$V'#g" js/site3d.js js/site3d-mis.js
# La página revisa este archivo para avisar/actualizarse sola cuando hay versión nueva.
printf '{"v":"%s"}\n' "$V" > version.json
