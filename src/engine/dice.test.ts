import { describe, expect, it } from "vitest";
import { highest } from "./dice";

describe("highest", () => {
  it("returns the largest die", () => {
    expect(highest([2, 5, 3])).toBe(5);
  });

  it("throws when given no dice", () => {
    expect(() => highest([])).toThrow("No dice rolled");
  });
});
