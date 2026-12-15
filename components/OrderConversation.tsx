"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { useOrderStatus } from "@/components/context/OrderStatusContext";
import {
  Chat,
  ChatAttach,
  ChatBody,
  ChatFooter,
  ChatHeader,
  ChatNotice,
  ChatAttachInput,
  ChatAuthor,
  ChatBubble,
  ChatClosed,
  ChatComposer,
  ChatConfirm,
  ChatEmpty,
  ChatError,
  ChatImageLink,
  ChatInput,
  ChatLog,
  ChatPending,
  ChatPendingMeta,
  ChatPendingRemove,
} from "@/components/ui/Chat";
import {
  useOrderConversation,
  type ConversationMessage,
} from "@/lib/trpc/use-order-conversation";
import { uploadPhoto } from "@/lib/storage-client";
import { PaperclipIcon } from "@/components/PaperclipIcon";
import { MessageText } from "@/components/MessageText";

function ClockIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

export type { ConversationMessage };

// Where conversation attachments land within the Blob store. A folder of its
// own keeps them separate from the per-line checkout photos ("pet-photos").
const PHOTO_PATH_PREFIX = "conversation-photos";

type UploadState = "idle" | "uploading" | "done" | "error";

export function OrderConversation({
  orderId,
  initialStatus,
  initialMessages,
  customerConfirms = true,
}: {
  orderId: string;
  initialStatus: string;
  initialMessages: ConversationMessage[];
  /** False when the customer skipped design confirmation: the confirm prompt
   *  is hidden and the studio confirms the order internally. */
  customerConfirms?: boolean;
}) {
  const t = useTranslations("orderConversation");
  const {
    status,
    messages,
    canMessage,
    canConfirm,
    sending,
    confirming,
    error,
    sendMessage,
    confirm,
  } = useOrderConversation({
    orderId,
    initialStatus,
    initialMessages,
    customerConfirms,
  });
  const [input, setInput] = useState("");
  // The panel heading follows the order's stage: an invitation to confirm the
  // design, a thank-you once it's confirmed, then a plain conversation title.
  // Orders that skipped design confirmation never confirm anything, so until
  // production starts they get a note that there's nothing to approve.
  const headingStage = canConfirm
    ? "confirm"
    : !customerConfirms && (status === "pending" || status === "confirmed")
      ? "skipped"
      : status === "confirmed"
        ? "confirmed"
        : "default";

  // Share status changes with the page's progress steppers. A change that
  // follows the customer's own "Confirm design" click is revealed (the page
  // scrolls back to the top) so they see the stepper move on.
  const sharedStatus = useOrderStatus();
  const confirmedHere = useRef(false);
  const setSharedStatus = sharedStatus?.setStatus;
  useEffect(() => {
    if (!setSharedStatus) return;
    setSharedStatus(status, { reveal: confirmedHere.current });
    confirmedHere.current = false;
  }, [status, setSharedStatus]);

  // Pending photo attachment, uploaded in the background as soon as it's chosen
  // so it's ready by the time the message is sent.
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [uploadState, setUploadState] = useState<UploadState>("idle");

  const logRef = useRef<HTMLDivElement>(null);
  const prevCountRef = useRef(messages.length);
  // The latest selection and its in-flight upload, so background results can be
  // matched to the current file and submit can await an upload still running.
  const latestSelection = useRef<File | null>(null);
  const uploadRef = useRef<{
    file: File;
    promise: Promise<string | null>;
  } | null>(null);

  // Open the thread at its newest message: the log is height-capped, so a long
  // conversation would otherwise start at the oldest one. Photos grow the log
  // as they load, so re-pin to the bottom as each one settles.
  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    // If the newest message is taller than the log (e.g. the greeting on a
    // small phone), show its start rather than its end so it reads top-down.
    const scrollToBottom = () => {
      const last = log.lastElementChild as HTMLElement | null;
      log.scrollTop =
        last && last.offsetHeight > log.clientHeight
          ? last.offsetTop - log.offsetTop
          : log.scrollHeight;
    };
    scrollToBottom();
    const pending = Array.from(log.querySelectorAll("img")).filter(
      (img) => !img.complete,
    );
    pending.forEach((img) => img.addEventListener("load", scrollToBottom));
    return () => {
      pending.forEach((img) => img.removeEventListener("load", scrollToBottom));
    };
  }, []);

  // Keep the latest message in view when a new one arrives. We scroll the chat
  // log container itself (never `scrollIntoView`, which would scroll the whole
  // page) and only on an actual new message — the 3s poll hands back a fresh
  // array each tick, so reacting to every `messages` change would yank the view
  // down constantly. We also skip the auto-scroll when the user has scrolled up
  // to read history, so an incoming message doesn't interrupt them.
  useEffect(() => {
    const log = logRef.current;
    const isNewMessage = messages.length > prevCountRef.current;
    prevCountRef.current = messages.length;
    if (!log || !isNewMessage) return;
    const nearBottom =
      log.scrollHeight - log.scrollTop - log.clientHeight < 80;
    if (!nearBottom) return;
    const scrollToBottom = () => {
      log.scrollTop = log.scrollHeight;
    };
    scrollToBottom();
    // A message with a photo grows the log only once its image loads, which
    // happens after this effect runs — so the first scroll lands above the new
    // image. Re-pin to the bottom as each not-yet-loaded image settles.
    const pending = Array.from(log.querySelectorAll("img")).filter(
      (img) => !img.complete,
    );
    if (pending.length === 0) return;
    pending.forEach((img) => {
      img.addEventListener("load", scrollToBottom);
      img.addEventListener("error", scrollToBottom);
    });
    return () => {
      pending.forEach((img) => {
        img.removeEventListener("load", scrollToBottom);
        img.removeEventListener("error", scrollToBottom);
      });
    };
  }, [messages]);

  // Revoke the previous object URL when it changes or the form unmounts.
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] ?? null;
    // Allow re-picking the same file later by resetting the input value.
    e.target.value = "";
    if (!selected) return;

    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(selected);
    });
    setFile(selected);
    setPhotoUrl(null);
    setUploadState("uploading");
    latestSelection.current = selected;

    const promise = uploadPhoto(selected, PHOTO_PATH_PREFIX);
    uploadRef.current = { file: selected, promise };
    promise.then((url) => {
      // Ignore a stale result if the selection changed before it finished.
      if (latestSelection.current !== selected) return;
      setPhotoUrl(url);
      setUploadState(url ? "done" : "error");
    });
  }

  function clearPhoto() {
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setFile(null);
    setPhotoUrl(null);
    setUploadState("idle");
    latestSelection.current = null;
    uploadRef.current = null;
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;

    // Resolve the attachment first. If a file is chosen, make sure its upload
    // has finished (awaiting an in-flight one) before sending the message.
    let url = photoUrl;
    if (file && !url) {
      const pending = uploadRef.current;
      if (pending && pending.file === file) url = await pending.promise;
    }
    // A chosen photo that couldn't be stored blocks the send — the message would
    // otherwise silently drop the attachment. The text stays put for a retry.
    if (file && !url) {
      setUploadState("error");
      return;
    }

    const photo = url ? { url, name: file?.name } : undefined;
    // Clear the input/photo only if the message actually went through, so a
    // failed send leaves everything in place for the user to retry.
    if (await sendMessage(input, photo)) {
      setInput("");
      clearPhoto();
    }
  }

  const hasPhoto = Boolean(file);
  const canSend =
    !sending && (input.trim().length > 0 || hasPhoto) && uploadState !== "uploading";

  return (
    <Chat>
      <ChatHeader>
        <h2>{t(`heading.${headingStage}.title`)}</h2>
        <p>{t(`heading.${headingStage}.lead`)}</p>
      </ChatHeader>

      <ChatBody>
        {canMessage && (
          <ChatNotice>
            <ClockIcon />
            {t("replyNotice")}
          </ChatNotice>
        )}
        <ChatLog role="log" aria-live="polite" ref={logRef}>
          {messages.length === 0 ? (
            <ChatEmpty>{t("empty")}</ChatEmpty>
          ) : (
            messages.map((m) => (
              <ChatBubble key={m.id} sender={m.sender}>
                <ChatAuthor>
                  {m.sender === "studio"
                    ? t("studioAuthor")
                    : t("customerAuthor")}
                </ChatAuthor>
                {m.body && <MessageText body={m.body} />}
                {m.photoUrl && (
                  <ChatImageLink
                    href={m.photoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={t("viewFullSize")}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={m.photoUrl} alt={m.photo ?? t("sharedPhotoAlt")} />
                  </ChatImageLink>
                )}
              </ChatBubble>
            ))
          )}
        </ChatLog>
      </ChatBody>

      <ChatFooter>
        {error && <ChatError>{error}</ChatError>}

        {canMessage ? (
          <>
            <ChatComposer>
              {file && previewUrl && (
                <ChatPending>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previewUrl} alt={t("previewAlt", { name: file.name })} />
                  <ChatPendingMeta>
                    <strong>{file.name}</strong>
                    {uploadState === "uploading" && <span>{t("uploading")}</span>}
                    {uploadState === "done" && (
                      <span data-state="done">{t("readyToSend")}</span>
                    )}
                    {uploadState === "error" && (
                      <span data-state="error">{t("uploadFailed")}</span>
                    )}
                  </ChatPendingMeta>
                  <ChatPendingRemove type="button" onClick={clearPhoto}>
                    {t("remove")}
                  </ChatPendingRemove>
                </ChatPending>
              )}
              <ChatInput onSubmit={handleSend}>
                <ChatAttachInput
                  id="conversation-photo"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  disabled={sending}
                />
                <ChatAttach
                  htmlFor="conversation-photo"
                  aria-disabled={sending}
                  title={t("attachPhoto")}
                  aria-label={t("attachPhoto")}
                >
                  <PaperclipIcon />
                </ChatAttach>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={t("messagePlaceholder")}
                  aria-label={t("messageLabel")}
                  disabled={sending}
                />
                <Button type="submit" variant="ghost" disabled={!canSend}>
                  {t("send")}
                </Button>
              </ChatInput>
            </ChatComposer>
            {canConfirm && (
              <ChatConfirm>
                <p>{t("confirmPrompt")}</p>
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => {
                    confirmedHere.current = true;
                    void confirm();
                  }}
                  disabled={confirming}
                >
                  {confirming ? t("confirming") : t("confirmOrder")}
                </Button>
              </ChatConfirm>
            )}
          </>
        ) : (
          <ChatClosed>{t("closed")}</ChatClosed>
        )}
      </ChatFooter>
    </Chat>
  );
}
