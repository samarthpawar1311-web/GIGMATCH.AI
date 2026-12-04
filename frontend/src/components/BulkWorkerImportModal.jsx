import React, { useState, useRef } from "react";
import {
  X,
  UploadCloud,
  Download,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Loader2,
  Sparkles,
  RefreshCw
} from "lucide-react";
import {
  parseCSV,
  validateWorkerRow,
  findDuplicates,
  downloadSampleWorkerTemplate,
  generateErrorReportCSV,
  triggerFileDownload
} from "../utils/csvParser.js";
import { api } from "../services/api.js";

export default function BulkWorkerImportModal({ isOpen, onClose, existingCandidates = [], onImportSuccess }) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState("valid"); // 'valid' | 'invalid'
  const [validRecords, setValidRecords] = useState([]);
  const [invalidRecords, setInvalidRecords] = useState([]);
  const [isImporting, setIsImporting] = useState(false);
  const [importStatus, setImportStatus] = useState(null);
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
    setImportStatus(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      const parsedRows = parseCSV(text);

      if (!parsedRows || parsedRows.length === 0) {
        setIsProcessing(false);
        setInvalidRecords([{ _rowIndex: 1, _error: "File is empty or invalid CSV format" }]);
        setActiveTab("invalid");
        return;
      }

      // Check duplicates against existing candidates
      const existingIds = existingCandidates.map(c => c.name?.toLowerCase().trim() || c.id);
      const duplicateInfo = findDuplicates(parsedRows, "full_name", existingIds);

      const valid = [];
      const invalid = [];

      parsedRows.forEach((row, idx) => {
        const validation = validateWorkerRow(row);
        const nameKey = (row.full_name || row.name || "").toLowerCase().trim();

        // Check if duplicate in batch or existing DB
        if (duplicateInfo.duplicateInBatch.has(nameKey)) {
          invalid.push({
            ...row,
            _rowIndex: idx + 2,
            _error: "Duplicate worker entry detected inside the imported batch"
          });
        } else if (duplicateInfo.duplicateInExisting.has(nameKey)) {
          invalid.push({
            ...row,
            _rowIndex: idx + 2,
            _error: "Worker already exists in platform database (duplicate record)"
          });
        } else if (!validation.isValid) {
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

      setValidRecords(valid);
      setInvalidRecords(invalid);
      setIsProcessing(false);
      setActiveTab(valid.length > 0 ? "valid" : "invalid");
    };

    reader.onerror = () => {
      setIsProcessing(false);
      setInvalidRecords([{ _rowIndex: 1, _error: "Failed to read CSV file" }]);
      setActiveTab("invalid");
    };

    reader.readAsText(file);
  };

  const handleDownloadTemplate = () => {
    downloadSampleWorkerTemplate();
  };

  const handleDownloadErrors = () => {
    if (invalidRecords.length === 0) return;
    const csvContent = generateErrorReportCSV(invalidRecords);
    triggerFileDownload(csvContent, `worker_import_errors_${Date.now()}.csv`);
  };

  const handleConfirmImport = async () => {
    if (validRecords.length === 0) return;

    setIsImporting(true);
    try {
      const sanitizedWorkers = validRecords.map(r => r._sanitized);
      const imported = await api.bulkImportWorkers(sanitizedWorkers);

      setImportStatus({
        success: true,
        count: imported.length,
        message: `Successfully registered ${imported.length} workers across categories!`
      });

      if (onImportSuccess) {
        onImportSuccess(imported);
      }

      setTimeout(() => {
        setIsImporting(false);
        onClose();
      }, 1200);
    } catch (err) {
      setIsImporting(false);
      setImportStatus({
        success: false,
        message: "Failed to persist workers to backend database."
      });
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setValidRecords([]);
    setInvalidRecords([]);
    setImportStatus(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">

        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
              <span>Bulk Talent Onboarding & CSV Import</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              CSV only
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download Template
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
          {/* Dropzone if no file selected */}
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
                Drag and drop your worker records file here
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Accepts CSV, XLSX or Excel templates. Includes automated column validation, category matching, and duplicate record detection.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-indigo-600 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs">
                Browse file from computer
              </div>
            </div>
          ) : (
            /* File Loaded & Parsed */
            <div>
              {/* File Info Bar */}
              <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
                    CSV
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">{selectedFile.name}</h4>
                    <p className="text-[11px] text-slate-500">
                      {(selectedFile.size / 1024).toFixed(1)} KB • {validRecords.length} Valid Records • {invalidRecords.length} Issues
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {invalidRecords.length > 0 && (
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
                    title="Upload different file"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Tabs: Valid vs Invalid */}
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
                  <span>Valid Records</span>
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-bold">
                    {validRecords.length}
                  </span>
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
                  <span>Invalid / Duplicate Records</span>
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-100 text-rose-800 font-bold">
                    {invalidRecords.length}
                  </span>
                </button>
              </div>

              {/* Table Preview */}
              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-[340px] overflow-y-auto">
                {activeTab === "valid" ? (
                  validRecords.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500">
                      No valid records found in file. Please inspect the Invalid Records tab.
                    </div>
                  ) : (
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 text-slate-700 font-semibold">
                        <tr>
                          <th className="p-2.5">#</th>
                          <th className="p-2.5">Full Name</th>
                          <th className="p-2.5">Category</th>
                          <th className="p-2.5">Role</th>
                          <th className="p-2.5">Location</th>
                          <th className="p-2.5">Exp (Yrs)</th>
                          <th className="p-2.5">Expected Wage</th>
                          <th className="p-2.5">Key Skills</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {validRecords.map((rec, i) => (
                          <tr key={i} className="hover:bg-slate-50/80">
                            <td className="p-2.5 text-slate-400 font-mono">{rec._rowIndex}</td>
                            <td className="p-2.5 font-bold text-slate-900">{rec.full_name || rec.name}</td>
                            <td className="p-2.5">
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                                {rec.job_category || rec.category || "General"}
                              </span>
                            </td>
                            <td className="p-2.5 text-slate-600">{rec.preferred_role || rec.role}</td>
                            <td className="p-2.5 text-slate-600">{rec.location}</td>
                            <td className="p-2.5 text-slate-600">{rec.experience_years || 1} yrs</td>
                            <td className="p-2.5 font-semibold text-emerald-700">{rec.expected_wage || "₹750/day"}</td>
                            <td className="p-2.5 text-slate-500 truncate max-w-[150px]">{rec.skills}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )
                ) : (
                  invalidRecords.length === 0 ? (
                    <div className="p-8 text-center text-xs text-emerald-700 font-medium">
                      Zero errors detected! All rows in this batch are completely valid.
                    </div>
                  ) : (
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-rose-50/50 sticky top-0 border-b border-rose-200 text-rose-900 font-semibold">
                        <tr>
                          <th className="p-2.5">Row</th>
                          <th className="p-2.5">Full Name</th>
                          <th className="p-2.5">Contact / Category</th>
                          <th className="p-2.5">Reason for Rejection / Error</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-rose-100">
                        {invalidRecords.map((rec, i) => (
                          <tr key={i} className="bg-rose-50/20 hover:bg-rose-50/40">
                            <td className="p-2.5 text-rose-600 font-mono font-bold">Row {rec._rowIndex}</td>
                            <td className="p-2.5 font-semibold text-slate-900">{rec.full_name || rec.name || "(Empty Name)"}</td>
                            <td className="p-2.5 text-slate-600">{rec.contact_number || rec.job_category || "—"}</td>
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

          {/* Feedback banner */}
          {importStatus && (
            <div className={`mt-4 p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${importStatus.success
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
              }`}>
              {importStatus.success ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
              <span>{importStatus.message}</span>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            {validRecords.length > 0 && (
              <span>
                Ready to commit <strong>{validRecords.length}</strong> verified talent profiles to database.
              </span>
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
              disabled={validRecords.length === 0 || isImporting}
              onClick={handleConfirmImport}
              className={`px-5 py-2 text-xs font-bold text-white rounded-lg shadow-sm flex items-center gap-2 transition-all ${validRecords.length === 0 || isImporting
                  ? "bg-slate-400 cursor-not-allowed"
                  : "bg-indigo-600 hover:bg-indigo-700 hover:shadow"
                }`}
            >
              {isImporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Importing to Database...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Import {validRecords.length} Verified Associates
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
