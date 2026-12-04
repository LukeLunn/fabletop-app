import { describe, it, expect } from "vitest";
import { type Recovery, recoveryFor } from "./recovery";
import { type Skill, getSkillCategory } from "./skills";
import { type Outcome } from "./dice";

describe("recoveryFor", () => {
  it("returns a roller-drive recovery in the physical category for a fabled total success", () => {
    const skill: Skill = "strength";
    const fabled = true;
    const outcome: Outcome = "total-success";
    const expectedCategory = getSkillCategory(skill);
    const expectedRecovery: Recovery = {
      kind: "roller-drive",
      category: expectedCategory,
    };

    expect(recoveryFor(outcome, skill, fabled)).toEqual(expectedRecovery);
  });
  it("returns a roller-drive recovery in the mental category for a fabled total success", () => {
    const skill: Skill = "charisma";
    const fabled = true;
    const outcome: Outcome = "total-success";
    const expectedCategory = getSkillCategory(skill);
    const expectedRecovery: Recovery = {
      kind: "roller-drive",
      category: expectedCategory,
    };

    expect(recoveryFor(outcome, skill, fabled)).toEqual(expectedRecovery);
  });
  it("returns a roller-drive recovery in the magical category for a fabled total success", () => {
    const skill: Skill = "arcane";
    const fabled = true;
    const outcome: Outcome = "total-success";
    const expectedCategory = getSkillCategory(skill);
    const expectedRecovery: Recovery = {
      kind: "roller-drive",
      category: expectedCategory,
    };

    expect(recoveryFor(outcome, skill, fabled)).toEqual(expectedRecovery);
  });
  it("returns none for a non-fabled total success", () => {
    const skill: Skill = "strength";
    const fabled = false;
    const outcome: Outcome = "total-success";
    const expectedRecovery: Recovery = { kind: "none" };

    expect(recoveryFor(outcome, skill, fabled)).toEqual(expectedRecovery);
  });
  it("returns party for a critical success", () => {
    const skill: Skill = "strength";
    const fabled = true;
    const outcome: Outcome = "critical-success";
    const expectedRecovery: Recovery = { kind: "party" };

    expect(recoveryFor(outcome, skill, fabled)).toEqual(expectedRecovery);
  });
  it.each(["critical-failure", "mixed-failure", "mixed-success"] as Outcome[])(
    "returns none for %s",
    (outcome) => {
      const skill: Skill = "strength";
      const fabled = true;
      const expectedRecovery: Recovery = { kind: "none" };

      expect(recoveryFor(outcome, skill, fabled)).toEqual(expectedRecovery);
    },
  );
});
