/**
 * Pure Node.js TF-IDF (unigrams + bigrams, sublinear TF) + Softmax Logistic Regression trainer.
 * Mirrors ml/train_chatbox_intent.py so the intent model can be trained and evaluated even when Python
 * scikit-learn is not installed locally, exporting backend/server/ml/intent_model.json.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.join(__dirname, "data", "chatbox_intent_training.csv");
const OUT_PATH = path.join(__dirname, "..", "backend", "server", "ml", "intent_model.json");

export function tokenizeIntentText(text) {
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

function parseCsvRows(csvContent) {
  const lines = csvContent.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const lastComma = line.lastIndexOf(",");
    if (lastComma === -1) continue;
    const text = line.slice(0, lastComma).replace(/^"|"$/g, "").trim();
    const intent = line.slice(lastComma + 1).trim();
    if (text && intent) rows.push({ text, intent });
  }
  return rows;
}

function buildVectorizer(docsTokens) {
  const df = new Map();
  const N = docsTokens.length;
  for (const tokens of docsTokens) {
    for (const term of new Set(tokens)) {
      df.set(term, (df.get(term) || 0) + 1);
    }
  }
  const vocabulary = {};
  const idf = [];
  let idx = 0;
  for (const [term, count] of df.entries()) {
    vocabulary[term] = idx++;
    idf.push(Math.log((N + 1) / (count + 1)) + 1);
  }
  return { vocabulary, idf };
}

function vectorizeDoc(tokens, vocabulary, idf) {
  const counts = new Map();
  for (const t of tokens) {
    if (vocabulary[t] !== undefined) {
      counts.set(vocabulary[t], (counts.get(vocabulary[t]) || 0) + 1);
    }
  }
  const entries = [];
  let normSq = 0;
  for (const [col, count] of counts.entries()) {
    const val = (1 + Math.log(count)) * idf[col];
    entries.push([col, val]);
    normSq += val * val;
  }
  const norm = Math.sqrt(normSq);
  if (norm > 0) {
    for (const pair of entries) pair[1] /= norm;
  }
  return entries;
}

function softmax(logits) {
  const maxLogit = Math.max(...logits);
  const exps = logits.map(v => Math.exp(v - maxLogit));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map(e => e / sum);
}

function trainLogisticRegression(vectors, labels, classes, numFeatures, { epochs = 650, lr = 1.6, reg = 0.0005 } = {}) {
  const K = classes.length;
  const classToIdx = new Map(classes.map((c, i) => [c, i]));
  const weights = Array.from({ length: K }, () => new Float64Array(numFeatures));
  const intercepts = new Float64Array(K);
  const N = vectors.length;

  for (let epoch = 0; epoch < epochs; epoch++) {
    const gradW = Array.from({ length: K }, () => new Float64Array(numFeatures));
    const gradB = new Float64Array(K);

    for (let i = 0; i < N; i++) {
      const vec = vectors[i];
      const target = classToIdx.get(labels[i]);
      const logits = new Array(K);
      for (let c = 0; c < K; c++) {
        let z = intercepts[c];
        const w = weights[c];
        for (const [col, val] of vec) z += w[col] * val;
        logits[c] = z;
      }
      const probs = softmax(logits);
      for (let c = 0; c < K; c++) {
        const diff = probs[c] - (c === target ? 1 : 0);
        gradB[c] += diff;
        const gw = gradW[c];
        for (const [col, val] of vec) gw[col] += diff * val;
      }
    }

    const scale = lr / N;
    for (let c = 0; c < K; c++) {
      intercepts[c] -= scale * gradB[c];
      const w = weights[c];
      const gw = gradW[c];
      for (let j = 0; j < numFeatures; j++) {
        w[j] -= lr * (gw[j] / N + reg * w[j]);
      }
    }
  }

  return {
    weights: weights.map(w => Array.from(w, v => Number(v.toFixed(6)))),
    intercepts: Array.from(intercepts, v => Number(v.toFixed(6)))
  };
}

function predictVector(vec, weights, intercepts, classes) {
  const logits = classes.map((_, c) => {
    let z = intercepts[c];
    const w = weights[c];
    for (const [col, val] of vec) z += w[col] * val;
    return z;
  });
  const probs = softmax(logits);
  let bestIdx = 0;
  for (let i = 1; i < probs.length; i++) {
    if (probs[i] > probs[bestIdx]) bestIdx = i;
  }
  return { intent: classes[bestIdx], confidence: probs[bestIdx] };
}

export function runTraining() {
  const raw = fs.readFileSync(DATA_PATH, "utf8");
  const rows = parseCsvRows(raw);
  const classes = Array.from(new Set(rows.map(r => r.intent))).sort();

  // Stratified deterministic 80/20 split per class for honest holdout evaluation
  const trainRows = [];
  const testRows = [];
  const byClass = new Map();
  for (const r of rows) {
    if (!byClass.has(r.intent)) byClass.set(r.intent, []);
    byClass.get(r.intent).push(r);
  }
  for (const group of byClass.values()) {
    group.forEach((item, idx) => {
      if (idx % 5 === 4) testRows.push(item);
      else trainRows.push(item);
    });
  }

  const trainTokens = trainRows.map(r => tokenizeIntentText(r.text));
  const evalVec = buildVectorizer(trainTokens);
  const xTrain = trainTokens.map(t => vectorizeDoc(t, evalVec.vocabulary, evalVec.idf));
  const xTest = testRows.map(r => vectorizeDoc(tokenizeIntentText(r.text), evalVec.vocabulary, evalVec.idf));
  const evalModel = trainLogisticRegression(
    xTrain,
    trainRows.map(r => r.intent),
    classes,
    evalVec.idf.length
  );

  let correct = 0;
  for (let i = 0; i < xTest.length; i++) {
    const pred = predictVector(xTest[i], evalModel.weights, evalModel.intercepts, classes);
    if (pred.intent === testRows[i].intent) correct++;
  }
  const holdoutAccuracy = Number((correct / testRows.length).toFixed(4));

  // Retrain on full labeled dataset before exporting production artifact
  const fullTokens = rows.map(r => tokenizeIntentText(r.text));
  const fullVec = buildVectorizer(fullTokens);
  const xFull = fullTokens.map(t => vectorizeDoc(t, fullVec.vocabulary, fullVec.idf));
  const fullModel = trainLogisticRegression(
    xFull,
    rows.map(r => r.intent),
    classes,
    fullVec.idf.length
  );

  const artifact = {
    modelType: "tfidf_logistic_regression",
    classes,
    vocabulary: fullVec.vocabulary,
    idf: fullVec.idf.map(v => Number(v.toFixed(6))),
    weights: fullModel.weights,
    intercepts: fullModel.intercepts,
    metrics: {
      holdoutAccuracy,
      trainSamples: trainRows.length,
      testSamples: testRows.length,
      totalSamples: rows.length,
      featuresCount: fullVec.idf.length
    }
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(artifact, null, 2), "utf8");
  return artifact.metrics;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const metrics = runTraining();
  console.log("Trained chatbox intent model:", JSON.stringify(metrics));
}
