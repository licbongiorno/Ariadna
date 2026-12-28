import json,html
# Arma el carrusel de presentación de profesionales.
# Uso: python3 difusion/conoce/carrusel.py <datos.json> <carpeta-salida> "<Etiqueta>" "<Título portada>"
# datos.json: lista con n, area, mat, tel, enf, trab, edades, mods, lugares, cob, cobx, flags, acepta, ig, foto (ruta local o "").
# Escribe <carpeta-salida>/carrusel.html; renderizar con: node difusion/plantilla/render.cjs <carpeta>/carrusel.html <carpeta>
import sys,os
R=os.path.dirname(os.path.abspath(__file__)); F=os.path.join(R,'..','..','api','_fonts'); F=os.path.abspath(F)
DATOS,OUT,KICK,TIT=sys.argv[1],sys.argv[2],sys.argv[3],sys.argv[4]
ps=json.load(open(DATOS))
groups=[ps[k:k+7] for k in range(0,len(ps),7)]
e=html.escape; mark=open(f'{R}/mark.svgfrag').read().strip(); icons=open(f'{R}/iconos.svgfrag').read()
def ini(n):
  w=[x for x in n.replace('.',' ').replace('-',' ').split() if x[0].isalpha()]; return (w[0][0]+(w[1][0] if len(w)>1 else '')).upper()
def avatar(p,size,cls="av"):
  return f'<img class="{cls}" style="width:{size}px;height:{size}px" src="file://{p["foto"]}">' if p['foto'] else f'<div class="{cls} mono" style="width:{size}px;height:{size}px;font-size:{int(size*.36)}px">{ini(p["n"])}</div>'
ico=lambda i,c="":f'<svg class="ic {c}" viewBox="0 0 24 24"><use href="#{i}"/></svg>'
css=f"""
@font-face{{font-family:Serif;src:url(file://{F}/DMSerifDisplay-Regular.ttf)}}
@font-face{{font-family:Sans;src:url(file://{F}/DMSans-Regular.ttf)}}
@font-face{{font-family:Sans;font-weight:600;src:url(file://{F}/DMSans-SemiBold.ttf)}}
*{{margin:0;box-sizing:border-box}} body{{background:#999}}
:root{{--g:#2a6052;--g2:#3b7d69;--gs:#e6f1ec;--t:#b86f4f;--ts:#f6ece5;--ink:#1a2e2b;--mu:#4f6762;--bg:#f5f3ee;--line:#dde3e0}}
.p{{width:1080px;height:1350px;position:relative;overflow:hidden;background:var(--bg);font-family:Sans;color:var(--ink);margin-bottom:20px;padding:64px 64px 0}}
.p:before{{content:"";position:absolute;right:-180px;top:-180px;width:520px;height:520px;border-radius:50%;background:radial-gradient(circle,#e6f1ec 0,rgba(230,241,236,0) 70%)}}
.top{{position:relative;display:flex;justify-content:space-between;align-items:center;height:56px}}
.kick{{font-size:24px;letter-spacing:.18em;text-transform:uppercase;color:var(--t);font-weight:600}}
.kick span{{color:var(--mu);margin-left:10px}}
.brand{{display:flex;align-items:center;gap:12px;font-family:Serif;font-size:32px;color:var(--g)}} .brand svg{{width:78px;color:#c07d5e}} .brand i{{color:var(--t)}}
.card{{position:relative;margin-top:28px;background:#fff;border-radius:40px;box-shadow:0 2px 2px rgba(26,46,43,.04),0 24px 48px -24px rgba(26,46,43,.22);height:1086px;overflow:hidden;display:flex;flex-direction:column}}
.head{{display:flex;gap:36px;align-items:center;padding:40px 48px 30px;background:linear-gradient(180deg,var(--gs) 0,#fff 100%)}}
.av{{flex:none;border-radius:50%;object-fit:cover;border:8px solid #fff;box-shadow:0 8px 24px -8px rgba(26,46,43,.35)}}
.mono{{display:flex;align-items:center;justify-content:center;background:var(--g);color:#fff;font-family:Serif}}
.area{{display:inline-block;background:#a25a3a;color:#fff;font-weight:600;font-size:22px;letter-spacing:.14em;text-transform:uppercase;border-radius:999px;padding:8px 20px}}
.nm{{font-family:Serif;font-size:60px;line-height:1.04;color:var(--g);margin-top:16px}}
.mat{{margin-top:12px;font-size:25px;color:var(--mu);letter-spacing:.02em}}
.body{{flex:1;min-height:0;overflow:hidden;padding:6px 48px 22px;display:flex;flex-direction:column;gap:20px;justify-content:flex-start;padding-top:14px;font-size:var(--fs,29px)}}
.lbl{{font-size:.8em;letter-spacing:.14em;text-transform:uppercase;font-weight:600;color:#8f4c30;margin-bottom:8px}}
.txt{{font-size:1em;line-height:1.38}}
.trab{{background:var(--ts);border-radius:24px;padding:22px 28px}}
.trab .txt{{font-size:1.08em;color:#3d2a20}}
.grid{{display:grid;grid-template-columns:1fr 1fr;gap:22px 34px}}
.chips{{display:flex;flex-wrap:wrap;gap:8px}} .chip{{background:var(--gs);color:var(--g);border-radius:999px;padding:4px 16px;font-size:.88em;line-height:1.45}}
.flags{{display:flex;flex-wrap:wrap;gap:10px}} .flag{{display:flex;align-items:center;gap:8px;border:2px solid var(--line);border-radius:999px;padding:6px 18px 6px 12px;font-size:.86em;color:var(--ink)}}
.flag .ic{{width:22px;height:22px;color:var(--g2)}} .flag.warn{{border-color:#ead8cc;background:var(--ts);color:#8a4a30}}
.contact{{margin:0 28px 28px;background:var(--g);border-radius:30px;padding:24px 32px;display:flex;justify-content:space-between;align-items:center;color:#fff;gap:20px}}
.contact div{{display:flex;align-items:center;gap:14px;white-space:nowrap}} .contact .ic{{width:40px;height:40px}}
.wa{{font-size:40px;font-weight:600;letter-spacing:.01em}} .igh{{font-size:28px;color:#d4e6de}}
.foot{{position:relative;display:flex;justify-content:center;align-items:center;height:80px;font-size:26px;color:var(--mu)}} .foot b{{color:var(--g);margin-left:8px}}
/* portada */
.cover h1{{font-family:Serif;font-weight:400;color:var(--g);font-size:88px;line-height:1.02;margin-top:44px}}
.cover .lead{{font-size:32px;line-height:1.4;margin-top:24px;color:var(--mu);max-width:900px}}
.people{{margin-top:48px;display:flex;flex-wrap:wrap;justify-content:center;gap:34px 0}}
.person{{width:317px;display:flex;flex-direction:column;align-items:center;text-align:center}}
.person .av{{border-width:6px}}
.person b{{font-family:Serif;font-weight:400;font-size:29px;line-height:1.1;color:var(--g);margin-top:16px}}
.person span{{font-size:20px;letter-spacing:.14em;text-transform:uppercase;color:var(--t);font-weight:600;margin-top:8px}}
.many .person{{width:238px}} .many .person b{{font-size:27px}} .many .person span{{font-size:18px}} .many .people{{margin-top:56px;gap:44px 0}}
.cover .swipe{{position:absolute;left:64px;right:64px;bottom:64px;display:flex;justify-content:space-between;align-items:center;border-top:2px solid var(--line);padding-top:28px}}
.cover .swipe b{{font-size:30px;color:var(--t)}}
"""
def top(g):
  return f'<div class="top"><div class="kick">{e(KICK)}'+(f'<span>{g} / {len(groups)}</span>' if len(groups)>1 else '')+'</div><div class="brand"><svg viewBox="0 0 160 92"><use href="#m"/></svg><span><i>Red</i> Ariadna</span></div></div>'
