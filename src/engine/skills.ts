// `as const` keeps the literal strings ("physical", not string), which is what
// lets us derive the Category union below. Object.freeze stops runtime edits.
export const CATEGORIES = Object.freeze([
  "physical",
  "mental",
  "magical",
] as const);
export type Category = (typeof CATEGORIES)[number];

export function isMagical(category: Category): boolean {
  return category === "magical";
}

// Object.freeze is shallow, so each inner object is frozen too. `satisfies`
// checks every entry has a valid category without widening the literal types.
export const SKILLS = Object.freeze({
  strength: Object.freeze({ category: "physical" }),
  agility: Object.freeze({ category: "physical" }),
  endurance: Object.freeze({ category: "physical" }),
  charisma: Object.freeze({ category: "mental" }),
  intellect: Object.freeze({ category: "mental" }),
  sense: Object.freeze({ category: "mental" }),
  arcane: Object.freeze({ category: "magical" }),
  pact: Object.freeze({ category: "magical" }),
  inherent: Object.freeze({ category: "magical" }),
} as const satisfies Record<string, { category: Category }>);
export type Skill = keyof typeof SKILLS;

// Safe cast: SKILLS is a frozen object literal, so its keys are exactly Skill.
// (Object.keys always returns string[], because TS objects may have extra keys.)
export const SKILL_NAMES = Object.freeze(Object.keys(SKILLS) as Skill[]);

export function getSkillCategory(skill: Skill): Category {
  return SKILLS[skill].category;
}
