# ✨ AuraHealth AI • Dual Specialist Agents with Autonomous Cognee Memory

A modern standalone web application featuring two specialized healthcare AI chatbots backed by an **autonomous Cognee Knowledge Graph memory layer**.

---

## 🌟 What This Project Does

1. **Two Conversational Specialist Agents**:
   - **🔬 DermaAI (Skin & Dermatology Specialist)**: Handles acne, excess sebum, barrier repair, hyperpigmentation, active ingredients (AHA/BHA, Niacinamide, Retinoids, Vitamin C, SPF).
   - **💇 TrichologyAI (Hair & Scalp Specialist)**: Handles crown thinning, androgenetic alopecia, scalp dandruff (*Malassezia*), Minoxidil 5%, Ketoconazole protocols, and bond repair.

2. **Autonomous Cognee Memory Layer**:
   - **Zero Friction**: The user chats normally with both bots.
   - **Background Storage**: Every symptom, statement (e.g. *"I have dark skin"*, *"Allergic to benzoyl peroxide"*), and clinical note is automatically saved into Cognee's persistent memory (`/v1/remember` / `/v1/add`).
   - **Cross-Agent Memory Context**: What the user tells **DermaAI** is automatically shared with **TrichologyAI** (and vice versa), allowing both specialists to collaborate on the same patient without repeating questions!

3. **Live Memory Brain HUD**:
   - Expandable side panel showing active patient parameters, extracted knowledge facts, and export options (`.md` and `.json`).

4. **Multi-Patient Switching**:
   - Switch between *Rahul Sharma*, *Priya Patel*, *Alex Johnson*, or create custom patients with stable UUIDs.

---

## 🚀 Running the App

### 1. Ensure Cognee Backend is running on port 8000:
```bash
# In repository root
docker compose up -d
```

### 2. Start the Health Agents Frontend on port 3001:
```bash
cd health-agents-app
npm run dev
```

Open **[http://localhost:3001](http://localhost:3001)** in your browser.

---

## 🏗️ Architecture

```
User (Browser) ──► Frontend App (Port 3001)
                         │
                         ├─► DermaAI (Skin Checkup Specialist)
                         │       ▲
                         │       │ (Shared Memory Context)
                         │       ▼
                         ├─► TrichologyAI (Hair & Scalp Specialist)
                         │
                         ▼
             Cognee Backend (Port 8000)
             ├─► /v1/recall  (User-scoped memory retrieval)
             └─► /v1/add     (Autonomous graph memory ingestion)
                         │
                         ▼
             Neo4j Graph (Port 7474) + pgvector (Port 5432)
```
