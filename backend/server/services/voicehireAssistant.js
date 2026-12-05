import { WORKFORCE_CATEGORIES } from "../../../frontend/src/data/categories.js";
import { evaluateCandidateForJob } from "../../../frontend/src/utils/matchingEngine.js";
import { pick } from "./voicehireI18n.js";

const CATEGORY_LABEL_MAP = new Map(WORKFORCE_CATEGORIES.map(c => [c.id, c.name || c.shortName || c.id]));
export function getCategoryLabel(categoryId) {
  return CATEGORY_LABEL_MAP.get(categoryId) || categoryId || "General Workforce";
}

const SESSION_TTL_MS = 2 * 60 * 60 * 1000;
const MAX_SESSIONS = 500;
const sessionStore = new Map();

function pruneSessions() {
  const now = Date.now();
  for (const [key, entry] of sessionStore.entries()) {
    if (now - entry.updatedAt > SESSION_TTL_MS) {
      sessionStore.delete(key);
    }
  }
  while (sessionStore.size > MAX_SESSIONS) {
    const oldestKey = sessionStore.keys().next().value;
    if (!oldestKey) break;
    sessionStore.delete(oldestKey);
  }
}

export function getVoiceHireSessionKey({
  sessionId = "default",
  actorRole = "worker",
  actorId = "guest",
  portal = "TALENT_PORTAL",
  workflow = "GENERAL",
  candidateId = ""
} = {}) {
  return [
    String(actorRole || "worker").toLowerCase(),
    String(actorId || "guest"),
    String(portal || "TALENT_PORTAL").toUpperCase(),
    String(workflow || "GENERAL").toUpperCase(),
    String(candidateId || "none"),
    String(sessionId || "default")
  ].join(":");
}

export function getVoiceHireSession(params) {
  pruneSessions();
  const key = getVoiceHireSessionKey(params);
  const existing = sessionStore.get(key);
  if (existing && Date.now() - existing.updatedAt <= SESSION_TTL_MS) {
    return { key, state: existing };
  }
  const fresh = {
    lastSearchFilter: null,
    lastJobIds: [],
    pendingConfirmation: null,
    pendingAction: null,
    jobDrafts: [],
    friendlyDraft: null,
    updatedAt: Date.now()
  };
  sessionStore.set(key, fresh);
  return { key, state: fresh };
}

const previousCandidateByCompany = new Map();
export function rememberPreviousCandidate(companyId, candidateId) {
  if (!companyId || !candidateId) return;
  const entry = previousCandidateByCompany.get(companyId) || { current: null, previous: null };
  if (entry.current && entry.current !== candidateId) {
    entry.previous = entry.current;
  }
  entry.current = candidateId;
  previousCandidateByCompany.set(companyId, entry);
}
export function getPreviousCandidateId(companyId, currentCandidateId) {
  const entry = previousCandidateByCompany.get(companyId);
  if (!entry) return null;
  if (entry.previous && entry.previous !== currentCandidateId) return entry.previous;
  if (entry.current && entry.current !== currentCandidateId) return entry.current;
  return null;
}

export function updateVoiceHireSession(params, patch) {
  const { key, state } = getVoiceHireSession(params);
  const next = {
    ...state,
    ...patch,
    updatedAt: Date.now()
  };
  sessionStore.set(key, next);
  return next;
}

export function clearVoiceHireSession(params) {
  sessionStore.delete(getVoiceHireSessionKey(params));
}

const DOMAIN_KEYWORD_MAP = [
  { categoryId: "general", role: "Sanitation & Housekeeping Associate", keywords: ["clean", "cleaner", "housekeep", "sanitation", "janitor", "sweeper", "maid", "helper", "office boy", "सफाई", "क्लीनर", "स्वच्छता"] },
  { categoryId: "construction", role: "Electrician / Trades Technician", keywords: ["electrician", "wiring", "plumber", "carpenter", "welder", "mechanic", "ac technician", "mason", "construction", "paint", "painter", "fitter", "इलेक्ट्रीशियन", "प्लंबर", "वायरिंग", "इलेक्ट्रिशियन", "मिस्त्री", "बांधकाम"] },
  { categoryId: "logistics", role: "Delivery & Logistics Associate", keywords: ["driver", "delivery", "rider", "warehouse", "packer", "loader", "courier", "dispatch", "logistics", "ड्राइवर", "डिलीवरी", "वेयरहाउस", "पार्सल"] },
  { categoryId: "facility", role: "Security Guard / Facility Staff", keywords: ["security", "guard", "watchman", "bouncer", "patrol", "cctv", "maintenance", "facility", "सुरक्षा", "गार्ड"] },
  { categoryId: "hospitality", role: "Hospitality & Kitchen Staff", keywords: ["cook", "chef", "kitchen", "waiter", "hotel", "catering", "steward", "रसोइया", "होटल", "कुक"] },
  { categoryId: "healthcare", role: "Healthcare Support", keywords: ["nurse", "ward boy", "caregiver", "clinic", "hospital", "attendant", "pharmacy", "नर्स", "अस्पताल"] },
  { categoryId: "professional", role: "Retail / Office & Operations Associate", keywords: ["retail", "sales", "cashier", "shop", "store", "billing", "office", "data entry", "clerk", "reception", "admin", "accountant", "hr", "दुकान", "सेल्स", "ऑफिस", "डेटा एंट्री"] },
  { categoryId: "manufacturing", role: "Factory / Machine Operator", keywords: ["factory", "machine", "operator", "production", "assembly", "cnc", "plant", "technician", "फैक्ट्री", "ऑपरेटर"] },
  { categoryId: "it_software", role: "IT & Software Support", keywords: ["developer", "software", "coder", "react", "python", "frontend", "backend", "it ", "डेवलपर"] },
  { categoryId: "freelance", role: "Freelance & Design Associate", keywords: ["designer", "ui", "ux", "content", "copywriter", "freelance", "डिज़ाइनर"] }
];

const KNOWN_CITIES = [
  "pune", "mumbai", "delhi", "bengaluru", "bangalore", "hyderabad", "chennai",
  "kolkata", "ahmedabad", "surat", "nagpur", "nashik", "thane", "noida", "gurgaon",
  "jaipur", "indore", "lucknow", "patna", "bhopal", "pimpri", "chinchwad", "kothrud",
  "hinjewadi", "wakad", "baner", "andheri", "bandra"
];

export function parseDailyWageRupees(stipendText, wageType = "") {
  if (!stipendText) return null;
  const raw = String(stipendText).replace(/,/g, "").toLowerCase();
  const numMatch = raw.match(/(\d{3,6})/);
  if (!numMatch) return null;
  const value = Number(numMatch[1]);
  if (!Number.isFinite(value)) return null;
  if (raw.includes("month") || raw.includes("/mo") || String(wageType).toLowerCase().includes("month") || value >= 4000) {
    return Math.round(value / 26);
  }
  if (raw.includes("hour") || raw.includes("/hr")) {
    return Math.round(value * 8);
  }
  return value;
}

