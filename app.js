import { supabase } from "./src/supabase.js";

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
async function loadWallet() {
  const balanceElement = $("#wallet-balance-value");
  const historyElement = $("#wallet-history");
  if (!balanceElement || !historyElement) return;

  if (!supabase || !state.uid) {
    balanceElement.textContent = "—";
    setWalletStatus("Sign in to view your wallet.", "warning");
    return;
  }

  const walletUserId = state.uid;
  balanceElement.textContent = "…";
  setWalletStatus("Loading your verified wallet transactions…");

  const transactions = [];
  const pageSize = 500;
  let offset = 0;
  try {
    while (true) {
      const { data, error } = await supabase
        .from("wallet_transactions")
        .select("amount_coins, entry_type, created_at")
        .eq("user_id", walletUserId)
        .order("created_at", { ascending: false })
        .range(offset, offset + pageSize - 1);
      if (error) throw error;
      const page = data || [];
      transactions.push(...page);
      if (page.length < pageSize) break;
      offset += pageSize;
    }
  } catch (error) {
    if (state.uid !== walletUserId) return;
    balanceElement.textContent = "—";
    setWalletStatus("Your wallet could not be loaded. Please refresh and try again.", "error");
    console.error("VALVET wallet read failed:", error);
    return;
  }

  if (state.uid !== walletUserId) return;
  const balance = transactions.reduce((total, item) => total + (Number(item.amount_coins) || 0), 0);
  balanceElement.textContent = balance.toLocaleString("en-US");
  historyElement.replaceChildren();

  if (!transactions.length) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "No verified coin transactions yet.";
    historyElement.appendChild(empty);
  } else {
    transactions.slice(0, 100).forEach((item) => {
      const row = document.createElement("div");
      row.className = "wallet-history-row";
      const label = document.createElement("span");
      label.textContent = item.entry_type === "purchase" ? "Coin purchase" : String(item.entry_type || "Wallet transaction");
      const amount = document.createElement("strong");
      const coins = Number(item.amount_coins) || 0;
      amount.textContent = (coins > 0 ? "+" : "") + coins.toLocaleString("en-US") + " coins";
      const date = document.createElement("small");
      const parsedDate = item.created_at ? new Date(item.created_at) : null;
      date.textContent = parsedDate && !Number.isNaN(parsedDate.getTime())
        ? parsedDate.toLocaleString()
        : "Date unavailable";
      row.append(label, amount, date);
      historyElement.appendChild(row);
    });
  }

  setWalletStatus("Wallet balance is calculated from verified server-side ledger entries.", "success");
}

function setWalletStatus(message, kind = "info") {
  const element = $("#wallet-status");
  if (!element) return;
  element.textContent = message;
  element.dataset.kind = kind;
}

async function startCoinCheckout(button) {
  if (!state.authenticated || !state.uid) {
    showPage("auth");
    return;
  }
  if (!supabase) {
    setWalletStatus("Secure checkout is not configured yet.", "error");
    return;
  }
  if (!button || button.disabled) return;

  button.disabled = true;
  const originalLabel = button.textContent;
  button.textContent = "Opening PayPal Sandbox…";
  setWalletStatus("Creating your secure 100-coin Sandbox order…");

  try {
    const { data, error } = await supabase.functions.invoke("create-coin-checkout", {
      method: "POST",
    });
    if (error) throw error;
    if (typeof data?.approval_url !== "string") {
      throw new Error("The payment service did not return an approval link.");
    }

    const approvalUrl = new URL(data.approval_url);
    if (approvalUrl.protocol !== "https:" || !approvalUrl.hostname.endsWith("paypal.com")) {
      throw new Error("The payment service returned an invalid PayPal approval link.");
    }

    window.valvetAnalytics?.track("coin_checkout_started", { package: "coins_100", environment: "sandbox" });
    window.location.assign(approvalUrl.href);
  } catch (error) {
    console.error("VALVET Sandbox checkout could not start:", error);
    setWalletStatus("Sandbox checkout could not start. Please try again or contact support.", "error");
    button.disabled = false;
    button.textContent = originalLabel;
  }
}

