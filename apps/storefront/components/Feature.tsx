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

  @media (min-width: 961px) {
    position: sticky;
    top: 88px;
  }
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
  border: 1px solid ${(p) => (p.$active ? salon.gold : salon.line)};
  background: ${(p) => (p.$active ? "rgba(176, 141, 87, 0.08)" : salon.card)};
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
  background: ${(p) => (p.$active ? salon.gold : "transparent")};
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
  background: ${salon.bg};
  border: 1px solid ${salon.lineStrong};
  border-radius: ${salon.radius};
  overflow: hidden;
`;

const ThreadHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid ${salon.line};
  background: ${salon.card};
  font-family: ${salon.sans};
  font-size: 0.78rem;
  color: ${salon.inkSoft};
`;

const DemoBadge = styled.span`
  padding: 3px 8px;
  border-radius: 4px;
  border: 1px solid rgba(176, 141, 87, 0.36);
  background: rgba(176, 141, 87, 0.12);
  color: ${salon.accent};
  font-family: ${salon.sans};
  font-size: 0.72rem;
  font-weight: 600;
`;

const ThreadBody = styled.div`
  padding: 18px 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
`;

const Bubble = styled("div", {
  shouldForwardProp: (prop) => prop !== "$studio",
})<{ $studio?: boolean }>`
  max-width: 88%;
  align-self: ${(p) => (p.$studio ? "flex-start" : "flex-end")};
  padding: 12px 14px;
  border-radius: ${salon.radiusSm};
  border: 1px solid ${(p) => (p.$studio ? "rgba(176, 141, 87, 0.34)" : salon.lineStrong)};
  background: ${(p) => (p.$studio ? salon.card : "#efe8dc")};
  font-family: ${salon.sans};
  font-size: 0.87rem;
  line-height: 1.55;
  color: ${salon.ink};
`;

const ThreadStatus = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid ${salon.line};
  font-family: ${salon.sans};
  font-size: 0.78rem;
  font-weight: 500;
  color: ${salon.success};
`;

const StatusDot = styled.span`
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: ${salon.success};
  flex-shrink: 0;
`;

const MediaCol = styled.div`
  ${revealStyles}
  display: grid;
  gap: 16px;
`;

const PhotoCard = styled.figure`
  background: ${salon.card};
  border: 1px solid ${salon.line};
  border-radius: ${salon.radius};
  overflow: hidden;
  box-shadow: ${salon.shadowSm};
`;

const PhotoBox = styled("div", {
  shouldForwardProp: (prop) => prop !== "$aspect" && prop !== "$objectPosition",
})<{ $aspect?: string; $objectPosition?: string }>`
  position: relative;
  aspect-ratio: ${(p) => p.$aspect ?? "4 / 3"};
  width: 100%;
  background: #efe7da;

  img {
    object-fit: cover;
    object-position: ${(p) => p.$objectPosition ?? "center center"};
  }
`;

const PhotoCaption = styled.figcaption`
  padding: 12px 16px;
  border-top: 1px solid ${salon.line};
  font-family: ${salon.sans};
  font-size: 0.82rem;
  line-height: 1.45;
  color: ${salon.inkSoft};
`;

const ActionLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 22px;
  padding: 12px 24px;
  border-radius: 999px;
  background: ${salon.btnBg};
  color: ${salon.btnInk};
  font-family: ${salon.sans};
  font-size: 0.9rem;
  font-weight: 600;
  transition: transform 0.15s ease, background 0.18s ease, box-shadow 0.18s ease;

  svg {
    transition: transform 0.18s ease;
  }

  &:hover {
    background: ${salon.btnHover};
    transform: translateY(-1px);
    box-shadow: ${salon.shadowSm};
  }

  &:hover svg {
    transform: translateX(3px);
  }

  &:active {
    transform: translateY(0);
  }

  &:focus-visible {
    outline: 2px solid ${salon.ink};
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: background 0.18s ease;

    svg {
      transition: none;
    }

    &:hover,
    &:active,
    &:hover svg {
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
                    <Bubble>{t("sampleCustomerMsg")}</Bubble>
                    <Bubble $studio>{t("sampleStudioMsg")}</Bubble>
                    <ThreadStatus>
                      <StatusDot aria-hidden="true" />
                      <span>{t("sampleApproved")}</span>
                    </ThreadStatus>
                  </>
                ) : (
                  <Bubble $studio>{t("modeSkipDesc")}</Bubble>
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
              <PhotoBox $aspect="5 / 4" $objectPosition="center 4%">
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
              <PhotoBox $aspect="4 / 3" $objectPosition="center 36%">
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
