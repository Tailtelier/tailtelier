"use client";

import styled from "@emotion/styled";
import { useTranslations } from "next-intl";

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
  maxw: "1140px",
  serif: "var(--font-fraunces), Georgia, serif",
  sans: "var(--font-inter), system-ui, sans-serif",
};

const mobile = "@media (max-width: 900px)";

const Section = styled.section`
  padding: 96px 0 88px;
  /* Temporary hero photo from silvercut.com, scrimmed for text legibility */
  background-image: linear-gradient(
      90deg,
      #f7f3ec 4%,
      rgba(247, 243, 236, 0.82) 36%,
      rgba(247, 243, 236, 0.32) 60%,
      rgba(247, 243, 236, 0) 80%
    ),
    url("/silvercut/hero-bg.jpg");
  background-size: cover;
  background-position: center right;
  background-repeat: no-repeat;
  border-bottom: 1px solid ${token.line};

  ${mobile} {
    /* Mobile hero: portrait photo as a full-bleed background with the copy
       overlaid at the bottom. A warm-dark scrim lets light, on-theme text
       stand out clearly against the photo. */
    padding: 0;
    background-image: linear-gradient(
        to top,
        rgba(28, 23, 18, 0.88) 6%,
        rgba(28, 23, 18, 0.62) 30%,
        rgba(28, 23, 18, 0.22) 52%,
        rgba(28, 23, 18, 0) 70%
      ),
      url("/silvercut/hero-bg-mobile.jpg");
    background-position: center top;
    border-bottom: 0;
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
  grid-template-columns: 1fr;
  align-items: center;
  min-height: 480px;

  ${mobile} {
    min-height: 86vh;
    align-content: end;
    padding-bottom: 36px;
  }
`;

const Copy = styled.div`
  max-width: 540px;

  ${mobile} {
    max-width: none;
  }
`;

const Title = styled.h1`
  font-family: ${token.serif};
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.01em;
  font-size: clamp(2.5rem, 5.2vw, 4rem);
  margin-bottom: 22px;
  color: ${token.ink};

  ${mobile} {
    color: ${token.bgSoft};
  }
`;

const Lead = styled.p`
  font-family: ${token.sans};
  font-size: 1.18rem;
  line-height: 1.6;
  color: ${token.inkSoft};
  max-width: 480px;
  margin-bottom: 32px;

  ${mobile} {
    color: rgba(255, 253, 249, 0.92);
  }
`;

const Actions = styled.div`
  display: flex;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 30px;
`;

const ButtonBase = styled.a`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: ${token.sans};
  font-weight: 600;
  font-size: 1rem;
  padding: 16px 32px;
  border-radius: 999px;
  cursor: pointer;
  border: 1px solid transparent;
  white-space: nowrap;
  transition: transform 0.15s ease, background 0.2s ease, box-shadow 0.2s ease,
    border-color 0.2s ease;

  &:hover {
    transform: translateY(-2px);
  }

  &:active {
    transform: translateY(0);
  }

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: background 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;

    &:hover,
    &:active {
      transform: none;
    }
  }
`;

const PrimaryButton = styled(ButtonBase)`
  background: ${token.ink};
  color: ${token.bgSoft};

  &:hover {
    background: #1d1914;
    box-shadow: ${token.shadowSm};
  }

  ${mobile} {
    background: ${token.bgSoft};
    color: ${token.ink};

    &:hover {
      background: #ffffff;
    }
  }
`;

const GhostButton = styled(ButtonBase)`
  background: rgba(255, 253, 249, 0.76);
  backdrop-filter: blur(4px);
  color: ${token.ink};
  border-color: rgba(43, 38, 32, 0.24);

  &:hover {
    background: rgba(255, 253, 249, 0.94);
    border-color: ${token.ink};
  }

  ${mobile} {
    background: rgba(28, 23, 18, 0.36);
    color: ${token.bgSoft};
    border-color: rgba(255, 253, 249, 0.62);

    &:hover {
      background: rgba(28, 23, 18, 0.52);
      border-color: ${token.bgSoft};
    }
  }
`;

const Trust = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  font-family: ${token.sans};
  font-size: 0.92rem;
  font-variant-numeric: tabular-nums;
  color: ${token.inkSoft};

  strong {
    color: ${token.ink};
  }

  ${mobile} {
    color: rgba(255, 253, 249, 0.9);

    strong {
      color: #fff;
    }
  }
`;

const Stars = styled.div`
  color: ${token.gold};
  letter-spacing: 2px;
`;

const Badges = styled.ul`
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 20px;

  li {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: ${token.card};
    border: 1px solid ${token.line};
    border-radius: 999px;
    padding: 8px 16px;
    font-family: ${token.sans};
    font-size: 0.85rem;
    font-weight: 500;
    color: ${token.ink};
    box-shadow: ${token.shadowSm};
  }
`;

const Dot = styled.span`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #5fae7a;
`;

const BadgeHeart = styled.span`
  display: inline-flex;
  align-items: center;
  color: ${token.goldDeep};
`;

export function Hero() {
  const t = useTranslations("hero");
  return (
    <Section>
      <Container>
        <Grid>
          <Copy>
            <Title>
              {t("titleLine1")}
              <br />
              {t("titleLine2")}
            </Title>
            <Lead>{t("lead")}</Lead>
            <Actions>
              <PrimaryButton href="#shop">{t("ctaPrimary")}</PrimaryButton>
              <GhostButton href="#process">{t("ctaSecondary")}</GhostButton>
            </Actions>
            <Trust>
              <Stars aria-label={t("starsAriaLabel")}>★★★★★</Stars>
              <span>
                <strong>{t("ratingPrefix")}</strong> {t("ratingSuffix")}
              </span>
            </Trust>
            <Badges>
              <li>
                <Dot /> {t("badgeHandmade")}
              </li>
              <li>
                <BadgeHeart aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 20.5s-7-4.6-9.2-8.4C1.2 9.4 2.7 5.5 6.4 5.1c2-.2 3.8.8 5.6 2.8 1.8-2 3.6-3 5.6-2.8 3.7.4 5.2 4.3 3.6 7-2.2 3.8-9.2 8.4-9.2 8.4Z"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </BadgeHeart>{" "}
                {t("badgeLoved")}
              </li>
            </Badges>
          </Copy>
        </Grid>
      </Container>
    </Section>
  );
}
