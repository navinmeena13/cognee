import React, { useState } from "react";
import { v4 as uuidv4 } from "uuid";
import type { UserProfile } from "../types";
import { X, UserPlus } from "lucide-react";

interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateUser: (user: UserProfile) => void;
}

export const UserModal: React.FC<UserModalProps> = ({ isOpen, onClose, onCreateUser }) => {
  const [name, setName] = useState("");
  const [role, setRole] = useState("Patient (Skin & Hair)");
  const [skinType, setSkinType] = useState("Oily & Sensitive");
  const [hairType, setHairType] = useState("Thinning Crown");
  const [clinicalNotes, setClinicalNotes] = useState("");
  const [generatedId, setGeneratedId] = useState(() => uuidv4());

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const initials = name
      .trim()
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    const colors = ["#BC9BFF", "#38BDF8", "#34D399", "#F59E0B", "#EC4899"];
    const avatarColor = colors[Math.floor(Math.random() * colors.length)];

    const newUser: UserProfile = {
      id: generatedId,
      name: name.trim(),
      role: role.trim(),
      avatarColor,
      initials,
      skinType,
      hairType,
      clinicalNotes: clinicalNotes.trim(),
      tags: [skinType.split(" ")[0], hairType.split(" ")[0]],
      createdAt: new Date().toISOString(),
      lastActive: new Date().toISOString(),
    };

    onCreateUser(newUser);
    setName("");
    setClinicalNotes("");
    setGeneratedId(uuidv4());
    onClose();
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.75)",
        backdropFilter: "blur(12px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="glass-panel animate-slide-up"
        style={{
          width: "100%",
          maxWidth: 480,
          background: "linear-gradient(180deg, #181822 0%, #111116 100%)",
          borderRadius: 16,
          boxShadow: "0 24px 48px rgba(0, 0, 0, 0.8)",
          overflow: "hidden",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            padding: "18px 22px",
            borderBottom: "1px solid var(--border-subtle)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <UserPlus size={18} color="#BC9BFF" />
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "#FFF" }}>Register New Patient</h3>
          </div>
          <button
            onClick={onClose}
            style={{ background: "transparent", border: "none", color: "var(--text-secondary)", cursor: "pointer" }}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: "20px 22px", display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#FFF", marginBottom: 6 }}>
                Patient Full Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Dr. Maya Lin, Rohan Roy"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: 8,
                  background: "rgba(255, 255, 255, 0.04)",
                  border: "1px solid var(--border-medium)",
                  color: "#FFF",
                  fontSize: 13,
                  outline: "none",
                }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#FFF", marginBottom: 6 }}>
                Role / Category
              </label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Dermatology Client"
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: 8,
                  background: "rgba(255, 255, 255, 0.04)",
                  border: "1px solid var(--border-medium)",
                  color: "#FFF",
                  fontSize: 13,
                  outline: "none",
                }}
              />
            </div>
          </div>

          <div style={{ padding: "10px 12px", borderRadius: 8, background: "rgba(0,0,0,0.3)", border: "1px solid var(--border-subtle)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <span style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600 }}>Assigned Cognee UUID</span>
              <button
                type="button"
                onClick={() => setGeneratedId(uuidv4())}
                style={{ background: "transparent", border: "none", color: "#BC9BFF", fontSize: 11, cursor: "pointer" }}
              >
                ↻ Refresh
              </button>
            </div>
            <code style={{ fontSize: 11.5, color: "#CBA6F7", fontFamily: "monospace" }}>{generatedId}</code>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "#FFF", marginBottom: 5 }}>
                Skin Condition / Type
              </label>
              <input
                type="text"
                value={skinType}
                onChange={(e) => setSkinType(e.target.value)}
                placeholder="e.g. Oily & Acne-Prone"
                style={{
                  width: "100%",
                  padding: "7px 10px",
                  borderRadius: 6,
                  background: "rgba(255, 255, 255, 0.04)",
                  border: "1px solid var(--border-medium)",
                  color: "#FFF",
                  fontSize: 12,
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "#FFF", marginBottom: 5 }}>
                Hair Condition / Scalp
              </label>
              <input
                type="text"
                value={hairType}
                onChange={(e) => setHairType(e.target.value)}
                placeholder="e.g. Flaky Scalp & Thinning"
                style={{
                  width: "100%",
                  padding: "7px 10px",
                  borderRadius: 6,
                  background: "rgba(255, 255, 255, 0.04)",
                  border: "1px solid var(--border-medium)",
                  color: "#FFF",
                  fontSize: 12,
                }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#FFF", marginBottom: 6 }}>
              Clinical History & Known Notes (Optional)
            </label>
            <textarea
              rows={3}
              placeholder="e.g. Patient allergic to Benzoyl Peroxide. Reports forehead breakouts after using hair styling waxes."
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: 8,
                background: "rgba(255, 255, 255, 0.04)",
                border: "1px solid var(--border-medium)",
                color: "#FFF",
                fontSize: 12.5,
                outline: "none",
                resize: "vertical",
              }}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 4 }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: "8px 14px",
                borderRadius: 8,
                background: "transparent",
                border: "1px solid var(--border-subtle)",
                color: "var(--text-secondary)",
                fontSize: 12.5,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              style={{
                padding: "8px 18px",
                borderRadius: 8,
                background: name.trim() ? "linear-gradient(135deg, #BC9BFF 0%, #8B5CF6 100%)" : "rgba(255, 255, 255, 0.08)",
                border: "none",
                color: name.trim() ? "#000" : "rgba(255, 255, 255, 0.3)",
                fontWeight: 700,
                fontSize: 12.5,
                cursor: name.trim() ? "pointer" : "not-allowed",
              }}
            >
              Create Patient
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
