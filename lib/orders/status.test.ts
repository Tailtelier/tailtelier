import { describe, it, expect } from "vitest";
import {
  ORDER_STATUSES,
  allowedTransitions,
  canMessage,
  canTransition,
  isOrderStatus,
  isTerminalStatus,
  orderProgressStep,
  orderStatusLabel,
} from "@/lib/orders/status";

describe("isOrderStatus", () => {
  it("recognises every defined lifecycle status", () => {
    for (const s of ORDER_STATUSES) expect(isOrderStatus(s)).toBe(true);
  });

  it.each(["", "paid", "refunded", "PENDING"])(
    "rejects an unknown status (%s)",
    (s) => {
      expect(isOrderStatus(s)).toBe(false);
    }
  );
});

describe("orderStatusLabel", () => {
  it("maps known statuses to human labels", () => {
    expect(orderStatusLabel("pending")).toBe("Pending confirmation");
    expect(orderStatusLabel("in_production")).toBe("In production");
    expect(orderStatusLabel("cancelled")).toBe("Cancelled");
  });

  it("returns an unknown status unchanged", () => {
    expect(orderStatusLabel("refunded")).toBe("refunded");
  });
});

describe("isTerminalStatus", () => {
  it("treats delivered and cancelled as terminal", () => {
    expect(isTerminalStatus("delivered")).toBe(true);
    expect(isTerminalStatus("cancelled")).toBe(true);
  });

  it.each(["pending", "confirmed", "in_production", "shipped"])(
    "treats %s as non-terminal",
    (s) => {
      expect(isTerminalStatus(s)).toBe(false);
    }
  );

  it("treats an unknown status as non-terminal so it never silently locks", () => {
    expect(isTerminalStatus("refunded")).toBe(false);
  });
});

describe("canMessage", () => {
  it("keeps the conversation open through the active lifecycle", () => {
    expect(canMessage("pending")).toBe(true);
    expect(canMessage("confirmed")).toBe(true);
    expect(canMessage("in_production")).toBe(true);
    expect(canMessage("shipped")).toBe(true);
  });

  it("closes the conversation once terminal", () => {
    expect(canMessage("delivered")).toBe(false);
    expect(canMessage("cancelled")).toBe(false);
  });
});

describe("allowedTransitions", () => {
  it("models the forward lifecycle with a cancel path", () => {
    expect(allowedTransitions("pending")).toEqual(["confirmed", "cancelled"]);
    expect(allowedTransitions("confirmed")).toEqual([
      "in_production",
      "cancelled",
    ]);
    expect(allowedTransitions("in_production")).toEqual([
      "shipped",
      "cancelled",
    ]);
    expect(allowedTransitions("shipped")).toEqual(["delivered"]);
  });

  it("offers no transitions from terminal or unknown statuses", () => {
    expect(allowedTransitions("delivered")).toEqual([]);
    expect(allowedTransitions("cancelled")).toEqual([]);
    expect(allowedTransitions("refunded")).toEqual([]);
  });

  it("never allows shipped to be cancelled", () => {
    expect(allowedTransitions("shipped")).not.toContain("cancelled");
  });
});

describe("canTransition", () => {
  it("permits a legal step", () => {
    expect(canTransition("pending", "confirmed")).toBe(true);
    expect(canTransition("in_production", "shipped")).toBe(true);
  });

  it("rejects an illegal or skipping step", () => {
    expect(canTransition("pending", "shipped")).toBe(false);
    expect(canTransition("delivered", "shipped")).toBe(false);
    expect(canTransition("shipped", "cancelled")).toBe(false);
  });

  it("rejects an unknown target status", () => {
    expect(canTransition("pending", "refunded")).toBe(false);
  });
});

describe("orderProgressStep", () => {
  it.each([
    ["pending", "design"],
    ["confirmed", "designConfirmed"],
    ["in_production", "production"],
    ["shipped", "shipping"],
    ["delivered", "delivered"],
  ])("maps %s to the %s step", (status, step) => {
    expect(orderProgressStep(status)).toBe(step);
  });

  it.each(["cancelled", "refunded", ""])(
    "has no step for an off-path status (%s)",
    (status) => {
      expect(orderProgressStep(status)).toBeNull();
    }
  );
});
