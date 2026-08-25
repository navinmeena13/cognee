import React from "react";
import { AGENTS } from "../constants";
import type { AgentId } from "../types";

interface AgentSwitcherProps {
  activeAgentId: AgentId;
  onSelectAgent: (id: AgentId) => void;
  messageCounts: Record<AgentId, number>;
}

export const AgentSwitcher: React.FC<AgentSwitcherProps> = ({
  activeAgentId,
  onSelectAgent,
  messageCounts,
}) => {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, margin: "16px 24px 0" }}>
      {(["derma", "tricho"] as AgentId[]).map((agentKey) => {
        const agent = AGENTS[agentKey];
        const isActive = activeAgentId === agentKey;

        return (
          <div
            key={agentKey}
            onClick={() => onSelectAgent(agentKey)}
            className="glass-panel"
            style={{
              padding: "16px 18px",
              cursor: "pointer",
              position: "relative",
              overflow: "hidden",
              border: isActive ? `1.5px solid ${agent.accentColor}` : "1px solid var(--border-subtle)",
              background: isActive ? agent.bgGradient : "rgba(18, 18, 24, 0.65)",
              boxShadow: isActive ? `0 8px 24px ${agent.glowColor}` : "none",
              transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          >
            {/* Background Accent Glow */}
            {isActive && (
              <div
                style={{
                  position: "absolute",
                  top: -20,
                  right: -20,
                  width: 80,
                  height: 80,
                  borderRadius: "50%",
                  background: agent.glowColor,
                  filter: "blur(30px)",
                  pointerEvents: "none",
                }}
              />
            )}

            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: `linear-gradient(135deg, ${agent.accentColor}33 0%, ${agent.accentColor}11 100%)`,
                    border: `1px solid ${agent.accentColor}66`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 18,
                  }}
                >
                  {agent.avatar}
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "#FFF" }}>{agent.name}</h2>
                    {isActive && (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: "1px 6px",
                          borderRadius: 4,
                          background: agent.accentColor,
                          color: "#000",
                        }}
                      >
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: 11.5, color: agent.accentColor, margin: "1px 0 0", fontWeight: 500 }}>
                    {agent.title}
                  </p>
                </div>
              </div>

              {/* Message Count Chip */}
              {messageCounts[agentKey] > 0 && (
                <span
                  style={{
                    fontSize: 10.5,
                    padding: "2px 8px",
                    borderRadius: 12,
                    background: "rgba(255, 255, 255, 0.08)",
                    border: "1px solid var(--border-subtle)",
                    color: "var(--text-secondary)",
                  }}
                >
                  {messageCounts[agentKey]} turns
                </span>
              )}
            </div>

            {/* Tagline / Specialties Preview */}
            <p style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: "17px", margin: "0 0 10px" }}>
              {agent.tagline}
            </p>

            {/* Specialties Badges */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {agent.specialties.slice(0, 2).map((s, i) => (
                <span
                  key={i}
                  style={{
                    fontSize: 10.5,
                    padding: "2px 8px",
                    borderRadius: 6,
                    background: "rgba(255, 255, 255, 0.04)",
                    border: "1px solid rgba(255, 255, 255, 0.08)",
                    color: "rgba(255, 255, 255, 0.75)",
                  }}
                >
                  • {s}
                </span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};
