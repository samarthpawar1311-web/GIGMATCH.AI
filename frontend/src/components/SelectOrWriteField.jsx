import React, { useEffect, useState } from "react";
import { Plus, Check } from "lucide-react";
import { getCategoryById } from "../data/categories.js";

export const CITY_OPTIONS = [
  "Pune",
  "Mumbai",
  "Bengaluru",
  "Delhi NCR",
  "Hyderabad",
  "Chennai",
  "Nagpur",
  "Nashik",
  "Thane",
  "Noida",
  "Ahmedabad",
  "Surat"
];

export const SHIFT_OPTIONS = [
  "Morning Shift (8 AM – 4 PM)",
  "Day Shift (9 AM – 5 PM)",
  "Night Shift (10 PM – 6 AM)",
  "Rotational Shift",
  "Immediate (Full-Day)",
  "Part-Time / Flexible"
];

export const WAGE_OPTIONS = [
  "₹600/day",
  "₹750/day",
  "₹900/day",
  "₹1,200/day",
  "₹15,000/month",
  "₹20,000/month",
  "₹28,000/month",
  "₹35,000/month"
];

export const EDUCATION_OPTIONS = [
  "No Formal Degree Required",
  "10th Pass (SSC)",
  "12th Pass (HSC)",
  "ITI / Vocational Trade Certified",
  "Polytechnic Diploma",
  "Bachelor's Degree (B.A / B.Com / B.Sc / B.Tech)",
  "Postgraduate / Master's"
];

export function getRoleOptionsForCategory(categoryId) {
  const cat = getCategoryById(categoryId || "general");
  return Array.isArray(cat?.subcategories) ? cat.subcategories.map(s => s.title) : [];
}

export function getSuggestedSkillsForCategory(categoryId) {
  const cat = getCategoryById(categoryId || "general");
  const all = [];
  for (const sub of cat?.subcategories || []) {
    for (const sk of sub.defaultSkills || []) {
      all.push(sk);
    }
  }
  return Array.from(new Set(all)).slice(0, 12);
}

/**
 * Single clean control:
 * - Shows ONE dropdown with presets + "Other (Write custom)..."
 * - When "Other" is selected (or value is custom), switches in-place to ONE text box so user can write freely,
 *   with a quick "Back to list" button to return to dropdown options.
 */
export function SelectOrWriteField({
  label,
  value = "",
  onChange,
  options = [],
  placeholder = "Type custom value...",
  required = false
}) {
  const isPreset = !value || options.includes(value);
  const [isOtherMode, setIsOtherMode] = useState(() => Boolean(value && !options.includes(value)));

  useEffect(() => {
    if (value && !options.includes(value)) {
      setIsOtherMode(true);
    }
  }, [value, options]);

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label className="block font-semibold text-slate-700">
          {label}{required ? " *" : ""}
        </label>
        {isOtherMode && (
          <button
            type="button"
            onClick={() => {
              setIsOtherMode(false);
              if (!options.includes(value)) onChange("");
            }}
            className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
          >
            Choose from list
          </button>
        )}
      </div>

      {!isOtherMode ? (
        <select
          required={required}
          value={isPreset ? value : "__other__"}
          onChange={(e) => {
            const picked = e.target.value;
            if (picked === "__other__") {
              setIsOtherMode(true);
              if (options.includes(value)) onChange("");
            } else {
              onChange(picked);
            }
          }}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
        >
          <option value="">-- Select {label} --</option>
          {options.map((opt) => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
          <option value="__other__">Other (Write my own)...</option>
        </select>
      ) : (
        <input
          type="text"
          required={required}
          autoFocus
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-3 py-2 border border-emerald-400 rounded-lg bg-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      )}
    </div>
  );
}

/**
 * Single clean skills picker: clickable category chips + ONE text box to add custom skills (or edit selected).
 */
export function SkillsSelectOrWrite({
  label = "Skills",
  categoryId = "general",
  skillsText = "",
  onChange
}) {
  const [customInput, setCustomInput] = useState("");
  const currentSkills = String(skillsText || "")
    .split(",")
    .map(s => s.trim())
    .filter(Boolean);
  const currentLower = new Set(currentSkills.map(s => s.toLowerCase()));
  const suggested = getSuggestedSkillsForCategory(categoryId);
  const allChips = Array.from(new Set([...suggested, ...currentSkills]));

  const toggleSkill = (skill) => {
    const exists = currentLower.has(skill.toLowerCase());
    const next = exists
      ? currentSkills.filter(s => s.toLowerCase() !== skill.toLowerCase())
      : [...currentSkills, skill];
    onChange(next.join(", "));
  };

  const addCustomSkill = () => {
    const parts = customInput.split(",").map(s => s.trim()).filter(Boolean);
    if (!parts.length) return;
    const merged = [...currentSkills];
    for (const part of parts) {
      if (!merged.some(s => s.toLowerCase() === part.toLowerCase())) {
        merged.push(part);
      }
    }
    onChange(merged.join(", "));
    setCustomInput("");
  };

  return (
    <div className="space-y-2">
      <label className="block font-semibold text-slate-700">{label} (Select chips or write Other)</label>

      {allChips.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {allChips.map((sk) => {
            const active = currentLower.has(sk.toLowerCase());
            return (
              <button
                key={sk}
                type="button"
                onClick={() => toggleSkill(sk)}
                className={`px-2 py-1 rounded-lg text-[11px] font-medium border flex items-center gap-1 transition-all cursor-pointer ${
                  active
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                    : "bg-slate-50 text-slate-700 border-slate-300 hover:border-emerald-400"
                }`}
              >
                {active ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3 text-slate-400" />}
                <span>{sk}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="flex gap-1.5">
        <input
          type="text"
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCustomSkill();
            }
          }}
          placeholder="Other skill (write & press Enter or Add)"
          className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
        <button
          type="button"
          onClick={addCustomSkill}
          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold cursor-pointer"
        >
          + Add
        </button>
      </div>
    </div>
  );
}
