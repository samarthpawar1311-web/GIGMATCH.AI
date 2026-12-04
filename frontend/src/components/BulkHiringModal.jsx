import React, { useState, useEffect } from "react";
import { 
  X, 
  Users, 
  Sparkles, 
  CheckCircle2, 
  ShieldCheck, 
  FileText, 
  Loader2
} from "lucide-react";
import { bulkMatchCandidates } from "../utils/matchingEngine.js";
import { api } from "../services/api.js";
import { getCategoryById } from "../data/categories.js";

export default function BulkHiringModal({
  isOpen,
  onClose,
  job,
  candidates = [],
  onHiringCompleted
}) {
  const [requiredCount, setRequiredCount] = useState(job?.requiredCount || 3);
  const [matchedData, setMatchedData] = useState(null);
  const [selectedCandIds, setSelectedCandIds] = useState([]);
  const [isExecuting, setIsExecuting] = useState(false);
  const [hiringComplete, setHiringComplete] = useState(null);

  useEffect(() => {
    if (job && candidates.length > 0) {
      const match = bulkMatchCandidates(candidates, job, requiredCount);
      setMatchedData(match);
      // Pre-select the top N matching candidates by default
      setSelectedCandIds(match.candidates.map(c => c.id));
    }
  }, [job, candidates, requiredCount]);

  if (!isOpen || !job) return null;

  const catConfig = getCategoryById(job.categoryId);

  const toggleCandidate = (id) => {
    setSelectedCandIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleExecuteBulkHire = async () => {
    if (selectedCandIds.length === 0) return;

    setIsExecuting(true);
    try {
      const results = await api.bulkHireCandidates({
        jobId: job.id,
        candidateIds: selectedCandIds,
        clientName: job.company,
        customStipend: job.stipend
      });

      setHiringComplete({
        count: results.length,
        contracts: results.map(r => r.contract),
        message: `Sent ${results.length} workforce offers. Hiring is completed after each worker accepts.`
      });

      if (onHiringCompleted) {
        onHiringCompleted(results);
      }

      setTimeout(() => {
        setIsExecuting(false);
      }, 800);
    } catch (err) {
      setIsExecuting(false);
      alert("Error executing bulk hire: " + err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-600" />
              <span>Bulk AI Workforce Hiring & Contract Engine</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Requisition: <strong>{job.title}</strong> • {job.company}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {!hiringComplete ? (
            <div className="space-y-5">
              {/* Quota Selector & Category Meta */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 text-xs">
                <div>
                  <label className="text-slate-600 font-bold block mb-1">
                    Talent Quota (Associates Required)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={requiredCount}
                      onChange={(e) => setRequiredCount(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-20 px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-indigo-700 text-center text-sm"
                    />
                    <span className="text-slate-500 font-medium">associates</span>
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 block mb-1 font-medium">Domain Category</span>
                  <span className="inline-block font-bold text-slate-800 bg-white px-2.5 py-1 rounded-md border border-slate-200">
                    {catConfig.name}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 block mb-1 font-medium">Contract Rate / Wage</span>
                  <span className="inline-block font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                    {job.stipend || "₹25,000 / month"}
                  </span>
                </div>
              </div>

              {/* AI Ranked Recommendations Pool */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    Top AI-Ranked Candidates ({matchedData?.candidates.length || 0})
                  </h3>
                  <span className="text-xs text-slate-500">
                    Selected: <strong>{selectedCandIds.length}</strong> of {requiredCount} required
                  </span>
                </div>

                <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {matchedData?.candidates.map((cand, idx) => {
                    const isSelected = selectedCandIds.includes(cand.id);
                    return (
                      <div
                        key={cand.id}
                        onClick={() => toggleCandidate(cand.id)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? "bg-indigo-50/80 border-indigo-300 shadow-2xs"
                            : "bg-white border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}} // handled by parent onClick
                            className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                          />
                          <div className="w-9 h-9 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                            {cand.avatar || "WK"}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-bold text-slate-900">{cand.name}</h4>
                              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-700">
                                Rank #{idx + 1}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500">
                              {cand.preferredRole || cand.education} • {cand.location} • {cand.experienceYears || 1.5} yrs exp
                            </p>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                            cand.currentJobScore >= 88 ? "bg-emerald-100 text-emerald-800" :
                            cand.currentJobScore >= 75 ? "bg-indigo-100 text-indigo-800" :
                            "bg-amber-100 text-amber-800"
                          }`}>
                            <Sparkles className="w-3 h-3" />
                            {cand.currentJobScore}% Match
                          </span>
                          <span className="block text-[10px] text-slate-400 mt-0.5">
                            {cand.rating > 0 ? `${cand.rating} ★ (${cand.completedGigs || 0} gigs)` : "Unrated Profile"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Agreement Notice */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <strong>Digital Workforce Agreement Generation:</strong> On confirmation, separate individual agreement drafts will be created for each of the <strong>{selectedCandIds.length}</strong> selected candidate(s). Individual milestone schedules and shift attendance tracking will be initialized.
                </div>
              </div>
            </div>
          ) : (
            /* Success confirmation */
            <div className="py-8 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Bulk Hiring Successfully Executed!
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  {hiringComplete.message}
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-left max-w-lg mx-auto space-y-2">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Generated Contracts ({hiringComplete.contracts.length})
                </h4>
                <div className="space-y-1.5 max-h-[160px] overflow-y-auto text-xs">
                  {hiringComplete.contracts.map((c) => (
                    <div key={c.id} className="flex items-center justify-between py-1 border-b border-slate-200/60 last:border-0">
                      <span className="font-mono text-indigo-600 font-semibold">{c.id}</span>
                      <span className="font-medium text-slate-800">{c.candidateName}</span>
                      <span className="font-semibold text-emerald-700">{c.stipend}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            {!hiringComplete && (
              <span>Ready to engage <strong>{selectedCandIds.length}</strong> talent associates with digital agreements.</span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              {hiringComplete ? "Close" : "Cancel"}
            </button>

            {!hiringComplete && (
              <button
                type="button"
                disabled={selectedCandIds.length === 0 || isExecuting}
                onClick={handleExecuteBulkHire}
                className={`px-5 py-2 text-xs font-bold text-white rounded-lg shadow-sm flex items-center gap-2 transition-all cursor-pointer ${
                  selectedCandIds.length === 0 || isExecuting
                    ? "bg-slate-400 cursor-not-allowed"
                    : "bg-emerald-600 hover:bg-emerald-700 hover:shadow"
                }`}
              >
                {isExecuting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating Agreements...
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4" />
                    Confirm Bulk Hire ({selectedCandIds.length} Associates)
                  </>
                )}
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