function showPage(name) {
  const requestedPage = name || "discover";
  const page = (!state.authenticated && requestedPage !== "auth") ? "auth" : requestedPage;
  $$(".page").forEach(element => element.classList.toggle("active", element.id === "page-" + page));
  $$(".nav-link").forEach(element => element.classList.toggle("active", element.dataset.page === page));
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (page === "wallet") void loadWallet();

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
  state.conversationId = null;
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
  if (!state.conversations.includes(name)) {
    state.conversations.push(name);
    storage.set("conversations", state.conversations);
  }
  renderConversations();
  showPage("chat");
  const adultGreetings = {
    "Flirt & tease": "Welcome. I'm an AI character, and this is a fictional, adults-only roleplay. Shall we keep it playful and flirty?",
    "Strip-tease story": "Let's set the scene as a fictional, non-graphic story. You choose the mood and boundaries; we can pause or change direction any time.",
    "Romance & foreplay": "We can create a slow-burn romantic story with clear boundaries and mutual respect. What kind of atmosphere do you have in mind?"
  };
  if (supabase && state.uid) {
    try {
      let { data: conversation, error } = await supabase
        .from("conversations")
        .select("id")
        .eq("user_id", state.uid)
        .eq("companion_key", name)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      if (!conversation) {
        const created = await supabase
          .from("conversations")
          .insert({ user_id: state.uid, companion_key: name })
          .select("id")
          .single();
        if (created.error) throw created.error;
        conversation = created.data;
      }
      if (state.currentCompanion !== name) return;
      state.conversationId = conversation.id;
      const { data: messages, error: messageError } = await supabase
        .from("messages")
        .select("role, content")
        .eq("conversation_id", conversation.id)
        .order("created_at", { ascending: true })
        .limit(100);
      if (messageError) throw messageError;
      if (messages?.length) {
        messages.forEach(saved => addBubble(saved.role === "user" ? "user" : "ai", saved.content));
        return;
      }
    } catch (error) {
      console.warn("VALVET conversation could not be loaded from Supabase:", error);
      toast("Cloud history is unavailable. Please check your Supabase setup.");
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
  if (!supabase || !state.uid || !state.conversationId) {
    toast("Your secure conversation is not ready. Please reopen the companion.");
    return;
  }
  addBubble("user", message);
  input.value = "";
  const { error } = await supabase.from("messages").insert({
    conversation_id: state.conversationId,
    user_id: state.uid,
    role: "user",
    content: message
  });
  if (error) {
    console.error("VALVET message save failed:", error);
    toast("Message could not be saved securely. Please try again.");
    return;
  }
  const replies = state.currentExperience
    ? [
        "We can keep the story within the boundary you selected. What mood should the next scene have?",
        "Let's keep this fictional, respectful, and non-graphic. What would you like the character to say?",
        "Your boundaries matter. We can change the tone, slow down, or stop at any time."
      ]
    : [
        "I'm an AI preview, so my replies are still sample responses. Tell me what you'd like to explore next.",
        "That's an interesting thought. Live AI conversations are not connected yet, but your message has been saved securely.",
        "I'm listening. Live AI is still being built; this is a sample reply for now."
      ];
  const reply = replies[Math.floor(Math.random() * replies.length)];
  window.setTimeout(() => addBubble("ai", reply), 450);
  toast("Message saved. Live AI is not connected yet.");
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
  if (action === "home") showPage(state.authenticated ? "discover" : "auth");
  if (action === "leave") {
    document.body.innerHTML = "<main style='font:16px sans-serif;color:#eee;background:#100e19;min-height:100vh;display:grid;place-items:center;text-align:center;padding:2rem'><h1>Valvet is for adults only.</h1></main>";
  }
});
$("#chat-form").addEventListener("submit", sendMessage);
$("#coin-checkout-button")?.addEventListener("click", (event) => {
  void startCoinCheckout(event.currentTarget);
});
$("#wallet-refresh-button")?.addEventListener("click", () => {
  void loadWallet();
});
$("#year").textContent = new Date().getFullYear();
renderConversations();
$("#age-overlay").hidden = true;
})();