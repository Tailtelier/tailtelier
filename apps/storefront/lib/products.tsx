import type { ReactNode } from "react";

/** A photographed product shot, served from `public/`. */
export type ProductImage = { src: string; alt: string };

export type Product = {
  slug: string;
  name: string;
  tagline: string;
  priceFrom: number;
  description: string[];
  highlights: string[];
  metals: string[];
  /**
   * Photographed product shots, shown as a gallery on the detail page and as
   * the card thumbnail. Optional: products without photos fall back to the
   * decorative `icon` everywhere, so the gallery never shows a broken image.
   */
  images?: ProductImage[];
  /** Indices into `images` corresponding to Stainless Steel and Golden Brass previews. */
  metalImageIndex?: { steel: number; brass: number };
  icon: ReactNode;
};

export const products: Product[] = [
  {
    slug: "collar-tags",
    name: "Pet Collar Tags",
    tagline: "A portrait that rides along on every walk.",
    priceFrom: 49,
    description: [
      "Your pet's face, engraved into a solid metal tag that clips onto any collar. Durable enough for daily adventures, detailed enough to stop strangers in their tracks.",
      "Each tag is laser-traced from your photo, then hand-finished so the contours of their face catch the light. Add their name and your number on the back for a keepsake that's as practical as it is personal.",
    ],
    highlights: [
      "Double-sided engraving (portrait + custom text)",
      "Scratch- and weather-resistant finish",
      "Split-ring included, fits any collar",
      "Ø 30mm — sized for cats to large dogs",
    ],
    metals: ["Stainless steel", "Golden brass"],
    images: [
      {
        src: "/collar-tags/peanut-disc-brown-collar.jpg",
        alt: 'A round engraved collar tag with a spaniel portrait and the name "Peanut", clipped securely to a dog\'s brown leather collar.',
      },
      {
        src: "/collar-tags/peanut-disc-materials-studio.jpg",
        alt: 'The round "Peanut" portrait collar tag shown in stainless steel and brass, side by side.',
      },
      {
        src: "/collar-tags/peanut-disc-pair-collar.jpg",
        alt: 'Two round "Peanut" portrait collar tags — stainless steel and brass — resting on a leather collar.',
      },
      {
        src: "/collar-tags/frenchie-find-me-collar.jpg",
        alt: 'A pet collar tag engraved with a French bulldog portrait and "If you find me call", clipped to a brown leather collar.',
      },
      {
        src: "/collar-tags/zeke-contour-black-collar.jpg",
        alt: 'A contour-cut collar tag with a terrier portrait and the engraving "My name is Zeke", on a black leather collar.',
      },
    ],
    metalImageIndex: { steel: 0, brass: 2 },
    icon: (
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="40" cy="44" r="26" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="40" cy="14" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M40 60c7 0 12-4 12-10 0-5-4-8-7-8-2 0-3 1-5 1s-3-1-5-1c-3 0-7 3-7 8 0 6 5 10 12 10z" fill="currentColor" />
      </svg>
    ),
  },
  {
    slug: "keychains",
    name: "Keychains",
    tagline: "Keep them close, from pocket to door.",
    priceFrom: 44,
    description: [
      "A pocket-sized portrait you'll reach for a dozen times a day. Solid, weighty, and built to survive years of keys, bags, and being dropped on the sidewalk.",
      "We engrave your pet's likeness into a polished metal fob and pair it with a sturdy ring and clasp. A quiet little reminder of them, everywhere you go.",
    ],
    highlights: [
      "Heavyweight solid-metal fob",
      "Reinforced ring + lobster clasp",
      "Optional name engraving",
      "Gift-boxed and ready to give",
    ],
    metals: ["Stainless steel", "Golden brass"],
    images: [
      {
        src: "/keychains/beagle-luna-front-back.jpg",
        alt: 'A contour-cut beagle keychain shown front and back — the engraved portrait and the reverse with a heart and the name "Luna".',
      },
      {
        src: "/keychains/shepherd-steel-gold-lifestyle.jpg",
        alt: "Stainless steel and golden brass photo keychains of a German shepherd puppy, held beside the real puppy.",
      },
      {
        src: "/keychains/cat-any-pet-lifestyle.jpg",
        alt: "A contour-cut keychain engraved with a tabby cat's portrait, held beside the cat on a bed.",
      },
      {
        src: "/keychains/engraving-detail-macro.jpg",
        alt: "Macro close-up of the keychain's textured photo engraving.",
      },
      {
        src: "/keychains/size-comparison.jpg",
        alt: "Three keychain sizes side by side — Standard, Large, and Life-Like — each engraved with the same dog portrait.",
      },
      {
        src: "/keychains/heart-buddy-studio.jpg",
        alt: 'A heart-shaped keychain engraved with a dog portrait and the name "Buddy".',
      },
      {
        src: "/keychains/heart-tyrese-cat-lifestyle.jpg",
        alt: 'A heart-shaped keychain engraved with a cat portrait and the name "Tyrese", clipped to a set of keys and held in hand.',
      },
      {
        src: "/keychains/heart-tyrese-materials.jpg",
        alt: "A heart-shaped cat-portrait keychain shown in stainless steel and brass, side by side.",
      },
      {
        src: "/keychains/circle-queenbee-memorial.jpg",
        alt: 'A round cut-out keychain with a standing cat and the engraving "Queen Bee — You will always be missed".',
      },
      {
        src: "/keychains/circle-biscuit-brass-linen.jpg",
        alt: 'A brass round cut-out keychain engraved "Best Friends Forever" with a corgi and the name "Biscuit", resting on linen.',
      },
      {
        src: "/keychains/dogtag-jaxson-studio.jpg",
        alt: 'A dog-tag keychain engraved with a pit bull portrait and the name "Jaxson".',
      },
      {
        src: "/keychains/dogtag-jaxson-materials.jpg",
        alt: "The dog-tag pet-portrait keychain shown in stainless steel and brass, side by side.",
      },
      {
        src: "/keychains/heart-outline-materials.jpg",
        alt: "A heart-outline cut-out keychain with a dog portrait, shown in stainless steel and brass.",
      },
      {
        src: "/keychains/circle-charlie-studio.jpg",
        alt: 'A round cut-out keychain with a German shepherd portrait and the name "Charlie".',
      },
      {
        src: "/keychains/circle-luna-materials.jpg",
        alt: 'A round cut-out keychain with a French bulldog portrait and the name "Luna", shown in stainless steel and brass.',
      },
    ],
    metalImageIndex: { steel: 0, brass: 9 },
    icon: (
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="40" cy="34" r="22" fill="none" stroke="currentColor" strokeWidth="2" />
        <rect x="36" y="52" width="8" height="20" rx="3" fill="currentColor" />
        <path d="M40 46c6 0 10-3 10-8 0-4-3-6-6-6-1 0-2 1-4 1s-3-1-4-1c-3 0-6 2-6 6 0 5 4 8 10 8z" fill="currentColor" />
      </svg>
    ),
  },
  {
    slug: "necklaces",
    name: "Necklaces",
    tagline: "Wear their portrait over your heart.",
    priceFrom: 69,
    description: [
      "A delicate pendant that keeps your companion close, all day. The engraving is fine enough to capture the softness of an ear or the shine of an eye.",
      "Choose your chain length and metal, and we'll handcraft a pendant from your favorite photo — an heirloom meant to be worn for a lifetime and passed on.",
    ],
    highlights: [
      "Pendant Ø 20mm with fine detail engraving",
      "Adjustable 16–20\" chain included",
      "Hypoallergenic, tarnish-resistant",
      "Optional engraved message on the reverse",
    ],
    metals: ["Stainless steel", "Golden brass"],
    images: [
      {
        src: "/necklaces/silhouette-dog-silver-studio.jpg",
        alt: "A sterling silver contour-cut pendant engraved with a dog portrait, on a box chain.",
      },
      {
        src: "/necklaces/circle-muffin-materials.jpg",
        alt: 'A round cut-out husky pendant engraved "Muffin — I love you", shown in stainless steel and brass.',
      },
      {
        src: "/necklaces/heart-jax-materials.jpg",
        alt: 'A heart pendant engraved with a pit bull portrait and the name "Jax", shown in stainless steel and golden brass.',
      },
      {
        src: "/necklaces/heart-outline-dog-materials.jpg",
        alt: "A heart-outline cut-out pendant with a dog portrait, shown in stainless steel and golden brass.",
      },
      {
        src: "/necklaces/back-ozzy-macro.jpg",
        alt: 'Macro close-up of a pendant\'s reverse engraved with a heart and the name "Ozzy", resting on linen.',
      },
      {
        src: "/necklaces/circle-muffin-silver.png",
        alt: 'A silver round cut-out husky pendant engraved "Muffin — I love you", on a chain.',
      },
      {
        src: "/necklaces/heart-bonnie-silver.png",
        alt: 'A silver heart pendant engraved with a dog portrait and the name "Bonnie".',
      },
      {
        src: "/necklaces/heart-outline-cat-silver.png",
        alt: "A silver heart-outline cut-out pendant with a cat portrait inside.",
      },
      {
        src: "/necklaces/winged-heart-klara-gold.png",
        alt: 'A gold winged-heart name pendant engraved "Klara".',
      },
      {
        src: "/necklaces/heart-name-elia-gold.png",
        alt: 'A gold heart-outline name pendant engraved "Elia".',
      },
    ],
    metalImageIndex: { steel: 0, brass: 1 },
    icon: (
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <path d="M16 18c0 18 11 30 24 30s24-12 24-30" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="40" cy="54" r="14" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M40 62c4 0 7-2 7-5 0-3-2-4-4-4-1 0-1 1-3 1s-2-1-3-1c-2 0-4 1-4 4 0 3 3 5 7 5z" fill="currentColor" />
      </svg>
    ),
  },
  {
    slug: "bracelets",
    name: "Bracelets",
    tagline: "A quiet reminder around your wrist.",
    priceFrom: 59,
    description: [
      "An engraved charm set into a refined bracelet — understated, but unmistakably them. The kind of piece people lean in to look at.",
      "We finish each charm by hand and fit it to an adjustable band so it sits comfortably whether you're at your desk or out for a walk.",
    ],
    highlights: [
      "Engraved charm on an adjustable band",
      "One size fits most wrists",
      "Comfortable, everyday-wear finish",
      "Optional name or date engraving",
    ],
    metals: ["Stainless steel", "Golden brass"],
    images: [
      {
        src: "/bracelets/circle-lucas-silver-studio.jpg",
        alt: 'A silver round cut-out charm bracelet engraved "Lucas — My best boy" with a dog portrait.',
      },
      {
        src: "/bracelets/retriever-charm-wrist-gold.jpg",
        alt: "A golden brass bracelet with a contour-cut golden retriever-portrait charm, worn on a wrist beside the original photo.",
      },
      {
        src: "/bracelets/corgi-charm-wrist-silver.jpg",
        alt: "A sterling silver bracelet with a contour-cut corgi-portrait charm, worn on a wrist beside the original photo.",
      },
      {
        src: "/bracelets/circle-biscuit-gold.jpg",
        alt: 'A gold round cut-out charm bracelet engraved "Best Friends Forever" with a corgi and the name "Biscuit".',
      },
      {
        src: "/bracelets/infinity-name-gold-studio.png",
        alt: "A gold infinity bracelet with two engraved names and hearts.",
      },
      {
        src: "/bracelets/infinity-name-gold-wrist.png",
        alt: "A gold infinity name bracelet worn on a wrist.",
      },
    ],
    metalImageIndex: { steel: 0, brass: 1 },
    icon: (
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <ellipse cx="40" cy="40" rx="30" ry="20" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="40" cy="40" r="11" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M40 46c3 0 6-2 6-4 0-2-2-3-3-3-1 0-1 1-3 1s-2-1-3-1c-1 0-3 1-3 3 0 2 3 4 6 4z" fill="currentColor" />
      </svg>
    ),
  },
];

export function getProduct(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}
