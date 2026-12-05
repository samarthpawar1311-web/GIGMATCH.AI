import React, { useEffect, useState } from "react";
import {
  FileText,
  Download,
  CheckCircle2,
  Edit3,
  Save,
  Phone,
  MapPin,
  ExternalLink,
  Mail
} from "lucide-react";

function normalizeListField(val) {
  if (Array.isArray(val)) return val.map(s => String(s).trim()).filter(Boolean);
  if (!val) return [];
  return String(val).split(",").map(s => s.trim()).filter(Boolean);
}

function mapResumeDataToState(resumeData) {
  return {
    name: resumeData?.name || "",
    phone: resumeData?.phone || "",
    email: resumeData?.email || "",
    role: resumeData?.role || resumeData?.preferredRole || "",
    category: resumeData?.category || "general",
    location: resumeData?.location || "",
    experienceYears: resumeData?.experienceYears !== undefined && resumeData?.experienceYears !== null
      ? String(resumeData.experienceYears)
      : "",
    previousJobs: resumeData?.previousJobs || "",
    skills: normalizeListField(resumeData?.skills),
    availability: resumeData?.availability || "",
    education: resumeData?.education || "",
    certification: resumeData?.certification || "",
    languages: normalizeListField(resumeData?.languages),
    achievements: resumeData?.achievements || "",
    portfolioUrl: resumeData?.portfolioUrl || "",
    summary: resumeData?.summary || ""
  };
}

