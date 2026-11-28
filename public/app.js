import { demoEmails } from "./demo-data.js";

const $ = id => document.getElementById(id);
const PRIORITY_COLOR = { high: "#d68d72", medium: "#718da3", low: "#87a58e" };

let emails = demoEmails.map(e => ({ ...e, triaged: false, important: null, priority: null, reason: "", source: "", summary: "" }));
let view = "inbox";
let current = null;

// The AI engine (Firebase SDK) is loaded SEPARATELY and lazily, so a slow CDN or a
// missing Firebase config never blanks the inbox — the demo UI always renders.
let AI = null, aiReady = false;
async function loadAI() {
  try {
    AI = await import("./ai.js");
    AI.initAI();
    aiReady = true;
  } catch (err) {
    console.error("[app] AI engine failed to load:", err);
    $("device-label").textContent = "AI offline — check Firebase config";
    toast("AI engine didn't load. Add your Firebase config in firebase-config.js.");
  }
}
const needAI = () => { if (!aiReady) { toast("AI engine is still loading…"); return false; } return true; };

// ── helpers ──────────────────────────────────────────────────────────────
const esc = s => { const d = document.createElement("div"); d.textContent = s ?? ""; return d.innerHTML; };
const initials = n => (n || "?").split(/\s+/).filter(Boolean).map(w => w[0]).join("").slice(0, 2).toUpperCase();
const ago = ms => { const m = Math.round((Date.now() - ms) / 60000); return m < 60 ? `${m}m ago` : `${Math.round(m / 60)}h ago`; };

function toast(msg) {
  const t = $("toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2800);
}

const sourceBadge = src =>
  src === "on-device" ? '<span class="src src-device">⚡ on-device</span>'
  : src === "cloud" ? '<span class="src src-cloud">☁ cloud</span>'
  : src === "error" ? '<span class="src src-err">!</span>' : "";

// ── rendering ────────────────────────────────────────────────────────────
function render() {
  $("view-list").hidden = view === "ask";
  $("view-ask").hidden = view !== "ask";
  document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.view === view || (view === "important" && b.dataset.view === "important")));
  if (view === "ask") return;

  const reminders = emails.filter(e => e.important);
  const list = view === "important" ? reminders : emails;
  $("view-title").textContent = view === "important" ? "Your reminders" : "Your inbox";
  $("view-eyebrow").textContent = view === "important" ? "Emails that need you" : "Demo inbox";

  $("mail-list").innerHTML = list.map(e => {
    const dim = e.triaged && !e.important && view === "inbox" ? "dim" : "";
    const badge = e.triaged
      ? (e.important ? `<em class="pill" style="background:${PRIORITY_COLOR[e.priority]}22;color:${PRIORITY_COLOR[e.priority]}">${e.priority}</em>` : '<em class="pill pill-skip">not important</em>')
      : "";
    return `
      <article class="mail-card ${dim}" data-id="${e.id}" ${e.important ? 'data-open="1"' : ""}>
        <div class="sender-avatar" style="background:${e.triaged && e.important ? PRIORITY_COLOR[e.priority] : "#9aa7ad"}">${esc(initials(e.fromName))}</div>
        <div class="mail-info">
          <strong>${esc(e.fromName)} ${badge} ${e.hasAttachment ? '<span class="clip">📎</span>' : ""}</strong>
          <p><b>${esc(e.subject)}</b> — ${esc(e.triaged && e.reason ? e.reason : (e.body || "").slice(0, 70))}</p>
        </div>
        <div class="mail-meta">
          <span class="when">${ago(e.receivedAt)}</span>
          ${sourceBadge(e.source)}
        </div>
      </article>`;
  }).join("") || `<div class="empty-state"><strong>Nothing here</strong>Scan the inbox to triage your emails.</div>`;

  const triaged = emails.filter(e => e.triaged);
  const onDevice = triaged.filter(e => e.source === "on-device").length;
  $("scanned-count").textContent = triaged.length;
  $("reminder-count").textContent = reminders.length;
  $("device-pct").textContent = triaged.length ? `${Math.round((onDevice / triaged.length) * 100)}%` : "0%";
  $("inbox-count").textContent = emails.length;
  $("important-count").textContent = reminders.length;
  $("important-count").hidden = $("inbox-count").hidden = false;
}

