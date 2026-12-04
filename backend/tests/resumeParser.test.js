import { describe, expect, it } from "vitest";
import { extractResumeKeywords, parseResumeText } from "../server/services/resumeParser.js";

describe("simple resume keyword extraction", () => {
  it("extracts known skills without requiring an external AI API", async () => {
    const text = "Frontend developer skilled in JavaScript, React, Node.js, MySQL and Git.";
    await expect(parseResumeText(text)).resolves.toEqual({
      skills: ["JavaScript", "React", "Node.js", "MySQL", "Git"],
      experienceYears: null,
      education: null,
      certifications: [],
      languages: []
    });
  });

  it("returns no guessed skills when no known keyword is present", () => {
    expect(extractResumeKeywords("Motivated person seeking a new opportunity.").skills).toEqual([]);
  });

  it("matches keywords case-insensitively", () => {
    expect(extractResumeKeywords("PYTHON and POWER BI").skills).toEqual(["Python", "Power BI"]);
  });
});
