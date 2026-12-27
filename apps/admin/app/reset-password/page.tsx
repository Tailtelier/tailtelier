import { ResetPasswordForm } from "@/components/ResetPasswordForm";
import {
  env,
  isAdminAuthConfigured,
  isAdminEmailConfigured,
} from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await searchParams;

  return (
    <ResetPasswordForm
      token={token ?? null}
      initialError={error ?? null}
      authConfigured={isAdminAuthConfigured(env)}
      emailResetEnabled={isAdminEmailConfigured(env)}
    />
  );
}
