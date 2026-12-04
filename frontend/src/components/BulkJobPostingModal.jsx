import React, { useState, useRef } from "react";
import {
  X,
  UploadCloud,
  Download,
  CheckCircle2,
  AlertTriangle,
  Briefcase,
  Loader2,
  Sparkles,
  RefreshCw
} from "lucide-react";
import {
  parseCSV,
  validateJobRow,
  downloadSampleJobTemplate,
  generateErrorReportCSV,
  triggerFileDownload
} from "../utils/csvParser.js";
import { api } from "../services/api.js";

export default function BulkJobPostingModal({ isOpen, onClose, onJobsImported }) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState("valid");
  const [validJobs, setValidJobs] = useState([]);
  const [invalidJobs, setInvalidJobs] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file) => {
    setSelectedFile(file);
    setIsProcessing(true);
    setFeedback(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      const parsedRows = parseCSV(text);

      if (!parsedRows || parsedRows.length === 0) {
        setIsProcessing(false);
        setInvalidJobs([{ _rowIndex: 1, _error: "Empty or invalid CSV file format" }]);
        setActiveTab("invalid");
        return;
      }

      const valid = [];
      const invalid = [];

      parsedRows.forEach((row, idx) => {
        const validation = validateJobRow(row);
        if (!validation.isValid) {
          invalid.push({
            ...row,
            _rowIndex: idx + 2,
            _error: validation.errors.join("; ")
          });
        } else {
          valid.push({
            ...row,
            _rowIndex: idx + 2,
            _sanitized: validation.sanitized
          });
        }
      });

      setValidJobs(valid);
      setInvalidJobs(invalid);
      setIsProcessing(false);
      setActiveTab(valid.length > 0 ? "valid" : "invalid");
    };

    reader.onerror = () => {
      setIsProcessing(false);
      setInvalidJobs([{ _rowIndex: 1, _error: "Failed to read file" }]);
      setActiveTab("invalid");
    };

    reader.readAsText(file);
  };

  const handleDownloadTemplate = () => {
    downloadSampleJobTemplate();
  };

  const handleDownloadErrors = () => {
    if (invalidJobs.length === 0) return;
    const csvContent = generateErrorReportCSV(invalidJobs);
    triggerFileDownload(csvContent, `job_import_errors_${Date.now()}.csv`);
  };

  const handleConfirmImport = async () => {
    if (validJobs.length === 0) return;

    setIsSubmitting(true);
    try {
      const sanitizedJobs = validJobs.map(r => r._sanitized);
      const imported = await api.bulkImportJobs(sanitizedJobs);

      setFeedback({
        success: true,
        message: `Successfully published ${imported.length} new job requisitions!`
      });

      if (onJobsImported) {
        onJobsImported(imported);
      }

      setTimeout(() => {
        setIsSubmitting(false);
        onClose();
      }, 1200);
    } catch (err) {
      setIsSubmitting(false);
      setFeedback({
        success: false,
        message: "Failed to publish job requisitions to platform."
      });
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setValidJobs([]);
    setInvalidJobs([]);
    setFeedback(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">

        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-indigo-600" />
              <span>Bulk Job Posting & Workforce Requisitions</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload Excel/CSV file to automatically create separate job postings across categories and locations.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download Job Template
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {!selectedFile ? (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${isDragging
                  ? "border-indigo-500 bg-indigo-50 scale-[1.01]"
                  : "border-slate-300 hover:border-indigo-400 bg-slate-50/50 hover:bg-slate-50"
                }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileInput}
                className="hidden"
              />

              <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center">
                <UploadCloud className="w-7 h-7" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">
                Drag and drop your job requirements CSV file here
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Supports role title, category, wage type, worker count quota, location, and shifts.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-indigo-600 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs">
                Select CSV from Computer
              </div>
            </div>
          ) : (
            <div>
              {/* File Info Bar */}
              <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
                    GIG
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">{selectedFile.name}</h4>
                    <p className="text-[11px] text-slate-500">
                      {validJobs.length} Valid Requisitions • {invalidJobs.length} Errors
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {invalidJobs.length > 0 && (
                    <button
                      type="button"
                      onClick={handleDownloadErrors}
                      className="px-2.5 py-1 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Error Report
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleReset}
                    className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-2 border-b border-slate-200 mb-4">
                <button
                  type="button"
                  onClick={() => setActiveTab("valid")}
                  className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${activeTab === "valid"
                      ? "border-emerald-600 text-emerald-700"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Valid Jobs ({validJobs.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("invalid")}
                  className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${activeTab === "invalid"
                      ? "border-rose-600 text-rose-700"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                >
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  <span>Invalid Rows ({invalidJobs.length})</span>
                </button>
              </div>

              {/* Table Preview */}
              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-[340px] overflow-y-auto">
                {activeTab === "valid" ? (
                  validJobs.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500">
                      No valid jobs found in this file.
                    </div>
                  ) : (
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 text-slate-700 font-semibold">
                        <tr>
                          <th className="p-2.5">#</th>
                          <th className="p-2.5">Job Title</th>
                          <th className="p-2.5">Category</th>
                          <th className="p-2.5">Quota</th>
                          <th className="p-2.5">Wage / Rate</th>
                          <th className="p-2.5">Location</th>
                          <th className="p-2.5">Shift</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {validJobs.map((rec, i) => (
                          <tr key={i} className="hover:bg-slate-50/80">
                            <td className="p-2.5 text-slate-400 font-mono">{rec._rowIndex}</td>
                            <td className="p-2.5 font-bold text-slate-900">{rec.job_title || rec.title}</td>
                            <td className="p-2.5 text-slate-600">{rec.category_id || rec.category}</td>
                            <td className="p-2.5 font-bold text-indigo-600">{rec.required_workers_count || 1} workers</td>
                            <td className="p-2.5 font-semibold text-emerald-700">{rec.stipend_amount || rec.wage}</td>
                            <td className="p-2.5 text-slate-600">{rec.work_location || rec.location}</td>
                            <td className="p-2.5 text-slate-500">{rec.working_shift || "Day Shift"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )
                ) : (
                  invalidJobs.length === 0 ? (
                    <div className="p-8 text-center text-xs text-emerald-700 font-medium">
                      All job requisitions passed validation checks.
                    </div>
                  ) : (
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-rose-50/50 sticky top-0 border-b border-rose-200 text-rose-900 font-semibold">
                        <tr>
                          <th className="p-2.5">Row</th>
                          <th className="p-2.5">Job Title</th>
                          <th className="p-2.5">Validation Error</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-rose-100">
                        {invalidJobs.map((rec, i) => (
                          <tr key={i} className="bg-rose-50/20 hover:bg-rose-50/40">
                            <td className="p-2.5 text-rose-600 font-mono font-bold">Row {rec._rowIndex}</td>
                            <td className="p-2.5 font-semibold text-slate-900">{rec.job_title || rec.title || "(Empty Title)"}</td>
                            <td className="p-2.5 text-rose-700 font-medium flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              <span>{rec._error}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )
                )}
              </div>
            </div>
          )}

          {feedback && (
            <div className={`mt-4 p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${feedback.success
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
              }`}>
              {feedback.success ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
              <span>{feedback.message}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            {validJobs.length > 0 && (
              <span>Ready to publish <strong>{validJobs.length}</strong> separate workforce requisitions.</span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={validJobs.length === 0 || isSubmitting}
              onClick={handleConfirmImport}
              className={`px-5 py-2 text-xs font-bold text-white rounded-lg shadow-sm flex items-center gap-2 transition-all ${validJobs.length === 0 || isSubmitting
                  ? "bg-slate-400 cursor-not-allowed"
                  : "bg-indigo-600 hover:bg-indigo-700"
                }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Publishing Jobs...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Publish {validJobs.length} Job Requisitions
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
