// VoiceHire AI Multilingual Configurations, Prompts & Knowledge Base
// Supports: English, Hindi (हिन्दी), Marathi (मराठी) across 10 Workforce Domains

export const SUPPORTED_LANGUAGES = [
  { code: "en-IN", id: "en", name: "English", flag: "🇮🇳", greeting: "Hi! I'm VoiceHire AI. You can talk to me or type your questions. I'm here to help you." },
  { code: "hi-IN", id: "hi", name: "हिन्दी", flag: "🇮🇳", greeting: "नमस्ते! मैं VoiceHire AI हूँ। आप मुझसे बोलकर या लिखकर बात कर सकते हैं। मैं आपकी सहायता के लिए तैयार हूँ।" },
  { code: "mr-IN", id: "mr", name: "मराठी", flag: "🇮🇳", greeting: "नमस्कार! मी VoiceHire AI आहे. तुम्ही माझ्याशी बोलून किंवा टाईप करून संवाद साधू शकता. मी तुमच्या मदतीसाठी सदैव तयार आहे." },
];

export const UI_TRANSLATIONS = {
  en: {
    title: "VoiceHire AI",
    subtitle: "Voice Career & Hiring Assistant",
    listening: "Listening... Speak now",
    listeningHint: "Tap mic to finish speaking",
    processing: "VoiceHire AI is thinking...",
    speaking: "Speaking...",
    interrupt: "Stop Audio",
    typePlaceholder: "Type your query, or click the mic to speak...",
    micError: "Microphone access is unavailable or denied. You can continue typing.",
    modeHelp: "General Help & Voice Navigation",
    modeResume: "Conversational Resume Builder",
    modeInterview: "Interview Practice Mode",
    clearChat: "Clear Chat",
    minimize: "Minimize",
    close: "Close",
    voiceOn: "Voice Output: ON",
    voiceOff: "Voice Output: OFF (Muted)",
    quickActionsTitle: "Quick Voice & Text Prompts:",
    resumePreviewTitle: "Your Generated Resume Preview",
    downloadPdf: "Download PDF Resume",
    saveProfile: "Save to My Profile",
    editResume: "Edit Resume",
    interviewScoreTitle: "AI Interview Feedback",
    nextQuestion: "Next Question",
    finishPractice: "Finish Interview",
    relevance: "Relevance & Clarity",
    structure: "Logical Structure",
    completeness: "Completeness",
    tips: "Practical Advice",
    tabAssistant: "Assistant",
    tabResume: "Resume",
    tabInterview: "Interview",
    backLabel: "Back",
    clearLabel: "Clear",
    listenLabel: "Listen",
    doneSpeaking: "Done Speaking",
    micFallbackHint: "Microphone unavailable? You can type directly below anytime.",
    viewDetails: "View Details",
    applyNow: "Apply Now",
    confirmApply: "Confirm Apply",
    cancel: "Cancel",
    resumeReadyMsg: "Your resume draft is ready below for review! Check every section, edit anything, download PDF, or click Confirm & Save.",
    resumePrefixGotIt: "Got it",
    resumePrefixSaved: "Saved",
    resumeExited: "Exited Resume Builder. How else can I assist you?",
    interviewRoundDone: "Interview Round Complete! Review your structured feedback below.",
    interviewCoachActive: "Interview Coach active!",
    networkIssue: "I experienced a network issue. Please try again or pick a quick action below.",
    workerQuickPills: ["Find jobs suitable for me", "What skills should I learn?", "Check my application status", "Report a workplace problem"],
    businessQuickPills: ["Show my current domains", "Show my active jobs", "I need more workers", "Find applicants"]
  },
  hi: {
    title: "VoiceHire AI",
    subtitle: "आवाज-आधारित रोजगार व भर्ती सहायक",
    listening: "सुन रहा हूँ... अब बोलिए",
    listeningHint: "बोलना पूरा करने के लिए माइक दबाएं",
    processing: "VoiceHire AI सोच रहा है...",
    speaking: "बोल रहा हूँ...",
    interrupt: "आवाज़ रोकें",
    typePlaceholder: "अपना सवाल लिखें, या माइक दबाकर बोलें...",
    micError: "माइक्रोफ़ोन अनुमति नहीं मिली। आप लिखकर जारी रख सकते हैं।",
    modeHelp: "सामान्य सहायता व नेविगेशन",
    modeResume: "बोलकर बायोडाटा (Resume) बनाएं",
    modeInterview: "इंटरव्यू अभ्यास (Mock Interview)",
    clearChat: "चैट साफ़ करें",
    minimize: "छोटा करें",
    close: "बंद करें",
    voiceOn: "आवाज़ आउटपुट: चालू",
    voiceOff: "आवाज़ आउटपुट: बंद (म्यूट)",
    quickActionsTitle: "त्वरित सुझाव:",
    resumePreviewTitle: "तैयार बायोडाटा पूर्वावलोकन",
    downloadPdf: "बायोडाटा PDF डाउनलोड करें",
    saveProfile: "मेरी प्रोफ़ाइल में सहेजें",
    editResume: "बायोडाटा बदलें",
    interviewScoreTitle: "AI इंटरव्यू मूल्यांकन व सुझाव",
    nextQuestion: "अगला प्रश्न",
    finishPractice: "इंटरव्यू समाप्त करें",
    relevance: "सटीकता व स्पष्टता",
    structure: "तार्किक प्रस्तुति",
    completeness: "पूर्णता",
    tips: "सुधार के लिए सलाह",
    tabAssistant: "सहायक",
    tabResume: "बायोडाटा",
    tabInterview: "इंटरव्यू",
    backLabel: "वापस",
    clearLabel: "साफ़ करें",
    listenLabel: "सुनें",
    doneSpeaking: "बोलना पूरा",
    micFallbackHint: "माइक उपलब्ध न हो तो आप नीचे टाइप कर सकते हैं।",
    viewDetails: "विवरण देखें",
    applyNow: "आवेदन करें",
    confirmApply: "आवेदन की पुष्टि करें",
    cancel: "रद्द करें",
    resumeReadyMsg: "आपका बायोडाटा नीचे तैयार है! कृपया सभी विवरण जांचें, बदलाव करें, PDF डाउनलोड करें या 'प्रोफ़ाइल में सहेजें' दबाएं।",
    resumePrefixGotIt: "नोट किया",
    resumePrefixSaved: "सहेजा गया",
    resumeExited: "बायोडाटा बिल्डर से बाहर आ गए। बताएं मैं आपकी क्या मदद करूँ?",
    interviewRoundDone: "इंटरव्यू अभ्यास दौर पूरा हुआ! नीचे अपना संरचित मूल्यांकन और सुधार सुझाव देखें।",
    interviewCoachActive: "इंटरव्यू कोच सक्रिय है!",
    networkIssue: "नेटवर्क समस्या आई है। कृपया दोबारा प्रयास करें या नीचे दिया विकल्प चुनें।",
    workerQuickPills: ["मेरे लिए सही नौकरियां खोजें", "मुझे कौन से कौशल सीखने चाहिए?", "मेरे आवेदन की स्थिति जांचें", "कार्यस्थल समस्या दर्ज करें"],
    businessQuickPills: ["मेरे वर्तमान डोमेन दिखाएं", "मेरी सक्रिय नौकरियां दिखाएं", "मुझे और कामगार चाहिए", "उम्मीदवार खोजें"]
  },
  mr: {
    title: "VoiceHire AI",
    subtitle: "व्हॉइस करिअर व भरती सहाय्यक",
    listening: "ऐकत आहे... आता बोला",
    listeningHint: "बोलणे पूर्ण झाल्यावर माइक दाबा",
    processing: "VoiceHire AI विचार करत आहे...",
    speaking: "बोलत आहे...",
    interrupt: "आवाज थांबवा",
    typePlaceholder: "तुमचा प्रश्न टाईप करा, किंवा माइक दाबून बोला...",
    micError: "मायक्रोफोन परवानगी नाकारली गेली. तुम्ही टाईप करून संवाद साधू शकता.",
    modeHelp: "मार्गदर्शन व नेव्हिगेशन",
    modeResume: "बोलून बायोडाटा (Resume) तयार करा",
    modeInterview: "मुलाखत सराव (Interview Practice)",
    clearChat: "चॅट साफ करा",
    minimize: "लहान करा",
    close: "बंद करा",
    voiceOn: "आवाज आउटपुट: चालू",
    voiceOff: "आवाज आउटपुट: बंद (म्यूट)",
    quickActionsTitle: "त्वरित सूचना:",
    resumePreviewTitle: "तयार केलेला बायोडाटा",
    downloadPdf: "PDF बायोडाटा डाउनलोड करा",
    saveProfile: "माझ्या प्रोफाईलमध्ये जतन करा",
    editResume: "बायोडाटा संपादित करा",
    interviewScoreTitle: "AI मुलाखत अभिप्राय व सूचना",
    nextQuestion: "पुढील प्रश्न",
    finishPractice: "मुलाखत पूर्ण करा",
    relevance: "सुसंगतता व स्पष्टता",
    structure: "मांडणी",
    completeness: "पूर्णत्व",
    tips: "सुधारणेसाठी मार्गदर्शन",
    tabAssistant: "सहाय्यक",
    tabResume: "बायोडाटा",
    tabInterview: "मुलाखत",
    backLabel: "मागे",
    clearLabel: "साफ करा",
    listenLabel: "ऐका",
    doneSpeaking: "बोलणे पूर्ण",
    micFallbackHint: "माइक उपलब्ध नसल्यास तुम्ही खाली टाईप करू शकता.",
    viewDetails: "तपशील पहा",
    applyNow: "अर्ज करा",
    confirmApply: "अर्जाची खात्री करा",
    cancel: "रद्द करा",
    resumeReadyMsg: "तुमचा बायोडाटा खाली तयार आहे! कृपया सर्व माहिती तपासा, बदल करा, PDF डाउनलोड करा किंवा 'प्रोफाईलमध्ये जतन करा' क्लिक करा.",
    resumePrefixGotIt: "नोंदवले",
    resumePrefixSaved: "जतन केले",
    resumeExited: "बायोडाटा बिल्डर बंद केला आहे. मी तुम्हाला आणखी कशी मदत करू?",
    interviewRoundDone: "मुलाखत सराव फेरी पूर्ण झाली! खाली सविस्तर अभिप्राय पहा.",
    interviewCoachActive: "मुलाखत कोच सुरू आहे!",
    networkIssue: "नेटवर्क अडचण आली आहे. कृपया पुन्हा प्रयत्न करा किंवा खालील पर्याय निवडा.",
    workerQuickPills: ["माझ्यासाठी योग्य नोकऱ्या शोधा", "मी कोणती कौशल्ये शिकावीत?", "माझ्या अर्जाची स्थिती तपासा", "कामाच्या ठिकाणची तक्रार नोंदवा"],
    businessQuickPills: ["माझे सध्याचे डोमेन दाखवा", "माझ्या सक्रिय नोकऱ्या दाखवा", "मला आणखी कामगार हवे आहेत", "उमेदवार शोधा"]
  }
};

