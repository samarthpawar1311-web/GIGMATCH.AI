import { getOptionalAuthUser, normalizeMatchWeights, normalizeSelectedDomains } from "../authHelpers.js";
import { requestSchemas } from "../validation.js";
import { assertJobDomainAllowed } from "./jobs.js";
import { evaluateInterviewTurn, extractResumeSlots } from "../../../frontend/src/utils/chatboxNlp.js";
import { classifyChatIntent } from "../services/intentClassifier.js";
import {
  advanceFriendlyJobDraft,
  analyzeSpecificCandidate,
  analyzeWorkerSkillGap,
  findAndMatchJobsForWorker,
  generateWorkerCareerGuidance,
  getCategoryLabel,
  getPreviousCandidateId,
  getVoiceHireSession,
  getWorkerApplicationSummary,
  getWorkerAttendanceAndPayments,
  parseCompanyDomainCommand,
  parseCompanyJobDrafts,
  parseCompanyJobEditCommand,
  parseCompanyProfileCommand,
  rememberPreviousCandidate,
  searchCompanyCandidates,
  updateVoiceHireSession
} from "../services/voicehireAssistant.js";
import { getLangDisplayName, MSG, normalizeLangId, pick } from "../services/voicehireI18n.js";

function parseGeminiJson(rawText) {
  const cleaned = String(rawText || "")
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  const parsed = JSON.parse(cleaned);
  const overallScore = Number(parsed?.overallScore);
  const relevance = Number(parsed?.relevance);
  const completeness = Number(parsed?.completeness);
  const structure = Number(parsed?.structure);
  if (![overallScore, relevance, completeness, structure].every(n => Number.isFinite(n))) {
    throw new Error("Gemini returned incomplete numeric scores");
  }
  const jobKnowledge = Number.isFinite(Number(parsed?.jobKnowledge)) ? Number(parsed.jobKnowledge) : completeness;
  const answerRelevance = Number.isFinite(Number(parsed?.answerRelevance)) ? Number(parsed.answerRelevance) : relevance;
  const communicationClarity = Number.isFinite(Number(parsed?.communicationClarity)) ? Number(parsed.communicationClarity) : structure;

  return {
    overallScore: Math.min(100, Math.max(0, Math.round(overallScore))),
    relevance: Math.min(100, Math.max(0, Math.round(relevance))),
    completeness: Math.min(100, Math.max(0, Math.round(completeness))),
    structure: Math.min(100, Math.max(0, Math.round(structure))),
    jobKnowledge: Math.min(100, Math.max(0, Math.round(jobKnowledge))),
    answerRelevance: Math.min(100, Math.max(0, Math.round(answerRelevance))),
    communicationClarity: Math.min(100, Math.max(0, Math.round(communicationClarity))),
    strengths: String(parsed?.strengths || "Clear practical response.").trim(),
    tips: String(parsed?.tips || "Include concrete examples and safety or verification steps.").trim(),
    areasForImprovement: Array.isArray(parsed?.areasForImprovement)
      ? parsed.areasForImprovement.map(String)
      : [String(parsed?.tips || "Add specific safety and verification steps.")],
    suggestedQuestions: Array.isArray(parsed?.suggestedQuestions)
      ? parsed.suggestedQuestions.map(String)
      : []
  };
}

function summarizeWorkerApplications(workerApps = [], liveJobs = []) {
  if (!workerApps.length) return "No submitted applications found yet.";
  const jobTitleById = new Map((liveJobs || []).map(j => [j.id, j.title]));
  return workerApps.slice(0, 5).map(a => {
    const title = jobTitleById.get(a.jobId) || a.jobId;
    const ivState = a.interviewDetails?.state ? `interview:${a.interviewDetails.state}` : "";
    const offerState = a.offerDetails?.state ? `offer:${a.offerDetails.state} (${a.offerDetails.stipend || ""})` : "";
    return `- ${title}: status=${a.status}${ivState ? `, ${ivState}` : ""}${offerState ? `, ${offerState}` : ""}`;
  }).join("\n");
}

function isAffirmative(lower) {
  return /^(yes|confirm|ok|okay|sure|yep|yeah|proceed|go ahead|save|apply|publish|update|haan|han|हां|जी|हो|होय|ठीक|करें|करा)\b/i.test(lower.trim())
    || /\b(yes,?\s*confirm|confirm\s*publish|yes\s*update|yes\s*add|yes\s*save|yes\s*proceed)\b/i.test(lower);
}

function isNegative(lower) {
  return /^(no|cancel|stop|skip|nope|nah|नहीं|नाही|रद्द)\b/i.test(lower.trim());
}

