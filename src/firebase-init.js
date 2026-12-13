import { app, auth, db, isConfigured } from "./firebase.js";

// Browser SDK handles only public client configuration. Keep all private keys
// and payment credentials on trusted servers.
window.valvetFirebase = Object.freeze({ app, auth, db, isConfigured });
window.dispatchEvent(new CustomEvent("valvet:firebase-ready", {
  detail: { isConfigured }
}));