// Conversational Resume Interview Flows tailored per profile type
export const RESUME_FLOW_STEPS = {
  general: [
    { key: "name", questionEn: "Let's create your resume step-by-step! What is your full name?", questionHi: "आइए आपका बायोडाटा आसानी से तैयार करें! आपका पूरा नाम क्या है?", questionMr: "चला तुमचा बायोडाटा तयार करूया! तुमचे पूर्ण नाव काय आहे?" },
    { key: "phone", questionEn: "Great! What is your phone number or WhatsApp contact?", questionHi: "बहुत बढ़िया! आपका फ़ोन नंबर या व्हाट्सएप नंबर क्या है?", questionMr: "छान! तुमचा मोबाईल नंबर किंवा व्हॉट्सअ‍ॅप नंबर काय आहे?" },
    { key: "preferredRole", questionEn: "What type of work are you looking for? (For example: Sanitation Associate, Operations Support Staff, Logistics Handler, or Office Associate)", questionHi: "आप किस प्रकार के कार्य के लिए जुड़ना चाहते हैं? (जैसे: स्वच्छता सहयोगी, संचालन सहायक, सामग्री प्रबंधक, या कार्यालय सहयोगी)", questionMr: "तुम्हाला कोणत्या कामामध्ये रस आहे? (उदा. स्वच्छता सहयोगी, कार्य संचालन सहायक, लॉजिस्टिक्स हँडलर, किंवा कार्यालय सहयोगी)" },
    { key: "experienceYears", questionEn: "How many years or months of past work experience do you have?", questionHi: "आपके पास कितने साल या महीने का काम करने का अनुभव है?", questionMr: "तुमच्याकडे किती वर्षांचा किंवा महिन्यांचा कामाचा अनुभव आहे?" },
    { key: "skills", questionEn: "What practical daily work skills can you do well? (For example: Deep cleaning, heavy loading, basic maintenance, sanitization)", questionHi: "आप कौन-कौन से व्यावहारिक काम अच्छी तरह कर सकते हैं? (जैसे: गहरी सफाई, सामान लोड करना, बुनियादी मरम्मत)", questionMr: "तुम्ही कोणकोणती कामे चांगल्या प्रकारे करू शकता? (उदा. साफसफाई, सामान उचलणे, मूलभूत देखभाल)" },
    { key: "previousJobs", optional: true, questionEn: "What previous jobs or specific tasks have you worked on? (Optional — say 'skip' if none)", questionHi: "आपने पहले किस तरह का काम किया है? (वैकल्पिक — 'छोड़ें' कह सकते हैं)", questionMr: "तुम्ही यापूर्वी कोणते काम केले आहे? (ऐच्छिक — 'पुढे जा' म्हणू शकता)" },
    { key: "education", optional: true, questionEn: "What is your highest education level? (e.g. 10th, 12th, ITI — optional, say 'skip')", questionHi: "आपकी शिक्षा क्या है? (जैसे: 10वीं, 12वीं, ITI — वैकल्पिक)", questionMr: "तुमचे शिक्षण किती झाले आहे? (उदा. १०वी, १२वी — ऐच्छिक)" },
    { key: "certification", optional: true, questionEn: "Have you completed any safety training or trade certificate? (Optional — say 'skip')", questionHi: "क्या आपके पास कोई सुरक्षा प्रशिक्षण या प्रमाणपत्र है? (वैकल्पिक)", questionMr: "तुम्ही कोणतेही सुरक्षा प्रशिक्षण किंवा प्रमाणपत्र घेतले आहे का? (ऐच्छिक)" },
    { key: "languages", optional: true, questionEn: "Which languages can you speak or understand? (e.g. English, Hindi, Marathi — optional)", questionHi: "आप कौन-कौन सी भाषाएं बोल और समझ सकते हैं? (जैसे: हिंदी, मराठी, अंग्रेजी)", questionMr: "तुम्ही कोणत्या भाषा बोलू किंवा समजू शकता? (उदा. मराठी, हिंदी, इंग्रजी)" },
    { key: "achievements", optional: true, questionEn: "Any achievements or safety awards you'd like to add? (Optional — say 'skip')", questionHi: "कोई कार्य उपलब्धि या पुरस्कार जोड़ना चाहते हैं? (वैकल्पिक)", questionMr: "कोणतेही विशेष यश किंवा पुरस्कार सांगायचे आहेत का? (ऐच्छिक)" },
    { key: "location", questionEn: "Which city or area do you prefer to work in? (For example: Bengaluru, Pune, Mumbai)", questionHi: "आप किस शहर या इलाके में काम करना चाहते हैं? (जैसे: बेंगलुरु, पुणे, मुंबई)", questionMr: "तुम्हाला कोणत्या शहरात किंवा भागात काम करायला आवडेल? (उदा. बंगळुरू, पुणे, मुंबई)" },
    { key: "availability", questionEn: "What shifts are you available for? (Morning shift, Night shift, or Immediate full-day?)", questionHi: "आप किस शिफ्ट में काम करने के लिए उपलब्ध हैं? (सुबह की शिफ्ट, रात की शिफ्ट, या तुरंत पूरे दिन?)", questionMr: "तुम्ही कोणत्या शिफ्टमध्ये काम करण्यास तयार आहात? (सकाळची शिफ्ट, नाईट शिफ्ट, किंवा पूर्ण वेळ?)" }
  ],
  skilled: [
    { key: "name", questionEn: "Welcome to the Skilled Trade Resume Builder. What is your full name?", questionHi: "कुशल ट्रेड बायोडाटा में आपका स्वागत है। आपका पूरा नाम क्या है?", questionMr: "कुशल कारागीर बायोडाटा सेवेत आपले स्वागत आहे. आपले पूर्ण नाव काय आहे?" },
    { key: "phone", questionEn: "What is your contact phone number?", questionHi: "आपका संपर्क फ़ोन नंबर क्या है?", questionMr: "तुमचा संपर्क फोन नंबर काय आहे?" },
    { key: "preferredRole", questionEn: "What trade or role are you applying for? (e.g. Electrician, Plumber, Welder, Security Guard, Nurse, Delivery Executive)", questionHi: "आप किस ट्रेड या पद के लिए आवेदन कर रहे हैं? (जैसे: इलेक्ट्रीशियन, प्लंबर, वेल्डर, सुरक्षा गार्ड, नर्स, डिलीवरी)", questionMr: "तुम्ही कोणत्या पदासाठी अर्ज करत आहात? (उदा. इलेक्ट्रिशियन, प्लंबर, वेल्डर, सुरक्षा रक्षक, नर्स, डिलिव्हरी)" },
    { key: "experienceYears", questionEn: "How many years of field experience do you possess in this trade?", questionHi: "इस ट्रेड में आपके पास कितने वर्षों का व्यावहारिक अनुभव है?", questionMr: "या क्षेत्रात तुमच्याकडे किती वर्षांचा प्रत्यक्ष कामाचा अनुभव आहे?" },
    { key: "skills", questionEn: "What technical tools and specialized skills do you have? (e.g. 3-Phase wiring, pipe fitting, CCTV access control, patient care)", questionHi: "आप कौन से तकनीकी उपकरण और विशेष कार्य जानते हैं? (जैसे: 3-फेज वायरिंग, पाइप फिटिंग, सीसीटीवी, मरीज देखभाल)", questionMr: "तुम्हाला कोणती तांत्रिक साधने आणि कौशल्ये अवगत आहेत? (उदा. 3-फेज वायरिंग, पाईप फिटिंग, सीसीटीव्ही, रुग्ण सेवा)" },
    { key: "certification", questionEn: "Do you have any ITI certificate, trade license, or government training verification?", questionHi: "क्या आपके पास कोई ITI प्रमाणपत्र, ट्रेड लाइसेंस, या सरकारी प्रशिक्षण प्रमाणपत्र है?", questionMr: "तुमच्याकडे कोणतेही आयटीआय प्रमाणपत्र, ट्रेड लायसन्स किंवा शासकीय प्रशिक्षण प्रमाणपत्र आहे का?" },
    { key: "previousJobs", optional: true, questionEn: "Which companies or types of work have you handled previously? (Optional — say 'skip')", questionHi: "आपने पहले किस कंपनी या काम पर काम किया है? (वैकल्पिक)", questionMr: "तुम्ही यापूर्वी कोणत्या ठिकाणी किंवा कामावर काम केले आहे? (ऐच्छिक)" },
    { key: "education", optional: true, questionEn: "What is your school or technical education? (Optional — say 'skip')", questionHi: "आपकी शिक्षा क्या है? (वैकल्पिक)", questionMr: "तुमचे शिक्षण किती झाले आहे? (ऐच्छिक)" },
    { key: "languages", optional: true, questionEn: "Which languages can you speak? (e.g. English, Hindi, Marathi — optional)", questionHi: "आप कौन सी भाषाएं बोलते हैं? (वैकल्पिक)", questionMr: "तुम्ही कोणत्या भाषा बोलता? (ऐच्छिक)" },
    { key: "achievements", optional: true, questionEn: "Any standout achievements or safety record? (Optional — say 'skip')", questionHi: "कोई विशेष उपलब्धि जोड़ना चाहते हैं? (वैकल्पिक)", questionMr: "कोणतेही विशेष यश सांगायचे आहे का? (ऐच्छिक)" },
    { key: "location", questionEn: "What is your current city and preferred work location?", questionHi: "आपका वर्तमान शहर और पसंदीदा कार्य स्थल कौन सा है?", questionMr: "तुमचे सध्याचे शहर आणि कामाचे पसंतीचे ठिकाण कोणते?" }
  ],
  professional: [
    { key: "name", questionEn: "Welcome to the Professional Resume Builder. What is your full name?", questionHi: "पेशेवर बायोडाटा बिल्डर में स्वागत है। आपका पूरा नाम क्या है?", questionMr: "व्यावसायिक बायोडाटा बिल्डरमध्ये आपले स्वागत आहे. आपले पूर्ण नाव काय?" },
    { key: "phone", questionEn: "What is your primary phone number and email address?", questionHi: "आपका प्राथमिक फ़ोन नंबर और ईमेल आईडी क्या है?", questionMr: "तुमचा फोन नंबर आणि ईमेल आयडी काय आहे?" },
    { key: "preferredRole", questionEn: "What professional role or title are you seeking? (e.g. Full-Stack Developer, Data Analyst, UI/UX Designer, Accountant)", questionHi: "आप किस पद के लिए लक्ष्य बना रहे हैं? (जैसे: फुल-स्टैक डेवलपर, डेटा एनालिस्ट, यूआई/यूएक्स डिज़ाइनर, अकाउंटेंट)", questionMr: "तुम्ही कोणत्या पदासाठी अर्ज करत आहात? (उदा. फुल-स्टॅक डेव्हलपर, डेटा ॲनालिस्ट, यूआय/यूएक्स डिझायनर, अकाउंटंट)" },
    { key: "experienceYears", questionEn: "How many years of professional experience do you have?", questionHi: "आपके पास कितने वर्षों का पेशेवर अनुभव है?", questionMr: "तुमच्याकडे किती वर्षांचा व्यावसायिक अनुभव आहे?" },
    { key: "skills", questionEn: "What are your core technical competencies and software tools? (e.g. React, Node.js, PostgreSQL, Figma, Tally Prime)", questionHi: "आपकी मुख्य तकनीकी क्षमताएं और टूल्स कौन से हैं? (जैसे: React, Node.js, PostgreSQL, Figma, Tally)", questionMr: "तुमची प्रमुख तांत्रिक कौशल्ये आणि टूल्स कोणती आहेत? (उदा. React, Node.js, PostgreSQL, Figma, Tally)" },
    { key: "education", questionEn: "What is your highest degree and institution/university name?", questionHi: "आपकी उच्चतम डिग्री और कॉलेज/विश्वविद्यालय का नाम क्या है?", questionMr: "तुमची सर्वोच्च पदवी आणि महाविद्यालय/विद्यापीठाचे नाव काय आहे?" },
    { key: "portfolioUrl", questionEn: "Do you have a portfolio, GitHub, or LinkedIn profile link to showcase?", questionHi: "क्या आपके पास कोई पोर्टफोलियो, गिटहब (GitHub) या लिंक्डइन लिंक है?", questionMr: "तुमच्याकडे काही पोर्टफोलिओ, गिटहब किंवा लिंक्डइन लिंक आहे का?" },
    { key: "previousJobs", optional: true, questionEn: "Briefly share your previous job titles or companies (optional — say 'skip').", questionHi: "अपनी पिछली नौकरी या कंपनी के बारे में बताएं (वैकल्पिक)।", questionMr: "तुमच्या मागील नोकरीबद्दल सांगा (ऐच्छिक)." },
    { key: "languages", optional: true, questionEn: "Which languages do you speak or write? (optional)", questionHi: "आप कौन सी भाषाएं जानते हैं? (वैकल्पिक)", questionMr: "तुम्ही कोणत्या भाषा जाणता? (ऐच्छिक)" },
    { key: "achievements", optional: true, questionEn: "Any key achievements or delivered projects? (optional — say 'skip')", questionHi: "कोई मुख्य उपलब्धि या प्रोजेक्ट? (वैकल्पिक)", questionMr: "कोणतेही विशेष प्रकल्प किंवा यश? (ऐच्छिक)" },
    { key: "location", questionEn: "What is your preferred location? (Specify City or Remote)", questionHi: "आप किस स्थान पर काम करना चाहते हैं? (शहर या रिमोट)", questionMr: "कामासाठी तुमचे पसंतीचे ठिकाण कोणते? (शहर किंवा रिमोट)" }
  ]
};

