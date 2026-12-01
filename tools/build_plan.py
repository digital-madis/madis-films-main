"""Genera el plano vectorial del Estudio 4 (SVG web + SVG numerado), el PDF descargable
y el modelo 3D (COLLADA .dae para SketchUp, .glb para la web y .obj).
Uso:  python tools/build_plan.py      (requiere: pip install cairosvg trimesh pycollada numpy)
Las zonas numeradas se editan en src/data/studio-zones.json.
"""
import base64, json, math, pathlib, zipfile
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[1]
ZONES = json.loads((ROOT / 'src/data/studio-zones.json').read_text(encoding='utf-8'))['zones']
OUT_PLAN = ROOT / 'public/assets/plano'; OUT_PLAN.mkdir(parents=True, exist_ok=True)
OUT_DL = ROOT / 'public/descargas'; OUT_DL.mkdir(parents=True, exist_ok=True)

# ---------- Geometría base (cm, origen esquina interior sup. izq.) ----------
W, H = 3550, 2255                 # recinto interior
T = 25                            # espesor muro perimetral
MX, MY, MR, MB = 230, 270, 330, 280
VBW, VBH = W + MX + MR, H + MY + MB
CX, CY, R = 2050, H / 2, 1050     # muro LED curvo
HALF = 1000                       # media cuerda
END_X = CX + math.sqrt(R * R - HALF * HALF)
CEIL = (2225, CY - 535, 630, 1070)  # techo LED x, y, w, h (6,3 × 10,7 m)
DOORS = {  # aberturas en el muro perimetral
    'left': (1000, 1250), 'bottom': (1200, 1393), 'top_tech': (2420, 2520), 'bottom_tech': (2420, 2520)
}
LINE = '#d9dee8'; DIM = '#8f98aa'; ACC = '#4FB3FF'; LED = '#FF4B1A'

def p(x, y):  # cm interior -> coordenadas svg
    return x + MX, y + MY

def arc_path(radius):
    a = math.asin(HALF / radius) if radius > HALF else math.pi / 2
    x0, y0 = p(CX + radius * math.cos(a), CY - radius * math.sin(a))
    x1, y1 = p(CX + radius * math.cos(a), CY + radius * math.sin(a))
    return f'M{x0:.1f},{y0:.1f} A{radius},{radius} 0 0 1 {x1:.1f},{y1:.1f}'

def text(x, y, s, size=34, anchor='middle', fill=DIM, weight=500, ls=2):
    X, Y = p(x, y)
    return f'<text x="{X:.0f}" y="{Y:.0f}" font-size="{size}" text-anchor="{anchor}" fill="{fill}" font-weight="{weight}" letter-spacing="{ls}">{s}</text>'

def line(x0, y0, x1, y1, w=6, c=LINE, extra=''):
    a, b = p(x0, y0); c2, d = p(x1, y1)
    return f'<line x1="{a:.0f}" y1="{b:.0f}" x2="{c2:.0f}" y2="{d:.0f}" stroke="{c}" stroke-width="{w}" {extra}/>'

def rect(x, y, w, h, sw=5, c=LINE, fill='none', rx=0, extra=''):
    X, Y = p(x, y)
    return f'<rect x="{X:.0f}" y="{Y:.0f}" width="{w:.0f}" height="{h:.0f}" rx="{rx}" fill="{fill}" stroke="{c}" stroke-width="{sw}" {extra}/>'

