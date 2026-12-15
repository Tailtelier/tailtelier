"use client";

import Link from "next/link";
import { logoutAction } from "@/app/admin/actions";
import { Bar, Brand, Button, token } from "./ui";

const navLinkStyle = {
  color: token.inkSoft,
  fontSize: "0.9rem",
  fontWeight: 600,
  textDecoration: "none",
} as const;

// Top bar for authenticated admin pages: brand, a link back to the order list,
// and a logout button. Logout is a native form POST (no client JS needed for
// the action itself) so it works even if hydration hasn't finished.
export function AdminTopBar() {
  return (
    <Bar>
      <Brand>
        Tailtelier <small>Studio admin</small>
      </Brand>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Link href="/admin/orders" style={navLinkStyle}>
          Orders
        </Link>
        <Link href="/admin/settings" style={navLinkStyle}>
          Settings
        </Link>
        <form action={logoutAction}>
          <Button type="submit" variant="ghost">
            Log out
          </Button>
        </form>
      </div>
    </Bar>
  );
}
