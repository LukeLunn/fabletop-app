import { describe, expect, it } from "vitest";
import {
  highest,
  resolveOutcome,
  type DieFace,
  type Outcome,
  type RolledPool,
} from "./dice";

describe("highest", () => {
  it("returns the largest die", () => {
    const pool: RolledPool = {
      fable: 4,
      general: [2, 5, 3, 6, 1],
    };
    expect(highest(pool)).toBe(6);
  });

  it("returns the Fable Die when it is the only die (level 1)", () => {
    const pool: RolledPool = { fable: 3, general: [] };
    expect(highest(pool)).toBe(3);
  });
});

describe("DieFace", () => {
  it("does not allow invalid die faces", () => {
    // @ts-expect-error: 7 is not a valid DieFace
    const invalidDieFace: DieFace = 7;
    // Types are erased: at runtime the value is still 7. The real test is
    // the @ts-expect-error line above, which tsc checks.
    expect(invalidDieFace).toBe(7);
  });
});

type RollCase = {
  why: string;
  level: number;
  fabled: boolean;
  pool: RolledPool;
};

type OutcomeCase = RollCase & { expected: Outcome };

describe("resolveOutcome", () => {
  it.each<OutcomeCase>([
    // Critical failure
    {
      why: "level 0, Fable Die is 1",
      level: 0,
      fabled: false,
      pool: { fable: 1, general: [5] },
      expected: "critical-failure",
    },
    {
      why: "level 0, general die is 1",
      level: 0,
      fabled: false,
      pool: { fable: 5, general: [1] },
      expected: "critical-failure",
    },
    {
      why: "level 1, Fable Die is 1",
      level: 1,
      fabled: true,
      pool: { fable: 1, general: [] },
      expected: "critical-failure",
    },
    {
      why: "level 2+, Fable 1 and a general 1 beats the 6s",
      level: 5,
      fabled: true,
      pool: { fable: 1, general: [6, 6, 6, 1] },
      expected: "critical-failure",
    },

    // Critical success
    {
      why: "Fable 6 and a general 6",
      level: 5,
      fabled: true,
      pool: { fable: 6, general: [3, 2, 2, 6] },
      expected: "critical-success",
    },
    {
      why: "level 2 is the minimum, and a general 5 counts",
      level: 2,
      fabled: true,
      pool: { fable: 6, general: [5] },
      expected: "critical-success",
    },

    // Total success
    {
      why: "Fable 1 without a general 1 is not a critical failure",
      level: 4,
      fabled: true,
      pool: { fable: 1, general: [3, 5, 6] },
      expected: "total-success",
    },
    {
      why: "Fable 6 with no other 5 or 6 is not a critical success",
      level: 4,
      fabled: true,
      pool: { fable: 6, general: [3, 4, 1] },
      expected: "total-success",
    },
    {
      why: "not fabled, so no critical success",
      level: 4,
      fabled: false,
      pool: { fable: 6, general: [6, 2, 2] },
      expected: "total-success",
    },
    {
      why: "Fable Die is not the 6, so no critical success",
      level: 3,
      fabled: true,
      pool: { fable: 5, general: [6, 6] },
      expected: "total-success",
    },
    {
      why: "level 1 cannot be a critical success",
      level: 1,
      fabled: true,
      pool: { fable: 6, general: [] },
      expected: "total-success",
    },
    {
      why: "level 0 needs both dice at 6, and cannot be a critical success",
      level: 0,
      fabled: true,
      pool: { fable: 6, general: [6] },
      expected: "total-success",
    },

    // Mixed success
    {
      why: "highest die is 5",
      level: 3,
      fabled: true,
      pool: { fable: 5, general: [3, 3] },
      expected: "mixed-success",
    },
    {
      why: "level 0 takes the lower die",
      level: 0,
      fabled: false,
      pool: { fable: 6, general: [4] },
      expected: "mixed-success",
    },

    // Mixed failure
    {
      why: "Fable 1 without a general 1 is not a critical failure",
      level: 2,
      fabled: true,
      pool: { fable: 1, general: [2] },
      expected: "mixed-failure",
    },
    {
      why: "general 1s alone are not a critical failure",
      level: 3,
      fabled: true,
      pool: { fable: 2, general: [1, 1] },
      expected: "mixed-failure",
    },
    {
      why: "level 1 uses the Fable Die only",
      level: 1,
      fabled: false,
      pool: { fable: 3, general: [] },
      expected: "mixed-failure",
    },
  ])("$expected: $why", ({ level, fabled, pool, expected }) => {
    expect(resolveOutcome(pool, level, fabled)).toBe(expected);
  });

  it.each<RollCase & { error: string }>([
    {
      why: "too few general dice",
      level: 3,
      fabled: false,
      pool: { fable: 4, general: [] },
      error: "general dice",
    },
    {
      why: "too many general dice",
      level: 2,
      fabled: false,
      pool: { fable: 4, general: [5, 5] },
      error: "general dice",
    },
    {
      why: "level 0 needs one general die",
      level: 0,
      fabled: false,
      pool: { fable: 4, general: [] },
      error: "general dice",
    },
    {
      why: "negative level",
      level: -1,
      fabled: false,
      pool: { fable: 4, general: [] },
      error: "Invalid roll level",
    },
    {
      why: "non-integer level",
      level: 2.5,
      fabled: false,
      pool: { fable: 4, general: [5] },
      error: "Invalid roll level",
    },
  ])("throws: $why", ({ level, fabled, pool, error }) => {
    expect(() => resolveOutcome(pool, level, fabled)).toThrow(error);
  });
});

