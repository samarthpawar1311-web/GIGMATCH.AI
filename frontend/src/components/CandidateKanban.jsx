import React, { useState, useMemo } from "react";
import {
  GripVertical,
  Sparkles,
  MapPin,
  CheckCircle2,
  Briefcase,
  Lock
} from "lucide-react";
import { getCategoryById } from "../data/categories.js";
import { evaluateCandidateForJob } from "../utils/matchingEngine.js";

export function getKanbanCardLockInfo(app) {
  const status = String(app?.normalizedStatus || app?.status || "applied").toLowerCase();
  const interviewState = app?.interviewDetails?.state || null;
  const offerState = app?.offerDetails?.state || null;

  if (status === "interview" && interviewState !== "confirmed") {
    if (interviewState === "invite_accepted") {
      return { isLocked: true, reason: "Candidate accepted invite — set time & place first" };
    }
    if (interviewState === "negotiating") {
      return { isLocked: true, reason: "Candidate requested reschedule — click Review Slot" };
    }
    if (interviewState === "declined") {
      return { isLocked: true, reason: "Candidate declined interview" };
    }
    return { isLocked: true, reason: "Locked until candidate accepts & confirms interview" };
  }

  if (status === "offer_sent") {
    return {
      isLocked: true,
      reason: offerState === "negotiating"
        ? "Candidate negotiated offer — click Negotiate"
        : "Locked until candidate accepts or declines offer"
    };
  }

  if (["hired", "offer_accepted", "offer_declined", "withdrawn", "rejected"].includes(status)) {
    return { isLocked: true, reason: "Final stage — card cannot be moved" };
  }

  return { isLocked: false, reason: "" };
}

export function validateKanbanMove(app, targetStatus) {
  const from = String(app?.normalizedStatus || app?.status || "applied").toLowerCase();
  const to = String(targetStatus || "").toLowerCase();
  if (!to || from === to) return { allowed: false, reason: "" };

  const lockInfo = getKanbanCardLockInfo(app);
  if (lockInfo.isLocked) {
    return { allowed: false, reason: lockInfo.reason };
  }

  const interviewState = app?.interviewDetails?.state || null;
  if (from === "applied") {
    return ["shortlisted", "interview", "rejected"].includes(to)
      ? { allowed: true, reason: "" }
      : { allowed: false, reason: "Shortlist and interview candidate before selecting or sending an offer." };
  }
  if (from === "shortlisted") {
    return ["interview", "rejected"].includes(to)
      ? { allowed: true, reason: "" }
      : { allowed: false, reason: "Invite candidate to interview and get confirmation before moving forward." };
  }
  if (from === "interview") {
    if (interviewState !== "confirmed") {
      return { allowed: false, reason: "Waiting for candidate to confirm interview time & place." };
    }
    return ["selected", "offer_sent", "rejected"].includes(to)
      ? { allowed: true, reason: "" }
      : { allowed: false, reason: "Candidate can only move to Selected, Offer Sent, or Rejected after interview." };
  }
  if (from === "selected") {
    return ["offer_sent", "rejected"].includes(to)
      ? { allowed: true, reason: "" }
      : { allowed: false, reason: "Send a job offer first—candidate must accept before marking Hired." };
  }
  return { allowed: false, reason: "This stage transition is not allowed." };
}

