import { describe, expect, it } from "vitest";
import { fmtPopulation, indexClass, onColor, ordinal, signed } from "../lib/format";

describe("format", () => {
  it("writes ordinals", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 101, 111].map(ordinal)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "101st", "111th"]);
  });
  it("classes index scores on the map steps", () => {
    expect([null, 39.9, 50, 59.99, 60, 70, 80, 87.4].map(indexClass)).toEqual([-1, 0, 1, 1, 2, 3, 4, 4]);
  });
  it("signs changes with a real minus", () => {
    expect(signed(1.234)).toBe("+1.2");
    expect(signed(-0.5)).toBe("\u22120.5");
  });
  it("picks readable text on goal colours", () => {
    expect(onColor("#FCC30B")).toBe("#15171A"); // Goal 7 yellow
    expect(onColor("#19486A")).toBe("#FFFFFF"); // Goal 17 navy
  });
  it("reads populations", () => {
    expect(fmtPopulation(87_600_000)).toBe("87.6 million");
    expect(fmtPopulation(1_430_000_000)).toBe("1.43 billion");
  });
});
