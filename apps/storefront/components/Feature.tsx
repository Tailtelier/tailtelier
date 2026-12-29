"use client";

import { useState } from "react";
import Image from "next/image";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { revealStyles } from "@/components/Reveal";
import { ArrowRightIcon } from "@/components/ui/Icons";
import { salon } from "./salonTokens";

const tablet = "@media (max-width: 960px)";
const mobile = "@media (max-width: 640px)";

const Section = styled.section`
  padding: 96px 0;
  background: ${salon.bgElevated};
  border-top: 1px solid ${salon.line};
  border-bottom: 1px solid ${salon.line};

  ${mobile} {
    padding: 64px 0;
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

const TopGrid = styled.div`
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  gap: 56px;
  align-items: start;

  ${tablet} {
    grid-template-columns: 1fr;
    gap: 36px;
  }
`;

const CopyCol = styled.div`
  ${revealStyles}
`;

const Title = styled.h2`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: clamp(2rem, 3.6vw, 2.9rem);
  line-height: 1.08;
  color: ${salon.ink};
  margin-bottom: 18px;
`;

const Lead = styled.p`
  font-family: ${salon.sans};
  color: ${salon.inkSoft};
  font-size: 1rem;
  line-height: 1.68;
  max-width: 540px;
  margin-bottom: 28px;
`;

const ModeCards = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  margin-bottom: 28px;

  ${mobile} {
    grid-template-columns: 1fr;
  }
`;

const ModeCard = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  text-align: left;
  padding: 18px;
  border-radius: ${salon.radius};
  border: 1px solid ${(p) => (p.$active ? salon.accent : salon.line)};
  background: ${(p) => (p.$active ? "rgba(206, 158, 86, 0.12)" : salon.bgSoft)};
  cursor: pointer;
  transition: border-color 0.18s ease, background 0.18s ease;

  &:hover {
    border-color: ${(p) => (p.$active ? salon.accent : salon.lineStrong)};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }
`;

const ModeHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;

  strong {
    font-family: ${salon.serif};
    font-weight: 400;
    font-size: 1.15rem;
    color: ${salon.ink};
  }
`;

const ModeDot = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${(p) => (p.$active ? salon.accent : "transparent")};
  border: 1px solid ${(p) => (p.$active ? salon.accent : salon.lineStrong)};
  flex-shrink: 0;
`;

const ModeDesc = styled.p`
  font-family: ${salon.sans};
  font-size: 0.86rem;
  line-height: 1.55;
  color: ${salon.inkSoft};
`;

const ThreadPanel = styled.div`
  background: #efe4d3;
  color: #211510;
  border: 1px solid rgba(74, 48, 30, 0.24);
  border-radius: ${salon.radius};
  box-shadow: ${salon.shadowSm};
  overflow: hidden;
`;

const ThreadHeader = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding: 12px 18px;
  border-bottom: 1px solid rgba(33, 21, 16, 0.14);
  background: #e4d5be;
  font-family: ${salon.sans};
  font-size: 0.78rem;
  font-weight: 500;
  color: #543e2d;
`;

const DemoBadge = styled.span`
  padding: 3px 9px;
  border-radius: 4px;
  border: 1px solid rgba(168, 66, 49, 0.3);
  background: rgba(168, 66, 49, 0.09);
  color: #8c3425;
  font-family: ${salon.sans};
  font-size: 0.72rem;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
`;

const ThreadBody = styled.div`
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
`;

const CorrespondenceRow = styled("div", {
  shouldForwardProp: (prop) => prop !== "$studio",
})<{ $studio?: boolean }>`
  padding: 12px 0;
  border-top: 1px solid rgba(33, 21, 16, 0.13);
  font-family: ${salon.sans};
  font-size: 0.88rem;
  line-height: 1.58;
  color: #211510;
  ${(p) =>
    p.$studio
      ? `
    border-left: 2px solid #b5833e;
    padding-left: 13px;
  `
      : ""}

  &:first-of-type {
    border-top: 0;
    padding-top: 0;
  }
`;

const ThreadStatus = styled.div`
  display: flex;
  align-items: center;
  gap: 9px;
  margin-top: 2px;
  padding-top: 12px;
  border-top: 1px solid rgba(33, 21, 16, 0.16);
  font-family: ${salon.sans};
  font-size: 0.8rem;
  font-weight: 600;
  color: #9b3828;
`;

const StatusDot = styled.span`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${salon.seal};
  box-shadow: 0 0 0 2.5px rgba(184, 80, 61, 0.22);
  flex-shrink: 0;
`;

const MediaCol = styled.div`
  ${revealStyles}
  display: grid;
  gap: 16px;
`;

