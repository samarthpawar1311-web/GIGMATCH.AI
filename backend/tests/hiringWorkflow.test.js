import supertest from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "../server/app.js";
import { createRepository } from "../server/db/repository.js";
import { getKanbanCardLockInfo, validateKanbanMove } from "../../frontend/src/components/CandidateKanban.jsx";

function createFakePrisma() {
  const workers = new Map([
    ["W-1", { id: "W-1", name: "Rohan Electrician", categoryId: "construction_trades", skills: ["Wiring"], location: "Pune", expectedWage: "₹20,000/month", createdAt: new Date() }]
  ]);
  const jobs = new Map([
    ["J-1", { id: "J-1", title: "Senior Site Electrician", categoryId: "construction_trades", company: "Apex Infra", companyId: "C-1", stipend: "₹22,000/month", requiredCount: 2, hiredCount: 0, location: "Pune Plant", skillsRequired: ["Wiring"], shift: "Day Shift", status: "Active Hiring", createdAt: new Date() }]
  ]);
  const applications = new Map([
    ["APP-1", { id: "APP-1", jobId: "J-1", candidateId: "W-1", status: "shortlisted", appliedAt: new Date(), statusUpdatedAt: new Date(), notes: "", extraData: null, createdAt: new Date() }]
  ]);
  const contracts = new Map();
  const notifications = [];
  let seq = 1;

  const prisma = {
    $transaction: async fn => fn(prisma),
    worker: {
      findUnique: async ({ where }) => workers.get(where.id) || null
    },
    job: {
      findUnique: async ({ where }) => jobs.get(where.id) || null,
      update: async ({ where, data }) => {
        const job = jobs.get(where.id);
        if (!job) return null;
        if (data.hiredCount?.increment) job.hiredCount += data.hiredCount.increment;
        return job;
      }
    },
    application: {
      findUnique: async ({ where, include }) => {
        const app = applications.get(where.id);
        if (!app) return null;
        return {
          ...app,
          ...(include?.candidate ? { candidate: workers.get(app.candidateId) || null } : {}),
          ...(include?.job ? { job: jobs.get(app.jobId) || null } : {})
        };
      },
      findFirst: async ({ where }) => {
        for (const app of applications.values()) {
          if (where.jobId && app.jobId !== where.jobId) continue;
          if (where.candidateId && app.candidateId !== where.candidateId) continue;
          if (where.status && app.status !== where.status) continue;
          return app;
        }
        return null;
      },
      update: async ({ where, data }) => {
        const app = applications.get(where.id);
        if (!app) return null;
        Object.assign(app, data);
        return app;
      },
      create: async ({ data }) => {
        const id = data.id || `APP-${seq++}`;
        const record = { id, ...data, createdAt: new Date() };
        applications.set(id, record);
        return record;
      }
    },
    contract: {
      findUnique: async ({ where }) => contracts.get(where.id) || null,
      findFirst: async ({ where }) => {
        for (const c of contracts.values()) {
          if (where.jobId && c.jobId !== where.jobId) continue;
          if (where.candidateId && c.candidateId !== where.candidateId) continue;
          return c;
        }
        return null;
      },
      create: async ({ data }) => {
        const id = data.id || `CTR-${seq++}`;
        const record = { id, ...data, createdAt: new Date() };
        contracts.set(id, record);
        return record;
      },
      update: async ({ where, data }) => {
        const c = contracts.get(where.id);
        if (!c) return null;
        Object.assign(c, data);
        return c;
      }
    },
    notification: {
      create: async ({ data }) => {
        const record = { id: `N-${seq++}`, ...data, createdAt: new Date() };
        notifications.unshift(record);
        return record;
      },
      findMany: async ({ where }) => notifications.filter(n => n.workerId === where.workerId)
    }
  };

  return { prisma, workers, jobs, applications, contracts, notifications };
}

