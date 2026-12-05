import { getOptionalAuthUser } from "../authHelpers.js";
import { requestSchemas } from "../validation.js";

export default async function applicationRoutes(app) {
  app.get("/applications", {
    config: { zod: { query: requestSchemas.applicationsQuery } }
  }, async request => {
    const authUser = await getOptionalAuthUser(request);
    if (authUser?.role === "BUSINESS" && authUser?.companyId && typeof app.repository.getCompanyDashboardData === "function") {
      const dashboard = await app.repository.getCompanyDashboardData(authUser.companyId);
      let apps = dashboard?.applications || [];
      if (request.query.jobId) apps = apps.filter(a => a.jobId === request.query.jobId);
      if (request.query.candidateId) apps = apps.filter(a => a.candidateId === request.query.candidateId);
      return { success: true, count: apps.length, data: apps };
    }
    const applications = await app.repository.getApplications(request.query);
    return { success: true, count: applications.length, data: applications };
  });

  app.post("/applications", {
    config: { zod: { body: requestSchemas.applicationCreateBody } }
  }, async (request, reply) => {
    try {
      const created = await app.repository.createApplication(request.body);
      return reply.code(201).send({ success: true, message: "Application submitted", data: created });
    } catch (error) {
      if (error.code === "P2002" || error.code === "APPLICATION_EXISTS") {
        return reply.code(409).send({ success: false, error: "You have already applied for this job." });
      }
      if (error.code === "P2025" || error.code === "JOB_OR_CANDIDATE_NOT_FOUND") {
        return reply.code(404).send({ success: false, error: "The selected job or candidate was not found." });
      }
      throw error;
    }
  });

  app.patch("/applications/:id", {
    config: { zod: { body: requestSchemas.applicationStatusBody } }
  }, async (request, reply) => {
    const authUser = await getOptionalAuthUser(request);
    if (authUser?.role === "BUSINESS" && typeof app.repository.isApplicationOwnedByCompany === "function") {
      const owned = await app.repository.isApplicationOwnedByCompany(
        request.params.id,
        authUser.companyId,
        authUser.companyName
      );
      if (!owned) {
        return reply.code(403).send({ success: false, error: "You do not have permission to update this application." });
      }
    }
    const updated = await app.repository.updateApplicationStatus(
      request.params.id,
      request.body.status,
      request.body.notes
    );
    if (!updated) return reply.code(404).send({ success: false, error: "Application not found" });
    return {
      success: true,
      message: "Application status updated",
      data: updated
    };
  });

  app.post("/applications/bulk-update", {
    config: { zod: { body: requestSchemas.applicationsBulkBody } }
  }, async (request, reply) => {
    const { ids, status } = request.body;
    const authUser = await getOptionalAuthUser(request);
    if (authUser?.role === "BUSINESS" && typeof app.repository.areApplicationsOwnedByCompany === "function") {
      const owned = await app.repository.areApplicationsOwnedByCompany(
        ids,
        authUser.companyId,
        authUser.companyName
      );
      if (!owned) {
        return reply.code(403).send({ success: false, error: "One or more applications do not belong to your company." });
      }
    }
    const updated = await app.repository.bulkUpdateApplications(ids, status);
    return reply.send({
      success: true,
      message: `Bulk updated ${updated.length} candidates to ${status}`,
      count: updated.length,
      data: updated
    });
  });

  app.post("/applications/:id/interview", {
    config: { zod: { body: requestSchemas.applicationInterviewBody } }
  }, async (request, reply) => {
    const authUser = await getOptionalAuthUser(request);
    if (authUser?.role === "BUSINESS" && typeof app.repository.isApplicationOwnedByCompany === "function") {
      const owned = await app.repository.isApplicationOwnedByCompany(
        request.params.id,
        authUser.companyId,
        authUser.companyName
      );
      if (!owned) {
        return reply.code(403).send({ success: false, error: "You do not have permission to manage interviews for this application." });
      }
    }
    const updated = await app.repository.handleCompanyInterviewAction(request.params.id, request.body);
    if (!updated) return reply.code(404).send({ success: false, error: "Application not found" });
    return {
      success: true,
      message: "Interview workflow updated",
      data: updated
    };
  });

  app.post("/applications/:id/interview-response", {
    config: { zod: { body: requestSchemas.applicationInterviewResponseBody } }
  }, async (request, reply) => {
    const updated = await app.repository.handleCandidateInterviewResponse(request.params.id, request.body);
    if (!updated) return reply.code(404).send({ success: false, error: "Application not found" });
    return {
      success: true,
      message: "Interview response recorded",
      data: updated
    };
  });

  app.post("/applications/:id/offer", {
    config: { zod: { body: requestSchemas.applicationOfferBody } }
  }, async (request, reply) => {
    const authUser = await getOptionalAuthUser(request);
    if (authUser?.role === "BUSINESS" && typeof app.repository.isApplicationOwnedByCompany === "function") {
      const owned = await app.repository.isApplicationOwnedByCompany(
        request.params.id,
        authUser.companyId,
        authUser.companyName
      );
      if (!owned) {
        return reply.code(403).send({ success: false, error: "You do not have permission to manage offers for this application." });
      }
    }
    const result = await app.repository.handleCompanyOfferAction(request.params.id, request.body);
    if (!result) return reply.code(404).send({ success: false, error: "Application not found" });
    return {
      success: true,
      message: "Offer workflow updated",
      data: result
    };
  });

  app.post("/applications/:id/offer-response", {
    config: { zod: { body: requestSchemas.applicationOfferResponseBody } }
  }, async (request, reply) => {
    const result = await app.repository.handleCandidateOfferResponse(request.params.id, request.body);
    if (!result) return reply.code(404).send({ success: false, error: "Application not found" });
    return {
      success: true,
      message: "Offer response recorded",
      data: result
    };
  });

  app.delete("/applications/:id", async (request, reply) => {
    const authUser = await getOptionalAuthUser(request);
    if (authUser?.role === "BUSINESS") {
      return reply.code(403).send({ success: false, error: "Business accounts cannot withdraw candidate applications." });
    }
    const ownerWorkerId = authUser?.role === "TALENT" ? authUser.workerId : null;
    const outcome = await app.repository.withdrawApplication(request.params.id, ownerWorkerId);
    if (outcome.status === "not_found") {
      return reply.code(404).send({ success: false, error: "Application not found" });
    }
    if (outcome.status === "forbidden") {
      return reply.code(403).send({ success: false, error: "You can only withdraw your own application." });
    }
    if (outcome.status === "cannot_withdraw") {
      return reply.code(400).send({ success: false, error: "Only pending applied applications can be withdrawn." });
    }
    return {
      success: true,
      message: "Application withdrawn successfully",
      data: { id: outcome.id }
    };
  });
}
