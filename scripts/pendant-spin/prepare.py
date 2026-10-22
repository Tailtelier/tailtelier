"""Prepare the hero pendant spin from the hero photograph.

    python3 prepare.py <photo.jpg> <work-dir>

Writes into <work-dir>:
  pendant.json  the pendant body's outline (photo px), tab hole, sprite region
  plate.jpg     the photo with the pendant body and its cast shadow removed
  shadow.npy    how much the cast shadow darkens the backdrop (0..1)
  photo.jpg     a copy of the photo (the front face samples it)

Needs numpy and opencv-python.
"""
import json
import shutil
import sys

import cv2
import numpy as np

photo_path, out = sys.argv[1], sys.argv[2]
im8 = cv2.imread(photo_path)
im = im8.astype(np.float32)
H, W = im.shape[:2]
c = im8.astype(int)
b, r = c[..., 0], c[..., 2]

# 1. The pendant: neutral (silver/engraved) pixels against the warm backdrop.
roi = np.zeros((H, W), np.uint8)
roi[560:1060, 400:820] = 255
m = cv2.bitwise_and(((r - b) < 22).astype(np.uint8) * 255, roi)
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(m)
mall = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8) * 255

# 2. The body: below the jump ring (which stays in the photo with the bail),
#    interior holes filled, the top tab closed as a ring round its hole.
CUT = 672
body = mall.copy()
body[:CUT] = 0
n, lab, st, _ = cv2.connectedComponentsWithStats(body)
body = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8) * 255
inv = body.copy()
cv2.floodFill(inv, np.zeros((H + 2, W + 2), np.uint8), (0, 0), 255)
filled = cv2.bitwise_or(body, cv2.bitwise_not(inv))
holes = cv2.bitwise_and(filled, cv2.bitwise_not(body))
n, lab, st, cen = cv2.connectedComponentsWithStats(holes)
cands = [(st[i, 4], cen[i]) for i in range(1, n) if cen[i][1] < 720 and st[i, 4] > 20]
area, (hx, hy) = max(cands, key=lambda k: k[0])
hr = float(np.sqrt(area / np.pi))
body = filled
cv2.circle(body, (int(round(hx)), int(round(hy))), 27, 255, -1)
cv2.circle(body, (int(round(hx)), int(round(hy))), int(round(hr)) + 1, 0, -1)

# 3. The cast shadow: a thin streak darker than the backdrop 40 px above/below.
bm = cv2.dilate(body, np.ones((9, 9), np.uint8))
plate0 = cv2.inpaint(im8, bm, 15, cv2.INPAINT_TELEA)
gray = cv2.cvtColor(plate0, cv2.COLOR_BGR2GRAY).astype(np.float32)
y0, y1, x0, x1 = 960, 1110, 500, 1200
sub = gray[y0:y1, x0:x1]
bg = cv2.GaussianBlur(np.maximum(np.roll(sub, 40, 0), np.roll(sub, -40, 0)), (0, 0), 6)
sh = ((sub / np.maximum(bg, 1)) < 0.93).astype(np.uint8) * 255
sh[:45] = 0
sh[-45:] = 0
sh = cv2.morphologyEx(sh, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(sh)
shm = np.zeros((H, W), np.uint8)
for i in range(1, n):
    if st[i, 4] > 300:
        shm[y0:y1, x0:x1][lab == i] = 255
shm = cv2.dilate(shm, np.ones((7, 7), np.uint8))

# 4. The plate: the backdrop is two smooth regions (shade, sunlit band) split
#    by one soft light edge. Trace the edge either side of the pendant, fit a
#    smooth surface to each side, blend across the edge, then correct the
#    small residual so the fill meets the photo seamlessly.
hole = cv2.bitwise_or(cv2.dilate(body, np.ones((13, 13), np.uint8)), cv2.dilate(shm, np.ones((5, 5), np.uint8)))
g = cv2.GaussianBlur(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), (0, 0), 3)
dy = np.diff(g, axis=0)
pts = [(x, 560 + int(np.argmax(dy[560:900, x]))) for x in list(range(300, 440, 6)) + list(range(770, 900, 6))]
pts = np.array(pts, float)
a2, a1, a0 = np.polyfit(pts[:, 0], pts[:, 1], 2)
xe = 420
ye = int(np.polyval([a2, a1, a0], xe))
prof = g[ye - 60:ye + 60, xe]
lo, hi = prof[:30].mean(), prof[-30:].mean()
f = (prof - lo) / (hi - lo)
w = max(8, int(np.argmax(f > 0.9) - np.argmax(f > 0.1)))
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
s = yy - (a2 * xx * xx + a1 * xx + a0)
t = 1 / (1 + np.exp(-(4.39 / w) * s))
dist = cv2.distanceTransform(255 - hole, cv2.DIST_L2, 5)
hsv = cv2.cvtColor(im8, cv2.COLOR_BGR2HSV)
metal = cv2.dilate(((hsv[..., 1] < 40) | (mall > 0)).astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool)
ring = (dist > 4) & (dist < 160) & (yy < 1105) & ~metal


