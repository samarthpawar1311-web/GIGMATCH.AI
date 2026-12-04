import { describe, expect, it } from "vitest";
import {
  buildCorpusIdfMap,
  calculateWeightedScore,
  computeTfIdfCosine,
  evaluateCandidateForJob,
  rankCandidatesForJob,
} from "../../frontend/src/utils/matchingEngine.js";

describe("matching engine regression tests", () => {
  it("normalizes custom weights and reports the breakdown", () => {
    const result = calculateWeightedScore({
      skillsScore: 80,
      expScore: 60,
      locScore: 40,
      availScore: 20,
      ratingScore: 10,
      pastPerfScore: 0,
      customWeights: {
        skills: 2,
        experience: 1,
        location: 1,
        availability: 0,
        rating: 0,
        pastPerf: 0,
      },
    });

    expect(result.total).toBe(65);
    expect(result.tier).toBe("Possible Match");
    expect(result.weightsUsed).toEqual({
      skills: 50,
      experience: 25,
      location: 25,
      availability: 0,
      rating: 0,
      pastPerf: 0,
    });
    expect(result.breakdown).toEqual({
      ptsSkills: 40,
      ptsExp: 15,
      ptsLoc: 10,
      ptsAvail: 0,
      ptsRating: 0,
      ptsPastPerf: 0,
    });
  });

  it("matches skills case-insensitively and explains its score", () => {
    const result = evaluateCandidateForJob(
      {
        categoryId: "it_software",
        skills: ["Welding"],
        experienceYears: 3,
        location: "Pune",
        availability: "Immediate",
        rating: 4.5,
        completedGigs: 2,
        verified: true,
      },
      {
        categoryId: "it_software",
        skillsRequired: ["welding"],
        experienceRequired: 2,
        location: "Pune",
        shift: "Day",
      },
    );

    expect(result.total).toBeGreaterThanOrEqual(0);
    expect(result.total).toBeLessThanOrEqual(100);
    expect(result.reasons.some(reason => reason.includes("Skills Match (100%)"))).toBe(true);
    expect(result.reasons.some(reason => reason.includes("Same vicinity"))).toBe(true);
  });

  it("weights rare skills higher via corpus IDF and boosts resume/description matches", () => {
    const job = {
      id: "job-k8s",
      title: "Cloud Platform Engineer",
      categoryId: "it_software",
      skillsRequired: ["Kubernetes", "Communication"],
      description: "Deploy Kubernetes clusters, Helm charts, and Terraform pipelines on AWS.",
      experienceRequired: 2,
      location: "Pune",
      shift: "Day",
    };

    const genericOtherJobs = [
      { title: "Support Executive", skillsRequired: ["Communication"], description: "Team communication and reporting" },
      { title: "Sales Associate", skillsRequired: ["Communication"], description: "Client communication and CRM" },
      { title: "Operations Lead", skillsRequired: ["Communication"], description: "Stakeholder communication" },
    ];

    const rareSpecialist = {
      id: "cand-rare",
      categoryId: "it_software",
      skills: ["Kubernetes"],
      resumeSkills: ["Terraform", "Helm"],
      resumeData: { summary: "Built production Kubernetes clusters with Helm charts and Terraform on AWS." },
      experienceYears: 3,
      location: "Pune",
      availability: "Immediate",
      rating: 4.5,
      completedGigs: 2,
      verified: true,
    };

    const commonSkillOnly = {
      id: "cand-common",
      categoryId: "it_software",
      skills: ["Communication"],
      resumeData: { summary: "Strong communication and stakeholder management skills." },
      experienceYears: 3,
      location: "Pune",
      availability: "Immediate",
      rating: 4.5,
      completedGigs: 2,
      verified: true,
    };

    const idfMap = buildCorpusIdfMap([job, ...genericOtherJobs], [rareSpecialist, commonSkillOnly]);
    const simRare = computeTfIdfCosine(job, rareSpecialist, idfMap);
    const simCommon = computeTfIdfCosine(job, commonSkillOnly, idfMap);

    expect(simRare.similarity).toBeGreaterThan(simCommon.similarity);
    expect(simRare.matchedTerms).toContain("kubernetes");

    const ranked = rankCandidatesForJob([commonSkillOnly, rareSpecialist], job, null, idfMap);
    expect(ranked[0].id).toBe("cand-rare");
    expect(ranked[0].currentJobTfidfSimilarity).toBeGreaterThan(ranked[1].currentJobTfidfSimilarity);
    expect(ranked[0].currentJobMetrics.skillsScore).toBeGreaterThan(ranked[1].currentJobMetrics.skillsScore);
  });

  it("matches description and resume text via TF-IDF even without exact skillsRequired array overlap", () => {
    const job = {
      title: "CNC Machine Operator",
      categoryId: "construction_trades",
      skillsRequired: [],
      description: "Operate 5-axis CNC milling machines and read AutoCAD blueprints.",
      experienceRequired: 2,
      location: "Pune",
      shift: "Day",
    };

    const strongResumeMatch = evaluateCandidateForJob(
      {
        categoryId: "construction_trades",
        skills: [],
        resumeData: { summary: "5 years operating 5-axis CNC milling machines and reading AutoCAD blueprints." },
        experienceYears: 2,
        location: "Pune",
        availability: "Immediate",
        rating: 4.5,
        completedGigs: 3,
      },
      job
    );

    const unrelatedCandidate = evaluateCandidateForJob(
      {
        categoryId: "construction_trades",
        skills: [],
        resumeData: { summary: "Experienced retail cashier and inventory billing clerk." },
        experienceYears: 2,
        location: "Pune",
        availability: "Immediate",
        rating: 4.5,
        completedGigs: 3,
      },
      job
    );

    expect(strongResumeMatch.tfidfSimilarity).toBeGreaterThan(0.2);
    expect(strongResumeMatch.metrics.skillsScore).toBeGreaterThan(unrelatedCandidate.metrics.skillsScore);
    expect(strongResumeMatch.reasons.some(r => r.includes("TF-IDF Cosine"))).toBe(true);
  });
});
