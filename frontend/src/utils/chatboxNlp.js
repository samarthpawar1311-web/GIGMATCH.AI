// Pure-JS Multilingual Slot Extraction & Response-Driven Interview Engine for VoiceHire AI
import {
  INTERVIEW_QUESTIONS_POOL,
  RESUME_FLOW_STEPS,
  getCategoryProfileType,
  getRoleKeyFromText
} from "../components/VoiceHireAI/voiceHirePrompts.js";

const KNOWN_CITIES = [
  "bengaluru", "bangalore", "pune", "mumbai", "delhi", "new delhi", "hyderabad",
  "chennai", "kolkata", "ahmedabad", "nagpur", "nashik", "thane", "noida", "gurgaon",
  "gurugram", "chakan", "peenya", "pimpri", "chinchwad", "surat", "jaipur", "lucknow", "remote"
];

const ROLE_PATTERNS = [
  { regex: /\b(full[\s-]?stack developer|react developer|software developer|web developer|frontend developer|backend developer|software engineer)\b/i, role: "Software Developer", category: "it_software" },
  { regex: /\b(data analyst|business analyst)\b/i, role: "Data Analyst", category: "professional" },
  { regex: /\b(ui\/ux designer|ux designer|ui designer|graphic designer)\b/i, role: "UI/UX Designer", category: "freelance" },
  { regex: /\b(accountant|finance executive|tally operator)\b/i, role: "Accountant", category: "professional" },
  { regex: /\b(electrician|wireman)\b/i, role: "Electrician", category: "construction_trades" },
  { regex: /\b(plumber|pipe fitter)\b/i, role: "Plumber", category: "construction_trades" },
  { regex: /\b(welder|fabricator)\b/i, role: "Welder", category: "construction_trades" },
  { regex: /\b(carpenter)\b/i, role: "Carpenter", category: "construction_trades" },
  { regex: /\b(cnc operator|machine operator|lathe operator|plant technician)\b/i, role: "CNC Machine Operator", category: "manufacturing" },
  { regex: /\b(security guard|security officer|watchman)\b/i, role: "Security Guard", category: "facility_management" },
  { regex: /\b(delivery executive|delivery rider|driver|warehouse coordinator|logistics handler|loader)\b/i, role: "Logistics / Delivery Executive", category: "logistics" },
  { regex: /\b(nurse|patient care|clinical aide|healthcare)\b/i, role: "Healthcare Nurse / Aide", category: "healthcare" },
  { regex: /\b(chef|cook|kitchen steward|hotel staff)\b/i, role: "Hospitality Associate", category: "hospitality" },
  { regex: /\b(sanitation associate|cleaner|housekeeping|operations support|office boy|helper)\b/i, role: "Sanitation & Operations Associate", category: "general" },
  { regex: /\b(logistics?(?:\s+domain)?|supply\s+chain)\b/i, role: "Logistics Associate", category: "logistics" },
  { regex: /\b(construction(?:\s+trades)?(?:\s+domain)?)\b/i, role: "Construction & Trades Associate", category: "construction_trades" },
  { regex: /\b(manufacturing(?:\s+domain)?)\b/i, role: "Manufacturing Technician", category: "manufacturing" },
  { regex: /\b(facility(?:\s+management)?(?:\s+domain)?)\b/i, role: "Facility Management Associate", category: "facility_management" },
  { regex: /\b(hospitality(?:\s+domain)?)\b/i, role: "Hospitality Associate", category: "hospitality" },
  { regex: /\b(healthcare(?:\s+domain)?|medical\s+domain)\b/i, role: "Healthcare Associate", category: "healthcare" },
  { regex: /\b(it\s*(?:&|and)?\s*software|it\s+domain|software\s+domain|tech\s+domain)\b/i, role: "IT & Software Associate", category: "it_software" },
  { regex: /\b(freelance(?:\s+domain)?|creative\s+domain)\b/i, role: "Freelance Specialist", category: "freelance" },
  { regex: /\b(general\s+(?:workforce\s+)?domain)\b/i, role: "General Workforce Associate", category: "general" }
];

