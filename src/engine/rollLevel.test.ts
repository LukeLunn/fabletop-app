import { describe, it, expect } from "vitest";
import { rollLevel } from "./rollLevel";

describe("rollLevel", () => {
  it("returns the sum of skillPoints, drivesSpent, and bonusDice", () => {
    expect(rollLevel({ skillPoints: 3, drivesSpent: 2, bonusDice: 1 })).toBe(6);
  });

  it("adds 1 if prepared is true", () => {
    expect(
      rollLevel({
        skillPoints: 3,
        drivesSpent: 2,
        bonusDice: 1,
        prepared: true,
      }),
    ).toBe(7);
  });

  it("throws an error if any input is negative", () => {
    expect(() =>
      rollLevel({ skillPoints: -1, drivesSpent: 2, bonusDice: 1 }),
    ).toThrow("Invalid roll level: skillPoints cannot be negative");
    expect(() =>
      rollLevel({ skillPoints: 3, drivesSpent: -2, bonusDice: 1 }),
    ).toThrow("Invalid roll level: drivesSpent cannot be negative");
    expect(() =>
      rollLevel({ skillPoints: 3, drivesSpent: 2, bonusDice: -1 }),
    ).toThrow("Invalid roll level: bonusDice cannot be negative");
  });

  it("throws an error if any input is not an integer", () => {
    expect(() =>
      rollLevel({ skillPoints: 3.5, drivesSpent: 2, bonusDice: 1 }),
    ).toThrow("Invalid roll level: skillPoints must be an integer");
    expect(() =>
      rollLevel({ skillPoints: 3, drivesSpent: 2.5, bonusDice: 1 }),
    ).toThrow("Invalid roll level: drivesSpent must be an integer");
    expect(() =>
      rollLevel({ skillPoints: 3, drivesSpent: 2, bonusDice: 1.5 }),
    ).toThrow("Invalid roll level: bonusDice must be an integer");
  });
});
