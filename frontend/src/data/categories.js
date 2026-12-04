// Centralized Workforce Categories & Subcategories Configuration
// Supports 10 Industrial & Professional Workforce Domains

export const WORKFORCE_CATEGORIES = [
  {
    id: "general",
    name: "General Workforce",
    shortName: "General",
    icon: "HardHat",
    badgeColor: "amber",
    description: "Operational and facility support associates for corporate, commercial and industrial establishments.",
    profileType: "general", // 'general' | 'skilled' | 'professional' | 'freelance'
    resumeOptional: true,
    defaultWageType: "Daily Wage",
    wageTypesSupported: ["Daily Wage", "Hourly Rate", "Monthly Stipend"],
    typicalWageRange: "₹500 - ₹900 / day",
    subcategories: [
      { id: "cleaner", title: "Sanitation & Hygiene Associate", defaultSkills: ["Deep Sanitization", "Hygiene Compliance", "Waste Management", "Facility Care"] },
      { id: "helper", title: "Operations Support Associate", defaultSkills: ["Material Handling", "Operational Support", "Facility Logistics", "Basic Maintenance"] },
      { id: "office_boy", title: "Office Operations Associate", defaultSkills: ["Administrative Support", "Office Logistics", "Filing & Dispatch", "Guest Hospitality"] },
      { id: "loader", title: "Logistics & Material Handler", defaultSkills: ["Cargo Logistics", "Material Handling", "Inventory Stacking", "Safe Movement Protocols"] },
      { id: "housekeeping", title: "Housekeeping & Facility Associate", defaultSkills: ["Premises Maintenance", "Linen & Supplies Handling", "Chemical Safety", "Hospitality Standards"] },
    ],
    // 6-Factor AI Matching Weights (must sum to 100%)
    weights: {
      availability: 30, // Availability & Shift readiness are paramount
      location: 25,     // Proximity to work site
      rating: 20,       // Reliability and trust history
      experience: 15,   // Past work experience
      skills: 10,       // Basic trade skills
      pastPerf: 0       // past milestone code QC N/A for manual
    }
  },
  {
    id: "facility",
    name: "Facility Management",
    shortName: "Facility",
    icon: "Shield",
    badgeColor: "blue",
    description: "Security personnel, premises maintenance and facility oversight teams.",
    profileType: "skilled",
    resumeOptional: true,
    defaultWageType: "Monthly Stipend",
    wageTypesSupported: ["Monthly Stipend", "Daily Wage", "Hourly Rate"],
    typicalWageRange: "₹18,000 - ₹28,000 / month",
    subcategories: [
      { id: "security_guard", title: "Security Guard", defaultSkills: ["Access Control", "CCTV Monitoring", "Visitor Logging", "Patrolling", "PSARA Certified"] },
      { id: "maintenance_staff", title: "Maintenance Staff", defaultSkills: ["HVAC Check", "Electrical Repairs", "Plumbing Basics", "Appliance Troubleshooting"] },
      { id: "facility_supervisor", title: "Facility Supervisor", defaultSkills: ["Shift Scheduling", "Vendor Oversight", "Safety Compliance", "Inventory Control"] },
    ],
    weights: {
      skills: 25,       // Training, PSARA, physical fitness
      availability: 25, // 24x7 / night shift capability
      location: 20,     // Same-city / campus proximity
      rating: 15,       // Background trust & zero incidents
      experience: 15,   // Years in security/facility
      pastPerf: 0
    }
  },
  {
    id: "construction",
    name: "Construction & Trades",
    shortName: "Construction",
    icon: "Wrench",
    badgeColor: "orange",
    description: "Certified trade workers, craftspeople and technical site technicians.",
    profileType: "skilled",
    resumeOptional: true,
    defaultWageType: "Daily Wage",
    wageTypesSupported: ["Daily Wage", "Contract", "Monthly Stipend"],
    typicalWageRange: "₹800 - ₹1,400 / day",
    subcategories: [
      { id: "electrician", title: "Electrician", defaultSkills: ["Wiring & Conduit", "Circuit Breakers", "3-Phase Power", "ITI Certified", "Safety PPE"] },
      { id: "plumber", title: "Plumber", defaultSkills: ["Pipe Fitting", "Drainage Systems", "Leak Troubleshooting", "Sanitary Installations"] },
      { id: "mason", title: "Mason / Bricklayer", defaultSkills: ["Brick Laying", "Plastering", "Concrete Mixing", "Structural Scaffolding"] },
      { id: "painter", title: "Painter", defaultSkills: ["Surface Prep", "Texture & Primer", "Spray Painting", "Wall Finishing"] },
      { id: "carpenter", title: "Carpenter", defaultSkills: ["Woodwork", "Cabinet Fitting", "Framing & Door Hanging", "Power Tools"] },
      { id: "welder", title: "Welder", defaultSkills: ["Arc Welding", "TIG/MIG Welding", "Gas Cutting", "Blueprint Reading"] },
    ],
    weights: {
      skills: 35,       // Technical skill & trade tools proficiency
      experience: 25,   // Site experience & projects done
      location: 15,     // Proximity to construction site
      availability: 15, // Project duration commitment
      rating: 10,       // Safety adherence & supervisor rating
      pastPerf: 0
    }
  },
  {
    id: "manufacturing",
    name: "Manufacturing & Plant",
    shortName: "Manufacturing",
    icon: "Cpu",
    badgeColor: "emerald",
    description: "Factory technicians, production operators and plant quality inspectors.",
    profileType: "skilled",
    resumeOptional: false,
    defaultWageType: "Monthly Stipend",
    wageTypesSupported: ["Monthly Stipend", "Hourly Rate", "Daily Wage"],
    typicalWageRange: "₹19,000 - ₹32,000 / month",
    subcategories: [
      { id: "machine_operator", title: "Machine Operator", defaultSkills: ["CNC Milling", "Lathe Operations", "Machine Calibration", "Preventive Maintenance"] },
      { id: "production_worker", title: "Production Worker", defaultSkills: ["Assembly Line", "Component Fitting", "Packaging", "5S Methodology"] },
      { id: "quality_inspector", title: "Quality Inspector", defaultSkills: ["Vernier Caliper", "Micrometer", "Defect Logging", "ISO 9001 Standards"] },
      { id: "factory_technician", title: "Factory Technician", defaultSkills: ["Hydraulics & Pneumatics", "Motor Repairs", "PLC Basics", "Troubleshooting"] },
    ],
    weights: {
      skills: 30,
      experience: 25,
      availability: 20,
      location: 15,
      rating: 10,
      pastPerf: 0
    }
  },
  {
    id: "logistics",
    name: "Logistics & Supply Chain",
    shortName: "Logistics",
    icon: "Truck",
    badgeColor: "indigo",
    description: "Last-mile delivery runners, drivers, warehouse coordinators and dispatchers.",
    profileType: "skilled",
    resumeOptional: true,
    defaultWageType: "Daily Wage",
    wageTypesSupported: ["Daily Wage", "Monthly Stipend", "Hourly Rate"],
    typicalWageRange: "₹650 - ₹1,100 / day",
    subcategories: [
      { id: "delivery_exec", title: "Delivery Executive", defaultSkills: ["2-Wheeler License", "Route Navigation", "Cash on Delivery", "Customer Support"] },
      { id: "driver", title: "Commercial Driver", defaultSkills: ["Commercial LMV/HMV License", "Night Driving", "Vehicle Maintenance", "GPS Navigation"] },
      { id: "warehouse_assoc", title: "Warehouse Associate", defaultSkills: ["Barcode Scanning", "Order Picking", "Inventory Binning", "Pallet Jack"] },
      { id: "logistics_coord", title: "Logistics Coordinator", defaultSkills: ["Dispatch Planning", "Waybill / E-Way Bills", "Fleet Tracking", "MIS Reporting"] },
    ],
    weights: {
      availability: 25, // Immediate joining & shift flexibility
      location: 25,     // Route familiarity & delivery hubs
      skills: 25,       // Valid Driving license, vehicle ownership, app familiarity
      rating: 15,       // Customer ratings & zero lost parcels
      experience: 10,
      pastPerf: 0
    }
  },
  {
    id: "hospitality",
    name: "Hospitality & Food Services",
    shortName: "Hospitality",
    icon: "Utensils",
    badgeColor: "rose",
    description: "Culinary experts, stewards, front-office personnel and resort staff.",
    profileType: "skilled",
    resumeOptional: false,
    defaultWageType: "Monthly Stipend",
    wageTypesSupported: ["Monthly Stipend", "Daily Wage", "Hourly Rate"],
    typicalWageRange: "₹18,000 - ₹30,000 / month",
    subcategories: [
      { id: "cook", title: "Cook / Chef", defaultSkills: ["North/South Indian Cuisine", "Food Hygiene (FSSAI)", "Menu Prep", "Kitchen Inventory"] },
      { id: "waiter", title: "Waiter / Steward", defaultSkills: ["Table Service", "Order Taking", "POS Billing", "Customer Etiquette"] },
      { id: "receptionist", title: "Front Desk Receptionist", defaultSkills: ["Guest Check-in", "Hotel ERP", "Fluent English & Hindi", "Telephone Handling"] },
      { id: "hotel_staff", title: "Hotel Operations Staff", defaultSkills: ["Banquet Setup", "Guest Assistance", "Room Amenities", "Multi-tasking"] },
    ],
    weights: {
      skills: 30,       // Cooking specialty / front desk service
      experience: 25,   // Hotel / restaurant experience
      availability: 20, // Peak hours & weekend flexibility
      rating: 15,       // Guest satisfaction score
      location: 10,
      pastPerf: 0
    }
  },
  {
    id: "healthcare",
    name: "Healthcare & Caregiving",
    shortName: "Healthcare",
    icon: "HeartPulse",
    badgeColor: "teal",
    description: "Registered nursing staff, lab technicians, medical aides and eldercare.",
    profileType: "professional",
    resumeOptional: false,
    defaultWageType: "Monthly Stipend",
    wageTypesSupported: ["Monthly Stipend", "Per Shift", "Hourly Rate"],
    typicalWageRange: "₹22,000 - ₹45,000 / month",
    subcategories: [
      { id: "nurse", title: "Staff Nurse (GNM / B.Sc)", defaultSkills: ["Patient Vitals", "IV Cannulation", "Medication Admin", "Nursing Council Registered", "ICU Basics"] },
      { id: "lab_technician", title: "Lab Technician", defaultSkills: ["Phlebotomy", "Biochemistry Analyzers", "Sample Prep", "DMLT Certified"] },
      { id: "caregiver", title: "Elder Caregiver", defaultSkills: ["Elderly Assistance", "Bedside Care", "Mobility Support", "Compassion & Patience"] },
      { id: "medical_assistant", title: "Medical Assistant", defaultSkills: ["Doctor Assistance", "Patient Triaging", "Medical Records", "Clinic Billing"] },
    ],
    weights: {
      skills: 35,       // Mandatory Nursing / Lab Certifications & Registration
      experience: 25,   // Clinical years
      rating: 15,       // Patient feedback & clean clinical record
      availability: 15, // 12-hour / rotational shift availability
      location: 10,
      pastPerf: 0
    }
  },
  {
    id: "it_software",
    name: "IT & Software Engineering",
    shortName: "IT & Software",
    icon: "Laptop",
    badgeColor: "blue",
    description: "Full-stack developers, mobile engineers, QA testers and cloud architects.",
    profileType: "professional",
    resumeOptional: false,
    defaultWageType: "Monthly Stipend",
    wageTypesSupported: ["Monthly Stipend", "Project Budget", "Hourly Rate"],
    typicalWageRange: "₹25,000 - ₹60,000 / month",
    subcategories: [
      { id: "software_dev", title: "Software Developer", defaultSkills: ["React.js", "Node.js", "Python", "PostgreSQL", "REST APIs", "Git Workflow"] },
      { id: "web_dev", title: "Web Developer", defaultSkills: ["HTML/CSS", "JavaScript", "Next.js", "Tailwind CSS", "Responsive UI"] },
      { id: "data_analyst", title: "Data Analyst", defaultSkills: ["SQL", "Python", "Pandas", "Power BI", "Tableau", "Statistical Modeling"] },
      { id: "ai_ml_engineer", title: "AI / ML Engineer", defaultSkills: ["PyTorch", "TensorFlow", "HuggingFace", "NLP", "Computer Vision", "FastAPI"] },
      { id: "software_tester", title: "Software Tester / QA", defaultSkills: ["Manual Testing", "Selenium", "Jest", "Appium", "Postman", "Bug Tracking"] },
    ],
    weights: {
      skills: 35,       // Programming languages & frameworks
      experience: 25,   // Project portfolio & live code
      pastPerf: 15,     // Code QC & milestone deliverables
      location: 10,     // Remote readiness / timezone
      availability: 10,
      rating: 5
    }
  },
  {
    id: "professional",
    name: "Professional & Corporate",
    shortName: "Professional",
    icon: "Briefcase",
    badgeColor: "purple",
    description: "Finance analysts, HR partners, business analysts and chartered professionals.",
    profileType: "professional",
    resumeOptional: false,
    defaultWageType: "Monthly Stipend",
    wageTypesSupported: ["Monthly Stipend", "Contract", "Hourly Rate"],
    typicalWageRange: "₹28,000 - ₹65,000 / month",
    subcategories: [
      { id: "accountant", title: "Accountant / Finance Exec", defaultSkills: ["Tally Prime", "GST Filing", "Bank Reconciliation", "TDS Returns", "Excel Advanced"] },
      { id: "hr_executive", title: "HR Executive", defaultSkills: ["Talent Sourcing", "Payroll Processing", "Onboarding", "Compliance Documentation (PF/ESI)"] },
      { id: "business_analyst", title: "Business Analyst", defaultSkills: ["BRD/FRD Documentation", "Agile Scrum", "User Stories", "SQL Basics", "Process Mapping"] },
      { id: "civil_engineer", title: "Civil Engineer", defaultSkills: ["AutoCAD", "Site Supervision", "Quantity Surveying", "BIM", "Structural Design"] },
      { id: "project_manager", title: "Project Manager", defaultSkills: ["Sprint Planning", "Risk Management", "Jira", "Stakeholder Communication", "Budget Control"] },
    ],
    weights: {
      skills: 30,
      experience: 30,
      rating: 15,
      availability: 15,
      location: 10,
      pastPerf: 0
    }
  },
  {
    id: "freelance",
    name: "Freelance & Creative Media",
    shortName: "Freelance",
    icon: "Palette",
    badgeColor: "pink",
    description: "Designers, copywriters, digital growth marketers and digital strategists.",
    profileType: "freelance",
    resumeOptional: false,
    defaultWageType: "Project Budget",
    wageTypesSupported: ["Project Budget", "Hourly Rate", "Monthly Stipend"],
    typicalWageRange: "₹15,000 - ₹50,000 / project",
    subcategories: [
      { id: "graphic_designer", title: "Graphic Designer", defaultSkills: ["Adobe Photoshop", "Illustrator", "Brand Identity", "Social Media Creatives", "Canva"] },
      { id: "content_writer", title: "Content Writer / Copywriter", defaultSkills: ["SEO Content", "Blog Writing", "Technical Writing", "Ad Copy", "WordPress"] },
      { id: "digital_marketer", title: "Digital Marketer", defaultSkills: ["Meta Ads", "Google Ads (PPC)", "SEO On-Page/Off-Page", "Email Marketing", "GA4"] },
      { id: "ui_ux_designer", title: "UI/UX Designer", defaultSkills: ["Figma", "Wireframing", "Design Systems", "User Research", "Prototyping"] },
      { id: "consultant", title: "Strategy Consultant", defaultSkills: ["Market Research", "Financial Modeling", "Pitch Decks", "Go-to-Market Strategy"] },
    ],
    weights: {
      skills: 35,       // Creative tools & portfolio quality
      experience: 25,   // Live client projects
      rating: 20,       // Client satisfaction & reviews
      availability: 10, // Turnaround speed
      pastPerf: 10,     // On-time milestone completion
      location: 0       // 100% remote / location independent
    }
  }
];

