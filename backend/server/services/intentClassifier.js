import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MODEL_PATH = path.join(__dirname, "..", "ml", "intent_model.json");

let cachedModel = null;

function loadModel() {
  if (cachedModel) return cachedModel;
  try {
    const raw = fs.readFileSync(MODEL_PATH, "utf8");
    cachedModel = JSON.parse(raw);
    return cachedModel;
  } catch {
    return null;
  }
}

export function tokenizeForIntentModel(text) {
  const cleaned = String(text || "")
    .toLowerCase()
    .replace(/[,;/()[\]{}|:!?'"`~\\]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return [];

  const words = cleaned
    .split(" ")
    .map(w => w.replace(/^[.-]+|[.-]+$/g, ""))
    .filter(w => w.length >= 2);

  const tokens = [...words];
  for (let i = 0; i < words.length - 1; i++) {
    tokens.push(`${words[i]} ${words[i + 1]}`);
  }
  return tokens;
}

function softmax(logits) {
  const maxLogit = Math.max(...logits);
  const exps = logits.map(v => Math.exp(v - maxLogit));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map(e => e / sum);
}

/**
 * Predict user intent using the trained TF-IDF + Logistic Regression model artifact.
 */
export function classifyChatIntent(message, modelOverride = null) {
  const model = modelOverride || loadModel();
  if (!model || !Array.isArray(model.classes) || !model.vocabulary) {
    return { intent: "GENERAL_HELP", confidence: 0, source: "uninitialized" };
  }

  const tokens = tokenizeForIntentModel(message);
  if (tokens.length === 0) {
    return { intent: "GENERAL_HELP", confidence: 0, source: "empty" };
  }

  const counts = new Map();
  for (const t of tokens) {
    const col = model.vocabulary[t];
    if (col !== undefined) {
      counts.set(col, (counts.get(col) || 0) + 1);
    }
  }

  if (counts.size === 0) {
    return { intent: "GENERAL_HELP", confidence: 0.25, source: "oov_fallback" };
  }

  const vec = [];
  let normSq = 0;
  for (const [col, count] of counts.entries()) {
    const val = (1 + Math.log(count)) * model.idf[col];
    vec.push([col, val]);
    normSq += val * val;
  }
  const norm = Math.sqrt(normSq);
  if (norm > 0) {
    for (const pair of vec) pair[1] /= norm;
  }

  const logits = model.classes.map((_, c) => {
    let z = model.intercepts[c];
    const w = model.weights[c];
    for (const [col, val] of vec) {
      z += w[col] * val;
    }
    return z;
  });

  const probs = softmax(logits);
  let bestIdx = 0;
  for (let i = 1; i < probs.length; i++) {
    if (probs[i] > probs[bestIdx]) bestIdx = i;
  }

  const probabilities = {};
  model.classes.forEach((cls, idx) => {
    probabilities[cls] = Number(probs[idx].toFixed(4));
  });

  return {
    intent: model.classes[bestIdx],
    confidence: Number(probs[bestIdx].toFixed(4)),
    probabilities,
    source: "ml-tfidf-logreg"
  };
}