describe("Interactive interview and offer negotiation workflow", () => {
  let app;
  let client;
  let fakeDb;

  beforeEach(async () => {
    fakeDb = createFakePrisma();
    const repository = createRepository(() => fakeDb.prisma);
    app = await buildApp({
      repository,
      initializeDatabase: false,
      logger: false,
      allowedOrigins: new Set(["http://localhost:5173"]),
      jwtSecret: "test-workflow-secret"
    });
    await app.ready();
    client = supertest(app.server);
  });

  afterEach(async () => {
    await app.close();
  });

  it("supports shortlist -> interview invite -> candidate accept -> slot schedule -> reschedule negotiation -> confirmation", async () => {
    // 1. Company invites shortlisted candidate to interview
    const inviteRes = await client
      .post("/api/applications/APP-1/interview")
      .send({ action: "invite", notes: "Initial technical interview" })
      .expect(200);
    expect(inviteRes.body.data.status).toBe("interview");
    expect(inviteRes.body.data.interviewDetails.state).toBe("invite_sent");

    // 2. Candidate accepts interview invite
    const acceptInviteRes = await client
      .post("/api/applications/APP-1/interview-response")
      .send({ action: "accept_invite" })
      .expect(200);
    expect(acceptInviteRes.body.data.interviewDetails.state).toBe("invite_accepted");

    // 3. Company sets date, time, and place
    const scheduleRes = await client
      .post("/api/applications/APP-1/interview")
      .send({
        action: "schedule",
        date: "2026-12-10",
        time: "11:00",
        mode: "In-Person",
        place: "Apex Plant Gate 2, Pune",
        notes: "Bring wireman license"
      })
      .expect(200);
    expect(scheduleRes.body.data.interviewDetails.state).toBe("slot_sent");
    expect(scheduleRes.body.data.interviewDetails.place).toBe("Apex Plant Gate 2, Pune");

    // 4. Candidate negotiates/reschedules slot
    const negRes = await client
      .post("/api/applications/APP-1/interview-response")
      .send({
        action: "negotiate",
        date: "2026-12-11",
        time: "15:30",
        mode: "In-Person",
        note: "Currently on afternoon shift on Dec 10"
      })
      .expect(200);
    expect(negRes.body.data.interviewDetails.state).toBe("negotiating");
    expect(negRes.body.data.interviewDetails.candidateProposal.date).toBe("2026-12-11");

    // 5. Company confirms candidate's proposed interview slot
    const confirmRes = await client
      .post("/api/applications/APP-1/interview")
      .send({ action: "accept_proposal" })
      .expect(200);
    expect(confirmRes.body.data.interviewDetails.state).toBe("confirmed");
    expect(confirmRes.body.data.interviewDetails.date).toBe("2026-12-11");
    expect(confirmRes.body.data.interviewDetails.time).toBe("15:30");

    // Notifications recorded at every step
    expect(fakeDb.notifications.length).toBeGreaterThanOrEqual(5);
    expect(fakeDb.notifications[0].title).toBe("Interview Reschedule Confirmed");
  });

  it("supports offer send -> candidate wage/date negotiation -> company accept terms & finalize hire", async () => {
    // 0. Schedule and confirm interview before sending offer
    await client
      .post("/api/applications/APP-1/interview")
      .send({ action: "schedule", date: "2026-12-10", time: "11:00", mode: "In-Person", place: "Pune Plant" })
      .expect(200);
    await client
      .post("/api/applications/APP-1/interview-response")
      .send({ action: "accept_slot" })
      .expect(200);

    // 1. Company sends customized job offer
    const offerRes = await client
      .post("/api/applications/APP-1/offer")
      .send({
        action: "send",
        stipend: "₹22,000/month",
        joiningDate: "2026-12-15",
        location: "Pune Plant",
        shift: "Day Shift",
        notes: "Includes safety gear & meals"
      })
      .expect(200);
    expect(offerRes.body.data.application.status).toBe("offer_sent");
    expect(offerRes.body.data.application.offerDetails.state).toBe("offer_sent");
    expect(offerRes.body.data.contract.status).toBe("Offer Sent");

    // Company cannot bypass candidate acceptance and force hired
    await client
      .patch("/api/applications/APP-1")
      .send({ status: "hired" })
      .expect(400);

    // 2. Candidate negotiates stipend and joining date
    const negRes = await client
      .post("/api/applications/APP-1/offer-response")
      .send({
        action: "negotiate",
        stipend: "₹25,000/month",
        joiningDate: "2026-12-18",
        note: "Requesting ₹25k based on 4 years industrial experience"
      })
      .expect(200);
    expect(negRes.body.data.application.status).toBe("offer_sent");
    expect(negRes.body.data.application.offerDetails.state).toBe("negotiating");
    expect(negRes.body.data.application.offerDetails.candidateProposal.stipend).toBe("₹25,000/month");

    // 3. Company accepts candidate's negotiated terms and finalizes hire
    const finalizeRes = await client
      .post("/api/applications/APP-1/offer")
      .send({ action: "accept_proposal" })
      .expect(200);
    expect(finalizeRes.body.data.application.status).toBe("hired");
    expect(finalizeRes.body.data.application.offerDetails.state).toBe("accepted");
    expect(finalizeRes.body.data.contract.status).toBe("Active");
    expect(finalizeRes.body.data.contract.stipend).toBe("₹25,000/month");
    expect(fakeDb.jobs.get("J-1").hiredCount).toBe(1);
    expect(fakeDb.notifications[0].title).toBe("Offer Terms Accepted & Hired");
  });

  it("blocks company stage skips or drag-and-drop moves without candidate interview/offer reply", async () => {
    // Cannot skip interview from shortlisted -> selected or hired
    await client.patch("/api/applications/APP-1").send({ status: "selected" }).expect(400);
    await client.patch("/api/applications/APP-1").send({ status: "hired" }).expect(400);
    await client.post("/api/applications/APP-1/offer").send({ action: "send", stipend: "₹22,000" }).expect(400);

    // Invite & schedule slot, but candidate has NOT replied yet
    await client
      .post("/api/applications/APP-1/interview")
      .send({ action: "schedule", date: "2026-12-10", time: "10:00", mode: "In-Person", place: "Pune" })
      .expect(200);

    // Blocked while awaiting candidate interview confirmation
    await client.patch("/api/applications/APP-1").send({ status: "selected" }).expect(400);
    await client.patch("/api/applications/APP-1").send({ status: "hired" }).expect(400);
    await client.post("/api/applications/APP-1/offer").send({ action: "send", stipend: "₹22,000" }).expect(400);

    // Kanban lock checks
    expect(getKanbanCardLockInfo({ status: "interview", interviewDetails: { state: "slot_sent" } }).isLocked).toBe(true);
    expect(getKanbanCardLockInfo({ status: "interview", interviewDetails: { state: "confirmed" } }).isLocked).toBe(false);
    expect(getKanbanCardLockInfo({ status: "offer_sent", offerDetails: { state: "offer_sent" } }).isLocked).toBe(true);
    expect(validateKanbanMove({ normalizedStatus: "applied", status: "applied" }, "selected").allowed).toBe(false);
    expect(validateKanbanMove({ normalizedStatus: "interview", status: "interview", interviewDetails: { state: "confirmed" } }, "selected").allowed).toBe(true);
  });

  it("rejects interview schedule without date and time", async () => {
    const res = await client
      .post("/api/applications/APP-1/interview")
      .send({ action: "schedule", place: "Pune Office" })
      .expect(400);
    expect(res.body.success).toBe(false);
  });
});
