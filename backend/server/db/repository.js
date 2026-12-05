import { buildMilestones, getJobPayText } from "../../../frontend/src/utils/contractUtils.js";
import { getPrismaClient } from "./prisma.js";

const WORKER_FIELDS = new Set([
  "id", "name", "contact", "avatar", "categoryId", "subcategoryId", "preferredRole",
  "education", "institute", "candidateReference", "location", "experienceYears", "rating",
  "completedGigs", "skills", "availability", "expectedWage", "verified", "resumeUploaded",
  "resumeFile", "resumeData", "metrics", "categoryData", "createdAt", "extraData"
]);
const JOB_FIELDS = new Set([
  "id", "title", "categoryId", "subcategoryId", "company", "companyId", "wageType", "stipend",
  "requiredCount", "hiredCount", "duration", "location", "experienceRequired",
  "skillsRequired", "shift", "employmentType", "joiningDate", "status", "description",
  "attachments", "candidatesCount", "categoryData", "createdAt", "extraData"
]);
const APPLICATION_FIELDS = new Set([
  "id", "jobId", "candidateId", "status", "appliedAt", "statusUpdatedAt", "notes",
  "createdAt", "extraData"
]);
const CONTRACT_FIELDS = new Set([
  "id", "jobId", "candidateId", "candidateName", "title", "client", "stipend",
  "escrowLocked", "startDate", "currentMilestone", "milestones", "status", "createdAt",
  "extraData"
]);
const ATTENDANCE_FIELDS = new Set([
  "id", "workerId", "workerName", "jobId", "date", "shift", "status", "hoursWorked",
  "dailyWage", "checkInTime", "checkOutTime", "supervisorApproved", "createdAt", "extraData"
]);
const VERIFICATION_FIELDS = new Set([
  "id", "entity", "type", "regNumber", "documents", "fraudRisk", "submitted", "status",
  "updatedAt", "extraData"
]);

function compact(values) {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined));
}

function getExtraData(record, knownFields) {
  const extra = Object.fromEntries(Object.entries(record).filter(([key]) => !knownFields.has(key)));
  return Object.keys(extra).length ? extra : undefined;
}

