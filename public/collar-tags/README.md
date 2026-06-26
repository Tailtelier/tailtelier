# Pet Collar Tags — product photos

These are the photographed product shots referenced by the `collar-tags`
product in `lib/products.tsx` and rendered by `components/ProductGallery.tsx`
(detail page) and `components/ProductCard.tsx` (grid thumbnail).

Drop the following JPEGs into this folder. Filenames must match exactly — the
gallery references them by path. Until a file is present the gallery simply
skips it (and falls back to the keepsake icon if none load), so the site never
shows a broken image.

| File                          | Photo                                                                  |
| ----------------------------- | ---------------------------------------------------------------------- |
| `terry-ring-shiba-collar.jpg` | Shiba wearing the round cut-out "Terry" tag on a brown leather collar. |
| `terry-ring-materials.jpg`    | The cut-out ring tag in stainless steel and brass, side by side.       |
| `terry-ring-black-collar.jpg` | The cut-out ring tag hanging from a black leather collar (studio).     |
| `peanut-disc-collar.jpg`      | Dog wearing the solid round "Peanut" disc tag, clipped to the collar.  |
| `peanut-disc-materials.jpg`   | The solid disc tag in stainless steel and brass, side by side.         |

Recommended: square-ish crops, ~1200×1200px or larger, optimized JPEG.
`next/image` handles responsive resizing from the source.
