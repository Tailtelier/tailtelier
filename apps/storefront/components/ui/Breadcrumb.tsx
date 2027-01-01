"use client";

import styled from "@emotion/styled";
import { salon } from "@/components/salonTokens";

export const Breadcrumb = styled.nav`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  font-family: ${salon.mono};
  font-size: 0.76rem;
  letter-spacing: 0.04em;
  color: ${salon.inkMuted};
  margin-bottom: 28px;

  a {
    color: ${salon.inkSoft};
    transition: color 0.15s ease;
  }

  a:hover {
    color: ${salon.accent};
  }

  span[aria-hidden="true"] {
    color: ${salon.inkMuted};
    opacity: 0.45;
  }

  span[aria-current="page"] {
    color: ${salon.ink};
    font-weight: 500;
  }
`;
