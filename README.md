# 📬 MailMate — hybrid AI email reminders

**Built for #BuildHybridAI 2026 with Firebase AI Logic** &nbsp;·&nbsp; 🔗 **Live demo: https://mailmate-hybrid.web.app**

> Open the link and click **Scan inbox with AI** — no sign-up, no setup.

---

## 🙁 The problem

People miss the emails that cost them the most — an **admission offer**, a **scholarship interview**, a
**bank alert**, an **overdue invoice** — not because they can't read them, but because those emails sit
buried among newsletters, promos and notifications, and they never open the inbox in time.

A normal inbox treats every email the same. The one that needs you *today* looks exactly like the
weekend sale.

![MailMate inbox — a mix of important emails and noise](docs/screenshot-inbox.png)

## 🙂 The solution

MailMate reads your inbox, **decides what actually matters**, and turns those emails into reminders you
can act on — so the important ones never slip past you. And it does the fast, private part **right on
your device**.

### 1. It triages your inbox automatically
Click **Scan**, and MailMate sorts every email: the ones that need you become **reminders** with a
priority and a reason; the newsletters and promos are filtered out. Each email shows whether it was
judged **⚡ on-device** or **☁ in the cloud**.

![After scanning — important emails become reminders, noise filtered out](docs/screenshot-reminders.png)

*5 emails flagged as needing attention (admission, bank alert, scholarship, invoice, interview); the
sale and newsletter marked "not important".*

### 2. It helps you act on them
Open any reminder and let the cloud AI do the work — a one-line **summary**, a ready-to-send **drafted
reply**, a **to-do checklist** with the deadline, or **read an attachment** (a photographed letter or
invoice).

![Draft a reply — the cloud AI writes a ready-to-send response](docs/screenshot-reply.png)

### 3. Ask about your emails
**Ask MailMate** answers questions over your important emails in a streaming chat.

![Ask MailMate — "What is due this week?" answered from your emails](docs/screenshot-ask.png)

---

## 🔀 How the hybrid AI works (the heart of the project)

MailMate uses **two AI brains through Firebase AI Logic**, each for the job it's best at:

| | ⚡ On-device (Gemini Nano) | ☁ Cloud (Gemini via Firebase AI Logic) |
|---|---|---|
| **Job** | Triage every email: *"does this need me?"* | Summaries, replies, to-dos, chat, reading attachments |
| **Why** | Instant, and **private** — the email text never leaves your device | Powerful — long output, multimodal, conversation |
| **How often** | Every email (high frequency) | Only when you ask (occasional, heavier) |

- Triage runs with `getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE })` — it uses the
  browser's built-in **Gemini Nano** when available and **falls back to cloud automatically**.
- Every result reads **`response.inferenceSource`**, so each email shows a live **⚡ on-device** or
  **☁ cloud** badge — the hybrid split is visible, not hidden.

**Why this split is the right design:** the frequent, privacy-sensitive step (reading every incoming
email) belongs on-device; the occasional, heavy step (writing a reply, reading a document) belongs in
the cloud. MailMate puts each where it fits — that *is* hybrid inference, applied to a real problem.

## ✅ How it meets the hackathon brief
- **All AI routed through Firebase AI Logic** (`firebase/ai`).
- **Hybrid on-device + cloud** inference; on-device = **Gemini Nano** on Chrome.
- **Firebase App Check** enforced (debug token for this submission, per the rules).
- **Firebase Hosting** for the live, installable **PWA** (works offline, mobile-friendly).
- A **complete, working product** you can use right now.

## ▶️ Try it
**Instantly (cloud):** open **https://mailmate-hybrid.web.app** → **Scan inbox with AI**.

**Full hybrid (see ⚡ on-device)** — Chrome 139+ on desktop:
1. Enable these flags, then relaunch Chrome:
   `chrome://flags/#optimization-guide-on-device-model` → **Enabled BypassPerfRequirement**,
   `chrome://flags/#prompt-api-for-gemini-nano` → **Enabled**,
   `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` → **Enabled**
2. At `chrome://components`, update **"Optimization Guide On Device Model"** (downloads Gemini Nano).
3. On the site, click **Enable on-device AI**, then **Scan** — triage now shows **⚡ on-device**.

## 🛠 Tech
Firebase AI Logic (hybrid) · Firebase Hosting · Firebase App Check · vanilla JS + the Firebase Web SDK
(Google CDN, no build step) · PWA. Cloud model: `gemini-flash-lite-latest`. On-device: Gemini Nano.

```
 Email ──► triageEmail()  ──PREFER_ON_DEVICE──►  Gemini Nano (on device)  ─┐
                                                                            ├─► important? → Reminder
                                                └──fallback──► Gemini (cloud) ┘
 Reminder ──► Summarize / Draft reply / To-dos / Ask / Read attachment ──► Gemini (cloud)
```

## 🔒 Privacy
On-device triage means the quick *"is this important?"* pass never sends email text anywhere. Only the
deeper, opt-in cloud actions send content to Gemini. This build stores nothing server-side.

## 📁 Project structure
```
public/ai.js              the hybrid AI engine (on-device + cloud, via Firebase AI Logic)
public/app.js             UI logic
public/demo-data.js       the sample inbox
public/firebase-config.js Firebase config + model + App Check token
public/index.html + css   the dashboard (PWA)
firebase.json             Firebase Hosting config
docs/                     screenshots
SUBMISSION.md             pitch + demo-video script
```
