
import React, { useState, useMemo, useEffect } from "react";
import {
  Upload, Lightbulb, Star, CheckCircle, Sparkles,
  CalendarCheck, ShieldCheck, Plus, Bell, LogIn, LogOut, Eye, EyeOff, AlertCircle, UserPlus,
  Edit3, FileCheck, Briefcase, Clock, Trash2, X, Loader2, KeyRound
} from "lucide-react";
import { evaluateCandidateForJob } from "../utils/matchingEngine.js";
import { getCategoryById, WORKFORCE_CATEGORIES } from "../data/categories.js";
import ResumeDropzone from "./ResumeDropzone.jsx";
import ChangePasswordModal from "./ChangePasswordModal.jsx";
import { api } from "../services/api.js";
import {
  CITY_OPTIONS,
  EDUCATION_OPTIONS,
  SHIFT_OPTIONS,
  WAGE_OPTIONS,
  SelectOrWriteField,
  SkillsSelectOrWrite,
  getRoleOptionsForCategory
} from "./SelectOrWriteField.jsx";

export default function WorkerPortal({
  candidates = [],
  jobs = [],
  applications = [],
  attendanceRecords = [],
  onApplyToJob,
  onApplicationWithdrawn,
  onWorkerUpdated,
  onVerificationSubmitted,
  onNotify,
  onUpdateCandidateSkills,
  onOpenStudentModal,
  contracts = [],
  onRespondToOffer,
  onInterviewResponse,
  onOfferAction,
  selectedWorkerId: controlledWorkerId,
  onSelectWorker,
  candidateSession = null,
  onCandidateLogin,
  onCandidateRegister,
  onCandidateLogout
}) {
  const [internalWorkerId, setInternalWorkerId] = useState(candidates[0]?.id || "");
  const selectedWorkerId = candidateSession?.worker?.id
    || ((controlledWorkerId !== undefined && controlledWorkerId !== "") ? controlledWorkerId : internalWorkerId);
  const setSelectedWorkerId = (nextId) => {
    setInternalWorkerId(nextId);
    if (onSelectWorker) onSelectWorker(nextId);
  };

  const [activePortalTab, setActivePortalTab] = useState("jobs");
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({});
  const [withdrawingId, setWithdrawingId] = useState(null);
  const [kycDocType, setKycDocType] = useState("Aadhaar / National ID");
  const [kycRegNumber, setKycRegNumber] = useState("");
  const [kycUploading, setKycUploading] = useState(false);
  const [kycSubmissions, setKycSubmissions] = useState([]);

  const [authTab, setAuthTab] = useState("login");
  const [loginEmail, setLoginEmail] = useState(() => api.getLastCandidateEmail());
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState("");
  const [isAuthBusy, setIsAuthBusy] = useState(false);
  const [regForm, setRegForm] = useState({
    name: "",
    email: "",
    phoneNumber: "",
    password: "",
    categoryId: "general",
    preferredRole: "",
    location: "",
    experienceYears: 0,
    skillsText: ""
  });
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("all");
  const [selectedCompany, setSelectedCompany] = useState("all");
  const [hasEnrolledSkillGap, setHasEnrolledSkillGap] = useState(false);
  const [submittedQC, setSubmittedQC] = useState(false);
  const [appliedJobs, setAppliedJobs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [showResumeDropzone, setShowResumeDropzone] = useState(false);
  const [negotiatingInterviewId, setNegotiatingInterviewId] = useState(null);
  const [interviewDraft, setInterviewDraft] = useState({ date: "", time: "", mode: "In-Person", note: "" });
  const [negotiatingOfferKey, setNegotiatingOfferKey] = useState(null);
  const [offerDraft, setOfferDraft] = useState({ stipend: "", joiningDate: "", shift: "", note: "" });
  const [submittingWorkflowId, setSubmittingWorkflowId] = useState(null);

  // Find the selected worker profile
  const currentWorker = useMemo(() => {
    return candidates.find(c => c.id === selectedWorkerId) || candidates[0] || null;
  }, [candidates, selectedWorkerId]);

  // Load notifications for the selected worker
  useEffect(() => {
    if (!currentWorker?.id) {
      setNotifications([]);
      return;
    }

    let active = true;

    const loadNotifications = async () => {
      try {
        const data = await api.getNotifications(currentWorker.id);

        if (active) {
          setNotifications(
            Array.isArray(data)
              ? data
              : Array.isArray(data?.notifications)
                ? data.notifications
                : []
          );
        }
      } catch (error) {
        console.error("Failed to load notifications:", error);
      }
    };

    loadNotifications();

    // Refresh notifications every 10 seconds
    const intervalId = setInterval(loadNotifications, 10000);

    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [currentWorker?.id]);

  const catConfig = getCategoryById(currentWorker?.categoryId);

  // Job offers waiting for this worker to accept, negotiate, or decline
  const jobById = useMemo(() => new Map(jobs.map(j => [j.id, j])), [jobs]);

  const myInterviews = useMemo(() => {
    if (!currentWorker) return [];
    return applications
      .filter(a => {
        if (a.candidateId !== currentWorker.id) return false;
        const statusLower = String(a.status || "").toLowerCase();
        const iState = a.interviewDetails?.state;
        return (
          statusLower === "interview" ||
          ["invite_sent", "invite_accepted", "slot_sent", "negotiating", "confirmed"].includes(iState)
        );
      })
      .map(a => ({
        ...a,
        job: jobById.get(a.jobId) || null
      }));
  }, [applications, currentWorker, jobById]);

  const myOffers = useMemo(() => {
    if (!currentWorker) return [];
    const workerOfferApps = applications.filter(
      a => a.candidateId === currentWorker.id && String(a.status || "").toLowerCase() === "offer_sent"
    );
    const items = [];
    const matchedContractIds = new Set();

    for (const app of workerOfferApps) {
      const offer = app.offerDetails || {};
      const linkedContract = contracts.find(
        c => (offer.contractId && c.id === offer.contractId) ||
          (c.jobId === app.jobId && c.candidateId === currentWorker.id && c.status === "Offer Sent")
      );
      if (linkedContract) matchedContractIds.add(linkedContract.id);
      const job = jobById.get(app.jobId);
      items.push({
        key: app.id,
        applicationId: app.id,
        contractId: linkedContract?.id || offer.contractId || null,
        title: linkedContract?.title || job?.title || "Job Offer",
        client: linkedContract?.client || job?.company || "Employer",
        stipend: offer.stipend || linkedContract?.stipend || job?.stipend || "To be agreed",
        joiningDate: offer.joiningDate || linkedContract?.startDate || job?.joiningDate || "",
        location: offer.location || job?.location || "",
        shift: offer.shift || job?.shift || "",
        notes: offer.notes || "",
        state: offer.state || "offer_sent",
        candidateProposal: offer.candidateProposal || null
      });
    }

    for (const c of contracts) {
      if (c.candidateId === currentWorker.id && c.status === "Offer Sent" && !matchedContractIds.has(c.id)) {
        items.push({
          key: c.id,
          applicationId: null,
          contractId: c.id,
          title: c.title,
          client: c.client,
          stipend: c.stipend,
          joiningDate: c.startDate || "",
          location: c.extraData?.location || "",
          shift: c.extraData?.shift || "",
          notes: c.extraData?.notes || "",
          state: "offer_sent",
          candidateProposal: null
        });
      }
    }

    return items;
  }, [applications, contracts, currentWorker, jobById]);

  // Agreements this worker has accepted
  const hasActiveAgreement = useMemo(() => {
    if (!currentWorker) return false;

    return contracts.some(
      c => c.candidateId === currentWorker.id &&
        (c.status || "Active") === "Active"
    );
  }, [contracts, currentWorker]);

  // Candidates choose a company first, then apply to one of that company's active jobs.
  const companies = useMemo(() => [...new Set(jobs.map(j => (j.company || "").trim()).filter(Boolean))].sort(), [jobs]);
  const filteredJobs = useMemo(() => jobs.filter(job =>
    (selectedCompany === "all" || (job.company || "").trim() === selectedCompany) &&
    (selectedCategoryFilter === "all" || job.categoryId === selectedCategoryFilter) &&
    (!job.status || String(job.status).toLowerCase().includes("active"))
  ), [jobs, selectedCategoryFilter, selectedCompany]);
  const appliedJobIds = useMemo(() => new Set(applications.filter(a => a.candidateId === currentWorker?.id).map(a => a.jobId)), [applications, currentWorker?.id]);

  const myApplicationsList = useMemo(() => {
    if (!currentWorker) return [];
    return applications
      .filter(a => a.candidateId === currentWorker.id)
      .map(a => ({ ...a, job: jobById.get(a.jobId) || null }));
  }, [applications, currentWorker, jobById]);

  const myAttendanceList = useMemo(() => {
    if (!currentWorker) return [];
    return attendanceRecords.filter(r => r.workerId === currentWorker.id);
  }, [attendanceRecords, currentWorker]);

  const myContractsList = useMemo(() => {
    if (!currentWorker) return [];
    return contracts.filter(c => c.candidateId === currentWorker.id);
  }, [contracts, currentWorker]);

  const approvedAttendance = myAttendanceList.filter(
    r => String(r.status || "").toLowerCase() === "approved" || r.supervisorApproved === true
  );
  const pendingAttendanceCount = myAttendanceList.length - approvedAttendance.length;
  const totalApprovedHours = approvedAttendance.reduce((sum, r) => sum + (Number(r.hoursWorked) || 0), 0);
  const totalApprovedPay = approvedAttendance.reduce((sum, r) => sum + (Number(r.dailyWage) || 0), 0);

  const openEditProfileModal = () => {
    if (!currentWorker) return;
    setProfileForm({
      name: currentWorker.name || "",
      contact: currentWorker.contact || "",
      categoryId: currentWorker.categoryId || "general",
      preferredRole: currentWorker.preferredRole || "",
      location: currentWorker.location || "",
      experienceYears: currentWorker.experienceYears ?? 0,
      availability: currentWorker.availability || "",
      expectedWage: currentWorker.expectedWage || "",
      education: currentWorker.education || "",
      skillsText: Array.isArray(currentWorker.skills) ? currentWorker.skills.join(", ") : ""
    });
    setIsEditProfileOpen(true);
  };

  const handleSaveProfileEdit = async (e) => {
    e.preventDefault();
    if (!currentWorker) return;
    setIsSavingProfile(true);
    try {
      const updated = await api.updateWorkerProfile(currentWorker.id, {
        name: profileForm.name,
        contact: profileForm.contact,
        categoryId: profileForm.categoryId,
        preferredRole: profileForm.preferredRole,
        location: profileForm.location,
        experienceYears: Number(profileForm.experienceYears) || 0,
        availability: profileForm.availability,
        expectedWage: profileForm.expectedWage,
        education: profileForm.education,
        skills: String(profileForm.skillsText || "").split(",").map(s => s.trim()).filter(Boolean)
      });
      if (onWorkerUpdated && updated) onWorkerUpdated(updated);
      setIsEditProfileOpen(false);
    } catch (err) {
      onNotify?.(err.message || "Could not update profile.");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleWithdrawApp = async (appId) => {
    setWithdrawingId(appId);
    try {
      await api.withdrawApplication(appId);
      onApplicationWithdrawn?.(appId);
    } catch (err) {
      onNotify?.(err.message || "Could not withdraw application.");
    } finally {
      setWithdrawingId(null);
    }
  };

  const handleKycFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !currentWorker) return;
    setKycUploading(true);
    try {
      const file = files[0];
      await api.uploadFile(file, "worker_kyc", kycDocType);
      const created = await api.createVerification({
        entity: `${currentWorker.name} (Talent KYC)`,
        type: kycDocType,
        regNumber: kycRegNumber.trim() || `KYC-${currentWorker.id}`,
        documents: [file.name]
      });
      setKycSubmissions(prev => [{
        id: created?.id || `KYC-${Date.now()}`,
        fileName: file.name,
        type: kycDocType,
        regNumber: created?.regNumber || kycRegNumber || `KYC-${currentWorker.id}`,
        status: created?.status || "Pending",
        submitted: created?.submitted || "Just now"
      }, ...prev]);
      if (onVerificationSubmitted && created) onVerificationSubmitted(created);
      onNotify?.(`Uploaded KYC document (${file.name}) for Admin review.`);
      setKycRegNumber("");
    } catch (err) {
      onNotify?.(err.message || "Could not upload KYC document.");
    } finally {
      setKycUploading(false);
      e.target.value = "";
    }
  };

  // Compute matched jobs for this worker
  const evaluatedJobs = useMemo(() => {
    if (!currentWorker) return [];

    return filteredJobs.map(job => {
      const evaluation = evaluateCandidateForJob(currentWorker, job);

      return {
        ...job,
        matchScore: evaluation.total,
        matchTier: evaluation.tier,
        matchReasons: evaluation.reasons,
        matchBadge: evaluation.badgeColor
      };
    }).sort((a, b) => b.matchScore - a.matchScore);
  }, [currentWorker, filteredJobs]);

  const handleResumeExtracted = async extracted => {
    if (!extracted || !currentWorker) return;

    const newSkills = extracted.extractedSkills || [];

    const mergedSkills = Array.from(
      new Set([...(currentWorker.skills || []), ...newSkills])
    );

    await api.saveConfirmedResume(currentWorker.id, {
      ...extracted,
      name: currentWorker.name,
      skills: newSkills
    });

    if (onUpdateCandidateSkills) {
      onUpdateCandidateSkills(
        currentWorker.id,
        mergedSkills,
        newSkills,
        extracted
      );
    }

    onNotify(
      `Confirmed ${newSkills.length} resume skills for ${currentWorker.name}. They remain unverified.`
    );
  };

  const handleEnrollCourse = () => {
    setHasEnrolledSkillGap(true);

    onNotify(
      `Enrolled in Skill Upgrade Module for ${currentWorker.name}! Module active.`
    );
  };

  const handleSubmitQC = () => {
    setSubmittedQC(true);
    onNotify("Shift log / milestone submitted for supervisor review.");
  };

  const handleApply = async job => {
    try {
      await onApplyToJob(job, currentWorker.id);
      setAppliedJobs(prev => [...prev, job.id]);
    } catch (error) {
      onNotify(error.message || "Unable to submit application.");
    }
  };

  const handleCandidateAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setIsAuthBusy(true);
    try {
      if (authTab === "login") {
        await onCandidateLogin?.(loginEmail, loginPassword);
        setLoginPassword("");
      } else {
        await onCandidateRegister?.({
          name: regForm.name,
          email: regForm.email,
          phoneNumber: regForm.phoneNumber,
          password: regForm.password,
          categoryId: regForm.categoryId,
          preferredRole: regForm.preferredRole,
          location: regForm.location,
          experienceYears: Number(regForm.experienceYears) || 0,
          skills: String(regForm.skillsText || "").split(",").map(s => s.trim()).filter(Boolean)
        });
        setRegForm({
          name: "", email: "", phoneNumber: "", password: "",
          categoryId: "general", preferredRole: "", location: "", experienceYears: 0, skillsText: ""
        });
      }
    } catch (err) {
      setAuthError(err.message || "Authentication failed.");
    } finally {
      setIsAuthBusy(false);
    }
  };

  if (!candidateSession?.user && onCandidateLogin) {
    return (
      <div className="max-w-lg mx-auto py-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Candidate Portal Sign In</h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Sign in with your Candidate email and password to view AI-matched jobs, manage applications, interviews, contracts, and your VoiceHire resume.
              </p>
            </div>
          </div>

          <div className="flex border-b border-slate-200 text-xs font-semibold">
            <button
              type="button"
              onClick={() => { setAuthTab("login"); setAuthError(""); }}
              className={`px-4 py-2 border-b-2 transition-colors cursor-pointer ${
                authTab === "login" ? "border-emerald-600 text-emerald-700" : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setAuthTab("register"); setAuthError(""); }}
              className={`px-4 py-2 border-b-2 transition-colors cursor-pointer ${
                authTab === "register" ? "border-emerald-600 text-emerald-700" : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              Create Candidate Account
            </button>
          </div>

          <form onSubmit={handleCandidateAuthSubmit} className="space-y-4 text-xs">
            {authTab === "login" ? (
              <>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Candidate Email *</label>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="aarav@gigmatch.ai"
                    value={loginEmail}
                    onChange={e => { setLoginEmail(e.target.value); if (authError) setAuthError(""); }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Password *</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={loginPassword}
                      onChange={e => { setLoginPassword(e.target.value); if (authError) setAuthError(""); }}
                      className="w-full px-3 py-2 pr-9 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] flex items-center justify-between gap-2">
                  <div>
                    <span className="font-bold block">Demo Candidates:</span>
                    <span>aarav@gigmatch.ai / Candidate@123</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setLoginEmail("aarav@gigmatch.ai"); setLoginPassword("Candidate@123"); setAuthError(""); }}
                    className="px-2.5 py-1 bg-white border border-emerald-300 text-emerald-700 rounded-md font-semibold hover:bg-emerald-100 cursor-pointer shrink-0"
                  >
                    Fill Demo
                  </button>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rajesh Patil"
                    value={regForm.name}
                    onChange={e => setRegForm(f => ({ ...f, name: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="candidate@example.com"
                    value={regForm.email}
                    onChange={e => setRegForm(f => ({ ...f, email: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Password (min 6) *</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Create password"
                    value={regForm.password}
                    onChange={e => setRegForm(f => ({ ...f, password: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Workforce Category</label>
                  <select
                    value={regForm.categoryId}
                    onChange={e => setRegForm(f => ({ ...f, categoryId: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {WORKFORCE_CATEGORIES.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <SelectOrWriteField
                    label="Preferred Role"
                    value={regForm.preferredRole}
                    onChange={val => setRegForm(f => ({ ...f, preferredRole: val }))}
                    options={getRoleOptionsForCategory(regForm.categoryId)}
                    placeholder="Select or write your job role"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    placeholder="+91 9876543210"
                    value={regForm.phoneNumber}
                    onChange={e => setRegForm(f => ({ ...f, phoneNumber: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <SelectOrWriteField
                    label="City / Location"
                    value={regForm.location}
                    onChange={val => setRegForm(f => ({ ...f, location: val }))}
                    options={CITY_OPTIONS}
                    placeholder="Select or write your city"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Experience (Years)</label>
                  <div className="flex flex-wrap gap-1 mb-1.5">
                    {[0, 1, 2, 3, 5].map(yr => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => setRegForm(f => ({ ...f, experienceYears: yr }))}
                        className={`px-2 py-0.5 rounded border text-[11px] font-semibold cursor-pointer ${
                          Number(regForm.experienceYears) === yr
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-slate-50 text-slate-700 border-slate-300"
                        }`}
                      >
                        {yr === 0 ? "Fresher" : `${yr} yr${yr > 1 ? "s" : ""}`}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    step="0.5"
                    value={regForm.experienceYears}
                    onChange={e => setRegForm(f => ({ ...f, experienceYears: e.target.value }))}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <SkillsSelectOrWrite
                    label="Your Practical Skills"
                    categoryId={regForm.categoryId}
                    skillsText={regForm.skillsText}
                    onChange={val => setRegForm(f => ({ ...f, skillsText: val }))}
                  />
                </div>
              </div>
            )}

            {authError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isAuthBusy}
              className="w-full px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {authTab === "login" ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              <span>
                {isAuthBusy
                  ? "Please wait..."
                  : authTab === "login"
                    ? "Sign In to Candidate Portal"
                    : "Create Account & Sign In"}
              </span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!currentWorker) {
    return (
      <div className="p-8 text-center text-slate-500">
        No talent profiles registered in pool.
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Talent Profile Header & Switcher */}
      <div className="bg-gradient-to-r from-emerald-800 via-teal-900 to-slate-900 rounded-2xl p-6 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">

        <div>
          <div className="flex items-center space-x-2 text-emerald-300 text-xs font-semibold tracking-wide uppercase mb-1">
            <span>Unified Talent & Associate Dashboard</span>
            <span>•</span>
            <span>{catConfig.name}</span>
          </div>

          <h1 className="text-2xl font-bold text-white tracking-tight">
            Welcome, {currentWorker.name}
          </h1>

          <p className="text-emerald-100 text-xs sm:text-sm mt-1 max-w-2xl">
            {currentWorker.preferredRole || currentWorker.education} • {currentWorker.location}
            {currentWorker.candidateReference
              ? ` • ${currentWorker.candidateReference}`
              : ""}
          </p>
        </div>

        {/* Talent Actions & Profile Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          {candidateSession?.user ? (
            <div className="flex items-center gap-2 bg-emerald-950/60 px-3 py-1.5 rounded-xl border border-emerald-500/30 text-xs">
              <span className="text-emerald-200 font-medium">{candidateSession.user.email}</span>
              {onCandidateLogout && (
                <button
                  type="button"
                  onClick={onCandidateLogout}
                  className="px-2.5 py-1 bg-rose-600/80 hover:bg-rose-600 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          ) : (
            <div className="bg-emerald-950/60 p-1.5 rounded-xl border border-emerald-500/30">
              <label className="text-[10px] text-emerald-300 uppercase font-semibold block px-1">
                Switch Talent Profile:
              </label>

              <select
                value={currentWorker.id}
                onChange={e => {
                  setSelectedWorkerId(e.target.value);
                  setSubmittedQC(false);
                  setHasEnrolledSkillGap(false);
                  setAppliedJobs([]);

                  const s = candidates.find(c => c.id === e.target.value);

                  onNotify(
                    `Viewing portal as ${s?.name} (${s?.preferredRole || s?.categoryId})`
                  );
                }}
                className="text-xs bg-slate-900 text-white p-1.5 rounded-lg border border-emerald-400/40 focus:outline-none cursor-pointer"
              >
                {candidates.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({getCategoryById(c.categoryId).shortName})
                  </option>
                ))}
              </select>
            </div>
          )}

          {!candidateSession?.user ? (
            <button
              type="button"
              onClick={onOpenStudentModal}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-xl border border-emerald-400/30 text-xs flex items-center space-x-1 cursor-pointer self-end shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Register Talent Profile</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={openEditProfileModal}
              className="px-3.5 py-2 bg-white/15 hover:bg-white/25 text-white font-medium rounded-xl border border-emerald-300/30 text-xs flex items-center space-x-1.5 cursor-pointer self-end shadow-xs"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit My Profile</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowResumeDropzone(!showResumeDropzone)}
            className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl shadow-lg shadow-emerald-500/30 transition-all flex items-center space-x-1.5 text-xs cursor-pointer self-end"
          >
            <Upload className="w-4 h-4" />
            <span>
              {showResumeDropzone ? "Hide Resume Area" : "Drag & Drop Resume"}
            </span>
          </button>

        </div>
      </div>

      {/* Talent Portal Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-xl border border-slate-200 shadow-2xs text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActivePortalTab("jobs")}
          className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer transition-all ${
            activePortalTab === "jobs" ? "bg-emerald-600 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Overview & AI Matched Jobs</span>
        </button>
        <button
          type="button"
          onClick={() => setActivePortalTab("applications")}
          className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer transition-all ${
            activePortalTab === "applications" ? "bg-emerald-600 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Briefcase className="w-3.5 h-3.5" />
          <span>My Applications ({myApplicationsList.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActivePortalTab("attendance")}
          className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer transition-all ${
            activePortalTab === "attendance" ? "bg-emerald-600 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Attendance & Pay ({myAttendanceList.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActivePortalTab("kyc")}
          className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer transition-all ${
            activePortalTab === "kyc" ? "bg-emerald-600 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>KYC Documents</span>
        </button>
      </div>

      {/* Edit Profile Modal */}
      {isEditProfileOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-emerald-600" />
                <span>Edit My Candidate Profile</span>
              </h3>
              <button type="button" onClick={() => setIsEditProfileOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfileEdit} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={profileForm.name || ""}
                  onChange={e => setProfileForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={profileForm.contact || ""}
                  onChange={e => setProfileForm(f => ({ ...f, contact: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Workforce Category</label>
                <select
                  value={profileForm.categoryId || "general"}
                  onChange={e => setProfileForm(f => ({ ...f, categoryId: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {WORKFORCE_CATEGORIES.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <SelectOrWriteField
                  label="Preferred Role"
                  value={profileForm.preferredRole || ""}
                  onChange={val => setProfileForm(f => ({ ...f, preferredRole: val }))}
                  options={getRoleOptionsForCategory(profileForm.categoryId)}
                  placeholder="Select role above or type custom"
                />
              </div>
              <div>
                <SelectOrWriteField
                  label="City / Location"
                  value={profileForm.location || ""}
                  onChange={val => setProfileForm(f => ({ ...f, location: val }))}
                  options={CITY_OPTIONS}
                  placeholder="Select city above or type custom"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Experience (Years)</label>
                <div className="flex flex-wrap gap-1 mb-1.5">
                  {[0, 1, 2, 3, 5, 8].map(yr => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setProfileForm(f => ({ ...f, experienceYears: yr }))}
                      className={`px-2 py-0.5 rounded border text-[11px] font-semibold cursor-pointer ${
                        Number(profileForm.experienceYears) === yr
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-slate-50 text-slate-700 border-slate-300"
                      }`}
                    >
                      {yr === 0 ? "Fresher" : `${yr} yr${yr > 1 ? "s" : ""}`}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={0}
                  max={60}
                  step="0.5"
                  value={profileForm.experienceYears ?? 0}
                  onChange={e => setProfileForm(f => ({ ...f, experienceYears: e.target.value }))}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <SelectOrWriteField
                  label="Shift Availability"
                  value={profileForm.availability || ""}
                  onChange={val => setProfileForm(f => ({ ...f, availability: val }))}
                  options={SHIFT_OPTIONS}
                  placeholder="Select shift or type custom"
                />
              </div>
              <div>
                <SelectOrWriteField
                  label="Expected Wage"
                  value={profileForm.expectedWage || ""}
                  onChange={val => setProfileForm(f => ({ ...f, expectedWage: val }))}
                  options={WAGE_OPTIONS}
                  placeholder="Select wage or type e.g. ₹850/day"
                />
              </div>
              <div>
                <SelectOrWriteField
                  label="Education / Qualification"
                  value={profileForm.education || ""}
                  onChange={val => setProfileForm(f => ({ ...f, education: val }))}
                  options={EDUCATION_OPTIONS}
                  placeholder="Select qualification or type custom"
                />
              </div>
              <div className="sm:col-span-2">
                <SkillsSelectOrWrite
                  label="Skills"
                  categoryId={profileForm.categoryId}
                  skillsText={profileForm.skillsText || ""}
                  onChange={val => setProfileForm(f => ({ ...f, skillsText: val }))}
                />
              </div>

              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                {candidateSession?.user ? (
                  <button
                    type="button"
                    onClick={() => setIsChangePasswordOpen(true)}
                    className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Change Password</span>
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setIsEditProfileOpen(false)}
                    className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingProfile}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-lg font-bold cursor-pointer"
                  >
                    {isSavingProfile ? "Saving..." : "Save Profile Changes"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {activePortalTab === "applications" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 text-base">My Applications History</h3>
              <p className="text-xs text-slate-500">Track status updates across all jobs you applied to and withdraw pending applications.</p>
            </div>
            <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-semibold">
              {myApplicationsList.length} Total
            </span>
          </div>

          {myApplicationsList.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">You have not applied to any jobs yet. Switch to Overview & AI Matched Jobs to apply.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Job Title</th>
                    <th className="py-2.5 px-3">Company</th>
                    <th className="py-2.5 px-3">Location & Wage</th>
                    <th className="py-2.5 px-3">Applied On</th>
                    <th className="py-2.5 px-3">Stage</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {myApplicationsList.map(app => {
                    const statusLower = String(app.status || "applied").toLowerCase();
                    return (
                      <tr key={app.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-3 font-semibold text-slate-900">{app.job?.title || app.jobId}</td>
                        <td className="py-3 px-3 text-slate-700">{app.job?.company || "Verified Employer"}</td>
                        <td className="py-3 px-3 text-slate-600">{app.job?.location || "—"} • {app.job?.stipend || "—"}</td>
                        <td className="py-3 px-3 text-slate-500">{app.appliedAt || "Recently"}</td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold uppercase text-[10px]">
                            {app.status || "applied"}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          {statusLower === "applied" ? (
                            <button
                              type="button"
                              disabled={withdrawingId === app.id}
                              onClick={() => handleWithdrawApp(app.id)}
                              className="px-2.5 py-1 border border-rose-200 text-rose-700 hover:bg-rose-50 rounded-md font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>{withdrawingId === app.id ? "Removing..." : "Withdraw"}</span>
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">In progress</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activePortalTab === "attendance" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-slate-500 text-xs font-medium">Approved Work Days</span>
              <div className="text-2xl font-bold text-emerald-700 mt-1">{approvedAttendance.length}</div>
              <span className="text-[11px] text-slate-500">{pendingAttendanceCount} pending review</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-slate-500 text-xs font-medium">Verified Hours</span>
              <div className="text-2xl font-bold text-slate-900 mt-1">{totalApprovedHours.toFixed(1)} hrs</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-slate-500 text-xs font-medium">Approved Daily Earnings</span>
              <div className="text-2xl font-bold text-indigo-700 mt-1">₹{totalApprovedPay.toLocaleString("en-IN")}</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-slate-500 text-xs font-medium">Active Contracts</span>
              <div className="text-2xl font-bold text-slate-900 mt-1">{myContractsList.length}</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-slate-900 text-base">Attendance & Wage Log History</h3>
            {myAttendanceList.length === 0 ? (
              <p className="text-xs text-slate-500">No attendance logs recorded for {currentWorker.name} yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3">Date</th>
                      <th className="py-2 px-3">Shift</th>
                      <th className="py-2 px-3">Hours</th>
                      <th className="py-2 px-3">Daily Wage</th>
                      <th className="py-2 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myAttendanceList.map(rec => (
                      <tr key={rec.id}>
                        <td className="py-2.5 px-3 font-medium text-slate-900">{rec.date || "—"}</td>
                        <td className="py-2.5 px-3 text-slate-600">{rec.shift || "Day Shift"}</td>
                        <td className="py-2.5 px-3 text-slate-600">{rec.hoursWorked ?? 8}h</td>
                        <td className="py-2.5 px-3 font-semibold text-emerald-700">₹{rec.dailyWage ?? 0}</td>
                        <td className="py-2.5 px-3 text-right">
                          <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                            String(rec.status || "").toLowerCase() === "approved" || rec.supervisorApproved
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}>
                            {rec.status || (rec.supervisorApproved ? "Approved" : "Pending")}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activePortalTab === "kyc" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <span>Candidate KYC & Trade Verification Upload</span>
              </h3>
              <p className="text-xs text-slate-500">Upload your ID proof or trade certificate so Platform Admins can verify your badge.</p>
            </div>
            <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
              currentWorker.verified ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
            }`}>
              {currentWorker.verified ? "✓ KYC Verified" : "Pending Verification"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Document Type</label>
              <select
                value={kycDocType}
                onChange={e => setKycDocType(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="Aadhaar / National ID">Aadhaar / National ID</option>
                <option value="ITI / Trade License">ITI / Trade License</option>
                <option value="PSARA Security Certificate">PSARA Security Certificate</option>
                <option value="Driving License">Driving License</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Document / License Number</label>
              <input
                type="text"
                placeholder="Optional ID / license number"
                value={kycRegNumber}
                onChange={e => setKycRegNumber(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div className="flex items-end">
              <label className="w-full px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-center cursor-pointer flex items-center justify-center gap-2">
                {kycUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                <span>{kycUploading ? "Uploading..." : "Select File & Submit KYC"}</span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.docx"
                  onChange={handleKycFileUpload}
                  disabled={kycUploading}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {kycSubmissions.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="text-[11px] font-bold uppercase text-slate-500">Submitted KYC Documents</div>
              {kycSubmissions.map(sub => (
                <div key={sub.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <FileCheck className="w-4 h-4 text-emerald-600" />
                    <div>
                      <div className="font-bold text-slate-900">{sub.fileName}</div>
                      <div className="text-[11px] text-slate-500">{sub.type} • {sub.regNumber}</div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                    {sub.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activePortalTab === "jobs" && (
        <>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-bold text-slate-900 text-sm">Choose a Company</h2>
          <p className="text-xs text-slate-500">Select the company whose open jobs you want to view and apply for.</p>
        </div>
        <select value={selectedCompany} onChange={e => setSelectedCompany(e.target.value)} className="w-full sm:w-80 p-2.5 border border-slate-300 rounded-lg bg-white text-sm font-semibold text-slate-800">
          <option value="all">All Companies</option>
          {companies.map(company => <option key={company} value={company}>{company}</option>)}
        </select>
      </div>

      {/* Worker Notifications */}
      <div className="bg-white border border-blue-200 rounded-2xl p-4 space-y-3 shadow-sm">

        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
            <Bell className="w-5 h-5 text-blue-600" />
            Notifications
          </h3>

          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
            {notifications.length} received
          </span>
        </div>

        {notifications.length === 0 ? (
          <p className="text-sm text-slate-500">
            No notifications yet.
          </p>
        ) : (
          <div className="space-y-2">
            {notifications.map(notification => (
              <div
                key={notification.id}
                className="border border-blue-100 bg-blue-50 rounded-xl p-3"
              >
                <div className="flex items-start gap-2">
                  <Bell className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />

                  <div className="flex-1">
                    <p className="font-semibold text-sm text-slate-800">
                      {notification.title}
                    </p>

                    <p className="text-sm text-slate-600 mt-1">
                      {notification.message}
                    </p>

                    {notification.createdAt && (
                      <p className="text-xs text-slate-400 mt-2">
                        {new Date(notification.createdAt).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

      {/* Interview Invitations & Schedules */}
      {myInterviews.length > 0 && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-indigo-950 text-sm flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-indigo-600" />
              <span>Interview Invitations & Schedules ({myInterviews.length})</span>
            </h3>
          </div>

          {myInterviews.map(app => {
            const details = app.interviewDetails || { state: "invite_sent" };
            const state = details.state || "invite_sent";
            const isNegotiatingOpen = negotiatingInterviewId === app.id;
            const isBusy = submittingWorkflowId === app.id;

            const submitInterview = async (action, extraPayload = {}) => {
              if (!onInterviewResponse) return;
              setSubmittingWorkflowId(app.id);
              try {
                await onInterviewResponse(app.id, { action, ...extraPayload });
                setNegotiatingInterviewId(null);
              } catch (err) {
                onNotify?.(err.message || "Could not submit interview response.");
              } finally {
                setSubmittingWorkflowId(null);
              }
            };

            return (
              <div key={app.id} className="bg-white rounded-xl border border-indigo-100 p-3.5 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900 text-sm">
                      {app.job?.title || app.jobTitle || "Interview Opportunity"}
                    </div>
                    <div className="text-xs text-slate-500">
                      {app.job?.company || "Company"}
                      {app.job?.location ? ` • ${app.job.location}` : ""}
                    </div>
                  </div>

                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full w-fit ${
                    state === "confirmed"
                      ? "bg-emerald-100 text-emerald-800"
                      : state === "negotiating"
                        ? "bg-amber-100 text-amber-800"
                        : state === "invite_accepted"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-indigo-100 text-indigo-800"
                  }`}>
                    {state === "invite_sent" && "Action Needed: Accept Interview?"}
                    {state === "invite_accepted" && "Accepted • Waiting for Time & Place"}
                    {state === "slot_sent" && "Schedule Sent • Confirm or Negotiate"}
                    {state === "negotiating" && "Reschedule Requested"}
                    {state === "confirmed" && "Interview Confirmed ✓"}
                  </span>
                </div>

                {(state === "slot_sent" || state === "confirmed" || state === "negotiating") && details.date && (
                  <div className="text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-700 space-y-1">
                    <div>
                      <strong>Schedule:</strong> {details.date} at {details.time} • {details.mode || "In-Person"}
                      {details.place ? ` • Place: ${details.place}` : ""}
                    </div>
                    {details.notes && (
                      <div className="text-slate-500">Note: {details.notes}</div>
                    )}
                    {state === "negotiating" && details.candidateProposal && (
                      <div className="text-amber-700 font-medium">
                        Your Reschedule Request: {details.candidateProposal.date || "Flexible"} {details.candidateProposal.time || ""}
                        {details.candidateProposal.note ? ` ("${details.candidateProposal.note}")` : ""}
                      </div>
                    )}
                  </div>
                )}

                {state === "invite_sent" && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <p className="text-xs text-slate-600">
                      You are shortlisted for an interview. Accept to let the company send time & place.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => submitInterview("decline")}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => submitInterview("accept_invite")}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                      >
                        {isBusy ? "Saving..." : "Accept Interview"}
                      </button>
                    </div>
                  </div>
                )}

                {state === "slot_sent" && (
                  <div className="space-y-2 pt-1">
                    <div className="flex flex-wrap gap-2 justify-end">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => submitInterview("decline")}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setNegotiatingInterviewId(isNegotiatingOpen ? null : app.id);
                          setInterviewDraft({
                            date: details.date || "",
                            time: details.time || "",
                            mode: details.mode || "In-Person",
                            note: ""
                          });
                        }}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 cursor-pointer"
                      >
                        {isNegotiatingOpen ? "Cancel Reschedule" : "Negotiate Time / Place"}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => submitInterview("accept_slot")}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        {isBusy ? "Confirming..." : "Accept Slot"}
                      </button>
                    </div>

                    {isNegotiatingOpen && (
                      <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2 text-xs">
                        <div className="font-semibold text-amber-900">Propose Preferred Date / Time</div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="date"
                            value={interviewDraft.date}
                            onChange={e => setInterviewDraft(d => ({ ...d, date: e.target.value }))}
                            className="p-1.5 border border-amber-300 rounded-lg bg-white"
                          />
                          <input
                            type="time"
                            value={interviewDraft.time}
                            onChange={e => setInterviewDraft(d => ({ ...d, time: e.target.value }))}
                            className="p-1.5 border border-amber-300 rounded-lg bg-white"
                          />
                          <select
                            value={interviewDraft.mode}
                            onChange={e => setInterviewDraft(d => ({ ...d, mode: e.target.value }))}
                            className="p-1.5 border border-amber-300 rounded-lg bg-white"
                          >
                            <option value="In-Person">In-Person</option>
                            <option value="Video / Online">Video / Online</option>
                            <option value="Phone Call">Phone Call</option>
                          </select>
                        </div>
                        <input
                          type="text"
                          value={interviewDraft.note}
                          onChange={e => setInterviewDraft(d => ({ ...d, note: e.target.value }))}
                          placeholder="Reason or preferred place note (e.g. Available after 3 PM or online call)"
                          className="w-full p-1.5 border border-amber-300 rounded-lg bg-white"
                        />
                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => submitInterview("negotiate", interviewDraft)}
                            className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer"
                          >
                            Send Reschedule Request
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Job offers waiting for a response */}
      {myOffers.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-3">

          <h3 className="font-bold text-amber-900 text-sm">
            You have {myOffers.length} job offer{myOffers.length > 1 ? "s" : ""}
          </h3>

          {myOffers.map(o => {
            const isNegOpen = negotiatingOfferKey === o.key;
            const isBusy = submittingWorkflowId === o.key;

            const submitOffer = async (action, extraPayload = {}) => {
              setSubmittingWorkflowId(o.key);
              try {
                if (o.applicationId && onOfferAction) {
                  await onOfferAction(o.applicationId, { action, ...extraPayload });
                } else if (o.contractId && onRespondToOffer && (action === "accept" || action === "decline")) {
                  await onRespondToOffer(o.contractId, action === "accept");
                }
                setNegotiatingOfferKey(null);
              } catch (err) {
                onNotify?.(err.message || "Could not respond to job offer.");
              } finally {
                setSubmittingWorkflowId(null);
              }
            };

            return (
              <div
                key={o.key}
                className="bg-white rounded-xl border border-amber-100 p-3.5 space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-slate-800 text-sm">
                      {o.title}
                    </div>

                    <div className="text-xs text-slate-500">
                      {o.client} • <strong>{o.stipend}</strong>
                      {o.joiningDate ? ` • Joining: ${o.joiningDate}` : ""}
                      {o.location ? ` • ${o.location}` : ""}
                      {o.shift ? ` • ${o.shift}` : ""}
                    </div>
                    {o.notes && (
                      <div className="text-[11px] text-slate-500 mt-0.5">Terms: {o.notes}</div>
                    )}
                    {o.state === "negotiating" && o.candidateProposal && (
                      <div className="text-xs text-amber-700 font-medium mt-1">
                        Your Negotiation Sent: {o.candidateProposal.stipend || o.stipend}
                        {o.candidateProposal.joiningDate ? ` • Joining: ${o.candidateProposal.joiningDate}` : ""}
                        {o.candidateProposal.note ? ` ("${o.candidateProposal.note}")` : ""} — Waiting for company reply
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => submitOffer("decline")}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      Decline
                    </button>

                    {o.applicationId && onOfferAction && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setNegotiatingOfferKey(isNegOpen ? null : o.key);
                          setOfferDraft({
                            stipend: o.candidateProposal?.stipend || o.stipend || "",
                            joiningDate: o.candidateProposal?.joiningDate || o.joiningDate || "",
                            shift: o.candidateProposal?.shift || o.shift || "",
                            note: ""
                          });
                        }}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 cursor-pointer"
                      >
                        {isNegOpen ? "Cancel" : "Negotiate Terms"}
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => submitOffer("accept")}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                    >
                      {isBusy ? "Confirming..." : "Accept Offer"}
                    </button>
                  </div>
                </div>

                {isNegOpen && (
                  <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2 text-xs">
                    <div className="font-semibold text-amber-900">Propose Expected Pay / Joining Date</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={offerDraft.stipend}
                        onChange={e => setOfferDraft(d => ({ ...d, stipend: e.target.value }))}
                        placeholder="Expected stipend / wage"
                        className="p-1.5 border border-amber-300 rounded-lg bg-white"
                      />
                      <input
                        type="date"
                        value={offerDraft.joiningDate}
                        onChange={e => setOfferDraft(d => ({ ...d, joiningDate: e.target.value }))}
                        className="p-1.5 border border-amber-300 rounded-lg bg-white"
                      />
                      <input
                        type="text"
                        value={offerDraft.shift}
                        onChange={e => setOfferDraft(d => ({ ...d, shift: e.target.value }))}
                        placeholder="Preferred shift"
                        className="p-1.5 border border-amber-300 rounded-lg bg-white"
                      />
                    </div>
                    <input
                      type="text"
                      value={offerDraft.note}
                      onChange={e => setOfferDraft(d => ({ ...d, note: e.target.value }))}
                      placeholder="Explain your counter-offer (e.g., requesting ₹25,000/month or joining next Monday)"
                      className="w-full p-1.5 border border-amber-300 rounded-lg bg-white"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => submitOffer("negotiate", offerDraft)}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer"
                      >
                        Send Counter-Proposal
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

        </div>
      )}

      {/* Drag & Drop Resume Upload Card */}
      {showResumeDropzone && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm animate-in fade-in duration-150">

          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Upload className="w-4 h-4 text-emerald-600" />
                <span>Upload & Parse Resume / Credentials</span>
              </h3>

              <p className="text-xs text-slate-500">
                Review and confirm extracted details before applying them to your profile.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowResumeDropzone(false)}
              className="text-xs text-slate-400 hover:text-slate-600"
            >
              Dismiss
            </button>
          </div>

          <ResumeDropzone
            categoryId={currentWorker.categoryId}
            isOptional={catConfig.resumeOptional}
            onDataExtracted={handleResumeExtracted}
          />

        </div>
      )}

      {/* AI Skill-Gap Opportunity Insight Banner */}
      <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-4 sm:p-5 flex items-start space-x-3.5 shadow-xs">

        <div className="p-2 bg-amber-100 text-amber-700 rounded-xl shrink-0">
          <Lightbulb className="w-5 h-5" />
        </div>

        <div className="flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-bold text-amber-900 text-sm">
              AI Competency Recommendation (Suggestion) for {currentWorker.name}
            </h4>

            <span className="text-[10px] px-2 py-0.5 bg-amber-200/60 text-amber-800 font-semibold rounded">
              {catConfig.name} Requisition Demand
            </span>
          </div>

          <p className="text-xs text-amber-800 mt-1 leading-relaxed">
            {catConfig.profileType === "general" ? (
              <span>
                Facility employers frequently seek verified training in{" "}
                <strong className="text-amber-950 font-bold">
                  "Chemical Sanitization & PPE Safety Standards"
                </strong>.
                Completing safety orientation modules improves matching priority
                for active corporate facilities.
              </span>
            ) : catConfig.profileType === "skilled" ? (
              <span>
                Adding trade certification in{" "}
                <strong className="text-amber-950 font-bold">
                  "Industrial Electrical Safety & Standards"
                </strong>{" "}
                improves candidate evaluation for active manufacturing and
                commercial site postings.
              </span>
            ) : (
              <span>
                Enterprise employers in this domain value verified competencies
                in{" "}
                <strong className="text-amber-950 font-bold">
                  "Modern Frameworks & API Architecture"
                </strong>.
                Verified portfolio artifacts directly strengthen your ranking.
              </span>
            )}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleEnrollCourse}
              disabled={hasEnrolledSkillGap}
              className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                hasEnrolledSkillGap
                  ? "bg-emerald-600 text-white"
                  : "bg-amber-600 hover:bg-amber-700 text-white shadow-xs"
              }`}
            >
              {hasEnrolledSkillGap
                ? "✓ Enrolled in Certification Module"
                : "Start Skill Upgrade"}
            </button>

            <span className="text-[11px] text-amber-700 font-medium">
              Curriculum Reference • AI Suggested Upgrade
            </span>
          </div>
        </div>
      </div>

      {/* 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left Column: Skill Matrix & Profile Stats */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">

          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900 text-base">
              Listed Competencies & Skills
            </h3>

            <span className="text-xs text-indigo-600 font-semibold">
              {(currentWorker.skills || []).length} Skills
            </span>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {(currentWorker.skills || []).map((skillName, idx) => {
              const fromResume = (currentWorker.resumeSkills || []).includes(skillName);

              return (
                <div
                  key={idx}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 hover:border-emerald-300 rounded-xl text-xs font-medium text-slate-800 flex items-center space-x-1.5 transition-all shadow-2xs"
                >
                  {!fromResume && (
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  )}

                  <span>{skillName}</span>

                  {fromResume && (
                    <span className="text-[10px] text-amber-700">
                      from resume (unverified)
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Academic & Reference Info */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 text-xs space-y-2 mt-4">

            <div className="flex justify-between">
              <span className="text-slate-500">Candidate Reference:</span>
              <span className="font-mono font-bold text-slate-800">
                {currentWorker.candidateReference || "Not Provided"}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Category:</span>
              <span className="font-medium text-slate-800">
                {catConfig.name}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Expected Wage:</span>
              <span className="font-bold text-emerald-700">
                {currentWorker.expectedWage || "Not provided"}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Client Rating:</span>
              <span className="font-bold text-amber-600 flex items-center">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 mr-1" />

                {currentWorker.rating > 0
                  ? `${currentWorker.rating} / 5.0 (${currentWorker.completedGigs || 0} gigs)`
                  : "Unrated (New Profile)"}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">KYC Status:</span>

              {currentWorker.verified ||
              currentWorker.verificationStatus === "Verified" ? (
                <span className="text-emerald-700 font-bold flex items-center">
                  <ShieldCheck className="w-3.5 h-3.5 mr-0.5" />
                  Verified
                </span>
              ) : (
                <span className="text-amber-700 font-medium">
                  Pending Verification
                </span>
              )}
            </div>

          </div>

          {/* Shift / QC Submission Widget */}
          <div className="pt-2">
            <div className="p-3.5 bg-indigo-50/60 rounded-xl border border-indigo-100 space-y-2 text-xs">

              <div className="flex items-center gap-1.5 font-bold text-indigo-900">
                <CalendarCheck className="w-4 h-4 text-indigo-600" />
                <span>Shift Check-In & Milestone Log</span>
              </div>

              <p className="text-slate-600 text-[11px] leading-relaxed">
                {hasActiveAgreement
                  ? "Log shift completion or milestone tasks for supervisor review."
                  : "Accept a job offer to start logging shifts."}
              </p>

              <button
                type="button"
                onClick={handleSubmitQC}
                disabled={submittedQC || !hasActiveAgreement}
                className={`w-full py-2 rounded-lg font-bold text-xs transition-colors ${
                  submittedQC
                    ? "bg-emerald-600 text-white cursor-default"
                    : !hasActiveAgreement
                      ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                      : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
                }`}
              >
                {submittedQC
                  ? "✓ Submitted for Supervisor Review"
                  : "Submit Shift / Milestone Log"}
              </button>

            </div>
          </div>

        </div>

        {/* Right Column: AI Matched Gig Feed */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">

            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                AI-Matched Gig & Work Opportunities
              </h3>

              <p className="text-xs text-slate-500">
                Dynamically ranked according to your skills, location and availability.
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1 text-xs">

              <button
                type="button"
                onClick={() => setSelectedCategoryFilter("all")}
                className={`px-2.5 py-1 rounded-md font-semibold text-[11px] cursor-pointer ${
                  selectedCategoryFilter === "all"
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                All
              </button>

              <button
                type="button"
                onClick={() => setSelectedCategoryFilter(currentWorker.categoryId)}
                className={`px-2.5 py-1 rounded-md font-semibold text-[11px] cursor-pointer ${
                  selectedCategoryFilter === currentWorker.categoryId
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {catConfig.shortName}
              </button>

            </div>
          </div>

          {/* Gigs List */}
          <div className="space-y-3">

            {evaluatedJobs.map(job => {
              const isApplied = appliedJobIds.has(job.id) || appliedJobs.includes(job.id);
              const jobCat = getCategoryById(job.categoryId);

              return (
                <div
                  key={job.id}
                  className="p-4 rounded-xl border border-slate-200 hover:border-indigo-300 transition-all bg-white shadow-2xs"
                >

                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">

                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">

                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {jobCat.shortName}
                        </span>

                        <h4 className="font-bold text-slate-900 text-sm">
                          {job.title}
                        </h4>

                      </div>

                      <p className="text-xs text-slate-500">
                        {job.company} • {job.location} • Shift: {job.shift || "General"}
                      </p>

                      <div className="flex flex-wrap gap-1 mt-2">
                        {(job.skillsRequired || []).map((s, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded"
                          >
                            {s}
                          </span>
                        ))}
                      </div>

                      {/* Matching explanation */}
                      {job.matchReasons && job.matchReasons[0] && (
                        <div className="mt-2 text-[11px] text-indigo-700 flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-indigo-600 shrink-0" />
                          <span>{job.matchReasons[0]}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex md:flex-col items-center md:items-end justify-between md:justify-center border-t md:border-t-0 pt-2 md:pt-0 shrink-0">

                      <div className="text-right">
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded-full inline-block ${
                            job.matchScore >= 88
                              ? "bg-emerald-100 text-emerald-800"
                              : job.matchScore >= 75
                                ? "bg-indigo-100 text-indigo-800"
                                : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {job.matchScore}% AI Fit
                        </span>

                        <div className="text-sm font-bold text-emerald-700 mt-1">
                          {job.stipend}
                        </div>
                      </div>

                      <div className="mt-2">
                        <button
                          type="button"
                          onClick={() => handleApply(job)}
                          disabled={isApplied}
                          className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                            isApplied
                              ? "bg-emerald-600 text-white"
                              : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs"
                          }`}
                        >
                          {isApplied ? "✓ Applied" : "One-Click Apply"}
                        </button>
                      </div>

                    </div>
                  </div>
                </div>
              );
            })}

          </div>
        </div>
      </div>
        </>
      )}

      {candidateSession?.user && (
        <ChangePasswordModal
          isOpen={isChangePasswordOpen}
          onClose={() => setIsChangePasswordOpen(false)}
          title="Change Candidate Password"
          accountLabel={candidateSession?.user?.email || currentWorker?.name}
          accent="emerald"
          onSubmitPassword={(payload) => api.changeCandidatePassword(payload)}
          onSuccess={() => onNotify?.("Candidate password updated successfully.")}
        />
      )}
    </div>
  );
}
