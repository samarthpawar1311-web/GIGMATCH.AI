import supertest from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "../server/app.js";

function createInMemoryCompanyRepository() {
  const companies = new Map();
  const users = new Map();
  const workers = new Map([
    ["W-1", { id: "W-1", name: "Alice Dev", categoryId: "general", location: "Bengaluru", skills: ["React"], experienceYears: 3 }],
    ["W-2", { id: "W-2", name: "Bob Logistics", categoryId: "logistics", location: "Pune", skills: ["Driving"], experienceYears: 4 }],
    ["W-3", { id: "W-3", name: "Unapplied Worker", categoryId: "it_software", location: "Bengaluru", skills: ["Python"], experienceYears: 5 }]
  ]);
  const jobs = new Map();
  const applications = new Map();
  const contracts = new Map();
  const verifications = new Map();
  let seq = 1;
  const nextId = prefix => `${prefix}-${seq++}`;

  const cloneCompany = c => c ? { ...c, domains: [...c.domains] } : null;

  return {
    getWorkers: async () => Array.from(workers.values()),
    getJobs: async (filter = {}) => Array.from(jobs.values()).filter(j => !filter.categoryId || filter.categoryId === "all" || j.categoryId === filter.categoryId),
    getApplications: async () => Array.from(applications.values()),
    getContracts: async () => Array.from(contracts.values()),
    getAttendance: async () => [],
    getVerifications: async () => Array.from(verifications.values()),
    listCompanies: async () => Array.from(companies.values()).map(cloneCompany),
    getCompanyById: async id => cloneCompany(companies.get(id) || null),
    getCompanyByName: async name => {
      const target = Array.from(companies.values()).find(c => c.name === String(name || "").trim());
      return cloneCompany(target || null);
    },
    findUserByEmail: async email => {
      const user = users.get(String(email || "").trim().toLowerCase());
      if (!user) return null;
      return { ...user, company: cloneCompany(companies.get(user.companyId)) };
    },
    registerCompanyAccount: async ({ entity, type, regNumber, location, email, passwordHash, domains, matchWeights = null }) => {
      const normalizedEmail = String(email).trim().toLowerCase();
      if (users.has(normalizedEmail)) {
        const err = new Error("An account with this email already exists.");
        err.statusCode = 409;
        throw err;
      }
      const companyId = nextId("COMP");
      const verification = {
        id: nextId("VER"),
        entity,
        type,
        regNumber,
        status: "Pending",
        extraData: { companyId, domains, location }
      };
      verifications.set(verification.id, verification);
      const company = {
        id: companyId,
        name: entity,
        type,
        regNumber,
        location,
        verificationId: verification.id,
        domains: [...domains],
        matchWeights
      };
      companies.set(companyId, company);
      const user = {
        id: nextId("USER"),
        email: normalizedEmail,
        passwordHash,
        role: "BUSINESS",
        companyId
      };
      users.set(normalizedEmail, user);
      return {
        company: cloneCompany(company),
        user: { id: user.id, email: user.email, role: user.role, companyId },
        verification
      };
    },
    updateCompanyDomains: async (companyId, domains) => {
      const company = companies.get(companyId);
      if (!company) return null;
      company.domains = [...domains];
      return cloneCompany(company);
    },
    updateCompanyMatchWeights: async (companyId, matchWeights) => {
      const company = companies.get(companyId);
      if (!company) return null;
      company.matchWeights = matchWeights;
      return cloneCompany(company);
    },
    addJob: async job => {
      const created = { id: job.id || nextId("JOB"), status: "Active Hiring", ...job };
      jobs.set(created.id, created);
      return created;
    },
    getCompanyScopedJobs: async (companyId, companyName, filter = {}) => {
      return Array.from(jobs.values()).filter(j => {
        const owned = j.companyId ? j.companyId === companyId : j.company === companyName;
        if (!owned) return false;
        return !filter.categoryId || filter.categoryId === "all" || j.categoryId === filter.categoryId;
      });
    },
    createApplication: async ({ jobId, candidateId }) => {
      const app = { id: nextId("APP"), jobId, candidateId, status: "applied", createdAt: new Date().toISOString() };
      applications.set(app.id, app);
      return app;
    },
    updateApplicationStatus: async (id, status) => {
      const app = applications.get(id);
      if (!app) return null;
      app.status = status;
      return app;
    },
    isJobOwnedByCompany: async (jobId, companyId, companyName) => {
      const j = jobs.get(jobId);
      if (!j) return false;
      return j.companyId ? j.companyId === companyId : j.company === companyName;
    },
    isApplicationOwnedByCompany: async (appId, companyId, companyName) => {
      const a = applications.get(appId);
      const j = a ? jobs.get(a.jobId) : null;
      if (!j) return false;
      return j.companyId ? j.companyId === companyId : j.company === companyName;
    },
    areApplicationsOwnedByCompany: async (ids, companyId, companyName) => {
      return ids.every(id => {
        const a = applications.get(id);
        const j = a ? jobs.get(a.jobId) : null;
        return j && (j.companyId ? j.companyId === companyId : j.company === companyName);
      });
    },
    getCompanyDashboardData: async (companyId, { categoryId, status, search } = {}) => {
      const company = companies.get(companyId);
      if (!company) return null;
      const companyJobs = Array.from(jobs.values()).filter(j => (j.companyId ? j.companyId === companyId : j.company === company.name));
      const jobMap = new Map(companyJobs.map(j => [j.id, j]));
      const companyApps = Array.from(applications.values()).filter(a => jobMap.has(a.jobId));

      const categoryJobCounts = Object.fromEntries(company.domains.map(d => [d, 0]));
      for (const j of companyJobs) categoryJobCounts[j.categoryId] = (categoryJobCounts[j.categoryId] || 0) + 1;

      const categoryApplicantCounts = Object.fromEntries(company.domains.map(d => [d, 0]));
      const uniqueIds = new Set();
      const applicantById = new Map();
      const enriched = companyApps.map(a => {
        const job = jobMap.get(a.jobId);
        const cand = workers.get(a.candidateId);
        categoryApplicantCounts[job.categoryId] = (categoryApplicantCounts[job.categoryId] || 0) + 1;
        if (cand) {
          uniqueIds.add(cand.id);
          applicantById.set(cand.id, cand);
        }
        return { ...a, jobCategoryId: job.categoryId, jobTitle: job.title, candidateName: cand?.name || "" };
      });

      const normCat = categoryId && categoryId !== "all" ? categoryId : null;
      const normStatus = status && status !== "all" ? status.toLowerCase() : null;
      const normSearch = search ? search.toLowerCase() : null;
      const filtered = enriched.filter(a => {
        if (normCat && a.jobCategoryId !== normCat) return false;
        if (normStatus && a.status.toLowerCase() !== normStatus) return false;
        if (normSearch && !a.candidateName.toLowerCase().includes(normSearch) && !a.jobTitle.toLowerCase().includes(normSearch)) return false;
        return true;
      });
      const applicants = Array.from(new Set(filtered.map(a => a.candidateId))).map(id => applicantById.get(id)).filter(Boolean);

      return {
        company: cloneCompany(company),
        jobs: companyJobs,
        applications: filtered,
        allApplicationsCount: enriched.length,
        applicants,
        contracts: [],
        attendance: [],
        stats: {
          totalJobs: companyJobs.length,
          totalApplicants: enriched.length,
          uniqueApplicants: uniqueIds.size,
          categoryJobCounts,
          categoryApplicantCounts
        }
      };
    }
  };
}

