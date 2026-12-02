export type DieFace = 1 | 2 | 3 | 4 | 5 | 6;
export type Outcome =
  | "critical-success"
  | "total-success"
  | "mixed-success"
  | "mixed-failure"
  | "critical-failure";
export type RolledPool = {
  readonly fable: DieFace;
  readonly general: readonly DieFace[];
};

export function highest(pool: RolledPool): number {
  return Math.max(pool.fable, ...pool.general);
}

export function lowest(pool: RolledPool): number {
  return Math.min(pool.fable, ...pool.general);
}

export function resolveOutcome(
  pool: RolledPool,
  level: number,
  fabled: boolean,
  chosen?: DieFace,
): Outcome {
  // Error checking before proceeding.

  // level must be a non-negative integer
  if (!Number.isInteger(level) || level < 0) {
    throw new Error(`Invalid roll level: ${level}`);
  }

  // The Fable Die is guaranteed by the type, so only the general dice need
  // checking: 1 at level 0, otherwise level - 1.
  const needed = level === 0 ? 1 : level - 1;
  if (pool.general.length !== needed) {
    throw new Error(
      `Level ${level} needs ${needed} general dice, got ${pool.general.length}`,
    );
  }

  // Criticals and level 0 come first and ignore `chosen`: they always stand.
  if (level === 0) {
    return outcomeFromResult(lowest(pool));
  }

  // Critical failure. Level 1: the Fable Die is 1.
  if (level === 1 && pool.fable === 1) {
    return "critical-failure";
  }

  // Critical failure. Level 2+: the Fable Die AND a general die are 1.
  if (level >= 2 && pool.fable === 1 && pool.general.includes(1)) {
    return "critical-failure";
  }

  // Critical success. Fabled, level 2+, Fable Die 6 and a general 5 or 6.
  if (fabled) {
    if (
      level >= 2 &&
      pool.fable === 6 &&
      (pool.general.includes(5) || pool.general.includes(6))
    ) {
      return "critical-success";
    }
  }

  // chosen must be a valid die in the pool, if provided, throw error if not.
  if (chosen !== undefined) {
    if (chosen !== pool.fable && !pool.general.includes(chosen)) {
      throw new Error(
        `Chosen die ${chosen} is not in the rolled pool: ${JSON.stringify(
          pool,
        )}`,
      );
    }
  }

  // No critical: the result is the player's chosen die, or by default the
  // highest die.
  const result = chosen ?? highest(pool);

  return outcomeFromResult(result);
}

// Maps a result die to its outcome. A 1 is a critical failure: this covers
// level 0 (any 1 is the lower die) and a player choosing a 1.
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
