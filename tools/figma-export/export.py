"""Exporta el sitio completo de Madis Films a SVG editables para Figma.

Uso:  python3 tools/figma-export/export.py [http://localhost:3000] [carpeta_salida]
Requiere el servidor corriendo (npm start) y Playwright con Chromium.

Cada página genera <ruta>-desktop.svg (1440) y <ruta>-mobile.svg (390).
En Figma: arrastra los .svg al lienzo (o Archivo → Importar). Los textos quedan
como capas de texto (Bebas Neue / Montserrat, ambas en Google Fonts dentro de Figma),
las tarjetas como rectángulos con radio y las fotos como rellenos de imagen.
Video, WebGL y 3D se insertan como imagen (fotograma).
"""
import asyncio, base64, re, sys, json, pathlib
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3000'
OUT = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else 'figma-import')
JS = (pathlib.Path(__file__).parent / 'dom2svg.js').read_text()

PAGES_ALL = [
    ('01-home', '/'), ('02-estudio-virtual', '/estudio-virtual/'), ('03-servicios-formatos', '/servicios/'),
    ('04-portafolio', '/portafolio/'), ('05-proyecto-detalle', '/portafolio/omoda-2024/'),
    ('06-tecnologia', '/tecnologia/'), ('07-experiencias', '/experiencias/'), ('08-noticias', '/noticias/'),
    ('09-noticia-detalle', '/noticias/masterclass-virtual-production-icvfx-2024/'), ('10-nosotros', '/nosotros/'),
    ('11-contacto-cotizar-agendar', '/contacto/'), ('12-ayuda-faq', '/ayuda/'), ('13-buscar', '/buscar/?q=muro%20led'),
    ('14-soporte-post-venta', '/soporte/'), ('15-workshop', '/workshop/'), ('16-privacidad', '/privacidad/'),
    ('17-terminos', '/terminos/'), ('18-english', '/en/'), ('19-404', '/no-existe/'),
]
import os
PAGES = [p for p in PAGES_ALL if not os.environ.get('ONLY') or p[0] in os.environ['ONLY'].split(',')]
ADMIN = [('A1-panel-inicio', '#/'), ('A2-panel-pipeline-crm', '#/pipeline'), ('A3-panel-oportunidad', '#/e/deals/3'), ('A4-panel-cotizacion', '#/e/quotes/1'), ('A5-panel-agenda', '#/agenda'), ('A6-panel-inventario', '#/inventario'), ('A7-panel-tickets', '#/e/tickets'), ('A8-panel-analitica', '#/analitica'), ('A9-panel-contenido-portafolio', '#/e/projects')]
VIEWPORTS = [('desktop', 1440, 900), ('mobile', 390, 844)]
SKIP = '.cookie-banner, .preloader, .cursor, .grain, .search-overlay, #site-search, .skip-link, .whatsapp-float, .offcanvas-backdrop, [data-figma-skip]'


