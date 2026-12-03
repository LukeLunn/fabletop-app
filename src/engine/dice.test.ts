import { describe, expect, it } from "vitest";
import {
  findCritical,
  generalDiceFor,
  highest,
  lowest,
  resolveOutcome,
  rollDie,
  rollPool,
  type DieFace,
  type Outcome,
  type RolledPool,
} from "./dice";

// A fake random source that returns the given values in order, one per call.
// It is a closure: the returned function remembers `i` between calls.
function sequence(values: readonly number[]): () => number {
  let i = 0;
  return () => {
    const value = values[i];
    if (value === undefined) {
      throw new Error("sequence() ran out of values");
    }
    i++;
    return value;
  };
}

describe("DieFace", () => {
  it("does not allow invalid die faces", () => {
    // @ts-expect-error: 7 is not a valid DieFace
    const invalidDieFace: DieFace = 7;
    // Types are erased: at runtime the value is still 7. The real test is
    // the @ts-expect-error line above, which tsc checks.
    expect(invalidDieFace).toBe(7);
  });
});

describe("highest and lowest", () => {
  it("include the general dice", () => {
    const pool: RolledPool = { fable: 4, general: [2, 5, 3, 6, 1] };
    expect(highest(pool)).toBe(6);
    expect(lowest(pool)).toBe(1);
  });

  it("include the Fable Die", () => {
    expect(highest({ fable: 6, general: [5, 4, 3] })).toBe(6);
    expect(lowest({ fable: 1, general: [2, 3, 4] })).toBe(1);
  });

  it("work with only the Fable Die (level 1)", () => {
    const pool: RolledPool = { fable: 3, general: [] };
    expect(highest(pool)).toBe(3);
    expect(lowest(pool)).toBe(3);
  });
});

describe("generalDiceFor", () => {
  it.each([
    [0, 1],
    [1, 0],
    [2, 1],
    [5, 4],
  ])("level %i needs %i general dice", (level, expected) => {
    expect(generalDiceFor(level)).toBe(expected);
  });

  it.each([-1, 2.5, Number.NaN])("throws for invalid level %s", (level) => {
    expect(() => generalDiceFor(level)).toThrow("Invalid roll level");
  });
});

describe("rollDie", () => {
  // Boundary values: each multiple of 1/6 is where the face changes.
  it.each<[number, DieFace]>([
    [0, 1],
    [0.166666, 1], // just below 1/6
    [1 / 6, 2],
    [2 / 6, 3],
    [3 / 6, 4],
    [4 / 6, 5],
    [5 / 6, 6],
    [0.9999999999, 6], // Math.random() never returns 1
  ])("random %s gives %i", (random, expected) => {
    expect(rollDie(() => random)).toBe(expected);
  });
});

describe("rollPool", () => {
  it.each([
    [0, 1],
    [1, 0],
    [4, 3],
  ])("level %i rolls %i general dice", (level, expected) => {
    expect(rollPool(level, () => 0).general).toHaveLength(expected);
  });

  it("rolls the Fable Die first, then the general dice in order", () => {
    const pool = rollPool(3, sequence([0.999, 0, 0.5]));
    expect(pool).toEqual({ fable: 6, general: [1, 4] });
  });

  it("throws for an invalid level", () => {
    expect(() => rollPool(-1)).toThrow("Invalid roll level");
  });

  // A smoke test of the real Math.random default, which the fake-random
  // tests above never touch.
  it("only produces whole numbers from 1 to 6 with real randomness", () => {
    for (let i = 0; i < 100; i++) {
      const pool = rollPool(5);
      for (const die of [pool.fable, ...pool.general]) {
        expect(Number.isInteger(die)).toBe(true);
        expect(die).toBeGreaterThanOrEqual(1);
        expect(die).toBeLessThanOrEqual(6);
      }
    }
  });
});

// Table rows for it.each. `why` names each case in the test output, and `&`
// (intersection) adds the extra columns each table needs.
type RollCase = {
  why: string;
  level: number;
  fabled: boolean;
  pool: RolledPool;
};

type OutcomeCase = RollCase & { expected: Outcome };

// findCritical's rules are covered in depth by the resolveOutcome tables
// below; these tests pin down its own contract, mainly the `undefined` case
// the UI will rely on to decide whether to offer the player a choice.
describe("findCritical", () => {
  it("returns the critical when there is one", () => {
    expect(findCritical({ fable: 1, general: [1, 4] }, 3, false)).toBe(
      "critical-failure",
    );
    expect(findCritical({ fable: 6, general: [5, 2] }, 3, true)).toBe(
      "critical-success",
    );
  });

  it("returns undefined for a roll with no critical", () => {
    expect(
      findCritical({ fable: 6, general: [6, 2] }, 3, false),
    ).toBeUndefined();
    expect(findCritical({ fable: 1, general: [4] }, 2, true)).toBeUndefined();
  });

  it("validates the pool, because the UI may call it directly", () => {
    expect(() => findCritical({ fable: 4, general: [] }, 3, false)).toThrow(
      "general dice",
    );
  });
});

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
      why: "level 2, Fable 1 with a general 2 is not a critical failure",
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
    {
      why: "level 0 lower die is 2",
      level: 0,
      fabled: false,
      pool: { fable: 2, general: [5] },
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
