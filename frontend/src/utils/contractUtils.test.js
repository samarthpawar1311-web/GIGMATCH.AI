import { describe, expect, it } from "vitest";
import { buildMilestones } from "./contractUtils.js";

const sumMilestoneAmounts = milestones =>
  milestones.reduce((sum, milestone) => {
    const amount = Number(milestone.amount.replace(/[^\d]/g, ""));
    return sum + amount;
  }, 0);

describe("buildMilestones", () => {
  it("allocates the stated pay across milestones exactly", () => {
    const milestones = buildMilestones({ stipend: "₹10,001 / day" });

    expect(sumMilestoneAmounts(milestones)).toBe(10001);
  });

  it('uses "To be agreed" when pay is missing', () => {
    const milestones = buildMilestones({});

    expect(milestones).toHaveLength(3);
    expect(milestones.map(milestone => milestone.amount)).toEqual([
      "To be agreed",
      "To be agreed",
      "To be agreed",
    ]);
  });

  it("uses the first number from a pay range", () => {
    const milestones = buildMilestones({ stipend: "₹1,200 - ₹1,800 / month" });

    expect(sumMilestoneAmounts(milestones)).toBe(1200);
  });
});