async def export_page(ctx, name, path, vp):
    pg = await ctx.new_page()
    await pg.goto(BASE + path, wait_until='networkidle')
    await pg.add_style_tag(content='html{scroll-behavior:auto!important} *,*::before,*::after{animation-play-state:paused!important;transition:none!important;caret-color:transparent!important} .site-header{transform:none!important} .js [data-reveal], .split-word > span{opacity:1!important;transform:none!important}')
    # fotograma representativo del video del hero (visible y pausado)
    await pg.evaluate('''async()=>{const v=document.querySelector("video.hero-video");if(!v)return;v.muted=true;try{await v.play()}catch(e){};await new Promise(r=>setTimeout(r,300));v.pause();
      const seek=t=>new Promise(r=>{const to=setTimeout(r,1500);v.addEventListener("seeked",()=>{clearTimeout(to);r()},{once:true});v.currentTime=t});
      const c=document.createElement("canvas");c.width=48;c.height=27;const g=c.getContext("2d");let best=[0,-1];
      for(const t of [2,5,8,11,14,17,20,23,26].filter(t=>t<(v.duration||30))){await seek(t);g.drawImage(v,0,0,48,27);const d=g.getImageData(0,0,48,27).data;let sum=0;for(let i=0;i<d.length;i+=4)sum+=d[i]*.3+d[i+1]*.59+d[i+2]*.11;if(sum>best[1])best=[t,sum]}
      await seek(best[0]);v.classList.add("is-ready");v.style.opacity=1;const gl=document.querySelector("canvas.hero-gl");if(gl)gl.style.display="none"}''')
    await pg.wait_for_timeout(500)
    # recorre la página para cargar imágenes diferidas y activar revelados
    h = await pg.evaluate('document.documentElement.scrollHeight')
    for yy in range(0, h, 600):
        await pg.evaluate(f'window.scrollTo(0,{yy})'); await pg.wait_for_timeout(60)
    await pg.evaluate('document.querySelectorAll("[data-reveal]").forEach(e=>e.classList.add("is-in")); document.querySelectorAll("img[loading=lazy]").forEach(i=>i.loading="eager")')
    await pg.wait_for_timeout(1800)
    await pg.evaluate('document.querySelectorAll("[data-count]").forEach(e=>e.textContent=e.dataset.count); document.querySelectorAll("[data-split]").forEach(e=>e.classList.add("is-in"))')
    await pg.evaluate('window.scrollTo(0,0)'); await pg.wait_for_timeout(700)
    res = await pg.evaluate(JS, {'name': f'{name} · {vp}', 'maxImg': 1600 if vp == 'desktop' else 900, 'skip': SKIP})
    svg = res['svg']
    # rasteriza capturas (video, canvas, 3D, degradados)
    for cap in res['captures']:
        loc = pg.locator(f'[data-cap="{cap["id"]}"]').first
        try:
            # aísla el elemento: todo lo demás invisible (sin textos superpuestos en el raster)
            await loc.evaluate('(e,bg)=>{e.setAttribute("data-cap-on","1");const st=document.createElement("style");st.id="cap-iso";st.textContent=bg?"body *:not([data-cap-on]){visibility:hidden!important}[data-cap-on]{visibility:visible!important}[data-cap-on] *{visibility:hidden!important}":"body *:not([data-cap-on]):not([data-cap-on] *){visibility:hidden!important}[data-cap-on],[data-cap-on] *{visibility:visible!important}";document.head.appendChild(st)}', bool(cap.get('bgOnly')))
            png = await loc.screenshot(timeout=8000, animations='disabled')
            await loc.evaluate('e=>{e.removeAttribute("data-cap-on");document.getElementById("cap-iso")?.remove()}')
            uri = 'data:image/jpeg;base64,' + base64.b64encode(await jpeg(png)).decode()
            svg = re.sub(rf'<rect data-capture="{cap["id"]}"([^>]*?)x="([\d.\-]+)" y="([\d.\-]+)" width="([\d.]+)" height="([\d.]+)" rx="([\d.]+)"[^>]*/>',
                         lambda m: f'<image{m.group(1)}x="{m.group(2)}" y="{m.group(3)}" width="{m.group(4)}" height="{m.group(5)}" href="{uri}" preserveAspectRatio="xMidYMid slice"/>', svg)
        except Exception as e:  # deja el rectángulo de reemplazo
            print('   captura omitida', cap['id'], str(e)[:60])
    OUT.mkdir(parents=True, exist_ok=True)
    f = OUT / f'{name}-{vp}.svg'
    f.write_text(svg, encoding='utf-8')
    await pg.screenshot(path=str(OUT / 'referencia' / f'{name}-{vp}.jpg'), full_page=True, type='jpeg', quality=70)
    await pg.close()
    return f, len(svg)


async def jpeg(png_bytes):
    try:
        from PIL import Image
        import io
        im = Image.open(io.BytesIO(png_bytes)).convert('RGB'); buf = io.BytesIO(); im.save(buf, 'JPEG', quality=82); return buf.getvalue()
    except Exception:
        return png_bytes


async def main():
    (OUT / 'referencia').mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        for vp, w, h in VIEWPORTS:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, 
                                      is_mobile=vp == 'mobile', has_touch=vp == 'mobile')
            await ctx.add_cookies([{'name': 'mf_consent', 'value': 'necessary:1|analytics:0', 'url': BASE}])
            for name, path in PAGES:
                f, size = await export_page(ctx, name, path, vp)
                print(f'{f.name:48s} {size/1e6:5.1f} MB')
            await ctx.close()
        # Panel de gestión (opcional): ADMIN_EMAIL y ADMIN_PASS en el entorno
        if os.environ.get('ADMIN_EMAIL') and os.environ.get('ADMIN_PASS'):
            ctx = await b.new_context(viewport={'width': 1440, 'height': 900})
            pg = await ctx.new_page(); await pg.goto(BASE + '/admin')
            await pg.fill('#a-email', os.environ['ADMIN_EMAIL']); await pg.fill('#a-pass', os.environ['ADMIN_PASS'])
            await pg.click('#auth-btn'); await pg.wait_for_timeout(1500); await pg.close()
            for name, h in ADMIN:
                pg = await ctx.new_page(); await pg.goto(BASE + '/admin' + h); await pg.wait_for_timeout(1600)
                res = await pg.evaluate(JS, {'name': f'{name} · desktop', 'maxImg': 800, 'skip': '.offcanvas:not(.show), .offcanvas-backdrop'})
                (OUT / f'{name}-desktop.svg').write_text(res['svg'], encoding='utf-8')
                await pg.screenshot(path=str(OUT / 'referencia' / f'{name}-desktop.jpg'), type='jpeg', quality=70)
                print(f'{name}-desktop.svg'); await pg.close()
            await ctx.close()
        await b.close()

asyncio.run(main())