describe("resolveOutcome with a chosen die", () => {
  it.each<OutcomeCase & { chosen: DieFace }>([
    {
      why: "choosing a lower die gives a worse outcome",
      level: 3,
      fabled: false,
      pool: { fable: 2, general: [6, 4] },
      chosen: 4,
      expected: "mixed-success",
    },
    {
      why: "the Fable Die can be chosen",
      level: 3,
      fabled: false,
      pool: { fable: 3, general: [6, 2] },
      chosen: 3,
      expected: "mixed-failure",
    },
    {
      why: "choosing the highest die matches the default",
      level: 2,
      fabled: false,
      pool: { fable: 5, general: [6] },
      chosen: 6,
      expected: "total-success",
    },
    {
      why: "choosing a 1 is a critical failure",
      level: 2,
      fabled: false,
      pool: { fable: 1, general: [4] },
      chosen: 1,
      expected: "critical-failure",
    },
    {
      why: "a critical success stands whatever is chosen",
      level: 3,
      fabled: true,
      pool: { fable: 6, general: [5, 2] },
      chosen: 2,
      expected: "critical-success",
    },
    {
      why: "a critical failure stands whatever is chosen",
      level: 3,
      fabled: false,
      pool: { fable: 1, general: [1, 6] },
      chosen: 6,
      expected: "critical-failure",
    },
    {
      why: "a critical failure stands even if the choice is not in the pool",
      level: 3,
      fabled: false,
      pool: { fable: 1, general: [1, 4] },
      chosen: 6,
      expected: "critical-failure",
    },
    {
      why: "level 0 ignores the choice and takes the lower die",
      level: 0,
      fabled: false,
      pool: { fable: 6, general: [4] },
      chosen: 6,
      expected: "mixed-success",
    },
  ])("$expected: $why", ({ level, fabled, pool, chosen, expected }) => {
    expect(resolveOutcome(pool, level, fabled, chosen)).toBe(expected);
  });

  it("throws when the chosen die is not in the pool", () => {
    const pool: RolledPool = { fable: 2, general: [3, 4] };
    expect(() => resolveOutcome(pool, 3, false, 6)).toThrow(
      "not in the rolled pool",
    );
  });
});
