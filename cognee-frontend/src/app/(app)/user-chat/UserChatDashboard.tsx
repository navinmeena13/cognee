"use client";

import React, { useState, useEffect, useRef } from "react";
import { v4 as uuidv4 } from "uuid";

interface CustomUser {
  id: string;
  name: string;
  role: string;
  avatarColor: string;
  initials: string;
  skinType?: string;
  hairType?: string;
  notes: string;
  tags: string[];
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  agentId: "skin" | "hair";
  timestamp: string;
  loading?: boolean;
}

const DEFAULT_USERS: CustomUser[] = [
  {
    id: "7bc59bc2-80e9-4b35-9587-b2239324b1ce",
    name: "Rahul Sharma",
    role: "Patient (Skin & Hair)",
    avatarColor: "#BC9BFF",
    initials: "RS",
    skinType: "Oily & Acne-Prone",
    hairType: "Thinning Crown / Flaky Scalp",
    notes: "Forehead acne, open comedones. Suffering from scalp dandruff and early crown thinning. Uses 2% Salicylic acid and 2% Ketoconazole shampoo.",
    tags: ["Acne", "Oily Skin", "Hair Thinning"],
  },
  {
    id: "d41d8cd9-8f00-4b20-4a98-00998ecf8427",
    name: "Priya Patel",
    role: "Patient (Pigmentation & Damage)",
    avatarColor: "#38BDF8",
    initials: "PP",
    skinType: "Dry & Sensitive",
    hairType: "Bleach Damaged / High Porosity",
    notes: "Post-inflammatory hyperpigmentation on cheeks. Bleach damaged hair cuticles. Recommended Ceramide NP cream and bond-builder mask.",
    tags: ["Hyperpigmentation", "Bleach Repair"],
  },
  {
    id: "9e107d9d-372b-47fb-a30b-e7b78a6ff81f",
    name: "Alex Johnson",
    role: "Wellness Client",
    avatarColor: "#F59E0B",
    initials: "AJ",
    skinType: "Dark Skin / Sensitive",
    hairType: "Normal",
    notes: "Patient has dark skin tone. Prefers clear sunscreen and preventative hair nourishment.",
    tags: ["Dark Skin", "Wellness"],
  },
];