def door_swing(x, y, width, direction):
    """Puerta doble: arco de giro. direction: 'left' (abre hacia x-) o 'down' (abre hacia y+)."""
    out, half = [], width / 2
    if direction == 'down':
        for sx, sgn in ((x, 1), (x + width, -1)):
            X, Y = p(sx, y)
            ex, ey = X + sgn * half, Y
            out.append(f'<path d="M{X:.0f},{Y:.0f} L{X:.0f},{Y + half:.0f} A{half},{half} 0 0 {0 if sgn > 0 else 1} {ex:.0f},{ey:.0f}" fill="none" stroke="{DIM}" stroke-width="4"/>')
    else:
        for sy, sgn in ((y, 1), (y + width, -1)):
            X, Y = p(x, sy)
            ex, ey = X, Y + sgn * half
            out.append(f'<path d="M{X:.0f},{Y:.0f} L{X - half:.0f},{Y:.0f} A{half},{half} 0 0 {1 if sgn > 0 else 0} {ex:.0f},{ey:.0f}" fill="none" stroke="{DIM}" stroke-width="4"/>')
    return ''.join(out)

def build_svg(numbered=False, standalone=True):
    s = []
    s.append('<defs><radialGradient id="glow" cx="45%" cy="50%" r="55%"><stop offset="0" stop-color="#1d3b8a" stop-opacity=".55"/><stop offset=".55" stop-color="#0b1633" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>'
             '<pattern id="hatch" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="22" stroke="#3a4152" stroke-width="5"/></pattern></defs>')
    if standalone: s.append(f'<rect width="{VBW}" height="{VBH}" fill="#000"/>')
    X0, Y0 = p(0, 0)
    s.append(f'<rect x="{X0}" y="{Y0}" width="{W}" height="{H}" fill="url(#glow)"/>')
    # Muro perimetral (doble línea) con aberturas
    s.append(rect(-T, -T, W + 2 * T, H + 2 * T, sw=7))
    s.append(rect(0, 0, W, H, sw=5))
    s.append(f'<g fill="url(#hatch)">{rect(-T, -T, W + 2*T, T, sw=0, fill="url(#hatch)")}{rect(-T, H, W + 2*T, T, sw=0, fill="url(#hatch)")}{rect(-T, 0, T, H, sw=0, fill="url(#hatch)")}{rect(W, 0, T, H, sw=0, fill="url(#hatch)")}</g>')
    # pilares perimetrales (ritmo estructural)
    for i in range(1, 9):
        x = i * W / 9
        s.append(rect(x - 22, -T - 18, 44, 44, sw=4)); s.append(rect(x - 22, H + T - 26, 44, 44, sw=4))
    for (a, b), side in ((DOORS['left'], 'left'),):
        s.append(rect(-T - 4, a, T + 8, b - a, sw=0, fill='#000'))
        s.append(door_swing(-T, a, b - a, 'left'))
    a, b = DOORS['bottom']; s.append(rect(a, H - 4, b - a, T + 8, sw=0, fill='#000')); s.append(door_swing(a, H + T, b - a, 'down'))
    for key, yy in (('top_tech', -T - 4), ('bottom_tech', H - 4)):
        a, b = DOORS[key]; s.append(rect(a, yy, b - a, T + 8, sw=0, fill='#000'))
        s.append(line(a, yy + (0 if key == 'top_tech' else T + 8), a + 70, yy + (70 if key == 'top_tech' else -60), 4, DIM))
    # Anexo izquierdo: bodega, hall y escaleras
    s += [line(0, 760, 330, 760), line(330, 0, 330, 600), line(330, 720, 330, 760), line(0, 1640, 330, 1640), line(330, 1640, 330, 1700), line(330, 1800, 330, H)]
    for k in range(5):  # estanterías bodega
        s.append(rect(30, 70 + k * 130, 90, 90, sw=3, c=DIM))
    # Escaleras al control del segundo piso y kitchenette junto al tramo.
    s.append(rect(20, 1700, 100, 320, sw=3, c=DIM))
    for y in range(1735, 2000, 35): s.append(line(20, y, 120, y, 3, DIM))
    x_up, y_up = p(70, 1718)
    s.append(f'<path d="M{x_up:.0f},{y_up + 75:.0f} V{y_up:.0f} m-20,20 20,-20 20,20" fill="none" stroke="{DIM}" stroke-width="5"/>')
    s.append(rect(155, 1700, 150, 280, sw=3, c=DIM, rx=8))
    s.append(line(155, 1765, 305, 1765, 4, DIM))
    s.append(rect(170, 1715, 65, 38, sw=3, c=DIM, rx=5))
    s.append(f'<circle cx="{p(278,1735)[0]}" cy="{p(278,1735)[1]}" r="12" fill="none" stroke="{DIM}" stroke-width="3"/>')
    # Catering y lounge
    s.append(rect(380, 1470, 50, 260, sw=4, c=DIM, rx=10))
    for i in range(3): s.append(rect(390 + i * 120, 230, 80, 80, sw=4, c=DIM, rx=16))
    s.append(f'<circle cx="{p(510,410)[0]}" cy="{p(510,410)[1]}" r="38" fill="none" stroke="{DIM}" stroke-width="4"/>')
    # Núcleo de procesamiento
    s += [line(3130, 0, 3130, 370), line(3130, 470, 3130, 520), line(3130, 520, W, 520)]
    for i in range(4): s.append(rect(3190 + i * 85, 40, 60, 120, sw=3, c=DIM))
    # Muro LED curvo
    s.append(f'<path d="{arc_path(R)}" fill="none" stroke="{LINE}" stroke-width="7"/>')
    s.append(f'<path d="{arc_path(R + 38)}" fill="none" stroke="{LINE}" stroke-width="4"/>')
    a0 = math.asin(HALF / R)
    for k in range(25):  # gabinetes
        ang = -a0 + 2 * a0 * k / 24
        xa, ya = p(CX + R * math.cos(ang), CY + R * math.sin(ang)); xb, yb = p(CX + (R + 38) * math.cos(ang), CY + (R + 38) * math.sin(ang))
        s.append(f'<line x1="{xa:.0f}" y1="{ya:.0f}" x2="{xb:.0f}" y2="{yb:.0f}" stroke="{LINE}" stroke-width="3"/>')
    # Techo LED (grilla)
    cx_, cy_, cw, ch = CEIL
    s.append(rect(cx_, cy_, cw, ch, sw=6, fill='rgba(79,179,255,.06)'))
    for i in range(1, 5): s.append(line(cx_ + i * cw / 5, cy_, cx_ + i * cw / 5, cy_ + ch, 3))
    for j in range(1, 9): s.append(line(cx_, cy_ + j * ch / 9, cx_ + cw, cy_ + j * ch / 9, 3))
    # Rótulos de ambientes (tipografía técnica)
    labels = [(165, 720, 'BODEGA'), (165, 1300, 'ACCESO PRINCIPAL'), (165, 2120, 'KITCHENETTE · ESCALERAS'), (520, 1820, 'CATERING'), (690, 520, 'LOUNGE'),
              (1296, 2190, 'ACCESO CAMARINES'), (1500, 1270, 'PISO SEGÚN'), (1500, 1310, 'REQUERIMIENTOS DE GUION'), (2540, CY - 600, 'TECHO LED'),
              (3330, 1127, 'PANTALLA CURVA'), (3340, 600, 'NÚCLEO DE'), (3340, 640, 'PROCESAMIENTO'), (2470, -60, 'ACCESO'), (2470, H + 90, 'ACCESO')]
    for x, y, t in labels: s.append(text(x, y, t, 26))
    # Cotas
    s.append(line(0, -150, W, -150, 3, DIM)); s.append(line(0, -175, 0, -125, 3, DIM)); s.append(line(W, -175, W, -125, 3, DIM)); s.append(text(W / 2, -170, '3550', 36, fill=LINE))
    s.append(line(W + 170, 0, W + 170, H, 3, DIM)); s.append(line(W + 145, 0, W + 195, 0, 3, DIM)); s.append(line(W + 145, H, W + 195, H, 3, DIM))
    X, Y = p(W + 230, H / 2); s.append(f'<text x="{X:.0f}" y="{Y:.0f}" font-size="36" fill="{LINE}" text-anchor="middle" transform="rotate(90 {X:.0f} {Y:.0f})" letter-spacing="2">2255</text>')
    s.append(text(1296, H + 250, '193', 30, fill=LINE))
    s.append(line(CX, CY, CX + R * math.cos(1.15), CY + R * math.sin(1.15), 2, DIM, 'stroke-dasharray="14 10"')); s.append(text(CX + 120, CY + 560, 'R 1050', 28, fill=LINE))
    s.append(text(cx_ + cw / 2, cy_ + ch + 60, '630 × 1070', 26, fill=LINE)); s.append(text(3060, 2160, 'ARCO LED 26,8 m', 26, fill=LINE))
    if numbered:
        for z in ZONES:
            X, Y = p(z['x'], z['y'])
            s.append(f'<g><circle cx="{X:.0f}" cy="{Y:.0f}" r="58" fill="#fff"/><text x="{X:.0f}" y="{Y + 20:.0f}" font-size="56" font-weight="700" text-anchor="middle" fill="#000">{z["n"]}</text></g>')
    body = ''.join(s)
    if not standalone:
        return body
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {VBW} {VBH}" font-family="Montserrat, Arial, Helvetica, sans-serif" role="img" '
            f'aria-labelledby="t d"><title id="t">Planta cenital Estudio 4 TVN · Madis Films</title><desc id="d">Recinto de 35,5 × 22,55 m con muro LED curvo, techo LED, núcleo de procesamiento, lounge, catering, bodega, kitchenette, escaleras al control de pantallas y accesos.</desc>{body}</svg>')

