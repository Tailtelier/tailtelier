const STEPS = [
  {
    title: "Upload a photo",
    text: "Any clear photo of your pet works. Snap one or pick a favorite.",
  },
  {
    title: "Choose your piece",
    text: "Pick a tag, keychain, necklace, or bracelet, plus your metal.",
  },
  {
    title: "Chat & approve",
    text: "Your order opens a private conversation page where we share a preview of the finished keepsake and refine it together until you approve.",
  },
  {
    title: "We handcraft it",
    text: "Once you give the go-ahead, our artisans engrave and hand-finish your piece.",
  },
  {
    title: "Cherish forever",
    text: "It arrives gift-ready, built to be carried for a lifetime.",
  },
];

export function Process() {
  return (
    <section className="section process" id="process">
      <div className="container">
        <div className="section-head">
          <p className="eyebrow">How it works</p>
          <h2>From photo to forever in five steps</h2>
        </div>
        <ol className="steps">
          {STEPS.map((step, i) => (
            <li className="step" key={step.title} data-reveal>
              <span className="step-num">{i + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
