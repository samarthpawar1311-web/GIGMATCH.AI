import React, { useState } from "react";
import {
  Briefcase,
  MapPin,
  Clock,
  CheckCircle2,
  AlertCircle,
  Users,
  Sparkles,
  CalendarCheck,
  Ticket,
  TrendingUp,
  Eye,
  Send,
  ShieldCheck,
  UserCheck,
  HelpCircle
} from "lucide-react";
import { UI_TRANSLATIONS } from "./voiceHirePrompts.js";

function tr(langId) {
  return UI_TRANSLATIONS[langId] || UI_TRANSLATIONS.en;
}

export function JobRecommendationCards({ jobs = [], radiusNote, onViewJobDetails, onRequestApply, pendingApplyId, langId = "en" }) {
  if (!jobs.length) return null;
  const t = tr(langId);

  return (
    <div className="space-y-2 mt-2">
      {radiusNote && (
        <div className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
          {radiusNote}
        </div>
      )}
      {jobs.map((job) => (
        <div key={job.id} className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs space-y-2 text-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h5 className="font-bold text-slate-900 text-[13px]">{job.title}</h5>
              <p className="text-[11px] text-indigo-700 font-semibold">{job.company}</p>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px] shrink-0">
              {job.stipend}
            </span>
          </div>

          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600">
            <span className="flex items-center gap-1"><MapPin className="w-3 h-3 text-slate-400" /> {job.location}</span>
            <span className="flex items-center gap-1"><Clock className="w-3 h-3 text-slate-400" /> {job.shift}</span>
            <span className="flex items-center gap-1"><Briefcase className="w-3 h-3 text-slate-400" /> Exp: {job.experienceRequired}</span>
          </div>

          {Array.isArray(job.matchReasons) && job.matchReasons.length > 0 && (
            <div className="text-[11px] text-slate-700 bg-indigo-50/70 border border-indigo-100 rounded-lg px-2.5 py-1.5">
              <strong className="text-indigo-800">Match:</strong> {job.matchReasons.slice(0, 2).join(" • ")}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => onViewJobDetails?.(job)}
              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
            >
              <Eye className="w-3 h-3" /> {t.viewDetails || "View Details"}
            </button>

            {job.alreadyApplied ? (
              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md font-semibold text-[11px] flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> {job.applicationStatus || "Applied"}
              </span>
            ) : (
              <button
                type="button"
                disabled={pendingApplyId === job.id}
                onClick={() => onRequestApply?.(job)}
                className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-md font-bold text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <Send className="w-3 h-3" /> {t.applyNow || "Apply Now"}
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export function ConfirmApplyCard({ job, onConfirm, onCancel, isSubmitting, langId = "en" }) {
  if (!job) return null;
  const t = tr(langId);
  return (
    <div className="mt-2 bg-indigo-50 border border-indigo-200 rounded-xl p-3 space-y-2 text-xs">
      <div className="font-bold text-indigo-950">{t.confirmApply || "Confirm Job Application"}</div>
      <p className="text-[11px] text-indigo-900">
        <strong>{job.title}</strong> — {job.company} ({job.location}, {job.stipend})
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => onConfirm?.(job)}
          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-md font-bold text-[11px] cursor-pointer"
        >
          {isSubmitting ? "..." : (t.confirmApply || "Confirm Apply")}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-md font-semibold text-[11px] cursor-pointer"
        >
          {t.cancel || "Cancel"}
        </button>
      </div>
    </div>
  );
}

export function CompanyActionConfirmCard({ card, onConfirm, onCancel, isSubmitting, langId = "en" }) {
  const [done, setDone] = useState(false);
  if (!card) return null;
  const t = tr(langId);

  const handleConfirm = async () => {
    const ok = await onConfirm?.(card);
    if (ok) setDone(true);
  };

  return (
    <div className="mt-2 bg-indigo-50 border border-indigo-200 rounded-xl p-3 space-y-2 text-xs">
      <div className="font-bold text-indigo-950 flex items-center gap-1.5">
        <ShieldCheck className="w-4 h-4 text-indigo-600" />
        <span>{card.title}</span>
      </div>
      <p className="text-[11px] text-indigo-900">{card.summary}</p>
      {done ? (
        <div className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5" /> Confirmed & saved to PostgreSQL
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleConfirm}
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-md font-bold text-[11px] cursor-pointer"
          >
            {isSubmitting ? "..." : "Confirm"}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-md font-semibold text-[11px] cursor-pointer"
          >
            {t.cancel || "Cancel"}
          </button>
        </div>
      )}
    </div>
  );
}

export function CandidateDetailCard({ card }) {
  if (!card) return null;
  return (
    <div className="mt-2 bg-white border border-indigo-200 rounded-xl p-3 space-y-2 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-slate-900 flex items-center gap-1.5">
          <UserCheck className="w-4 h-4 text-indigo-600" /> {card.name}
        </span>
        {Number.isFinite(Number(card.matchScore)) && (
          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full font-bold text-[10px]">
            {card.matchScore}% Match ({card.targetJobTitle})
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-2 space-y-0.5">
          <div className="text-[10px] font-bold uppercase text-emerald-800">Verified Record</div>
          <div>Status: {card.verifiedFacts?.verifiedBadge ? "ID Verified" : "Pending Verification"}</div>
          <div>Location: {card.verifiedFacts?.location || "Not available"}</div>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-2 space-y-0.5">
          <div className="text-[10px] font-bold uppercase text-slate-600">Candidate-Reported</div>
          <div>Experience: {card.selfReported?.experienceYears ?? "Not available"} yrs</div>
          <div>Education: {card.selfReported?.education || "Not available"}</div>
          <div>Certs: {card.selfReported?.certification || "Not available"}</div>
        </div>
      </div>

      {card.selfReported?.skills?.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {card.selfReported.skills.map((sk, idx) => (
            <span key={idx} className="px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded text-[10px] font-medium">
              {sk}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function CandidateComparisonCard({ card }) {
  if (!card) return null;
  return (
    <div className="mt-2 bg-white border border-indigo-200 rounded-xl p-3 space-y-2 text-xs">
      <div className="font-bold text-slate-900">Candidate Comparison</div>
      <div className="grid grid-cols-2 gap-2 text-[11px]">
        {[card.current, card.previous].filter(Boolean).map((c, idx) => (
          <div key={idx} className="p-2 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <div className="font-bold text-indigo-800">{c.name}</div>
            <div>Exp: {c.experienceYears} yrs</div>
            <div>Location: {c.location || "On file"}</div>
            {c.score !== null && <div>Match: <strong>{c.score}%</strong></div>}
            <div className="text-[10px] text-slate-600">Skills: {(c.skills || []).slice(0, 4).join(", ") || "None"}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CandidateQuestionsCard({ card }) {
  if (!card?.questions?.length) return null;
  return (
    <div className="mt-2 bg-white border border-indigo-200 rounded-xl p-3 space-y-1.5 text-xs">
      <div className="font-bold text-slate-900 flex items-center gap-1.5">
        <HelpCircle className="w-4 h-4 text-indigo-600" /> Interview Questions ({card.candidateName})
      </div>
      <ol className="list-decimal pl-4 space-y-1 text-[11px] text-slate-700">
        {card.questions.map((q, idx) => <li key={idx}>{q}</li>)}
      </ol>
    </div>
  );
}

export function PublishedJobsCard({ jobs = [] }) {
  if (!jobs.length) return null;
  return (
    <div className="mt-2 bg-white border border-slate-200 rounded-xl p-3 space-y-1.5 text-xs">
      <div className="font-bold text-slate-900 flex items-center gap-1.5">
        <Briefcase className="w-4 h-4 text-indigo-600" /> Company Jobs
      </div>
      {jobs.map((j) => (
        <div key={j.id} className="p-2 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between gap-2 text-[11px]">
          <div>
            <div className="font-bold text-slate-900">{j.title}</div>
            <div className="text-[10px] text-slate-500">{j.location} • {j.stipend} • {j.requiredCount} openings</div>
          </div>
          <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold text-[10px]">
            {j.status || "Active Hiring"}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ApplicationStatusCard({ summary }) {
  if (!summary) return null;
  return (
    <div className="mt-2 bg-white border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-bold text-slate-900">Application Status</span>
        <span className="text-[11px] font-semibold text-indigo-700">{summary.total} Total</span>
      </div>
      {summary.applications?.slice(0, 5).map((app) => (
        <div key={app.id} className="flex items-center justify-between gap-2 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100">
          <div className="min-w-0">
            <div className="font-semibold text-slate-900 truncate">{app.jobTitle}</div>
            <div className="text-[10px] text-slate-500 truncate">{app.company} • {app.location}</div>
          </div>
          <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold uppercase shrink-0">
            {app.status}
          </span>
        </div>
      ))}
      <div className="text-[11px] text-slate-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
        <strong>Next:</strong> {summary.nextStep}
      </div>
    </div>
  );
}

export function SkillGapCard({ skillGap, onUpdateProgress }) {
  if (!skillGap) return null;
  return (
    <div className="mt-2 bg-white border border-indigo-200 rounded-xl p-3 space-y-2.5 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-bold text-slate-900 flex items-center gap-1.5">
          <TrendingUp className="w-4 h-4 text-indigo-600" />
          Skill Gap: {skillGap.targetRole}
        </span>
        <span className="text-[10px] text-slate-500">{skillGap.jobsAnalyzed} jobs</span>
      </div>

      <div className="space-y-1">
        <div className="text-[10px] font-bold uppercase text-emerald-700">Verified / Profile Skills</div>
        <div className="flex flex-wrap gap-1">
          {(skillGap.existingSkills?.length ? skillGap.existingSkills : ["None listed"]).map((sk, idx) => (
            <span key={idx} className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-medium">
              {sk}
            </span>
          ))}
        </div>
      </div>

      {skillGap.missingSkills?.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[10px] font-bold uppercase text-amber-700">Missing Skills</div>
          <div className="space-y-1">
            {skillGap.missingSkills.slice(0, 4).map((sk) => {
              const tracked = skillGap.learningProgress?.find(p => p.skill?.toLowerCase() === sk.toLowerCase());
              return (
                <div key={sk} className="flex items-center justify-between gap-2 bg-amber-50/70 border border-amber-200 rounded-lg px-2.5 py-1.5">
                  <span className="font-semibold text-amber-950">{sk}</span>
                  {onUpdateProgress && (
                    <button
                      type="button"
                      onClick={() => onUpdateProgress(sk, tracked?.status === "completed" ? "in_progress" : "completed")}
                      className="px-2 py-0.5 bg-white border border-amber-300 text-amber-800 rounded text-[10px] font-bold cursor-pointer"
                    >
                      {tracked?.status === "completed" ? "✓ Learned" : tracked?.status === "in_progress" ? "In Progress" : "Mark Learning"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {skillGap.recommendedCertifications?.length > 0 && (
        <div className="text-[11px] text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2">
          <strong>Recommended Certifications (Not yet earned):</strong> {skillGap.recommendedCertifications.join(", ")}
        </div>
      )}
    </div>
  );
}

export function CareerGuidanceCard({ guidance }) {
  if (!guidance) return null;
  return (
    <div className="mt-2 bg-white border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
      <div className="font-bold text-slate-900 flex items-center gap-1.5">
        <Sparkles className="w-4 h-4 text-indigo-600" /> Career Guidance
      </div>
      <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-700">
        {guidance.observations?.map((obs, idx) => <li key={idx}>{obs}</li>)}
      </ul>
      {guidance.nextActions?.length > 0 && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-2 space-y-1">
          {guidance.nextActions.map((act, idx) => (
            <div key={idx} className="text-[11px] text-indigo-950">• {act}</div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AttendancePaymentCard({ summary }) {
  if (!summary) return null;
  return (
    <div className="mt-2 bg-white border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
      <div className="font-bold text-slate-900 flex items-center gap-1.5">
        <CalendarCheck className="w-4 h-4 text-emerald-600" /> Attendance & Contracts ({summary.periodLabel})
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2">
          <div className="text-sm font-black text-emerald-800">{summary.approvedDays}</div>
          <div className="text-[10px] text-emerald-700">Approved Days</div>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-2">
          <div className="text-sm font-black text-slate-800">{summary.totalHoursApproved}h</div>
          <div className="text-[10px] text-slate-600">Hours</div>
        </div>
        <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-2">
          <div className="text-sm font-black text-indigo-800">₹{summary.totalWageApproved}</div>
          <div className="text-[10px] text-indigo-700">Approved Pay</div>
        </div>
      </div>
      <p className="text-[11px] text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2">
        {summary.contractExplanation}
      </p>
    </div>
  );
}

export function SupportTicketDraftCard({ draft, existingTickets = [], onSubmitTicket }) {
  const [subject, setSubject] = useState(draft?.subject || "Workplace Support Request");
  const [description, setDescription] = useState(draft?.description || "");
  const [category] = useState(draft?.category || "Workplace Safety & Support");
  const [submitted, setSubmitted] = useState(null);

  const handleConfirm = async () => {
    if (!subject.trim() || !description.trim()) return;
    const res = await onSubmitTicket?.({ category, subject, description });
    if (res) setSubmitted(res);
  };

  return (
    <div className="mt-2 bg-white border border-amber-200 rounded-xl p-3 space-y-2 text-xs">
      <div className="font-bold text-slate-900 flex items-center gap-1.5">
        <Ticket className="w-4 h-4 text-amber-600" />
        {submitted ? "Support Ticket Created" : "Confirm Support Ticket"}
      </div>
      {submitted ? (
        <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900 text-[11px]">
          Ticket <strong>#{submitted.id}</strong> ({submitted.status}) logged: {submitted.subject}
        </div>
      ) : (
        <>
          <input
            type="text"
            value={subject}
            onChange={e => setSubject(e.target.value)}
            className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs font-semibold"
          />
          <textarea
            rows={2}
            value={description}
            onChange={e => setDescription(e.target.value)}
            className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
          />
          <button
            type="button"
            onClick={handleConfirm}
            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-md font-bold text-[11px] cursor-pointer"
          >
            Submit Ticket
          </button>
        </>
      )}
      {existingTickets.length > 0 && (
        <div className="text-[10px] text-slate-500 pt-1 border-t border-slate-100">
          Latest: {existingTickets[0].subject} ({existingTickets[0].status})
        </div>
      )}
    </div>
  );
}

export function SupportTicketsListCard({ tickets = [] }) {
  if (!tickets.length) return null;
  return (
    <div className="mt-2 bg-white border border-slate-200 rounded-xl p-3 space-y-1.5 text-xs">
      <div className="font-bold text-slate-900">Support Tickets</div>
      {tickets.map((t) => (
        <div key={t.id} className="flex items-center justify-between gap-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
          <div>
            <div className="font-semibold text-slate-900">{t.subject}</div>
            <div className="text-[10px] text-slate-500">{t.category}</div>
          </div>
          <span className="px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded text-[10px] font-bold">
            {t.status}
          </span>
        </div>
      ))}
    </div>
  );
}

export function CompanyJobDraftCard({ drafts = [], readyToPublish, onConfirmPublish, isPublishing }) {
  if (!drafts.length) return null;
  return (
    <div className="mt-2 bg-white border border-indigo-200 rounded-xl p-3 space-y-2.5 text-xs">
      <div className="font-bold text-slate-900 flex items-center gap-1.5">
        <Briefcase className="w-4 h-4 text-indigo-600" /> Job Draft(s)
      </div>
      <div className="space-y-1.5">
        {drafts.map((d, idx) => (
          <div key={idx} className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <div className="flex items-center justify-between font-bold text-slate-900">
              <span>{d.title} ({d.requiredCount})</span>
              <span className="text-indigo-700">{d.stipend || "Wage needed"}</span>
            </div>
            <div className="text-[11px] text-slate-600">
              {d.location || "Location needed"} • {d.shift || "Shift needed"} • {d.categoryId}
            </div>
            {d.domainAllowed === false && (
              <div className="text-[10px] text-rose-700 font-semibold flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> Domain not enabled for company.
              </div>
            )}
          </div>
        ))}
      </div>
      {readyToPublish && (
        <button
          type="button"
          disabled={isPublishing}
          onClick={() => onConfirmPublish?.(drafts)}
          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-md font-bold text-[11px] cursor-pointer"
        >
          {isPublishing ? "..." : `Confirm & Publish (${drafts.length})`}
        </button>
      )}
    </div>
  );
}

export function CandidateResultsCard({ candidates = [], unfilledJobs = [], onScheduleInterview }) {
  const [selectedIds, setSelectedIds] = useState([]);
  const toggleCompare = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id].slice(-3));
  };
  const compared = candidates.filter(c => selectedIds.includes(c.id));

  return (
    <div className="mt-2 space-y-2 text-xs">
      {candidates.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
          <div className="font-bold text-slate-900 flex items-center justify-between">
            <span className="flex items-center gap-1.5"><Users className="w-4 h-4 text-indigo-600" /> Company Applicants</span>
            <span className="text-[10px] text-slate-500">Select 2+ to compare</span>
          </div>
          {candidates.map((c) => (
            <div key={c.id} className="p-2 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900">{c.name}</span>
                  <span className="text-[11px] text-indigo-700 ml-1.5">{c.preferredRole}</span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleCompare(c.id)}
                  className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${
                    selectedIds.includes(c.id) ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-700 border-slate-300"
                  }`}
                >
                  {selectedIds.includes(c.id) ? "Selected" : "Compare"}
                </button>
              </div>
              <div className="text-[11px] text-slate-600">
                {c.location} • {c.experienceYears} yrs • {(c.skills || []).join(", ") || "On file"}
              </div>
              {c.applications?.[0] && (
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] text-slate-500">
                    {c.applications[0].jobTitle} ({c.applications[0].status})
                  </span>
                  {onScheduleInterview && c.applications[0].status !== "interview" && (
                    <button
                      type="button"
                      onClick={() => onScheduleInterview(c.applications[0].id, c.name)}
                      className="px-2 py-0.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[10px] font-bold cursor-pointer"
                    >
                      Invite to Interview
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}

          {compared.length >= 2 && (
            <div className="p-2.5 bg-indigo-50 border border-indigo-200 rounded-lg space-y-1">
              <div className="text-[10px] font-bold uppercase text-indigo-800">Comparison</div>
              {compared.map(c => (
                <div key={c.id} className="text-[11px] text-indigo-950">
                  <strong>{c.name}:</strong> {c.experienceYears} yrs • {c.location} • {(c.skills || []).slice(0, 3).join(", ")}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {unfilledJobs.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 space-y-1">
          <div className="font-bold text-amber-950 text-[11px]">Unfilled Vacancies</div>
          {unfilledJobs.slice(0, 4).map(j => (
            <div key={j.id} className="text-[11px] text-amber-900 flex justify-between">
              <span>{j.title} ({j.location})</span>
              <strong>{j.remainingVacancies} open / {j.requiredCount}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
