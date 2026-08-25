import React, { useState } from "react";
import type { UserProfile, ChatMessage, MemoryFact } from "../types";
import { Copy, Check, Download, Brain, Plus, X } from "lucide-react";

interface MemoryBrainHUDProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  messages: ChatMessage[];
  memoryFacts: MemoryFact[];
  onAddMemoryFact: (fact: string) => void;
}

export const MemoryBrainHUD: React.FC<MemoryBrainHUDProps> = ({
  isOpen,
  onClose,
  currentUser,
  messages,
  memoryFacts,
  onAddMemoryFact,
}) => {
  const [copied, setCopied] = useState(false);
  const [newFact, setNewFact] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  if (!isOpen) return null;

  const copyUserId = () => {
    navigator.clipboard.writeText(currentUser.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddFactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFact.trim()) return;
    onAddMemoryFact(newFact.trim());
    setNewFact("");
    setIsAdding(false);
  };

  const exportConversation = (format: "markdown" | "json") => {
    if (messages.length === 0) return;
    let content = "";
    let filename = `cognee_chat_${currentUser.name.toLowerCase().replace(/\s+/g, "_")}_${new Date().toISOString().slice(0, 10)}`;

    if (format === "json") {
      content = JSON.stringify({ user: currentUser, memoryFacts, exportedAt: new Date().toISOString(), messages }, null, 2);
      filename += ".json";
    } else {
      content = `# AuraHealth AI • Patient Memory Log\n**Patient:** ${currentUser.name}\n**ID:** \`${currentUser.id}\`\n**Date:** ${new Date().toLocaleString()}\n\n---\n\n## 🧠 Extracted Clinical Memory Facts:\n`;
      memoryFacts.forEach((f) => {
        content += `- [${f.category.toUpperCase()}] ${f.fact} (${new Date(f.timestamp).toLocaleTimeString()})\n`;
      });
      content += `\n---\n\n## 💬 Full Specialist Dialogue:\n`;
      messages.forEach((m) => {
        content += `\n### ${m.sender === "user" ? `👤 ${currentUser.name}` : `🤖 ${m.agentId === "derma" ? "DermaAI" : "TrichologyAI"}`} (${new Date(m.timestamp).toLocaleTimeString()})\n\n${m.text}\n`;
      });
      filename += ".md";
    }

    const blob = new Blob([content], { type: format === "json" ? "application/json" : "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="glass-panel animate-slide-up"
      style={{
        position: "fixed",
        top: 80,
        right: 24,
        width: 360,
        maxHeight: "calc(100vh - 100px)",
        display: "flex",
        flexDirection: "column",
        zIndex: 50,
        boxShadow: "0 24px 48px rgba(0,0,0,0.8), 0 0 0 1px rgba(188, 155, 255, 0.2)",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "16px 20px",
          borderBottom: "1px solid var(--border-subtle)",
          background: "linear-gradient(180deg, rgba(139, 92, 246, 0.15) 0%, rgba(0, 0, 0, 0.2) 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Brain size={18} color="#BC9BFF" />
          <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: "#FFF" }}>Cognee Memory HUD</h3>
        </div>
        <button
          onClick={onClose}
          style={{ background: "transparent", border: "none", color: "var(--text-secondary)", cursor: "pointer", padding: 4 }}
        >
          <X size={16} />
        </button>
      </div>

      {/* Body */}
      <div style={{ padding: 18, overflowY: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Patient ID Card */}
        <div style={{ padding: 12, borderRadius: 10, background: "rgba(255, 255, 255, 0.03)", border: "1px solid var(--border-subtle)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
              Patient User ID
            </span>
            <button
              onClick={copyUserId}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                padding: "2px 6px",
                borderRadius: 4,
                background: copied ? "rgba(52, 211, 153, 0.2)" : "rgba(255, 255, 255, 0.08)",
                border: "none",
                color: copied ? "#34D399" : "var(--text-secondary)",
                fontSize: 11,
                cursor: "pointer",
              }}
            >
              {copied ? <Check size={11} /> : <Copy size={11} />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
          <code style={{ fontSize: 11.5, color: "#BC9BFF", wordBreak: "break-all", display: "block" }}>
            {currentUser.id}
          </code>
        </div>

        {/* Clinical Parameters */}
        <div>
          <span style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", display: "block", marginBottom: 6 }}>
            Clinical Parameters (Shared across Specialists)
          </span>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <div style={{ padding: "8px 10px", borderRadius: 8, background: "rgba(167, 139, 250, 0.08)", border: "1px solid rgba(167, 139, 250, 0.2)" }}>
              <span style={{ fontSize: 10.5, color: "#A78BFA", display: "block" }}>Skin Type</span>
              <strong style={{ fontSize: 12, color: "#FFF" }}>{currentUser.skinType || "Normal"}</strong>
            </div>
            <div style={{ padding: "8px 10px", borderRadius: 8, background: "rgba(52, 211, 153, 0.08)", border: "1px solid rgba(52, 211, 153, 0.2)" }}>
              <span style={{ fontSize: 10.5, color: "#34D399", display: "block" }}>Scalp / Hair</span>
              <strong style={{ fontSize: 12, color: "#FFF" }}>{currentUser.hairType || "Normal"}</strong>
            </div>
          </div>
        </div>

        {/* Extracted Memory Graph Facts */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
              Active Knowledge Memory Facts ({memoryFacts.length})
            </span>
            <button
              onClick={() => setIsAdding(!isAdding)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                background: "transparent",
                border: "none",
                color: "#BC9BFF",
                fontSize: 11,
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              <Plus size={12} />
              <span>Add Fact</span>
            </button>
          </div>

          {isAdding && (
            <form onSubmit={handleAddFactSubmit} style={{ marginBottom: 10 }}>
              <input
                type="text"
                placeholder="e.g. Allergic to Benzoyl Peroxide"
                value={newFact}
                onChange={(e) => setNewFact(e.target.value)}
                autoFocus
                style={{
                  width: "100%",
                  padding: "7px 10px",
                  borderRadius: 6,
                  background: "rgba(0, 0, 0, 0.5)",
                  border: "1px solid #BC9BFF",
                  color: "#FFF",
                  fontSize: 12,
                  outline: "none",
                  marginBottom: 6,
                }}
              />
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  style={{ padding: "3px 8px", background: "transparent", border: "none", color: "var(--text-muted)", fontSize: 11, cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ padding: "3px 10px", borderRadius: 4, background: "#BC9BFF", border: "none", color: "#000", fontSize: 11, fontWeight: 600, cursor: "pointer" }}
                >
                  Save to Cognee
                </button>
              </div>
            </form>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 180, overflowY: "auto" }}>
            {memoryFacts.length === 0 ? (
              <span style={{ fontSize: 12, color: "var(--text-muted)", fontStyle: "italic" }}>
                No custom facts recorded yet. Facts you state in chat are automatically captured here!
              </span>
            ) : (
              memoryFacts.map((fact) => (
                <div
                  key={fact.id}
                  style={{
                    padding: "8px 10px",
                    borderRadius: 8,
                    background: "rgba(255, 255, 255, 0.03)",
                    border: "1px solid var(--border-subtle)",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: 13 }}>💡</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 12, color: "rgba(255, 255, 255, 0.9)", margin: 0, lineHeight: "16px" }}>
                      {fact.fact}
                    </p>
                    <span style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 2, display: "block" }}>
                      Source: {fact.sourceAgent === "derma" ? "DermaAI" : fact.sourceAgent === "tricho" ? "TrichologyAI" : "Patient"} • Synced to Cognee
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Visual Knowledge Graph */}
        <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: 14 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", display: "block", marginBottom: 8 }}>
            Knowledge Graph Visualization
          </span>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <a
              href="http://localhost:3000/knowledge-graph"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                padding: "8px 12px",
                borderRadius: 8,
                background: "linear-gradient(135deg, rgba(188, 155, 255, 0.2) 0%, rgba(139, 92, 246, 0.2) 100%)",
                border: "1px solid rgba(188, 155, 255, 0.4)",
                color: "#BC9BFF",
                fontSize: 12,
                fontWeight: 600,
                textDecoration: "none",
                cursor: "pointer",
              }}
            >
              <Brain size={14} />
              <span>Open Visual Mindmap in Cognee ↗</span>
            </a>
          </div>
        </div>

        {/* Export Chat */}
        <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: 14 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", display: "block", marginBottom: 8 }}>
            Export Conversation
          </span>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <button
              onClick={() => exportConversation("markdown")}
              disabled={messages.length === 0}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                padding: "8px 12px",
                borderRadius: 8,
                background: "rgba(255, 255, 255, 0.05)",
                border: "1px solid var(--border-subtle)",
                color: messages.length ? "#FFF" : "var(--text-muted)",
                fontSize: 12,
                cursor: messages.length ? "pointer" : "not-allowed",
              }}
            >
              <Download size={13} />
              <span>Export .MD</span>
            </button>

            <button
              onClick={() => exportConversation("json")}
              disabled={messages.length === 0}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                padding: "8px 12px",
                borderRadius: 8,
                background: "rgba(255, 255, 255, 0.05)",
                border: "1px solid var(--border-subtle)",
                color: messages.length ? "#FFF" : "var(--text-muted)",
                fontSize: 12,
                cursor: messages.length ? "pointer" : "not-allowed",
              }}
            >
              <Download size={13} />
              <span>Export JSON</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
