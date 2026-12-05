import supertest from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "../server/app.js";
import { classifyChatIntent } from "../server/services/intentClassifier.js";
import {
  evaluateInterviewTurn,
  extractResumeSlots,
  getNextMissingResumeSlot
} from "../../frontend/src/utils/chatboxNlp.js";

function createVoiceHireRepository() {
  const applicationsStore = [
    {
      id: "APP-1",
      jobId: "JOB-1",
      candidateId: "W-1",
      status: "offer_sent",
      offerDetails: { state: "offer_sent", stipend: "₹24,000/month" }
    }
  ];
  const jobsStore = [
    {
      id: "JOB-1",
      title: "Senior Site Electrician",
      categoryId: "construction",
      company: "Apex Infra",
      companyId: "CMP-1",
      location: "Pune",
      stipend: "₹24,000/month",
      experienceRequired: "2 yrs",
      skillsRequired: ["Electrical wiring", "Fault detection", "Multimeter"],
      requiredCount: 3,
      hiredCount: 1
    },
    {
      id: "JOB-2",
      title: "Night Shift Warehouse Coordinator",
      categoryId: "logistics",
      company: "FastMove Hub",
      companyId: "CMP-2",
      location: "Chakan, Pune",
      shift: "Night Shift",
      skillsRequired: ["Inventory", "Dispatch"],
      experienceRequired: "Fresher",
      description: "Manage night shift parcel scanning and dispatch.",
      stipend: "₹21,000/month",
      requiredCount: 2,
      hiredCount: 0
    },
    {
      id: "JOB-3",
      title: "Junior Housekeeping Assistant",
      categoryId: "general",
      company: "Apex Infra",
      companyId: "CMP-1",
      location: "Kothrud, Pune",
      shift: "Morning Shift",
      skillsRequired: ["Deep sanitization"],
      experienceRequired: "No experience",
      stipend: "₹750/day",
      requiredCount: 5,
      hiredCount: 1
    }
  ];
  const ticketsStore = [];
  const auditLogsStore = [];
  const currentMonthDate = new Date().toISOString().slice(0, 10);
  const companyStore = {
    id: "CMP-1",
    name: "Apex Infra",
    type: "Enterprise Employer",
    location: "Pune",
    domains: ["construction", "general"]
  };
  const workersList = [
    {
      id: "W-1",
      name: "Rohan",
      categoryId: "construction",
      preferredRole: "Electrician",
      location: "Pune",
      skills: ["Electrical wiring", "Multimeter"],
      experienceYears: 2,
      education: "ITI Electrical",
      verified: true,
      resumeUploaded: true
    },
    {
      id: "W-2",
      name: "Priya",
      categoryId: "general",
      preferredRole: "Housekeeping Supervisor",
      location: "Mumbai",
      skills: ["Deep sanitization", "Team supervision"],
      experienceYears: 5,
      verified: false,
      resumeUploaded: true
    }
  ];

  return {
    getJobs: async () => jobsStore,
    addJob: async (job) => {
      const created = { id: `JOB-${jobsStore.length + 1}`, status: "Active Hiring", ...job };
      jobsStore.push(created);
      return created;
    },
    bulkAddJobs: async (jobs) => {
      const created = jobs.map((j, idx) => ({ id: `JOB-${jobsStore.length + idx + 1}`, status: "Active Hiring", ...j }));
      jobsStore.push(...created);
      return created;
    },
    updateJob: async (jobId, patch) => {
      const idx = jobsStore.findIndex(j => j.id === jobId);
      if (idx === -1) return null;
      jobsStore[idx] = { ...jobsStore[idx], ...patch };
      return jobsStore[idx];
    },
    isJobOwnedByCompany: async (jobId, companyId) => {
      const job = jobsStore.find(j => j.id === jobId);
      return Boolean(job && job.companyId === companyId);
    },
    isApplicationOwnedByCompany: async (applicationId, companyId) => {
      const appRec = applicationsStore.find(a => a.id === applicationId);
      const job = appRec ? jobsStore.find(j => j.id === appRec.jobId) : null;
      return Boolean(job && job.companyId === companyId);
    },
    getWorkers: async () => workersList,
    getAttendance: async () => [
      { id: "ATT-1", workerId: "W-1", date: currentMonthDate, status: "Approved", hoursWorked: 8, dailyWage: 800, supervisorApproved: true },
      { id: "ATT-2", workerId: "W-1", date: currentMonthDate, status: "Pending", hoursWorked: 8, dailyWage: 800, supervisorApproved: false }
    ],
    getApplications: async (filter = {}) => applicationsStore.filter(a =>
      (!filter.jobId || a.jobId === filter.jobId) && (!filter.candidateId || a.candidateId === filter.candidateId)
    ),
    createApplication: async (appInput) => {
      const created = { id: `APP-${applicationsStore.length + 1}`, status: "applied", ...appInput };
      applicationsStore.push(created);
      return created;
    },
    updateApplicationStatus: async (id, status, notes) => {
      const idx = applicationsStore.findIndex(a => a.id === id);
      if (idx === -1) return null;
      applicationsStore[idx] = { ...applicationsStore[idx], status, ...(notes ? { notes } : {}) };
      return applicationsStore[idx];
    },
    getContracts: async () => [
      { id: "CON-1", candidateId: "W-1", title: "Site Electrical Maintenance", client: "Apex Infra", status: "Active", stipend: "₹24,000/month", escrowLocked: "₹24,000" }
    ],
    getCompanyById: async (id) => id === "CMP-1" ? { ...companyStore } : null,
    updateCompanyDomains: async (id, domains) => {
      if (id !== "CMP-1") return null;
      companyStore.domains = [...domains];
      return { ...companyStore };
    },
    updateCompanyProfile: async (id, patch) => {
      if (id !== "CMP-1") return null;
      Object.assign(companyStore, patch);
      return { ...companyStore };
    },
    getCompanyDashboardData: async (companyId) => ({
      company: { ...companyStore, id: companyId },
      jobs: jobsStore.filter(j => j.companyId === companyId),
      applications: [
        ...applicationsStore.filter(a => a.jobId === "JOB-1" || a.jobId === "JOB-3").map(a => ({ ...a, jobTitle: a.jobId === "JOB-1" ? "Senior Site Electrician" : "Junior Housekeeping Assistant" }))
      ],
      applicants: workersList,
      contracts: [],
      attendance: [],
      stats: { totalJobs: jobsStore.filter(j => j.companyId === companyId).length, totalApplicants: 2, uniqueApplicants: 2 }
    }),
    getSupportTickets: async ({ workerId } = {}) => workerId ? ticketsStore.filter(t => t.workerId === workerId) : ticketsStore,
    createSupportTicket: async (ticket) => {
      const created = { id: `TKT-${ticketsStore.length + 1}`, status: "Open", ...ticket };
      ticketsStore.push(created);
      return created;
    },
    createAiAuditLog: async (entry) => {
      const created = { id: `AUD-${auditLogsStore.length + 1}`, ...entry };
      auditLogsStore.push(created);
      return created;
    },
    saveWorkerInterviewAttempt: async (_workerId, attempt) => [attempt],
    updateWorkerLearningProgress: async (_workerId, entry) => [entry]
  };
}

