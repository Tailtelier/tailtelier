"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  color: ${token.inkSoft};
  font-size: 0.9rem;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;

  &:hover {
    color: ${token.ink};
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
// the admin sections, and Sign out via Better Auth.
export function AdminTopBar({
  userEmail,
  mfaPending = false,
}: {
  userEmail?: string;
  mfaPending?: boolean;
}) {
  const router = useRouter();
  const { data: sessionData } = authClient.useSession();
  const [signingOut, setSigningOut] = useState(false);

  const email = userEmail ?? sessionData?.user?.email;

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
            <NavLink href="/orders">Orders</NavLink>
            <NavLink href="/greeting">Chat greeting</NavLink>
            <NavLink href="/audit">Audit</NavLink>
            <NavLink href="/security">Security</NavLink>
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
