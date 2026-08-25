export type AgentId = "derma" | "tricho";

export interface AgentConfig {
  id: AgentId;
  name: string;
  title: string;
  tagline: string;
  avatar: string;
  accentColor: string;
  glowColor: string;
  bgGradient: string;
  specialties: string[];
  systemRole: string;
  defaultDataset: string;
  samplePrompts: string[];
}

export interface UserProfile {
  id: string; // Persistent UUID
  name: string;
  email?: string;
  role: string;
  avatarColor: string;
  initials: string;
  skinType?: string;
  hairType?: string;
  primarySkinConcern?: string;
  primaryHairConcern?: string;
  clinicalNotes: string;
  tags: string[];
  createdAt: string;
  lastActive: string;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "agent";
  agentId?: AgentId;
  text: string;
  timestamp: string;
  loading?: boolean;
  error?: boolean;
  memorySynced?: boolean;
  sourceDataset?: string;
}

export interface MemoryFact {
  id: string;
  category: "skin" | "hair" | "allergy" | "treatment" | "general";
  fact: string;
  sourceAgent: AgentId | "user";
  timestamp: string;
  syncedToCognee: boolean;
}

export interface CogneeRecallResponse {
  search_result?: string[];
  text?: string;
  answer?: string;
  kind?: string;
  dataset_name?: string;
  raw?: { value?: string };
}
