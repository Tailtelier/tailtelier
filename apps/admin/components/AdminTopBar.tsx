"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import styled from "@emotion/styled";
import { authClient } from "@/lib/auth-client";
import { Bar, desktopRail, mobile, token } from "./ui";

const RailTop = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;

  ${desktopRail} {
    flex-direction: column;
    align-items: stretch;
    gap: 20px;
  }
`;

const RailBrand = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex-shrink: 0;

  strong {
    font-family: ${token.sans};
    font-size: 0.96rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: ${token.forestText};
  }

  small {
    font-family: ${token.mono};
    font-size: 0.66rem;
    font-weight: 500;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: ${token.forestMuted};
  }

  ${desktopRail} {
    padding-bottom: 16px;
    border-bottom: 1px solid ${token.forestLine};
  }
`;

const NavGroup = styled.nav`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;

  ${desktopRail} {
    flex-direction: column;
    align-items: stretch;
    gap: 4px;
  }

  ${mobile} {
    gap: 4px;
  }
`;

const NavLink = styled(Link)`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 11px;
  border-radius: ${token.radiusSm};
  color: ${token.forestMuted};
  font-size: 0.88rem;
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
  transition: background 0.15s ease, color 0.15s ease;

  &:hover {
    color: ${token.forestText};
    background: rgba(243, 244, 241, 0.08);
  }

  &[aria-current="page"] {
    color: ${token.forest};
    background: ${token.sage};
    font-weight: 600;
  }

  &:focus-visible {
    outline: 2px solid ${token.sage};
    outline-offset: 2px;
  }
`;

const QueuePanel = styled("div", {
  shouldForwardProp: (prop) => prop !== "$alert",
})<{ $alert?: boolean }>`
  display: none;

  ${desktopRail} {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    border-radius: ${token.radiusSm};
    border: 1px solid
      ${({ $alert }) => ($alert ? "rgba(224, 146, 66, 0.55)" : token.forestLine)};
    background: ${({ $alert }) =>
      $alert ? "rgba(192, 108, 30, 0.14)" : "rgba(14, 28, 23, 0.55)"};
  }
`;

const QueueLabel = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-family: ${token.mono};
  font-size: 0.66rem;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: ${token.forestMuted};
`;

const QueueDot = styled("span", {
  shouldForwardProp: (prop) => prop !== "$alert",
})<{ $alert?: boolean }>`
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: ${({ $alert }) => ($alert ? "#e09242" : token.sageLine)};
  flex-shrink: 0;
`;

const QueueRow = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.8rem;
  color: ${token.forestText};

  strong {
    font-family: ${token.mono};
    font-size: 0.88rem;
    font-variant-numeric: tabular-nums;
  }

  strong[data-tone="ochre"] {
    color: #f0b16e;
  }
`;

const RailFooter = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;

  ${desktopRail} {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    padding-top: 16px;
    border-top: 1px solid ${token.forestLine};
  }
`;

const OperatorBox = styled.div`
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;

  ${mobile} {
    display: none;
  }
`;

const OperatorLabel = styled.span`
  display: none;

  ${desktopRail} {
    display: block;
    font-family: ${token.mono};
    font-size: 0.65rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: ${token.forestMuted};
  }
`;

const UserBadge = styled.span`
  font-family: ${token.mono};
  font-size: 0.76rem;
  color: ${token.forestText};
  max-width: 204px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const SignOutButton = styled.button`
  font-family: ${token.sans};
  font-size: 0.82rem;
  font-weight: 600;
  padding: 7px 12px;
  border-radius: ${token.radiusSm};
  border: 1px solid ${token.forestLine};
  background: rgba(243, 244, 241, 0.06);
  color: ${token.forestText};
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s ease, border-color 0.15s ease;

  &:hover:not(:disabled) {
    background: rgba(243, 244, 241, 0.14);
    border-color: rgba(243, 244, 241, 0.28);
  }

  &:focus-visible {
    outline: 2px solid ${token.sage};
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.5;
    cursor: default;
  }
`;

// Persistent Registrar navigation chrome: deep forest-ink 236px left rail on
// desktop, sticky forest-ink top bar on mobile/tablet. Renders `<header>`
// (`role="banner"`) with `position: sticky; top: 0; z-index: 50` at all widths.
export function AdminTopBar({
  userEmail,
  mfaPending = false,
  queueSummary,
}: {
  userEmail?: string;
  mfaPending?: boolean;
  queueSummary?: { total: number; pendingOnPage: number };
}) {
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const { data: sessionData } = authClient.useSession();
  const [signingOut, setSigningOut] = useState(false);

  const email = userEmail ?? sessionData?.user?.email;
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await authClient.signOut();
    } finally {
      router.push("/login");
      router.refresh();
      setSigningOut(false);
    }
  }

  return (
    <Bar>
      <RailTop>
        <RailBrand>
          <strong>Tailtelier</strong>
          <small>Studio Registrar</small>
        </RailBrand>

        {!mfaPending && (
          <NavGroup aria-label="Admin navigation">
            <NavLink
              href="/orders"
              aria-current={isActive("/orders") ? "page" : undefined}
            >
              Orders
            </NavLink>
            <NavLink
              href="/greeting"
              aria-current={isActive("/greeting") ? "page" : undefined}
            >
              Chat greeting
            </NavLink>
            <NavLink
              href="/audit"
              aria-current={isActive("/audit") ? "page" : undefined}
            >
              Audit
            </NavLink>
            <NavLink
              href="/security"
              aria-current={isActive("/security") ? "page" : undefined}
            >
              Security
            </NavLink>
          </NavGroup>
        )}

        {!mfaPending && queueSummary && (
          <QueuePanel
            $alert={queueSummary.pendingOnPage > 0}
            aria-label="Ledger queue summary"
          >
            <QueueLabel>
              <QueueDot $alert={queueSummary.pendingOnPage > 0} aria-hidden="true" />
              Ledger Queue
            </QueueLabel>
            <QueueRow>
              <span>Matching orders</span>
              <strong>{queueSummary.total}</strong>
            </QueueRow>
            <QueueRow>
              <span>Pending (this page)</span>
              <strong data-tone={queueSummary.pendingOnPage > 0 ? "ochre" : undefined}>
                {queueSummary.pendingOnPage}
              </strong>
            </QueueRow>
          </QueuePanel>
        )}
      </RailTop>

      <RailFooter>
        {email && (
          <OperatorBox>
            <OperatorLabel>
              {mfaPending ? "MFA Enrollment Required" : "Operator · MFA Active"}
            </OperatorLabel>
            <UserBadge title={email}>{email}</UserBadge>
          </OperatorBox>
        )}
        <SignOutButton
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
        >
          {signingOut ? "Signing out…" : "Sign out"}
        </SignOutButton>
      </RailFooter>
    </Bar>
  );
}