// ── scan (hybrid triage) ─────────────────────────────────────────────────
async function scan() {
  if (!needAI()) return;
  const btn = $("scan-btn");
  btn.disabled = true;
  $("explainer").classList.add("running");

  // Triage several emails at once (a small pool) instead of one-by-one — much faster.
  // On-device triage is instant; with cloud fallback this keeps the round-trips overlapping.
  let done = 0;
  const POOL = 4;
  let next = 0;
  const worker = async () => {
    while (next < emails.length) {
      const e = emails[next++];
      const r = await AI.triageEmail(e);
      Object.assign(e, { triaged: true, important: r.important, priority: r.priority, reason: r.reason, source: r.source });
      done++;
      btn.innerHTML = `<span class="spin"></span> Scanning… ${done}/${emails.length}`;
      render();
    }
  };
  await Promise.all(Array.from({ length: Math.min(POOL, emails.length) }, worker));

  btn.disabled = false;
  btn.innerHTML = `<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/></svg> Re-scan inbox`;
  const rc = emails.filter(e => e.important).length;
  toast(`Done — ${rc} email${rc === 1 ? "" : "s"} need your attention`);
}

// ── detail drawer + cloud AI actions ─────────────────────────────────────
function openDetail(email) {
  current = email;
  $("detail-from").textContent = `${email.fromName} · ${email.from}`;
  $("detail-subject").textContent = email.subject;
  $("detail-body").textContent = email.body;
  $("attachment-btn").hidden = !email.hasAttachment;
  $("ai-output").hidden = true;
  $("ai-output").innerHTML = "";
  $("detail").showModal();
}

async function runAI(kind) {
  if (!current) return;
  if (kind !== "attachment" && !needAI()) return;
  const out = $("ai-output");
  out.hidden = false;
  out.innerHTML = '<span class="spin"></span> Thinking in the cloud…';
  try {
    if (kind === "summary") {
      const r = await AI.summarizeEmail(current);
      out.innerHTML = `<div class="ai-label">Summary ${sourceBadge(r.source)}</div><p>${esc(r.text)}</p>`;
    } else if (kind === "reply") {
      const r = await AI.draftReply(current);
      const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(current.from)}&su=${encodeURIComponent("Re: " + current.subject)}&body=${encodeURIComponent(r.text)}`;
      out.innerHTML = `<div class="ai-label">Suggested reply ${sourceBadge(r.source)}</div><p class="reply">${esc(r.text)}</p><a class="primary-button small" href="${gmail}" target="_blank" rel="noopener">Open in Gmail</a>`;
    } else if (kind === "todos") {
      const r = await AI.extractTodos(current);
      out.innerHTML = `<div class="ai-label">To-do ${sourceBadge(r.source)}</div><ul class="todos">${r.todos.map(t => `<li>${esc(t)}</li>`).join("")}</ul>${r.deadline ? `<p class="deadline">⏰ ${esc(r.deadline)}</p>` : ""}`;
    } else if (kind === "attachment") {
      $("file-input").click();
    }
  } catch (err) {
    out.innerHTML = `<p class="err">Couldn't run that: ${esc(err.message)}</p>`;
  }
}

$("file-input").addEventListener("change", async e => {
  const file = e.target.files[0];
  if (!file || !current) return;
  const out = $("ai-output");
  out.hidden = false;
  out.innerHTML = '<span class="spin"></span> Reading the attachment in the cloud…';
  try {
    const dataBase64 = await new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result.split(",")[1]);
      fr.onerror = rej;
      fr.readAsDataURL(file);
    });
    const r = await AI.analyzeAttachment({ mimeType: file.type, dataBase64 });
    out.innerHTML = `<div class="ai-label">Attachment ${sourceBadge(r.source)}</div><p>${esc(r.text)}</p>`;
  } catch (err) {
    out.innerHTML = `<p class="err">Couldn't read it: ${esc(err.message)}</p>`;
  }
  e.target.value = "";
});

