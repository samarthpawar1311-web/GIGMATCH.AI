import React, { useState } from "react";
import { 
  CheckSquare, 
  X, 
  UserCheck, 
  Calendar, 
  FileSignature, 
  Ban, 
  AlertTriangle,
  Loader2,
  Scale
} from "lucide-react";

export default function BulkActionToolbar({
  selectedIds = [],
  onClearSelection,
  onBulkAction,
  totalCandidates = 0,
  onSelectAll,
  onCompare
}) {
  const [confirmDialog, setConfirmDialog] = useState(null); // { action: 'shortlist' | 'interview' | 'hire' | 'reject', title: '', message: '' }
  const [isProcessing, setIsProcessing] = useState(false);

  if (selectedIds.length === 0) return null;

  const handleActionClick = (action) => {
    if (action === "hire") {
      setConfirmDialog({
        action: "hire",
        title: `Confirm Bulk Engagement (${selectedIds.length} Candidates)`,
        message: `Are you sure you want to hire ${selectedIds.length} candidate(s)? This will transition their status to 'Hired' and generate individual workforce agreements.`,
        buttonColor: "bg-emerald-600 hover:bg-emerald-700",
        buttonText: "Confirm Bulk Hire"
      });
    } else if (action === "reject") {
      setConfirmDialog({
        action: "reject",
        title: `Confirm Bulk Rejection (${selectedIds.length} Candidates)`,
        message: `Are you sure you want to mark ${selectedIds.length} candidate(s) as Rejected? They will be moved to the Rejected pool.`,
        buttonColor: "bg-rose-600 hover:bg-rose-700",
        buttonText: "Confirm Rejection"
      });
    } else if (action === "interview") {
      setConfirmDialog({
        action: "interview",
        title: `Bulk Interview Invitation (${selectedIds.length} Candidates)`,
        message: `Dispatch interview schedule requests to ${selectedIds.length} selected candidate(s)?`,
        buttonColor: "bg-amber-600 hover:bg-amber-700",
        buttonText: "Send Invitations"
      });
    } else {
      // Direct shortlist
      executeAction("shortlisted");
    }
  };

  const executeAction = async (status) => {
    setIsProcessing(true);
    if (onBulkAction) {
      await onBulkAction(selectedIds, status);
    }
    setIsProcessing(false);
    setConfirmDialog(null);
  };

  return (
    <>
      {/* Floating Action Toolbar */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-4 animate-in slide-in-from-bottom-5 duration-200">
        <div className="flex items-center gap-2 pr-3 border-r border-slate-700">
          <CheckSquare className="w-4 h-4 text-indigo-400" />
          <span className="text-xs font-bold text-white">
            {selectedIds.length} Selected
          </span>
          {totalCandidates > selectedIds.length && (
            <button
              type="button"
              onClick={onSelectAll}
              className="text-[11px] text-indigo-300 hover:text-white underline ml-1 cursor-pointer"
            >
              (Select all {totalCandidates})
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {selectedIds.length >= 2 && onCompare && (
            <button
              type="button"
              onClick={onCompare}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5" />
              Compare ({selectedIds.length})
            </button>
          )}

          <button
            type="button"
            onClick={() => handleActionClick("shortlist")}
            className="px-3 py-1.5 rounded-lg bg-blue-600/80 hover:bg-blue-600 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5" />
            Shortlist
          </button>

          <button
            type="button"
            onClick={() => handleActionClick("interview")}
            className="px-3 py-1.5 rounded-lg bg-amber-600/80 hover:bg-amber-600 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5" />
            Interview
          </button>

          <button
            type="button"
            onClick={() => handleActionClick("hire")}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
          >
            <FileSignature className="w-3.5 h-3.5" />
            Bulk Hire
          </button>

          <button
            type="button"
            onClick={() => handleActionClick("reject")}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-700 text-slate-300 hover:text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Ban className="w-3.5 h-3.5" />
            Reject
          </button>
        </div>

        <button
          type="button"
          onClick={onClearSelection}
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors ml-1 cursor-pointer"
          title="Deselect all"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Confirmation Dialog Modal */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 animate-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3.5 mb-4">
              <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">{confirmDialog.title}</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {confirmDialog.message}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={isProcessing}
                onClick={() => executeAction(confirmDialog.action === "hire" ? "hired" : confirmDialog.action === "reject" ? "rejected" : "interview")}
                className={`px-4 py-1.5 text-xs font-bold text-white rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer ${confirmDialog.buttonColor}`}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Executing...
                  </>
                ) : (
                  confirmDialog.buttonText
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
