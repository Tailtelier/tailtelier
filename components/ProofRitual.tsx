"use client";

import Image from "next/image";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";

import { proof } from "@/lib/proof-theme";
import {
  MountedImage,
  Pencil,
  PlateMark,
  ProofWrap,
  Sheet,
} from "@/components/ui/Proof";
import {
  PencilMark,
  PhotoMark,
  PostMark,
  SheetMark,
  StampMark,
} from "./ProofMarks";

const tablet = "@media (max-width: 960px)";
const phone = "@media (max-width: 640px)";

const STEPS = [
  { key: "send", Mark: PhotoMark },
  { key: "preview", Mark: SheetMark },
  { key: "refine", Mark: PencilMark },
  { key: "approve", Mark: StampMark },
  { key: "made", Mark: PostMark },
] as const;

const Field = styled.section`
  background: radial-gradient(
      120% 80% at 20% 0%,
      ${proof.inkLift} 0%,
      ${proof.ink} 60%
    ),
    ${proof.ink};
  color: ${proof.onInk};
  padding: clamp(80px, 10vw, 132px) 0;
  scroll-margin-top: 72px;
  overflow-x: clip;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
  gap: clamp(48px, 7vw, 104px);
  align-items: start;

  ${tablet} {
    grid-template-columns: 1fr;
  }
`;

/* ---- The annotated proof ---- */

const Figure = styled.figure`
  position: relative;
  margin: 0;
  padding: 0 clamp(0px, 3vw, 40px) 0 0;

  ${tablet} {
    max-width: 520px;
    padding: 0;
  }
`;

const ProofSheet = styled(Sheet)`
  padding: 18px 18px 74px;
  transform: rotate(-1.2deg);
`;

const ProofPlate = styled(PlateMark)`
  aspect-ratio: 4 / 5;
`;

const Note = styled(Pencil)`
  position: absolute;
  font-size: clamp(1rem, 1.3vw, 1.12rem);
  line-height: 1.3;
  color: ${proof.graphite};
  max-width: 13em;
`;

// The customer's question, pencilled in the lower margin with a leader into
// the plate.
const CustomerNote = styled(Note)`
  left: 26px;
  bottom: 22px;

  svg {
    position: absolute;
    left: 40%;
    bottom: 100%;
    margin-bottom: 2px;
  }
`;

const StudioNote = styled(Note)`
  right: 24px;
  bottom: 18px;
  text-align: right;
  max-width: 11em;
  font-weight: 400;
  color: ${proof.inkSoft};
`;

// The approval stamp lands on the proof when it scrolls into view.
const Stamp = styled.span`
  position: absolute;
  top: 26px;
  right: -6px;
  display: grid;
  place-items: center;
  width: 128px;
  height: 128px;
  border-radius: 50%;
  border: 2.5px solid ${proof.stamp};
  box-shadow: inset 0 0 0 5px rgba(255, 255, 255, 0),
    inset 0 0 0 6.5px ${proof.stamp};
  color: ${proof.stamp};
  font-family: ${proof.display};
  font-weight: 600;
  font-size: 1.05rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  mix-blend-mode: multiply;
  opacity: 0.86;
  transform: rotate(-14deg);

  &[data-reveal] {
    opacity: 0;
    transform: rotate(-4deg) scale(1.5);
    /* A stamp accelerates into the paper and stops dead. */
    transition: opacity 0.12s ease-in,
      transform 0.3s cubic-bezier(0.55, 0, 0.9, 0.4);
  }

  &[data-reveal].is-visible {
    opacity: 0.86;
    transform: rotate(-14deg) scale(1);
    transition-delay: 0.35s !important;
  }

  @media (prefers-reduced-motion: reduce) {
    &[data-reveal],
    &[data-reveal].is-visible {
      opacity: 0.86;
      transform: rotate(-14deg);
      transition: none;
    }
  }

  ${phone} {
    width: 100px;
    height: 100px;
    font-size: 0.86rem;
    top: 18px;
    right: 8px;
  }
`;

const FigCaption = styled.figcaption`
  margin-top: 22px;
  font-family: ${proof.text};
  font-style: italic;
  font-size: 0.95rem;
  color: ${proof.onInkSoft};
`;

/* ---- The sequence ---- */

const Title = styled.h2`
  font-family: ${proof.display};
  font-optical-sizing: auto;
  font-weight: 500;
  font-size: clamp(2.1rem, 3.8vw, 3.4rem);
  line-height: 1.04;
  letter-spacing: -0.012em;
  color: ${proof.paperHi};
  text-wrap: balance;
  margin-bottom: 22px;

  em {
    font-weight: 400;
    color: ${proof.copperHi};
  }
`;

const Lead = styled.p`
  font-family: ${proof.text};
  font-size: 1.12rem;
  line-height: 1.65;
  color: ${proof.onInkSoft};
  max-width: 33em;
  margin-bottom: clamp(36px, 4.4vw, 52px);
`;

const Steps = styled.ol`
  list-style: none;
  border-top: 1px solid ${proof.ruleOnInk};
`;

const Step = styled.li<{ $key: string }>`
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  gap: 18px;
  padding: 20px 0 22px;
  border-bottom: 1px solid ${proof.ruleOnInk};

  > svg {
    margin-top: 3px;
    color: ${(p) => (p.$key === "approve" ? "#e98a6c" : proof.copperHi)};
  }

  h3 {
    font-family: ${proof.display};
    font-weight: 500;
    font-size: 1.32rem;
    line-height: 1.2;
    color: ${proof.paperHi};
    margin-bottom: 4px;
  }

  p {
    font-family: ${proof.text};
    font-size: 1.04rem;
    line-height: 1.6;
    color: ${proof.onInkSoft};
    max-width: 36em;
  }
`;

function Leader() {
  return (
    <svg width="60" height="70" viewBox="0 0 60 70" fill="none" aria-hidden="true">
      <path
        d="M4 68C8 46 22 22 54 6"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M45 5l9 1-4 8"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ProofRitual() {
  const t = useTranslations("home.proof");
  return (
    <Field id="proof">
      <ProofWrap>
        <Grid>
          <Figure>
            <ProofSheet>
              <ProofPlate>
                <MountedImage $position="50% 40%">
                  <Image
                    src="/keychains/heart-buddy-studio.jpg"
                    alt={t("imageAlt")}
                    fill
                    sizes="(max-width: 960px) 90vw, 520px"
                  />
                </MountedImage>
              </ProofPlate>
              <CustomerNote>
                <Leader />
                {t("noteCustomer")}
              </CustomerNote>
              <StudioNote>{t("noteStudio")}</StudioNote>
              <Stamp data-reveal aria-hidden="true">
                {t("stamp")}
              </Stamp>
            </ProofSheet>
            <FigCaption>{t("caption")}</FigCaption>
          </Figure>

          <div>
            <Title>
              {t("titleLead")} <em>{t("titleEm")}</em>
            </Title>
            <Lead>{t("lead")}</Lead>
            <Steps>
              {STEPS.map(({ key, Mark }) => (
                <Step key={key} $key={key}>
                  <Mark size={30} />
                  <div>
                    <h3>{t(`steps.${key}.title`)}</h3>
                    <p>{t(`steps.${key}.text`)}</p>
                  </div>
                </Step>
              ))}
            </Steps>
          </div>
        </Grid>
      </ProofWrap>
    </Field>
  );
}
