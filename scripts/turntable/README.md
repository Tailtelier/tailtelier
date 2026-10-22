# Bracelet turntable

Source for the scroll-scrubbed bracelet on the home page
(`components/HomeTurntable.tsx`), which plays the frames in
`public/home/turntable/`.

It is a **3D rendering**, not a photograph (the page labels it so). It's built
from the studio's own photo `public/bracelets/circle-lucas-silver-studio.jpg`:

- `charm.json` is the charm's outline: the ring and side tabs are geometric,
  and the dog cut-out is traced from the photo. Units: ring outer radius = 1.
- `engraving.png` is the charm face from the same photo, with its lighting
  flattened and the tabs painted plain.
- `scene.html` builds the bracelet in Three.js: the extruded charm with the
  engraving on its face, jump rings and a box chain. It's lit by a studio
  environment of softboxes and a front scrim, and `renderAt(t)` returns one
  frame of a full turn.

## Regenerate

```bash
# in a scratch directory
npm i three@0.170.0 playwright
ln -s "$PWD/node_modules/three" /path/to/scripts/turntable/three
(cd /path/to/scripts/turntable && python3 -m http.server 8765 --bind 127.0.0.1) &

# 120 frames for one turn, rendered at 2x and downsampled by build.py
node /path/to/scripts/turntable/render.mjs ./frames 2880 1800 all 120
python3 /path/to/scripts/turntable/build.py ./frames /path/to/public/home/turntable
```

`render.mjs` needs WebGL; on a machine without a GPU it uses SwiftShader. If
you change the frame count, update `TURNTABLE_FRAMES` in the component.
