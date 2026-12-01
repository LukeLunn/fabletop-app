import { describe, expect, it } from "vitest";
import { isMagical } from "./skills";

describe("isMagical", () => {
  it("returns true for magical category", () => {
    expect(isMagical("magical")).toBe(true);
  });
  it("returns false for non-magical categories", () => {
    expect(isMagical("physical")).toBe(false);
    expect(isMagical("mental")).toBe(false);
  });
});
