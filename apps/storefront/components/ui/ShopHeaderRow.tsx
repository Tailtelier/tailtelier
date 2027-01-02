"use client";

import styled from "@emotion/styled";
import { AtelierMetalToggle } from "@/components/AtelierMetalToggle";
import { salon } from "@/components/salonTokens";

const mobile = "@media (max-width: 760px)";

export const ShopHeadRow = styled.div`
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

export const ShopHeadText = styled.div`
  max-width: 600px;

  h2 {
    font-family: ${salon.serif};
    font-weight: 400;
    font-size: clamp(2rem, 3.6vw, 2.9rem);
    color: ${salon.ink};
  }
`;

export const ShopMetalControl = styled.div`
  flex-shrink: 0;
  padding-bottom: 4px;
`;

export function ShopMetalToggleBar() {
  return (
    <ShopMetalControl>
      <AtelierMetalToggle />
    </ShopMetalControl>
  );
}
