import React, { useState } from "react";
import { X, Plus, UserCheck } from "lucide-react";
import { WORKFORCE_CATEGORIES, getCategoryById } from "../data/categories.js";
import ResumeDropzone from "./ResumeDropzone.jsx";
import { api } from "../services/api.js";

export default function AddWorkerModal({ isOpen, onClose, onWorkerAdded, onStudentAdded }) {
  const [categoryId, setCategoryId] = useState("general");
  const [subcategoryId, setSubcategoryId] = useState("cleaner");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [location, setLocation] = useState("Bengaluru");
  const [candidateReference, setCandidateReference] = useState("");
  const [experienceYears, setExperienceYears] = useState("");
  const [skillsInput, setSkillsInput] = useState("");
  const [expectedWage, setExpectedWage] = useState("₹750 / day");
  const [availability, setAvailability] = useState("Immediate (Day Shift)");

  // Category-specific fields
  const [education, setEducation] = useState("");
  const [institute, setInstitute] = useState("");
  const [certification, setCertification] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [uploadedResume, setUploadedResume] = useState(null);
  const [resumeData, setResumeData] = useState(null);
  const [languages, setLanguages] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const currentCategory = getCategoryById(categoryId);
  const isGeneral = currentCategory.profileType === "general";
  const isSkilled = currentCategory.profileType === "skilled";
  const isProfessional = currentCategory.profileType === "professional";
  const isFreelance = currentCategory.profileType === "freelance";

  // When category changes, reset subcategory and default wage/skills
  const handleCategoryChange = (newCatId) => {
    setCategoryId(newCatId);
    const cat = getCategoryById(newCatId);
    if (cat.subcategories && cat.subcategories.length > 0) {
      setSubcategoryId(cat.subcategories[0].id);
      setSkillsInput(cat.subcategories[0].defaultSkills?.join(", ") || "");
    }
    setExpectedWage(cat.typicalWageRange?.split(" - ")[0] || "₹800 / day");
  };

  const handleSubcategoryChange = (newSubId) => {
    setSubcategoryId(newSubId);
    const sub = currentCategory.subcategories.find(s => s.id === newSubId);
    if (sub && sub.defaultSkills) {
      setSkillsInput(sub.defaultSkills.join(", "));
    }
  };

  const handleResumeExtracted = (extracted, fileName) => {
    if (extracted) {
      setUploadedResume(fileName);
      if (extracted.extractedSkills && extracted.extractedSkills.length > 0) {
        setSkillsInput(extracted.extractedSkills.join(", "));
      }
      if (extracted.extractedExpYears !== null && extracted.extractedExpYears !== undefined) {
        setExperienceYears(extracted.extractedExpYears);
      }
      if (extracted.extractedEducation) {
        setEducation(extracted.extractedEducation);
      }
      if (Array.isArray(extracted.certifications) && extracted.certifications.length > 0) {
        setCertification(extracted.certifications.join(", "));
      }
      if (Array.isArray(extracted.languages)) {
        setLanguages(extracted.languages);
      }
      setResumeData(extracted);
    } else {
      setUploadedResume(null);
      setResumeData(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    const skills = skillsInput
      .split(",")
      .map(s => s.trim())
      .filter(Boolean);

    const names = name.trim().split(" ");
    const avatar = names.length > 1 ? `${names[0][0]}${names[1][0]}` : name.slice(0, 2).toUpperCase();
    const subObj = currentCategory.subcategories.find(s => s.id === subcategoryId);
    const preferredRole = subObj?.title || currentCategory.name;

    const newWorker = {
      id: `CAND-${globalThis.crypto.randomUUID()}`,
      name: name.trim(),
      contact: contact.trim() || "+91 98765 43210",
      avatar: avatar || "WK",
      categoryId,
      subcategoryId,
      preferredRole,
      education: education.trim() || (isGeneral ? "Secondary Matriculate" : isSkilled ? "Trade Certified / ITI" : "Bachelor's Degree"),
      institute: institute.trim() || (isGeneral ? "State Board" : "Technical Vocational Institute"),
      certification: certification.trim(),
      portfolioUrl: portfolioUrl.trim(),
      candidateReference: candidateReference.trim() ? candidateReference.trim() : null,
      location: location.trim(),
      experienceYears: experienceYears === "" ? null : Number(experienceYears),
      rating: 0,
      completedGigs: 0,
      skills: skills.length > 0 ? skills : (subObj?.defaultSkills || ["Operational Quality", "Safety Protocol"]),
      availability,
      expectedWage,
      verified: false,
      verificationStatus: "Pending Verification",
      resumeUploaded: !!uploadedResume,
      resumeFile: uploadedResume,
      resumeData,
      resumeSkills: resumeData?.skills || [],
      languages
    };

    try {
      const saved = await api.createWorker(newWorker);
      if (onWorkerAdded) onWorkerAdded(saved);
      if (onStudentAdded) onStudentAdded(saved);
      setIsSubmitting(false);
      onClose();
    } catch (err) {
      setIsSubmitting(false);
      alert("Error adding worker: " + err.message);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 animate-in fade-in duration-150 max-h-[92vh] overflow-y-auto">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Register New Talent / Workforce Associate
              </h3>
              <p className="text-xs text-slate-500">
                Unified onboarding for all 10 workforce categories with dynamic credential fields.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">

          {/* Step 1: Category Selection */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <label className="font-bold text-slate-700 block mb-1.5">
              1. Select Workforce Domain Category
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {WORKFORCE_CATEGORIES.map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`p-2 rounded-lg text-left border transition-all cursor-pointer ${categoryId === cat.id
                      ? "border-indigo-600 bg-indigo-50/80 text-indigo-900 font-bold ring-1 ring-indigo-500"
                      : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                    }`}
                >
                  <span className="block text-[11px] font-semibold truncate">{cat.name}</span>
                  <span className="block text-[10px] text-slate-400 capitalize">{cat.profileType}</span>
                </button>
              ))}
            </div>

            {/* Subcategory dropdown */}
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-slate-600 font-medium block mb-1">Specific Job Role / Subcategory</label>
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
                <label className="text-slate-600 font-medium block mb-1">Expected Wage / Compensation</label>
                <input
                  type="text"
                  value={expectedWage}
                  onChange={(e) => setExpectedWage(e.target.value)}
                  placeholder="e.g. ₹850 / day or ₹25,000 / month"
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-emerald-700 font-bold"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Drag and Drop Resume (Optional for General) */}
          <div>
            <label className="font-bold text-slate-700 block mb-1.5">
              2. Resume / Credentials Upload
            </label>
            <ResumeDropzone
              categoryId={categoryId}
              isOptional={currentCategory.resumeOptional}
              onDataExtracted={handleResumeExtracted}
            />
          </div>

          {/* Step 3: Common Worker Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-slate-700 font-semibold block mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ramesh Kumar or Priya Sharma"
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="text-slate-700 font-semibold block mb-1">Contact Number / WhatsApp</label>
              <input
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="text-slate-700 font-semibold block mb-1">Location / Work Hub</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Bengaluru, Whitefield, Peenya, Remote"
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="text-slate-700 font-semibold block mb-1">Candidate Reference (Optional)</label>
              <input
                type="text"
                value={candidateReference}
                onChange={(e) => setCandidateReference(e.target.value)}
                placeholder="Optional reference ID"
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="text-slate-700 font-semibold block mb-1">Work Experience (Years)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="30"
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* Step 4: Category-Specific Dynamic Fields */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
              Category-Specific Credentials ({currentCategory.name})
            </h4>

            {isGeneral && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-600 block mb-1 font-medium">Shift Availability</label>
                  <select
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="Morning Shift (06:00 - 14:00)">Morning Shift (06:00 - 14:00)</option>
                    <option value="General Shift (08:00 - 17:00)">General Shift (08:00 - 17:00)</option>
                    <option value="Night Shift (20:00 - 08:00)">Night Shift (20:00 - 08:00)</option>
                    <option value="Rotational Shifts">Rotational Shifts (24x7 Ready)</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-600 block mb-1 font-medium">Physical Fitness / ID Proof</label>
                  <input
                    type="text"
                    value={certification}
                    onChange={(e) => setCertification(e.target.value)}
                    placeholder="e.g. Aadhaar Verified / Medical Fitness Clear"
                    className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            )}

            {isSkilled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-600 block mb-1 font-medium">ITI / Trade Certification / License</label>
                  <input
                    type="text"
                    value={certification}
                    onChange={(e) => setCertification(e.target.value)}
                    placeholder="e.g. ITI Electrician NTC / PSARA Guard ID / Heavy DL"
                    className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="text-slate-600 block mb-1 font-medium">Training Institute / Center</label>
                  <input
                    type="text"
                    value={institute}
                    onChange={(e) => setInstitute(e.target.value)}
                    placeholder="e.g. Govt ITI Peenya or Belgaum Training Wing"
                    className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            )}

            {(isProfessional || isFreelance) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-600 block mb-1 font-medium">Highest Degree & University</label>
                  <input
                    type="text"
                    value={education}
                    onChange={(e) => setEducation(e.target.value)}
                    placeholder="e.g. B.Tech Computer Science / B.Des NID / CA Inter"
                    className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="text-slate-600 block mb-1 font-medium">Portfolio / GitHub / Work Samples URL</label>
                  <input
                    type="text"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="e.g. github.com/user or figma.com/@portfolio"
                    className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="text-slate-600 block mb-1 font-medium">Skills (comma separated; resume items unverified)</label>
              <input
                type="text"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder="e.g. Deep Cleaning, Sanitization, Chemical Safety"
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* Footer Submit */}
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
              Register Talent Profile
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
