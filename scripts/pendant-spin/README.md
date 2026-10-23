# Hero pendant spin

Source for the spinning pendant in the home page hero
(`components/HomeHero.tsx`). As the visitor scrolls, the dog-head pendant in
the hero photograph (`public/necklaces/silhouette-dog-silver-studio.jpg`)
turns once on its chain.

How it's made:

- `prepare.py` cuts the pendant out of the photo: its outline, the tab hole it
  hangs from, and its cast shadow. It then rebuilds the backdrop behind it
  (the **plate**): two smooth surfaces either side of the traced sunlight
  edge, blended and matched to the photo.
- `scene.html` extrudes the outline into a ~1.2 mm thick pendant in Three.js,
  with a jump ring through the tab. An orthographic camera works in photo
  pixels, so renders register exactly over the photo. The front face samples
  the photo itself, so the 0° frame *is* the photo. Turning darkens it and
  sweeps a glint across it. The edges are polished silver. The back is
  engraved the way the studio engraves backs (satin brushing, a small starred
  heart, the pet's name in a classic serif): "Oscar" by default, or pass
  `?name=` to the scene.
- `render.mjs` renders the turn in headless Chromium (2× supersampled).
- `compose.py` adds the moving shadow (the photo's own shadow, narrowed as
  the pendant turns edge-on) and writes RGBA WebP sprites for the sprite
  region.

The hero draws `public/home/hero/plate.jpg` and the sprites in
`public/home/hero/pendant/` to a canvas over the photo.

## Regenerate

```bash
WORK=$(mktemp -d)
python3 prepare.py ../../public/necklaces/silhouette-dog-silver-studio.jpg "$WORK"
cp scene.html "$WORK"/
(cd "$WORK" && npm i three@0.170.0 playwright && ln -s node_modules/three three \
  && python3 -m http.server 8766 --bind 127.0.0.1) &
node render.mjs "$WORK/frames" all 96
python3 compose.py "$WORK" "$WORK/frames" ../../public/home/hero/pendant 96
cp "$WORK/plate.jpg" ../../public/home/hero/plate.jpg
```

The cut line, regions and shadow search window in `prepare.py` are specific
to this photograph. If the hero photo changes, re-check them. If the frame
count changes, update `SPIN_FRAMES` in the hero.