const PIPELINE_COLUMNS = [
  { id: "applied", matchIds: ["applied"], label: "Applied", color: "border-slate-300 bg-slate-50 text-slate-700", countBadge: "bg-slate-200 text-slate-800" },
  { id: "shortlisted", matchIds: ["shortlisted"], label: "Shortlisted", color: "border-blue-300 bg-blue-50/50 text-blue-700", countBadge: "bg-blue-200 text-blue-800" },
  { id: "interview", matchIds: ["interview"], label: "Interview", color: "border-amber-300 bg-amber-50/50 text-amber-700", countBadge: "bg-amber-200 text-amber-800" },
  { id: "selected", matchIds: ["selected"], label: "Selected", color: "border-indigo-300 bg-indigo-50/50 text-indigo-700", countBadge: "bg-indigo-200 text-indigo-800" },
  { id: "offer_sent", matchIds: ["offer_sent"], label: "Offer Sent", color: "border-violet-300 bg-violet-50/50 text-violet-700", countBadge: "bg-violet-200 text-violet-800" },
  { id: "hired", matchIds: ["hired", "offer_accepted"], label: "Hired", color: "border-emerald-300 bg-emerald-50/50 text-emerald-700", countBadge: "bg-emerald-200 text-emerald-800" },
  { id: "offer_declined", matchIds: ["offer_declined", "withdrawn"], label: "Offer Declined", color: "border-orange-300 bg-orange-50/50 text-orange-700", countBadge: "bg-orange-200 text-orange-800" },
  { id: "rejected", matchIds: ["rejected"], label: "Rejected", color: "border-rose-300 bg-rose-50/40 text-rose-700", countBadge: "bg-rose-200 text-rose-800" }
];

