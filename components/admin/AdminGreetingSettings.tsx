"use client";

import { useEffect, useState } from "react";
import styled from "@emotion/styled";
import { TRPCClientError } from "@trpc/client";
import { AdminTopBar } from "@/components/admin/AdminTopBar";
import {
  Button,
  Card,
  Container,
  ErrorText,
  PageTitle,
  Subtle,
  mobile,
  token,
} from "@/components/admin/ui";
import { ChatAuthor, ChatBubble } from "@/components/ui/Chat";
import { MessageText } from "@/components/MessageText";
import { trpc } from "@/lib/trpc/client";
import type { Locale } from "@/i18n/routing";

type Greeting = { locale: Locale; text: string; defaultText: string };
type Limits = { maxLength: number; maxLines: number };

const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  es: "Spanish",
  "zh-TW": "Traditional Chinese",
};

const Stack = styled.div`
  display: grid;
  gap: 24px;
  margin-top: 28px;
`;

const Editor = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: 24px;
  align-items: start;

  ${mobile} {
    grid-template-columns: 1fr;
  }
`;

const SectionTitle = styled.h2`
  font-family: ${token.serif};
  font-size: 1.2rem;
  margin: 0 0 12px;
`;

const TextArea = styled.textarea`
  width: 100%;
  min-height: 260px;
  resize: vertical;
  font-family: ${token.sans};
  font-size: 0.92rem;
  line-height: 1.5;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid ${token.line};
  background: ${token.bg};
  color: ${token.ink};

  &:focus {
    outline: none;
    border-color: ${token.gold};
  }
`;

const Meta = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 10px;
  font-size: 0.82rem;
  color: ${token.inkSoft};

  [data-over="true"] {
    color: ${token.danger};
    font-weight: 600;
  }
`;

const Actions = styled.div`
  display: flex;
  gap: 8px;
`;

const PreviewLabel = styled.p`
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: ${token.gold};
  margin: 0 0 8px;
`;

// A phone-sized stand-in for the customer's chat log (same width and height
// cap as on a typical phone), so the studio can check the greeting's
// formatting and length before saving: if it scrolls here, it scrolls there.
const Phone = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 300px;
  max-height: 360px;
  overflow-y: auto;
  padding: 14px;
  border-radius: 20px;
  border: 1px solid ${token.line};
  background: ${token.bgSoft};
`;

function GreetingEditor({
  greeting,
  limits,
  onSaved,
}: {
  greeting: Greeting;
  limits: Limits;
  onSaved: (text: string) => void;
}) {
  const [text, setText] = useState(greeting.text);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState<string | null>(null);

  const effective = text.trim() || greeting.defaultText;
  const length = text.replace(/\r\n?/g, "\n").trim().length;
  const lines = text.trim() ? text.trim().split(/\r\n?|\n/).length : 0;
  const tooLong = length > limits.maxLength;
  const tooManyLines = lines > limits.maxLines;
  const dirty = text !== greeting.text;

  async function save(next: string) {
    setSaving(true);
    setError(null);
    setSavedNote(null);
    try {
      const result = await trpc.admin.setGreeting.mutate({
        locale: greeting.locale,
        text: next,
      });
      setText(result.text);
      onSaved(result.text);
      setSavedNote(result.text ? "Saved." : "Reset to the default.");
    } catch (err) {
      setError(
        err instanceof TRPCClientError
          ? (err.data?.zodError?.fieldErrors?.text?.[0] ?? err.message)
          : "Could not save the greeting."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <SectionTitle>
        {LOCALE_LABELS[greeting.locale]}{" "}
        <Subtle as="span">({greeting.locale})</Subtle>
      </SectionTitle>
      <Editor>
        <div>
          <TextArea
            aria-label={`Greeting (${greeting.locale})`}
            value={text}
            placeholder={greeting.defaultText}
            onChange={(e) => {
              setText(e.target.value);
              setSavedNote(null);
            }}
          />
          <Meta>
            <span>
              <span data-over={tooLong}>
                {length}/{limits.maxLength} characters
              </span>
              {" · "}
              <span data-over={tooManyLines}>
                {lines}/{limits.maxLines} lines
              </span>
              {!text.trim() && " · using the built-in default"}
            </span>
            <Actions>
              {greeting.text && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={saving}
                  onClick={() => void save("")}
                >
                  Reset to default
                </Button>
              )}
              <Button
                type="button"
                disabled={saving || !dirty || tooLong || tooManyLines}
                onClick={() => void save(text)}
              >
                {saving ? "Saving…" : "Save"}
              </Button>
            </Actions>
          </Meta>
          {savedNote && <Subtle style={{ marginTop: 8 }}>{savedNote}</Subtle>}
          {error && <ErrorText>{error}</ErrorText>}
        </div>
        <div>
          <PreviewLabel>Customer preview</PreviewLabel>
          <Phone>
            <ChatBubble sender="studio" style={{ maxWidth: "92%" }}>
              <ChatAuthor>Tailtelier studio</ChatAuthor>
              <MessageText body={effective} />
            </ChatBubble>
          </Phone>
        </div>
      </Editor>
    </Card>
  );
}

export function AdminGreetingSettings() {
  const [greetings, setGreetings] = useState<Greeting[] | null>(null);
  const [limits, setLimits] = useState<Limits | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    trpc.admin.getGreetings
      .query()
      .then((data) => {
        if (!active) return;
        setGreetings(data.greetings);
        setLimits({ maxLength: data.maxLength, maxLines: data.maxLines });
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof TRPCClientError
            ? err.message
            : "Could not load the settings."
        );
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <AdminTopBar />
      <Container>
        <PageTitle>Chat greeting</PageTitle>
        <Subtle>
          The first message customers see when they open their order
          conversation. It&apos;s posted once per order, so changes apply to
          conversations opened from now on. Leave a language blank to use the
          built-in default.
        </Subtle>
        {error && <ErrorText>{error}</ErrorText>}
        {!greetings && !error && <Subtle style={{ marginTop: 28 }}>Loading…</Subtle>}
        {greetings && limits && (
          <Stack>
            {greetings.map((g) => (
              <GreetingEditor
                key={g.locale}
                greeting={g}
                limits={limits}
                onSaved={(text) =>
                  setGreetings((prev) =>
                    prev?.map((p) => (p.locale === g.locale ? { ...p, text } : p)) ??
                    prev
                  )
                }
              />
            ))}
          </Stack>
        )}
      </Container>
    </>
  );
}