def fit(sel):
    X, Y = xx[sel] / W, yy[sel] / H
    M = np.stack([np.ones_like(X), X, Y, X * X, X * Y, Y * Y], 1)
    coefs = [np.linalg.lstsq(M, im[..., ch][sel], rcond=None)[0] for ch in range(3)]
    Xf, Yf = xx / W, yy / H
    Mf = [np.ones_like(Xf), Xf, Yf, Xf * Xf, Xf * Yf, Yf * Yf]
    return np.dstack([sum(cf[i] * Mf[i] for i in range(6)) for cf in coefs])


model = fit(ring & (s < -45)) * (1 - t[..., None]) + fit(ring & (s > 45)) * t[..., None]
unknown = ((hole > 0) | metal).astype(np.uint8)
res = np.where(unknown[..., None] > 0, 0, im - model)
resid = np.dstack([
    cv2.inpaint(np.clip(res[..., ch] + 128, 0, 255).astype(np.uint8), unknown, 25, cv2.INPAINT_TELEA).astype(np.float32) - 128
    for ch in range(3)
])
fill = model + cv2.GaussianBlur(resid, (0, 0), 6)
grain = cv2.GaussianBlur(np.random.default_rng(7).normal(0, 1.6, (H, W)).astype(np.float32), (0, 0), 0.7)
fill += grain[..., None]
alpha = np.clip(cv2.GaussianBlur(hole.astype(np.float32) / 255, (0, 0), 3), 0, 1)[..., None]
plate = np.clip(im * (1 - alpha) + fill * alpha, 0, 255).astype(np.uint8)
cv2.imwrite(f"{out}/plate.jpg", plate, [cv2.IMWRITE_JPEG_QUALITY, 93])

# 5. Shadow strength, from the photo against the clean plate.
ratio = np.clip(cv2.cvtColor(im8, cv2.COLOR_BGR2GRAY).astype(np.float32) / np.maximum(cv2.cvtColor(plate, cv2.COLOR_BGR2GRAY).astype(np.float32), 1), 0, 1)
shadow = np.zeros((H, W), np.float32)
shadow[shm > 0] = 1 - ratio[shm > 0]
shadow[body > 0] = 0
np.save(f"{out}/shadow.npy", shadow)

# 6. Outline for extrusion.
cnts, hier = cv2.findContours(body, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
hier = hier[0]


def pts_of(cn):
    return [[float(x), float(y)] for x, y in cv2.approxPolyDP(cn, 0.6, True)[:, 0, :]]


shapes = []
for i, cn in enumerate(cnts):
    if hier[i][3] == -1 and cv2.contourArea(cn) > 1000:
        hs, j = [], hier[i][2]
        while j != -1:
            if cv2.contourArea(cnts[j]) > 30:
                hs.append(pts_of(cnts[j]))
            j = hier[j][0]
        shapes.append({"outer": pts_of(cn), "holes": hs})
json.dump({"shapes": shapes, "hole": [float(hx), float(hy), hr], "region": [430, 640, 1200, 1076], "photo": [W, H]},
          open(f"{out}/pendant.json", "w"))
shutil.copy(photo_path, f"{out}/photo.jpg")
print("ok", len(shapes), "shape(s); tab hole", round(hx, 1), round(hy, 1))
