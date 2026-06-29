// Single source of truth for the homepage FAQ's STRUCTURE and authoritative
// English copy. Consumed by the presentational <Faq> accordion and by the
// FAQPage JSON-LD so the two never drift apart.
//
// `key` is the stable, locale-independent identifier shared with the message
// catalogs (`faq.items.<key>`); the <Faq> component renders translated q/a by
// that key, while the English text here remains the source of truth (mirrored
// in messages/en.json) and the default for the FAQ schema.
export type FaqItem = {
  key: string;
  q: string;
  a: string;
};

export const FAQS: FaqItem[] = [
  {
    key: "photo",
    q: "What kind of photo do I need?",
    a: "Any clear, well-lit photo where your pet's face is visible works great. After you order, our team reviews it and reaches out if we need a better one — at no extra cost.",
  },
  {
    key: "metals",
    q: "What metals do you offer?",
    a: "Our keepsakes come in solid stainless steel, 18k gold-plated steel, and sterling silver. All are hypoallergenic and made to last.",
  },
  {
    key: "leadtime",
    q: "How long does it take?",
    a: "Because each piece is handcrafted, production takes 5–7 business days, plus shipping. Worldwide shipping is free on every order.",
  },
  {
    key: "memorial",
    q: "Can I order for a pet who has passed?",
    a: "Absolutely — memorial keepsakes are at the heart of what we do. Many families order to keep a beloved companion close. We handle every order with care.",
  },
  {
    key: "guarantee",
    q: "What if I'm not happy with it?",
    a: "We stand behind every keepsake with a 30-day promise. If you don't love yours, we'll remake it or refund you — no questions asked.",
  },
];