export const CUSTOM_DOMAIN_PREFIX = "custom:";

export function isCustomDomainId(categoryId) {
  return typeof categoryId === "string" && categoryId.startsWith(CUSTOM_DOMAIN_PREFIX) && categoryId.slice(CUSTOM_DOMAIN_PREFIX.length).trim().length > 0;
}

export function formatCustomDomainId(label) {
  const cleaned = String(label || "").replace(/\s+/g, " ").trim().slice(0, 42);
  return cleaned ? `${CUSTOM_DOMAIN_PREFIX}${cleaned}` : "";
}

// Helper functions for easy lookup
export function getCategoryById(categoryId) {
  const matched = WORKFORCE_CATEGORIES.find(c => c.id === categoryId);
  if (matched) return matched;

  if (isCustomDomainId(categoryId)) {
    const label = categoryId.slice(CUSTOM_DOMAIN_PREFIX.length).trim();
    return {
      id: categoryId,
      name: label,
      shortName: label,
      icon: "Briefcase",
      badgeColor: "indigo",
      description: `Custom registered workforce domain: ${label}.`,
      profileType: "professional",
      resumeOptional: false,
      defaultWageType: "Monthly Stipend",
      wageTypesSupported: ["Monthly Stipend", "Daily Wage", "Hourly Rate", "Project Budget"],
      typicalWageRange: "₹20,000 - ₹50,000 / month",
      subcategories: [
        {
          id: "custom_specialist",
          title: `${label} Specialist`,
          defaultSkills: [label, "Domain Knowledge", "Communication"]
        }
      ],
      weights: {
        skills: 35,
        experience: 25,
        location: 10,
        availability: 15,
        rating: 10,
        pastPerf: 5
      }
    };
  }

  return WORKFORCE_CATEGORIES[0];
}

export function getAllSubcategories() {
  const result = [];
  WORKFORCE_CATEGORIES.forEach(cat => {
    cat.subcategories.forEach(sub => {
      result.push({
        ...sub,
        categoryId: cat.id,
        categoryName: cat.name
      });
    });
  });
  return result;
}

export function getCategoryWeights(categoryId) {
  const cat = getCategoryById(categoryId);
  return cat.weights || {
    skills: 30,
    experience: 20,
    location: 15,
    availability: 15,
    rating: 10,
    pastPerf: 10
  };
}
