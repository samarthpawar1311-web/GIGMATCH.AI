import { buildMilestones, getJobPayText, newContractId } from './utils/contractUtils';
import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import BusinessPortal from './components/BusinessPortal';
import WorkerPortal from './components/WorkerPortal';
import MatchingEngine from './components/MatchingEngine';
import AdminPortal from './components/AdminPortal';
import PostJobModal from './components/PostJobModal';
import AddWorkerModal from './components/AddWorkerModal';
import AddCompanyModal from './components/AddCompanyModal';
import ScoreBreakdownModal from './components/ScoreBreakdownModal';
import CandidateCompareModal from './components/CandidateCompareModal';
import SmartContractModal from './components/SmartContractModal';
import VoiceHireChatbox from './components/VoiceHireAI/VoiceHireChatbox';
import { api } from './services/api';

export default function App() {
  const [activeRole, setActiveRole] = useState('business');
  const [jobs, setJobs] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [applications, setApplications] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [hiredCandidateIds, setHiredCandidateIds] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [isLoadingData, setIsLoadingData] = useState(true);

  // Modals state
  const [isJobModalOpen, setIsJobModalOpen] = useState(false);
  const [isWorkerModalOpen, setIsWorkerModalOpen] = useState(false);
  const [isCompanyModalOpen, setIsCompanyModalOpen] = useState(false);
  const [inspectCandidate, setInspectCandidate] = useState(null);
  const [inspectJob, setInspectJob] = useState(null);
  const [compareModalData, setCompareModalData] = useState(null);
  const [smartContractData, setSmartContractData] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const [backendConnected, setBackendConnected] = useState(false);
  const [isVoiceHireOpen, setIsVoiceHireOpen] = useState(false);
  const [companySession, setCompanySession] = useState(null);
  const [candidateSession, setCandidateSession] = useState(null);
  const [adminSession, setAdminSession] = useState(null);
  const [companyDashboard, setCompanyDashboard] = useState(null);
  const [isLoadingCompanyDashboard, setIsLoadingCompanyDashboard] = useState(false);
  const [companyDashboardError, setCompanyDashboardError] = useState("");
  const [companyModalSource, setCompanyModalSource] = useState('admin');
  const [selectedWorkerId, setSelectedWorkerId] = useState("");

  const isAuthInvalidError = (error) => [401, 403, 404].includes(error?.statusCode);

  const refreshCompanyDashboard = async (filters = {}) => {
    if (!api.getCompanyToken()) {
      setCompanyDashboard(null);
      setCompanyDashboardError("");
      return null;
    }
    setIsLoadingCompanyDashboard(true);
    setCompanyDashboardError("");
    try {
      const dashboard = await api.getCompanyDashboard(filters);
      setCompanyDashboard(dashboard);
      if (dashboard?.company) {
        setCompanySession(prev => prev ? { ...prev, company: dashboard.company } : { token: api.getCompanyToken(), company: dashboard.company });
      }
      return dashboard;
    } catch (error) {
      if (isAuthInvalidError(error)) {
        api.clearCompanyToken();
        setCompanySession(null);
        setCompanyDashboard(null);
      } else {
        setCompanyDashboardError(error.message || "Could not load company dashboard.");
      }
      throw error;
    } finally {
      setIsLoadingCompanyDashboard(false);
    }
  };

  // Sync with Backend Database API on mount
  useEffect(() => {
    async function loadData() {
      setIsLoadingData(true);
      try {
        const [apiWorkers, apiJobs, apiApps, apiAtt, apiVer, apiContracts] = await Promise.all([
          api.getWorkers(),
          api.getJobs(),
          api.getApplications(),
          api.getAttendance(),
          api.getVerifications(),
          api.getContracts()
        ]);
        // The database is the source of truth, including when a table is empty after reset.
        setCandidates(apiWorkers || []);
        setSelectedWorkerId(prev => (prev && (apiWorkers || []).some(w => w.id === prev)) ? prev : (apiWorkers?.[0]?.id || ""));
        setJobs(apiJobs || []);
        setApplications(apiApps || []);
        setAttendanceRecords(apiAtt || []);
        setVerifications(apiVer || []);

        if (apiContracts) {
          setContracts(apiContracts);
          const backendHiredIds = apiContracts.map(c => c.candidateId).filter(Boolean);
          setHiredCandidateIds(Array.from(new Set(backendHiredIds)));
        } else {
          const hiredFromApps = (apiApps || []).filter(a => a.status === 'hired').map(a => a.candidateId);
          setHiredCandidateIds(Array.from(new Set(hiredFromApps)));
          setContracts([]);
        }

        setBackendConnected(true);

        let restoredPortal = null;
        if (api.getCompanyToken()) {
          try {
            const authInfo = await api.getCurrentCompany();
            if (authInfo?.user?.email) api.setLastCompanyEmail(authInfo.user.email);
            setCompanySession({
              token: api.getCompanyToken(),
              user: authInfo.user,
              company: authInfo.company
            });
            await refreshCompanyDashboard();
            restoredPortal = "business";
            api.clearCandidateToken();
            api.clearAdminToken();
            setCandidateSession(null);
            setAdminSession(null);
          } catch (authError) {
            if (isAuthInvalidError(authError)) {
              api.clearCompanyToken();
              setCompanySession(null);
              setCompanyDashboard(null);
            } else {
              setCompanyDashboardError(authError.message || "Unable to verify company session.");
            }
          }
        }

        if (!restoredPortal && api.getCandidateToken()) {
          try {
            const candAuth = await api.getCurrentCandidate();
            if (candAuth?.user?.email) api.setLastCandidateEmail(candAuth.user.email);
            setCandidateSession({
              token: api.getCandidateToken(),
              user: candAuth.user,
              worker: candAuth.worker
            });
            if (candAuth?.worker?.id) setSelectedWorkerId(candAuth.worker.id);
            restoredPortal = "worker";
            api.clearAdminToken();
            setAdminSession(null);
          } catch (candErr) {
            if (isAuthInvalidError(candErr)) {
              api.clearCandidateToken();
              setCandidateSession(null);
            }
          }
        }

        if (!restoredPortal && api.getAdminToken()) {
          try {
            const adminAuth = await api.getCurrentAdmin();
            if (adminAuth?.user?.email) api.setLastAdminEmail(adminAuth.user.email);
            setAdminSession({
              token: api.getAdminToken(),
              user: adminAuth.user
            });
            restoredPortal = "admin";
          } catch (adminErr) {
            if (isAuthInvalidError(adminErr)) {
              api.clearAdminToken();
              setAdminSession(null);
            }
          }
        }

        if (restoredPortal) {
          setActiveRole(restoredPortal);
        }
      } catch (e) {
        setBackendConnected(false);
        console.warn("Using local mock store fallback:", e);
        showToast("Backend unavailable: displaying sample data. Changes require an active backend connection.");
      } finally {
        setIsLoadingData(false);
      }
    }
    loadData();
  }, []);

  const authenticatedPortal = companySession?.user
    ? "business"
    : candidateSession?.user
      ? "worker"
      : adminSession?.user
        ? "admin"
        : null;

  const activeAccountLabel = authenticatedPortal === "business"
    ? (companySession?.company?.name || companySession?.user?.email || "")
    : authenticatedPortal === "worker"
      ? (candidateSession?.worker?.name || candidateSession?.user?.email || "")
      : authenticatedPortal === "admin"
        ? (adminSession?.user?.email || "Admin")
        : "";

  const handleSelectPortal = (nextRole) => {
    if (authenticatedPortal && nextRole !== authenticatedPortal) {
      showToast("Please sign out of the current portal before switching to another portal.");
      return;
    }
    setActiveRole(nextRole);
  };

  useEffect(() => {
    if (authenticatedPortal && activeRole !== authenticatedPortal) {
      setActiveRole(authenticatedPortal);
    }
  }, [authenticatedPortal, activeRole]);

  useEffect(() => {
    if (activeRole === 'business' && api.getCompanyToken()) {
      refreshCompanyDashboard().catch(() => {});
    }
    if (activeRole === 'worker') {
      Promise.all([api.getApplications(), api.getContracts()])
        .then(([freshApps, freshContracts]) => {
          if (Array.isArray(freshApps)) setApplications(freshApps);
          if (Array.isArray(freshContracts)) setContracts(freshContracts);
        })
        .catch(() => {});
    }
  }, [activeRole]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  // Job handlers
  const handleJobCreated = (newJob) => {
    setJobs(prev => [newJob, ...prev]);
    if (api.getCompanyToken()) {
      refreshCompanyDashboard().catch(() => {});
    }
    showToast(`Workforce Requisition "${newJob.title}" posted successfully!`);
  };

  const handleJobsImported = (newJobs) => {
    setJobs(prev => [...newJobs, ...prev]);
    if (api.getCompanyToken()) {
      refreshCompanyDashboard().catch(() => {});
    }
    showToast(`Bulk created ${newJobs.length} workforce postings!`);
  };

  // Worker handlers
  const handleWorkerAdded = (newWorker) => {
    setCandidates(prev => [newWorker, ...prev]);
    showToast(`Registered worker "${newWorker.name}" in ${newWorker.preferredRole || "pool"}!`);
  };

  const handleWorkerImportSuccess = (importedWorkers) => {
    setCandidates(prev => [...importedWorkers, ...prev]);
    showToast(`Imported ${importedWorkers.length} verified workers!`);
  };

  const handleUpdateCandidateSkills = (candidateId, newSkills, resumeSkills = [], resumeData = null) => {
    setCandidates(prev => prev.map(c => {
      if (c.id === candidateId) {
        return {
          ...c,
          skills: newSkills,
          resumeSkills: Array.from(new Set([...(c.resumeSkills || []), ...resumeSkills])),
          resumeData: resumeData || c.resumeData,
          experienceYears: resumeData?.experienceYears ?? c.experienceYears,
          education: resumeData?.education ?? c.education,
          certification: resumeData?.certifications?.join(", ") || c.certification,
          languages: resumeData?.languages ?? c.languages
        };
      }
      return c;
    }));
  };

  const handleCandidateApply = async (job, workerId) => {
    if (!workerId) throw new Error("Select a talent profile before applying.");
    const created = await api.createApplication({ jobId: job.id, candidateId: workerId });
    setApplications(prev => [created, ...prev]);
    showToast(`Application submitted to ${job.company} for ${job.title}.`);
    return created;
  };

  // Application & Kanban Status Changes
  const handleApplicationStatusChange = async (appId, newStatus) => {
    const previous = applications;
    try {
      const updated = await api.updateApplicationStatus(appId, newStatus);
      setApplications(prev => prev.map(a => a.id === appId ? { ...a, ...(updated || {}), status: newStatus, statusUpdatedAt: new Date().toISOString().split("T")[0] } : a));
      if (api.getCompanyToken()) {
        refreshCompanyDashboard().catch(() => {});
      }
      showToast(`Application moved to ${newStatus.replaceAll("_", " ")}.`);
      return updated;
    } catch (error) {
      setApplications(previous);
      showToast(`Could not update application: ${error.message}`);
      throw error;
    }
  };

  const handleBulkApplicationsUpdate = async (appIds, newStatus) => {
    const previous = applications;
    try {
      const updated = await api.bulkUpdateApplications(appIds, newStatus);
      const byId = new Map((updated || []).map(item => [item.id, item]));
      setApplications(prev => prev.map(a => appIds.includes(a.id) ? { ...a, ...(byId.get(a.id) || {}), status: newStatus, statusUpdatedAt: new Date().toISOString().split("T")[0] } : a));
      if (api.getCompanyToken()) {
        refreshCompanyDashboard().catch(() => {});
      }
      showToast(`${(updated || []).length} application(s) moved to ${newStatus.replaceAll("_", " ")}.`);
      return updated;
    } catch (error) {
      setApplications(previous);
      showToast(`Bulk update failed: ${error.message}`);
      throw error;
    }
  };

  // Bulk Hiring Execution
  const handleHiringCompleted = (results) => {
    const newContracts = results.map(r => r.contract).filter(Boolean);
    setContracts(prev => [...newContracts, ...prev]);

    // Update local applications
    const updatedApps = [...applications];
    results.forEach(r => {
      const existing = updatedApps.find(a => a.candidateId === r.candidate.id && a.jobId === r.contract.jobId);
      if (existing) {
        existing.status = "offer_sent";
      } else {
        updatedApps.unshift(r.application);
      }
    });
    setApplications(updatedApps);
    if (api.getCompanyToken()) {
      refreshCompanyDashboard().catch(() => {});
    }
    showToast(`Sent ${results.length} job offers. Waiting for worker acceptance.`);
  };

  // Single Hiring handler with automatic Smart Contract preview & DB persistence
  const handleHireCandidate = async (candidate, jobTitle) => {
    const companyJobs = companyDashboard?.jobs || [];
    const targetJob = companyJobs.find(j => j.title === jobTitle) || jobs.find(j => j.title === jobTitle);
    if (!targetJob) {
      showToast(`Could not find the job "${jobTitle}". Offer not sent.`);
      return;
    }

    const newContract = {
      id: newContractId(),
      jobId: targetJob.id,
      candidateId: candidate.id,
      candidateName: candidate.name,
      title: targetJob.title,
      client: targetJob.company || "Employer",
      stipend: getJobPayText(targetJob) || "To be agreed",
      startDate: new Date().toISOString().split("T")[0],
      currentMilestone: "Awaiting worker acceptance",
      status: "Offer Sent",
      milestones: buildMilestones(targetJob),
    };

    try {
      const savedContract = await api.createContract(newContract);
      setContracts(prev => [savedContract || newContract, ...prev]);
      const existingApp = (companyDashboard?.applications || applications).find(a => a.candidateId === candidate.id && a.jobId === targetJob.id);
      if (existingApp) await handleApplicationStatusChange(existingApp.id, "offer_sent");
      else if (api.getCompanyToken()) await refreshCompanyDashboard().catch(() => {});
    } catch (e) {
      showToast(`Could not send offer: ${e.message}`);
      return;
    }

    setSmartContractData({ candidate, job: targetJob });
    showToast(`Offer sent to ${candidate.name} for "${jobTitle}". Waiting for acceptance.`);
  };

  const handleRespondToOffer = async (contractId, accepted) => {
    const newStatus = accepted ? "Active" : "Declined";
    const contract = contracts.find(c => c.id === contractId);
    if (!contract) return;

    setContracts(prev => prev.map(c =>
      c.id === contractId
        ? { ...c, status: newStatus, currentMilestone: accepted ? "Milestone 1: Onboarding & Compliance" : "Offer declined" }
        : c
    ));

    if (!accepted) {
      setHiredCandidateIds(prev => prev.filter(id => id !== contract.candidateId));
    }

    try {
      await api.updateContractStatus(contractId, newStatus);
      if (accepted) {
        setHiredCandidateIds(prev => Array.from(new Set([...prev, contract.candidateId])));
        setApplications(prev => prev.map(a => a.jobId === contract.jobId && a.candidateId === contract.candidateId ? { ...a, status: "hired" } : a));
      }
    } catch (e) {
      showToast(`Could not update offer response: ${e.message}`);
      return;
    }
    showToast(accepted
      ? `${contract.candidateName} accepted "${contract.title}".`
      : `${contract.candidateName} declined "${contract.title}".`);
  };

  const handleCompanyWorkflowAction = async (type, applicationId, payload) => {
    if (type === "interview") {
      const updatedApp = await api.manageInterview(applicationId, payload);
      if (updatedApp) {
        setApplications(prev => prev.map(a => a.id === applicationId ? { ...a, ...updatedApp } : a));
      }
      if (api.getCompanyToken()) {
        await refreshCompanyDashboard().catch(() => {});
      }
      showToast(
        payload.action === "invite"
          ? "Interview shortlist invitation sent to candidate."
          : payload.action === "accept_proposal"
            ? "Candidate's proposed interview slot confirmed!"
            : "Interview schedule sent to candidate."
      );
      return updatedApp;
    }

    const result = await api.manageOffer(applicationId, payload);
    const updatedApp = result?.application;
    const savedContract = result?.contract;
    if (updatedApp) {
      setApplications(prev => prev.map(a => a.id === applicationId ? { ...a, ...updatedApp } : a));
      if (updatedApp.status === "hired" && updatedApp.candidateId) {
        setHiredCandidateIds(prev => Array.from(new Set([...prev, updatedApp.candidateId])));
      }
    }
    if (savedContract) {
      setContracts(prev => {
        const exists = prev.some(c => c.id === savedContract.id);
        return exists ? prev.map(c => c.id === savedContract.id ? savedContract : c) : [savedContract, ...prev];
      });
    }
    if (api.getCompanyToken()) {
      await refreshCompanyDashboard().catch(() => {});
    }
    showToast(
      payload.action === "accept_proposal"
        ? "Accepted candidate terms and confirmed hire!"
        : payload.action === "counter"
          ? "Revised counter-offer sent to candidate."
          : "Job offer sent to candidate."
    );
    return result;
  };

  const handleCandidateInterviewResponse = async (applicationId, payload) => {
    const updatedApp = await api.respondToInterview(applicationId, payload);
    if (updatedApp) {
      setApplications(prev => prev.map(a => a.id === applicationId ? { ...a, ...updatedApp } : a));
    }
    if (api.getCompanyToken()) {
      refreshCompanyDashboard().catch(() => {});
    }
    showToast(
      payload.action === "accept_invite"
        ? "Interview invitation accepted! Waiting for company time & place."
        : payload.action === "accept_slot"
          ? "Interview slot confirmed!"
          : payload.action === "negotiate"
            ? "Interview reschedule request sent to company."
            : "Interview invitation declined."
    );
    return updatedApp;
  };

  const handleCandidateOfferAction = async (applicationId, payload) => {
    const result = await api.respondToOfferAction(applicationId, payload);
    const updatedApp = result?.application;
    const savedContract = result?.contract;
    if (updatedApp) {
      setApplications(prev => prev.map(a => a.id === applicationId ? { ...a, ...updatedApp } : a));
      if (updatedApp.status === "hired" && updatedApp.candidateId) {
        setHiredCandidateIds(prev => Array.from(new Set([...prev, updatedApp.candidateId])));
      } else if (updatedApp.status === "offer_declined" && updatedApp.candidateId) {
        setHiredCandidateIds(prev => prev.filter(id => id !== updatedApp.candidateId));
      }
    }
    if (savedContract) {
      setContracts(prev => {
        const exists = prev.some(c => c.id === savedContract.id);
        return exists ? prev.map(c => c.id === savedContract.id ? savedContract : c) : [savedContract, ...prev];
      });
    }
    if (api.getCompanyToken()) {
      refreshCompanyDashboard().catch(() => {});
    }
    showToast(
      payload.action === "accept"
        ? "Job offer accepted! Hiring confirmed."
        : payload.action === "negotiate"
          ? "Offer counter-proposal sent to company."
          : "Job offer declined."
    );
    return result;
  };
  // Attendance update
  const handleAttendanceUpdated = (newRecords) => {
    setAttendanceRecords(newRecords);
  };

  // Verification & Company Auth handlers
  const clearOtherPortalSessions = (keepPortal) => {
    if (keepPortal !== "business") {
      api.clearCompanyToken();
      setCompanySession(null);
      setCompanyDashboard(null);
    }
    if (keepPortal !== "worker") {
      api.clearCandidateToken();
      setCandidateSession(null);
    }
    if (keepPortal !== "admin") {
      api.clearAdminToken();
      setAdminSession(null);
    }
    setInspectCandidate(null);
    setInspectJob(null);
  };

  const handleCompanyAdded = async (newVerification, authPayload = null) => {
    if (newVerification) {
      setVerifications(prev => [newVerification, ...prev.filter(v => v.id !== newVerification.id)]);
    }
    if (companyModalSource === 'business' && authPayload?.token && authPayload?.company) {
      clearOtherPortalSessions("business");
      api.setCompanyToken(authPayload.token);
      if (authPayload?.user?.email) api.setLastCompanyEmail(authPayload.user.email);
      setCompanySession({
        token: authPayload.token,
        user: authPayload.user || null,
        company: authPayload.company
      });
      setActiveRole("business");
      await refreshCompanyDashboard().catch(() => {});
      showToast(`Registered & signed in as "${authPayload.company.name}"!`);
      return;
    }
    showToast(`Registered "${newVerification?.entity || authPayload?.company?.name}" with ${authPayload?.company?.domains?.length || 0} domain(s)!`);
  };

  const handleCompanyLogin = async (email, password) => {
    const result = await api.loginCompany({ email, password });
    clearOtherPortalSessions("business");
    api.setCompanyToken(result.token);
    api.setLastCompanyEmail(result.user?.email || email);
    setCompanySession({
      token: result.token,
      user: result.user,
      company: result.company
    });
    setActiveRole("business");
    await refreshCompanyDashboard();
    showToast(`Signed in as "${result.company.name}".`);
    return result;
  };

  const handleCompanyLogout = () => {
    api.clearCompanyToken();
    setCompanySession(null);
    setCompanyDashboard(null);
    setInspectCandidate(null);
    setInspectJob(null);
    showToast("Signed out of company account. You can now choose another portal.");
  };

  const handleCandidateLogin = async (email, password) => {
    const result = await api.loginCandidate({ email, password });
    clearOtherPortalSessions("worker");
    api.setCandidateToken(result.token);
    api.setLastCandidateEmail(result.user?.email || email);
    setCandidateSession({
      token: result.token,
      user: result.user,
      worker: result.worker
    });
    if (result.worker?.id) {
      setCandidates(prev => {
        const exists = prev.some(c => c.id === result.worker.id);
        return exists ? prev.map(c => c.id === result.worker.id ? { ...c, ...result.worker } : c) : [result.worker, ...prev];
      });
      setSelectedWorkerId(result.worker.id);
    }
    setActiveRole("worker");
    showToast(`Signed in as ${result.worker?.name || result.user?.email}.`);
    return result;
  };

  const handleCandidateRegister = async (payload) => {
    const result = await api.registerCandidateAccount(payload);
    clearOtherPortalSessions("worker");
    api.setCandidateToken(result.token);
    api.setLastCandidateEmail(result.user?.email || payload.email);
    setCandidateSession({
      token: result.token,
      user: result.user,
      worker: result.worker
    });
    if (result.worker?.id) {
      setCandidates(prev => [result.worker, ...prev]);
      setSelectedWorkerId(result.worker.id);
    }
    setActiveRole("worker");
    showToast(`Registered & signed in as ${result.worker?.name}!`);
    return result;
  };

  const handleCandidateLogout = () => {
    api.clearCandidateToken();
    setCandidateSession(null);
    showToast("Signed out of candidate account. You can now choose another portal.");
  };

  const handleAdminLogin = async (email, password) => {
    const result = await api.loginAdmin({ email, password });
    clearOtherPortalSessions("admin");
    api.setAdminToken(result.token);
    api.setLastAdminEmail(result.user?.email || email);
    setAdminSession({
      token: result.token,
      user: result.user
    });
    setActiveRole("admin");
    showToast(`Signed in to Admin Console (${result.user?.email}).`);
    return result;
  };

  const handleAdminLogout = () => {
    api.clearAdminToken();
    setAdminSession(null);
    showToast("Signed out of Admin Console. You can now choose another portal.");
  };

  const handleActiveLogout = () => {
    if (authenticatedPortal === "business") handleCompanyLogout();
    else if (authenticatedPortal === "worker") handleCandidateLogout();
    else if (authenticatedPortal === "admin") handleAdminLogout();
  };

  const handleUpdateCompanyDomains = async (domains) => {
    const updatedCompany = await api.updateCompanyDomains(domains);
    setCompanySession(prev => prev ? { ...prev, company: updatedCompany } : prev);
    await refreshCompanyDashboard();
    showToast(`Updated domains for "${updatedCompany.name}".`);
    return updatedCompany;
  };

  const handleUpdateCompanyWeights = async (matchWeights) => {
    const updatedCompany = await api.updateCompanyMatchWeights(matchWeights);
    setCompanySession(prev => prev ? { ...prev, company: updatedCompany } : prev);
    await refreshCompanyDashboard();
    showToast(matchWeights
      ? `Updated AI match priorities for "${updatedCompany.name}".`
      : `Reset "${updatedCompany.name}" to category default AI weights.`);
    return updatedCompany;
  };

  const handleApproveVerification = (id, entity) => {
    setVerifications(prev => prev.map(v => v.id === id ? { ...v, status: 'Verified' } : v));
    api.updateVerificationStatus(id, "Verified");
    showToast(`Verified establishment "${entity}"!`);
  };

  const handleRejectVerification = (id, entity) => {
    setVerifications(prev => prev.map(v => v.id === id ? { ...v, status: 'Rejected' } : v));
    api.updateVerificationStatus(id, "Rejected");
    showToast(`Rejected verification for "${entity}".`);
  };

  const effectiveRole = authenticatedPortal || activeRole;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">

      {/* Top Navbar with Role Navigation */}
      <Navbar
        activeRole={effectiveRole}
        setActiveRole={handleSelectPortal}
        authenticatedPortal={authenticatedPortal}
        activeAccountLabel={activeAccountLabel}
        onLogout={handleActiveLogout}
        backendConnected={backendConnected}
        onOpenVoiceHire={() => setIsVoiceHireOpen(true)}
      />

      {/* Global Toast Alert Banner */}
      {toastMessage && (
        <div className="bg-indigo-600 text-white text-xs font-semibold py-2.5 px-4 text-center shadow-inner transition-all animate-in slide-in-from-top sticky top-16 z-30">
          {toastMessage}
        </div>
      )}

      {/* Main Container */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
        {effectiveRole === 'business' && (
          <BusinessPortal
            companySession={companySession}
            companyDashboard={companyDashboard}
            isLoadingCompanyDashboard={isLoadingCompanyDashboard}
            companyDashboardError={companyDashboardError}
            onCompanyLogin={handleCompanyLogin}
            onCompanyLogout={handleCompanyLogout}
            onUpdateCompanyDomains={handleUpdateCompanyDomains}
            onUpdateCompanyWeights={handleUpdateCompanyWeights}
            onOpenCompanyModal={() => {
              setCompanyModalSource('business');
              setIsCompanyModalOpen(true);
            }}
            onRefreshCompanyDashboard={refreshCompanyDashboard}
            jobs={jobs}
            candidates={candidates}
            applications={applications}
            attendanceRecords={attendanceRecords}
            contracts={contracts}
            isLoading={isLoadingData}
            backendConnected={backendConnected}
            onOpenJobModal={() => setIsJobModalOpen(true)}
            onInspectCandidate={(c, j = null) => {
              setInspectCandidate(c);
              setInspectJob(j);
            }}
            onHireCandidate={handleHireCandidate}
            onOpenCompare={(rankedList, job) => setCompareModalData({ candidates: rankedList, job })}
            onOpenSmartContract={(c, j) => setSmartContractData({ candidate: c, job: j })}
            onNotify={showToast}
            onApplicationStatusChange={handleApplicationStatusChange}
            onBulkApplicationsUpdate={handleBulkApplicationsUpdate}
            onWorkerImportSuccess={handleWorkerImportSuccess}
            onJobsImported={handleJobsImported}
            onHiringCompleted={handleHiringCompleted}
            onAttendanceUpdated={handleAttendanceUpdated}
            onManageWorkflow={handleCompanyWorkflowAction}
            hiredCandidateIds={hiredCandidateIds}
          />
        )}

        {effectiveRole === 'worker' && (
          <WorkerPortal
            contracts={contracts}
            attendanceRecords={attendanceRecords}
            onRespondToOffer={handleRespondToOffer}
            onInterviewResponse={handleCandidateInterviewResponse}
            onOfferAction={handleCandidateOfferAction}
            candidates={candidates}
            jobs={jobs}
            applications={applications}
            selectedWorkerId={candidateSession?.worker?.id || selectedWorkerId}
            onSelectWorker={setSelectedWorkerId}
            candidateSession={candidateSession}
            onCandidateLogin={handleCandidateLogin}
            onCandidateRegister={handleCandidateRegister}
            onCandidateLogout={handleCandidateLogout}
            onApplyToJob={handleCandidateApply}
            onApplicationWithdrawn={(appId) => {
              setApplications(prev => prev.filter(a => a.id !== appId));
              showToast("Application withdrawn.");
            }}
            onWorkerUpdated={(updatedWorker) => {
              if (!updatedWorker?.id) return;
              setCandidates(prev => prev.map(c => c.id === updatedWorker.id ? { ...c, ...updatedWorker } : c));
              setCandidateSession(prev => prev ? { ...prev, worker: { ...(prev.worker || {}), ...updatedWorker } } : prev);
              showToast("Your profile details have been updated.");
            }}
            onVerificationSubmitted={(newVer) => {
              if (newVer) {
                setVerifications(prev => [newVer, ...prev.filter(v => v.id !== newVer.id)]);
              }
            }}
            onNotify={showToast}
            onUpdateCandidateSkills={handleUpdateCandidateSkills}
            onOpenStudentModal={() => setIsWorkerModalOpen(true)}
          />
        )}

        {effectiveRole === 'engine' && (
          <MatchingEngine />
        )}

        {effectiveRole === 'admin' && (
          <AdminPortal
            adminSession={adminSession}
            onAdminLogin={handleAdminLogin}
            onAdminLogout={handleAdminLogout}
            verifications={verifications}
            onApproveVerification={handleApproveVerification}
            onRejectVerification={handleRejectVerification}
            onOpenCompanyModal={() => {
              setCompanyModalSource('admin');
              setIsCompanyModalOpen(true);
            }}
            onNotify={showToast}
            totalWorkersCount={candidates.length}
            totalContractsCount={contracts.length}
          />
        )}
      </main>

      {/* Modals */}
      <PostJobModal
        isOpen={isJobModalOpen}
        onClose={() => setIsJobModalOpen(false)}
        onJobCreated={handleJobCreated}
        registeredDomains={companySession?.company?.domains || null}
        lockedCompanyName={companySession?.company?.name || ""}
        onUpdateCompanyDomains={companySession ? handleUpdateCompanyDomains : null}
      />

      <AddWorkerModal
        isOpen={isWorkerModalOpen}
        onClose={() => setIsWorkerModalOpen(false)}
        onWorkerAdded={handleWorkerAdded}
      />

      <AddCompanyModal
        isOpen={isCompanyModalOpen}
        onClose={() => setIsCompanyModalOpen(false)}
        onCompanyAdded={handleCompanyAdded}
      />

      <ScoreBreakdownModal
        candidate={inspectCandidate}
        job={inspectJob || (companyDashboard?.jobs || jobs)[0]}
        customWeights={activeRole === 'business' ? (companySession?.company?.matchWeights || null) : null}
        initialTab="xai"
        isOpen={Boolean(inspectCandidate)}
        onClose={() => {
          setInspectCandidate(null);
          setInspectJob(null);
        }}
      />

      {/* Candidate Side-by-Side Comparator Modal */}
      {compareModalData && (
        <CandidateCompareModal
          candidates={compareModalData.candidates}
          job={compareModalData.job}
          isOpen={Boolean(compareModalData)}
          onClose={() => setCompareModalData(null)}
        />
      )}

      {/* Official Smart Contract Modal */}
      {smartContractData && (
        <SmartContractModal
          candidate={smartContractData.candidate}
          job={smartContractData.job}
          isOpen={Boolean(smartContractData)}
          onClose={() => setSmartContractData(null)}
        />
      )}

      {/* VoiceHire AI - Multilingual Smart Voice Assistant */}
      <VoiceHireChatbox
        activeRole={effectiveRole}
        currentWorker={candidateSession?.worker || candidates.find(c => c.id === selectedWorkerId) || candidates[0] || null}
        companySession={companySession}
        inspectedCandidate={inspectCandidate}
        inspectedJob={inspectJob || (effectiveRole === 'business' ? (companyDashboard?.jobs || jobs)[0] : null) || null}
        jobs={jobs}
        candidates={candidates}
        onNavigateRole={(role) => handleSelectPortal(role)}
        onOpenPostJob={() => setIsJobModalOpen(true)}
        onOpenRegisterWorker={() => setIsWorkerModalOpen(true)}
        onFilterCategory={(cat) => {
          if (!authenticatedPortal && activeRole !== "worker" && activeRole !== "business") {
            setActiveRole("worker");
          }
          showToast(`Voice Command: Filtered Category to ${cat.replaceAll("_", " ").toUpperCase()}`);
        }}
        onRefreshData={async (scope) => {
          try {
            if (scope === "jobs") {
              const latestJobs = await api.getJobs();
              setJobs(latestJobs || []);
              await refreshCompanyDashboard();
            } else if (scope === "applications") {
              const latestApps = await api.getApplications();
              setApplications(latestApps || []);
              if (api.getCompanyToken()) await refreshCompanyDashboard();
            } else if (scope === "company") {
              const latestJobs = await api.getJobs();
              setJobs(latestJobs || []);
              if (api.getCompanyToken()) {
                const authInfo = await api.getCurrentCompany();
                setCompanySession(prev => prev ? { ...prev, user: authInfo.user, company: authInfo.company } : null);
                await refreshCompanyDashboard();
              }
            }
          } catch (e) {
            console.warn("Refresh data error:", e.message);
          }
        }}
        onResumeSaved={(updatedWorker) => {
          if (!updatedWorker?.id) return;
          setCandidates(prev => {
            const exists = prev.some(c => c.id === updatedWorker.id);
            return exists
              ? prev.map(c => c.id === updatedWorker.id ? { ...c, ...updatedWorker } : c)
              : [updatedWorker, ...prev];
          });
        }}
        onNotify={showToast}
        isOpen={isVoiceHireOpen}
        onClose={() => setIsVoiceHireOpen(false)}
        onOpen={() => setIsVoiceHireOpen(true)}
      />

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 mt-12 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-slate-800">AI-Powered Multi-Category B2B Gig Workforce Platform</span>
            <span>•</span>
            <span>Universal 10-Domain Architecture</span>
          </div>
          <div className="text-slate-400">
            Dynamic 6-Factor Weights: Skills (30%) • Exp (20%) • Location (15%) • Avail (15%) • Rating (10%) • Past Perf (10%)
          </div>
        </div>
      </footer>

    </div>
  );
}
