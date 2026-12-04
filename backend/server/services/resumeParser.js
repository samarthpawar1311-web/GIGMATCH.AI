import path from "node:path";
import mammoth from "mammoth";
import { z } from "zod";

export const resumeDataSchema = z.object({
  skills: z.array(z.string().trim().min(1)),
  experienceYears: z.number().finite().min(0).nullable(),
  education: z.string().trim().min(1).nullable(),
  certifications: z.array(z.string().trim().min(1)),
  languages: z.array(z.string().trim().min(1))
}).strict();

// Lightweight offline keyword extraction. No external AI key or network call is required.
const SKILL_KEYWORDS = [
  "JavaScript", "TypeScript", "Python", "Java", "C++", "C#", "C", "PHP", "Ruby", "Go", "Rust",
  "React", "Angular", "Vue", "Node.js", "Express", "Fastify", "HTML", "CSS", "Tailwind CSS",
  "MySQL", "PostgreSQL", "MongoDB", "SQL", "Prisma", "Firebase", "Redis",
  "Git", "GitHub", "Docker", "Kubernetes", "AWS", "Azure", "Google Cloud", "Linux",
  "Data Structures", "Algorithms", "Machine Learning", "Deep Learning", "NLP", "TensorFlow", "PyTorch",
  "Pandas", "NumPy", "Power BI", "Excel", "Tableau", "Figma", "UI/UX",
  "Communication", "Teamwork", "Leadership", "Problem Solving", "Time Management",
  "Electrician", "Plumbing", "Welding", "Carpentry", "CNC", "Machine Operation",
  "Inventory Management", "Driving", "Customer Service", "First Aid", "Housekeeping", "Security",
  "MS Office", "AutoCAD", "SolidWorks", "Accounting", "Tally"
];

export function extractResumeKeywords(text) {
  const normalized = String(text || "").toLowerCase().replace(/[\u2010-\u2015]/g, "-");
  const skills = SKILL_KEYWORDS.filter(keyword => {
    const escaped = keyword.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9+#.])${escaped}(?=$|[^a-z0-9+#.])`, "i").test(normalized);
  });
  return {
    skills,
    experienceYears: null,
    education: null,
    certifications: [],
    languages: []
  };
}

export async function extractResumeText(filename, buffer) {
  const extension = path.extname(filename).toLowerCase();

  if (extension === ".txt") {
    return buffer.toString("utf8").replace(/^\uFEFF/, "");
  }

  if (extension === ".docx") {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  if (extension === ".pdf") {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      return result.text;
    } finally {
      await parser.destroy();
    }
  }

  const error = new Error("Unsupported resume type. Allowed types: .pdf, .docx, .txt");
  error.statusCode = 415;
  throw error;
}

export async function parseResumeText(text) {
  const result = resumeDataSchema.parse(extractResumeKeywords(text));
  return result;
}
