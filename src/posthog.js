import posthog from "posthog-js";

// This is the public PostHog project token, not a personal API key.
// Configure it as VITE_POSTHOG_KEY in the build environment.
// PostHog project tokens (phc_...) are public browser keys by design.
// The env variable can override this value for another deployment/project.
const projectToken = (import.meta.env.VITE_POSTHOG_KEY || "phc_rsB6WkHoZrGEWWssoESQ9CxqiXZXrbFmcNH7ykvsUbFN").trim();
const isConfigured = Boolean(projectToken);

if (isConfigured) {
  posthog.init(projectToken, {
    // Valvet's PostHog account is hosted in the EU region.
    api_host: "https://eu.i.posthog.com",
    defaults: "2026-08-30",

    // Privacy-first defaults for an 18+ companion app:
    // do not record private chat screens, form interactions, or session playback.
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: false,
    disable_session_recording: true,

    // Capture uncaught application errors without collecting console output.
    capture_exceptions: {
      capture_unhandled_errors: true,
      capture_unhandled_rejections: true,
      capture_console_errors: false,
    },
  });
}

export function track(eventName, properties = {}) {
  if (!isConfigured) return;
  posthog.capture(eventName, properties);
}

// app.js is a classic browser module and uses this narrow wrapper for events.
window.valvetAnalytics = Object.freeze({ track });

export default posthog;
