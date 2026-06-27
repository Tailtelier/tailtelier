"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import {
  Chat,
  ChatAttach,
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

export type { ConversationMessage };

// Where conversation attachments land within the Blob store. A folder of its
// own keeps them separate from the per-line checkout photos ("pet-photos").
const PHOTO_PATH_PREFIX = "conversation-photos";

type UploadState = "idle" | "uploading" | "done" | "error";

export function OrderConversation({
  orderId,
  initialStatus,
  initialMessages,
}: {
  orderId: string;
  initialStatus: string;
  initialMessages: ConversationMessage[];
}) {
  const {
    messages,
    canMessage,
    canConfirm,
    sending,
    confirming,
    error,
    sendMessage,
    confirm,
  } = useOrderConversation({ orderId, initialStatus, initialMessages });
  const [input, setInput] = useState("");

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
      <ChatLog role="log" aria-live="polite" ref={logRef}>
        {messages.length === 0 ? (
          <ChatEmpty>
            No messages yet. Share any engraving notes, questions, or a photo
            below — our studio will reply here.
          </ChatEmpty>
        ) : (
          messages.map((m) => (
            <ChatBubble key={m.id} sender={m.sender}>
              <ChatAuthor>
                {m.sender === "studio" ? "Tailtelier studio" : "You"}
              </ChatAuthor>
              {m.body && <p>{m.body}</p>}
              {m.photoUrl && (
                <ChatImageLink
                  href={m.photoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="View full size"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.photoUrl} alt={m.photo ?? "Shared photo"} />
                </ChatImageLink>
              )}
            </ChatBubble>
          ))
        )}
      </ChatLog>

      {error && <ChatError>{error}</ChatError>}

      {canMessage ? (
        <>
          <ChatComposer>
            {file && previewUrl && (
              <ChatPending>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewUrl} alt={`Preview of ${file.name}`} />
                <ChatPendingMeta>
                  <strong>{file.name}</strong>
                  {uploadState === "uploading" && <span>Uploading…</span>}
                  {uploadState === "done" && (
                    <span data-state="done">✓ Ready to send</span>
                  )}
                  {uploadState === "error" && (
                    <span data-state="error">Upload failed — try again</span>
                  )}
                </ChatPendingMeta>
                <ChatPendingRemove type="button" onClick={clearPhoto}>
                  Remove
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
                title="Attach a photo"
                aria-label="Attach a photo"
              >
                <PaperclipIcon />
              </ChatAttach>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Write a message…"
                aria-label="Message"
                disabled={sending}
              />
              <Button type="submit" variant="ghost" disabled={!canSend}>
                Send
              </Button>
            </ChatInput>
          </ChatComposer>
          {canConfirm && (
            <ChatConfirm>
              <p>Happy with the details? Confirm to start crafting.</p>
              <Button
                type="button"
                variant="primary"
                onClick={confirm}
                disabled={confirming}
              >
                {confirming ? "Confirming…" : "Confirm order"}
              </Button>
            </ChatConfirm>
          )}
        </>
      ) : (
        <ChatClosed>
          Conversation closed — this order is complete. Thank you for choosing
          our studio.
        </ChatClosed>
      )}
    </Chat>
  );
}
