import { describe, expect, it } from "vitest";
import { type Ability, type Character } from "./character";
import { validateCreation } from "./creation";

const silverTongue: Ability = {
  name: "Silver Tongue",
  description: "Talks their way past guards and gatekeepers.",
  type: "active",
};
const forgery: Ability = {
  name: "Forgery",
  description: "Copies any document or seal given time.",
  type: "active",
};
const quickHands: Ability = {
  name: "Quick Hands",
  description: "Lifts small items from pockets unnoticed.",
  type: "active",
};
const eyeForDetail: Ability = {
  name: "Eye for Detail",
  description: "An extra die when using Sense to spot a lie.",
  type: "passive",
};

const legal: Character = {
  name: "Wren",
  characterClass: "specialist",
  level: 1,
  skills: {
    strength: 0,
    agility: 1,
    endurance: 0,
    charisma: 2,
    intellect: 2,
    sense: 1,
    arcane: 1,
    pact: 0,
    inherent: 0,
  },
  maxDrives: { physical: 2, mental: 4, magical: 1 },
  fabled: ["charisma", "intellect"],
  abilities: [silverTongue, forgery, eyeForDetail],
};

// Copies the legal character with some skills changed.
function withSkills(changes: Partial<Character["skills"]>): Character {
  return { ...legal, skills: { ...legal.skills, ...changes } };
}

describe("validateCreation", () => {
  it("accepts a legal character", () => {
    expect(validateCreation(legal)).toEqual([]);
  });

  it.each<{ why: string; character: Character; expected: string[] }>([
    {
      why: "not level 1",
      character: { ...legal, level: 2 },
      expected: ["Start at level 1 (you have 2)."],
    },
    {
      why: "too many skill points",
      character: withSkills({ strength: 1 }),
      expected: ["Spend exactly 7 skill points (you have 8)."],
    },
    {
      why: "too few skill points",
      character: withSkills({ arcane: 0 }),
      expected: ["Spend exactly 7 skill points (you have 6)."],
    },
    {
      why: "a skill above 2, with the right total",
      character: withSkills({ charisma: 3, arcane: 0 }),
      expected: ["Give charisma 0 to 2 points (it has 3)."],
    },
    {
      why: "a negative skill that balances the total",
      character: withSkills({ strength: -1, endurance: 1 }),
      expected: ["Give strength 0 to 2 points (it has -1)."],
    },
    {
      why: "fractions of a skill point that balance the total",
      character: withSkills({ agility: 0.5, endurance: 0.5 }),
      expected: [
        "Give agility 0 to 2 points (it has 0.5).",
        "Give endurance 0 to 2 points (it has 0.5).",
      ],
    },
    {
      why: "too many drive points",
      character: {
        ...legal,
        maxDrives: { physical: 3, mental: 4, magical: 1 },
      },
      expected: ["Spend exactly 7 drive points (you have 8)."],
    },
    {
      why: "a negative drive that balances the total",
      character: {
        ...legal,
        maxDrives: { physical: 8, mental: 0, magical: -1 },
      },
      expected: ["Give magical 0 or more drives (it has -1)."],
    },
    {
      why: "only 1 fabled skill",
      character: { ...legal, fabled: ["charisma"] },
      expected: ["Choose exactly 2 fabled skills (you have 1)."],
    },
    {
      why: "3 fabled skills",
      character: { ...legal, fabled: ["charisma", "intellect", "sense"] },
      expected: ["Choose exactly 2 fabled skills (you have 3)."],
    },
    {
      why: "the same fabled skill twice",
      character: { ...legal, fabled: ["charisma", "charisma"] },
      expected: ["Your fabled skills must be different."],
    },
    {
      why: "only 2 abilities",
      character: { ...legal, abilities: [silverTongue, eyeForDetail] },
      expected: ["Choose exactly 3 abilities (you have 2)."],
    },
    {
      why: "4 abilities",
      character: { ...legal, abilities: [...legal.abilities, quickHands] },
      expected: ["Choose exactly 3 abilities (you have 4)."],
    },
    {
      why: "no passive ability",
      character: { ...legal, abilities: [silverTongue, forgery, quickHands] },
      expected: ["Make at least 1 ability passive."],
    },
    {
      why: "the same ability twice",
      character: { ...legal, abilities: [forgery, forgery, eyeForDetail] },
      expected: ["Your abilities must be different."],
    },
    {
      why: "the same ability name with different case and spacing",
      character: {
        ...legal,
        abilities: [forgery, { ...forgery, name: " forgery " }, eyeForDetail],
      },
      expected: ["Your abilities must be different."],
    },
    {
      why: "several broken rules, all reported",
      character: {
        ...withSkills({ strength: 2 }),
        maxDrives: { physical: 0, mental: 0, magical: 0 },
        fabled: [],
        abilities: [],
      },
      expected: [
        "Spend exactly 7 skill points (you have 9).",
        "Spend exactly 7 drive points (you have 0).",
        "Choose exactly 2 fabled skills (you have 0).",
        "Choose exactly 3 abilities (you have 0).",
        "Make at least 1 ability passive.",
      ],
    },
  ])("rejects $why", ({ character, expected }) => {
    expect(validateCreation(character)).toEqual(expected);
  });
});
