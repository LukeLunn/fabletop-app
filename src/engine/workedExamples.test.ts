import { expect, it } from "vitest";
import { resolveOutcome, type Outcome, type RolledPool } from "./dice";
import { recoveryFor, type Recovery } from "./recovery";
import { rollLevel } from "./rollLevel";
import { type Skill } from "./skills";

// Every skill roll from the two fights in docs/rules/Combat.md, in order.
// The expected answers come from the story, so the rules and code check each other.
type Example = {
  why: string;
  skill: Skill;
  skillPoints: number;
  drivesSpent?: number;
  fabled: boolean;
  pool: RolledPool;
  outcome: Outcome;
  recovery: Recovery;
};

it.each<Example>([
  // Goblins in a tunnel system
  {
    why: "Fighter holds the tunnel",
    skill: "strength",
    skillPoints: 2,
    drivesSpent: 2,
    fabled: true,
    pool: { fable: 1, general: [3, 5, 6] },
    outcome: "total-success",
    recovery: { kind: "roller-drive", category: "physical" },
  },
  {
    why: "Magician blinds the goblins",
    skill: "arcane",
    skillPoints: 2,
    drivesSpent: 1,
    fabled: true,
    pool: { fable: 5, general: [3, 3] },
    outcome: "mixed-success",
    recovery: { kind: "none" },
  },
  {
    why: "Archer shoots the goblin archers",
    skill: "agility",
    skillPoints: 2,
    drivesSpent: 2,
    fabled: true,
    pool: { fable: 6, general: [3, 4, 1] },
    outcome: "total-success",
    recovery: { kind: "roller-drive", category: "physical" },
  },
  {
    why: "Magician frenzies two goblins",
    skill: "arcane",
    skillPoints: 2,
    drivesSpent: 2,
    fabled: true,
    pool: { fable: 2, general: [2, 5, 6] },
    outcome: "total-success",
    recovery: { kind: "roller-drive", category: "magical" },
  },
  {
    why: "Archer cannot get a clear shot",
    skill: "agility",
    skillPoints: 2,
    fabled: true,
    pool: { fable: 1, general: [2] },
    outcome: "mixed-failure",
    recovery: { kind: "none" },
  },
  {
    why: "Fighter finishes the last two goblins",
    skill: "strength",
    skillPoints: 2,
    fabled: true,
    pool: { fable: 6, general: [2] },
    outcome: "total-success",
    recovery: { kind: "roller-drive", category: "physical" },
  },

  // Vampire in a ruined church
  {
    why: "Magician turns too slowly",
    skill: "agility",
    skillPoints: 0,
    fabled: false,
    pool: { fable: 1, general: [1] },
    outcome: "critical-failure",
    recovery: { kind: "none" },
  },
  {
    why: "Archer reaches the holy water",
    skill: "agility",
    skillPoints: 2,
    drivesSpent: 1,
    fabled: true,
    pool: { fable: 2, general: [1, 5] },
    outcome: "mixed-success",
    recovery: { kind: "none" },
  },
  {
    why: "Fighter runs for the altar, before the reroll",
    skill: "strength",
    skillPoints: 2,
    drivesSpent: 1,
    fabled: true,
    pool: { fable: 3, general: [2, 2] },
    outcome: "mixed-failure",
    recovery: { kind: "none" },
  },
  {
    why: "Fighter rerolls without the drive",
    skill: "strength",
    skillPoints: 2,
    fabled: true,
    pool: { fable: 1, general: [4] },
    outcome: "mixed-success",
    recovery: { kind: "none" },
  },
  {
    why: "Archer resists the charm",
    skill: "charisma",
    skillPoints: 1,
    drivesSpent: 3,
    fabled: false,
    pool: { fable: 2, general: [2, 2, 6] },
    outcome: "total-success",
    recovery: { kind: "none" },
  },
  {
    why: "Archer throws the holy water",
    skill: "agility",
    skillPoints: 2,
    drivesSpent: 2,
    fabled: true,
    pool: { fable: 6, general: [4, 2, 3] },
    outcome: "total-success",
    recovery: { kind: "roller-drive", category: "physical" },
  },
  {
    why: "Fighter is hit by the vampire",
    skill: "strength",
    skillPoints: 2,
    drivesSpent: 1,
    fabled: true,
    pool: { fable: 2, general: [1, 3] },
    outcome: "mixed-failure",
    recovery: { kind: "none" },
  },
  {
    why: "Fighter lands the final blow",
    skill: "strength",
    skillPoints: 2,
    drivesSpent: 3,
    fabled: true,
    pool: { fable: 6, general: [3, 2, 2, 6] },
    outcome: "critical-success",
    recovery: { kind: "party" },
  },
])("$why: $outcome", (example) => {
  const { skill, skillPoints, drivesSpent, fabled, pool } = example;

  const level = rollLevel({ skillPoints, drivesSpent });
  const outcome = resolveOutcome(pool, level, fabled);
  const recovery = recoveryFor(outcome, skill, fabled);

  expect(outcome).toBe(example.outcome);
  expect(recovery).toEqual(example.recovery);
});
