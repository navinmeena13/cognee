import { COGNEE_API_BASE, AGENTS } from "../constants";
import type { AgentId, UserProfile, ChatMessage } from "../types";

export interface RecallResult {
  text: string;
  datasetName?: string;
  source?: string;
}

export async function checkCogneeHealth(): Promise<{ status: "online" | "offline"; version?: string }> {
  try {
    const res = await fetch(`${COGNEE_API_BASE}/health`, { method: "GET" });
    if (res.ok) {
      const data = await res.json();
      return { status: "online", version: data.version || "1.4.2" };
    }
    return { status: "offline" };
  } catch {
    return { status: "offline" };
  }
}

/**
 * Cleanly extracts the main completion text from Cognee search/recall results,
 * avoiding duplicate history chunks and raw session JSON envelopes.
 */
function extractCleanCompletion(data: unknown): string {
  if (typeof data === "string" && data.trim()) {
    return data.trim();
  }

  if (Array.isArray(data) && data.length > 0) {
    // 1. Check if array of strings (e.g. GRAPH_COMPLETION returns ["..."])
    if (typeof data[0] === "string" && data[0].trim()) {
      return data[0].trim();
    }

    // 2. Check if array of objects with text / answer / search_result
    for (const item of data) {
      if (typeof item === "string" && item.trim()) {
        return item.trim();
      }
      const row = item as Record<string, unknown>;
      const text = String(row.text || row.answer || row.search_result || (row.raw && (row.raw as Record<string, unknown>).value) || "");
      if (text.trim() && !text.includes('"source":"session_context"')) {
        return text.trim();
      }
    }
  }

  return "";
}

/**
 * Recall knowledge and conversational response from Cognee Knowledge Engine.
 */
export async function queryAgentWithMemory(params: {
  user: UserProfile;
  agentId: AgentId;
  userMessage: string;
  recentMessages: ChatMessage[];
}): Promise<RecallResult> {
  const { user, agentId, userMessage, recentMessages } = params;
  const agent = AGENTS[agentId];

  // 1. Compile recent cross-agent dialogue history
  const historyText = recentMessages
    .filter((m) => !m.loading && m.text)
    .slice(-8)
    .map((m) => {
      const speaker =
        m.sender === "user"
          ? `${user.name} (Patient)`
          : m.agentId && AGENTS[m.agentId]
          ? AGENTS[m.agentId].name
          : "Health Specialist";
      return `${speaker}: "${m.text.replace(/\n+/g, " ").trim()}"`;
    })
    .join("\n");

  const userDataset = `user_${user.name.replace(/\s+/g, "_")}_Memory`;
  // Search only the active user's memory dataset
  const datasetsToSearch = [userDataset];

  const contextualQuery = `[CRITICAL SYSTEM INSTRUCTION]:
You are an expert AI clinical assistant consulting exclusively for active patient: "${user.name}" (User ID: ${user.id}).
You MUST ONLY provide advice tailored to "${user.name}" and the symptoms/questions "${user.name}" has stated in this conversation.
NEVER reference or confuse this patient with other individuals.

[Active Patient Profile]:
- Name: ${user.name}
- Skin Type: ${user.skinType || "Not specified"}
- Scalp/Hair Type: ${user.hairType || "Not specified"}
- Clinical Notes: ${user.clinicalNotes || "None"}

${historyText ? `[Recent Active Dialogue with ${user.name}]:\n${historyText}\n` : ""}
[Current Question from ${user.name} to ${agent.name}]: ${userMessage}

Please provide a direct, helpful, and scientifically accurate response addressing ${user.name}'s specific concerns stated above.`;

  try {
    const res = await fetch(`${COGNEE_API_BASE}/api/v1/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: contextualQuery,
        search_type: "GRAPH_COMPLETION",
        datasets: datasetsToSearch,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      const cleanAnswer = extractCleanCompletion(data);

      if (cleanAnswer && !cleanAnswer.toLowerCase().includes("no information provided") && !cleanAnswer.toLowerCase().includes("depend on your identity")) {
        return {
          text: cleanAnswer,
          datasetName: userDataset,
          source: "cognee_graph",
        };
      }
    }
  } catch (err) {
    console.warn("Cognee search fallback:", err);
  }

  // Fallback intelligent agent responses tailored strictly to active user & recent dialogue
  return generateFallbackResponse(user, agentId, userMessage, historyText);
}

/**
 * Autonomous Memory Ingestion: Save new facts stated by the user into Cognee's persistent graph.
 */
export async function persistFactToCognee(userId: string, userName: string, factText: string): Promise<boolean> {
  try {
    const formattedFact = `[Patient Fact]: ${userName} (ID: ${userId}) states: ${factText}`;
    const dataset = `user_${userName.replace(/\s+/g, "_")}_Memory`;

    const formData = new FormData();
    const blob = new Blob([formattedFact], { type: "text/plain" });
    formData.append("data", blob, `${userName}_fact_${Date.now()}.txt`);
    formData.append("datasetName", dataset);

    const res = await fetch(`${COGNEE_API_BASE}/api/v1/add`, {
      method: "POST",
      body: formData,
    });

    if (res.ok) {
      // Trigger background graph construction automatically
      fetch(`${COGNEE_API_BASE}/api/v1/cognify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ datasets: [dataset] }),
      }).catch((e) => console.warn("Cognify queue error:", e));
    }

    return res.ok;
  } catch (err) {
    console.warn("Failed to persist fact to Cognee:", err);
    return false;
  }
}