// Interview Practice Questions Pool by Role
export const INTERVIEW_QUESTIONS_POOL = {
  cleaner: [
    { id: 1, questionEn: "Can you tell me about yourself and your previous commercial cleaning experience?", questionHi: "कृपया अपने बारे में और अपने पिछले सफाई कार्य के अनुभव के बारे में बताएं।", questionMr: "कृपया स्वतःबद्दल आणि आधीच्या साफसफाईच्या कामाच्या अनुभवाबद्दल सांगा." },
    { id: 2, questionEn: "How do you ensure safety when handling chemical sanitizers and heavy floor scrubbers?", questionHi: "रासायनिक सफाई पदार्थों और भारी मशीनों का उपयोग करते समय आप सुरक्षा कैसे सुनिश्चित करते हैं?", questionMr: "स्वच्छतेची रसायने आणि साफसफाईची यंत्रे वापरताना तुम्ही सुरक्षेची काय काळजी घेता?" },
    { id: 3, questionEn: "If you are assigned a high-traffic lobby during peak office hours, how would you manage the task?", questionHi: "यदि व्यस्त समय में आपको मुख्य लॉबी साफ करने का काम मिले, तो आप इसे कैसे संभालेंगे?", questionMr: "कार्यालयाच्या गर्दीच्या वेळी मुख्य लॉबी स्वच्छ करण्याचे काम आल्यास तुम्ही ते कसे कराल?" }
  ],
  electrician: [
    { id: 1, questionEn: "Please introduce yourself and explain what kinds of electrical installations you have worked on.", questionHi: "कृपया अपना परिचय दें और बताएं कि आपने किस प्रकार के इलेक्ट्रिकल इंस्टॉलेशन पर काम किया है।", questionMr: "कृपया आपली ओळख करून द्या आणि आपण कोणत्या प्रकारच्या इलेक्ट्रिकल कामांवर काम केले आहे ते सांगा." },
    { id: 2, questionEn: "What standard safety procedures and PPE do you follow before working on a live 3-phase panel?", questionHi: "3-फेज लाइव पैनल पर काम करने से पहले आप कौन से सुरक्षा नियम और पीपीई (PPE) अपनाते हैं?", questionMr: "3-फेज पॅनेलवर काम सुरू करण्यापूर्वी तुम्ही कोणती सुरक्षा मानके आणि PPE वापरता?" },
    { id: 3, questionEn: "How do you diagnose and fix a recurring circuit breaker trip or insulation leakage?", questionHi: "बार-बार ट्रिप होने वाले सर्किट ब्रेकर या अर्थ लीकेज की समस्या को आप कैसे ढूंढकर ठीक करते हैं?", questionMr: "वारंवार ट्रिप होणाऱ्या सर्किट ब्रेकरचा किंवा लीकेजचा दोष तुम्ही कसा शोधून दुरुस्त करता?" }
  ],
  security_guard: [
    { id: 1, questionEn: "Tell me about your background in premises security and access control.", questionHi: "परिसर सुरक्षा और आगंतुक नियंत्रण (Access Control) में अपने अनुभव के बारे में बताएं।", questionMr: "परिसर सुरक्षा आणि ॲक्सेस कंट्रोलमधील तुमच्या अनुभवाबद्दल सांगा." },
    { id: 2, questionEn: "How do you handle an unauthorized or aggressive visitor trying to enter the building without a badge?", questionHi: "यदि कोई अनधिकृत या आक्रामक व्यक्ति बिना पहचान पत्र के इमारत में घुसने की कोशिश करे, तो आप क्या करेंगे?", questionMr: "जर एखादी अनोळखी व्यक्ती पास नसताना जबरदस्तीने आत जाण्याचा प्रयत्न करत असेल तर तुम्ही काय कराल?" },
    { id: 3, questionEn: "What steps do you take when an emergency fire alarm triggers during your night shift?", questionHi: "यदि आपकी नाइट शिफ्ट के दौरान अचानक फायर अलार्म बज जाए, तो आप क्या तत्काल कदम उठाएंगे?", questionMr: "नाईट शिफ्टमध्ये आग लागल्याचा अलार्म वाजल्यास तुम्ही तात्काळ काय पावले उचलाल?" }
  ],
  delivery_executive: [
    { id: 1, questionEn: "Walk me through how you plan your daily delivery route to complete maximum parcels on time.", questionHi: "बताएं कि आप समय पर अधिकतम पार्सल पहुंचाने के लिए अपने दैनिक डिलीवरी रूट की योजना कैसे बनाते हैं?", questionMr: "वेळेत जास्तीत जास्त पार्सल पोहोचवण्यासाठी तुम्ही तुमच्या दैनंदिन डिलिव्हरी मार्गाचे नियोजन कसे करता?" },
    { id: 2, questionEn: "How do you handle a situation where a customer is unavailable to receive an OTP-verified delivery?", questionHi: "यदि कोई ग्राहक ओटीपी (OTP) सत्यापित डिलीवरी लेने के लिए उपलब्ध न हो, तो आप क्या करते हैं?", questionMr: "जर एखादा ग्राहक OTP डिलिव्हरी घेण्यासाठी उपलब्ध नसेल तर तुम्ही काय करता?" }
  ],
  developer: [
    { id: 1, questionEn: "Please introduce yourself and describe a challenging web application or backend API you built recently.", questionHi: "कृपया अपना परिचय दें और हाल ही में बनाए गए किसी जटिल वेब एप्लिकेशन या API के बारे में बताएं।", questionMr: "कृपया स्वतःची ओळख करून द्या आणि नुकत्याच विकसित केलेल्या एखाद्या वेब ॲप्लिकेशन किंवा API बद्दल सांगा." },
    { id: 2, questionEn: "How do you handle state management, API error handling, and performance optimization in React?", questionHi: "आप React में स्टेट मैनेजमेंट, API एरर हैंडलिंग और परफॉर्मेंस ऑप्टिमाइजेशन को कैसे संभालते हैं?", questionMr: "React मध्ये तुम्ही स्टेट मॅनेजमेंट, API एरर हँडलिंग आणि परफॉर्मन्स सुधारणा कशी हाताळता?" },
    { id: 3, questionEn: "How do you resolve a production database query bottleneck or concurrency issue in PostgreSQL/Node?", questionHi: "आप Node.js और PostgreSQL में डेटाबेस परफॉर्मेंस बॉटलनेक या कॉनकरेंसी समस्या का समाधान कैसे करते हैं?", questionMr: "PostgreSQL किंवा Node.js मध्ये डेटाबेसची कार्यक्षमता वाढवण्यासाठी आणि समस्या सोडवण्यासाठी तुम्ही काय करता?" }
  ],
  nurse: [
    { id: 1, questionEn: "Please tell me about your clinical experience in patient triage and routine dispensary care.", questionHi: "कृपया मरीज जांच (Triage) और डिस्पेंसरी देखभाल में अपने नैदानिक अनुभव के बारे में बताएं।", questionMr: "कृपया रुग्णांची प्राथमिक तपासणी आणि क्लिनिकल उपचारांमधील तुमच्या अनुभवाबद्दल सांगा." },
    { id: 2, questionEn: "What immediate protocol do you follow if an industrial worker arrives with an acute injury or severe burn?", questionHi: "यदि कोई कर्मचारी गंभीर चोट या जलने की स्थिति में आए, तो आपका तत्काल प्राथमिक उपचार प्रोटोकॉल क्या होगा?", questionMr: "औद्योगिक कामाच्या ठिकाणी एखादा कामगार गंभीर जखमी झाल्यास तुमचा तात्काळ प्रथमोपचार प्रोटोकॉल काय असेल?" }
  ]
};

