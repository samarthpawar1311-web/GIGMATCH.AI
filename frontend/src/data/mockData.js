// Central Mock Data Store for AI-Powered Multi-Category B2B Gig Workforce Platform
// Covers all 10 Workforce Categories, Multi-Worker Job Requisitions, Attendance, and Kanban Pipeline

export const initialJobs = [
  {
    id: "GIG-2026-891",
    title: "Full-Stack React & Node Gig Worker",
    categoryId: "it_software",
    subcategoryId: "web_developer",
    company: "Acrobyte Technologies Pvt Ltd",
    wageType: "Monthly Stipend",
    stipend: "₹25,000 / month",
    requiredCount: 2,
    hiredCount: 1,
    duration: "3 Months",
    location: "Bengaluru (Hybrid / Remote)",
    experienceRequired: "1 - 2 Years",
    skillsRequired: ["React.js", "TypeScript", "REST APIs", "PostgreSQL", "Git Workflow"],
    candidatesCount: 42,
    shift: "Day Shift (9 AM - 6 PM)",
    status: "Active Hiring",
    description: "Develop REST API endpoints, integrate responsive UI dashboards, and optimize database queries for our enterprise B2B platform.",
    attachments: [
      { name: "Frontend_Architecture_Spec_v2.pdf", size: "1.8 MB", type: "application/pdf" },
      { name: "API_Endpoints_Schema.json", size: "245 KB", type: "application/json" }
    ]
  },
  {
    id: "GIG-2026-702",
    title: "Commercial Facility Sanitation & Operations Crew",
    categoryId: "general",
    subcategoryId: "cleaner",
    company: "MetroCorp Facility Services",
    wageType: "Daily Wage",
    stipend: "₹750 / day",
    requiredCount: 8,
    hiredCount: 3,
    duration: "1 Month (Renewable)",
    location: "Whitefield, Bengaluru",
    experienceRequired: "0 - 1 Year",
    skillsRequired: ["Deep Cleaning", "Sanitization", "Waste Disposal", "Floor Care"],
    candidatesCount: 24,
    shift: "Morning Shift (6 AM - 2 PM)",
    status: "Active Hiring",
    description: "Daily automated scrubbing, chemical sanitization, and high-traffic area maintenance across 4 tech park towers.",
    attachments: [
      { name: "Safety_Checklist_SOP.pdf", size: "512 KB", type: "application/pdf" }
    ]
  },
  {
    id: "GIG-2026-515",
    title: "Licensed Industrial Electricians & Wiremen",
    categoryId: "construction",
    subcategoryId: "electrician",
    company: "BuildCon Infra Projects Ltd",
    wageType: "Daily Wage",
    stipend: "₹1,100 / day",
    requiredCount: 5,
    hiredCount: 2,
    duration: "45 Days",
    location: "Peenya Industrial Area, Bengaluru",
    experienceRequired: "2+ Years",
    skillsRequired: ["Wiring & Conduit", "Circuit Breakers", "3-Phase Power", "ITI Certified", "Safety PPE"],
    candidatesCount: 19,
    shift: "General Shift (8 AM - 5 PM)",
    status: "Active Hiring",
    description: "Main panel terminations, cable tray dressing, and motor control center installation for new plant extension.",
    attachments: [
      { name: "SLD_Wiring_Schematics.pdf", size: "3.2 MB", type: "application/pdf" }
    ]
  },
  {
    id: "GIG-2026-640",
    title: "E-Commerce Last-Mile Delivery Executives",
    categoryId: "logistics",
    subcategoryId: "delivery_executive",
    company: "FastTrack Logistics Pvt Ltd",
    wageType: "Daily Wage",
    stipend: "₹850 / day + Fuel",
    requiredCount: 15,
    hiredCount: 7,
    duration: "3 Months (Festival Peak)",
    location: "Koramangala & HSR, Bengaluru",
    experienceRequired: "Fresher / 6 Months",
    skillsRequired: ["Route Navigation", "Two-Wheeler License", "Package Handling", "Smartphone App", "Customer Service"],
    candidatesCount: 38,
    shift: "Rotational Shifts (7 AM - 4 PM / 12 PM - 9 PM)",
    status: "Active Hiring",
    description: "Dispatch and delivery of 45-60 parcels daily in allocated pin codes using Android logistics app.",
    attachments: []
  },
  {
    id: "GIG-2026-310",
    title: "Campus Security Guards & CCTV Operators",
    categoryId: "facility",
    subcategoryId: "security_guard",
    company: "SecureShield Force India",
    wageType: "Monthly Stipend",
    stipend: "₹21,000 / month",
    requiredCount: 6,
    hiredCount: 2,
    duration: "12 Months (Contract)",
    location: "Electronic City, Bengaluru",
    experienceRequired: "1 Year",
    skillsRequired: ["Access Control", "CCTV Monitoring", "Visitor Logging", "Patrolling", "PSARA Certified"],
    candidatesCount: 16,
    shift: "Night Shift (8 PM - 8 AM)",
    status: "Active Hiring",
    description: "Perimeter patrolling, visitor screening, vehicle gate pass validation, and 24x7 control room monitoring.",
    attachments: [
      { name: "PSARA_Compliance_Mandate.pdf", size: "840 KB", type: "application/pdf" }
    ]
  },
  {
    id: "GIG-2026-920",
    title: "Industrial Plant First-Aid Nurses",
    categoryId: "healthcare",
    subcategoryId: "nurse",
    company: "Apex Health & Wellness Centers",
    wageType: "Monthly Stipend",
    stipend: "₹28,000 / month",
    requiredCount: 3,
    hiredCount: 1,
    duration: "6 Months",
    location: "Bommasandra, Bengaluru",
    experienceRequired: "2+ Years",
    skillsRequired: ["Patient Triage", "Emergency Response", "Medication Admin", "GNM/B.Sc Nursing", "First Aid"],
    candidatesCount: 11,
    shift: "Day Shift (8 AM - 5 PM)",
    status: "Active Hiring",
    description: "Onsite industrial health dispensary care, routine health checks, emergency triage, and occupational health records.",
    attachments: []
  },
  {
    id: "GIG-2026-194",
    title: "Enterprise Design System UI/UX Designer",
    categoryId: "freelance",
    subcategoryId: "ui_ux_designer",
    company: "FinEdge Systems",
    wageType: "Project Budget",
    stipend: "₹45,000 / project",
    requiredCount: 1,
    hiredCount: 0,
    duration: "4 Weeks Sprint",
    location: "Remote (All India)",
    experienceRequired: "2 - 3 Years",
    skillsRequired: ["Figma", "Wireframing", "Design Systems", "User Research", "Prototyping"],
    candidatesCount: 22,
    shift: "Flexible Hours",
    status: "Active Hiring",
    description: "Audit and revamp component library tokens, design 18 responsive dashboard screens, and deliver auto-layout interactive Figma prototypes.",
    attachments: [
      { name: "Brand_Guidelines_Tokens.pdf", size: "4.1 MB", type: "application/pdf" }
    ]
  }
];