(OUT_PLAN / 'planta-estudio4.svg').write_text(build_svg(False), encoding='utf-8')
(OUT_PLAN / 'planta-estudio4-numerada.svg').write_text(build_svg(True), encoding='utf-8')

# Posiciones porcentuales para los botones del mapa web
meta = {'viewBox': [VBW, VBH], 'zones': [{**z, 'left': round((z['x'] + MX) / VBW * 100, 3), 'top': round((z['y'] + MY) / VBH * 100, 3)} for z in ZONES]}
(ROOT / 'src/data/plan-meta.json').write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding='utf-8')

# ---------- PDF A3 apaisado ----------
import cairosvg
logo = base64.b64encode(cairosvg.svg2png(url=str(ROOT / 'public/assets/images/logo-madis-films.svg'), output_width=800)).decode()
PW, PH = 4200, 2970
scale = 2950 / VBW
legend = ''.join(f'<g transform="translate(160 {980 + i * 150})"><circle cx="40" cy="0" r="40" fill="#fff"/><text x="40" y="15" font-size="42" font-weight="700" text-anchor="middle" fill="#000">{z["n"]}</text>'
                 f'<text x="110" y="-4" font-size="38" font-weight="700" fill="#fff">{z["title"].upper()}</text><text x="110" y="42" font-size="28" fill="#9aa3b5">{z["spec"]}</text></g>' for i, z in enumerate(ZONES))
