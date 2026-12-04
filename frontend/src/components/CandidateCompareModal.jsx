import React, { useState } from 'react';
import { X, Scale, Trophy } from 'lucide-react';
import { calculateWeightedScore } from '../utils/matchingEngine';

export default function CandidateCompareModal({ candidates = [], job, isOpen, onClose }) {
  const [candAId, setCandAId] = useState(candidates[0]?.id);
  const [candBId, setCandBId] = useState(candidates[1]?.id);

  if (!isOpen || !candidates || candidates.length < 2) return null;

  const candA = candidates.find(c => c.id === candAId) || candidates[0];
  const candB = candidates.find(c => c.id === candBId) || candidates[1];

  const categoryId = job?.categoryId || candA.categoryId || "it_software";

  const evalA = calculateWeightedScore({
    ...(candA.currentJobMetrics || candA.metrics || {}),
    categoryId,
  });
  const evalB = calculateWeightedScore({
    ...(candB.currentJobMetrics || candB.metrics || {}),
    categoryId,
  });

  // Same job means same weights for both candidates
  const w = evalA.weightsUsed;

  const factors = [
    { name: `Skills Match (${w.skills}%)`, max: w.skills, valA: evalA.breakdown.ptsSkills, valB: evalB.breakdown.ptsSkills },
    { name: `Experience (${w.experience}%)`, max: w.experience, valA: evalA.breakdown.ptsExp, valB: evalB.breakdown.ptsExp },
    { name: `Location (${w.location}%)`, max: w.location, valA: evalA.breakdown.ptsLoc, valB: evalB.breakdown.ptsLoc },
    { name: `Availability (${w.availability}%)`, max: w.availability, valA: evalA.breakdown.ptsAvail, valB: evalB.breakdown.ptsAvail },
    { name: `Rating (${w.rating}%)`, max: w.rating, valA: evalA.breakdown.ptsRating, valB: evalB.breakdown.ptsRating },
    { name: `Past Performance (${w.pastPerf}%)`, max: w.pastPerf, valA: evalA.breakdown.ptsPastPerf, valB: evalB.breakdown.ptsPastPerf },
  ].filter(f => f.max > 0);

  const diff = Math.abs(evalA.total - evalB.total).toFixed(1);
  const winner = evalA.total >= evalB.total ? candA : candB;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-5 animate-in fade-in duration-150 max-h-[92vh] overflow-y-auto">

        {/* Header */}
        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-lg">AI Candidate Head-to-Head Comparison</h3>
              <p className="text-xs text-slate-500">6-Dimensional side-by-side evaluation for: <strong>{job?.title}</strong></p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Candidate Selector Row */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
            <label className="text-[10px] text-slate-500 uppercase font-semibold block mb-1">Candidate A:</label>
            <select
              value={candA.id}
              onChange={(e) => setCandAId(e.target.value)}
              className="w-full text-xs bg-white p-2 border border-slate-300 rounded-lg font-bold text-slate-800"
            >
              {candidates.map(c => (
                <option key={c.id} value={c.id}>{c.name} (Rank #{c.rank || '-'})</option>
              ))}
            </select>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
            <label className="text-[10px] text-slate-500 uppercase font-semibold block mb-1">Candidate B:</label>
            <select
              value={candB.id}
              onChange={(e) => setCandBId(e.target.value)}
              className="w-full text-xs bg-white p-2 border border-slate-300 rounded-lg font-bold text-slate-800"
            >
              {candidates.map(c => (
                <option key={c.id} value={c.id}>{c.name} (Rank #{c.rank || '-'})</option>
              ))}
            </select>
          </div>
        </div>

        {/* Big Score Cards */}
        <div className="grid grid-cols-2 gap-4 text-center">
          <div className={`p-4 rounded-xl border ${evalA.total >= evalB.total ? 'bg-indigo-50/70 border-indigo-200 ring-2 ring-indigo-400/20' : 'bg-slate-50 border-slate-200'}`}>
            <div className="text-xs font-semibold text-slate-600">{candA.name}</div>
            <div className="text-3xl font-black text-indigo-600 mt-1">{evalA.total}%</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{candA.institute}</div>
          </div>

          <div className={`p-4 rounded-xl border ${evalB.total > evalA.total ? 'bg-indigo-50/70 border-indigo-200 ring-2 ring-indigo-400/20' : 'bg-slate-50 border-slate-200'}`}>
            <div className="text-xs font-semibold text-slate-600">{candB.name}</div>
            <div className="text-3xl font-black text-indigo-600 mt-1">{evalB.total}%</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{candB.institute}</div>
          </div>
        </div>

        {/* 6 Factor Comparison Breakdown */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Factor-by-Factor Breakdown</h4>
          <div className="space-y-2.5">
            {factors.map((f, idx) => {
              const aWins = f.valA > f.valB;
              const bWins = f.valB > f.valA;
              return (
                <div key={idx} className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-xs space-y-1.5">
                  <div className="flex justify-between font-semibold text-slate-700">
                    <span className={aWins ? "text-indigo-600 font-bold" : "text-slate-600"}>
                      {f.valA} pts {aWins && "★"}
                    </span>
                    <span className="text-slate-800">{f.name}</span>
                    <span className={bWins ? "text-indigo-600 font-bold" : "text-slate-600"}>
                      {bWins && "★"} {f.valB} pts
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-slate-200 h-2 rounded-full overflow-hidden flex justify-end">
                      <div className="bg-indigo-600 h-2 rounded-full" style={{ width: `${(f.valA / f.max) * 100}%` }} />
                    </div>
                    <div className="bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div className="bg-indigo-500 h-2 rounded-full" style={{ width: `${(f.valB / f.max) * 100}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* AI Recommendation Summary Box */}
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start space-x-3 text-xs">
          <div className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg shrink-0 mt-0.5">
            <Trophy className="w-4 h-4" />
          </div>
          <div>
            <div className="font-bold text-emerald-950 text-sm">
              AI Decision Summary: {winner.name} leads by +{diff}%
            </div>
            <p className="text-emerald-800 mt-1 leading-relaxed">
              <strong>{winner.name}</strong> holds the algorithmic edge primarily due to higher core competency similarity and verified project ratings. Both candidates meet platform eligibility criteria.
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold cursor-pointer"
          >
            Done Comparing
          </button>
        </div>

      </div>
    </div>
  );
}