// Unified Multi-Category Benchmark Candidate Pool
export const initialCandidates = [
  // --- IT & Software ---
  {
    id: "CAND-01",
    name: "Aarav Kumar",
    avatar: "AK",
    categoryId: "it_software",
    subcategoryId: "web_developer",
    preferredRole: "Full-Stack Developer",
    education: "B.Tech Computer Science (Final Year)",
    institute: "Bangalore Institute of Technology",
    candidateReference: "CAND-STU-KA-9921",
    location: "Bengaluru",
    experienceYears: 1.5,
    rating: 4.9,
    completedGigs: 6,
    skills: ["React.js", "TypeScript", "Node.js", "PostgreSQL", "REST APIs", "Git Workflow"],
    availability: "Immediate (40 hrs/wk)",
    expectedWage: "₹25,000 / month",
    verified: true,
    resumeUploaded: true,
    resumeFile: "Aarav_Kumar_Resume_2026.pdf",
    metrics: { skillsScore: 96, expScore: 92, locScore: 100, availScore: 100, ratingScore: 98, pastPerfScore: 95 }
  },
  {
    id: "CAND-02",
    name: "Priya Sharma",
    avatar: "PS",
    categoryId: "it_software",
    subcategoryId: "web_developer",
    preferredRole: "Frontend Developer",
    education: "MCA Graduate",
    institute: "Mysore University",
    candidateReference: "CAND-STU-KA-4412",
    location: "Mysore (Remote ready)",
    experienceYears: 2.0,
    rating: 4.8,
    completedGigs: 4,
    skills: ["React.js", "JavaScript", "Tailwind CSS", "REST APIs", "UI Design"],
    availability: "Immediate (35 hrs/wk)",
    expectedWage: "₹24,000 / month",
    verified: true,
    resumeUploaded: true,
    resumeFile: "Priya_Sharma_Resume.pdf",
    metrics: { skillsScore: 88, expScore: 95, locScore: 85, availScore: 95, ratingScore: 96, pastPerfScore: 92 }
  },
  {
    id: "CAND-03",
    name: "Rohan Varma",
    avatar: "RV",
    categoryId: "it_software",
    subcategoryId: "software_dev",
    preferredRole: "Backend Developer (Node.js & Python)",
    education: "B.Tech Information Technology",
    institute: "RV College of Engineering, Bengaluru",
    candidateReference: "CAND-STU-KA-7714",
    location: "Bengaluru",
    experienceYears: 2.0,
    rating: 4.85,
    completedGigs: 5,
    skills: ["Node.js", "Express", "Python", "PostgreSQL", "Docker", "REST APIs"],
    availability: "Immediate (40 hrs/wk)",
    expectedWage: "₹26,000 / month",
    verified: true,
    resumeUploaded: true,
    resumeFile: "Rohan_Varma_Resume.pdf",
    metrics: { skillsScore: 92, expScore: 94, locScore: 100, availScore: 100, ratingScore: 95, pastPerfScore: 93 }
  },
  {
    id: "CAND-06",
    name: "Sneha Iyer",
    avatar: "SI",
    categoryId: "it_software",
    subcategoryId: "software_tester",
    preferredRole: "Mobile & Automation QA",
    education: "B.Tech Computer Engineering",
    institute: "Anna University, Chennai",
    candidateReference: "CAND-STU-TN-8820",
    location: "Chennai (Remote)",
    experienceYears: 1.5,
    rating: 4.8,
    completedGigs: 5,
    skills: ["Mobile Testing", "Appium", "Jest", "Bug Tracking", "API QA"],
    availability: "Immediate (40 hrs/wk)",
    expectedWage: "₹22,000 / month",
    verified: true,
    resumeUploaded: true,
    resumeFile: "Sneha_Iyer_QA.pdf",
    metrics: { skillsScore: 95, expScore: 90, locScore: 100, availScore: 100, ratingScore: 96, pastPerfScore: 94 }
  },

  // --- General Workforce ---
  {
    id: "CAND-09",
    name: "Ramesh Kumar",
    avatar: "RK",
    categoryId: "general",
    subcategoryId: "cleaner",
    preferredRole: "Sanitation & Facility Associate",
    education: "Secondary School Matriculate",
    institute: "Govt High School, Tumkur",
    candidateReference: "WORK-GEN-KA-1029",
    location: "Whitefield, Bengaluru",
    experienceYears: 3.0,
    rating: 4.9,
    completedGigs: 18,
    skills: ["Deep Cleaning", "Sanitization", "Waste Disposal", "Floor Care", "Chemical Safety"],
    availability: "Immediate (Morning Shift)",
    expectedWage: "₹750 / day",
    verified: true,
    resumeUploaded: false, // General workforce resume optional!
    resumeFile: null,
    metrics: { skillsScore: 94, expScore: 95, locScore: 100, availScore: 100, ratingScore: 98, pastPerfScore: 98 }
  },
  {
    id: "CAND-10",
    name: "Suresh Yadav",
    avatar: "SY",
    categoryId: "general",
    subcategoryId: "helper",
    preferredRole: "Operations Support & Material Handler",
    education: "Foundational Secondary Education",
    institute: "Govt School, Gorakhpur",
    candidateReference: "WORK-GEN-UP-4821",
    location: "Peenya, Bengaluru",
    experienceYears: 2.0,
    rating: 4.7,
    completedGigs: 12,
    skills: ["Loading/Unloading", "Material Handling", "Physical Stamina", "Basic Maintenance"],
    availability: "Immediate (Day / Night Shifts)",
    expectedWage: "₹700 / day",
    verified: true,
    resumeUploaded: false,
    resumeFile: null,
    metrics: { skillsScore: 90, expScore: 90, locScore: 95, availScore: 100, ratingScore: 94, pastPerfScore: 92 }
  },

  // --- Construction & Trades ---
  {
    id: "CAND-11",
    name: "Rajesh Mistry",
    avatar: "RM",
    categoryId: "construction",
    subcategoryId: "electrician",
    preferredRole: "Master Electrician",
    education: "ITI Electrical (NTC Certified)",
    institute: "Govt ITI Peenya",
    candidateReference: "TRADE-ELEC-KA-8812",
    location: "Peenya Industrial Area, Bengaluru",
    experienceYears: 4.0,
    rating: 4.9,
    completedGigs: 24,
    skills: ["Wiring & Conduit", "Circuit Breakers", "3-Phase Power", "ITI Certified", "Safety PPE"],
    availability: "Immediate (Full-Time Gig)",
    expectedWage: "₹1,100 / day",
    verified: true,
    resumeUploaded: true,
    resumeFile: "Rajesh_Mistry_ITI_Certificate.pdf",
    metrics: { skillsScore: 98, expScore: 96, locScore: 100, availScore: 95, ratingScore: 98, pastPerfScore: 98 }
  },
  {
    id: "CAND-12",
    name: "Manoj Vishwakarma",
    avatar: "MV",
    categoryId: "construction",
    subcategoryId: "carpenter",
    preferredRole: "Commercial Carpenter & Fitter",
    education: "ITI Woodworking",
    institute: "Industrial Training Institute, Hubli",
    candidateReference: "TRADE-CARP-KA-3012",
    location: "Bengaluru",
    experienceYears: 3.5,
    rating: 4.8,
    completedGigs: 15,
    skills: ["Woodwork", "Cabinet Fitting", "Framing & Door Hanging", "Power Tools"],
    availability: "Immediate (General Shift)",
    expectedWage: "₹1,000 / day",
    verified: true,
    resumeUploaded: false,
    resumeFile: null,
    metrics: { skillsScore: 92, expScore: 92, locScore: 90, availScore: 90, ratingScore: 96, pastPerfScore: 94 }
  },

  // --- Facility Management ---
  {
    id: "CAND-13",
    name: "Vikram Rathore",
    avatar: "VR",
    categoryId: "facility",
    subcategoryId: "security_guard",
    preferredRole: "Armed Security Guard / Supervisor",
    education: "Ex-Serviceman / 12th Pass",
    institute: "Army Training Center, Belgaum",
    candidateReference: "SEC-PSARA-KA-5501",
    location: "Electronic City, Bengaluru",
    experienceYears: 5.0,
    rating: 4.95,
    completedGigs: 30,
    skills: ["Access Control", "CCTV Monitoring", "Visitor Logging", "Patrolling", "PSARA Certified"],
    availability: "Immediate (Night Shift Ready)",
    expectedWage: "₹22,000 / month",
    verified: true,
    resumeUploaded: true,
    resumeFile: "Vikram_PSARA_ID.pdf",
    metrics: { skillsScore: 96, expScore: 98, locScore: 100, availScore: 100, ratingScore: 99, pastPerfScore: 99 }
  },

  // --- Logistics & Delivery ---
  {
    id: "CAND-14",
    name: "Ravi Shankar",
    avatar: "RS",
    categoryId: "logistics",
    subcategoryId: "delivery_executive",
    preferredRole: "Express Delivery Captain",
    education: "12th Standard HSC",
    institute: "Karnataka State Board",
    candidateReference: "LOG-DRIV-KA-7782",
    location: "Koramangala, Bengaluru",
    experienceYears: 2.5,
    rating: 4.85,
    completedGigs: 42,
    skills: ["Route Navigation", "Two-Wheeler License", "Package Handling", "Smartphone App", "Customer Service"],
    availability: "Immediate (Flexible Shifts)",
    expectedWage: "₹850 / day",
    verified: true,
    resumeUploaded: false,
    resumeFile: null,
    metrics: { skillsScore: 94, expScore: 94, locScore: 100, availScore: 100, ratingScore: 97, pastPerfScore: 98 }
  },

  // --- Healthcare ---
  {
    id: "CAND-15",
    name: "Sister Mary Joseph",
    avatar: "MJ",
    categoryId: "healthcare",
    subcategoryId: "nurse",
    preferredRole: "Industrial Health Nurse",
    education: "GNM / B.Sc Nursing",
    institute: "St. John's College of Nursing",
    candidateReference: "MED-NURS-KA-1209",
    location: "Bommasandra, Bengaluru",
    experienceYears: 3.0,
    rating: 4.9,
    completedGigs: 8,
    skills: ["Patient Triage", "Emergency Response", "Medication Admin", "GNM/B.Sc Nursing", "First Aid"],
    availability: "Immediate (Day Shift)",
    expectedWage: "₹28,000 / month",
    verified: true,
    resumeUploaded: true,
    resumeFile: "Mary_Joseph_Nursing_License.pdf",
    metrics: { skillsScore: 96, expScore: 95, locScore: 100, availScore: 100, ratingScore: 98, pastPerfScore: 96 }
  },

  // --- Professional Services ---
  {
    id: "CAND-16",
    name: "Nitin Agarwal",
    avatar: "NA",
    categoryId: "professional",
    subcategoryId: "accountant",
    preferredRole: "Senior Financial Accountant",
    education: "CA Inter / B.Com Honours",
    institute: "Christ University, Bengaluru",
    candidateReference: "PROF-FIN-KA-3319",
    location: "Bengaluru",
    experienceYears: 4.0,
    rating: 4.9,
    completedGigs: 10,
    skills: ["Tally Prime", "GST Compliance", "TDS Filing", "Financial Auditing", "Excel Advanced"],
    availability: "Immediate (Full-time Contract)",
    expectedWage: "₹38,000 / month",
    verified: true,
    resumeUploaded: true,
    resumeFile: "Nitin_Agarwal_CA_Inter.pdf",
    metrics: { skillsScore: 95, expScore: 95, locScore: 100, availScore: 95, ratingScore: 98, pastPerfScore: 96 }
  },

  // --- Freelance & Creative ---
  {
    id: "CAND-17",
    name: "Tanya Malik",
    avatar: "TM",
    categoryId: "freelance",
    subcategoryId: "ui_ux_designer",
    preferredRole: "Lead Product & UI/UX Designer",
    education: "B.Des Communication Design",
    institute: "National Institute of Design (NID)",
    candidateReference: "FREE-DES-DL-9081",
    location: "Remote (All India)",
    experienceYears: 3.5,
    rating: 4.95,
    completedGigs: 14,
    skills: ["Figma", "Wireframing", "Design Systems", "User Research", "Prototyping"],
    availability: "Immediate (Flexible Hours)",
    expectedWage: "₹45,000 / project",
    verified: true,
    resumeUploaded: true,
    resumeFile: "Tanya_Malik_Design_Portfolio.pdf",
    metrics: { skillsScore: 98, expScore: 96, locScore: 100, availScore: 95, ratingScore: 99, pastPerfScore: 98 }
  }
];

