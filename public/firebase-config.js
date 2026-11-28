// ─────────────────────────────────────────────────────────────────────────
// PASTE YOUR FIREBASE CONFIG HERE
// Firebase console → Project settings (gear icon) → "Your apps" → Web app →
// "SDK setup and configuration" → Config. Copy the object into firebaseConfig below.
// ─────────────────────────────────────────────────────────────────────────
export const firebaseConfig = {
  apiKey: "AIzaSyAicEFek5LHUEy9K_ym8aMLb_w_sF6dsXA",
  authDomain: "mailmate-hybrid.firebaseapp.com",
  projectId: "mailmate-hybrid",
  storageBucket: "mailmate-hybrid.firebasestorage.app",
  messagingSenderId: "311961749504",
  appId: "1:311961749504:web:397d7afb6e8f937e53b0e5"
};

// The cloud Gemini model. "gemini-flash-lite-latest" is the fast, lightweight, high-availability
// tier — ideal for quick triage and the chat/summary tasks, and far less prone to overload than
// the heavier flash models (which were erroring/overloaded during testing).
export const CLOUD_MODEL = "gemini-flash-lite-latest";

// Use the registered App Check debug token everywhere (localhost AND the deployed site).
// The hackathon explicitly accepts debug tokens for submissions, so this keeps the live
// demo working for judges without a reCAPTCHA setup. For a real launch, switch to reCAPTCHA
// (set RECAPTCHA_SITE_KEY) and make this localhost-only again.
export const USE_APPCHECK_DEBUG = true;

// A FIXED debug token for local testing — register this once in Firebase
// (App Check → Apps → ⋮ → Manage debug tokens). Then any browser on localhost works,
// with no DevTools needed. Only used on localhost; the live site uses reCAPTCHA instead.
export const APPCHECK_DEBUG_TOKEN = "e413b016-b5a0-4fcd-9c42-79cdbf58efc1";

// Optional: your reCAPTCHA Enterprise site key for App Check in production.
// Leave empty while developing — the debug token covers localhost.
export const RECAPTCHA_SITE_KEY = "";

// Google OAuth web client ID — lets the app read the user's REAL Gmail (read-only, client-side).
// Add this site's URL to the client's "Authorized JavaScript origins" in Google Cloud Console.
export const GOOGLE_CLIENT_ID = "772718297196-s7t1r0rpefr6a3auo1rjcsvmaot93529.apps.googleusercontent.com";