export function parseExperienceYearsRequired(expText) {
  if (!expText) return 0;
  const lower = String(expText).toLowerCase();
  if (/fresher|no\s*exp|beginner|none|0\s*year|entry/.test(lower)) return 0;
  const m = lower.match(/(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : 0;
}

export function extractJobQueryFilters(message = "", worker = null, prevFilter = null) {
  const lower = String(message || "").toLowerCase();
  const isRefinement = /^(only|filter|make it|show only|with|above|under|below|at least|near|in )\b/i.test(lower.trim())
    || (prevFilter && /\b(only|instead|narrow|refine|above|salary|near|in pune|in mumbai|beginner|no experience|shift)\b/i.test(lower));

  const next = isRefinement && prevFilter ? { ...prevFilter } : {
    categoryId: null,
    roleTerm: null,
    location: null,
    minDailyWage: null,
    beginnerOnly: false,
    shift: null,
    nearMeRequested: false,
    requestedRadiusKm: null
  };

  for (const entry of DOMAIN_KEYWORD_MAP) {
    const hit = entry.keywords.find(k => lower.includes(k));
    if (hit) {
      next.categoryId = entry.categoryId;
      next.roleTerm = hit;
      break;
    }
  }

  for (const city of KNOWN_CITIES) {
    if (lower.includes(city)) {
      next.location = city.charAt(0).toUpperCase() + city.slice(1);
      break;
    }
  }

  const nearCityMatch = lower.match(/\b(?:in|near|at|around)\s+([a-z][a-z\s]{2,24}?)(?:\s+(?:with|above|over|under|for|only|within|job|jobs)|[.,!?]|$)/i);
  if (!next.location && nearCityMatch) {
    const candidateCity = nearCityMatch[1].trim().toLowerCase();
    if (!["me", "my", "my location", "area", "home", "here", "suitable"].includes(candidateCity)) {
      next.location = candidateCity.replace(/\b\w/g, c => c.toUpperCase());
    }
  }

  const radiusMatch = lower.match(/within\s+(\d+(?:\.\d+)?)\s*km/);
  if (radiusMatch) {
    next.requestedRadiusKm = Number(radiusMatch[1]);
    next.nearMeRequested = true;
  }

  if (/\b(near me|my location|my area|my city|suitable for me|best for me|match my profile)\b/i.test(lower)) {
    next.nearMeRequested = true;
  }
  if (next.nearMeRequested && !next.location && worker?.location) {
    next.location = String(worker.location).split(",")[0].trim();
  }

  const wageMatch = lower.match(/(?:above|over|minimum|min|at\s*least|>=?|more than)\s*(?:₹|rs\.?|inr)?\s*(\d{3,6})|(?:₹|rs\.?)\s*(\d{3,6})\s*(?:per\s*day|\/\s*day|daily|\+)?/);
  if (wageMatch) {
    const rawAmt = Number(wageMatch[1] || wageMatch[2]);
    if (Number.isFinite(rawAmt)) {
      next.minDailyWage = rawAmt >= 4000 ? Math.round(rawAmt / 26) : rawAmt;
    }
  }

  if (/\b(beginner|fresher|no experience|without experience|zero experience|entry level|new worker)\b|नौसिखिया|फ्रेशर|अनुभव नाही|नवीन/i.test(lower)) {
    next.beginnerOnly = true;
  }

  if (/\bmorning(?:\s*shift)?\b/i.test(lower)) next.shift = "morning";
  else if (/\bnight(?:\s*shift)?\b/i.test(lower)) next.shift = "night";
  else if (/\bday\s*shift\b|\bdaytime\b/i.test(lower)) next.shift = "day";

  return { filter: next, isRefinement };
}

function getWorkerSkillSet(worker) {
  const raw = [
    ...(Array.isArray(worker?.skills) ? worker.skills : []),
    ...(Array.isArray(worker?.resumeSkills) ? worker.resumeSkills : []),
    ...(Array.isArray(worker?.resumeData?.skills) ? worker.resumeData.skills : [])
  ];
  return Array.from(new Set(raw.map(s => String(s || "").trim()).filter(Boolean)));
}

export function findAndMatchJobsForWorker(worker, jobs = [], applications = [], message = "", prevFilter = null) {
  const { filter, isRefinement } = extractJobQueryFilters(message, worker, prevFilter);
  const openJobs = (jobs || []).filter(job => String(job.status || "").toLowerCase() !== "closed");
  const workerSkills = getWorkerSkillSet(worker).map(s => s.toLowerCase());
  const workerRole = String(worker?.preferredRole || worker?.resumeData?.role || "").toLowerCase();
  const workerLoc = String(worker?.location || "").toLowerCase();
  const workerExp = Number(worker?.experienceYears ?? 0);

  const workerAppsByJobId = new Map(
    (applications || [])
      .filter(app => worker && app.candidateId === worker.id)
      .map(app => [app.jobId, app])
  );

  const scored = [];
  for (const job of openJobs) {
    const titleLower = String(job.title || "").toLowerCase();
    const descLower = String(job.description || "").toLowerCase();
    const locLower = String(job.location || "").toLowerCase();
    const catLower = String(job.categoryId || "").toLowerCase();
    const shiftLower = String(job.shift || "").toLowerCase();
    const jobSkills = Array.isArray(job.skillsRequired) ? job.skillsRequired.map(s => String(s).toLowerCase()) : [];
    const dailyWage = parseDailyWageRupees(job.stipend, job.wageType);
    const expReq = parseExperienceYearsRequired(job.experienceRequired);

    if (filter.categoryId) {
      const catHit = catLower === filter.categoryId || titleLower.includes(filter.roleTerm || "") || descLower.includes(filter.roleTerm || "");
      if (!catHit) continue;
    } else if (filter.roleTerm && !titleLower.includes(filter.roleTerm) && !descLower.includes(filter.roleTerm)) {
      continue;
    }

    if (filter.location) {
      const locToken = filter.location.toLowerCase();
      if (!locLower.includes(locToken)) continue;
    }

    if (filter.minDailyWage !== null && (dailyWage === null || dailyWage < filter.minDailyWage)) {
      continue;
    }

    if (filter.beginnerOnly && expReq > 0) {
      continue;
    }

    if (filter.shift && !shiftLower.includes(filter.shift)) {
      continue;
    }

    // Score honestly based strictly on factual attribute overlaps
    let score = 0;
    const reasons = [];

    const matchedSkills = jobSkills.filter(reqSkill =>
      workerSkills.some(ws => ws.includes(reqSkill) || reqSkill.includes(ws))
    );
    if (matchedSkills.length > 0) {
      score += matchedSkills.length * 20;
      reasons.push(`Matches your skills: ${matchedSkills.slice(0, 3).join(", ")}`);
    }

    if (workerRole && (titleLower.includes(workerRole) || workerRole.split(/\s+/).some(w => w.length > 3 && titleLower.includes(w)))) {
      score += 25;
      reasons.push(`Aligns with your preferred role (${worker.preferredRole || worker.resumeData?.role})`);
    }

    if (worker?.categoryId && catLower === String(worker.categoryId).toLowerCase()) {
      score += 15;
      if (reasons.length === 0) reasons.push(`Matches your workforce category (${getCategoryLabel(job.categoryId)})`);
    }

    if (workerLoc && locLower.includes(workerLoc.split(",")[0].trim())) {
      score += 20;
      reasons.push(`Located in your area (${job.location})`);
    }

    if (expReq === 0) {
      score += 10;
      reasons.push("Open to beginners (no prior experience required)");
    } else if (workerExp >= expReq) {
      score += 10;
      reasons.push(`Meets experience requirement (${job.experienceRequired})`);
    }

    if (reasons.length === 0) {
      reasons.push(`Active opening at ${job.company || "verified employer"}`);
    }

    const existingApp = workerAppsByJobId.get(job.id);
    scored.push({
      id: job.id,
      title: job.title,
      company: job.company || "Verified Employer",
      categoryId: job.categoryId,
      location: job.location || "Location on file",
      stipend: job.stipend || "Competitive daily wage",
      dailyWageApprox: dailyWage,
      shift: job.shift || "Day Shift",
      experienceRequired: job.experienceRequired || "Not specified",
      skillsRequired: job.skillsRequired || [],
      requiredCount: job.requiredCount ?? 1,
      hiredCount: job.hiredCount ?? 0,
      alreadyApplied: Boolean(existingApp),
      applicationStatus: existingApp?.status || null,
      matchReasons: reasons,
      _score: score
    });
  }

  scored.sort((a, b) => b._score - a._score || (b.dailyWageApprox || 0) - (a.dailyWageApprox || 0));

  return {
    filter,
    isRefinement,
    radiusNote: filter.requestedRadiusKm
      ? `Job listings store city/area names (not GPS coordinates), so results are matched to ${filter.location || worker?.location || "your city"}.`
      : null,
    jobs: scored.slice(0, 6).map(({ _score, ...rest }) => rest),
    totalMatches: scored.length
  };
}

export function analyzeWorkerSkillGap(worker, jobs = [], targetQuery = "") {
  const lowerTarget = String(targetQuery || "").toLowerCase();
  let matchedDomain = DOMAIN_KEYWORD_MAP.find(d => d.keywords.some(k => lowerTarget.includes(k)));
  if (!matchedDomain && worker?.categoryId) {
    matchedDomain = DOMAIN_KEYWORD_MAP.find(d => d.categoryId === worker.categoryId);
  }
  if (!matchedDomain && worker?.preferredRole) {
    const pr = worker.preferredRole.toLowerCase();
    matchedDomain = DOMAIN_KEYWORD_MAP.find(d => d.keywords.some(k => pr.includes(k)));
  }

  const targetCategory = matchedDomain?.categoryId || worker?.categoryId || "general";
  const targetLabel = matchedDomain?.role || worker?.preferredRole || getCategoryLabel(targetCategory);

  const relevantJobs = (jobs || []).filter(j => {
    if (String(j.status || "").toLowerCase() === "closed") return false;
    if (targetCategory !== "general" && j.categoryId === targetCategory) return true;
    const title = String(j.title || "").toLowerCase();
    return matchedDomain ? matchedDomain.keywords.some(k => title.includes(k)) : true;
  });

  const skillFreq = new Map();
  for (const job of relevantJobs) {
    for (const skill of job.skillsRequired || []) {
      const clean = String(skill || "").trim();
      if (!clean) continue;
      skillFreq.set(clean, (skillFreq.get(clean) || 0) + 1);
    }
  }

  // Fallback market baseline only when DB jobs in that domain have empty skillsRequired arrays
  const DOMAIN_RECOMMENDED_BASELINE = {
    construction: {
      skills: ["Electrical wiring", "Electrical safety", "Fault detection", "Equipment maintenance", "Multimeter testing"],
      certs: ["ITI Electrical / Wireman License (Recommended)", "Basic Electrical Safety & LOTO Training"]
    },
    general: {
      skills: ["Deep sanitization", "Chemical handling safety", "Waste segregation", "Workplace safety", "Floor care"],
      certs: ["Commercial Housekeeping & Hygiene Safety Certificate (Recommended)"]
    },
    logistics: {
      skills: ["Route navigation", "Package scanning", "Inventory counting", "Defensive driving", "Safe lifting"],
      certs: ["Valid LMV / Two-Wheeler Commercial License (Recommended)", "Warehouse Forklift / Safety Training"]
    },
    facility: {
      skills: ["Access control", "Visitor logbook", "Emergency response", "CCTV monitoring"],
      certs: ["PSARA Security Guard Training Certificate (Recommended)"]
    },
    manufacturing: {
      skills: ["Machine operation", "Quality inspection", "PPE compliance", "Preventive maintenance"],
      certs: ["NSDC / ITI Industrial Safety & Machine Operations Certificate (Recommended)"]
    },
    healthcare: {
      skills: ["Patient vitals", "Hygiene & sterilization", "Bedside assistance", "First aid"],
      certs: ["GDA / General Duty Assistant Certification (Recommended)"]
    },
    hospitality: {
      skills: ["Food safety & hygiene", "Prep & plating", "Guest service", "Kitchen sanitization"],
      certs: ["FSSAI FoSTaC Food Safety Supervisor Certificate (Recommended)"]
    },
    it_software: {
      skills: ["JavaScript / React", "REST APIs", "SQL databases", "Debugging & testing"],
      certs: ["Cloud / Web Development Verified Project Portfolio (Recommended)"]
    },
    professional: {
      skills: ["Customer communication", "Billing & POS", "MS Excel / reporting", "Inventory records"],
      certs: ["NSDC Retail / Office Operations Certification (Recommended)"]
    },
    freelance: {
      skills: ["Client brief analysis", "Figma / Design tools", "On-time milestone delivery", "Portfolio presentation"],
      certs: ["Verified Portfolio Case Studies (Recommended)"]
    }
  };

  const baseline = DOMAIN_RECOMMENDED_BASELINE[targetCategory] || DOMAIN_RECOMMENDED_BASELINE.general;
  const requiredSkillsList = skillFreq.size > 0
    ? Array.from(skillFreq.entries()).sort((a, b) => b[1] - a[1]).map(([name]) => name)
    : baseline.skills;

  const workerSkills = getWorkerSkillSet(worker);
  const workerSkillsLower = workerSkills.map(s => s.toLowerCase());

  const matchedSkills = [];
  const missingSkills = [];
  for (const req of requiredSkillsList) {
    const reqLower = req.toLowerCase();
    const hasIt = workerSkillsLower.some(ws => ws.includes(reqLower) || reqLower.includes(ws));
    if (hasIt) matchedSkills.push(req);
    else missingSkills.push(req);
  }

  const verifiedCert = worker?.resumeData?.certification
    ? String(worker.resumeData.certification).trim()
    : null;

  const beginnerJobs = relevantJobs
    .filter(j => parseExperienceYearsRequired(j.experienceRequired) === 0)
    .slice(0, 4)
    .map(j => ({
      id: j.id,
      title: j.title,
      company: j.company,
      location: j.location,
      stipend: j.stipend,
      experienceRequired: j.experienceRequired || "Fresher"
    }));

  const learningProgress = Array.isArray(worker?.extraData?.learningProgress)
    ? worker.extraData.learningProgress
    : [];

  return {
    targetRole: targetLabel,
    categoryId: targetCategory,
    jobsAnalyzed: relevantJobs.length,
    existingSkills: workerSkills,
    verifiedCertifications: verifiedCert ? [verifiedCert] : [],
    matchedSkills,
    missingSkills: missingSkills.slice(0, 6),
    recommendedTraining: missingSkills.slice(0, 4).map(skill => ({
      skill,
      suggestion: `Hands-on practice module & supervisor assessment for ${skill}`
    })),
    recommendedCertifications: baseline.certs,
    beginnerJobs,
    learningProgress
  };
}

export function generateWorkerCareerGuidance(worker, jobs = [], applications = [], message = "") {
  const skillGap = analyzeWorkerSkillGap(worker, jobs, message);
  const workerApps = (applications || []).filter(a => worker && a.candidateId === worker.id);
  const rejectedApps = workerApps.filter(a => String(a.status || "").toLowerCase().includes("reject"));
  const pendingApps = workerApps.filter(a => ["applied", "under review", "shortlisted"].includes(String(a.status || "").toLowerCase()));

  const observations = [];
  const nextActions = [];

  if (!worker?.resumeUploaded) {
    observations.push("Your profile does not yet have a saved structured resume.");
    nextActions.push("Complete the VoiceHire Resume Builder so employers can verify your exact skills and work history.");
  }
  if (skillGap.existingSkills.length < 3) {
    observations.push(`Only ${skillGap.existingSkills.length} verified skills are listed on your profile.`);
    nextActions.push("Add all hands-on tools, machinery, or domain tasks you have performed.");
  }
  if (skillGap.missingSkills.length > 0) {
    observations.push(
      `Open ${skillGap.targetRole} jobs frequently ask for: ${skillGap.missingSkills.slice(0, 3).join(", ")}.`
    );
    nextActions.push(`Practice or get certified in ${skillGap.missingSkills[0]} to unlock more matches.`);
  }
  if (rejectedApps.length > 0) {
    observations.push(`${rejectedApps.length} of your previous application(s) were not selected.`);
  }
  if (pendingApps.length > 0) {
    observations.push(`You currently have ${pendingApps.length} active/pending application(s) awaiting employer review.`);
  }
  if (workerApps.length === 0) {
    observations.push("You have not submitted any job applications yet.");
    nextActions.push("Apply to 2–3 jobs that match your experience level (including beginner-friendly roles).");
  }
  if (!worker?.verified) {
    observations.push("Your worker verification badge is still pending.");
    nextActions.push("Submit identity verification documents to boost employer trust.");
  }

  return {
    observations,
    nextActions,
    skillGap,
    applicationsCount: workerApps.length,
    rejectedCount: rejectedApps.length,
    pendingCount: pendingApps.length
  };
}

export function getWorkerApplicationSummary(worker, jobs = [], applications = [], contracts = []) {
  const jobById = new Map((jobs || []).map(j => [j.id, j]));
  const workerApps = (applications || [])
    .filter(a => worker && a.candidateId === worker.id)
    .map(a => {
      const job = jobById.get(a.jobId);
      return {
        id: a.id,
        jobId: a.jobId,
        jobTitle: job?.title || "Job Opportunity",
        company: job?.company || "Verified Employer",
        location: job?.location || "",
        stipend: a.offerDetails?.stipend || job?.stipend || "",
        status: a.status || "applied",
        appliedAt: a.appliedAt || a.createdAt || null,
        notes: a.notes || null
      };
    });

  const workerContracts = (contracts || []).filter(c => worker && c.candidateId === worker.id);
  const shortlisted = workerApps.filter(a => /shortlist|interview/i.test(a.status));
  const pending = workerApps.filter(a => /applied|review|pending/i.test(a.status));
  const offered = workerApps.filter(a => /offer|select|hired/i.test(a.status));

  let nextStep = "Browse open roles and submit applications to jobs matching your skills.";
  if (offered.length > 0) {
    nextStep = `Respond to your ${offered[0].status} status with ${offered[0].company} (${offered[0].jobTitle}${offered[0].stipend ? `, ${offered[0].stipend}` : ""}).`;
  } else if (shortlisted.length > 0) {
    nextStep = `Prepare for your interview / next round with ${shortlisted[0].company} using VoiceHire Interview Practice.`;
  } else if (pending.length > 0) {
    nextStep = `Keep your phone reachable — ${pending.length} application(s) are under employer review.`;
  }

  return {
    total: workerApps.length,
    shortlisted,
    pending,
    offered,
    applications: workerApps,
    contractsCount: workerContracts.length,
    nextStep
  };
}

export function getWorkerAttendanceAndPayments(worker, attendanceRecords = [], contracts = [], query = "") {
  const lower = String(query || "").toLowerCase();
  const workerRecords = (attendanceRecords || []).filter(r => worker && r.workerId === worker.id);
  const now = new Date();
  let targetYear = now.getUTCFullYear();
  let targetMonth = null; // 0-indexed when month-filtered
  let periodLabel = "all recorded dates";

  if (lower.includes("this month") || lower.includes("current month") || lower.includes("इस महीने") || lower.includes("या महिन्यात")) {
    targetMonth = now.getUTCMonth();
    periodLabel = `${now.toLocaleString("en-US", { month: "long", timeZone: "UTC" })} ${targetYear}`;
  } else if (lower.includes("last month") || lower.includes("previous month")) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
    targetYear = d.getUTCFullYear();
    targetMonth = d.getUTCMonth();
    periodLabel = `${d.toLocaleString("en-US", { month: "long", timeZone: "UTC" })} ${targetYear}`;
  }

  const filtered = targetMonth === null
    ? workerRecords
    : workerRecords.filter(r => {
      if (!r.date) return false;
      const d = new Date(r.date);
      return !Number.isNaN(d.getTime()) && d.getUTCFullYear() === targetYear && d.getUTCMonth() === targetMonth;
    });

  const approvedRecords = filtered.filter(
    r => String(r.status || "").toLowerCase() === "approved" || r.supervisorApproved === true
  );
  const pendingRecords = filtered.filter(
    r => String(r.status || "").toLowerCase() !== "approved" && r.supervisorApproved !== true
  );
  const totalHours = approvedRecords.reduce((sum, r) => sum + (Number(r.hoursWorked) || 0), 0);
  const totalEarnedApproved = approvedRecords.reduce((sum, r) => sum + (Number(r.dailyWage) || 0), 0);

  const workerContracts = (contracts || [])
    .filter(c => worker && c.candidateId === worker.id)
    .map(c => ({
      id: c.id,
      title: c.title,
      client: c.client,
      status: c.status,
      stipend: c.stipend,
      escrowLocked: c.escrowLocked,
      currentMilestone: c.currentMilestone,
      milestones: Array.isArray(c.milestones) ? c.milestones : []
    }));

  return {
    periodLabel,
    totalRecords: filtered.length,
    approvedDays: approvedRecords.length,
    pendingDays: pendingRecords.length,
    totalHoursApproved: Number(totalHours.toFixed(1)),
    totalWageApproved: totalEarnedApproved,
    recentLogs: filtered.slice(0, 5),
    contracts: workerContracts,
    contractExplanation: workerContracts.length > 0
      ? `Your active contract with ${workerContracts[0].client} (${workerContracts[0].title}) is currently "${workerContracts[0].status}". Agreed pay: ${workerContracts[0].stipend || "as listed"} with ${workerContracts[0].escrowLocked || "protected"} escrow protection.`
      : "No active employment contracts are on file for your account yet. Once you are hired and accept an offer, your wage terms, milestones, and escrow status appear under Contracts."
  };
}

export function parseCompanyJobDrafts(message = "", allowedDomains = [], prevDrafts = []) {
  const lower = String(message || "").toLowerCase();
  const normalizedDomains = Array.isArray(allowedDomains) ? allowedDomains : [];

  // Extract shared attributes (location, daily wage, shift)
  let sharedLocation = null;
  for (const city of KNOWN_CITIES) {
    if (lower.includes(city)) {
      sharedLocation = city.charAt(0).toUpperCase() + city.slice(1);
      break;
    }
  }
  const cityAfterIn = lower.match(/\bin\s+([a-z][a-z\s]{2,20}?)(?:\s+(?:at|with|for|₹|rs|morning|night|day)|[.,!?]|$)/i);
  if (!sharedLocation && cityAfterIn) {
    sharedLocation = cityAfterIn[1].trim().replace(/\b\w/g, c => c.toUpperCase());
  }

  let sharedStipend = null;
  let sharedWageType = null;
  const wageMatch = lower.match(/(?:₹|rs\.?|inr)?\s*(\d{3,6})\s*(?:per\s*day|\/\s*day|daily|a\s*day)|(?:₹|rs\.?|inr)\s*(\d{3,6})\s*(?:per\s*month|\/\s*month|monthly)?/i);
  if (wageMatch) {
    const amount = Number(wageMatch[1] || wageMatch[2]);
    if (Number.isFinite(amount)) {
      const isMonthly = !wageMatch[1] && (lower.includes("month") || amount >= 4000);
      sharedWageType = isMonthly ? "Monthly Salary" : "Daily Wage";
      sharedStipend = isMonthly ? `₹${amount.toLocaleString("en-IN")}/month` : `₹${amount.toLocaleString("en-IN")}/day`;
    }
  }

  let sharedShift = null;
  if (/\bmorning\b/i.test(lower)) sharedShift = "Morning Shift (8 AM – 4 PM)";
  else if (/\bnight\b/i.test(lower)) sharedShift = "Night Shift (10 PM – 6 AM)";
  else if (/\bday\b/i.test(lower)) sharedShift = "Day Shift (9 AM – 5 PM)";
  else if (/\brotational\b/i.test(lower)) sharedShift = "Rotational Shift";

  // Check for "<count> <role>" pairs (supports bulk requests: "10 cleaners, 5 electricians and 3 delivery workers")
  const extractedDrafts = [];
  const countRoleRegex = /(\d{1,3})\s+([a-zA-Z\s]{3,28}?)(?=(?:,|and\b|\bin\b|\bat\b|\bfor\b|\bwith\b|[.!?]|$))/gi;
  let m;
  while ((m = countRoleRegex.exec(lower)) !== null) {
    const count = Number(m[1]);
    const phrase = m[2].trim();
    if (!Number.isFinite(count) || count <= 0 || /\b(rs|inr|rupees|per|day|month|km|year|years|hours?)\b/.test(phrase)) {
      continue;
    }
    const domain = DOMAIN_KEYWORD_MAP.find(d => d.keywords.some(k => phrase.includes(k)));
    const categoryId = domain?.categoryId || "general";
    const cleanRoleTitle = phrase.replace(/\bworkers?\b|\bstaff\b/gi, "").trim().replace(/\b\w/g, c => c.toUpperCase());
    extractedDrafts.push({
      title: `${cleanRoleTitle || domain?.role || "Workforce Associate"}`,
      categoryId,
      location: sharedLocation || "",
      requiredCount: count,
      stipend: sharedStipend || "",
      wageType: sharedWageType || "Daily Wage",
      shift: sharedShift || "",
      experienceRequired: "0-1 yrs",
      skillsRequired: [],
      domainAllowed: normalizedDomains.length === 0 || normalizedDomains.includes(categoryId)
    });
  }

  // Merge updates onto existing pending drafts (e.g., follow-up: "₹700 per day, morning shift")
  if (extractedDrafts.length === 0 && Array.isArray(prevDrafts) && prevDrafts.length > 0) {
    const updatedDrafts = prevDrafts.map(draft => ({
      ...draft,
      location: sharedLocation || draft.location,
      stipend: sharedStipend || draft.stipend,
      wageType: sharedWageType || draft.wageType,
      shift: sharedShift || draft.shift,
      domainAllowed: normalizedDomains.length === 0 || normalizedDomains.includes(draft.categoryId)
    }));
    return updatedDrafts;
  }

  // Single-role fallback without explicit count ("hire cleaners in Pune")
  if (extractedDrafts.length === 0 && /\b(hire|need|post|create|looking for|require|vacancy|job)\b/i.test(lower)) {
    const domain = DOMAIN_KEYWORD_MAP.find(d => d.keywords.some(k => lower.includes(k)));
    if (domain) {
      extractedDrafts.push({
        title: domain.role,
        categoryId: domain.categoryId,
        location: sharedLocation || "",
        requiredCount: 1,
        stipend: sharedStipend || "",
        wageType: sharedWageType || "Daily Wage",
        shift: sharedShift || "",
        experienceRequired: "0-1 yrs",
        skillsRequired: [],
        domainAllowed: normalizedDomains.length === 0 || normalizedDomains.includes(domain.categoryId)
      });
    }
  }

  return extractedDrafts;
}

export function searchCompanyCandidates(dashboard, message = "") {
  const applicants = Array.isArray(dashboard?.applicants) ? dashboard.applicants : [];
  const applications = Array.isArray(dashboard?.applications) ? dashboard.applications : [];
  const jobs = Array.isArray(dashboard?.jobs) ? dashboard.jobs : [];
  const lower = String(message || "").toLowerCase();

  let targetCity = null;
  for (const city of KNOWN_CITIES) {
    if (lower.includes(city)) {
      targetCity = city;
      break;
    }
  }
  const targetDomain = DOMAIN_KEYWORD_MAP.find(d => d.keywords.some(k => lower.includes(k)));
  const expGtMatch = lower.match(/(?:more than|over|at least|>=?)\s*(\d+)\s*(?:years?|yrs?)/i);
  const minYears = expGtMatch ? Number(expGtMatch[1]) : null;
  const wantsShortlistedCompare = /\b(compare|shortlisted|shortlist)\b/i.test(lower);

  const appByCandidate = new Map();
  for (const app of applications) {
    if (!appByCandidate.has(app.candidateId)) appByCandidate.set(app.candidateId, []);
    appByCandidate.get(app.candidateId).push(app);
  }

  const matchedCandidates = applicants
    .filter(cand => {
      if (targetCity && !String(cand.location || "").toLowerCase().includes(targetCity)) {
        return false;
      }
      if (minYears !== null && (Number(cand.experienceYears) || 0) <= minYears) {
        return false;
      }
      if (wantsShortlistedCompare && /\bshortlist/i.test(lower)) {
        const candApps = appByCandidate.get(cand.id) || [];
        if (candApps.length > 0 && !candApps.some(a => /shortlist|interview|offer/i.test(a.status))) {
          return false;
        }
      }
      if (targetDomain) {
        const hay = `${cand.preferredRole || ""} ${cand.categoryId || ""} ${(cand.skills || []).join(" ")}`.toLowerCase();
        const hit = cand.categoryId === targetDomain.categoryId || targetDomain.keywords.some(k => hay.includes(k));
        if (!hit) return false;
      }
      return true;
    })
    .slice(0, 6)
    .map(cand => {
      const candApps = appByCandidate.get(cand.id) || [];
      return {
        id: cand.id,
        name: cand.name,
        preferredRole: cand.preferredRole || "Workforce Associate",
        location: cand.location || "On file",
        experienceYears: cand.experienceYears ?? 0,
        skills: (cand.skills || []).slice(0, 5),
        verified: Boolean(cand.verified),
        applications: candApps.map(a => ({ id: a.id, jobId: a.jobId, jobTitle: a.jobTitle, status: a.status }))
      };
    });

  const unfilledJobs = jobs
    .filter(j => (Number(j.requiredCount) || 1) > (Number(j.hiredCount) || 0))
    .map(j => ({
      id: j.id,
      title: j.title,
      location: j.location,
      requiredCount: Number(j.requiredCount) || 1,
      hiredCount: Number(j.hiredCount) || 0,
      remainingVacancies: Math.max(0, (Number(j.requiredCount) || 1) - (Number(j.hiredCount) || 0))
    }));

  return {
    candidates: matchedCandidates,
    totalApplicantsInCompany: applicants.length,
    unfilledJobs,
    stats: dashboard?.stats || { totalJobs: jobs.length, totalApplicants: applications.length, uniqueApplicants: applicants.length }
  };
}

const DOMAIN_ALIASES = [
  { id: "general", terms: ["general", "cleaning", "clean", "sanitation", "housekeeping", "सफाई", "सामान्य"] },
  { id: "facility", terms: ["facility", "security", "guard", "maintenance", "सुविधा", "सुरक्षा"] },
  { id: "construction", terms: ["construction", "trades", "electrician", "plumber", "mason", "निर्माण", "बांधकाम"] },
  { id: "manufacturing", terms: ["manufacturing", "factory", "plant", "cnc", "production", "उत्पादन", "फैक्ट्री"] },
  { id: "logistics", terms: ["logistics", "delivery", "driver", "warehouse", "supply chain", "लॉजिस्टिक्स", "डिलीवरी"] },
  { id: "hospitality", terms: ["hospitality", "hotel", "cook", "chef", "food", "हॉस्पिटैलिटी", "होटल"] },
  { id: "healthcare", terms: ["healthcare", "health", "nurse", "medical", "hospital", "स्वास्थ्य", "नर्स"] },
  { id: "it_software", terms: ["it_software", "it", "software", "tech", "developer", "आईटी", "सॉफ्टवेअर"] },
  { id: "professional", terms: ["professional", "corporate", "finance", "hr", "office", "retail", "कॉर्पोरेट"] },
  { id: "freelance", terms: ["freelance", "design", "creative", "marketing", "फ्रीलांस"] }
];

export function extractMentionedDomains(message = "") {
  const lower = String(message || "").toLowerCase();
  const matched = [];
  for (const d of DOMAIN_ALIASES) {
    if (d.terms.some(term => {
      if (term === "it") return /\bit\b/i.test(lower);
      return lower.includes(term);
    })) {
      matched.push(d.id);
    }
  }
  return Array.from(new Set(matched));
}

export function parseCompanyDomainCommand(message = "", currentDomains = [], currentPrimary = null) {
  const lower = String(message || "").toLowerCase();
  const isDomainCmd = /\b(domain|domains|category|categories|डोमेन|श्रेणी|विभाग)\b/i.test(lower);
  if (!isDomainCmd) return null;

  const currentList = Array.isArray(currentDomains) ? currentDomains : [];
  if (/\b(show|list|view|what are|current|my|दिखाएं|दाखवा)\b/i.test(lower) && !/\b(add|remove|delete|change|set|replace|update|select|जोड़ें|हटाएं|बदलें|जोडा|काढा)\b/i.test(lower)) {
    return {
      intent: "SHOW",
      currentDomains: currentList,
      primaryDomain: currentPrimary || currentList[0] || null
    };
  }

  const mentioned = extractMentionedDomains(message);
  if (mentioned.length === 0) {
    return {
      intent: "CLARIFY",
      currentDomains: currentList,
      availableDomains: WORKFORCE_CATEGORIES.map(c => ({ id: c.id, name: c.name }))
    };
  }

  let nextDomains = [...currentList];
  let nextPrimary = currentPrimary || currentList[0] || null;

  if (/\b(remove|delete|drop|हटाएं|काढून|काढा)\b/i.test(lower)) {
    nextDomains = currentList.filter(d => !mentioned.includes(d));
    if (nextPrimary && !nextDomains.includes(nextPrimary)) {
      nextPrimary = nextDomains[0] || null;
    }
  } else if (/\b(primary|main|default|मुख्य)\b/i.test(lower)) {
    const primary = mentioned[0];
    if (!nextDomains.includes(primary)) nextDomains.unshift(primary);
    else nextDomains = [primary, ...nextDomains.filter(d => d !== primary)];
    nextPrimary = primary;
  } else if (/\b(add|include|also|plus|जोड़ें|जोडा)\b/i.test(lower)) {
    nextDomains = Array.from(new Set([...currentList, ...mentioned]));
  } else {
    nextDomains = mentioned;
    nextPrimary = mentioned[0];
  }

  return {
    intent: "UPDATE",
    currentDomains: currentList,
    nextDomains,
    primaryDomain: nextPrimary
  };
}

export function parseCompanyProfileCommand(message = "", currentCompany = {}) {
  const text = String(message || "").trim();
  const lower = text.toLowerCase();

  if (/\b(logo|upload logo|company logo)\b/i.test(lower)) {
    return { intent: "LOGO_UPLOAD_NOTICE" };
  }

  const isProfileIntent = /\b(company\s+(?:name|description|location|city|contact|phone|email|website|preferences?|requirements?)|hiring\s+preferences?|required\s+(?:worker\s+)?experience|preferred\s+skills?|notification\s+preferences?)\b/i.test(lower);
  if (!isProfileIntent) return null;

  const patch = {};
  const changes = [];

  const locMatch = text.match(/(?:company\s+)?(?:location|city)\s*(?:to|as|is|:)\s*([A-Za-z0-9\s,.-]{2,40})/i);
  if (locMatch) {
    const val = locMatch[1].replace(/[.!?]+$/, "").trim();
    patch.location = val;
    changes.push({ field: "location", label: "Company Location", currentValue: currentCompany.location || "Not set", proposedValue: val });
  }

  const nameMatch = text.match(/company\s+name\s*(?:to|as|is|:)\s*([A-Za-z0-9\s&.,-]{2,60})/i);
  if (nameMatch) {
    const val = nameMatch[1].replace(/[.!?]+$/, "").trim();
    patch.name = val;
    changes.push({ field: "name", label: "Company Name", currentValue: currentCompany.name || "Not set", proposedValue: val });
  }

  const descMatch = text.match(/(?:company\s+)?description\s*(?:to|as|is|:)\s*(.+)/i);
  if (descMatch) {
    const val = descMatch[1].trim();
    patch.description = val;
    changes.push({ field: "description", label: "Company Description", currentValue: currentCompany.description || "Not set", proposedValue: val });
  }

  const webMatch = text.match(/(?:website|url)\s*(?:to|as|is|:)\s*(\S+)/i);
  if (webMatch) {
    const val = webMatch[1].replace(/[.!?]+$/, "").trim();
    patch.website = val;
    changes.push({ field: "website", label: "Website", currentValue: currentCompany.website || "Not set", proposedValue: val });
  }

  const contactMatch = text.match(/(?:contact(?:\s+details|\s+number|\s+phone)?)\s*(?:to|as|is|:)\s*(.+)/i);
  if (contactMatch) {
    const val = contactMatch[1].replace(/[.!?]+$/, "").trim();
    patch.contact = val;
    changes.push({ field: "contact", label: "Contact Details", currentValue: currentCompany.contact || "Not set", proposedValue: val });
  }

  const expPrefMatch = text.match(/(?:required\s+(?:worker\s+)?experience|experience\s+preference)\s*(?:to|as|is|:)\s*([A-Za-z0-9\s+-]{1,25})/i);
  const skillsPrefMatch = text.match(/preferred\s+skills?\s*(?:to|as|is|:)\s*(.+)/i);
  const notifPrefMatch = text.match(/(?:job\s+)?notifications?\s*(?:to|as|is|:)?\s*(on|off|enable|enabled|disable|disabled)/i);
  if (expPrefMatch || skillsPrefMatch || notifPrefMatch) {
    const nextPrefs = { ...(currentCompany.hiringPreferences || {}) };
    if (expPrefMatch) nextPrefs.minExperience = expPrefMatch[1].trim();
    if (skillsPrefMatch) nextPrefs.preferredSkills = skillsPrefMatch[1].split(",").map(s => s.trim()).filter(Boolean);
    if (notifPrefMatch) nextPrefs.notificationsEnabled = /on|enable/i.test(notifPrefMatch[1]);
    patch.hiringPreferences = nextPrefs;
    changes.push({
      field: "hiringPreferences",
      label: "Hiring Preferences",
      currentValue: JSON.stringify(currentCompany.hiringPreferences || {}),
      proposedValue: JSON.stringify(nextPrefs)
    });
  }

  if (changes.length === 0) return { intent: "CLARIFY" };
  return { intent: "UPDATE", patch, changes };
}

export function parseCompanyJobEditCommand(message = "", companyJobs = [], contextJobId = null) {
  const text = String(message || "").trim();
  const lower = text.toLowerCase();

  if (/\b(show|list|view|active|my)\s+(?:open\s+|active\s+)?jobs?\b|\bसक्रिय नौकरियां\b|\bसक्रिय नोकऱ्या\b/i.test(lower)
    && !/\b(increase|decrease|reduce|edit|update|change|pause|close|reactivate|reopen|resume)\b/i.test(lower)) {
    return { intent: "LIST", jobs: companyJobs };
  }

  const isEditIntent = /\b(increase|decrease|reduce|edit|update|change|pause|hold|reactivate|reopen|resume|close|modify|set)\b/i.test(lower)
    && (/\b(job|jobs|posting|vacancy|vacancies|openings?|salary|wage|stipend|shift|location|experience|skills?|title|description)\b/i.test(lower) || Boolean(contextJobId));
  if (!isEditIntent) return null;

  if (!Array.isArray(companyJobs) || companyJobs.length === 0) {
    return { intent: "NO_JOBS" };
  }

  // Locate matching job
  let candidates = [];
  if (contextJobId) {
    candidates = companyJobs.filter(j => j.id === contextJobId);
  }
  if (candidates.length === 0) {
    candidates = companyJobs.filter(j => {
      const titleTokens = String(j.title || "").toLowerCase().split(/\s+/).filter(w => w.length >= 4);
      return lower.includes(String(j.id || "").toLowerCase()) || titleTokens.some(tok => lower.includes(tok));
    });
  }
  if (candidates.length === 0 && companyJobs.length === 1) {
    candidates = [companyJobs[0]];
  }
  if (candidates.length > 1) {
    return { intent: "AMBIGUOUS", candidates };
  }
  if (candidates.length === 0) {
    return { intent: "AMBIGUOUS", candidates: companyJobs.slice(0, 5) };
  }

  const job = candidates[0];
  const patch = {};
  const changes = [];

  // Vacancies
  const vacMatch = text.match(/(?:vacancies|vacancy|openings?|required\s*count|headcount)\s*(?:for\s+[\w\s]+?)?\s*(?:from\s+\d+\s+)?(?:to|as|=|:)\s*(\d{1,4})/i)
    || text.match(/(?:increase|decrease|reduce|set)\s+(?:the\s+)?(?:vacancies|openings?)\s*(?:.*?\bto\b\s*(\d{1,4}))/i);
  if (vacMatch && vacMatch[1]) {
    const nextCount = Number(vacMatch[1]);
    patch.requiredCount = nextCount;
    changes.push({ field: "requiredCount", currentValue: String(job.requiredCount ?? 1), proposedValue: String(nextCount) });
  }

  // Salary / daily wage
  const salMatch = text.match(/(?:salary|wage|stipend|pay)\s*(?:for\s+[\w\s]+?)?\s*(?:from\s+[^\s]+\s+)?(?:to|as|=|:)\s*((?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\s*\/\s*(?:day|month|mo|hr)|(?:\s*per\s*(?:day|month)))?)/i);
  if (salMatch) {
    let raw = salMatch[1].trim();
    if (/^\d[\d,]*$/.test(raw)) raw = `₹${raw}/day`;
    else if (!raw.startsWith("₹") && !/^rs/i.test(raw)) raw = `₹${raw}`;
    patch.stipend = raw;
    changes.push({ field: "stipend", currentValue: job.stipend || "Not set", proposedValue: raw });
  }

  // Status: Pause / Reactivate / Close
  if (/\b(pause|hold)\b/i.test(lower)) {
    patch.status = "Paused";
    changes.push({ field: "status", currentValue: job.status || "Active Hiring", proposedValue: "Paused" });
  } else if (/\b(reactivate|reopen|resume|activate)\b/i.test(lower)) {
    patch.status = "Active Hiring";
    changes.push({ field: "status", currentValue: job.status || "Paused", proposedValue: "Active Hiring" });
  } else if (/\b(close)\b/i.test(lower)) {
    patch.status = "Closed";
    changes.push({ field: "status", currentValue: job.status || "Active Hiring", proposedValue: "Closed" });
  }

  // Location / Shift / Experience / Title / Category
  const locMatch = text.match(/(?:job\s+)?location\s*(?:to|as|:)\s*([A-Za-z0-9\s,.-]{2,40})/i);
  if (locMatch) {
    const val = locMatch[1].trim();
    patch.location = val;
    changes.push({ field: "location", currentValue: job.location || "Not set", proposedValue: val });
  }

  const shiftMatch = text.match(/\bshift(?:\s+timing)?\s*(?:to|as|:)\s*([A-Za-z0-9\s()–-]{3,35})/i);
  if (shiftMatch) {
    const val = shiftMatch[1].trim();
    patch.shift = val;
    changes.push({ field: "shift", currentValue: job.shift || "Not set", proposedValue: val });
  }

  const titleMatch = text.match(/(?:job\s+)?title\s*(?:to|as|:)\s*(.+)/i);
  if (titleMatch) {
    const val = titleMatch[1].trim();
    patch.title = val;
    changes.push({ field: "title", currentValue: job.title, proposedValue: val });
  }

  const expMatch = text.match(/(?:required\s+)?experience\s*(?:to|as|:)\s*([A-Za-z0-9\s+-]{1,25})/i);
  if (expMatch) {
    const val = expMatch[1].trim();
    patch.experienceRequired = val;
    changes.push({ field: "experienceRequired", currentValue: job.experienceRequired || "0-1 yrs", proposedValue: val });
  }

  const skillsMatch = text.match(/(?:required\s+)?skills?\s*(?:to|as|:)\s*(.+)/i);
  if (skillsMatch) {
    const nextSkills = skillsMatch[1].split(",").map(s => s.trim()).filter(Boolean);
    patch.skillsRequired = nextSkills;
    changes.push({ field: "skillsRequired", currentValue: (job.skillsRequired || []).join(", ") || "None", proposedValue: nextSkills.join(", ") });
  }

  const descMatch = text.match(/(?:job\s+)?description\s*(?:to|as|:)\s*(.+)/i);
  if (descMatch) {
    const val = descMatch[1].trim();
    patch.description = val;
    changes.push({ field: "description", currentValue: job.description || "None", proposedValue: val });
  }

  if (/\b(?:job\s+)?(?:domain|category)\s*(?:to|as|:)/i.test(lower)) {
    const mentioned = extractMentionedDomains(message);
    if (mentioned[0]) {
      patch.categoryId = mentioned[0];
      changes.push({ field: "categoryId", currentValue: job.categoryId, proposedValue: mentioned[0] });
    }
  }

  if (changes.length === 0) return { intent: "CLARIFY", job };
  return { intent: "UPDATE", job, patch, changes };
}

export function advanceFriendlyJobDraft(message = "", sessionState = {}, allowedDomains = []) {
  const lower = String(message || "").toLowerCase();
  const normalizedDomains = Array.isArray(allowedDomains) ? allowedDomains : [];
  const current = sessionState.friendlyDraft || null;

  // Step 1: Generic "I need more workers" without role or count
  if (!current && /\b(need|want|hire|looking for)\s+(?:more\s+)?(workers|staff|people|employees|helpers|कामगार)\b/i.test(lower)) {
    return {
      step: "ask_role",
      friendlyDraft: { role: null, categoryId: null, requiredCount: null, location: null, stipend: null, shift: null }
    };
  }

  // Direct numeric answer when waiting for count or role
  if (current && !current.role) {
    const matchedDomain = DOMAIN_KEYWORD_MAP.find(d => d.keywords.some(k => lower.includes(k)));
    const roleLabel = matchedDomain ? matchedDomain.role : message.trim().replace(/[.!?]+$/, "");
    const countInline = lower.match(/\b(\d{1,3})\b/);
    const updated = {
      ...current,
      role: roleLabel,
      categoryId: matchedDomain?.categoryId || "general",
      requiredCount: countInline ? Number(countInline[1]) : null
    };
    return {
      step: updated.requiredCount ? "ask_details" : "ask_count",
      friendlyDraft: updated
    };
  }

  if (current && current.role && !current.requiredCount) {
    const numMatch = lower.match(/\b(\d{1,3})\b/);
    if (numMatch) {
      const updated = { ...current, requiredCount: Number(numMatch[1]) };
      return { step: "ask_details", friendlyDraft: updated };
    }
  }

  if (current && current.role && current.requiredCount) {
    const partialDraft = [{
      title: current.role,
      categoryId: current.categoryId || "general",
      location: current.location || "",
      requiredCount: current.requiredCount,
      stipend: current.stipend || "",
      wageType: "Daily Wage",
      shift: current.shift || "",
      experienceRequired: "0-1 yrs",
      skillsRequired: [],
      domainAllowed: normalizedDomains.length === 0 || normalizedDomains.includes(current.categoryId || "general")
    }];
    const merged = parseCompanyJobDrafts(message, normalizedDomains, partialDraft);
    const d = merged[0];
    if (d && d.location && (d.stipend || d.shift)) {
      return { step: "draft_ready", drafts: merged, friendlyDraft: null };
    }
    return {
      step: "ask_details",
      friendlyDraft: {
        role: d?.title || current.role,
        categoryId: d?.categoryId || current.categoryId,
        requiredCount: d?.requiredCount || current.requiredCount,
        location: d?.location || current.location,
        stipend: d?.stipend || current.stipend,
        shift: d?.shift || current.shift
      }
    };
  }

  return null;
}

export function analyzeSpecificCandidate({
  candidate,
  previousCandidate = null,
  companyJobs = [],
  selectedJob = null,
  applications = [],
  query = "",
  langId = "en"
}) {
  if (!candidate) return null;
  const lower = String(query || "").toLowerCase();
  const targetJob = selectedJob || companyJobs[0] || null;
  const candApps = (applications || []).filter(a => a.candidateId === candidate.id);

  const verifiedFacts = {
    verifiedBadge: Boolean(candidate.verified),
    completedGigs: Number.isFinite(Number(candidate.completedGigs)) ? Number(candidate.completedGigs) : null,
    rating: Number.isFinite(Number(candidate.rating)) ? Number(candidate.rating) : null,
    location: candidate.location || null
  };

  const selfReported = {
    preferredRole: candidate.preferredRole || candidate.resumeData?.role || null,
    experienceYears: candidate.experienceYears !== undefined && candidate.experienceYears !== null
      ? Number(candidate.experienceYears)
      : null,
    skills: Array.from(new Set([
      ...(Array.isArray(candidate.skills) ? candidate.skills : []),
      ...(Array.isArray(candidate.resumeData?.skills) ? candidate.resumeData.skills : [])
    ].filter(Boolean))),
    education: candidate.education || candidate.resumeData?.education || null,
    certification: candidate.resumeData?.certification || null,
    previousJobs: candidate.resumeData?.previousJobs || null,
    languages: Array.isArray(candidate.resumeData?.languages) ? candidate.resumeData.languages : null,
    resumeUploaded: Boolean(candidate.resumeUploaded)
  };

  const naText = pick(langId, { en: "Not available on file", hi: "प्रोफ़ाइल में उपलब्ध नहीं", mr: "प्रोफाईलमध्ये उपलब्ध नाही" });

  // 1. Compare with previous candidate
  if (/\b(compare|previous candidate|versus|vs|तुलना)\b/i.test(lower)) {
    if (!previousCandidate) {
      return {
        reply: pick(langId, {
          en: `No previous candidate was viewed in this session to compare against ${candidate.name}. Open another candidate profile first to compare side-by-side.`,
          hi: `${candidate.name} से तुलना करने के लिए इस सत्र में अभी कोई पिछला उम्मीदवार नहीं देखा गया है। पहले किसी अन्य उम्मीदवार की प्रोफ़ाइल खोलें।`,
          mr: `${candidate.name} यांच्याशी तुलना करण्यासाठी या सत्रात याआधी कोणताही उमेदवार पाहिलेला नाही. कृपया आधी दुसऱ्या उमेदवाराची प्रोफाईल उघडा.`
        }),
        card: { type: "candidate_detail", candidate: verifiedFacts, selfReported, name: candidate.name }
      };
    }

    const prevSkills = Array.isArray(previousCandidate.skills) ? previousCandidate.skills : [];
    const evalCurr = targetJob ? evaluateCandidateForJob(candidate, targetJob) : null;
    const evalPrev = targetJob ? evaluateCandidateForJob(previousCandidate, targetJob) : null;

    return {
      reply: pick(langId, {
        en: `Comparison (${candidate.name} vs ${previousCandidate.name}): ${candidate.name} has ${selfReported.experienceYears ?? 0} yr(s) exp & ${selfReported.skills.length} skills${evalCurr ? ` (${evalCurr.total}% job match)` : ""}; ${previousCandidate.name} has ${previousCandidate.experienceYears ?? 0} yr(s) exp & ${prevSkills.length} skills${evalPrev ? ` (${evalPrev.total}% job match)` : ""}.`,
        hi: `तुलना (${candidate.name} बनाम ${previousCandidate.name}): ${candidate.name} के पास ${selfReported.experienceYears ?? 0} वर्ष का अनुभव और ${selfReported.skills.length} कौशल हैं${evalCurr ? ` (${evalCurr.total}% मैच स्कोर)` : ""}; जबकि ${previousCandidate.name} के पास ${previousCandidate.experienceYears ?? 0} वर्ष अनुभव और ${prevSkills.length} कौशल हैं${evalPrev ? ` (${evalPrev.total}% मैच स्कोर)` : ""}।`,
        mr: `तुलना (${candidate.name} विरुद्ध ${previousCandidate.name}): ${candidate.name} यांच्याकडे ${selfReported.experienceYears ?? 0} वर्षे अनुभव व ${selfReported.skills.length} कौशल्ये आहेत${evalCurr ? ` (${evalCurr.total}% मॅच स्कोर)` : ""}; तर ${previousCandidate.name} यांच्याकडे ${previousCandidate.experienceYears ?? 0} वर्षे अनुभव व ${prevSkills.length} कौशल्ये आहेत${evalPrev ? ` (${evalPrev.total}% मॅच स्कोर)` : ""}.`
      }),
      card: {
        type: "candidate_comparison",
        current: { name: candidate.name, experienceYears: selfReported.experienceYears ?? 0, skills: selfReported.skills, location: verifiedFacts.location, score: evalCurr?.total ?? null },
        previous: { name: previousCandidate.name, experienceYears: previousCandidate.experienceYears ?? 0, skills: prevSkills, location: previousCandidate.location || null, score: evalPrev?.total ?? null }
      }
    };
  }

  // 2. Interview question generator for this candidate
  if (/\b(interview questions?|prepare.*questions?|ask this candidate|इंटरव्यू प्रश्न|मुलाखतीचे प्रश्न)\b/i.test(lower)) {
    const roleLabel = targetJob?.title || selfReported.preferredRole || "this role";
    const missingSkills = targetJob
      ? (targetJob.skillsRequired || []).filter(s => !selfReported.skills.some(cs => cs.toLowerCase().includes(String(s).toLowerCase())))
      : [];
    const qs = [
      `Walk me through your hands-on experience as ${roleLabel} and tools you have operated.`,
      missingSkills[0]
        ? `This role requires "${missingSkills[0]}" which is not listed on your profile — what familiarity or training do you have with it?`
        : "Describe a safety check or quality verification protocol you follow before completing work.",
      `Are you comfortable with the ${targetJob?.shift || "scheduled"} shift and travel to ${targetJob?.location || verifiedFacts.location || "the work site"}?`
    ];
    return {
      reply: pick(langId, {
        en: `Suggested interview questions tailored to ${candidate.name} (${roleLabel}): 1) ${qs[0]} 2) ${qs[1]} 3) ${qs[2]}`,
        hi: `${candidate.name} (${roleLabel}) के लिए इंटरव्यू प्रश्न: 1) ${qs[0]} 2) ${qs[1]} 3) ${qs[2]}`,
        mr: `${candidate.name} (${roleLabel}) यांच्यासाठी मुलाखतीचे प्रश्न: 1) ${qs[0]} 2) ${qs[1]} 3) ${qs[2]}`
      }),
      card: { type: "candidate_questions", candidateName: candidate.name, questions: qs }
    };
  }

  // 3. Matching score / suitability for job
  if (/\b(suitab|eligib|match|score|why.*match|fit for|पात्र|योग्य|स्कोर)\b/i.test(lower)) {
    if (!targetJob) {
      return {
        reply: pick(langId, {
          en: `No active company job requisition is selected to compute suitability for ${candidate.name}. Select or create a job first.`,
          hi: `${candidate.name} की पात्रता जांचने के लिए अभी कोई सक्रिय नौकरी चयनित नहीं है। कृपया पहले एक नौकरी चुनें।`,
          mr: `${candidate.name} यांची पात्रता तपासण्यासाठी सध्या कोणतीही सक्रिय नोकरी निवडलेली नाही.`
        }),
        card: null
      };
    }
    const evalRes = evaluateCandidateForJob(candidate, targetJob);
    const reqSkills = Array.isArray(targetJob.skillsRequired) ? targetJob.skillsRequired : [];
    const matched = reqSkills.filter(rs => selfReported.skills.some(cs => cs.toLowerCase().includes(String(rs).toLowerCase())));
    const missing = reqSkills.filter(rs => !matched.includes(rs));
    return {
      reply: pick(langId, {
        en: `${candidate.name}'s matching score for "${targetJob.title}" is ${evalRes.total}%. Matched skills: ${matched.join(", ") || "None directly matched"}.${missing.length ? ` Missing listed skills: ${missing.join(", ")}.` : ""} Experience on file: ${selfReported.experienceYears ?? naText} yrs (Required: ${targetJob.experienceRequired || "Not specified"}).`,
        hi: `"${targetJob.title}" के लिए ${candidate.name} का मैच स्कोर ${evalRes.total}% है। मेल खाते कौशल: ${matched.join(", ") || "कोई सीधा मिलान नहीं"}।${missing.length ? ` कम कौशल: ${missing.join(", ")}।` : ""} अनुभव: ${selfReported.experienceYears ?? naText} वर्ष।`,
        mr: `"${targetJob.title}" साठी ${candidate.name} यांचा मॅच स्कोर ${evalRes.total}% आहे. जुळणारी कौशल्ये: ${matched.join(", ") || "थेट जुळणी नाही"}.${missing.length ? ` कमतरता: ${missing.join(", ")}.` : ""} अनुभव: ${selfReported.experienceYears ?? naText} वर्षे.`
      }),
      card: {
        type: "candidate_detail",
        name: candidate.name,
        matchScore: evalRes.total,
        targetJobTitle: targetJob.title,
        verifiedFacts,
        selfReported,
        matchedSkills: matched,
        missingSkills: missing
      }
    };
  }

  // 4. Specific experience/certification/education inquiry ("Does this candidate have experience in X?")
  const specificExpMatch = lower.match(/\b(?:experience|skill|certif|educat|background|knowledge)\s+(?:in|with|on)\s+([a-z0-9\s-]{2,35})/i);
  if (specificExpMatch) {
    const topic = specificExpMatch[1].replace(/[?.,!]+$/, "").trim();
    const corpus = `${selfReported.skills.join(" ")} ${selfReported.previousJobs || ""} ${selfReported.preferredRole || ""} ${selfReported.certification || ""} ${selfReported.education || ""}`.toLowerCase();
    const matchedEvidence = corpus.includes(topic.toLowerCase());
    return {
      reply: matchedEvidence
        ? pick(langId, {
          en: `Yes — ${candidate.name}'s candidate-supplied profile mentions "${topic}" (Skills: ${selfReported.skills.join(", ")}${selfReported.previousJobs ? `; Previous work: ${selfReported.previousJobs}` : ""}).`,
          hi: `हाँ — ${candidate.name} की प्रोफ़ाइल में "${topic}" का उल्लेख है (कौशल: ${selfReported.skills.join(", ")})।`,
          mr: `होय — ${candidate.name} यांच्या प्रोफाईलमध्ये "${topic}" चा उल्लेख आहे (कौशल्ये: ${selfReported.skills.join(", ")}).`
        })
        : pick(langId, {
          en: `Information about "${topic}" is not available on ${candidate.name}'s current profile or resume. Listed skills: ${selfReported.skills.join(", ") || naText}.`,
          hi: `${candidate.name} की वर्तमान प्रोफ़ाइल या बायोडाटा में "${topic}" से जुड़ा कोई अनुभव उपलब्ध नहीं है। दर्ज कौशल: ${selfReported.skills.join(", ") || naText}।`,
          mr: `${candidate.name} यांच्या सध्याच्या प्रोफाईल किंवा बायोडाटामध्ये "${topic}" बद्दल माहिती उपलब्ध नाही. नोंदवलेली कौशल्ये: ${selfReported.skills.join(", ") || naText}.`
        }),
      card: { type: "candidate_detail", name: candidate.name, verifiedFacts, selfReported }
    };
  }

  // 5. Default: Comprehensive Candidate Summary (Verified vs Self-Reported, never fabricating)
  return {
    reply: pick(langId, {
      en: `${candidate.name} (${selfReported.preferredRole || "Workforce Candidate"}): Verified Status=${verifiedFacts.verifiedBadge ? "Verified" : "Unverified"}, Location=${verifiedFacts.location || naText}. Candidate-reported: ${selfReported.experienceYears ?? naText} yrs exp, Skills=${selfReported.skills.join(", ") || naText}, Education=${selfReported.education || naText}, Certifications=${selfReported.certification || naText}.${candApps[0] ? ` Application status: ${candApps[0].status}.` : ""}`,
      hi: `${candidate.name} (${selfReported.preferredRole || "उम्मीदवार"}): सत्यापन=${verifiedFacts.verifiedBadge ? "सत्यापित" : "असत्यापित"}, स्थान=${verifiedFacts.location || naText}। उम्मीदवार द्वारा दी जानकारी: अनुभव=${selfReported.experienceYears ?? naText} वर्ष, कौशल=${selfReported.skills.join(", ") || naText}, शिक्षा=${selfReported.education || naText}, प्रमाणपत्र=${selfReported.certification || naText}।`,
      mr: `${candidate.name} (${selfReported.preferredRole || "उमेदवार"}): पडताळणी=${verifiedFacts.verifiedBadge ? "सत्यापित" : "प्रलंबित"}, ठिकाण=${verifiedFacts.location || naText}. उमेदवाराने दिलेली माहिती: अनुभव=${selfReported.experienceYears ?? naText} वर्षे, कौशल्ये=${selfReported.skills.join(", ") || naText}, शिक्षण=${selfReported.education || naText}, प्रमाणपत्रे=${selfReported.certification || naText}.`
    }),
    card: {
      type: "candidate_detail",
      name: candidate.name,
      verifiedFacts,
      selfReported,
      applications: candApps.map(a => ({ id: a.id, jobId: a.jobId, status: a.status }))
    }
  };
}
