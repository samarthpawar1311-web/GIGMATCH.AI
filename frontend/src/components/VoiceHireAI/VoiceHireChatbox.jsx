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
  AlertCircle
} from "lucide-react";
import { voiceService } from "./VoiceHireVoiceService.js";
import { 
  SUPPORTED_LANGUAGES, 
  UI_TRANSLATIONS, 
  RESUME_FLOW_STEPS,
  PLATFORM_FAQS,
  getRoleKeyFromText,
  getCategoryProfileType
} from "./voiceHirePrompts.js";
import VoiceHireResumeBuilder from "./VoiceHireResumeBuilder.jsx";
import VoiceHireInterviewPractice from "./VoiceHireInterviewPractice.jsx";
import { api } from "../../services/api.js";

export default function VoiceHireChatbox({
  activeRole = "worker",
  currentWorker: _currentWorker,
  jobs: _jobs = [],
  candidates: _candidates = [],
  onNavigateRole,
  onOpenPostJob,
  onOpenRegisterWorker,
  onFilterCategory,
  onNotify,
  isOpen: externalIsOpen,
  onClose: externalOnClose,
  onOpen: externalOnOpen
}) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = externalIsOpen !== undefined ? externalIsOpen : internalIsOpen;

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
  const [isMinimized, setIsMinimized] = useState(false);
  const [selectedLang, setSelectedLang] = useState("en-IN");
  const [langId, setLangId] = useState("en"); // 'en' | 'hi' | 'mr'
  const [mode, setMode] = useState("help"); // 'help' | 'resume' | 'interview'
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);
  const [isHandsFree, setIsHandsFree] = useState(false);
  const isHandsFreeRef = useRef(false);

  useEffect(() => {
    isHandsFreeRef.current = isHandsFree;
  }, [isHandsFree]);

  // Conversation state
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechError, setSpeechError] = useState(null);

  // Resume Builder state
  const [resumeStep, setResumeStep] = useState(0);
  const [resumeData, setResumeData] = useState({});
  const [showResumeCard, setShowResumeCard] = useState(false);

  // Interview Practice state
  const [interviewRole, setInterviewRole] = useState("cleaner");
  const [interviewFeedback, setInterviewFeedback] = useState(null);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const t = UI_TRANSLATIONS[langId] || UI_TRANSLATIONS.en;

  // Initialize Welcome Message on Mount or Language Change
  useEffect(() => {
    const langObj = SUPPORTED_LANGUAGES.find(l => l.code === selectedLang) || SUPPORTED_LANGUAGES[0];
    const initialGreeting = {
      id: `msg-${Date.now()}`,
      sender: "ai",
      text: langObj.greeting,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      suggestions: [
        langId === "hi" ? "मेरी बायोडाटा बनाने में मदद करें" : langId === "mr" ? "माझा बायोडाटा तयार करण्यास मदत करा" : "Help me create my resume",
        langId === "hi" ? "इंटरव्यू अभ्यास शुरू करें" : langId === "mr" ? "मुलाखतीचा सराव सुरू करा" : "Start interview practice",
        langId === "hi" ? "स्वच्छता और संचालन सहयोगी के अवसर दिखाएं" : langId === "mr" ? "स्वच्छता आणि संचालन संबंधित कामे दाखवा" : "Explore facility & operations roles",
        langId === "hi" ? "हाजिरी और मजदूरी कैसे देखें?" : langId === "mr" ? "हजेरी आणि रोजंदारी कशी तपासावी?" : "How do I check attendance & daily wage?"
      ]
    };

    setMessages([initialGreeting]);
  }, [selectedLang, langId]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (isOpen && !isMinimized) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isListening, isProcessing, isOpen, isMinimized]);

  // Language Change Handler
  const handleLanguageChange = (code) => {
    setSelectedLang(code);
    const found = SUPPORTED_LANGUAGES.find(l => l.code === code);
    setLangId(found?.id || "en");
    voiceService.stopSpeaking();
    voiceService.stopListening();
    setIsListening(false);
  };

  // Toggle Voice Output (TTS)
  const handleToggleVoice = () => {
    const nextVal = !voiceOutputEnabled;
    setVoiceOutputEnabled(nextVal);
    voiceService.setMuted(!nextVal);
    if (!nextVal) {
      voiceService.stopSpeaking();
      setIsSpeaking(false);
    }
  };

  // Interrupt Speech Synthesis
  const handleInterruptSpeaking = () => {
    voiceService.stopSpeaking();
    setIsSpeaking(false);
  };

  // Toggle Microphone Input (STT)
  const handleToggleListening = () => {
    if (isListening) {
      voiceService.stopListening();
      setIsListening(false);
      return;
    }

    setSpeechError(null);
    setIsListening(true);

    const started = voiceService.startListening({
      lang: selectedLang,
      onInterim: (interimText) => {
        setInputText(interimText);
      },
      onFinal: (finalText) => {
        setIsListening(false);
        setInputText(finalText);
        if (finalText.trim()) {
          handleSendMessage(finalText.trim());
        }
      },
      onError: (err) => {
        setIsListening(false);
        setSpeechError(err.message || t.micError);
      },
      onEnd: (finalTranscript) => {
        setIsListening(false);
        if (finalTranscript && finalTranscript !== inputText) {
          handleSendMessage(finalTranscript);
        }
      }
    });

    if (!started) {
      setIsListening(false);
    }
  };

  // Playback message aloud
  const handlePlayAudio = (text) => {
    if (!voiceOutputEnabled) return;
    setIsSpeaking(true);
    voiceService.speakText(text, {
      lang: selectedLang,
      onStart: () => setIsSpeaking(true),
      onEnd: () => {
        setIsSpeaking(false);
        // Hands-Free continuous conversation loop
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

  // Send User Message & Process Intent
  const handleSendMessage = async (textToSend) => {
    const query = (textToSend || inputText).trim();
    if (!query) return;

    // Interrupt any ongoing speech
    handleInterruptSpeaking();

    const userMsg = {
      id: `msg-${Date.now()}`,
      sender: "user",
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText("");
    setIsProcessing(true);

    try {
      // 1. Process Message according to Active Mode
      if (mode === "resume") {
        await processResumeConversation(query);
      } else if (mode === "interview") {
        await processInterviewAnswer(query);
      } else {
        await processGeneralHelpAndCommands(query);
      }
    } catch (_err) {
      const fallbackAiMsg = {
        id: `msg-${Date.now()}-ai`,
        sender: "ai",
        text: "I experienced a slight network issue. Please ask again or select one of the quick options below.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, fallbackAiMsg]);
    } finally {
      setIsProcessing(false);
    }
  };

  // Mode 1: General Help & Voice Commands Processor
  const processGeneralHelpAndCommands = async (query) => {
    // 1. Try real backend AI service with live database RAG and multi-turn history
    try {
      const historyPayload = messages.slice(-6).map(m => ({
        sender: m.sender,
        text: m.text
      }));

      const res = await api.voiceHireChat({
        message: query,
        role: activeRole,
        mode,
        language: selectedLang,
        history: historyPayload
      });

      if (res && res.success && res.reply) {
        // Execute voice-to-action commands dynamically
        if (res.action) {
          const { type, payload } = res.action;
          if (type === "FILTER_CATEGORY" && onFilterCategory && payload) {
            onFilterCategory(payload);
          } else if (type === "OPEN_MODAL") {
            if (payload === "post_job" && onOpenPostJob) onOpenPostJob();
            if (payload === "register_worker" && onOpenRegisterWorker) onOpenRegisterWorker();
          } else if (type === "NAVIGATE_ROLE" && onNavigateRole && payload) {
            onNavigateRole(payload);
          } else if (type === "SET_MODE" && payload) {
            setMode(payload);
            if (payload === "resume") {
              setResumeStep(0);
              setResumeData({});
            }
          }
        }

        addAiResponse(res.reply);
        return;
      }
    } catch (apiErr) {
      console.warn("[VoiceHire] AI endpoint fallback triggered:", apiErr.message);
    }

    // 2. Local Fallback Pattern Matcher if API is unreachable
    const lower = query.toLowerCase();

    // Check Voice Commands
    if (lower.includes("create resume") || lower.includes("build resume") || lower.includes("बायोडाटा") || lower.includes("रेज़्युमे")) {
      setMode("resume");
      setResumeStep(0);
      setResumeData({});
      const prompt = langId === "hi" 
        ? "नमस्ते! मैं आपके बायोडाटा बनाने में मदद करूँगा। सबसे पहले आपका पूरा नाम क्या है?"
        : langId === "mr" 
        ? "नमस्कार! मी तुमचा बायोडाटा तयार करण्यास मदत करतो. तुमचे पूर्ण नाव काय आहे?"
        : "Hello! I can help you create your resume step-by-step. What is your full name?";
      
      addAiResponse(prompt);
      return;
    }

    if (lower.includes("interview") || lower.includes("practice") || lower.includes("इंटरव्यू") || lower.includes("मुलाखत")) {
      setMode("interview");
      const roleKey = getRoleKeyFromText(query);
      setInterviewRole(roleKey);
      const prompt = langId === "hi"
        ? `इंटरव्यू अभ्यास मोड में आपका स्वागत है! आइए ${roleKey} पद के लिए अभ्यास शुरू करते हैं। अपना उत्तर बोलकर या लिखकर दें।`
        : langId === "mr"
        ? `मुलाखत सराव मोडमध्ये स्वागत आहे! चला ${roleKey} पदासाठी सराव सुरू करूया.`
        : `Welcome to Interview Practice Mode! Let's practice questions for ${roleKey}. Feel free to speak your answer with the microphone.`;
      
      addAiResponse(prompt);
      return;
    }

    // Navigation Voice Commands
    if (lower.includes("cleaner") || lower.includes("cleaning") || lower.includes("helper") || lower.includes("sanitation") || lower.includes("operations support") || lower.includes("facility")) {
      if (onFilterCategory) onFilterCategory("general");
      addAiResponse(
        langId === "hi" 
          ? "मैंने आपके लिए स्वच्छता और संचालन सहयोगी (General Workforce) के उपलब्ध अवसर फ़िल्टर कर दिए हैं।"
          : "I have filtered the active Facility Sanitation & Operations Support job opportunities for you."
      );
      return;
    }

    if (lower.includes("electrician") || lower.includes("wiring")) {
      if (onFilterCategory) onFilterCategory("construction");
      addAiResponse("Filtered Construction & Electrician job requisitions for you.");
      return;
    }

    if (lower.includes("post a job") || lower.includes("new gig") || lower.includes("hire workers")) {
      if (onOpenPostJob) onOpenPostJob();
      addAiResponse("Opened the Job Requisition modal for you. You can define your quota and wage rate.");
      return;
    }

    if (lower.includes("register") || lower.includes("new worker") || lower.includes("new talent") || lower.includes("associate")) {
      if (onOpenRegisterWorker) onOpenRegisterWorker();
      addAiResponse("Opened the Talent Onboarding window. Or, say 'Help me create my resume' to do it conversationally!");
      return;
    }

    // Check Platform FAQs Knowledge Base
    const matchedFaq = PLATFORM_FAQS.find(faq => 
      faq.keywords.some(k => lower.includes(k.toLowerCase()))
    );

    if (matchedFaq) {
      const ans = langId === "hi" ? matchedFaq.answerHi : langId === "mr" ? matchedFaq.answerMr : matchedFaq.answerEn;
      addAiResponse(ans);
      return;
    }

    // Dynamic contextual help
    let roleHelp = `As a ${activeRole.toUpperCase()} user on the platform, you have full access to our multi-category workforce tools. You can ask me to search jobs, create resumes, or practice interviews.`;
    if (activeRole === "worker") {
      roleHelp = "You are in the **Talent Portal**. You can view AI-matched jobs, submit daily attendance, take skill certification micro-courses, or build your resume through voice!";
    } else if (activeRole === "business") {
      roleHelp = "You are in the **Business Portal**. You can post single or bulk jobs, move candidate cards across the 6-stage Kanban board, and generate digital workforce agreements with payment milestone schedules.";
    }

    addAiResponse(roleHelp);
  };

  // Mode 2: Conversational Resume Builder Processor
  const processResumeConversation = async (answer) => {
    // Determine profile flow
    const profileType = getCategoryProfileType(resumeData.category || "general", resumeData.preferredRole || "");
    const steps = RESUME_FLOW_STEPS[profileType] || RESUME_FLOW_STEPS.general;
    const currentStepConfig = steps[resumeStep];

    if (!currentStepConfig) {
      // Completed all questions -> generate resume preview
      setShowResumeCard(true);
      const completionText = langId === "hi"
        ? `शानदार! आपका बायोडाटा तैयार हो गया है। आप नीचे पूर्वावलोकन देख सकते हैं, संपादन कर सकते हैं और PDF डाउनलोड कर सकते हैं।`
        : langId === "mr"
        ? `उत्कृष्ट! तुमचा बायोडाटा तयार झाला आहे. तुम्ही खालील प्रिव्ह्यूमध्ये माहिती तपासू शकता आणि PDF डाउनलोड करू शकता.`
        : `Awesome! I have compiled your structured resume. You can review the details below, edit any section, download the PDF, or save it to your profile.`;
      
      addAiResponse(completionText);
      return;
    }

    // Save field to current resumeData
    const updatedData = { ...resumeData, [currentStepConfig.key]: answer };
    setResumeData(updatedData);

    const nextStep = resumeStep + 1;
    setResumeStep(nextStep);

    if (nextStep < steps.length) {
      const nextQ = steps[nextStep];
      const qText = langId === "hi" ? nextQ.questionHi : langId === "mr" ? nextQ.questionMr : nextQ.questionEn;
      addAiResponse(qText);
    } else {
      setShowResumeCard(true);
      const completionText = langId === "hi"
        ? `शानदार! आपके सभी उत्तर प्राप्त हो गए हैं। मैंने आपका बायोडाटा बना दिया है। आप नीचे पूर्वावलोकन देख सकते हैं और PDF डाउनलोड कर सकते हैं।`
        : `Great job! I've collected all the required details and generated your official resume below. You can make adjustments, download the PDF, or save it to your profile.`;
      
      addAiResponse(completionText);
    }
  };

  // Mode 3: Interview Practice Mode Answer Evaluator
  const processInterviewAnswer = async (answer) => {
    // 1. Try AI-powered interview evaluation
    try {
      const res = await api.voiceHireEvaluateInterview({
        role: interviewRole,
        question: `Candidate interview evaluation for ${interviewRole}`,
        answer
      });
      if (res && res.success && res.evaluation) {
        setInterviewFeedback(res.evaluation);
        const reply = langId === "hi"
          ? `शानदार प्रयास! आपके उत्तर का मूल्यांकन तैयार है (स्कोर: ${res.evaluation.overallScore}%)। स्पष्टता और सटीकता के लिए बधाई। सुधार के सुझाव नीचे दिए गए हैं।`
          : `Well articulated! I've assessed your response (Overall Score: ${res.evaluation.overallScore}%). Your clarity and task explanation are strong. See the detailed breakdown below!`;
        addAiResponse(reply);
        return;
      }
    } catch (e) {
      console.warn("[VoiceHire] Interview evaluator fallback triggered:", e.message);
    }

    // 2. Local heuristic formula fallback
    const wordCount = answer.split(" ").length;
    const hasTechnicalKeywords = /clean|safe|wire|panel|circuit|cctv|guard|delivery|route|react|api|patient|triage|inspection/i.test(answer);
    
    const relevance = Math.min(95, Math.max(65, 70 + (hasTechnicalKeywords ? 20 : 5) + Math.min(10, wordCount)));
    const completeness = Math.min(98, Math.max(60, 60 + Math.min(30, wordCount * 2)));
    const structure = Math.min(94, Math.max(65, 75 + (answer.includes(",") || answer.includes(".") ? 12 : 0)));
    const overallScore = Math.round((relevance + completeness + structure) / 3);

    const feedback = {
      overallScore,
      relevance,
      completeness,
      structure,
      strengths: `Clear explanation of ${interviewRole} practical responsibilities with concise delivery. Good technical keyword alignment.`,
      tips: `Try mentioning a specific past project or safety rule (e.g. PPE inspection or error verification) to reach the Very Strong Match tier.`
    };

    setInterviewFeedback(feedback);

    const reply = langId === "hi"
      ? `बहुत अच्छा प्रयास! आपके उत्तर का मूल्यांकन तैयार है (स्कोर: ${overallScore}%)। स्पष्टता और सटीकता के लिए बधाई। सुधार के सुझाव नीचे दिए गए हैं।`
      : `Well articulated! I've assessed your response (Overall Score: ${overallScore}%). Your clarity and task explanation are strong. See the detailed breakdown below!`;
    
    addAiResponse(reply);
  };

  const addAiResponse = (text) => {
    const aiMsg = {
      id: `msg-${Date.now()}-ai`,
      sender: "ai",
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages(prev => [...prev, aiMsg]);

    // Speak response if voice is on
    if (voiceOutputEnabled) {
      handlePlayAudio(text);
    }
  };

  const handleResetToHelp = () => {
    setMode("help");
    setShowResumeCard(false);
    setInterviewFeedback(null);
    setResumeStep(0);
    addAiResponse("Switched to General Help & Voice Navigation. How can I assist you today?");
  };

  return (
    <>
      {/* Floating Launcher Button (Bottom-Right) */}
      {!isOpen && (
        <button
          type="button"
          onClick={handleOpen}
          className="fixed bottom-6 right-6 z-50 p-3.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white rounded-full shadow-2xl hover:shadow-indigo-500/40 hover:scale-105 active:scale-95 transition-all flex items-center gap-2.5 cursor-pointer ring-4 ring-indigo-500/20 group"
          title="Open VoiceHire AI Assistant"
        >
          <div className="relative">
            <Bot className="w-6 h-6 animate-pulse" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-white"></span>
          </div>
          <span className="text-xs font-bold tracking-wide pr-1 hidden sm:inline-block">
            VoiceHire AI
          </span>
        </button>
      )}

      {/* Floating Chatbox Window */}
      {isOpen && (
        <div 
          className={`fixed right-4 sm:right-6 bottom-4 sm:bottom-6 z-50 bg-white rounded-2xl shadow-2xl border border-slate-200/90 flex flex-col overflow-hidden transition-all duration-200 ease-out ${
            isMinimized 
              ? "w-80 h-14" 
              : "w-[420px] max-w-[calc(100vw-2rem)] h-[620px] max-h-[85vh]"
          }`}
        >
          
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between shrink-0 shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold relative">
                <Bot className="w-4 h-4" />
                {isSpeaking && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-900 animate-ping"></span>
                )}
              </div>
              <div>
                <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>VoiceHire AI</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-indigo-500/40 text-indigo-200 font-semibold">
                    Voice-First
                  </span>
                </h3>
                <p className="text-[10px] text-slate-300">
                  {t.subtitle}
                </p>
              </div>
            </div>

            {/* Controls: Language, Mute, Minimize, Close */}
            <div className="flex items-center gap-1.5">
              {/* Language Selector */}
              <div className="relative">
                <select
                  value={selectedLang}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  className="bg-slate-800 text-white text-[11px] font-semibold py-1 px-1.5 rounded-lg border border-slate-700 focus:outline-none cursor-pointer"
                  title="Select Language"
                >
                  {SUPPORTED_LANGUAGES.map(lang => (
                    <option key={lang.code} value={lang.code}>
                      {lang.flag} {lang.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Hands-free Live Call Toggle */}
              <button
                type="button"
                onClick={() => {
                  const nextVal = !isHandsFree;
                  setIsHandsFree(nextVal);
                  if (nextVal && !isListening && !isSpeaking) {
                    handleToggleListening();
                  }
                }}
                className={`p-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                  isHandsFree
                    ? "bg-emerald-500 text-white font-bold ring-2 ring-emerald-300 animate-pulse"
                    : "text-slate-400 hover:text-white hover:bg-slate-800"
                }`}
                title={isHandsFree ? "Live Call Mode Active (Continuous Hands-Free)" : "Enable Hands-Free Live Call Mode"}
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span className="text-[10px] hidden sm:inline">{isHandsFree ? "Call ON" : "Call"}</span>
              </button>

              {/* TTS Audio Toggle */}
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

              {/* Minimize */}
              <button
                type="button"
                onClick={() => setIsMinimized(!isMinimized)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                title={isMinimized ? "Maximize" : "Minimize"}
              >
                {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
              </button>

              {/* Close */}
              <button
                type="button"
                onClick={handleClose}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                title={t.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* Mode Switcher Tabs */}
              <div className="flex items-center justify-between px-3 py-1.5 bg-slate-100 border-b border-slate-200 text-xs">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => { setMode("help"); setShowResumeCard(false); }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                      mode === "help" ? "bg-white text-indigo-700 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    💬 Help
                  </button>

                  <button
                    type="button"
                    onClick={() => { setMode("resume"); setResumeStep(0); setResumeData({}); }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                      mode === "resume" ? "bg-white text-indigo-700 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    📄 Resume Builder
                  </button>

                  <button
                    type="button"
                    onClick={() => { setMode("interview"); }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                      mode === "interview" ? "bg-white text-indigo-700 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    🎙️ Interview
                  </button>
                </div>

                {mode !== "help" && (
                  <button
                    type="button"
                    onClick={handleResetToHelp}
                    className="text-[10px] text-slate-500 hover:text-indigo-600 font-semibold flex items-center gap-0.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset
                  </button>
                )}
              </div>

              {/* Speaking / Audio Interrupt Bar */}
              {isSpeaking && (
                <div className="px-3.5 py-1.5 bg-emerald-50 border-b border-emerald-200 text-emerald-800 text-[11px] font-semibold flex items-center justify-between animate-in slide-in-from-top-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-2 w-2 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    <span>{t.speaking}</span>
                  </div>

                  <button
                    type="button"
                    onClick={handleInterruptSpeaking}
                    className="px-2 py-0.5 bg-white border border-emerald-300 text-emerald-700 hover:bg-emerald-100 rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Square className="w-2.5 h-2.5 fill-current" />
                    <span>{t.interrupt}</span>
                  </button>
                </div>
              )}

              {/* Chat Messages Log */}
              <div className="flex-1 p-3.5 overflow-y-auto space-y-3 bg-slate-50/50">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}
                  >
                    <div className="flex items-start gap-2 max-w-[88%]">
                      {msg.sender === "ai" && (
                        <div className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                          AI
                        </div>
                      )}

                      <div
                        className={`p-3 rounded-2xl text-xs leading-relaxed shadow-2xs ${
                          msg.sender === "user"
                            ? "bg-indigo-600 text-white rounded-br-xs font-medium"
                            : "bg-white text-slate-800 border border-slate-200/90 rounded-bl-xs"
                        }`}
                      >
                        <p className="whitespace-pre-line">{msg.text}</p>

                        {/* Audio Replay Icon for AI messages */}
                        {msg.sender === "ai" && voiceOutputEnabled && (
                          <div className="mt-1.5 pt-1.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                            <span>{msg.timestamp}</span>
                            <button
                              type="button"
                              onClick={() => handlePlayAudio(msg.text)}
                              className="text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Volume2 className="w-3 h-3" /> Listen
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Quick Suggestion Chips attached to Welcome message */}
                    {msg.suggestions && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5 pl-8 max-w-[92%]">
                        {msg.suggestions.map((sug, sIdx) => (
                          <button
                            key={sIdx}
                            type="button"
                            onClick={() => handleSendMessage(sug)}
                            className="text-[11px] text-indigo-700 bg-indigo-50/90 hover:bg-indigo-100 border border-indigo-200/80 px-2.5 py-1 rounded-full font-medium transition-colors cursor-pointer text-left"
                          >
                            {sug}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {/* Inline Mode Widgets inside Chat Flow */}
                {showResumeCard && (
                  <div className="pl-4">
                    <VoiceHireResumeBuilder
                      resumeData={resumeData}
                      lang={langId}
                      onSaveToProfile={(saved) => {
                        onNotify(`Resume saved to ${saved.name}'s profile!`);
                      }}
                      onClose={() => setShowResumeCard(false)}
                    />
                  </div>
                )}

                {mode === "interview" && (
                  <div className="pl-4">
                    <VoiceHireInterviewPractice
                      selectedRole={interviewRole}
                      lang={langId}
                      feedbackData={interviewFeedback}
                      onQuestionChange={(q) => {
                        setInterviewFeedback(null);
                        const qPrompt = langId === "hi" ? q.questionHi : langId === "mr" ? q.questionMr : q.questionEn;
                        addAiResponse(`Next Question: "${qPrompt}"`);
                      }}
                    />
                  </div>
                )}

                {/* AI Thinking/Processing Indicator */}
                {isProcessing && (
                  <div className="flex items-center gap-2 text-slate-500 text-xs pl-2">
                    <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-[10px] shrink-0">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    </div>
                    <span className="italic">{t.processing}</span>
                  </div>
                )}

                {/* Listening Audio Waveform Indicator */}
                {isListening && (
                  <div className="p-3 bg-gradient-to-r from-rose-50 via-indigo-50 to-rose-50 border border-rose-200 rounded-xl flex items-center justify-between text-xs text-rose-800 shadow-xs">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1 h-5">
                        <span className="w-1 bg-rose-500 rounded-full animate-bounce [animation-delay:-0.3s] h-5"></span>
                        <span className="w-1 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.15s] h-3"></span>
                        <span className="w-1 bg-rose-500 rounded-full animate-bounce [animation-delay:0s] h-6"></span>
                        <span className="w-1 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.2s] h-4"></span>
                        <span className="w-1 bg-rose-500 rounded-full animate-bounce [animation-delay:-0.4s] h-2"></span>
                      </div>
                      <div>
                        <strong className="flex items-center gap-1.5">
                          <span>{t.listening}</span>
                          {isHandsFree && (
                            <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded-full font-bold">
                              Live Call
                            </span>
                          )}
                        </strong>
                        <p className="text-[10px] text-rose-600 font-medium">{t.listeningHint}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleToggleListening}
                      className="px-2.5 py-1 bg-white border border-rose-300 text-rose-700 hover:bg-rose-100 rounded text-xs font-bold cursor-pointer shadow-2xs"
                    >
                      Done Speaking
                    </button>
                  </div>
                )}

                {speechError && (
                  <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-xl text-amber-900 text-xs flex items-start justify-between gap-2 shadow-xs">
                    <div className="flex items-start gap-1.5">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-[11px]">{speechError}</p>
                        <p className="text-[10px] text-amber-700 mt-0.5">Microphone permission blocked or unavailable? You can type directly below anytime.</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSpeechError(null)}
                      className="text-amber-500 hover:text-amber-800 p-0.5 cursor-pointer"
                      title="Dismiss notice"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input Bar */}
              <div className="p-3 bg-white border-t border-slate-200">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className="flex items-center gap-2"
                >
                  {/* Microphone Button */}
                  <button
                    type="button"
                    onClick={handleToggleListening}
                    className={`p-2.5 rounded-xl transition-all cursor-pointer shrink-0 ${
                      isListening
                        ? "bg-rose-600 text-white ring-4 ring-rose-400/30 scale-105"
                        : "bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600"
                    }`}
                    title={isListening ? "Stop listening" : "Click to speak"}
                  >
                    {isListening ? <MicOff className="w-4 h-4 animate-bounce" /> : <Mic className="w-4 h-4" />}
                  </button>

                  {/* Text Input */}
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder={t.typePlaceholder}
                    className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                  />

                  {/* Send Button */}
                  <button
                    type="submit"
                    disabled={!inputText.trim()}
                    className={`p-2.5 rounded-xl text-white transition-all shrink-0 cursor-pointer ${
                      inputText.trim() 
                        ? "bg-indigo-600 hover:bg-indigo-700 shadow-xs" 
                        : "bg-slate-300 cursor-not-allowed"
                    }`}
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>

                <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2 px-1">
                  <span>VoiceHire AI • WebSpeech STT/TTS</span>
                  <span>Supports: EN • HI • MR</span>
                </div>
              </div>
            </>
          )}

        </div>
      )}
    </>
  );
}
