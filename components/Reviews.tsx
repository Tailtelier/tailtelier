"use client";

import styled from "@emotion/styled";

/**
 * Design tokens, inlined so this component is fully self-contained and does
 * not depend on the `:root` custom properties declared in globals.css. The
 * font stacks reference the next/font CSS variables, which are set on the
 * <html> element by app/layout.tsx (not by global CSS).
 */
const token = {
  bgSoft: "#fffdf9",
  ink: "#2b2620",
  inkSoft: "#6b6256",
  line: "#e6ddcf",
  gold: "#b08d57",
  goldDeep: "#8a6d3f",
  card: "#ffffff",
  shadowSm: "0 8px 24px -16px rgba(43, 38, 32, 0.4)",
  radius: "18px",
  maxw: "1140px",
  serif: "var(--font-fraunces), Georgia, serif",
  sans: "var(--font-inter), system-ui, sans-serif",
};

const mobile = "@media (max-width: 900px)";

const REVIEWS = [
  {
    quote:
      "I lost my Luna last spring. Wearing her portrait around my neck makes it feel like she's still on every walk with me. The detail is unreal.",
    name: "Maya R.",
    role: "Luna's mom",
  },
  {
    quote:
      "The collar tag looks exactly like my dog's face. People stop me to ask where I got it. Worth every penny.",
    name: "Daniel K.",
    role: "Cooper's dad",
  },
  {
    quote:
      "Bought a keychain as a surprise for my partner. She cried. The craftsmanship is genuinely beautiful and feels so solid.",
    name: "Priya S.",
    role: "Mochi's human",
  },
];

const Section = styled.section`
  padding: 92px 0;
  background: ${token.bgSoft};
  border-top: 1px solid ${token.line};
  border-bottom: 1px solid ${token.line};

  @media (max-width: 640px) {
    padding: 64px 0;
  }
`;

const Container = styled.div`
  width: 100%;
  max-width: ${token.maxw};
  margin: 0 auto;
  padding: 0 24px;
`;

const Head = styled.div`
  text-align: center;
  max-width: 620px;
  margin: 0 auto 52px;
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
  color: ${token.ink};
`;

const Trust = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-top: 16px;
  font-family: ${token.sans};
  font-size: 0.92rem;
  color: ${token.inkSoft};

  strong {
    color: ${token.ink};
  }
`;

const Stars = styled.div`
  color: ${token.gold};
  letter-spacing: 2px;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;

  ${mobile} {
    grid-template-columns: 1fr;
  }
`;

const Review = styled.blockquote`
  background: ${token.card};
  border: 1px solid ${token.line};
  border-radius: ${token.radius};
  padding: 28px;
  box-shadow: ${token.shadowSm};

  /* Reveal-on-scroll: the shared <Reveal> IntersectionObserver toggles the
     .is-visible class. Styles are inlined here so the animation does not
     depend on the global [data-reveal] rules in globals.css. */
  opacity: 0;
  transform: translateY(18px);
  transition: opacity 0.5s ease, transform 0.5s ease;

  &.is-visible {
    opacity: 1;
    transform: none;
  }
`;

const ReviewStars = styled(Stars)`
  margin-bottom: 14px;
`;

const Quote = styled.p`
  font-family: ${token.sans};
  font-size: 1rem;
  line-height: 1.6;
  color: ${token.ink};
  margin-bottom: 18px;
`;

const Cite = styled.footer`
  font-family: ${token.sans};
  font-size: 0.9rem;
  font-weight: 600;
  color: ${token.ink};

  span {
    color: ${token.inkSoft};
    font-weight: 400;
  }
`;

export function Reviews() {
  return (
    <Section id="reviews">
      <Container>
        <Head>
          <Eyebrow>Loved by pet parents</Eyebrow>
          <Title>50,000+ keepsakes carried with love</Title>
          <Trust>
            <Stars aria-label="4.9 out of 5 stars">★★★★★</Stars>
            <span>
              <strong>4.9/5</strong> average rating
            </span>
          </Trust>
        </Head>
        <Grid>
          {REVIEWS.map((r) => (
            <Review key={r.name} data-reveal>
              <ReviewStars aria-label="5 out of 5 stars">★★★★★</ReviewStars>
              <Quote>&ldquo;{r.quote}&rdquo;</Quote>
              <Cite>
                — {r.name}, <span>{r.role}</span>
              </Cite>
            </Review>
          ))}
        </Grid>
      </Container>
    </Section>
  );
}
