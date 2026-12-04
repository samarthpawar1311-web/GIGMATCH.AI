import React, { useState } from "react";
import {
  FileText,
  Download,
  CheckCircle2,
  Edit3,
  Save,
  Phone,
  MapPin,
  ExternalLink
} from "lucide-react";

export default function VoiceHireResumeBuilder({
  resumeData,
  onSaveToProfile,
  onClose: _onClose,
  lang: _lang = "en"
}) {
  const [data, setData] = useState({
    name: resumeData?.name || "Ramesh Kumar",
    phone: resumeData?.phone || "+91 98765 43210",
    role: resumeData?.role || resumeData?.preferredRole || "Sanitation & Facility Associate",
    category: resumeData?.category || "general",
    location: resumeData?.location || "Bengaluru",
    experienceYears: resumeData?.experienceYears || "2.5",
    skills: Array.isArray(resumeData?.skills)
      ? resumeData.skills
      : (resumeData?.skills ? String(resumeData.skills).split(",").map(s => s.trim()) : ["Deep Sanitization", "Hygiene Compliance", "Material Handling"]),
    availability: resumeData?.availability || "Morning Shift (Immediate)",
    education: resumeData?.education || "",
    certification: resumeData?.certification || "",
    portfolioUrl: resumeData?.portfolioUrl || "",
    summary: resumeData?.summary || ""
  });

  const [isEditing, setIsEditing] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const isGeneral = data.category === "general" || ["cleaner", "helper", "loader", "office_boy", "housekeeping", "sanitation", "operations", "support"].some(r => data.role.toLowerCase().includes(r));
  const _isProfessional = data.category === "it_software" || data.category === "professional" || data.category === "freelance";

  const handleFieldChange = (field, value) => {
    setData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    setIsEditing(false);
    setIsSaved(true);
    if (onSaveToProfile) {
      onSaveToProfile(data);
    }
  };

  // Generate and download printable professional PDF Resume
  const handlePrintDownload = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow popups to download your resume PDF.");
      return;
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <title>${data.name} - Official Resume</title>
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
          .header {
            border-bottom: 2px solid #3b82f6;
            padding-bottom: 12px;
            margin-bottom: 16px;
          }
          h1 { margin: 0 0 4px; font-size: 26px; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px; }
          .role { font-size: 16px; font-weight: 600; color: #2563eb; margin-bottom: 6px; }
          .contact { font-size: 13px; color: #475569; display: flex; gap: 16px; flex-wrap: wrap; }
          .badge { background: #e0e7ff; color: #3730a3; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: bold; }
          .section { margin-bottom: 18px; }
          .section-title {
            font-size: 14px;
            font-weight: 700;
            color: #0f172a;
            text-transform: uppercase;
            border-bottom: 1px solid #cbd5e1;
            padding-bottom: 4px;
            margin-bottom: 8px;
            display: flex;
            align-items: center;
            gap: 6px;
          }
          .skills-grid {
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
          }
          .skill-pill {
            background: #f1f5f9;
            border: 1px solid #e2e8f0;
            padding: 4px 10px;
            border-radius: 6px;
            font-size: 12px;
            font-weight: 500;
          }
          .info-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 6px;
            font-size: 13px;
          }
          .footer-note {
            margin-top: 30px;
            font-size: 11px;
            color: #94a3b8;
            text-align: center;
            border-top: 1px dashed #e2e8f0;
            padding-top: 8px;
          }
          @media print {
            body { padding: 0; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${data.name}</h1>
          <div class="role">${data.role}</div>
          <div class="contact">
            <span>📞 ${data.phone}</span>
            <span>📍 ${data.location}</span>
            <span>⏰ ${data.availability}</span>
            <span class="badge">Generated with VoiceHire</span>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Professional Summary & Work Readiness</div>
          <p style="font-size: 13px; margin: 0; color: #334155;">
            Experienced and reliable ${data.role} with ${data.experienceYears} years of practical field experience. 
            Demonstrated commitment to work quality, safety guidelines, and workplace reliability in ${data.location}.
          </p>
        </div>

        <div class="section">
          <div class="section-title">Verified Core Competencies & Practical Skills</div>
          <div class="skills-grid">
            ${data.skills.map(s => `<span class="skill-pill">✓ ${s}</span>`).join("")}
          </div>
        </div>

        <div class="section">
          <div class="section-title">Work Experience & Capabilities</div>
          <div class="info-row">
            <strong>Field Experience Duration:</strong>
            <span>${data.experienceYears} Years</span>
          </div>
          <div class="info-row">
            <strong>Shift Readiness:</strong>
            <span>${data.availability}</span>
          </div>
          <div class="info-row">
            <strong>Target Work Location:</strong>
            <span>${data.location}</span>
          </div>
        </div>

        ${data.certification ? `
          <div class="section">
            <div class="section-title">Certifications & Trade Licenses</div>
            <p style="font-size: 13px; margin: 0;">${data.certification}</p>
          </div>
        ` : ""}

        ${data.education ? `
          <div class="section">
            <div class="section-title">Education & Qualifications</div>
            <p style="font-size: 13px; margin: 0;">${data.education}</p>
          </div>
        ` : ""}

        ${data.portfolioUrl ? `
          <div class="section">
            <div class="section-title">Portfolio & Project Links</div>
            <p style="font-size: 13px; margin: 0; color: #2563eb;">${data.portfolioUrl}</p>
          </div>
        ` : ""}

        <div class="footer-note">
          Generated via VoiceHire AI • AI-Powered B2B Gig Workforce Platform • Digitally Validated Profile
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 300);
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  return (
    <div className="bg-white rounded-xl border border-indigo-200 shadow-sm p-4 space-y-4 text-xs animate-in fade-in duration-200">

      {/* Card Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-bold text-slate-900 text-sm">
              {data.name}'s Conversational Resume
            </h4>
            <p className="text-[11px] text-slate-500">
              {isGeneral ? "General Workforce Profile (No degrees required)" : "Skill Verified Workforce Profile"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsEditing(!isEditing)}
            className="px-2.5 py-1 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md font-semibold text-[11px] flex items-center gap-1 transition-colors"
          >
            <Edit3 className="w-3 h-3 text-slate-500" />
            <span>{isEditing ? "View Preview" : "Edit Details"}</span>
          </button>
        </div>
      </div>

      {/* Preview or Editable Fields */}
      {!isEditing ? (
        <div className="space-y-3 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80">

          {/* Identity & Role */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/60 pb-2">
            <div>
              <span className="text-sm font-bold text-slate-900 block">{data.name}</span>
              <span className="text-xs font-semibold text-indigo-600">{data.role}</span>
            </div>
            <div className="text-right text-[11px] text-slate-500 space-y-0.5">
              <div className="flex items-center gap-1 justify-end">
                <Phone className="w-3 h-3 text-slate-400" />
                <span>{data.phone}</span>
              </div>
              <div className="flex items-center gap-1 justify-end">
                <MapPin className="w-3 h-3 text-slate-400" />
                <span>{data.location}</span>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
            <div className="bg-white p-2 rounded-lg border border-slate-200">
              <span className="text-slate-400 block text-[10px]">Experience</span>
              <strong className="text-slate-800">{data.experienceYears} Years</strong>
            </div>
            <div className="bg-white p-2 rounded-lg border border-slate-200">
              <span className="text-slate-400 block text-[10px]">Availability</span>
              <strong className="text-slate-800 truncate block">{data.availability}</strong>
            </div>
            <div className="bg-white p-2 rounded-lg border border-slate-200 col-span-2 sm:col-span-1">
              <span className="text-slate-400 block text-[10px]">Verification</span>
              <strong className="text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Voice Validated
              </strong>
            </div>
          </div>

          {/* Practical Skills */}
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
              Verified Skills & Core Competencies
            </span>
            <div className="flex flex-wrap gap-1">
              {data.skills.map((skill, i) => (
                <span key={i} className="px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded font-medium text-[11px]">
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Conditional Trade or Education Fields */}
          {data.certification && (
            <div className="pt-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
                Certifications / Trade License
              </span>
              <p className="text-slate-800">{data.certification}</p>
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
        /* Edit Form Mode */
        <div className="space-y-2.5 bg-slate-50 p-3 rounded-xl border border-slate-200">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Full Name</label>
              <input
                type="text"
                value={data.name}
                onChange={(e) => handleFieldChange("name", e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Contact Phone</label>
              <input
                type="text"
                value={data.phone}
                onChange={(e) => handleFieldChange("phone", e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Target Job Role</label>
              <input
                type="text"
                value={data.role}
                onChange={(e) => handleFieldChange("role", e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-semibold text-indigo-700"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Experience (Years)</label>
              <input
                type="text"
                value={data.experienceYears}
                onChange={(e) => handleFieldChange("experienceYears", e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Location</label>
              <input
                type="text"
                value={data.location}
                onChange={(e) => handleFieldChange("location", e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Availability / Shift</label>
              <input
                type="text"
                value={data.availability}
                onChange={(e) => handleFieldChange("availability", e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Skills (Comma-separated)</label>
            <input
              type="text"
              value={Array.isArray(data.skills) ? data.skills.join(", ") : data.skills}
              onChange={(e) => handleFieldChange("skills", e.target.value.split(",").map(s => s.trim()).filter(Boolean))}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
            />
          </div>

          {!isGeneral && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Certification / ITI License</label>
                <input
                  type="text"
                  value={data.certification}
                  onChange={(e) => handleFieldChange("certification", e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Education / Degree</label>
                <input
                  type="text"
                  value={data.education}
                  onChange={(e) => handleFieldChange("education", e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={handleSave}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-xs font-bold flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              Save Modifications
            </button>
          </div>
        </div>
      )}

      {/* Action Footer */}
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
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save to My Profile</span>
          </button>
        </div>
      </div>

    </div>
  );
}