export default function VoiceHireResumeBuilder({
  resumeData,
  onSaveToProfile,
  onClose: _onClose,
  lang: _lang = "en"
}) {
  const [data, setData] = useState(() => mapResumeDataToState(resumeData));
  const [isEditing, setIsEditing] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    setData(mapResumeDataToState(resumeData));
    setIsSaved(false);
  }, [resumeData]);

  const roleLower = (data.role || "").toLowerCase();
  const isGeneral = data.category === "general" || ["cleaner", "helper", "loader", "office_boy", "housekeeping", "sanitation", "operations", "support"].some(r => roleLower.includes(r));

  const handleFieldChange = (field, value) => {
    setData(prev => ({ ...prev, [field]: value }));
    setIsSaved(false);
  };

  const handleSave = () => {
    if (!data.name.trim()) {
      setIsEditing(true);
      return;
    }
    setIsEditing(false);
    setIsSaved(true);
    if (onSaveToProfile) {
      onSaveToProfile(data);
    }
  };

  const handlePrintDownload = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow popups to download your resume PDF.");
      return;
    }

    const displayName = data.name || "Applicant Resume";
    const htmlContent = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <title>${displayName} - Official Resume</title>
        <style>
          @page { size: A4; margin: 15mm; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #1e293b;
            line-height: 1.5;
            margin: 0;
            padding: 20px;
            background: #fff;
          }
          .header { border-bottom: 2px solid #3b82f6; padding-bottom: 12px; margin-bottom: 16px; }
          h1 { margin: 0 0 4px; font-size: 24px; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px; }
          .role { font-size: 15px; font-weight: 600; color: #2563eb; margin-bottom: 6px; }
          .contact { font-size: 13px; color: #475569; display: flex; gap: 16px; flex-wrap: wrap; }
          .section { margin-bottom: 16px; }
          .section-title { font-size: 13px; font-weight: 700; color: #0f172a; text-transform: uppercase; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 8px; }
          .skills-grid { display: flex; flex-wrap: wrap; gap: 8px; }
          .skill-pill { background: #f1f5f9; border: 1px solid #cbd5e1; padding: 4px 10px; border-radius: 99px; font-size: 12px; color: #334155; }
          .info-row { display: flex; margin-bottom: 6px; font-size: 13px; }
          .info-row strong { width: 170px; color: #475569; }
          .footer-note { margin-top: 28px; font-size: 11px; color: #94a3b8; text-align: center; border-top: 1px dashed #cbd5e1; padding-top: 10px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${displayName}</h1>
          ${data.role ? `<div class="role">${data.role}</div>` : ""}
          <div class="contact">
            ${data.phone ? `<span>📞 ${data.phone}</span>` : ""}
            ${data.email ? `<span>✉️ ${data.email}</span>` : ""}
            ${data.location ? `<span>📍 ${data.location}</span>` : ""}
          </div>
        </div>

        ${(data.experienceYears || data.availability || data.previousJobs) ? `
          <div class="section">
            <div class="section-title">Work Experience & Readiness</div>
            ${data.experienceYears ? `<div class="info-row"><strong>Experience:</strong><span>${data.experienceYears}</span></div>` : ""}
            ${data.previousJobs ? `<div class="info-row"><strong>Previous Work:</strong><span>${data.previousJobs}</span></div>` : ""}
            ${data.availability ? `<div class="info-row"><strong>Shift Availability:</strong><span>${data.availability}</span></div>` : ""}
          </div>
        ` : ""}

        ${data.skills.length > 0 ? `
          <div class="section">
            <div class="section-title">Skills & Competencies</div>
            <div class="skills-grid">
              ${data.skills.map(s => `<span class="skill-pill">✓ ${s}</span>`).join("")}
            </div>
          </div>
        ` : ""}

        ${data.education ? `<div class="section"><div class="section-title">Education</div><p style="font-size:13px;margin:0;">${data.education}</p></div>` : ""}
        ${data.certification ? `<div class="section"><div class="section-title">Certifications & Licenses</div><p style="font-size:13px;margin:0;">${data.certification}</p></div>` : ""}
        ${data.languages.length > 0 ? `<div class="section"><div class="section-title">Languages</div><p style="font-size:13px;margin:0;">${data.languages.join(", ")}</p></div>` : ""}
        ${data.achievements ? `<div class="section"><div class="section-title">Achievements</div><p style="font-size:13px;margin:0;">${data.achievements}</p></div>` : ""}
        ${data.portfolioUrl ? `<div class="section"><div class="section-title">Portfolio</div><p style="font-size:13px;margin:0;color:#2563eb;">${data.portfolioUrl}</p></div>` : ""}

        <div class="footer-note">
          Generated via VoiceHire AI • GigMatch Workforce Platform (Only candidate-provided details shown)
        </div>
        <script>window.onload = function() { setTimeout(function() { window.print(); }, 300); };</script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  return (
    <div className="bg-white rounded-xl border border-indigo-200 shadow-sm p-4 space-y-4 text-xs animate-in fade-in duration-200">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-bold text-slate-900 text-sm">
              {data.name ? `${data.name}'s Resume Review` : "Conversational Resume Draft"}
            </h4>
            <p className="text-[11px] text-slate-500">
              {isGeneral ? "Workforce Profile (Review & confirm before saving)" : "Skilled / Professional Workforce Profile"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsEditing(!isEditing)}
          className="px-2.5 py-1 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md font-semibold text-[11px] flex items-center gap-1 transition-colors"
        >
          <Edit3 className="w-3 h-3 text-slate-500" />
          <span>{isEditing ? "View Preview" : "Edit Details"}</span>
        </button>
      </div>

      {!isEditing ? (
        <div className="space-y-3 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200/60 pb-2">
            <div>
              <span className="text-sm font-bold text-slate-900 block">
                {data.name || <span className="text-slate-400 italic">Name not provided yet</span>}
              </span>
              <span className="text-xs font-semibold text-indigo-600">
                {data.role || <span className="text-slate-400 italic">Preferred role not specified</span>}
              </span>
            </div>
            <div className="text-right text-[11px] text-slate-600 space-y-0.5">
              {data.phone && (
                <div className="flex items-center gap-1 justify-end">
                  <Phone className="w-3 h-3 text-slate-400" />
                  <span>{data.phone}</span>
                </div>
              )}
              {data.email && (
                <div className="flex items-center gap-1 justify-end">
                  <Mail className="w-3 h-3 text-slate-400" />
                  <span>{data.email}</span>
                </div>
              )}
              {data.location && (
                <div className="flex items-center gap-1 justify-end">
                  <MapPin className="w-3 h-3 text-slate-400" />
                  <span>{data.location}</span>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
            <div className="bg-white p-2 rounded-lg border border-slate-200">
              <span className="text-slate-400 block text-[10px]">Experience</span>
              <strong className="text-slate-800">{data.experienceYears || "Not provided"}</strong>
            </div>
            <div className="bg-white p-2 rounded-lg border border-slate-200">
              <span className="text-slate-400 block text-[10px]">Availability</span>
              <strong className="text-slate-800 truncate block">{data.availability || "Not provided"}</strong>
            </div>
            <div className="bg-white p-2 rounded-lg border border-slate-200 col-span-2 sm:col-span-1">
              <span className="text-slate-400 block text-[10px]">Languages</span>
              <strong className="text-slate-800 truncate block">
                {data.languages.length > 0 ? data.languages.join(", ") : "Not provided"}
              </strong>
            </div>
          </div>

          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
              Skills
            </span>
            {data.skills.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {data.skills.map((skill, i) => (
                  <span key={i} className="px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded font-medium text-[11px]">
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-slate-400 italic">No skills added yet.</p>
            )}
          </div>

          {data.previousJobs && (
            <div className="pt-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
                Previous Jobs / Work History
              </span>
              <p className="text-slate-800">{data.previousJobs}</p>
            </div>
          )}

          {data.education && (
            <div className="pt-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
                Education
              </span>
              <p className="text-slate-800">{data.education}</p>
            </div>
          )}

          {data.certification && (
            <div className="pt-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
                Certifications / Trade License
              </span>
              <p className="text-slate-800">{data.certification}</p>
            </div>
          )}

          {data.achievements && (
            <div className="pt-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
                Achievements
              </span>
              <p className="text-slate-800">{data.achievements}</p>
            </div>
          )}

          {data.portfolioUrl && (
            <div className="pt-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
                Portfolio / Work Samples
              </span>
              <a href={data.portfolioUrl} target="_blank" rel="noreferrer" className="text-indigo-600 underline flex items-center gap-1">
                {data.portfolioUrl} <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2.5 bg-slate-50 p-3 rounded-xl border border-slate-200">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Full Name *</label>
              <input type="text" value={data.name} onChange={(e) => handleFieldChange("name", e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs" />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Contact Phone</label>
              <input type="text" value={data.phone} onChange={(e) => handleFieldChange("phone", e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs" />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Email (Optional)</label>
              <input type="email" value={data.email} onChange={(e) => handleFieldChange("email", e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs" />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Preferred Role</label>
              <input type="text" value={data.role} onChange={(e) => handleFieldChange("role", e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-semibold text-indigo-700" />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Experience (Years / Months)</label>
              <input type="text" value={data.experienceYears} onChange={(e) => handleFieldChange("experienceYears", e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs" />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Location</label>
              <input type="text" value={data.location} onChange={(e) => handleFieldChange("location", e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs" />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Shift Availability</label>
              <input type="text" value={data.availability} onChange={(e) => handleFieldChange("availability", e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs" />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Languages (Comma-separated)</label>
              <input type="text" value={data.languages.join(", ")} onChange={(e) => handleFieldChange("languages", normalizeListField(e.target.value))} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs" />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Skills (Comma-separated)</label>
            <input type="text" value={data.skills.join(", ")} onChange={(e) => handleFieldChange("skills", normalizeListField(e.target.value))} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs" />
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Previous Jobs / Work Performed</label>
            <input type="text" value={data.previousJobs} onChange={(e) => handleFieldChange("previousJobs", e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Certification / License</label>
              <input type="text" value={data.certification} onChange={(e) => handleFieldChange("certification", e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs" />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Education / Qualification</label>
              <input type="text" value={data.education} onChange={(e) => handleFieldChange("education", e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs" />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Achievements</label>
            <input type="text" value={data.achievements} onChange={(e) => handleFieldChange("achievements", e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs" />
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
        <div>
          {isSaved && (
            <span className="text-emerald-700 text-[11px] font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Saved to talent profile!
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrintDownload}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-blue-400" />
            <span>Download PDF</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={!data.name.trim()}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Confirm & Save to Profile</span>
          </button>
        </div>
      </div>
    </div>
  );
}