// General Platform Help Knowledge Base
export const PLATFORM_FAQS = [
  {
    keywords: ["how to register", "sign up", "join platform", "create account", "पंजीकरण", "नोंदणी"],
    answerEn: "To register on the platform, click on the **Talent Portal** in the navigation bar and select **Register Talent Profile** or simply say *'Help me create my resume'* right here! Companies can click **Post New Gig** in the Business Portal.",
    answerHi: "प्रतिभा / सहयोगी के रूप में जुड़ने के लिए ऊपर **Talent Portal** पर जाएं और **Register Talent Profile** पर क्लिक करें, या यहीं कहें *'बायोडाटा बनाएं'*. कंपनियां **Business Portal** से जॉब पोस्ट कर सकती हैं।",
    answerMr: "सहयोगी म्हणून नोंदणी करण्यासाठी **Talent Portal** वर जाऊन **Register Talent Profile** वर क्लिक करा, किंवा इथेच *'बायोडाटा तयार करा'* म्हणा. कंपन्या **Business Portal** मधून काम पोस्ट करू शकतात."
  },
  {
    keywords: ["find job", "search gig", "sanitation jobs", "operations jobs", "electrician jobs", "cleaner jobs", "नौकरी ढूंढें", "काम शोधा"],
    answerEn: "You can find gigs by navigating to the **Talent Portal**, where AI automatically ranks jobs based on your skills, location, and availability. You can also say *'Find facility jobs'* or *'Show electrician jobs'* to browse instantly.",
    answerHi: "आप **Talent Portal** पर जाकर अपने लिए उपयुक्त कार्य देख सकते हैं। हमारी AI प्रणाली आपके कौशल और स्थान के आधार पर काम सुझाती है। आप आवाज से भी *'सुविधा एवं संचालन कार्य दिखाओ'* कह सकते हैं।",
    answerMr: "**Talent Portal** वर जाऊन तुम्ही उपलब्ध कामे पाहू शकता. आमचे AI तंत्रज्ञान तुमच्या कौशल्यानुसार आणि शहरानुसार कामे दाखवते. तुम्ही बोलूनही *'इलेक्ट्रिशियन कामे दाखवा'* असे सांगू शकता."
  },
  {
    keywords: ["attendance", "daily wage", "mark attendance", "हाजिरी", "हजेरी"],
    answerEn: "Daily shift associates can track check-ins and wage earnings under **Attendance Logs** in the Business Portal or via the Talent Portal Shift Check-In widget. Supervisors verify working hours to record scheduled daily wage disbursements.",
    answerHi: "दैनिक सहयोगी **Attendance Logs** में अपनी दैनिक हाजिरी और पारिश्रमिक देख सकते हैं। सुपरवाइजर द्वारा कार्य घंटों के सत्यापन के बाद देय मजदूरी दर्ज की जाती है।",
    answerMr: "सहयोगी **Attendance Logs** मध्ये हजेरी आणि रोजंदारी तपासू शकतात. पर्यवेक्षकांच्या तासांच्या पडताळणीनंतर देय रक्कम नोंदवली जाते."
  },
  {
    keywords: ["kanban", "drag and drop", "pipeline", "hiring status"],
    answerEn: "In the Business Portal, click the **Drag-and-Drop Kanban Board** tab! Employers can drag candidate cards across 6 columns: Applied, Shortlisted, Interview, Selected, Hired, and Rejected. Dropping on Hired automatically provisions a Digital Workforce Agreement.",
    answerHi: "बिजनेस पोर्टल में **Drag-and-Drop Kanban Board** टैब पर क्लिक करें! उम्मीदवार के कार्ड को खींचकर शॉर्टलिस्ट, इंटरव्यू या हायर्ड (Hired) कॉलम में डालें। हायर्ड करने पर डिजिटल कार्य अनुबंध तैयार हो जाता है।",
    answerMr: "बिझनेस पोर्टलमध्ये **Drag-and-Drop Kanban Board** वर क्लिक करा! उमेदवाराचे कार्ड ड्रॅग करून Shortlisted, Interview किंवा Hired मध्ये टाका. Hired वर सोडताच डिजिटल कार्य करार तयार होतो."
  },
  {
    keywords: ["smart contract", "contract", "agreement", "payment", "स्टाम्प", "पैसे"],
    answerEn: "Every engagement is formalized through a Digital Workforce Agreement outlining agreed compensation, scope of work, and milestone schedules. Payment records are maintained upon verified task and attendance completion.",
    answerHi: "प्रत्येक नियुक्ति एक औपचारिक डिजिटल कार्य समझौते द्वारा संहिताबद्ध होती है, जिसमें पारिश्रमिक, कार्य क्षेत्र और माइलस्टोन विवरण शामिल होते हैं। कार्य सत्यापन के बाद भुगतान रिकॉर्ड किए जाते हैं।",
    answerMr: "प्रत्येक नियुक्ती डिजिटल कार्य कराराद्वारे अधिकृत केली जाते, ज्यामध्ये वेतन, कामाचे स्वरूप आणि टप्पे नमूद असतात. पडताळणीनंतर देय रक्कम नोंदवली जाते."
  }
];

