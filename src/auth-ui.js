import { track } from "./posthog.js";
import { supabase, isSupabaseConfigured } from "./supabase.js";

const $ = (selector) => document.querySelector(selector);
const status = $("#auth-status");
const forms = $("#auth-forms");
const nav = $(".main-nav");
const topActions = $(".top-actions");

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
  document.querySelectorAll(".page").forEach(page => {
    page.classList.toggle("active", page.id === (signedIn ? "page-discover" : "page-auth"));
  });
  if (user) {
    const name = user.user_metadata?.display_name || "Valvet member";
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
  } else if (isSupabaseConfigured) {
    setStatus("Sign in or create an account to continue.", "info");
  }
  window.dispatchEvent(new CustomEvent("valvet:auth-state", {
    detail: { signedIn, uid: user?.id || null }
  }));
}

function authMessage(error) {
  const messages = {
    "Invalid login credentials": "Email or password is incorrect.",
    "Email not confirmed": "Please verify your email using the link sent to your inbox.",
    "User already registered": "That email already has an account. Please sign in.",
    "Password should be at least 8 characters": "Choose a password with at least 8 characters."
  };
  return messages[error?.message] || "The request could not be completed. Please try again.";
}

if (!isSupabaseConfigured || !supabase) {
  setStatus("VALVET Supabase is not configured. Add the public Supabase URL and publishable key to the hosting environment.", "error");
  if (forms) forms.hidden = true;
  showAppForUser(null);
} else {
  supabase.auth.onAuthStateChange((_event, session) => {
    showAppForUser(session?.user || null);
  });
  supabase.auth.getSession().then(({ data, error }) => {
    if (error) setStatus("Could not restore your secure session. Please sign in again.", "warning");
    showAppForUser(data?.session?.user || null);
  });
}

$("#signup-form")?.addEventListener("submit", async event => {
  event.preventDefault();
  if (!supabase) return setStatus("Supabase is not configured.", "error");
  const displayName = $("#signup-name").value.trim();
  const email = $("#signup-email").value.trim();
  const password = $("#signup-password").value;
  if (!displayName || !email || password.length < 8) {
    return setStatus("Enter your name, a valid email and a password of at least 8 characters.", "error");
  }
  if (!$("#signup-age").checked) {
    return setStatus("Valvet is for adults aged 18 and over. Please confirm your age to continue.", "error");
  }
  const button = event.currentTarget.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = "Creating account…";
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } }
    });
    if (error) throw error;
    track("sign_up_completed");
    if (!data.session) {
      setStatus("Account created. Check your email and confirm your address before signing in.", "success");
    } else {
      setStatus("Your account is ready. Welcome to Valvet.", "success");
    }
    event.currentTarget.reset();
  } catch (error) {
    track("sign_up_failed");
    setStatus(authMessage(error), "error");
  } finally {
    button.disabled = false;
    button.textContent = "Create account";
  }
});

$("#signin-form")?.addEventListener("submit", async event => {
  event.preventDefault();
  if (!supabase) return setStatus("Supabase is not configured.", "error");
  const email = $("#signin-email").value.trim();
  const password = $("#signin-password").value;
  const button = event.currentTarget.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = "Signing in…";
  try {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    track("sign_in_completed");
    event.currentTarget.reset();
  } catch (error) {
    track("sign_in_failed");
    setStatus(authMessage(error), "error");
  } finally {
    button.disabled = false;
    button.textContent = "Sign in";
  }
});

$("#reset-password")?.addEventListener("click", async () => {
  if (!supabase) return setStatus("Supabase is not configured.", "error");
  const email = $("#signin-email").value.trim();
  if (!email) return setStatus("Enter your email address in the sign-in form first.", "error");
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin
    });
    if (error) throw error;
    track("password_reset_requested");
    setStatus("Password reset email sent. Check your inbox.", "success");
  } catch (error) {
    setStatus(authMessage(error), "error");
  }
});

$("#signout-button")?.addEventListener("click", async () => {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) setStatus(authMessage(error), "error");
  else track("sign_out_completed");
});
