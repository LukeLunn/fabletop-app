import { getSkillCategory } from "./skills";
import type { Category, Skill } from "./skills";
import type { Outcome } from "./dice";

// What a roll earns. Limits, like drives already being full, are not checked here.
export type Recovery =
  | { kind: "none" }
  | { kind: "roller-drive"; category: Category } // the roller recovers 1 drive
  | { kind: "party" }; // every present player recovers 1 drive and removes 1 mark

export function recoveryFor(
  outcome: Outcome,
  skill: Skill,
  fabled: boolean,
): Recovery {
  // No default case, so TypeScript warns us if an outcome is missing.
  switch (outcome) {
    case "critical-failure":
    case "mixed-failure":
    case "mixed-success":
      return { kind: "none" };
    case "total-success":
      return fabled
        ? { kind: "roller-drive", category: getSkillCategory(skill) }
        : { kind: "none" };
    case "critical-success":
      return { kind: "party" };
  }
}
