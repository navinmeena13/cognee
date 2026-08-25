import React from "react";
import type { UserProfile } from "../types";
import { Brain, UserPlus, ChevronDown } from "lucide-react";

interface HeaderProps {
  currentUser: UserProfile;
  users: UserProfile[];
  onSelectUser: (user: UserProfile) => void;
  onOpenCreateUser: () => void;
  cogneeStatus: "online" | "offline";
  isBrainOpen: boolean;
  onToggleBrain: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  users,
  onSelectUser,
  onOpenCreateUser,
  cogneeStatus,
  isBrainOpen,
  onToggleBrain,
}) => {
  return (
    <header className="glass-panel" style={{ padding: "14px 24px", margin: "16px 24px 0", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
      {/* Brand & Logo */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            background: "linear-gradient(135deg, #8B5CF6 0%, #34D399 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 20,
            boxShadow: "0 0 20px rgba(139, 92, 246, 0.4)",
          }}
        >
          ✨
        </div>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#FFF" }}>AuraHealth AI</h1>
            <span style={{ fontSize: 10, fontWeight: 600, padding: "2px 6px", borderRadius: 4, background: "rgba(188, 155, 255, 0.15)", color: "#BC9BFF", border: "1px solid rgba(188, 155, 255, 0.3)" }}>
              Dual Agent + Cognee
            </span>
          </div>
          <p style={{ fontSize: 11.5, color: "var(--text-secondary)", margin: "2px 0 0" }}>
            Autonomous Knowledge Graph & Memory Continuity
          </p>
        </div>
      </div>

      {/* Center/Right Controls */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {/* Backend Status Badge */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "5px 10px",
            borderRadius: 8,
            background: cogneeStatus === "online" ? "rgba(52, 211, 153, 0.1)" : "rgba(244, 63, 94, 0.1)",
            border: `1px solid ${cogneeStatus === "online" ? "rgba(52, 211, 153, 0.25)" : "rgba(244, 63, 94, 0.25)"}`,
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              backgroundColor: cogneeStatus === "online" ? "#34D399" : "#F43F5E",
              boxShadow: cogneeStatus === "online" ? "0 0 8px #34D399" : "none",
            }}
          />
          <span style={{ fontSize: 11, fontWeight: 600, color: cogneeStatus === "online" ? "#34D399" : "#F43F5E" }}>
            {cogneeStatus === "online" ? "Cognee Graph :8000" : "Offline (Local Engine)"}
          </span>
        </div>

        {/* User Selector Dropdown */}
        <div style={{ position: "relative" }}>
          <select
            value={currentUser.id}
            onChange={(e) => {
              const u = users.find((item) => item.id === e.target.value);
              if (u) onSelectUser(u);
            }}
            style={{
              appearance: "none",
              padding: "7px 32px 7px 12px",
              borderRadius: 8,
              background: "rgba(255, 255, 255, 0.05)",
              border: "1px solid var(--border-medium)",
              color: "#FFF",
              fontSize: 12.5,
              fontWeight: 500,
              cursor: "pointer",
              outline: "none",
            }}
          >
            {users.map((u) => (
              <option key={u.id} value={u.id} style={{ background: "#181820", color: "#FFF" }}>
                👤 {u.name} ({u.role})
              </option>
            ))}
          </select>
          <ChevronDown size={14} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "var(--text-secondary)" }} />
        </div>

        {/* Add User Button */}
        <button
          onClick={onOpenCreateUser}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 5,
            padding: "7px 12px",
            borderRadius: 8,
            background: "rgba(255, 255, 255, 0.06)",
            border: "1px solid var(--border-subtle)",
            color: "#EDECEA",
            fontSize: 12,
            fontWeight: 500,
            cursor: "pointer",
            transition: "all 0.15s",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255, 255, 255, 0.12)")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255, 255, 255, 0.06)")}
        >
          <UserPlus size={13} />
          <span>New Patient</span>
        </button>

        {/* Toggle Memory Brain HUD */}
        <button
          onClick={onToggleBrain}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "7px 14px",
            borderRadius: 8,
            background: isBrainOpen ? "linear-gradient(135deg, #8B5CF6 0%, #6366F1 100%)" : "rgba(188, 155, 255, 0.12)",
            border: isBrainOpen ? "none" : "1px solid rgba(188, 155, 255, 0.3)",
            color: isBrainOpen ? "#FFF" : "#BC9BFF",
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
            boxShadow: isBrainOpen ? "0 4px 14px rgba(139, 92, 246, 0.35)" : "none",
            transition: "all 0.15s",
          }}
        >
          <Brain size={14} />
          <span>Memory HUD</span>
        </button>
      </div>
    </header>
  );
};
