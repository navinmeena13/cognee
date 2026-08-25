import React, { useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import { Send, Sparkles, RefreshCw } from "lucide-react";
import { AGENTS } from "../constants";
import type { AgentId, ChatMessage, UserProfile } from "../types";

interface ChatAreaProps {
  currentUser: UserProfile;
  activeAgentId: AgentId;
  messages: ChatMessage[];
  inputMessage: string;
  setInputMessage: (val: string) => void;
  onSendMessage: (text: string) => void;
  isSending: boolean;
  onClearChat: () => void;
}

export const ChatArea: React.FC<ChatAreaProps> = ({
  currentUser,
  activeAgentId,
  messages,
  inputMessage,
  setInputMessage,
  onSendMessage,
  isSending,
  onClearChat,
}) => {
  const activeAgent = AGENTS[activeAgentId];
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (inputMessage.trim() && !isSending) {
        onSendMessage(inputMessage);
      }
    }
  };

  return (
    <div className="glass-panel" style={{ margin: "16px 24px 24px", display: "flex", flexDirection: "column", height: "calc(100vh - 270px)", overflow: "hidden" }}>
      {/* Chat Sub-Header */}
      <div
        style={{
          padding: "12px 20px",
          borderBottom: "1px solid var(--border-subtle)",
          background: "rgba(0, 0, 0, 0.25)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: `${activeAgent.accentColor}22`,
              border: `1px solid ${activeAgent.accentColor}55`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 14,
            }}
          >
            {activeAgent.avatar}
          </div>
          <div>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#FFF" }}>{activeAgent.name}</span>
            <span style={{ fontSize: 11, color: "var(--text-muted)", marginLeft: 8 }}>
              Consulting for <b style={{ color: "#EDECEA" }}>{currentUser.name}</b>
            </span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              padding: "3px 8px",
              borderRadius: 12,
              background: "rgba(188, 155, 255, 0.1)",
              border: "1px solid rgba(188, 155, 255, 0.25)",
              fontSize: 11,
              color: "#BC9BFF",
            }}
          >
            <Sparkles size={11} />
            <span>Shared Memory Active</span>
          </div>

          <button
            onClick={onClearChat}
            title="Reset conversation session"
            style={{
              padding: "4px 8px",
              borderRadius: 6,
              background: "rgba(255, 255, 255, 0.05)",
              border: "1px solid var(--border-subtle)",
              color: "var(--text-secondary)",
              fontSize: 11,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            <RefreshCw size={11} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Messages Stream */}
      <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px", display: "flex", flexDirection: "column", gap: 16 }}>
        {messages.length === 0 ? (
          <div style={{ margin: "auto", maxWidth: 540, textAlign: "center", padding: 20 }}>
            <div
              style={{
                width: 54,
                height: 54,
                borderRadius: 16,
                background: activeAgent.bgGradient,
                border: `1.5px solid ${activeAgent.accentColor}66`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 24,
                margin: "0 auto 12px",
                boxShadow: `0 8px 24px ${activeAgent.glowColor}`,
              }}
            >
              {activeAgent.avatar}
            </div>
            <h3 style={{ fontSize: 18, fontWeight: 700, margin: "0 0 6px", color: "#FFF" }}>
              Consult {activeAgent.name}
            </h3>
            <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: "19px", margin: "0 0 20px" }}>
              {activeAgent.tagline}. All questions and answers are stored in <b>Cognee</b> memory and shared across specialists.
            </p>

            {/* Quick Prompts */}
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {activeAgent.samplePrompts.map((prompt, idx) => (
                <button
                  key={idx}
                  onClick={() => onSendMessage(prompt)}
                  style={{
                    padding: "10px 14px",
                    borderRadius: 10,
                    background: "rgba(255, 255, 255, 0.03)",
                    border: "1px solid var(--border-subtle)",
                    color: "rgba(255, 255, 255, 0.85)",
                    fontSize: 12.5,
                    textAlign: "left",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = `${activeAgent.accentColor}18`;
                    e.currentTarget.style.borderColor = `${activeAgent.accentColor}44`;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "rgba(255, 255, 255, 0.03)";
                    e.currentTarget.style.borderColor = "var(--border-subtle)";
                  }}
                >
                  💬 {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => {
            const isUser = m.sender === "user";
            const agentInfo = m.agentId ? AGENTS[m.agentId] : activeAgent;

            return (
              <div
                key={m.id}
                className="animate-slide-up"
                style={{
                  display: "flex",
                  justifyContent: isUser ? "flex-end" : "flex-start",
                  gap: 10,
                }}
              >
                {!isUser && (
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 10,
                      background: agentInfo.bgGradient,
                      border: `1px solid ${agentInfo.accentColor}66`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 15,
                      flexShrink: 0,
                      marginTop: 4,
                    }}
                  >
                    {agentInfo.avatar}
                  </div>
                )}

                <div
                  style={{
                    maxWidth: "75%",
                    padding: isUser ? "10px 15px" : "14px 18px",
                    borderRadius: isUser ? "16px 16px 3px 16px" : "16px 16px 16px 3px",
                    background: isUser
                      ? "linear-gradient(135deg, #7C3AED 0%, #6D28D9 100%)"
                      : "rgba(255, 255, 255, 0.04)",
                    border: isUser ? "none" : "1px solid var(--border-subtle)",
                    color: isUser ? "#FFF" : "var(--text-primary)",
                    boxShadow: isUser ? "0 4px 16px rgba(124, 58, 237, 0.3)" : "none",
                  }}
                >
                  {!isUser && (
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                      <span
                        style={{
                          fontSize: 10.5,
                          fontWeight: 700,
                          color: agentInfo.accentColor,
                          background: `${agentInfo.accentColor}18`,
                          padding: "1px 6px",
                          borderRadius: 4,
                          border: `1px solid ${agentInfo.accentColor}33`,
                        }}
                      >
                        {agentInfo.name}
                      </span>
                      {m.sourceDataset && (
                        <span style={{ fontSize: 10, color: "var(--text-muted)" }}>
                          • KB: {m.sourceDataset}
                        </span>
                      )}
                    </div>
                  )}

                  {m.loading ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0" }}>
                      <div
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          background: agentInfo.accentColor,
                        }}
                        className="animate-pulse-ring"
                      />
                      <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                        {agentInfo.name} querying Cognee graph memory...
                      </span>
                    </div>
                  ) : isUser ? (
                    <div style={{ fontSize: 13.5, lineHeight: "20px", whiteSpace: "pre-wrap" }}>{m.text}</div>
                  ) : (
                    <div className="markdown-content" style={{ fontSize: 13.5, lineHeight: "22px" }}>
                      <ReactMarkdown>{m.text}</ReactMarkdown>
                    </div>
                  )}

                  <div
                    style={{
                      fontSize: 10,
                      color: isUser ? "rgba(255,255,255,0.6)" : "var(--text-muted)",
                      textAlign: "right",
                      marginTop: 4,
                    }}
                  >
                    {new Date(m.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>

                {isUser && (
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 10,
                      background: `linear-gradient(135deg, ${currentUser.avatarColor}33 0%, ${currentUser.avatarColor}11 100%)`,
                      border: `1px solid ${currentUser.avatarColor}66`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 11,
                      fontWeight: 700,
                      color: currentUser.avatarColor,
                      flexShrink: 0,
                      marginTop: 4,
                    }}
                  >
                    {currentUser.initials}
                  </div>
                )}
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar */}
      <div
        style={{
          padding: "14px 20px",
          borderTop: "1px solid var(--border-subtle)",
          background: "rgba(0, 0, 0, 0.4)",
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 10,
            background: "rgba(255, 255, 255, 0.04)",
            border: `1px solid ${activeAgent.accentColor}44`,
            borderRadius: 12,
            padding: "8px 14px",
          }}
        >
          <textarea
            ref={inputRef}
            rows={2}
            placeholder={`Ask ${activeAgent.name} as ${currentUser.name}... (e.g. "I have dark skin", "What routine for acne?")`}
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              color: "#FFF",
              fontSize: 13.5,
              outline: "none",
              resize: "none",
              lineHeight: "20px",
            }}
          />

          <button
            onClick={() => {
              if (inputMessage.trim() && !isSending) {
                onSendMessage(inputMessage);
              }
            }}
            disabled={!inputMessage.trim() || isSending}
            style={{
              padding: "9px 16px",
              borderRadius: 8,
              background: inputMessage.trim() && !isSending ? activeAgent.accentColor : "rgba(255, 255, 255, 0.08)",
              border: "none",
              color: inputMessage.trim() && !isSending ? "#000" : "rgba(255, 255, 255, 0.3)",
              fontWeight: 700,
              fontSize: 13,
              cursor: inputMessage.trim() && !isSending ? "pointer" : "not-allowed",
              display: "flex",
              alignItems: "center",
              gap: 6,
              transition: "all 0.15s ease",
            }}
          >
            <span>Send</span>
            <Send size={13} />
          </button>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 4px" }}>
          <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
            ⚡ Consulting <b>{activeAgent.name}</b> • Context automatically persisted to Cognee Graph
          </span>
          <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
            Press <kbd style={{ padding: "1px 4px", background: "rgba(255,255,255,0.1)", borderRadius: 3 }}>Shift + Enter</kbd> for newline
          </span>
        </div>
      </div>
    </div>
  );
};
