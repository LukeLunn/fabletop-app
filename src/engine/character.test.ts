import { describe, it, expect } from "vitest";
import { maxResistances, type Character } from "./character";

describe("maxResistances", () => {
  it("calculates resistances correctly for a character with drives split 4, 3, and 0", () => {
    const tank: Character = {
      name: "bran",
      characterClass: "martial",
      level: 3,
      skills: {
        strength: 2,
        agility: 1,
        endurance: 3,
        charisma: 0,
        intellect: 0,
        sense: 2,
        arcane: 0,
        pact: 0,
        inherent: 0,
      },
      maxDrives: {
        physical: 4,
        mental: 3,
        magical: 0,
      },
      fabled: ["strength", "endurance"],
      abilities: [],
    };

    expect(maxResistances(tank, "physical")).toBe(1);
    expect(maxResistances(tank, "mental")).toBe(1);
    expect(maxResistances(tank, "magical")).toBe(0);
  });

  it("calculates resistances correctly for a character with drives split 1, 2, and 6", () => {
    const mage: Character = {
      name: "lyra",
      characterClass: "caster",
      level: 3,
      skills: {
        strength: 0,
        agility: 1,
        endurance: 1,
        charisma: 1,
        intellect: 3,
        sense: 1,
        arcane: 3,
        pact: 0,
        inherent: 0,
      },
      maxDrives: {
        physical: 1,
        mental: 2,
        magical: 6,
      },
      fabled: ["intellect", "arcane"],
      abilities: [],
    };

    expect(maxResistances(mage, "physical")).toBe(0);
    expect(maxResistances(mage, "mental")).toBe(0);
    expect(maxResistances(mage, "magical")).toBe(2);
  });
});
