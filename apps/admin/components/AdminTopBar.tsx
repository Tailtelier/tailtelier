"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import styled from "@emotion/styled";
import { authClient } from "@/lib/auth-client";
import { Bar, Brand, Button, mobile, token } from "./ui";

const NavGroup = styled.nav`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;

  ${mobile} {
    gap: 10px;
  }
`;

const NavLink = styled(Link)`
  position: relative;
  color: ${token.inkSoft};
  font-size: 0.9rem;
  font-weight: 600;
  text-decoration: none;
  border-radius: 4px;
  transition: color 0.15s ease;

  &:hover,
  &[aria-current="page"] {
    color: ${token.ink};
  }

  &[aria-current="page"]::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: -6px;
    height: 1.5px;
    border-radius: 999px;
    background: ${token.gold};
  }

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 4px;
  }
`;

const UserBadge = styled.span`
  font-size: 0.84rem;
  color: ${token.inkSoft};
  background: ${token.bgSoft};
  border: 1px solid ${token.line};
  border-radius: 999px;
  padding: 5px 12px;
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  ${mobile} {
    display: none;
  }
`;

// Top bar for authenticated admin pages: brand, signed-in user email, links to
// Orders & Security (MFA/passkeys/sessions), and Sign out via Better Auth.
export function AdminTopBar({
  userEmail,
  mfaPending = false,
}: {
  userEmail?: string;
  mfaPending?: boolean;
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
      <Brand>
        Tailtelier <small>Studio admin</small>
      </Brand>
      <NavGroup aria-label="Admin navigation">
        {!mfaPending && (
          <>
            <NavLink
              href="/orders"
              aria-current={isActive("/orders") ? "page" : undefined}
            >
              Orders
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
          </>
        )}
        {email && <UserBadge title={email}>{email}</UserBadge>}
        <Button
          type="button"
          variant="ghost"
          onClick={handleSignOut}
          disabled={signingOut}
        >
          {signingOut ? "Signing out…" : "Sign out"}
        </Button>
      </NavGroup>
    </Bar>
  );
}
