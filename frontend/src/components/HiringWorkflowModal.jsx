import React, { useEffect, useState } from "react";
import { X, Calendar, Clock, MapPin, Briefcase, IndianRupee, CheckCircle2, MessageSquare } from "lucide-react";
import { getJobPayText } from "../utils/contractUtils.js";

/**
 * Unified modal for companies to send interview invites, set date/time/place slots,
 * send job offers, and resolve candidate reschedule/wage negotiations.
 */
export default function HiringWorkflowModal({
  isOpen,
  mode = "interview", // "interview" | "offer"
  application = null,
  candidate = null,
  job = null,
  onClose,
  onSubmit
}) {
  const interview = application?.interviewDetails || null;
  const offer = application?.offerDetails || null;

  const [interviewStepMode, setInterviewStepMode] = useState("invite"); // "invite" | "schedule"
  const [date, setDate] = useState("");
  const [time, setTime] = useState("11:00");
  const [interviewMode, setInterviewMode] = useState("In-Person");
  const [place, setPlace] = useState("");
  const [notes, setNotes] = useState("");

  const [stipend, setStipend] = useState("");
  const [joiningDate, setJoiningDate] = useState("");
  const [workLocation, setWorkLocation] = useState("");
  const [shift, setShift] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

    if (mode === "interview") {
      const proposal = interview?.candidateProposal;
      const shouldScheduleDirect =
        interview?.state === "invite_accepted" ||
        interview?.state === "negotiating" ||
        interview?.state === "slot_sent" ||
        interview?.state === "confirmed";

      setInterviewStepMode(shouldScheduleDirect ? "schedule" : "invite");
      setDate(proposal?.date || interview?.date || tomorrow);
      setTime(proposal?.time || interview?.time || "11:00");
      setInterviewMode(proposal?.mode || interview?.mode || "In-Person");
      setPlace(proposal?.place || interview?.place || job?.location || "");
      setNotes(interview?.notes || "");
    } else {
      const proposal = offer?.candidateProposal;
      const defaultPay = getJobPayText(job) || candidate?.expectedWage || "";
      setStipend(proposal?.stipend || offer?.stipend || defaultPay);
      setJoiningDate(proposal?.joiningDate || offer?.joiningDate || job?.joiningDate || tomorrow);
      setWorkLocation(offer?.location || job?.location || "");
      setShift(proposal?.shift || offer?.shift || job?.shift || "Day Shift");
      setNotes(offer?.notes || "");
    }
  }, [isOpen, mode, application, candidate, job]);

  if (!isOpen || !application || !candidate) return null;

  const handleInterviewSubmit = async (actionOverride = null) => {
    const action = actionOverride || interviewStepMode;
    setError("");
    if (action === "schedule" && (!date.trim() || !time.trim())) {
      setError("Please select both an interview date and time.");
      return;
    }
    setIsSaving(true);
    try {
      await onSubmit({
        type: "interview",
        applicationId: application.id,
        payload: {
          action,
          date: date.trim(),
          time: time.trim(),
          mode: interviewMode,
          place: place.trim(),
          notes: notes.trim()
        }
      });
      onClose();
    } catch (err) {
      setError(err.message || "Could not update interview details.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleOfferSubmit = async (action) => {
    setError("");
    if ((action === "send" || action === "counter") && !stipend.trim()) {
      setError("Please specify the offered stipend or wage.");
      return;
    }
    setIsSaving(true);
    try {
      await onSubmit({
        type: "offer",
        applicationId: application.id,
        payload: {
          action,
          stipend: stipend.trim(),
          joiningDate: joiningDate.trim(),
          location: workLocation.trim(),
          shift: shift.trim(),
          notes: notes.trim()
        }
      });
      onClose();
    } catch (err) {
      setError(err.message || "Could not process job offer.");
    } finally {
      setIsSaving(false);
    }
  };

  const interviewProposal = interview?.candidateProposal;
  const offerProposal = offer?.candidateProposal;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {mode === "interview" ? "Interview & Schedule Workflow" : "Send / Negotiate Job Offer"}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {candidate.name} • {job?.title || "Workforce Role"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {mode === "interview" ? (
            <>
              {interviewProposal && interview?.state === "negotiating" && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
                  <div className="font-bold text-amber-900 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-amber-700" />
                    <span>Candidate Requested Reschedule</span>
                  </div>
                  <p className="text-amber-800">
                    Proposed: <strong>{interviewProposal.date || "Flexible"}</strong> at <strong>{interviewProposal.time || "Flexible"}</strong>
                    {interviewProposal.mode ? ` (${interviewProposal.mode})` : ""}
                    {interviewProposal.place ? ` • ${interviewProposal.place}` : ""}
                  </p>
                  {interviewProposal.note && (
                    <p className="text-amber-700 italic">"{interviewProposal.note}"</p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setInterviewStepMode("invite")}
                  className={`py-2 px-3 rounded-lg font-semibold transition-all cursor-pointer ${
                    interviewStepMode === "invite"
                      ? "bg-white text-indigo-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  1. Ask Candidate First
                </button>
                <button
                  type="button"
                  onClick={() => setInterviewStepMode("schedule")}
                  className={`py-2 px-3 rounded-lg font-semibold transition-all cursor-pointer ${
                    interviewStepMode === "schedule"
                      ? "bg-white text-indigo-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  2. Send Time & Place
                </button>
              </div>

              {interviewStepMode === "invite" ? (
                <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-900 space-y-2">
                  <p className="font-semibold">Shortlist Interview Invitation</p>
                  <p className="text-[11px] text-indigo-800 leading-relaxed">
                    Candidate receives: <em>"You are shortlisted for an interview — Accept or Decline."</em> Once they accept, you can assign date, time, and place.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" /> Date *
                    </label>
                    <input
                      type="date"
                      value={date}
                      onChange={e => setDate(e.target.value)}
                      className="w-full p-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" /> Time *
                    </label>
                    <input
                      type="time"
                      value={time}
                      onChange={e => setTime(e.target.value)}
                      className="w-full p-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Interview Mode</label>
                    <select
                      value={interviewMode}
                      onChange={e => setInterviewMode(e.target.value)}
                      className="w-full p-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="In-Person">In-Person (On-Site)</option>
                      <option value="Video / Online">Video / Online Call</option>
                      <option value="Phone Call">Phone Interview</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" /> Place / Link
                    </label>
                    <input
                      type="text"
                      value={place}
                      onChange={e => setPlace(e.target.value)}
                      placeholder="Site address or Meet link"
                      className="w-full p-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Instructions / Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Optional instructions (e.g., bring ID proof, trade certificate, or supervisor name)"
                  className="w-full p-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </>
          ) : (
            <>
              {offerProposal && offer?.state === "negotiating" && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
                  <div className="font-bold text-amber-900 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-amber-700" />
                    <span>Candidate Negotiated Offer Terms</span>
                  </div>
                  <p className="text-amber-800">
                    Requested Pay: <strong>{offerProposal.stipend || offer?.stipend}</strong>
                    {offerProposal.joiningDate ? ` • Joining: ${offerProposal.joiningDate}` : ""}
                    {offerProposal.shift ? ` • Shift: ${offerProposal.shift}` : ""}
                  </p>
                  {offerProposal.note && (
                    <p className="text-amber-700 italic">"{offerProposal.note}"</p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <IndianRupee className="w-3.5 h-3.5 text-slate-400" /> Offered Stipend / Wage *
                  </label>
                  <input
                    type="text"
                    value={stipend}
                    onChange={e => setStipend(e.target.value)}
                    placeholder="e.g., ₹24,000/month or ₹850/day"
                    className="w-full p-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" /> Joining Date
                  </label>
                  <input
                    type="date"
                    value={joiningDate}
                    onChange={e => setJoiningDate(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" /> Work Location
                  </label>
                  <input
                    type="text"
                    value={workLocation}
                    onChange={e => setWorkLocation(e.target.value)}
                    placeholder="Site / Office location"
                    className="w-full p-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <Briefcase className="w-3.5 h-3.5 text-slate-400" /> Shift / Schedule
                  </label>
                  <input
                    type="text"
                    value={shift}
                    onChange={e => setShift(e.target.value)}
                    placeholder="e.g., Day Shift (9 AM - 6 PM)"
                    className="w-full p-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Offer Notes / Benefits</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Optional details (accommodation, PPE, milestone schedule, notice period)"
                  className="w-full p-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </>
          )}

          {error && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
              {error}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/70 rounded-lg cursor-pointer"
          >
            Cancel
          </button>

          {mode === "interview" ? (
            <>
              {interview?.state === "negotiating" && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleInterviewSubmit("accept_proposal")}
                  className="px-3.5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Accept Candidate Slot</span>
                </button>
              )}
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleInterviewSubmit()}
                className="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg cursor-pointer"
              >
                {isSaving
                  ? "Sending..."
                  : interviewStepMode === "invite"
                    ? "Send Interview Invite"
                    : interview?.state === "negotiating"
                      ? "Send Counter Slot"
                      : "Send Time & Place"}
              </button>
            </>
          ) : (
            <>
              {offer?.state === "negotiating" && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleOfferSubmit("accept_proposal")}
                  className="px-3.5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Accept Candidate Terms & Hire</span>
                </button>
              )}
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleOfferSubmit(offer?.state === "negotiating" ? "counter" : "send")}
                className="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg cursor-pointer"
              >
                {isSaving
                  ? "Sending..."
                  : offer?.state === "negotiating"
                    ? "Send Counter-Offer"
                    : "Send Job Offer"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