const PhotoCard = styled.figure`
  background: ${salon.bg};
  border: 1px solid ${salon.line};
  border-radius: ${salon.radius};
  overflow: hidden;
  transition: border-color 0.22s ease;

  &:hover {
    border-color: rgba(206, 158, 86, 0.36);
  }
`;

const PhotoBox = styled.div`
  position: relative;
  aspect-ratio: 4 / 3;
  width: 100%;
  background: ${salon.bgDeep};

  img {
    object-fit: cover;
  }
`;

const PhotoCaption = styled.figcaption`
  padding: 13px 16px;
  border-top: 1px solid ${salon.line};
  font-family: ${salon.sans};
  font-size: 0.82rem;
  line-height: 1.48;
  color: ${salon.inkSoft};
`;

const ActionLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 24px;
  padding: 12px 24px;
  border-radius: 7px;
  background: ${salon.accent};
  color: ${salon.accentInk};
  font-family: ${salon.sans};
  font-size: 0.9rem;
  font-weight: 600;
  transition: background 0.18s ease, transform 0.18s ease, box-shadow 0.2s ease;

  &:hover {
    background: ${salon.accentHover};
    transform: translateY(-1px);
    box-shadow: ${salon.shadowSm};
  }

  &:active {
    transform: translateY(0);
  }

  &:focus-visible {
    outline: 2px solid ${salon.ink};
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    &:hover {
      transform: none;
    }
  }
`;

export function Feature() {
  const t = useTranslations("proofing");
  const [selectedMode, setSelectedMode] = useState<"preview" | "skip">("preview");

  return (
    <Section id="proofing">
      <Container>
        <TopGrid>
          <CopyCol data-reveal>
            <Title>{t("title")}</Title>
            <Lead>{t("lead")}</Lead>

            <ModeCards role="group" aria-label={t("eyebrow")}>
              <ModeCard
                type="button"
                $active={selectedMode === "preview"}
                aria-pressed={selectedMode === "preview"}
                onClick={() => setSelectedMode("preview")}
              >
                <ModeHead>
                  <strong>{t("modePreviewTitle")}</strong>
                  <ModeDot $active={selectedMode === "preview"} aria-hidden="true" />
                </ModeHead>
                <ModeDesc>{t("modePreviewDesc")}</ModeDesc>
              </ModeCard>

              <ModeCard
                type="button"
                $active={selectedMode === "skip"}
                aria-pressed={selectedMode === "skip"}
                onClick={() => setSelectedMode("skip")}
              >
                <ModeHead>
                  <strong>{t("modeSkipTitle")}</strong>
                  <ModeDot $active={selectedMode === "skip"} aria-hidden="true" />
                </ModeHead>
                <ModeDesc>{t("modeSkipDesc")}</ModeDesc>
              </ModeCard>
            </ModeCards>

            <ThreadPanel>
              <ThreadHeader>
                <span>{t("sampleOrderRef")}</span>
                <DemoBadge>{t("demoLabel")}</DemoBadge>
              </ThreadHeader>
              <ThreadBody>
                {selectedMode === "preview" ? (
                  <>
                    <CorrespondenceRow>{t("sampleCustomerMsg")}</CorrespondenceRow>
                    <CorrespondenceRow $studio>
                      {t("sampleStudioMsg")}
                    </CorrespondenceRow>
                    <ThreadStatus>
                      <StatusDot aria-hidden="true" />
                      <span>{t("sampleApproved")}</span>
                    </ThreadStatus>
                  </>
                ) : (
                  <CorrespondenceRow $studio>{t("modeSkipDesc")}</CorrespondenceRow>
                )}
              </ThreadBody>
            </ThreadPanel>

            <ActionLink href="/shop">
              <span>{t("cta")}</span>
              <ArrowRightIcon size={14} />
            </ActionLink>
          </CopyCol>

          <MediaCol data-reveal>
            <PhotoCard>
              <PhotoBox>
                <Image
                  src="/bracelets/retriever-charm-wrist-gold.jpg"
                  alt={t("photoCompareCaption")}
                  fill
                  sizes="(max-width: 960px) 100vw, 45vw"
                />
              </PhotoBox>
              <PhotoCaption>{t("photoCompareCaption")}</PhotoCaption>
            </PhotoCard>

            <PhotoCard>
              <PhotoBox>
                <Image
                  src="/keychains/engraving-detail-macro.jpg"
                  alt={t("macroCaption")}
                  fill
                  sizes="(max-width: 960px) 100vw, 45vw"
                />
              </PhotoBox>
              <PhotoCaption>{t("macroCaption")}</PhotoCaption>
            </PhotoCard>
          </MediaCol>
        </TopGrid>
      </Container>
    </Section>
  );
}
