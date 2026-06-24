#!/bin/bash
set -euo pipefail

cd "$CLAUDE_PROJECT_DIR"

# --- Generate .env.local from environment variables (synchronous) ----------
# Runs before the async directive below, so it completes before the session
# starts. In Claude Code on the web, secrets are injected as environment
# variables (configured in the environment settings). The app reads them from
# process.env directly, but the db:* npm scripts use `--env-file=.env.local`,
# which errors if the file is missing. So we materialize the env vars that are
# set into .env.local, giving both the app and drizzle-kit what they need.
#
# Guarded to the remote env so it never overwrites a developer's local
# .env.local during a terminal session.
if [ "${CLAUDE_CODE_REMOTE:-}" = "true" ]; then
  env_file=".env.local"
  : > "$env_file"
  # Each known var is written only when it is actually set, so we never emit a
  # blank KEY= line (which would otherwise be stored as the value).
  for key in DATABASE_URL STRIPE_SECRET_KEY STRIPE_WEBHOOK_SECRET NEXT_PUBLIC_SITE_URL; do
    value="${!key:-}"
    if [ -n "$value" ]; then
      printf '%s=%s\n' "$key" "$value" >> "$env_file"
    fi
  done
fi

# --- Install dependencies (async) ------------------------------------------
# Everything after this line runs in the background while the session starts.
echo '{"async": true, "asyncTimeout": 300000}'

# Install npm dependencies so the dev server, build, linters, and the Vitest
# test suite (npm test) are ready in Claude Code on the web sessions. The test
# devDependencies install here automatically as part of the normal install.
npm install
