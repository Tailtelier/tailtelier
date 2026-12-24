import createMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";

// Storefront locale routing. The studio admin portal lives in its own app
// (`apps/admin`) and deployment, so this middleware only handles storefront
// localization.
//
// The matcher below excludes `api`, Next internals, and dotted static files so
// those are reached without locale rewriting.
export default createMiddleware(routing);

export const config = {
  // Match all paths except API routes, Next internals, and files with an
  // extension (static assets like /icon.png, /sitemap.xml, /robots.txt).
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
