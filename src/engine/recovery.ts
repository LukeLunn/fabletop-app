import { getSkillCategory } from "./skills";
import type { Category, Skill } from "./skills";
import type { Outcome } from "./dice";
export type Recovery =
  | { kind: "none" }
  | { kind: "roller-drive"; category: Category }
  | { kind: "party" };

export function recoveryFor(
  outcome: Outcome,
  skill: Skill,
  fabled: boolean,
): Recovery {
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
