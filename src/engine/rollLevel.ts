export function rollLevel({
  skillPoints,
  drivesSpent = 0,
  bonusDice = 0,
  prepared = false,
}: {
  skillPoints: number;
  drivesSpent?: number;
  bonusDice?: number;
  prepared?: boolean;
}): number {
  let total = 0;
  for (const [name, value] of Object.entries({
    skillPoints,
    drivesSpent,
    bonusDice,
  })) {
    if (value < 0) {
      throw new Error(`Invalid roll level: ${name} cannot be negative`);
    }
    if (!Number.isInteger(value)) {
      throw new Error(`Invalid roll level: ${name} must be an integer`);
    }
    total += value;
  }
  return total + (prepared ? 1 : 0);
}
