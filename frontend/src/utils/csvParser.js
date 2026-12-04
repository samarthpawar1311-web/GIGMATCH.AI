// Robust, zero-dependency CSV Parser, Validator, and Sample Template Generator

// Robust RFC-4180 compliant CSV line parser supporting quoted commas & quotes
export function parseCSV(text) {
  if (!text || typeof text !== "string") return [];

  const lines = [];
  let row = [];
  let currentToken = "";
  let insideQuote = false;

  const cleanText = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (char === '"') {
      if (insideQuote && nextChar === '"') {
        currentToken += '"';
        i++; // skip escaped quote
      } else {
        insideQuote = !insideQuote;
      }
    } else if (char === "," && !insideQuote) {
      row.push(currentToken.trim());
      currentToken = "";
    } else if (char === "\n" && !insideQuote) {
      row.push(currentToken.trim());
      if (row.some(val => val.length > 0)) {
        lines.push(row);
      }
      row = [];
      currentToken = "";
    } else {
      currentToken += char;
    }
  }

  // Push last remaining token/row
  if (currentToken.length > 0 || row.length > 0) {
    row.push(currentToken.trim());
    if (row.some(val => val.length > 0)) {
      lines.push(row);
    }
  }

  if (lines.length < 2) return [];

  // Parse headers (normalize to lowercase without special chars)
  const headers = lines[0].map(h => 
    h.toLowerCase().replace(/[^a-z0-9_]/g, "_").replace(/__+/g, "_").replace(/^_+|_+$/g, "")
  );

  const results = [];
  for (let r = 1; r < lines.length; r++) {
    const rawRow = lines[r];
    const item = { _rowIndex: r + 1 };
    headers.forEach((header, idx) => {
      item[header] = rawRow[idx] !== undefined ? rawRow[idx] : "";
    });
    results.push(item);
  }

  return results;
}

