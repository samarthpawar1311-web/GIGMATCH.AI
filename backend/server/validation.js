import { z } from "zod";

const optionalQueryString = z.string().optional();
const objectBody = shape => z.object(shape).passthrough();
const matchWeightsSchema = z.object({
  skills: z.number().min(0).max(100),
  experience: z.number().min(0).max(100),
  location: z.number().min(0).max(100),
  availability: z.number().min(0).max(100),
  rating: z.number().min(0).max(100),
  pastPerf: z.number().min(0).max(100)
}).refine(
  w => (w.skills + w.experience + w.location + w.availability + w.rating + w.pastPerf) > 0,
  { message: "At least one matching factor weight must be greater than 0" }
);

export const requestSchemas = {
  workersQuery: objectBody({ categoryId: optionalQueryString }),
  workerBody: objectBody({ name: z.string().min(1) }),
  workersBulkBody: objectBody({ workers: z.array(z.record(z.string(), z.unknown())) }),
  jobsQuery: objectBody({ categoryId: optionalQueryString }),
  jobBody: objectBody({ title: z.string().min(1) }),
  jobsBulkBody: objectBody({ jobs: z.array(z.record(z.string(), z.unknown())) }),
  applicationsQuery: objectBody({ jobId: optionalQueryString, candidateId: optionalQueryString }),
  applicationCreateBody: objectBody({ jobId: z.string().min(1), candidateId: z.string().min(1) }),
  applicationStatusBody: objectBody({
    status: z.string().min(1),
    notes: z.string().optional()
  }),
  applicationInterviewBody: objectBody({
    action: z.enum(["invite", "schedule", "accept_proposal", "reject"]),
    date: z.string().optional(),
    time: z.string().optional(),
    mode: z.string().optional(),
    place: z.string().optional(),
    notes: z.string().optional()
  }),
  applicationInterviewResponseBody: objectBody({
    action: z.enum(["accept_invite", "accept_slot", "negotiate", "decline"]),
    date: z.string().optional(),
    time: z.string().optional(),
    mode: z.string().optional(),
    place: z.string().optional(),
    note: z.string().optional()
  }),
  applicationOfferBody: objectBody({
    action: z.enum(["send", "counter", "accept_proposal", "withdraw"]),
    stipend: z.string().optional(),
    joiningDate: z.string().optional(),
    location: z.string().optional(),
    shift: z.string().optional(),
    notes: z.string().optional()
  }),
  applicationOfferResponseBody: objectBody({
    action: z.enum(["accept", "negotiate", "decline"]),
    stipend: z.string().optional(),
    joiningDate: z.string().optional(),
    shift: z.string().optional(),
    note: z.string().optional()
  }),
  applicationsBulkBody: objectBody({
    ids: z.array(z.string()),
    status: z.string().min(1)
  }),
  bulkHireBody: objectBody({
    jobId: z.string().min(1),
    candidateIds: z.array(z.string()).min(1),
    clientName: z.string().optional(),
    customStipend: z.string().optional()
  }),
  contractBody: z.object({}).passthrough(),
  contractStatusBody: objectBody({
    status: z.enum(["Offer Sent", "Active", "Declined", "Completed"])
  }),
  attendanceQuery: objectBody({
    jobId: optionalQueryString,
    workerId: optionalQueryString,
    date: optionalQueryString
  }),
  attendanceBody: z.object({}).passthrough(),
  attendanceBulkBody: objectBody({
    records: z.array(z.record(z.string(), z.unknown()))
  }),
  verificationBody: z.object({}).passthrough(),
  verificationStatusBody: objectBody({ status: z.string().min(1) }),
  uploadBody: objectBody({
    filename: z.string(),
    fileData: z.string().optional(),
    category: z.string().optional(),
    type: z.string().optional()
  }),
  voiceHireChatBody: objectBody({
    message: z.string().optional(),
    role: z.string().optional(),
    mode: z.string().optional(),
    language: z.string().optional(),
    history: z.array(z.object({
      sender: z.string().optional(),
      text: z.string()
    }).passthrough()).optional()
  }),
  voiceHireResumeBody: objectBody({
    workerId: z.string(),
    resumeData: z.record(z.string(), z.unknown())
  }),
  interviewEvaluateBody: objectBody({
    role: z.string().optional(),
    question: z.string().optional(),
    answer: z.string().optional(),
    language: z.string().optional()
  }),
  registerCompanyBody: objectBody({
    entity: z.string().trim().min(1),
    type: z.string().trim().min(1).optional(),
    regNumber: z.string().trim().optional(),
    location: z.string().trim().optional(),
    email: z.string().trim().email(),
    password: z.string().min(6),
    domains: z.array(z.string().trim().min(1)).min(1),
    matchWeights: matchWeightsSchema.nullable().optional()
  }),
  loginBody: objectBody({
    email: z.string().trim().email(),
    password: z.string().min(1)
  }),
  updateCompanyDomainsBody: objectBody({
    domains: z.array(z.string().trim().min(1)).min(1)
  }),
  updateCompanyWeightsBody: objectBody({
    matchWeights: matchWeightsSchema.nullable()
  }),
  companyApplicantsQuery: objectBody({
    categoryId: optionalQueryString,
    status: optionalQueryString,
    search: optionalQueryString
  })
};

export async function validateRequest(request, reply) {
  const schemas = request.routeOptions.config?.zod;
  if (!schemas) return;

  for (const [part, schema] of Object.entries(schemas)) {
    const result = schema.safeParse(request[part]);
    if (!result.success) {
      const details = result.error.issues
        .map(issue => `${issue.path.join(".") || part}: ${issue.message}`)
        .join("; ");
      reply.code(400).send({ success: false, error: `Invalid ${part}: ${details}` });
      return;
    }
  }
}
