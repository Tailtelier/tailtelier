#!/bin/bash
set -euo pipefail

# Run install in the background so the session starts immediately.
echo '{"async": true, "asyncTimeout": 300000}'

# Install npm dependencies so the dev server, build, and linters
# are ready in Claude Code on the web sessions.
cd "$CLAUDE_PROJECT_DIR"
npm install
