// Read the user's REAL recent inbox, client-side, read-only — via Google Identity Services.
// No server: the browser gets a short-lived gmail.readonly token and calls the Gmail API directly.
import { GOOGLE_CLIENT_ID } from "./firebase-config.js";

const SCOPE = "https://www.googleapis.com/auth/gmail.readonly";
let tokenClient = null;
let accessToken = null;

function ensureClient() {
  if (!window.google?.accounts?.oauth2) throw new Error("Google sign-in didn't load. Check your connection.");
  if (!GOOGLE_CLIENT_ID) throw new Error("Gmail sign-in isn't configured (missing GOOGLE_CLIENT_ID).");
  tokenClient ||= google.accounts.oauth2.initTokenClient({ client_id: GOOGLE_CLIENT_ID, scope: SCOPE, callback: () => {} });
}

/** Opens the Google consent popup and resolves with a read-only access token. */
export function connect() {
  ensureClient();
  return new Promise((resolve, reject) => {
    tokenClient.callback = resp => {
      if (resp.error) return reject(new Error(resp.error_description || resp.error));
      accessToken = resp.access_token;
      resolve(accessToken);
    };
    try { tokenClient.requestAccessToken({ prompt: accessToken ? "" : "consent" }); }
    catch (e) { reject(e); }
  });
}

async function api(path) {
  const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me${path}`, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (res.status === 401) throw new Error("Gmail access expired — connect again.");
  if (!res.ok) throw new Error(`Gmail API error ${res.status}`);
  return res.json();
}

/** Returns up to `max` recent inbox emails in the app's email shape (newest first). */
export async function fetchInbox(max = 12) {
  const list = await api(`/messages?q=${encodeURIComponent("in:inbox newer_than:7d -category:promotions -category:social")}&maxResults=${max}`);
  const ids = (list.messages || []).map(m => m.id);
  const emails = await Promise.all(ids.map(async id => {
    const m = await api(`/messages/${id}?format=full`);
    const headers = Object.fromEntries((m.payload?.headers || []).map(h => [h.name.toLowerCase(), h.value]));
    const { name, email } = parseAddress(headers.from || "");
    return {
      id: m.id,
      from: email,
      fromName: name || email,
      subject: headers.subject || "(no subject)",
      body: extractText(m.payload).slice(0, 2500),
      snippet: decodeEntities(m.snippet || ""),
      receivedAt: Number(m.internalDate) || Date.now(),
      hasAttachment: hasAttach(m.payload)
    };
  }));
  return emails.sort((a, b) => b.receivedAt - a.receivedAt);
}

// ── parsing helpers ─────────────────────────────────────────────────────────
function parseAddress(v) {
  const m = v.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>/);
  if (m) return { name: m[1].trim(), email: m[2].trim().toLowerCase() };
  return { name: v.trim(), email: v.trim().toLowerCase() };
}

function hasAttach(payload) {
  let found = false;
  (function walk(p) { if (!p) return; if (p.filename && p.body?.attachmentId) found = true; (p.parts || []).forEach(walk); })(payload);
  return found;
}

function extractText(payload) {
  const plain = [], html = [];
  (function walk(part) {
    if (!part) return;
    if (part.body?.data) {
      const text = b64url(part.body.data);
      if (part.mimeType === "text/plain") plain.push(text);
      else if (part.mimeType === "text/html") html.push(text);
    }
    (part.parts || []).forEach(walk);
  })(payload);
  if (plain.length) return plain.join("\n").replace(/\s+/g, " ").trim();
  return decodeEntities(html.join("\n").replace(/<(style|script)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

function b64url(data) {
  try { return decodeURIComponent(escape(atob(data.replace(/-/g, "+").replace(/_/g, "/")))); }
  catch { try { return atob(data.replace(/-/g, "+").replace(/_/g, "/")); } catch { return ""; } }
}

function decodeEntities(s) {
  return s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}
