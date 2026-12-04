import React, { useState, useRef, useEffect, useMemo } from "react";
import { 
  X, 
  Sparkles, 
  Plus, 
  Briefcase, 
  UploadCloud, 
  Paperclip, 
  FileText, 
  Trash2, 
  Users, 
  DollarSign, 
  Clock, 
  MapPin,
  Calendar
} from "lucide-react";
import { WORKFORCE_CATEGORIES, getCategoryById } from "../data/categories.js";
import { api } from "../services/api.js";
import DomainMultiSelect from "./DomainMultiSelect.jsx";

export default function PostJobModal({
  isOpen,
  onClose,
  onJobCreated,
  registeredDomains = null,
  lockedCompanyName = "",
  onUpdateCompanyDomains = null
}) {
  const availableCategories = useMemo(() => {
    if (Array.isArray(registeredDomains) && registeredDomains.length > 0) {
      const uniqueIds = Array.from(new Set(registeredDomains));
      return uniqueIds.map(id => getCategoryById(id));
    }
    return WORKFORCE_CATEGORIES;
  }, [registeredDomains]);

  const [categoryId, setCategoryId] = useState("general");
  const [subcategoryId, setSubcategoryId] = useState("cleaner");
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState(lockedCompanyName || "MetroCorp Facility Services");
  const [desc, setDesc] = useState("");
  const [wageType, setWageType] = useState("Daily Wage");
  const [stipend, setStipend] = useState("₹750 / day");
  const [requiredCount, setRequiredCount] = useState(5);
  const [duration, setDuration] = useState("1 Month (Renewable)");
  const [location, setLocation] = useState("Bengaluru (Whitefield)");
  const [experienceRequired, setExperienceRequired] = useState("0 - 1 Year");
  const [employmentType, setEmploymentType] = useState("Contract");
  const [shift, setShift] = useState("Morning Shift (6 AM - 2 PM)");
  const [joiningDate, setJoiningDate] = useState(new Date().toISOString().split("T")[0]);
  const [extractedSkills, setExtractedSkills] = useState(["Deep Cleaning", "Sanitization"]);
  const [attachments, setAttachments] = useState([]);
  const [isDraggingAttachments, setIsDraggingAttachments] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDomainPickerOpen, setIsDomainPickerOpen] = useState(false);
  const [draftDomains, setDraftDomains] = useState([]);
  const [domainUpdateError, setDomainUpdateError] = useState("");
  const [isSavingDomains, setIsSavingDomains] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      setIsDomainPickerOpen(false);
      setDomainUpdateError("");
      return;
    }
    if (Array.isArray(registeredDomains)) {
      setDraftDomains(registeredDomains);
    }
    if (lockedCompanyName) {
      setCompany(lockedCompanyName);
    }
    if (availableCategories.length > 0 && !availableCategories.some(cat => cat.id === categoryId)) {
      const firstCat = availableCategories[0];
      setCategoryId(firstCat.id);
      if (firstCat.subcategories && firstCat.subcategories.length > 0) {
        setSubcategoryId(firstCat.subcategories[0].id);
        setTitle(`${firstCat.subcategories[0].title} Staff Requirement`);
        setExtractedSkills(firstCat.subcategories[0].defaultSkills || []);
      }
      setWageType(firstCat.defaultWageType);
      setStipend(firstCat.typicalWageRange?.split(" - ")[0] || "₹800 / day");
    }
  }, [isOpen, lockedCompanyName, availableCategories, categoryId]);

  if (!isOpen) return null;

  const currentCategory = getCategoryById(categoryId);

  const handleCategoryChange = (newCatId) => {
    setCategoryId(newCatId);
    const cat = getCategoryById(newCatId);
    if (cat.subcategories && cat.subcategories.length > 0) {
      setSubcategoryId(cat.subcategories[0].id);
      setTitle(`${cat.subcategories[0].title} Staff Requirement`);
      setExtractedSkills(cat.subcategories[0].defaultSkills || []);
    }
    setWageType(cat.defaultWageType);
    setStipend(cat.typicalWageRange?.split(" - ")[0] || "₹800 / day");
  };

  const handleSaveCompanyDomains = async () => {
    if (!onUpdateCompanyDomains) return;
    if (draftDomains.length === 0) {
      setDomainUpdateError("Select at least one domain before saving.");
      return;
    }
    setDomainUpdateError("");
    setIsSavingDomains(true);
    try {
      const previous = new Set(registeredDomains || []);
      const updated = await onUpdateCompanyDomains(draftDomains);
      const nextDomains = updated?.domains || draftDomains;
      const newlyAdded = nextDomains.find(id => !previous.has(id));
      if (newlyAdded) {
        handleCategoryChange(newlyAdded);
      } else if (!nextDomains.includes(categoryId) && nextDomains.length > 0) {
        handleCategoryChange(nextDomains[0]);
      }
      setIsDomainPickerOpen(false);
    } catch (err) {
      setDomainUpdateError(err.message || "Could not update company domains.");
    } finally {
      setIsSavingDomains(false);
    }
  };

  const handleSubcategoryChange = (newSubId) => {
    setSubcategoryId(newSubId);
    const sub = currentCategory.subcategories.find(s => s.id === newSubId);
    if (sub) {
      setTitle(`${sub.title} Staff Requirement`);
      if (sub.defaultSkills) setExtractedSkills(sub.defaultSkills);
    }
  };

  const handleDescChange = (e) => {
    const text = e.target.value;
    setDesc(text);
    // Intelligent category-aware keyword extraction
    const allKeywords = [
      "Cleaning", "Sanitization", "Safety", "Waste", "Forklift", "Loading", "Wiring", 
      "Plumbing", "Electrical", "CCTV", "PSARA", "Driving", "Delivery", "Nursing", 
      "First Aid", "Tally", "GST", "Accounting", "React", "Node", "Python", "SQL", 
      "Docker", "QA", "Figma", "UI/UX", "Content", "Marketing"
    ];
    const detected = allKeywords.filter(k => text.toLowerCase().includes(k.toLowerCase()));
    if (detected.length > 0) {
      setExtractedSkills(Array.from(new Set([...detected, ...(currentCategory.subcategories.find(s => s.id === subcategoryId)?.defaultSkills?.slice(0, 2) || [])])));
    }
  };

  // Drag and Drop Project Attachments
  const handleAttachmentDrop = async (e) => {
    e.preventDefault();
    setIsDraggingAttachments(false);
    if (e.dataTransfer.files) {
      handleFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files) {
      handleFiles(Array.from(e.target.files));
    }
  };

  const handleFiles = async (files) => {
    const valid = files.filter(f => f.size <= 15 * 1024 * 1024);
    for (const f of valid) {
      const uploaded = await api.uploadFile(f, "job_attachment", "attachment");
      setAttachments(prev => [
        ...prev,
        {
          name: f.name,
          size: `${Math.round(f.size / 1024)} KB`,
          type: f.type,
          url: uploaded.url
        }
      ]);
    }
  };

  const removeAttachment = (index) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    const newJob = {
      id: `GIG-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      title: title.trim() || `${currentCategory.name} Requirement`,
      categoryId,
      subcategoryId,
      company: company.trim(),
      wageType,
      stipend,
      requiredCount: parseInt(requiredCount) || 1,
      hiredCount: 0,
      duration,
      location,
      experienceRequired,
      employmentType,
      shift,
      joiningDate,
      skillsRequired: extractedSkills.length > 0 ? extractedSkills : ["Competent Worker"],
      candidatesCount: 0,
      status: "Active Hiring",
      description: desc.trim() || `Requisition for ${title} under ${currentCategory.name}.`,
      attachments
    };

    try {
      const created = await api.createJob(newJob);
      if (onJobCreated) onJobCreated(created);
      setIsSubmitting(false);
      onClose();
    } catch (err) {
      setIsSubmitting(false);
      alert("Error posting job: " + err.message);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 animate-in fade-in duration-150 max-h-[92vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                Create Workforce Requisition / Post Gig
              </h3>
              <p className="text-xs text-slate-500">
                Supports single & bulk workforce quotas across all 10 industrial categories.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 cursor-pointer p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          
          {/* Category Selector */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className="font-bold text-slate-700 block">
                Workforce Domain Category
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {Array.isArray(registeredDomains) && registeredDomains.length > 0 && (
                  <span className="text-[11px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md">
                    {availableCategories.length} enabled domain{availableCategories.length > 1 ? "s" : ""}
                  </span>
                )}
                {onUpdateCompanyDomains && Array.isArray(registeredDomains) && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraftDomains(registeredDomains);
                      setDomainUpdateError("");
                      setIsDomainPickerOpen(!isDomainPickerOpen);
                    }}
                    className="text-[11px] font-semibold text-indigo-700 hover:text-indigo-900 bg-white hover:bg-indigo-50 border border-indigo-300 px-2.5 py-0.5 rounded-md flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{isDomainPickerOpen ? "Hide Domain Picker" : "Add / Select New Domain"}</span>
                  </button>
                )}
              </div>
            </div>

            {isDomainPickerOpen && (
              <div className="mb-3 p-3 bg-white rounded-xl border border-indigo-200 space-y-2.5">
                <DomainMultiSelect
                  selectedDomains={draftDomains}
                  onChange={(next) => {
                    setDraftDomains(next);
                    if (next.length > 0) setDomainUpdateError("");
                  }}
                  errorMessage={domainUpdateError}
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsDomainPickerOpen(false)}
                    className="px-3 py-1 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isSavingDomains}
                    onClick={handleSaveCompanyDomains}
                    className="px-3.5 py-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg font-semibold cursor-pointer"
                  >
                    {isSavingDomains ? "Saving..." : "Save & Use Selected Domains"}
                  </button>
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {availableCategories.map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`p-2 rounded-lg text-left border transition-all cursor-pointer ${
                    categoryId === cat.id
                      ? "border-indigo-600 bg-indigo-50/80 text-indigo-900 font-bold ring-1 ring-indigo-500"
                      : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <span className="block text-[11px] font-semibold truncate">{cat.name}</span>
                  <span className="block text-[10px] text-slate-400 capitalize">{cat.profileType}</span>
                </button>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-slate-600 font-medium block mb-1">Subcategory / Role</label>
                <select
                  value={subcategoryId}
                  onChange={(e) => handleSubcategoryChange(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold text-slate-800"
                >
                  {currentCategory.subcategories.map(sub => (
                    <option key={sub.id} value={sub.id}>{sub.title}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-600 font-medium block mb-1">Job Requisition Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Commercial Facility Sanitation Associates"
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-medium"
                />
              </div>
            </div>
          </div>

          {/* Company, Quota, Wage */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Company / Establishment *</label>
              <input
                type="text"
                required
                readOnly={Boolean(lockedCompanyName)}
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. MetroCorp Services"
                className={`w-full px-3 py-1.5 border border-slate-300 rounded-lg ${lockedCompanyName ? "bg-slate-100 text-slate-700 cursor-not-allowed" : ""}`}
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Workers Quota (Count) *</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="100"
                  required
                  value={requiredCount}
                  onChange={(e) => setRequiredCount(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-bold text-indigo-700"
                />
                <span className="text-slate-500 text-[11px] shrink-0">workers</span>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Wage / Rate Format</label>
              <select
                value={wageType}
                onChange={(e) => setWageType(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
              >
                {currentCategory.wageTypesSupported?.map(wt => (
                  <option key={wt} value={wt}>{wt}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Rate, Duration, Location */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Stipend / Wage Amount *</label>
              <input
                type="text"
                required
                value={stipend}
                onChange={(e) => setStipend(e.target.value)}
                placeholder="e.g. ₹750 / day or ₹25,000 / month"
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-bold text-emerald-700"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Duration</label>
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="e.g. 1 Month / 3 Months"
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Work Location *</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Whitefield, Bengaluru or Remote"
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* Shifts, Type, Joining */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Shift / Working Hours</label>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
              >
                <option value="Morning Shift (6 AM - 2 PM)">Morning Shift (6 AM - 2 PM)</option>
                <option value="General Shift (8 AM - 5 PM)">General Shift (8 AM - 5 PM)</option>
                <option value="Night Shift (8 PM - 8 AM)">Night Shift (8 PM - 8 AM)</option>
                <option value="Rotational Shifts (24x7)">Rotational Shifts (24x7)</option>
                <option value="Flexible Remote Hours">Flexible Remote Hours</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Employment Type</label>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
              >
                <option value="Contract">Contract</option>
                <option value="Temporary Gig">Temporary Gig</option>
                <option value="Apprenticeship / Trainee">Apprenticeship / Trainee</option>
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Freelance Sprint">Freelance Sprint</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Required Joining Date</label>
              <input
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* Description & Auto-Skill extraction */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Job Scope & Requirements (AI Skill Extraction)
            </label>
            <textarea
              rows="3"
              value={desc}
              onChange={handleDescChange}
              placeholder="Describe tasks, required competencies, safety guidelines. AI automatically parses skills."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg leading-relaxed"
            />

            {/* Extracted Skill Badges */}
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <span className="text-[11px] text-slate-500 font-medium">Parsed Skills:</span>
              {extractedSkills.map((s, idx) => (
                <span key={idx} className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded text-[11px] font-semibold">
                  {s}
                </span>
              ))}
            </div>
          </div>

          {/* Drag-and-Drop Project Attachments */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Project Attachments (SOW, Technical Spec, Safety SOP)
            </label>
            
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDraggingAttachments(true); }}
              onDragLeave={(e) => { e.preventDefault(); setIsDraggingAttachments(false); }}
              onDrop={handleAttachmentDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all ${
                isDraggingAttachments
                  ? "border-indigo-500 bg-indigo-50"
                  : "border-slate-300 hover:border-indigo-400 bg-slate-50/50"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.docx,.doc,.txt,.json,.png,.jpg"
                onChange={handleFileSelect}
                className="hidden"
              />
              <div className="flex items-center justify-center gap-2 text-indigo-600 font-semibold text-xs">
                <Paperclip className="w-4 h-4" />
                <span>Drag & drop project files here or browse</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">
                PDF, DOCX, blueprints or JSON specs (Max 15 MB)
              </p>
            </div>

            {/* Uploaded attachments list */}
            {attachments.length > 0 && (
              <div className="mt-2 space-y-1.5">
                {attachments.map((file, i) => (
                  <div key={i} className="flex items-center justify-between p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                    <div className="flex items-center gap-2 truncate">
                      <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span className="font-medium text-slate-800 truncate">{file.name}</span>
                      <span className="text-[10px] text-slate-400 shrink-0">({file.size})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAttachment(i)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Publish Job Requisition
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