const KNOWN_SKILLS = [
  "React", "Node.js", "JavaScript", "TypeScript", "Python", "Java", "SQL", "PostgreSQL", "MySQL",
  "MongoDB", "HTML", "CSS", "Tailwind CSS", "Express", "Fastify", "Git", "Docker", "AWS", "REST API",
  "Figma", "UI/UX", "Excel", "Tally", "Power BI", "AutoCAD", "SolidWorks",
  "3-Phase Wiring", "Wiring", "Panel Checking", "Circuit Breaker", "Multimeter", "Earthing",
  "Plumbing", "Pipe Fitting", "Welding", "TIG Welding", "Carpentry", "CNC", "Machine Operation",
  "CCTV Monitoring", "Access Control", "Fire Safety", "PSARA",
  "Route Planning", "Delivery", "Inventory Management", "Warehouse Dispatch", "Driving", "Forklift",
  "Deep Cleaning", "Sanitization", "PPE Safety", "Hygiene Compliance", "First Aid", "Patient Triage"
];

const NON_NAME_WORDS = new Set([
  "a", "an", "the", "from", "in", "at", "on", "for", "with", "looking", "seeking",
  "available", "experienced", "working", "electrician", "plumber", "welder", "developer",
  "engineer", "cleaner", "driver", "guard", "nurse", "fresher", "immediate", "interested"
]);

