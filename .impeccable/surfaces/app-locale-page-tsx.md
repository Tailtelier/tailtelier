---
version: 1
slug: "app-locale-page-tsx"
primary_target: "app/[locale]/page.tsx"
related_targets: ["components/Header.tsx","components/Footer.tsx"]
---

# Landing page (/[locale])

Scope: the storefront home page. Mode: Persuade. Visitor: mostly someone keeping a pet who has died close, arriving with a favourite photo; gift and living-pet buyers second. Job: understand that a photo becomes an engraved portrait in solid metal, trust that nothing is engraved until they approve a preview, and choose a piece. Proof: the studio's own photographs and the engraving macro only — no ratings, counts, named reviews or the unconfirmed Biscuit story (user confirmed: drop them). Constraint: must not read as the generic hero/icon-strip/cards/stats/reviews/FAQ template.

## Direction contract

THESIS: The home page is an engraver's proof — the visitor is shown a trial proof pulled from a plate, the way an intaglio printer shows a client before the edition is cut. It refuses the category's photo-hero + badge row + equal product cards + star-rated testimonials.

OWN-WORLD: Polished-copper plate fields and sepia-black inked-plate fields own whole regions; proofs are warm rag-paper sheets with an embossed plate-mark (inset bevelled rectangle) and pencil marginalia. Ink is sepia-black, never grey; copper is the single metal accent. Display set in Bodoni Moda (engraved didone), reading text in Spectral, pencil notes in a light italic. Controls are inked rules and engraved-label buttons with square corners — no pills, no cards with shadows.

STORY: See your pet's face rendered in engraved line → see the four pieces and their starting prices → learn the proof-and-approve ritual (nothing is engraved until you sign it off) → see the metals and the studio's terms as a colophon → gentle note for those who have lost a pet → questions → begin.

FIRST VIEWPORT: A full-width copper field. On it, one large paper proof sheet (≈1100px wide) with a plate-mark framing the engraving macro printed as sepia ink on paper; in the sheet's lower margin, set like a print's pencilled title line: left "Trial proof · for your approval", centre the h1, right "Tailtelier · Los Angeles". Directly under the sheet on the copper, the working action: a ruled index of the four pieces with prices linking to each product page, plus "Begin with a photograph" as the primary button.

FORM: Engraver's proof (intaglio print studio), candidate 1 of my ordered list, taken as IMPECCABLE'S PICK over the assigned candidate 4 (letter from the studio). seed:c549a3832a926962
Raises: from the cutting-bench challenger — state is a mark, not a hue: the approval steps are shown as marks (pencil note, revised proof, signed "approved", hallmark, postmark). From the vertical-feed challenger — one thing owns the frame: each section has a single dominant object at full scale.
Signature interaction: the hero proof "pulls" on load — the inked image wipes in from the press bed (clip-path) while the plate-mark embosses; in the approval sequence, the approval mark stamps in as it scrolls into view.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
