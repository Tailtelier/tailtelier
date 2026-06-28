"use client";

import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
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

const REVIEW_KEYS = ["luna", "cooper", "mochi"] as const;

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
  ${revealStyles}
  background: ${token.card};
  border: 1px solid ${token.line};
  border-radius: ${token.radius};
  padding: 28px;
  box-shadow: ${token.shadowSm};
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
  const t = useTranslations("Reviews");
  return (
    <Section id="reviews">
      <Container>
        <Head>
          <Eyebrow>{t("eyebrow")}</Eyebrow>
          <Title>{t("title")}</Title>
          <Trust>
            <Stars aria-label={t("starsAriaLabel")}>★★★★★</Stars>
            <span>
              <strong>{t("ratingPrefix")}</strong> {t("ratingSuffix")}
            </span>
          </Trust>
        </Head>
        <Grid>
          {REVIEW_KEYS.map((key) => (
            <Review key={key} data-reveal>
              <ReviewStars aria-label={t("reviewStarsAriaLabel")}>
                ★★★★★
              </ReviewStars>
              <Quote>&ldquo;{t(`items.${key}.quote`)}&rdquo;</Quote>
              <Cite>
                — {t(`items.${key}.name`)},{" "}
                <span>{t(`items.${key}.role`)}</span>
              </Cite>
            </Review>
          ))}
        </Grid>
      </Container>
    </Section>
  );
}
