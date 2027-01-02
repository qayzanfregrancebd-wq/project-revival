import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SmartStrip } from "@/components/home/SmartStrip";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("sticky announcement strip", () => {
  it("is plain CSS sticky and only moves the header", () => {
    let top = 500;
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(60);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => ({ top }) as DOMRect);
    render(<SmartStrip><p>offer</p></SmartStrip>);
    const strip = screen.getByText("offer").parentElement as HTMLElement;
    const offset = () => document.documentElement.style.getPropertyValue("--strip-offset");
    const scrollTo = (t: number) => act(() => { top = t; window.dispatchEvent(new Event("scroll")); });

    expect(strip.className).toContain("sticky top-0");
    expect(offset()).toBe("");
    scrollTo(0);
    expect(offset()).toBe("60px");
    expect(strip.getAttribute("style")).toBeNull();
    scrollTo(200);
    expect(offset()).toBe("");
  });
});