// ── ask mailmate (streaming) ─────────────────────────────────────────────
async function ask(question) {
  const chat = $("chat");
  chat.insertAdjacentHTML("beforeend", `<div class="bubble you">${esc(question)}</div>`);
  const bubble = document.createElement("div");
  bubble.className = "bubble bot";
  bubble.textContent = "…";
  chat.appendChild(bubble);
  chat.scrollTop = chat.scrollHeight;
  try {
    const reminders = emails.filter(e => e.important).map(e => ({ subject: e.subject, from: e.fromName, priority: e.priority, summary: e.reason }));
    let first = true;
    for await (const chunk of AI.askMailmate(question, reminders)) {
      if (first) { bubble.textContent = ""; first = false; }
      bubble.textContent += chunk;
      chat.scrollTop = chat.scrollHeight;
    }
    if (first) bubble.textContent = "(no answer)";
  } catch (err) {
    bubble.textContent = `Couldn't answer: ${err.message}`;
    bubble.classList.add("err");
  }
}

// ── events ───────────────────────────────────────────────────────────────
document.querySelectorAll(".nav-item").forEach(b => b.addEventListener("click", () => { view = b.dataset.view; render(); }));
$("scan-btn").addEventListener("click", scan);
$("mail-list").addEventListener("click", e => {
  const card = e.target.closest("[data-id]");
  if (!card) return;
  const email = emails.find(x => x.id === card.dataset.id);
  if (email && email.important) openDetail(email);
  else if (email && !email.triaged) toast("Scan the inbox first");
  else if (email) toast("MailMate skipped this one — not important");
});
$("detail-close").addEventListener("click", () => $("detail").close());
document.querySelectorAll("[data-ai]").forEach(b => b.addEventListener("click", () => runAI(b.dataset.ai)));
$("chat-form").addEventListener("submit", e => { e.preventDefault(); const q = $("chat-input").value.trim(); if (!q || !needAI()) return; $("chat-input").value = ""; ask(q); });

$("enable-device").addEventListener("click", async e => {
  e.target.disabled = true;
  e.target.textContent = "Preparing on-device model…";
  $("device-label").textContent = "On-device: downloading…";
  const ok = aiReady && await AI.warmUpOnDevice(p => { $("device-label").textContent = `On-device: ${typeof p === "number" ? Math.round(p * 100) + "%" : "loading…"}`; });
  $("dot-device").classList.toggle("on", ok);
  $("device-label").textContent = ok ? "On-device: ready ⚡" : "On-device: not available (using cloud)";
  e.target.textContent = ok ? "On-device AI ready" : "On-device unavailable — cloud is used";
  toast(ok ? "On-device AI ready — triage runs privately on your device" : "On-device not available here; triage uses the cloud");
});

// ── welcome: real Gmail vs demo ──────────────────────────────────────────
const welcome = $("welcome");
$("choose-demo").addEventListener("click", () => welcome.classList.add("hidden"));

$("choose-gmail").addEventListener("click", async () => {
  const btn = $("choose-gmail");
  const original = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<span class="spin"></span> Connecting…';
  try {
    const gmail = await import("./gmail.js");
    await gmail.connect();
    btn.innerHTML = '<span class="spin"></span> Reading your inbox…';
    const real = await gmail.fetchInbox(12);
    welcome.classList.add("hidden");
    if (!real.length) return toast("No recent emails found — showing the demo instead.");
    emails = real.map(e => ({ ...e, triaged: false, important: null, priority: null, reason: "", source: "", summary: "" }));
    document.querySelector(".profile strong").textContent = "Your Gmail";
    document.querySelector(".profile span").textContent = `${real.length} recent emails`;
    $("view-eyebrow").textContent = "Your Gmail";
    render();
    toast('Connected! Click "Scan inbox with AI".');
  } catch (err) {
    btn.disabled = false;
    btn.innerHTML = original;
    toast(`Couldn't connect: ${err.message}`);
  }
});

// ── init ─────────────────────────────────────────────────────────────────
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
// Detect whether the browser can even do on-device AI (Chrome 139+ with the flag).
$("device-label").textContent = "LanguageModel" in self ? "On-device: available — tap Enable" : "On-device: not supported here (cloud used)";
render();     // show the demo inbox immediately
loadAI();     // then bring up the AI engine in the background