export default async function voiceHireRoutes(app) {
  app.post("/voicehire/chat", {
    config: { rateLimit: { max: 40, timeWindow: "1 minute" }, zod: { body: requestSchemas.voiceHireChatBody } }
  }, async (request, fastifyReply) => {
    const body = request.body || {};
    const context = body.context && typeof body.context === "object" ? body.context : {};
    const {
      message = "",
      role = context.role || "worker",
      mode = "help",
      language = context.language || body.lang || "en-IN",
      history = [],
      workerId = "",
      sessionId = context.conversationId || "default"
    } = body;

    const langId = normalizeLangId(context.language || language);
    const authUser = await getOptionalAuthUser(request);
    const lowerRole = String(role || "").toLowerCase();
    const isCompanyMode = lowerRole === "business" || lowerRole === "company"
      || context.portal === "BUSINESS_PORTAL"
      || context.workflow === "CANDIDATE_PROFILE"
      || authUser?.role === "BUSINESS";

    const portal = context.portal || (isCompanyMode ? "BUSINESS_PORTAL" : "TALENT_PORTAL");
    const workflow = context.workflow || (mode === "resume" ? "RESUME_BUILDER" : mode === "interview" ? "INTERVIEW_COACH" : "GENERAL");
    const candidateId = context.candidateId || "";
    const contextJobId = context.jobId || "";
    const actorRole = isCompanyMode ? "business" : "worker";
    const actorId = isCompanyMode ? (authUser?.companyId || "unauthenticated") : (workerId || "guest");

    const sessionCtx = { sessionId, actorRole, actorId, portal, workflow, candidateId };
    const { state: session } = getVoiceHireSession(sessionCtx);

    const lower = String(message || "").toLowerCase();
    const mlPrediction = classifyChatIntent(message);
    const slotExtraction = extractResumeSlots(message);
    const preExtractedSlots = Object.keys(slotExtraction.slots || {}).length > 0 ? slotExtraction.slots : null;

    // =========================================================================
    // BUSINESS PORTAL & CANDIDATE PROFILE AI ASSISTANT (AUTH-ENFORCED)
    // =========================================================================
    if (isCompanyMode) {
      if (authUser?.role !== "BUSINESS" || !authUser?.companyId) {
        return fastifyReply.code(200).send({
          success: true,
          reply: MSG.companyAuthRequired(langId),
          authRequired: true,
          action: { type: "NAVIGATE_ROLE", payload: "business" },
          cards: [],
          suggestedActions: [
            pick(langId, { en: "Open Company Sign In", hi: "कंपनी साइन इन खोलें", mr: "कंपनी साइन इन उघडा" }),
            pick(langId, { en: "Switch to Talent Portal", hi: "टैलेंट पोर्टल पर जाएं", mr: "टॅलेंट पोर्टलवर जा" })
          ],
          source: "rbac-auth-guard",
          language: langId
        });
      }

      const dashboard = typeof app.repository.getCompanyDashboardData === "function"
        ? await app.repository.getCompanyDashboardData(authUser.companyId)
        : null;
      const company = dashboard?.company || { id: authUser.companyId, name: authUser.companyName, domains: [] };
      const allowedDomains = company.domains || [];
      const companyJobs = dashboard?.jobs || [];

      // 1. Handle Pending Confirmation in Company Session (Domains, Profile, Job Edit, Status Update)
      if (session.pendingAction) {
        if (isNegative(lower)) {
          updateVoiceHireSession(sessionCtx, { pendingAction: null });
          return fastifyReply.code(200).send({
            success: true,
            reply: MSG.actionCancelled(langId),
            cards: [],
            suggestedActions: MSG.businessSuggestions(langId),
            source: "company-hiring-assistant",
            language: langId
          });
        }

        if (isAffirmative(lower)) {
          const act = session.pendingAction;
          updateVoiceHireSession(sessionCtx, { pendingAction: null });

          if (act.type === "UPDATE_DOMAINS") {
            try {
              const normalized = normalizeSelectedDomains(act.domains);
              const updatedCompany = await app.repository.updateCompanyDomains(authUser.companyId, normalized);
              if (act.primaryDomain && typeof app.repository.updateCompanyProfile === "function") {
                await app.repository.updateCompanyProfile(authUser.companyId, { primaryDomain: act.primaryDomain });
              }
              if (typeof app.repository.createAiAuditLog === "function") {
                await app.repository.createAiAuditLog({
                  actorRole: "BUSINESS",
                  actorId: authUser.companyId,
                  actionType: "UPDATE_DOMAINS",
                  targetType: "Company",
                  targetId: authUser.companyId,
                  summary: `Updated company domains to ${normalized.join(", ")}`
                });
              }
              return fastifyReply.code(200).send({
                success: true,
                reply: MSG.domainsUpdated(langId, normalized.map(getCategoryLabel)),
                action: { type: "REFRESH_DATA", payload: "company" },
                cards: [{ type: "company_updated", company: updatedCompany }],
                suggestedActions: MSG.businessSuggestions(langId),
                source: "company-hiring-assistant",
                language: langId
              });
            } catch (err) {
              return fastifyReply.code(200).send({
                success: true,
                reply: err.message,
                cards: [],
                suggestedActions: MSG.businessSuggestions(langId),
                source: "company-hiring-assistant",
                language: langId
              });
            }
          }

          if (act.type === "UPDATE_COMPANY_PROFILE") {
            const updatedCompany = await app.repository.updateCompanyProfile(authUser.companyId, act.patch);
            if (typeof app.repository.createAiAuditLog === "function") {
              await app.repository.createAiAuditLog({
                actorRole: "BUSINESS",
                actorId: authUser.companyId,
                actionType: "UPDATE_COMPANY_PROFILE",
                targetType: "Company",
                targetId: authUser.companyId,
                summary: `Updated company profile fields: ${Object.keys(act.patch).join(", ")}`
              });
            }
            return fastifyReply.code(200).send({
              success: true,
              reply: MSG.profileUpdated(langId, updatedCompany?.name || company.name),
              action: { type: "REFRESH_DATA", payload: "company" },
              cards: [{ type: "company_updated", company: updatedCompany }],
              suggestedActions: MSG.businessSuggestions(langId),
              source: "company-hiring-assistant",
              language: langId
            });
          }

          if (act.type === "UPDATE_JOB") {
            if (act.patch.categoryId) {
              await assertJobDomainAllowed(app, authUser, { categoryId: act.patch.categoryId });
            }
            const updatedJob = await app.repository.updateJob(act.jobId, act.patch);
            if (typeof app.repository.createAiAuditLog === "function") {
              await app.repository.createAiAuditLog({
                actorRole: "BUSINESS",
                actorId: authUser.companyId,
                actionType: "UPDATE_JOB",
                targetType: "Job",
                targetId: act.jobId,
                summary: `Updated job ${act.jobTitle}: ${Object.keys(act.patch).join(", ")}`
              });
            }
            return fastifyReply.code(200).send({
              success: true,
              reply: MSG.jobEdited(langId, updatedJob?.title || act.jobTitle),
              action: { type: "REFRESH_DATA", payload: "jobs" },
              cards: [{ type: "published_jobs", jobs: updatedJob ? [updatedJob] : [] }],
              suggestedActions: MSG.businessSuggestions(langId),
              source: "company-hiring-assistant",
              language: langId
            });
          }

          if (act.type === "UPDATE_APPLICATION_STATUS") {
            const updatedApp = await app.repository.updateApplicationStatus(act.applicationId, act.status, act.notes);
            if (typeof app.repository.createAiAuditLog === "function") {
              await app.repository.createAiAuditLog({
                actorRole: "BUSINESS",
                actorId: authUser.companyId,
                actionType: "UPDATE_APPLICATION_STATUS",
                targetType: "Application",
                targetId: act.applicationId,
                summary: `Updated application ${act.applicationId} status to ${act.status}`
              });
            }
            return fastifyReply.code(200).send({
              success: true,
              reply: pick(langId, {
                en: `Updated ${act.candidateName}'s application status to "${act.status}".`,
                hi: `${act.candidateName} के आवेदन की स्थिति "${act.status}" कर दी गई है।`,
                mr: `${act.candidateName} यांच्या अर्जाची स्थिती "${act.status}" केली आहे.`
              }),
              action: { type: "REFRESH_DATA", payload: "applications" },
              cards: [],
              suggestedActions: candidateId ? MSG.candidateSuggestions(langId) : MSG.businessSuggestions(langId),
              source: "company-hiring-assistant",
              language: langId
            });
          }
        }
      }

      // 2. CANDIDATE PROFILE MODE (Problem 3 — Strictly Active Candidate ID Scoped)
      if (candidateId) {
        const applicantsList = dashboard?.applicants || [];
        let activeCandidate = applicantsList.find(a => a.id === candidateId) || null;
        let isAuthorizedApplicant = Boolean(activeCandidate);

        if (!activeCandidate && typeof app.repository.getWorkers === "function") {
          const allWorkers = await app.repository.getWorkers();
          const matchedWorker = (allWorkers || []).find(w => w.id === candidateId) || null;
          if (matchedWorker) {
            // Only expose matched candidate if within company's enabled domain (omit private contact for non-applicants)
            const domainAllowed = allowedDomains.length === 0 || allowedDomains.includes(matchedWorker.categoryId);
            if (domainAllowed) {
              const { contact: _redacted, ...safeWorker } = matchedWorker;
              activeCandidate = safeWorker;
            }
          }
        }

        if (!activeCandidate) {
          return fastifyReply.code(200).send({
            success: true,
            reply: pick(langId, {
              en: "You do not have permission to view this candidate or the candidate profile is unavailable.",
              hi: "आपके पास इस उम्मीदवार की प्रोफ़ाइल देखने की अनुमति नहीं है या प्रोफ़ाइल उपलब्ध नहीं है।",
              mr: "तुम्हाला या उमेदवाराची माहिती पाहण्याची परवानगी नाही किंवा प्रोफाईल उपलब्ध नाही."
            }),
            cards: [],
            suggestedActions: MSG.businessSuggestions(langId),
            source: "rbac-candidate-guard",
            language: langId
          });
        }

        rememberPreviousCandidate(authUser.companyId, activeCandidate.id);
        const prevCandId = getPreviousCandidateId(authUser.companyId, activeCandidate.id);
        const previousCandidate = prevCandId
          ? (applicantsList.find(a => a.id === prevCandId) || null)
          : null;

        // Check if company wants to shortlist or schedule interview for THIS candidate
        if (/\b(shortlist|interview|schedule|शॉर्टलिस्ट|इंटरव्यू|मुलाखत)\b/i.test(lower)
          && !/\b(questions?|prepare|ask|प्रश्न)\b/i.test(lower)) {
          const candApps = (dashboard?.applications || []).filter(a => a.candidateId === activeCandidate.id);
          if (candApps.length === 0 || !isAuthorizedApplicant) {
            return fastifyReply.code(200).send({
              success: true,
              reply: pick(langId, {
                en: `${activeCandidate.name} has not applied to a job owned by ${company.name} yet, so application status changes are not available.`,
                hi: `${activeCandidate.name} ने अभी तक ${company.name} की किसी नौकरी के लिए आवेदन नहीं किया है।`,
                mr: `${activeCandidate.name} यांनी अद्याप ${company.name} च्या कोणत्याही नोकरीसाठी अर्ज केलेला नाही.`
              }),
              cards: [],
              suggestedActions: MSG.candidateSuggestions(langId),
              source: "candidate-profile-assistant",
              language: langId
            });
          }
          const nextStatus = /\binterview|schedule|इंटरव्यू|मुलाखत\b/i.test(lower) ? "interview" : "shortlisted";
          const targetApp = candApps[0];
          updateVoiceHireSession(sessionCtx, {
            pendingAction: {
              type: "UPDATE_APPLICATION_STATUS",
              applicationId: targetApp.id,
              candidateName: activeCandidate.name,
              status: nextStatus,
              notes: `Updated via VoiceHire Candidate Assistant`
            }
          });
          return fastifyReply.code(200).send({
            success: true,
            reply: pick(langId, {
              en: `Confirm updating ${activeCandidate.name}'s application for "${targetApp.jobTitle}" to "${nextStatus}"?`,
              hi: `क्या मैं "${targetApp.jobTitle}" के लिए ${activeCandidate.name} के आवेदन को "${nextStatus}" कर दूँ?`,
              mr: `"${targetApp.jobTitle}" साठी ${activeCandidate.name} यांचा अर्ज "${nextStatus}" स्थितीत बदलू का?`
            }),
            cards: [{
              type: "company_action_confirm",
              actionType: "UPDATE_APPLICATION_STATUS",
              title: pick(langId, { en: "Confirm Status Update", hi: "स्थिति अपडेट की पुष्टि", mr: "स्थिती बदलाची खात्री" }),
              summary: `${activeCandidate.name} -> ${nextStatus} (${targetApp.jobTitle})`,
              payload: { applicationId: targetApp.id, statusUpdate: { status: nextStatus } }
            }],
            suggestedActions: [pick(langId, { en: "Yes, confirm", hi: "हाँ, पुष्टि करें", mr: "होय, खात्री करा" }), MSG.actionCancelled(langId)],
            source: "candidate-profile-assistant",
            language: langId
          });
        }

        const selectedJob = contextJobId ? companyJobs.find(j => j.id === contextJobId) : companyJobs[0];
        const analysis = analyzeSpecificCandidate({
          candidate: activeCandidate,
          previousCandidate,
          companyJobs,
          selectedJob,
          applications: dashboard?.applications || [],
          query: message,
          langId
        });

        return fastifyReply.code(200).send({
          success: true,
          reply: analysis.reply,
          cards: analysis.card ? [analysis.card] : [],
          suggestedActions: MSG.candidateSuggestions(langId),
          source: "candidate-profile-assistant",
          language: langId
        });
      }

      // 3. Domain Management Commands (Problem 2.A)
      const domainCmd = parseCompanyDomainCommand(message, allowedDomains, company.primaryDomain);
      if (domainCmd) {
        if (domainCmd.intent === "SHOW") {
          return fastifyReply.code(200).send({
            success: true,
            reply: MSG.domainsCurrent(langId, allowedDomains.map(getCategoryLabel), company.primaryDomain ? getCategoryLabel(company.primaryDomain) : null),
            cards: [],
            suggestedActions: MSG.businessSuggestions(langId),
            source: "company-domain-assistant",
            language: langId
          });
        }
        if (domainCmd.intent === "CLARIFY") {
          return fastifyReply.code(200).send({
            success: true,
            reply: pick(langId, {
              en: `Available workforce domains: ${domainCmd.availableDomains.map(d => d.name).join(", ")}. Which domains would you like to add or set?`,
              hi: `उपलब्ध डोमेन: ${domainCmd.availableDomains.map(d => d.name).join(", ")}। आप कौन से डोमेन जोड़ना या बदलना चाहते हैं?`,
              mr: `उपलब्ध डोमेन: ${domainCmd.availableDomains.map(d => d.name).join(", ")}. तुम्हाला कोणते डोमेन जोडायचे किंवा बदलायचे आहेत?`
            }),
            cards: [],
            suggestedActions: MSG.businessSuggestions(langId),
            source: "company-domain-assistant",
            language: langId
          });
        }
        if (domainCmd.nextDomains.length === 0) {
          return fastifyReply.code(200).send({
            success: true,
            reply: pick(langId, {
              en: "A company must keep at least one active workforce domain.",
              hi: "कंपनी प्रोफ़ाइल में कम से कम एक सक्रिय डोमेन होना आवश्यक है।",
              mr: "कंपनी प्रोफाईलमध्ये किमान एक सक्रिय डोमेन ठेवणे आवश्यक आहे."
            }),
            cards: [],
            suggestedActions: MSG.businessSuggestions(langId),
            source: "company-domain-assistant",
            language: langId
          });
        }
        updateVoiceHireSession(sessionCtx, {
          pendingAction: {
            type: "UPDATE_DOMAINS",
            domains: domainCmd.nextDomains,
            primaryDomain: domainCmd.primaryDomain
          }
        });
        return fastifyReply.code(200).send({
          success: true,
          reply: MSG.domainsConfirm(
            langId,
            domainCmd.currentDomains.map(getCategoryLabel),
            domainCmd.nextDomains.map(getCategoryLabel),
            domainCmd.primaryDomain ? getCategoryLabel(domainCmd.primaryDomain) : null
          ),
          cards: [{
            type: "company_action_confirm",
            actionType: "UPDATE_DOMAINS",
            title: pick(langId, { en: "Confirm Company Domains Update", hi: "कंपनी डोमेन बदलाव की पुष्टि", mr: "कंपनी डोमेन बदलाची खात्री" }),
            summary: `${domainCmd.currentDomains.map(getCategoryLabel).join(", ")} -> ${domainCmd.nextDomains.map(getCategoryLabel).join(", ")}`,
            payload: { domains: domainCmd.nextDomains, primaryDomain: domainCmd.primaryDomain }
          }],
          suggestedActions: [pick(langId, { en: "Yes, confirm", hi: "हाँ, पुष्टि करें", mr: "होय, खात्री करा" }), pick(langId, { en: "Cancel", hi: "रद्द करें", mr: "रद्द करा" })],
          source: "company-domain-assistant",
          language: langId
        });
      }

      // 4. Company Profile & Settings Commands (Problem 2.B & 2.E)
      const profileCmd = parseCompanyProfileCommand(message, company);
      if (profileCmd) {
        if (profileCmd.intent === "LOGO_UPLOAD_NOTICE") {
          return fastifyReply.code(200).send({
            success: true,
            reply: pick(langId, {
              en: "To update your company logo image, please upload the image file via the Company Registration / Verification modal.",
              hi: "कंपनी लोगो बदलने के लिए कृपया कंपनी पंजीकरण/सत्यापन अपलोड विकल्प का उपयोग करें।",
              mr: "कंपनीचा लोगो बदलण्यासाठी कृपया कंपनी पडताळणी अपलोड इंटरफेस वापरा."
            }),
            cards: [],
            suggestedActions: MSG.businessSuggestions(langId),
            source: "company-profile-assistant",
            language: langId
          });
        }
        if (profileCmd.intent === "CLARIFY") {
          return fastifyReply.code(200).send({
            success: true,
            reply: pick(langId, {
              en: "Specify the field and value you want to change, e.g. \"Update company location to Pune\" or \"Update company description to Verified logistics employer\".",
              hi: "कृपया बताएं कौन सा विवरण बदलना है, जैसे: \"Update company location to Pune\"।",
              mr: "कृपया कोणता तपशील बदलायचा ते स्पष्ट सांगा, उदा. \"Update company location to Pune\"."
            }),
            cards: [],
            suggestedActions: MSG.businessSuggestions(langId),
            source: "company-profile-assistant",
            language: langId
          });
        }
        const changesStr = profileCmd.changes.map(c => `${c.label}: "${c.currentValue}" -> "${c.proposedValue}"`).join("; ");
        updateVoiceHireSession(sessionCtx, {
          pendingAction: { type: "UPDATE_COMPANY_PROFILE", patch: profileCmd.patch }
        });
        return fastifyReply.code(200).send({
          success: true,
          reply: MSG.profileConfirm(langId, changesStr),
          cards: [{
            type: "company_action_confirm",
            actionType: "UPDATE_COMPANY_PROFILE",
            title: pick(langId, { en: "Confirm Profile Update", hi: "प्रोफ़ाइल अपडेट पुष्टि", mr: "प्रोफाईल अपडेट खात्री" }),
            summary: changesStr,
            payload: { profilePatch: profileCmd.patch }
          }],
          suggestedActions: [pick(langId, { en: "Yes, confirm", hi: "हाँ, पुष्टि करें", mr: "होय, खात्री करा" }), pick(langId, { en: "Cancel", hi: "रद्द करें", mr: "रद्द करा" })],
          source: "company-profile-assistant",
          language: langId
        });
      }

      // 5. Job Editing / Vacancy / Pause / Close / Listing Commands (Problem 2.C)
      const jobEditCmd = parseCompanyJobEditCommand(message, companyJobs, contextJobId);
      if (jobEditCmd) {
        if (jobEditCmd.intent === "LIST") {
          const listStr = companyJobs.length > 0
            ? companyJobs.map(j => `${j.title} (${j.status}, ${j.requiredCount} openings, ${j.stipend})`).join("; ")
            : pick(langId, { en: "No jobs posted yet.", hi: "अभी कोई नौकरी पोस्ट नहीं है।", mr: "अद्याप कोणतीही नोकरी पोस्ट केलेली नाही." });
          return fastifyReply.code(200).send({
            success: true,
            reply: pick(langId, {
              en: `${company.name} jobs (${companyJobs.length}): ${listStr}`,
              hi: `${company.name} की नौकरियां (${companyJobs.length}): ${listStr}`,
              mr: `${company.name} च्या नोकऱ्या (${companyJobs.length}): ${listStr}`
            }),
            cards: [{ type: "published_jobs", jobs: companyJobs.slice(0, 6) }],
            suggestedActions: MSG.businessSuggestions(langId),
            source: "company-job-assistant",
            language: langId
          });
        }
        if (jobEditCmd.intent === "NO_JOBS") {
          return fastifyReply.code(200).send({
            success: true,
            reply: pick(langId, {
              en: "Your company has no existing jobs to edit yet. Say \"I need 10 cleaners in Pune\" to create one!",
              hi: "संपादित करने के लिए आपकी कंपनी की कोई नौकरी अभी मौजूद नहीं है। नई नौकरी बनाने के लिए कहें: \"I need 10 cleaners in Pune\"।",
              mr: "संपादित करण्यासाठी तुमच्या कंपनीची सध्या कोणतीही नोकरी नाही. नवीन नोकरी तयार करण्यासाठी मला सांगा!"
            }),
            cards: [],
            suggestedActions: MSG.businessSuggestions(langId),
            source: "company-job-assistant",
            language: langId
          });
        }
        if (jobEditCmd.intent === "AMBIGUOUS") {
          return fastifyReply.code(200).send({
            success: true,
            reply: pick(langId, {
              en: `Which job would you like to update? Available: ${jobEditCmd.candidates.map(j => j.title).join(", ")}.`,
              hi: `आप किस नौकरी में बदलाव करना चाहते हैं? उपलब्ध: ${jobEditCmd.candidates.map(j => j.title).join(", ")}।`,
              mr: `तुम्हाला कोणत्या नोकरीमध्ये बदल करायचा आहे? उपलब्ध: ${jobEditCmd.candidates.map(j => j.title).join(", ")}.`
            }),
            cards: [],
            suggestedActions: MSG.businessSuggestions(langId),
            source: "company-job-assistant",
            language: langId
          });
        }
        if (jobEditCmd.intent === "UPDATE") {
          const changeText = jobEditCmd.changes.map(c => `${c.field}: ${c.currentValue} -> ${c.proposedValue}`).join(", ");
          updateVoiceHireSession(sessionCtx, {
            pendingAction: {
              type: "UPDATE_JOB",
              jobId: jobEditCmd.job.id,
              jobTitle: jobEditCmd.job.title,
              patch: jobEditCmd.patch
            }
          });
          return fastifyReply.code(200).send({
            success: true,
            reply: MSG.jobEditConfirm(langId, jobEditCmd.job.title, changeText),
            cards: [{
              type: "company_action_confirm",
              actionType: "UPDATE_JOB",
              title: pick(langId, { en: "Confirm Job Update", hi: "नौकरी अपडेट पुष्टि", mr: "नोकरी अपडेट खात्री" }),
              summary: `${jobEditCmd.job.title}: ${changeText}`,
              payload: { jobId: jobEditCmd.job.id, jobPatch: jobEditCmd.patch }
            }],
            suggestedActions: [pick(langId, { en: "Yes, confirm", hi: "हाँ, पुष्टि करें", mr: "होय, खात्री करा" }), pick(langId, { en: "Cancel", hi: "रद्द करें", mr: "रद्द करा" })],
            source: "company-job-assistant",
            language: langId
          });
        }
      }

      // 6. Publish Pending Job Drafts
      const wantsConfirmPublish = /\b(confirm|publish|yes publish|go ahead|post them|save jobs?|प्रकाशित|प्रसिद्ध)\b/i.test(lower)
        && Array.isArray(session.jobDrafts) && session.jobDrafts.length > 0;

      if (wantsConfirmPublish) {
        const missingFieldsDraft = session.jobDrafts.find(d => !d.stipend || !d.location || !d.shift);
        if (missingFieldsDraft) {
          return fastifyReply.code(200).send({
            success: true,
            reply: MSG.askMissingJobDetails(
              langId,
              missingFieldsDraft.title,
              [!missingFieldsDraft.location && "location", !missingFieldsDraft.stipend && "wage", !missingFieldsDraft.shift && "shift"].filter(Boolean)
            ),
            cards: [{ type: "company_job_drafts", drafts: session.jobDrafts, readyToPublish: false }],
            suggestedActions: ["₹700 per day, morning shift", "Cancel"],
            source: "company-hiring-assistant",
            language: langId
          });
        }

        const publishedJobs = [];
        const rejectedDrafts = [];
        for (const draft of session.jobDrafts) {
          try {
            const targetCompany = await assertJobDomainAllowed(app, authUser, { categoryId: draft.categoryId });
            const created = await app.repository.addJob({
              title: draft.title,
              categoryId: draft.categoryId,
              company: targetCompany?.name || authUser.companyName,
              companyId: authUser.companyId,
              wageType: draft.wageType || "Daily Wage",
              stipend: draft.stipend,
              requiredCount: draft.requiredCount || 1,
              hiredCount: 0,
              location: draft.location,
              experienceRequired: draft.experienceRequired || "0-1 yrs",
              skillsRequired: draft.skillsRequired || [],
              shift: draft.shift,
              status: "Active Hiring",
              description: `Created via VoiceHire Company Assistant (${draft.requiredCount} openings).`
            });
            publishedJobs.push(created);
          } catch (err) {
            rejectedDrafts.push({ title: draft.title, reason: err.message });
          }
        }

        if (publishedJobs.length > 0 && typeof app.repository.createAiAuditLog === "function") {
          await app.repository.createAiAuditLog({
            actorRole: "BUSINESS",
            actorId: authUser.companyId,
            actionType: "PUBLISH_JOB_DRAFTS",
            targetType: "Job",
            targetId: publishedJobs[0].id,
            summary: `Published ${publishedJobs.length} job requisition(s) via VoiceHire Company Chat.`,
            payload: { jobIds: publishedJobs.map(j => j.id) }
          });
        }

        updateVoiceHireSession(sessionCtx, { jobDrafts: [], friendlyDraft: null });
        const summaryReply = publishedJobs.length > 0
          ? MSG.jobsPublished(langId, publishedJobs.length, authUser.companyName, publishedJobs.map(j => `${j.title} (${j.requiredCount})`).join(", "))
          : rejectedDrafts.map(r => r.reason).join("; ");

        return fastifyReply.code(200).send({
          success: true,
          reply: summaryReply,
          action: publishedJobs.length > 0 ? { type: "REFRESH_DATA", payload: "jobs" } : null,
          cards: publishedJobs.length > 0 ? [{ type: "published_jobs", jobs: publishedJobs }] : [],
          suggestedActions: MSG.businessSuggestions(langId),
          source: "company-hiring-assistant",
          language: langId
        });
      }

      // 7. Friendly 1-question-at-a-time Job Draft Flow ("I need more workers" -> role -> count -> location & shift)
      const friendlyStep = advanceFriendlyJobDraft(message, session, allowedDomains);
      if (friendlyStep) {
        if (friendlyStep.step === "ask_role") {
          updateVoiceHireSession(sessionCtx, { friendlyDraft: friendlyStep.friendlyDraft });
          return fastifyReply.code(200).send({
            success: true,
            reply: MSG.askWorkerRoleFriendly(langId),
            cards: [],
            suggestedActions: ["Cleaners", "Electricians", "Drivers", "Security guards"],
            source: "company-hiring-assistant",
            language: langId
          });
        }
        if (friendlyStep.step === "ask_count") {
          updateVoiceHireSession(sessionCtx, { friendlyDraft: friendlyStep.friendlyDraft });
          return fastifyReply.code(200).send({
            success: true,
            reply: MSG.askWorkerCountFriendly(langId, friendlyStep.friendlyDraft.role),
            cards: [],
            suggestedActions: ["5", "10", "20"],
            source: "company-hiring-assistant",
            language: langId
          });
        }
        if (friendlyStep.step === "ask_details") {
          updateVoiceHireSession(sessionCtx, { friendlyDraft: friendlyStep.friendlyDraft });
          const fd = friendlyStep.friendlyDraft;
          return fastifyReply.code(200).send({
            success: true,
            reply: MSG.askMissingJobDetails(
              langId,
              `${fd.requiredCount} ${fd.role}`,
              [!fd.location && "location", !fd.stipend && "daily wage", !fd.shift && "shift"].filter(Boolean)
            ),
            cards: [],
            suggestedActions: ["Pune, ₹700 per day, morning shift", "Mumbai, ₹750 per day, day shift"],
            source: "company-hiring-assistant",
            language: langId
          });
        }
        if (friendlyStep.step === "draft_ready") {
          updateVoiceHireSession(sessionCtx, { friendlyDraft: null, jobDrafts: friendlyStep.drafts });
          const d = friendlyStep.drafts[0];
          return fastifyReply.code(200).send({
            success: true,
            reply: MSG.jobDraftReady(langId, `${d.requiredCount} ${d.title}, ${d.location}, ${d.stipend || ""}, ${d.shift || ""}`),
            cards: [{ type: "company_job_drafts", drafts: friendlyStep.drafts, readyToPublish: true }],
            suggestedActions: ["Confirm publish", "Cancel"],
            source: "company-hiring-assistant",
            language: langId
          });
        }
      }

      // 8. Candidate Search & Unfilled Vacancies (Scoped Strictly to Authenticated Company)
      const isCandidateQuery = /\b(candidate|candidates|applicant|shortlist|compare|vacancy|vacancies|unfilled|progress|hiring status|interview|उम्मीदवार|अर्जदार|आवेदक)\b/i.test(lower);
      const draftedJobs = !isCandidateQuery ? parseCompanyJobDrafts(message, allowedDomains, session.jobDrafts) : [];

      if (draftedJobs.length > 0) {
        updateVoiceHireSession(sessionCtx, { jobDrafts: draftedJobs });
        const needsWageOrShift = draftedJobs.some(d => !d.stipend || !d.shift || !d.location);
        const disallowed = draftedJobs.filter(d => d.domainAllowed === false);

        let draftReply = "";
        if (disallowed.length > 0) {
          draftReply = pick(langId, {
            en: `Domain "${disallowed[0].categoryId}" is not enabled for ${authUser.companyName}. Add it to company domains first.`,
            hi: `"${disallowed[0].categoryId}" डोमेन आपकी कंपनी में सक्षम नहीं है। पहले इसे कंपनी डोमेन में जोड़ें।`,
            mr: `"${disallowed[0].categoryId}" डोमेन तुमच्या कंपनीसाठी सक्रिय नाही. कृपया आधी डोमेन जोडा.`
          });
        } else if (needsWageOrShift) {
          const missing = [
            draftedJobs.some(d => !d.location) && "location",
            draftedJobs.some(d => !d.stipend) && "daily/monthly wage",
            draftedJobs.some(d => !d.shift) && "shift timing"
          ].filter(Boolean);
          const summaryList = draftedJobs.map(d => `${d.requiredCount} ${d.title}${d.location ? ` in ${d.location}` : ""}`).join(", ");
          draftReply = MSG.askMissingJobDetails(langId, summaryList, missing);
        } else {
          draftReply = MSG.jobDraftReady(langId, draftedJobs.map(d => `${d.requiredCount} ${d.title} at ${d.stipend}, ${d.shift} in ${d.location}`).join("; "));
        }

        return fastifyReply.code(200).send({
          success: true,
          reply: draftReply,
          cards: [{ type: "company_job_drafts", drafts: draftedJobs, readyToPublish: !needsWageOrShift && disallowed.length === 0 }],
          suggestedActions: needsWageOrShift ? ["₹700 per day, morning shift"] : ["Confirm publish", "Cancel"],
          source: "company-hiring-assistant",
          language: langId
        });
      }

      if (isCandidateQuery || /\b(find|search|who applied|talent|खोजें|शोध)\b/i.test(lower)) {
        const overview = searchCompanyCandidates(dashboard, message);
        const replyText = overview.candidates.length > 0
          ? pick(langId, {
            en: `Found ${overview.candidates.length} applicant(s) in ${authUser.companyName}'s pipeline and ${overview.unfilledJobs.length} unfilled requisition(s).`,
            hi: `${authUser.companyName} में ${overview.candidates.length} आवेदक और ${overview.unfilledJobs.length} रिक्त नौकरी मिली।`,
            mr: `${authUser.companyName} मध्ये ${overview.candidates.length} अर्जदार आणि ${overview.unfilledJobs.length} रिक्त पदे आढळली.`
          })
          : pick(langId, {
            en: `${authUser.companyName} has ${overview.totalApplicantsInCompany} applicant(s) and ${overview.unfilledJobs.length} unfilled requisition(s).`,
            hi: `${authUser.companyName} में ${overview.totalApplicantsInCompany} आवेदक और ${overview.unfilledJobs.length} रिक्त पद हैं।`,
            mr: `${authUser.companyName} मध्ये ${overview.totalApplicantsInCompany} अर्जदार आणि ${overview.unfilledJobs.length} रिक्त पदे आहेत.`
          });

        return fastifyReply.code(200).send({
          success: true,
          reply: replyText,
          cards: [{ type: "candidate_results", candidates: overview.candidates, unfilledJobs: overview.unfilledJobs, stats: overview.stats }],
          suggestedActions: MSG.businessSuggestions(langId),
          source: "company-hiring-assistant",
          language: langId
        });
      }

      if (lower.includes("post a job") || lower.includes("new gig") || lower.includes("requisition")) {
        return fastifyReply.code(200).send({
          success: true,
          reply: pick(langId, {
            en: `Opened Job Requisition modal for ${authUser.companyName}—or just tell me in chat, like "I need 10 cleaners in Pune"!`,
            hi: `${authUser.companyName} के लिए नई नौकरी फ़ॉर्म खोल दिया गया है—या आप यहीं बोल/लिख सकते हैं!`,
            mr: `${authUser.companyName} साठी नवीन नोकरी नोंदणी उघडली आहे—किंवा येथेच चॅटमध्ये सांगा!`
          }),
          action: { type: "OPEN_MODAL", payload: "post_job" },
          cards: [],
          suggestedActions: MSG.businessSuggestions(langId),
          source: "company-hiring-assistant",
          language: langId
        });
      }

      return fastifyReply.code(200).send({
        success: true,
        reply: MSG.businessGreeting(langId, authUser.companyName, dashboard?.stats?.totalJobs || 0, dashboard?.stats?.uniqueApplicants || 0),
        cards: [],
        suggestedActions: MSG.businessSuggestions(langId),
        source: "company-hiring-assistant",
        language: langId
      });
    }

    // =========================================================================
    // WORKER / TALENT PORTAL AI ASSISTANT (STRICTLY ISOLATED CONTEXT)
    // =========================================================================
    const [liveJobs, liveWorkers, liveAttendance, liveApplications, liveContracts] = await Promise.all([
      app.repository.getJobs(),
      app.repository.getWorkers(),
      app.repository.getAttendance(),
      typeof app.repository.getApplications === "function" ? app.repository.getApplications() : [],
      typeof app.repository.getContracts === "function" ? app.repository.getContracts() : []
    ]);

    const activeWorker = workerId
      ? (liveWorkers || []).find(w => w.id === workerId) || null
      : null;

    const workerApps = activeWorker
      ? (liveApplications || []).filter(a => a.candidateId === activeWorker.id)
      : [];

    // 0. Pending confirmation in Worker Session
    if (session.pendingConfirmation) {
      if (isAffirmative(lower)) {
        const pending = session.pendingConfirmation;
        updateVoiceHireSession(sessionCtx, { pendingConfirmation: null });

        if (pending.type === "APPLY_JOB" && activeWorker && pending.jobId) {
          const already = (liveApplications || []).some(a => a.jobId === pending.jobId && a.candidateId === activeWorker.id);
          if (already) {
            return fastifyReply.code(200).send({
              success: true,
              reply: MSG.applyDuplicate(langId, { title: pending.jobTitle, company: pending.company }),
              cards: [],
              suggestedActions: MSG.workerSuggestions(langId),
              source: "assistant-db-rag",
              language: langId
            });
          }
          const created = await app.repository.createApplication({
            jobId: pending.jobId,
            candidateId: activeWorker.id,
            notes: "Applied via VoiceHire AI Assistant"
          });
          if (typeof app.repository.createAiAuditLog === "function") {
            await app.repository.createAiAuditLog({
              actorRole: "WORKER",
              actorId: activeWorker.id,
              actionType: "APPLY_JOB",
              targetType: "Application",
              targetId: created.id,
              summary: `Worker ${activeWorker.name} applied to ${pending.jobTitle} via VoiceHire Chat.`
            });
          }
          return fastifyReply.code(200).send({
            success: true,
            reply: MSG.applySuccess(langId, pending.jobTitle, pending.company),
            action: { type: "REFRESH_DATA", payload: "applications" },
            cards: [{ type: "application_confirmed", application: created, jobTitle: pending.jobTitle, company: pending.company }],
            suggestedActions: MSG.workerSuggestions(langId),
            source: "assistant-db-rag",
            language: langId
          });
        }
      } else if (isNegative(lower)) {
        updateVoiceHireSession(sessionCtx, { pendingConfirmation: null });
        return fastifyReply.code(200).send({
          success: true,
          reply: MSG.actionCancelled(langId),
          cards: [],
          suggestedActions: MSG.workerSuggestions(langId),
          source: "assistant-db-rag",
          language: langId
        });
      }
    }

    // 1. Support Tickets
    const isTicketStatusQuery = /\b(ticket status|my tickets|support tickets|open tickets)\b|टिकट.*स्थिति|तिकीट.*स्थिती/i.test(lower);
    const isReportIssueQuery = /\b(report|complaint|workplace problem|support ticket|raise ticket|issue with|not paid|harass|unsafe)\b|समस्या.*दर्ज|तक्रार/i.test(lower);
    if (isTicketStatusQuery || isReportIssueQuery) {
      const existingTickets = typeof app.repository.getSupportTickets === "function"
        ? await app.repository.getSupportTickets(activeWorker ? { workerId: activeWorker.id } : {})
        : [];

      if (isTicketStatusQuery) {
        return fastifyReply.code(200).send({
          success: true,
          reply: MSG.ticketStatus(langId, existingTickets),
          cards: [{ type: "support_tickets", tickets: existingTickets.slice(0, 5), showCreateForm: true }],
          suggestedActions: MSG.workerSuggestions(langId),
          source: "assistant-db-rag",
          language: langId
        });
      }

      return fastifyReply.code(200).send({
        success: true,
        reply: MSG.ticketDraftPrompt(langId),
        cards: [{
          type: "support_ticket_draft",
          draft: {
            category: /pay|wage|salary|payment/i.test(lower) ? "Payment Dispute" : "Workplace Safety & Support",
            subject: "Workplace / Platform Support Request",
            description: message
          },
          existingTickets: existingTickets.slice(0, 3)
        }],
        suggestedActions: MSG.workerSuggestions(langId),
        source: "assistant-db-rag",
        language: langId
      });
    }

    // 2. Career Guidance & Skill Gap
    const isWhyNotSelected = /\b(why am i not|not getting selected|rejected|improve my chances|more interviews)\b|चयन.*क्यों|निवड.*का/i.test(lower);
    const isSkillGapQuery = /\b(skill gap|missing skills|what skills|skills should i learn|what training|certifications?|beginner opportunities)\b|कौन से कौशल|कौशल्य/i.test(lower);
    if (isWhyNotSelected || isSkillGapQuery) {
      if (isWhyNotSelected) {
        const guidance = generateWorkerCareerGuidance(activeWorker, liveJobs, liveApplications, message);
        return fastifyReply.code(200).send({
          success: true,
          reply: MSG.careerGuidanceSummary(langId, activeWorker?.name, guidance.observations.slice(0, 3)),
          cards: [{ type: "career_guidance", guidance }],
          suggestedActions: MSG.workerSuggestions(langId),
          source: "assistant-db-rag",
          language: langId
        });
      }
      const skillGap = analyzeWorkerSkillGap(activeWorker, liveJobs, message);
      return fastifyReply.code(200).send({
        success: true,
        reply: MSG.skillGapSummary(langId, skillGap),
        cards: [{ type: "skill_gap", skillGap }],
        suggestedActions: MSG.workerSuggestions(langId),
        source: "assistant-db-rag",
        language: langId
      });
    }

    // 3. Apply intent directly from chat
    const applyMatch = lower.match(/\bapply\b.*?(?:to\s+)?(?:job\s*)?#?(\d+|[a-z0-9_-]{4,})?/i);
    if (/\bapply\b/i.test(lower) && !/\bhow do i apply\b/i.test(lower) && (session.lastJobIds?.length > 0 || applyMatch)) {
      if (!activeWorker) {
        return fastifyReply.code(200).send({
          success: true,
          reply: MSG.workerSelectRequired(langId),
          action: { type: "NAVIGATE_ROLE", payload: "worker" },
          cards: [],
          suggestedActions: MSG.workerSuggestions(langId),
          source: "assistant-db-rag",
          language: langId
        });
      }
      const indexRef = lower.match(/\b(1|2|3|first|second|third)\b/i);
      const mapIdx = { "1": 0, first: 0, "2": 1, second: 1, "3": 2, third: 2 };
      const chosenJobId = indexRef ? session.lastJobIds[mapIdx[indexRef[1].toLowerCase()]] : session.lastJobIds[0];
      const chosenJob = (liveJobs || []).find(j => j.id === chosenJobId) || null;
      if (chosenJob) {
        if (workerApps.some(a => a.jobId === chosenJob.id)) {
          return fastifyReply.code(200).send({
            success: true,
            reply: MSG.applyDuplicate(langId, chosenJob),
            cards: [],
            suggestedActions: MSG.workerSuggestions(langId),
            source: "assistant-db-rag",
            language: langId
          });
        }
        updateVoiceHireSession(sessionCtx, {
          pendingConfirmation: { type: "APPLY_JOB", jobId: chosenJob.id, jobTitle: chosenJob.title, company: chosenJob.company }
        });
        return fastifyReply.code(200).send({
          success: true,
          reply: MSG.applyConfirmPrompt(langId, chosenJob),
          cards: [{ type: "confirm_apply", job: chosenJob, workerId: activeWorker.id }],
          suggestedActions: [pick(langId, { en: "Yes, confirm apply", hi: "हाँ, आवेदन करें", mr: "होय, अर्ज करा" }), pick(langId, { en: "Cancel", hi: "रद्द करें", mr: "रद्द करा" })],
          source: "assistant-db-rag",
          language: langId
        });
      }
    }

    // 4. Intents
    const isJobRefinementTurn = Boolean(
      session.lastSearchFilter && /\b(only|above|under|beginner|fresher|shift|pune|mumbai|bengaluru)\b/i.test(lower)
    );
    const confidentIntent = mlPrediction.confidence >= 0.42 ? mlPrediction.intent : null;
    const isAttendanceWage = !isJobRefinementTurn
      && (/\b(attendance|worked|days|payment|pay status|wage|salary status|payout|escrow|contract)\b|पगार|हाजिरी|मजदूरी|हजेरी|कितने दिन|किती दिवस/i.test(lower)
      || confidentIntent === "ATTENDANCE_WAGE");
    const isCheckStatus = (/\b(status|application|offer|shortlist|contacted|pending)\b|आवेदन|ऑफर|अर्जाची|स्थिती/i.test(lower) || confidentIntent === "CHECK_STATUS")
      && !/\b(interview practice|mock interview)\b/i.test(lower);
    const isInterviewPractice = /\b(interview practice|mock interview|practice interview|prepare for interview)\b|इंटरव्यू.*अभ्यास|मुलाखत.*सराव/i.test(lower)
      || confidentIntent === "INTERVIEW_PRACTICE";
    const isBuildResume = /\b(resume|biodata|cv)\b|बायोडाटा|रेज़्युमे/i.test(lower) || confidentIntent === "BUILD_RESUME";
    const isRegister = /\b(register|join gigmatch|create worker profile|new worker)\b|पंजीकरण|नोंदणी/i.test(lower) || confidentIntent === "REGISTER_WORKER";
    const isHowToApplyOrProfile = /\b(how do i|how can i|how to)\b/i.test(lower);

    if (isAttendanceWage && !/\babove|salary above|wage above|per day\b/i.test(lower)) {
      if (activeWorker) {
        const summary = getWorkerAttendanceAndPayments(activeWorker, liveAttendance, liveContracts, message);
        return fastifyReply.code(200).send({
          success: true,
          reply: MSG.attendanceSummary(langId, activeWorker.name, summary),
          cards: [{ type: "attendance_payment", summary }],
          suggestedActions: MSG.workerSuggestions(langId),
          source: "assistant-db-rag",
          language: langId
        });
      }
      return fastifyReply.code(200).send({
        success: true,
        reply: MSG.workerSelectRequired(langId),
        action: { type: "NAVIGATE_ROLE", payload: "worker" },
        cards: [],
        suggestedActions: MSG.workerSuggestions(langId),
        source: "assistant-db-rag",
        language: langId
      });
    }

    if (isCheckStatus) {
      if (activeWorker) {
        const appSummary = getWorkerApplicationSummary(activeWorker, liveJobs, liveApplications, liveContracts);
        return fastifyReply.code(200).send({
          success: true,
          reply: MSG.appStatusSummary(langId, activeWorker.name, appSummary),
          cards: [{ type: "application_status", summary: appSummary }],
          suggestedActions: MSG.workerSuggestions(langId),
          source: "assistant-db-rag",
          language: langId
        });
      }
      return fastifyReply.code(200).send({
        success: true,
        reply: MSG.workerSelectRequired(langId),
        cards: [],
        suggestedActions: MSG.workerSuggestions(langId),
        source: "assistant-db-rag",
        language: langId
      });
    }

    if (isHowToApplyOrProfile) {
      const subType = lower.includes("profile") ? "profile" : lower.includes("contact") ? "contact" : "apply";
      return fastifyReply.code(200).send({
        success: true,
        reply: MSG.howToGuide(langId, subType),
        cards: [],
        suggestedActions: MSG.workerSuggestions(langId),
        source: "assistant-db-rag",
        language: langId
      });
    }

    if (isRegister) {
      return fastifyReply.code(200).send({
        success: true,
        reply: pick(langId, {
          en: "Opened Talent Registration for you. Or say \"Create my resume\" to build it step-by-step!",
          hi: "टैलेंट पंजीकरण फ़ॉर्म खोल दिया गया है। या आप \"बायोडाटा बनाएं\" कहकर यहीं शुरू कर सकते हैं!",
          mr: "टॅलेंट नोंदणी विंडो उघडली आहे. किंवा \"बायोडाटा तयार करा\" म्हणून येथेच सुरू करा!"
        }),
        action: { type: "OPEN_MODAL", payload: "register_worker" },
        cards: [],
        suggestedActions: MSG.workerSuggestions(langId),
        source: "assistant-db-rag",
        language: langId
      });
    }

    if (isBuildResume) {
      return fastifyReply.code(200).send({
        success: true,
        reply: MSG.resumeStart(langId, preExtractedSlots?.name),
        action: { type: "SET_MODE", payload: "resume" },
        extractedSlots: preExtractedSlots,
        cards: [],
        suggestedActions: MSG.workerSuggestions(langId),
        source: "assistant-db-rag",
        language: langId
      });
    }

    if (isInterviewPractice) {
      return fastifyReply.code(200).send({
        success: true,
        reply: MSG.interviewModeActive(langId),
        action: { type: "SET_MODE", payload: "interview" },
        cards: [],
        suggestedActions: MSG.workerSuggestions(langId),
        source: "assistant-db-rag",
        language: langId
      });
    }

    // 5. Intelligent Job Finder (Multilingual — generic "help me find a job" asks friendly question OR searches if filter given)
    const isGenericFindHelp = /\b(help me find|want a job|need a job|looking for a job)\b|नौकरी ढूंढने में मदद|नोकरी शोधण्यात मदत|नोकरी हवी/i.test(lower)
      && !/\b(electrician|cleaner|driver|delivery|plumber|security|guard|cook|nurse|developer|retail|warehouse|pune|mumbai|bengaluru|delhi|above|₹|beginner|fresher|suitable for me)\b/i.test(lower);

    if (isGenericFindHelp) {
      return fastifyReply.code(200).send({
        success: true,
        reply: MSG.helpWorkerAskRole(langId),
        cards: [],
        suggestedActions: MSG.workerSuggestions(langId),
        source: "assistant-db-rag",
        language: langId
      });
    }

    const looksLikeJobSearch = confidentIntent === "FIND_JOBS"
      || /\b(job|jobs|work|opening|vacancy|hire|electrician|cleaner|driver|delivery|plumber|security|guard|cook|nurse|developer|retail|warehouse|salary|wage|₹|rs|pune|mumbai|bengaluru|delhi|beginner|fresher|no experience|within\s+\d+\s*km|near me|suitable|only|filter|above)\b|नौकरियां|काम|नोकऱ्या|इलेक्ट्रीशियन|इलेक्ट्रिशियन/i.test(lower)
      || isJobRefinementTurn;

    if (looksLikeJobSearch) {
      const searchRes = findAndMatchJobsForWorker(activeWorker, liveJobs, liveApplications, message, session.lastSearchFilter);
      updateVoiceHireSession(sessionCtx, {
        lastSearchFilter: searchRes.filter,
        lastJobIds: searchRes.jobs.map(j => j.id)
      });

      const action = searchRes.filter.categoryId
        ? { type: "FILTER_CATEGORY", payload: searchRes.filter.categoryId }
        : (searchRes.jobs[0]?.categoryId ? { type: "FILTER_CATEGORY", payload: searchRes.jobs[0].categoryId } : null);

      const replyText = searchRes.jobs.length > 0
        ? MSG.jobsFound(langId, {
          count: searchRes.totalMatches,
          topJob: searchRes.jobs[0],
          location: searchRes.filter.location,
          minWage: searchRes.filter.minDailyWage,
          radiusNote: searchRes.radiusNote
        })
        : MSG.noJobsFound(langId, searchRes.filter.location, searchRes.filter.minDailyWage);

      return fastifyReply.code(200).send({
        success: true,
        reply: replyText,
        action,
        cards: searchRes.jobs.length > 0 ? [{
          type: "job_recommendations",
          jobs: searchRes.jobs,
          filter: searchRes.filter,
          radiusNote: searchRes.radiusNote
        }] : [],
        suggestedActions: MSG.workerSuggestions(langId),
        mlIntent: mlPrediction,
        extractedSlots: preExtractedSlots,
        source: "assistant-db-rag",
        language: langId
      });
    }

    // 6. Optional Gemini Conversational Assist (Strictly Enforces Selected Language!)
    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      try {
        const targetLangName = getLangDisplayName(langId);
        const jobsSummary = (liveJobs || []).slice(0, 6).map(j =>
          `- ${j.title} at ${j.company || "Employer"} (${j.location || "India"}) | Pay: ${j.stipend || "Listed"}`
        ).join("\n");
        const workerSummary = activeWorker
          ? `Authenticated Worker: ${activeWorker.name}, Role: ${activeWorker.preferredRole || "Any"}, Location: ${activeWorker.location || "India"}, Skills: ${(activeWorker.skills || []).join(", ")}\n${summarizeWorkerApplications(workerApps, liveJobs)}`
          : "No specific worker selected yet.";

        const sysInstruction = `CRITICAL LANGUAGE RULE: Respond strictly and completely in ${targetLangName}. Ignore any earlier language used in conversation history if different from ${targetLangName}. Keep proper nouns (job titles, company names, skills) accurate while writing all explanations in ${targetLangName}.
Role: VoiceHire AI Workforce Assistant in ${portal}. Be concise (1-3 friendly sentences). NEVER invent jobs, salaries, or statuses.
Live Jobs:\n${jobsSummary}\n${workerSummary}`;

        const formattedContents = [
          ...(Array.isArray(history) ? history.slice(-4).map(h => ({ role: h.sender === "user" ? "user" : "model", parts: [{ text: h.text }] })) : []),
          { role: "user", parts: [{ text: message }] }
        ];
        const modelName = process.env.GEMINI_MODEL || "gemini-2.0-flash";
        const geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${geminiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: sysInstruction }] },
            contents: formattedContents,
            generationConfig: { temperature: 0.4, maxOutputTokens: 240 }
          })
        });
        if (geminiRes.ok) {
          const gemData = await geminiRes.json();
          const rawText = gemData.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (rawText) {
            return fastifyReply.code(200).send({
              success: true,
              reply: rawText,
              cards: [],
              suggestedActions: MSG.workerSuggestions(langId),
              source: "gemini-live-rag",
              language: langId
            });
          }
        }
      } catch (err) {
        console.warn("[VoiceHire AI] Gemini general fallback:", err.message);
      }
    }

    // 7. Localized overview fallback
    return fastifyReply.code(200).send({
      success: true,
      reply: MSG.workerGreeting(langId, liveJobs.length),
      cards: [],
      suggestedActions: MSG.workerSuggestions(langId),
      mlIntent: mlPrediction,
      extractedSlots: preExtractedSlots,
      source: "ml-intent-hybrid-rag",
      language: langId
    });
  });

  // Explicit Confirmation-Gated Action Executor
  app.post("/voicehire/action", {
    config: { rateLimit: { max: 25, timeWindow: "1 minute" }, zod: { body: requestSchemas.voiceHireActionBody } }
  }, async (request, reply) => {
    const body = request.body;
    const authUser = await getOptionalAuthUser(request);
    const { actionType, confirmed } = body;

    const COMPANY_ONLY_ACTIONS = new Set([
      "PUBLISH_JOB_DRAFTS",
      "UPDATE_JOB",
      "UPDATE_DOMAINS",
      "UPDATE_COMPANY_PROFILE",
      "UPDATE_COMPANY_WEIGHTS",
      "UPDATE_APPLICATION_STATUS",
      "SCHEDULE_INTERVIEW"
    ]);

    if (COMPANY_ONLY_ACTIONS.has(actionType)) {
      if (!authUser) {
        return reply.code(401).send({ success: false, error: "Authentication token required for company actions." });
      }
      if (authUser.role !== "BUSINESS" || !authUser.companyId) {
        return reply.code(403).send({ success: false, error: "Company BUSINESS role authorization is required." });
      }
    }

    if (actionType === "APPLY_JOB") {
      if (!confirmed) {
        return reply.code(400).send({ success: false, error: "Explicit confirmation is required before applying to a job." });
      }
      if (!body.workerId || !body.jobId) {
        return reply.code(400).send({ success: false, error: "workerId and jobId are required." });
      }
      const existing = typeof app.repository.getApplications === "function"
        ? await app.repository.getApplications({ jobId: body.jobId, candidateId: body.workerId })
        : [];
      if (existing.some(a => a.jobId === body.jobId && a.candidateId === body.workerId)) {
        return reply.code(409).send({ success: false, error: "You have already applied to this job." });
      }
      const created = await app.repository.createApplication({
        jobId: body.jobId,
        candidateId: body.workerId,
        notes: "Applied via VoiceHire Assistant"
      });
      if (typeof app.repository.createAiAuditLog === "function") {
        await app.repository.createAiAuditLog({
          actorRole: "WORKER",
          actorId: body.workerId,
          actionType: "APPLY_JOB",
          targetType: "Application",
          targetId: created.id,
          summary: `Worker applied to job ${body.jobId} via VoiceHire confirmation.`
        });
      }
      return reply.code(201).send({ success: true, data: created, message: "Application submitted successfully." });
    }

    if (actionType === "PUBLISH_JOB_DRAFTS") {
      if (!confirmed) {
        return reply.code(400).send({ success: false, error: "Explicit confirmation is required before publishing job drafts." });
      }
      const drafts = Array.isArray(body.drafts) ? body.drafts : [];
      if (drafts.length === 0) {
        return reply.code(400).send({ success: false, error: "No job drafts provided." });
      }
      const prepared = [];
      for (const draft of drafts) {
        const targetCompany = await assertJobDomainAllowed(app, authUser, draft);
        prepared.push({
          title: String(draft.title || "").trim(),
          categoryId: String(draft.categoryId || "general").trim(),
          company: targetCompany?.name || authUser.companyName,
          companyId: authUser.companyId,
          wageType: draft.wageType || "Daily Wage",
          stipend: String(draft.stipend || "").trim(),
          requiredCount: Number(draft.requiredCount) || 1,
          hiredCount: 0,
          location: String(draft.location || "").trim(),
          experienceRequired: String(draft.experienceRequired || "0-1 yrs"),
          skillsRequired: Array.isArray(draft.skillsRequired) ? draft.skillsRequired : [],
          shift: String(draft.shift || "Day Shift"),
          status: "Active Hiring",
          description: String(draft.description || "Published via VoiceHire Company Assistant")
        });
      }
      const createdJobs = typeof app.repository.bulkAddJobs === "function"
        ? await app.repository.bulkAddJobs(prepared)
        : [await app.repository.addJob(prepared[0])];

      if (typeof app.repository.createAiAuditLog === "function") {
        await app.repository.createAiAuditLog({
          actorRole: "BUSINESS",
          actorId: authUser.companyId,
          actionType: "PUBLISH_JOB_DRAFTS",
          targetType: "Job",
          targetId: createdJobs[0]?.id,
          summary: `Published ${createdJobs.length} job draft(s) via VoiceHire Action API.`
        });
      }
      return reply.code(201).send({ success: true, data: createdJobs, count: createdJobs.length });
    }

    if (actionType === "UPDATE_DOMAINS") {
      if (!confirmed || !Array.isArray(body.domains)) {
        return reply.code(400).send({ success: false, error: "Confirmed domain list is required." });
      }
      const normalized = normalizeSelectedDomains(body.domains);
      const updated = await app.repository.updateCompanyDomains(authUser.companyId, normalized);
      if (body.primaryDomain && typeof app.repository.updateCompanyProfile === "function") {
        await app.repository.updateCompanyProfile(authUser.companyId, { primaryDomain: body.primaryDomain });
      }
      if (typeof app.repository.createAiAuditLog === "function") {
        await app.repository.createAiAuditLog({
          actorRole: "BUSINESS",
          actorId: authUser.companyId,
          actionType: "UPDATE_DOMAINS",
          targetType: "Company",
          targetId: authUser.companyId,
          summary: `Updated company domains to ${normalized.join(", ")}`
        });
      }
      return reply.code(200).send({ success: true, data: updated });
    }

    if (actionType === "UPDATE_COMPANY_PROFILE") {
      if (!confirmed || !body.profilePatch) {
        return reply.code(400).send({ success: false, error: "Confirmed profilePatch is required." });
      }
      const parsedPatch = requestSchemas.updateCompanyProfileBody.safeParse(body.profilePatch);
      if (!parsedPatch.success) {
        return reply.code(400).send({ success: false, error: "Invalid company profile update fields." });
      }
      const updated = await app.repository.updateCompanyProfile(authUser.companyId, parsedPatch.data);
      if (typeof app.repository.createAiAuditLog === "function") {
        await app.repository.createAiAuditLog({
          actorRole: "BUSINESS",
          actorId: authUser.companyId,
          actionType: "UPDATE_COMPANY_PROFILE",
          targetType: "Company",
          targetId: authUser.companyId,
          summary: `Updated company profile: ${Object.keys(parsedPatch.data).join(", ")}`
        });
      }
      return reply.code(200).send({ success: true, data: updated });
    }

    if (actionType === "UPDATE_COMPANY_WEIGHTS") {
      if (!confirmed) {
        return reply.code(400).send({ success: false, error: "Confirmed matchWeights is required." });
      }
      const normalizedWeights = normalizeMatchWeights(body.matchWeights ?? null);
      const updated = await app.repository.updateCompanyMatchWeights(authUser.companyId, normalizedWeights);
      return reply.code(200).send({ success: true, data: updated });
    }

    if (actionType === "UPDATE_JOB") {
      if (!confirmed || !body.jobId || !body.jobPatch) {
        return reply.code(400).send({ success: false, error: "Confirmed jobId and jobPatch are required." });
      }
      if (typeof app.repository.isJobOwnedByCompany === "function") {
        const owned = await app.repository.isJobOwnedByCompany(body.jobId, authUser.companyId, authUser.companyName);
        if (!owned) {
          return reply.code(403).send({ success: false, error: "You do not have permission to update this job." });
        }
      }
      const parsedJobPatch = requestSchemas.updateJobBody.safeParse(body.jobPatch);
      if (!parsedJobPatch.success) {
        return reply.code(400).send({ success: false, error: "Invalid job update fields." });
      }
      if (parsedJobPatch.data.categoryId) {
        await assertJobDomainAllowed(app, authUser, { categoryId: parsedJobPatch.data.categoryId });
      }
      const updated = await app.repository.updateJob(body.jobId, parsedJobPatch.data);
      if (!updated) {
        return reply.code(404).send({ success: false, error: "Job not found." });
      }
      if (typeof app.repository.createAiAuditLog === "function") {
        await app.repository.createAiAuditLog({
          actorRole: "BUSINESS",
          actorId: authUser.companyId,
          actionType: "UPDATE_JOB",
          targetType: "Job",
          targetId: body.jobId,
          summary: `Updated job ${body.jobId}: ${Object.keys(parsedJobPatch.data).join(", ")}`
        });
      }
      return reply.code(200).send({ success: true, data: updated });
    }

    if (actionType === "UPDATE_APPLICATION_STATUS" || actionType === "SCHEDULE_INTERVIEW") {
      if (!body.applicationId) {
        return reply.code(400).send({ success: false, error: "applicationId is required." });
      }
      if (typeof app.repository.isApplicationOwnedByCompany === "function") {
        const owned = await app.repository.isApplicationOwnedByCompany(
          body.applicationId,
          authUser.companyId,
          authUser.companyName
        );
        if (!owned) {
          return reply.code(403).send({ success: false, error: "You do not have permission to modify this application." });
        }
      }
      const nextStatus = actionType === "SCHEDULE_INTERVIEW"
        ? (body.interviewSchedule?.status || "interview")
        : body.statusUpdate?.status;
      const notes = actionType === "SCHEDULE_INTERVIEW"
        ? (body.interviewSchedule?.notes || "Interview invited via VoiceHire Hiring Assistant")
        : body.statusUpdate?.notes;
      const updated = await app.repository.updateApplicationStatus(body.applicationId, nextStatus, notes);
      if (typeof app.repository.createAiAuditLog === "function") {
        await app.repository.createAiAuditLog({
          actorRole: "BUSINESS",
          actorId: authUser.companyId,
          actionType,
          targetType: "Application",
          targetId: body.applicationId,
          summary: `Updated application ${body.applicationId} to ${nextStatus} via VoiceHire.`
        });
      }
      return reply.code(200).send({ success: true, data: updated });
    }

    if (actionType === "CREATE_SUPPORT_TICKET") {
      if (!confirmed || !body.ticket) {
        return reply.code(400).send({ success: false, error: "Confirmed ticket details are required." });
      }
      const created = await app.repository.createSupportTicket({
        workerId: body.workerId || undefined,
        companyId: authUser?.companyId || undefined,
        category: body.ticket.category || "General Support",
        subject: body.ticket.subject,
        description: body.ticket.description,
        status: "Open"
      });
      if (typeof app.repository.createAiAuditLog === "function") {
        await app.repository.createAiAuditLog({
          actorRole: authUser?.role || "WORKER",
          actorId: body.workerId || authUser?.companyId || "guest",
          actionType: "CREATE_SUPPORT_TICKET",
          targetType: "SupportTicket",
          targetId: created.id,
          summary: `Created support ticket "${created.subject}".`
        });
      }
      return reply.code(201).send({ success: true, data: created });
    }

    if (actionType === "UPDATE_LEARNING_PROGRESS") {
      if (!body.workerId || !body.learningProgress) {
        return reply.code(400).send({ success: false, error: "workerId and learningProgress are required." });
      }
      const updatedProgress = await app.repository.updateWorkerLearningProgress(body.workerId, body.learningProgress);
      return reply.code(200).send({ success: true, data: updatedProgress });
    }

    return reply.code(400).send({ success: false, error: "Unsupported actionType" });
  });

  app.get("/voicehire/support-tickets", {
    config: { zod: { query: requestSchemas.supportTicketQuery } }
  }, async request => {
    const authUser = await getOptionalAuthUser(request);
    const tickets = await app.repository.getSupportTickets({
      workerId: request.query.workerId,
      companyId: authUser?.role === "BUSINESS" ? authUser.companyId : undefined
    });
    return { success: true, count: tickets.length, data: tickets };
  });

  app.post("/voicehire/support-tickets", {
    config: { rateLimit: { max: 20, timeWindow: "1 minute" }, zod: { body: requestSchemas.supportTicketCreateBody } }
  }, async (request, reply) => {
    const authUser = await getOptionalAuthUser(request);
    const created = await app.repository.createSupportTicket({
      workerId: request.body.workerId || undefined,
      companyId: authUser?.role === "BUSINESS" ? authUser.companyId : undefined,
      category: request.body.category || "General Support",
      subject: request.body.subject,
      description: request.body.description,
      status: "Open"
    });
    return reply.code(201).send({ success: true, data: created });
  });

  app.post("/voicehire/skill-gap", {
    config: { zod: { body: requestSchemas.skillGapBody } }
  }, async request => {
    const [jobs, workers] = await Promise.all([
      app.repository.getJobs(),
      app.repository.getWorkers()
    ]);
    const worker = request.body.workerId
      ? (workers || []).find(w => w.id === request.body.workerId) || null
      : null;
    const analysis = analyzeWorkerSkillGap(worker, jobs, request.body.targetRole || request.body.query || "");
    return { success: true, data: analysis };
  });

  app.post("/voicehire/save-resume", {
    config: { rateLimit: { max: 20, timeWindow: "1 minute" }, zod: { body: requestSchemas.voiceHireResumeBody } }
  }, async (request, reply) => {
    const { workerId, resumeData } = request.body;
    const updated = await app.repository.updateWorkerResume(workerId, resumeData);
    if (typeof app.repository.createAiAuditLog === "function") {
      await app.repository.createAiAuditLog({
        actorRole: "WORKER",
        actorId: workerId,
        actionType: "SAVE_RESUME",
        targetType: "Worker",
        targetId: workerId,
        summary: `Saved conversational resume for worker ${workerId}.`
      });
    }
    return reply.code(200).send({
      success: true,
      message: "Resume saved successfully to worker profile",
      data: updated
    });
  });

  app.post("/voicehire/interview-evaluate", {
    config: { rateLimit: { max: 20, timeWindow: "1 minute" }, zod: { body: requestSchemas.interviewEvaluateBody } }
  }, async (request, reply) => {
    const body = request.body;
    const {
      role = "cleaner",
      question = "",
      answer = "",
      jobId = "",
      workerId = "",
      questionIndex = 0,
      askedFollowUp = false
    } = body;

    const langId = normalizeLangId(body.lang || body.language || "en");

    let jobContext = null;
    if (jobId && typeof app.repository.getJobs === "function") {
      const jobs = await app.repository.getJobs();
      jobContext = (jobs || []).find(j => j.id === jobId) || null;
    }

    const localTurn = evaluateInterviewTurn({
      role,
      questionIndex,
      askedFollowUp,
      answer,
      lang: langId,
      jobContext
    });

    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey && answer && answer.trim().length > 10) {
      try {
        const targetLangName = getLangDisplayName(langId);
        const evalPrompt = `LANGUAGE RULE: Write all text fields (strengths, tips, areasForImprovement, suggestedQuestions, followUpQuestion) strictly in ${targetLangName}.
You are assessing a candidate for "${localTurn.role}"${jobContext ? ` (Job: ${jobContext.title}, Required Skills: ${(jobContext.skillsRequired || []).join(", ")})` : ""}.
Question: "${question}"
Candidate's answer: "${answer}"

Respond in strict JSON:
{
  "overallScore": number,
  "relevance": number,
  "completeness": number,
  "structure": number,
  "jobKnowledge": number,
  "answerRelevance": number,
  "communicationClarity": number,
  "strengths": string,
  "tips": string,
  "areasForImprovement": [string],
  "suggestedQuestions": [string],
  "followUpQuestion": string | null
}`;

        const geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || "gemini-2.0-flash"}:generateContent?key=${geminiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: evalPrompt }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.2 }
          })
        });

        if (geminiRes.ok) {
          const gemData = await geminiRes.json();
          const rawJson = gemData.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawJson) {
            const parsed = parseGeminiJson(rawJson);
            let rawObj = {};
            try {
              rawObj = JSON.parse(rawJson.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim());
            } catch { /* ignore */ }
            const aiFollowUp = !askedFollowUp && rawObj?.followUpQuestion ? String(rawObj.followUpQuestion).trim() : null;
            const isRoundComplete = !aiFollowUp && localTurn.isRoundComplete;

            let interviewHistory = null;
            if (isRoundComplete && workerId && typeof app.repository.saveWorkerInterviewAttempt === "function") {
              interviewHistory = await app.repository.saveWorkerInterviewAttempt(workerId, {
                role: localTurn.role,
                jobTitle: jobContext?.title || null,
                overallScore: parsed.overallScore,
                isFallbackEvaluation: false,
                strengths: parsed.strengths
              });
            }

            return reply.code(200).send({
              success: true,
              evaluation: parsed,
              isFallbackEvaluation: false,
              fallbackNotice: null,
              followUpQuestion: aiFollowUp,
              shouldFollowUp: Boolean(aiFollowUp),
              nextQuestionIndex: aiFollowUp ? questionIndex : localTurn.nextQuestionIndex,
              totalQuestions: localTurn.totalQuestions,
              nextQuestionText: aiFollowUp ? null : localTurn.nextQuestionText,
              isRoundComplete,
              interviewHistory,
              language: langId,
              source: "gemini-evaluator"
            });
          }
        }
      } catch (e) {
        console.warn("[VoiceHire AI] Gemini interview evaluation failed, using basic fallback feedback:", e.message);
      }
    }

    const fallbackEvaluation = {
      ...localTurn.evaluation,
      jobKnowledge: localTurn.evaluation.completeness,
      answerRelevance: localTurn.evaluation.relevance,
      communicationClarity: localTurn.evaluation.structure,
      areasForImprovement: [localTurn.evaluation.tips],
      suggestedQuestions: localTurn.followUpQuestion ? [localTurn.followUpQuestion] : []
    };

    let interviewHistory = null;
    if (localTurn.isRoundComplete && workerId && typeof app.repository.saveWorkerInterviewAttempt === "function") {
      interviewHistory = await app.repository.saveWorkerInterviewAttempt(workerId, {
        role: localTurn.role,
        jobTitle: jobContext?.title || null,
        overallScore: fallbackEvaluation.overallScore,
        isFallbackEvaluation: true,
        strengths: fallbackEvaluation.strengths
      });
    }

    return reply.code(200).send({
      success: true,
      evaluation: fallbackEvaluation,
      isFallbackEvaluation: true,
      fallbackNotice: MSG.interviewFallbackNotice(langId),
      followUpQuestion: localTurn.followUpQuestion,
      shouldFollowUp: localTurn.shouldFollowUp,
      nextQuestionIndex: localTurn.nextQuestionIndex,
      totalQuestions: localTurn.totalQuestions,
      nextQuestionText: localTurn.nextQuestionText,
      isRoundComplete: localTurn.isRoundComplete,
      interviewHistory,
      language: langId,
      source: "basic-fallback-evaluator"
    });
  });
}
