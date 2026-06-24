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
  bgSoft: "#fffdf9",
  ink: "#2b2620",
  inkSoft: "#6b6256",
  goldDeep: "#8a6d3f",
  maxw: "1140px",
  serif: "var(--font-fraunces), Georgia, serif",
  sans: "var(--font-inter), system-ui, sans-serif",
};

const tablet = "@media (max-width: 900px)";
const mobile = "@media (max-width: 640px)";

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

const Section = styled.section`
  padding: 92px 0;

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

const Steps = styled.ol`
  list-style: none;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 24px;

  ${tablet} {
    grid-template-columns: repeat(2, 1fr);
  }

  ${mobile} {
    grid-template-columns: 1fr;
  }
`;

const Step = styled.li`
  ${revealStyles}
  position: relative;
  padding-top: 8px;

  h3 {
    font-family: ${token.serif};
    font-weight: 600;
    line-height: 1.1;
    letter-spacing: -0.01em;
    font-size: 1.18rem;
    color: ${token.ink};
    margin-bottom: 8px;
  }

  p {
    font-family: ${token.sans};
    font-size: 0.92rem;
    line-height: 1.6;
    color: ${token.inkSoft};
  }
`;

const StepNum = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  border-radius: 50%;
  margin-bottom: 16px;
  background: ${token.ink};
  color: ${token.bgSoft};
  font-family: ${token.serif};
  font-weight: 600;
  font-size: 1.1rem;
`;

export function Process() {
  return (
    <Section id="process">
      <Container>
        <Head>
          <Eyebrow>How it works</Eyebrow>
          <Title>From photo to forever in five steps</Title>
        </Head>
        <Steps>
          {STEPS.map((step, i) => (
            <Step key={step.title} data-reveal>
              <StepNum>{i + 1}</StepNum>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </Step>
          ))}
        </Steps>
      </Container>
    </Section>
  );
}
