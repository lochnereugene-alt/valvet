import crypto from "node:crypto";
import admin from "firebase-admin";

function initFirebaseAdmin() {
  if (admin.apps.length) return admin.firestore();
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("Missing FIREBASE_SERVICE_ACCOUNT.");
  const serviceAccount = JSON.parse(raw);
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: process.env.FIREBASE_PROJECT_ID || serviceAccount.project_id || "valvet-706ea"
  });
  return admin.firestore();
}

function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    body: JSON.stringify(payload)
  };
}

function parseForm(rawBody) {
  const out = {};
  for (const [key, value] of new URLSearchParams(rawBody)) out[key] = value;
  return out;
}

function extractPayload(event) {
  let raw = event.body || "";
  if (event.isBase64Encoded && raw) raw = Buffer.from(raw, "base64").toString("utf8");
  const type = String(event.headers?.["content-type"] || event.headers?.["Content-Type"] || "").toLowerCase();
  if (type.includes("application/json") || raw.trim().startsWith("{")) return raw ? JSON.parse(raw) : {};
  return parseForm(raw);
}

function safeEqualHex(a, b) {
  if (!/^[a-f0-9]{64}$/i.test(String(a)) || !/^[a-f0-9]{64}$/i.test(String(b))) return false;
  const left = Buffer.from(a, "hex");
  const right = Buffer.from(b, "hex");
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

async function verifyMailgun(db, payload) {
  const key = process.env.MAILGUN_WEBHOOK_SIGNING_KEY;
  if (!key) throw new Error("MAILGUN_WEBHOOK_SIGNING_KEY is not configured.");
  const timestamp = String(payload.timestamp || "");
  const token = String(payload.token || "");
  const signature = String(payload.signature || "");
  const seconds = Number(timestamp);
  const now = Math.floor(Date.now() / 1000);
  if (!/^\d{10}$/.test(timestamp) || !token || Math.abs(now - seconds) > 300) return false;

  const expected = crypto.createHmac("sha256", key).update(timestamp + token).digest("hex");
  if (!safeEqualHex(expected, signature)) return false;

  const tokenId = crypto.createHash("sha256").update(token).digest("hex");
  await db.collection("mailgun_tokens").doc(tokenId).create({
    usedAt: admin.firestore.FieldValue.serverTimestamp(),
    expiresAt: admin.firestore.Timestamp.fromMillis(Date.now() + 24 * 60 * 60 * 1000)
  });
  return true;
}

function senderAddress(value = "") {
  const match = String(value).match(/<([^>]+)>/);
  return (match ? match[1] : String(value)).trim().toLowerCase();
}

function allowedSender(sender) {
  const configured = String(process.env.ALLOWED_BANK_SENDERS || "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
  if (!configured.length) throw new Error("ALLOWED_BANK_SENDERS must contain approved exact sender addresses.");
  const address = senderAddress(sender);
  return configured.includes(address);
}

function cleanText(value = "") {
  return String(value)
    .replace(/&nbsp;|&#160;/gi, " ").replace(/&amp;/gi, "&")
    .replace(/&#39;|&apos;/gi, "'").replace(/&quot;/gi, '"')
    .replace(/<\/(tr|p|div|li|h[1-6]|br)>/gi, "\n")
    .replace(/<\/(td|th)>/gi, " : ").replace(/<[^>]+>/g, " ")
    .replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n").trim();
}

function extractReference(text) {
  const clean = cleanText(text);
  const match = clean.match(/\bVLV[\s\-–]?([A-Z0-9]{4,12})\b/i);
  return match ? `VLV-${match[1].toUpperCase()}` : null;
}

function parseAmount(value) {
  let raw = String(value || "").replace(/\s/g, "");
  if (!raw) return null;
  if (/^\d{1,3}(,\d{3})+\.\d{2}$/.test(raw)) raw = raw.replace(/,/g, "");
  else if (/^\d{1,3}(\.\d{3})+,\d{2}$/.test(raw)) raw = raw.replace(/\./g, "").replace(",", ".");
  else if (/^\d+,\d{2}$/.test(raw)) raw = raw.replace(",", ".");
  else if (/^\d{1,3}(,\d{3})+$/.test(raw)) raw = raw.replace(/,/g, "");
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

function extractAmount(text) {
  const lines = cleanText(text).split("\n").map(x => x.trim()).filter(Boolean);
  const excluded = /balance|overdraft|limit/i;
  const patterns = [
    /(?:amount|credit\s*amount|payment\s*amount|deposit\s*amount)\s*[:\-–]?\s*(?:ZAR\s*|R\s*)?([0-9][0-9\s,.]*)/i,
    /(?:credited|deposited|received)\s+(?:to\s+your\s+account\s+)?(?:ZAR\s*|R\s*)([0-9][0-9\s,.]*)/i,
    /(?:ZAR\s*|R\s*)([0-9][0-9\s,.]*)\s+(?:was\s+)?(?:credited|deposited|received)/i
  ];
  for (const line of lines) {
    if (excluded.test(line)) continue;
    for (const pattern of patterns) {
      const match = line.match(pattern);
      if (match) {
        const amount = parseAmount(match[1]);
        if (amount !== null) return amount;
      }
    }
  }
  return null;
}

export async function handler(event) {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers: { "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" }, body: "" };
  }
  if (event.httpMethod !== "POST") return jsonResponse(405, { error: "Method not allowed. Use POST." });

  try {
    const db = initFirebaseAdmin();
    const payload = extractPayload(event);
    if (!(await verifyMailgun(db, payload))) return jsonResponse(401, { error: "Invalid Mailgun webhook signature." });

    const sender = payload.sender || payload.from || payload.From || payload.envelopeSender || "";
    if (!allowedSender(sender)) return jsonResponse(200, { ok: true, ignored: true, reason: "sender_not_allowed" });

    const subject = String(payload.subject || payload.Subject || "");
    const body = String(payload["body-plain"] || payload["stripped-text"] || payload.text || payload.body || payload["body-html"] || payload.html || "");
    const reference = extractReference(subject + "\n" + body);
    const amountZar = extractAmount(subject + "\n" + body);
    if (!reference || amountZar === null) {
      return jsonResponse(200, { ok: true, queued: false, reason: "reference_or_amount_not_found" });
    }

    const candidateId = crypto.createHash("sha256").update(`${reference}| ${amountZar.toFixed(2)}|${String(payload.timestamp)}|${String(payload.token)}`).digest("hex");
    const candidateRef = db.collection("bank_deposit_candidates").doc(candidateId);
    await candidateRef.create({
      reference,
      amountZar,
      sender: senderAddress(sender),
      subject: subject.slice(0, 500),
      status: "awaiting_independent_verification",
      source: "mailgun_bank_email",
      receivedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    // Deliberately do not approve EFT orders or modify customer wallets here.
    return jsonResponse(202, { ok: true, queued: true, reference, amountZar, status: "awaiting_independent_verification" });
  } catch (err) {
    if (err?.code === 6 || err?.code === "already-exists") {
      return jsonResponse(200, { ok: true, duplicate: true });
    }
    console.error("bank-email-webhook error:", err);
    return jsonResponse(500, { error: "Failed to process inbound deposit email." });
  }
}
