const REVIEWS = [
  {
    quote:
      "I lost my Luna last spring. Wearing her portrait around my neck makes it feel like she's still on every walk with me. The detail is unreal.",
    name: "Maya R.",
    role: "Luna's mom",
  },
  {
    quote:
      "The collar tag looks exactly like my dog's face. People stop me to ask where I got it. Worth every penny.",
    name: "Daniel K.",
    role: "Cooper's dad",
  },
  {
    quote:
      "Bought a keychain as a surprise for my partner. She cried. The craftsmanship is genuinely beautiful and feels so solid.",
    name: "Priya S.",
    role: "Mochi's human",
  },
];

export function Reviews() {
  return (
    <section className="section reviews" id="reviews">
      <div className="container">
        <div className="section-head">
          <p className="eyebrow">Loved by pet parents</p>
          <h2>50,000+ keepsakes carried with love</h2>
          <div className="trust trust-center">
            <div className="stars">★★★★★</div>
            <span>
              <strong>4.9/5</strong> average rating
            </span>
          </div>
        </div>
        <div className="review-grid">
          {REVIEWS.map((r) => (
            <blockquote className="review" key={r.name} data-reveal>
              <div className="stars">★★★★★</div>
              <p>&ldquo;{r.quote}&rdquo;</p>
              <footer>
                — {r.name}, <span>{r.role}</span>
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}
