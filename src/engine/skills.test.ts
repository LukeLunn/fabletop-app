import { describe, expect, it } from "vitest";
import { isMagical, type Category, CATEGORIES } from "./skills";

describe("CATEGORIES", () => {
  it("contains the expected categories", () => {
    expect(CATEGORIES).toEqual(["physical", "mental", "magical"]);
  });
  it("cannot be modified at runtime", () => {
    expect(() => {
      (CATEGORIES as any).push("newCategory");
    }).toThrow(TypeError);
  });
});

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
