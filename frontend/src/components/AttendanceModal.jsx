import React, { useState, useRef } from "react";
import { 
  X, 
  CalendarCheck, 
  Download, 
  CheckCircle2, 
  Plus
} from "lucide-react";
import { 
  parseCSV, 
  validateAttendanceRow, 
  downloadSampleAttendanceTemplate, 
  triggerFileDownload, 
  generateCSV 
} from "../utils/csvParser.js";
import { api } from "../services/api.js";

export default function AttendanceModal({
  isOpen,
  onClose,
  job,
  candidates = [],
  attendanceRecords = [],
  onAttendanceUpdated
}) {
  const [records, setRecords] = useState(attendanceRecords);
  const [selectedWorkerId, setSelectedWorkerId] = useState(candidates[0]?.id || "");
  const [shift, setShift] = useState("Morning (06:00 - 14:00)");
  const [status, setStatus] = useState("Present");
  const [hours, setHours] = useState(8);
  const [wage, setWage] = useState(750);
  const [validationError, setValidationError] = useState(null);
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [showImport, setShowImport] = useState(false);
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const handleStatusChange = (newStatus) => {
    setStatus(newStatus);
    if (newStatus === "Present" && Number(hours) === 0) {
      setHours(8);
    } else if (newStatus === "Half-Day") {
      setHours(4);
    } else if (newStatus === "Absent") {
      setHours(0);
    }
  };

  const calculatedPayable = status === "Absent" 
    ? 0 
    : Math.round((Math.max(0, parseFloat(hours) || 0) / 8) * Math.max(0, parseFloat(wage) || 0));

  const handleAddRecord = async (e) => {
    e.preventDefault();
    if (parseFloat(hours) < 0 || isNaN(parseFloat(hours))) {
      setValidationError("Working hours cannot be negative.");
      return;
    }
    if (parseFloat(wage) < 0 || isNaN(parseFloat(wage))) {
      setValidationError("Daily wage cannot be negative.");
      return;
    }
    setValidationError(null);

    const worker = candidates.find(c => c.id === selectedWorkerId) || { name: "Assigned Worker" };

    const newRecord = {
      workerId: selectedWorkerId,
      workerName: worker.name,
      jobId: job?.id || "GIG-DEFAULT",
      date,
      shift,
      status,
      hoursWorked: status === "Absent" ? 0 : parseFloat(hours),
      dailyWage: calculatedPayable,
      baseDailyWage: parseFloat(wage),
      checkInTime: "08:00 AM",
      checkOutTime: "05:00 PM",
      supervisorApproved: true
    };

    const created = await api.createAttendance(newRecord);
    const updated = [created, ...records];
    setRecords(updated);
    if (onAttendanceUpdated) onAttendanceUpdated(updated);
  };

  const handleExportCSV = () => {
    if (records.length === 0) return;
    const exportData = records.map(r => ({
      attendance_id: r.id,
      worker_id: r.workerId,
      worker_name: r.workerName,
      date: r.date,
      shift: r.shift,
      status: r.status,
      hours_worked: r.hoursWorked,
      daily_wage_earned: r.dailyWage,
      supervisor_approved: r.supervisorApproved ? "YES" : "NO"
    }));

    const csv = generateCSV(exportData);
    triggerFileDownload(csv, `attendance_report_${job?.id || "all"}_${Date.now()}.csv`);
  };

  const handleCSVUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target.result;
      const parsed = parseCSV(text);
      const valid = [];

      parsed.forEach(row => {
        const val = validateAttendanceRow(row);
        if (val.isValid) {
          valid.push(val.sanitized);
        }
      });

      if (valid.length > 0) {
        const imported = await api.bulkImportAttendance(valid);
        const updated = [...imported, ...records];
        setRecords(updated);
        if (onAttendanceUpdated) onAttendanceUpdated(updated);
        setShowImport(false);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <CalendarCheck className="w-5 h-5 text-indigo-600" />
              <span>Shift Attendance & Daily Wage Tracker</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Track check-ins, verify shift hours, and approve daily wage disbursements for gig staff.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* Top Form: Quick Record Entry */}
          <form onSubmit={handleAddRecord} className="p-4 bg-slate-50 rounded-xl border border-slate-200">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center justify-between">
              <span>Log Shift Attendance</span>
              <button
                type="button"
                onClick={() => setShowImport(!showImport)}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
              >
                {showImport ? "Hide CSV Import" : "Bulk Import via CSV"}
              </button>
            </h3>

            {showImport ? (
              <div className="p-4 bg-white rounded-lg border border-dashed border-indigo-300 text-center mb-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleCSVUpload}
                  className="hidden"
                />
                <p className="text-xs text-slate-600 mb-2">
                  Upload daily shift biometric or attendance CSV log.
                </p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
                  >
                    Select Attendance CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadSampleAttendanceTemplate()}
                    className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-200 cursor-pointer"
                  >
                    Download Template
                  </button>
                </div>
              </div>
            ) : null}

            {validationError && (
              <div className="p-2.5 mb-3 bg-rose-50 border border-rose-300 rounded-lg text-rose-800 text-xs font-medium">
                {validationError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
              <div>
                <label className="text-slate-600 font-medium block mb-1">Select Worker</label>
                <select
                  value={selectedWorkerId}
                  onChange={(e) => setSelectedWorkerId(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                >
                  {candidates.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.id})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-600 font-medium block mb-1">Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="text-slate-600 font-medium block mb-1">Shift</label>
                <select
                  value={shift}
                  onChange={(e) => setShift(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                >
                  <option value="Morning (06:00 - 14:00)">Morning (06:00 - 14:00)</option>
                  <option value="General (08:00 - 17:00)">General (08:00 - 17:00)</option>
                  <option value="Evening (14:00 - 22:00)">Evening (14:00 - 22:00)</option>
                  <option value="Night (20:00 - 08:00)">Night (20:00 - 08:00)</option>
                </select>
              </div>

              <div>
                <label className="text-slate-600 font-medium block mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold"
                >
                  <option value="Present">Present</option>
                  <option value="Half-Day">Half-Day</option>
                  <option value="Absent">Absent</option>
                </select>
              </div>

              <div>
                <label className="text-slate-600 font-medium block mb-1">Shift Hours</label>
                <input
                  type="number"
                  min="0"
                  max="24"
                  step="0.5"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  disabled={status === "Absent"}
                  placeholder="8"
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="text-slate-600 font-medium block mb-1">Base Daily Wage (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="50"
                  value={wage}
                  onChange={(e) => setWage(e.target.value)}
                  placeholder="750"
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-3 border-t border-slate-200 text-xs">
              <div className="text-slate-600 flex items-center gap-2">
                <span>Calculated Payable Amount:</span>
                <span className="font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded text-sm">
                  ₹{calculatedPayable}
                </span>
                <span className="text-[11px] text-slate-400">({hours}h / 8h × ₹{wage}/day)</span>
              </div>

              <button
                type="submit"
                className="py-1.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log Shift Record</span>
              </button>
            </div>
          </form>

          {/* Records Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Shift Logs ({records.length} Entries)
              </span>
              <span className="text-xs text-slate-500 font-medium">
                Supervisor Approved & Payment Recorded
              </span>
            </div>

            <div className="max-h-[300px] overflow-y-auto">
              {records.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No attendance records logged yet.
                </div>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 text-slate-600 font-semibold">
                    <tr>
                      <th className="p-2.5">Date</th>
                      <th className="p-2.5">Worker Name</th>
                      <th className="p-2.5">Shift</th>
                      <th className="p-2.5">Status</th>
                      <th className="p-2.5">Hours</th>
                      <th className="p-2.5">Daily Wage</th>
                      <th className="p-2.5">Verification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {records.map((r, i) => (
                      <tr key={i} className="hover:bg-slate-50/80">
                        <td className="p-2.5 font-mono text-slate-500">{r.date}</td>
                        <td className="p-2.5 font-bold text-slate-800">{r.workerName}</td>
                        <td className="p-2.5 text-slate-600">{r.shift}</td>
                        <td className="p-2.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            r.status === "Present" ? "bg-emerald-100 text-emerald-800" :
                            r.status === "Half-Day" ? "bg-amber-100 text-amber-800" :
                            "bg-rose-100 text-rose-800"
                          }`}>
                            {r.status}
                          </span>
                        </td>
                        <td className="p-2.5 font-mono text-slate-600">{r.hoursWorked} hrs</td>
                        <td className="p-2.5 font-semibold text-emerald-700">₹{r.dailyWage}</td>
                        <td className="p-2.5">
                          <span className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
