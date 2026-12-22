import { AdminChatGreeting } from "@/components/admin/AdminChatGreeting";
import { AdminTopBar } from "@/components/admin/AdminTopBar";
import { Container } from "@/components/admin/ui";

export default function AdminGreetingPage() {
  return (
    <>
      <AdminTopBar />
      <Container>
        <AdminChatGreeting />
      </Container>
    </>
  );
}