// Kanban Pipeline Initial Applications
export const initialApplications = [
  {
    id: "APP-101",
    jobId: "GIG-2026-891",
    candidateId: "CAND-01",
    status: "hired", // 'applied' | 'shortlisted' | 'interview' | 'selected' | 'hired' | 'rejected'
    appliedAt: "2026-03-28",
    statusUpdatedAt: "2026-04-02",
    notes: "Very Strong Match based on configured criteria. Screening status: Not checked - manual review. Agreement draft generated."
  },
  {
    id: "APP-102",
    jobId: "GIG-2026-891",
    candidateId: "CAND-02",
    status: "selected",
    appliedAt: "2026-03-29",
    statusUpdatedAt: "2026-04-03",
    notes: "High React proficiency. Selected as second full-stack worker, awaiting contract sign-off."
  },
  {
    id: "APP-103",
    jobId: "GIG-2026-891",
    candidateId: "CAND-06",
    status: "interview",
    appliedAt: "2026-03-30",
    statusUpdatedAt: "2026-04-04",
    notes: "Scheduled for QA & API integration walk-through via Google Meet."
  },
  {
    id: "APP-104",
    jobId: "GIG-2026-891",
    candidateId: "CAND-03",
    status: "shortlisted",
    appliedAt: "2026-04-01",
    statusUpdatedAt: "2026-04-02",
    notes: "Good baseline skills, candidate in review pool."
  },
  {
    id: "APP-105",
    jobId: "GIG-2026-702",
    candidateId: "CAND-09",
    status: "hired",
    appliedAt: "2026-04-01",
    statusUpdatedAt: "2026-04-02",
    notes: "Direct hire based on 3 yrs commercial cleaning experience and 4.9 rating."
  },
  {
    id: "APP-106",
    jobId: "GIG-2026-702",
    candidateId: "CAND-10",
    status: "hired",
    appliedAt: "2026-04-01",
    statusUpdatedAt: "2026-04-02",
    notes: "Hired for tower loading and waste compaction."
  },
  {
    id: "APP-107",
    jobId: "GIG-2026-515",
    candidateId: "CAND-11",
    status: "hired",
    appliedAt: "2026-03-31",
    statusUpdatedAt: "2026-04-02",
    notes: "ITI Electrical certified. 4 years site experience. Contract active."
  },
  {
    id: "APP-108",
    jobId: "GIG-2026-194",
    candidateId: "CAND-17",
    status: "interview",
    appliedAt: "2026-04-02",
    statusUpdatedAt: "2026-04-03",
    notes: "Figma design system portfolio review."
  }
];

