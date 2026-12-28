// Makes Vitest's globals (describe/it/expect/vi, enabled via test.globals in
// vitest.config.ts) and the jest-dom matchers visible to `tsc --noEmit`.
/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />
