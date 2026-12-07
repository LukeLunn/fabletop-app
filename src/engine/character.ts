import type { Category, Skill } from "./skills";

export type CharacterClass = "martial" | "specialist" | "caster" | "hybrid";

// Kept as a list as well as a type, so the UI can show every option.
export const ABILITY_TYPES = Object.freeze([
  "passive",
  "active",
  "conditional",
  "limited-use",
  "reactive",
] as const);
export type AbilityType = (typeof ABILITY_TYPES)[number];

// Abilities are free text, judged by the GM. `type` is the main type, which
// also decides how the ability is shown.
export type Ability = {
  readonly name: string;
  readonly description: string;
  readonly type: AbilityType;
};

export type Character = {
  readonly name: string;
  readonly characterClass: CharacterClass;
  readonly level: number;
  readonly skills: Readonly<Record<Skill, number>>;
  readonly maxDrives: Readonly<Record<Category, number>>;
  readonly fabled: readonly Skill[];
  readonly abilities: readonly Ability[];
};

// Every 3 drives in a category gives 1 resistance.
export function maxResistances(
  character: Character,
  category: Category,
): number {
  return Math.floor(character.maxDrives[category] / 3);
}
