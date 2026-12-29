"use client";

import styled from "@emotion/styled";
import { useTranslations } from "next-intl";

import { Newsletter } from "./Newsletter";
import { salon } from "./salonTokens";

const mobile = "@media (max-width: 640px)";

const Section = styled.section`
  padding: 84px 0;
  background: ${salon.bgElevated};
  border-top: 1px solid ${salon.line};

  ${mobile} {
    padding: 56px 0;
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
  padding: 40px 44px;
  background: ${salon.bgSoft};
  border: 1px solid ${salon.lineStrong};
  border-radius: ${salon.radius};
  box-shadow: inset 0 1px 0 rgba(206, 158, 86, 0.22), ${salon.shadowSm};

  @media (max-width: 860px) {
    grid-template-columns: 1fr;
    padding: 32px 24px;
  }
`;

const Title = styled.h2`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: clamp(1.75rem, 3vw, 2.35rem);
  color: ${salon.ink};
  margin-bottom: 10px;
`;

const Lead = styled.p`
  font-family: ${salon.sans};
  color: ${salon.inkSoft};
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
  color: ${salon.inkMuted};
`;

export function CtaBand() {
  const t = useTranslations("ctaBand");
  return (
    <Section>
      <Container>
        <Inner>
          <div>
            <Title>{t("title")}</Title>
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
