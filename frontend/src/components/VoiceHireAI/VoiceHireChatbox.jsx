import React, { useState, useEffect, useRef } from "react";
import {
  Bot,
  Mic,
  MicOff,
  Send,
  X,
  Minimize2,
  Maximize2,
  Volume2,
  VolumeX,
  RotateCcw,
  Square,
  Loader2,
  PhoneCall,
  AlertCircle,
  Briefcase,
  UserCheck
} from "lucide-react";
import { voiceService } from "./VoiceHireVoiceService.js";
import {
  SUPPORTED_LANGUAGES,
  UI_TRANSLATIONS,
  INTERVIEW_QUESTIONS_POOL,
  PLATFORM_FAQS,
  getRoleKeyFromText
} from "./voiceHirePrompts.js";
import VoiceHireResumeBuilder from "./VoiceHireResumeBuilder.jsx";
import VoiceHireInterviewPractice from "./VoiceHireInterviewPractice.jsx";
import {
  ApplicationStatusCard,
  AttendancePaymentCard,
  CandidateComparisonCard,
  CandidateDetailCard,
  CandidateQuestionsCard,
  CandidateResultsCard,
  CareerGuidanceCard,
  CompanyActionConfirmCard,
  CompanyJobDraftCard,
  ConfirmApplyCard,
  JobRecommendationCards,
  PublishedJobsCard,
  SkillGapCard,
  SupportTicketDraftCard,
  SupportTicketsListCard
} from "./VoiceHireCards.jsx";
import { api } from "../../services/api.js";
import {
  evaluateInterviewTurn,
  extractResumeSlots,
  getNextMissingResumeSlot
} from "../../utils/chatboxNlp.js";

function prefillFromWorker(worker) {
  if (!worker) return {};
  const base = {};
  if (worker.name) base.name = worker.name;
  if (worker.contact) base.phone = worker.contact;
  if (worker.preferredRole) base.preferredRole = worker.preferredRole;
  if (worker.categoryId) base.category = worker.categoryId;
  if (worker.location) base.location = worker.location;
  if (worker.experienceYears !== undefined && worker.experienceYears !== null && Number(worker.experienceYears) > 0) {
    base.experienceYears = String(worker.experienceYears);
  }
  if (Array.isArray(worker.skills) && worker.skills.length > 0) base.skills = worker.skills;
  if (worker.education) base.education = worker.education;
  if (worker.availability) base.availability = worker.availability;
  if (worker.resumeData && typeof worker.resumeData === "object") {
    return {
      ...base,
      ...Object.fromEntries(
        Object.entries(worker.resumeData).filter(([, val]) => val !== undefined && val !== null && val !== "")
      )
    };
  }
  return base;
}