describe("VoiceHire AI chatbox endpoints", () => {
  let app;
  let client;

  beforeEach(async () => {
    delete process.env.GEMINI_API_KEY;
    app = await buildApp({
      repository: createVoiceHireRepository(),
      initializeDatabase: false,
      logger: false,
      allowedOrigins: new Set(["http://localhost:5173"]),
      jwtSecret: "test-voicehire-secret"
    });
    await app.ready();
    client = supertest(app.server);
  });

  afterEach(async () => {
    await app.close();
  });

  it("matches jobs using canonical categoryId and stipend instead of undefined fields", async () => {
    const res = await client
      .post("/api/voicehire/chat")
      .send({ message: "Show me electrician jobs", role: "worker", language: "en-IN" })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.action).toEqual({ type: "FILTER_CATEGORY", payload: "construction" });
    expect(res.body.reply).toContain("Senior Site Electrician");
    expect(res.body.reply).toContain("₹24,000/month");
    expect(res.body.reply).not.toContain("undefined");
  });

  it("reports application offer status for the active worker", async () => {
    const res = await client
      .post("/api/voicehire/chat")
      .send({ message: "Check my application status", role: "worker", workerId: "W-1", language: "en-IN" })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.reply).toContain("Senior Site Electrician");
    expect(res.body.reply).toContain("₹24,000/month");
  });

  it("evaluates interview practice responses", async () => {
    const res = await client
      .post("/api/voicehire/interview-evaluate")
      .send({
        role: "electrician",
        question: "How do you check panel safety?",
        answer: "First turn off main breaker, lock out tag out, verify zero voltage with multimeter, and wear insulated gloves."
      })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.evaluation.overallScore).toBeGreaterThanOrEqual(65);
    expect(res.body.evaluation.relevance).toBeGreaterThanOrEqual(65);
  });

  it("finds jobs semantically via TF-IDF for natural queries and differentiates weak vs strong interview answers", async () => {
    const searchRes = await client
      .post("/api/voicehire/chat")
      .send({ message: "find night shift parcel dispatch job in Chakan", role: "worker", language: "en-IN" })
      .expect(200);

    expect(searchRes.body.reply).toContain("Night Shift Warehouse Coordinator");
    expect(searchRes.body.action).toEqual({ type: "FILTER_CATEGORY", payload: "logistics" });

    const weakEval = await client
      .post("/api/voicehire/interview-evaluate")
      .send({ role: "electrician", question: "How do you check panel safety?", answer: "yes", questionIndex: 0, askedFollowUp: false })
      .expect(200);
    expect(weakEval.body.evaluation.overallScore).toBeLessThanOrEqual(55);
    expect(weakEval.body.shouldFollowUp).toBe(true);
    expect(weakEval.body.followUpQuestion).toBeTruthy();

    // After follow-up, advances cleanly to next question
    const nextEval = await client
      .post("/api/voicehire/interview-evaluate")
      .send({
        role: "electrician",
        question: "Follow-up",
        answer: "I isolate the main breaker, lock out tag out, wear insulated gloves, and verify zero voltage with a multimeter.",
        questionIndex: 0,
        askedFollowUp: true
      })
      .expect(200);
    expect(nextEval.body.nextQuestionIndex).toBe(1);
    expect(nextEval.body.nextQuestionText).toBeTruthy();
  });

  it("extracts clean names, multi-slot resume fields, commands, and classifies ML intents across languages", async () => {
    // Fixes "my name is Nishant Patil." saving full sentence or trailing period
    const nameOnly = extractResumeSlots("My name is Nishant Patil.", "name");
    expect(nameOnly.slots.name).toBe("Nishant Patil");

    // Fixes noisy voice STT phone input ("Sub contact is 84596388 sensor.")
    const incompletePhone = extractResumeSlots("Sub contact is 84596388 sensor.", "phone");
    expect(incompletePhone.control).toBe("reask");
    expect(incompletePhone.slots.phone).toBeUndefined();

    const noisyValidPhone = extractResumeSlots("Sub contact is 8459 6388 12 sensor.", "phone");
    expect(noisyValidPhone.control).toBe("data");
    expect(noisyValidPhone.slots.phone).toBe("+91 8459638812");

    // Rejects cut-off STT noise like "I am." when expecting location
    const noiseLoc = extractResumeSlots("I am.", "location");
    expect(noiseLoc.control).toBe("reask");
    expect(noiseLoc.slots.location).toBeUndefined();

    // Saying "Location is Pune." while expecting availability updates ONLY location without corrupting availability
    const crossSlotLoc = extractResumeSlots("Location is Pune.", "availability");
    expect(crossSlotLoc.slots.location).toBe("Pune");
    expect(crossSlotLoc.slots.availability).toBeUndefined();

    // Exact multi-slot voice sentence from screenshot (no space after phone digit before 'I', 'logistic domain', 'I want to create...')
    const screenshotSentence = extractResumeSlots(
      "Hello my name is Nishanth Patel I want to create my resume my mobile number is 8459638877I want to work in logistic domain."
    );
    expect(screenshotSentence.slots.name).toBe("Nishanth Patel");
    expect(screenshotSentence.slots.phone).toBe("+91 8459638877");
    expect(screenshotSentence.slots.preferredRole).toBe("Logistics Associate");
    expect(screenshotSentence.slots.category).toBe("logistics");
    expect(screenshotSentence.slots.location).toBeUndefined();
    expect(getNextMissingResumeSlot(screenshotSentence.slots).nextStep.key).toBe("experienceYears");

    const hindiName = extractResumeSlots("मेरा नाम निशांत पाटिल है", "name");
    expect(hindiName.slots.name).toBe("निशांत पाटिल");

    const marathiName = extractResumeSlots("माझे नाव निशांत पाटील आहे", "name");
    expect(marathiName.slots.name).toBe("निशांत पाटील");

    // Extracts multiple slots from a single natural sentence and skips already-filled steps
    const multi = extractResumeSlots(
      "My name is Nishant Patil from Pune, electrician with 4 years experience and I know 3-phase wiring, multimeter"
    );
    expect(multi.slots.name).toBe("Nishant Patil");
    expect(multi.slots.location).toBe("Pune");
    expect(multi.slots.preferredRole).toBe("Electrician");
    expect(multi.slots.category).toBe("construction_trades");
    expect(multi.slots.experienceYears).toBe("4");
    expect(multi.slots.skills).toContain("3-Phase Wiring");
    expect(multi.slots.skills).toContain("Multimeter");

    const noCommaMulti = extractResumeSlots("build my resume my name is Nishant Patil from Pune electrician");
    expect(noCommaMulti.slots.name).toBe("Nishant Patil");
    expect(noCommaMulti.slots.location).toBe("Pune");
    expect(noCommaMulti.slots.preferredRole).toBe("Electrician");

    const missing = getNextMissingResumeSlot(multi.slots);
    expect(missing.profileType).toBe("skilled");
    expect(missing.nextStep.key).toBe("phone");

    // Control commands: skip, edit, cancel
    expect(extractResumeSlots("skip").control).toBe("skip");
    expect(extractResumeSlots("cancel").control).toBe("cancel");
    const editCmd = extractResumeSlots("change location to Mumbai");
    expect(editCmd.control).toBe("edit_value");
    expect(editCmd.slots.location).toBe("Mumbai");

    // Trained ML intent classifier predictions (TF-IDF + Logistic Regression)
    expect(classifyChatIntent("mera offer kab aayega").intent).toBe("CHECK_STATUS");
    expect(classifyChatIntent("electrician ka kaam dikhao").intent).toBe("FIND_JOBS");
    expect(classifyChatIntent("biodata banana hai mujhe").intent).toBe("BUILD_RESUME");

    // 3-Stage Interview completion check
    const q3Turn = evaluateInterviewTurn({
      role: "electrician",
      questionIndex: 2,
      askedFollowUp: true,
      answer: "I turn off breaker, wear PPE insulated gloves, and verify earth leakage with multimeter."
    });
    expect(q3Turn.isRoundComplete).toBe(true);
  });

  it("supports worker natural wage/beginner filters, follow-up refinement, skill gap, attendance count, and support tickets", async () => {
    const wageRes = await client
      .post("/api/voicehire/chat")
      .send({ message: "Find beginner jobs with salary above ₹700 per day near Pune", role: "worker", workerId: "W-1", sessionId: "s-worker" })
      .expect(200);
    expect(wageRes.body.cards?.[0]?.type).toBe("job_recommendations");
    expect(wageRes.body.cards[0].jobs.some(j => j.id === "JOB-3")).toBe(true);

    // Follow-up refinement in same session
    const refineRes = await client
      .post("/api/voicehire/chat")
      .send({ message: "Only morning shift", role: "worker", workerId: "W-1", sessionId: "s-worker" })
      .expect(200);
    expect(refineRes.body.cards[0].jobs.every(j => j.shift === "Morning Shift")).toBe(true);

    // Attendance count returns only approved days (1 approved, 1 pending)
    const attRes = await client
      .post("/api/voicehire/chat")
      .send({ message: "How many days have I worked this month?", role: "worker", workerId: "W-1" })
      .expect(200);
    expect(attRes.body.reply).toContain("1 approved day");
    expect(attRes.body.cards?.[0]?.summary?.approvedDays).toBe(1);

    // Skill gap analyzer never fabricates unverified certifications
    const gapRes = await client
      .post("/api/voicehire/skill-gap")
      .send({ workerId: "W-1", targetRole: "electrician" })
      .expect(200);
    expect(gapRes.body.data.matchedSkills).toContain("Electrical wiring");
    expect(gapRes.body.data.missingSkills).toContain("Fault detection");
    expect(gapRes.body.data.verifiedCertifications).toEqual([]);

    // Confirmation-gated job application & duplicate check
    await client
      .post("/api/voicehire/action")
      .send({ actionType: "APPLY_JOB", confirmed: false, workerId: "W-1", jobId: "JOB-3" })
      .expect(400);

    await client
      .post("/api/voicehire/action")
      .send({ actionType: "APPLY_JOB", confirmed: true, workerId: "W-1", jobId: "JOB-3" })
      .expect(201);

    await client
      .post("/api/voicehire/action")
      .send({ actionType: "APPLY_JOB", confirmed: true, workerId: "W-1", jobId: "JOB-3" })
      .expect(409);

    // Support ticket create & status retrieval
    const tktCreate = await client
      .post("/api/voicehire/support-tickets")
      .send({ workerId: "W-1", category: "Payment Dispute", subject: "Missing overtime wage", description: "Shift wage on Friday pending" })
      .expect(201);
    expect(tktCreate.body.data.status).toBe("Open");

    const tktCheck = await client
      .post("/api/voicehire/chat")
      .send({ message: "Check my support ticket status", role: "worker", workerId: "W-1" })
      .expect(200);
    expect(tktCheck.body.reply).toContain("Missing overtime wage");
  });

  it("enforces company RBAC auth, supports bulk conversational hiring drafts, and labels basic fallback interview feedback", async () => {
    // Unauthenticated company request must be gated / blocked
    const unauthChat = await client
      .post("/api/voicehire/chat")
      .send({ message: "I need 20 cleaners in Pune", role: "business" })
      .expect(200);
    expect(unauthChat.body.authRequired).toBe(true);

    await client
      .post("/api/voicehire/action")
      .send({ actionType: "PUBLISH_JOB_DRAFTS", confirmed: true, drafts: [{ title: "Cleaner", categoryId: "general", location: "Pune", stipend: "₹700/day" }] })
      .expect(401);

    // Sign JWT as BUSINESS user for CMP-1
    const companyToken = app.jwt.sign({ userId: "USR-1", email: "hr@apex.in", role: "BUSINESS", companyId: "CMP-1", companyName: "Apex Infra" });

    // Step 1: Company asks for bulk hiring
    const draft1 = await client
      .post("/api/voicehire/chat")
      .set("Authorization", `Bearer ${companyToken}`)
      .send({ message: "I need 10 cleaners and 5 electricians in Pune", role: "business", sessionId: "s-biz" })
      .expect(200);
    expect(draft1.body.cards?.[0]?.type).toBe("company_job_drafts");
    expect(draft1.body.cards[0].drafts.length).toBe(2);
    expect(draft1.body.cards[0].readyToPublish).toBe(false);

    // Step 2: Company provides wage and shift
    const draft2 = await client
      .post("/api/voicehire/chat")
      .set("Authorization", `Bearer ${companyToken}`)
      .send({ message: "₹700 per day, morning shift", role: "business", sessionId: "s-biz" })
      .expect(200);
    expect(draft2.body.cards[0].readyToPublish).toBe(true);

    // Step 3: Publish via confirmation
    const pub = await client
      .post("/api/voicehire/chat")
      .set("Authorization", `Bearer ${companyToken}`)
      .send({ message: "Confirm publish", role: "business", sessionId: "s-biz" })
      .expect(200);
    expect(pub.body.reply).toContain("Published 2 job requisition");

    // Candidate search scoped strictly to company dashboard
    const candSearch = await client
      .post("/api/voicehire/chat")
      .set("Authorization", `Bearer ${companyToken}`)
      .send({ message: "Find electricians in Pune", role: "business", sessionId: "s-biz" })
      .expect(200);
    expect(candSearch.body.cards?.[0]?.type).toBe("candidate_results");
    expect(candSearch.body.cards[0].candidates[0].name).toBe("Rohan");

    // Interview fallback feedback must be explicitly labeled when Gemini is unavailable
    const evalFallback = await client
      .post("/api/voicehire/interview-evaluate")
      .send({ role: "electrician", question: "Safety?", answer: "Turn off main breaker and wear gloves." })
      .expect(200);
    expect(evalFallback.body.isFallbackEvaluation).toBe(true);
    expect(evalFallback.body.fallbackNotice).toContain("Basic Fallback Feedback");
  });

  it("enforces EN/HI/MR language consistency across responses, resume & interview flows, and mid-session switches (TESTS 1-3, 13)", async () => {
    // TEST 1: Hindi response consistency
    const hiHelp = await client
      .post("/api/voicehire/chat")
      .send({ message: "मुझे नौकरी ढूंढने में मदद चाहिए।", role: "worker", language: "hi-IN", context: { portal: "TALENT_PORTAL", workflow: "GENERAL", language: "hi" } })
      .expect(200);
    expect(hiHelp.body.language).toBe("hi");
    expect(hiHelp.body.reply).toMatch(/[\u0900-\u097F]/); // Devanagari Hindi script

    // TEST 2: Marathi response & interview evaluation consistency
    const mrJobSearch = await client
      .post("/api/voicehire/chat")
      .send({ message: "मला नोकरी शोधण्यात मदत हवी आहे.", role: "worker", language: "mr-IN", context: { portal: "TALENT_PORTAL", workflow: "GENERAL", language: "mr" } })
      .expect(200);
    expect(mrJobSearch.body.language).toBe("mr");
    expect(mrJobSearch.body.reply).toMatch(/[\u0900-\u097F]/);

    const mrEval = await client
      .post("/api/voicehire/interview-evaluate")
      .send({ role: "electrician", question: "Safety?", answer: "मी मेन ब्रेकर बंद करतो.", lang: "mr" })
      .expect(200);
    expect(mrEval.body.language).toBe("mr");
    expect(mrEval.body.fallbackNotice).toContain("फॉलबॅक");
    expect(mrEval.body.evaluation.strengths).toMatch(/[\u0900-\u097F]/);

    // TEST 3: Mid-conversation switch English -> Hindi
    await client
      .post("/api/voicehire/chat")
      .send({ message: "Show me electrician jobs", role: "worker", language: "en-IN", sessionId: "lang-switch", context: { language: "en", conversationId: "lang-switch" } })
      .expect(200);
    const switchedToHi = await client
      .post("/api/voicehire/chat")
      .send({ message: "Only in Pune", role: "worker", language: "hi-IN", sessionId: "lang-switch", context: { language: "hi", conversationId: "lang-switch" } })
      .expect(200);
    expect(switchedToHi.body.language).toBe("hi");
    expect(switchedToHi.body.reply).toMatch(/[\u0900-\u097F]/);
  });

  it("supports business domain, profile, job editing, friendly drafts, candidate context isolation, and security checks (TESTS 4-12)", async () => {
    const companyToken = app.jwt.sign({ userId: "USR-1", email: "hr@apex.in", role: "BUSINESS", companyId: "CMP-1", companyName: "Apex Infra" });
    const headers = { Authorization: `Bearer ${companyToken}` };
    const bizCtx = { userId: "USR-1", role: "company", portal: "BUSINESS_PORTAL", workflow: "GENERAL", language: "en", conversationId: "biz-main" };

    // TEST 4: Add company domain via confirmation & verify DB state
    const addDomAsk = await client
      .post("/api/voicehire/chat")
      .set(headers)
      .send({ message: "I want to add Logistics to my company domains", role: "business", context: bizCtx })
      .expect(200);
    expect(addDomAsk.body.reply).toContain("Logistics");
    const addDomConfirm = await client
      .post("/api/voicehire/chat")
      .set(headers)
      .send({ message: "Yes", role: "business", context: bizCtx })
      .expect(200);
    expect(addDomConfirm.body.reply).toContain("Logistics");
    const domCheck = await client
      .post("/api/voicehire/chat")
      .set(headers)
      .send({ message: "Show my current domains", role: "business", context: bizCtx })
      .expect(200);
    expect(domCheck.body.reply).toContain("Logistics");

    // Company profile location update via confirmation
    await client
      .post("/api/voicehire/chat")
      .set(headers)
      .send({ message: "Update company location to Mumbai", role: "business", context: bizCtx })
      .expect(200);
    const profConfirm = await client
      .post("/api/voicehire/chat")
      .set(headers)
      .send({ message: "Yes", role: "business", context: bizCtx })
      .expect(200);
    expect(profConfirm.body.reply).toContain("updated successfully");

    // TEST 5: Update existing job salary & vacancies via chat + PATCH /api/jobs/:id
    await client
      .post("/api/voicehire/chat")
      .set(headers)
      .send({ message: "Increase vacancies for electrician job from 3 to 10", role: "business", context: bizCtx })
      .expect(200);
    const vacConfirm = await client
      .post("/api/voicehire/chat")
      .set(headers)
      .send({ message: "Yes", role: "business", context: bizCtx })
      .expect(200);
    expect(vacConfirm.body.reply).toContain("Updated");

    const patchSalRes = await client
      .patch("/api/jobs/JOB-1")
      .set(headers)
      .send({ stipend: "₹950/day" })
      .expect(200);
    expect(patchSalRes.body.data.stipend).toBe("₹950/day");

    // TEST 12: Unauthorized company action rejected (other company's JOB-2 -> 403)
    await client
      .patch("/api/jobs/JOB-2")
      .set(headers)
      .send({ stipend: "₹500/day" })
      .expect(403);

    // Friendly 1-question-at-a-time worker requisition ("I need more workers" -> "Cleaners" -> "10")
    const f1 = await client
      .post("/api/voicehire/chat")
      .set(headers)
      .send({ message: "I need more workers", role: "business", context: { ...bizCtx, conversationId: "biz-friendly" } })
      .expect(200);
    expect(f1.body.reply).toContain("Which type of workers");
    const f2 = await client
      .post("/api/voicehire/chat")
      .set(headers)
      .send({ message: "Cleaners", role: "business", context: { ...bizCtx, conversationId: "biz-friendly" } })
      .expect(200);
    expect(f2.body.reply).toContain("How many");

    // TESTS 6, 7 & 11: Candidate A (W-1) -> switch to Candidate B (W-2) -> unavailable info check -> comparison
    const candACtx = { ...bizCtx, workflow: "CANDIDATE_PROFILE", candidateId: "W-1", jobId: "JOB-1", conversationId: "cand-w1" };
    const candARes = await client
      .post("/api/voicehire/chat")
      .set(headers)
      .send({ message: "Tell me about this candidate", role: "business", context: candACtx })
      .expect(200);
    expect(candARes.body.reply).toContain("Rohan");
    expect(candARes.body.reply).toContain("ITI Electrical");

    const candBCtx = { ...bizCtx, workflow: "CANDIDATE_PROFILE", candidateId: "W-2", jobId: "JOB-1", conversationId: "cand-w2" };
    const candBRes = await client
      .post("/api/voicehire/chat")
      .set(headers)
      .send({ message: "Tell me about this candidate", role: "business", context: candBCtx })
      .expect(200);
    expect(candBRes.body.reply).toContain("Priya");
    expect(candBRes.body.reply).not.toContain("Rohan");

    const candBMissing = await client
      .post("/api/voicehire/chat")
      .set(headers)
      .send({ message: "Does this candidate have experience in electrical maintenance?", role: "business", context: candBCtx })
      .expect(200);
    expect(candBMissing.body.reply.toLowerCase()).toContain("not available");

    const candCompare = await client
      .post("/api/voicehire/chat")
      .set(headers)
      .send({ message: "Compare this candidate with the previous candidate", role: "business", context: candBCtx })
      .expect(200);
    expect(candCompare.body.reply).toContain("Priya");
    expect(candCompare.body.reply).toContain("Rohan");

    // TEST 8: Portal context isolation (Business action prompt does NOT leak into Worker session)
    const workerAfterBiz = await client
      .post("/api/voicehire/chat")
      .send({ message: "Yes", role: "worker", workerId: "W-1", context: { portal: "TALENT_PORTAL", workflow: "RESUME_BUILDER", conversationId: "worker-fresh" } })
      .expect(200);
    expect(workerAfterBiz.body.reply).not.toContain("Logistics");
    expect(workerAfterBiz.body.reply).not.toContain("domain");
  });
});
