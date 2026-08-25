import type { AgentConfig, UserProfile } from "./types";

export const COGNEE_API_BASE = "http://localhost:8000";

export const AGENTS: Record<string, AgentConfig> = {
  derma: {
    id: "derma",
    name: "DermaAI",
    title: "Clinical Skin & Dermatology Specialist",
    tagline: "Expert in acne, hyperpigmentation, barrier repair & active formulations",
    avatar: "🔬",
    accentColor: "#A78BFA",
    glowColor: "rgba(167, 139, 250, 0.35)",
    bgGradient: "linear-gradient(135deg, rgba(167, 139, 250, 0.15) 0%, rgba(139, 92, 246, 0.04) 100%)",
    specialties: [
      "Acne & Sebum Regulation",
      "Hyperpigmentation & Dark Spots",
      "Skin Barrier Recovery (Ceramides)",
      "Actives Compatibility (AHA/BHA, Niacinamide, Retinoids)",
    ],
    systemRole:
      "You are DermaAI, an empathetic and highly knowledgeable clinical dermatology AI assistant. You provide evidence-backed skincare routines, diagnose common skin concerns from reports, explain active ingredients, and check for product interactions with hair care products.",
    defaultDataset: "skin_checkup",
    samplePrompts: [
      "What is the best morning & night routine for my forehead acne?",
      "Can I use Salicylic Acid (2%) with Niacinamide (5%)?",
      "How do I prevent my hair oils and shampoos from causing breakouts on my forehead?",
      "Recommend a barrier-repair moisturizer for sensitive skin.",
    ],
  },
  tricho: {
    id: "tricho",
    name: "TrichologyAI",
    title: "Hair & Scalp Health Specialist",
    tagline: "Expert in hair thinning, scalp microbiome, alopecia & follicle rejuvenation",
    avatar: "💇",
    accentColor: "#34D399",
    glowColor: "rgba(52, 211, 153, 0.35)",
    bgGradient: "linear-gradient(135deg, rgba(52, 211, 153, 0.15) 0%, rgba(5, 150, 105, 0.04) 100%)",
    specialties: [
      "Crown Hair Thinning & Androgenetic Alopecia",
      "Dandruff & Malassezia Seborrheic Dermatitis",
      "Minoxidil 5% & Scalp Peptide Protocols",
      "Chemical Bleach & Heat Damage Rebuilding",
    ],
    systemRole:
      "You are TrichologyAI, a specialized clinical trichologist and scalp health AI assistant. You evaluate hair density, scalp conditions, recommend anti-dandruff protocols (Ketoconazole), guide hair thinning treatments (Minoxidil, peptides), and consider skin sensitivity.",
    defaultDataset: "hair_checkup",
    samplePrompts: [
      "What is the recommended treatment for my crown hair thinning and dandruff?",
      "How often should I use Ketoconazole 2% anti-dandruff shampoo?",
      "Will Minoxidil 5% cause scalp irritation or forehead redness?",
      "What is the best bond-repair protocol for bleach-damaged hair?",
    ],
  },
};

export const DEFAULT_USERS: UserProfile[] = [
  {
    id: "7bc59bc2-80e9-4b35-9587-b2239324b1ce",
    name: "Rahul Sharma",
    email: "rahul.sharma@example.com",
    role: "Patient (Dermatology & Hair)",
    avatarColor: "#BC9BFF",
    initials: "RS",
    skinType: "Oily & Acne-Prone",
    hairType: "Thinning Crown / Flaky Scalp",
    primarySkinConcern: "Forehead Papules & Excess Sebum",
    primaryHairConcern: "Androgenetic Alopecia & Dandruff",
    clinicalNotes:
      "Visible acne clustering on forehead with open comedones. Suffering from scalp flaking (Malassezia) and early crown thinning. Recommended 2% Salicylic acid, 5% Niacinamide, and 2% Ketoconazole shampoo.",
    tags: ["Acne", "Oily Skin", "Hair Thinning", "Active Case"],
    createdAt: new Date(Date.now() - 3600 * 1000 * 48).toISOString(),
    lastActive: new Date().toISOString(),
  },
  {
    id: "d41d8cd9-8f00-4b20-4a98-00998ecf8427",
    name: "Priya Patel",
    email: "priya.patel@example.com",
    role: "Patient (Pigmentation & Damage)",
    avatarColor: "#38BDF8",
    initials: "PP",
    skinType: "Dry & Sensitive",
    hairType: "Bleach Damaged / High Porosity",
    primarySkinConcern: "Post-Acne Hyperpigmentation",
    primaryHairConcern: "Chemical Cuticle Breakage",
    clinicalNotes:
      "Impaired skin barrier on cheeks with post-inflammatory dark spots. Hair has significant elasticity loss due to bleaching. Recommended Ceramide NP cream, Tranexamic acid, and bond-building protein masks.",
    tags: ["Hyperpigmentation", "Dry Skin", "Bleach Repair"],
    createdAt: new Date(Date.now() - 3600 * 1000 * 72).toISOString(),
    lastActive: new Date(Date.now() - 3600 * 1000 * 12).toISOString(),
  },
  {
    id: "9e107d9d-372b-47fb-a30b-e7b78a6ff81f",
    name: "Alex Johnson",
    email: "alex.j@example.com",
    role: "Wellness Client",
    avatarColor: "#F59E0B",
    initials: "AJ",
    skinType: "Normal to Sensitive (Dark Skin)",
    hairType: "Wavy / Low Maintenance",
    primarySkinConcern: "Preventive Care & Sun Protection",
    primaryHairConcern: "Scalp Hydration",
    clinicalNotes: "Client has dark skin tone. Interested in clean non-whitecast mineral sunscreens and preventive hair nourishment.",
    tags: ["Dark Skin", "Preventive", "Wellness"],
    createdAt: new Date(Date.now() - 3600 * 1000 * 96).toISOString(),
    lastActive: new Date().toISOString(),
  },
];
