"""Turn pendant renders into hero sprites: pendant + its moving shadow, RGBA,
registered to the sprite region of the hero photograph.

    python3 compose.py <work-dir> <frames-dir> <out-dir> <frame-count> [preview]

<work-dir> is prepare.py's output. With `preview`, writes PNGs composited on
the plate instead of the shipping WebP sprites.
"""
import glob, json, math, os, sys
import numpy as np
from PIL import Image

here, src_dir, out_dir, n_total = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
preview = len(sys.argv) > 5
meta = json.load(open(os.path.join(here, 'pendant.json')))
X0, Y0, X1, Y1 = meta['region']
RW, RH = X1 - X0, Y1 - Y0
shadow_full = np.load(os.path.join(here, 'shadow.npy'))
shadow = shadow_full[Y0:Y1, X0:X1]
ANCHOR = 567 - X0  # the cast shadow starts under the pendant's left edge
plate = Image.open(os.path.join(here, 'plate.jpg')).convert('RGB').crop((X0, Y0, X1, Y1))
SHADOW_RGB = np.array([46, 30, 18], np.float32)
os.makedirs(out_dir, exist_ok=True)

for f in sorted(glob.glob(os.path.join(src_dir, 'f*.png'))):
    i = int(os.path.basename(f)[1:5])
    theta = 2 * math.pi * i / n_total
    # Shadow narrows as the pendant turns edge-on to the light.
    sx = max(abs(math.cos(theta)), 0.14)
    xs = np.arange(RW, dtype=np.float32)
    srcx = ANCHOR + (xs - ANCHOR) / sx
    valid = (srcx >= 0) & (srcx <= RW - 1)
    sxi = np.clip(srcx, 0, RW - 1)
    x0 = np.floor(sxi).astype(int); x1 = np.minimum(x0 + 1, RW - 1); fx = sxi - x0
    d = shadow[:, x0] * (1 - fx) + shadow[:, x1] * fx
    d[:, ~valid] = 0
    d = np.clip(d, 0, 0.6)
    pend = Image.open(f).convert('RGBa').resize((RW, RH), Image.LANCZOS).convert('RGBA')
    p = np.asarray(pend).astype(np.float32) / 255
    pa = p[..., 3:4]
    # sprite = pendant over a shadow layer
    sa = d[..., None]
    out_a = pa + sa * (1 - pa)
    out_rgb = (p[..., :3] * pa + (SHADOW_RGB / 255) * sa * (1 - pa)) / np.maximum(out_a, 1e-6)
    sprite = np.dstack([out_rgb, out_a])
    img = Image.fromarray(np.clip(sprite * 255, 0, 255).astype(np.uint8), 'RGBA')
    name = f'p{i:03d}'
    if preview:
        comp = plate.copy().convert('RGBA'); comp.alpha_composite(img)
        comp.convert('RGB').save(os.path.join(out_dir, name + '.png'))
    else:
        img.save(os.path.join(out_dir, name + '.webp'), 'WEBP', quality=82, method=6)
