import { getOptionalAuthUser } from "../authHelpers.js";
import { requestSchemas } from "../validation.js";

export default async function workerRoutes(app) {
  app.get("/workers", {
    config: { zod: { query: requestSchemas.workersQuery } }
  }, async request => {
    const authUser = await getOptionalAuthUser(request);
    if (authUser?.role === "BUSINESS" && authUser?.companyId && typeof app.repository.getCompanyDashboardData === "function") {
      const dashboard = await app.repository.getCompanyDashboardData(authUser.companyId, {
        categoryId: request.query.categoryId
      });
      const applicants = dashboard?.applicants || [];
      return { success: true, count: applicants.length, data: applicants };
    }
    const workers = await app.repository.getWorkers(request.query);
    return { success: true, count: workers.length, data: workers };
  });

  app.post("/workers", {
    config: { zod: { body: requestSchemas.workerBody } }
  }, async (request, reply) => {
    const worker = await app.repository.addWorker(request.body);
    return reply.code(201).send({
      success: true,
      message: "Worker registered successfully",
      data: worker
    });
  });

  app.post("/workers/bulk-import", {
    config: { zod: { body: requestSchemas.workersBulkBody } }
  }, async (request, reply) => {
    const added = await app.repository.bulkAddWorkers(request.body.workers);
    return reply.code(201).send({
      success: true,
      message: `Successfully imported ${added.length} workers`,
      count: added.length,
      data: added
    });
  });

  app.patch("/workers/:id", {
    config: { zod: { body: requestSchemas.updateWorkerProfileBody } }
  }, async (request, reply) => {
    const authUser = await getOptionalAuthUser(request);
    if (authUser?.role === "BUSINESS") {
      return reply.code(403).send({ success: false, error: "Companies cannot edit candidate profiles directly." });
    }
    if (authUser?.role === "TALENT" && authUser.workerId !== request.params.id) {
      return reply.code(403).send({ success: false, error: "You can only edit your own candidate profile." });
    }
    const updated = await app.repository.updateWorkerProfile(request.params.id, request.body);
    if (!updated) {
      return reply.code(404).send({ success: false, error: "Worker profile not found." });
    }
    return {
      success: true,
      message: "Candidate profile updated successfully",
      data: updated
    };
  });
}