describe("Company multi-domain auth, isolation, and job domain restrictions", () => {
  let app;
  let client;
  let repo;

  beforeEach(async () => {
    repo = createInMemoryCompanyRepository();
    app = await buildApp({
      repository: repo,
      initializeDatabase: false,
      logger: false,
      allowedOrigins: new Set(["http://localhost:5173"]),
      jwtSecret: "test-company-domains-jwt-secret-key"
    });
    await app.ready();
    client = supertest(app.server);
  });

  afterEach(async () => {
    await app.close();
  });

  it("requires at least one valid domain during company registration", async () => {
    await client.post("/api/auth/register-company")
      .send({
        entity: "NoDomain Corp",
        regNumber: "29AABCN0001P1ZQ",
        email: "nodomain@corp.test",
        password: "password123",
        domains: []
      })
      .expect(400);

    await client.post("/api/auth/register-company")
      .send({
        entity: "BadDomain Corp",
        regNumber: "29AABCB0001P1ZQ",
        email: "baddomain@corp.test",
        password: "password123",
        domains: ["nonexistent_domain"]
      })
      .expect(400);
  });

  it("registers single/multi-domain companies, persists domains across login, restricts jobs, and isolates applicants", async () => {
    const regA = await client.post("/api/auth/register-company")
      .send({
        entity: "Alpha Tech",
        regNumber: "29AABCA1111P1ZQ",
        email: "alpha@tech.test",
        password: "secretA123",
        domains: ["it_software", "general"]
      })
      .expect(201);
    expect(regA.body.data.company.domains).toEqual(["it_software", "general"]);

    const regB = await client.post("/api/auth/register-company")
      .send({
        entity: "Beta Logistics",
        regNumber: "29AABCB2222P1ZQ",
        email: "beta@log.test",
        password: "secretB123",
        domains: ["logistics"]
      })
      .expect(201);
    const tokenB = regB.body.data.token;

    // Login again and verify selected domains persist
    const loginA = await client.post("/api/auth/login")
      .send({ email: "alpha@tech.test", password: "secretA123" })
      .expect(200);
    const tokenA = loginA.body.data.token;
    expect(loginA.body.data.company.domains).toEqual(["it_software", "general"]);

    // Job posting under unregistered domain is rejected (both with token and without token for registered company)
    await client.post("/api/jobs")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ title: "Truck Driver", categoryId: "logistics" })
      .expect(403);

    await client.post("/api/jobs")
      .send({ title: "Bypass Driver", company: "Alpha Tech", categoryId: "logistics" })
      .expect(403);

    // Job posting under registered domains succeeds
    const jobA1 = await client.post("/api/jobs")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ title: "React Engineer", categoryId: "it_software" })
      .expect(201);
    const jobA2 = await client.post("/api/jobs")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ title: "Office Helper", categoryId: "general" })
      .expect(201);
    const jobB1 = await client.post("/api/jobs")
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ title: "Route Driver", categoryId: "logistics" })
      .expect(201);

    // Before applications: Company A sees zero applicants (never the full worker database!)
    const emptyDashA = await client.get("/api/company/dashboard")
      .set("Authorization", `Bearer ${tokenA}`)
      .expect(200);
    expect(emptyDashA.body.data.applicants).toHaveLength(0);
    expect(emptyDashA.body.data.stats.totalJobs).toBe(2);

    const workersAsA = await client.get("/api/workers")
      .set("Authorization", `Bearer ${tokenA}`)
      .expect(200);
    expect(workersAsA.body.data).toHaveLength(0);

    // W-1 applies to BOTH Alpha Tech jobs (it_software + general); W-2 applies to Beta Logistics
    const appA1 = await client.post("/api/applications").send({ jobId: jobA1.body.data.id, candidateId: "W-1" }).expect(201);
    await client.post("/api/applications").send({ jobId: jobA2.body.data.id, candidateId: "W-1" }).expect(201);
    const appB1 = await client.post("/api/applications").send({ jobId: jobB1.body.data.id, candidateId: "W-2" }).expect(201);

    // Alpha Tech sees ONLY W-1 across its 2 applications, never W-2 or unapplied W-3
    const dashA = await client.get("/api/company/dashboard")
      .set("Authorization", `Bearer ${tokenA}`)
      .expect(200);
    expect(dashA.body.data.applicants.map(w => w.id)).toEqual(["W-1"]);
    expect(dashA.body.data.applications).toHaveLength(2);
    expect(dashA.body.data.stats.categoryJobCounts).toEqual({ it_software: 1, general: 1 });
    expect(dashA.body.data.stats.categoryApplicantCounts).toEqual({ it_software: 1, general: 1 });

    // Category filter uses the applied job's category (W-1 has profile category 'general', yet appears under 'it_software' for jobA1!)
    const itFilter = await client.get("/api/company/applicants?categoryId=it_software")
      .set("Authorization", `Bearer ${tokenA}`)
      .expect(200);
    expect(itFilter.body.data.applications).toHaveLength(1);
    expect(itFilter.body.data.applications[0].jobId).toBe(jobA1.body.data.id);

    // Cross-company protection: Company A cannot mutate Company B's application
    await client.patch(`/api/applications/${appB1.body.data.id}`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ status: "shortlisted" })
      .expect(403);

    // Company A can update its own application status
    await client.patch(`/api/applications/${appA1.body.data.id}`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ status: "shortlisted" })
      .expect(200);

    // Company A can update its domains and immediately post in newly added domain
    await client.put("/api/company/domains")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ domains: ["it_software", "general", "logistics"] })
      .expect(200);

    await client.post("/api/jobs")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ title: "Warehouse Lead", categoryId: "logistics" })
      .expect(201);
  });

  it("supports registering without regNumber and posting jobs under custom domains", async () => {
    const reg = await client.post("/api/auth/register-company")
      .send({
        entity: "SolarGrid Energy",
        email: "solar@energy.test",
        password: "password123",
        domains: ["it_software", "custom:Renewable Energy"]
      })
      .expect(201);
    expect(reg.body.data.company.domains).toEqual(["it_software", "custom:Renewable Energy"]);

    const login = await client.post("/api/auth/login")
      .send({ email: "solar@energy.test", password: "password123" })
      .expect(200);
    const token = login.body.data.token;
    expect(login.body.data.company.domains).toEqual(["it_software", "custom:Renewable Energy"]);

    await client.post("/api/jobs")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Solar Field Engineer", categoryId: "custom:Renewable Energy" })
      .expect(201);

    await client.post("/api/jobs")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Aviation Pilot", categoryId: "custom:Aviation" })
      .expect(403);
  });

  it("persists and updates company custom AI match engine weights", async () => {
    const customWeights = {
      skills: 50,
      experience: 20,
      location: 10,
      availability: 10,
      rating: 5,
      pastPerf: 5
    };
    const reg = await client.post("/api/auth/register-company")
      .send({
        entity: "Weights Corp",
        email: "weights@corp.test",
        password: "password123",
        domains: ["it_software"],
        matchWeights: customWeights
      })
      .expect(201);
    expect(reg.body.data.company.matchWeights).toEqual(customWeights);

    const login = await client.post("/api/auth/login")
      .send({ email: "weights@corp.test", password: "password123" })
      .expect(200);
    expect(login.body.data.company.matchWeights).toEqual(customWeights);
    const token = login.body.data.token;

    const updated = await client.put("/api/company/match-weights")
      .set("Authorization", `Bearer ${token}`)
      .send({
        matchWeights: {
          skills: 10,
          experience: 10,
          location: 50,
          availability: 20,
          rating: 5,
          pastPerf: 5
        }
      })
      .expect(200);
    expect(updated.body.data.matchWeights.location).toBe(50);

    const reset = await client.put("/api/company/match-weights")
      .set("Authorization", `Bearer ${token}`)
      .send({ matchWeights: null })
      .expect(200);
    expect(reset.body.data.matchWeights).toBeNull();
  });
});
