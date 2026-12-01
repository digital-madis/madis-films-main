"""Genera logos de clientes en PNG transparente: versión mono (blanca) y versión color de marca.
Uso: python tools/build_logos.py  (lee public/assets/images/clients/*.png)"""
import json, pathlib
import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[1]
SRC = ROOT / 'public/assets/images/clients'
OUT_MONO, OUT_COLOR = SRC / 'mono', SRC / 'color'
OUT_MONO.mkdir(exist_ok=True); OUT_COLOR.mkdir(exist_ok=True)
BRANDS = json.loads((ROOT / 'src/data/brands.json').read_text(encoding='utf-8'))

def hex2rgb(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

for b in BRANDS:
    im = Image.open(SRC / f"{b['file']}.png").convert('RGBA')
    a = np.asarray(im).astype(float)
    alpha, lum = a[..., 3] / 255, a[..., :3].mean(-1)
    mode = b.get('extract', 'alpha')
    if mode == 'light':    mask = alpha * np.clip((lum - 150) / 60, 0, 1)   # texto claro sobre caja
    elif mode == 'dark':   mask = alpha * np.clip((140 - lum) / 60, 0, 1)   # texto oscuro sobre caja clara
    else:                  mask = alpha
    # recorte de márgenes
    ys, xs = np.where(mask > 0.05)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    mask, lumc = mask[y0:y1, x0:x1], lum[y0:y1, x0:x1]
    h, w = mask.shape
    scale = 2
    def save(rgb_img, path):
        img = Image.fromarray(rgb_img.astype('uint8'), 'RGBA')
        img = img.resize((w * scale, h * scale), Image.LANCZOS)
        img.save(path, optimize=True)
    c1 = np.array(hex2rgb(b['fg'])); c2 = np.array(hex2rgb(b.get('fg2', b['fg'])))
    t = np.clip((lumc - b.get('split', 128)) / 30, 0, 1)[..., None] if 'fg2' in b else 0
    col = np.zeros((h, w, 4)); col[..., :3] = c1 * (1 - t) + c2 * t; col[..., 3] = mask * 255
    if 'rightColor' in b:  # zona de texto a la derecha con color propio
        xcut = int(w * b['rightColor']['x']); col[:, xcut:, :3] = hex2rgb(b['rightColor']['color'])
    save(col, OUT_COLOR / f"{b['file']}.png")
    # mono: blanco; en logos de dos tonos el tono oscuro queda al 45 % para conservar el detalle
    w2 = (0.45 + 0.55 * t[..., 0]) if 'fg2' in b and b['fg'] != '#FFFFFF' else (0.45 + 0.55 * t[..., 0]) if 'fg2' in b else 1
    mono = np.zeros((h, w, 4)); mono[..., :3] = 255; mono[..., 3] = mask * w2 * 255
    save(mono, OUT_MONO / f"{b['file']}.png")
    print(b['file'], (w * scale, h * scale))
