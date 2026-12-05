import { describe, expect, it, vi } from "vitest";
import { createRepository } from "../server/db/repository.js";
import {
  buildCompanyCategoryBreakdown,
  filterApplicationRowsByCategory
} from "../../frontend/src/utils/categoryBreakdown.js";

describe("Business Portal category-first applicant management", () => {
  const registeredDomains = ["facility", "healthcare", "hospitality", "it_software", "logistics"];

  const companyJobs = [
    { id: "JOB-FAC-1", categoryId: "facility", title: "Security Guard" },
    { id: "JOB-FAC-2", categoryId: "facility", title: "Facility Supervisor" },
    { id: "JOB-HLT-1", categoryId: "healthcare", title: "Patient Caregiver" },
    { id: "JOB-HSP-1", categoryId: "hospitality", title: "Kitchen Steward" },
    { id: "JOB-IT-1", categoryId: "it_software", title: "Support Engineer" }
  ];

  // Note: W-1 applies to BOTH Facility jobs (testing Total Applications vs Unique Candidates)
  // and W-3 has profile categoryId="general" while applying to IT ("it_software") to prove
  // filtering uses applied job category rather than candidate profile category.
  const applications = [
    { id: "APP-1", jobId: "JOB-FAC-1", candidateId: "W-1", status: "shortlisted" },
    { id: "APP-2", jobId: "JOB-FAC-2", candidateId: "W-1", status: "applied" },
    { id: "APP-3", jobId: "JOB-FAC-1", candidateId: "W-2", status: "hired" },
    { id: "APP-4", jobId: "JOB-HLT-1", candidateId: "W-4", status: "selected" },
    { id: "APP-5", jobId: "JOB-IT-1", candidateId: "W-3", status: "shortlisted" },
    // Duplicate app id and cross-company job app must both be ignored
    { id: "APP-5", jobId: "JOB-IT-1", candidateId: "W-3", status: "shortlisted" },
    { id: "APP-OTHER", jobId: "JOB-OTHER-CO", candidateId: "W-99", status: "applied" }
  ];

  it("builds dynamic category cards only for categories with posted jobs and counts unique vs total applications accurately", () => {
    const breakdown = buildCompanyCategoryBreakdown({
      registeredDomains,
      jobs: companyJobs,
      applications
    });

    // logistics has 0 jobs so it should not appear as a job-category card; hospitality has 1 job & 0 applicants
    expect(breakdown.map(b => b.id)).toEqual(["facility", "healthcare", "hospitality", "it_software"]);

    const facility = breakdown.find(b => b.id === "facility");
    expect(facility).toMatchObject({
      name: "Facility Management",
      jobCount: 2,
      totalApplications: 3,
      uniqueCandidates: 2,
      shortlistedCount: 1,
      selectedCount: 0,
      hiredCount: 1,
      selectedOrHiredCount: 1
    });

    const healthcare = breakdown.find(b => b.id === "healthcare");
    expect(healthcare).toMatchObject({
      name: "Healthcare & Caregiving",
      jobCount: 1,
      totalApplications: 1,
      uniqueCandidates: 1,
      shortlistedCount: 0,
      selectedOrHiredCount: 1
    });

    const hospitality = breakdown.find(b => b.id === "hospitality");
    expect(hospitality).toMatchObject({
      name: "Hospitality & Food Services",
      jobCount: 1,
      totalApplications: 0,
      uniqueCandidates: 0,
      shortlistedCount: 0,
      selectedOrHiredCount: 0
    });

    const itCard = breakdown.find(b => b.id === "it_software");
    expect(itCard).toMatchObject({
      name: "IT & Software Engineering",
      jobCount: 1,
      totalApplications: 1,
      uniqueCandidates: 1,
      shortlistedCount: 1,
      selectedOrHiredCount: 0
    });
  });

  it("hides all applicants by default and when returning to All Categories, while filtering strictly by selected job category", () => {
    const rows = [
      {
        application: applications[0],
        candidate: { id: "W-1", name: "Aarav", categoryId: "facility", skills: ["Patrolling"], experienceYears: 3 },
        job: companyJobs[0],
        jobCategoryId: "facility",
        jobCategoryName: "Facility Management",
        score: 91
      },
      {
        application: applications[3],
        candidate: { id: "W-4", name: "Meera", categoryId: "healthcare", skills: ["Nursing"], experienceYears: 4 },
        job: companyJobs[2],
        jobCategoryId: "healthcare",
        jobCategoryName: "Healthcare & Caregiving",
        score: 88
      },
      {
        application: applications[4],
        candidate: { id: "W-3", name: "Rohan", categoryId: "general", skills: ["Helpdesk"], experienceYears: 2 },
        job: companyJobs[4],
        jobCategoryId: "it_software",
        jobCategoryName: "IT & Software Engineering",
        score: 84
      }
    ];

    // Default overview (selectedCategory = null): hidden
    expect(filterApplicationRowsByCategory({ rows, selectedCategory: null })).toEqual([]);

    // Click Facility Management -> only Facility applicants
    const facRows = filterApplicationRowsByCategory({ rows, selectedCategory: "facility" });
    expect(facRows.map(r => r.candidate.id)).toEqual(["W-1"]);

    // Click Healthcare & Caregiving -> only Healthcare applicants
    const hltRows = filterApplicationRowsByCategory({ rows, selectedCategory: "healthcare" });
    expect(hltRows.map(r => r.candidate.id)).toEqual(["W-4"]);

    // Click Hospitality & Food Services (0 applicants) -> empty list
    const hspRows = filterApplicationRowsByCategory({ rows, selectedCategory: "hospitality" });
    expect(hspRows).toEqual([]);

    // Click IT & Software Engineering -> includes W-3 based on applied job category, not profile categoryId
    const itRows = filterApplicationRowsByCategory({ rows, selectedCategory: "it_software" });
    expect(itRows.map(r => r.candidate.id)).toEqual(["W-3"]);

    // Back to All Categories (null) -> hidden again
    expect(filterApplicationRowsByCategory({ rows, selectedCategory: null })).toEqual([]);
  });

  it("supports status filtering, search query, and sorting within a selected category", () => {
    const rows = [
      {
        application: { id: "A1", status: "applied", createdAt: "2026-12-01T10:00:00Z" },
        candidate: { id: "C1", name: "Zara", location: "Pune", skills: ["CCTV"], experienceYears: 1 },
        job: { id: "J1", title: "Guard" },
        jobCategoryId: "facility",
        jobCategoryName: "Facility Management",
        score: 75
      },
      {
        application: { id: "A2", status: "shortlisted", createdAt: "2026-12-02T10:00:00Z" },
        candidate: { id: "C2", name: "Aman", location: "Mumbai", skills: ["Access Control"], experienceYears: 5 },
        job: { id: "J2", title: "Supervisor" },
        jobCategoryId: "facility",
        jobCategoryName: "Facility Management",
        score: 92
      }
    ];

    expect(filterApplicationRowsByCategory({
      rows,
      selectedCategory: "facility",
      statusFilter: "shortlisted"
    }).map(r => r.candidate.id)).toEqual(["C2"]);

    expect(filterApplicationRowsByCategory({
      rows,
      selectedCategory: "facility",
      searchQuery: "cctv"
    }).map(r => r.candidate.id)).toEqual(["C1"]);

    expect(filterApplicationRowsByCategory({
      rows,
      selectedCategory: "facility",
      sortBy: "name"
    }).map(r => r.candidate.name)).toEqual(["Aman", "Zara"]);
  });

  it("computes categoryJobCounts, categoryApplicantCounts, and categoryUniqueCandidateCounts accurately in repository.getCompanyDashboardData", async () => {
    const company = {
      id: "COMP-1",
      name: "Apex Services",
      domains: [{ domainId: "facility" }, { domainId: "it_software" }],
      createdAt: new Date("2026-12-01T00:00:00Z"),
      updatedAt: new Date("2026-12-01T00:00:00Z")
    };
    const jobs = [
      { id: "J1", companyId: "COMP-1", company: "Apex Services", title: "Guard", categoryId: "facility", skillsRequired: [], attachments: [], createdAt: new Date() },
      { id: "J2", companyId: "COMP-1", company: "Apex Services", title: "Supervisor", categoryId: "facility", skillsRequired: [], attachments: [], createdAt: new Date() },
      { id: "J3", companyId: "COMP-1", company: "Apex Services", title: "SysAdmin", categoryId: "it_software", skillsRequired: [], attachments: [], createdAt: new Date() }
    ];
    const apps = [
      { id: "APP-1", jobId: "J1", candidateId: "W-1", status: "applied", appliedAt: new Date(), createdAt: new Date(), job: jobs[0], candidate: { id: "W-1", name: "Aarav", categoryId: "general", skills: [], experienceYears: 2, metrics: {}, createdAt: new Date() } },
      { id: "APP-2", jobId: "J2", candidateId: "W-1", status: "shortlisted", appliedAt: new Date(), createdAt: new Date(), job: jobs[1], candidate: { id: "W-1", name: "Aarav", categoryId: "general", skills: [], experienceYears: 2, metrics: {}, createdAt: new Date() } },
      { id: "APP-3", jobId: "J1", candidateId: "W-2", status: "hired", appliedAt: new Date(), createdAt: new Date(), job: jobs[0], candidate: { id: "W-2", name: "Riya", categoryId: "facility", skills: [], experienceYears: 4, metrics: {}, createdAt: new Date() } }
    ];

    const prismaMock = {
      company: { findUnique: vi.fn(async () => company) },
      job: { findMany: vi.fn(async () => jobs) },
      application: { findMany: vi.fn(async () => apps) },
      contract: { findMany: vi.fn(async () => []) },
      attendance: { findMany: vi.fn(async () => []) }
    };

    const repo = createRepository(prismaMock);
    const dashboard = await repo.getCompanyDashboardData("COMP-1");

    expect(dashboard.stats.categoryJobCounts).toEqual({ facility: 2, it_software: 1 });
    expect(dashboard.stats.categoryApplicantCounts).toEqual({ facility: 3, it_software: 0 });
    expect(dashboard.stats.categoryUniqueCandidateCounts).toEqual({ facility: 2, it_software: 0 });
    expect(dashboard.stats.totalJobs).toBe(3);
    expect(dashboard.stats.totalApplicants).toBe(3);
    expect(dashboard.stats.uniqueApplicants).toBe(2);
  });
});
