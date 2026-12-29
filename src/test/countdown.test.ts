import { describe, expect, it } from "vitest";
import { timeLeft } from "@/lib/countdown";

const END = "2027-01-12T18:00:00.000Z";
const at = (iso: string) => Date.parse(iso);

describe("offer countdown", () => {
  it("counts days, hours, minutes and seconds to the end date", () => {
    expect(timeLeft(END, at("2027-01-10T15:58:30.000Z"))).toEqual({ days: 2, hours: 2, minutes: 1, seconds: 30 });
  });
  it("shows no timer once the offer has ended", () => {
    expect(timeLeft(END, at(END))).toBeNull();
    expect(timeLeft(END, at("2027-01-13T00:00:00.000Z"))).toBeNull();
  });
  it("shows no timer for an unreadable end date", () => {
    expect(timeLeft("not a date", at(END))).toBeNull();
  });
});
