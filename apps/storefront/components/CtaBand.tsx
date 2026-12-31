"use client";

import styled from "@emotion/styled";
import { useTranslations } from "next-intl";

import { Newsletter } from "./Newsletter";
import { salon } from "./salonTokens";

const mobile = "@media (max-width: 640px)";

const Section = styled.section`
  padding: 56px 0 92px;
  background: ${salon.bg};

  ${mobile} {
    padding: 40px 0 64px;
  }
`;

const Container = styled.div`
  width: 100%;
  max-width: ${salon.maxw};
  margin: 0 auto;
  padding: 0 28px;

  ${mobile} {
    padding: 0 18px;
  }
`;

const Inner = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 36px;
  align-items: center;
  padding: 44px 48px;
  background: linear-gradient(135deg, ${salon.espressoCard} 0%, ${salon.espressoCardEnd} 100%);
  border: 1px solid rgba(212, 183, 134, 0.24);
  border-radius: ${salon.radiusLg};
  box-shadow: ${salon.shadow};

  @media (max-width: 860px) {
    grid-template-columns: 1fr;
    padding: 34px 24px;
  }
`;

const Title = styled.h2`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: clamp(1.85rem, 3vw, 2.45rem);
  color: ${salon.espressoInk};
  margin-bottom: 10px;

  em {
    font-style: italic;
    color: ${salon.espressoGold};

    &:lang(zh-TW) {
      font-style: normal;
    }
  }
`;

const Lead = styled.p`
  font-family: ${salon.sans};
  color: ${salon.espressoSoft};
  font-size: 0.94rem;
  line-height: 1.6;
  max-width: 460px;
`;

const FormCol = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const Fineprint = styled.p`
  font-family: ${salon.sans};
  font-size: 0.8rem;
  color: ${salon.espressoMuted};
`;

export function CtaBand() {
  const t = useTranslations("ctaBand");
  return (
    <Section>
      <Container>
        <Inner>
          <div>
            <Title>
              {t.rich("titleRich", {
                em: (chunks) => <em>{chunks}</em>,
              })}
            </Title>
            <Lead>{t("lead")}</Lead>
          </div>
          <FormCol>
            <Newsletter />
            <Fineprint>{t("finePrint")}</Fineprint>
          </FormCol>
        </Inner>
      </Container>
    </Section>
  );
}
