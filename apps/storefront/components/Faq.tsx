"use client";

import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { FAQS } from "@/lib/faq";
import { PlusIcon } from "@/components/ui/Icons";
import { salon } from "./salonTokens";

const mobile = "@media (max-width: 900px)";
const small = "@media (max-width: 640px)";

const Section = styled.section`
  padding: 96px 0;
  background: ${salon.bg};

  ${small} {
    padding: 64px 0;
  }
`;

const Container = styled.div`
  width: 100%;
  max-width: ${salon.maxw};
  margin: 0 auto;
  padding: 0 28px;
  display: grid;
  grid-template-columns: 0.78fr 1.22fr;
  gap: 56px;
  align-items: start;

  ${mobile} {
    grid-template-columns: 1fr;
    gap: 32px;
  }

  ${small} {
    padding: 0 18px;
  }
`;

const Head = styled.div`
  text-align: left;

  @media (min-width: 901px) {
    position: sticky;
    top: 88px;
  }
`;

const Title = styled.h2`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: clamp(1.9rem, 3vw, 2.55rem);
  color: ${salon.ink};

  em {
    font-style: italic;
    color: ${salon.accent};

    &:lang(zh-TW) {
      font-style: normal;
    }
  }
`;

const Accordion = styled.div`
  details {
    border-bottom: 1px solid ${salon.line};
    padding: 4px 0;
  }

  details:first-of-type {
    border-top: 1px solid ${salon.line};
  }

  summary {
    cursor: pointer;
    list-style: none;
    min-height: 52px;
    padding: 18px 0;
    gap: 16px;
    font-family: ${salon.serif};
    font-size: 1.18rem;
    font-weight: 400;
    color: ${salon.ink};
    display: flex;
    justify-content: space-between;
    align-items: center;
    transition: color 0.2s ${salon.ease};
  }

  summary:hover {
    color: ${salon.accent};
  }

  summary:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
    border-radius: 4px;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  summary [data-faq-icon] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: ${salon.accent};
    transition: transform 0.28s ${salon.ease};
  }

  details[open] summary [data-faq-icon] {
    transform: rotate(45deg);
  }

  @media (prefers-reduced-motion: reduce) {
    summary [data-faq-icon] {
      transition: none;
    }
  }

  p {
    padding: 0 0 22px;
    color: ${salon.inkSoft};
    font-size: 0.94rem;
    line-height: 1.65;
    max-width: 600px;
  }
`;

export function Faq() {
  const t = useTranslations("faq");
  return (
    <Section id="faq">
      <Container>
        <Head>
          <Title>
            {t.rich("titleRich", {
              em: (chunks) => <em>{chunks}</em>,
            })}
          </Title>
        </Head>
        <Accordion>
          {FAQS.map((item) => (
            <details key={item.key}>
              <summary>
                <span>{t(`items.${item.key}.q`)}</span>
                <span data-faq-icon>
                  <PlusIcon size={15} />
                </span>
              </summary>
              <p>{t(`items.${item.key}.a`)}</p>
            </details>
          ))}
        </Accordion>
      </Container>
    </Section>
  );
}
