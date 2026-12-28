#!/bin/bash
set -euo pipefail

cd "$CLAUDE_PROJECT_DIR"

# --- Generate .env.local from environment variables (synchronous) ----------
# Runs before the async directive below, so it completes before the session
# starts. In Claude Code on the web, secrets are injected as environment
# variables (configured in the environment settings). The root db:* scripts use
# `--env-file=.env.local` and each Next.js app reads `.env.local` in its own
# workspace directory, so materialize scoped env files without overwriting a
# local developer's files during a terminal session.
if [ "${CLAUDE_CODE_REMOTE:-}" = "true" ]; then
  write_env_file() {
    local target="$1"
    shift
    : > "$target"
    for key in "$@"; do
      local value="${!key:-}"
      if [ -n "$value" ]; then
        printf '%s=%s\n' "$key" "$value" >> "$target"
      fi
    done
  }

  write_env_file ".env.local" \
    DATABASE_URL
  write_env_file "apps/storefront/.env.local" \
    DATABASE_URL ORDER_ACCESS_SECRET STRIPE_SECRET_KEY STRIPE_WEBHOOK_SECRET NEXT_PUBLIC_SITE_URL RESEND_API_KEY EMAIL_FROM BLOB_READ_WRITE_TOKEN
  write_env_file "apps/admin/.env.local" \
    DATABASE_URL STRIPE_SECRET_KEY NEXT_PUBLIC_SITE_URL RESEND_API_KEY EMAIL_FROM BLOB_READ_WRITE_TOKEN BETTER_AUTH_SECRET BETTER_AUTH_URL ADMIN_ALLOWED_EMAILS GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET
fi

# --- Install dependencies (async) ------------------------------------------
# Everything after this line runs in the background while the session starts.
echo '{"async": true, "asyncTimeout": 300000}'

# Install workspace npm dependencies so the dev servers, builds, linters, and
# Vitest suites are ready in Claude Code on the web sessions.
npm install
