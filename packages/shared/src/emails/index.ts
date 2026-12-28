import { Resend } from "resend";
import { render } from "@react-email/render";
import type { ReactElement } from "react";
import { sharedEnv as env } from "../env";

// Transactional email via Resend.
//
// Mirrors lib/db/index.ts: the client is created lazily and cached, and the
// whole feature degrades gracefully. Email requires BOTH a RESEND_API_KEY and
// an EMAIL_FROM address; when either is missing we skip sending and log,
// rather than throw, so Stripe-only / no-email deployments keep working.

let cached: Resend | null = null;

function getResend(): Resend | null {
  if (!env.RESEND_API_KEY) return null;
  if (!cached) cached = new Resend(env.RESEND_API_KEY);
  return cached;
}

// True when email is fully configured (key + from address). Callers can use
// this to decide whether to attempt a send, but sendEmail() also guards
// internally so it is always safe to call.
export function isEmailConfigured(): boolean {
  return Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);
}

export type SendEmailArgs = {
  to: string;
  subject: string;
  // A React Email component; Resend renders it to HTML (and a text fallback).
  react: ReactElement;
};

/**
 * Send a transactional email. Best-effort and non-throwing:
 *
 * - No-ops (with an info log) when RESEND_API_KEY or EMAIL_FROM is unset, so
 *   callers don't need to branch on configuration.
 * - Catches and logs Resend API errors instead of throwing, so a failed email
 *   never breaks the flow that triggered it (e.g. a Stripe webhook).
 *
 * Returns true when an email was handed off to Resend, false otherwise.
 */
export async function sendEmail({
  to,
  subject,
  react,
}: SendEmailArgs): Promise<boolean> {
  const resend = getResend();
  const from = env.EMAIL_FROM;

  if (!resend || !from) {
    console.info(
      `[email] Skipping "${subject}" to ${to} — set RESEND_API_KEY and ` +
        `EMAIL_FROM to enable transactional email.`
    );
    return false;
  }

  try {
    // Render the React Email component to HTML/text ourselves rather than
    // handing the element to Resend as `react`. Resend renders `react` lazily
    // via `await import("@react-email/render")`, which resolves to that
    // package's *browser* build — whose render() calls
    // `react-dom/server.renderToReadableStream` unconditionally. That export
    // does not exist in React 19's Node `react-dom/server`, so the call throws
    // (surfacing as the minified "b is not a function"). Importing `render`
    // directly here pulls in the *node* build, which falls back to
    // `renderToPipeableStream` and renders correctly under the Node runtime.
    const [html, text] = await Promise.all([
      render(react),
      render(react, { plainText: true }),
    ]);

    const { data, error } = await resend.emails.send({
      from,
      to,
      subject,
      html,
      text,
    });
    if (error) {
      console.error(`[email] Resend rejected "${subject}" to ${to}: ${error.message}`);
      return false;
    }
    console.info(`[email] Sent "${subject}" to ${to} (id: ${data?.id ?? "?"})`);
    return true;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[email] Failed to send "${subject}" to ${to}: ${message}`);
    return false;
  }
}
