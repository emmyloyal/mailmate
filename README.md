# 📬 MailMate — hybrid AI email reminders

**Most email AI helps you read your inbox faster. MailMate solves the opposite problem — the important
emails you never open — by triaging them _on your device_ and reminding you, with _cloud_ AI to act on them.**

🔗 **Live demo: https://mailmate-hybrid.web.app** &nbsp;·&nbsp; Built for **#BuildHybridAI 2026** with **Firebase AI Logic**.

> Open the link and click **Scan inbox with AI** — no sign-up, no setup. It triages a sample inbox,
> filters the noise, and turns the emails that matter into reminders you can act on.

---

## The problem
People miss the emails that cost them the most — an admission offer, a scholarship interview, a bank
alert, an overdue invoice — not because they can't read them, but because they never open the inbox in
time. MailMate reaches out instead of waiting, and decides *for you* what deserves attention.

## What it does
1. **Triages every email** to decide what truly needs you, filtering out newsletters, promos and noise.
2. Turns the important ones into **reminders** with a priority and a reason.
3. For any reminder, gives you cloud-powered actions:
   - ✨ **Summarize** — one line on what you need to do
   - ↩ **Draft a reply** — opens ready-to-send in Gmail
   - ☑ **Extract to-dos** — a checklist with any deadline
   - 📎 **Read an attachment** — understands a photographed letter or invoice (multimodal)
4. **Ask MailMate** — a streaming chat over your important emails ("What's due this week?").

## 🔀 The hybrid AI — the heart of the project

MailMate uses **two AI brains through Firebase AI Logic**, each for the job it's best at:

| | On-device (Gemini Nano) | Cloud (Gemini via Firebase AI Logic) |
|---|---|---|
| **Job** | Triage every email: *"does this need me?"* | Summaries, replies, to-dos, chat, reading attachments |
| **Why** | Instant, **private** — the email text never leaves your device | Powerful — handles long output, multimodal, conversation |
| **How often** | Every email (high frequency) | Only when you ask (occasional, heavier) |

- Triage runs with `getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE })` — it uses the
  browser's built-in **Gemini Nano** when available and **falls back to cloud automatically**.
- Every result reads **`response.inferenceSource`**, so each email shows a live **⚡ on-device** or
  **☁ cloud** badge — the hybrid split is visible, not hidden.

**Why this split is the right design:** the frequent, privacy-sensitive step (reading every incoming
email) belongs on-device; the occasional, heavy step (writing a reply, reading a document) belongs in
the cloud. MailMate puts each where it fits — that *is* hybrid inference, applied to a real problem.

## How it maps to the hackathon
- ✅ **All AI routed through Firebase AI Logic** (`firebase/ai`).
- ✅ **Hybrid on-device + cloud** inference, with on-device = **Gemini Nano** on Chrome.
- ✅ **Firebase App Check** enforced (debug token for this submission, per the rules).
- ✅ **Firebase Hosting** for the live, installable **PWA** (works offline, mobile-friendly).
- ✅ A **complete, working product** you can use right now — not a mock-up.

## Try it
**Instantly (cloud):** open **https://mailmate-hybrid.web.app** → **Scan inbox with AI**.

**Full hybrid (see ⚡ on-device):** in Chrome 139+ on desktop:
1. Enable these flags, then relaunch Chrome:
   - `chrome://flags/#optimization-guide-on-device-model` → **Enabled BypassPerfRequirement**
   - `chrome://flags/#prompt-api-for-gemini-nano` → **Enabled**
   - `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` → **Enabled**
2. At `chrome://components`, update **"Optimization Guide On Device Model"** (downloads Gemini Nano).
3. On the site, click **Enable on-device AI**, then **Scan** — triage now shows **⚡ on-device**.

If on-device isn't available, MailMate automatically uses the cloud, so the demo always works.

## Tech
Firebase AI Logic (hybrid) · Firebase Hosting · Firebase App Check · vanilla JS + the Firebase Web SDK
(Google CDN, no build step) · PWA. Cloud model: `gemini-flash-lite-latest`. On-device: Gemini Nano.

## How it works (flow)
```
 Email ──► triageEmail()  ──PREFER_ON_DEVICE──►  Gemini Nano (on device)  ─┐
                                                                            ├─► important? → Reminder
                                                └──fallback──► Gemini (cloud) ┘
 Reminder ──► Summarize / Draft reply / To-dos / Ask / Read attachment ──► Gemini (cloud)
```

## Run / deploy locally
```
cd public && python -m http.server 4500        # open http://localhost:4500 in Chrome
# deploy:  npm i -g firebase-tools && firebase login && firebase deploy --only hosting
```
Add your own Firebase config in `public/firebase-config.js` and register an App Check debug token
(App Check → Apps → ⋮ → Manage debug tokens). See `SUBMISSION.md` for the demo-video script.

## Privacy
On-device triage means the quick *"is this important?"* pass never sends email text anywhere. Only the
deeper, opt-in cloud actions send content to Gemini. This build stores nothing server-side.

## Project structure
```
public/ai.js              the hybrid AI engine (on-device + cloud, via Firebase AI Logic)
public/app.js             UI logic
public/demo-data.js       the sample inbox
public/firebase-config.js Firebase config + model + App Check token
public/index.html + css   the dashboard (PWA)
firebase.json             Firebase Hosting config
SUBMISSION.md             pitch + demo-video script
```
