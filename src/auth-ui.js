import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db, isConfigured } from "./firebase.js";

const $ = (selector) => document.querySelector(selector);
const status = $("#auth-status");
const forms = $("#auth-forms");
const signedInPanel = $("#signed-in-panel");

function setStatus(message, kind = "info") {
  status.textContent = message;
  status.dataset.kind = kind;
  status.hidden = false;
}

function firebaseMessage(error) {
  const messages = {
    "auth/email-already-in-use": "That email address already has an account. Please sign in.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/weak-password": "Please choose a password with at least 8 characters.",
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/user-disabled": "This account has been disabled. Please contact support.",
    "auth/too-many-requests": "Too many attempts. Please wait and try again.",
    "auth/network-request-failed": "Network problem. Check your connection and try again."
  };
  return messages[error?.code] || "The request could not be completed. Please try again.";
}

if (!isConfigured || !auth) {
  setStatus("Firebase is not configured. Check the Valvet Firebase project settings.", "error");
  forms.hidden = true;
} else {
  onAuthStateChanged(auth, (user) => {
    forms.hidden = Boolean(user);
    signedInPanel.hidden = !user;
    if (user) {
      $("#signed-in-email").textContent = user.email || "No email address";
      setStatus("You are securely signed in.", "success");
    } else {
      setStatus("Your account is protected by Firebase Authentication.", "info");
    }
  });
}

$("#signup-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!auth || !db) return setStatus("Firebase is not ready. Please try again shortly.", "error");

  const displayName = $("#signup-name").value.trim();
  const email = $("#signup-email").value.trim();
  const password = $("#signup-password").value;

  if (!displayName || !email || password.length < 8) {
    return setStatus("Enter your name, a valid email and a password of at least 8 characters.", "error");
  }

  const button = event.currentTarget.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = "Creating account…";

  try {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName });

    try {
      await setDoc(doc(db, "users", credential.user.uid), {
        displayName,
        email: credential.user.email,
        createdAt: serverTimestamp()
      });
      setStatus("Account created. Welcome to Valvet.", "success");
    } catch (profileError) {
      console.error("Valvet profile write failed:", profileError);
      setStatus("Your login was created, but the profile database is not ready. Enable Firestore and deploy firestore.rules.", "warning");
    }

    event.currentTarget.reset();
  } catch (error) {
    setStatus(firebaseMessage(error), "error");
  } finally {
    button.disabled = false;
    button.textContent = "Create account";
  }
});

$("#signin-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!auth) return setStatus("Firebase is not ready. Please try again shortly.", "error");

  const email = $("#signin-email").value.trim();
  const password = $("#signin-password").value;
  const button = event.currentTarget.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = "Signing in…";

  try {
    await signInWithEmailAndPassword(auth, email, password);
    setStatus("Signed in successfully.", "success");
    event.currentTarget.reset();
  } catch (error) {
    setStatus(firebaseMessage(error), "error");
  } finally {
    button.disabled = false;
    button.textContent = "Sign in";
  }
});

$("#reset-password").addEventListener("click", async () => {
  if (!auth) return setStatus("Firebase is not ready.", "error");
  const email = $("#signin-email").value.trim();
  if (!email) return setStatus("Enter your email address in the sign-in form first.", "error");
  try {
    await sendPasswordResetEmail(auth, email);
    setStatus("Password reset email sent. Check your inbox.", "success");
  } catch (error) {
    setStatus(firebaseMessage(error), "error");
  }
});

$("#signout-button").addEventListener("click", async () => {
  try {
    await signOut(auth);
    setStatus("You have signed out.", "success");
  } catch (error) {
    setStatus(firebaseMessage(error), "error");
  }
});
