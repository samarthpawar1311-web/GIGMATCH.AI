export function parseFirstNumber(text) {
  const m = String(text ?? "").replace(/,/g, "").match(/\d+(\.\d+)?/);
  return m ? Number(m[0]) : 0;
}

const formatINR = (n) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export function getJobPayText(job) {
  return job?.stipend || (job?.wageDaily ? `₹${job.wageDaily} / day` : "");
}

// Milestone RECORD only (no money moves): 40% / 30% / 30% of the stated pay
export function buildMilestones(job) {
  const base = parseFirstNumber(getJobPayText(job));
  const names = [
    "Milestone 1: Onboarding & Compliance",
    "Milestone 2: Mid-engagement Review",
    "Milestone 3: Final Sign-Off",
  ];
  if (!base) {
    return names.map((name) => ({ name, amount: "To be agreed", status: "Pending" }));
  }
  const first = Math.round(base * 0.4);
  const second = Math.round(base * 0.3);
  const third = base - first - second;
  return [first, second, third].map((amt, i) => ({
    name: names[i],
    amount: formatINR(amt),
    status: "Pending",
  }));
}

export function newContractId() {
  return `CTR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}