function parseDate(value) {
  if (value === undefined || value === null || value === "") return undefined;
  if (value instanceof Date) return value;
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00.000Z` : value);
}

function dateOnly(value) {
  return value instanceof Date ? value.toISOString().slice(0, 10) : value;
}

function numberValue(value) {
  return value === null || value === undefined ? value : Number(value);
}

function apiRecord(record, fields, { dateFields = [], numberFields = [], dateTimeFields = [] } = {}) {
  const output = record.extraData ? { ...record.extraData } : {};
  for (const field of fields) {
    let value = record[field];
    if (value === undefined || value === null) continue;
    if (dateFields.includes(field)) value = dateOnly(value);
    if (dateTimeFields.includes(field) && value instanceof Date) value = value.toISOString();
    if (numberFields.includes(field)) value = numberValue(value);
    output[field] = value;
  }
  return output;
}

function workerData(worker) {
  return compact({
    id: worker.id,
    name: worker.name || "Worker",
    contact: worker.contact,
    avatar: worker.avatar || (worker.name
      ? worker.name.split(" ").map(part => part[0]).join("").toUpperCase().slice(0, 2)
      : "WK"),
    categoryId: worker.categoryId || "general",
    subcategoryId: worker.subcategoryId,
    preferredRole: worker.preferredRole,
    education: worker.education,
    institute: worker.institute,
    candidateReference: worker.candidateReference,
    location: worker.location,
    experienceYears: worker.experienceYears,
    rating: worker.rating ?? null,
    completedGigs: worker.completedGigs,
    skills: worker.skills ?? [],
    availability: worker.availability,
    expectedWage: worker.expectedWage,
    verified: worker.verified,
    resumeUploaded: worker.resumeUploaded,
    resumeFile: worker.resumeFile,
    resumeData: worker.resumeData,
    metrics: worker.metrics ?? {},
    categoryData: worker.categoryData,
    extraData: worker.extraData ?? getExtraData(worker, WORKER_FIELDS),
    createdAt: parseDate(worker.createdAt)
  });
}

function jobData(job) {
  return compact({
    id: job.id,
    title: job.title,
    categoryId: job.categoryId || "general",
    subcategoryId: job.subcategoryId,
    company: job.company ?? "",
    companyId: job.companyId,
    wageType: job.wageType,
    stipend: job.stipend ?? "",
    requiredCount: job.requiredCount,
    hiredCount: job.hiredCount,
    duration: job.duration,
    location: job.location ?? "",
    experienceRequired: job.experienceRequired,
    skillsRequired: job.skillsRequired ?? [],
    shift: job.shift,
    employmentType: job.employmentType,
    joiningDate: parseDate(job.joiningDate),
    status: job.status,
    description: job.description,
    attachments: job.attachments ?? [],
    candidatesCount: job.candidatesCount,
    categoryData: job.categoryData,
    extraData: job.extraData ?? getExtraData(job, JOB_FIELDS),
    createdAt: parseDate(job.createdAt)
  });
}

function applicationData(application) {
  return compact({
    id: application.id,
    jobId: application.jobId,
    candidateId: application.candidateId,
    status: application.status || "applied",
    appliedAt: parseDate(application.appliedAt),
    statusUpdatedAt: parseDate(application.statusUpdatedAt),
    notes: application.notes,
    extraData: application.extraData ?? getExtraData(application, APPLICATION_FIELDS),
    createdAt: parseDate(application.createdAt)
  });
}

function contractData(contract) {
  return compact({
    id: contract.id,
    jobId: contract.jobId,
    candidateId: contract.candidateId,
    candidateName: contract.candidateName ?? "",
    title: contract.title ?? "",
    client: contract.client ?? "",
    stipend: contract.stipend ?? "",
    escrowLocked: contract.escrowLocked ?? contract.stipend ?? "",
    startDate: parseDate(contract.startDate),
    currentMilestone: contract.currentMilestone,
    milestones: contract.milestones ?? [],
    status: contract.status,
    extraData: contract.extraData ?? getExtraData(contract, CONTRACT_FIELDS),
    createdAt: parseDate(contract.createdAt)
  });
}

function attendanceData(record) {
  return compact({
    id: record.id,
    workerId: record.workerId,
    workerName: record.workerName ?? "",
    jobId: record.jobId,
    date: parseDate(record.date),
    shift: record.shift ?? "Day Shift",
    status: record.status ?? "Present",
    hoursWorked: record.hoursWorked,
    dailyWage: record.dailyWage,
    checkInTime: record.checkInTime,
    checkOutTime: record.checkOutTime,
    supervisorApproved: record.supervisorApproved,
    extraData: record.extraData ?? getExtraData(record, ATTENDANCE_FIELDS),
    createdAt: parseDate(record.createdAt)
  });
}

function statusNotification(status, jobTitle) {
  const messages = {
    shortlisted: ["Application shortlisted", `Your application for ${jobTitle} has been shortlisted. The company may contact you about the next interview round.`],
    interview: ["Interview stage", `Your application for ${jobTitle} has moved to the interview stage.`],
    selected: ["You have been selected", `You have been selected for ${jobTitle}. The company will share the next steps.`],
    offer_sent: ["Job offer received", `A job offer has been sent to you for ${jobTitle}. Check your Talent Portal for details.`],
    offer_accepted: ["Offer accepted", `Your offer for ${jobTitle} has been marked as accepted.`],
    hired: ["Hiring confirmed", `Your hiring for ${jobTitle} has been confirmed.`],
    rejected: ["Application update", `Your application for ${jobTitle} was not selected for this role.`],
    offer_declined: ["Offer declined", `The offer for ${jobTitle} has been marked as declined.`],
    withdrawn: ["Application withdrawn", `Your application for ${jobTitle} has been marked as withdrawn.`]
  };
  const [title, message] = messages[String(status || "").toLowerCase()] || [];
  return title ? { type: String(status).toUpperCase(), title, message } : null;
}

function validateCompanyStageTransition(existing, targetStatus) {
  const from = String(existing?.status || "applied").toLowerCase();
  const to = String(targetStatus || "").toLowerCase();
  if (!to || from === to) return;

  const extra = existing?.extraData && typeof existing.extraData === "object" ? existing.extraData : {};
  const interviewState = extra.interviewDetails?.state || null;
  const offerState = extra.offerDetails?.state || null;

  const badTransition = (message) => {
    const error = new Error(message);
    error.statusCode = 400;
    throw error;
  };

  if (from === "hired" || from === "offer_accepted") {
    badTransition("An already hired candidate cannot be moved backwards.");
  }

  if (from === "offer_declined" || from === "withdrawn" || from === "rejected") {
    if (["selected", "offer_sent", "hired", "offer_accepted"].includes(to)) {
      badTransition("Candidate declined, withdrew, or was rejected and cannot be moved forward.");
    }
  }

  if (to === "hired" || to === "offer_accepted") {
    if (offerState !== "accepted") {
      badTransition("Cannot mark candidate as Hired directly. Send an offer and wait for the candidate to accept it.");
    }
  }

  if (from === "offer_sent") {
    badTransition("Offer is awaiting candidate reply. Wait for the candidate to accept, negotiate, or decline.");
  }

  if (from === "interview" && to !== "rejected") {
    if (interviewState !== "confirmed") {
      if (interviewState === "invite_accepted") {
        badTransition("Candidate accepted the interview invite. Send a date, time, and place and wait for confirmation first.");
      }
      if (interviewState === "negotiating") {
        badTransition("Candidate requested an interview reschedule. Review and confirm the slot before moving forward.");
      }
      if (interviewState === "declined") {
        badTransition("Candidate declined the interview and cannot be moved forward.");
      }
      badTransition("Waiting for candidate to accept and confirm the interview time & place before moving forward.");
    }
  }

  if (["applied", "shortlisted"].includes(from) && ["selected", "offer_sent"].includes(to)) {
    badTransition("Candidate must complete and confirm the interview stage before moving to Selected or Offer Sent.");
  }
}

function verificationData(verification) {
  return compact({
    id: verification.id,
    entity: verification.entity ?? "",
    type: verification.type ?? "",
    regNumber: verification.regNumber ?? "",
    documents: verification.documents ?? [],
    fraudRisk: verification.fraudRisk,
    submitted: verification.submitted,
    status: verification.status,
    updatedAt: parseDate(verification.updatedAt),
    extraData: verification.extraData ?? getExtraData(verification, VERIFICATION_FIELDS)
  });
}

const workerFromDb = record => ({
  ...apiRecord(record, [
    "id", "name", "contact", "avatar", "categoryId", "subcategoryId", "preferredRole",
    "education", "institute", "candidateReference", "location", "experienceYears", "rating",
    "completedGigs", "skills", "availability", "expectedWage", "verified", "resumeUploaded",
    "resumeFile", "resumeData", "metrics", "categoryData", "createdAt"
  ], { numberFields: ["experienceYears", "rating", "completedGigs"], dateTimeFields: ["createdAt"] }),
  resumeSkills: record.extraData?.resumeSkills ?? record.resumeData?.skills ?? []
});
const jobFromDb = record => apiRecord(record, [
  "id", "title", "categoryId", "subcategoryId", "company", "companyId", "wageType", "stipend",
  "requiredCount", "hiredCount", "duration", "location", "experienceRequired",
  "skillsRequired", "shift", "employmentType", "joiningDate", "status", "description",
  "attachments", "candidatesCount", "categoryData", "createdAt"
], { dateFields: ["joiningDate"], numberFields: ["requiredCount", "hiredCount", "candidatesCount"], dateTimeFields: ["createdAt"] });
const companyFromDb = record => record ? ({
  ...(record.extraData && typeof record.extraData === "object" ? record.extraData : {}),
  id: record.id,
  name: record.name,
  type: record.type,
  regNumber: record.regNumber ?? "",
  location: record.location ?? "",
  verificationId: record.verificationId ?? null,
  domains: Array.isArray(record.domains) ? record.domains.map(d => d.domainId) : [],
  matchWeights: record.matchWeights ?? null,
  extraData: record.extraData ?? null,
  createdAt: record.createdAt instanceof Date ? record.createdAt.toISOString() : record.createdAt,
  updatedAt: record.updatedAt instanceof Date ? record.updatedAt.toISOString() : record.updatedAt
}) : null;
const applicationFromDb = record => apiRecord(record, [
  "id", "jobId", "candidateId", "status", "appliedAt", "statusUpdatedAt", "notes", "createdAt"
], { dateFields: ["appliedAt", "statusUpdatedAt"], dateTimeFields: ["createdAt"] });
const contractFromDb = record => apiRecord(record, [
  "id", "jobId", "candidateId", "candidateName", "title", "client", "stipend",
  "escrowLocked", "startDate", "currentMilestone", "milestones", "status", "createdAt"
], { dateFields: ["startDate"], dateTimeFields: ["createdAt"] });
const attendanceFromDb = record => apiRecord(record, [
  "id", "workerId", "workerName", "jobId", "date", "shift", "status", "hoursWorked",
  "dailyWage", "checkInTime", "checkOutTime", "supervisorApproved", "createdAt"
], { dateFields: ["date"], numberFields: ["hoursWorked", "dailyWage"], dateTimeFields: ["createdAt"] });
const verificationFromDb = record => apiRecord(record, [
  "id", "entity", "type", "regNumber", "documents", "fraudRisk", "submitted", "status", "updatedAt"
], { dateTimeFields: ["updatedAt"] });
const supportTicketFromDb = record => apiRecord(record, [
  "id", "workerId", "companyId", "category", "subject", "description", "status", "createdAt", "updatedAt"
], { dateTimeFields: ["createdAt", "updatedAt"] });
const aiAuditLogFromDb = record => apiRecord(record, [
  "id", "actorRole", "actorId", "actionType", "targetType", "targetId", "summary", "payload", "createdAt"
], { dateTimeFields: ["createdAt"] });

export function createRepository(prismaClient) {
  const client = () => typeof prismaClient === "function" ? prismaClient() : prismaClient;

  async function createApplicationIn(transaction, application) {
    return applicationFromDb(await transaction.application.create({
      data: applicationData(application)
    }));
  }

  async function addWorkerWith(transaction, worker) {
    return workerFromDb(await transaction.worker.create({ data: workerData(worker) }));
  }

  async function addJobWith(transaction, job) {
    return jobFromDb(await transaction.job.create({ data: jobData(job) }));
  }

  async function addContractWith(transaction, contract) {
    return contractFromDb(await transaction.contract.create({ data: contractData(contract) }));
  }

  async function addAttendanceWith(transaction, record) {
    return attendanceFromDb(await transaction.attendance.create({ data: attendanceData(record) }));
  }

  async function addVerificationWith(transaction, verification) {
    return verificationFromDb(await transaction.verification.create({ data: verificationData(verification) }));
  }

  return {
    async connect() {
      await client().$connect();
    },
    async disconnect() {
      await client().$disconnect();
    },
    async getWorkers(filter = {}) {
      const where = filter.categoryId && filter.categoryId !== "all"
        ? { categoryId: filter.categoryId }
        : undefined;
      const records = await client().worker.findMany({ where, orderBy: { createdAt: "desc" } });
      return records.map(workerFromDb);
    },
    async addWorker(worker) {
      return addWorkerWith(client(), worker);
    },
    async updateWorkerProfile(workerId, patch = {}) {
      const database = client();
      const existing = await database.worker.findUnique({ where: { id: workerId } });
      if (!existing) return null;
      const skillsArray = patch.skills !== undefined
        ? (Array.isArray(patch.skills) ? patch.skills : String(patch.skills).split(",").map(s => s.trim()).filter(Boolean))
        : undefined;
      const expNum = patch.experienceYears !== undefined ? Number(patch.experienceYears) : undefined;
      const updated = await database.worker.update({
        where: { id: workerId },
        data: compact({
          name: patch.name !== undefined ? String(patch.name).trim() : undefined,
          contact: patch.contact !== undefined ? String(patch.contact).trim() : undefined,
          categoryId: patch.categoryId !== undefined ? String(patch.categoryId).trim() : undefined,
          preferredRole: patch.preferredRole !== undefined ? String(patch.preferredRole).trim() : undefined,
          education: patch.education !== undefined ? String(patch.education).trim() : undefined,
          location: patch.location !== undefined ? String(patch.location).trim() : undefined,
          experienceYears: Number.isFinite(expNum) ? expNum : undefined,
          skills: skillsArray,
          availability: patch.availability !== undefined ? String(patch.availability).trim() : undefined,
          expectedWage: patch.expectedWage !== undefined ? String(patch.expectedWage).trim() : undefined
        })
      });
      return workerFromDb(updated);
    },
    async bulkAddWorkers(workers) {
      return client().$transaction(async transaction => {
        const added = [];
        for (const worker of workers) added.push(await addWorkerWith(transaction, worker));
        return added;
      });
    },
    async updateWorkerResume(workerId, resumeData) {
      const database = client();
      let worker = await database.worker.findFirst({
        where: {
          OR: [
            { id: workerId },
            ...(resumeData.name ? [{ name: { equals: resumeData.name, mode: "insensitive" } }] : [])
          ]
        }
      });
      if (!worker) {
        return addWorkerWith(database, {
          name: resumeData.name || "Worker",
          preferredRole: resumeData.role || "General Worker",
          categoryId: resumeData.category || "general",
          location: resumeData.location || "Bengaluru",
          experienceYears: Number.parseFloat(resumeData.experienceYears) || 1.5,
          skills: Array.isArray(resumeData.skills)
            ? resumeData.skills
            : resumeData.skills
              ? String(resumeData.skills).split(",")
              : ["Practical Skills"],
          availability: resumeData.availability || "Immediate",
          expectedWage: resumeData.expectedWage || "₹750 / day",
          resumeUploaded: true,
          resumeFile: resumeData.fileName || undefined,
          resumeData
        });
      }

      const newSkills = Array.isArray(resumeData.skills)
        ? resumeData.skills
        : resumeData.skills
          ? String(resumeData.skills).split(",")
          : [];
      const parsedExperienceYears = Number.parseFloat(resumeData.experienceYears);
      const updated = await database.worker.update({
        where: { id: worker.id },
        data: compact({
          preferredRole: resumeData.role || worker.preferredRole,
          skills: Array.from(new Set([...(worker.skills || []), ...newSkills])),
          experienceYears: Number.isFinite(parsedExperienceYears) ? parsedExperienceYears : undefined,
          education: resumeData.education || undefined,
          location: resumeData.location || undefined,
          availability: resumeData.availability || undefined,
          resumeUploaded: true,
          resumeFile: resumeData.fileName || worker.resumeFile || undefined,
          resumeData
        })
      });
      return workerFromDb(updated);
    },
    async getJobs(filter = {}) {
      const where = filter.categoryId && filter.categoryId !== "all"
        ? { categoryId: filter.categoryId }
        : undefined;
      const records = await client().job.findMany({ where, orderBy: { createdAt: "desc" } });
      return records.map(jobFromDb);
    },
    async addJob(job) {
      return addJobWith(client(), {
        status: "Active Hiring",
        candidatesCount: 0,
        ...job
      });
    },
    async bulkAddJobs(jobs) {
      return client().$transaction(async transaction => {
        const added = [];
        for (const job of jobs) {
          added.push(await addJobWith(transaction, {
            status: "Active Hiring",
            candidatesCount: 0,
            ...job
          }));
        }
        return added;
      });
    },
    async updateJob(jobId, patch = {}) {
      const database = client();
      const existing = await database.job.findUnique({ where: { id: jobId } });
      if (!existing) return null;
      const updateData = compact({
        title: patch.title !== undefined ? String(patch.title).trim() : undefined,
        categoryId: patch.categoryId !== undefined ? String(patch.categoryId).trim() : undefined,
        subcategoryId: patch.subcategoryId !== undefined ? patch.subcategoryId : undefined,
        wageType: patch.wageType !== undefined ? patch.wageType : undefined,
        stipend: patch.stipend !== undefined ? String(patch.stipend).trim() : undefined,
        requiredCount: patch.requiredCount !== undefined ? Number(patch.requiredCount) : undefined,
        hiredCount: patch.hiredCount !== undefined ? Number(patch.hiredCount) : undefined,
        duration: patch.duration !== undefined ? patch.duration : undefined,
        location: patch.location !== undefined ? String(patch.location).trim() : undefined,
        experienceRequired: patch.experienceRequired !== undefined ? String(patch.experienceRequired).trim() : undefined,
        skillsRequired: Array.isArray(patch.skillsRequired) ? patch.skillsRequired : undefined,
        shift: patch.shift !== undefined ? String(patch.shift).trim() : undefined,
        employmentType: patch.employmentType !== undefined ? patch.employmentType : undefined,
        status: patch.status !== undefined ? String(patch.status).trim() : undefined,
        description: patch.description !== undefined ? String(patch.description).trim() : undefined
      });
      const updated = await database.job.update({
        where: { id: jobId },
        data: updateData
      });
      return jobFromDb(updated);
    },
    async getApplications(filter = {}) {
      const where = {};
      if (filter.jobId) where.jobId = filter.jobId;
      if (filter.candidateId) where.candidateId = filter.candidateId;
      const records = await client().application.findMany({
        where,
        orderBy: { createdAt: "desc" }
      });
      return records.map(applicationFromDb);
    },

    async getNotifications(workerId) {
  return client().notification.findMany({
    where: { workerId },
    orderBy: { createdAt: "desc" }
  });
},
    async createApplication(application) {
      const database = client();
      const [job, candidate] = await Promise.all([
        database.job.findUnique({ where: { id: application.jobId } }),
        database.worker.findUnique({ where: { id: application.candidateId } })
      ]);
      if (!job || !candidate) {
        const error = new Error("Selected job or candidate does not exist.");
        error.code = "JOB_OR_CANDIDATE_NOT_FOUND";
        throw error;
      }
      const existing = await database.application.findFirst({
        where: { jobId: application.jobId, candidateId: application.candidateId }
      });
      if (existing) {
        const error = new Error("You have already applied for this job.");
        error.code = "APPLICATION_EXISTS";
        throw error;
      }
      return createApplicationIn(database, { ...application, status: "applied", appliedAt: new Date(), statusUpdatedAt: new Date() });
    },
    async withdrawApplication(applicationId, ownerWorkerId = null) {
      const database = client();
      const existing = await database.application.findUnique({ where: { id: applicationId } });
      if (!existing) return { status: "not_found" };
      if (ownerWorkerId && existing.candidateId !== ownerWorkerId) {
        return { status: "forbidden" };
      }
      if (String(existing.status || "").toLowerCase() !== "applied") {
        return { status: "cannot_withdraw" };
      }
      await database.application.delete({ where: { id: applicationId } });
      return { status: "deleted", id: applicationId };
    },
    async updateApplicationStatus(id, status, notes = "") {
  return client().$transaction(async transaction => {
    const existing = await transaction.application.findUnique({
      where: { id },
      include: { candidate: true, job: true }
    });

    if (!existing) return null;

    validateCompanyStageTransition(existing, status);

    const nextExtra = existing.extraData && typeof existing.extraData === "object" ? { ...existing.extraData } : {};
    if (String(status).toLowerCase() === "interview" && !nextExtra.interviewDetails) {
      const now = new Date().toISOString();
      nextExtra.interviewDetails = {
        state: "invite_sent",
        notes: notes || "",
        candidateProposal: null,
        updatedAt: now,
        history: [{ actor: "company", action: "invite_sent", summary: "Sent interview shortlist invitation", at: now }]
      };
    }

    const updated = await transaction.application.update({
      where: { id },
      data: {
        status,
        statusUpdatedAt: new Date(),
        notes: notes || undefined,
        ...(Object.keys(nextExtra).length > 0 ? { extraData: nextExtra } : {})
      }
    });

    // Notify the worker whenever the application enters a meaningful new hiring stage.
    const notification = statusNotification(status, existing.job?.title || "the position");
    if (notification && existing.candidateId && existing.status.toLowerCase() !== status.toLowerCase()) {
      await transaction.notification.create({
        data: {
          workerId: existing.candidateId,
          ...notification,
          jobId: existing.jobId || undefined,
          applicationId: existing.id
        }
      });
    }

    return applicationFromDb(updated);
  });
},
    async handleCompanyInterviewAction(id, payload = {}) {
      return client().$transaction(async transaction => {
        const existing = await transaction.application.findUnique({
          where: { id },
          include: { candidate: true, job: true }
        });
        if (!existing) return null;
        if (existing.status.toLowerCase() === "hired") {
          const error = new Error("An already hired candidate cannot be moved back to interview.");
          error.statusCode = 400;
          throw error;
        }

        const extra = existing.extraData && typeof existing.extraData === "object" ? { ...existing.extraData } : {};
        const prev = extra.interviewDetails && typeof extra.interviewDetails === "object" ? { ...extra.interviewDetails } : {};
        const history = Array.isArray(prev.history) ? [...prev.history] : [];
        const now = new Date().toISOString();
        const jobTitle = existing.job?.title || "the position";
        const companyName = existing.job?.company || "the company";
        const action = payload.action;

        let nextStatus = "interview";
        let nextInterview = { ...prev, updatedAt: now };
        let notif;

        if (action === "invite") {
          nextInterview = {
            ...nextInterview,
            state: "invite_sent",
            notes: payload.notes ?? prev.notes ?? "",
            candidateProposal: null,
            history: [...history, { actor: "company", action: "invite_sent", summary: "Sent interview shortlist invitation", at: now }]
          };
          notif = {
            type: "INTERVIEW",
            title: "Shortlisted for Interview",
            message: `You are shortlisted for an interview for ${jobTitle} at ${companyName}. Accept or decline in your Talent Portal.`
          };
        } else if (action === "schedule") {
          const date = String(payload.date || "").trim();
          const time = String(payload.time || "").trim();
          if (!date || !time) {
            const error = new Error("Interview date and time are required.");
            error.statusCode = 400;
            throw error;
          }
          const mode = String(payload.mode || "In-Person").trim();
          const place = String(payload.place || existing.job?.location || "").trim();
          nextInterview = {
            ...nextInterview,
            state: "slot_sent",
            date,
            time,
            mode,
            place,
            notes: payload.notes ?? "",
            candidateProposal: null,
            history: [
              ...history,
              { actor: "company", action: "slot_sent", summary: `${date} at ${time} (${mode}${place ? ` • ${place}` : ""})`, at: now }
            ]
          };
          notif = {
            type: "INTERVIEW",
            title: "Interview Schedule Received",
            message: `Interview scheduled for ${jobTitle} (${companyName}) on ${date} at ${time} (${mode}${place ? ` • ${place}` : ""}). Accept or request a reschedule in your Talent Portal.`
          };
        } else if (action === "accept_proposal") {
          const proposal = prev.candidateProposal || {};
          const date = String(payload.date || proposal.date || prev.date || "").trim();
          const time = String(payload.time || proposal.time || prev.time || "").trim();
          const mode = String(payload.mode || proposal.mode || prev.mode || "In-Person").trim();
          const place = String(payload.place || proposal.place || prev.place || existing.job?.location || "").trim();
          if (!date || !time) {
            const error = new Error("No proposed interview date and time found to confirm.");
            error.statusCode = 400;
            throw error;
          }
          nextInterview = {
            ...nextInterview,
            state: "confirmed",
            date,
            time,
            mode,
            place,
            notes: payload.notes ?? proposal.note ?? prev.notes ?? "",
            candidateProposal: null,
            history: [
              ...history,
              { actor: "company", action: "slot_confirmed", summary: `Accepted requested slot: ${date} at ${time}`, at: now }
            ]
          };
          notif = {
            type: "INTERVIEW",
            title: "Interview Reschedule Confirmed",
            message: `Your requested interview slot for ${jobTitle} (${date} at ${time}${place ? ` • ${place}` : ""}) has been confirmed.`
          };
        } else if (action === "reject") {
          nextStatus = "rejected";
          nextInterview = {
            ...nextInterview,
            state: "declined",
            notes: payload.notes ?? prev.notes ?? "",
            candidateProposal: null,
            history: [...history, { actor: "company", action: "rejected", summary: "Application not moved forward", at: now }]
          };
          notif = statusNotification("rejected", jobTitle);
        }

        const updated = await transaction.application.update({
          where: { id },
          data: {
            status: nextStatus,
            statusUpdatedAt: new Date(),
            extraData: { ...extra, interviewDetails: nextInterview }
          }
        });

        if (notif && existing.candidateId) {
          await transaction.notification.create({
            data: {
              workerId: existing.candidateId,
              ...notif,
              jobId: existing.jobId || undefined,
              applicationId: existing.id
            }
          });
        }

        return applicationFromDb(updated);
      });
    },
    async handleCandidateInterviewResponse(id, payload = {}) {
      return client().$transaction(async transaction => {
        const existing = await transaction.application.findUnique({
          where: { id },
          include: { candidate: true, job: true }
        });
        if (!existing) return null;

        const extra = existing.extraData && typeof existing.extraData === "object" ? { ...existing.extraData } : {};
        const prev = extra.interviewDetails && typeof extra.interviewDetails === "object" ? { ...extra.interviewDetails } : {};
        const history = Array.isArray(prev.history) ? [...prev.history] : [];
        const now = new Date().toISOString();
        const jobTitle = existing.job?.title || "the position";
        const companyName = existing.job?.company || "the company";
        const action = payload.action;

        let nextStatus = "interview";
        let nextInterview = { ...prev, updatedAt: now };
        let notif;

        if (action === "accept_invite") {
          nextInterview = {
            ...nextInterview,
            state: "invite_accepted",
            history: [...history, { actor: "candidate", action: "invite_accepted", summary: "Accepted interview shortlist invitation", at: now }]
          };
          notif = {
            type: "INTERVIEW",
            title: "Interview Invitation Accepted",
            message: `You accepted the interview invitation for ${jobTitle}. ${companyName} will send your interview date, time, and place.`
          };
        } else if (action === "accept_slot") {
          nextInterview = {
            ...nextInterview,
            state: "confirmed",
            candidateProposal: null,
            history: [
              ...history,
              { actor: "candidate", action: "slot_confirmed", summary: `Confirmed ${prev.date || ""} at ${prev.time || ""}`.trim(), at: now }
            ]
          };
          notif = {
            type: "INTERVIEW",
            title: "Interview Confirmed",
            message: `Your interview for ${jobTitle} is confirmed for ${prev.date || "scheduled date"} at ${prev.time || "scheduled time"}${prev.place ? ` (${prev.place})` : ""}.`
          };
        } else if (action === "negotiate") {
          const date = String(payload.date || "").trim();
          const time = String(payload.time || "").trim();
          const mode = String(payload.mode || prev.mode || "").trim();
          const place = String(payload.place || "").trim();
          const note = String(payload.note || "").trim();
          if (!date && !time && !note) {
            const error = new Error("Please suggest a preferred date, time, or reschedule note.");
            error.statusCode = 400;
            throw error;
          }
          const candidateProposal = { date, time, mode, place, note, proposedAt: now };
          nextInterview = {
            ...nextInterview,
            state: "negotiating",
            candidateProposal,
            history: [
              ...history,
              { actor: "candidate", action: "reschedule_requested", summary: `${date || "Flexible date"} ${time || ""} ${note ? `- ${note}` : ""}`.trim(), at: now }
            ]
          };
          notif = {
            type: "INTERVIEW",
            title: "Interview Reschedule Requested",
            message: `Reschedule request sent for ${jobTitle}: ${[date, time].filter(Boolean).join(" at ")}${note ? ` (${note})` : ""}.`
          };
        } else if (action === "decline") {
          nextStatus = "withdrawn";
          nextInterview = {
            ...nextInterview,
            state: "declined",
            declineReason: String(payload.note || "").trim(),
            history: [
              ...history,
              { actor: "candidate", action: "declined", summary: payload.note ? `Declined: ${payload.note}` : "Declined interview", at: now }
            ]
          };
          notif = {
            type: "INTERVIEW_DECLINED",
            title: "Interview Declined",
            message: `You declined the interview for ${jobTitle}.${payload.note ? ` Reason: ${payload.note}` : ""}`
          };
        }

        const updated = await transaction.application.update({
          where: { id },
          data: {
            status: nextStatus,
            statusUpdatedAt: new Date(),
            extraData: { ...extra, interviewDetails: nextInterview }
          }
        });

        if (notif && existing.candidateId) {
          await transaction.notification.create({
            data: {
              workerId: existing.candidateId,
              ...notif,
              jobId: existing.jobId || undefined,
              applicationId: existing.id
            }
          });
        }

        return applicationFromDb(updated);
      });
    },
    async handleCompanyOfferAction(id, payload = {}) {
      return client().$transaction(async transaction => {
        const existing = await transaction.application.findUnique({
          where: { id },
          include: { candidate: true, job: true }
        });
        if (!existing) return null;

        const job = existing.job ? jobFromDb(existing.job) : null;
        const candidate = existing.candidate ? workerFromDb(existing.candidate) : null;
        const extra = existing.extraData && typeof existing.extraData === "object" ? { ...existing.extraData } : {};
        const prev = extra.offerDetails && typeof extra.offerDetails === "object" ? { ...extra.offerDetails } : {};
        const history = Array.isArray(prev.history) ? [...prev.history] : [];
        const now = new Date().toISOString();
        const jobTitle = job?.title || "the position";
        const companyName = job?.company || "Employer";
        const action = payload.action;

        let linkedContract = prev.contractId
          ? await transaction.contract.findUnique({ where: { id: prev.contractId } })
          : null;
        if (!linkedContract && existing.jobId && existing.candidateId) {
          linkedContract = await transaction.contract.findFirst({
            where: { jobId: existing.jobId, candidateId: existing.candidateId },
            orderBy: { createdAt: "desc" }
          });
        }

        let nextStatus = "offer_sent";
        let nextOffer = { ...prev, updatedAt: now };
        let notif;
        let savedContract = linkedContract ? contractFromDb(linkedContract) : null;

        if (action === "send" || action === "counter") {
          const currentStatus = String(existing.status || "applied").toLowerCase();
          const interviewState = extra.interviewDetails?.state || null;
          if (action === "send") {
            if (["applied", "shortlisted"].includes(currentStatus)) {
              const error = new Error("Candidate must complete and confirm an interview before receiving an offer.");
              error.statusCode = 400;
              throw error;
            }
            if (currentStatus === "interview" && interviewState !== "confirmed") {
              const error = new Error("Wait for the candidate to confirm the interview time & place before sending an offer.");
              error.statusCode = 400;
              throw error;
            }
          }
          const stipend = String(payload.stipend || prev.stipend || getJobPayText(job) || candidate?.expectedWage || "To be agreed").trim();
          const joiningDate = String(payload.joiningDate || prev.joiningDate || job?.joiningDate || new Date().toISOString().slice(0, 10)).trim();
          const location = String(payload.location || prev.location || job?.location || "").trim();
          const shift = String(payload.shift || prev.shift || job?.shift || "General").trim();
          const notes = String(payload.notes ?? "").trim();

          if (linkedContract) {
            const updatedContract = await transaction.contract.update({
              where: { id: linkedContract.id },
              data: {
                stipend,
                escrowLocked: stipend,
                startDate: parseDate(joiningDate),
                status: "Offer Sent",
                currentMilestone: "Awaiting worker acceptance",
                milestones: buildMilestones({ stipend }),
                extraData: { ...(linkedContract.extraData || {}), location, shift, notes }
              }
            });
            savedContract = contractFromDb(updatedContract);
          } else {
            savedContract = await addContractWith(transaction, {
              jobId: existing.jobId,
              candidateId: existing.candidateId,
              candidateName: candidate?.name || "Associate",
              title: jobTitle,
              client: companyName,
              stipend,
              escrowLocked: stipend,
              startDate: joiningDate,
              currentMilestone: "Awaiting worker acceptance",
              status: "Offer Sent",
              milestones: buildMilestones({ stipend }),
              extraData: { location, shift, notes }
            });
          }

          nextOffer = {
            ...nextOffer,
            contractId: savedContract.id,
            state: "offer_sent",
            stipend,
            joiningDate,
            location,
            shift,
            notes,
            candidateProposal: null,
            history: [
              ...history,
              { actor: "company", action: action === "counter" ? "counter_offer" : "offer_sent", summary: `${stipend} • Joining ${joiningDate}`, at: now }
            ]
          };
          notif = {
            type: "OFFER_SENT",
            title: action === "counter" ? "Revised Job Offer Received" : "Job Offer Received",
            message: `${action === "counter" ? "Revised offer" : "Job offer"} for ${jobTitle} at ${companyName}: ${stipend} • Joining: ${joiningDate}${location ? ` • ${location}` : ""}. Accept, negotiate, or decline in your Talent Portal.`
          };
        } else if (action === "accept_proposal") {
          const proposal = prev.candidateProposal || {};
          const stipend = String(payload.stipend || proposal.stipend || prev.stipend || getJobPayText(job) || "To be agreed").trim();
          const joiningDate = String(payload.joiningDate || proposal.joiningDate || prev.joiningDate || new Date().toISOString().slice(0, 10)).trim();
          const shift = String(payload.shift || proposal.shift || prev.shift || "General").trim();
          const location = String(payload.location || prev.location || job?.location || "").trim();

          if (linkedContract) {
            const updatedContract = await transaction.contract.update({
              where: { id: linkedContract.id },
              data: {
                stipend,
                escrowLocked: stipend,
                startDate: parseDate(joiningDate),
                status: "Active",
                currentMilestone: "Milestone 1: Onboarding & Compliance",
                milestones: buildMilestones({ stipend }),
                extraData: { ...(linkedContract.extraData || {}), location, shift }
              }
            });
            savedContract = contractFromDb(updatedContract);
          } else {
            savedContract = await addContractWith(transaction, {
              jobId: existing.jobId,
              candidateId: existing.candidateId,
              candidateName: candidate?.name || "Associate",
              title: jobTitle,
              client: companyName,
              stipend,
              escrowLocked: stipend,
              startDate: joiningDate,
              currentMilestone: "Milestone 1: Onboarding & Compliance",
              status: "Active",
              milestones: buildMilestones({ stipend }),
              extraData: { location, shift }
            });
          }

          if (existing.status.toLowerCase() !== "hired" && existing.jobId) {
            await transaction.job.update({ where: { id: existing.jobId }, data: { hiredCount: { increment: 1 } } });
          }

          nextStatus = "hired";
          nextOffer = {
            ...nextOffer,
            contractId: savedContract.id,
            state: "accepted",
            stipend,
            joiningDate,
            location,
            shift,
            candidateProposal: null,
            history: [
              ...history,
              { actor: "company", action: "accepted_proposal", summary: `Accepted candidate terms (${stipend}, joining ${joiningDate}) & confirmed hire`, at: now }
            ]
          };
          notif = {
            type: "HIRED",
            title: "Offer Terms Accepted & Hired",
            message: `${companyName} accepted your proposed terms (${stipend}, joining ${joiningDate}) for ${jobTitle}. Your contract is now active!`
          };
        } else if (action === "withdraw") {
          if (linkedContract) {
            const updatedContract = await transaction.contract.update({
              where: { id: linkedContract.id },
              data: { status: "Declined", currentMilestone: "Offer withdrawn" }
            });
            savedContract = contractFromDb(updatedContract);
          }
          nextStatus = "offer_declined";
          nextOffer = {
            ...nextOffer,
            state: "declined",
            declineReason: String(payload.notes || "Withdrawn by company").trim(),
            candidateProposal: null,
            history: [...history, { actor: "company", action: "withdrawn", summary: "Offer withdrawn by company", at: now }]
          };
          notif = statusNotification("offer_declined", jobTitle);
        }

        const updated = await transaction.application.update({
          where: { id },
          data: {
            status: nextStatus,
            statusUpdatedAt: new Date(),
            extraData: { ...extra, offerDetails: nextOffer }
          }
        });

        if (notif && existing.candidateId) {
          await transaction.notification.create({
            data: {
              workerId: existing.candidateId,
              ...notif,
              jobId: existing.jobId || undefined,
              applicationId: existing.id
            }
          });
        }

        return { application: applicationFromDb(updated), contract: savedContract };
      });
    },
    async handleCandidateOfferResponse(id, payload = {}) {
      return client().$transaction(async transaction => {
        const existing = await transaction.application.findUnique({
          where: { id },
          include: { candidate: true, job: true }
        });
        if (!existing) return null;

        const job = existing.job ? jobFromDb(existing.job) : null;
        const candidate = existing.candidate ? workerFromDb(existing.candidate) : null;
        const extra = existing.extraData && typeof existing.extraData === "object" ? { ...existing.extraData } : {};
        const prev = extra.offerDetails && typeof extra.offerDetails === "object" ? { ...extra.offerDetails } : {};
        const history = Array.isArray(prev.history) ? [...prev.history] : [];
        const now = new Date().toISOString();
        const jobTitle = job?.title || "the position";
        const action = payload.action;

        let linkedContract = prev.contractId
          ? await transaction.contract.findUnique({ where: { id: prev.contractId } })
          : null;
        if (!linkedContract && existing.jobId && existing.candidateId) {
          linkedContract = await transaction.contract.findFirst({
            where: { jobId: existing.jobId, candidateId: existing.candidateId },
            orderBy: { createdAt: "desc" }
          });
        }

        let nextStatus = existing.status;
        let nextOffer = { ...prev, updatedAt: now };
        let notif;
        let savedContract = linkedContract ? contractFromDb(linkedContract) : null;

        if (action === "accept") {
          if (linkedContract) {
            const updatedContract = await transaction.contract.update({
              where: { id: linkedContract.id },
              data: { status: "Active", currentMilestone: "Milestone 1: Onboarding & Compliance" }
            });
            savedContract = contractFromDb(updatedContract);
          } else {
            const stipend = prev.stipend || getJobPayText(job) || "To be agreed";
            savedContract = await addContractWith(transaction, {
              jobId: existing.jobId,
              candidateId: existing.candidateId,
              candidateName: candidate?.name || "Associate",
              title: jobTitle,
              client: job?.company || "Employer",
              stipend,
              escrowLocked: stipend,
              startDate: prev.joiningDate || new Date().toISOString().slice(0, 10),
              currentMilestone: "Milestone 1: Onboarding & Compliance",
              status: "Active",
              milestones: buildMilestones({ stipend })
            });
          }

          if (existing.status.toLowerCase() !== "hired" && existing.jobId) {
            await transaction.job.update({ where: { id: existing.jobId }, data: { hiredCount: { increment: 1 } } });
          }

          nextStatus = "hired";
          nextOffer = {
            ...nextOffer,
            contractId: savedContract.id,
            state: "accepted",
            candidateProposal: null,
            history: [...history, { actor: "candidate", action: "accepted", summary: "Accepted offer terms", at: now }]
          };
          notif = statusNotification("hired", jobTitle);
        } else if (action === "negotiate") {
          const stipend = String(payload.stipend || "").trim();
          const joiningDate = String(payload.joiningDate || "").trim();
          const shift = String(payload.shift || "").trim();
          const note = String(payload.note || "").trim();
          if (!stipend && !joiningDate && !note) {
            const error = new Error("Please specify your expected wage, joining date, or negotiation note.");
            error.statusCode = 400;
            throw error;
          }
          if (linkedContract) {
            const updatedContract = await transaction.contract.update({
              where: { id: linkedContract.id },
              data: { currentMilestone: "Candidate requested offer negotiation" }
            });
            savedContract = contractFromDb(updatedContract);
          }

          nextStatus = "offer_sent";
          nextOffer = {
            ...nextOffer,
            state: "negotiating",
            candidateProposal: { stipend, joiningDate, shift, note, proposedAt: now },
            history: [
              ...history,
              { actor: "candidate", action: "negotiating", summary: `${stipend || prev.stipend || "Terms"} ${joiningDate ? `• Joining ${joiningDate}` : ""} ${note ? `- ${note}` : ""}`.trim(), at: now }
            ]
          };
          notif = {
            type: "OFFER_NEGOTIATION",
            title: "Offer Negotiation Sent",
            message: `You proposed counter-terms for ${jobTitle}: ${stipend || prev.stipend || "Current pay"}${joiningDate ? ` • Joining: ${joiningDate}` : ""}${note ? ` (${note})` : ""}.`
          };
        } else if (action === "decline") {
          if (linkedContract) {
            const updatedContract = await transaction.contract.update({
              where: { id: linkedContract.id },
              data: { status: "Declined", currentMilestone: "Offer declined" }
            });
            savedContract = contractFromDb(updatedContract);
          }
          nextStatus = "offer_declined";
          nextOffer = {
            ...nextOffer,
            state: "declined",
            declineReason: String(payload.note || "").trim(),
            candidateProposal: null,
            history: [...history, { actor: "candidate", action: "declined", summary: payload.note ? `Declined: ${payload.note}` : "Declined offer", at: now }]
          };
          notif = statusNotification("offer_declined", jobTitle);
        }

        const updated = await transaction.application.update({
          where: { id },
          data: {
            status: nextStatus,
            statusUpdatedAt: new Date(),
            extraData: { ...extra, offerDetails: nextOffer }
          }
        });

        if (notif && existing.candidateId) {
          await transaction.notification.create({
            data: {
              workerId: existing.candidateId,
              ...notif,
              jobId: existing.jobId || undefined,
              applicationId: existing.id
            }
          });
        }

        return { application: applicationFromDb(updated), contract: savedContract };
      });
    },
    
async bulkUpdateApplications(ids, status) {
  return client().$transaction(async transaction => {
    const existingRecords = await transaction.application.findMany({
      where: { id: { in: ids } },
      include: { job: true, candidate: true }
    });

    for (const record of existingRecords) {
      validateCompanyStageTransition(record, status);
    }

    const eligibleIds = existingRecords.map(record => record.id);
    const nowIso = new Date().toISOString();

    for (const record of existingRecords) {
      const nextExtra = record.extraData && typeof record.extraData === "object" ? { ...record.extraData } : {};
      if (String(status).toLowerCase() === "interview" && !nextExtra.interviewDetails) {
        nextExtra.interviewDetails = {
          state: "invite_sent",
          notes: "",
          candidateProposal: null,
          updatedAt: nowIso,
          history: [{ actor: "company", action: "invite_sent", summary: "Sent interview shortlist invitation", at: nowIso }]
        };
      }
      await transaction.application.update({
        where: { id: record.id },
        data: {
          status,
          statusUpdatedAt: new Date(),
          ...(Object.keys(nextExtra).length > 0 ? { extraData: nextExtra } : {})
        }
      });
    }

    // Create one worker notification for each real status transition.
    for (const record of existingRecords) {
      const notification = statusNotification(status, record.job?.title || "the position");
      if (notification && record.candidateId && record.status.toLowerCase() !== status.toLowerCase()) {
        await transaction.notification.create({
          data: {
            workerId: record.candidateId,
            ...notification,
            jobId: record.jobId || undefined,
            applicationId: record.id
          }
        });
      }
    }

    const updatedRecords = await transaction.application.findMany({
      where: { id: { in: eligibleIds } },
      orderBy: { createdAt: "desc" }
    });

    return updatedRecords.map(applicationFromDb);
  });
},

    async bulkHireCandidates({ jobId, candidateIds, clientName, customStipend }) {
      return client().$transaction(async transaction => {
        const jobRecord = await transaction.job.findUnique({ where: { id: jobId } });
        const job = jobRecord ? jobFromDb(jobRecord) : null;
        const results = [];

        for (const candidateId of candidateIds) {
          const candidateRecord = await transaction.worker.findUnique({ where: { id: candidateId } });
          if (!candidateRecord) continue;
          const candidate = workerFromDb(candidateRecord);
          let applicationRecord = await transaction.application.findFirst({
            where: { jobId, candidateId }
          });
          const previousStatus = applicationRecord?.status;
          let application;
          if (applicationRecord) {
            applicationRecord = await transaction.application.update({
              where: { id: applicationRecord.id },
              data: { status: "offer_sent", statusUpdatedAt: new Date() }
            });
            application = applicationFromDb(applicationRecord);
          } else {
            application = await createApplicationIn(transaction, {
              jobId,
              candidateId,
              status: "offer_sent",
              notes: "Offer sent. Awaiting worker response."
            });
          }

          if (previousStatus !== "offer_sent") {
            const notification = statusNotification("offer_sent", job?.title || "the position");
            if (notification) await transaction.notification.create({
              data: { workerId: candidateId, ...notification, jobId: job?.id, applicationId: application.id }
            });
          }

          const payText = customStipend || getJobPayText(job) || candidate.expectedWage || "";
          const contract = await addContractWith(transaction, {
            jobId: job?.id,
            candidateId,
            candidateName: candidate.name,
            title: job?.title || "B2B Workforce Engagement",
            client: clientName || job?.company || "Employer",
            stipend: payText || "To be agreed",
            escrowLocked: payText || "To be agreed",
            startDate: new Date().toISOString().slice(0, 10),
            currentMilestone: "Awaiting worker acceptance",
            status: "Offer Sent",
            milestones: buildMilestones({ stipend: payText })
          });
          results.push({ candidate, contract, application });
        }

        return results;
      });
    },
    async getContracts() {
      const records = await client().contract.findMany({ orderBy: { createdAt: "desc" } });
      return records.map(contractFromDb);
    },
    async createContract(contract) {
      return client().$transaction(async transaction => {
        const saved = await addContractWith(transaction, contract);
        if (contract.jobId && contract.candidateId) {
          const existingApplication = await transaction.application.findFirst({
            where: { jobId: contract.jobId, candidateId: contract.candidateId }
          });
          let applicationId;
          let previousStatus;
          if (existingApplication) {
            applicationId = existingApplication.id;
            previousStatus = existingApplication.status;
            await transaction.application.update({ where: { id: existingApplication.id }, data: { status: "offer_sent", statusUpdatedAt: new Date() } });
          } else {
            const createdApplication = await createApplicationIn(transaction, { jobId: contract.jobId, candidateId: contract.candidateId, status: "offer_sent", notes: "Offer sent. Awaiting worker response." });
            applicationId = createdApplication.id;
          }
          if (previousStatus !== "offer_sent") {
            const notification = statusNotification("offer_sent", contract.title || "the position");
            if (notification) await transaction.notification.create({
              data: { workerId: contract.candidateId, ...notification, jobId: contract.jobId, applicationId }
            });
          }
        }
        return saved;
      });
    },
    async addContract(contract) {
      return addContractWith(client(), contract);
    },
    async updateContractStatus(id, status) {
      return client().$transaction(async transaction => {
        const existing = await transaction.contract.findUnique({ where: { id }, include: { job: true } });
        if (!existing) return null;
        const updated = await transaction.contract.update({ where: { id }, data: { status } });
        if (status === "Active" && existing.status !== "Active" && existing.jobId && existing.candidateId) {
          const application = await transaction.application.findFirst({
            where: { jobId: existing.jobId, candidateId: existing.candidateId }
          });
          if (application && application.status !== "hired") {
            const appExtra = application.extraData && typeof application.extraData === "object" ? { ...application.extraData } : {};
            if (appExtra.offerDetails) {
              appExtra.offerDetails = { ...appExtra.offerDetails, state: "accepted", candidateProposal: null, updatedAt: new Date().toISOString() };
            }
            await transaction.application.update({ where: { id: application.id }, data: { status: "hired", statusUpdatedAt: new Date(), extraData: appExtra } });
            await transaction.job.update({ where: { id: existing.jobId }, data: { hiredCount: { increment: 1 } } });
            const notification = statusNotification("hired", existing.job?.title || existing.title || "the position");
            if (notification) await transaction.notification.create({ data: {
              workerId: existing.candidateId, ...notification, jobId: existing.jobId, applicationId: application.id
            } });
          }
        }
        if (status === "Declined" && existing.jobId && existing.candidateId) {
          const application = await transaction.application.findFirst({
            where: { jobId: existing.jobId, candidateId: existing.candidateId, status: "offer_sent" }
          });
          if (application) {
            const appExtra = application.extraData && typeof application.extraData === "object" ? { ...application.extraData } : {};
            if (appExtra.offerDetails) {
              appExtra.offerDetails = { ...appExtra.offerDetails, state: "declined", candidateProposal: null, updatedAt: new Date().toISOString() };
            }
            await transaction.application.update({ where: { id: application.id }, data: { status: "offer_declined", statusUpdatedAt: new Date(), extraData: appExtra } });
            const notification = statusNotification("offer_declined", existing.job?.title || existing.title || "the position");
            if (notification) await transaction.notification.create({ data: {
              workerId: existing.candidateId, ...notification, jobId: existing.jobId, applicationId: application.id
            } });
          }
        }
        return contractFromDb(updated);
      });
    },
    async getAttendance(filter = {}) {
      const where = {};
      if (filter.jobId) where.jobId = filter.jobId;
      if (filter.workerId) where.workerId = filter.workerId;
      if (filter.date) where.date = parseDate(filter.date);
      const records = await client().attendance.findMany({
        where,
        orderBy: [{ date: "desc" }, { createdAt: "desc" }]
      });
      return records.map(attendanceFromDb);
    },
    async addAttendance(record) {
      return addAttendanceWith(client(), {
        date: new Date().toISOString().slice(0, 10),
        supervisorApproved: true,
        ...record
      });
    },
    async addAttendanceRecord(record) {
      return addAttendanceWith(client(), {
        date: new Date().toISOString().slice(0, 10),
        supervisorApproved: true,
        ...record
      });
    },
    async bulkAddAttendance(records) {
      return client().$transaction(async transaction => {
        const added = [];
        for (const record of records) {
          added.push(await addAttendanceWith(transaction, {
            date: new Date().toISOString().slice(0, 10),
            supervisorApproved: true,
            ...record
          }));
        }
        return added;
      });
    },
    async getVerifications() {
      const records = await client().verification.findMany({ orderBy: { updatedAt: "desc" } });
      return records.map(verificationFromDb);
    },
    async addVerification(verification) {
      return addVerificationWith(client(), {
        submitted: "Just now",
        status: "Pending",
        fraudRisk: "Not checked - manual review",
        ...verification
      });
    },
    async updateVerificationStatus(id, status) {
      const database = client();
      const existing = await database.verification.findUnique({ where: { id } });
      if (!existing) return null;
      return verificationFromDb(await database.verification.update({
        where: { id },
        data: { status, updatedAt: new Date() }
      }));
    },
    async findUserByEmail(email) {
      const normalizedEmail = String(email || "").trim().toLowerCase();
      if (!normalizedEmail) return null;
      return client().user.findUnique({
        where: { email: normalizedEmail },
        include: {
          company: { include: { domains: true } },
          worker: true
        }
      });
    },
    async findUserById(userId) {
      if (!userId) return null;
      return client().user.findUnique({ where: { id: userId } });
    },
    async updateUserPassword(userId, passwordHash) {
      if (!userId || !passwordHash) return null;
      return client().user.update({
        where: { id: userId },
        data: { passwordHash },
        select: { id: true, email: true, role: true, companyId: true, workerId: true }
      });
    },
    async getWorkerById(workerId) {
      if (!workerId) return null;
      const record = await client().worker.findUnique({ where: { id: workerId } });
      return record ? workerFromDb(record) : null;
    },
    async registerCandidateAccount({
      name,
      email,
      phoneNumber = null,
      passwordHash,
      categoryId = "general",
      preferredRole = "",
      location = "",
      experienceYears = 0,
      skills = []
    }) {
      const normalizedEmail = String(email || "").trim().toLowerCase();
      const normalizedPhone = phoneNumber ? String(phoneNumber).trim() : null;
      return client().$transaction(async transaction => {
        const existingEmail = await transaction.user.findUnique({ where: { email: normalizedEmail } });
        if (existingEmail) {
          const error = new Error("An account with this email already exists.");
          error.statusCode = 409;
          throw error;
        }
        if (normalizedPhone) {
          const existingPhone = await transaction.user.findUnique({ where: { phoneNumber: normalizedPhone } });
          if (existingPhone) {
            const error = new Error("An account with this phone number already exists.");
            error.statusCode = 409;
            throw error;
          }
        }
        const createdWorker = await transaction.worker.create({
          data: workerData({
            name: String(name || "").trim(),
            contact: normalizedPhone || undefined,
            categoryId: categoryId || "general",
            preferredRole: preferredRole || "Workforce Associate",
            location: location || "",
            experienceYears: Number(experienceYears) || 0,
            skills: Array.isArray(skills) ? skills : []
          })
        });
        const user = await transaction.user.create({
          data: {
            email: normalizedEmail,
            phoneNumber: normalizedPhone,
            passwordHash,
            role: "TALENT",
            workerId: createdWorker.id
          }
        });
        return {
          user: {
            id: user.id,
            email: user.email,
            role: user.role,
            workerId: user.workerId
          },
          worker: workerFromDb(createdWorker)
        };
      });
    },
    async upsertSeedUser({ email, passwordHash, role, workerId = null }) {
      const normalizedEmail = String(email || "").trim().toLowerCase();
      return client().user.upsert({
        where: { email: normalizedEmail },
        create: { email: normalizedEmail, passwordHash, role, workerId },
        update: { passwordHash, role, workerId }
      });
    },
    async getCompanyById(companyId) {
      if (!companyId) return null;
      const record = await client().company.findUnique({
        where: { id: companyId },
        include: { domains: true }
      });
      return companyFromDb(record);
    },
    async getCompanyByName(companyName) {
      const trimmed = String(companyName || "").trim();
      if (!trimmed) return null;
      const record = await client().company.findUnique({
        where: { name: trimmed },
        include: { domains: true }
      });
      return companyFromDb(record);
    },
    async listCompanies() {
      const records = await client().company.findMany({
        include: { domains: true },
        orderBy: { createdAt: "desc" }
      });
      return records.map(companyFromDb);
    },
    async registerCompanyAccount({ entity, type, regNumber, location, email, passwordHash, domains, matchWeights = null }) {
      const normalizedEmail = String(email || "").trim().toLowerCase();
      const companyName = String(entity || "").trim();
      const companyType = String(type || "Enterprise Employer").trim();

      return client().$transaction(async transaction => {
        const existingUser = await transaction.user.findUnique({ where: { email: normalizedEmail } });
        if (existingUser) {
          const error = new Error("An account with this email already exists.");
          error.code = "EMAIL_EXISTS";
          error.statusCode = 409;
          throw error;
        }

        let company = await transaction.company.findUnique({
          where: { name: companyName },
          include: { users: true, domains: true }
        });

        if (company && company.users.length > 0) {
          const error = new Error(`Company "${companyName}" is already registered with an account.`);
          error.code = "COMPANY_EXISTS";
          error.statusCode = 409;
          throw error;
        }

        let verificationRecord = null;
        if (!company) {
          verificationRecord = await transaction.verification.create({
            data: verificationData({
              entity: companyName,
              type: companyType,
              regNumber: regNumber || "",
              location,
              domains,
              fraudRisk: "Not checked - manual review",
              submitted: "Just now",
              status: "Pending"
            })
          });

          company = await transaction.company.create({
            data: {
              name: companyName,
              type: companyType,
              regNumber: regNumber || null,
              location: location || "",
              verificationId: verificationRecord.id,
              ...(matchWeights ? { matchWeights } : {})
            }
          });
        } else {
          company = await transaction.company.update({
            where: { id: company.id },
            data: {
              type: companyType,
              regNumber: regNumber || company.regNumber || null,
              location: location || company.location || "",
              ...(matchWeights ? { matchWeights } : {})
            }
          });
          await transaction.companyDomain.deleteMany({ where: { companyId: company.id } });
          if (company.verificationId) {
            verificationRecord = await transaction.verification.findUnique({
              where: { id: company.verificationId }
            });
          }
        }

        for (const domainId of domains) {
          await transaction.companyDomain.create({
            data: { companyId: company.id, domainId }
          });
        }

        const user = await transaction.user.create({
          data: {
            email: normalizedEmail,
            passwordHash,
            role: "BUSINESS",
            companyId: company.id
          }
        });

        const fullCompany = await transaction.company.findUnique({
          where: { id: company.id },
          include: { domains: true }
        });

        return {
          company: companyFromDb(fullCompany),
          user: {
            id: user.id,
            email: user.email,
            role: user.role,
            companyId: user.companyId
          },
          verification: verificationRecord ? verificationFromDb(verificationRecord) : null
        };
      });
    },
    async updateCompanyDomains(companyId, domains) {
      return client().$transaction(async transaction => {
        const company = await transaction.company.findUnique({
          where: { id: companyId }
        });
        if (!company) return null;

        await transaction.companyDomain.deleteMany({ where: { companyId } });
        for (const domainId of domains) {
          await transaction.companyDomain.create({
            data: { companyId, domainId }
          });
        }

        if (company.verificationId) {
          const existingVer = await transaction.verification.findUnique({
            where: { id: company.verificationId }
          });
          if (existingVer) {
            const extra = existingVer.extraData && typeof existingVer.extraData === "object"
              ? { ...existingVer.extraData, domains }
              : { companyId, domains };
            await transaction.verification.update({
              where: { id: company.verificationId },
              data: { extraData: extra, updatedAt: new Date() }
            });
          }
        }

        const updated = await transaction.company.findUnique({
          where: { id: companyId },
          include: { domains: true }
        });
        return companyFromDb(updated);
      });
    },
    async updateCompanyMatchWeights(companyId, matchWeights) {
      const database = client();
      const existing = await database.company.findUnique({ where: { id: companyId } });
      if (!existing) return null;
      const updated = await database.company.update({
        where: { id: companyId },
        data: { matchWeights: matchWeights ?? null },
        include: { domains: true }
      });
      return companyFromDb(updated);
    },
    async updateCompanyProfile(companyId, patch = {}) {
      const database = client();
      const existing = await database.company.findUnique({
        where: { id: companyId },
        include: { domains: true }
      });
      if (!existing) return null;

      if (patch.name && String(patch.name).trim() !== existing.name) {
        const conflict = await database.company.findUnique({ where: { name: String(patch.name).trim() } });
        if (conflict && conflict.id !== companyId) {
          const err = new Error(`Company name "${patch.name}" is already registered.`);
          err.statusCode = 409;
          throw err;
        }
      }

      const prevExtra = existing.extraData && typeof existing.extraData === "object" ? { ...existing.extraData } : {};
      const nextExtra = compact({
        ...prevExtra,
        description: patch.description !== undefined ? String(patch.description).trim() : prevExtra.description,
        contact: patch.contact !== undefined ? String(patch.contact).trim() : prevExtra.contact,
        website: patch.website !== undefined ? String(patch.website).trim() : prevExtra.website,
        primaryDomain: patch.primaryDomain !== undefined ? String(patch.primaryDomain).trim() : prevExtra.primaryDomain,
        hiringPreferences: patch.hiringPreferences !== undefined ? patch.hiringPreferences : prevExtra.hiringPreferences
      });

      const updated = await database.company.update({
        where: { id: companyId },
        data: compact({
          name: patch.name !== undefined ? String(patch.name).trim() : undefined,
          type: patch.type !== undefined ? String(patch.type).trim() : undefined,
          regNumber: patch.regNumber !== undefined ? String(patch.regNumber).trim() : undefined,
          location: patch.location !== undefined ? String(patch.location).trim() : undefined,
          extraData: Object.keys(nextExtra).length ? nextExtra : undefined
        }),
        include: { domains: true }
      });
      return companyFromDb(updated);
    },
    async getCompanyScopedJobs(companyId, companyName, filter = {}) {
      const ownershipWhere = {
        OR: [
          { companyId },
          ...(companyName ? [{ companyId: null, company: companyName }] : [])
        ]
      };
      const where = filter.categoryId && filter.categoryId !== "all"
        ? { AND: [ownershipWhere, { categoryId: filter.categoryId }] }
        : ownershipWhere;
      const records = await client().job.findMany({ where, orderBy: { createdAt: "desc" } });
      return records.map(jobFromDb);
    },
    async getCompanyDashboardData(companyId, { categoryId, status, search } = {}) {
      const database = client();
      const company = await database.company.findUnique({
        where: { id: companyId },
        include: { domains: true }
      });
      if (!company) return null;

      const jobRecords = await database.job.findMany({
        where: {
          OR: [
            { companyId: company.id },
            { companyId: null, company: company.name }
          ]
        },
        orderBy: { createdAt: "desc" }
      });
      const jobs = jobRecords.map(jobFromDb);
      const jobIds = jobs.map(j => j.id);
      const jobById = new Map(jobs.map(j => [j.id, j]));

      const applicationRecords = jobIds.length > 0
        ? await database.application.findMany({
          where: { jobId: { in: jobIds } },
          include: { candidate: true, job: true },
          orderBy: { createdAt: "desc" }
        })
        : [];

      const categoryJobCounts = {};
      for (const domain of company.domains) {
        categoryJobCounts[domain.domainId] = 0;
      }
      for (const job of jobs) {
        categoryJobCounts[job.categoryId] = (categoryJobCounts[job.categoryId] || 0) + 1;
      }

      const categoryApplicantCounts = {};
      const categoryUniqueCandidateSets = {};
      for (const domain of company.domains) {
        categoryApplicantCounts[domain.domainId] = 0;
        categoryUniqueCandidateSets[domain.domainId] = new Set();
      }

      const uniqueCandidateIds = new Set();
      const applicantById = new Map();
      const enrichedApplications = [];

      for (const record of applicationRecords) {
        const jobCategoryId = record.job?.categoryId || jobById.get(record.jobId)?.categoryId || "general";
        categoryApplicantCounts[jobCategoryId] = (categoryApplicantCounts[jobCategoryId] || 0) + 1;
        if (!categoryUniqueCandidateSets[jobCategoryId]) {
          categoryUniqueCandidateSets[jobCategoryId] = new Set();
        }
        const candId = record.candidateId || record.candidate?.id;
        if (candId) {
          categoryUniqueCandidateSets[jobCategoryId].add(candId);
        }

        if (record.candidate) {
          uniqueCandidateIds.add(record.candidate.id);
          if (!applicantById.has(record.candidate.id)) {
            applicantById.set(record.candidate.id, workerFromDb(record.candidate));
          }
        }

        enrichedApplications.push({
          ...applicationFromDb(record),
          jobCategoryId,
          jobTitle: record.job?.title || jobById.get(record.jobId)?.title || "",
          candidateName: record.candidate?.name || ""
        });
      }

      const normalizedCategory = categoryId && categoryId !== "all" ? String(categoryId).trim() : null;
      const normalizedStatus = status && status !== "all" ? String(status).trim().toLowerCase() : null;
      const normalizedSearch = search ? String(search).trim().toLowerCase() : null;

      const filteredApplications = enrichedApplications.filter(app => {
        if (normalizedCategory && app.jobCategoryId !== normalizedCategory) return false;
        if (normalizedStatus && String(app.status || "").toLowerCase() !== normalizedStatus) return false;
        if (normalizedSearch) {
          const cand = applicantById.get(app.candidateId);
          const haystacks = [
            cand?.name,
            cand?.location,
            cand?.preferredRole,
            app.jobTitle,
            ...(Array.isArray(cand?.skills) ? cand.skills : [])
          ]
            .filter(Boolean)
            .map(v => String(v).toLowerCase());
          if (!haystacks.some(text => text.includes(normalizedSearch))) return false;
        }
        return true;
      });

      const filteredCandidateIds = new Set(filteredApplications.map(app => app.candidateId).filter(Boolean));
      const filteredApplicants = normalizedCategory || normalizedStatus || normalizedSearch
        ? Array.from(filteredCandidateIds).map(id => applicantById.get(id)).filter(Boolean)
        : Array.from(applicantById.values());

      const [contractRecords, attendanceRecords] = jobIds.length > 0
        ? await Promise.all([
          database.contract.findMany({
            where: {
              OR: [
                { jobId: { in: jobIds } },
                { jobId: null, client: company.name }
              ]
            },
            orderBy: { createdAt: "desc" }
          }),
          database.attendance.findMany({
            where: { jobId: { in: jobIds } },
            orderBy: [{ date: "desc" }, { createdAt: "desc" }]
          })
        ])
        : [[], []];

      return {
        company: companyFromDb(company),
        jobs,
        applications: filteredApplications,
        allApplicationsCount: enrichedApplications.length,
        applicants: filteredApplicants,
        contracts: contractRecords.map(contractFromDb),
        attendance: attendanceRecords.map(attendanceFromDb),
        stats: {
          totalJobs: jobs.length,
          totalApplicants: enrichedApplications.length,
          uniqueApplicants: uniqueCandidateIds.size,
          categoryJobCounts,
          categoryApplicantCounts,
          categoryUniqueCandidateCounts: Object.fromEntries(
            Object.entries(categoryUniqueCandidateSets).map(([k, set]) => [k, set.size])
          )
        }
      };
    },
    async isJobOwnedByCompany(jobId, companyId, companyName) {
      if (!jobId || !companyId) return false;
      const job = await client().job.findUnique({ where: { id: jobId } });
      if (!job) return false;
      if (job.companyId) return job.companyId === companyId;
      return Boolean(companyName && job.company === companyName);
    },
    async isApplicationOwnedByCompany(applicationId, companyId, companyName) {
      if (!applicationId || !companyId) return false;
      const application = await client().application.findUnique({
        where: { id: applicationId },
        include: { job: true }
      });
      if (!application || !application.job) return false;
      if (application.job.companyId) return application.job.companyId === companyId;
      return Boolean(companyName && application.job.company === companyName);
    },
    async areApplicationsOwnedByCompany(applicationIds, companyId, companyName) {
      if (!Array.isArray(applicationIds) || applicationIds.length === 0 || !companyId) return false;
      const applications = await client().application.findMany({
        where: { id: { in: applicationIds } },
        include: { job: true }
      });
      if (applications.length !== applicationIds.length) return false;
      return applications.every(app => {
        if (!app.job) return false;
        if (app.job.companyId) return app.job.companyId === companyId;
        return Boolean(companyName && app.job.company === companyName);
      });
    },
    async createSupportTicket(ticket) {
      const database = client();
      if (!database.supportTicket) {
        return { id: `tkt_${Date.now()}`, ...ticket, status: ticket.status || "Open", createdAt: new Date().toISOString() };
      }
      const created = await database.supportTicket.create({
        data: compact({
          workerId: ticket.workerId,
          companyId: ticket.companyId,
          category: ticket.category || "General Support",
          subject: ticket.subject,
          description: ticket.description,
          status: ticket.status || "Open",
          extraData: ticket.extraData
        })
      });
      return supportTicketFromDb(created);
    },
    async getSupportTickets({ workerId, companyId } = {}) {
      const database = client();
      if (!database.supportTicket) return [];
      const where = compact({ workerId, companyId });
      const records = await database.supportTicket.findMany({
        where: Object.keys(where).length ? where : undefined,
        orderBy: { createdAt: "desc" }
      });
      return records.map(supportTicketFromDb);
    },
    async createAiAuditLog(entry) {
      const database = client();
      if (!database.aiAuditLog) return null;
      const created = await database.aiAuditLog.create({
        data: compact({
          actorRole: entry.actorRole,
          actorId: entry.actorId,
          actionType: entry.actionType,
          targetType: entry.targetType,
          targetId: entry.targetId,
          summary: entry.summary,
          payload: entry.payload
        })
      });
      return aiAuditLogFromDb(created);
    },
    async getAiAuditLogs({ actorId, actorRole } = {}) {
      const database = client();
      if (!database.aiAuditLog) return [];
      const where = compact({ actorId, actorRole });
      const records = await database.aiAuditLog.findMany({
        where: Object.keys(where).length ? where : undefined,
        orderBy: { createdAt: "desc" },
        take: 50
      });
      return records.map(aiAuditLogFromDb);
    },
    async saveWorkerInterviewAttempt(workerId, attempt) {
      const database = client();
      const worker = await database.worker.findUnique({ where: { id: workerId } });
      if (!worker) return [];
      const extraData = worker.extraData && typeof worker.extraData === "object" ? { ...worker.extraData } : {};
      const existing = Array.isArray(extraData.interviewHistory) ? extraData.interviewHistory : [];
      const updatedHistory = [{ ...attempt, recordedAt: new Date().toISOString() }, ...existing].slice(0, 20);
      await database.worker.update({
        where: { id: workerId },
        data: { extraData: { ...extraData, interviewHistory: updatedHistory } }
      });
      return updatedHistory;
    },
    async updateWorkerLearningProgress(workerId, progressEntry) {
      const database = client();
      const worker = await database.worker.findUnique({ where: { id: workerId } });
      if (!worker) return [];
      const extraData = worker.extraData && typeof worker.extraData === "object" ? { ...worker.extraData } : {};
      const existing = Array.isArray(extraData.learningProgress) ? extraData.learningProgress : [];
      const normalizedSkill = String(progressEntry.skill || "").trim().toLowerCase();
      const nextList = existing.filter(item => String(item.skill || "").trim().toLowerCase() !== normalizedSkill);
      const updated = [
        {
          skill: progressEntry.skill,
          status: progressEntry.status || "in_progress",
          updatedAt: new Date().toISOString()
        },
        ...nextList
      ];
      await database.worker.update({
        where: { id: workerId },
        data: { extraData: { ...extraData, learningProgress: updated } }
      });
      return updated;
    },
    async seed(data) {
      return client().$transaction(async transaction => {
        for (const worker of data.workers) {
          await transaction.worker.upsert({
            where: { id: worker.id },
            create: workerData(worker),
            update: workerData(worker)
          });
        }
        for (const job of data.jobs) {
          await transaction.job.upsert({
            where: { id: job.id },
            create: jobData(job),
            update: jobData(job)
          });
        }
        for (const application of data.applications) {
          await transaction.application.upsert({
            where: { id: application.id },
            create: applicationData(application),
            update: applicationData(application)
          });
        }
        for (const contract of data.contracts) {
          await transaction.contract.upsert({
            where: { id: contract.id },
            create: contractData(contract),
            update: contractData(contract)
          });
        }
        for (const record of data.attendance) {
          await transaction.attendance.upsert({
            where: { id: record.id },
            create: attendanceData(record),
            update: attendanceData(record)
          });
        }
        for (const verification of data.verifications) {
          await transaction.verification.upsert({
            where: { id: verification.id },
            create: verificationData(verification),
            update: verificationData(verification)
          });
        }
      }, { maxWait: 10000, timeout: 30000 });
    }
  };
}

export const repository = createRepository(getPrismaClient);
