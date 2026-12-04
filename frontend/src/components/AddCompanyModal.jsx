import React, { useState } from 'react';
import { X, Plus, Building2, Eye, EyeOff } from 'lucide-react';
import { api } from '../services/api.js';
import DomainMultiSelect from './DomainMultiSelect.jsx';
import MatchWeightsEditor from './MatchWeightsEditor.jsx';
import { DEFAULT_MATCH_WEIGHTS, normalizeWeightsTo100 } from '../utils/matchingEngine.js';

export default function AddCompanyModal({ isOpen, onClose, onCompanyAdded }) {
  const [entity, setEntity] = useState("");
  const [type, setType] = useState("Enterprise Employer");
  const [selectedDomains, setSelectedDomains] = useState([]);
  const [location, setLocation] = useState("Bengaluru");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [customizeWeights, setCustomizeWeights] = useState(false);
  const [matchWeights, setMatchWeights] = useState({ ...DEFAULT_MATCH_WEIGHTS });
  const [domainError, setDomainError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleDomainsChange = (nextDomains) => {
    setSelectedDomains(nextDomains);
    if (nextDomains.length > 0) setDomainError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    if (selectedDomains.length === 0) {
      setDomainError("Please select at least one workforce domain before completing registration.");
      return;
    }

    setIsSubmitting(true);
    try {
      const registered = await api.registerCompanyAccount({
        entity: entity.trim(),
        type,
        location: location.trim(),
        email: email.trim(),
        password,
        domains: selectedDomains,
        matchWeights: customizeWeights ? normalizeWeightsTo100(matchWeights) : null
      });

      onCompanyAdded(registered.verification, {
        token: registered.token,
        company: registered.company,
        user: registered.user
      });
      setEntity("");
      setSelectedDomains([]);
      setEmail("");
      setPassword("");
      setCustomizeWeights(false);
      setMatchWeights({ ...DEFAULT_MATCH_WEIGHTS });
      setDomainError("");
      onClose();
    } catch (err) {
      setSubmitError(err.message || "Error registering company.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 animate-in fade-in duration-150 max-h-[92vh] overflow-y-auto">

        {/* Header */}
        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-lg">Add Company / Establishment</h3>
              <p className="text-xs text-slate-500">Register new enterprise for platform verification</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Company / Establishment Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. CogniCloud Systems Pvt Ltd"
              value={entity}
              onChange={(e) => setEntity(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Establishment Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option>Enterprise Employer</option>
                <option>B2B Aggregator</option>
                <option>MSME Startup</option>
                <option>Academic Partner</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Headquarters Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <DomainMultiSelect
            selectedDomains={selectedDomains}
            onChange={handleDomainsChange}
            errorMessage={domainError}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Company Account Email *</label>
              <input
                type="email"
                required
                placeholder="e.g. hiring@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Account Password *</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 pr-9 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={customizeWeights}
                onChange={(e) => setCustomizeWeights(e.target.checked)}
                className="w-3.5 h-3.5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
              />
              <span>Customize AI Match Engine Factor Priorities (Optional — default 30/20/15/15/10/10)</span>
            </label>
            {customizeWeights && (
              <MatchWeightsEditor
                weights={matchWeights}
                onChange={setMatchWeights}
              />
            )}
          </div>

          {submitError && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {submitError}
            </div>
          )}

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl font-semibold shadow-xs flex items-center space-x-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isSubmitting ? "Saving..." : "Register Company for Platform KYC"}</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
