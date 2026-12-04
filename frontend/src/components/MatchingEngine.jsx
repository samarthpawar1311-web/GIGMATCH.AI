import React, { useState } from 'react';
import { RefreshCw, CheckCircle2, XCircle } from 'lucide-react';
import { calculateWeightedScore } from '../utils/matchingEngine';

export default function MatchingEngine() {
  const [metrics, setMetrics] = useState({
    skillsScore: 92,
    expScore: 85,
    locScore: 100,
    availScore: 95,
    ratingScore: 95,
    pastPerfScore: 90
  });

  const handleSliderChange = (key, val) => {
    setMetrics(prev => ({
      ...prev,
      [key]: parseFloat(val)
    }));
  };

  const handleReset = () => {
    setMetrics({
      skillsScore: 92,
      expScore: 85,
      locScore: 100,
      availScore: 95,
      ratingScore: 95,
      pastPerfScore: 90
    });
  };

  const result = calculateWeightedScore(metrics);

  const parameters = [
    { 
      id: "skillsScore", 
      label: "1. Skills Extraction Match", 
      weight: "30%", 
      pts: result.breakdown.ptsSkills, 
      max: 30,
      desc: "Cosine similarity between job description requirements and worker NLP skill profile." 
    },
    { 
      id: "expScore", 
      label: "2. Relevant Experience Level", 
      weight: "20%", 
      pts: result.breakdown.ptsExp, 
      max: 20,
      desc: "Years of verified gig/apprentice projects relative to requisition requirements." 
    },
    { 
      id: "locScore", 
      label: "3. Location Proximity / Remote Readiness", 
      weight: "15%", 
      pts: result.breakdown.ptsLoc, 
      max: 15,
      desc: "Geo-distance, same-city availability, or remote workspace verification." 
    },
    { 
      id: "availScore", 
      label: "4. Immediate Availability / Bandwidth", 
      weight: "15%", 
      pts: result.breakdown.ptsAvail, 
      max: 15,
      desc: "Available working hours per week matching project schedule." 
    },
    { 
      id: "ratingScore", 
      label: "5. Employer Review Rating Score", 
      weight: "10%", 
      pts: result.breakdown.ptsRating, 
      max: 10,
      desc: "Normalized cumulative ratings across previous employer engagements (out of 5 stars)." 
    },
    { 
      id: "pastPerfScore", 
      label: "6. Past Performance & Milestone QC", 
      weight: "10%", 
      pts: result.breakdown.ptsPastPerf, 
      max: 10,
      desc: "On-time milestone delivery rate and zero contract dispute index." 
    },
  ];

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-purple-900 to-slate-900 rounded-2xl p-6 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-indigo-300 text-xs font-semibold tracking-wide uppercase mb-1">
            <span>Algorithmic Candidate Ranking Engine</span>
            <span>•</span>
            <span>Transparent 6-Factor Weighted Scoring</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Candidate Matching Simulation Sandbox</h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
            Calibrate and inspect our transparent 6-factor candidate ranking formula. Adjust weights and candidate attribute scores to test allocation across tiers in real time.
          </p>
        </div>

        <button
          onClick={handleReset}
          className="px-4 py-2 bg-indigo-700/80 hover:bg-indigo-600 rounded-xl text-xs font-medium border border-indigo-500/40 flex items-center space-x-1.5 cursor-pointer self-start md:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Reset Defaults</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Sliders Area (7 cols) */}
        <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900 text-base">Candidate Evaluation Sliders</h3>
            <span className="text-xs text-slate-400 font-mono">Total Weight = 100%</span>
          </div>

          <div className="space-y-4">
            {parameters.map((param) => (
              <div key={param.id} className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-slate-800">
                    {param.label} <span className="text-indigo-600 font-bold">({param.weight})</span>
                  </span>
                  <span className="font-mono font-bold text-indigo-700 text-sm">
                    {metrics[param.id]}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={metrics[param.id]}
                  onChange={(e) => handleSliderChange(param.id, e.target.value)}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <p className="text-[11px] text-slate-500">{param.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Real-time Math & Output Area (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          
          {/* Master Output Card */}
          <div className="bg-gradient-to-br from-indigo-600 via-indigo-700 to-purple-800 p-6 rounded-2xl text-white shadow-lg space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold tracking-wider uppercase text-indigo-200">
                Composite Output
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-white text-indigo-700 shadow-xs">
                {result.tier}
              </span>
            </div>

            <div className="text-center py-2">
              <div className="text-6xl font-black tracking-tight">{result.total}%</div>
              <p className="text-xs text-indigo-200 mt-1">Final Weighted Match Score</p>
            </div>

            {/* Score Breakdown Table */}
            <div className="bg-indigo-950/40 p-3.5 rounded-xl border border-indigo-400/30 text-xs space-y-1.5 font-mono">
              <div className="flex justify-between text-indigo-200">
                <span>Skills (30%):</span>
                <span className="text-white font-bold">{result.breakdown.ptsSkills} / 30 pts</span>
              </div>
              <div className="flex justify-between text-indigo-200">
                <span>Experience (20%):</span>
                <span className="text-white font-bold">{result.breakdown.ptsExp} / 20 pts</span>
              </div>
              <div className="flex justify-between text-indigo-200">
                <span>Location (15%):</span>
                <span className="text-white font-bold">{result.breakdown.ptsLoc} / 15 pts</span>
              </div>
              <div className="flex justify-between text-indigo-200">
                <span>Availability (15%):</span>
                <span className="text-white font-bold">{result.breakdown.ptsAvail} / 15 pts</span>
              </div>
              <div className="flex justify-between text-indigo-200">
                <span>Rating (10%):</span>
                <span className="text-white font-bold">{result.breakdown.ptsRating} / 10 pts</span>
              </div>
              <div className="flex justify-between text-indigo-200">
                <span>Past Perf. (10%):</span>
                <span className="text-white font-bold">{result.breakdown.ptsPastPerf} / 10 pts</span>
              </div>
              <div className="border-t border-indigo-400/40 pt-1.5 flex justify-between font-bold text-white text-sm">
                <span>Calculated Total:</span>
                <span>{result.total} / 100</span>
              </div>
            </div>
          </div>

          {/* Innovation Comparison Box */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <h4 className="font-bold text-slate-800 text-sm">Key Innovation Over Traditional Job Portals</h4>
            <div className="text-xs space-y-2.5 text-slate-600">
              <div className="flex items-start space-x-2">
                <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-800">Traditional Portals:</strong> Keyword-only search, unweighted resume dumps, no domain-specific score adjustment.
                </span>
              </div>
              <div className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-800">Our Platform:</strong> Automated competency extraction, 6-parameter weighted ranking, explainable score breakdown, and digital workforce agreements.
                </span>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
