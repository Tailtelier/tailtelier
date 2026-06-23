#!/bin/bash
set -euo pipefail

# Install npm dependencies so the dev server, build, and linters
# are ready in Claude Code on the web sessions.
cd "$CLAUDE_PROJECT_DIR"
npm install
