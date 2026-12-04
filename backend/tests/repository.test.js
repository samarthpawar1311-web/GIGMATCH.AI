import { describe, expect, it, vi } from "vitest";
import { createRepository } from "../server/db/repository.js";

describe("Prisma repository bulk hiring", () => {
  it("creates offer contracts and milestones inside a single transaction", async () => {
    const job = {
      id: "JOB-1",
      title: "Test role",
      company: "Example Co",
      stipend: "₹1,000 / day",
      hiredCount: 0,
      createdAt: new Date()
    };
    const worker = {
      id: "WORKER-1",
      name: "Test Worker",
      expectedWage: "₹800 / day",
      skills: [],
      metrics: {},
      createdAt: new Date()
    };
    let transactionCount = 0;
    const tx = {
      job: {
        findUnique: vi.fn(async () => job),
        update: vi.fn(async ({ data }) => {
          job.hiredCount += data.hiredCount.increment;
          return job;
        })
      },
      worker: { findUnique: vi.fn(async () => worker) },
      application: {
        findFirst: vi.fn(async () => null),
        create: vi.fn(async ({ data }) => ({
          id: "APP-1",
          ...data,
          appliedAt: data.appliedAt || new Date("2026-01-02T00:00:00.000Z"),
          statusUpdatedAt: data.statusUpdatedAt || new Date("2026-01-02T00:00:00.000Z"),
          createdAt: new Date()
        }))
      },
      contract: {
        create: vi.fn(async ({ data }) => ({
          id: "CTR-1",
          ...data,
          createdAt: new Date()
        }))
      }
    };
    const client = {
      $transaction: vi.fn(async callback => {
        transactionCount += 1;
        return callback(tx);
      })
    };
    const repository = createRepository(client);

    const results = await repository.bulkHireCandidates({
      jobId: "JOB-1",
      candidateIds: ["WORKER-1"]
    });

    expect(transactionCount).toBe(1);
    expect(tx.contract.create).toHaveBeenCalledOnce();
    expect(results[0].contract.status).toBe("Offer Sent");
    expect(results[0].contract.milestones.map(item => item.amount)).toEqual([
      "₹400",
      "₹300",
      "₹300"
    ]);
    expect(job.hiredCount).toBe(1);
  });
});

describe("Prisma repository resume updates", () => {
  it("persists zero years of experience instead of treating it as missing", async () => {
    const worker = {
      id: "WORKER-1",
      name: "Test Worker",
      categoryId: "general",
      skills: ["Existing skill"],
      experienceYears: 1.5
    };
    const update = vi.fn(async ({ data }) => ({ ...worker, ...data }));
    const repository = createRepository({
      worker: {
        findFirst: vi.fn().mockResolvedValue(worker),
        update
      }
    });

    const saved = await repository.updateWorkerResume("WORKER-1", {
      name: "Test Worker",
      skills: ["Resume skill"],
      experienceYears: 0,
      education: "Trade course"
    });

    expect(update.mock.calls[0][0].data.experienceYears).toBe(0);
    expect(update.mock.calls[0][0].data.education).toBe("Trade course");
    expect(saved.resumeSkills).toEqual(["Resume skill"]);
  });
});
