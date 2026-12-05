import supertest from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "../server/app.js";
import { hashPassword } from "../server/authHelpers.js";
import { createRepository } from "../server/db/repository.js";

function createAuthTestRepo() {
  const workers = [
    { id: "CAND-01", name: "Aarav Kumar", categoryId: "general", preferredRole: "Cleaner", location: "Pune" }
  ];
  const applications = [
    { id: "APP-1", jobId: "JOB-1", candidateId: "CAND-01", status: "applied" }
  ];
  const users = [
    {
      id: "USR-ADMIN",
      email: "admin@gigmatch.ai",
      passwordHash: hashPassword("Admin@1234"),
      role: "ADMIN",
      workerId: null,
      company: null
    },
    {
      id: "USR-CAND-1",
      email: "aarav@gigmatch.ai",
      passwordHash: hashPassword("Candidate@123"),
      role: "TALENT",
      workerId: "CAND-01",
      company: null,
      worker: workers[0]
    }
  ];

  return {
    getWorkers: async () => workers,
    getJobs: async () => [],
    getApplications: async () => applications,
    getContracts: async () => [],
    getAttendance: async () => [],
    getVerifications: async () => [],
    getWorkerById: async (id) => workers.find(w => w.id === id) || null,
    updateWorkerProfile: async (id, patch) => {
      const idx = workers.findIndex(w => w.id === id);
      if (idx === -1) return null;
      workers[idx] = { ...workers[idx], ...patch };
      return workers[idx];
    },
    withdrawApplication: async (appId, ownerWorkerId) => {
      const idx = applications.findIndex(a => a.id === appId);
      if (idx === -1) return { status: "not_found" };
      if (ownerWorkerId && applications[idx].candidateId !== ownerWorkerId) return { status: "forbidden" };
      if (applications[idx].status !== "applied") return { status: "cannot_withdraw" };
      applications.splice(idx, 1);
      return { status: "deleted", id: appId };
    },
    findUserByEmail: async (email) => users.find(u => u.email === String(email).toLowerCase()) || null,
    findUserById: async (userId) => users.find(u => u.id === userId) || null,
    updateUserPassword: async (userId, passwordHash) => {
      const idx = users.findIndex(u => u.id === userId);
      if (idx === -1) return null;
      users[idx] = { ...users[idx], passwordHash };
      return users[idx];
    },
    getCompanyById: async (companyId) => {
      const owner = users.find(u => u.companyId === companyId);
      return owner?.company || null;
    },
    registerCompanyAccount: async ({ entity, type, regNumber, location, email, passwordHash, domains }) => {
      const company = { id: `COMP-${users.length + 1}`, name: entity, type, regNumber, location, domains };
      const user = { id: `USR-${users.length + 1}`, email: email.toLowerCase(), passwordHash, role: "BUSINESS", companyId: company.id, company };
      users.push(user);
      return { company, user: { id: user.id, email: user.email, role: user.role, companyId: company.id }, verification: null };
    },
    registerCandidateAccount: async ({ name, email, phoneNumber, passwordHash, categoryId, preferredRole, location }) => {
      if (users.some(u => u.email === email.toLowerCase())) {
        const err = new Error("An account with this email already exists.");
        err.statusCode = 409;
        throw err;
      }
      const worker = { id: `CAND-${workers.length + 1}`, name, contact: phoneNumber, categoryId, preferredRole, location };
      workers.push(worker);
      const user = { id: `USR-${users.length + 1}`, email: email.toLowerCase(), passwordHash, role: "TALENT", workerId: worker.id, worker, company: null };
      users.push(user);
      return { user: { id: user.id, email: user.email, role: user.role, workerId: worker.workerId }, worker };
    }
  };
}

