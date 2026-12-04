export default async function healthRoutes(app) {
  app.get("/health", async () => {
    const [workers, jobs, applications, contracts, attendance, verifications] = await Promise.all([
      app.repository.getWorkers(),
      app.repository.getJobs(),
      app.repository.getApplications(),
      app.repository.getContracts(),
      app.repository.getAttendance(),
      app.repository.getVerifications()
    ]);
    return {
      status: "ok",
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      entities: {
        workers: workers.length,
        jobs: jobs.length,
        applications: applications.length,
        contracts: contracts.length,
        attendance: attendance.length,
        verifications: verifications.length
      }
    };
  });
}
