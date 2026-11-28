# MailMate — submission materials (#BuildHybridAI 2026)

## Elevator pitch (one line)
Most email AI helps you read your inbox faster. MailMate solves the opposite problem — the important
emails you never open — by triaging them **on-device** and reminding you, with **cloud** AI to act on them.

## Inspiration
People miss the emails that cost them the most — an admission offer, a scholarship interview, a bank
alert, an overdue invoice — not because they can't read them, but because they never open the inbox in
time. We wanted an assistant that reaches out instead of waiting, and that respects privacy while doing it.

## What it does
- **Triages every email on-device** (Gemini Nano) to decide what truly needs you — instantly, and
  privately, because the text never leaves your browser.
- Turns the important ones into **reminders**, filtering out newsletters, promos and noise.
- For each reminder, **cloud Gemini** does the heavy lifting: a one-line **summary**, a **drafted reply**
  (opens in Gmail), a **to-do checklist with deadlines**, and **reading attachments** (a photographed
  admission letter or an invoice PDF).
- **"Ask MailMate"** — a streaming chat that answers "what's due this week?" over your important emails.

## How we used Firebase AI Logic hybrid inference (the core)
- Triage runs with `getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE })` — it uses the
  browser's built-in **Gemini Nano** when available and **falls back to cloud** automatically.
- The deeper features use `ONLY_IN_CLOUD` with **Gemini (3.8 Flash)** — tasks the small on-device model
  can't do (long output, multimodal attachments, streaming chat).
- Every result reads `response.inferenceSource`, so the UI shows a live **⚡ on-device / ☁ cloud** badge
  on each email — the hybrid split is visible, not hidden.
- **Why hybrid is the right design here:** the high-frequency, privacy-sensitive step (triaging every
  incoming email) belongs on-device; the occasional, heavier step (summarize, draft, read a document)
  belongs in the cloud. MailMate puts each where it fits.

## How we built it
Firebase Hosting (static PWA, no build step) · Firebase AI Logic (hybrid) · Firebase App Check ·
vanilla JS + the Firebase Web SDK from Google's CDN. Installable, works offline, mobile-friendly.

## Challenges
- Keeping the demo solid when the on-device model isn't present (older Chrome): the app degrades
  gracefully to cloud so it always works.
- Transient model-overload (500s): added automatic retry with backoff.
- Decoupling the AI engine load from the UI so a slow CDN never blanks the inbox.

## What's next
Connect real Gmail (read-only), push reminders to the phone via FCM, and run more of the triage fully
on-device as the on-device models grow.

---

## Demo video script (2–3 min)
1. **(0:00) The problem** — "People miss important emails because they never open the inbox. MailMate
   fixes that — with hybrid AI." Show the inbox of 8 emails.
2. **(0:20) On-device triage** — Click **Enable on-device AI** (sidebar turns ready ⚡). Click
   **Scan inbox with AI**. Narrate: "Each email is triaged on my device by Gemini Nano — instant, and
   the text never leaves my browser." Point to the **⚡ on-device** badges and the junk being filtered out.
3. **(1:00) Cloud power** — Open the admission reminder. Click **Summarize**, **Draft a reply**
   (show it opening in Gmail), **Extract to-dos** (note the deadline). "For the heavy lifting, it switches
   to cloud Gemini — note the ☁ badge."
4. **(1:40) Attachment** — On the admission email, **Read attachment** → upload a letter image → it pulls
   out the deadline and fee. "Multimodal, in the cloud."
5. **(2:10) Ask MailMate** — Type "What's due this week?" → the answer streams in. 
6. **(2:30) Close** — "On-device for speed and privacy, cloud for depth — hybrid AI, built on Firebase
   AI Logic." Show the live URL.
