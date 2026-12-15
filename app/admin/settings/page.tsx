import { AdminGreetingSettings } from "@/components/admin/AdminGreetingSettings";

export const dynamic = "force-dynamic";

// Studio settings: currently the automatic first message customers see in
// their order conversation, editable per locale without a code change.
export default function AdminSettingsPage() {
  return <AdminGreetingSettings />;
}