function toTitleCase(str) {
  return String(str || "")
    .trim()
    .split(/\s+/)
    .map(w => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

function cleanRolePhrase(raw) {
  return String(raw || "")
    .replace(/^(?:i\s+am\s+looking\s+for|looking\s+for|seeking|i\s+want\s+to\s+apply\s+for|applying\s+for|i\s+work\s+as|i\s+am\s+(?:a|an)?|my\s+(?:preferred\s+)?role\s+is|role\s*[:\-]|job\s+for)\s+/i, "")
    .replace(/\b(?:job|role|work|position|vacancies|openings)\b\.?$/i, "")
    .replace(/[.!?]+$/, "")
    .trim();
}

function cleanLocationPhrase(raw) {
  return String(raw || "")
    .replace(/^(?:i\s+(?:live|stay|am\s+located|am\s+based|am)\s+(?:in|from|at)|from|in|at|city\s*[:\-]?|location\s*[:\-]?|preferred\s+location\s*(?:is|:)?)\s+/i, "")
    .replace(/[.!?]+$/, "")
    .trim();
}

function extractName(text, expectedSlot) {
  const str = String(text || "").trim();
  const cleanName = (val) => toTitleCase(String(val || "").replace(/^[.,!?\s-]+|[.,!?\s-]+$/g, ""));

  const explicitEn = str.match(
    /(?:my\s+name\s+is|myself|name\s*[:\-]|this\s+is|call\s+me|i\s*'?m|i\s+am)\s+([A-Za-z][A-Za-z.'-]*(?:\s+[A-Za-z][A-Za-z.'-]*){0,3}?)(?=\s+(?:i|i'm|im|my|want|need|here|create|build|make|work|working|and|from|in|at|with|who|looking|seeking|have|has|phone|mobile|number|contact|email|resume|biodata|cv|skills?|experience|years?|yrs?|city|location|electrician|developer|engineer|plumber|cleaner|driver|guard|nurse)\b|[,.;!?]|$)/i
  );
  if (explicitEn) {
    const candidate = cleanName(explicitEn[1]);
    const firstWord = candidate.split(/\s+/)[0]?.toLowerCase();
    if (candidate && !NON_NAME_WORDS.has(firstWord)) {
      return candidate;
    }
  }

  const explicitHi = str.match(/(?:मेरा\s+नाम)\s+([^\s,।!?]+(?:\s+[^\s,।!?]+){0,2}?)(?=\s+(?:है|और|से|में)|[,।!?]|$)/i);
  if (explicitHi) return explicitHi[1].replace(/[.,।!?]+$/, "").trim();

  const explicitMr = str.match(/(?:माझे\s+नाव)\s+([^\s,।!?]+(?:\s+[^\s,।!?]+){0,2}?)(?=\s+(?:आहे|आणि|पासून|मध्ये)|[,।!?]|$)/i);
  if (explicitMr) return explicitMr[1].replace(/[.,।!?]+$/, "").trim();

  if (expectedSlot === "name") {
    const cleaned = str
      .replace(/^(?:hi|hello|hey|namaste|sir|madam|okay|ok|yes|so|uh)[,\s]+/i, "")
      .replace(/^(?:it'?s|its|name\s+is|myself|i'?m|i\s+am)\s+/i, "")
      .replace(/[.,!?]+$/g, "")
      .trim();
    const words = cleaned.split(/\s+/).filter(Boolean);
    if (words.length >= 1 && words.length <= 4 && !/\d/.test(cleaned) && !NON_NAME_WORDS.has(words[0].toLowerCase())) {
      return cleanName(cleaned);
    }
  }
  return null;
}

const SPOKEN_DIGIT_WORDS = {
  zero: "0", oh: "0", one: "1", two: "2", three: "3", four: "4",
  five: "5", six: "6", seven: "7", eight: "8", nine: "9"
};

function extractPhoneDigits(text) {
  const normalizedWords = String(text || "")
    .toLowerCase()
    .replace(/\b(zero|oh|one|two|three|four|five|six|seven|eight|nine)\b/g, m => SPOKEN_DIGIT_WORDS[m]);
  const collapsed = normalizedWords.replace(/(\d)[\s-]+(?=\d)/g, "$1");
  const mobileMatch = collapsed.match(/(?:\+?91)?([6-9]\d{9})(?=\D|$)/);
  if (mobileMatch) {
    return { phone: `+91 ${mobileMatch[1]}`, incompleteDigits: null };
  }
  const anyDigits = collapsed.match(/\d{6,15}/);
  if (anyDigits) {
    const rawDigits = anyDigits[0].replace(/^91(?=\d{10}$)/, "");
    if (rawDigits.length >= 10 && rawDigits.length <= 12) {
      return { phone: `+91 ${rawDigits.slice(-10)}`, incompleteDigits: null };
    }
    return { phone: null, incompleteDigits: rawDigits };
  }
  return { phone: null, incompleteDigits: null };
}

function extractSkillsFromText(text, expectedSlot) {
  const str = String(text || "").trim();
  const found = [];

  for (const skill of KNOWN_SKILLS) {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(^|[^a-z0-9+#.])${escaped}(?=$|[^a-z0-9+#.])`, "i").test(str)) {
      if (!found.some(f => f.toLowerCase() === skill.toLowerCase())) {
        found.push(skill);
      }
    }
  }

  const explicitClause = str.match(/(?:skills\s*(?:are|include|:)|i\s+know|experienced\s+in|proficient\s+in|good\s+at|can\s+do)\s+([^.!?]+)/i);
  const rawListSource = explicitClause ? explicitClause[1] : (expectedSlot === "skills" ? str : "");

  if (rawListSource) {
    const cleanedSource = rawListSource
      .replace(/^(?:my\s+skills\s+are|i\s+know|i\s+can\s+do|i\s+have\s+skills\s+in|skills\s*[:\-]?)\s+/i, "")
      .replace(/[.!?]+$/, "");
    const parts = cleanedSource
      .split(/[,/&]|(?:\band\b)|(?:\baur\b)|(?:\bआणि\b)/i)
      .map(s => s.trim())
      .filter(s => s.length >= 2 && s.length <= 40 && !/^(?:etc|more|also|basic)$/i.test(s));

    for (const part of parts) {
      if (!found.some(f => f.toLowerCase() === part.toLowerCase())) {
        found.push(part);
      }
    }
  }

  return found;
}

const NOISE_FRAGMENT_RE = /^(?:i|i\s+am|i'm|im|am|me|my|mine|yes|yeah|yep|no|nope|ok|okay|hi|hello|hey|uh|um|ah|so|well|and|the|a|an|it|this|that|is)$/i;

/**
 * Extract clean structured resume fields and conversational commands from a free-form user message.
 */
export function extractResumeSlots(rawText, expectedSlot = null) {
  const text = String(rawText || "").trim();
  const cleanText = text.replace(/[.,!?]+$/g, "").trim();
  const lower = cleanText.toLowerCase();

  if (!cleanText) return { control: "empty", slots: {} };

  if (/^(?:cancel|stop|exit|quit|close resume|band karo|रद्द|बंद करा|थांबा)$/i.test(lower)) {
    return { control: "cancel", slots: {} };
  }
  if (/^(?:skip|next|pass|na|n\/a|none|no|nothing|nahi|छोड़ो|आगे|पुढे)$/i.test(lower)) {
    return { control: "skip", slots: {} };
  }
  if (expectedSlot && NOISE_FRAGMENT_RE.test(lower)) {
    return {
      control: "reask",
      reaskReason: `I caught only "${cleanText}". Please share your full ${expectedSlot.replace(/([A-Z])/g, " $1").toLowerCase()} (or say "skip").`,
      slots: {}
    };
  }

  const editMatch = cleanText.match(/^(?:change|edit|update)\s+(?:my\s+)?(name|phone|number|mobile|role|experience|skills|location|city|availability|shift|education|certification|portfolio)(?:\s+(?:to|as)\s+(.+))?$/i);
  if (editMatch) {
    const fieldMap = {
      name: "name",
      phone: "phone",
      number: "phone",
      mobile: "phone",
      role: "preferredRole",
      experience: "experienceYears",
      skills: "skills",
      location: "location",
      city: "location",
      availability: "availability",
      shift: "availability",
      education: "education",
      certification: "certification",
      portfolio: "portfolioUrl"
    };
    const targetField = fieldMap[editMatch[1].toLowerCase()];
    const inlineValue = (editMatch[2] || "").trim();
    if (!inlineValue) {
      return { control: "edit_prompt", editField: targetField, slots: {} };
    }
    const parsedInline = extractResumeSlots(inlineValue, targetField);
    if (Object.keys(parsedInline.slots).length === 0) {
      parsedInline.slots[targetField] = inlineValue;
    }
    return { control: "edit_value", editField: targetField, slots: parsedInline.slots };
  }

  const slots = {};

  // 1. Phone & Email (never save noisy surrounding STT words)
  const phoneExtraction = extractPhoneDigits(text);
  if (phoneExtraction.phone) {
    slots.phone = phoneExtraction.phone;
  } else if (expectedSlot === "phone" && phoneExtraction.incompleteDigits) {
    return {
      control: "reask",
      reaskReason: `I heard "${phoneExtraction.incompleteDigits}" (${phoneExtraction.incompleteDigits.length} digits). Please enter or speak a full 10-digit mobile number (or say "skip").`,
      slots: {}
    };
  } else if (expectedSlot === "phone" && !/@/.test(text)) {
    return {
      control: "reask",
      reaskReason: `I didn't catch a 10-digit phone number in "${text}". Please type or speak your 10-digit mobile number (or say "skip").`,
      slots: {}
    };
  }

  const emailMatch = text.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i);
  if (emailMatch) {
    slots.email = emailMatch[0];
  }

  // 2. Portfolio URL
  const urlMatch = text.match(/https?:\/\/\S+|(?:github\.com|linkedin\.com)\/\S+/i);
  if (urlMatch) {
    slots.portfolioUrl = urlMatch[0];
  }

  // 3. Experience Years
  const expMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:\+?\s*)?(?:years?|yrs?|साल|वर्ष)/i);
  const monthMatch = text.match(/(\d+)\s*(?:months?|महीने|महिने)/i);
  if (expMatch) {
    slots.experienceYears = expMatch[1];
  } else if (monthMatch) {
    const yrs = Math.max(0.5, Number((Number(monthMatch[1]) / 12).toFixed(1)));
    slots.experienceYears = String(yrs);
  } else if (/\bfresher\b|\bno\s+experience\b/i.test(lower)) {
    slots.experienceYears = "0";
  } else if (expectedSlot === "experienceYears") {
    const numOnly = text.match(/\b(\d+(?:\.\d+)?)\b/);
    if (numOnly) slots.experienceYears = numOnly[1];
  }

  // 4. Role & Category
  for (const item of ROLE_PATTERNS) {
    if (item.regex.test(text)) {
      slots.preferredRole = item.role;
      slots.category = item.category;
      break;
    }
  }
  const hasOtherSlotBeforeRole = Object.keys(slots).length > 0;
  if (!slots.preferredRole && !hasOtherSlotBeforeRole && expectedSlot === "preferredRole") {
    const cleanedRole = cleanRolePhrase(cleanText);
    if (cleanedRole && !NOISE_FRAGMENT_RE.test(cleanedRole)) {
      slots.preferredRole = toTitleCase(cleanedRole);
    }
  }

  // 5. Location
  const explicitLoc = cleanText.match(
    /(?:from|live\s+in|stay\s+in|based\s+in|located\s+in|city\s*(?:is|:)|location\s*(?:is|:)|work\s+in)\s+([A-Za-z][A-Za-z\s,-]{1,38}?)(?=\s*(?:,?\s*\b(?:i\s+|my\s+|with\b|and\b|looking\b|seeking\b|electrician|plumber|welder|carpenter|developer|engineer|cleaner|driver|guard|nurse|cnc|accountant|designer|fresher)\b|\s+(?:for|shift|experience|skills)\b|[.;!?]|$))/i
  );
  if (explicitLoc) {
    const loc = cleanLocationPhrase(explicitLoc[1]);
    if (
      loc &&
      !NOISE_FRAGMENT_RE.test(loc) &&
      !/^(?:india|immediate|morning|night)$/i.test(loc) &&
      !/\b(?:domain|field|sector|industry|category|role|logistic|logistics|software|construction|healthcare|hospitality|manufacturing|facility|freelance|general)\b/i.test(loc)
    ) {
      slots.location = toTitleCase(loc);
    }
  } else {
    const cityHit = KNOWN_CITIES.find(city => new RegExp(`\\b${city}\\b`, "i").test(lower));
    if (cityHit) {
      slots.location = toTitleCase(cityHit === "bangalore" ? "Bengaluru" : cityHit);
    } else if (expectedSlot === "location" && Object.keys(slots).length === 0) {
      const loc = cleanLocationPhrase(cleanText);
      if (loc && loc.length >= 2 && !NOISE_FRAGMENT_RE.test(loc)) {
        slots.location = toTitleCase(loc);
      }
    }
  }

  // 6. Availability / Shift (only fall back when user didn't explicitly supply a different slot like "Location is Pune.")
  if (/\b(?:morning|day\s*shift|night\s*shift|evening|full[\s-]?day|full[\s-]?time|part[\s-]?time|immediate(?:ly)?|rotational|shift|24\/7|weekdays|weekends|flexible)\b|सुबह|रात|तुरंत|सकाळ|रात्र/i.test(cleanText)) {
    if (expectedSlot === "availability" && Object.keys(slots).length === 0) {
      slots.availability = cleanText.replace(/^(?:i\s+am\s+available\s+(?:for|in)\s+|shift\s*[:\-]?\s*)/i, "").trim();
    } else if (/night/i.test(lower)) {
      slots.availability = "Night Shift";
    } else if (/morning|day/i.test(lower)) {
      slots.availability = "Morning / Day Shift";
    } else if (/immediate/i.test(lower)) {
      slots.availability = "Immediate";
    } else if (/full/i.test(lower)) {
      slots.availability = "Full-Time";
    } else if (/part/i.test(lower)) {
      slots.availability = "Part-Time";
    }
  } else if (expectedSlot === "availability" && Object.keys(slots).length === 0) {
    const availClean = cleanText.replace(/^(?:i\s+am\s+available\s+(?:for|in)\s+|shift\s*[:\-]?\s*)/i, "").trim();
    if (availClean && !NOISE_FRAGMENT_RE.test(availClean)) {
      slots.availability = availClean;
    }
  }

  // 7. Name
  const parsedName = extractName(cleanText, Object.keys(slots).length === 0 ? expectedSlot : null);
  if (parsedName) {
    slots.name = parsedName;
  }

  // 8. Skills
  const parsedSkills = extractSkillsFromText(cleanText, Object.keys(slots).length === 0 ? expectedSlot : null);
  if (parsedSkills.length > 0) {
    slots.skills = parsedSkills;
  }

  // 9. Education, Certification, Previous Jobs, Languages & Achievements
  if (/\b(?:b\.?tech|b\.?e\.?|bca|mca|b\.?sc|m\.?sc|b\.?com|mba|diploma|iti|12th|10th|graduate|degree)\b/i.test(cleanText) || (expectedSlot === "education" && Object.keys(slots).length === 0)) {
    const eduClean = cleanText.replace(/^(?:my\s+(?:education|degree|qualification)\s+is\s+|i\s+(?:studied|completed|did)\s+)/i, "").trim();
    if (eduClean && !NOISE_FRAGMENT_RE.test(eduClean)) slots.education = eduClean;
  }
  if (/\b(?:license|certificate|certified|iti|psara|ncvt|wireman|first\s+aid|safety training)\b/i.test(cleanText) || (expectedSlot === "certification" && Object.keys(slots).length === 0)) {
    const certClean = cleanText.replace(/^(?:i\s+have\s+(?:a|an)?\s+|certification\s*[:\-]?\s*)/i, "").trim();
    if (certClean && !NOISE_FRAGMENT_RE.test(certClean)) slots.certification = certClean;
  }

  const spokenLangHits = ["english", "hindi", "marathi", "tamil", "telugu", "kannada", "gujarati", "bengali", "punjabi", "urdu", "हिंदी", "मराठी", "अंग्रेजी"]
    .filter(l => lower.includes(l));
  if (spokenLangHits.length > 0 || (expectedSlot === "languages" && Object.keys(slots).length === 0)) {
    if (spokenLangHits.length > 0) {
      slots.languages = spokenLangHits.map(l => toTitleCase(l === "हिंदी" ? "Hindi" : l === "मराठी" ? "Marathi" : l === "अंग्रेजी" ? "English" : l));
    } else if (!NOISE_FRAGMENT_RE.test(cleanText)) {
      slots.languages = cleanText.split(/[,;&]+/).map(s => s.trim()).filter(Boolean);
    }
  }

  if (/\b(?:worked at|previous job|previously worked|house wiring|repairing switches|experience at|company)\b/i.test(lower) || (expectedSlot === "previousJobs" && Object.keys(slots).length === 0)) {
    const prevClean = cleanText.replace(/^(?:i\s+(?:have\s+)?worked\s+(?:at|in|on|as)\s+|previous\s+jobs?\s*[:\-]?\s*)/i, "").trim();
    if (prevClean && !NOISE_FRAGMENT_RE.test(prevClean)) {
      slots.previousJobs = prevClean;
    }
  }

  if (/\b(?:award|prize|best employee|zero incident|appreciation|achieved|recognition)\b/i.test(lower) || (expectedSlot === "achievements" && Object.keys(slots).length === 0)) {
    const achClean = cleanText.replace(/^(?:my\s+achievements?\s*(?:are|is)?\s*[:\-]?\s*)/i, "").trim();
    if (achClean && !NOISE_FRAGMENT_RE.test(achClean)) {
      slots.achievements = achClean;
    }
  }

  // 10. Ask user to clarify if expectedSlot could not be extracted cleanly and no other slot was found
  if (expectedSlot && Object.keys(slots).length === 0) {
    return {
      control: "reask",
      reaskReason: `I couldn't clearly extract your ${expectedSlot.replace(/([A-Z])/g, " $1").toLowerCase()} from "${cleanText}". Please try again cleanly (or say "skip").`,
      slots: {}
    };
  }

  return { control: "data", slots };
}

/**
 * Determine which resume fields are still missing based on the active profile type.
 */
export function getNextMissingResumeSlot(resumeData = {}) {
  const profileType = getCategoryProfileType(resumeData.category || "general", resumeData.preferredRole || "");
  const steps = RESUME_FLOW_STEPS[profileType] || RESUME_FLOW_STEPS.general;
  const skipped = resumeData._skipped || {};

  const isFilled = (key) => {
    if (skipped[key]) return true;
    const val = resumeData[key];
    if (Array.isArray(val)) return val.length > 0;
    return val !== undefined && val !== null && String(val).trim() !== "";
  };

  const nextStep = steps.find(step => !isFilled(step.key)) || null;
  const filledCount = steps.filter(step => isFilled(step.key)).length;

  return {
    profileType,
    steps,
    nextStep,
    filledCount,
    totalCount: steps.length
  };
}

const INTERVIEW_RUBRIC = {
  cleaner: [
    { key: "ppe", check: /glove|mask|goggle|boot|ppe|safety|हाथ|मास्क|सुरक्षा/i, probe: "What personal protective equipment (PPE) do you wear when handling cleaning chemicals?" },
    { key: "dilution", check: /dilut|label|ventilat|mix|chemical|रसायन|मिश्रण/i, probe: "How do you check chemical dilution ratios and keep areas safe for staff?" },
    { key: "signage", check: /wet floor|sign|caution|barricad|board|चेतावनी/i, probe: "How do you alert people to wet floors in high-traffic lobbies?" }
  ],
  electrician: [
    { key: "isolation", check: /breaker|isolat|loto|lockout|turn off|switch off|main|बंद|ब्रेकर/i, probe: "Before opening a live panel, how do you isolate power and lock out the breaker?" },
    { key: "testing", check: /multimeter|tester|zero voltage|clamp|insulat|earth|test|मीटर|अर्थ/i, probe: "How do you test for zero voltage or insulation leakage before touching conductors?" },
    { key: "ppe", check: /insulat|glove|shoe|boot|ppe|helmet|safety|दस्ताने|सुरक्षा/i, probe: "Which insulated tools and PPE are mandatory when servicing a 3-phase board?" }
  ],
  security_guard: [
    { key: "verify", check: /id|badge|pass|register|log|verify|visitor|पहचान|पास/i, probe: "How do you verify a visitor and record entry when someone has no ID badge?" },
    { key: "calm", check: /calm|polite|firm|escalat|supervisor|de-escalat|शांत|वरिष्ठ/i, probe: "How do you stay calm yet firm and escalate if a visitor gets aggressive?" },
    { key: "emergency", check: /alarm|fire|evacuat|cctv|control room|extinguisher|आग|अलार्म/i, probe: "Who do you notify first and how do you guide evacuation during an emergency alarm?" }
  ],
  delivery_executive: [
    { key: "route", check: /route|map|gps|cluster|sequence|priority|traffic|रूट|मैप/i, probe: "How do you group stops by area or priority time windows before leaving the hub?" },
    { key: "otp", check: /otp|call|customer|reattempt|hub|photo|proof|ओटीपी|कॉल/i, probe: "If a customer doesn't answer for an OTP delivery, what exact steps do you follow?" }
  ],
  developer: [
    { key: "errors", check: /error|try|catch|retry|loading|validation|fallback|timeout|एपीआई/i, probe: "How do you handle API failures, loading states, and validation cleanly in production?" },
    { key: "perf", check: /index|cache|memo|query|paginat|pool|debounce|optimi|इंडेक्स|कैश/i, probe: "What indexing, caching, or query optimization technique did you use to improve speed?" },
    { key: "testing", check: /test|vitest|jest|unit|integration|ci|log|टेस्ट/i, probe: "How do you write automated tests or logging to verify your fix does not regress?" }
  ],
  nurse: [
    { key: "triage", check: /vital|bp|pulse|oxygen|airway|bleed|triage|assess|नाड़ी|सांस/i, probe: "Which vitals or emergency ABC checks (airway, breathing, bleeding) do you assess first?" },
    { key: "protocol", check: /sterile|glove|cool water|dressing|doctor|ambulance|refer|bandage|पट्टी/i, probe: "When do you stabilize on-site versus immediately escalating to a doctor or hospital?" }
  ]
};

/**
 * Evaluate an interview response, detect missing domain concepts, and build a targeted follow-up or next stage prompt.
 */
export function evaluateInterviewTurn({
  role = "cleaner",
  questionIndex = 0,
  askedFollowUp = false,
  answer = "",
  lang = "en",
  jobContext = null
}) {
  const trimmed = String(answer || "").trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
  const resolvedRole = role || (jobContext ? getRoleKeyFromText(`${jobContext.title} ${(jobContext.skillsRequired || []).join(" ")}`) : "cleaner");
  const rubric = INTERVIEW_RUBRIC[resolvedRole] || INTERVIEW_RUBRIC.cleaner;

  const matched = rubric.filter(r => r.check.test(trimmed));
  const missing = rubric.filter(r => !r.check.test(trimmed));

  // Include job-specific required skills if practicing for a real job
  const jobSkills = Array.isArray(jobContext?.skillsRequired) ? jobContext.skillsRequired : [];
  const matchedJobSkills = jobSkills.filter(sk => trimmed.toLowerCase().includes(String(sk).toLowerCase()));

  const conceptScore = rubric.length > 0 ? (matched.length / rubric.length) * 30 : 15;
  const skillBoost = jobSkills.length > 0 ? Math.min(12, matchedJobSkills.length * 6) : 0;

  const relevance = words < 4
    ? 45
    : Math.min(97, Math.max(55, Math.round(54 + conceptScore + skillBoost + Math.min(12, words / 2))));
  const completeness = words < 4
    ? 40
    : Math.min(97, Math.max(50, Math.round(46 + Math.min(30, words * 1.8) + conceptScore * 0.7)));
  const structure = words < 5
    ? 45
    : Math.min(95, Math.max(55, Math.round(60 + (/[,.]|first|then|finally|after|before|because/i.test(trimmed) ? 18 : 6) + Math.min(12, words / 2))));
  const overallScore = Math.round((relevance + completeness + structure) / 3);

  const shouldFollowUp = !askedFollowUp && (words < 10 || missing.length > 0);
  const rawFollowUp = shouldFollowUp
    ? (missing[0]?.probe || "Could you share a specific real-world example or safety verification step from your work?")
    : null;
  const followUpQuestion = rawFollowUp
    ? (lang === "hi"
      ? `क्या आप अपने काम का एक ठोस उदाहरण या सुरक्षा जांच प्रक्रिया (${missing[0]?.key || "सुरक्षा"}) बता सकते हैं?`
      : lang === "mr"
        ? `तुम्ही तुमच्या कामाचे एक प्रत्यक्ष उदाहरण किंवा सुरक्षा तपासणी पद्धत (${missing[0]?.key || "सुरक्षा"}) सांगू शकता का?`
        : rawFollowUp)
    : null;

  const pool = INTERVIEW_QUESTIONS_POOL[resolvedRole] || INTERVIEW_QUESTIONS_POOL.cleaner;
  const nextQuestionIndex = shouldFollowUp ? questionIndex : questionIndex + 1;
  const totalQuestions = Math.min(3, pool.length);
  const isRoundComplete = !shouldFollowUp && nextQuestionIndex >= totalQuestions;

  const nextQObj = !isRoundComplete && !shouldFollowUp ? pool[nextQuestionIndex] : null;
  const nextQuestionText = nextQObj
    ? (lang === "hi" ? nextQObj.questionHi : lang === "mr" ? nextQObj.questionMr : nextQObj.questionEn)
    : null;

  const roleDisplay = resolvedRole.replaceAll("_", " ");
  const strengths = words < 5
    ? (lang === "hi"
      ? "आपने उत्तर शुरू किया—अब अपने काम के चरण और उपयोग किए जाने वाले उपकरण भी बताएं।"
      : lang === "mr"
        ? "तुम्ही उत्तर सुरू केले—आता कामाचे टप्पे आणि वापरलेली साधनेही सांगा."
        : "You started responding—add concrete steps and tools you use on the job.")
    : matched.length > 0 || matchedJobSkills.length > 0
      ? (lang === "hi"
        ? `${roleDisplay} के मुख्य अभ्यास शामिल किए गए (${[...matched.map(m => m.key), ...matchedJobSkills].slice(0, 3).join(", ")})।`
        : lang === "mr"
          ? `${roleDisplay} मधील महत्त्वाची कार्यपद्धती स्पष्ट केली (${[...matched.map(m => m.key), ...matchedJobSkills].slice(0, 3).join(", ")}).`
          : `Covered key ${roleDisplay} practices (${[...matched.map(m => m.key), ...matchedJobSkills].slice(0, 3).join(", ")}).`)
      : (lang === "hi"
        ? `${roleDisplay} के लिए स्पष्ट और प्रासंगिक उत्तर।`
        : lang === "mr"
          ? `${roleDisplay} साठी स्पष्ट आणि योग्य उत्तर.`
          : `Clear explanation for ${roleDisplay}.`);

  const tips = missing.length > 0
    ? (lang === "hi"
      ? `अपने उत्तर में सुरक्षा या जांच चरण (${missing[0].key}) को स्पष्ट रूप से शामिल करें।`
      : lang === "mr"
        ? `तुमच्या उत्तरात सुरक्षा किंवा तपासणीचे टप्पे (${missing[0].key}) स्पष्टपणे नमूद करा.`
        : `Mention ${missing[0].key} steps explicitly: ${missing[0].probe}`)
    : (lang === "hi"
      ? "बहुत अच्छा व्यावहारिक उत्तर! परिणाम और सुरक्षा जांच का उल्लेख जारी रखें।"
      : lang === "mr"
        ? "उत्कृष्ट व्यावहारिक उत्तर! कामाचे परिणाम आणि सुरक्षा तपासणी सांगत रहा."
        : "Strong practical answer! Keep giving measurable outcomes or safety verification checks.");

  return {
    role: resolvedRole,
    evaluation: {
      overallScore,
      relevance,
      completeness,
      structure,
      strengths,
      tips
    },
    shouldFollowUp,
    followUpQuestion,
    nextQuestionIndex,
    totalQuestions,
    nextQuestionText,
    isRoundComplete
  };
}
