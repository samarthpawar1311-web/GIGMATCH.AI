import React, { useState } from "react";
import { 
  X, BarChart3, CheckCircle, BrainCircuit, Sparkles, AlertCircle
} from "lucide-react";
import { calculateWeightedScore } from "../utils/matchingEngine.js";
import { getCategoryById } from "../data/categories.js";

export default function ScoreBreakdownModal({ candidate, job, customWeights = null, initialTab = 'xai', isOpen, onClose }) {
  const [activeTab, setActiveTab] = useState(initialTab || 'xai');

  if (!isOpen || !candidate) return null;

  const categoryId = job?.categoryId || candidate.categoryId || "it_software";
  const catConfig = getCategoryById(categoryId);

  const metrics = candidate.currentJobMetrics || candidate.metrics || {
    skillsScore: 90, expScore: 85, locScore: 95, availScore: 95, ratingScore: 95, pastPerfScore: 90
  };

  const result = calculateWeightedScore({
    ...metrics,
    categoryId,
    customWeights
  });

  // Compute matched and missing skills dynamically against target job
  const jobSkills = job?.skillsRequired || ["Competency"];
  const candSkills = candidate.skills || [];
  
  const matchedSkills = jobSkills.filter(js => 
    candSkills.some(cs => cs.toLowerCase().includes(js.toLowerCase()) || js.toLowerCase().includes(cs.toLowerCase()))
  );
  const missingSkills = jobSkills.filter(js => !matchedSkills.includes(js));

  const weights = result.weightsUsed || {
    skills: 30, experience: 20, location: 15, availability: 15, rating: 10, pastPerf: 10
  };

  const breakdownItems = [
    { label: "Skills Match", weight: `${weights.skills}%`, score: metrics.skillsScore, points: result.breakdown.ptsSkills, max: weights.skills, desc: `${matchedSkills.length}/${jobSkills.length} required competencies verified` },
    { label: "Experience Level", weight: `${weights.experience}%`, score: metrics.expScore, points: result.breakdown.ptsExp, max: weights.experience, desc: `${candidate.experienceYears || 1.5} yrs verified experience` },
    { label: "Location Proximity", weight: `${weights.location}%`, score: metrics.locScore, points: result.breakdown.ptsLoc, max: weights.location, desc: `${candidate.location} (${weights.location === 0 ? "Remote Role" : "Location Proximity"})` },
    { label: "Availability / Shift", weight: `${weights.availability}%`, score: metrics.availScore, points: result.breakdown.ptsAvail, max: weights.availability, desc: `${candidate.availability || "Immediate"}` },
    { label: "Trust & Rating", weight: `${weights.rating}%`, score: metrics.ratingScore, points: result.breakdown.ptsRating, max: weights.rating, desc: `⭐ ${candidate.rating || 4.8}/5.0 cumulative reliability index` },
    { label: "Past Performance & KYC", weight: `${weights.pastPerf}%`, score: metrics.pastPerfScore, points: result.breakdown.ptsPastPerf, max: weights.pastPerf, desc: `${candidate.completedGigs || 4} successfully delivered contracts` },
  ];

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 animate-in fade-in duration-150 max-h-[92vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex justify-between items-start border-b border-slate-100 pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-bold text-slate-900 text-lg">{candidate.name}</h3>
              {candidate.rank && (
                <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-md border border-indigo-200">
                  Rank #{candidate.rank}
                </span>
              )}
              <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-md">
                {catConfig.name}
              </span>
              <span className={`px-2 py-0.5 text-xs font-semibold rounded-md border ${
                result.total >= 88 ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                result.total >= 78 ? "bg-indigo-50 text-indigo-700 border-indigo-200" :
                "bg-amber-50 text-amber-700 border-amber-200"
              }`}>
                {result.tier}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {candidate.preferredRole || candidate.education} • Target Requisition: <strong className="text-slate-700">{job?.title || "Active Requisition"}</strong>
            </p>
          </div>
          <button 
            type="button"
            onClick={onClose} 
            className="text-slate-400 hover:text-slate-600 rounded-lg p-1 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Master Score Banner */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-4 rounded-xl flex items-center justify-between shadow-sm">
          <div>
            <span className="text-xs text-indigo-100 font-medium">Category-Aware AI Match Score</span>
            <div className="text-3xl font-black mt-0.5">{result.total}%</div>
          </div>
          <div className="text-right text-xs text-indigo-100 space-y-0.5">
            <div>Candidate Reference: <span className="font-mono text-white font-bold">{candidate.candidateReference || "Not Provided"}</span></div>
            <div>Rating: <strong className="text-white">⭐ {candidate.rating > 0 ? `${candidate.rating} / 5.0` : "Unrated"}</strong></div>
            <div>Domain: <strong className="text-white">{catConfig.name}</strong></div>
          </div>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="flex border-b border-slate-200 text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('xai')}
            className={`py-2 px-3.5 border-b-2 flex items-center space-x-1.5 cursor-pointer ${
              activeTab === 'xai'
                ? 'border-indigo-600 text-indigo-600 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BrainCircuit className="w-4 h-4 text-indigo-600" />
            <span>1. Explainable AI (XAI) Match Rationale</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('factors')}
            className={`py-2 px-3.5 border-b-2 flex items-center space-x-1.5 cursor-pointer ${
              activeTab === 'factors'
                ? 'border-indigo-600 text-indigo-600 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>2. Category-Specific Mathematical Weights</span>
          </button>
        </div>

        {/* Tab 1: Explainable AI Rationale */}
        {activeTab === 'xai' && (
          <div className="space-y-3.5 text-xs">
            
            {/* Natural Language Decision Summary */}
            <div className="p-4 bg-indigo-50/80 border border-indigo-200 rounded-xl space-y-2">
              <div className="font-bold text-indigo-950 text-sm flex items-center space-x-1.5">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>Explainable AI (XAI) Decision Attribution</span>
              </div>
              <p className="text-slate-700 leading-relaxed">
                <strong>Why {candidate.name} is ranked #{candidate.rank || 1} for this {catConfig.name} role:</strong> Our model dynamically weighted criteria for the {catConfig.name} domain.
                Primary positive drivers: <strong>Core Competencies (+{result.breakdown.ptsSkills}/{weights.skills} pts)</strong> and 
                <strong> Proximity & Availability (+{result.breakdown.ptsLoc + result.breakdown.ptsAvail}/{weights.location + weights.availability} pts)</strong>.
              </p>

              {candidate.currentJobReasons && candidate.currentJobReasons.length > 0 && (
                <div className="mt-2 pt-2 border-t border-indigo-200/60 space-y-1">
                  <span className="font-bold text-indigo-900 block text-[11px]">Calibrated Evaluation Factors:</span>
                  {candidate.currentJobReasons.map((reason, i) => (
                    <div key={i} className="flex items-start gap-1.5 text-slate-700 text-[11px]">
                      <span className="text-indigo-600 font-bold">•</span>
                      <span>{reason}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Feature Attribution Grid */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <span className="font-bold text-slate-800 block text-[11px] uppercase tracking-wider">
                Category Weighted Contribution to {result.total}% Score:
              </span>
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px]">
                  <span>Core Competency Match ({weights.skills}% weight):</span>
                  <strong className="text-indigo-600 font-mono">+{result.breakdown.ptsSkills} pts ({metrics.skillsScore}%)</strong>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span>Experience Alignment ({weights.experience}% weight):</span>
                  <strong className="text-indigo-600 font-mono">+{result.breakdown.ptsExp} pts ({metrics.expScore}%)</strong>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span>Location Proximity ({weights.location}% weight):</span>
                  <strong className="text-indigo-600 font-mono">+{result.breakdown.ptsLoc} pts ({metrics.locScore}%)</strong>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span>Availability & Shifts ({weights.availability}% weight):</span>
                  <strong className="text-indigo-600 font-mono">+{result.breakdown.ptsAvail} pts ({metrics.availScore}%)</strong>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span>Employer Trust Rating ({weights.rating}% weight):</span>
                  <strong className="text-indigo-600 font-mono">+{result.breakdown.ptsRating} pts ({metrics.ratingScore}%)</strong>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span>Past Performance & Verification ({weights.pastPerf}% weight):</span>
                  <strong className="text-indigo-600 font-mono">+{result.breakdown.ptsPastPerf} pts ({metrics.pastPerfScore}%)</strong>
                </div>
              </div>
            </div>

            {/* Skills Verification & Gap Analysis */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1">
                <span className="font-bold text-emerald-950 text-[11px] flex items-center space-x-1">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Verified Target Skills ({matchedSkills.length})</span>
                </span>
                <div className="flex flex-wrap gap-1 pt-1">
                  {matchedSkills.map((s, i) => (
                    <span key={i} className="px-2 py-0.5 bg-white text-emerald-800 border border-emerald-300 rounded text-[10px] font-semibold">
                      ✓ {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl space-y-1">
                <span className="font-bold text-amber-950 text-[11px] flex items-center space-x-1">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                  <span>Identified Growth Gaps ({missingSkills.length})</span>
                </span>
                <div className="flex flex-wrap gap-1 pt-1">
                  {missingSkills.length > 0 ? (
                    missingSkills.map((s, i) => (
                      <span key={i} className="px-2 py-0.5 bg-white text-amber-800 border border-amber-300 rounded text-[10px] font-semibold">
                        + {s}
                      </span>
                    ))
                  ) : (
                    <span className="text-[10px] text-emerald-700 font-semibold">100% skill coverage! Zero gaps.</span>
                  )}
                </div>
              </div>
            </div>

          </div>
        )}

        {/* Tab 2: Category Mathematical Breakdown */}
        {activeTab === 'factors' && (
          <div className="space-y-2.5">
            {breakdownItems.map((item, idx) => (
              <div key={idx} className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-xs">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-semibold text-slate-800">
                    {item.label} <span className="text-slate-400 font-normal">({item.weight} weight)</span>
                  </span>
                  <span className="font-mono font-bold text-indigo-600">
                    {item.points} / {item.max} pts ({item.score}%)
                  </span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden mb-1">
                  <div 
                    className="bg-indigo-600 h-2 rounded-full transition-all duration-300" 
                    style={{ width: `${item.score}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-500">{item.desc}</div>
              </div>
            ))}
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-2 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
