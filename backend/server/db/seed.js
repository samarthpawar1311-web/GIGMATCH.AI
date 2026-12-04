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
  console.log("Seeded PostgreSQL with the initial workers, jobs, applications, contracts, attendance, and verifications.");
} catch (error) {
  console.error("PostgreSQL seeding failed:", error);
  process.exitCode = 1;
} finally {
  if (connected) await repository.disconnect();
}
