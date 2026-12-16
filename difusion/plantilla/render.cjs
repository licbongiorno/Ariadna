// Renderiza cada .p de un HTML a JPEG 1080x1350.
// Uso: node difusion/plantilla/render.cjs <archivo.html> <carpeta-salida>
const {chromium}=require('playwright');const path=require('path');
(async()=>{const [html,out]=process.argv.slice(2);
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350}});
await p.goto('file://'+path.resolve(html));await p.evaluate(()=>document.fonts.ready);
for(const el of await p.locator('.p').all()){const id=await el.getAttribute('id');
 await el.screenshot({path:path.join(out,id+'.jpg'),type:'jpeg',quality:90});console.log(id);}
await b.close();})();
