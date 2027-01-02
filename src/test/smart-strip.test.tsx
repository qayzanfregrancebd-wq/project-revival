import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SmartStrip } from "@/components/home/SmartStrip";

const SLOT = 900; // where the strip sits on the page
const HEIGHT = 60;

beforeEach(() => {
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => (run(0), 0));
  Object.defineProperty(window, "scrollY", { value: 0, writable: true, configurable: true });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(HEIGHT);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => ({ top: SLOT - window.scrollY }) as DOMRect);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const scroll = (y: number) =>
  act(() => {
    (window as unknown as { scrollY: number }).scrollY = y;
    window.dispatchEvent(new Event("scroll"));
  });
const offset = () => document.documentElement.style.getPropertyValue("--strip-offset");

describe("smart announcement strip", () => {
  it("pins, hides going down, returns going up and goes back to its place", () => {
    const view = render(<SmartStrip><p>offer</p></SmartStrip>);
    const strip = screen.getByText("offer").parentElement as HTMLElement;
    scroll(500);
    expect(strip.style.position).toBe("");
    scroll(910);
    expect(strip.style.position).toBe("fixed");
    expect(strip.style.transform).toBe("translateY(0)");
    expect(strip.parentElement?.style.height).toBe(`${HEIGHT}px`); // no layout jump
    scroll(1200);
    expect(strip.style.transform).toBe("translateY(-100%)");
    expect(offset()).toBe("0px");
    scroll(1195); // a tremble changes nothing
    expect(strip.style.transform).toBe("translateY(-100%)");
    scroll(1100);
    expect(strip.style.transform).toBe("translateY(0)");
    expect(offset()).toBe(`${HEIGHT}px`);
    scroll(600);
    expect(strip.style.position).toBe("");
    expect(offset()).toBe("");
    scroll(1500);
    scroll(1400);
    expect(strip.style.transform).toBe("translateY(0)"); // still works the second time
    view.unmount();
    expect(offset()).toBe("");
  });
});
