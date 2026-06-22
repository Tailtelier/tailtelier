import { Newsletter } from "./Newsletter";

export function CtaBand() {
  return (
    <section className="section cta-band">
      <div className="container cta-inner">
        <h2>Get a free Polaroid of your pet</h2>
        <p>
          Join our list and we&apos;ll send you a free printed Polaroid of your
          pet — plus 10% off your first keepsake.
        </p>
        <Newsletter />
        <p className="fineprint">No spam, just pet things. Unsubscribe anytime.</p>
      </div>
    </section>
  );
}
