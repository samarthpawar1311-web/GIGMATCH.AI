// Database-first API client. The backend API is the source of truth; failed requests are surfaced.
import { buildMilestones, getJobPayText, newContractId } from "../utils/contractUtils.js";
import {
  initialJobs,
  initialCandidates,
  initialApplications,
  initialActiveContracts,
  initialAttendance,
  initialVerifications
} from "../data/mockData.js";

const API_ORIGIN = import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? "http://localhost:5000" : "");
const API_BASE = `${API_ORIGIN}/api`;
const COMPANY_TOKEN_KEY = "gigmatch_company_token";
const COMPANY_EMAIL_KEY = "gigmatch_last_company_email";
const CANDIDATE_TOKEN_KEY = "gigmatch_candidate_token";
const CANDIDATE_EMAIL_KEY = "gigmatch_last_candidate_email";
const ADMIN_TOKEN_KEY = "gigmatch_admin_token";
const ADMIN_EMAIL_KEY = "gigmatch_last_admin_email";

function getCompanyAuthHeaders() {
  const token = globalThis.localStorage?.getItem(COMPANY_TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function getCandidateAuthHeaders() {
  const token = globalThis.localStorage?.getItem(CANDIDATE_TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function getAdminAuthHeaders() {
  const token = globalThis.localStorage?.getItem(ADMIN_TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Local storage helper
function getLocal(key, fallback) {
  try {
    const item = localStorage.getItem(`ai_gig_${key}`);
    return item ? JSON.parse(item) : fallback;
  } catch (e) {
    return fallback;
  }
}

function setLocal(key, val) {
  try {
    localStorage.setItem(`ai_gig_${key}`, JSON.stringify(val));
  } catch (e) {
    console.warn("LocalStorage write error:", e);
  }
}

// Initialize local store cache if empty
function ensureLocalInitialized() {
  if (!localStorage.getItem("ai_gig_initialized")) {
    setLocal("workers", initialCandidates);
    setLocal("jobs", initialJobs);
    setLocal("applications", initialApplications);
    setLocal("contracts", initialActiveContracts);
    setLocal("attendance", initialAttendance);
    setLocal("verifications", initialVerifications);
    localStorage.setItem("ai_gig_initialized", "true");
  }
}


// Universal fetch with fallback
async function request(endpoint, options = {}, localFallbackFn) {
  const isAiEndpoint = endpoint.includes("voicehire");
  const timeoutMs = isAiEndpoint ? 12000 : 8000;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        ...(options.headers || {})
      },
      signal: controller.signal
    });

    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      const apiError = new Error(payload.error || payload.message || `API request failed (${res.status})`);
      apiError.statusCode = res.status;
      throw apiError;
    }
    return payload.data !== undefined ? payload.data : payload;
  } catch (error) {
    // Database-first mode: never silently claim a local-only write was saved.
    const wrapped = new Error(error.name === "AbortError"
      ? "The backend request timed out. Check that the API server is running."
      : error.message || "Unable to reach the backend API.");
    if (error.statusCode) wrapped.statusCode = error.statusCode;
    throw wrapped;
  } finally {
    clearTimeout(timeoutId);
  }
}

export const api = {
  // Workers
  async getWorkers(filter = {}) {
    return request(`/workers?categoryId=${filter.categoryId || "all"}`, { method: "GET" }, () => {
      let list = getLocal("workers", initialCandidates);
      if (filter.categoryId && filter.categoryId !== "all") {
        list = list.filter(w => w.categoryId === filter.categoryId);
      }
      return list;
    });
  },

  async createWorker(worker) {
    return request("/workers", {
      method: "POST",
      body: JSON.stringify(worker)
    }, () => {
      const current = getLocal("workers", initialCandidates);
      const newWorker = {
        id: `CAND-${Date.now().toString().slice(-4)}`,
        avatar: worker.name ? worker.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) : "WK",
        createdAt: new Date().toISOString(),
        ...worker
      };
      current.unshift(newWorker);
      setLocal("workers", current);
      return newWorker;
    });
  },

  async updateWorkerProfile(workerId, patch) {
    return request(`/workers/${workerId}`, {
      method: "PATCH",
      headers: getCandidateAuthHeaders(),
      body: JSON.stringify(patch)
    });
  },

  async bulkImportWorkers(workers) {
    return request("/workers/bulk-import", {
      method: "POST",
      body: JSON.stringify({ workers })
    }, () => {
      const current = getLocal("workers", initialCandidates);
      const added = workers.map(w => ({
        id: w.id || `CAND-${Math.floor(1000 + Math.random() * 9000)}`,
        avatar: w.name ? w.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) : "WK",
        createdAt: new Date().toISOString(),
        ...w
      }));
      setLocal("workers", [...added, ...current]);
      return added;
    });
  },

  // Jobs
  async getJobs(filter = {}) {
    return request(`/jobs?categoryId=${filter.categoryId || "all"}`, { method: "GET" }, () => {
      let list = getLocal("jobs", initialJobs);
      if (filter.categoryId && filter.categoryId !== "all") {
        list = list.filter(j => j.categoryId === filter.categoryId);
      }
      return list;
    });
  },

  async createJob(job) {
    return request("/jobs", {
      method: "POST",
      headers: getCompanyAuthHeaders(),
      body: JSON.stringify(job)
    }, () => {
      const current = getLocal("jobs", initialJobs);
      const newJob = {
        id: `GIG-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
        status: "Active Hiring",
        candidatesCount: 0,
        createdAt: new Date().toISOString(),
        ...job
      };
      current.unshift(newJob);
      setLocal("jobs", current);
      return newJob;
    });
  },

  async bulkImportJobs(jobs) {
    return request("/jobs/bulk-import", {
      method: "POST",
      headers: getCompanyAuthHeaders(),
      body: JSON.stringify({ jobs })
    }, () => {
      const current = getLocal("jobs", initialJobs);
      const added = jobs.map(j => ({
        id: j.id || `GIG-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
        status: "Active Hiring",
        candidatesCount: 0,
        createdAt: new Date().toISOString(),
        ...j
      }));
      setLocal("jobs", [...added, ...current]);
      return added;
    });
  },

  // Applications (Kanban)
  async getApplications(filter = {}) {
    return request(`/applications?jobId=${filter.jobId || ""}&candidateId=${filter.candidateId || ""}`, { method: "GET" }, () => {
      let list = getLocal("applications", initialApplications);
      if (filter.jobId) {
        list = list.filter(a => a.jobId === filter.jobId);
      }
      return list;
    });
  },

  async createApplication({ jobId, candidateId }) {
    return request("/applications", {
      method: "POST",
      body: JSON.stringify({ jobId, candidateId })
    });
  },

  async withdrawApplication(applicationId) {
    return request(`/applications/${applicationId}`, {
      method: "DELETE",
      headers: getCandidateAuthHeaders()
    });
  },

  async updateApplicationStatus(id, status, notes = "") {
    return request(`/applications/${id}`, {
      method: "PATCH",
      headers: getCompanyAuthHeaders(),
      body: JSON.stringify({ status, notes })
    }, () => {
      const current = getLocal("applications", initialApplications);
      const app = current.find(a => a.id === id);
      if (app) {
        app.status = status;
        app.statusUpdatedAt = new Date().toISOString().split("T")[0];
        if (notes) app.notes = notes;
        setLocal("applications", current);
      }
      return app;
    });
  },

  async bulkUpdateApplications(ids, status) {
    return request("/applications/bulk-update", {
      method: "POST",
      headers: getCompanyAuthHeaders(),
      body: JSON.stringify({ ids, status })
    }, () => {
      const current = getLocal("applications", initialApplications);
      const updated = [];
      current.forEach(app => {
        if (ids.includes(app.id)) {
          app.status = status;
          app.statusUpdatedAt = new Date().toISOString().split("T")[0];
          updated.push(app);
        }
      });
      setLocal("applications", current);
      return updated;
    });
  },

  async manageInterview(applicationId, payload) {
    return request(`/applications/${applicationId}/interview`, {
      method: "POST",
      headers: getCompanyAuthHeaders(),
      body: JSON.stringify(payload)
    });
  },

  async respondToInterview(applicationId, payload) {
    return request(`/applications/${applicationId}/interview-response`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },

  async manageOffer(applicationId, payload) {
    return request(`/applications/${applicationId}/offer`, {
      method: "POST",
      headers: getCompanyAuthHeaders(),
      body: JSON.stringify(payload)
    });
  },

  async respondToOfferAction(applicationId, payload) {
    return request(`/applications/${applicationId}/offer-response`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },

  // Bulk Hiring & Contracts
  async bulkHireCandidates({ jobId, candidateIds, clientName, customStipend }) {
    return request("/hiring/bulk-hire", {
      method: "POST",
      headers: getCompanyAuthHeaders(),
      body: JSON.stringify({ jobId, candidateIds, clientName, customStipend })
    }, () => {
      const workers = getLocal("workers", initialCandidates);
      const jobs = getLocal("jobs", initialJobs);
      const apps = getLocal("applications", initialApplications);
      const contracts = getLocal("contracts", initialActiveContracts);
      const job = jobs.find(j => j.id === jobId);

      const hiredResults = [];

      candidateIds.forEach(candId => {
        const candidate = workers.find(w => w.id === candId);
        if (!candidate) return;

        let app = apps.find(a => a.jobId === jobId && a.candidateId === candId);
        if (app) {
          app.status = "hired";
          app.statusUpdatedAt = new Date().toISOString().split("T")[0];
        } else {
          app = {
            id: `APP-${Date.now().toString().slice(-4)}`,
            jobId,
            candidateId: candId,
            status: "hired",
            appliedAt: new Date().toISOString().split("T")[0],
            notes: "Auto-hired through Bulk AI Quota Requisition."
          };
          apps.unshift(app);
        }

        const payText = customStipend || getJobPayText(job) || candidate.expectedWage || "";

        const contract = {
          id: newContractId(),
          jobId,
          candidateId: candId,
          candidateName: candidate.name,
          title: job?.title || "B2B Workforce Engagement",
          client: clientName || job?.company || "Employer",
          stipend: payText || "To be agreed",
          escrowLocked: payText || "To be agreed", // old field name kept; no money is held
          startDate: new Date().toISOString().split("T")[0],
          currentMilestone: "Awaiting worker acceptance",
          status: "Offer Sent",
          milestones: buildMilestones({ stipend: payText })
        };

        contracts.unshift(contract);
        hiredResults.push({ candidate, contract, application: app });
      });

      if (job) {
        job.hiredCount = (job.hiredCount || 0) + hiredResults.length;
      }

      setLocal("jobs", jobs);
      setLocal("applications", apps);
      setLocal("contracts", contracts);

      return hiredResults;
    });
  },

  

  // Worker Notifications
  async getNotifications(workerId) {
    return request(
      `/notifications?workerId=${encodeURIComponent(workerId)}`,
      { method: "GET" }
    );
  },

  // Contracts
  async getContracts() {
    return request("/contracts", { method: "GET" }, () => getLocal("contracts", initialActiveContracts));
  },

  async createContract(contract) {
    return request("/contracts", {
      method: "POST",
      headers: getCompanyAuthHeaders(),
      body: JSON.stringify(contract)
    }, () => {
      const current = getLocal("contracts", initialActiveContracts);
      current.unshift(contract);
      setLocal("contracts", current);
      return contract;
    });
  },

  async updateContractStatus(id, status) {
    return request(`/contracts/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status })
    }, () => {
      const current = getLocal("contracts", initialActiveContracts);
      const c = current.find(x => x.id === id);
      if (c) {
        c.status = status;
        setLocal("contracts", current);
      }
      return c;
    });
  },

  async checkHealth() {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);
      const res = await fetch(`${API_BASE}/health`, { signal: controller.signal });
      clearTimeout(timeoutId);
      return res.ok;
    } catch {
      return false;
    }
  },

  // Attendance
  async getAttendance(filter = {}) {
    return request(`/attendance?jobId=${filter.jobId || ""}&workerId=${filter.workerId || ""}`, { method: "GET" }, () => {
      let list = getLocal("attendance", initialAttendance);
      if (filter.jobId) list = list.filter(a => a.jobId === filter.jobId);
      if (filter.workerId) list = list.filter(a => a.workerId === filter.workerId);
      return list;
    });
  },

  async createAttendance(record) {
    return request("/attendance", {
      method: "POST",
      body: JSON.stringify(record)
    }, () => {
      const current = getLocal("attendance", initialAttendance);
      const newRec = {
        id: `ATT-${Date.now().toString().slice(-4)}`,
        date: record.date || new Date().toISOString().split("T")[0],
        supervisorApproved: true,
        ...record
      };
      current.unshift(newRec);
      setLocal("attendance", current);
      return newRec;
    });
  },

  async bulkImportAttendance(records) {
    return request("/attendance/bulk-import", {
      method: "POST",
      body: JSON.stringify({ records })
    }, () => {
      const current = getLocal("attendance", initialAttendance);
      const added = records.map(r => ({
        id: `ATT-${Math.floor(1000 + Math.random() * 9000)}`,
        date: r.date || new Date().toISOString().split("T")[0],
        supervisorApproved: true,
        ...r
      }));
      setLocal("attendance", [...added, ...current]);
      return added;
    });
  },

  // Verifications
  async getVerifications() {
    return request("/verifications", { method: "GET" }, () => getLocal("verifications", initialVerifications));
  },

  async createVerification(verification) {
    return request("/verifications", {
      method: "POST",
      body: JSON.stringify(verification)
    }, () => {
      const current = getLocal("verifications", initialVerifications);
      const created = {
        id: verification.id || `VER-${Date.now()}`,
        documents: [],
        fraudRisk: "Not checked - manual review",
        submitted: "Just now",
        status: "Pending",
        ...verification
      };
      current.unshift(created);
      setLocal("verifications", current);
      return created;
    });
  },

  async updateVerificationStatus(id, status) {
    return request(`/verifications/${id}/status`, {
      method: "POST",
      body: JSON.stringify({ status })
    }, () => {
      const current = getLocal("verifications", initialVerifications);
      const v = current.find(item => item.id === id);
      if (v) {
        v.status = status;
        setLocal("verifications", current);
      }
      return v;
    });
  },

  async parseResume(file) {
    const formData = new FormData();
    formData.append("file", file);
    const response = await fetch(`${API_BASE}/parse-resume`, {
      method: "POST",
      body: formData
    });
    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(payload?.error || `Resume parsing failed (HTTP ${response.status})`);
    }
    if (!payload?.success || !payload.data) {
      throw new Error("Resume parsing returned an invalid response");
    }

    return payload.data;
  },

  async saveConfirmedResume(workerId, resumeData) {
    const token = globalThis.localStorage?.getItem("authToken");
    const response = await fetch(`${API_BASE}/voicehire/save-resume`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ workerId, resumeData })
    });
    const payload = await response.json().catch(() => null);

    if (!response.ok || !payload?.success) {
      throw new Error(payload?.error || `Unable to save resume details (HTTP ${response.status})`);
    }

    return payload.data;
  },

  // File Upload Helper (converts to base64 for API, with immediate preview metadata)
  async uploadFile(file, category = "resume", type = "document") {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64Data = reader.result;
        try {
          const res = await fetch(`${API_BASE}/upload`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              filename: file.name,
              fileData: base64Data,
              category,
              type
            })
          });
          if (res.ok) {
            const data = await res.json();
            return resolve(data);
          }
        } catch (e) {
          // offline fallback
        }
        resolve({
          success: true,
          filename: file.name,
          originalName: file.name,
          size: `${Math.round(file.size / 1024)} KB`,
          url: URL.createObjectURL(file),
          uploadedAt: new Date().toISOString()
        });
      };
      reader.onerror = () => {
        resolve({
          success: false,
          error: "Failed to read file",
          filename: file.name
        });
      };
      reader.readAsDataURL(file);
    });
  },

  // --- Company Authentication & Scoped Dashboard ---
  getCompanyToken() {
    return globalThis.localStorage?.getItem(COMPANY_TOKEN_KEY) || null;
  },

  setCompanyToken(token) {
    if (token) {
      globalThis.localStorage?.setItem(COMPANY_TOKEN_KEY, token);
    } else {
      globalThis.localStorage?.removeItem(COMPANY_TOKEN_KEY);
    }
  },

  clearCompanyToken() {
    globalThis.localStorage?.removeItem(COMPANY_TOKEN_KEY);
  },

  getLastCompanyEmail() {
    return globalThis.localStorage?.getItem(COMPANY_EMAIL_KEY) || "";
  },

  setLastCompanyEmail(email) {
    if (email) {
      globalThis.localStorage?.setItem(COMPANY_EMAIL_KEY, String(email).trim());
    }
  },

  async registerCompanyAccount(payload) {
    return request("/auth/register-company", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },

  async loginCompany({ email, password }) {
    return request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
  },

  async getCurrentCompany() {
    return request("/auth/me", {
      method: "GET",
      headers: getCompanyAuthHeaders()
    });
  },

  async changeCompanyPassword({ currentPassword, newPassword }) {
    return request("/auth/change-password", {
      method: "POST",
      headers: getCompanyAuthHeaders(),
      body: JSON.stringify({ currentPassword, newPassword })
    });
  },

  // --- Candidate (Talent) Authentication ---
  getCandidateToken() {
    return globalThis.localStorage?.getItem(CANDIDATE_TOKEN_KEY) || "";
  },
  setCandidateToken(token) {
    if (token) globalThis.localStorage?.setItem(CANDIDATE_TOKEN_KEY, token);
  },
  clearCandidateToken() {
    globalThis.localStorage?.removeItem(CANDIDATE_TOKEN_KEY);
  },
  getLastCandidateEmail() {
    return globalThis.localStorage?.getItem(CANDIDATE_EMAIL_KEY) || "";
  },
  setLastCandidateEmail(email) {
    if (email) globalThis.localStorage?.setItem(CANDIDATE_EMAIL_KEY, String(email).trim());
  },
  async registerCandidateAccount(payload) {
    return request("/auth/register-candidate", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },
  async loginCandidate({ email, password }) {
    return request("/auth/login-candidate", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
  },
  async getCurrentCandidate() {
    return request("/auth/me-candidate", {
      method: "GET",
      headers: getCandidateAuthHeaders()
    });
  },
  async changeCandidatePassword({ currentPassword, newPassword }) {
    return request("/auth/change-password", {
      method: "POST",
      headers: getCandidateAuthHeaders(),
      body: JSON.stringify({ currentPassword, newPassword })
    });
  },

  // --- Admin Authentication ---
  getAdminToken() {
    return globalThis.localStorage?.getItem(ADMIN_TOKEN_KEY) || "";
  },
  setAdminToken(token) {
    if (token) globalThis.localStorage?.setItem(ADMIN_TOKEN_KEY, token);
  },
  clearAdminToken() {
    globalThis.localStorage?.removeItem(ADMIN_TOKEN_KEY);
  },
  getLastAdminEmail() {
    return globalThis.localStorage?.getItem(ADMIN_EMAIL_KEY) || "";
  },
  setLastAdminEmail(email) {
    if (email) globalThis.localStorage?.setItem(ADMIN_EMAIL_KEY, String(email).trim());
  },
  async loginAdmin({ email, password }) {
    return request("/auth/login-admin", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
  },
  async getCurrentAdmin() {
    return request("/auth/me-admin", {
      method: "GET",
      headers: getAdminAuthHeaders()
    });
  },

  async getCompanyDashboard(filters = {}) {
    const params = new URLSearchParams();
    if (filters.categoryId) params.set("categoryId", filters.categoryId);
    if (filters.status) params.set("status", filters.status);
    if (filters.search) params.set("search", filters.search);
    const qs = params.toString();
    return request(`/company/dashboard${qs ? `?${qs}` : ""}`, {
      method: "GET",
      headers: getCompanyAuthHeaders()
    });
  },

  async getCompanyApplicants(filters = {}) {
    const params = new URLSearchParams();
    if (filters.categoryId) params.set("categoryId", filters.categoryId);
    if (filters.status) params.set("status", filters.status);
    if (filters.search) params.set("search", filters.search);
    const qs = params.toString();
    return request(`/company/applicants${qs ? `?${qs}` : ""}`, {
      method: "GET",
      headers: getCompanyAuthHeaders()
    });
  },

  async updateCompanyDomains(domains) {
    return request("/company/domains", {
      method: "PUT",
      headers: getCompanyAuthHeaders(),
      body: JSON.stringify({ domains })
    });
  },

  async updateCompanyMatchWeights(matchWeights) {
    return request("/company/match-weights", {
      method: "PUT",
      headers: getCompanyAuthHeaders(),
      body: JSON.stringify({ matchWeights })
    });
  },

  // --- VoiceHire AI Endpoints ---
  async voiceHireChat({ message, role = "worker", mode = "help", language = "en-IN", history = [], workerId = "", sessionId = "default", context = null }) {
    return request("/voicehire/chat", {
      method: "POST",
      headers: getCompanyAuthHeaders(),
      body: JSON.stringify({ message, role, mode, language, history, workerId, sessionId, context: context || undefined })
    }, () => {
      return {
        success: true,
        reply: "Network connection unavailable. Switch to Resume Builder or try again once reconnected to query live jobs and records.",
        cards: [],
        source: "offline-fallback"
      };
    });
  },

  async voiceHireAction(payload) {
    return request("/voicehire/action", {
      method: "POST",
      headers: getCompanyAuthHeaders(),
      body: JSON.stringify(payload)
    });
  },

  async voiceHireSkillGap(payload) {
    return request("/voicehire/skill-gap", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },

  async getSupportTickets(workerId = "") {
    const qs = workerId ? `?workerId=${encodeURIComponent(workerId)}` : "";
    return request(`/voicehire/support-tickets${qs}`, {
      method: "GET",
      headers: getCompanyAuthHeaders()
    });
  },

  async createSupportTicket(payload) {
    return request("/voicehire/support-tickets", {
      method: "POST",
      headers: getCompanyAuthHeaders(),
      body: JSON.stringify(payload)
    });
  },

  async voiceHireSaveResume({ workerId, resumeData }) {
    return request("/voicehire/save-resume", {
      method: "POST",
      body: JSON.stringify({ workerId, resumeData })
    }, () => {
      const workers = getLocal("workers", initialCandidates);
      const w = workers.find(item => item.id === workerId);
      if (w) {
        w.resumeUploaded = true;
        w.resumeData = resumeData;
        if (resumeData.role) w.preferredRole = resumeData.role;
        setLocal("workers", workers);
      }
      return { success: true, message: "Resume saved to local profile", data: w };
    });
  },

  async voiceHireEvaluateInterview({
    role,
    question,
    answer,
    jobId = "",
    workerId = "",
    questionIndex = 0,
    askedFollowUp = false,
    lang = "en"
  }) {
    return request("/voicehire/interview-evaluate", {
      method: "POST",
      body: JSON.stringify({ role, question, answer, jobId, workerId, questionIndex, askedFollowUp, lang })
    });
  }
};
