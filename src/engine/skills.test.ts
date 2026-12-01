import { describe, expect, it } from "vitest";
import { isMagical, type Category } from "./skills";

describe("isMagical", () => {
  it("returns true for magical category", () => {
    const magical: Category = "magical";
    expect(isMagical(magical)).toBe(true);
  });
  it("returns false for non-magical categories", () => {
    const physical: Category = "physical";
    const mental: Category = "mental";
    expect(isMagical(physical)).toBe(false);
    expect(isMagical(mental)).toBe(false);
  });
});