// Generates valid CSV string from array of objects
export function generateCSV(data, customHeaders = null) {
  if (!data || data.length === 0) return "";

  const headers = customHeaders || Object.keys(data[0]).filter(k => !k.startsWith("_"));
  
  const escapeCell = (val) => {
    if (val === null || val === undefined) return "";
    const str = String(val);
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headerRow = headers.map(h => escapeCell(h)).join(",");
  const bodyRows = data.map(row => 
    headers.map(h => escapeCell(row[h])).join(",")
  );

  return [headerRow, ...bodyRows].join("\r\n");
}

// Download helper for browser
export function triggerFileDownload(content, filename, mimeType = "text/csv;charset=utf-8;") {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// -------------------------------------------------------------
// Sample Templates for 1-Click Download
// -------------------------------------------------------------

export function getWorkerSampleCSV() {
  const sample = [
    {
      full_name: "Ramesh Pawar",
      contact_number: "9876543210",
      job_category: "general",
      preferred_role: "Sanitation & Hygiene Associate",
      location: "Bengaluru",
      experience_years: "2",
      skills: "Deep Sanitization, Surface Hygiene, Chemical Safety",
      availability: "Morning Shift (6 AM - 2 PM)",
      expected_wage: "₹750 / day"
    },
    {
      full_name: "Santosh Kumar",
      contact_number: "9812345678",
      job_category: "construction",
      preferred_role: "Electrician",
      location: "Bengaluru",
      experience_years: "3.5",
      skills: "Wiring & Conduit, Circuit Breakers, 3-Phase Power",
      availability: "Immediate (40 hrs/wk)",
      expected_wage: "₹1,100 / day"
    },
    {
      full_name: "Deepa Krishnan",
      contact_number: "9823456789",
      job_category: "healthcare",
      preferred_role: "Staff Nurse (GNM / B.Sc)",
      location: "Bengaluru",
      experience_years: "2.0",
      skills: "Patient Vitals, Medication Admin, ICU Basics",
      availability: "Immediate (35 hrs/wk)",
      expected_wage: "₹28,000 / month"
    },
    {
      full_name: "Manish Verma",
      contact_number: "9834567890",
      job_category: "logistics",
      preferred_role: "Delivery Executive",
      location: "Bengaluru",
      experience_years: "1.5",
      skills: "2-Wheeler License, Route Navigation, Package Sorting",
      availability: "Flexible Shifts",
      expected_wage: "₹850 / day"
    },
    {
      full_name: "Saurabh Joshi",
      contact_number: "9845678901",
      job_category: "it_software",
      preferred_role: "Software Developer",
      location: "Bengaluru (Hybrid)",
      experience_years: "2.5",
      skills: "React.js, TypeScript, Node.js, PostgreSQL",
      availability: "Immediate (40 hrs/wk)",
      expected_wage: "₹35,000 / month"
    }
  ];

  return generateCSV(sample);
}

export function getJobSampleCSV() {
  const sample = [
    {
      job_title: "Commercial Facility Sanitation & Operations Crew",
      category_id: "general",
      subcategory_id: "cleaner",
      company_name: "Apex Facilities India Pvt Ltd",
      required_workers_count: "8",
      stipend_amount: "₹750 / day",
      employment_type: "Contract",
      working_shift: "Morning Shift (6 AM - 2 PM)",
      duration: "1 Month",
      work_location: "Whitefield, Bengaluru",
      skills_required: "Deep Sanitization, Facility Care, Hygiene Standards",
      experience_required: "1 Year"
    },
    {
      job_title: "High-Rise Residential Electrical Fitters",
      category_id: "construction",
      subcategory_id: "electrician",
      company_name: "Brigade Infrastructures Ltd",
      required_workers_count: "5",
      stipend_amount: "₹1,200 / day",
      employment_type: "Contract",
      working_shift: "Day Shift (8 AM - 5 PM)",
      duration: "3 Months",
      work_location: "Electronic City, Bengaluru",
      skills_required: "Conduit Piping, DB Dressing, 3-Phase Wiring",
      experience_required: "2+ Years"
    },
    {
      job_title: "Hospital Ward Care Nursing Staff",
      category_id: "healthcare",
      subcategory_id: "nurse",
      company_name: "Manipal Lifecare Clinics",
      required_workers_count: "4",
      stipend_amount: "₹30,000 / month",
      employment_type: "Full-time",
      working_shift: "Rotational (Day / Night)",
      duration: "6 Months",
      work_location: "Old Airport Road, Bengaluru",
      skills_required: "Patient Vitals, Medication Admin, In-patient Care",
      experience_required: "1 Year"
    }
  ];

  return generateCSV(sample);
}

export function getAttendanceSampleCSV() {
  const sample = [
    { worker_id: "CAND-09", worker_name: "Ramesh Kumar", date: "2026-04-05", status: "Present", shift: "Morning", hours_worked: "8", daily_wage: "750" },
    { worker_id: "CAND-10", worker_name: "Suresh Yadav", date: "2026-04-05", status: "Present", shift: "Morning", hours_worked: "8", daily_wage: "700" },
    { worker_id: "CAND-11", worker_name: "Rajesh Mistry", date: "2026-04-05", status: "Present", shift: "General", hours_worked: "9", daily_wage: "1100" },
    { worker_id: "CAND-13", worker_name: "Vikram Rathore", date: "2026-04-05", status: "Present", shift: "Night", hours_worked: "12", daily_wage: "900" }
  ];

  return generateCSV(sample);
}

export function downloadSampleWorkerTemplate() {
  triggerFileDownload(getWorkerSampleCSV(), "worker_import_template.csv");
}

export function downloadSampleJobTemplate() {
  triggerFileDownload(getJobSampleCSV(), "job_import_template.csv");
}

export function downloadSampleAttendanceTemplate() {
  triggerFileDownload(getAttendanceSampleCSV(), "attendance_template.csv");
}

// -------------------------------------------------------------
// Validation & Duplicate Detection Engines
// -------------------------------------------------------------

export function findDuplicates(rows, keyField, existingValues = []) {
  const seenBatch = new Set();
  const duplicateInBatch = new Set();
  const existingSet = new Set(existingValues.map(v => String(v).toLowerCase().trim()));
  const duplicateInExisting = new Set();

  rows.forEach(r => {
    const val = String(r[keyField] || r.name || r.full_name || "").toLowerCase().trim();
    if (!val) return;

    if (existingSet.has(val)) {
      duplicateInExisting.add(val);
    }

    if (seenBatch.has(val)) {
      duplicateInBatch.add(val);
    } else {
      seenBatch.add(val);
    }
  });

  return { duplicateInBatch, duplicateInExisting };
}

export function validateWorkerRow(row) {
  const errors = [];
  const name = row.full_name || row.name || row.worker_name;
  const category = (row.job_category || row.category || "general").toLowerCase().trim();
  const role = row.preferred_role || row.role || "General Worker";

  if (!name || name.trim().length < 2) {
    errors.push("Missing or invalid Worker Name (min 2 chars required).");
  }

  const rawSkills = row.skills || row.competencies || "";
  const skillsArray = rawSkills
    ? rawSkills.split(/[;,]/).map(s => s.trim()).filter(Boolean)
    : [role];

  const expYears = parseFloat(row.experience_years || row.experience || "1") || 1;
  const rating = parseFloat(row.rating || "4.8") || 4.8;
  const wage = row.expected_wage || row.wage || "₹750 / day";

  const sanitized = {
    name: name?.trim(),
    contact: row.contact_number || row.phone || "+91 98765 43210",
    categoryId: category,
    preferredRole: role.trim(),
    location: row.location || "Bengaluru",
    experienceYears: expYears,
    rating,
    skills: skillsArray,
    availability: row.availability || "Immediate (Shift Ready)",
    expectedWage: wage,
    verified: true,
    resumeUploaded: false
  };

  return {
    isValid: errors.length === 0,
    errors,
    sanitized
  };
}

export function validateJobRow(row) {
  const errors = [];
  const title = row.job_title || row.title;
  const category = (row.category_id || row.category || "general").toLowerCase().trim();
  const workers = parseInt(row.required_workers_count || row.workers_needed || row.quota || "1") || 1;

  if (!title || title.trim().length < 3) {
    errors.push("Missing or invalid Job Title (min 3 chars).");
  }

  if (workers < 1) {
    errors.push("Worker quota must be at least 1.");
  }

  const rawSkills = row.skills_required || row.skills || "";
  const skillsArray = rawSkills
    ? rawSkills.split(/[;,]/).map(s => s.trim()).filter(Boolean)
    : ["Competent Worker"];

  const sanitized = {
    title: title?.trim(),
    categoryId: category,
    company: row.company_name || row.company || "Enterprise Partner",
    requiredCount: workers,
    hiredCount: 0,
    stipend: row.stipend_amount || row.wage || "₹800 / day",
    duration: row.duration || "1 Month",
    location: row.work_location || row.location || "Bengaluru",
    experienceRequired: row.experience_required || "1 Year",
    skillsRequired: skillsArray,
    shift: row.working_shift || row.shift || "Day Shift",
    employmentType: row.employment_type || "Contract",
    status: "Active Hiring",
    candidatesCount: 0
  };

  return {
    isValid: errors.length === 0,
    errors,
    sanitized
  };
}

export function validateAttendanceRow(row) {
  const errors = [];
  const workerName = row.worker_name || row.name;
  const workerId = row.worker_id || "CAND-01";
  const date = row.date || new Date().toISOString().split("T")[0];

  if (!workerName && !workerId) {
    errors.push("Missing worker identifier or name.");
  }

  const sanitized = {
    workerId,
    workerName: workerName || `Worker ${workerId}`,
    date,
    shift: row.shift || "Morning (06:00 - 14:00)",
    status: row.status || "Present",
    hoursWorked: parseFloat(row.hours_worked || "8") || 8,
    dailyWage: parseFloat(row.daily_wage || "750") || 750,
    supervisorApproved: true
  };

  return {
    isValid: errors.length === 0,
    errors,
    sanitized
  };
}

export function generateErrorReportCSV(invalidRecords) {
  if (!invalidRecords || invalidRecords.length === 0) return "";
  
  const flattened = invalidRecords.map(r => ({
    row_number: r._rowIndex,
    error_reasons: r._error || (Array.isArray(r._errors) ? r._errors.join(" | ") : "Validation error"),
    raw_data: JSON.stringify(r)
  }));

  return generateCSV(flattened);
}
