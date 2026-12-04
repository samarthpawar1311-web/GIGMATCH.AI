import React, { useRef, useState } from "react";
import { AlertCircle, FileText, Loader2, UploadCloud, X } from "lucide-react";
import { api } from "../services/api.js";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set([".pdf", ".docx", ".txt"]);

function splitList(value) {
  return value.split(",").map(item => item.trim()).filter(Boolean);
}

export default function ResumeDropzone({ onDataExtracted, isOptional = true }) {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [extractedData, setExtractedData] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const processFile = async selectedFile => {
    const extension = selectedFile.name.slice(selectedFile.name.lastIndexOf(".")).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(extension)) {
      setFile(null);
      setExtractedData(null);
      setError("Unsupported file format. Please select a PDF, DOCX, or TXT resume.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (selectedFile.size > MAX_FILE_BYTES) {
      setFile(null);
      setExtractedData(null);
      setError("File exceeds the 5 MB limit.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setError(null);
    setFile(selectedFile);
    setExtractedData(null);
    setConfirmed(false);
    setUploading(true);

    try {
      const parsed = await api.parseResume(selectedFile);
      setExtractedData(parsed);
    } catch (parseError) {
      setError(parseError.message || "Resume parsing failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const updateExtractedData = updates => {
    setExtractedData(current => ({ ...current, ...updates }));
    setConfirmed(false);
  };

  const handleConfirm = async () => {
    if (!file || !extractedData) return;

    setError(null);
    setSaving(true);
    try {
      await onDataExtracted?.({
        ...extractedData,
        extractedSkills: extractedData.skills,
        extractedExpYears: extractedData.experienceYears,
        extractedEducation: extractedData.education,
        fileName: file.name
      }, file.name);
      setConfirmed(true);
    } catch (saveError) {
      setError(saveError.message || "Unable to save the confirmed resume details.");
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveFile = () => {
    if (confirmed) onDataExtracted?.(null, null);
    setFile(null);
    setExtractedData(null);
    setConfirmed(false);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDrop = event => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    if (event.dataTransfer.files?.[0]) processFile(event.dataTransfer.files[0]);
  };

  const isExperienceValid = extractedData?.experienceYears === null
    || (Number.isFinite(extractedData?.experienceYears) && extractedData.experienceYears >= 0);

  return (
    <div className="w-full">
      {isOptional && (
        <div className="mb-2 px-3 py-1.5 bg-blue-50/80 border border-blue-200/60 rounded-lg flex items-center justify-between text-xs text-blue-700">
          <span>
            <strong>Optional:</strong> A resume is not required for daily wage/manual roles.
          </span>
          <span className="text-[11px] font-medium text-blue-600 bg-blue-100/60 px-2 py-0.5 rounded">Optional</span>
        </div>
      )}

      {!file ? (
        <div
          onDragOver={event => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer select-none ${
            isDragging
              ? "border-indigo-500 bg-indigo-50/50 scale-[1.01]"
              : "border-slate-300 hover:border-indigo-400 bg-slate-50/50 hover:bg-slate-50"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt"
            onChange={event => {
              if (event.target.files?.[0]) processFile(event.target.files[0]);
            }}
            className="hidden"
          />
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
            <UploadCloud className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-slate-800">
            Drag and drop your resume here, or <span className="text-indigo-600 hover:underline">browse</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Supports PDF, DOCX, or TXT (max 5 MB). Extracted details require your review.
          </p>
        </div>
      ) : (
        <div className="border border-slate-200 bg-white rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-800 truncate max-w-[240px] sm:max-w-md">{file.name}</p>
                <p className="text-xs text-slate-500">
                  {(file.size / 1024).toFixed(1)} KB · {uploading
                    ? "Parsing resume..."
                    : extractedData
                      ? "Parsed; review required"
                      : "Parsing failed"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRemoveFile}
              disabled={uploading || saving}
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg disabled:opacity-50"
              title="Remove document"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {uploading && (
            <div className="mt-4 flex items-center gap-2 text-xs text-indigo-700" role="status">
              <Loader2 className="w-4 h-4 animate-spin" />
              Extracting text and requesting resume details...
            </div>
          )}

          {extractedData && !uploading && (
            <div className="mt-3.5 pt-3.5 border-t border-slate-100 space-y-3">
              <div>
                <h4 className="text-xs font-semibold text-slate-800">Review extracted details</h4>
                <p className="text-[11px] text-slate-500">
                  These are suggestions from the resume, not verified claims. Confirm before applying them to the profile.
                </p>
              </div>

              <div>
                <label className="text-xs text-slate-600 font-medium block mb-1">Skills from resume (unverified)</label>
                <input
                  type="text"
                  value={extractedData.skills.join(", ")}
                  onChange={event => updateExtractedData({ skills: splitList(event.target.value) })}
                  placeholder="No skills found"
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-600 font-medium block mb-1">Experience (years)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={extractedData.experienceYears ?? ""}
                    onChange={event => updateExtractedData({
                      experienceYears: event.target.value === "" ? null : Number(event.target.value)
                    })}
                    placeholder="Not found"
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-600 font-medium block mb-1">Education</label>
                  <input
                    type="text"
                    value={extractedData.education ?? ""}
                    onChange={event => updateExtractedData({
                      education: event.target.value || null
                    })}
                    placeholder="Not found"
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-600 font-medium block mb-1">Certifications</label>
                  <input
                    type="text"
                    value={extractedData.certifications.join(", ")}
                    onChange={event => updateExtractedData({
                      certifications: splitList(event.target.value)
                    })}
                    placeholder="None found"
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-600 font-medium block mb-1">Languages</label>
                  <input
                    type="text"
                    value={extractedData.languages.join(", ")}
                    onChange={event => updateExtractedData({
                      languages: splitList(event.target.value)
                    })}
                    placeholder="None found"
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                {confirmed && <span className="text-xs text-emerald-700">Confirmed for profile</span>}
                <button
                  type="button"
                  onClick={handleConfirm}
                    disabled={!isExperienceValid || saving}
                  className="ml-auto px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50"
                >
                    {saving ? "Saving..." : confirmed ? "Confirm changes" : "Confirm extracted details"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="mt-2 text-xs text-rose-600 flex items-center gap-1.5" role="alert">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
