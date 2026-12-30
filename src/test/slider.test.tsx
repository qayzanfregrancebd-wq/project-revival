import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useSlider } from "@/hooks/use-slider";

// jsdom has no layout: three 200px cards, 210px apart, in a 400px window.
Object.defineProperties(HTMLElement.prototype, {
  clientWidth: { configurable: true, get: () => 400 },
  offsetWidth: { configurable: true, get: () => 200 },
  offsetLeft: {
    configurable: true,
    get() {
      return Number((this as HTMLElement).dataset["i"] ?? 0) * 210;
    },
  },
});
window.matchMedia = vi
  .fn()
  .mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;

const picked = vi.fn();
function Demo() {
  const { active, track, viewport, handlers } = useSlider(3, 0);
  return (
    <div ref={viewport} {...handlers} data-testid="view">
      <output>{active}</output>
      <ul ref={track}>
        {[0, 1, 2].map((i) => (
          <li key={i} data-card data-i={i} onClick={picked}>
            card {i}
          </li>
        ))}
      </ul>
    </div>
  );
}

let clock = 0;
function pointer(type: string, x: number, y: number) {
  const e = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0 });
  // Real events arrive some milliseconds apart; the release speed depends on it.
  clock += 100;
  Object.defineProperties(e, {
    pointerId: { value: 1 },
    isPrimary: { value: true },
    timeStamp: { value: clock },
  });
  act(() => void screen.getByTestId("view").dispatchEvent(e));
}
function drag(dx: number, dy: number) {
  pointer("pointerdown", 300, 100);
  pointer("pointermove", 300 + dx / 2, 100 + dy / 2);
  pointer("pointermove", 300 + dx, 100 + dy);
  pointer("pointerup", 300 + dx, 100 + dy);
}
const active = () => screen.getByRole("status").textContent;

describe("useSlider", () => {
  afterEach(() => {
    cleanup();
    picked.mockClear();
  });

  it("turns one card on a sideways drag and swallows the click that follows", () => {
    render(<Demo />);
    drag(-120, 10);
    expect(active()).toBe("1");
    fireEvent.click(screen.getByText("card 1"));
    expect(picked).not.toHaveBeenCalled();
  });

  it("ignores vertical scrolling and tiny nudges, and keeps taps working", () => {
    render(<Demo />);
    drag(-30, -200);
    drag(-16, 0);
    expect(active()).toBe("0");
    pointer("pointerdown", 300, 100);
    pointer("pointerup", 300, 100);
    fireEvent.click(screen.getByText("card 0"));
    expect(picked).toHaveBeenCalledTimes(1);
  });
});
