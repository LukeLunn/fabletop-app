// Rules: docs/rules/Skills and Rolling.md
//
// "Level" means the roll level (base skill + drives + other effects), not the
// character's skill points. Level 0 is special: it rolls 2 dice and takes the
// lower, so pool size alone cannot tell you the level. That is why most
// functions take `level` as well as the pool.

// A literal union, so the compiler rejects impossible faces like 7.
export type DieFace = 1 | 2 | 3 | 4 | 5 | 6;
export type Outcome =
  | "critical-success"
  | "total-success"
  | "mixed-success"
  | "mixed-failure"
  | "critical-failure";
// The Fable Die is its own field, not general[0], because criticals depend on
// which die is the Fable Die. A separate field makes it impossible to lose.
export type RolledPool = {
  readonly fable: DieFace;
  readonly general: readonly DieFace[];
};

// `random` is injected (defaulting to Math.random) so tests can pass a fake
// source and get predictable dice. Same idea as passing an RNG in Python.
export function rollDie(random: () => number = Math.random): DieFace {
  // Safe cast: Math.random() returns a number in [0, 1), so multiplying by
  // 6 gives [0, 6), and Math.floor gives {0, 1, 2, 3, 4, 5}. Adding 1 gives
  // {1, 2, 3, 4, 5, 6}.
  return (Math.floor(random() * 6) + 1) as DieFace;
}

export function generalDiceFor(level: number): number {
  // level must be a non-negative integer
  if (!Number.isInteger(level) || level < 0) {
    throw new Error(`Invalid roll level: ${level}`);
  }
  // Level 0 rolls 2 dice (Fable + 1 general) and takes the lower. Otherwise
  // the Fable Die is one of the `level` dice, so general dice = level - 1.
  return level === 0 ? 1 : level - 1;
}

export function rollPool(
  level: number,
  random: () => number = Math.random,
): RolledPool {
  const numGeneralDice = generalDiceFor(level); // validate before rolling
  // The Fable Die is rolled first so the order of random values is fixed,
  // which lets tests say exactly which value becomes the Fable Die.
  const fableDie = rollDie(random);
  return {
    fable: fableDie,
    // Wrapped in an arrow: Array.from's mapper is called with (undefined,
    // index), and we must not let those arguments reach rollDie.
    general: Array.from({ length: numGeneralDice }, () => rollDie(random)),
  };
}

export function highest(pool: RolledPool): number {
  return Math.max(pool.fable, ...pool.general);
}

export function lowest(pool: RolledPool): number {
  return Math.min(pool.fable, ...pool.general);
}

// The subset of Outcome that a critical can be. Derived with Extract, so it
// stays in sync if Outcome ever changes.
export type Critical = Extract<
  Outcome,
  "critical-success" | "critical-failure"
>;

// Throws if the pool has the wrong number of general dice for the level. The
// Fable Die is guaranteed by the type, so only the general dice need checking.
function assertValidPool(pool: RolledPool, level: number): void {
  const needed = generalDiceFor(level); // also validates the level itself
  if (pool.general.length !== needed) {
    throw new Error(
      `Level ${level} needs ${needed} general dice, got ${pool.general.length}`,
    );
  }
}

// Returns the critical result of a roll, or undefined if there is none.
// Criticals depend only on the dice, never on the player's choice. It is a
// separate, exported function so criticals are always checked before any
// choice, and so the UI can ask "is there a choice to offer?" (undefined).
export function findCritical(
  pool: RolledPool,
  level: number,
  fabled: boolean,
): Critical | undefined {
  assertValidPool(pool, level);

  const fableIsOne = pool.fable === 1;
  const generalHasOne = pool.general.includes(1);

  // Critical failure. Level 0: any die is 1. Level 1: the Fable Die is 1.
  // Level 2+: the Fable Die AND a general die are 1.
  if (level === 0 && (fableIsOne || generalHasOne)) {
    return "critical-failure";
  }
  if (level === 1 && fableIsOne) {
    return "critical-failure";
  }
  if (level >= 2 && fableIsOne && generalHasOne) {
    return "critical-failure";
  }

  // Critical success. Fabled, level 2+, Fable Die 6 and a general 5 or 6.
  if (
    fabled &&
    level >= 2 &&
    pool.fable === 6 &&
    pool.general.some((d) => d >= 5)
  ) {
    return "critical-success";
  }

  return undefined;
}

// `chosen` is optional: leaving it out means the player takes the highest die.
export function resolveOutcome(
  pool: RolledPool,
  level: number,
  fabled: boolean,
  chosen?: DieFace,
): Outcome {
  // 1. Criticals always stand, whatever was chosen. findCritical also
  //    validates the level and pool, so everything below can trust them.
  const critical = findCritical(pool, level, fabled);
  if (critical !== undefined) {
    return critical;
  }

  // 2. Level 0 must take the lower die, so any choice is ignored.
  if (level === 0) {
    return outcomeFromResult(lowest(pool));
  }

  // 3. A chosen die must actually be in the pool.
  if (
    chosen !== undefined &&
    chosen !== pool.fable &&
    !pool.general.includes(chosen)
  ) {
    throw new Error(
      `Chosen die ${chosen} is not in the rolled pool: ${JSON.stringify(pool)}`,
    );
  }

  // 4. The result is the chosen die, or by default the highest. `??` (not
  //    `||`) so only undefined falls back.
  return outcomeFromResult(chosen ?? highest(pool));
}

// Maps a result die to its outcome. Once criticals are handled, a 1 can only
// arrive here if the player chose it, which is a critical failure. The final
// return is unconditional so TypeScript knows every path returns an Outcome.
export function outcomeFromResult(result: number): Outcome {
  if (result === 6) {
    return "total-success";
  } else if (result === 4 || result === 5) {
    return "mixed-success";
  } else if (result === 2 || result === 3) {
    return "mixed-failure";
  }
  return "critical-failure";
}
