import React, { useMemo } from 'react';
import { X, FileText, Printer, Shield, Clock } from 'lucide-react';

const CURRENT_DATE_STR = "November 17, 2026";

export default function SmartContractModal({ candidate, job, isOpen, onClose }) {
  const contractRef = useMemo(() => {
    const year = 2026;
    const candNum = candidate?.id?.replace(/[^0-9]/g, '') || '101';
    const jobNum = job?.id?.replace(/[^0-9]/g, '') || '201';
    return `GIG-AGR-${year}-${candNum}-${jobNum}`;
  }, [candidate, job]);

  const dateStr = CURRENT_DATE_STR;
  if (!isOpen || !candidate || !job) return null;

  const compensation = job.stipend || (job.wageDaily ? `₹${job.wageDaily} / day` : '₹850 / day');

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 animate-in fade-in duration-150 max-h-[92vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-lg">Digital Workforce Agreement Draft</h3>
              <p className="text-xs text-slate-500">Standard B2B Gig & Apprenticeship Engagement Terms</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contract Document Card */}
        <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-4 text-xs font-sans">
          
          {/* Document Header & Status */}
          <div className="flex justify-between items-start border-b border-slate-200 pb-3">
            <div>
              <span className="text-[10px] font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                AGREEMENT REF: {contractRef}
              </span>
              <h4 className="font-bold text-slate-900 text-sm mt-1">GIG WORKFORCE ENGAGEMENT & DELIVERABLE SCHEDULE</h4>
              <p className="text-[11px] text-slate-500">Drafted on {dateStr} • Prepared for Employer & Talent Review</p>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center text-[10px] font-bold px-2 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-md">
                <Clock className="w-3 h-3 mr-1" />
                Draft Generated • Pending Sign-Off
              </span>
            </div>
          </div>

          {/* Contracting Parties */}
          <div className="grid grid-cols-2 gap-4 bg-white p-3.5 rounded-lg border border-slate-200/80">
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase">Establishment (Employer):</span>
              <div className="font-bold text-slate-800 text-xs mt-0.5">{job.company || "Enterprise Employer"}</div>
              <div className="text-[11px] text-slate-500">Location: {job.location || "On-site"}</div>
              <div className="text-[11px] text-slate-500">Category: {job.category || "General Workforce"}</div>
            </div>

            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase">Engaged Talent Associate:</span>
              <div className="font-bold text-slate-800 text-xs mt-0.5">{candidate.name}</div>
              <div className="text-[11px] text-slate-500 font-mono">Candidate Reference: {candidate.candidateReference ? candidate.candidateReference : <span className="text-amber-600 font-sans italic">Not Provided</span>}</div>
              <div className="text-[11px] text-slate-500">{candidate.preferredRole || candidate.education}</div>
            </div>
          </div>

          {/* Scope & Role */}
          <div className="space-y-1 bg-white p-3.5 rounded-lg border border-slate-200/80">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Engagement Scope & Compensation:</span>
            <div className="font-bold text-slate-800">{job.title} ({job.duration || "Project Shift"})</div>
            <div className="text-slate-600 text-[11px]">Agreed Compensation: <strong className="text-slate-900">{compensation}</strong> • Worksite: {job.location}</div>
          </div>

          {/* Milestone Schedule */}
          <div className="space-y-2 bg-white p-3.5 rounded-lg border border-slate-200/80">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Milestone Payout Schedule:</span>
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between items-center p-2 bg-slate-50 rounded border border-slate-100">
                <span>Phase 1: Shift Check-In & Site Orientation</span>
                <span className="text-slate-700 font-semibold">Standard Shift Rate</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-slate-50 rounded border border-slate-100">
                <span>Phase 2: Attendance Verification by Supervisor</span>
                <span className="text-indigo-700 font-semibold">Logged in Attendance Portal</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-slate-50 rounded border border-slate-100">
                <span>Phase 3: Work Acceptance & Payment Release</span>
                <span className="text-emerald-700 font-semibold">Milestone Payout Authorization</span>
              </div>
            </div>
          </div>

          {/* Execution & Legal Disclaimer */}
          <div className="p-3 bg-slate-100 rounded-lg space-y-1.5 border border-slate-200 text-[11px]">
            <div className="flex items-center text-slate-700 font-semibold">
              <Shield className="w-3.5 h-3.5 mr-1 text-slate-500" />
              <span>Execution Disclosure:</span>
            </div>
            <p className="text-slate-500 text-[10px] leading-relaxed">
              This document represents an electronic engagement agreement draft generated by GigMatch AI. Actual statutory registration and monetary disbursement are subject to employer sign-off and milestone verification in the attendance ledger.
            </p>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="flex justify-between items-center pt-2 border-t border-slate-100">
          <button
            onClick={handlePrint}
            className="px-3.5 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold flex items-center space-x-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save PDF</span>
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold cursor-pointer shadow-xs"
          >
            Close Agreement View
          </button>
        </div>

      </div>
    </div>
  );
}
