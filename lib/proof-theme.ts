// Tokens for the landing page's engraver's-proof world: polished copper plate,
// sepia-black plate ink and warm rag paper. Inlined into styled components the
// same way the rest of the storefront inlines its tokens.

export const proof = {
  // Polished copper plate. `copper` carries ink text at >= 4.5:1; the low end
  // of the sheen (`copperLo`) is the darkest copper any text sits on.
  copper: "#c98a62",
  copperHi: "#e0aa83",
  copperLo: "#b8744c",
  copperDeep: "#7c3d1f",
  // Plate ink: a warm sepia-black, never pure black.
  ink: "#241913",
  inkLift: "#32241b",
  inkSoft: "#5b4637",
  // Rag paper.
  paper: "#f2eadc",
  paperHi: "#f8f3ea",
  plate: "#ebe0cd",
  // Text on ink.
  onInk: "#efe4d2",
  onInkSoft: "#c7b6a0",
  // Pencil marginalia.
  graphite: "#55504b",
  rule: "rgba(36, 25, 19, 0.2)",
  ruleOnInk: "rgba(239, 228, 210, 0.2)",
  // The red of a studio's approval stamp.
  stamp: "#a3341f",
  maxw: "1200px",
  display: "var(--font-bodoni), 'Bodoni 72', Didot, Georgia, serif",
  text: "var(--font-spectral), Georgia, serif",
};

/** A faint fibrous paper grain, as an inline SVG data URI. */
export const paperGrain = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.3 0 0 0 0 0.2 0 0 0 0 0.1 0 0 0 0.09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

/** Brushed-copper plate: a slow sheen plus fine horizontal brush lines. */
export const copperPlate = `
  repeating-linear-gradient(
    0deg,
    rgba(255, 236, 214, 0.05) 0 1px,
    rgba(90, 40, 15, 0.04) 1px 3px
  ),
  linear-gradient(
    100deg,
    ${proof.copperLo} 0%,
    ${proof.copper} 30%,
    ${proof.copperHi} 48%,
    ${proof.copper} 66%,
    ${proof.copperLo} 100%
  )
`;