body=[]
for g,grp in enumerate(groups,1):
  body.append(f'''<div class="p cover{' many' if len(grp)>6 else ''}" id="c{g}-0">{top(g)}<h1>{TIT}</h1>
<div class="lead">Profesionales de salud mental del Valle de Paravachasca. Deslizá para conocer a cada una, con sus datos de contacto.</div>
<div class="people">{"".join(f'<div class="person">{avatar(p,150 if len(grp)>6 else 172)}<b>{e(p["n"])}</b><span>{e(p["area"])}</span></div>' for p in grp)}</div>
<div class="swipe"><b>Deslizá →</b><span style="font-size:26px;color:var(--mu)">redariadna.com.ar</span></div></div>''')
  for j,p in enumerate(grp,1):
    rows=[]
    if p['trab']: rows.append(f'<div class="trab"><div class="lbl">Qué trabaja</div><div class="txt">{e(p["trab"])}</div></div>')
    cells=[f'<div><div class="lbl">Enfoque</div><div class="txt">{e(p["enf"])}</div></div>',
           f'<div><div class="lbl">Dónde atiende</div><div class="txt">{"<br>".join(e(x) for x in p["lugares"])}</div></div>',
           f'<div><div class="lbl">Atiende a</div><div class="chips">{"".join(f"<span class=chip>{e(x)}</span>" for x in p["edades"])}</div></div>',
           f'<div><div class="lbl">Modalidad</div><div class="chips">{"".join(f"<span class=chip>{e(x)}</span>" for x in p["mods"])}</div></div>']
    cob=" · ".join(x for x in [p['cob']]+p['cobx'] if x)
    if cob: cells.append(f'<div style="grid-column:1/-1"><div class="lbl">Obras sociales y pago</div><div class="txt">{e(cob)}</div></div>')
    rows.append('<div class="grid">'+"".join(cells)+'</div>')
    fl=[f'<span class="flag">{ico("i-check")}{e(x)}</span>' for x in p['flags']]
    if not p['acepta']: fl.insert(0,'<span class="flag warn">Sin turnos por ahora</span>')
    if fl: rows.append('<div class="flags">'+"".join(fl)+'</div>')
    contact=f'<div>{ico("i-whatsapp")}<span class="wa">{e(p["tel"])}</span></div>'+(f'<div>{ico("i-instagram")}<span class="igh">@{e(p["ig"])}</span></div>' if p['ig'] else '')
    body.append(f'''<div class="p" id="c{g}-{j}">{top(g)}<div class="card"><div class="head">{avatar(p,204)}<div><span class="area">{e(p["area"])}</span><div class="nm">{e(p["n"])}</div>{f'<div class="mat">{e(p["mat"])}</div>' if p["mat"] else ''}</div></div>
<div class="body"{f' style="--fs:{p['fs']}px"' if p.get('fs') else ''}>{"".join(rows)}</div><div class="contact">{contact}</div></div>
<div class="foot">Ficha completa en<b>redariadna.com.ar</b></div></div>''')
open(f'{OUT}/carrusel.html','w').write(f'<!doctype html><html><head><meta charset="utf-8"><style>{css}</style></head><body><svg width="0" height="0" style="position:absolute"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c07d5e" stop-opacity=".9"/><stop offset="1" stop-color="#c07d5e" stop-opacity=".12"/></linearGradient><symbol id="m" viewBox="0 0 160 92">{mark.replace("var(--sun)","#3b7d69")}</symbol>{icons}</defs></svg>'+''.join(body)+'</body></html>')
