import { getOptionalAuthUser, isValidDomainId, requireBusinessAuth } from "../authHelpers.js";
import { requestSchemas } from "../validation.js";

export async function assertJobDomainAllowed(app, authUser, jobPayload) {
  const categoryId = String(jobPayload.categoryId || "general").trim();
  if (!isValidDomainId(categoryId)) {
    const error = new Error(`Invalid workforce domain: ${categoryId}`);
    error.statusCode = 400;
    throw error;
  }

  let targetCompany = null;
  if (authUser?.role === "BUSINESS" && authUser?.companyId && typeof app.repository.getCompanyById === "function") {
    targetCompany = await app.repository.getCompanyById(authUser.companyId);
  } else if (jobPayload.company && typeof app.repository.getCompanyByName === "function") {
    targetCompany = await app.repository.getCompanyByName(jobPayload.company);
  }

  if (targetCompany) {
    const allowedDomains = Array.isArray(targetCompany.domains) ? targetCompany.domains : [];
    if (!allowedDomains.includes(categoryId)) {
      const error = new Error(
        `Domain "${categoryId}" is not enabled for ${targetCompany.name}. Update your company domains first.`
      );
      error.statusCode = 403;
      throw error;
    }
  }

  return targetCompany;
}

export default async function jobRoutes(app) {
  app.get("/jobs", {
    config: { zod: { query: requestSchemas.jobsQuery } }
  }, async request => {
    const authUser = await getOptionalAuthUser(request);
    if (authUser?.role === "BUSINESS" && authUser?.companyId && typeof app.repository.getCompanyScopedJobs === "function") {
      const jobs = await app.repository.getCompanyScopedJobs(authUser.companyId, authUser.companyName, request.query);
      return { success: true, count: jobs.length, data: jobs };
    }
    const jobs = await app.repository.getJobs(request.query);
    return { success: true, count: jobs.length, data: jobs };
  });

  app.post("/jobs", {
    config: { zod: { body: requestSchemas.jobBody } }
  }, async (request, reply) => {
    const authUser = await getOptionalAuthUser(request);
    const targetCompany = await assertJobDomainAllowed(app, authUser, request.body);
    const jobPayload = authUser?.role === "BUSINESS" && targetCompany
      ? { ...request.body, company: targetCompany.name, companyId: targetCompany.id }
      : targetCompany
        ? { ...request.body, company: targetCompany.name, companyId: targetCompany.id }
        : request.body;

    const job = await app.repository.addJob(jobPayload);
    return reply.code(201).send({
      success: true,
      message: "Job requisition created successfully",
      data: job
    });
  });

  app.post("/jobs/bulk-import", {
    config: { zod: { body: requestSchemas.jobsBulkBody } }
  }, async (request, reply) => {
    const authUser = await getOptionalAuthUser(request);
    const jobsToCreate = [];
    for (const rawJob of request.body.jobs) {
      const targetCompany = await assertJobDomainAllowed(app, authUser, rawJob);
      jobsToCreate.push(
        authUser?.role === "BUSINESS" && targetCompany
          ? { ...rawJob, company: targetCompany.name, companyId: targetCompany.id }
          : targetCompany
            ? { ...rawJob, company: targetCompany.name, companyId: targetCompany.id }
            : rawJob
      );
    }
    const added = await app.repository.bulkAddJobs(jobsToCreate);
    return reply.code(201).send({
      success: true,
      message: `Successfully created ${added.length} job postings`,
      count: added.length,
      data: added
    });
  });

  app.patch("/jobs/:id", {
    preHandler: [requireBusinessAuth],
    config: { zod: { body: requestSchemas.updateJobBody } }
  }, async (request, reply) => {
    const owned = await app.repository.isJobOwnedByCompany(
      request.params.id,
      request.user.companyId,
      request.user.companyName
    );
    if (!owned) {
      return reply.code(403).send({ success: false, error: "You do not have permission to edit this job." });
    }
    if (request.body.categoryId) {
      await assertJobDomainAllowed(app, request.user, { categoryId: request.body.categoryId });
    }
    const updated = await app.repository.updateJob(request.params.id, request.body);
    if (!updated) {
      return reply.code(404).send({ success: false, error: "Job not found" });
    }
    return { success: true, message: "Job posting updated successfully", data: updated };
  });
}
