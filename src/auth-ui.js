import { track } from "./posthog.js";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db, isConfigured } from "./firebase.js";

const $ = (selector) => document.querySelector(selector);
const status = $("#auth-status");
const forms = $("#auth-forms");
const nav = $(".main-nav");
const topActions = $(".top-actions");
let accountCreationInProgress = false;

function setStatus(message, kind = "info") {
  if (!status) return;
  status.textContent = message;
  status.dataset.kind = kind;
  status.hidden = false;
}

function showAppForUser(user) {
  const signedIn = Boolean(user);

  if (nav) nav.hidden = !signedIn;
  if (topActions) topActions.hidden = !signedIn;

  document.querySelectorAll(".page").forEach((page) => {
    page.classList.toggle("active", page.id === (signedIn ? "page-discover" : "page-auth"));
  });

  if (user) {
    const name = user.displayName || "Valvet member";
    const email = user.email || "";
    const nameElement = $("#account-display-name");
    const emailElement = $("#account-email");
    const avatar = $("#account-avatar");
    if (nameElement) nameElement.textContent = name;
    if (emailElement) emailElement.textContent = email;
    if (avatar) avatar.textContent = name.trim().charAt(0).toUpperCase() || "V";
    const headerAvatar = $(".avatar-button");
    if (headerAvatar) headerAvatar.textContent = name.trim().charAt(0).toUpperCase() || "V";
    setStatus("You're signed in. Welcome to Valvet.", "success");
  } else if (isConfigured) {
    setStatus("Sign in or create an account to continue.", "info");
  }

  window.dispatchEvent(new CustomEvent("valvet:auth-state", {
    detail: { signedIn, uid: user?.uid || null }
  }));
}

function firebaseMessage(error) {
  const messages = {
    "auth/email-already-in-use": "That email address already has an account. Please sign in.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/weak-password": "Choose a password with at least 8 characters.",
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/user-disabled": "This account has been disabled. Please contact support.",
    "auth/too-many-requests": "Too many attempts. Please wait and try again.",
    "auth/network-request-failed": "Network problem. Check your connection and try again.",
    "auth/operation-not-allowed": "Email/Password sign-in is not enabled in Firebase yet."
  };
  return messages[error?.code] || "The request could not be completed. Please try again.";
}

async function ensureUserProfile(user) {
  if (!db || !user) return;
  try {
    const profileRef = doc(db, "users", user.uid);
    const profile = await getDoc(profileRef);
    if (!profile.exists()) {
      await setDoc(profileRef, {
        displayName: user.displayName || "Valvet member",
        email: user.email || "",
        createdAt: serverTimestamp()
      });
    }
  } catch (error) {
    console.warn("Valvet profile sync failed:", error);
    setStatus("You're signed in, but your profile could not be synced yet. Some account features may be unavailable until database access is configured.", "warning");
  }
}

if (!isConfigured || !auth) {
  setStatus("Valvet accounts are not configured yet. Please contact support.", "error");
  if (forms) forms.hidden = true;
  showAppForUser(null);
} else {
  onAuthStateChanged(auth, (user) => {
    if (user && !user.emailVerified) {
      // Firebase signs a new user in immediately after account creation.
      // Let the signup handler send the verification email before signing out.
      if (accountCreationInProgress) return;
      void signOut(auth).finally(() => {
        setStatus("Please verify your email address using the link we sent before signing in to Valvet.", "warning");
      });
      return;
    }
    showAppForUser(user);
    if (user) void ensureUserProfile(user);
  });
}

$("#signup-form")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!auth || !db) return setStatus("Valvet accounts are not ready. Please try again shortly.", "error");

  const displayName = $("#signup-name").value.trim();
  const email = $("#signup-email").value.trim();
  const password = $("#signup-password").value;
  const confirmsAdult = $("#signup-age").checked;

  if (!displayName || !email || password.length < 8) {
    return setStatus("Enter your name, a valid email and a password of at least 8 characters.", "error");
  }
  if (!confirmsAdult) {
    return setStatus("Valvet is for adults aged 18 and over. Please confirm your age to continue.", "error");
  }

  const button = event.currentTarget.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = "Creating account…";

  try {
    accountCreationInProgress = true;
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    track("sign_up_completed");
    await updateProfile(credential.user, { displayName });

    let verificationSent = false;
    try {
      await sendEmailVerification(credential.user);
      verificationSent = true;
    } catch (verificationError) {
      console.warn("Valvet verification email could not be sent:", verificationError);
    }

    let profileSaved = true;
    try {
      await setDoc(doc(db, "users", credential.user.uid), {
        displayName,
        email: credential.user.email,
        createdAt: serverTimestamp()
      });
    } catch (profileError) {
      profileSaved = false;
      console.error("Valvet profile write failed:", profileError);
    }

    await signOut(auth);

    if (!verificationSent) {
      setStatus("Your account was created, but the verification email could not be sent. Try signing in again to request another email, or contact support.", "warning");
    } else if (!profileSaved) {
      setStatus("Your verification email was sent. The profile could not be saved yet; after verifying your email, sign in and Valvet will retry the profile setup.", "warning");
    } else {
      setStatus("Your Valvet account has been created. Check your inbox (and spam folder) for the verification link, verify your email, then sign in.", "success");
    }

    event.currentTarget.reset();
  } catch (error) {
    track("sign_up_failed");
    setStatus(firebaseMessage(error), "error");
  } finally {
    accountCreationInProgress = false;
    button.disabled = false;
    button.textContent = "Create account";
  }
});

$("#signin-form")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!auth) return setStatus("Valvet accounts are not ready. Please try again shortly.", "error");

  const email = $("#signin-email").value.trim();
  const password = $("#signin-password").value;
  const button = event.currentTarget.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = "Signing in…";

  try {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    await reload(credential.user);

    if (!credential.user.emailVerified) {
      try {
        await sendEmailVerification(credential.user);
      } catch (verificationError) {
        // Firebase may rate-limit repeated verification emails. The existing
        // verification link remains valid if one was already sent.
      }
      await signOut(auth);
      setStatus("Please verify your email using the link sent to your inbox, then sign in again. Check your spam folder too.", "warning");
      return;
    }

    track("sign_in_completed");
    event.currentTarget.reset();
  } catch (error) {
    track("sign_in_failed");
    setStatus(firebaseMessage(error), "error");
  } finally {
    button.disabled = false;
    button.textContent = "Sign in";
  }
});

$("#reset-password")?.addEventListener("click", async () => {
  if (!auth) return setStatus("Valvet accounts are not ready.", "error");
  const email = $("#signin-email").value.trim();
  if (!email) return setStatus("Enter your email address in the sign-in form first.", "error");
  try {
    await sendPasswordResetEmail(auth, email);
    track("password_reset_requested");
    setStatus("Password reset email sent. Check your inbox.", "success");
  } catch (error) {
    setStatus(firebaseMessage(error), "error");
  }
});

$("#signout-button")?.addEventListener("click", async () => {
  if (!auth) return;
  try {
    await signOut(auth);
    track("sign_out_completed");
  } catch (error) {
    setStatus(firebaseMessage(error), "error");
  }
});
