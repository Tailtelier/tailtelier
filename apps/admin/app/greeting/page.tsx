import { AdminChatGreeting } from "@/components/AdminChatGreeting";
import { AdminTopBar } from "@/components/AdminTopBar";
import { Container } from "@/components/ui";
import { requireAdminPageSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminGreetingPage() {
  const { user } = await requireAdminPageSession("/greeting");
  return (
    <>
      <AdminTopBar userEmail={user.email} />
      <Container>
        <AdminChatGreeting />
      </Container>
    </>
  );
}
