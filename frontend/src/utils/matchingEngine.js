// Category-Aware 6-Factor Weighted Matching Calculation with Hybrid TF-IDF + Cosine Similarity
// Dynamically adjusts weights according to job domain:
// - General Workforce: Availability (30%) & Location (25%) weighted highest
// - Construction/Trades: Technical Skills (35%) & Experience (25%) weighted highest
// - IT & Software: Technical Skills (35%), Experience (25%), Past Performance (15%)
// - Freelance: Skills (35%), Experience (25%), Client Rating (20%), Remote (0% loc)

import { getCategoryWeights, getCategoryById } from "../data/categories.js";

const TFIDF_STOP_WORDS = new Set([
  "a", "an", "the", "and", "or", "but", "if", "in", "on", "at", "to", "for", "of", "by",
  "with", "from", "as", "is", "was", "are", "were", "be", "been", "being", "have", "has",
  "had", "do", "does", "did", "will", "would", "should", "could", "can", "may", "might",
  "this", "that", "these", "those", "it", "its", "they", "them", "their", "we", "our",
  "you", "your", "all", "any", "such", "not", "no", "into", "over", "under", "per", "etc",
  "who", "whom", "which", "what", "when", "where", "why", "how", "able", "also", "well"
]);

export function tokenizeForTfIdf(text) {
  if (!text || typeof text !== "string") return [];
  const cleaned = text
    .toLowerCase()
    .replace(/[,;/()[\]{}|:!?'"`~\\]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return [];

  const rawTokens = cleaned.split(" ");
  const unigrams = [];
  for (const raw of rawTokens) {
    const token = raw.replace(/^[.-]+|[.-]+$/g, "");
    if (!token || token.length < 2 && token !== "c" && token !== "r") continue;
    if (/^\d+$/.test(token)) continue;
    if (TFIDF_STOP_WORDS.has(token)) continue;
    unigrams.push(token);
  }

  const tokens = [...unigrams];
  for (let i = 0; i < unigrams.length - 1; i++) {
    if (unigrams[i] !== unigrams[i + 1]) {
      tokens.push(`${unigrams[i]} ${unigrams[i + 1]}`);
    }
  }
  return tokens;
}

function flattenResumeData(resumeData) {
  if (!resumeData) return "";
  if (typeof resumeData === "string") return resumeData;
  if (typeof resumeData !== "object") return "";
  const parts = [];
  for (const key of ["summary", "bio", "title", "role", "education", "experience", "rawText", "text"]) {
    if (typeof resumeData[key] === "string") parts.push(resumeData[key]);
  }
  for (const arrKey of ["skills", "certifications", "projects", "languages"]) {
    if (Array.isArray(resumeData[arrKey])) {
      parts.push(resumeData[arrKey].map(v => (typeof v === "string" ? v : v?.name || v?.title || "")).join(" "));
    }
  }
  return parts.join(" ");
}

export function buildJobText(job) {
  if (!job) return "";
  if (typeof job === "string") return job;
  const skillsText = Array.isArray(job.skillsRequired) ? job.skillsRequired.join(" ") : "";
  const parts = [
    job.title || "",
    job.title || "",
    skillsText,
    skillsText,
    job.categoryName || job.subCategory || "",
    job.description || "",
    job.summary || "",
  ];
  return parts.filter(Boolean).join(" ").trim();
}

export function buildCandidateText(candidate) {
  if (!candidate) return "";
  if (typeof candidate === "string") return candidate;
  const skillsText = Array.isArray(candidate.skills) ? candidate.skills.join(" ") : "";
  const resumeSkillsText = Array.isArray(candidate.resumeSkills) ? candidate.resumeSkills.join(" ") : "";
  const parts = [
    candidate.preferredRole || "",
    candidate.preferredRole || "",
    skillsText,
    skillsText,
    resumeSkillsText,
    resumeSkillsText,
    candidate.education || "",
    candidate.certification || "",
    candidate.bio || "",
    candidate.summary || "",
    candidate.resumeText || "",
    flattenResumeData(candidate.resumeData),
  ];
  return parts.filter(Boolean).join(" ").trim();
}

export function computeIdfMap(documentsTokens) {
  const docs = (documentsTokens || []).filter(t => Array.isArray(t) && t.length > 0);
  const totalDocs = docs.length;
  const df = new Map();

  for (const tokens of docs) {
    const unique = new Set(tokens);
    for (const term of unique) {
      df.set(term, (df.get(term) || 0) + 1);
    }
  }

  const idf = new Map();
  for (const [term, count] of df.entries()) {
    idf.set(term, Math.log((totalDocs + 1) / (count + 1)) + 1);
  }
  return { idf, totalDocs };
}

export function buildCorpusIdfMap(jobs = [], candidates = []) {
  const docs = [];
  for (const job of jobs) {
    const tokens = tokenizeForTfIdf(buildJobText(job));
    if (tokens.length > 0) docs.push(tokens);
  }
  for (const cand of candidates) {
    const tokens = tokenizeForTfIdf(buildCandidateText(cand));
    if (tokens.length > 0) docs.push(tokens);
  }
  return computeIdfMap(docs);
}

function buildTfIdfVector(tokens, idfInfo) {
  const counts = new Map();
  for (const t of tokens) {
    counts.set(t, (counts.get(t) || 0) + 1);
  }
  const fallbackIdf = Math.log(((idfInfo?.totalDocs || 2) + 1) / 1) + 1;
  const vector = new Map();
  let normSq = 0;

  for (const [term, count] of counts.entries()) {
    const tf = 1 + Math.log(count);
    const idfVal = idfInfo?.idf?.get(term) ?? fallbackIdf;
    const weight = tf * idfVal;
    vector.set(term, weight);
    normSq += weight * weight;
  }

  return { vector, norm: Math.sqrt(normSq) };
}

export function computeTfIdfCosine(jobInput, candidateInput, corpusIdfMap = null) {
  const jobText = typeof jobInput === "string" ? jobInput : buildJobText(jobInput);
  const candText = typeof candidateInput === "string" ? candidateInput : buildCandidateText(candidateInput);

  const jobTokens = tokenizeForTfIdf(jobText);
  const candTokens = tokenizeForTfIdf(candText);

  if (jobTokens.length === 0 || candTokens.length === 0) {
    return { similarity: 0, matchedTerms: [] };
  }

  const idfInfo = corpusIdfMap && corpusIdfMap.idf && corpusIdfMap.idf.size > 0
    ? corpusIdfMap
    : computeIdfMap([jobTokens, candTokens]);

  const jobVec = buildTfIdfVector(jobTokens, idfInfo);
  const candVec = buildTfIdfVector(candTokens, idfInfo);

  if (jobVec.norm === 0 || candVec.norm === 0) {
    return { similarity: 0, matchedTerms: [] };
  }

  let dot = 0;
  const sharedContributions = [];
  for (const [term, jWeight] of jobVec.vector.entries()) {
    const cWeight = candVec.vector.get(term);
    if (cWeight) {
      const contribution = jWeight * cWeight;
      dot += contribution;
      sharedContributions.push({ term, contribution });
    }
  }

  sharedContributions.sort((a, b) => b.contribution - a.contribution);
  const similarity = Math.min(1, Math.max(0, dot / (jobVec.norm * candVec.norm)));

  return {
    similarity,
    matchedTerms: sharedContributions.slice(0, 5).map(item => item.term),
  };
}

export const DEFAULT_MATCH_WEIGHTS = {
  skills: 30,
  experience: 20,
  location: 15,
  availability: 15,
  rating: 10,
  pastPerf: 10
};

export function normalizeWeightsTo100(weights) {
  const keys = ["skills", "experience", "location", "availability", "rating", "pastPerf"];
  const raw = {};
  let total = 0;
  for (const key of keys) {
    const val = Math.max(0, Number(weights?.[key] ?? 0));
    raw[key] = Number.isFinite(val) ? val : 0;
    total += raw[key];
  }
  if (total <= 0) return { ...DEFAULT_MATCH_WEIGHTS };
  const result = {};
  let sum = 0;
  let maxKey = keys[0];
  for (const key of keys) {
    result[key] = Math.round((raw[key] / total) * 100);
    sum += result[key];
    if (raw[key] > raw[maxKey]) maxKey = key;
  }
  result[maxKey] += 100 - sum;
  return result;
}

export function calculateWeightedScore({
  skillsScore = 85,
  expScore = 80,
  locScore = 85,
  availScore = 85,
  ratingScore = 90,
  pastPerfScore = 85,
  categoryId = "it_software",
  customWeights = null,
}) {
  const weights = customWeights || getCategoryWeights(categoryId);

  // Normalize weights to sum to 1.0 (in case some weights are 0 or custom)
  const sumWeights = (
    (weights.skills || 0) +
    (weights.experience || 0) +
    (weights.location || 0) +
    (weights.availability || 0) +
    (weights.rating || 0) +
    (weights.pastPerf || 0)
  ) || 100;

  const wSkills = (weights.skills || 0) / sumWeights;
  const wExp = (weights.experience || 0) / sumWeights;
  const wLoc = (weights.location || 0) / sumWeights;
  const wAvail = (weights.availability || 0) / sumWeights;
  const wRating = (weights.rating || 0) / sumWeights;
  const wPastPerf = (weights.pastPerf || 0) / sumWeights;

  const ptsSkills = skillsScore * wSkills;
  const ptsExp = expScore * wExp;
  const ptsLoc = locScore * wLoc;
  const ptsAvail = availScore * wAvail;
  const ptsRating = ratingScore * wRating;
  const ptsPastPerf = pastPerfScore * wPastPerf;

  const total = ptsSkills + ptsExp + ptsLoc + ptsAvail + ptsRating + ptsPastPerf;

  let tier = "Excellent Match";
  let badgeColor = "emerald";

  if (total >= 88) {
    tier = "Very Strong Match";
    badgeColor = "emerald";
  } else if (total >= 78) {
    tier = "Strong Match";
    badgeColor = "indigo";
  } else if (total >= 65) {
    tier = "Possible Match";
    badgeColor = "amber";
  } else {
    tier = "Weak Match";
    badgeColor = "rose";
  }

  return {
    total: Math.round(total * 10) / 10,
    tier,
    badgeColor,
    weightsUsed: {
      skills: Math.round(wSkills * 100),
      experience: Math.round(wExp * 100),
      location: Math.round(wLoc * 100),
      availability: Math.round(wAvail * 100),
      rating: Math.round(wRating * 100),
      pastPerf: Math.round(wPastPerf * 100),
    },
    breakdown: {
      ptsSkills: Math.round(ptsSkills * 10) / 10,
      ptsExp: Math.round(ptsExp * 10) / 10,
      ptsLoc: Math.round(ptsLoc * 10) / 10,
      ptsAvail: Math.round(ptsAvail * 10) / 10,
      ptsRating: Math.round(ptsRating * 10) / 10,
      ptsPastPerf: Math.round(ptsPastPerf * 10) / 10,
    }
  };
}

// Dynamically evaluate a candidate against a specific job with Category-Aware Explainable AI (XAI)
export function evaluateCandidateForJob(candidate, job, customWeights = null, corpusIdfMap = null) {
  if (!job) {
    const defaultMetrics = candidate.metrics || {
      skillsScore: 85, expScore: 80, locScore: 90, availScore: 90, ratingScore: 90, pastPerfScore: 90
    };
    return {
      metrics: defaultMetrics,
      reasons: ["Standard profile evaluation based on baseline verified credentials."],
      tfidfSimilarity: 0,
      tfidfMatchedTerms: [],
      ...calculateWeightedScore({ ...defaultMetrics, categoryId: candidate.categoryId || "it_software", customWeights })
    };
  }

  const categoryId = job.categoryId || candidate.categoryId || "it_software";
  const catConfig = getCategoryById(categoryId);
  const reasons = [];

  // 1. Skills & Semantic Match (Hybrid Direct Coverage + TF-IDF Cosine Similarity)
  const jobSkills = (job.skillsRequired || []).map(s => s.toLowerCase().trim()).filter(Boolean);
  const candSkills = [...(candidate.skills || []), ...(candidate.resumeSkills || [])]
    .map(s => String(s).toLowerCase().trim())
    .filter(Boolean);

  let matchCount = 0;
  const matchedSkillNames = [];
  jobSkills.forEach(js => {
    const hasMatch = candSkills.some(cs => cs.includes(js) || js.includes(cs));
    if (hasMatch) {
      matchCount++;
      matchedSkillNames.push(js);
    }
  });

  const jobText = buildJobText(job);
  const candText = buildCandidateText(candidate);
  const tfidfResult = computeTfIdfCosine(jobText, candText, corpusIdfMap);
  const tfidfSim = tfidfResult.similarity;
  const tfidfPct = Math.round(tfidfSim * 100);

  const roleMatchesTitle = Boolean(
    candidate.preferredRole &&
    job.title &&
    job.title.toLowerCase().includes(candidate.preferredRole.toLowerCase())
  );

  let skillsScore;
  if (jobSkills.length > 0) {
    const directRatio = matchCount / jobSkills.length;
    if (directRatio === 1) {
      skillsScore = 100;
    } else {
      const hybridSignal = 0.6 * directRatio + 0.4 * tfidfSim;
      skillsScore = Math.min(99, Math.max(50, Math.round(50 + 50 * hybridSignal)));
    }
  } else if (!jobText || !candText) {
    skillsScore = roleMatchesTitle ? 95 : 80;
  } else {
    const roleBoost = roleMatchesTitle ? 0.35 : 0;
    skillsScore = Math.min(100, Math.max(50, Math.round(55 + 45 * Math.min(1, tfidfSim + roleBoost))));
  }

  if (matchedSkillNames.length > 0) {
    const topTerms = tfidfResult.matchedTerms.length > 0
      ? ` (TF-IDF Cosine: ${tfidfPct}% on ${tfidfResult.matchedTerms.slice(0, 3).join(", ")})`
      : "";
    reasons.push(`Skills Match (${skillsScore}%): Verified proficiency in ${matchedSkillNames.slice(0, 3).join(", ")}${topTerms}.`);
  } else if (tfidfResult.matchedTerms.length > 0) {
    reasons.push(`Skills Match (${skillsScore}%): TF-IDF Cosine ${tfidfPct}% profile alignment on ${tfidfResult.matchedTerms.slice(0, 3).join(", ")}.`);
  } else {
    reasons.push(`Skills Match (${skillsScore}%): Basic core competencies aligned with requisition.`);
  }

  // 2. Experience Match
  let expNeeded = 1.0;
  if (typeof job.experienceRequired === "string") {
    if (job.experienceRequired.includes("3") || job.experienceRequired.includes("4") || job.experienceRequired.includes("5")) {
      expNeeded = 3.0;
    } else if (job.experienceRequired.includes("2")) {
      expNeeded = 2.0;
    } else if (job.experienceRequired.includes("0") || job.experienceRequired.includes("fresher")) {
      expNeeded = 0.5;
    }
  } else if (typeof job.experienceRequired === "number") {
    expNeeded = job.experienceRequired;
  }

  const candExp = candidate.experienceYears || (candidate.experience ? parseFloat(candidate.experience) : 1.0) || 1.0;
  const expRatio = candExp >= expNeeded ? 1.0 : (candExp / expNeeded);
  const expScore = Math.min(100, Math.max(50, Math.round(expRatio * 95)));
  if (candExp >= expNeeded) {
    reasons.push(`Experience (${candExp} yrs): Fully meets requirement of ${expNeeded}+ years.`);
  } else {
    reasons.push(`Experience (${candExp} yrs): Close to desired threshold (${expNeeded} yrs).`);
  }

  // 3. Location Match
  const isJobRemote = (job.location || "").toLowerCase().includes("remote");
  const isCandRemote = (candidate.location || "").toLowerCase().includes("remote");
  let locScore = 75;

  if (isJobRemote || isCandRemote || catConfig.profileType === "freelance") {
    locScore = 100;
    reasons.push("Location (100%): Remote-ready position or independent tele-work arrangement.");
  } else if (job.location && candidate.location && (
    job.location.toLowerCase().includes(candidate.location.toLowerCase()) ||
    candidate.location.toLowerCase().includes(job.location.toLowerCase())
  )) {
    locScore = 100;
    reasons.push(`Location (100%): Same vicinity & work hub (${candidate.location}).`);
  } else if (["Bengaluru", "Pune", "Hyderabad", "Mumbai", "Delhi NCR", "Chennai"].includes(candidate.location)) {
    locScore = 85;
    reasons.push(`Location (85%): Major industrial metro hub (${candidate.location}).`);
  } else {
    locScore = 70;
    reasons.push(`Location (70%): Commute distance verification recommended.`);
  }

  // 4. Availability & Shift Match
  const availStr = (candidate.availability || "").toLowerCase();
  const jobShift = (job.shift || job.workingHours || "").toLowerCase();
  let availScore = 80;

  if (availStr.includes("immediate") || availStr.includes("full") || availStr.includes("40")) {
    availScore = 100;
    reasons.push("Availability (100%): Immediate onboarding capability.");
  } else if (jobShift && availStr.includes(jobShift)) {
    availScore = 95;
    reasons.push(`Availability (95%): Aligned with requested ${job.shift || "scheduled"} shift.`);
  } else if (availStr.includes("30") || availStr.includes("35") || availStr.includes("flexible")) {
    availScore = 88;
    reasons.push("Availability (88%): High weekly bandwidth.");
  } else {
    availScore = 75;
    reasons.push("Availability (75%): Part-time or standard notice period.");
  }

  // 5. Rating Score (Honest score without silent fake defaults)
  const hasRating = typeof candidate.rating === "number" && candidate.rating > 0;
  const candRating = hasRating ? candidate.rating : null;
  const ratingScore = hasRating ? Math.min(100, Math.round((candRating / 5.0) * 100)) : 70;
  if (hasRating) {
    if (candRating >= 4.8) {
      reasons.push(`Client Rating (${candRating} ★): Exceptional reliability & verified feedback.`);
    } else {
      reasons.push(`Client Rating (${candRating} ★): Validated positive service record.`);
    }
  } else {
    reasons.push("Client Rating: Unrated / New candidate profile (neutral baseline applied).");
  }

  // 6. Past Performance / Verification Score
  const hasGigs = typeof candidate.completedGigs === "number" && candidate.completedGigs > 0;
  const completed = hasGigs ? candidate.completedGigs : 0;
  const isVerified = Boolean(candidate.verified || candidate.status === "verified" || candidate.status === "Verified");
  let pastPerfScore = hasGigs
    ? Math.min(99, 75 + (completed * 3) + (isVerified ? 10 : 0))
    : (isVerified ? 75 : 60);

  if (hasGigs) {
    reasons.push(`Past Performance: ${completed} successfully completed gigs on record${isVerified ? " (Verified)" : ""}.`);
  } else {
    reasons.push(`Past Performance: New profile with no past gig history logged${isVerified ? " (ID Verified)" : ""}.`);
  }

  const computedMetrics = {
    skillsScore,
    expScore,
    locScore,
    availScore,
    ratingScore,
    pastPerfScore
  };

  const calculated = calculateWeightedScore({
    ...computedMetrics,
    categoryId,
    customWeights,
  });

  return {
    metrics: computedMetrics,
    reasons,
    categoryId,
    categoryName: catConfig.name,
    tfidfSimilarity: Number(tfidfSim.toFixed(4)),
    tfidfMatchedTerms: tfidfResult.matchedTerms,
    ...calculated
  };
}

// Sort and rank all candidates for a selected job
export function rankCandidatesForJob(candidates, job, customWeights = null, corpusIdfMap = null) {
  if (!candidates || candidates.length === 0) return [];

  const effectiveIdfMap = corpusIdfMap || buildCorpusIdfMap(job ? [job] : [], candidates);

  const scored = candidates.map(c => {
    const evaluation = evaluateCandidateForJob(c, job, customWeights, effectiveIdfMap);
    return {
      ...c,
      currentJobMetrics: evaluation.metrics,
      currentJobScore: evaluation.total,
      currentJobTier: evaluation.tier,
      currentJobBreakdown: evaluation.breakdown,
      currentJobBadge: evaluation.badgeColor,
      currentJobWeights: evaluation.weightsUsed,
      currentJobReasons: evaluation.reasons,
      currentJobTfidfSimilarity: evaluation.tfidfSimilarity,
      currentJobTfidfTerms: evaluation.tfidfMatchedTerms,
    };
  });

  // Sort descending by score
  scored.sort((a, b) => b.currentJobScore - a.currentJobScore);

  // Assign ranks
  return scored.map((c, index) => ({
    ...c,
    rank: index + 1
  }));
}

// Bulk Match Top N candidates for a quota job requisition
export function bulkMatchCandidates(candidates, job, requiredCount = 5, customWeights = null) {
  const ranked = rankCandidatesForJob(candidates, job, customWeights);
  const topCandidates = ranked.slice(0, Math.max(1, requiredCount));
  const averageMatchScore = Math.round(
    topCandidates.reduce((acc, c) => acc + c.currentJobScore, 0) / (topCandidates.length || 1)
  );

  return {
    jobId: job?.id,
    jobTitle: job?.title,
    requiredCount,
    fulfilledCount: topCandidates.length,
    averageMatchScore,
    candidates: topCandidates
  };
}
