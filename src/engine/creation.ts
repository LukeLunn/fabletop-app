import { type Character } from "./character";

// Rules: "Character Creation Summary" in docs/rules/Classes.md.
// Returns a message for every broken rule, so the player can fix them all.
// An empty list means the character is legal.
export function validateCreation(character: Character): string[] {
  const errors: string[] = [];

  if (character.level !== 1) {
    errors.push(`Start at level 1 (you have ${character.level}).`);
  }

  // Skills: each 0 to 2, and 7 in total.
  for (const [skill, points] of Object.entries(character.skills)) {
    if (!isWholeNumber(points) || points > 2) {
      errors.push(`Give ${skill} 0 to 2 points (it has ${points}).`);
    }
  }
  const skillTotal = sum(Object.values(character.skills));
  if (skillTotal !== 7) {
    errors.push(`Spend exactly 7 skill points (you have ${skillTotal}).`);
  }

  // Drives: no limit per category, but 7 in total.
  for (const [category, drives] of Object.entries(character.maxDrives)) {
    if (!isWholeNumber(drives)) {
      errors.push(`Give ${category} 0 or more drives (it has ${drives}).`);
    }
  }
  const driveTotal = sum(Object.values(character.maxDrives));
  if (driveTotal !== 7) {
    errors.push(`Spend exactly 7 drive points (you have ${driveTotal}).`);
  }

  // Fabled: exactly 2, with no repeats.
  const fabled = character.fabled;
  if (fabled.length !== 2) {
    errors.push(`Choose exactly 2 fabled skills (you have ${fabled.length}).`);
  }
  if (new Set(fabled).size !== fabled.length) {
    errors.push("Your fabled skills must be different.");
  }

  // Abilities: exactly 3, with at least 1 passive.
  const abilities = character.abilities;
  if (abilities.length !== 3) {
    errors.push(`Choose exactly 3 abilities (you have ${abilities.length}).`);
  }
  if (!abilities.some((ability) => ability.type === "passive")) {
    errors.push("Make at least 1 ability passive.");
  }

  // No repeated abilities. Names are tidied so "Forgery" and "forgery " match.
  const abilityNames = abilities.map((ability) =>
    ability.name.trim().toLowerCase(),
  );
  if (new Set(abilityNames).size !== abilityNames.length) {
    errors.push("Your abilities must be different.");
  }

  return errors;
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

// Rejects negatives and fractions, which could balance out a wrong total.
function isWholeNumber(value: number): boolean {
  return Number.isInteger(value) && value >= 0;
}
