import React, { useState } from "react";
import { Plus, X } from "lucide-react";
import {
  WORKFORCE_CATEGORIES,
  formatCustomDomainId,
  getCategoryById,
  isCustomDomainId
} from "../data/categories.js";

/** Multi-select checkbox picker for the 10 canonical workforce domains plus custom domains. */
export default function DomainMultiSelect({ selectedDomains = [], onChange, errorMessage = "" }) {
  const customSelected = selectedDomains.filter(isCustomDomainId);
  const [showCustomInput, setShowCustomInput] = useState(customSelected.length > 0);
  const [customDomainInput, setCustomDomainInput] = useState("");
  const [customInputError, setCustomInputError] = useState("");

  const toggleDomain = (domainId) => {
    const exists = selectedDomains.includes(domainId);
    const next = exists
      ? selectedDomains.filter(id => id !== domainId)
      : [...selectedDomains, domainId];
    onChange(next);
  };

  const handleAddCustomDomain = () => {
    const rawLabel = customDomainInput.replace(/\s+/g, " ").trim();
    if (rawLabel.length < 2) {
      setCustomInputError("Enter at least 2 characters for the custom domain.");
      return;
    }

    const matchingStandard = WORKFORCE_CATEGORIES.find(
      c => c.name.toLowerCase() === rawLabel.toLowerCase() || c.shortName.toLowerCase() === rawLabel.toLowerCase()
    );
    if (matchingStandard) {
      if (!selectedDomains.includes(matchingStandard.id)) {
        onChange([...selectedDomains, matchingStandard.id]);
      }
      setCustomDomainInput("");
      setCustomInputError("");
      return;
    }

    const customId = formatCustomDomainId(rawLabel);
    if (!customId) {
      setCustomInputError("Enter a valid domain name.");
      return;
    }

    const duplicateCustom = selectedDomains.some(
      id => isCustomDomainId(id) && getCategoryById(id).name.toLowerCase() === customId.slice(7).toLowerCase()
    );
    if (duplicateCustom) {
      setCustomInputError("This custom domain is already selected.");
      return;
    }

    onChange([...selectedDomains, customId]);
    setCustomDomainInput("");
    setCustomInputError("");
  };

  const handleToggleOther = () => {
    if (showCustomInput && customSelected.length === 0) {
      setShowCustomInput(false);
      setCustomDomainInput("");
      setCustomInputError("");
    } else {
      setShowCustomInput(true);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block font-semibold text-slate-700">
          Workforce Domains * <span className="text-slate-400 font-normal">(Select one or more)</span>
        </label>
        <span className="text-[11px] font-semibold text-indigo-600">
          {selectedDomains.length} selected
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto p-2.5 border border-slate-200 rounded-xl bg-slate-50/60">
        {WORKFORCE_CATEGORIES.map((category) => {
          const checked = selectedDomains.includes(category.id);
          return (
            <label
              key={category.id}
              className={`flex items-start gap-2 p-2 rounded-lg border text-xs cursor-pointer transition-all ${
                checked
                  ? "bg-indigo-50 border-indigo-400 text-indigo-900 shadow-2xs"
                  : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleDomain(category.id)}
                className="mt-0.5 w-3.5 h-3.5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer shrink-0"
              />
              <span className="font-medium leading-snug">{category.name}</span>
            </label>
          );
        })}

        {/* 11th Option: Other (Custom Domain) */}
        <label
          className={`sm:col-span-2 flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer transition-all ${
            showCustomInput || customSelected.length > 0
              ? "bg-indigo-50 border-indigo-400 text-indigo-900 shadow-2xs"
              : "bg-white border-dashed border-slate-300 text-slate-700 hover:border-indigo-300"
          }`}
        >
          <input
            type="checkbox"
            checked={showCustomInput || customSelected.length > 0}
            onChange={handleToggleOther}
            className="w-3.5 h-3.5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer shrink-0"
          />
          <span className="font-semibold">Other (Add Custom Domain not listed above)</span>
        </label>
      </div>

      {(showCustomInput || customSelected.length > 0) && (
        <div className="p-2.5 rounded-xl border border-indigo-200 bg-indigo-50/40 space-y-2">
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={42}
              value={customDomainInput}
              onChange={(e) => {
                setCustomDomainInput(e.target.value);
                if (customInputError) setCustomInputError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddCustomDomain();
                }
              }}
              placeholder="Type custom domain (e.g. Renewable Energy, EdTech, Aviation)"
              className="flex-1 px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="button"
              onClick={handleAddCustomDomain}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>

          {customInputError && (
            <p className="text-[11px] font-medium text-rose-600">{customInputError}</p>
          )}

          {customSelected.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {customSelected.map(domainId => (
                <span
                  key={domainId}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-600 text-white text-[11px] font-semibold"
                >
                  <span>{getCategoryById(domainId).name}</span>
                  <button
                    type="button"
                    onClick={() => toggleDomain(domainId)}
                    className="hover:text-indigo-200 cursor-pointer"
                    title="Remove custom domain"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {errorMessage && (
        <p className="text-[11px] font-semibold text-rose-600">{errorMessage}</p>
      )}
    </div>
  );
}
