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
  goldDeep: "#8a6d3f",
  shadow: "0 18px 40px -24px rgba(43, 38, 32, 0.45)",
  shadowSm: "0 8px 24px -16px rgba(43, 38, 32, 0.4)",
  maxw: "1140px",
  serif: "var(--font-fraunces), Georgia, serif",
  sans: "var(--font-inter), system-ui, sans-serif",
};

const mobile = "@media (max-width: 900px)";

const Section = styled.section`
  padding: 92px 0;
  background: ${token.bgSoft};
  border-top: 1px solid ${token.line};
  border-bottom: 1px solid ${token.line};

  ${mobile} {
    padding: 64px 0;
  }
`;

const Container = styled.div`
  width: 100%;
  max-width: ${token.maxw};
  margin: 0 auto;
  padding: 0 24px;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: 0.9fr 1.1fr;
  gap: 60px;
  align-items: center;

  ${mobile} {
    grid-template-columns: 1fr;
    gap: 40px;
  }
`;

const Art = styled.div`
  display: flex;
  justify-content: center;

  ${mobile} {
    order: -1;
  }
`;

const Circle = styled.div`
  /* Cap at 320px but never exceed the column width, so on narrow phones the
     circle (+ the container's 24px side padding) can't push the layout wider
     than the viewport and create a horizontal-overflow gutter strip. */
  width: min(320px, 100%);
  aspect-ratio: 1 / 1;
  border-radius: 50%;
  color: ${token.goldDeep};
  background: radial-gradient(circle at 32% 28%, #fffaf2, #efe6d6 70%, #e3d6bf);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: ${token.shadow}, inset 0 2px 6px rgba(255, 255, 255, 0.7);
`;

const Copy = styled.div`
  font-family: ${token.sans};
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
  color: ${token.inkSoft};
  margin-bottom: 18px;
  max-width: 480px;
`;

const PrimaryButton = styled.a`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: ${token.sans};
  font-weight: 600;
  font-size: 0.95rem;
  padding: 13px 26px;
  border-radius: 999px;
  cursor: pointer;
  border: 1px solid transparent;
  white-space: nowrap;
  margin-top: 8px;
  background: ${token.ink};
  color: ${token.bgSoft};
  transition: transform 0.15s ease, background 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-2px);
    background: #1d1914;
    box-shadow: ${token.shadowSm};
  }
`;

export function Feature() {
  return (
    <Section>
      <Container>
        <Grid>
          <Art aria-hidden="true">
            <Circle>
              <svg viewBox="0 0 120 120" width="70%" height="70%">
                <path
                  d="M60 92c13 0 22-9 22-19 0-8-6-15-13-15-4 0-6 2-9 2s-5-2-9-2c-7 0-13 7-13 15 0 10 9 19 22 19z"
                  fill="currentColor"
                />
                <circle cx="43" cy="44" r="6" fill="currentColor" />
                <circle cx="60" cy="38" r="6.5" fill="currentColor" />
                <circle cx="77" cy="44" r="6" fill="currentColor" />
              </svg>
            </Circle>
          </Art>
          <Copy data-reveal>
            <Eyebrow>Artisan craftsmanship</Eyebrow>
            <Title>We turn metal into memory.</Title>
            <Paragraph>
              Every keepsake begins with your photo and ends in a real
              artisan&apos;s hands. We trace the contours of your pet&apos;s
              face, engrave them into solid, hypoallergenic metal, and
              hand-finish each piece until the detail catches the light just
              right.
            </Paragraph>
            <Paragraph>
              No mass production. No plastic. Just one piece, made for one pet,
              meant to outlast us all.
            </Paragraph>
            <PrimaryButton href="#shop">Start your keepsake</PrimaryButton>
          </Copy>
        </Grid>
      </Container>
    </Section>
  );
}
