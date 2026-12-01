export const CATEGORIES = Object.freeze([
  "physical",
  "mental",
  "magical",
] as const);
export type Category = (typeof CATEGORIES)[number];

export function isMagical(category: Category): boolean {
  return category === "magical";
}
