"use client";

import styled from "@emotion/styled";
import { salon } from "@/components/salonTokens";

export const DetailGrid = styled.div`
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  gap: 56px;
  align-items: start;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
    gap: 36px;
  }
`;

export const DetailInfo = styled.div`
  min-width: 0;

  h1 {
    font-family: ${salon.serif};
    font-weight: 400;
    font-size: clamp(2.1rem, 3.8vw, 3.1rem);
    color: ${salon.ink};
    margin: 0 0 10px;
  }
`;

export const DetailTagline = styled.p`
  font-size: 1.05rem;
  color: ${salon.inkSoft};
  margin-bottom: 18px;
`;

export const DetailPrice = styled.p`
  font-family: ${salon.mono};
  font-size: 0.95rem;
  color: ${salon.inkSoft};
  font-variant-numeric: tabular-nums;
  margin-bottom: 24px;
  padding-bottom: 20px;
  border-bottom: 1px solid ${salon.line};

  strong {
    font-family: ${salon.serif};
    font-weight: 400;
    font-size: 1.7rem;
    color: ${salon.accent};
    margin-left: 6px;
  }
`;

export const DetailCopy = styled.p`
  color: ${salon.inkSoft};
  font-size: 0.96rem;
  line-height: 1.68;
  margin-bottom: 16px;
`;

export const DetailHighlights = styled.ul`
  list-style: none;
  margin-top: 28px;
  padding-top: 24px;
  border-top: 1px solid ${salon.line};
  display: grid;
  gap: 12px;

  li {
    position: relative;
    padding-left: 22px;
    font-size: 0.9rem;
    color: ${salon.inkSoft};
  }

  li::before {
    content: "";
    position: absolute;
    left: 0;
    top: 9px;
    width: 8px;
    height: 1px;
    background: ${salon.accent};
  }
`;