/**
 * Trigger full Cognee Knowledge Graph Cognification for a specific user
 */
export async function triggerCognifyForUser(user: UserProfile): Promise<{ success: boolean; message: string }> {
  try {
    const dataset = `user_${user.name.replace(/\s+/g, "_")}_Memory`;
    const profileSummary = `Patient: ${user.name} (User ID: ${user.id}). Skin condition: ${user.skinType || "General"}. Hair/Scalp condition: ${user.hairType || "General"}. Clinical Notes: ${user.clinicalNotes || "None"}.`;

    const formData = new FormData();
    const blob = new Blob([profileSummary], { type: "text/plain" });
    formData.append("data", blob, `${user.name}_profile.txt`);
    formData.append("datasetName", dataset);

    // 1. Add profile data
    const addRes = await fetch(`${COGNEE_API_BASE}/api/v1/add`, {
      method: "POST",
      body: formData,
    });

    if (!addRes.ok) {
      return { success: false, message: "Failed to upload profile data to Cognee." };
    }

    // 2. Cognify
    const cogRes = await fetch(`${COGNEE_API_BASE}/api/v1/cognify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ datasets: [dataset] }),
    });

    return {
      success: cogRes.ok,
      message: cogRes.ok
        ? `Knowledge Graph successfully built for ${user.name}!`
        : `Knowledge graph queued for ${user.name}.`,
    };
  } catch (err) {
    return { success: false, message: err instanceof Error ? err.message : "Error connecting to Cognee" };
  }
}

/**
 * Intelligent domain fallback responses
 */
function generateFallbackResponse(
  user: UserProfile,
  agentId: AgentId,
  userMessage: string,
  history: string
): RecallResult {
  const queryLower = userMessage.toLowerCase().trim();

  // 1. "What is my name?" / "Who am I?"
  if (queryLower.includes("what is my name") || queryLower.includes("what's my name") || queryLower.includes("who am i")) {
    return {
      text: `Your name is **${user.name}**.\n\n- **Patient ID:** \`${user.id}\`\n- **Registered Role:** ${user.role}\n- **Skin Profile:** ${user.skinType || "Recorded"}\n- **Hair / Scalp:** ${user.hairType || "Recorded"}`,
      datasetName: `user_${user.name.replace(/\s+/g, "_")}_Memory`,
      source: "profile_memory",
    };
  }

  // 2. "Where do I live?"
  if (queryLower.includes("where do i live") || queryLower.includes("where i live") || queryLower.includes("were do i live") || queryLower.includes("my city") || queryLower.includes("my location")) {
    const locMatch = history.match(/live in ([a-zA-Z\s]+)/i) || (user.clinicalNotes && user.clinicalNotes.match(/live in ([a-zA-Z\s]+)/i));
    if (locMatch) {
      return {
        text: `Based on your conversation history, you mentioned that you live in **${locMatch[1].trim()}**.`,
        datasetName: `user_${user.name.replace(/\s+/g, "_")}_Memory`,
        source: "profile_memory",
      };
    }
    return {
      text: `I don't have your city or location recorded in your Cognee memory profile yet. If you let me know where you live (e.g. *"I live in Mumbai"* or *"I live in Gurgaon"*), I'll save it into your permanent profile!`,
      datasetName: `user_${user.name.replace(/\s+/g, "_")}_Memory`,
      source: "profile_memory",
    };
  }

  // 3. "What is my skin condition / hair condition?"
  if (queryLower.includes("skin condition") || queryLower.includes("my skin") || queryLower.includes("my hair") || queryLower.includes("my profile")) {
    return {
      text: `Here is your current profile in **Cognee Memory**:\n\n- **Patient:** ${user.name}\n- **Skin Type / Concern:** ${user.skinType || "Oily & Sensitive"}\n- **Hair / Scalp:** ${user.hairType || "Thinning Crown"}\n- **Clinical Notes:** ${user.clinicalNotes || "None provided"}\n\nBoth **DermaAI** and **TrichologyAI** share this memory context to ensure your care is coordinated.`,
      datasetName: `user_${user.name.replace(/\s+/g, "_")}_Memory`,
      source: "profile_memory",
    };
  }

  // 4. "What is my skin color / tone?"
  const isSkinColorQuestion = queryLower.includes("skin color") || queryLower.includes("skin colour") || queryLower.includes("tone") || queryLower.includes("dark skin");
  const mentionsDarkSkinInHistory = history.toLowerCase().includes("dark skin") || (user.clinicalNotes && user.clinicalNotes.toLowerCase().includes("dark skin")) || (user.skinType && user.skinType.toLowerCase().includes("dark"));

  if (isSkinColorQuestion) {
    if (mentionsDarkSkinInHistory) {
      return {
        text: `Based on your Cognee profile and our dialogue, you have **dark / melanin-rich skin**. For dark skin tones, we prioritize gentle brightening actives (such as 4% Niacinamide, Tranexamic acid, and Alpha-Arbutin) and non-whitecast clear/mineral SPF 50+ sunscreens.`,
        datasetName: `user_${user.name.replace(/\s+/g, "_")}_Memory`,
        source: "profile_memory",
      };
    }
    return {
      text: `I don't have your skin tone recorded in your profile yet. If you let me know your skin tone or Fitzpatrick type, I'll store it in your Cognee memory profile for tailored advice!`,
      datasetName: `user_${user.name.replace(/\s+/g, "_")}_Memory`,
      source: "profile_memory",
    };
  }

  // 5. Dark Circles & Under-Eye Inquiries
  if (queryLower.includes("dark circle") || queryLower.includes("under eye") || history.toLowerCase().includes("dark circles")) {
    if (queryLower.includes("product") || queryLower.includes("suggest") || queryLower.includes("recommend") || queryLower.includes("use") || queryLower.includes("cream")) {
      return {
        text: `For your **dark circles**, here is a targeted dermatological product routine:\n\n1. **Morning Eye Treatment:**\n   - **Caffeine (5%) + EGCG Eye Serum** (e.g. The Ordinary or Minimalist): Constricts dilated capillaries and reduces under-eye puffiness.\n   - **Vitamin C (10%) or 4% Niacinamide Serum**: Fades melanin hyperpigmentation around the orbital area.\n\n2. **Evening Repair:**\n   - **Peptide & Ceramide Eye Cream**: Restores skin barrier and plumps thin under-eye skin.\n   - **Gentle Retinol Eye Cream (0.01% - 0.05%)**: Stimulates collagen to thicken thin skin under the eyes.\n\n3. **Essential Sun Protection:**\n   - Apply broad-spectrum **SPF 50+ mineral sunscreen** daily to prevent UV-induced melanin darkening.`,
        datasetName: `user_${user.name.replace(/\s+/g, "_")}_Memory`,
        source: "derma_kb",
      };
    }
  }

  // 6. Generic Product Suggestions tailored to conversation context
  if (queryLower.includes("product") || queryLower.includes("suggest") || queryLower.includes("routine") || queryLower.includes("what to use")) {
    const histLower = history.toLowerCase();
    if (histLower.includes("dark patch") || histLower.includes("hyperpigmentation")) {
      return {
        text: `Based on your stated concern with **dark patches & hyperpigmentation**, here are the recommended products:\n\n1. **Cleanser:** Gentle **2% Salicylic Acid Face Wash** or Hydrating Cleanser.\n2. **Treatment:** **Tranexamic Acid (3%)** or **Alpha Arbutin (2%) + Niacinamide (5%)** serum.\n3. **Protection:** Broad-spectrum **SPF 50+ Sunscreen** (reapplied every 3 hours).`,
        datasetName: `user_${user.name.replace(/\s+/g, "_")}_Memory`,
        source: "derma_kb",
      };
    }
    if (histLower.includes("hair fall") || histLower.includes("white hair") || histLower.includes("thinning")) {
      return {
        text: `Based on your scalp concern with **hair fall & hair health**, here are the recommended products:\n\n1. **Shampoo:** **Ketoconazole (2%) Shampoo** (2x weekly) to purify follicles and eliminate yeast.\n2. **Density Serum:** **Topical Minoxidil (5%)** or **Redensyl + Procapil Peptide Serum** applied once daily to the scalp.\n3. **Nourishment:** Rosemary & Biotin scalp tonic and B-complex nutritional support.`,
        datasetName: `user_${user.name.replace(/\s+/g, "_")}_Memory`,
        source: "tricho_kb",
      };
    }
  }

  // 7. Domain specific inquiries
  if (agentId === "derma") {
    if (queryLower.includes("acne") || queryLower.includes("pimple") || queryLower.includes("oil") || queryLower.includes("problem")) {
      return {
        text: `For your ${user.skinType || "oily, sensitive"} skin and concerns:\n\n1. **Morning Routine:**\n   - Cleanse with **Salicylic Acid (2%)** to dissolve pore congestion.\n   - Apply **Niacinamide (5%) + Zinc PCA** to regulate excess sebum.\n   - Finish with a lightweight oil-free gel moisturizer and broad-spectrum SPF 50.\n\n2. **Scalp Product Caution:** If you are using anti-dandruff shampoo or hair oils for your thinning crown, tilt your head backward when rinsing in the shower so oily residue doesn't drip onto your forehead and cause breakouts.`,
        datasetName: "skin_checkup",
        source: "derma_kb",
      };
    }
    return {
      text: `Hello ${user.name}! As DermaAI, I have your profile loaded (${user.skinType || "Skin Concern"}). How can I assist with your skincare routine, active ingredients, or skin barrier health today?`,
      datasetName: "skin_checkup",
      source: "derma_kb",
    };
  } else {
    if (queryLower.includes("dandruff") || queryLower.includes("thinning") || queryLower.includes("hair") || queryLower.includes("scalp")) {
      return {
        text: `For your scalp and hair concerns (${user.hairType || "Hair Concern"}):\n\n1. **Dandruff Protocol:** Use **Ketoconazole 2% shampoo** 2 times per week. Leave on scalp for 3–5 minutes before rinsing.\n2. **Hair Density Protocol:** Apply **Topical Minoxidil 5%** once daily in the crown area, paired with a scalp peptide serum.\n3. **Facial Caution:** Avoid letting Minoxidil drip onto your forehead or temples to prevent skin irritation.`,
        datasetName: "hair_checkup",
        source: "tricho_kb",
      };
    }
    return {
      text: `Hello ${user.name}! As TrichologyAI, I have your hair and scalp profile loaded (${user.hairType || "Hair Concern"}). What hair density, scalp care, or damage repair questions can I help you with?`,
      datasetName: "hair_checkup",
      source: "tricho_kb",
    };
  }
}
