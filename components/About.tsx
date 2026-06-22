const STATS = [
  { value: "50k+", label: "keepsakes made" },
  { value: "12", label: "artisans" },
  { value: "40+", label: "countries shipped" },
];

export function About() {
  return (
    <section className="section about" id="about">
      <div className="container about-grid">
        <div className="about-copy" data-reveal>
          <p className="eyebrow">Our story</p>
          <h2>Made for the ones who never leave us.</h2>
          <p>
            Tailtelier started with a single engraving — a little dog named
            Biscuit, captured in steel so his family could keep him close. We
            realized a photo on a phone fades into the camera roll, but a
            keepsake in your hand stays with you.
          </p>
          <p>
            Today our small studio of artisans turns thousands of pet portraits
            into heirlooms every month. Each one is a promise: that love this
            big deserves to be held onto.
          </p>
          <div className="about-stats">
            {STATS.map((s) => (
              <div key={s.label}>
                <strong>{s.value}</strong>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="about-art" aria-hidden="true">
          <div className="quote-card">
            <p>
              &ldquo;A photo fades in your pocket. A keepsake stays in your
              hand.&rdquo;
            </p>
            <span>— The Tailtelier studio</span>
          </div>
        </div>
      </div>
    </section>
  );
}
