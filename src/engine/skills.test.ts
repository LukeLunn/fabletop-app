import { describe, expect, it } from "vitest";
import {
  isMagical,
  type Category,
  CATEGORIES,
  getSkillCategory,
  type Skill,
  SKILLS,
  SKILL_NAMES,
} from "./skills";

// The "cannot be modified" tests check two layers: @ts-expect-error proves the
// compiler rejects the edit (tsc fails if there is no error), and toThrow
// proves Object.freeze blocks it at runtime, where types no longer exist.

describe("CATEGORIES", () => {
  it("contains the expected categories", () => {
    expect(CATEGORIES).toEqual(["physical", "mental", "magical"]);
  });
  it("cannot be modified at runtime", () => {
    expect(() => {
      // @ts-expect-error: CATEGORIES is readonly, so the compiler must reject push
      CATEGORIES.push("newCategory");
    }).toThrow(TypeError);
  });
});

describe("isMagical", () => {
  it("returns true for magical category", () => {
    const magical: Category = "magical";
    expect(isMagical(magical)).toBe(true);
  });
  it("returns false for non-magical categories", () => {
    const physical: Category = "physical";
    const mental: Category = "mental";
    expect(isMagical(physical)).toBe(false);
    expect(isMagical(mental)).toBe(false);
  });
});

describe("SKILLS", () => {
  it("cannot be modified at runtime", () => {
    expect(() => {
      // @ts-expect-error: SKILLS is readonly, so the compiler must reject assignment
      SKILLS.strength = { category: "magical" as const };
    }).toThrow(TypeError);
  });
  it("has three skills per category", () => {
    const categoryCounts: Record<Category, number> = {
      physical: 0,
      mental: 0,
      magical: 0,
    };
    for (const skill of SKILL_NAMES) {
      const category = SKILLS[skill].category;
      categoryCounts[category]++;
    }
    expect(categoryCounts.physical).toBe(3);
    expect(categoryCounts.mental).toBe(3);
    expect(categoryCounts.magical).toBe(3);
  });
  // Separate test because freeze is shallow: freezing SKILLS alone would
  // still let the inner objects change.
  it("skill categories are frozen", () => {
    expect(() => {
      // @ts-expect-error: skill categories are readonly, so the compiler must reject assignment
      SKILLS.strength.category = "magical";
    }).toThrow(TypeError);
  });
});

describe("getSkillCategory", () => {
  it("returns the correct category for every skill", () => {
    // Record<Skill, Category> makes the compiler insist every skill is listed.
    const expectedSkills: Record<Skill, Category> = {
      strength: "physical",
      agility: "physical",
      endurance: "physical",
      charisma: "mental",
      intellect: "mental",
      sense: "mental",
      arcane: "magical",
      pact: "magical",
      inherent: "magical",
    };
    for (const skill of SKILL_NAMES) {
      expect(getSkillCategory(skill)).toBe(expectedSkills[skill]);
    }
  });
});

describe("SKILL_NAMES", () => {
  it("lists all nine skills in order", () => {
    expect(SKILL_NAMES).toEqual([
      "strength",
      "agility",
      "endurance",
      "charisma",
      "intellect",
      "sense",
      "arcane",
      "pact",
      "inherent",
    ]);
  });
  it("cannot be modified at runtime", () => {
    expect(() => {
      // @ts-expect-error: SKILL_NAMES is readonly, so the compiler must reject push
      SKILL_NAMES.push("newSkill");
    }).toThrow(TypeError);
  });
});
