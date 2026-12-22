"use client";

import Link from "next/link";
import styled from "@emotion/styled";
import { logoutAction } from "@/app/admin/actions";
import { Bar, Brand, Button, token } from "./ui";

const NavLink = styled(Link)`
  color: ${token.inkSoft};
  font-size: 0.9rem;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
`;

// Top bar for authenticated admin pages: brand, links to the admin sections,
// and a logout button. Logout is a native form POST (no client JS needed for
// the action itself) so it works even if hydration hasn't finished.
export function AdminTopBar() {
  return (
    <Bar>
      <Brand>
        Tailtelier <small>Studio admin</small>
      </Brand>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <NavLink href="/admin/orders">Orders</NavLink>
        <NavLink href="/admin/greeting">Chat greeting</NavLink>
        <form action={logoutAction}>
          <Button type="submit" variant="ghost">
            Log out
          </Button>
        </form>
      </div>
    </Bar>
  );
}
