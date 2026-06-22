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
        <div className="hero-art">
          <div className="medallion">
            <div className="medallion-inner">
              <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true">
                <circle cx="60" cy="60" r="58" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
                <path d="M60 96c14 0 23-9 23-20 0-9-7-16-14-16-4 0-6 2-9 2s-5-2-9-2c-7 0-14 7-14 16 0 11 9 20 23 20z" fill="currentColor" />
                <circle cx="42" cy="42" r="6" fill="currentColor" />
                <circle cx="60" cy="36" r="6.5" fill="currentColor" />
                <circle cx="78" cy="42" r="6" fill="currentColor" />
              </svg>
            </div>
            <span className="medallion-tag">Engraved in solid steel</span>
          </div>
          <div className="float-card float-card-1">
            <span className="dot" /> Made by hand
          </div>
          <div className="float-card float-card-2">❤ Loved by 50,000+ pets</div>
        </div>
      </div>
    </section>
  );
}
