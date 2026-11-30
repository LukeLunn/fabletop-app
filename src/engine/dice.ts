export function highest(dice: number[]): number {
  if (dice.length === 0) {
    throw new Error("No dice rolled");
  }
  return Math.max(...dice);
}