function newConversationId(prefix = "vh") {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function VoiceHireChatbox({
  activeRole = "worker",
  currentWorker: _currentWorker,
  companySession = null,
  inspectedCandidate = null,
  inspectedJob = null,
  jobs: _jobs = [],
  candidates: _candidates = [],
  onNavigateRole,
  onOpenPostJob,
  onOpenRegisterWorker,
  onFilterCategory,
  onRefreshData,
  onResumeSaved,
  onNotify,
  isOpen: externalIsOpen,
  onClose: externalOnClose,
  onOpen: externalOnOpen
}) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = externalIsOpen !== undefined ? externalIsOpen : internalIsOpen;

  const [isMinimized, setIsMinimized] = useState(false);
  const [selectedLang, setSelectedLang] = useState("en-IN");
  const [langId, setLangId] = useState("en");
  const [mode, setMode] = useState("help");
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);
  const [isHandsFree, setIsHandsFree] = useState(false);
  const isHandsFreeRef = useRef(false);

  useEffect(() => {
    isHandsFreeRef.current = isHandsFree;
  }, [isHandsFree]);

  // Derive active Portal & Workflow Context Manager (Problem 4 & Problem 6)
  const activePortal = activeRole === "business"
    ? "BUSINESS_PORTAL"
    : activeRole === "admin"
      ? "ADMIN_PORTAL"
      : activeRole === "engine"
        ? "MATCHING_ENGINE"
        : "TALENT_PORTAL";

  const activeCandidateId = activeRole === "business" && inspectedCandidate?.id
    ? inspectedCandidate.id
    : null;

  const activeWorkflow = activeCandidateId
    ? "CANDIDATE_PROFILE"
    : mode === "resume"
      ? "RESUME_BUILDER"
      : mode === "interview"
        ? "INTERVIEW_COACH"
        : "GENERAL";

  const contextSignature = [
    activePortal,
    activeWorkflow,
    activeCandidateId || "no-cand",
    activeRole === "worker" ? (_currentWorker?.id || "no-worker") : (companySession?.company?.id || "no-comp")
  ].join(":");

  const sessionIdRef = useRef(newConversationId());
  const prevSignatureRef = useRef(contextSignature);

  // Conversation state
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechError, setSpeechError] = useState(null);
  const [inspectedJobDetail, setInspectedJobDetail] = useState(null);
  const [pendingConfirmJob, setPendingConfirmJob] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  // Resume Builder state
  const [_resumeStep, setResumeStep] = useState(0);
  const [resumeData, setResumeData] = useState({});
  const [activeResumeKey, setActiveResumeKey] = useState("name");
  const [showResumeCard, setShowResumeCard] = useState(false);

  // Interview Practice state
  const [interviewRole, setInterviewRole] = useState("cleaner");
  const [interviewQuestionIndex, setInterviewQuestionIndex] = useState(0);
  const [askedInterviewFollowUp, setAskedInterviewFollowUp] = useState(false);
  const [selectedInterviewJobId, setSelectedInterviewJobId] = useState("");
  const [interviewRoundScores, setInterviewRoundScores] = useState([]);
  const [currentInterviewQuestion, setCurrentInterviewQuestion] = useState("");
  const [interviewFeedback, setInterviewFeedback] = useState(null);
  const [isInterviewRoundComplete, setIsInterviewRoundComplete] = useState(false);
  const [interviewHistory, setInterviewHistory] = useState([]);

  useEffect(() => {
    const hist = _currentWorker?.extraData?.interviewHistory;
    setInterviewHistory(Array.isArray(hist) ? hist : []);
  }, [_currentWorker?.id]);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const sentVoiceTranscriptRef = useRef("");

  const t = UI_TRANSLATIONS[langId] || UI_TRANSLATIONS.en;
  const isBusinessView = activeRole === "business";

  const handleOpen = () => {
    if (externalOnOpen) externalOnOpen();
    setInternalIsOpen(true);
  };

  const handleClose = () => {
    voiceService.stopSpeaking();
    voiceService.stopListening();
    if (externalOnClose) externalOnClose();
    setInternalIsOpen(false);
  };

  const getContextPayload = () => ({
    userId: isBusinessView ? (companySession?.user?.id || companySession?.company?.id || null) : (_currentWorker?.id || null),
    role: isBusinessView ? "company" : "worker",
    portal: activePortal,
    workflow: activeWorkflow,
    candidateId: activeCandidateId,
    jobId: inspectedJob?.id || selectedInterviewJobId || null,
    language: langId,
    conversationId: sessionIdRef.current
  });

  const createWelcomeMessage = (lId = langId) => {
    const ts = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    if (activeCandidateId && inspectedCandidate) {
      const greeting = lId === "hi"
        ? `आप अभी उम्मीदवार "${inspectedCandidate.name}" (${inspectedCandidate.preferredRole || "Workforce"}) की प्रोफ़ाइल देख रहे हैं। आप उनके अनुभव, कौशल, पात्रता या इंटरव्यू प्रश्नों के बारे में पूछ सकते हैं।`
        : lId === "mr"
          ? `तुम्ही सध्या उमेदवार "${inspectedCandidate.name}" (${inspectedCandidate.preferredRole || "Workforce"}) यांची प्रोफाईल पाहत आहात. तुम्ही त्यांचा अनुभव, कौशल्ये, पात्रता किंवा मुलाखतीचे प्रश्न विचारू शकता.`
          : `Candidate Context Active: Viewing "${inspectedCandidate.name}" (${inspectedCandidate.preferredRole || "Workforce"}). Ask me to summarize their profile, verify skills, check job suitability, or compare with the previous candidate.`;

      const sugs = lId === "hi"
        ? ["इस उम्मीदवार का सारांश दें", "इनके कौशल बताएं", "नौकरी की पात्रता जांचें", "इंटरव्यू प्रश्न तैयार करें"]
        : lId === "mr"
          ? ["या उमेदवाराचा सारांश सांगा", "त्यांची कौशल्ये सांगा", "नोकरीची पात्रता तपासा", "मुलाखतीचे प्रश्न तयार करा"]
          : ["Summarize this candidate", "Explain their skills", "Check job eligibility", "Prepare interview questions"];

      return { id: newConversationId("msg"), sender: "ai", text: greeting, timestamp: ts, suggestions: sugs };
    }

    if (activeRole === "business") {
      const compName = companySession?.company?.name;
      const greeting = compName
        ? (lId === "hi"
          ? `नमस्ते ${compName}! मैं आपका VoiceHire बिजनेस सहायक हूँ। आप मुझसे कंपनी डोमेन बदलने, प्रोफ़ाइल अपडेट करने, नई नौकरी पोस्ट/संपादित करने या उम्मीदवारों को खोजने के लिए कह सकते हैं।`
          : lId === "mr"
            ? `नमस्कार ${compName}! मी तुमचा VoiceHire बिझनेस सहाय्यक आहे. तुम्ही कंपनी डोमेन बदलण्यास, प्रोफाईल अपडेट करण्यास, नवीन नोकरी पोस्ट/संपादित करण्यास किंवा उमेदवार शोधण्यास सांगू शकता.`
            : `Hello ${compName}! I'm your VoiceHire Business Assistant. Manage company domains, update profile, post or edit jobs, or find applicants right here.`)
        : (lId === "hi"
          ? "बिजनेस पोर्टल में स्वागत है! डोमेन, नौकरियां और उम्मीदवार प्रबंधित करने के लिए कृपया अपने कंपनी खाते से साइन इन करें।"
          : lId === "mr"
            ? "बिझनेस पोर्टलमध्ये स्वागत आहे! डोमेन, नोकऱ्या आणि उमेदवार व्यवस्थापित करण्यासाठी कृपया कंपनी खात्याने साइन इन करा."
            : "Welcome to Business Portal! Sign in with your verified Company account to manage domains, jobs, profile, and applicants.");

      return {
        id: newConversationId("msg"),
        sender: "ai",
        text: greeting,
        timestamp: ts,
        suggestions: UI_TRANSLATIONS[lId]?.businessQuickPills || UI_TRANSLATIONS.en.businessQuickPills
      };
    }

    const langObj = SUPPORTED_LANGUAGES.find(l => l.id === lId) || SUPPORTED_LANGUAGES[0];
    return {
      id: newConversationId("msg"),
      sender: "ai",
      text: langObj.greeting,
      timestamp: ts,
      suggestions: lId === "hi"
        ? ["मेरे लिए सही नौकरियां खोजें", "मेरा बायोडाटा बनाएं", "इंटरव्यू अभ्यास शुरू करें", "इस महीने मैंने कितने दिन काम किया?"]
        : lId === "mr"
          ? ["माझ्यासाठी योग्य नोकऱ्या शोधा", "माझा बायोडाटा तयार करा", "मुलाखतीचा सराव सुरू करा", "या महिन्यात मी किती दिवस काम केले?"]
          : ["Find jobs suitable for me", "Create my resume", "Start interview practice", "How many days have I worked this month?"]
    };
  };

  // Automatic Context Reset whenever Portal, Workflow, or Inspected Candidate changes (Problem 4)
  useEffect(() => {
    const signatureChanged = prevSignatureRef.current !== contextSignature;
    prevSignatureRef.current = contextSignature;

    if (signatureChanged) {
      sessionIdRef.current = newConversationId();
      voiceService.stopSpeaking();
      setIsSpeaking(false);
      setPendingConfirmJob(null);
      setInspectedJobDetail(null);

      // Force help mode when entering Candidate Profile or leaving Worker role
      if (activeRole === "business" && mode !== "help") {
        setMode("help");
        setShowResumeCard(false);
      }

      if (activeWorkflow === "GENERAL" || activeWorkflow === "CANDIDATE_PROFILE") {
        setMessages([createWelcomeMessage(langId)]);
      }
    } else if (messages.length === 0) {
      setMessages([createWelcomeMessage(langId)]);
    }
  }, [contextSignature]);

  // Refresh welcome banner when language changes on an unopened/fresh welcome turn
  useEffect(() => {
    setMessages(prev => {
      if (prev.length === 1 && prev[0]?.sender === "ai" && prev[0]?.suggestions) {
        return [createWelcomeMessage(langId)];
      }
      return prev;
    });
  }, [langId, companySession?.company?.name]);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isListening, isProcessing, isOpen, isMinimized, pendingConfirmJob, inspectedJobDetail]);

  const handleLanguageChange = (code) => {
    const found = SUPPORTED_LANGUAGES.find(l => l.code === code);
    const nextLangId = found?.id || "en";
    setSelectedLang(code);
    setLangId(nextLangId);
    voiceService.stopSpeaking();
    voiceService.stopListening();
    setIsListening(false);

    // If actively inside Resume or Interview workflow, re-prompt active question cleanly in new language!
    if (mode === "resume" && activeResumeKey) {
      const { nextStep } = getNextMissingResumeSlot(resumeData);
      if (nextStep) {
        const prompt = nextLangId === "hi" ? nextStep.questionHi : nextLangId === "mr" ? nextStep.questionMr : nextStep.questionEn;
        setMessages(prev => [...prev, {
          id: newConversationId("msg"),
          sender: "ai",
          text: prompt,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        }]);
      }
    } else if (mode === "interview") {
      const qList = INTERVIEW_QUESTIONS_POOL[interviewRole] || INTERVIEW_QUESTIONS_POOL.cleaner;
      const q = qList[interviewQuestionIndex % qList.length];
      if (q) {
        const qText = nextLangId === "hi" ? q.questionHi : nextLangId === "mr" ? q.questionMr : q.questionEn;
        setCurrentInterviewQuestion(qText);
      }
    }
  };

  const handleToggleVoice = () => {
    const nextVal = !voiceOutputEnabled;
    setVoiceOutputEnabled(nextVal);
    voiceService.setMuted(!nextVal);
    if (!nextVal) {
      voiceService.stopSpeaking();
      setIsSpeaking(false);
    }
  };

  const handleInterruptSpeaking = () => {
    voiceService.stopSpeaking();
    setIsSpeaking(false);
  };

  const handleToggleListening = () => {
    if (isListening) {
      voiceService.stopListening();
      setIsListening(false);
      return;
    }

    setSpeechError(null);
    setIsListening(true);
    sentVoiceTranscriptRef.current = "";

    const started = voiceService.startListening({
      lang: selectedLang,
      onInterim: (interimText) => setInputText(interimText),
      onFinal: (finalText) => {
        setIsListening(false);
        const trimmed = finalText.trim();
        setInputText(trimmed);
        if (trimmed && sentVoiceTranscriptRef.current !== trimmed) {
          sentVoiceTranscriptRef.current = trimmed;
          handleSendMessage(trimmed);
        }
      },
      onError: (err) => {
        setIsListening(false);
        setSpeechError(err.message || t.micError);
      },
      onEnd: (finalTranscript) => {
        setIsListening(false);
        const trimmed = (finalTranscript || "").trim();
        if (trimmed && sentVoiceTranscriptRef.current !== trimmed) {
          sentVoiceTranscriptRef.current = trimmed;
          handleSendMessage(trimmed);
        }
      }
    });

    if (!started) setIsListening(false);
  };

  const handlePlayAudio = (text) => {
    if (!voiceOutputEnabled) return;
    setIsSpeaking(true);
    voiceService.speakText(text, {
      lang: selectedLang,
      onStart: () => setIsSpeaking(true),
      onEnd: () => {
        setIsSpeaking(false);
        if (isHandsFreeRef.current) {
          setTimeout(() => {
            if (isHandsFreeRef.current && !voiceService.isSpeaking) {
              handleToggleListening();
            }
          }, 450);
        }
      },
      onError: () => setIsSpeaking(false)
    });
  };

  const addAiResponse = (text, extra = {}) => {
    const aiMsg = {
      id: newConversationId("ai"),
      sender: "ai",
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      ...extra
    };
    setMessages(prev => [...prev, aiMsg]);
    if (voiceOutputEnabled) {
      handlePlayAudio(text);
    }
  };

  const handleSendMessage = async (textToSend) => {
    const query = (textToSend || inputText).trim();
    if (!query || isProcessing) return;

    handleInterruptSpeaking();

    const userMsg = {
      id: newConversationId("usr"),
      sender: "user",
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText("");
    setIsProcessing(true);

    try {
      if (mode === "resume") {
        await processResumeConversation(query);
      } else if (mode === "interview") {
        await processInterviewAnswer(query);
      } else {
        await processGeneralHelpAndCommands(query);
      }
    } catch (_err) {
      addAiResponse(t.networkIssue);
    } finally {
      setIsProcessing(false);
    }
  };

  const processGeneralHelpAndCommands = async (query) => {
    try {
      const historyPayload = messages.slice(-6).map(m => ({ sender: m.sender, text: m.text }));
      const ctx = getContextPayload();
      const res = await api.voiceHireChat({
        message: query,
        role: activeRole,
        mode,
        language: selectedLang,
        history: historyPayload,
        workerId: _currentWorker?.id || "",
        sessionId: sessionIdRef.current,
        context: ctx
      });

      if (res && res.success && res.reply) {
        if (res.action) {
          const { type, payload } = res.action;
          if (type === "FILTER_CATEGORY" && onFilterCategory && payload) {
            onFilterCategory(payload);
          } else if (type === "OPEN_MODAL") {
            if (payload === "post_job" && onOpenPostJob) onOpenPostJob();
            if (payload === "register_worker" && onOpenRegisterWorker) onOpenRegisterWorker();
          } else if (type === "NAVIGATE_ROLE" && onNavigateRole && payload) {
            onNavigateRole(payload);
          } else if (type === "REFRESH_DATA" && onRefreshData && payload) {
            await onRefreshData(payload);
          } else if (type === "SET_MODE" && payload) {
            if (payload === "resume") {
              sessionIdRef.current = newConversationId("res");
              const prefill = prefillFromWorker(_currentWorker);
              const localPre = extractResumeSlots(query).slots || {};
              const initialSlots = { ...prefill, ...localPre, ...(res.extractedSlots || {}) };
              setMode("resume");
              setResumeData(initialSlots);
              setShowResumeCard(false);
              const { nextStep, filledCount } = getNextMissingResumeSlot(initialSlots);
              setResumeStep(filledCount);
              if (!nextStep) {
                setActiveResumeKey("");
                setShowResumeCard(true);
                addAiResponse(t.resumeReadyMsg);
                return;
              }
              setActiveResumeKey(nextStep.key);
              const qText = langId === "hi" ? nextStep.questionHi : langId === "mr" ? nextStep.questionMr : nextStep.questionEn;
              addAiResponse(`${qText}`);
              return;
            } else if (payload === "interview") {
              sessionIdRef.current = newConversationId("int");
              const detectedRole = getRoleKeyFromText(query);
              const qList = INTERVIEW_QUESTIONS_POOL[detectedRole] || INTERVIEW_QUESTIONS_POOL.cleaner;
              const q0 = qList[0];
              const q0Text = langId === "hi" ? q0.questionHi : langId === "mr" ? q0.questionMr : q0.questionEn;
              setMode("interview");
              setInterviewRole(detectedRole);
              setInterviewQuestionIndex(0);
              setAskedInterviewFollowUp(false);
              setInterviewRoundScores([]);
              setIsInterviewRoundComplete(false);
              setInterviewFeedback(null);
              setCurrentInterviewQuestion(q0Text);
            } else {
              setMode(payload);
            }
          }
        }

        addAiResponse(res.reply, {
          cards: res.cards || [],
          suggestions: res.suggestedActions || null
        });
        return;
      }
    } catch (apiErr) {
      console.warn("[VoiceHire] AI endpoint fallback triggered:", apiErr.message);
    }

    const lower = query.toLowerCase();
    const matchedFaq = PLATFORM_FAQS.find(faq => faq.keywords.some(k => lower.includes(k.toLowerCase())));
    if (matchedFaq) {
      addAiResponse(langId === "hi" ? matchedFaq.answerHi : langId === "mr" ? matchedFaq.answerMr : matchedFaq.answerEn);
      return;
    }

    addAiResponse(t.networkIssue);
  };

  const processResumeConversation = async (answer) => {
    const slotKey = activeResumeKey || "name";
    const parsed = extractResumeSlots(answer, slotKey);

    if (parsed.control === "cancel") {
      setMode("help");
      setShowResumeCard(false);
      setActiveResumeKey("name");
      sessionIdRef.current = newConversationId();
      addAiResponse(t.resumeExited);
      return;
    }

    if (parsed.control === "edit_prompt") {
      setActiveResumeKey(parsed.editField);
      const msg = langId === "hi"
        ? `ठीक है! "${parsed.editField}" के लिए नया विवरण क्या लिखूं?`
        : langId === "mr"
          ? `ठीक आहे! "${parsed.editField}" साठी नवीन माहिती काय जतन करू?`
          : `Sure! What new value should I save for your ${parsed.editField}?`;
      addAiResponse(msg);
      return;
    }

    if (parsed.control === "reask") {
      const reaskFallback = langId === "hi"
        ? `कृपया अपना ${slotKey} स्पष्ट लिखें या बोलें (या "skip" कहें)।`
        : langId === "mr"
          ? `कृपया तुमचे ${slotKey} स्पष्ट सांगा किंवा लिहा (किंवा "skip" म्हणा).`
          : (parsed.reaskReason || `Please re-enter your ${slotKey} cleanly (or say "skip").`);
      addAiResponse(langId === "en" && parsed.reaskReason ? parsed.reaskReason : reaskFallback);
      return;
    }

    const updatedData = { ...resumeData };
    const capturedSummary = [];

    if (parsed.control === "skip") {
      updatedData._skipped = { ...(updatedData._skipped || {}), [slotKey]: true };
      capturedSummary.push(langId === "hi" ? `${slotKey} छोड़ा` : langId === "mr" ? `${slotKey} वगळले` : `Skipped ${slotKey}`);
    } else {
      for (const [k, v] of Object.entries(parsed.slots || {})) {
        if (v === undefined || v === null || (Array.isArray(v) && v.length === 0)) continue;
        if (k === "skills" || k === "languages") {
          const prevList = Array.isArray(updatedData[k]) ? updatedData[k] : [];
          updatedData[k] = Array.from(new Set([...prevList, ...v]));
          capturedSummary.push(`${v.join(", ")}`);
        } else {
          updatedData[k] = v;
          if (k !== "category" && k !== "_skipped") {
            capturedSummary.push(`${v}`);
          }
        }
        if (updatedData._skipped?.[k]) {
          const nextSkipped = { ...updatedData._skipped };
          delete nextSkipped[k];
          updatedData._skipped = nextSkipped;
        }
      }
    }

    if (
      parsed.slots?.preferredRole
      && !updatedData.previousJobs
      && !updatedData._skipped?.previousJobs
      && /electrician|plumber|driver|security|cleaner/i.test(parsed.slots.preferredRole)
    ) {
      setResumeData(updatedData);
      setActiveResumeKey("previousJobs");
      const followPrompt = langId === "hi"
        ? `${t.resumePrefixGotIt} (${capturedSummary.join(" • ")})। आपने ${parsed.slots.preferredRole} के रूप में किस प्रकार का काम किया है? (या "skip" कहें)`
        : langId === "mr"
          ? `${t.resumePrefixGotIt} (${capturedSummary.join(" • ")}). तुम्ही ${parsed.slots.preferredRole} म्हणून कोणकोणती कामे केली आहेत? (किंवा "skip" म्हणा)`
          : `${t.resumePrefixGotIt} (${capturedSummary.join(" • ")}). What type of ${parsed.slots.preferredRole.toLowerCase()} work or previous jobs have you performed? (or say "skip")`;
      addAiResponse(followPrompt);
      return;
    }

    setResumeData(updatedData);
    const { nextStep, filledCount } = getNextMissingResumeSlot(updatedData);
    setResumeStep(filledCount);

    if (nextStep) {
      setActiveResumeKey(nextStep.key);
      const qText = langId === "hi" ? nextStep.questionHi : langId === "mr" ? nextStep.questionMr : nextStep.questionEn;
      const prefix = capturedSummary.length > 0 ? `${t.resumePrefixGotIt} (${capturedSummary.join(" • ")}). ` : "";
      addAiResponse(`${prefix}${qText}`);
    } else {
      setActiveResumeKey("");
      setShowResumeCard(true);
      const prefix = capturedSummary.length > 0 ? `${t.resumePrefixSaved} (${capturedSummary.join(" • ")}). ` : "";
      addAiResponse(`${prefix}${t.resumeReadyMsg}`);
    }
  };

  const processInterviewAnswer = async (answer) => {
    const chosenJob = (_jobs || []).find(j => j.id === selectedInterviewJobId) || null;
    let turnResult = null;

    try {
      const res = await api.voiceHireEvaluateInterview({
        role: interviewRole,
        question: currentInterviewQuestion || `Candidate interview evaluation for ${interviewRole}`,
        answer,
        jobId: selectedInterviewJobId,
        workerId: _currentWorker?.id || "",
        questionIndex: interviewQuestionIndex,
        askedFollowUp: askedInterviewFollowUp,
        lang: langId
      });
      if (res && res.success && res.evaluation) {
        turnResult = {
          ...res,
          evaluation: {
            ...res.evaluation,
            isFallbackEvaluation: Boolean(res.isFallbackEvaluation),
            fallbackNotice: res.fallbackNotice || null
          }
        };
        if (Array.isArray(res.interviewHistory)) setInterviewHistory(res.interviewHistory);
      }
    } catch (e) {
      console.warn("[VoiceHire] Interview evaluator fallback triggered:", e.message);
    }

    if (!turnResult) {
      const localRes = evaluateInterviewTurn({
        role: interviewRole,
        questionIndex: interviewQuestionIndex,
        askedFollowUp: askedInterviewFollowUp,
        answer,
        lang: langId,
        jobContext: chosenJob
      });
      const localNotice = langId === "hi"
        ? "साधारण फ़ॉलबैक फीडबैक (AI मूल्यांकन उपलब्ध नहीं — नियम-आधारित सुझाव)।"
        : langId === "mr"
          ? "प्राथमिक फॉलबॅक अभिप्राय (AI मूल्यमापन उपलब्ध नाही — नियमांवर आधारित सूचना)."
          : "Basic Fallback Feedback (AI evaluation unavailable — rule-based offline coaching only).";
      turnResult = {
        ...localRes,
        evaluation: {
          ...localRes.evaluation,
          jobKnowledge: localRes.evaluation.completeness,
          answerRelevance: localRes.evaluation.relevance,
          communicationClarity: localRes.evaluation.structure,
          areasForImprovement: [localRes.evaluation.tips],
          suggestedQuestions: localRes.followUpQuestion ? [localRes.followUpQuestion] : [],
          isFallbackEvaluation: true,
          fallbackNotice: localNotice
        }
      };
    }

    const evaluation = turnResult.evaluation;
    setInterviewFeedback(evaluation);

    if (turnResult.shouldFollowUp && turnResult.followUpQuestion) {
      setAskedInterviewFollowUp(true);
      setIsInterviewRoundComplete(false);
      setCurrentInterviewQuestion(turnResult.followUpQuestion);
      addAiResponse(`${evaluation.overallScore}% — ${evaluation.strengths}\n\n${turnResult.followUpQuestion}`);
      return;
    }

    const nextScores = [...interviewRoundScores, evaluation.overallScore];
    setInterviewRoundScores(nextScores);
    setAskedInterviewFollowUp(false);

    if (turnResult.isRoundComplete || !turnResult.nextQuestionText) {
      const avg = Math.round(nextScores.reduce((a, b) => a + b, 0) / nextScores.length);
      setIsInterviewRoundComplete(true);
      setInterviewQuestionIndex(0);
      addAiResponse(`${t.interviewRoundDone} (${avg}%)`);
      return;
    }

    const nextIdx = turnResult.nextQuestionIndex ?? (interviewQuestionIndex + 1);
    setIsInterviewRoundComplete(false);
    setInterviewQuestionIndex(nextIdx);
    setCurrentInterviewQuestion(turnResult.nextQuestionText);
    addAiResponse(`${evaluation.overallScore}% — ${evaluation.strengths}\n\n"${turnResult.nextQuestionText}"`);
  };

  // Interactive Card Action Handlers
  const handleExecuteCompanyConfirm = async (card) => {
    setActionBusy(true);
    try {
      await api.voiceHireAction({
        actionType: card.actionType,
        confirmed: true,
        ...(card.payload || {})
      });
      if (onRefreshData) {
        const refreshScope = card.actionType === "UPDATE_JOB" ? "jobs" : card.actionType === "UPDATE_APPLICATION_STATUS" ? "applications" : "company";
        await onRefreshData(refreshScope);
      }
      onNotify?.(`${card.title} completed!`);
      return true;
    } catch (err) {
      addAiResponse(`Error: ${err.message}`);
      return false;
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmApplyJob = async (job) => {
    if (!_currentWorker?.id) {
      addAiResponse(langId === "hi" ? "कृपया पहले अपनी कामगार प्रोफ़ाइल चुनें।" : langId === "mr" ? "कृपया आधी तुमचे कामगार प्रोफाईल निवडा." : "Please select your Worker profile in the Talent Portal first.");
      return;
    }
    setActionBusy(true);
    try {
      await api.voiceHireAction({
        actionType: "APPLY_JOB",
        confirmed: true,
        workerId: _currentWorker.id,
        jobId: job.id
      });
      setPendingConfirmJob(null);
      if (onRefreshData) await onRefreshData("applications");
      const msg = langId === "hi"
        ? `"${job.title}" (${job.company}) के लिए आपका आवेदन जमा हो गया है!`
        : langId === "mr"
          ? `"${job.title}" (${job.company}) साठी तुमचा अर्ज सादर झाला आहे!`
          : `Application submitted for "${job.title}" at ${job.company}!`;
      addAiResponse(msg);
    } catch (err) {
      addAiResponse(`Error: ${err.message}`);
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmPublishDrafts = async (drafts) => {
    setActionBusy(true);
    try {
      const res = await api.voiceHireAction({
        actionType: "PUBLISH_JOB_DRAFTS",
        confirmed: true,
        drafts
      });
      if (onRefreshData) await onRefreshData("jobs");
      addAiResponse(
        langId === "hi"
          ? `${res.count || drafts.length} नौकरी लाइव प्रकाशित हो गई।`
          : langId === "mr"
            ? `${res.count || drafts.length} नोकऱ्या लाइव्ह प्रसिद्ध झाल्या.`
            : `Published ${res.count || drafts.length} job requisition(s).`
      );
    } catch (err) {
      addAiResponse(`Error: ${err.message}`);
    } finally {
      setActionBusy(false);
    }
  };

  const handleScheduleInterview = async (applicationId, candidateName) => {
    setActionBusy(true);
    try {
      await api.voiceHireAction({
        actionType: "SCHEDULE_INTERVIEW",
        confirmed: true,
        applicationId,
        interviewSchedule: { status: "interview", notes: "Invited to interview via VoiceHire Assistant" }
      });
      if (onRefreshData) await onRefreshData("jobs");
      addAiResponse(`${candidateName} — interview invitation sent.`);
    } catch (err) {
      addAiResponse(`Error: ${err.message}`);
    } finally {
      setActionBusy(false);
    }
  };

  const handleSubmitTicket = async (ticket) => {
    const res = await api.voiceHireAction({
      actionType: "CREATE_SUPPORT_TICKET",
      confirmed: true,
      workerId: _currentWorker?.id || undefined,
      ticket
    });
    if (res?.data) {
      onNotify?.(`Support ticket #${res.data.id} logged.`);
      return res.data;
    }
    return null;
  };

  const handleUpdateSkillProgress = async (skill, status) => {
    if (!_currentWorker?.id) return;
    try {
      await api.voiceHireAction({
        actionType: "UPDATE_LEARNING_PROGRESS",
        confirmed: true,
        workerId: _currentWorker.id,
        learningProgress: { skill, status }
      });
      onNotify?.(`Updated "${skill}" status.`);
    } catch (err) {
      onNotify?.(err.message);
    }
  };

  const handleStartResumeMode = () => {
    sessionIdRef.current = newConversationId("res");
    setMode("resume");
    const prefill = prefillFromWorker(_currentWorker);
    setResumeData(prefill);
    const { nextStep, filledCount } = getNextMissingResumeSlot(prefill);
    setResumeStep(filledCount);
    if (!nextStep) {
      setActiveResumeKey("");
      setShowResumeCard(true);
      setMessages([{
        id: newConversationId("msg"),
        sender: "ai",
        text: t.resumeReadyMsg,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      }]);
      return;
    }
    setActiveResumeKey(nextStep.key);
    setShowResumeCard(false);
    const qText = langId === "hi" ? nextStep.questionHi : langId === "mr" ? nextStep.questionMr : nextStep.questionEn;
    setMessages([{
      id: newConversationId("msg"),
      sender: "ai",
      text: qText,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    }]);
    if (voiceOutputEnabled) handlePlayAudio(qText);
  };

  const handleStartInterviewMode = () => {
    sessionIdRef.current = newConversationId("int");
    setMode("interview");
    setShowResumeCard(false);
    setInterviewFeedback(null);
    setIsInterviewRoundComplete(false);
    setInterviewQuestionIndex(0);
    setAskedInterviewFollowUp(false);
    setInterviewRoundScores([]);
    const qList = INTERVIEW_QUESTIONS_POOL[interviewRole] || INTERVIEW_QUESTIONS_POOL.cleaner;
    const firstQ = qList[0];
    const qText = langId === "hi" ? firstQ.questionHi : langId === "mr" ? firstQ.questionMr : firstQ.questionEn;
    setCurrentInterviewQuestion(qText);
    const msg = `${t.interviewCoachActive} "${qText}"`;
    setMessages([{
      id: newConversationId("msg"),
      sender: "ai",
      text: msg,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    }]);
    if (voiceOutputEnabled) handlePlayAudio(msg);
  };

  const handleClearChat = () => {
    handleInterruptSpeaking();
    sessionIdRef.current = newConversationId();
    setMode("help");
    setShowResumeCard(false);
    setPendingConfirmJob(null);
    setInspectedJobDetail(null);
    setInterviewFeedback(null);
    setIsInterviewRoundComplete(false);
    setInterviewQuestionIndex(0);
    setAskedInterviewFollowUp(false);
    setInterviewRoundScores([]);
    setResumeStep(0);
    setResumeData({});
    setActiveResumeKey("name");
    setMessages([createWelcomeMessage(langId)]);
  };

  const handleResetToHelp = () => {
    sessionIdRef.current = newConversationId();
    setMode("help");
    setShowResumeCard(false);
    setInterviewFeedback(null);
    setIsInterviewRoundComplete(false);
    setMessages([createWelcomeMessage(langId)]);
  };

  const quickPills = activeCandidateId
    ? (langId === "hi"
      ? ["इस उम्मीदवार का सारांश दें", "नौकरी की पात्रता जांचें", "इंटरव्यू प्रश्न तैयार करें"]
      : langId === "mr"
        ? ["या उमेदवाराचा सारांश सांगा", "नोकरीची पात्रता तपासा", "मुलाखतीचे प्रश्न तयार करा"]
        : ["Summarize this candidate", "Check job eligibility", "Prepare interview questions"])
    : isBusinessView
      ? (t.businessQuickPills || UI_TRANSLATIONS.en.businessQuickPills)
      : (t.workerQuickPills || UI_TRANSLATIONS.en.workerQuickPills);

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={handleOpen}
          className="fixed bottom-5 right-5 z-50 p-3.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white rounded-full shadow-2xl hover:shadow-indigo-500/40 hover:scale-105 active:scale-95 transition-all flex items-center gap-2.5 cursor-pointer ring-4 ring-indigo-500/20"
          title="Open VoiceHire AI Assistant"
        >
          <div className="relative">
            <Bot className="w-6 h-6" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-white"></span>
          </div>
          <span className="text-xs font-bold tracking-wide pr-1 hidden sm:inline-block">VoiceHire AI</span>
        </button>
      )}

      {isOpen && (
        <div
          className={`fixed right-2 sm:right-6 bottom-2 sm:bottom-6 z-50 bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden transition-all duration-200 ${
            isMinimized
              ? "w-80 h-14"
              : "w-[460px] max-w-[calc(100vw-1rem)] h-[650px] max-h-[88vh]"
          }`}
        >
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold relative shrink-0">
                <Bot className="w-4 h-4" />
                {isSpeaking && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-900 animate-ping"></span>
                )}
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>VoiceHire AI</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-indigo-500/40 text-indigo-200 font-semibold flex items-center gap-1 truncate max-w-[155px]">
                    {isBusinessView ? <Briefcase className="w-2.5 h-2.5 shrink-0" /> : <UserCheck className="w-2.5 h-2.5 shrink-0" />}
                    {activeCandidateId
                      ? `${inspectedCandidate?.name}`
                      : isBusinessView
                        ? (companySession?.company?.name || "Business")
                        : (_currentWorker?.name || "Worker")}
                  </span>
                </h3>
                <p className="text-[10px] text-slate-300 truncate">{t.subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <select
                value={selectedLang}
                onChange={(e) => handleLanguageChange(e.target.value)}
                className="bg-slate-800 text-white text-[11px] font-semibold py-1 px-1.5 rounded-lg border border-slate-700 focus:outline-none cursor-pointer"
                title="Select Language"
              >
                {SUPPORTED_LANGUAGES.map(lang => (
                  <option key={lang.code} value={lang.code}>{lang.flag} {lang.name}</option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  const nextVal = !isHandsFree;
                  setIsHandsFree(nextVal);
                  if (nextVal && !isListening && !isSpeaking) handleToggleListening();
                }}
                className={`p-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                  isHandsFree ? "bg-emerald-500 text-white font-bold" : "text-slate-400 hover:text-white hover:bg-slate-800"
                }`}
                title="Hands-Free Live Call Mode"
              >
                <PhoneCall className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={handleToggleVoice}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  voiceOutputEnabled ? "text-emerald-400 hover:bg-slate-800" : "text-slate-400 hover:bg-slate-800"
                }`}
                title={voiceOutputEnabled ? t.voiceOn : t.voiceOff}
              >
                {voiceOutputEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setIsMinimized(!isMinimized)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
                title={t.minimize}
              >
                {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={handleClose}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
                title={t.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              <div className="bg-slate-100 border-b border-slate-200 px-3 py-1.5 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handleResetToHelp}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                        mode === "help" ? "bg-white text-indigo-700 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      💬 {t.tabAssistant || "Assistant"}
                    </button>
                    {!isBusinessView && (
                      <>
                        <button
                          type="button"
                          onClick={handleStartResumeMode}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                            mode === "resume" ? "bg-white text-indigo-700 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          📄 {t.tabResume || "Resume"}
                        </button>
                        <button
                          type="button"
                          onClick={handleStartInterviewMode}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                            mode === "interview" ? "bg-white text-indigo-700 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          🎙️ {t.tabInterview || "Interview"}
                        </button>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {mode !== "help" && (
                      <button type="button" onClick={handleResetToHelp} className="text-[10px] text-slate-500 hover:text-indigo-600 font-semibold flex items-center gap-0.5 cursor-pointer">
                        <RotateCcw className="w-3 h-3" /> {t.backLabel || "Back"}
                      </button>
                    )}
                    <button type="button" onClick={handleClearChat} className="text-[10px] text-slate-500 hover:text-rose-600 font-semibold cursor-pointer">
                      {t.clearLabel || "Clear"}
                    </button>
                  </div>
                </div>

                {mode === "help" && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                    {quickPills.map((pill) => (
                      <button
                        key={pill}
                        type="button"
                        onClick={() => handleSendMessage(pill)}
                        className="px-2 py-0.5 bg-white border border-slate-300 hover:border-indigo-400 hover:text-indigo-700 rounded-full text-[10px] font-semibold text-slate-700 whitespace-nowrap cursor-pointer"
                      >
                        {pill}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {isSpeaking && (
                <div className="px-3.5 py-1.5 bg-emerald-50 border-b border-emerald-200 text-emerald-800 text-[11px] font-semibold flex items-center justify-between">
                  <span>{t.speaking}</span>
                  <button type="button" onClick={handleInterruptSpeaking} className="px-2 py-0.5 bg-white border border-emerald-300 text-emerald-700 rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer">
                    <Square className="w-2.5 h-2.5 fill-current" /> {t.interrupt}
                  </button>
                </div>
              )}

              {/* Messages */}
              <div className="flex-1 p-3.5 overflow-y-auto space-y-3 bg-slate-50/50">
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}>
                    <div className="flex items-start gap-2 max-w-[92%]">
                      {msg.sender === "ai" && (
                        <div className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                          AI
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div
                          className={`p-3 rounded-2xl text-xs leading-relaxed shadow-2xs ${
                            msg.sender === "user"
                              ? "bg-indigo-600 text-white rounded-br-xs font-medium"
                              : "bg-white text-slate-800 border border-slate-200 rounded-bl-xs"
                          }`}
                        >
                          <p className="whitespace-pre-line">{msg.text}</p>
                          {msg.sender === "ai" && voiceOutputEnabled && (
                            <div className="mt-1.5 pt-1 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                              <span>{msg.timestamp}</span>
                              <button type="button" onClick={() => handlePlayAudio(msg.text)} className="text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 cursor-pointer">
                                <Volume2 className="w-3 h-3" /> {t.listenLabel || "Listen"}
                              </button>
                            </div>
                          )}
                        </div>

                        {Array.isArray(msg.cards) && msg.cards.map((card, cIdx) => {
                          if (card.type === "job_recommendations") {
                            return (
                              <JobRecommendationCards
                                key={cIdx}
                                jobs={card.jobs}
                                radiusNote={card.radiusNote}
                                langId={langId}
                                onViewJobDetails={(j) => setInspectedJobDetail(j)}
                                onRequestApply={(j) => setPendingConfirmJob(j)}
                                pendingApplyId={actionBusy ? pendingConfirmJob?.id : null}
                              />
                            );
                          }
                          if (card.type === "confirm_apply") {
                            return (
                              <ConfirmApplyCard
                                key={cIdx}
                                job={card.job}
                                langId={langId}
                                isSubmitting={actionBusy}
                                onConfirm={handleConfirmApplyJob}
                                onCancel={() => addAiResponse(t.cancel || "Cancelled.")}
                              />
                            );
                          }
                          if (card.type === "company_action_confirm") {
                            return (
                              <CompanyActionConfirmCard
                                key={cIdx}
                                card={card}
                                langId={langId}
                                isSubmitting={actionBusy}
                                onConfirm={handleExecuteCompanyConfirm}
                                onCancel={() => addAiResponse(t.cancel || "Cancelled.")}
                              />
                            );
                          }
                          if (card.type === "candidate_detail") return <CandidateDetailCard key={cIdx} card={card} />;
                          if (card.type === "candidate_comparison") return <CandidateComparisonCard key={cIdx} card={card} />;
                          if (card.type === "candidate_questions") return <CandidateQuestionsCard key={cIdx} card={card} />;
                          if (card.type === "published_jobs") return <PublishedJobsCard key={cIdx} jobs={card.jobs} />;
                          if (card.type === "application_status") return <ApplicationStatusCard key={cIdx} summary={card.summary} />;
                          if (card.type === "skill_gap") return <SkillGapCard key={cIdx} skillGap={card.skillGap} onUpdateProgress={handleUpdateSkillProgress} />;
                          if (card.type === "career_guidance") return <CareerGuidanceCard key={cIdx} guidance={card.guidance} />;
                          if (card.type === "attendance_payment") return <AttendancePaymentCard key={cIdx} summary={card.summary} />;
                          if (card.type === "support_ticket_draft") return <SupportTicketDraftCard key={cIdx} draft={card.draft} existingTickets={card.existingTickets} onSubmitTicket={handleSubmitTicket} />;
                          if (card.type === "support_tickets") return <SupportTicketsListCard key={cIdx} tickets={card.tickets} />;
                          if (card.type === "company_job_drafts") return <CompanyJobDraftCard key={cIdx} drafts={card.drafts} readyToPublish={card.readyToPublish} onConfirmPublish={handleConfirmPublishDrafts} isPublishing={actionBusy} />;
                          if (card.type === "candidate_results") return <CandidateResultsCard key={cIdx} candidates={card.candidates} unfilledJobs={card.unfilledJobs} onScheduleInterview={handleScheduleInterview} />;
                          return null;
                        })}
                      </div>
                    </div>

                    {msg.suggestions && (
                      <div className="mt-2 flex flex-wrap gap-1.5 pl-8 max-w-[92%]">
                        {msg.suggestions.map((sug, sIdx) => (
                          <button
                            key={sIdx}
                            type="button"
                            onClick={() => handleSendMessage(sug)}
                            className="text-[11px] text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2.5 py-1 rounded-full font-medium cursor-pointer text-left"
                          >
                            {sug}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {inspectedJobDetail && (
                  <div className="bg-white border border-indigo-300 rounded-xl p-3 space-y-1.5 text-xs shadow-sm">
                    <div className="flex justify-between items-center font-bold text-slate-900">
                      <span>{inspectedJobDetail.title}</span>
                      <button type="button" onClick={() => setInspectedJobDetail(null)} className="text-slate-400 hover:text-slate-700"><X className="w-3.5 h-3.5" /></button>
                    </div>
                    <p className="text-[11px] text-slate-600">{inspectedJobDetail.company} • {inspectedJobDetail.location} • {inspectedJobDetail.shift}</p>
                    <p className="text-[11px] text-slate-700">{inspectedJobDetail.stipend} • Exp: {inspectedJobDetail.experienceRequired}</p>
                  </div>
                )}

                {pendingConfirmJob && (
                  <ConfirmApplyCard
                    job={pendingConfirmJob}
                    langId={langId}
                    isSubmitting={actionBusy}
                    onConfirm={handleConfirmApplyJob}
                    onCancel={() => setPendingConfirmJob(null)}
                  />
                )}

                {showResumeCard && (
                  <div className="pl-4">
                    <VoiceHireResumeBuilder
                      resumeData={resumeData}
                      lang={langId}
                      onSaveToProfile={async (saved) => {
                        try {
                          const targetWorkerId = _currentWorker?.id || "new-worker";
                          const updatedWorker = await api.voiceHireSaveResume({
                            workerId: targetWorkerId,
                            resumeData: saved
                          });
                          if (onResumeSaved && updatedWorker) onResumeSaved(updatedWorker);
                          onNotify?.(`Resume saved (${saved.name})`);
                        } catch (err) {
                          onNotify?.(`Error: ${err.message}`);
                        }
                      }}
                      onClose={() => setShowResumeCard(false)}
                    />
                  </div>
                )}

                {mode === "interview" && (
                  <div className="pl-4">
                    <VoiceHireInterviewPractice
                      selectedRole={interviewRole}
                      questionIndex={interviewQuestionIndex}
                      jobs={_jobs}
                      selectedJobId={selectedInterviewJobId}
                      onJobSelect={(jId) => setSelectedInterviewJobId(jId)}
                      onRoleSelect={(newRole) => {
                        setInterviewRole(newRole);
                        setInterviewQuestionIndex(0);
                        setAskedInterviewFollowUp(false);
                        setInterviewRoundScores([]);
                        setIsInterviewRoundComplete(false);
                      }}
                      lang={langId}
                      feedbackData={interviewFeedback}
                      isRoundComplete={isInterviewRoundComplete}
                      interviewHistory={interviewHistory}
                      onQuestionChange={(q, nextIdx = 0) => {
                        setInterviewFeedback(null);
                        setIsInterviewRoundComplete(false);
                        setInterviewQuestionIndex(nextIdx);
                        setAskedInterviewFollowUp(false);
                        const qPrompt = langId === "hi" ? q.questionHi : langId === "mr" ? q.questionMr : q.questionEn;
                        setCurrentInterviewQuestion(qPrompt);
                        addAiResponse(`"${qPrompt}"`);
                      }}
                    />
                  </div>
                )}

                {isProcessing && (
                  <div className="flex items-center gap-2 text-slate-500 text-xs pl-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                    <span className="italic">{t.processing}</span>
                  </div>
                )}

                {isListening && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between text-xs text-rose-800">
                    <span className="font-bold">{t.listening}</span>
                    <button type="button" onClick={handleToggleListening} className="px-2.5 py-1 bg-white border border-rose-300 text-rose-700 rounded text-xs font-bold cursor-pointer">
                      {t.doneSpeaking || "Done Speaking"}
                    </button>
                  </div>
                )}

                {speechError && (
                  <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-xl text-amber-900 text-xs flex items-start justify-between gap-2">
                    <div className="flex items-start gap-1.5">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-[11px]">{speechError}</p>
                        <p className="text-[10px] text-amber-700">{t.micFallbackHint}</p>
                      </div>
                    </div>
                    <button type="button" onClick={() => setSpeechError(null)} className="text-amber-500 cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              <div className="p-3 bg-white border-t border-slate-200">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className="flex items-center gap-2"
                >
                  <button
                    type="button"
                    onClick={handleToggleListening}
                    className={`p-2.5 rounded-xl cursor-pointer shrink-0 ${
                      isListening ? "bg-rose-600 text-white" : "bg-slate-100 hover:bg-indigo-50 text-slate-700"
                    }`}
                  >
                    {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>

                  <input
                    ref={inputRef}
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder={t.typePlaceholder}
                    className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                  />

                  <button
                    type="submit"
                    disabled={!inputText.trim() || isProcessing}
                    className={`p-2.5 rounded-xl text-white shrink-0 ${
                      inputText.trim() && !isProcessing ? "bg-indigo-600 hover:bg-indigo-700 cursor-pointer" : "bg-slate-300 cursor-not-allowed"
                    }`}
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
                <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1.5 px-1">
                  <span>{activeWorkflow} • {activePortal}</span>
                  <span>EN • HI • MR</span>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
