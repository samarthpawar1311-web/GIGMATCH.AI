export function normalizeLangId(language = "en-IN") {
  const raw = String(language || "en").trim().toLowerCase();
  if (raw.startsWith("hi") || raw.includes("hindi") || raw.includes("हिंदी")) return "hi";
  if (raw.startsWith("mr") || raw.includes("marathi") || raw.includes("मराठी")) return "mr";
  return "en";
}

export function getLangDisplayName(langId = "en") {
  if (langId === "hi") return "Hindi (Devanagari script — हिंदी)";
  if (langId === "mr") return "Marathi (Devanagari script — मराठी)";
  return "English";
}

export function pick(langId, { en, hi, mr }) {
  if (langId === "hi") return hi ?? en;
  if (langId === "mr") return mr ?? en;
  return en;
}

export const MSG = {
  companyAuthRequired: (langId) => pick(langId, {
    en: "Please sign in with your verified Company account to manage domains, job postings, company profile, or candidates.",
    hi: "कंपनी डोमेन, जॉब पोस्टिंग, प्रोफ़ाइल या उम्मीदवारों को प्रबंधित करने के लिए कृपया अपने Verified Company खाते से साइन इन करें।",
    mr: "कंपनी डोमेन, नोकऱ्या, कंपनी प्रोफाइल किंवा उमेदवार व्यवस्थापित करण्यासाठी कृपया तुमच्या Verified Company खात्याने साइन इन करा."
  }),

  workerSelectRequired: (langId) => pick(langId, {
    en: "Please select a Worker profile in the Talent Portal first so I can check your personal records or submit an application.",
    hi: "कृपया पहले टैलेंट पोर्टल में अपनी कामगार प्रोफ़ाइल चुनें ताकि मैं आपके व्यक्तिगत रिकॉर्ड देख सकूँ या आवेदन भेज सकूँ।",
    mr: "कृपया प्रथम टॅलेंट पोर्टलमध्ये तुमचे कामगार प्रोफाइल निवडा जेणेकरून मी तुमची माहिती तपासू शकेन किंवा अर्ज पाठवू शकेन."
  }),

  workerGreeting: (langId, jobCount) => pick(langId, {
    en: `Hello! There are ${jobCount} live job(s) on GigMatch right now. How can I help you today — find jobs, check applications, build your resume, or check attendance?`,
    hi: `नमस्ते! प्लेटफ़ॉर्म पर अभी ${jobCount} सक्रिय नौकरियां उपलब्ध हैं। मैं आपकी क्या मदद करूँ — नौकरी ढूंढें, आवेदन स्थिति देखें, बायोडाटा बनाएं, या हाजिरी जांचें?`,
    mr: `नमस्कार! प्लॅटफॉर्मवर सध्या ${jobCount} सक्रिय नोकऱ्या उपलब्ध आहेत. मी तुम्हाला कशी मदत करू — नोकरी शोधू, अर्जाची स्थिती पाहू, बायोडाटा तयार करू, की हजेरी तपासू?`
  }),

  businessGreeting: (langId, companyName, jobCount, applicantCount) => pick(langId, {
    en: `Hello ${companyName}! You have ${jobCount} active job(s) and ${applicantCount} unique applicant(s). You can ask me to manage domains, edit company profile, post or update jobs, or review candidates.`,
    hi: `नमस्ते ${companyName}! आपके पास अभी ${jobCount} सक्रिय नौकरी और ${applicantCount} आवेदक हैं। आप मुझसे कंपनी डोमेन बदलने, प्रोफ़ाइल अपडेट करने, नई नौकरी बनाने/संपादित करने या उम्मीदवारों की तुलना करने के लिए कह सकते हैं।`,
    mr: `नमस्कार ${companyName}! तुमच्याकडे सध्या ${jobCount} सक्रिय नोकऱ्या आणि ${applicantCount} अर्जदार आहेत. तुम्ही मला कंपनी डोमेन बदलण्यास, प्रोफाइल अपडेट करण्यास, नवीन नोकरी तयार/संपादित करण्यास किंवा उमेदवार शोधण्यास सांगू शकता.`
  }),

  helpWorkerAskRole: (langId) => pick(langId, {
    en: "Sure! I can help you find the right job. Which type of work are you looking for?",
    hi: "बिल्कुल! मैं आपकी मदद कर सकता हूँ। आप किस प्रकार की नौकरी ढूंढ रहे हैं?",
    mr: "नक्कीच! मी तुम्हाला योग्य नोकरी शोधण्यात मदत करतो. तुम्हाला कोणत्या प्रकारचे काम हवे आहे?"
  }),

  jobsFound: (langId, { count, topJob, location, minWage, radiusNote }) => {
    const locSuffix = location ? pick(langId, { en: ` in ${location}`, hi: ` (${location} में)`, mr: ` (${location} मध्ये)` }) : "";
    const wageSuffix = minWage ? pick(langId, { en: ` paying ₹${minWage}+/day`, hi: ` (₹${minWage}+/दिन वेतन)`, mr: ` (₹${minWage}+/दिवस मोबदला)` }) : "";
    const radiusTxt = radiusNote ? ` (${radiusNote})` : "";
    return pick(langId, {
      en: `Found ${count} matching job(s)${locSuffix}${wageSuffix} — top match: "${topJob.title}" at ${topJob.company} in ${topJob.location} (${topJob.stipend}).${radiusTxt} You can view details or apply below.`,
      hi: `${count} उपयुक्त नौकरी मिलीं${locSuffix}${wageSuffix} — प्रमुख अवसर: ${topJob.company} में "${topJob.title}" (${topJob.location}, वेतन: ${topJob.stipend})।${radiusTxt} आप नीचे विवरण देख सकते हैं या आवेदन कर सकते हैं।`,
      mr: `${count} योग्य नोकऱ्या सापडल्या आहेत${locSuffix}${wageSuffix} — प्रमुख संधी: ${topJob.company} येथे "${topJob.title}" (${topJob.location}, मोबदला: ${topJob.stipend}).${radiusTxt} तुम्ही खाली तपशील पाहू शकता किंवा अर्ज करू शकता.`
    });
  },

  noJobsFound: (langId, location, minWage) => pick(langId, {
    en: `No open jobs matched those filters right now${location ? ` in ${location}` : ""}${minWage ? ` above ₹${minWage}/day` : ""}. Try broadening location or wage.`,
    hi: `अभी इन शर्तों के अनुसार कोई खुली नौकरी नहीं मिली${location ? ` (${location} में)` : ""}${minWage ? ` (₹${minWage}/दिन से ऊपर)` : ""}। कृपया शहर या वेतन की शर्त थोड़ी बदलकर पूछें।`,
    mr: `सध्या या अटींनुसार कोणतीही खुली नोकरी सापडली नाही${location ? ` (${location} मध्ये)` : ""}${minWage ? ` (₹${minWage}/दिवसापेक्षा जास्त)` : ""}. कृपया शहर किंवा पगाराची अट बदलून विचारा.`
  }),

  applyConfirmPrompt: (langId, job) => pick(langId, {
    en: `Please confirm: Do you want me to submit your application for "${job.title}" at ${job.company} (${job.location}, ${job.stipend || "Listed pay"})?`,
    hi: `कृपया पुष्टि करें: क्या मैं ${job.company} में "${job.title}" (${job.location}, वेतन: ${job.stipend || "उपलब्ध"}) के लिए आपका आवेदन जमा करूँ?`,
    mr: `कृपया खात्री करा: मी ${job.company} येथे "${job.title}" (${job.location}, मोबदला: ${job.stipend || "नियमानुसार"}) साठी तुमचा अर्ज पाठवू का?`
  }),

  applyDuplicate: (langId, job) => pick(langId, {
    en: `You have already applied for "${job.title}" at ${job.company}. Check Application Status for updates.`,
    hi: `आपने ${job.company} में "${job.title}" के लिए पहले ही आवेदन कर दिया है। स्थिति जानने के लिए आवेदन स्टेटस देखें।`,
    mr: `तुम्ही ${job.company} येथे "${job.title}" साठी आधीच अर्ज केला आहे. ताज्या स्थितीसाठी अर्जाची स्थिती तपासा.`
  }),

  applySuccess: (langId, title, company) => pick(langId, {
    en: `Application submitted for "${title}" at ${company}!`,
    hi: `${company} में "${title}" के लिए आपका आवेदन सफलतापूर्वक जमा हो गया है!`,
    mr: `${company} येथे "${title}" साठी तुमचा अर्ज यशस्वीरित्या सादर झाला आहे!`
  }),

  actionCancelled: (langId) => pick(langId, {
    en: "Okay, cancelled that request. Let me know how else I can help!",
    hi: "ठीक है, यह अनुरोध रद्द कर दिया गया है। बताएं मैं आपकी और क्या मदद करूँ?",
    mr: "ठीक आहे, ही विनंती रद्द केली आहे. मी तुम्हाला आणखी कशी मदत करू?"
  }),

  appStatusSummary: (langId, workerName, summary) => {
    if (summary.total === 0) {
      return pick(langId, {
        en: `You (${workerName}) have 0 applications right now. Ask me to find jobs suitable for you!`,
        hi: `${workerName}, आपके पास अभी कोई जमा आवेदन नहीं है। आप मुझसे अपने लिए सही नौकरियां खोजने के लिए कह सकते हैं!`,
        mr: `${workerName}, तुमचे सध्या कोणतेही अर्ज सादर केलेले नाहीत. तुमच्यासाठी योग्य नोकऱ्या शोधण्यासाठी मला विचारा!`
      });
    }
    return pick(langId, {
      en: `You have ${summary.total} application(s): ${summary.shortlisted.length} shortlisted/interview, ${summary.offered.length} offer(s), ${summary.pending.length} pending. Next step: ${summary.nextStep}`,
      hi: `आपके कुल ${summary.total} आवेदन हैं: ${summary.shortlisted.length} शॉर्टलिस्ट/इंटरव्यू, ${summary.offered.length} ऑफर, और ${summary.pending.length} लंबित। अगला कदम: ${summary.nextStep}`,
      mr: `तुमचे एकूण ${summary.total} अर्ज आहेत: ${summary.shortlisted.length} शॉर्टलिस्ट/मुलाखत, ${summary.offered.length} ऑफर, आणि ${summary.pending.length} प्रलंबित. पुढील पायरी: ${summary.nextStep}`
    });
  },

  attendanceSummary: (langId, workerName, summary) => pick(langId, {
    en: `Attendance for ${workerName} (${summary.periodLabel}): ${summary.approvedDays} approved day(s) (${summary.totalHoursApproved} hrs, ₹${summary.totalWageApproved} approved daily wages)${summary.pendingDays ? `, plus ${summary.pendingDays} pending approval` : ""}.`,
    hi: `${workerName} की उपस्थिति (${summary.periodLabel}): ${summary.approvedDays} स्वीकृत कार्य दिवस (${summary.totalHoursApproved} घंटे, ₹${summary.totalWageApproved} स्वीकृत मजदूरी)${summary.pendingDays ? `, तथा ${summary.pendingDays} दिवस लंबित` : ""}।`,
    mr: `${workerName} यांची हजेरी (${summary.periodLabel}): ${summary.approvedDays} मंजूर कामाचे दिवस (${summary.totalHoursApproved} तास, ₹${summary.totalWageApproved} मंजूर मजुरी)${summary.pendingDays ? `, आणि ${summary.pendingDays} दिवस मंजुरीसाठी प्रलंबित` : ""}.`
  }),

  skillGapSummary: (langId, skillGap) => pick(langId, {
    en: `Skill Gap for ${skillGap.targetRole} (${skillGap.jobsAnalyzed} live job(s) checked): You already have ${skillGap.matchedSkills.length} matching skill(s). Recommended skills to build: ${skillGap.missingSkills.slice(0, 3).join(", ") || "All core skills matched!"}`,
    hi: `${skillGap.targetRole} के लिए कौशल विश्लेषण (${skillGap.jobsAnalyzed} सक्रिय नौकरियां जांची गईं): आपके पास ${skillGap.matchedSkills.length} मेल खाते कौशल हैं। सीखने योग्य प्रमुख कौशल: ${skillGap.missingSkills.slice(0, 3).join(", ") || "सभी मुख्य कौशल उपलब्ध हैं!"}`,
    mr: `${skillGap.targetRole} साठी कौशल्य विश्लेषण (${skillGap.jobsAnalyzed} सक्रिय नोकऱ्या तपासल्या): तुमच्याकडे ${skillGap.matchedSkills.length} जुळणारी कौशल्ये आहेत. शिकण्यासाठी उपयुक्त कौशल्ये: ${skillGap.missingSkills.slice(0, 3).join(", ") || "सर्व मुख्य कौशल्ये उपलब्ध आहेत!"}`
  }),

  careerGuidanceSummary: (langId, workerName, observations) => pick(langId, {
    en: `${workerName ? `Analysis for ${workerName}: ` : ""}${observations.join(" ")}`,
    hi: `${workerName ? `${workerName} के लिए विश्लेषण: ` : ""}${observations.join(" ")}`,
    mr: `${workerName ? `${workerName} साठी विश्लेषण: ` : ""}${observations.join(" ")}`
  }),

  ticketStatus: (langId, tickets) => tickets.length > 0
    ? pick(langId, {
      en: `You have ${tickets.length} support ticket(s). Latest: "${tickets[0].subject}" (Status: ${tickets[0].status}).`,
      hi: `आपके ${tickets.length} सहायता टिकट हैं। नवीनतम: "${tickets[0].subject}" (स्थिति: ${tickets[0].status})।`,
      mr: `तुमची ${tickets.length} मदत तिकीट (Support Tickets) आहेत. ताजे: "${tickets[0].subject}" (स्थिती: ${tickets[0].status}).`
    })
    : pick(langId, {
      en: "You have no open support tickets right now. Describe any workplace or wage issue to raise one.",
      hi: "अभी आपका कोई सहायता टिकट खुला नहीं है। यदि कोई कार्यस्थल या वेतन समस्या है तो बताएं, मैं टिकट दर्ज कर दूँगा।",
      mr: "सध्या तुमचे कोणतेही मदत तिकीट उघडलेले नाही. कामाच्या ठिकाणाची किंवा पगाराची समस्या असल्यास सांगा."
    }),

  ticketDraftPrompt: (langId) => pick(langId, {
    en: "I prepared a support ticket draft below. Please review and confirm to submit it.",
    hi: "मैंने नीचे आपका सहायता टिकट ड्राफ्ट तैयार किया है। जमा करने के लिए कृपया जांचें और पुष्टि करें।",
    mr: "मी खाली मदत तिकीटचा मसुदा तयार केला आहे. सादर करण्यासाठी कृपया तपासून खात्री करा."
  }),

  resumeStart: (langId, name) => name
    ? pick(langId, {
      en: `Great ${name}! I captured your details and opened Resume Builder—let's complete the remaining fields.`,
      hi: `बहुत बढ़िया ${name}! मैंने आपकी जानकारी नोट कर ली है और बायोडाटा बिल्डर शुरू कर दिया है—आइए बाकी विवरण पूरा करें।`,
      mr: `छान ${name}! मी तुमची माहिती नोंदवली आहे आणि बायोडाटा बिल्डर सुरू केला आहे—चला उर्वरित माहिती पूर्ण करूया.`
    })
    : pick(langId, {
      en: "I'd be happy to build your resume step-by-step! Let's begin—what is your full name?",
      hi: "मैं आपका बायोडाटा चरण-दर-चरण तैयार करने में मदद करूँगा! आइए शुरू करें—आपका पूरा नाम क्या है?",
      mr: "मी तुमचा बायोडाटा टप्प्याटप्प्याने तयार करण्यास मदत करतो! चला सुरुवात करूया—तुमचे पूर्ण नाव काय आहे?"
    }),

  interviewModeActive: (langId) => pick(langId, {
    en: "Interview Coach is ready! Choose your role below and answer using your voice or text.",
    hi: "इंटरव्यू कोच तैयार है! नीचे अपना पद चुनें और बोलकर या लिखकर उत्तर दें।",
    mr: "मुलाखत सराव मोड तयार आहे! खाली तुमचे पद निवडा आणि बोलून किंवा लिहून उत्तर द्या."
  }),

  interviewFallbackNotice: (langId) => pick(langId, {
    en: "Basic Fallback Feedback (AI evaluation unavailable — rule-based coaching guidance only; does not assess personality or intelligence).",
    hi: "साधारण फ़ॉलबैक फीडबैक (AI मूल्यांकन अनुपलब्ध — यह केवल नियम-आधारित अभ्यास सुझाव है; इससे व्यक्तित्व या बुद्धिमत्ता का आकलन नहीं होता)।",
    mr: "प्राथमिक फॉलबॅक अभिप्राय (AI मूल्यमापन उपलब्ध नाही — हे केवळ नियमांवर आधारित सराव मार्गदर्शन आहे; यातून व्यक्तिमत्त्व किंवा बुद्धिमत्तेचे मोजमाप होत नाही)."
  }),

  howToGuide: (langId, type) => {
    if (type === "profile") {
      return pick(langId, {
        en: "Open the Talent Portal to update your skills and verification documents, or use Resume Builder right here to save your structured resume.",
        hi: "अपनी कौशल जानकारी और दस्तावेज़ अपडेट करने के लिए टैलेंट पोर्टल खोलें, या यहीं बायोडाटा बिल्डर का उपयोग करके अपना बायोडाटा सेव करें।",
        mr: "तुमची कौशल्ये आणि कागदपत्रे अपडेट करण्यासाठी टॅलेंट पोर्टल उघडा, किंवा येथेच बायोडाटा बिल्डर वापरून तुमचा बायोडाटा सेव्ह करा."
      });
    }
    if (type === "contact") {
      return pick(langId, {
        en: "Once you apply or get shortlisted, the company's name, interview schedule, and location appear inside Application Status.",
        hi: "आवेदन करने या शॉर्टलिस्ट होने के बाद, कंपनी का नाम, इंटरव्यू समय और स्थान आवेदन स्थिति में दिखाई देता है।",
        mr: "अर्ज केल्यावर किंवा शॉर्टलिस्ट झाल्यावर, कंपनीचे नाव, मुलाखतीची वेळ आणि ठिकाण अर्जाच्या स्थितीत दिसते."
      });
    }
    return pick(langId, {
      en: "Ask me to find jobs, review the matched cards below, click Apply Now, and confirm when prompted!",
      hi: "मुझसे नौकरी खोजने के लिए कहें, नीचे दिखाए गए जॉब कार्ड देखें, 'Apply Now' दबाएं और पुष्टि करें!",
      mr: "मला नोकरी शोधण्यास सांगा, खालील नोकरी कार्ड तपासा, 'Apply Now' वर क्लिक करा आणि खात्री करा!"
    });
  },

  // Company Portal Prompts
  domainsCurrent: (langId, domainLabels, primaryDomain) => pick(langId, {
    en: `Your company's active domains are: ${domainLabels.join(", ")}${primaryDomain ? ` (Primary: ${primaryDomain})` : ""}. Say e.g. "Add Construction and Logistics" or "Remove IT" to update them.`,
    hi: `आपकी कंपनी के वर्तमान सक्रिय डोमेन हैं: ${domainLabels.join(", ")}${primaryDomain ? ` (मुख्य: ${primaryDomain})` : ""}। इन्हें बदलने के लिए कहें जैसे: "Construction और Logistics जोड़ें" या "IT हटाएं"।`,
    mr: `तुमच्या कंपनीचे सध्याचे सक्रिय डोमेन आहेत: ${domainLabels.join(", ")}${primaryDomain ? ` (मुख्य: ${primaryDomain})` : ""}. बदलण्यासाठी असे म्हणा: "Construction आणि Logistics जोडा" किंवा "IT काढून टाका".`
  }),

  domainsConfirm: (langId, currentLabels, proposedLabels, primaryLabel) => pick(langId, {
    en: `Your current domains are: ${currentLabels.join(", ")}. Proposed updated domains: ${proposedLabels.join(", ")}${primaryLabel ? ` (Primary: ${primaryLabel})` : ""}. Would you like me to save this change?`,
    hi: `आपके वर्तमान डोमेन हैं: ${currentLabels.join(", ")}। नया प्रस्तावित बदलाव: ${proposedLabels.join(", ")}${primaryLabel ? ` (मुख्य: ${primaryLabel})` : ""}। क्या मैं यह बदलाव सेव कर दूँ?`,
    mr: `तुमचे सध्याचे डोमेन आहेत: ${currentLabels.join(", ")}. नवीन प्रस्तावित बदल: ${proposedLabels.join(", ")}${primaryLabel ? ` (मुख्य: ${primaryLabel})` : ""}. मी हा बदल सेव्ह करू का?`
  }),

  domainsUpdated: (langId, labels) => pick(langId, {
    en: `Company domains updated in the database: ${labels.join(", ")}.`,
    hi: `डेटाबेस में कंपनी डोमेन सफलतापूर्वक अपडेट हो गए हैं: ${labels.join(", ")}।`,
    mr: `डेटाबेसमध्ये कंपनी डोमेन यशस्वीरित्या अपडेट झाले आहेत: ${labels.join(", ")}.`
  }),

  profileConfirm: (langId, changesSummary) => pick(langId, {
    en: `Please confirm company profile update — ${changesSummary}. Save these changes?`,
    hi: `कृपया कंपनी प्रोफ़ाइल अपडेट की पुष्टि करें — ${changesSummary}। क्या यह बदलाव सेव किया जाए?`,
    mr: `कृपया कंपनी प्रोफाइल अपडेटची खात्री करा — ${changesSummary}. हे बदल सेव्ह करू का?`
  }),

  profileUpdated: (langId, companyName) => pick(langId, {
    en: `Company profile for ${companyName} updated successfully in PostgreSQL.`,
    hi: `${companyName} की कंपनी प्रोफ़ाइल डेटाबेस में सफलतापूर्वक अपडेट हो गई है।`,
    mr: `${companyName} ची कंपनी प्रोफाइल डेटाबेसमध्ये यशस्वीरित्या अपडेट झाली आहे.`
  }),

  jobEditConfirm: (langId, jobTitle, changeText) => pick(langId, {
    en: `Confirm update for "${jobTitle}" — ${changeText}. Apply this update now?`,
    hi: `"${jobTitle}" में बदलाव की पुष्टि करें — ${changeText}। क्या मैं इसे अपडेट करूँ?`,
    mr: `"${jobTitle}" साठी बदलाची खात्री करा — ${changeText}. मी हा अपडेट लागू करू का?`
  }),

  jobEdited: (langId, jobTitle) => pick(langId, {
    en: `Updated "${jobTitle}" successfully in the database!`,
    hi: `"${jobTitle}" डेटाबेस में सफलतापूर्वक अपडेट हो गया है!`,
    mr: `"${jobTitle}" डेटाबेसमध्ये यशस्वीरित्या अपडेट झाले आहे!`
  }),

  askWorkerRoleFriendly: (langId) => pick(langId, {
    en: "Sure! I can help with that. Which type of workers do you need? (For example: cleaners, electricians, drivers, or security guards)",
    hi: "बिल्कुल! मैं इसमें मदद कर सकता हूँ। आपको किस प्रकार के कामगार चाहिए? (जैसे: सफाई कर्मचारी, इलेक्ट्रीशियन, ड्राइवर, या सुरक्षा गार्ड)",
    mr: "नक्कीच! मी मदत करू शकतो. तुम्हाला कोणत्या प्रकारचे कामगार हवे आहेत? (उदा. सफाई कामगार, इलेक्ट्रिशियन, ड्रायव्हर, किंवा सुरक्षा रक्षक)"
  }),

  askWorkerCountFriendly: (langId, roleName) => pick(langId, {
    en: `Got it (${roleName})! How many ${roleName} would you like to hire?`,
    hi: `समझ गया (${roleName})! आपको कितने ${roleName} की आवश्यकता है?`,
    mr: `समजले (${roleName})! तुम्हाला किती ${roleName} कामावर हवे आहेत?`
  }),

  askMissingJobDetails: (langId, summaryList, missingList) => pick(langId, {
    en: `Drafted ${summaryList}. What ${missingList.join(" and ")} should I set?`,
    hi: `मैंने ${summaryList} का ड्राफ्ट तैयार किया है। कृपया ${missingList.join(" और ")} बताएं?`,
    mr: `मी ${summaryList} साठी मसुदा तयार केला आहे. कृपया ${missingList.join(" आणि ")} सांगा?`
  }),

  jobDraftReady: (langId, summary) => pick(langId, {
    en: `Your job draft (${summary}) is ready! Click Confirm & Publish or say "Confirm publish" to post it live.`,
    hi: `आपका जॉब ड्राफ्ट (${summary}) तैयार है! लाइव पोस्ट करने के लिए "Confirm publish" कहें या नीचे बटन दबाएं।`,
    mr: `तुमचा नोकरीचा मसुदा (${summary}) तयार आहे! लाइव्ह पोस्ट करण्यासाठी "Confirm publish" म्हणा किंवा खालील बटण दाबा.`
  }),

  jobsPublished: (langId, count, companyName, summary) => pick(langId, {
    en: `Published ${count} job requisition(s) for ${companyName}: ${summary}.`,
    hi: `${companyName} के लिए ${count} जॉब रिक्विजिशन लाइव प्रकाशित किए गए: ${summary}।`,
    mr: `${companyName} साठी ${count} नोकरीच्या जाहिराती यशस्वीरित्या प्रसिद्ध झाल्या: ${summary}.`
  }),

  candidateSuggestions: (langId) => [
    pick(langId, { en: "Summarize this candidate", hi: "इस उम्मीदवार का सारांश दें", mr: "या उमेदवाराचा सारांश सांगा" }),
    pick(langId, { en: "Explain their skills", hi: "इनके कौशल बताएं", mr: "त्यांची कौशल्ये सांगा" }),
    pick(langId, { en: "Check job eligibility", hi: "नौकरी की पात्रता जांचें", mr: "नोकरीची पात्रता तपासा" }),
    pick(langId, { en: "Prepare interview questions", hi: "इंटरव्यू प्रश्न तैयार करें", mr: "मुलाखतीचे प्रश्न तयार करा" })
  ],

  businessSuggestions: (langId) => [
    pick(langId, { en: "Show my current domains", hi: "मेरे वर्तमान डोमेन दिखाएं", mr: "माझे सध्याचे डोमेन दाखवा" }),
    pick(langId, { en: "Show my active jobs", hi: "मेरी सक्रिय नौकरियां दिखाएं", mr: "माझ्या सक्रिय नोकऱ्या दाखवा" }),
    pick(langId, { en: "I need more workers", hi: "मुझे और कामगार चाहिए", mr: "मला आणखी कामगार हवे आहेत" }),
    pick(langId, { en: "Show candidates who applied", hi: "आवेदन करने वाले उम्मीदवार दिखाएं", mr: "अर्ज केलेले उमेदवार दाखवा" })
  ],

  workerSuggestions: (langId) => [
    pick(langId, { en: "Find jobs suitable for me", hi: "मेरे लिए सही नौकरियां खोजें", mr: "माझ्यासाठी योग्य नोकऱ्या शोधा" }),
    pick(langId, { en: "Check my application status", hi: "मेरे आवेदन की स्थिति जांचें", mr: "माझ्या अर्जाची स्थिती तपासा" }),
    pick(langId, { en: "How many days have I worked this month?", hi: "इस महीने मैंने कितने दिन काम किया?", mr: "या महिन्यात मी किती दिवस काम केले?" }),
    pick(langId, { en: "Create my resume", hi: "मेरा बायोडाटा बनाएं", mr: "माझा बायोडाटा तयार करा" })
  ]
};