describe("Candidate and Admin authentication endpoints", () => {
  let app;
  let client;

  beforeEach(async () => {
    app = await buildApp({
      repository: createAuthTestRepo(),
      initializeDatabase: false,
      logger: false,
      allowedOrigins: new Set(["http://localhost:5173"]),
      jwtSecret: "test-auth-roles-secret"
    });
    await app.ready();
    client = supertest(app.server);
  });

  afterEach(async () => {
    await app.close();
  });

  it("registers and logs in a candidate, fetches profile, and blocks wrong credentials or role", async () => {
    const regRes = await client
      .post("/api/auth/register-candidate")
      .send({
        name: "Rohan Tester",
        email: "rohan.test@gigmatch.ai",
        password: "Password@123",
        categoryId: "construction",
        preferredRole: "Electrician",
        location: "Pune"
      })
      .expect(201);
    expect(regRes.body.data.token).toBeTruthy();
    expect(regRes.body.data.user.role).toBe("TALENT");

    const loginRes = await client
      .post("/api/auth/login-candidate")
      .send({ email: "aarav@gigmatch.ai", password: "Candidate@123" })
      .expect(200);
    expect(loginRes.body.data.worker.name).toBe("Aarav Kumar");

    const meRes = await client
      .get("/api/auth/me-candidate")
      .set("Authorization", `Bearer ${loginRes.body.data.token}`)
      .expect(200);
    expect(meRes.body.data.user.email).toBe("aarav@gigmatch.ai");

    await client
      .post("/api/auth/login-candidate")
      .send({ email: "aarav@gigmatch.ai", password: "wrong" })
      .expect(401);

    await client
      .post("/api/auth/login-admin")
      .send({ email: "aarav@gigmatch.ai", password: "Candidate@123" })
      .expect(403);
  });

  it("logs in an admin user and blocks candidate from admin session endpoint", async () => {
    const adminLogin = await client
      .post("/api/auth/login-admin")
      .send({ email: "admin@gigmatch.ai", password: "Admin@1234" })
      .expect(200);
    expect(adminLogin.body.data.user.role).toBe("ADMIN");

    const meAdmin = await client
      .get("/api/auth/me-admin")
      .set("Authorization", `Bearer ${adminLogin.body.data.token}`)
      .expect(200);
    expect(meAdmin.body.data.user.email).toBe("admin@gigmatch.ai");

    const candLogin = await client
      .post("/api/auth/login-candidate")
      .send({ email: "aarav@gigmatch.ai", password: "Candidate@123" })
      .expect(200);

    await client
      .get("/api/auth/me-admin")
      .set("Authorization", `Bearer ${candLogin.body.data.token}`)
      .expect(403);
  });

  it("allows candidate to update own profile and withdraw pending application, blocking cross-candidate edits", async () => {
    const reg2 = await client
      .post("/api/auth/register-candidate")
      .send({
        name: "Other Candidate",
        email: "other@gigmatch.ai",
        password: "Password@123",
        categoryId: "general"
      })
      .expect(201);

    const cand1Login = await client
      .post("/api/auth/login-candidate")
      .send({ email: "aarav@gigmatch.ai", password: "Candidate@123" })
      .expect(200);

    // Owner update succeeds
    const updateRes = await client
      .patch("/api/workers/CAND-01")
      .set("Authorization", `Bearer ${cand1Login.body.data.token}`)
      .send({ location: "Mumbai", expectedWage: "₹900/day", skills: ["Wiring", "Safety"] })
      .expect(200);
    expect(updateRes.body.data.location).toBe("Mumbai");

    // Cross-candidate update rejected
    await client
      .patch("/api/workers/CAND-01")
      .set("Authorization", `Bearer ${reg2.body.data.token}`)
      .send({ location: "Hacked" })
      .expect(403);

    // Cross-candidate withdraw rejected
    await client
      .delete("/api/applications/APP-1")
      .set("Authorization", `Bearer ${reg2.body.data.token}`)
      .expect(403);

    // Owner withdraw succeeds
    await client
      .delete("/api/applications/APP-1")
      .set("Authorization", `Bearer ${cand1Login.body.data.token}`)
      .expect(200);
  });

  it("allows an authenticated company to change its password after verifying current password", async () => {
    const regCompany = await client
      .post("/api/auth/register-company")
      .send({
        entity: "Secure Build Corp",
        email: "hr@securebuild.ai",
        password: "OldPassword@123",
        domains: ["facility"]
      })
      .expect(201);
    const token = regCompany.body.data.token;

    // Unauthenticated call rejected
    await client
      .post("/api/auth/change-password")
      .send({ currentPassword: "OldPassword@123", newPassword: "NewPassword@456" })
      .expect(401);

    // Wrong current password rejected
    await client
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${token}`)
      .send({ currentPassword: "WrongPassword", newPassword: "NewPassword@456" })
      .expect(401);

    // Same password rejected
    await client
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${token}`)
      .send({ currentPassword: "OldPassword@123", newPassword: "OldPassword@123" })
      .expect(400);

    // Short new password rejected
    await client
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${token}`)
      .send({ currentPassword: "OldPassword@123", newPassword: "123" })
      .expect(400);

    // Valid change succeeds
    const changeRes = await client
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${token}`)
      .send({ currentPassword: "OldPassword@123", newPassword: "NewPassword@456" })
      .expect(200);
    expect(changeRes.body.success).toBe(true);

    // Old password no longer logs in; new password logs in cleanly
    await client
      .post("/api/auth/login")
      .send({ email: "hr@securebuild.ai", password: "OldPassword@123" })
      .expect(401);

    const reloginRes = await client
      .post("/api/auth/login")
      .send({ email: "hr@securebuild.ai", password: "NewPassword@456" })
      .expect(200);
    expect(reloginRes.body.data.company.name).toBe("Secure Build Corp");
  });

  it("calls prisma.user.update with only schema-valid passwordHash field", async () => {
    const updateMock = vi.fn(async ({ where, data, select }) => ({
      id: where.id,
      email: "hr@securebuild.ai",
      role: "BUSINESS",
      companyId: "COMP-1",
      workerId: null
    }));
    const repo = createRepository({ user: { update: updateMock } });

    const res = await repo.updateUserPassword("USR-1", "hashed-secret");
    expect(updateMock).toHaveBeenCalledWith({
      where: { id: "USR-1" },
      data: { passwordHash: "hashed-secret" },
      select: { id: true, email: true, role: true, companyId: true, workerId: true }
    });
    expect(res.id).toBe("USR-1");
  });

  it("allows an authenticated candidate to change password and log in with the new password", async () => {
    const loginRes = await client
      .post("/api/auth/login-candidate")
      .send({ email: "aarav@gigmatch.ai", password: "Candidate@123" })
      .expect(200);

    await client
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${loginRes.body.data.token}`)
      .send({ currentPassword: "Candidate@123", newPassword: "NewCand@456" })
      .expect(200);

    await client
      .post("/api/auth/login-candidate")
      .send({ email: "aarav@gigmatch.ai", password: "Candidate@123" })
      .expect(401);

    const newLoginRes = await client
      .post("/api/auth/login-candidate")
      .send({ email: "aarav@gigmatch.ai", password: "NewCand@456" })
      .expect(200);
    expect(newLoginRes.body.data.user.email).toBe("aarav@gigmatch.ai");
  });
});
