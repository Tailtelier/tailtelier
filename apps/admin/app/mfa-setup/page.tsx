import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { AdminTopBar } from "@/components/AdminTopBar";
import { SecuritySettings } from "@/components/SecuritySettings";
import { env, isGoogleOAuthConfigured } from "@/lib/env";
import { safeReturnTo } from "@/lib/return-to";
import { getAdminSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function MfaSetupPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  const { from } = await searchParams;
  const returnTo = safeReturnTo(from ?? null);
  const auth = await getAdminSession(await headers());

  if (auth.status === "unconfigured") {
    notFound();
  }

  if (auth.status === "unauthenticated") {
    redirect("/login?from=/mfa-setup");
  }

  if (auth.status === "forbidden") {
    redirect("/login?error=forbidden");
  }

  if (auth.status === "authenticated") {
    redirect(returnTo);
  }

  return (
    <>
      <AdminTopBar userEmail={auth.user.email} mfaPending />
      <SecuritySettings
        user={auth.user}
        currentSessionId={auth.session.id}
        mfaRequired
        hasPasskeyInitial={auth.hasPasskey}
        hasGoogleAccount={auth.hasGoogleAccount}
        googleEnabled={isGoogleOAuthConfigured(env)}
        hasCredentialAccount={auth.hasCredentialAccount}
        returnTo={returnTo}
      />
    </>
  );
}
