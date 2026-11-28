// ─────────────────────────────────────────────────────────────────────────
// MailMate hybrid AI engine (Firebase AI Logic)
//
// THE HYBRID STORY:
//   • Triage ("is this email important?") runs ON-DEVICE (Gemini Nano) when the
//     browser supports it — instant and private: the email text never leaves the device.
//   • Heavy tasks (summary, draft reply, chat, reading attachments) run IN THE CLOUD
//     (Gemini 2.5 Flash), which the small on-device model can't do.
//   • Every result reports result.response.inferenceSource so the UI can show which ran.
// ─────────────────────────────────────────────────────────────────────────
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-app.js";
import { initializeAppCheck, ReCaptchaV3Provider, ReCaptchaEnterpriseProvider } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-app-check.js";
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-ai.js";
import { firebaseConfig, CLOUD_MODEL, USE_APPCHECK_DEBUG, APPCHECK_DEBUG_TOKEN, RECAPTCHA_SITE_KEY } from "./firebase-config.js";

let app, ai, hybridModel, cloudModel, deviceReady = false;

export function initAI() {
  app = initializeApp(firebaseConfig);

  // App Check (required by Firebase AI Logic). On localhost we use a debug token.
  try {
    if (USE_APPCHECK_DEBUG) self.FIREBASE_APPCHECK_DEBUG_TOKEN = APPCHECK_DEBUG_TOKEN || true;
    initializeAppCheck(app, {
      provider: RECAPTCHA_SITE_KEY
        ? new ReCaptchaEnterpriseProvider(RECAPTCHA_SITE_KEY)
        : new ReCaptchaV3Provider("placeholder-debug-only"),
      isTokenAutoRefreshEnabled: true
    });
  } catch (err) {
    console.warn("[ai] App Check not initialized:", err.message);
  }

  ai = getAI(app, { backend: new GoogleAIBackend() });

  // Hybrid model: prefer the on-device model, fall back to cloud automatically.
  hybridModel = getGenerativeModel(ai, {
    mode: InferenceMode.PREFER_ON_DEVICE,
    inCloudParams: { model: CLOUD_MODEL }
  });

  // Cloud-only model for tasks the on-device model can't do (chat, multimodal, long output).
  cloudModel = getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_IN_CLOUD,
    inCloudParams: { model: CLOUD_MODEL }
  });
}

// Download/prepare the on-device model. Must be called after a user interaction.
export async function warmUpOnDevice(onProgress) {
  try {
    await hybridModel.initializeDeviceModel(v => onProgress?.(v));
    deviceReady = true;
    return true;
  } catch (err) {
    console.warn("[ai] On-device model unavailable, will use cloud:", err.message);
    deviceReady = false;
    return false;
  }
}

export const onDeviceAvailable = () => deviceReady;

// Pull "ON_DEVICE" / "IN_CLOUD" off a response (SDK ≥ 12.5). Default to cloud label.
const sourceOf = res => (res?.inferenceSource === "ON_DEVICE" ? "on-device" : "cloud");

function parseJson(text) {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try { return JSON.parse(match[0]); } catch { return null; }
}

// Gemini servers occasionally return a transient 500/503 "high demand". Retry a couple of times.
const isTransient = e => /\b50[03]\b|high demand|overload|unavailable|try again|timeout/i.test(e?.message || "");
async function genRetry(model, input, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    try { return await model.generateContent(input); }
    catch (e) { last = e; if (!isTransient(e) || i === tries - 1) throw e; await new Promise(r => setTimeout(r, 700 * (i + 1))); }
  }
  throw last;
}

