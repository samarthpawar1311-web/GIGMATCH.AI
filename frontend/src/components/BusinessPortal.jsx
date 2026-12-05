import React, { useState, useMemo, useEffect } from "react";
import { 
  Plus, CheckCircle, 
  BrainCircuit, Sparkles, Users, Scale, FileText,
  Kanban, UploadCloud, FileSpreadsheet, CalendarCheck, Paperclip,
  ChevronDown, Download, LogOut, LogIn, Building2, SlidersHorizontal, Search,
  Eye, EyeOff, RefreshCw, AlertCircle
} from "lucide-react";
import { DEFAULT_MATCH_WEIGHTS, buildCorpusIdfMap, evaluateCandidateForJob, normalizeWeightsTo100 } from "../utils/matchingEngine.js";
import { getCategoryById } from "../data/categories.js";
import { generateCSV, triggerFileDownload } from "../utils/csvParser.js";
import { api } from "../services/api.js";
import CandidateKanban from "./CandidateKanban.jsx";
import BulkWorkerImportModal from "./BulkWorkerImportModal.jsx";
import BulkJobPostingModal from "./BulkJobPostingModal.jsx";
import BulkActionToolbar from "./BulkActionToolbar.jsx";
import BulkHiringModal from "./BulkHiringModal.jsx";
import AttendanceModal from "./AttendanceModal.jsx";
import DomainMultiSelect from "./DomainMultiSelect.jsx";
import MatchWeightsEditor from "./MatchWeightsEditor.jsx";
import HiringWorkflowModal from "./HiringWorkflowModal.jsx";

