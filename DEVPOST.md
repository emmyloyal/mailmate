# Devpost submission — paste-ready

**Project name:** MailMate — hybrid AI email reminders

**Tagline (elevator pitch):**
> Most email AI helps you read your inbox faster. MailMate solves the opposite problem — the important emails you never open — by triaging them on-device and reminding you, with cloud AI to act on them.

**Try it (live):** https://mailmate-hybrid.web.app
**Code:** https://github.com/emmyloyal/mailmate

---

## Inspiration
People miss the emails that cost them the most — an admission offer, a scholarship interview, a bank alert, an overdue invoice — not because they can't read them, but because those emails sit buried among newsletters and promos, and they never open the inbox in time. A normal inbox treats every email the same: the one that needs you today looks exactly like the weekend sale. We wanted an assistant that decides *for you* what matters, reaches out, and respects your privacy while doing it.

## What it does
MailMate reads your inbox (a real Gmail you connect, or a built-in demo), decides what actually needs you, and turns those emails into reminders you can act on:
- **Triage** — every email is sorted into "needs attention" (a reminder, with priority and reason) or filtered out as noise.
- **Summarize** — one line on what you need to do.
- **Draft a reply** — a ready-to-send response, opened in Gmail.
- **Extract to-dos** — a checklist with the deadline.
- **Read an attachment** — understands a photographed letter or an invoice (multimodal).
- **Ask MailMate** — a streaming chat over your important emails ("What's due this week?").

## How we built it (hybrid inference)
MailMate uses **two AI brains through Firebase AI Logic**, each for the job it's best at:
- **On-device (Gemini Nano):** triage runs with `getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE })`. It uses Chrome's built-in Gemini Nano when available — instant, and private, because the email text never leaves the device — and falls back to cloud automatically.
- **Cloud (Gemini via Firebase AI Logic):** the heavier work the small model can't do — summaries, replies, to-dos, multimodal attachments, and streaming chat.
- Every result reads `response.inferenceSource`, so each email shows a live **⚡ on-device** or **☁ cloud** badge — the hybrid split is visible, not hidden.

**Why this split:** the frequent, privacy-sensitive step (reading every email) belongs on-device; the occasional, heavy step (writing a reply, reading a document) belongs in the cloud. Stack: Firebase Hosting (installable PWA), Firebase App Check, vanilla JS + the Firebase Web SDK (no build step). Real inbox is read client-side, read-only, via Google Identity Services.

## Challenges we ran into
- **Model availability:** a newer flash model was overloaded and timing out; we moved to `gemini-flash-lite-latest` and added retry-with-backoff plus a streaming→non-streaming fallback so the demo never stalls.
- **Hybrid latency:** "prefer on-device" stalled when probing for a not-yet-ready local model, so we route straight to cloud until the on-device model is confirmed ready — triage went from minutes to ~1–2 seconds.
- **App Check + a static app:** wired App Check with a registered debug token (accepted for submissions) so the live site works for anyone.
- **Resilience:** the AI engine loads separately from the UI, so a slow network never blanks the inbox.

## Accomplishments we're proud of
A complete, deployed, genuinely useful product — not a mock-up — that makes hybrid inference tangible: you can *watch* the same app decide, per email, whether to think on your device or in the cloud.

## What we learned
How to apply Firebase AI Logic hybrid inference to a real workflow — matching each task to the right place (on-device for frequent/private, cloud for heavy), reading `inferenceSource`, and handling App Check, retries and graceful fallback for a reliable demo.

## What's next
Background inbox watching with push reminders, running more of the triage fully on-device as the models grow, and reminders that escalate until you reply.

## Built with
`firebase` · `firebase-ai-logic` · `gemini` · `gemini-nano` · `app-check` · `firebase-hosting` · `javascript` · `pwa` · `gmail-api` · `google-identity-services` · `html` · `css`