// ── 1) TRIAGE — runs on-device when possible ────────────────────────────────
export async function triageEmail(mail) {
  const prompt = `You are an email triage assistant. Decide if this email needs the person's attention soon (a request, deadline, bill, interview, offer, or official/security/bank/school notice) or can be ignored (newsletter, promo, receipt, notification).
Reply ONLY as JSON: {"important": true/false, "priority": "high"|"medium"|"low", "reason": "under 10 words"}

From: ${mail.from}
Subject: ${mail.subject}
Body: ${(mail.body || "").slice(0, 1500)}`;

  try {
    // Use the on-device/hybrid model ONLY when the device model is ready — otherwise
    // "prefer_on_device" stalls for seconds probing for it on every email. When it's not
    // ready, go straight to cloud (fast).
    const model = deviceReady ? hybridModel : cloudModel;
    const result = await genRetry(model, prompt);
    const res = result.response;
    const data = parseJson(res.text()) || {};
    return {
      important: Boolean(data.important),
      priority: ["high", "medium", "low"].includes(data.priority) ? data.priority : "medium",
      reason: String(data.reason || "Needs a look"),
      source: sourceOf(res)
    };
  } catch (err) {
    console.warn("[ai] triage failed:", err.message);
    return { important: true, priority: "medium", reason: "Could not analyze (shown to be safe)", source: "error" };
  }
}

// ── 2) SUMMARY — cloud ───────────────────────────────────────────────────────
export async function summarizeEmail(mail) {
  const prompt = `In one friendly sentence, tell the recipient what this email needs them to do. Be specific and short.

From: ${mail.from}
Subject: ${mail.subject}
Body: ${mail.body || ""}`;
  const result = await genRetry(cloudModel, prompt);
  return { text: result.response.text().trim(), source: sourceOf(result.response) };
}

// ── 3) DRAFT A REPLY — cloud ─────────────────────────────────────────────────
export async function draftReply(mail, tone = "polite and brief") {
  const prompt = `Write a ${tone} reply to this email, from the recipient's point of view. Plain text only, no subject line, ready to send. Keep it short.

From: ${mail.from}
Subject: ${mail.subject}
Body: ${mail.body || ""}`;
  const result = await genRetry(cloudModel, prompt);
  return { text: result.response.text().trim(), source: sourceOf(result.response) };
}

// ── 4) TO-DO EXTRACTION — cloud ──────────────────────────────────────────────
export async function extractTodos(mail) {
  const prompt = `Turn this email into a short to-do checklist (max 4 items) with any deadline noted. Reply ONLY as JSON: {"todos": ["..."], "deadline": "plain text or null"}

Subject: ${mail.subject}
Body: ${mail.body || ""}`;
  const result = await genRetry(cloudModel, prompt);
  const data = parseJson(result.response.text()) || {};
  return {
    todos: Array.isArray(data.todos) ? data.todos.slice(0, 4) : [],
    deadline: data.deadline && data.deadline !== "null" ? data.deadline : null,
    source: sourceOf(result.response)
  };
}

// ── 5) ASK MAILMATE — cloud, streaming ───────────────────────────────────────
export async function* askMailmate(question, reminders) {
  const context = reminders.map(r => `- ${r.subject} (from ${r.from}, ${r.priority} priority): ${r.summary || r.reason}`).join("\n");
  const prompt = `You are MailMate, a helpful assistant. Answer the user's question using ONLY their current important emails below. Be short and friendly, in plain text (no markdown or asterisks). If nothing matches, say so.

Important emails:
${context || "(none right now)"}

Question: ${question}`;
  // Try streaming first (nice typing effect). If it stalls or errors before any text,
  // fall back to a single non-streaming answer so the chat ALWAYS responds.
  let yielded = false;
  try {
    const result = await cloudModel.generateContentStream(prompt);
    for await (const chunk of result.stream) {
      const t = chunk.text();
      if (t) { yielded = true; yield t; }
    }
    if (yielded) return;
  } catch (e) {
    if (yielded) throw e; // partial answer already shown — surface the error
    console.warn("[ai] stream failed, falling back to non-streaming:", e.message);
  }
  const r = await genRetry(cloudModel, prompt);
  yield r.response.text();
}

// ── 6) ATTACHMENT UNDERSTANDING — cloud, multimodal ──────────────────────────
// imagePart = { mimeType: "image/png"|"image/jpeg", dataBase64: "..." }
export async function analyzeAttachment(imagePart, question = "What is this document, and what does the recipient need to do? Note any deadline or amount.") {
  const result = await genRetry(cloudModel, [
    question,
    { inlineData: { mimeType: imagePart.mimeType, data: imagePart.dataBase64 } }
  ]);
  return { text: result.response.text().trim(), source: sourceOf(result.response) };
}