export default function BusinessPortal({ 
  companySession = null,
  companyDashboard = null,
  isLoadingCompanyDashboard = false,
  companyDashboardError = "",
  onCompanyLogin,
  onCompanyLogout,
  onUpdateCompanyDomains,
  onUpdateCompanyWeights,
  onOpenCompanyModal,
  onRefreshCompanyDashboard,
  onOpenJobModal, 
  onInspectCandidate, 
  onHireCandidate,
  onOpenCompare,
  onOpenSmartContract,
  onNotify,
  onApplicationStatusChange,
  onBulkApplicationsUpdate,
  onWorkerImportSuccess,
  onJobsImported,
  onHiringCompleted,
  onAttendanceUpdated,
  onManageWorkflow,
  hiredCandidateIds = [],
  backendConnected = true
}) {
  const company = companySession?.company || null;
  const registeredDomains = useMemo(
    () => Array.isArray(company?.domains) ? company.domains : [],
    [company]
  );

  const jobs = useMemo(() => companyDashboard?.jobs || [], [companyDashboard]);
  const applications = useMemo(() => companyDashboard?.applications || [], [companyDashboard]);
  const applicants = useMemo(() => companyDashboard?.applicants || [], [companyDashboard]);
  const attendanceRecords = useMemo(() => companyDashboard?.attendance || [], [companyDashboard]);
  const stats = companyDashboard?.stats || {
    totalJobs: jobs.length,
    totalApplicants: applications.length,
    uniqueApplicants: applicants.length,
    categoryJobCounts: {},
    categoryApplicantCounts: {}
  };

  const [loginEmail, setLoginEmail] = useState(() => api.getLastCompanyEmail());
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [isManageDomainsOpen, setIsManageDomainsOpen] = useState(false);
  const [draftDomains, setDraftDomains] = useState(registeredDomains);
  const [domainSaveError, setDomainSaveError] = useState("");
  const [isSavingDomains, setIsSavingDomains] = useState(false);

  const [isManageWeightsOpen, setIsManageWeightsOpen] = useState(false);
  const [draftWeights, setDraftWeights] = useState(company?.matchWeights || DEFAULT_MATCH_WEIGHTS);
  const [weightsSaveError, setWeightsSaveError] = useState("");
  const [isSavingWeights, setIsSavingWeights] = useState(false);

  const [selectedJobId, setSelectedJobId] = useState(jobs[0]?.id || "");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("score");
  const [activeView, setActiveView] = useState("leaderboard"); // 'leaderboard' | 'kanban' | 'bulk_quota'
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showAllCandidates, setShowAllCandidates] = useState(false);

  // Multi-select state (stores application IDs for strict application-level operations)
  const [selectedApplicationIds, setSelectedApplicationIds] = useState([]);

  // Modal open states
  const [isWorkerImportOpen, setIsWorkerImportOpen] = useState(false);
  const [isJobImportOpen, setIsJobImportOpen] = useState(false);
  const [isBulkHiringOpen, setIsBulkHiringOpen] = useState(false);
  const [isAttendanceOpen, setIsAttendanceOpen] = useState(false);
  const [isMoreActionsOpen, setIsMoreActionsOpen] = useState(false);
  const [workflowModal, setWorkflowModal] = useState({
    isOpen: false,
    mode: "interview",
    application: null,
    candidate: null,
    job: null
  });

  const openWorkflowModal = (mode, application, candidate, job) => {
    setWorkflowModal({
      isOpen: true,
      mode,
      application,
      candidate,
      job
    });
  };

  useEffect(() => {
    setDraftDomains(registeredDomains);
    setDraftWeights(company?.matchWeights || DEFAULT_MATCH_WEIGHTS);
    if (selectedCategory !== "all" && !registeredDomains.includes(selectedCategory)) {
      setSelectedCategory("all");
    }
  }, [registeredDomains, selectedCategory, company?.matchWeights]);

  // Filter company requisitions by selected category tab
  const filteredJobs = useMemo(() => selectedCategory === "all"
    ? jobs
    : jobs.filter(j => j.categoryId === selectedCategory), [jobs, selectedCategory]);

  const countStage = (stage) => applications.filter(a => String(a.status || "applied").toLowerCase() === stage).length;

  // Selected job (fallback to first filtered job if current selection is invalid)
  const selectedJob = useMemo(() => {
    const found = filteredJobs.find(j => j.id === selectedJobId);
    return found || filteredJobs[0] || jobs[0] || null;
  }, [filteredJobs, selectedJobId, jobs]);

  const applicantById = useMemo(() => new Map(applicants.map(a => [a.id, a])), [applicants]);
  const jobById = useMemo(() => new Map(jobs.map(j => [j.id, j])), [jobs]);

  const corpusIdfMap = useMemo(
    () => buildCorpusIdfMap(jobs, applicants),
    [jobs, applicants]
  );

  // Build application-backed applicant rows strictly from Company -> Its Jobs -> Applications -> Applicants.
  // Category is always determined from the job applied for (app.jobCategoryId / job.categoryId), never candidate.categoryId.
  const evaluatedApplicationRows = useMemo(() => {
    const seenAppIds = new Set();
    const rows = [];
    for (const app of applications) {
      if (!app?.id || seenAppIds.has(app.id)) continue;
      seenAppIds.add(app.id);
      const candidate = applicantById.get(app.candidateId);
      const job = jobById.get(app.jobId);
      if (!candidate || !job) continue;

      const jobCategoryId = app.jobCategoryId || job.categoryId || "general";
      const evaluation = evaluateCandidateForJob(candidate, job, company?.matchWeights || null, corpusIdfMap);
      rows.push({
        application: app,
        candidate: {
          ...candidate,
          currentJobMetrics: evaluation.metrics,
          currentJobScore: evaluation.total,
          currentJobTier: evaluation.tier,
          currentJobBreakdown: evaluation.breakdown,
          currentJobBadge: evaluation.badgeColor,
          currentJobWeights: evaluation.weightsUsed,
          currentJobReasons: evaluation.reasons,
          currentJobTfidfSimilarity: evaluation.tfidfSimilarity,
          currentJobTfidfTerms: evaluation.tfidfMatchedTerms
        },
        job,
        jobCategoryId,
        jobCategoryName: getCategoryById(jobCategoryId).name,
        score: evaluation.total,
        reasons: evaluation.reasons
      });
    }
    return rows;
  }, [applications, applicantById, jobById, company?.matchWeights, corpusIdfMap]);

  // Apply category filter, status filter, search query, and sorting together
  const filteredApplicationRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = evaluatedApplicationRows.filter(row => {
      if (selectedCategory !== "all" && row.jobCategoryId !== selectedCategory) return false;
      if (statusFilter !== "all" && String(row.application.status || "").toLowerCase() !== statusFilter) return false;
      if (q) {
        const haystacks = [
          row.candidate.name,
          row.candidate.location,
          row.candidate.preferredRole,
          row.job.title,
          row.jobCategoryName,
          ...(Array.isArray(row.candidate.skills) ? row.candidate.skills : [])
        ]
          .filter(Boolean)
          .map(v => String(v).toLowerCase());
        if (!haystacks.some(text => text.includes(q))) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    if (sortBy === "newest") {
      sorted.sort((a, b) => new Date(b.application.createdAt || b.application.appliedAt || 0) - new Date(a.application.createdAt || a.application.appliedAt || 0));
    } else if (sortBy === "experience") {
      sorted.sort((a, b) => (Number(b.candidate.experienceYears) || 0) - (Number(a.candidate.experienceYears) || 0));
    } else if (sortBy === "name") {
      sorted.sort((a, b) => String(a.candidate.name || "").localeCompare(String(b.candidate.name || "")));
    } else {
      sorted.sort((a, b) => b.score - a.score);
    }

    return sorted.map((row, idx) => ({ ...row, rank: idx + 1 }));
  }, [evaluatedApplicationRows, selectedCategory, statusFilter, searchQuery, sortBy]);

  const displayedRows = useMemo(
    () => (showAllCandidates ? filteredApplicationRows : filteredApplicationRows.slice(0, 10)),
    [filteredApplicationRows, showAllCandidates]
  );

  // Scoped candidates & applications for Kanban / Compare / Bulk Hiring
  const categoryApplicants = useMemo(() => {
    const ids = new Set(filteredApplicationRows.map(r => r.candidate.id));
    return filteredApplicationRows
      .filter(r => {
        if (!ids.has(r.candidate.id)) return false;
        ids.delete(r.candidate.id);
        return true;
      })
      .map(r => r.candidate);
  }, [filteredApplicationRows]);

  const jobApplications = useMemo(() => {
    if (!selectedJob) return applications;
    return applications.filter(a => a.jobId === selectedJob.id);
  }, [applications, selectedJob]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError("");
    const trimmedEmail = loginEmail.trim();
    if (!trimmedEmail || !loginPassword) {
      setLoginError("Please enter both your company email and password.");
      return;
    }
    setIsLoggingIn(true);
    try {
      await onCompanyLogin?.(trimmedEmail, loginPassword);
      setLoginPassword("");
    } catch (err) {
      setLoginError(err.message || "Unable to sign in. Check your credentials and try again.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSaveDomains = async () => {
    if (draftDomains.length === 0) {
      setDomainSaveError("Select at least one domain before saving.");
      return;
    }
    setDomainSaveError("");
    setIsSavingDomains(true);
    try {
      await onUpdateCompanyDomains?.(draftDomains);
      setIsManageDomainsOpen(false);
    } catch (err) {
      setDomainSaveError(err.message || "Could not update domains.");
    } finally {
      setIsSavingDomains(false);
    }
  };

  const handleSaveWeights = async (weightsToSave) => {
    const total = weightsToSave
      ? Object.values(weightsToSave).reduce((sum, v) => sum + (Number(v) || 0), 0)
      : 100;
    if (weightsToSave && total <= 0) {
      setWeightsSaveError("At least one factor weight must be greater than 0.");
      return;
    }
    setWeightsSaveError("");
    setIsSavingWeights(true);
    try {
      const payload = weightsToSave ? normalizeWeightsTo100(weightsToSave) : null;
      await onUpdateCompanyWeights?.(payload);
      setIsManageWeightsOpen(false);
    } catch (err) {
      setWeightsSaveError(err.message || "Could not update AI match priorities.");
    } finally {
      setIsSavingWeights(false);
    }
  };

  const handleRunAnalysis = () => {
    setIsAnalyzing(true);
    setTimeout(() => {
      setIsAnalyzing(false);
      const topRow = filteredApplicationRows[0];
      if (topRow) {
        onNotify(`AI Recalibrated! Top Applicant: ${topRow.candidate.name} (${topRow.score}% for ${topRow.job.title}).`);
      } else {
        onNotify("No applicants yet to recalibrate for this selection.");
      }
    }, 400);
  };

  const handleToggleSelectApplication = (appId) => {
    setSelectedApplicationIds(prev => 
      prev.includes(appId) ? prev.filter(item => item !== appId) : [...prev, appId]
    );
  };

  const handleSelectAllApplications = () => {
    setSelectedApplicationIds(displayedRows.map(r => r.application.id));
  };

  const handleClearSelection = () => {
    setSelectedApplicationIds([]);
  };

  const handleBulkAction = async (appIds, status) => {
    if (!onBulkApplicationsUpdate) return;
    if (appIds.length === 0) {
      onNotify("Select at least one applicant application first.");
      return;
    }
    await onBulkApplicationsUpdate([...new Set(appIds)], status);
    onNotify(`Bulk updated ${appIds.length} application(s) to stage: "${status.toUpperCase()}".`);
    handleClearSelection();
  };

  const handleExportCandidatesCSV = () => {
    const csvData = filteredApplicationRows.map(row => ({
      application_id: row.application.id,
      candidate_id: row.candidate.id,
      name: row.candidate.name,
      job_title: row.job.title,
      job_category: row.jobCategoryName,
      location: row.candidate.location,
      experience_years: row.candidate.experienceYears,
      match_score: `${row.score}%`,
      application_status: row.application.status
    }));
    const csv = generateCSV(csvData);
    triggerFileDownload(csv, `applicants_${company?.name?.replace(/\s+/g, '_') || 'company'}_${Date.now()}.csv`);
    onNotify("Exported company applicants to CSV!");
  };

  const catConfig = getCategoryById(selectedJob?.categoryId || registeredDomains[0]);

  if (!company) {
    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-blue-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-indigo-300 text-xs font-semibold tracking-wide uppercase mb-1">
              <span>Corporate Enterprise Workspace</span>
              <span>•</span>
              <span>Company Portal</span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">AI Multi-Category Workforce & Hiring Pipeline</h1>
            <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
              Sign in with your registered company account or create a new company profile to post domain-authorized jobs and review only your applicants.
            </p>
          </div>
          {onOpenCompanyModal && (
            <button
              type="button"
              onClick={onOpenCompanyModal}
              className="px-4 py-2.5 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-xl shadow-lg shadow-blue-500/30 transition-all flex items-center space-x-1.5 text-xs cursor-pointer self-start md:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Register New Company</span>
            </button>
          )}
        </div>

        <div className="max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-slate-900 text-base">Company Sign In</h2>
                <p className="text-xs text-slate-500">Access your company&apos;s jobs, registered domains, and applicants</p>
              </div>
            </div>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
              backendConnected ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-amber-50 text-amber-700 border border-amber-200"
            }`}>
              {backendConnected ? "API Ready" : "API Offline"}
            </span>
          </div>

          {!backendConnected && (
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>Backend API is not reachable right now. Ensure the backend server is running on port 5000 before signing in.</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} noValidate className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Company Account Email *</label>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="e.g. hiring@company.com"
                value={loginEmail}
                onChange={(e) => {
                  setLoginEmail(e.target.value);
                  if (loginError) setLoginError("");
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Password *</label>
              <div className="relative">
                <input
                  type={showLoginPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value);
                    if (loginError) setLoginError("");
                  }}
                  className="w-full px-3 py-2 pr-9 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label={showLoginPassword ? "Hide password" : "Show password"}
                >
                  {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {loginError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{loginError}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <button
                type="submit"
                disabled={isLoggingIn}
                className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>{isLoggingIn ? "Signing In..." : "Sign In to Company Dashboard"}</span>
              </button>
              {onOpenCompanyModal && (
                <button
                  type="button"
                  onClick={onOpenCompanyModal}
                  className="px-4 py-2.5 border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-xl font-semibold cursor-pointer"
                >
                  Register Company
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Backend Status Alert if Offline */}
      {!backendConnected && (
        <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-amber-900 text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            <span><strong>Demo Mode Active:</strong> Backend API is offline on localhost:5000. Changes are stored in local demonstration memory.</span>
          </div>
          <span className="text-[11px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">Local Cache</span>
        </div>
      )}

      {isLoadingCompanyDashboard && (
        <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-800 text-xs flex items-center space-x-2">
          <div className="w-3.5 h-3.5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <span>Synchronizing company jobs, registered domains, and applicants from database...</span>
        </div>
      )}

      {companyDashboardError && !isLoadingCompanyDashboard && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{companyDashboardError}</span>
          </div>
          {onRefreshCompanyDashboard && (
            <button
              type="button"
              onClick={() => onRefreshCompanyDashboard().catch(() => {})}
              className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-semibold flex items-center gap-1 cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {/* Enterprise Header Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-indigo-300 text-xs font-semibold tracking-wide uppercase mb-1">
            <span>Corporate Enterprise Workspace</span>
            <span>•</span>
            <span>{company.name}</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">AI Multi-Category Workforce & Hiring Pipeline</h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
            Manage requisitions within your registered domains, track applicants by applied job category, and execute hiring with digital workforce agreements.
          </p>
          <div className="flex flex-wrap items-center gap-1.5 mt-3">
            {registeredDomains.map(domainId => (
              <span
                key={domainId}
                className="px-2 py-0.5 rounded-md bg-white/10 border border-white/20 text-[11px] font-medium text-indigo-100"
              >
                {getCategoryById(domainId).name}
              </span>
            ))}
          </div>
        </div>

        {/* Action Buttons Toolbar: Primary + Attendance + Domain Settings + Sign Out + More Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button 
            type="button"
            onClick={onOpenJobModal}
            className="px-3.5 py-2 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-xl shadow-lg shadow-blue-500/30 transition-all flex items-center space-x-1.5 text-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Post New Gig</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAttendanceOpen(true)}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-medium flex items-center space-x-1.5 transition-all border border-slate-700 cursor-pointer"
            title="Track daily shift attendance"
          >
            <CalendarCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Attendance Logs</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDraftDomains(registeredDomains);
              setDomainSaveError("");
              setIsManageDomainsOpen(!isManageDomainsOpen);
              setIsManageWeightsOpen(false);
            }}
            className="px-3 py-2 bg-indigo-800/90 hover:bg-indigo-700 text-white rounded-xl text-xs font-medium flex items-center space-x-1.5 transition-all border border-indigo-600/60 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-200" />
            <span>Manage Domains</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDraftWeights(company?.matchWeights || DEFAULT_MATCH_WEIGHTS);
              setWeightsSaveError("");
              setIsManageWeightsOpen(!isManageWeightsOpen);
              setIsManageDomainsOpen(false);
            }}
            className="px-3 py-2 bg-purple-800/90 hover:bg-purple-700 text-white rounded-xl text-xs font-medium flex items-center space-x-1.5 transition-all border border-purple-500/60 cursor-pointer"
          >
            <BrainCircuit className="w-3.5 h-3.5 text-purple-200" />
            <span>AI Match Priorities</span>
          </button>

          <button
            type="button"
            onClick={onCompanyLogout}
            className="px-3 py-2 bg-slate-800/80 hover:bg-rose-700 text-slate-200 hover:text-white rounded-xl text-xs font-medium flex items-center space-x-1.5 transition-all border border-slate-700 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>

          {/* More Actions Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsMoreActionsOpen(!isMoreActionsOpen)}
              className="px-3 py-2 bg-indigo-900/80 hover:bg-indigo-800 text-white rounded-xl text-xs font-medium flex items-center space-x-1.5 transition-all border border-indigo-700/60 cursor-pointer"
            >
              <span>More Actions</span>
              <ChevronDown className="w-3.5 h-3.5 text-indigo-300" />
            </button>

            {isMoreActionsOpen && (
              <div 
                className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-2xl border border-slate-200 py-1.5 z-50 text-slate-800 animate-in fade-in duration-100"
                onClick={() => setIsMoreActionsOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setIsJobImportOpen(true)}
                  className="w-full text-left px-3.5 py-2 text-xs hover:bg-slate-50 flex items-center space-x-2 text-slate-700 hover:text-indigo-600 font-medium cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Bulk Post Jobs (CSV)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsWorkerImportOpen(true)}
                  className="w-full text-left px-3.5 py-2 text-xs hover:bg-slate-50 flex items-center space-x-2 text-slate-700 hover:text-indigo-600 font-medium cursor-pointer"
                >
                  <UploadCloud className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Bulk Onboard Talent (CSV)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsBulkHiringOpen(true)}
                  className="w-full text-left px-3.5 py-2 text-xs hover:bg-slate-50 flex items-center space-x-2 text-slate-700 hover:text-emerald-600 font-medium cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Bulk Hiring Quotas</span>
                </button>

                {onOpenCompare && (
                  <button
                    type="button"
                    onClick={() => onOpenCompare(categoryApplicants, selectedJob)}
                    className="w-full text-left px-3.5 py-2 text-xs hover:bg-slate-50 flex items-center space-x-2 text-slate-700 hover:text-indigo-600 font-medium cursor-pointer"
                  >
                    <Scale className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Compare Candidates</span>
                  </button>
                )}

                <div className="border-t border-slate-100 my-1"></div>

                <button
                  type="button"
                  onClick={handleExportCandidatesCSV}
                  className="w-full text-left px-3.5 py-2 text-xs hover:bg-slate-50 flex items-center space-x-2 text-slate-700 hover:text-slate-900 font-medium cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-slate-400" />
                  <span>Export Applicants (CSV)</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Company Domain Settings Panel */}
      {isManageDomainsOpen && (
        <div className="bg-white p-5 rounded-2xl border border-indigo-200 shadow-sm space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Update Registered Workforce Domains</h3>
              <p className="text-slate-500 text-xs">Job posting and applicant category filters follow these selected domains.</p>
            </div>
            <button
              type="button"
              onClick={() => setIsManageDomainsOpen(false)}
              className="text-slate-400 hover:text-slate-600 font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>
          <DomainMultiSelect
            selectedDomains={draftDomains}
            onChange={(next) => {
              setDraftDomains(next);
              if (next.length > 0) setDomainSaveError("");
            }}
            errorMessage={domainSaveError}
          />
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsManageDomainsOpen(false)}
              className="px-3.5 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSavingDomains}
              onClick={handleSaveDomains}
              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg font-semibold cursor-pointer"
            >
              {isSavingDomains ? "Saving..." : "Save Domains"}
            </button>
          </div>
        </div>
      )}

      {/* Company Custom AI Match Priorities Panel */}
      {isManageWeightsOpen && (
        <div className="bg-white p-5 rounded-2xl border border-purple-200 shadow-sm space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Customize Company AI Match Engine Priorities</h3>
              <p className="text-slate-500 text-xs">Adjust how strongly Skills, Experience, Location, Availability, Rating, and Past Performance score your applicants.</p>
            </div>
            <button
              type="button"
              onClick={() => setIsManageWeightsOpen(false)}
              className="text-slate-400 hover:text-slate-600 font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>
          <MatchWeightsEditor
            weights={draftWeights}
            onChange={(next) => {
              setDraftWeights(next);
              setWeightsSaveError("");
            }}
            errorMessage={weightsSaveError}
          />
          <div className="flex flex-wrap justify-between items-center gap-2 pt-1">
            <button
              type="button"
              disabled={isSavingWeights}
              onClick={() => handleSaveWeights(null)}
              className="px-3.5 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
            >
              Use Category Defaults
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIsManageWeightsOpen(false)}
                className="px-3.5 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSavingWeights}
                onClick={() => handleSaveWeights(draftWeights)}
                className="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white rounded-lg font-semibold cursor-pointer"
              >
                {isSavingWeights ? "Saving..." : "Save AI Priorities"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Category Filter Pills (Strictly Registered Company Domains) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs select-none">
        <button
          type="button"
          onClick={() => {
            setSelectedCategory("all");
            setSelectedApplicationIds([]);
          }}
          className={`px-3 py-1.5 rounded-full font-semibold whitespace-nowrap transition-all cursor-pointer ${
            selectedCategory === "all"
              ? "bg-slate-900 text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          All Applicants ({stats.totalApplicants ?? applications.length})
        </button>

        {registeredDomains.map(domainId => {
          const cat = getCategoryById(domainId);
          const catApplicantCount = stats.categoryApplicantCounts?.[domainId] || 0;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.id);
                setSelectedApplicationIds([]);
              }}
              className={`px-3 py-1.5 rounded-full font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                selectedCategory === cat.id
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
              }`}
            >
              <span>{cat.name}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                selectedCategory === cat.id ? "bg-indigo-800 text-white" : "bg-slate-100 text-slate-700"
              }`}>
                {catApplicantCount}
              </span>
            </button>
          );
        })}
      </div>

      {/* View Switcher Tabs Bar */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        {/* Switch View Buttons */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveView("leaderboard")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeView === "leaderboard"
                ? "bg-white text-indigo-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Applicants Leaderboard</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView("kanban")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeView === "kanban"
                ? "bg-white text-indigo-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Kanban className="w-3.5 h-3.5 text-indigo-600" />
            <span>Drag-and-Drop Kanban Board</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView("bulk_quota")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeView === "bulk_quota"
                ? "bg-white text-indigo-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Users className="w-3.5 h-3.5 text-emerald-600" />
            <span>Bulk Quota Hiring ({selectedJob?.requiredCount || 5} Req.)</span>
          </button>
        </div>

        {/* Secondary Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {activeView === "leaderboard" && (
            <>
              <button
                type="button"
                onClick={() => onOpenCompare && onOpenCompare(categoryApplicants, selectedJob)}
                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all border border-indigo-200 cursor-pointer shadow-xs"
              >
                <Scale className="w-3.5 h-3.5 text-indigo-600" />
                <span>Compare Candidates</span>
              </button>

              <button
                type="button"
                onClick={handleRunAnalysis}
                disabled={isAnalyzing}
                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-xs cursor-pointer"
              >
                <BrainCircuit className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
                <span>{isAnalyzing ? "Recalibrating..." : "⚡ Re-calculate AI"}</span>
              </button>
            </>
          )}

          {activeView === "bulk_quota" && (
            <button
              type="button"
              onClick={() => setIsBulkHiringOpen(true)}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all shadow-xs cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Launch Bulk AI Hiring</span>
            </button>
          )}
        </div>
      </div>

      {/* Company-level statistics & hiring funnel */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3">
        {[
          ["Total Jobs", stats.totalJobs ?? jobs.length],
          ["Total Applicants", stats.totalApplicants ?? applications.length],
          ["Shortlisted", countStage("shortlisted")],
          ["Interview", countStage("interview")],
          ["Selected", countStage("selected")],
          ["Offers Sent", countStage("offer_sent")],
          ["Hired", countStage("hired")],
          ["Rejected", countStage("rejected")]
        ].map(([label, value]) => (
          <div key={label} className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-slate-500 text-xs font-medium">{label}</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{value}</div>
          </div>
        ))}
      </div>

      {/* Category-wise job and applicant counts for registered domains */}
      {registeredDomains.length > 0 && (
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Category-Wise Company Breakdown</h2>
            <span className="text-[11px] text-slate-500">{stats.uniqueApplicants ?? applicants.length} unique applicant(s)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {registeredDomains.map(domainId => {
              const cat = getCategoryById(domainId);
              const jobCount = stats.categoryJobCounts?.[domainId] || 0;
              const appCount = stats.categoryApplicantCounts?.[domainId] || 0;
              return (
                <div key={domainId} className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 text-xs space-y-1">
                  <div className="font-semibold text-slate-800 truncate">{cat.name}</div>
                  <div className="flex justify-between text-[11px] text-slate-600">
                    <span>Jobs: <strong className="text-slate-900">{jobCount}</strong></span>
                    <span>Applicants: <strong className="text-indigo-700">{appCount}</strong></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Search, Status Filter & Sorting Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search applicants by name, skill, location, or job..."
            className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg bg-white font-medium text-slate-700"
        >
          <option value="all">All Statuses</option>
          <option value="applied">Applied</option>
          <option value="shortlisted">Shortlisted</option>
          <option value="interview">Interview</option>
          <option value="selected">Selected</option>
          <option value="offer_sent">Offer Sent</option>
          <option value="hired">Hired</option>
          <option value="rejected">Rejected</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg bg-white font-medium text-slate-700"
        >
          <option value="score">Sort by AI Match Score</option>
          <option value="newest">Sort by Newest Applied</option>
          <option value="experience">Sort by Experience</option>
          <option value="name">Sort by Applicant Name</option>
        </select>
      </div>

      {/* VIEW 1: Leaderboard & AI Matching */}
      {activeView === "leaderboard" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left Column: Job Overview & Project Attachments */}
          <div className="lg:col-span-1 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">Selected Requisition</h3>
              <span className="px-2 py-0.5 text-[11px] font-semibold bg-emerald-50 text-emerald-700 rounded-md">
                {filteredJobs.length} Available
              </span>
            </div>

            {/* Job Dropdown Selector */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Switch Requisition to Rank</label>
              <select 
                value={selectedJob?.id}
                onChange={(e) => {
                  setSelectedJobId(e.target.value);
                  const found = jobs.find(j => j.id === e.target.value);
                  onNotify(`Switched to "${found?.title}". AI recalculated candidate match.`);
                }}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-xl bg-white font-medium focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              >
                {filteredJobs.map(j => (
                  <option key={j.id} value={j.id}>{j.title} ({j.company})</option>
                ))}
              </select>
            </div>

            {selectedJob && (
              <div className="space-y-4 pt-1">
                <div>
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                      {catConfig.name}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                      Quota: {selectedJob.requiredCount || 1} Associates
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-900 text-base">{selectedJob.title}</h4>
                  <p className="text-slate-500 text-xs mt-0.5">{selectedJob.company} • {selectedJob.duration}</p>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Wage / Budget:</span>
                    <span className="font-bold text-slate-800">{selectedJob.stipend}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Experience Needed:</span>
                    <span className="font-medium text-slate-800">{selectedJob.experienceRequired}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Location:</span>
                    <span className="font-medium text-slate-800">{selectedJob.location}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Shift / Hours:</span>
                    <span className="font-medium text-slate-800">{selectedJob.shift || "Day Shift"}</span>
                  </div>
                </div>

                {/* AI Skill Extraction Box */}
                <div className="p-3.5 bg-indigo-50/70 border border-indigo-100 rounded-xl space-y-2">
                  <div className="flex items-center space-x-1.5 text-indigo-900 font-semibold text-xs">
                    <BrainCircuit className="w-4 h-4 text-indigo-600" />
                    <span>Target Requisition Skills</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedJob.skillsRequired.map((skill, i) => (
                      <span key={i} className="px-2 py-0.5 bg-white text-indigo-700 border border-indigo-200 rounded text-[11px] font-medium">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Project Attachments (D&D Requisition Files) */}
                {selectedJob.attachments && selectedJob.attachments.length > 0 && (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                      <Paperclip className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Project Attachments ({selectedJob.attachments.length})</span>
                    </div>
                    <div className="space-y-1">
                      {selectedJob.attachments.map((att, i) => (
                        <div key={i} className="flex items-center justify-between text-[11px] p-1.5 bg-white rounded border border-slate-200">
                          <span className="truncate text-slate-700 font-medium">{att.name}</span>
                          <span className="text-slate-400 shrink-0 ml-2">{att.size}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Dynamic Category or Company Custom Weights Notice */}
                <div className="border border-slate-100 rounded-xl p-3 bg-slate-50/70 text-[11px] text-slate-600 space-y-1.5">
                  <div className="font-semibold text-slate-700 flex items-center justify-between">
                    <span>{company?.matchWeights ? "Company Custom AI Weights:" : "Category 6-Factor Weights:"}</span>
                    <span className="text-indigo-600 font-bold">{company?.matchWeights ? "Custom" : catConfig.shortName}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
                    <div>• Skills: <span className="font-bold text-indigo-600">{(company?.matchWeights?.skills ?? catConfig.weights?.skills) ?? 30}%</span></div>
                    <div>• Experience: <span className="font-bold text-indigo-600">{(company?.matchWeights?.experience ?? catConfig.weights?.experience) ?? 20}%</span></div>
                    <div>• Location: <span className="font-bold text-indigo-600">{(company?.matchWeights?.location ?? catConfig.weights?.location) ?? 15}%</span></div>
                    <div>• Availability: <span className="font-bold text-indigo-600">{(company?.matchWeights?.availability ?? catConfig.weights?.availability) ?? 15}%</span></div>
                    <div>• Rating: <span className="font-bold text-indigo-600">{(company?.matchWeights?.rating ?? catConfig.weights?.rating) ?? 10}%</span></div>
                    <div>• Past Perf: <span className="font-bold text-indigo-600">{(company?.matchWeights?.pastPerf ?? catConfig.weights?.pastPerf) ?? 10}%</span></div>
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* Right Column: Company Applicants List (Scoped to Company Applications) */}
          <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                    {selectedCategory === "all"
                      ? "All Company Applicants"
                      : `${getCategoryById(selectedCategory).name} Applicants`}
                  </h3>
                  <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-md">
                    {displayedRows.length} of {filteredApplicationRows.length} Applications
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Showing only candidates who applied to <strong className="text-slate-700">{company.name}</strong>&apos;s posted jobs
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={handleSelectAllApplications}
                  className="text-[11px] text-slate-600 hover:text-indigo-600 font-semibold px-2 py-1 rounded hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Select All
                </button>

                {filteredApplicationRows.length > 10 && (
                  <button
                    type="button"
                    onClick={() => setShowAllCandidates(!showAllCandidates)}
                    className="text-[11px] text-indigo-600 hover:text-indigo-800 font-semibold px-2 py-1 rounded hover:bg-indigo-50 transition-colors cursor-pointer"
                  >
                    {showAllCandidates ? "Show Top 10" : `View All (${filteredApplicationRows.length})`}
                  </button>
                )}
              </div>
            </div>

            {/* Application-backed Applicant Cards */}
            <div className="space-y-3">
              {displayedRows.length === 0 ? (
                <div className="p-8 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50 text-xs text-slate-500 space-y-2">
                  <p className="font-semibold text-slate-700">No applicants found for this selection.</p>
                  <p>Candidates appear here only after submitting an application to one of {company.name}&apos;s jobs.</p>
                </div>
              ) : displayedRows.map((row) => {
                const cand = row.candidate;
                const app = row.application;
                const rowJob = row.job;
                const isHired = hiredCandidateIds.includes(cand.id) || String(app.status || "").toLowerCase() === "hired";
                const isSelected = selectedApplicationIds.includes(app.id);
                const score = row.score || 85;
                const rank = row.rank || 1;

                const jobSkills = (rowJob?.skillsRequired || []).map(s => s.toLowerCase());
                const matchedCount = (cand.skills || []).filter(s => jobSkills.some(js => js.includes(s.toLowerCase()) || s.toLowerCase().includes(js))).length;

                return (
                  <div 
                    key={app.id}
                    className={`p-4 border rounded-xl transition-all bg-white ${
                      isSelected
                        ? "border-indigo-500 bg-indigo-50/40 shadow-xs"
                        : rank === 1 
                        ? 'border-indigo-300 ring-2 ring-indigo-50 shadow-sm' 
                        : 'border-slate-200 hover:border-indigo-200'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      
                      {/* Left: Info */}
                      <div className="flex items-start space-x-3">
                        {/* Checkbox for Bulk Management */}
                        <div className="pt-2">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelectApplication(app.id)}
                            className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                          />
                        </div>

                        <div className={`w-11 h-11 rounded-full border flex items-center justify-center font-bold text-sm shrink-0 ${
                          rank === 1 
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' 
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}>
                          {cand.avatar || cand.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h4 className="font-bold text-slate-900 text-sm">{cand.name}</h4>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              rank === 1 
                                ? 'bg-indigo-600 text-white' 
                                : rank <= 3 
                                ? 'bg-blue-100 text-blue-800' 
                                : 'bg-slate-100 text-slate-600'
                            }`}>
                              Rank #{rank}
                            </span>
                            <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded text-[10px] font-semibold">
                              {row.jobCategoryName}
                            </span>
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-semibold capitalize">
                              {String(app.status || "applied").replaceAll("_", " ")}
                            </span>
                            {cand.candidateReference && (
                              <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded text-[10px] font-semibold flex items-center">
                                <CheckCircle className="w-2.5 h-2.5 mr-0.5" />
                                {cand.candidateReference}
                              </span>
                            )}
                            {isHired && (
                              <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded text-[10px]">
                                Hired ✓
                              </span>
                            )}
                          </div>
                          
                          <p className="text-xs text-slate-500 mt-0.5">
                            Applied for <strong className="text-slate-700">{rowJob.title}</strong> • {cand.preferredRole || cand.education} • {cand.location} • {cand.experienceYears ?? 0} yrs exp
                          </p>

                          {/* Skills tags with matching indicator */}
                          <div className="flex flex-wrap gap-1 mt-2">
                            {(cand.skills || []).map((s, i) => {
                              const isMatch = jobSkills.some(js => js.includes(s.toLowerCase()) || s.toLowerCase().includes(js));
                              return (
                                <span 
                                  key={i} 
                                  className={`text-[10px] px-2 py-0.5 rounded font-medium flex items-center space-x-0.5 ${
                                    isMatch 
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 font-semibold' 
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {isMatch && <span className="text-emerald-600 mr-0.5">✓</span>}
                                  <span>{s}</span>
                                </span>
                              );
                            })}
                          </div>

                          {/* Explainable AI (XAI) Quick Insight Callout */}
                          <div className="mt-2 flex items-center space-x-1.5 text-[11px] text-indigo-700 bg-indigo-50/70 px-2 py-0.5 rounded-md border border-indigo-100">
                            <BrainCircuit className="w-3 h-3 text-indigo-600 shrink-0" />
                            <span>
                              <strong>XAI Attribution:</strong> Matched {matchedCount}/{jobSkills.length || 1} skills • {cand.location} location fit • {cand.rating ? `${cand.rating}⭐ trust score` : "New profile"}
                            </span>
                          </div>

                          {/* Interview & Offer Negotiation Live Status Callout */}
                          {(app.interviewDetails || app.offerDetails) && (
                            <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                              {app.interviewDetails && (
                                <div className={`px-2 py-1 rounded-md border ${
                                  app.interviewDetails.state === "negotiating"
                                    ? "bg-amber-50 border-amber-200 text-amber-900"
                                    : app.interviewDetails.state === "confirmed"
                                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                                      : app.interviewDetails.state === "declined"
                                        ? "bg-rose-50 border-rose-200 text-rose-800"
                                        : "bg-blue-50 border-blue-200 text-blue-800"
                                }`}>
                                  <strong>Interview:</strong>{" "}
                                  {app.interviewDetails.state === "invite_sent" && "Invite sent (awaiting candidate accept/decline)"}
                                  {app.interviewDetails.state === "invite_accepted" && "Candidate accepted invite — set time & place"}
                                  {app.interviewDetails.state === "slot_sent" && `Slot sent: ${app.interviewDetails.date} ${app.interviewDetails.time} (${app.interviewDetails.place || app.interviewDetails.mode})`}
                                  {app.interviewDetails.state === "negotiating" && `Reschedule requested: ${app.interviewDetails.candidateProposal?.date || "Flexible"} ${app.interviewDetails.candidateProposal?.time || ""} ${app.interviewDetails.candidateProposal?.note ? `— "${app.interviewDetails.candidateProposal.note}"` : ""}`}
                                  {app.interviewDetails.state === "confirmed" && `Confirmed: ${app.interviewDetails.date} at ${app.interviewDetails.time} (${app.interviewDetails.place || app.interviewDetails.mode})`}
                                  {app.interviewDetails.state === "declined" && "Declined by candidate"}
                                </div>
                              )}
                              {app.offerDetails && (
                                <div className={`px-2 py-1 rounded-md border ${
                                  app.offerDetails.state === "negotiating"
                                    ? "bg-amber-50 border-amber-200 text-amber-900"
                                    : app.offerDetails.state === "accepted"
                                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                                      : app.offerDetails.state === "declined"
                                        ? "bg-rose-50 border-rose-200 text-rose-800"
                                        : "bg-violet-50 border-violet-200 text-violet-800"
                                }`}>
                                  <strong>Offer:</strong>{" "}
                                  {app.offerDetails.state === "offer_sent" && `Sent (${app.offerDetails.stipend} • Joining ${app.offerDetails.joiningDate || "TBD"})`}
                                  {app.offerDetails.state === "negotiating" && `Negotiating: wants ${app.offerDetails.candidateProposal?.stipend || app.offerDetails.stipend}${app.offerDetails.candidateProposal?.joiningDate ? `, Joining ${app.offerDetails.candidateProposal.joiningDate}` : ""}${app.offerDetails.candidateProposal?.note ? ` — "${app.offerDetails.candidateProposal.note}"` : ""}`}
                                  {app.offerDetails.state === "accepted" && `Accepted (${app.offerDetails.stipend})`}
                                  {app.offerDetails.state === "declined" && "Offer declined"}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right: Match Score & Action Buttons */}
                      <div className="flex md:flex-col items-center md:items-end justify-between md:justify-center border-t md:border-t-0 pt-2 md:pt-0">
                        <div className="text-right">
                          <span className="text-[11px] text-slate-400 font-medium">AI Match Score</span>
                          <div className={`text-2xl font-black ${
                            score >= 88 ? 'text-emerald-600' : score >= 78 ? 'text-indigo-600' : 'text-slate-700'
                          }`}>
                            {score}%
                          </div>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-2 justify-end">
                          <button 
                            type="button"
                            onClick={() => onInspectCandidate(cand, rowJob)}
                            className="px-3 py-1.5 text-xs bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 rounded-lg font-semibold flex items-center space-x-1 cursor-pointer transition-colors"
                            title="Inspect candidate 6-factor score explanation"
                          >
                            <BrainCircuit className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Explain Match</span>
                          </button>

                          {!isHired && String(app.status || "").toLowerCase() === "applied" && onApplicationStatusChange && (
                            <button
                              type="button"
                              onClick={() => onApplicationStatusChange(app.id, "shortlisted")}
                              className="px-3 py-1.5 text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg font-semibold cursor-pointer transition-colors"
                            >
                              Shortlist
                            </button>
                          )}

                          {!isHired && String(app.status || "").toLowerCase() !== "offer_sent" && (
                            <button
                              type="button"
                              onClick={() => openWorkflowModal("interview", app, cand, rowJob)}
                              className={`px-3 py-1.5 text-xs rounded-lg font-semibold cursor-pointer transition-colors border ${
                                app.interviewDetails?.state === "negotiating" || app.interviewDetails?.state === "invite_accepted"
                                  ? "bg-amber-500 hover:bg-amber-600 text-white border-amber-500"
                                  : "bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200"
                              }`}
                            >
                              {app.interviewDetails?.state === "negotiating"
                                ? "Review Reschedule"
                                : app.interviewDetails?.state === "invite_accepted"
                                  ? "Set Time & Place"
                                  : app.interviewDetails
                                    ? "Update Interview"
                                    : "Interview Invite"}
                            </button>
                          )}

                          {isHired ? (
                            <button
                              type="button"
                              onClick={() => onOpenSmartContract && onOpenSmartContract(cand, rowJob)}
                              className="px-3 py-1.5 text-xs bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100 rounded-lg font-bold flex items-center space-x-1 cursor-pointer transition-colors"
                            >
                              <FileText className="w-3.5 h-3.5 text-emerald-600" />
                              <span>View Agreement</span>
                            </button>
                          ) : (
                            (() => {
                              const statusLower = String(app.status || "").toLowerCase();
                              const canManageOffer =
                                statusLower === "selected" ||
                                statusLower === "offer_sent" ||
                                (statusLower === "interview" && app.interviewDetails?.state === "confirmed");
                              return (
                                <button
                                  type="button"
                                  disabled={!canManageOffer}
                                  title={canManageOffer ? "Send or negotiate job offer" : "Candidate must confirm interview time & place before sending an offer"}
                                  onClick={() => canManageOffer && openWorkflowModal("offer", app, cand, rowJob)}
                                  className={`px-3.5 py-1.5 text-xs rounded-lg font-bold shadow-xs transition-colors ${
                                    !canManageOffer
                                      ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                                      : app.offerDetails?.state === "negotiating"
                                        ? "bg-violet-600 hover:bg-violet-700 text-white cursor-pointer"
                                        : "bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
                                  }`}
                                >
                                  {app.offerDetails?.state === "negotiating"
                                    ? "Review Offer Negotiation"
                                    : statusLower === "offer_sent"
                                      ? "Edit / Counter Offer"
                                      : "Send Offer"}
                                </button>
                              );
                            })()
                          )}
                        </div>
                      </div>

                    </div>
                  </div>
                );
              })}
            </div>

          </div>

        </div>
      )}

      {/* VIEW 2: Kanban Pipeline (HTML5 Drag and Drop across all company gigs & stages) */}
      {activeView === "kanban" && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <CandidateKanban
            candidates={applicants}
            jobs={filteredJobs}
            customWeights={company?.matchWeights || null}
            applications={filteredApplicationRows.map(row => ({
              ...row.application,
              candidate: row.candidate,
              job: row.job,
              jobCategoryId: row.jobCategoryId,
              jobTitle: row.job.title,
              score: row.score
            }))}
            selectedJob={selectedJob}
            onStatusChange={async (appId, newStatus) => {
              if (onApplicationStatusChange) {
                await onApplicationStatusChange(appId, newStatus);
              }
            }}
            onOpenWorkflowModal={(mode, app, cand, job) => openWorkflowModal(mode, app, cand, job)}
            onBlockedMove={(reason) => onNotify && onNotify(reason)}
            onViewCandidateDetails={(cand, job) => onInspectCandidate(cand, job || selectedJob)}
            onGenerateContract={(cand, job) => {
              if (onOpenSmartContract) onOpenSmartContract(cand, job || selectedJob);
            }}
          />
        </div>
      )}

      {/* VIEW 3: Bulk Quota Requisitions & Fast Hiring */}
      {activeView === "bulk_quota" && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Bulk Workforce Quotas & AI Multi-Candidate Fulfillment
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Fulfill bulk requirements (e.g. 10 Sanitation Associates, 5 Electricians) with a single click and milestone-based agreement generation.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsBulkHiringOpen(true)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all shadow-sm cursor-pointer"
              >
                <Users className="w-4 h-4" />
                <span>Launch Bulk AI Hiring For Current Job</span>
              </button>
            </div>

            {/* Quota Progress Cards for all jobs in category */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredJobs.map(j => {
                const required = j.requiredCount || 1;
                const hired = j.hiredCount || 0;
                const percent = Math.min(100, Math.round((hired / required) * 100));
                const cat = getCategoryById(j.categoryId);

                return (
                  <div key={j.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                        {cat.name}
                      </span>
                      <span className="text-xs font-bold text-slate-800">
                        {hired} / {required} Hired
                      </span>
                    </div>

                    <div>
                      <h4 className="text-xs font-bold text-slate-900">{j.title}</h4>
                      <p className="text-[11px] text-slate-500">{j.company} • {j.location}</p>
                    </div>

                    {/* Quota Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] text-slate-500 font-medium">
                        <span>Fulfillment Quota</span>
                        <span>{percent}%</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                        <div 
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            percent >= 100 ? "bg-emerald-500" : "bg-indigo-600"
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-700">{j.stipend}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedJobId(j.id);
                          setIsBulkHiringOpen(true);
                        }}
                        className="px-2.5 py-1 text-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold transition-colors cursor-pointer"
                      >
                        Bulk Match ({required})
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Floating Bulk Action Toolbar (when applications are checked) */}
      <BulkActionToolbar
        selectedIds={selectedApplicationIds}
        totalCandidates={displayedRows.length}
        onClearSelection={handleClearSelection}
        onSelectAll={handleSelectAllApplications}
        onBulkAction={handleBulkAction}
        onCompare={() => {
          const selectedAppSet = new Set(selectedApplicationIds);
          const selectedCands = filteredApplicationRows
            .filter(r => selectedAppSet.has(r.application.id))
            .map(r => r.candidate);
          if (onOpenCompare && selectedCands.length >= 2) {
            onOpenCompare(selectedCands, selectedJob);
          }
        }}
      />

      {/* Bulk Worker Import Modal */}
      <BulkWorkerImportModal
        isOpen={isWorkerImportOpen}
        onClose={() => setIsWorkerImportOpen(false)}
        existingCandidates={applicants}
        onImportSuccess={(newWorkers) => {
          if (onWorkerImportSuccess) onWorkerImportSuccess(newWorkers);
          onNotify(`Successfully bulk registered ${newWorkers.length} talent profiles via CSV!`);
        }}
      />

      {/* Bulk Job Posting Modal */}
      <BulkJobPostingModal
        isOpen={isJobImportOpen}
        onClose={() => setIsJobImportOpen(false)}
        onJobsImported={(newJobs) => {
          if (onJobsImported) onJobsImported(newJobs);
          onNotify(`Successfully published ${newJobs.length} new workforce requisitions via CSV!`);
        }}
      />

      {/* Bulk Hiring Quota Modal */}
      <BulkHiringModal
        isOpen={isBulkHiringOpen}
        onClose={() => setIsBulkHiringOpen(false)}
        job={selectedJob}
        candidates={categoryApplicants}
        onHiringCompleted={(results) => {
          if (onHiringCompleted) onHiringCompleted(results);
          onNotify(`Bulk engaged ${results.length} associates for ${selectedJob?.title}! Contracts active.`);
        }}
      />

      {/* Shift Attendance Modal */}
      <AttendanceModal
        isOpen={isAttendanceOpen}
        onClose={() => setIsAttendanceOpen(false)}
        job={selectedJob}
        candidates={applicants}
        attendanceRecords={attendanceRecords}
        onAttendanceUpdated={(newRecords) => {
          if (onAttendanceUpdated) onAttendanceUpdated(newRecords);
          onNotify("Attendance logs updated successfully.");
        }}
      />

      {/* Interview Scheduling & Offer Negotiation Modal */}
      <HiringWorkflowModal
        isOpen={workflowModal.isOpen}
        mode={workflowModal.mode}
        application={workflowModal.application}
        candidate={workflowModal.candidate}
        job={workflowModal.job}
        onClose={() => setWorkflowModal(prev => ({ ...prev, isOpen: false }))}
        onSubmit={async ({ type, applicationId, payload }) => {
          if (onManageWorkflow) {
            await onManageWorkflow(type, applicationId, payload);
          }
        }}
      />

    </div>
  );
}
