export function Hero() {
  return (
    <section className="hero">
      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">Handcrafted pet keepsakes</p>
          <h1>
            Turn your pet&apos;s photo
            <br />
            into something forever.
          </h1>
          <p className="lead">
            We engrave your pet&apos;s portrait into solid metal — keepsakes you
            can hold, wear, and carry with you every single day.
          </p>
          <div className="hero-actions">
            <a href="#shop" className="btn btn-primary btn-lg">
              Create Yours
            </a>
            <a href="#process" className="btn btn-ghost btn-lg">
              See how it works
            </a>
          </div>
          <div className="trust">
            <div className="stars" aria-label="4.9 out of 5 stars">
              ★★★★★
            </div>
            <span>
              <strong>4.9/5</strong> from 2,400+ pet parents
            </span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="float-card float-card-1">
            <span className="dot" /> Made by hand
          </div>
          <div className="float-card float-card-2">❤ Loved by 50,000+ pets</div>
        </div>
      </div>
    </section>
  );
}
