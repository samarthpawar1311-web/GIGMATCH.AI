import { describe, expect, it } from "vitest";
import { WORKFORCE_CATEGORIES } from "../data/categories.js";
import { calculateWeightedScore, evaluateCandidateForJob } from "./matchingEngine.js";

describe("calculateWeightedScore", () => {
  it.each(WORKFORCE_CATEGORIES)("normalizes $id category weights to about 100%", (category) => {
    const { weightsUsed } = calculateWeightedScore({ categoryId: category.id });
    const weightTotal = Object.values(weightsUsed).reduce((sum, weight) => sum + weight, 0);

    expect(weightTotal).toBeGreaterThanOrEqual(99);
    expect(weightTotal).toBeLessThanOrEqual(101);
  });

  it("keeps the calculated score between 0 and 100", () => {
    const lowScore = calculateWeightedScore({
      skillsScore: 0,
      expScore: 0,
      locScore: 0,
      availScore: 0,
      ratingScore: 0,
      pastPerfScore: 0,
    });
    const highScore = calculateWeightedScore({
      skillsScore: 100,
      expScore: 100,
      locScore: 100,
      availScore: 100,
      ratingScore: 100,
      pastPerfScore: 100,
    });

    expect(lowScore.total).toBeGreaterThanOrEqual(0);
    expect(highScore.total).toBeLessThanOrEqual(100);
  });
});

describe("evaluateCandidateForJob", () => {
  it("keeps unrated new workers unrated and applies the neutral score", () => {
    const candidate = {
      skills: [],
      experienceYears: 0,
      location: "Bengaluru",
      availability: "",
      completedGigs: 0,
      verified: false,
    };

    const result = evaluateCandidateForJob(candidate, {
      categoryId: "general",
      skillsRequired: ["Cleaning"],
      experienceRequired: "1 year",
      location: "Bengaluru",
    });

    expect(candidate.rating).toBeUndefined();
    expect(result.metrics.ratingScore).toBe(70);
    expect(result.reasons).toContain(
      "Client Rating: Unrated / New candidate profile (neutral baseline applied)."
    );
  });

  it("scores location matches, remote work, metro hubs, and other locations as documented", () => {
    const job = {
      categoryId: "it_software",
      skillsRequired: [],
      experienceRequired: 1,
      location: "Bengaluru",
    };
    const evaluateLocation = location =>
      evaluateCandidateForJob({ location, experienceYears: 1 }, job).metrics.locScore;

    expect(evaluateLocation("Bengaluru")).toBe(100);
    expect(evaluateLocation("Remote")).toBe(100);
    expect(evaluateLocation("Chennai")).toBe(85);
    expect(evaluateLocation("Small Town")).toBe(70);
  });

  it("scores experience against the stated requirement", () => {
    const job = {
      categoryId: "it_software",
      skillsRequired: [],
      experienceRequired: "2 years",
      location: "Remote",
    };

    const meetsRequirement = evaluateCandidateForJob({ experienceYears: 2 }, job);
    const belowRequirement = evaluateCandidateForJob({ experienceYears: 1.5 }, job);

    expect(meetsRequirement.metrics.expScore).toBe(95);
    expect(meetsRequirement.reasons.some(reason => reason.includes("Fully meets requirement"))).toBe(true);
    expect(belowRequirement.metrics.expScore).toBe(71);
    expect(belowRequirement.reasons.some(reason => reason.includes("Close to desired threshold"))).toBe(true);
  });

  it("uses the selected job's category weights consistently", () => {
    const job = {
      categoryId: "construction",
      skillsRequired: ["Welding"],
      experienceRequired: 2,
      location: "Pune",
    };
    const first = evaluateCandidateForJob({ skills: ["Welding"], location: "Pune" }, job);
    const second = evaluateCandidateForJob({ skills: [], location: "Remote" }, job);

    expect(first.categoryId).toBe("construction");
    expect(second.categoryId).toBe("construction");
    expect(first.weightsUsed).toEqual(second.weightsUsed);
  });

  it.each(WORKFORCE_CATEGORIES)("keeps $id candidate scores within 0–100", category => {
    const result = evaluateCandidateForJob(
      {
        skills: [],
        experienceYears: 0,
        location: "Unknown",
        availability: "",
        completedGigs: 0,
        verified: false,
      },
      {
        categoryId: category.id,
        skillsRequired: ["Not held"],
        experienceRequired: 2,
        location: "Bengaluru",
      }
    );

    expect(result.total).toBeGreaterThanOrEqual(0);
    expect(result.total).toBeLessThanOrEqual(100);
  });
});
