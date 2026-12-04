import React from "react";
import { RefreshCw, SlidersHorizontal } from "lucide-react";
import { DEFAULT_MATCH_WEIGHTS, normalizeWeightsTo100 } from "../utils/matchingEngine.js";

const FACTOR_CONFIG = [
  { key: "skills", label: "Skills Match", hint: "Required competencies & technical skills" },
  { key: "experience", label: "Experience Level", hint: "Relevant years of work experience" },
  { key: "location", label: "Location Proximity", hint: "City / site distance or remote fit" },
  { key: "availability", label: "Availability / Shift", hint: "Immediate joining & shift alignment" },
  { key: "rating", label: "Employer Rating", hint: "Cumulative client feedback rating" },
  { key: "pastPerf", label: "Past Performance & KYC", hint: "Completed gigs & verification status" }
];

/** Interactive 6-factor AI matching weight editor for companies. */
export default function MatchWeightsEditor({
  weights = DEFAULT_MATCH_WEIGHTS,
  onChange,
  errorMessage = ""
}) {
  const current = { ...DEFAULT_MATCH_WEIGHTS, ...(weights || {}) };
  const total = FACTOR_CONFIG.reduce((sum, f) => sum + (Number(current[f.key]) || 0), 0);

  const handleFactorChange = (key, rawVal) => {
    const parsed = Math.min(100, Math.max(0, Math.round(Number(rawVal) || 0)));
    onChange({ ...current, [key]: parsed });
  };

  return (
    <div className="space-y-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-semibold text-slate-800">
          <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
          <span>AI Match Engine Factor Priorities</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
            total === 100
              ? "bg-emerald-100 text-emerald-800"
              : total > 0
                ? "bg-amber-100 text-amber-800"
                : "bg-rose-100 text-rose-800"
          }`}>
            Total: {total}%
          </span>
          {total !== 100 && total > 0 && (
            <button
              type="button"
              onClick={() => onChange(normalizeWeightsTo100(current))}
              className="px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold cursor-pointer"
            >
              Balance to 100%
            </button>
          )}
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_MATCH_WEIGHTS })}
            className="text-[11px] text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Reset Defaults</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {FACTOR_CONFIG.map(({ key, label, hint }) => (
          <div key={key} className="bg-white p-2.5 rounded-lg border border-slate-200 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-800">{label}</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={current[key]}
                  onChange={(e) => handleFactorChange(key, e.target.value)}
                  className="w-14 px-1.5 py-0.5 border border-slate-300 rounded text-right font-mono font-bold text-indigo-700"
                />
                <span className="text-slate-500 font-semibold">%</span>
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={current[key]}
              onChange={(e) => handleFactorChange(key, e.target.value)}
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <p className="text-[10px] text-slate-500">{hint}</p>
          </div>
        ))}
      </div>

      {total !== 100 && total > 0 && (
        <p className="text-[11px] text-amber-700 font-medium">
          Weights are automatically scaled to 100% when saved and scored.
        </p>
      )}
      {errorMessage && (
        <p className="text-[11px] text-rose-600 font-semibold">{errorMessage}</p>
      )}
    </div>
  );
}
