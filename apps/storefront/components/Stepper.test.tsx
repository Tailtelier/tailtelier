import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { Stepper } from "@/components/Stepper";

const steps = [
  { key: "a", label: "Alpha" },
  { key: "b", label: "Beta" },
  { key: "c", label: "Gamma" },
];
const stateLabels = {
  completed: "done",
  current: "you are here",
  upcoming: "not yet",
};

function renderStepper(current: string) {
  return render(
    <Stepper
      steps={steps}
      current={current}
      ariaLabel="Progress"
      stateLabels={stateLabels}
    />
  );
}

describe("Stepper", () => {
  it("renders every step in order inside a labelled list", () => {
    renderStepper("b");
    const list = screen.getByRole("list", { name: "Progress" });
    const items = within(list).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual([
      "Alpha, done",
      "Beta, you are here",
      "Gamma, not yet",
    ]);
  });

  it("derives completed / current / upcoming states from the current key", () => {
    renderStepper("b");
    const states = screen
      .getAllByRole("listitem")
      .map((li) => li.getAttribute("data-state"));
    expect(states).toEqual(["completed", "current", "upcoming"]);
  });

  it("marks only the current step with aria-current=step", () => {
    renderStepper("c");
    const current = screen
      .getAllByRole("listitem")
      .filter((li) => li.getAttribute("aria-current") === "step");
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent("Gamma");
  });

  it("treats every step as not reached when current matches nothing", () => {
    renderStepper("nope");
    const items = screen.getAllByRole("listitem");
    expect(items.map((li) => li.getAttribute("data-state"))).toEqual([
      "upcoming",
      "upcoming",
      "upcoming",
    ]);
    expect(items.some((li) => li.hasAttribute("aria-current"))).toBe(false);
  });
});

describe("Stepper pulse", () => {
  it("pulses the current marker by default", () => {
    renderStepper("b");
    expect(screen.getByRole("list", { name: "Progress" })).toHaveAttribute(
      "data-pulse",
      "true"
    );
  });

  it("can be turned off with pulse={false}", () => {
    render(
      <Stepper
        steps={steps}
        current="b"
        ariaLabel="Progress"
        stateLabels={stateLabels}
        pulse={false}
      />
    );
    expect(screen.getByRole("list", { name: "Progress" })).toHaveAttribute(
      "data-pulse",
      "false"
    );
  });
});

describe("Stepper variant", () => {
  it("uses the default variant unless told otherwise", () => {
    renderStepper("b");
    expect(screen.getByRole("list", { name: "Progress" })).toHaveAttribute(
      "data-variant",
      "default"
    );
  });

  it("keeps labels and state text available in the compact variant", () => {
    render(
      <Stepper
        steps={steps}
        current="b"
        ariaLabel="Progress"
        stateLabels={stateLabels}
        variant="compact"
      />
    );
    const list = screen.getByRole("list", { name: "Progress" });
    expect(list).toHaveAttribute("data-variant", "compact");
    const current = within(list).getByRole("listitem", { current: "step" });
    expect(current).toHaveTextContent("Beta, you are here");
  });
});

describe("Stepper advance", () => {
  it("marks the steps involved when current moves forward", () => {
    const props = { steps, ariaLabel: "Progress", stateLabels };
    const { rerender } = render(<Stepper {...props} current="a" />);
    const list = screen.getByRole("list", { name: "Progress" });
    expect(list.querySelector("[data-advance]")).toBeNull();

    rerender(<Stepper {...props} current="b" />);
    const items = within(list).getAllByRole("listitem");
    expect(items[0]).toHaveAttribute("data-advance", "completed");
    expect(items[1]).toHaveAttribute("data-advance", "current");
    expect(items[2]).not.toHaveAttribute("data-advance");
    // No IntersectionObserver in jsdom: plays straight away.
    expect(list).toHaveAttribute("data-play", "true");
  });

  it("does not animate a move backwards", () => {
    const props = { steps, ariaLabel: "Progress", stateLabels };
    const { rerender } = render(<Stepper {...props} current="c" />);
    rerender(<Stepper {...props} current="a" />);
    expect(
      screen.getByRole("list", { name: "Progress" }).querySelector("[data-advance]")
    ).toBeNull();
  });
});

describe("Stepper currentDone", () => {
  it("ticks the current step but leaves the next one untouched", () => {
    render(
      <Stepper
        steps={steps}
        current="b"
        currentDone
        ariaLabel="Progress"
        stateLabels={stateLabels}
      />
    );
    const items = within(screen.getByRole("list", { name: "Progress" })).getAllByRole(
      "listitem"
    );
    expect(items[1]).toHaveAttribute("data-state", "completed");
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(items[1]).toHaveAttribute("data-edge", "true");
    expect(items[1]).toHaveTextContent("Beta, done");
    expect(items[2]).toHaveAttribute("data-state", "upcoming");
  });

  it("animates both ticks when moving onto a reached milestone", () => {
    const props = { steps, ariaLabel: "Progress", stateLabels };
    const { rerender } = render(<Stepper {...props} current="a" />);
    rerender(<Stepper {...props} current="b" currentDone />);
    const items = within(screen.getByRole("list", { name: "Progress" })).getAllByRole(
      "listitem"
    );
    expect(items[0]).toHaveAttribute("data-advance", "completed");
    expect(items[1]).toHaveAttribute("data-advance", "completed");
    expect(items[2]).not.toHaveAttribute("data-advance");
  });
});