// Active Contracts Store
export const initialActiveContracts = [
  {
    id: "CTR-2026-441",
    jobId: "GIG-2026-891",
    candidateId: "CAND-01",
    candidateName: "Aarav Kumar",
    title: "B2B Full-Stack React & Node Gig",
    client: "Acrobyte Technologies Pvt Ltd",
    stipend: "₹25,000 / month",
    escrowLocked: "₹25,000",
    startDate: "2026-04-01",
    currentMilestone: "Milestone 1: Database Schema & API Setup",
    milestones: [
      { name: "Milestone 1: Database Schema & API Setup", amount: "₹8,000", status: "Paid" },
      { name: "Milestone 2: UI Integration & Dashboard Charts", amount: "₹10,000", status: "In Review" },
      { name: "Milestone 3: Performance QC & Handover", amount: "₹7,000", status: "Pending" }
    ]
  },
  {
    id: "CTR-2026-502",
    jobId: "GIG-2026-702",
    candidateId: "CAND-09",
    candidateName: "Ramesh Kumar",
    title: "Commercial Facility Sanitation Associate",
    client: "MetroCorp Facility Services",
    stipend: "₹750 / day",
    escrowLocked: "₹19,500",
    startDate: "2026-04-01",
    currentMilestone: "Daily Attendance & Shift Verification",
    milestones: [
      { name: "Week 1 Daily Payout", amount: "₹4,500", status: "Paid" },
      { name: "Week 2 Daily Payout", amount: "₹4,500", status: "In Progress" },
      { name: "Week 3 Daily Payout", amount: "₹4,500", status: "Pending" },
      { name: "Week 4 Daily Payout", amount: "₹6,000", status: "Pending" }
    ]
  },
  {
    id: "CTR-2026-515",
    jobId: "GIG-2026-515",
    candidateId: "CAND-11",
    candidateName: "Rajesh Mistry",
    title: "Licensed Industrial Electricians",
    client: "BuildCon Infra Projects Ltd",
    stipend: "₹1,100 / day",
    escrowLocked: "₹33,000",
    startDate: "2026-04-01",
    currentMilestone: "Phase 1: Main Panel Terminations",
    milestones: [
      { name: "Phase 1: Panel Terminations", amount: "₹11,000", status: "Paid" },
      { name: "Phase 2: Cable Tray & Motor Wiring", amount: "₹11,000", status: "In Progress" },
      { name: "Phase 3: High Voltage Testing & Signoff", amount: "₹11,000", status: "Pending" }
    ]
  }
];

