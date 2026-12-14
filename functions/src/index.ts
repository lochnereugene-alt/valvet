import { initializeApp, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";

if (getApps().length === 0) {
  initializeApp();
}

const db = getFirestore();

/**
 * Minimal authenticated backend foundation.
 *
 * This endpoint deliberately returns only the caller's own profile.
 * Wallet, payment, entitlement, AI and admin operations are not exposed yet.
 */
export const getMyProfile = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Sign in to access your profile.");
  }

  const uid = request.auth.uid;
  const profileSnapshot = await db.collection("users").doc(uid).get();

  if (!profileSnapshot.exists) {
    return { exists: false, profile: null };
  }

  const data = profileSnapshot.data() ?? {};

  // Return an explicit allowlist rather than the complete Firestore document.
  return {
    exists: true,
    profile: {
      displayName:
        typeof data.displayName === "string" ? data.displayName : "",
      email: typeof data.email === "string" ? data.email : "",
      createdAt: data.createdAt?.toDate?.()?.toISOString?.() ?? null,
    },
  };
});
