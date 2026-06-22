const FAQS = [
  {
    q: "What kind of photo do I need?",
    a: "Any clear, well-lit photo where your pet's face is visible works great. After you order, our team reviews it and reaches out if we need a better one — at no extra cost.",
  },
  {
    q: "What metals do you offer?",
    a: "Our keepsakes come in solid stainless steel, 18k gold-plated steel, and sterling silver. All are hypoallergenic and made to last.",
  },
  {
    q: "How long does it take?",
    a: "Because each piece is handcrafted, production takes 5–7 business days, plus shipping. Worldwide shipping is free on every order.",
  },
  {
    q: "Can I order for a pet who has passed?",
    a: "Absolutely — memorial keepsakes are at the heart of what we do. Many families order to keep a beloved companion close. We handle every order with care.",
  },
  {
    q: "What if I'm not happy with it?",
    a: "We stand behind every keepsake with a 30-day promise. If you don't love yours, we'll remake it or refund you — no questions asked.",
  },
];

export function Faq() {
  return (
    <section className="section faq" id="faq">
      <div className="container faq-wrap">
        <div className="section-head section-head-left">
          <p className="eyebrow">Good to know</p>
          <h2>Frequently asked questions</h2>
        </div>
        <div className="accordion">
          {FAQS.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
