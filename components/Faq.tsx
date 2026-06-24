"use client";

import styled from "@emotion/styled";

/**
 * Design tokens, inlined so this component is fully self-contained and does
 * not depend on the `:root` custom properties declared in globals.css. The
 * font stacks reference the next/font CSS variables, which are set on the
 * <html> element by app/layout.tsx (not by global CSS).
 */
const token = {
  inkSoft: "#6b6256",
  line: "#e6ddcf",
  goldDeep: "#8a6d3f",
  maxw: "1140px",
  serif: "var(--font-fraunces), Georgia, serif",
  sans: "var(--font-inter), system-ui, sans-serif",
};

const mobile = "@media (max-width: 900px)";
const small = "@media (max-width: 640px)";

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

const Section = styled.section`
  padding: 92px 0;

  ${small} {
    padding: 64px 0;
  }
`;

const Container = styled.div`
  width: 100%;
  max-width: ${token.maxw};
  margin: 0 auto;
  padding: 0 24px;
  display: grid;
  grid-template-columns: 0.8fr 1.2fr;
  gap: 48px;
  align-items: start;

  ${mobile} {
    grid-template-columns: 1fr;
    gap: 40px;
  }
`;

const Head = styled.div`
  text-align: left;
  margin: 0 0 36px;
`;

const Eyebrow = styled.p`
  font-family: ${token.sans};
  text-transform: uppercase;
  letter-spacing: 0.18em;
  font-size: 0.72rem;
  font-weight: 600;
  color: ${token.goldDeep};
  margin-bottom: 12px;
`;

const Title = styled.h2`
  font-family: ${token.serif};
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.01em;
  font-size: clamp(2rem, 3.6vw, 2.75rem);
`;

const Accordion = styled.div`
  details {
    border-bottom: 1px solid ${token.line};
    padding: 6px 0;
  }

  summary {
    cursor: pointer;
    list-style: none;
    padding: 18px 0;
    font-family: ${token.serif};
    font-size: 1.12rem;
    font-weight: 500;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  summary::after {
    content: "+";
    font-size: 1.4rem;
    color: ${token.goldDeep};
    transition: transform 0.2s;
  }

  details[open] summary::after {
    content: "−";
  }

  p {
    padding: 0 0 20px;
    color: ${token.inkSoft};
    max-width: 560px;
  }
`;

export function Faq() {
  return (
    <Section id="faq">
      <Container>
        <Head>
          <Eyebrow>Good to know</Eyebrow>
          <Title>Frequently asked questions</Title>
        </Head>
        <Accordion>
          {FAQS.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </Accordion>
      </Container>
    </Section>
  );
}
