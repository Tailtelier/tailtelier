export function Feature() {
  return (
    <section className="section feature">
      <div className="container feature-grid">
        <div className="feature-art" aria-hidden="true">
          <div className="feature-circle">
            <svg viewBox="0 0 120 120" width="70%" height="70%">
              <path d="M60 92c13 0 22-9 22-19 0-8-6-15-13-15-4 0-6 2-9 2s-5-2-9-2c-7 0-13 7-13 15 0 10 9 19 22 19z" fill="currentColor" />
              <circle cx="43" cy="44" r="6" fill="currentColor" />
              <circle cx="60" cy="38" r="6.5" fill="currentColor" />
              <circle cx="77" cy="44" r="6" fill="currentColor" />
            </svg>
          </div>
        </div>
        <div className="feature-copy" data-reveal>
          <p className="eyebrow">Artisan craftsmanship</p>
          <h2>We turn metal into memory.</h2>
          <p>
            Every keepsake begins with your photo and ends in a real
            artisan&apos;s hands. We trace the contours of your pet&apos;s face,
            engrave them into solid, hypoallergenic metal, and hand-finish each
            piece until the detail catches the light just right.
          </p>
          <p>
            No mass production. No plastic. Just one piece, made for one pet,
            meant to outlast us all.
          </p>
          <a href="#shop" className="btn btn-primary">
            Start your keepsake
          </a>
        </div>
      </div>
    </section>
  );
}
