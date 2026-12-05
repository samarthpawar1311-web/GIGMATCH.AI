import { normalizeMatchWeights, normalizeSelectedDomains, requireBusinessAuth } from "../authHelpers.js";
import { requestSchemas } from "../validation.js";

export default async function companyRoutes(app) {
  app.get("/companies", async () => {
    const companies = typeof app.repository.listCompanies === "function"
      ? await app.repository.listCompanies()
      : [];
    return { success: true, count: companies.length, data: companies };
  });

  app.get("/company/dashboard", {
    preHandler: [requireBusinessAuth],
    config: { zod: { query: requestSchemas.companyApplicantsQuery } }
  }, async (request, reply) => {
    const dashboard = await app.repository.getCompanyDashboardData(
      request.user.companyId,
      request.query
    );
    if (!dashboard) {
      return reply.code(404).send({ success: false, error: "Company profile not found" });
    }
    return { success: true, data: dashboard };
  });

  app.get("/company/applicants", {
    preHandler: [requireBusinessAuth],
    config: { zod: { query: requestSchemas.companyApplicantsQuery } }
  }, async (request, reply) => {
    const dashboard = await app.repository.getCompanyDashboardData(
      request.user.companyId,
      request.query
    );
    if (!dashboard) {
      return reply.code(404).send({ success: false, error: "Company profile not found" });
    }
    return {
      success: true,
      count: dashboard.applications.length,
      data: {
        applications: dashboard.applications,
        applicants: dashboard.applicants,
        stats: dashboard.stats
      }
    };
  });

  app.put("/company/domains", {
    preHandler: [requireBusinessAuth],
    config: { zod: { body: requestSchemas.updateCompanyDomainsBody } }
  }, async (request, reply) => {
    const domains = normalizeSelectedDomains(request.body.domains);
    const updated = await app.repository.updateCompanyDomains(request.user.companyId, domains);
    if (!updated) {
      return reply.code(404).send({ success: false, error: "Company profile not found" });
    }
    return {
      success: true,
      message: "Company domains updated successfully",
      data: updated
    };
  });

  app.put("/company/match-weights", {
    preHandler: [requireBusinessAuth],
    config: { zod: { body: requestSchemas.updateCompanyWeightsBody } }
  }, async (request, reply) => {
    const normalizedWeights = normalizeMatchWeights(request.body.matchWeights);
    const updated = await app.repository.updateCompanyMatchWeights(request.user.companyId, normalizedWeights);
    if (!updated) {
      return reply.code(404).send({ success: false, error: "Company profile not found" });
    }
    return {
      success: true,
      message: normalizedWeights
        ? "AI match engine priority weights updated"
        : "Reset to category default AI match weights",
      data: updated
    };
  });

  app.patch("/company/profile", {
    preHandler: [requireBusinessAuth],
    config: { zod: { body: requestSchemas.updateCompanyProfileBody } }
  }, async (request, reply) => {
    const updated = await app.repository.updateCompanyProfile(request.user.companyId, request.body);
    if (!updated) {
      return reply.code(404).send({ success: false, error: "Company profile not found" });
    }
    return {
      success: true,
      message: "Company profile updated successfully",
      data: updated
    };
  });
}
