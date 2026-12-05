import { getCategoryById } from "../data/categories.js";

/**
 * Build category-wise job and applicant metrics strictly from company job postings
 * and job-application relationships (never from candidate profile categories).
 */
export function buildCompanyCategoryBreakdown({
  registeredDomains = [],
  jobs = [],
  applications = [],
  hiredCandidateIds = []
} = {}) {
  const uniqueJobs = [];
  const jobById = new Map();

  for (const job of Array.isArray(jobs) ? jobs : []) {
    if (!job?.id || jobById.has(job.id)) continue;
    const categoryId = job.categoryId || "general";
    const normalizedJob = { ...job, categoryId };
    jobById.set(job.id, normalizedJob);
    uniqueJobs.push(normalizedJob);
  }

  const orderedCategoryIds = [];
  const seenCategoryIds = new Set();

  for (const domainId of Array.isArray(registeredDomains) ? registeredDomains : []) {
    if (!domainId || seenCategoryIds.has(domainId)) continue;
    seenCategoryIds.add(domainId);
    orderedCategoryIds.push(domainId);
  }
  for (const job of uniqueJobs) {
    if (!seenCategoryIds.has(job.categoryId)) {
      seenCategoryIds.add(job.categoryId);
      orderedCategoryIds.push(job.categoryId);
    }
  }

  const buckets = new Map();
  for (const catId of orderedCategoryIds) {
    buckets.set(catId, {
      id: catId,
      jobCount: 0,
      totalApplications: 0,
      candidateIds: new Set(),
      shortlistedCount: 0,
      selectedCount: 0,
      hiredCount: 0
    });
  }

  for (const job of uniqueJobs) {
    const bucket = buckets.get(job.categoryId);
    if (bucket) bucket.jobCount += 1;
  }

  const hiredSet = new Set(Array.isArray(hiredCandidateIds) ? hiredCandidateIds : []);
  const seenAppIds = new Set();

  for (const app of Array.isArray(applications) ? applications : []) {
    if (!app?.id || seenAppIds.has(app.id)) continue;
    seenAppIds.add(app.id);

    const job = jobById.get(app.jobId);
    if (!job) continue;

    const bucket = buckets.get(job.categoryId);
    if (!bucket) continue;

    bucket.totalApplications += 1;
    if (app.candidateId) {
      bucket.candidateIds.add(app.candidateId);
    }

    const status = String(app.normalizedStatus || app.status || "applied").toLowerCase();
    const isHired = status === "hired" || status === "offer_accepted" || (app.candidateId && hiredSet.has(app.candidateId) && status !== "rejected");
    if (status === "shortlisted") {
      bucket.shortlistedCount += 1;
    } else if (isHired) {
      bucket.hiredCount += 1;
    } else if (status === "selected") {
      bucket.selectedCount += 1;
    }
  }

  return orderedCategoryIds
    .map((catId) => {
      const bucket = buckets.get(catId);
      if (!bucket || bucket.jobCount <= 0) return null;
      const cat = getCategoryById(catId);
      return {
        id: cat.id,
        name: cat.name,
        shortName: cat.shortName || cat.name,
        description: cat.description || "",
        jobCount: bucket.jobCount,
        totalApplications: bucket.totalApplications,
        uniqueCandidates: bucket.candidateIds.size,
        shortlistedCount: bucket.shortlistedCount,
        selectedCount: bucket.selectedCount,
        hiredCount: bucket.hiredCount,
        selectedOrHiredCount: bucket.selectedCount + bucket.hiredCount
      };
    })
    .filter(Boolean);
}

/**
 * Filter and sort evaluated application rows for the currently selected category.
 * Returns an empty list when no category is selected so the default overview
 * keeps applicant listings hidden until the user chooses a category.
 */
export function filterApplicationRowsByCategory({
  rows = [],
  selectedCategory = null,
  statusFilter = "all",
  searchQuery = "",
  sortBy = "score"
} = {}) {
  if (!selectedCategory) return [];

  const q = String(searchQuery || "").trim().toLowerCase();
  const normalizedStatus = String(statusFilter || "all").trim().toLowerCase();

  const filtered = (Array.isArray(rows) ? rows : []).filter((row) => {
    if (row.jobCategoryId !== selectedCategory) return false;
    if (normalizedStatus !== "all" && String(row.application?.status || "").toLowerCase() !== normalizedStatus) {
      return false;
    }
    if (q) {
      const haystacks = [
        row.candidate?.name,
        row.candidate?.location,
        row.candidate?.preferredRole,
        row.job?.title,
        row.jobCategoryName,
        ...(Array.isArray(row.candidate?.skills) ? row.candidate.skills : [])
      ]
        .filter(Boolean)
        .map((v) => String(v).toLowerCase());
      if (!haystacks.some((text) => text.includes(q))) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  if (sortBy === "newest") {
    sorted.sort(
      (a, b) =>
        new Date(b.application?.createdAt || b.application?.appliedAt || 0) -
        new Date(a.application?.createdAt || a.application?.appliedAt || 0)
    );
  } else if (sortBy === "experience") {
    sorted.sort((a, b) => (Number(b.candidate?.experienceYears) || 0) - (Number(a.candidate?.experienceYears) || 0));
  } else if (sortBy === "name") {
    sorted.sort((a, b) => String(a.candidate?.name || "").localeCompare(String(b.candidate?.name || "")));
  } else {
    sorted.sort((a, b) => (b.score || 0) - (a.score || 0));
  }

  return sorted.map((row, idx) => ({ ...row, rank: idx + 1 }));
}
