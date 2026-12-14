import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc
} from "firebase/firestore";
import { db } from "./src/firebase.js";

(() => {
"use strict";
const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
const storage = {
  get(key, fallback) {
    try {
      const value = localStorage.getItem("valvet_" + key);
      return value === null ? fallback : JSON.parse(value);
    } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem("valvet_" + key, JSON.stringify(value)); } catch {}
  }
};
const state = {
  ageVerified: storage.get("age_verified", false),
  coins: storage.get("preview_coins", 120),
  conversations: storage.get("conversations", []),
  authenticated: false,
  uid: null,
  conversationId: null,
  currentCompanion: null,
  currentExperience: null
};
const greetings = {
  Nova: "Hey, I'm Nova. I'm glad you're here. What's been on your mind tonight?",
  Mila: "Well, hello! I was hoping someone interesting would show up. How's your day going?",
  Aria: "Hi there. I was just collecting little moments for a story. Want to give me one?",
  Skye: "Hey, explorer! Ready to imagine somewhere completely different?"
};
function toast(message) {
  const element = $("#toast");
  element.textContent = message;
  element.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => element.classList.remove("show"), 2800);
}
function updateCoins() {
  $("#header-coins").textContent = state.coins.toLocaleString();
  $("#wallet-coins").textContent = state.coins.toLocaleString();
}
function showPage(name) {
  const requestedPage = name || "discover";
  const page = (!state.authenticated && requestedPage !== "auth") ? "auth" : requestedPage;
  $$(".page").forEach(element => element.classList.toggle("active", element.id === "page-" + page));
  $$(".nav-link").forEach(element => element.classList.toggle("active", element.dataset.page === page));
  window.scrollTo({ top: 0, behavior: "smooth" });

  // Track only non-sensitive app sections. Private chat and adults-only sections
  // are deliberately excluded from analytics.
  if (["auth", "discover", "wallet", "account"].includes(page)) {
    window.valvetAnalytics?.track("app_section_viewed", { section: page });
  }
}
window.addEventListener("valvet:auth-state", (event) => {
  state.authenticated = Boolean(event.detail?.signedIn);
  state.uid = event.detail?.uid || null;
  if (!state.authenticated) {
    state.conversationId = null;
    $("#age-overlay").hidden = true;
    showPage("auth");
    return;
  }
  showPage("discover");
  if (!state.ageVerified) $("#age-overlay").hidden = false;
  else $("#age-overlay").hidden = true;
});
function addBubble(type, message) {
  const bubble = document.createElement("div");
  bubble.className = "chat-bubble " + type;
  bubble.textContent = message;
  $("#chat-body").appendChild(bubble);
  $("#chat-body").scrollTop = $("#chat-body").scrollHeight;
}
function renderConversations() {
  const list = $("#conversation-list");
  if (!state.conversations.length) return;
  list.innerHTML = "";
  state.conversations.forEach(name => {
    const row = document.createElement("button");
    row.className = "conversation-row";
    row.style.cssText = "width:100%;display:flex;gap:12px;align-items:center;padding:13px;border:1px solid var(--line);background:transparent;color:var(--text);border-radius:10px;margin-bottom:8px;text-align:left";
    const avatar = document.createElement("span");
    avatar.className = "chat-avatar";
    avatar.textContent = name[0];
    const label = document.createElement("span");
    label.textContent = name + " · AI companion";
    label.style.fontSize = "11px";
    row.append(avatar, label);
    row.addEventListener("click", () => openChat(name));
    list.appendChild(row);
  });
}
async function openChat(name, experience = null) {
  state.currentCompanion = name;
  state.currentExperience = experience;
  const conversationId = name.toLowerCase().replace(/[^a-z0-9-]/g, "");
  state.conversationId = conversationId;
  if (!state.conversations.includes(name)) {
    state.conversations.push(name);
    storage.set("conversations", state.conversations);
  }
  $("#chat-name").textContent = name;
  $("#chat-avatar").textContent = name[0];
  $("#chat-mode").textContent = experience
    ? "AI · FICTIONAL · 18+ · " + experience.label.toUpperCase()
    : "AI COMPANION · FICTIONAL";
  $("#chat-body").innerHTML = "";
  const intro = document.createElement("div");
  intro.className = "chat-intro";
  intro.textContent = experience
    ? "Adults-only fictional AI roleplay. Tone boundary: " + experience.boundary + ". Text-only preview; no live person or performer."
    : "This is a fictional AI conversation. You are chatting with AI, not a real person.";
  $("#chat-body").appendChild(intro);
  renderConversations();
  showPage("chat");

  const adultGreetings = {
    "Flirt & tease": "Welcome. I'm an AI character, and this is a fictional, adults-only roleplay. Shall we keep it playful and flirty?",
    "Strip-tease story": "Let's set the scene as a fictional, non-graphic story. You choose the mood and boundaries; we can pause or change direction any time.",
    "Romance & foreplay": "We can create a slow-burn romantic story with clear boundaries and mutual respect. What kind of atmosphere do you have in mind?"
  };

  if (db && state.uid) {
    try {
      const conversationRef = doc(db, "users", state.uid, "conversations", conversationId);
      await setDoc(conversationRef, {
        companion: name,
        updatedAt: serverTimestamp()
      }, { merge: true });
      const messagesQuery = query(
        collection(conversationRef, "messages"),
        orderBy("createdAt", "asc"),
        limit(100)
      );
      const snapshot = await getDocs(messagesQuery);
      if (state.conversationId !== conversationId) return;
      if (!snapshot.empty) {
        snapshot.forEach((messageDoc) => {
          const saved = messageDoc.data();
          if (typeof saved.content === "string") {
            addBubble(saved.role === "user" ? "user" : "ai", saved.content);
          }
        });
        return;
      }
    } catch (error) {
      console.warn("Valvet conversation history could not be loaded:", error);
      toast("Conversation history could not be synced. You can still use this preview.");
    }
  }

  addBubble("ai", experience
    ? (adultGreetings[experience.label] || "Welcome to your fictional AI roleplay.")
    : (greetings[name] || "Hello! It's nice to meet you."));
}
function startExperience(label) {
  if (!state.authenticated) {
    showPage("auth");
    return;
  }
  if (!state.ageVerified) {
    $("#age-overlay").hidden = false;
    toast("Confirm that you are 18 or older to enter.");
    return;
  }
  const name = $("#adult-companion").value;
  const boundary = $("#adult-boundary").value;
  openChat(name, { label, boundary });
}
async function sendMessage(event) {
  event.preventDefault();
  if (!state.authenticated) {
    showPage("auth");
    return;
  }
  const input = $("#chat-input");
  const message = input.value.trim();
  if (!message) return;
  if (state.coins < 2) {
    toast("Not enough preview coins. Visit your wallet.");
    return;
  }
  state.coins -= 2;
  storage.set("preview_coins", state.coins);
  updateCoins();
  addBubble("user", message);
  input.value = "";

  const persistMessage = async (role, content) => {
    if (!db || !state.uid || !state.conversationId) return;
    try {
      const conversationRef = doc(db, "users", state.uid, "conversations", state.conversationId);
      await addDoc(collection(conversationRef, "messages"), {
        role,
        content,
        createdAt: serverTimestamp()
      });
      await setDoc(conversationRef, { updatedAt: serverTimestamp() }, { merge: true });
    } catch (error) {
      console.warn("Valvet message could not be saved:", error);
      toast("Message sent in preview, but cloud history could not be saved.");
    }
  };

  await persistMessage("user", message);

  const replies = state.currentExperience
    ? [
        "We can keep the story within the boundary you selected. What mood should the next scene have?",
        "Let's keep this fictional, respectful, and non-graphic. What would you like the character to say?",
        "Your boundaries matter. We can change the tone, slow down, or stop at any time."
      ]
    : [
        "I like the way you put that. Tell me a little more.",
        "That's an interesting thought. What made you feel that way?",
        "I'm listening. Let's explore that idea together.",
        "That gives me a new angle to think about. What happens next?"
      ];
  const reply = replies[Math.floor(Math.random() * replies.length)];
  window.setTimeout(async () => {
    addBubble("ai", reply);
    await persistMessage("assistant", reply);
  }, 450);
  toast("2 preview coins used. Sample reply only — no live AI is connected.");
}
function ageYes() {
  state.ageVerified = true;
  storage.set("age_verified", true);
  $("#age-overlay").hidden = true;
}
function ageNo() {
  $("#age-title").textContent = "Valvet is for adults only.";
  $(".age-card>p").textContent = "You cannot enter this 18+ preview. Please close this page.";
  $(".age-actions").innerHTML = '<button class="button button-quiet full-width" data-action="leave">Close this page</button>';
}
document.addEventListener("click", event => {
  const pageButton = event.target.closest("[data-page]");
  if (pageButton) {
    if (!state.authenticated) {
      showPage("auth");
      return;
    }
    if (pageButton.dataset.page === "adult" && !state.ageVerified) {
      $("#age-overlay").hidden = false;
      toast("Adults-only area. Confirm your age to continue.");
      return;
    }
    showPage(pageButton.dataset.page);
    return;
  }
  const experienceButton = event.target.closest("[data-experience]");
  if (experienceButton) {
    startExperience(experienceButton.dataset.experience);
    return;
  }
  const chatButton = event.target.closest("[data-chat]");
  if (chatButton) {
    if (!state.authenticated) {
      showPage("auth");
      return;
    }
    openChat(chatButton.dataset.chat);
    return;
  }
  const filter = event.target.closest("[data-filter]");
  if (filter) {
    $$(".filter-chip").forEach(element => element.classList.toggle("selected", element === filter));
    const category = filter.dataset.filter;
    $$(".companion-card").forEach(card => {
      card.hidden = category !== "all" && !card.dataset.tags.split(" ").includes(category);
    });
    return;
  }
  const scroll = event.target.closest("[data-scroll]");
  if (scroll) {
    document.getElementById(scroll.dataset.scroll)?.scrollIntoView({ behavior: "smooth" });
    return;
  }
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (!action) return;
  if (action === "age-yes") ageYes();
  if (action === "age-no") ageNo();
  if (action === "payment-info") $("#modal-backdrop").hidden = false;
  if (action === "close-modal") $("#modal-backdrop").hidden = true;
  if (action === "home") showPage(state.authenticated ? "discover" : "auth");
  if (action === "leave") {
    document.body.innerHTML = "<main style='font:16px sans-serif;color:#eee;background:#100e19;min-height:100vh;display:grid;place-items:center;text-align:center;padding:2rem'><h1>Valvet is for adults only.</h1></main>";
  }
});
$("#chat-form").addEventListener("submit", sendMessage);
$("#modal-backdrop").addEventListener("click", event => {
  if (event.target.id === "modal-backdrop") $("#modal-backdrop").hidden = true;
});
$("#year").textContent = new Date().getFullYear();
updateCoins();
renderConversations();
$("#age-overlay").hidden = true;
})();