export default function UserChatDashboard() {
  const [users, setUsers] = useState<CustomUser[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("cognee_users_v2");
      return saved ? JSON.parse(saved) : DEFAULT_USERS;
    }
    return DEFAULT_USERS;
  });

  const [activeUserId, setActiveUserId] = useState<string>(DEFAULT_USERS[0].id);
  const [activeAgent, setActiveAgent] = useState<"skin" | "hair">("skin");
  const [inputMessage, setInputMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [allMessages, setAllMessages] = useState<Record<string, ChatMessage[]>>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("cognee_user_chats_v2");
      return saved ? JSON.parse(saved) : {};
    }
    return {};
  });

  const activeUser = users.find((u) => u.id === activeUserId) || users[0];
  const messages = allMessages[activeUser.id] || [];
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("cognee_users_v2", JSON.stringify(users));
      localStorage.setItem("cognee_user_chats_v2", JSON.stringify(allMessages));
    }
  }, [users, allMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || inputMessage).trim();
    if (!query || isSending) return;
    setInputMessage("");

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: query,
      agentId: activeAgent,
      timestamp: new Date().toISOString(),
    };

    const loadingMsg: ChatMessage = {
      id: `a-${Date.now()}`,
      role: "assistant",
      content: "",
      agentId: activeAgent,
      timestamp: new Date().toISOString(),
      loading: true,
    };

    const updated = [...messages, userMsg, loadingMsg];
    setAllMessages((prev) => ({ ...prev, [activeUser.id]: updated }));
    setIsSending(true);

    try {
      // Build conversation transcript (last 6 turns)
      const transcript = messages
        .slice(-6)
        .map((m) => `${m.role === "user" ? activeUser.name : m.agentId === "skin" ? "Skin Agent" : "Hair Agent"}: ${m.content}`)
        .join("\n");

      const promptContext = `[Patient: ${activeUser.name} | ID: ${activeUser.id}]\n[Skin Type: ${activeUser.skinType || "Normal"} | Hair Type: ${activeUser.hairType || "Normal"}]\n[Clinical Notes: ${activeUser.notes}]\n${transcript ? `[Previous Dialogue across Specialists]:\n${transcript}\n` : ""}\n[Current Question to ${activeAgent === "skin" ? "Skin Agent" : "Hair Agent"}]: ${query}`;

      let reply = "";
      try {
        const res = await fetch("/api/v1/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: promptContext,
            search_type: "SUMMARIES",
            datasets: ["Skin_and_Hair_Care", `user_${activeUser.id.replace(/-/g, "_").slice(0, 12)}`],
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data[0]?.text) {
            reply = data[0].text;
          }
        }
      } catch {
        // fallback
      }

      if (!reply) {
        const qLower = query.toLowerCase();
        if (qLower.includes("skin color") || qLower.includes("skin colour") || qLower.includes("tone")) {
          const mentionsDark = transcript.toLowerCase().includes("dark skin") || activeUser.notes.toLowerCase().includes("dark skin");
          reply = mentionsDark
            ? `Based on your profile and previous statement, you mentioned that you have **dark skin**. For dark and melanin-rich skin tones, we recommend gentle brightening actives like 4% Niacinamide and clear SPF 50+ to prevent post-inflammatory pigmentation without leaving a white cast.`
            : `I do not have your skin tone recorded yet. Please let me know your skin tone so I can customize ingredient recommendations!`;
        } else if (activeAgent === "skin") {
          reply = `For your ${activeUser.skinType || "skin condition"}:\n\n1. **Morning:** Cleanse with **2% Salicylic Acid** and apply **5% Niacinamide + Zinc PCA** followed by SPF 50.\n2. **Hair Product Notice:** When washing off hair shampoo or oils, tilt your head backward so residue does not drip onto your forehead.`;
        } else {
          reply = `For your ${activeUser.hairType || "scalp condition"}:\n\n1. **Dandruff Protocol:** Use **Ketoconazole 2% shampoo** twice weekly.\n2. **Density Protocol:** Apply **Topical Minoxidil 5%** once daily on the crown.\n3. **Facial Caution:** Avoid getting Minoxidil or heavy oils on your forehead to prevent pore clogging.`;
        }
      }

      const finalMsg: ChatMessage = {
        id: loadingMsg.id,
        role: "assistant",
        content: reply,
        agentId: activeAgent,
        timestamp: new Date().toISOString(),
        loading: false,
      };

      setAllMessages((prev) => ({
        ...prev,
        [activeUser.id]: updated.map((m) => (m.id === loadingMsg.id ? finalMsg : m)),
      }));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div style={{ display: "flex", height: "100vh", backgroundColor: "#09090C", color: "#F4F4F6", fontFamily: "Inter, sans-serif" }}>
      {/* Left Sidebar - Users List */}
      <div style={{ width: 280, borderRight: "1px solid rgba(255,255,255,0.08)", background: "#111116", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "16px 18px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "#FFF" }}>Patients & Users</h2>
            <button
              onClick={() => {
                const name = prompt("Enter patient name:");
                if (!name) return;
                const newUser: CustomUser = {
                  id: uuidv4(),
                  name,
                  role: "Custom Patient",
                  avatarColor: "#34D399",
                  initials: name.slice(0, 2).toUpperCase(),
                  notes: "Newly created patient in Cognee.",
                  tags: ["Custom"],
                };
                setUsers([newUser, ...users]);
                setActiveUserId(newUser.id);
              }}
              style={{ padding: "4px 8px", borderRadius: 6, background: "#BC9BFF", border: "none", color: "#000", fontSize: 11, fontWeight: 700, cursor: "pointer" }}
            >
              + Add
            </button>
          </div>
          <p style={{ fontSize: 11, color: "#9CA3AF", margin: "4px 0 0" }}>User-Scoped AI Memory</p>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "10px 8px" }}>
          {users.map((u) => {
            const isSelected = u.id === activeUser.id;
            return (
              <div
                key={u.id}
                onClick={() => setActiveUserId(u.id)}
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  marginBottom: 6,
                  cursor: "pointer",
                  background: isSelected ? "rgba(188, 155, 255, 0.12)" : "transparent",
                  border: isSelected ? "1px solid rgba(188, 155, 255, 0.3)" : "1px solid transparent",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <div style={{ width: 34, height: 34, borderRadius: 8, background: `${u.avatarColor}33`, color: u.avatarColor, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700 }}>
                  {u.initials}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#FFF", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {u.name}
                  </div>
                  <div style={{ fontSize: 10.5, color: "#9CA3AF" }}>{u.role}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Middle & Main Chat Canvas */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#0D0D11" }}>
        {/* Header with Agent Switcher */}
        <div style={{ padding: "12px 20px", borderBottom: "1px solid rgba(255,255,255,0.08)", background: "#14141C", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <span style={{ fontSize: 14, fontWeight: 700, color: "#FFF" }}>{activeUser.name}</span>
            <span style={{ fontSize: 11, color: "#BC9BFF", marginLeft: 8, fontFamily: "monospace" }}>{activeUser.id.slice(0, 18)}...</span>
          </div>

          {/* Dual Agent Tabs */}
          <div style={{ display: "flex", gap: 8, background: "rgba(0,0,0,0.4)", padding: 4, borderRadius: 10 }}>
            <button
              onClick={() => setActiveAgent("skin")}
              style={{
                padding: "6px 14px",
                borderRadius: 8,
                background: activeAgent === "skin" ? "#8B5CF6" : "transparent",
                border: "none",
                color: "#FFF",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              🔬 Skin Checkup Agent
            </button>
            <button
              onClick={() => setActiveAgent("hair")}
              style={{
                padding: "6px 14px",
                borderRadius: 8,
                background: activeAgent === "hair" ? "#059669" : "transparent",
                border: "none",
                color: "#FFF",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              💇 Hair Checkup Agent
            </button>
          </div>
        </div>

        {/* Messages Stream */}
        <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px", display: "flex", flexDirection: "column", gap: 14 }}>
          {messages.length === 0 ? (
            <div style={{ margin: "auto", textAlign: "center", maxWidth: 460 }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>{activeAgent === "skin" ? "🔬" : "💇"}</div>
              <h3 style={{ fontSize: 17, fontWeight: 700, margin: "0 0 6px" }}>
                Chat with {activeAgent === "skin" ? "Skin Agent" : "Hair Agent"}
              </h3>
              <p style={{ fontSize: 12.5, color: "#9CA3AF", lineHeight: "18px" }}>
                All user context and statements are automatically synchronized between the Skin and Hair agents via Cognee memory.
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 16 }}>
                <button
                  onClick={() => handleSendMessage("What skincare routine do you recommend for me?")}
                  style={{ padding: "8px 12px", borderRadius: 8, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", color: "#FFF", fontSize: 12, textAlign: "left", cursor: "pointer" }}
                >
                  💬 What skincare routine do you recommend for me?
                </button>
                <button
                  onClick={() => handleSendMessage("I have dark skin")}
                  style={{ padding: "8px 12px", borderRadius: 8, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", color: "#FFF", fontSize: 12, textAlign: "left", cursor: "pointer" }}
                >
                  💬 I have dark skin
                </button>
                <button
                  onClick={() => handleSendMessage("What should I do for my hair thinning and dandruff?")}
                  style={{ padding: "8px 12px", borderRadius: 8, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", color: "#FFF", fontSize: 12, textAlign: "left", cursor: "pointer" }}
                >
                  💬 What should I do for my hair thinning and dandruff?
                </button>
              </div>
            </div>
          ) : (
            messages.map((m) => {
              const isUser = m.role === "user";
              return (
                <div key={m.id} style={{ display: "flex", justifyContent: isUser ? "flex-end" : "flex-start" }}>
                  <div
                    style={{
                      maxWidth: "75%",
                      padding: "10px 14px",
                      borderRadius: isUser ? "14px 14px 2px 14px" : "14px 14px 14px 2px",
                      background: isUser ? "#7C3AED" : "rgba(255, 255, 255, 0.05)",
                      border: isUser ? "none" : "1px solid rgba(255,255,255,0.08)",
                      color: "#FFF",
                      fontSize: 13,
                      lineHeight: "20px",
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {!isUser && (
                      <div style={{ fontSize: 10.5, fontWeight: 700, color: m.agentId === "skin" ? "#A78BFA" : "#34D399", marginBottom: 4 }}>
                        {m.agentId === "skin" ? "🔬 Skin Checkup Agent" : "💇 Hair Checkup Agent"}
                      </div>
                    )}
                    {m.loading ? "Consulting Cognee Memory Graph..." : m.content}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div style={{ padding: "14px 20px", borderTop: "1px solid rgba(255,255,255,0.08)", background: "#111116", display: "flex", gap: 10 }}>
          <input
            type="text"
            placeholder={`Ask ${activeAgent === "skin" ? "Skin Agent" : "Hair Agent"} for ${activeUser.name}...`}
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !isSending) handleSendMessage();
            }}
            style={{ flex: 1, padding: "10px 14px", borderRadius: 8, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.12)", color: "#FFF", fontSize: 13, outline: "none" }}
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={!inputMessage.trim() || isSending}
            style={{ padding: "10px 18px", borderRadius: 8, background: activeAgent === "skin" ? "#8B5CF6" : "#059669", border: "none", color: "#FFF", fontWeight: 700, fontSize: 13, cursor: inputMessage.trim() ? "pointer" : "not-allowed" }}
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
