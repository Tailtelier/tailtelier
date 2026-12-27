import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import styled from "@emotion/styled";
import type { ReactNode } from "react";

const serverInsertedCallbacks: Array<() => ReactNode> = [];

vi.mock("next/navigation", () => ({
  useServerInsertedHTML: (cb: () => ReactNode) => {
    serverInsertedCallbacks.push(cb);
  },
}));

import { EmotionRegistry } from "./EmotionRegistry";

const SampleBox = styled.div`
  color: #2b2620;
`;

beforeEach(() => {
  serverInsertedCallbacks.length = 0;
  document.head.innerHTML = "";
});

describe("EmotionRegistry", () => {
  it("stamps the CSP nonce onto both runtime and server-inserted style tags", () => {
    const nonce = "test-csp-nonce-123";
    render(
      <EmotionRegistry nonce={nonce}>
        <SampleBox>Hello</SampleBox>
      </EmotionRegistry>
    );

    const runtimeStyles = Array.from(
      document.head.querySelectorAll('style[data-emotion^="tt"]')
    );
    expect(runtimeStyles.length).toBeGreaterThan(0);
    for (const styleTag of runtimeStyles) {
      expect(styleTag.getAttribute("nonce")).toBe(nonce);
    }

    expect(serverInsertedCallbacks.length).toBeGreaterThan(0);
    const ssrNode = serverInsertedCallbacks[0]() as {
      type: string;
      props: { nonce?: string; "data-emotion"?: string };
    } | null;
    expect(ssrNode).not.toBeNull();
    expect(ssrNode?.type).toBe("style");
    expect(ssrNode?.props.nonce).toBe(nonce);
    expect(ssrNode?.props["data-emotion"]).toMatch(/^tt /);
  });

  it("omits the nonce attribute when no nonce is provided", () => {
    render(
      <EmotionRegistry>
        <SampleBox>Hello</SampleBox>
      </EmotionRegistry>
    );

    const runtimeStyles = Array.from(
      document.head.querySelectorAll('style[data-emotion^="tt"]')
    );
    expect(runtimeStyles.length).toBeGreaterThan(0);
    for (const styleTag of runtimeStyles) {
      expect(styleTag.getAttribute("nonce")).toBeNull();
    }

    const ssrNode = serverInsertedCallbacks[0]() as {
      props: { nonce?: string };
    } | null;
    expect(ssrNode?.props.nonce).toBeUndefined();
  });
});
