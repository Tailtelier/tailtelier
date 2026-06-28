import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// Locale-aware replacements for `next/link` and `next/navigation`. Storefront
// components use these so internal links/navigations carry the active locale
// prefix automatically. Do NOT use these in `app/admin/*` or `app/api/*`.
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