pdf_svg = f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {PW} {PH}" width="420mm" height="297mm" font-family="Montserrat, Arial, Helvetica, sans-serif">
<rect width="{PW}" height="{PH}" fill="#000"/>
<text x="160" y="420" font-size="104" font-weight="800" fill="#FF4B1A" letter-spacing="2">VISTA CENITAL</text>
<text x="160" y="540" font-size="104" font-weight="800" fill="#fff" letter-spacing="2">PLANTA ESTUDIO 4</text>
<text x="160" y="680" font-size="38" fill="#9aa3b5">Estudio N.º 4 TVN · Providencia, Santiago</text>
<text x="160" y="740" font-size="38" fill="#9aa3b5">Recinto 35,5 × 22,55 m · ≈ 800 m² · Cotas en centímetros</text>
<text x="160" y="880" font-size="34" font-weight="700" fill="#FF4B1A" letter-spacing="6">AMBIENTES</text>
{legend}
<g transform="translate(1150 230) scale({scale:.5f})">{build_svg(True, standalone=False)}</g>
<image x="3600" y="2440" width="420" height="250" xlink:href="data:image/png;base64,{logo}"/>
<text x="160" y="2900" font-size="26" fill="#6f7789">Plano referencial para preproducción. Montajes, aforos y accesos se validan con el equipo técnico de Madis Films para cada proyecto. contacto@madis.cl · +56 9 8729 5932</text>
</svg>'''
(OUT_PLAN / 'planta-estudio4-a3.svg').write_text(pdf_svg, encoding='utf-8')
cairosvg.svg2pdf(bytestring=pdf_svg.encode(), write_to=str(OUT_DL / 'madis-films-planta-estudio4.pdf'))
cairosvg.svg2png(bytestring=pdf_svg.encode(), write_to=str(OUT_PLAN / 'planta-estudio4-preview.png'), output_width=2100)

# ---------- Modelo 3D ----------
import trimesh
from trimesh.visual.material import PBRMaterial
from shapely.geometry import Polygon

m = 0.01; t = T * m; Wm, Hm = W * m, H * m
def build(HW, web=False):
    """HW = altura de muros perimetrales. web=True: corte tipo maqueta (muros bajos y oscuros) para el visor."""
    WALL = [0.16, 0.17, 0.2, 1] if web else [0.78, 0.8, 0.84, 1]
    FLOOR = [0.05, 0.05, 0.06, 1] if web else [0.08, 0.08, 0.09, 1]
    parts = []
    def add(mesh, color, name, emissive=None):
        mat = PBRMaterial(name=name, baseColorFactor=color, metallicFactor=0.0, roughnessFactor=0.85, emissiveFactor=emissive)
        mesh.visual = trimesh.visual.TextureVisuals(material=mat)
        parts.append((name, mesh))

    def box(x0, z0, x1, z1, y0, y1):
        """caja en metros: x/z planta (z = profundidad), y = altura (Y-up)."""
        b = trimesh.creation.box(extents=[abs(x1 - x0), abs(y1 - y0), abs(z1 - z0)])
        b.apply_translation([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]); return b

    pass
    add(box(-t, -t, Wm + t, Hm + t, -0.1, 0), FLOOR, 'piso')
    def wall_x(z, xs, h=HW):  # muro horizontal en planta (a lo largo de X) con aberturas
        out = []; segs = [(-t, Wm + t)]
        for a, b in xs:
            nxt = []
            for s0, s1 in segs:
                if b <= s0 or a >= s1: nxt.append((s0, s1)); continue
                if a > s0: nxt.append((s0, a))
                if b < s1: nxt.append((b, s1))
            segs = nxt
        return [box(s0, z, s1, z + t, 0, h) for s0, s1 in segs]
    walls = wall_x(-t, [(DOORS['top_tech'][0] * m, DOORS['top_tech'][1] * m)]) + wall_x(Hm, [(DOORS['bottom'][0] * m, DOORS['bottom'][1] * m), (DOORS['bottom_tech'][0] * m, DOORS['bottom_tech'][1] * m)])
    walls += [box(-t, 0, 0, DOORS['left'][0] * m, 0, HW), box(-t, DOORS['left'][1] * m, 0, Hm, 0, HW), box(Wm, 0, Wm + t, Hm, 0, HW)]
    # dinteles sobre puertas
    if HW > 3: walls += [box(DOORS['bottom'][0] * m, Hm, DOORS['bottom'][1] * m, Hm + t, 3.0, HW), box(-t, DOORS['left'][0] * m, 0, DOORS['left'][1] * m, 3.0, HW)]
    add(trimesh.util.concatenate(walls), WALL, 'muros')
    inner = [box(0, 7.6, 3.3, 7.7, 0, 3), box(3.3, 0, 3.4, 6.0, 0, 3), box(3.3, 7.2, 3.4, 7.6, 0, 3), box(0, 16.4, 3.3, 16.5, 0, 3), box(3.3, 16.4, 3.4, 17.0, 0, 3), box(3.3, 18.0, 3.4, Hm, 0, 3),
             box(31.3, 0, 31.4, 3.7, 0, 3), box(31.3, 4.7, 31.4, 5.2, 0, 3), box(31.3, 5.2, Wm, 5.3, 0, 3)]
    add(trimesh.util.concatenate(inner), [0.6, 0.62, 0.67, 1], 'tabiques')
    # Muro LED curvo (5,12 m de alto)
    a0 = math.asin(HALF / R); angs = np.linspace(-a0, a0, 64)
    outer = [((CX + (R + 38) * math.cos(a)) * m, (CY + (R + 38) * math.sin(a)) * m) for a in angs]
    innr = [((CX + R * math.cos(a)) * m, (CY + R * math.sin(a)) * m) for a in angs[::-1]]
    led = trimesh.creation.extrude_polygon(Polygon(outer + innr), 5.12)
    led.apply_transform(trimesh.transformations.rotation_matrix(-math.pi / 2, [1, 0, 0]))  # Z->Y
    led.apply_transform(np.diag([1, 1, -1, 1])); led.invert()  # corregir profundidad y normales
    add(led, [0.1, 0.35, 0.9, 1], 'muro_led_curvo', emissive=[0.05, 0.25, 0.8])
    cx_, cy_, cw, ch = CEIL
    add(box(cx_ * m, cy_ * m, (cx_ + cw) * m, (cy_ + ch) * m, 6.2, 6.35), [0.2, 0.5, 1, 1], 'techo_led', emissive=[0.1, 0.35, 0.9])
    add(box(3.8, 14.7, 4.3, 17.3, 0, 1.1), [0.9, 0.3, 0.1, 1], 'barra_catering')
    add(trimesh.util.concatenate([box(3.9 + i * 1.2, 2.3, 4.7 + i * 1.2, 3.1, 0, 0.8) for i in range(3)]), [0.85, 0.85, 0.85, 1], 'lounge')
    add(trimesh.util.concatenate([box(31.9 + i * 0.85, 0.4, 32.5 + i * 0.85, 1.6, 0, 2.0) for i in range(4)]), [0.15, 0.15, 0.17, 1], 'racks_procesamiento')

    scene = trimesh.Scene()
    for name, mesh in parts: scene.add_geometry(mesh, node_name=name, geom_name=name)
    centered = scene.copy(); centered.apply_translation([-Wm / 2, 0, -Hm / 2])
    return centered

centered = build(12.3)
build(2.6, web=True).export(OUT_PLAN / 'estudio4.glb')
# El .dae declara <up_axis>Y_UP</up_axis>: SketchUp lo convierte a su eje Z vertical al importar.
zup = centered
dae = trimesh.exchange.dae.export_collada([g.copy().apply_transform(zup.graph[n][0]) for n in zup.graph.nodes_geometry for g in [zup.geometry[zup.graph[n][1]]]])
(OUT_DL / 'madis-films-estudio4-sketchup.dae').write_bytes(dae)
obj = zup.export(file_type='obj')
with zipfile.ZipFile(OUT_DL / 'madis-films-estudio4-3d.zip', 'w', zipfile.ZIP_DEFLATED) as zf:
    zf.writestr('madis-films-estudio4.dae', dae)
    zf.writestr('madis-films-estudio4.obj', obj if isinstance(obj, str) else obj.decode())
    zf.writestr('madis-films-estudio4.glb', centered.export(file_type='glb'))
    zf.write(OUT_DL / 'madis-films-planta-estudio4.pdf', 'madis-films-planta-estudio4.pdf')
    zf.writestr('LEEME.txt', 'Modelo 3D referencial del Estudio 4 TVN (Madis Films). Unidades: metros.\n'
                'SketchUp: Archivo > Importar > COLLADA (*.dae) > madis-films-estudio4.dae y guardar como .skp.\n'
                'También se incluye .obj (Blender, 3ds Max, Rhino) y .glb (web/AR).\n')
print('OK', VBW, VBH)