export default function CandidateKanban({
  candidates = [],
  applications = [],
  jobs = [],
  selectedJob = null,
  customWeights = null,
  onStatusChange,
  onOpenWorkflowModal,
  onBlockedMove,
  onViewCandidateDetails
}) {
  const [draggedAppId, setDraggedAppId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [jobFilterId, setJobFilterId] = useState("all");

  const candidateMap = useMemo(() => new Map(candidates.map(c => [c.id, c])), [candidates]);
  const jobMap = useMemo(() => {
    const map = new Map(jobs.map(j => [j.id, j]));
    if (selectedJob?.id && !map.has(selectedJob.id)) {
      map.set(selectedJob.id, selectedJob);
    }
    return map;
  }, [jobs, selectedJob]);

  // Build application cards enriched with candidate, gig/job, and score for that job
  const enrichedApplications = useMemo(() => {
    return applications.map(app => {
      const candidate = app.candidate || candidateMap.get(app.candidateId) || {
        id: app.candidateId,
        name: app.candidateName || `Candidate ${app.candidateId}`,
        avatar: "CD",
        location: "Bengaluru",
        skills: [],
        currentJobScore: 85,
        currentJobBadge: "indigo"
      };
      const job = app.job || jobMap.get(app.jobId) || selectedJob || null;
      const computedScore = app.score ?? candidate.currentJobScore ?? (job ? evaluateCandidateForJob(candidate, job, customWeights).total : 85);
      const jobCategoryId = app.jobCategoryId || job?.categoryId || candidate.categoryId || "general";
      const jobTitle = app.jobTitle || job?.title || "Workforce Gig";

      return {
        ...app,
        normalizedStatus: String(app.status || "applied").toLowerCase(),
        candidate,
        job,
        jobCategoryId,
        jobTitle,
        computedScore
      };
    });
  }, [applications, candidateMap, jobMap, selectedJob, customWeights]);

  const availableJobs = useMemo(() => {
    if (jobs.length > 0) return jobs;
    const seen = new Map();
    for (const app of enrichedApplications) {
      if (app.jobId && !seen.has(app.jobId)) {
        seen.set(app.jobId, { id: app.jobId, title: app.jobTitle });
      }
    }
    return Array.from(seen.values());
  }, [jobs, enrichedApplications]);

  // Filter applications by selected gig/work and search query
  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedApplications.filter(app => {
      if (jobFilterId !== "all" && app.jobId !== jobFilterId) return false;
      if (!q) return true;
      const cand = app.candidate;
      return (
        cand.name?.toLowerCase().includes(q) ||
        cand.skills?.some(s => s.toLowerCase().includes(q)) ||
        cand.location?.toLowerCase().includes(q) ||
        app.jobTitle?.toLowerCase().includes(q)
      );
    });
  }, [enrichedApplications, jobFilterId, searchQuery]);

  // Drag event handlers
  const draggedApp = useMemo(
    () => enrichedApplications.find(a => a.id === draggedAppId) || null,
    [enrichedApplications, draggedAppId]
  );

  const handleDragStart = (e, app) => {
    const lock = getKanbanCardLockInfo(app);
    if (lock.isLocked) {
      e.preventDefault();
      if (onBlockedMove) onBlockedMove(lock.reason);
      return;
    }
    setDraggedAppId(app.id);
    e.dataTransfer.setData("text/plain", app.id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e, colId) => {
    e.preventDefault();
    if (draggedApp && draggedApp.normalizedStatus !== colId) {
      const check = validateKanbanMove(draggedApp, colId);
      e.dataTransfer.dropEffect = check.allowed ? "move" : "none";
    } else {
      e.dataTransfer.dropEffect = "move";
    }
    if (dragOverCol !== colId) {
      setDragOverCol(colId);
    }
  };

  const handleDragLeave = (e, colId) => {
    e.preventDefault();
    if (dragOverCol === colId) {
      setDragOverCol(null);
    }
  };

  const handleDrop = async (e, targetStatus) => {
    e.preventDefault();
    const appId = e.dataTransfer.getData("text/plain") || draggedAppId;
    setDragOverCol(null);
    setDraggedAppId(null);

    if (appId) {
      const app = enrichedApplications.find(a => a.id === appId);
      if (!app || app.normalizedStatus === targetStatus) return;

      const check = validateKanbanMove(app, targetStatus);
      if (!check.allowed) {
        if (check.reason && onBlockedMove) onBlockedMove(check.reason);
        return;
      }

      if (targetStatus === "interview" && onOpenWorkflowModal) {
        onOpenWorkflowModal("interview", app, app.candidate, app.job);
        return;
      }
      if (targetStatus === "offer_sent" && onOpenWorkflowModal) {
        onOpenWorkflowModal("offer", app, app.candidate, app.job);
        return;
      }
      if (onStatusChange && app.normalizedStatus !== targetStatus) {
        try {
          await onStatusChange(appId, targetStatus);
        } catch (error) {
          console.error("Unable to move application:", error);
        }
      }
    }
  };

  return (
    <div className="w-full">
      {/* Kanban Header Controls */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-bold text-slate-800 flex flex-wrap items-center gap-2">
            <span>Candidate Hiring Pipeline</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-medium">
              All Stages • Interactive Drag & Drop
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
              {filteredApps.length} Application{filteredApps.length === 1 ? "" : "s"}
            </span>
          </h3>
          <p className="text-xs text-slate-500">
            Showing all statuses from Applied through Hiring across all gigs. Drag cards to update stages.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
          <select
            value={jobFilterId}
            onChange={(e) => setJobFilterId(e.target.value)}
            className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Gigs / Works ({enrichedApplications.length})</option>
            {availableJobs.map(j => (
              <option key={j.id} value={j.id}>{j.title}</option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Search candidate, skill, or gig..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full sm:w-56 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-2xs"
          />
        </div>
      </div>

      {/* Kanban Board Horizontal Scrollable Columns */}
      <div className="flex gap-3 min-h-[580px] overflow-x-auto pb-4">
        {PIPELINE_COLUMNS.map((column) => {
          const colApps = filteredApps.filter(a => column.matchIds.includes(a.normalizedStatus));
          const isOver = dragOverCol === column.id;
          const dropCheck = draggedApp && draggedApp.normalizedStatus !== column.id
            ? validateKanbanMove(draggedApp, column.id)
            : { allowed: true };
          const isInvalidDropTarget = Boolean(draggedApp && draggedApp.normalizedStatus !== column.id && !dropCheck.allowed);

          return (
            <div
              key={column.id}
              onDragOver={(e) => handleDragOver(e, column.id)}
              onDragLeave={(e) => handleDragLeave(e, column.id)}
              onDrop={(e) => handleDrop(e, column.id)}
              className={`flex flex-col rounded-xl border min-w-[240px] w-[250px] shrink-0 transition-all duration-150 ${column.color} ${
                isInvalidDropTarget
                  ? "opacity-50"
                  : isOver
                    ? "ring-2 ring-indigo-500 bg-indigo-50/70 scale-[1.01]"
                    : ""
              }`}
            >
              {/* Column Header */}
              <div className="p-3 border-b border-slate-200/60 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider">
                  {column.label}
                </span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${column.countBadge}`}>
                  {colApps.length}
                </span>
              </div>

              {/* Cards Container */}
              <div className="p-2 space-y-2.5 flex-1 overflow-y-auto max-h-[620px]">
                {colApps.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
                    Drop candidates here
                  </div>
                ) : (
                  colApps.map((app) => {
                    const cand = app.candidate;
                    const catInfo = getCategoryById(app.jobCategoryId);
                    const matchScore = app.computedScore || 85;
                    const lockInfo = getKanbanCardLockInfo(app);

                    return (
                      <div
                        key={app.id}
                        draggable={!lockInfo.isLocked}
                        onDragStart={(e) => handleDragStart(e, app)}
                        title={lockInfo.isLocked ? lockInfo.reason : "Drag card to next eligible stage"}
                        className={`group bg-white rounded-lg p-3 border shadow-2xs transition-all select-none ${
                          lockInfo.isLocked
                            ? "border-slate-200 cursor-not-allowed"
                            : "border-slate-200 hover:shadow-md hover:border-indigo-300 cursor-grab active:cursor-grabbing"
                        }`}
                      >
                        {/* Card Top: Drag handle / Lock + Job Category Badge */}
                        <div className="flex items-center justify-between gap-1 mb-1.5">
                          <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 truncate max-w-[140px]">
                            {catInfo.shortName || "Workforce"}
                          </span>

                          <div className="flex items-center gap-1 shrink-0">
                            <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1 ${
                              matchScore >= 88 ? "bg-emerald-100 text-emerald-800" :
                              matchScore >= 75 ? "bg-indigo-100 text-indigo-800" :
                              "bg-amber-100 text-amber-800"
                            }`}>
                              <Sparkles className="w-2.5 h-2.5" />
                              {matchScore}%
                            </span>
                            {lockInfo.isLocked ? (
                              <Lock className="w-3.5 h-3.5 text-amber-600" title={lockInfo.reason} />
                            ) : (
                              <GripVertical className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600" />
                            )}
                          </div>
                        </div>

                        {/* Applied Gig / Work Title */}
                        <div className="text-[11px] font-semibold text-indigo-900 bg-slate-50 border border-slate-200/80 rounded px-2 py-1 mb-2 truncate" title={app.jobTitle}>
                          Gig: {app.jobTitle}
                        </div>

                        {/* Candidate Basic Info */}
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                            {cand.avatar || "WK"}
                          </div>
                          <div className="overflow-hidden">
                            <h4 className="text-xs font-bold text-slate-900 truncate">
                              {cand.name}
                            </h4>
                            <p className="text-[11px] text-slate-500 truncate">
                              {cand.preferredRole || cand.education || "Applicant"}
                            </p>
                          </div>
                        </div>

                        {/* Candidate Meta Info */}
                        <div className="space-y-1 text-[11px] text-slate-600 mb-2.5">
                          <div className="flex items-center gap-1.5 truncate">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{cand.location || "Bengaluru"}</span>
                          </div>
                          <div className="flex items-center gap-1.5 truncate">
                            <Briefcase className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{cand.experienceYears ?? 0} yrs exp • {cand.rating > 0 ? `${cand.rating} ★` : "New"}</span>
                          </div>
                        </div>

                        {/* Skills Pill Preview */}
                        {cand.skills && cand.skills.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-2.5">
                            {cand.skills.slice(0, 2).map((sk, idx) => (
                              <span key={idx} className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                                {sk}
                              </span>
                            ))}
                            {cand.skills.length > 2 && (
                              <span className="text-[10px] text-slate-400">
                                +{cand.skills.length - 2}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Workflow Sub-status & Drag-Lock Preview */}
                        {(app.interviewDetails || app.offerDetails || lockInfo.isLocked) && (
                          <div className="mb-2 space-y-1 text-[10px]">
                            {(app.interviewDetails || app.offerDetails) && (
                              <div className="px-2 py-1 rounded bg-indigo-50/70 border border-indigo-100 text-indigo-800 space-y-0.5">
                                {app.interviewDetails && column.id === "interview" && (
                                  <div className="truncate font-semibold">
                                    {app.interviewDetails.state === "invite_sent" && "Invite Sent • Awaiting Reply"}
                                    {app.interviewDetails.state === "invite_accepted" && "Accepted • Set Time & Place"}
                                    {app.interviewDetails.state === "slot_sent" && `Slot: ${app.interviewDetails.date} ${app.interviewDetails.time}`}
                                    {app.interviewDetails.state === "negotiating" && "⚠ Reschedule Requested"}
                                    {app.interviewDetails.state === "confirmed" && `✓ Confirmed: ${app.interviewDetails.date} ${app.interviewDetails.time}`}
                                  </div>
                                )}
                                {app.offerDetails && (column.id === "offer_sent" || column.id === "hired") && (
                                  <div className="truncate font-semibold">
                                    {app.offerDetails.state === "offer_sent" && `Offer: ${app.offerDetails.stipend}`}
                                    {app.offerDetails.state === "negotiating" && `⚠ Negotiating: ${app.offerDetails.candidateProposal?.stipend || app.offerDetails.stipend}`}
                                    {app.offerDetails.state === "accepted" && `✓ Accepted: ${app.offerDetails.stipend}`}
                                  </div>
                                )}
                              </div>
                            )}
                            {lockInfo.isLocked && (column.id === "interview" || column.id === "offer_sent") && (
                              <div className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-medium flex items-center gap-1 truncate" title={lockInfo.reason}>
                                <Lock className="w-2.5 h-2.5 shrink-0" />
                                <span className="truncate">{lockInfo.reason}</span>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Card Footer Actions */}
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] gap-1">
                          <button
                            type="button"
                            onClick={() => onViewCandidateDetails && onViewCandidateDetails(cand, app.job)}
                            className="text-indigo-600 hover:text-indigo-800 font-medium cursor-pointer"
                          >
                            View AI Score
                          </button>

                          {column.id === "interview" && onOpenWorkflowModal ? (
                            <button
                              type="button"
                              onClick={() => onOpenWorkflowModal("interview", app, cand, app.job)}
                              className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 hover:bg-amber-200 cursor-pointer"
                            >
                              {app.interviewDetails?.state === "negotiating"
                                ? "Review Slot"
                                : app.interviewDetails?.state === "invite_accepted"
                                  ? "Set Time & Place"
                                  : app.interviewDetails?.state === "confirmed"
                                    ? "Confirmed ✓"
                                    : "Schedule"}
                            </button>
                          ) : (column.id === "selected" || column.id === "offer_sent") && onOpenWorkflowModal ? (
                            <button
                              type="button"
                              onClick={() => onOpenWorkflowModal("offer", app, cand, app.job)}
                              className="text-[10px] font-bold px-2 py-0.5 rounded bg-violet-100 text-violet-800 hover:bg-violet-200 cursor-pointer"
                            >
                              {app.offerDetails?.state === "negotiating" ? "Negotiate" : column.id === "selected" ? "Send Offer" : "Manage Offer"}
                            </button>
                          ) : column.id === "hired" ? (
                            <span className="flex items-center gap-1 text-emerald-600 font-semibold text-[10px]">
                              <CheckCircle2 className="w-3 h-3" /> Hired
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400">
                              {app.statusUpdatedAt || "Updated"}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
