"use client";

import { useEffect, useState } from "react";
import styled from "@emotion/styled";
import { TRPCClientError } from "@trpc/client";
import { LOCALES, type Locale } from "@tailtelier/shared/locales";
import {
  CHAT_GREETING_MAX_LENGTH,
  DEFAULT_CHAT_GREETING,
} from "@tailtelier/shared/orders/chat-greeting";
import { trpc } from "@/lib/trpc/client";
import {
  CHAT_BUBBLE_MOBILE_MAX_WIDTH,
  ChatAuthor,
  ChatBubble,
} from "@tailtelier/shared/ui/ChatBubble";
import { Button, Card, ErrorText, PageTitle, Subtle, mobile, token } from "./ui";

const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  es: "Spanish",
  "zh-TW": "Traditional Chinese",
};

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin-top: 24px;
`;

const Row = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 326px;
  gap: 24px;

  ${mobile} {
    grid-template-columns: minmax(0, 1fr);
  }
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;

  label {
    font-weight: 600;
  }

  textarea {
    flex: 1;
    min-height: 280px;
    padding: 12px 14px;
    font-family: ${token.sans};
    /* 16px keeps iOS from zooming in on focus. */
    font-size: 1rem;
    line-height: 1.5;
    color: ${token.ink};
    background: ${token.bg};
    border: 1px solid ${token.line};
    border-radius: ${token.radius};
    resize: vertical;

    &:focus-visible {
      outline: 2px solid ${token.forest};
      outline-offset: 1px;
    }
  }
`;

const FieldFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
`;

// About as wide as the message area on a small phone, so line wraps match what
// customers see there.
const Preview = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

// ChatBubble only takes its phone width on small screens; this preview shows it
// at any screen size.
const PreviewBubble = styled(ChatBubble)`
  max-width: ${CHAT_BUBBLE_MOBILE_MAX_WIDTH};
`;

const SaveRow = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
`;

export function AdminChatGreeting() {
  const [texts, setTexts] = useState<Record<Locale, string> | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    trpc.admin.chatGreeting
      .query()
      .then(setTexts)
      .catch(() =>
        setError("Could not load the greeting. Refresh the page to try again.")
      );
  }, []);

  function edit(locale: Locale, text: string) {
    setTexts((prev) => prev && { ...prev, [locale]: text });
    setSaved(false);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!texts || saving) return;
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      setTexts(await trpc.admin.updateChatGreeting.mutate(texts));
      setSaved(true);
    } catch (err) {
      setError(
        err instanceof TRPCClientError && err.data?.code === "UNAUTHORIZED"
          ? "Your session has expired. Sign in again to save."
          : "Could not save the greeting. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageTitle>Chat greeting</PageTitle>
      <Subtle>
        The first message customers see when they open an order that&apos;s
        waiting for design confirmation. Changes apply to new conversations
        only.
      </Subtle>

      {!texts && !error && <Subtle style={{ marginTop: 24 }}>Loading…</Subtle>}

      {texts && (
        <Form onSubmit={handleSave}>
          {LOCALES.map((locale) => (
            <Card key={locale}>
              <Row>
                <Field>
                  <label htmlFor={`greeting-${locale}`}>
                    {LOCALE_LABELS[locale]}
                  </label>
                  <textarea
                    id={`greeting-${locale}`}
                    lang={locale}
                    value={texts[locale]}
                    maxLength={CHAT_GREETING_MAX_LENGTH}
                    disabled={saving}
                    onChange={(e) => edit(locale, e.target.value)}
                  />
                  <FieldFooter>
                    <Subtle>
                      {texts[locale].length} / {CHAT_GREETING_MAX_LENGTH}
                    </Subtle>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={
                        saving || texts[locale] === DEFAULT_CHAT_GREETING[locale]
                      }
                      onClick={() => edit(locale, DEFAULT_CHAT_GREETING[locale])}
                    >
                      Restore default
                    </Button>
                  </FieldFooter>
                </Field>
                <Preview>
                  <Subtle>Preview on a phone</Subtle>
                  <PreviewBubble
                    sender="studio"
                    lang={locale}
                    data-testid={`preview-${locale}`}
                  >
                    <ChatAuthor>Tailtelier studio</ChatAuthor>
                    <p>{texts[locale].trim() || DEFAULT_CHAT_GREETING[locale]}</p>
                  </PreviewBubble>
                </Preview>
              </Row>
            </Card>
          ))}
          <SaveRow>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
            <Subtle role="status">{saved ? "Saved" : ""}</Subtle>
          </SaveRow>
        </Form>
      )}

      {error && <ErrorText role="alert">{error}</ErrorText>}
    </>
  );
}
