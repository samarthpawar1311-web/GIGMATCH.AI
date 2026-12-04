import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const storage = new Map();
globalThis.localStorage = {
  getItem(key) {
    return storage.get(key) ?? null;
  },
  setItem(key, value) {
    storage.set(key, value);
  },
};

const calls = [];
const fetchMock = vi.fn(async (url, options) => {
  calls.push({ url, options });
  return {
    ok: true,
    json: async () => ({ success: true, data: JSON.parse(options.body) }),
  };
});
vi.stubGlobal("fetch", fetchMock);

const { api } = await import("../../frontend/src/services/api.js");

describe("api.createContract", () => {
  beforeEach(() => {
    calls.length = 0;
    fetchMock.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("posts the offer to the backend and returns the saved contract", async () => {
    const contract = {
      id: "CONTRACT-TEST",
      candidateId: "CAND-TEST",
      candidateName: "Test Candidate",
      title: "Test Gig",
      status: "Offer Sent",
    };

    const result = await api.createContract(contract);

    expect(result).toEqual(contract);
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("http://localhost:5000/api/contracts");
    expect(calls[0].options.method).toBe("POST");
    expect(JSON.parse(calls[0].options.body)).toEqual(contract);
  });
});

describe("api.saveConfirmedResume", () => {
  beforeEach(() => {
    calls.length = 0;
    fetchMock.mockClear();
    storage.set("authToken", "test-bearer-token");
  });

  it("saves confirmed resume fields with the bearer token", async () => {
    const resumeData = { skills: ["TypeScript"], experienceYears: null };
    const result = await api.saveConfirmedResume("WORKER-1", resumeData);

    expect(result).toEqual({ workerId: "WORKER-1", resumeData });
    expect(calls[0].url).toBe("http://localhost:5000/api/voicehire/save-resume");
    expect(calls[0].options.headers.Authorization).toBe("Bearer test-bearer-token");
  });

  it("surfaces profile save failures instead of reporting success", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 503,
      json: async () => ({ success: false, error: "Database unavailable" })
    });

    await expect(api.saveConfirmedResume("WORKER-1", { skills: [] }))
      .rejects.toThrow("Database unavailable");
  });
});

describe("api.parseResume", () => {
  beforeEach(() => {
    calls.length = 0;
    fetchMock.mockClear();
    storage.set("authToken", "test-bearer-token");
  });

  it("sends multipart data without overriding its content type", async () => {
    fetchMock.mockImplementationOnce(async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        json: async () => ({
          success: true,
          data: { skills: ["TypeScript"] }
        })
      };
    });

    const file = new File(["resume text"], "resume.txt", { type: "text/plain" });
    await expect(api.parseResume(file)).resolves.toEqual({ skills: ["TypeScript"] });

    expect(calls[0].url).toBe("http://localhost:5000/api/parse-resume");
    expect(calls[0].options.body).toBeInstanceOf(FormData);
    expect(calls[0].options.headers).toBeUndefined();
  });
});
