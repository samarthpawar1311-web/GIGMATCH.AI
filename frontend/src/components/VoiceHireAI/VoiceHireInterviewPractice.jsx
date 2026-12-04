import React, { useState } from "react";
import { 
  Award, 
  Sparkles, 
  ArrowRight, 
  Lightbulb, 
  ThumbsUp, 
  MessageSquare,
  ShieldAlert
} from "lucide-react";
import { INTERVIEW_QUESTIONS_POOL } from "./voiceHirePrompts.js";

export default function VoiceHireInterviewPractice({
  selectedRole = "cleaner",
  lang = "en",
  onQuestionChange,
  feedbackData
}) {
  const [role, setRole] = useState(selectedRole);
  const [questionIndex, setQuestionIndex] = useState(0);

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
    setQuestionIndex(nextIdx);
    if (onQuestionChange) {
      onQuestionChange(questionsList[nextIdx]);
    }
  };

  const handleRoleChange = (e) => {
    const newRole = e.target.value;
    setRole(newRole);
    setQuestionIndex(0);
    const newQuestions = INTERVIEW_QUESTIONS_POOL[newRole] || INTERVIEW_QUESTIONS_POOL.cleaner;
    if (onQuestionChange) {
      onQuestionChange(newQuestions[0]);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-indigo-200 shadow-sm p-4 space-y-3.5 text-xs animate-in fade-in duration-200">
      
      {/* Header with Role Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-bold text-slate-900 text-sm">
              Interview Practice Mode
            </h4>
            <p className="text-[11px] text-slate-500">
              Question {questionIndex + 1} of {questionsList.length} • Spoken or typed response practice
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <label className="text-[10px] text-slate-500 font-medium">Practice Role:</label>
          <select
            value={role}
            onChange={handleRoleChange}
            className="px-2.5 py-1 bg-slate-50 border border-slate-300 rounded-md text-[11px] font-semibold text-slate-800"
          >
            <option value="cleaner">Sanitation & Facility Associate</option>
            <option value="electrician">Electrician / Wireman</option>
            <option value="security_guard">Security Guard</option>
            <option value="delivery_executive">Delivery Executive</option>
            <option value="developer">Web / Software Developer</option>
            <option value="nurse">Nurse / Healthcare</option>
          </select>
        </div>
      </div>

      {/* Current Question Card */}
      <div className="p-3.5 bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-100 rounded-xl space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-indigo-100 text-indigo-700">
            Interview Question #{questionIndex + 1}
          </span>
          <span className="text-[11px] text-slate-500">
            Speak using mic or type below
          </span>
        </div>

        <p className="text-sm font-bold text-slate-900 leading-snug">
          "{getQuestionText(currentQuestion)}"
        </p>

        <div className="flex items-center justify-between pt-1 text-[11px]">
          <span className="text-indigo-600 font-medium flex items-center gap-1">
            <MessageSquare className="w-3.5 h-3.5" /> Speak or type your answer naturally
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

      {/* AI Feedback Card (when user has answered) */}
      {feedbackData && (
        <div className="space-y-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-bold text-slate-900 text-xs">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>Objective Answer Assessment</span>
            </div>
            <span className="text-xs font-black text-emerald-700 px-2 py-0.5 bg-emerald-50 rounded border border-emerald-200">
              Score: {feedbackData.overallScore || 85}%
            </span>
          </div>

          {/* Metric Progress Bars */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
            <div className="bg-white p-2 rounded-lg border border-slate-200 space-y-1">
              <div className="flex justify-between text-slate-600 font-medium">
                <span>Relevance & Clarity</span>
                <span className="font-bold text-indigo-600">{feedbackData.relevance || 88}%</span>
              </div>
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: `${feedbackData.relevance || 88}%` }} />
              </div>
            </div>

            <div className="bg-white p-2 rounded-lg border border-slate-200 space-y-1">
              <div className="flex justify-between text-slate-600 font-medium">
                <span>Completeness</span>
                <span className="font-bold text-indigo-600">{feedbackData.completeness || 82}%</span>
              </div>
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: `${feedbackData.completeness || 82}%` }} />
              </div>
            </div>

            <div className="bg-white p-2 rounded-lg border border-slate-200 space-y-1">
              <div className="flex justify-between text-slate-600 font-medium">
                <span>Logical Structure</span>
                <span className="font-bold text-indigo-600">{feedbackData.structure || 85}%</span>
              </div>
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: `${feedbackData.structure || 85}%` }} />
              </div>
            </div>
          </div>

          {/* Strengths and Tips */}
          <div className="space-y-1.5 text-xs">
            {feedbackData.strengths && (
              <div className="p-2.5 bg-emerald-50/70 border border-emerald-200/80 rounded-lg text-emerald-900">
                <strong className="flex items-center gap-1 text-[11px] font-bold text-emerald-950 mb-0.5">
                  <ThumbsUp className="w-3.5 h-3.5 text-emerald-600" /> Strengths Identified:
                </strong>
                <p className="text-[11px] leading-relaxed">{feedbackData.strengths}</p>
              </div>
            )}

            {feedbackData.tips && (
              <div className="p-2.5 bg-amber-50/70 border border-amber-200/80 rounded-lg text-amber-900">
                <strong className="flex items-center gap-1 text-[11px] font-bold text-amber-950 mb-0.5">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-600" /> Coaching Recommendation:
                </strong>
                <p className="text-[11px] leading-relaxed">{feedbackData.tips}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Fairness & Privacy Disclaimer */}
      <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
        <ShieldAlert className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span>
          Assessment evaluates only observable clarity and technical relevance. Zero penalty for accents or language style.
        </span>
      </div>

    </div>
  );
}