// Helper to determine role from query for resume or interview
export function getRoleKeyFromText(text) {
  const lower = (text || "").toLowerCase();
  if (lower.includes("clean") || lower.includes("sanitat") || lower.includes("hygiene") || lower.includes("housekeep") || lower.includes("peon") || lower.includes("loader") || lower.includes("helper") || lower.includes("support") || lower.includes("material")) return "cleaner";
  if (lower.includes("electr") || lower.includes("wire") || lower.includes("plumb") || lower.includes("carpent") || lower.includes("mason") || lower.includes("weld")) return "electrician";
  if (lower.includes("guard") || lower.includes("secur") || lower.includes("psara")) return "security_guard";
  if (lower.includes("deliver") || lower.includes("driver") || lower.includes("rider")) return "delivery_executive";
  if (lower.includes("nurse") || lower.includes("medic") || lower.includes("care") || lower.includes("health")) return "nurse";
  if (lower.includes("dev") || lower.includes("react") || lower.includes("code") || lower.includes("software") || lower.includes("program") || lower.includes("it")) return "developer";
  return "cleaner"; // baseline fallback
}

export function getCategoryProfileType(categoryId, roleTitle = "") {
  const lowerRole = roleTitle.toLowerCase();
  if (lowerRole.includes("clean") || lowerRole.includes("sanitat") || lowerRole.includes("hygiene") || lowerRole.includes("help") || lowerRole.includes("load") || lowerRole.includes("boy") || lowerRole.includes("housekeep") || lowerRole.includes("support") || lowerRole.includes("operations") || categoryId === "general") {
    return "general";
  }
  if (lowerRole.includes("electr") || lowerRole.includes("plumb") || lowerRole.includes("weld") || lowerRole.includes("guard") || lowerRole.includes("driver") || lowerRole.includes("nurse") || ["construction", "construction_trades", "facility", "facility_management", "manufacturing", "logistics", "healthcare"].includes(categoryId)) {
    return "skilled";
  }
  return "professional";
}
