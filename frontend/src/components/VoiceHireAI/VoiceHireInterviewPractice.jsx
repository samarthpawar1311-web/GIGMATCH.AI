import React, { useEffect, useState } from "react";
import {
  Award,
  Sparkles,
  ArrowRight,
  Lightbulb,
  ThumbsUp,
  MessageSquare,
  ShieldAlert,
  AlertTriangle,
  History,
  CheckCircle2
} from "lucide-react";
import { INTERVIEW_QUESTIONS_POOL, getRoleKeyFromText } from "./voiceHirePrompts.js";

export default function VoiceHireInterviewPractice({
  selectedRole = "cleaner",
  questionIndex: controlledQuestionIndex = null,
  jobs = [],
  selectedJobId = "",
  onJobSelect,
  onRoleSelect,
  lang = "en",
  onQuestionChange,
  feedbackData,
  isRoundComplete = false,
  interviewHistory = []
}) {
  const [role, setRole] = useState(selectedRole);
  const [localQuestionIndex, setLocalQuestionIndex] = useState(0);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    setRole(selectedRole);
    setLocalQuestionIndex(0);
  }, [selectedRole]);

  const questionIndex = controlledQuestionIndex !== null ? controlledQuestionIndex : localQuestionIndex;
  const questionsList = INTERVIEW_QUESTIONS_POOL[role] || INTERVIEW_QUESTIONS_POOL.cleaner;
  const currentQuestion = questionsList[questionIndex % questionsList.length];

  const getQuestionText = (q) => {
    if (!q) return "";
    if (lang === "hi") return q.questionHi || q.questionEn;
    if (lang === "mr") return q.questionMr || q.questionEn;
    return q.questionEn;
  };

  const handleNext = () => {
    const nextIdx = (questionIndex + 1) % questionsList.length;
    setLocalQuestionIndex(nextIdx);
    if (onQuestionChange) {
      onQuestionChange(questionsList[nextIdx], nextIdx, role);
    }
  };

  const handleRoleChange = (e) => {
    const newRole = e.target.value;
    setRole(newRole);
    setLocalQuestionIndex(0);
    if (onRoleSelect) onRoleSelect(newRole);
    if (onJobSelect) onJobSelect("");
    const newQuestions = INTERVIEW_QUESTIONS_POOL[newRole] || INTERVIEW_QUESTIONS_POOL.cleaner;
    if (onQuestionChange) {
      onQuestionChange(newQuestions[0], 0, newRole);
    }
  };

  const handleJobChange = (e) => {
    const jId = e.target.value;
    if (onJobSelect) onJobSelect(jId);
    const chosen = jobs.find(j => j.id === jId);
    if (chosen) {
      const derivedRole = getRoleKeyFromText(`${chosen.title} ${(chosen.skillsRequired || []).join(" ")}`);
      setRole(derivedRole);
      setLocalQuestionIndex(0);
      if (onRoleSelect) onRoleSelect(derivedRole);
      const newQuestions = INTERVIEW_QUESTIONS_POOL[derivedRole] || INTERVIEW_QUESTIONS_POOL.cleaner;
      if (onQuestionChange) {
        onQuestionChange(newQuestions[0], 0, derivedRole, chosen);
      }
    }
  };

  const answerRelevance = feedbackData?.answerRelevance ?? feedbackData?.relevance;
  const jobKnowledge = feedbackData?.jobKnowledge ?? feedbackData?.completeness;
  const communicationClarity = feedbackData?.communicationClarity ?? feedbackData?.structure;

  return (
    <div className="bg-white rounded-xl border border-indigo-200 shadow-sm p-4 space-y-3.5 text-xs animate-in fade-in duration-200">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-bold text-slate-900 text-sm">AI Interview Coach</h4>
            <p className="text-[11px] text-slate-500">
              Question {(questionIndex % questionsList.length) + 1} of {questionsList.length} • Voice or text answer practice
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={role}
            onChange={handleRoleChange}
            className="px-2 py-1 bg-slate-50 border border-slate-300 rounded-md text-[11px] font-semibold text-slate-800"
          >
            <option value="cleaner">Sanitation & Facility Associate</option>
            <option value="electrician">Electrician / Wireman</option>
            <option value="security_guard">Security Guard</option>
            <option value="delivery_executive">Delivery Executive</option>
            <option value="developer">Web / Software Developer</option>
            <option value="nurse">Nurse / Healthcare</option>
          </select>
          {jobs.length > 0 && (
            <select
              value={selectedJobId}
              onChange={handleJobChange}
              className="px-2 py-1 bg-indigo-50 border border-indigo-200 rounded-md text-[11px] font-semibold text-indigo-800 max-w-[165px]"
              title="Practice for a live job posting"
            >
              <option value="">General Practice</option>
              {jobs.slice(0, 12).map(j => (
                <option key={j.id} value={j.id}>{j.title}</option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => setShowHistory(!showHistory)}
            className={`px-2 py-1 rounded-md border text-[11px] font-semibold flex items-center gap-1 ${
              showHistory ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-700 border-slate-300"
            }`}
          >
            <History className="w-3 h-3" /> History ({interviewHistory.length})
          </button>
        </div>
      </div>

      {showHistory && (
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
          <h5 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">Past Mock Interview Attempts</h5>
          {interviewHistory.length === 0 ? (
            <p className="text-slate-500 text-[11px]">No completed interview rounds saved yet. Complete a practice round to track progress.</p>
          ) : (
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {interviewHistory.slice(0, 6).map((item, idx) => (
                <div key={idx} className="bg-white p-2 rounded-lg border border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-slate-900">
                      {item.jobTitle || String(item.role || "").replaceAll("_", " ")}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {item.isFallbackEvaluation ? "Basic Fallback Feedback" : "AI Evaluation"}
                      {item.recordedAt ? ` • ${new Date(item.recordedAt).toLocaleDateString()}` : ""}
                    </div>
                  </div>
                  {Number.isFinite(Number(item.overallScore)) && (
                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold text-[11px]">
                      {item.overallScore}%
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="p-3.5 bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-100 rounded-xl space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-indigo-100 text-indigo-700">
            Interview Question #{(questionIndex % questionsList.length) + 1}
          </span>
          <span className="text-[11px] text-slate-500">Speak using mic or type below</span>
        </div>

        <p className="text-sm font-bold text-slate-900 leading-snug">
          "{getQuestionText(currentQuestion)}"
        </p>

        <div className="flex items-center justify-between pt-1 text-[11px]">
          <span className="text-indigo-600 font-medium flex items-center gap-1">
            <MessageSquare className="w-3.5 h-3.5" /> Speak or type your answer below
          </span>

          <button
            type="button"
            onClick={handleNext}
            className="text-indigo-700 hover:text-indigo-900 font-bold flex items-center gap-1 cursor-pointer"
          >
            <span>Next Question</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {feedbackData && (
        <div className="space-y-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          {feedbackData.isFallbackEvaluation && (
            <div className="p-2 bg-amber-50 border border-amber-300 rounded-lg text-amber-900 text-[11px] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Basic Fallback Feedback:</strong>{" "}
                {feedbackData.fallbackNotice || "AI evaluation unavailable — rule-based coaching guidance shown below."}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-bold text-slate-900 text-xs">
              {isRoundComplete ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <Sparkles className="w-4 h-4 text-emerald-600" />
              )}
              <span>{isRoundComplete ? "Structured Post-Session Interview Report" : "Answer Coaching Feedback"}</span>
            </div>
            {Number.isFinite(Number(feedbackData.overallScore)) && (
              <span className="text-xs font-black text-emerald-700 px-2 py-0.5 bg-emerald-50 rounded border border-emerald-200">
                Score: {feedbackData.overallScore}%
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
            {Number.isFinite(Number(answerRelevance)) && (
              <div className="bg-white p-2 rounded-lg border border-slate-200 space-y-1">
                <div className="flex justify-between text-slate-600 font-medium">
                  <span>Answer Relevance</span>
                  <span className="font-bold text-indigo-600">{answerRelevance}%</span>
                </div>
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: `${answerRelevance}%` }} />
                </div>
              </div>
            )}

            {Number.isFinite(Number(jobKnowledge)) && (
              <div className="bg-white p-2 rounded-lg border border-slate-200 space-y-1">
                <div className="flex justify-between text-slate-600 font-medium">
                  <span>Job Knowledge</span>
                  <span className="font-bold text-indigo-600">{jobKnowledge}%</span>
                </div>
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: `${jobKnowledge}%` }} />
                </div>
              </div>
            )}

            {Number.isFinite(Number(communicationClarity)) && (
              <div className="bg-white p-2 rounded-lg border border-slate-200 space-y-1">
                <div className="flex justify-between text-slate-600 font-medium">
                  <span>Communication Clarity</span>
                  <span className="font-bold text-indigo-600">{communicationClarity}%</span>
                </div>
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: `${communicationClarity}%` }} />
                </div>
              </div>
            )}
          </div>

          <div className="space-y-1.5 text-xs">
            {feedbackData.strengths && (
              <div className="p-2.5 bg-emerald-50/70 border border-emerald-200/80 rounded-lg text-emerald-900">
                <strong className="flex items-center gap-1 text-[11px] font-bold text-emerald-950 mb-0.5">
                  <ThumbsUp className="w-3.5 h-3.5 text-emerald-600" /> Strengths:
                </strong>
                <p className="text-[11px] leading-relaxed">{feedbackData.strengths}</p>
              </div>
            )}

            {(feedbackData.areasForImprovement?.length > 0 || feedbackData.tips) && (
              <div className="p-2.5 bg-amber-50/70 border border-amber-200/80 rounded-lg text-amber-900">
                <strong className="flex items-center gap-1 text-[11px] font-bold text-amber-950 mb-0.5">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-600" /> Areas for Improvement:
                </strong>
                <p className="text-[11px] leading-relaxed">
                  {Array.isArray(feedbackData.areasForImprovement) && feedbackData.areasForImprovement.length > 0
                    ? feedbackData.areasForImprovement.join(" • ")
                    : feedbackData.tips}
                </p>
              </div>
            )}

            {Array.isArray(feedbackData.suggestedQuestions) && feedbackData.suggestedQuestions.length > 0 && (
              <div className="p-2.5 bg-indigo-50/70 border border-indigo-200 rounded-lg text-indigo-950">
                <strong className="text-[11px] font-bold block mb-0.5">Suggested Practice Question(s):</strong>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                  {feedbackData.suggestedQuestions.map((q, idx) => <li key={idx}>{q}</li>)}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
        <ShieldAlert className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span>
          Evaluates answer relevance, job knowledge, and clarity only. Voice recordings never infer personality or intelligence.
        </span>
      </div>
    </div>
  );
}
