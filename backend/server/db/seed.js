import process from "node:process";
import {
  initialJobs,
  initialCandidates,
  initialApplications,
  initialActiveContracts,
  initialAttendance,
  initialVerifications
} from "../../../frontend/src/data/mockData.js";

try {
  process.loadEnvFile();
} catch {
  // DATABASE_URL may be supplied by the host environment.
}

const { repository } = await import("./repository.js");
const { hashPassword } = await import("../authHelpers.js");
let connected = false;

try {
  await repository.connect();
  connected = true;
  await repository.seed({
    workers: initialCandidates,
    jobs: initialJobs,
    applications: initialApplications,
    contracts: initialActiveContracts,
    attendance: initialAttendance,
    verifications: initialVerifications
  });
  await Promise.all([
    repository.upsertSeedUser({
      email: "admin@gigmatch.ai",
      passwordHash: hashPassword("Admin@1234"),
      role: "ADMIN",
      workerId: null
    }),
    repository.upsertSeedUser({
      email: "aarav@gigmatch.ai",
      passwordHash: hashPassword("Candidate@123"),
      role: "TALENT",
      workerId: "CAND-01"
    }),
    repository.upsertSeedUser({
      email: "priya@gigmatch.ai",
      passwordHash: hashPassword("Candidate@123"),
      role: "TALENT",
      workerId: "CAND-02"
    })
  ]);
  console.log("Seeded PostgreSQL with workers, jobs, applications, contracts, attendance, verifications, and demo auth accounts.");
} catch (error) {
  console.error("PostgreSQL seeding failed:", error);
  process.exitCode = 1;
} finally {
  if (connected) await repository.disconnect();
}
