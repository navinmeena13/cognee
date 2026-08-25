import { useState, useEffect, useMemo } from "react";
import { v4 as uuidv4 } from "uuid";
import confetti from "canvas-confetti";
import { DEFAULT_USERS } from "./constants";
import type { AgentId, UserProfile, ChatMessage, MemoryFact } from "./types";
import {
  checkCogneeHealth,
  queryAgentWithMemory,
  persistFactToCognee,
} from "./services/cogneeService";
import { Header } from "./components/Header";
import { AgentSwitcher } from "./components/AgentSwitcher";
import { ChatArea } from "./components/ChatArea";
import { MemoryBrainHUD } from "./components/MemoryBrainHUD";
import { UserModal } from "./components/UserModal";

const STORAGE_USERS_KEY = "aurahealth_users_v1";
const STORAGE_CHATS_KEY = "aurahealth_chats_v1";
const STORAGE_FACTS_KEY = "aurahealth_facts_v1";

export function App() {
  const [users, setUsers] = useState<UserProfile[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_USERS_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_USERS;
    } catch {
      return DEFAULT_USERS;
    }
  });

  const [currentUserId, setCurrentUserId] = useState<string>(DEFAULT_USERS[0].id);
  const [activeAgentId, setActiveAgentId] = useState<AgentId>("derma");
  const [inputMessage, setInputMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [cogneeStatus, setCogneeStatus] = useState<"online" | "offline">("online");
  const [isBrainOpen, setIsBrainOpen] = useState(false);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);

  // Per-user chat storage
  const [allChats, setAllChats] = useState<Record<string, ChatMessage[]>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CHATS_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Per-user memory facts storage
  const [allFacts, setAllFacts] = useState<Record<string, MemoryFact[]>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_FACTS_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Check Cognee health on mount & interval
  useEffect(() => {
    const probe = async () => {
      const res = await checkCogneeHealth();
      setCogneeStatus(res.status);
    };
    probe();
    const interval = setInterval(probe, 15000);
    return () => clearInterval(interval);
  }, []);

  // Sync users to storage
  useEffect(() => {
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
  }, [users]);

  // Sync chats to storage
  useEffect(() => {
    localStorage.setItem(STORAGE_CHATS_KEY, JSON.stringify(allChats));
  }, [allChats]);

  // Sync facts to storage
  useEffect(() => {
    localStorage.setItem(STORAGE_FACTS_KEY, JSON.stringify(allFacts));
  }, [allFacts]);

  const currentUser = useMemo(() => {
    return users.find((u) => u.id === currentUserId) || users[0];
  }, [users, currentUserId]);

  const userMessages = useMemo(() => {
    return allChats[currentUser.id] || [];
  }, [allChats, currentUser.id]);

  const userFacts = useMemo(() => {
    return allFacts[currentUser.id] || [];
  }, [allFacts, currentUser.id]);

  // Message turn counts per agent for active user
  const messageCounts = useMemo(() => {
    const dermaCount = userMessages.filter((m) => m.agentId === "derma" && m.sender === "agent").length;
    const trichoCount = userMessages.filter((m) => m.agentId === "tricho" && m.sender === "agent").length;
    return { derma: dermaCount, tricho: trichoCount };
  }, [userMessages]);

  const handleSelectUser = (user: UserProfile) => {
    setCurrentUserId(user.id);
  };

  const handleCreateUser = (newUser: UserProfile) => {
    setUsers((prev) => [newUser, ...prev]);
    setCurrentUserId(newUser.id);
    confetti({ particleCount: 50, spread: 60, origin: { y: 0.8 } });
  };

  const handleClearChat = () => {
    setAllChats((prev) => ({
      ...prev,
      [currentUser.id]: [],
    }));
  };

  const handleAddMemoryFact = (factText: string) => {
    // Avoid exact duplicate facts
    const existing = (allFacts[currentUser.id] || []).some(
      (f) => f.fact.toLowerCase() === factText.toLowerCase()
    );
    if (existing) return;

    let cat: "skin" | "hair" | "general" | "allergy" | "treatment" = "general";
    const lower = factText.toLowerCase();
    if (lower.includes("live in") || lower.includes("city") || lower.includes("location") || lower.includes("gurgaon") || lower.includes("delhi") || lower.includes("mumbai") || lower.includes("age")) cat = "general";
    else if (lower.includes("allergic") || lower.includes("sensitive")) cat = "allergy";
    else if (lower.includes("using") || lower.includes("taking") || lower.includes("shampoo") || lower.includes("acid") || lower.includes("minoxidil")) cat = "treatment";
    else if (lower.includes("hair") || lower.includes("scalp") || lower.includes("crown") || lower.includes("dandruff")) cat = "hair";
    else if (lower.includes("skin") || lower.includes("acne") || lower.includes("oil") || lower.includes("dark")) cat = "skin";

    const newFact: MemoryFact = {
      id: uuidv4(),
      category: cat,
      fact: factText,
      sourceAgent: activeAgentId,
      timestamp: new Date().toISOString(),
      syncedToCognee: true,
    };

    setAllFacts((prev) => ({
      ...prev,
      [currentUser.id]: [newFact, ...(prev[currentUser.id] || [])],
    }));

    // Ingest into Cognee backend
    persistFactToCognee(currentUser.id, currentUser.name, factText);
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isSending) return;
    const query = text.trim();
    setInputMessage("");

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      agentId: activeAgentId,
      text: query,
      timestamp: new Date().toISOString(),
    };

    const loadingMsg: ChatMessage = {
      id: `a-${Date.now()}`,
      sender: "agent",
      agentId: activeAgentId,
      text: "",
      timestamp: new Date().toISOString(),
      loading: true,
    };

    const updatedUserMsgs = [...userMessages, userMsg, loadingMsg];
    setAllChats((prev) => ({
      ...prev,
      [currentUser.id]: updatedUserMsgs,
    }));
    setIsSending(true);

    // Comprehensive Fact Extraction: Automatically captures locations, conditions, treatments, and statements
    const lowerQuery = query.toLowerCase().trim();
    const isQuestion =
      lowerQuery.endsWith("?") ||
      lowerQuery.startsWith("what") ||
      lowerQuery.startsWith("why") ||
      lowerQuery.startsWith("how") ||
      lowerQuery.startsWith("can ") ||
      lowerQuery.startsWith("could ") ||
      lowerQuery.startsWith("is ") ||
      lowerQuery.startsWith("are ") ||
      lowerQuery.startsWith("where ") ||
      lowerQuery.startsWith("were ");

    const isExplicitFact =
      lowerQuery.includes("live in") ||
      lowerQuery.includes("located in") ||
      lowerQuery.includes("from ") ||
      lowerQuery.startsWith("i have") ||
      lowerQuery.startsWith("i am") ||
      lowerQuery.startsWith("i'm") ||
      lowerQuery.includes("allergic") ||
      lowerQuery.includes("sensitivity") ||
      lowerQuery.includes("skin is") ||
      lowerQuery.includes("hair is") ||
      lowerQuery.includes("scalp is") ||
      lowerQuery.includes("routine is") ||
      lowerQuery.includes("using ") ||
      lowerQuery.includes("taking ");

    if (isExplicitFact || (!isQuestion && query.length >= 6 && query.length <= 150)) {
      const autoFactText = query.length > 120 ? query.slice(0, 120) + "..." : query;
      handleAddMemoryFact(autoFactText);
    }

    try {
      const result = await queryAgentWithMemory({
        user: currentUser,
        agentId: activeAgentId,
        userMessage: query,
        recentMessages: updatedUserMsgs,
      });

      const finalAgentMsg: ChatMessage = {
        id: loadingMsg.id,
        sender: "agent",
        agentId: activeAgentId,
        text: result.text,
        timestamp: new Date().toISOString(),
        sourceDataset: result.datasetName,
        memorySynced: true,
        loading: false,
      };

      setAllChats((prev) => ({
        ...prev,
        [currentUser.id]: updatedUserMsgs.map((m) => (m.id === loadingMsg.id ? finalAgentMsg : m)),
      }));
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: loadingMsg.id,
        sender: "agent",
        agentId: activeAgentId,
        text: `Error connecting to Cognee: ${err instanceof Error ? err.message : "Unknown error"}`,
        timestamp: new Date().toISOString(),
        loading: false,
        error: true,
      };

      setAllChats((prev) => ({
        ...prev,
        [currentUser.id]: updatedUserMsgs.map((m) => (m.id === loadingMsg.id ? errorMsg : m)),
      }));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh", position: "relative" }}>
      {/* Top Header */}
      <Header
        currentUser={currentUser}
        users={users}
        onSelectUser={handleSelectUser}
        onOpenCreateUser={() => setIsUserModalOpen(true)}
        cogneeStatus={cogneeStatus}
        isBrainOpen={isBrainOpen}
        onToggleBrain={() => setIsBrainOpen(!isBrainOpen)}
      />

      {/* Specialist Switcher Bar */}
      <AgentSwitcher
        activeAgentId={activeAgentId}
        onSelectAgent={(id) => setActiveAgentId(id)}
        messageCounts={messageCounts}
      />

      {/* Main Chat Canvas */}
      <ChatArea
        currentUser={currentUser}
        activeAgentId={activeAgentId}
        messages={userMessages}
        inputMessage={inputMessage}
        setInputMessage={setInputMessage}
        onSendMessage={handleSendMessage}
        isSending={isSending}
        onClearChat={handleClearChat}
      />

      {/* Live Cognee Autonomous Memory HUD */}
      <MemoryBrainHUD
        isOpen={isBrainOpen}
        onClose={() => setIsBrainOpen(false)}
        currentUser={currentUser}
        messages={userMessages}
        memoryFacts={userFacts}
        onAddMemoryFact={handleAddMemoryFact}
      />

      {/* Create Patient Modal */}
      <UserModal
        isOpen={isUserModalOpen}
        onClose={() => setIsUserModalOpen(false)}
        onCreateUser={handleCreateUser}
      />
    </div>
  );
}

export default App;
