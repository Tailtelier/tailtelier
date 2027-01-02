"use client";

import styled from "@emotion/styled";
import { MetalToggle } from "@/components/ui/MetalToggle";
import { salon } from "@/components/salonTokens";

const mobile = "@media (max-width: 720px)";

const HeaderRow = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 36px;

  ${mobile} {
    flex-direction: column;
    align-items: flex-start;
    gap: 18px;
    margin-bottom: 28px;
  }
`;

const Copy = styled.div`
  max-width: 620px;

  h2 {
    font-family: ${salon.serif};
    font-weight: 400;
    font-size: clamp(2rem, 3.6vw, 2.9rem);
    color: ${salon.ink};
  }

  p {
    color: ${salon.inkSoft};
    margin-top: 14px;
    font-size: 1rem;
    line-height: 1.65;
  }
`;

const ToggleWrap = styled.div`
  flex-shrink: 0;
  padding-bottom: 4px;
`;

export function ShopHeaderBar({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <HeaderRow>
      <Copy>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </Copy>
      <ToggleWrap>
        <MetalToggle />
      </ToggleWrap>
    </HeaderRow>
  );
}