// Initial Attendance Records (for Gig & Shift Workers)
export const initialAttendance = [
  {
    id: "ATT-1001",
    workerId: "CAND-09",
    workerName: "Ramesh Kumar",
    jobId: "GIG-2026-702",
    date: "2026-04-04",
    shift: "Morning (06:00 - 14:00)",
    status: "Present",
    hoursWorked: 8,
    dailyWage: 750,
    checkInTime: "05:52 AM",
    checkOutTime: "02:05 PM",
    supervisorApproved: true
  },
  {
    id: "ATT-1002",
    workerId: "CAND-10",
    workerName: "Suresh Yadav",
    jobId: "GIG-2026-702",
    date: "2026-04-04",
    shift: "Morning (06:00 - 14:00)",
    status: "Present",
    hoursWorked: 8,
    dailyWage: 700,
    checkInTime: "05:58 AM",
    checkOutTime: "02:00 PM",
    supervisorApproved: true
  },
  {
    id: "ATT-1003",
    workerId: "CAND-11",
    workerName: "Rajesh Mistry",
    jobId: "GIG-2026-515",
    date: "2026-04-04",
    shift: "General (08:00 - 17:00)",
    status: "Present",
    hoursWorked: 9,
    dailyWage: 1100,
    checkInTime: "07:50 AM",
    checkOutTime: "05:10 PM",
    supervisorApproved: true
  },
  {
    id: "ATT-1004",
    workerId: "CAND-09",
    workerName: "Ramesh Kumar",
    jobId: "GIG-2026-702",
    date: "2026-04-03",
    shift: "Morning (06:00 - 14:00)",
    status: "Present",
    hoursWorked: 8,
    dailyWage: 750,
    checkInTime: "05:55 AM",
    checkOutTime: "02:00 PM",
    supervisorApproved: true
  },
  {
    id: "ATT-1005",
    workerId: "CAND-10",
    workerName: "Suresh Yadav",
    jobId: "GIG-2026-702",
    date: "2026-04-03",
    shift: "Morning (06:00 - 14:00)",
    status: "Half-Day",
    hoursWorked: 4,
    dailyWage: 350,
    checkInTime: "06:00 AM",
    checkOutTime: "10:15 AM",
    supervisorApproved: true
  }
];

