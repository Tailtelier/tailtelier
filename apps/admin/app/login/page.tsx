import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import {
  env,
  isAdminAuthConfigured,
  isAdminEmailConfigured,
  isGoogleOAuthConfigured,
} from "@/lib/env";
import { safeReturnTo } from "@/lib/return-to";
import { getAdminSession } from "@/lib/session";

export const dynamic = "force-dynamic";

function resolveLoginError(error?: string): string | undefined {
  if (!error) return undefined;
  if (error === "forbidden") {
    return "Your account is not authorized to access the studio admin portal.";
  }
  if (error === "oauth") {
    return "Google sign-in was rejected. Ensure your email is on the studio allowlist.";
  }
  return "Sign-in failed. Try again.";
}

function resolveLoginNotice(reset?: string): string | undefined {
  if (reset === "success") {
    return "Password updated. Sign in with your new password.";
  }
  return undefined;
}

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; from?: string; reset?: string }>;
}) {
  const { error, from, reset } = await searchParams;
  const returnTo = safeReturnTo(from ?? null);
  const authConfigured = isAdminAuthConfigured(env);

  if (authConfigured) {
    const session = await getAdminSession(await headers());
    if (session.status === "authenticated") {
      redirect(returnTo);
    }
    if (session.status === "mfa_required") {
      const qs =
        returnTo !== "/orders"
          ? `?from=${encodeURIComponent(returnTo)}`
          : "";
      redirect(`/mfa-setup${qs}`);
    }
  }

  return (
    <LoginForm
      from={returnTo}
      googleEnabled={isGoogleOAuthConfigured(env)}
      emailResetEnabled={isAdminEmailConfigured(env)}
      authConfigured={authConfigured}
      initialError={resolveLoginError(error)}
      initialNotice={resolveLoginNotice(reset)}
    />
  );
}
