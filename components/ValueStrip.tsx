const VALUES = [
  { title: "Solid metal", sub: "Built to last a lifetime" },
  { title: "Hand-finished", sub: "By real artisans" },
  { title: "Photo-accurate", sub: "Engraved from your image" },
  { title: "30-day promise", sub: "Love it or it's free" },
];

export function ValueStrip() {
  return (
    <section className="value-strip">
      <div className="container value-grid">
        {VALUES.map((v) => (
          <div className="value" key={v.title} data-reveal>
            <strong>{v.title}</strong>
            <span>{v.sub}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
