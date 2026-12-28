import { AdminTopBar } from "@/components/AdminTopBar";
import { SecuritySettings } from "@/components/SecuritySettings";
import { AdminWorkbench } from "@/components/ui";
import { requireAdminPageSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminSecurityPage() {
  const auth = await requireAdminPageSession("/security");

  return (
    <AdminWorkbench>
      <AdminTopBar userEmail={auth.user.email} />
      <SecuritySettings
        user={auth.user}
        currentSessionId={auth.session.id}
        mfaRequired={false}
        hasPasskeyInitial={auth.hasPasskey}
        hasCredentialAccount={auth.hasCredentialAccount}
      />
    </AdminWorkbench>
  );
}
