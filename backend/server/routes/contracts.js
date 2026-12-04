import { getOptionalAuthUser } from "../authHelpers.js";
import { requestSchemas } from "../validation.js";

export default async function contractRoutes(app) {
  app.get("/contracts", async request => {
    const authUser = await getOptionalAuthUser(request);
    if (authUser?.role === "BUSINESS" && authUser?.companyId && typeof app.repository.getCompanyDashboardData === "function") {
      const dashboard = await app.repository.getCompanyDashboardData(authUser.companyId);
      const contracts = dashboard?.contracts || [];
      return { success: true, count: contracts.length, data: contracts };
    }
    const contracts = await app.repository.getContracts();
    return { success: true, count: contracts.length, data: contracts };
  });

  app.post("/contracts", {
    config: { zod: { body: requestSchemas.contractBody } }
  }, async (request, reply) => {
    const authUser = await getOptionalAuthUser(request);
    if (authUser?.role === "BUSINESS" && typeof app.repository.isJobOwnedByCompany === "function") {
      const owned = await app.repository.isJobOwnedByCompany(
        request.body.jobId,
        authUser.companyId,
        authUser.companyName
      );
      if (!owned) {
        return reply.code(403).send({ success: false, error: "You do not have permission to create a contract for this job." });
      }
    }
    const contract = await app.repository.createContract(request.body);
    return reply.code(201).send({
      success: true,
      message: "Contract record created",
      data: contract
    });
  });

  app.patch("/contracts/:id", {
    config: { zod: { body: requestSchemas.contractStatusBody } }
  }, async (request, reply) => {
    const contract = await app.repository.updateContractStatus(request.params.id, request.body.status);
    if (!contract) return reply.code(404).send({ success: false, error: "Contract not found" });
    return { success: true, data: contract };
  });

  app.post("/hiring/bulk-hire", {
    config: { zod: { body: requestSchemas.bulkHireBody } }
  }, async (request, reply) => {
    const { jobId, candidateIds, clientName, customStipend } = request.body;
    const authUser = await getOptionalAuthUser(request);
    if (authUser?.role === "BUSINESS" && typeof app.repository.isJobOwnedByCompany === "function") {
      const owned = await app.repository.isJobOwnedByCompany(jobId, authUser.companyId, authUser.companyName);
      if (!owned) {
        return reply.code(403).send({ success: false, error: "You do not have permission to hire for this job." });
      }
    }
    const results = await app.repository.bulkHireCandidates({ jobId, candidateIds, clientName, customStipend });
    return reply.send({
      success: true,
      message: `Successfully executed bulk hire for ${results.length} workers with smart contract generation`,
      count: results.length,
      data: results
    });
  });
}
