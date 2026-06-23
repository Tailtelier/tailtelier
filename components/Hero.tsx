export function Hero() {
  return (
    <section className="hero">
      {/* Temporary portrait hero photo from silvercut.com (mobile only) */}
      <div
        className="hero-photo"
        role="img"
        aria-label="A pet parent holding their dog and an engraved metal keepsake"
      />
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
          <ul className="hero-badges">
            <li>
              <span className="dot" /> Made by hand
            </li>
            <li>
              <span className="badge-heart" aria-hidden="true">
                ❤
              </span>{" "}
              Loved by 50,000+ pets
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
