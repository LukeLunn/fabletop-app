export type Category = "physical" | "mental" | "magical";

export function isMagical(category: Category): boolean {
  return category === "magical";
}