// Initial Admin Verification Queue
export const initialVerifications = [
  {
    id: "VER-101",
    entity: "MetroCorp Facility Services",
    type: "Enterprise Employer",
    regNumber: "29AAFCC4582P1ZQ",
    documents: ["GST_Registration_Certificate.pdf", "Company_PAN.pdf"],
    fraudRisk: "Not checked - manual review",
    submitted: "Today, 14:20",
    status: "Pending"
  },
  {
    id: "VER-102",
    entity: "BuildCon Infra Projects Ltd",
    type: "Infrastructure Contractor",
    regNumber: "29BBDF1092M1ZX",
    documents: ["Workforce_License_Karnataka.pdf", "Safety_Audit_2025.pdf"],
    fraudRisk: "Not checked - manual review",
    submitted: "Yesterday",
    status: "Verified"
  },
  {
    id: "VER-103",
    entity: "Sister Mary Joseph (Nurse)",
    type: "Healthcare Worker",
    regNumber: "MED-NURS-KA-1209",
    documents: ["GNM_Degree_Certificate.pdf", "Karnataka_Nursing_Council_ID.pdf"],
    fraudRisk: "Not checked - manual review",
    submitted: "2 days ago",
    status: "Verified"
  },
  {
    id: "VER-104",
    entity: "Vikram Rathore (Security)",
    type: "Facility Staff",
    regNumber: "SEC-PSARA-KA-5501",
    documents: ["PSARA_Guard_Certificate.pdf", "Police_Clearance_Certificate.pdf"],
    fraudRisk: "Not checked - manual review",
    submitted: "3 days ago",
    status: "Verified"
  }
];
