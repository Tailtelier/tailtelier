"use client";

import styled from "@emotion/styled";
import { revealStyles } from "@/components/Reveal";

/**
 * Design tokens, inlined so this component is fully self-contained and does
 * not depend on the `:root` custom properties declared in globals.css. The
 * font stacks reference the next/font CSS variables, which are set on the
 * <html> element by app/layout.tsx (not by global CSS).
 */
const token = {
  bg: "#f7f3ec",
  ink: "#2b2620",
  inkSoft: "#6b6256",
  steel: "#9aa2a6",
  goldDeep: "#8a6d3f",
  radiusLg: "28px",
  shadow: "0 18px 40px -24px rgba(43, 38, 32, 0.45)",
  maxw: "1140px",
  serif: "var(--font-fraunces), Georgia, serif",
  sans: "var(--font-inter), system-ui, sans-serif",
};

const tablet = "@media (max-width: 900px)";
const mobile = "@media (max-width: 640px)";

const STATS = [
  { value: "50k+", label: "keepsakes made" },
  { value: "12", label: "artisans" },
  { value: "40+", label: "countries shipped" },
];

const Section = styled.section`
  padding: 92px 0;
`;

const Container = styled.div`
  width: 100%;
  max-width: ${token.maxw};
  margin: 0 auto;
  padding: 0 24px;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 60px;
  align-items: center;

  ${tablet} {
    grid-template-columns: 1fr;
    gap: 40px;
  }
`;

const Copy = styled.div`
  ${revealStyles}
`;

const Eyebrow = styled.p`
  font-family: ${token.sans};
  text-transform: uppercase;
  letter-spacing: 0.18em;
  font-size: 0.72rem;
  font-weight: 600;
  color: ${token.goldDeep};
  margin-bottom: 14px;
`;

const Title = styled.h2`
  font-family: ${token.serif};
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.01em;
  font-size: clamp(2rem, 3.6vw, 2.75rem);
  margin-bottom: 20px;
  color: ${token.ink};
`;

const Paragraph = styled.p`
  font-family: ${token.sans};
  color: ${token.inkSoft};
  margin-bottom: 16px;
  max-width: 520px;
  line-height: 1.6;
`;

const Stats = styled.div`
  display: flex;
  gap: 40px;
  margin-top: 28px;

  ${mobile} {
    gap: 24px;
    flex-wrap: wrap;
  }
`;

const Stat = styled.div`
  strong {
    display: block;
    font-family: ${token.serif};
    font-size: 1.9rem;
    color: ${token.goldDeep};
  }

  span {
    font-family: ${token.sans};
    font-size: 0.85rem;
    color: ${token.inkSoft};
  }
`;

const Art = styled.div`
  display: flex;
  justify-content: center;

  ${tablet} {
    order: -1;
  }
`;

const QuoteCard = styled.div`
  background: ${token.ink};
  color: ${token.bg};
  border-radius: ${token.radiusLg};
  padding: 44px 38px;
  max-width: 360px;
  box-shadow: ${token.shadow};

  p {
    font-family: ${token.serif};
    font-size: 1.5rem;
    line-height: 1.3;
    margin-bottom: 18px;
  }

  span {
    font-family: ${token.sans};
    font-size: 0.88rem;
    color: ${token.steel};
  }
`;

export function About() {
  return (
    <Section id="about">
      <Container>
        <Grid>
          <Copy data-reveal>
            <Eyebrow>Our story</Eyebrow>
            <Title>Made for the ones who never leave us.</Title>
            <Paragraph>
              Tailtelier started with a single engraving — a little dog named
              Biscuit, captured in steel so his family could keep him close. We
              realized a photo on a phone fades into the camera roll, but a
              keepsake in your hand stays with you.
            </Paragraph>
            <Paragraph>
              Today our small studio of artisans turns thousands of pet
              portraits into heirlooms every month. Each one is a promise: that
              love this big deserves to be held onto.
            </Paragraph>
            <Stats>
              {STATS.map((s) => (
                <Stat key={s.label}>
                  <strong>{s.value}</strong>
                  <span>{s.label}</span>
                </Stat>
              ))}
            </Stats>
          </Copy>
          <Art aria-hidden="true">
            <QuoteCard>
              <p>
                &ldquo;A photo fades in your pocket. A keepsake stays in your
                hand.&rdquo;
              </p>
              <span>— The Tailtelier studio</span>
            </QuoteCard>
          </Art>
        </Grid>
      </Container>
    </Section>
  );
}
