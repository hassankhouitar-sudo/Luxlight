#!/usr/bin/env python3
"""Male JPG slike proizvoda za mejlove (neki programi za mejl ne prikazuju webp).
Pokretanje iz glavnog foldera: python3 tools/mejl_slike.py"""
import json, pathlib
from PIL import Image
R = pathlib.Path(__file__).resolve().parent.parent
P = json.loads((R / 'src/data/products.json').read_text('utf8')); I = json.loads((R / 'src/data/images.json').read_text('utf8'))
D = R / 'public/img/m'; D.mkdir(exist_ok=True); n = 0
for b in {p['thumb'] for p in P if p.get('thumb')}:
    z = D / f'{b}.jpg'
    if z.exists(): continue
    w = next((x for x in I[b]['w'] if x >= 200), I[b]['w'][-1]); im = Image.open(R / f'public/img/{b}-{w}.webp').convert('RGBA')
    c = Image.new('RGBA', im.size, (255, 255, 255, 255)); c.alpha_composite(im); im = c.convert('RGB'); im.thumbnail((128, 128), Image.LANCZOS)
    k = Image.new('RGB', (128, 128), im.getpixel((2, 2)) if min(im.getpixel((2, 2))) > 225 else (255, 255, 255)); k.paste(im, ((128 - im.width) // 2, (128 - im.height) // 2)); k.save(z, quality=80, optimize=False); n += 1
print(n, 'novih slika')
