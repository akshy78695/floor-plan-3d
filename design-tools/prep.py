"""Crop each render to its content, centre it on a square transparent canvas, save as webp."""
import sys, os
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
size = int(os.environ.get('SIZE', '640'))
for f in sorted(os.listdir(src)):
    if not f.endswith('.png'): continue
    im = Image.open(os.path.join(src, f)).convert('RGBA')
    a = im.split()[3].point(lambda v: 255 if v > 8 else 0)
    bb = a.getbbox()
    im = im.crop(bb)
    w, h = im.size; side = int(max(w, h) * 1.04)
    canvas = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    canvas.paste(im, ((side - w) // 2, (side - h) // 2 + int(side * 0.0)), im)
    canvas = canvas.resize((size, size), Image.LANCZOS)
    out = os.path.join(dst, f[:-4] + '.webp')
    canvas.save(out, 'WEBP', quality=84, method=6)
    print(f, os.path.getsize(out) // 1024, 'KB')
