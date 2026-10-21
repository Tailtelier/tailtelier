"use client";

import Image from "next/image";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";

import { paperGrain, proof } from "@/lib/proof-theme";
import {
  MountedImage,
  Pencil,
  PlateMark,
  ProofWrap,
  Sheet,
} from "@/components/ui/Proof";

const tablet = "@media (max-width: 900px)";

const TERMS = ["engraving", "shipping", "time", "promise"] as const;

const Field = styled.section`
  background-color: ${proof.paper};
  background-image: ${paperGrain};
  padding: clamp(80px, 10vw, 132px) 0;
  scroll-margin-top: 72px;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: clamp(44px, 7vw, 104px);
  align-items: center;

  ${tablet} {
    grid-template-columns: 1fr;
  }
`;

const Figure = styled.figure`
  margin: 0;
`;

const PhotoSheet = styled(Sheet)`
  padding: clamp(12px, 1.6vw, 20px);
`;

const Plate = styled(PlateMark)`
  aspect-ratio: 4 / 5;
`;

const FigCaption = styled.figcaption`
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 4px 0;
  font-size: 0.98rem;
`;

const Title = styled.h2`
  font-family: ${proof.display};
  font-optical-sizing: auto;
  font-weight: 500;
  font-size: clamp(2.1rem, 3.8vw, 3.4rem);
  line-height: 1.04;
  letter-spacing: -0.012em;
  color: ${proof.ink};
  text-wrap: balance;
  margin-bottom: 26px;

  em {
    font-weight: 400;
  }
`;

const Body = styled.div`
  display: grid;
  gap: 16px;
  margin-bottom: clamp(36px, 4.4vw, 52px);

  p {
    font-family: ${proof.text};
    font-size: 1.12rem;
    line-height: 1.65;
    color: ${proof.inkSoft};
    max-width: 33em;
  }
`;

/* The studio's terms, set like a print's colophon: label, leader, value. */
const Colophon = styled.dl`
  display: grid;
  border-top: 1px solid ${proof.ink};
  max-width: 34em;
`;

const Term = styled.div`
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding: 13px 0;
  border-bottom: 1px solid ${proof.rule};
  font-family: ${proof.text};
  font-size: 1.05rem;
  color: ${proof.ink};

  dt {
    font-style: italic;
    color: ${proof.inkSoft};
    white-space: nowrap;
  }

  &::after {
    content: "";
    order: 1;
    flex: 1;
    min-width: 24px;
    border-bottom: 1px dotted rgba(36, 25, 19, 0.35);
    transform: translateY(-4px);
  }

  dd {
    order: 2;
    text-align: right;
    font-variant-numeric: lining-nums;
  }
`;

export function Studio() {
  const t = useTranslations("home.studio");
  return (
    <Field id="studio">
      <ProofWrap>
        <Grid>
          <Figure>
            <PhotoSheet>
              <Plate>
                <MountedImage $position="50% 55%">
                  <Image
                    src="/necklaces/heart-jax-materials.jpg"
                    alt={t("imageAlt")}
                    fill
                    sizes="(max-width: 900px) 92vw, 560px"
                  />
                </MountedImage>
              </Plate>
              <FigCaption>
                <Pencil>{t("captionLeft")}</Pencil>
                <Pencil>{t("captionRight")}</Pencil>
              </FigCaption>
            </PhotoSheet>
          </Figure>

          <div>
            <Title>
              {t("titleLead")} <em>{t("titleEm")}</em>
            </Title>
            <Body>
              <p>{t("body1")}</p>
              <p>{t("body2")}</p>
            </Body>
            <Colophon>
              {TERMS.map((key) => (
                <Term key={key}>
                  <dt>{t(`terms.${key}.label`)}</dt>
                  <dd>{t(`terms.${key}.value`)}</dd>
                </Term>
              ))}
            </Colophon>
          </div>
        </Grid>
      </ProofWrap>
    </Field>
  );
}
