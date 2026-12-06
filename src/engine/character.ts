import type { Category, Skill } from "./skills";

export type CharacterClass = "martial" | "specialist" | "caster" | "hybrid";

export type Character = {
  readonly name: string;
  readonly characterClass: CharacterClass;
  readonly level: number;
  readonly skills: Readonly<Record<Skill, number>>;
  readonly maxDrives: Readonly<Record<Category, number>>;
  readonly fabled: readonly Skill[];
};

// Every 3 drives in a category gives 1 resistance.
export function maxResistances(
  character: Character,
  category: Category,
): number {
  return Math.floor(character.maxDrives[category] / 3);
}
