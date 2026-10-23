"use client";

import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { FAQS } from "@/lib/faq";
import { home } from "@/lib/home-theme";
import { HomeTitle, HomeWrap } from "@/components/ui/Home";

const tablet = "@media (max-width: 900px)";

const Section = styled.section`
  background: ${home.bg};
  padding: clamp(80px, 10vw, 128px) 0;
  scroll-margin-top: 72px;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
  gap: 40px clamp(40px, 6vw, 96px);
  align-items: start;

  ${tablet} {
    grid-template-columns: 1fr;
  }
`;

const Accordion = styled.div`
  border-top: 1px solid ${home.ink};

  details {
    border-bottom: 1px solid ${home.line};
  }

  summary {
    cursor: pointer;
    list-style: none;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 24px;
    padding: 22px 0;
    font-family: ${home.sans};
    font-weight: 600;
    font-size: clamp(1.05rem, 1.3vw, 1.15rem);
    line-height: 1.35;
    color: ${home.ink};
    transition: color 0.2s ease;
  }

  summary:hover {
    color: ${home.clay};
  }

  summary:focus-visible {
    outline: 2px solid ${home.ink};
    outline-offset: 4px;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  /* A plus that turns to a cross when open. */
  summary::after {
    content: "";
    flex-shrink: 0;
    width: 15px;
    height: 15px;
    background: linear-gradient(currentColor, currentColor) center / 15px 1.4px
        no-repeat,
      linear-gradient(currentColor, currentColor) center / 1.4px 15px no-repeat;
    transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1);
  }

  details[open] summary::after {
    transform: rotate(45deg);
  }

  p {
    padding: 0 0 24px;
    font-family: ${home.sans};
    font-size: 1.02rem;
    line-height: 1.65;
    color: ${home.inkSoft};
    max-width: 36em;
  }
`;

export function Faq() {
  const t = useTranslations("faq");
  return (
    <Section id="faq">
      <HomeWrap>
        <Grid>
          <HomeTitle>{t("title")}</HomeTitle>
          <Accordion>
            {FAQS.map((item) => (
              <details key={item.key}>
                <summary>{t(`items.${item.key}.q`)}</summary>
                <p>{t(`items.${item.key}.a`)}</p>
              </details>
            ))}
          </Accordion>
        </Grid>
      </HomeWrap>
    </Section>
  );
}
