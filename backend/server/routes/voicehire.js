import { requestSchemas } from "../validation.js";

export default async function voiceHireRoutes(app) {
  app.post("/voicehire/chat", {
    config: { rateLimit: { max: 20, timeWindow: "1 minute" }, zod: { body: requestSchemas.voiceHireChatBody } }
  }, async (request, fastifyReply) => {

      const body = request.body;
      const { message = "", role = "worker", mode = "help", language = "en-IN", history = [] } = body;

      // 1. Fetch real live database snapshot for context-aware RAG
      const [liveJobs, liveWorkers, liveAttendance] = await Promise.all([
        app.repository.getJobs(),
        app.repository.getWorkers(),
        app.repository.getAttendance()
      ]);

      const jobsSummary = (liveJobs || []).slice(0, 10).map(j =>
        `- ${j.title} in ${j.location} | Category: ${j.category} | Daily Wage: ₹${j.wageDaily || j.dailyWage || j.wage} | Quota: ${j.openings || j.quota || 1} openings`
      ).join("\n");

      const workersCount = (liveWorkers || []).length;
      const totalJobsCount = (liveJobs || []).length;

      // 2. Check for real Cloud LLM (Gemini / OpenAI) via environment variables
      const geminiKey = process.env.GEMINI_API_KEY;

      if (geminiKey) {
        try {
          const sysInstruction = `You are VoiceHire AI, an intelligent, empathetic, voice-first career and operations assistant for an enterprise B2B gig workforce platform.
You support 10 workforce categories: General Workforce (sanitation/helpers), Facility Management (security/maintenance), Construction & Trades (electricians/plumbers), Manufacturing (CNC operators/technicians), Logistics (delivery/warehouse), Hospitality, Healthcare (nurses/aides), IT/Software, Professional/Corporate, and Freelance/Creative.

Current live platform stats:
- Total active job requisitions: ${totalJobsCount}
- Registered talent associates: ${workersCount}
Sample Active Jobs in Database right now:
${jobsSummary}

User Role: ${role} | Current Mode: ${mode}
Requested Language: ${language} (support English, Hindi, and Marathi naturally).

Guidelines:
1. Respond concisely in 1-3 natural conversational sentences (ideal for text-to-speech voice playback).
2. Use respectful, dignified terminology (e.g. "Sanitation & Hygiene Associate", "Operations Support Associate", "Talent Associate").
3. When the user asks about available jobs, quote real jobs and daily wage rates from the database above.
4. If the user's intent is to take an action, append an actionable command tag at the very end of your response:
   - Filter category: [ACTION:FILTER_CATEGORY:<category>] (e.g. general, facility, construction, manufacturing, logistics, hospitality, healthcare, it, corporate, freelance)
   - Open post job: [ACTION:OPEN_MODAL:post_job]
   - Open register worker: [ACTION:OPEN_MODAL:register_worker]
   - Switch role view: [ACTION:NAVIGATE_ROLE:<worker|business|admin|matching>]
   - Start interview practice: [ACTION:SET_MODE:interview]
   - Start resume builder: [ACTION:SET_MODE:resume]
`;

          // Format multi-turn conversation history for Gemini API
          const formattedContents = [];
          if (Array.isArray(history) && history.length > 0) {
            const recentHistory = history.slice(-6); // last 6 turns
            for (const item of recentHistory) {
              const itemRole = item.sender === "user" ? "user" : "model";
              formattedContents.push({
                role: itemRole,
                parts: [{ text: item.text }]
              });
            }
          }
          formattedContents.push({
            role: "user",
            parts: [{ text: message }]
          });

          // Call Google Gemini API (tries 2.0-flash, falls back to 1.5-flash)
          const modelName = process.env.GEMINI_MODEL || "gemini-2.0-flash";
          const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${geminiKey}`;

          let geminiRes = await fetch(geminiUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: sysInstruction }] },
              contents: formattedContents,
              generationConfig: {
                temperature: 0.6,
                maxOutputTokens: 250
              }
            })
          });

          // Fallback to gemini-1.5-flash if 2.0-flash returned error
          if (!geminiRes.ok) {
            geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [
                  { role: "user", parts: [{ text: `${sysInstruction}\n\nUser message: ${message}` }] }
                ]
              })
            });
          }

          if (geminiRes.ok) {
            const gemData = await geminiRes.json();
            const rawReply = gemData.candidates?.[0]?.content?.parts?.[0]?.text || "";

            // Extract any [ACTION:...] tag
            const actionMatch = rawReply.match(/\[ACTION:([A-Z_]+)(?::([^\]]+))?\]/);
            const cleanReply = rawReply.replace(/\[ACTION:[^\]]+\]/g, "").trim();
            const action = actionMatch ? { type: actionMatch[1], payload: actionMatch[2] || null } : null;

            return fastifyReply.code(200).send( {
              success: true,
              reply: cleanReply,
              action,
              source: "gemini-live-rag",
              language
            });
          }
        } catch (e) {
          console.warn("[VoiceHire AI] Gemini call failed, falling back to smart local RAG engine:", e.message);
        }
      }

      // 3. Dynamic Smart Local RAG Search Engine (Offline / Zero-Key)
      // Searches real database records and categories dynamically
      const isHindi = language.startsWith("hi");
      const isMarathi = language.startsWith("mr");
      const lower = message.toLowerCase();

      let reply = "";
      let action = null;

      // Category / Skill keyword mapping to real database categories
      const categoryMap = [
        { cat: "construction", keys: ["electrician", "plumber", "carpenter", "mason", "welder", "wiring", "इलेक्ट्रीशियन", "प्लंबर"] },
        { cat: "general", keys: ["cleaner", "cleaning", "sanitation", "helper", "operations support", "office boy", "सफाई", "सहायक", "झाडू"] },
        { cat: "facility", keys: ["security", "guard", "maintenance", "surveillance", "सुरक्षा", "गार्ड"] },
        { cat: "manufacturing", keys: ["cnc", "operator", "lathe", "plant", "technician", "ऑपरेटर"] },
        { cat: "logistics", keys: ["delivery", "driver", "warehouse", "loader", "ड्राइवर", "डिलीवरी"] },
        { cat: "hospitality", keys: ["chef", "cook", "steward", "hotel", "kitchen", "शेफ", "खाना"] },
        { cat: "healthcare", keys: ["nurse", "lab", "clinic", "hospital", "patient", "नर्स", "केयर"] },
        { cat: "it", keys: ["developer", "software", "coder", "react", "python", "frontend", "backend", "डेवलपर"] },
        { cat: "corporate", keys: ["accountant", "hr", "finance", "gst", "खाता"] },
        { cat: "freelance", keys: ["designer", "ui", "ux", "content", "copywriter", "डिज़ाइनर"] }
      ];

      // Check for navigation / action intent
      if (lower.includes("post a job") || lower.includes("new gig") || lower.includes("hire worker") || lower.includes("नौकरी पोस्ट")) {
        action = { type: "OPEN_MODAL", payload: "post_job" };
        reply = isHindi
          ? "मैंने आपके लिए नया जॉब रिक्विजिशन फॉर्म खोल दिया है। आप अपनी आवश्यकता और दैनिक मजदूरी दर्ज कर सकते हैं।"
          : isMarathi
            ? "मी नवीन नोकरी नोंदणी फॉर्म उघडला आहे. तुम्ही कामाची माहिती आणि रोजंदारी भरू शकता."
            : "I have opened the Workforce Requisition modal for you. Define your worker headcount and daily wage.";
      } else if (lower.includes("register") || lower.includes("join") || lower.includes("new worker") || lower.includes("पंजीकरण")) {
        action = { type: "OPEN_MODAL", payload: "register_worker" };
        reply = isHindi
          ? "टैलेंट ऑनबोर्डिंग फॉर्म खोल दिया गया है। या फिर आप बोलकर 'बायोडाटा बनाएं' कह सकते हैं!"
          : isMarathi
            ? "टॅलेंट ऑनबोर्डिंग फॉर्म उघडला आहे. किंवा तुम्ही बोलून 'बायोडाटा तयार करा' देखील म्हणू शकता!"
            : "Opened the Talent Registration window for you. You can also say 'Create my resume' to build it with voice!";
      } else if (lower.includes("resume") || lower.includes("बायोडाटा") || lower.includes("रेज़्युमे") || lower.includes("cv")) {
        action = { type: "SET_MODE", payload: "resume" };
        reply = isHindi
          ? "मैं आपका बायोडाटा बोलकर तैयार करने में मदद करूँगा। आइए शुरू करें—सबसे पहले आपका पूरा नाम क्या है?"
          : isMarathi
            ? "मी तुमचा बायोडाटा तयार करण्यास मदत करतो. सुरुवात करूया—तुमचे पूर्ण नाव काय आहे?"
            : "I can help you build your verified resume step-by-step. Let's begin—what is your full name?";
      } else if (lower.includes("interview") || lower.includes("इंटरव्यू") || lower.includes("मुलाखत") || lower.includes("practice")) {
        action = { type: "SET_MODE", payload: "interview" };
        reply = isHindi
          ? "इंटरव्यू अभ्यास मोड सक्रिय है! आप अपने पद के अनुसार प्रश्न चुनकर बोलकर उत्तर दे सकते हैं।"
          : isMarathi
            ? "मुलाखत सराव मोड सुरू झाला आहे! तुम्ही तुमचे पद निवडून बोलून उत्तर देऊ शकता."
            : "Interview Practice Mode activated! Select your target job category and answer questions with your voice.";
      } else {
        // Match specific job category queries dynamically against real database
        const matchedCat = categoryMap.find(item => item.keys.some(k => lower.includes(k)));
        if (matchedCat) {
          action = { type: "FILTER_CATEGORY", payload: matchedCat.cat };
          const matchingJobs = (liveJobs || []).filter(j => j.category === matchedCat.cat);

          if (matchingJobs.length > 0) {
            const topJob = matchingJobs[0];
            const avgWage = Math.round(matchingJobs.reduce((acc, cur) => acc + (cur.wageDaily || cur.dailyWage || 800), 0) / matchingJobs.length);
            reply = isHindi
              ? `प्लेटफ़ॉर्म पर ${matchedCat.cat} श्रेणी में ${matchingJobs.length} सक्रिय अवसर उपलब्ध हैं, जैसे "${topJob.title}" (${topJob.location})। औसत मजदूरी ₹${avgWage}/दिन है। मैंने आपके लिए सूची फ़िल्टर कर दी है।`
              : isMarathi
                ? `प्लॅटफॉर्मवर ${matchedCat.cat} विभागात ${matchingJobs.length} कामे उपलब्ध आहेत. उदा. "${topJob.title}"। सरासरी रोजंदारी ₹${avgWage}/दिवस आहे.`
                : `Found ${matchingJobs.length} active requisitions in ${matchedCat.cat}, such as "${topJob.title}" in ${topJob.location} with average daily wages of ₹${avgWage}/day. I have filtered the view for you.`;
          } else {
            reply = isHindi
              ? `फिलहाल ${matchedCat.cat} श्रेणी में नई रिक्तियां जल्द आने वाली हैं। आप अपना बायोडाटा रजिस्टर कर सकते हैं ताकि कंपनी सीधे आपसे संपर्क कर सके।`
              : `Currently ${matchedCat.cat} has 0 open quotas, but new requisitions are updated daily. Register your profile to get instant matches!`;
          }
        } else if (lower.includes("wage") || lower.includes("attendance") || lower.includes("हाजिरी") || lower.includes("पगार") || lower.includes("मजदूरी") || lower.includes("escrow")) {
          const totalLogged = (liveAttendance || []).length;
          reply = isHindi
            ? `सिस्टम में अब तक ${totalLogged} हाजिरी रिकॉर्ड्स सुरक्षित हैं। प्रत्येक शिफ्ट पूरी होने पर स्मार्ट अनुबंध के तहत एस्क्रो से सीधा भुगतान रिलीज होता है।`
            : isMarathi
              ? `सिस्टममध्ये ${totalLogged} हजेरी नोंदी आहेत. शिफ्ट संपल्यावर थेट एस्क्रोमधून सुरक्षित मोबदला मिळतो.`
              : `There are currently ${totalLogged} verified attendance records in the system. Smart contracts automatically release milestone escrow upon supervisor check-out.`;
        } else if (lower.includes("how") || lower.includes("help") || lower.includes("क्या") || lower.includes("कसे") || lower.includes("who")) {
          reply = isHindi
            ? `मैं VoiceHire AI हूँ—आपका बुद्धिमान कार्यबल सहायक। आप मुझसे किसी भी श्रेणी की नौकरियां ढूंढने (जैसे इलेक्ट्रीशियन, सफाई सहयोगी, ड्राइवर), बायोडाटा बनाने या इंटरव्यू अभ्यास के लिए कह सकते हैं!`
            : isMarathi
              ? `मी VoiceHire AI आहे—तुमचा स्मार्ट कार्यबल सहाय्यक. तुम्ही नोकरी शोधणे, बायोडाटा तयार करणे किंवा मुलाखत सरावासाठी मला विचारू शकता!`
              : `I am VoiceHire AI, your autonomous career assistant. You can ask me to search active jobs across 10 categories, check wage rates, build an A4 resume, or practice interview questions!`;
        } else {
          // Dynamic conversational overview of current database state
          reply = isHindi
            ? `नमस्ते! हमारे प्लेटफ़ॉर्म पर इस समय ${totalJobsCount} सक्रिय नौकरियां और ${workersCount} सत्यापित कारीगर उपलब्ध हैं। आप मुझसे किसी भी काम (इलेक्ट्रीशियन, ड्राइवर, सहयोगी) के बारे में पूछ सकते हैं!`
            : isMarathi
              ? `नमस्कार! आपल्या प्लॅटफॉर्मवर सध्या ${totalJobsCount} सक्रिय नोकऱ्या आणि ${workersCount} कामगार नोंदणीकृत आहेत. मला कोणतेही काम विचारू शकता!`
              : `Hello! We have ${totalJobsCount} active job requisitions and ${workersCount} verified talent associates on the platform. Try asking: "Show me electrician jobs", "What is the daily wage for drivers?", or "Help me build my resume"!`;
        }
      }

      return fastifyReply.code(200).send( {
        success: true,
        reply,
        action,
        source: "smart-local-rag",
        language
      });
    
  });

  app.post("/voicehire/save-resume", {
    config: { rateLimit: { max: 20, timeWindow: "1 minute" }, zod: { body: requestSchemas.voiceHireResumeBody } }
  }, async (request, reply) => {

      const body = request.body;
      const { workerId, resumeData } = body;
      const updated = await app.repository.updateWorkerResume(workerId, resumeData);
      return reply.code(200).send( {
        success: true,
        message: "Resume saved successfully to worker profile",
        data: updated
      });
    
  });

  app.post("/voicehire/interview-evaluate", {
    config: { rateLimit: { max: 20, timeWindow: "1 minute" }, zod: { body: requestSchemas.interviewEvaluateBody } }
  }, async (request, reply) => {

      const body = request.body;
      const { role = "cleaner", question = "", answer = "" } = body;

      const geminiKey = process.env.GEMINI_API_KEY;
      if (geminiKey && answer && answer.trim().length > 10) {
        try {
          const evalPrompt = `You are an expert HR and workforce interviewer assessing a candidate for the role: "${role}".
Question asked: "${question}"
Candidate's spoken answer: "${answer}"

Evaluate the answer objectively on a scale of 0-100:
1. Relevance (does it answer the question directly?)
2. Completeness (did they explain their approach/skills?)
3. Structure (is the response logical and coherent?)

Provide your response in strictly valid JSON format with these exact keys:
{
  "overallScore": number (0-100),
  "relevance": number (0-100),
  "completeness": number (0-100),
  "structure": number (0-100),
  "strengths": string (1 concise sentence highlighting what they did well),
  "tips": string (1 actionable tip to improve further)
}`;

          const geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: evalPrompt }] }],
              generationConfig: { responseMimeType: "application/json", temperature: 0.2 }
            })
          });

          if (geminiRes.ok) {
            const gemData = await geminiRes.json();
            const rawJson = gemData.candidates?.[0]?.content?.parts?.[0]?.text;
            if (rawJson) {
              const parsed = JSON.parse(rawJson);
              return reply.code(200).send( {
                success: true,
                evaluation: parsed,
                source: "gemini-evaluator"
              });
            }
          }
        } catch (e) {
          console.warn("[VoiceHire AI] Gemini interview evaluation failed, using local evaluator:", e.message);
        }
      }

      // Local heuristic evaluator fallback
      const words = (answer || "").split(" ").filter(Boolean).length;
      const relevance = Math.min(95, Math.max(65, 70 + Math.min(15, words * 1.5)));
      const completeness = Math.min(96, Math.max(60, 60 + Math.min(25, words * 2)));
      const structure = Math.min(92, Math.max(65, 75 + (answer.includes(",") ? 10 : 0)));
      const overallScore = Math.round((relevance + completeness + structure) / 3);

      return reply.code(200).send( {
        success: true,
        evaluation: {
          overallScore,
          relevance,
          completeness,
          structure,
          strengths: `Clear practical grasp of duties demonstrated for ${role}.`,
          tips: `Reference personal adherence to workplace safety standards or verification steps to elevate your score.`
        },
        source: "local-evaluator"
      });
    
  });

}
