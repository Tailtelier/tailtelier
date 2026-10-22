"""Composite rendered turntable frames onto the home page's sand ground and
write the WebP sequence and MP4 the site uses.

    python3 build.py <frames-dir> <out-dir>

Frames come from render.mjs (transparent PNGs). The crop is the union of the
bracelet's extent over the whole turn, padded and widened to 16:9.
"""
import glob
import os
import subprocess
import sys

import numpy as np
from PIL import Image

frames_dir, out_dir = sys.argv[1], sys.argv[2]
GROUND = (0xF1, 0xE9, 0xDE)  # home.sand in lib/home-theme.ts
OUT_W = 1440

files = sorted(glob.glob(os.path.join(frames_dir, "f*.png")))
x0 = y0 = 10**9
x1 = y1 = 0
for f in files[::6]:
    a = np.array(Image.open(f).getchannel("A"))
    ys, xs = np.nonzero(a > 8)
    x0, x1 = min(x0, xs.min()), max(x1, xs.max())
    y0, y1 = min(y0, ys.min()), max(y1, ys.max())
W0, H0 = Image.open(files[0]).size
pad = int(0.06 * (x1 - x0))
cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
w = (x1 - x0) + 2 * pad
h = max((y1 - y0) + 2 * pad, w * 9 / 16)
w = max(w, h * 16 / 9)
L, T = int(max(0, cx - w / 2)), int(max(0, cy - h / 2))
R, B = int(min(W0, L + w)), int(min(H0, T + h))
out_h = round(OUT_W * (B - T) / (R - L))

png_dir = os.path.join(out_dir, "_png")
os.makedirs(png_dir, exist_ok=True)
for i, f in enumerate(files):
    im = Image.open(f).convert("RGBA").crop((L, T, R, B)).resize((OUT_W, out_h), Image.LANCZOS)
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    bg.alpha_composite(im)
    rgb = bg.convert("RGB")
    rgb.save(os.path.join(png_dir, f"f{i:03d}.png"))
    rgb.save(os.path.join(out_dir, f"f{i:03d}.webp"), "WEBP", quality=78, method=6)

subprocess.run(
    ["ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", os.path.join(png_dir, "f%03d.png"),
     "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "slow", "-movflags", "+faststart",
     os.path.join(out_dir, "bracelet-turntable.mp4")],
    check=True,
)
for f in glob.glob(os.path.join(png_dir, "*.png")):
    os.remove(f)
os.rmdir(png_dir)
