import supertest from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "../server/app.js";
import { MAX_UPLOAD_BYTES } from "../server/requestSecurity.js";

function createTestDatabase() {
  const contracts = [{ id: "CONTRACT-1", status: "Offer Sent" }];
  const jobs = [];
  return {
    getWorkers: () => [{ id: "WORKER-1", name: "Test Worker" }],
    getJobs: () => jobs,
    addJob: async job => {
      const created = { id: "JOB-1", ...job };
      jobs.unshift(created);
      return created;
    },
    getApplications: () => [],
    getContracts: () => contracts,
    updateContractStatus: async (id, status) => {
      const contract = contracts.find(item => item.id === id);
      if (contract) contract.status = status;
      return contract || null;
    },
    getAttendance: () => [],
    getVerifications: () => []
  };
}

describe("Fastify API", () => {
  let app;
  let client;
  let resumeParser;

  beforeEach(async () => {
    resumeParser = vi.fn(async () => ({
      skills: ["TypeScript"],
      experienceYears: 2,
      education: null,
      certifications: [],
      languages: ["English"]
    }));
    app = await buildApp({
      repository: createTestDatabase(),
      initializeDatabase: false,
      logger: false,
      allowedOrigins: new Set(["http://localhost:5173"]),
      jwtSecret: "test-only-resume-secret",
      resumeParser
    });
    await app.ready();
    client = supertest(app.server);
  });

  afterEach(async () => {
    await app.close();
  });

  it("returns health status and entity counts", async () => {
    const response = await client.get("/api/health").expect(200);
    expect(response.body.status).toBe("ok");
    expect(response.body.entities).toEqual({
      workers: 1,
      jobs: 0,
      applications: 0,
      contracts: 1,
      attendance: 0,
      verifications: 0
    });
  });

  it("returns workers using the existing list response shape", async () => {
    const response = await client.get("/api/workers").expect(200);
    expect(response.body).toEqual({
      success: true,
      count: 1,
      data: [{ id: "WORKER-1", name: "Test Worker" }]
    });
  });

  it("allows configured browser origins and rejects other origins", async () => {
    const allowed = await client.get("/api/health")
      .set("Origin", "http://localhost:5173")
      .expect(200);
    expect(allowed.headers["access-control-allow-origin"]).toBe("http://localhost:5173");

    const rejected = await client.get("/api/health")
      .set("Origin", "https://not-allowed.example")
      .expect(403);
    expect(rejected.body).toEqual({ success: false, error: "Origin is not allowed" });
  });

  it("creates a valid job and preserves the existing response shape", async () => {
    const response = await client.post("/api/jobs")
      .send({ title: "Test job", categoryId: "general" })
      .expect(201);
    expect(response.body).toEqual({
      success: true,
      message: "Job requisition created successfully",
      data: { id: "JOB-1", title: "Test job", categoryId: "general" }
    });
  });

  it("returns a clear 400 response for an invalid job", async () => {
    const response = await client.post("/api/jobs").send({ categoryId: "general" }).expect(400);
    expect(response.body.success).toBe(false);
    expect(response.body.error).toContain("title");
  });

  it("rejects oversized upload bodies with a 413 response", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/upload",
      headers: {
        "content-type": "application/json",
        "content-length": String(MAX_UPLOAD_BYTES + 1)
      },
      payload: ""
    });
    expect(response.statusCode).toBe(413);
    expect(response.json()).toEqual({
      success: false,
      error: "Request body exceeds the 5 MB limit"
    });
  });

  it("parses an allowed multipart resume without a frontend JWT dependency", async () => {
    const response = await client.post("/api/parse-resume")
      .attach("file", Buffer.from("Resume text"), {
        filename: "resume.txt",
        contentType: "text/plain"
      })
      .expect(200);

    expect(resumeParser).toHaveBeenCalledWith("Resume text");
    expect(response.body).toEqual({
      success: true,
      data: {
        skills: ["TypeScript"],
        experienceYears: 2,
        education: null,
        certifications: [],
        languages: ["English"]
      }
    });
  });

  it("rejects unsupported resume formats", async () => {
    const response = await client.post("/api/parse-resume")
      .attach("file", Buffer.from("legacy Word file"), {
        filename: "resume.doc",
        contentType: "application/msword"
      })
      .expect(415);

    expect(response.body.error).toContain(".pdf, .docx, .txt");
    expect(resumeParser).not.toHaveBeenCalled();
  });

  it("rejects resume files larger than 5 MB", async () => {
    const response = await client.post("/api/parse-resume")
      .attach("file", Buffer.alloc(MAX_UPLOAD_BYTES + 1), {
        filename: "resume.txt",
        contentType: "text/plain"
      })
      .expect(413);

    expect(response.body.success).toBe(false);
    expect(resumeParser).not.toHaveBeenCalled();
  });

  it("updates contract status with the existing response shape", async () => {
    const response = await client.patch("/api/contracts/CONTRACT-1")
      .send({ status: "Active" })
      .expect(200);
    expect(response.body).toEqual({
      success: true,
      data: { id: "CONTRACT-1", status: "Active" }
    });
  });
});
