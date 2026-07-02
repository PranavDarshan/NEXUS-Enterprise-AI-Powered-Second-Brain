# 🧠 NEXUS — Enterprise AI-Powered Second Brain

> NEXUS is an enterprise-grade AI-powered personal knowledge management system, research engine, cognitive graph visualizer, and productivity workspace. Built for deep researchers, builders, and modern knowledge professionals.

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript&logoColor=white)](https://typescriptlang.org)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)](https://prisma.io)
[![Groq](https://img.shields.io/badge/Groq-AI-orange?logo=probot&logoColor=white)](https://groq.com)
[![OpenAI](https://img.shields.io/badge/OpenAI-GPT--4o-green?logo=openai&logoColor=white)](https://openai.com)

---

## 🎨 Interface Showcase & Walkthrough

Explore the state-of-the-art SaaS interface designed for speed, clarity, and visual excellence.

### 📊 Executive Knowledge Dashboard
A clean, centralized command center displaying recent notes, connected databases, system statistics, and quick navigation.
![Executive Knowledge Dashboard](assets/dashboard.png)

### 💬 Scoped AI RAG Chat & Model Telemetry
Ask deep questions scoped to specific notes or entire projects. View exactly which LLM model generated your response in real-time.
![Scoped AI RAG Chat](assets/chat.png)

### 🕸️ Semantic Knowledge Graph Visualizer
An interactive 3D/2D node-link diagram mapping connection pathways between notes, concepts, and database topics.
![Semantic Knowledge Graph Visualizer](assets/knowledge_graph.png)

### 📉 Cognitive Insights & Analytics Engine
Detailed analytics on note categorization density, top brain tags, custom SVG ingestion charts, and personalized AI tips to optimize recall.
![Cognitive Insights & Analytics](assets/insights.png)

### 📝 Universal Note Editor & Auto-Tagging
A distraction-free, markdown-enabled note capture workspace that uses Groq AI to automatically extract tags and category taxonomies upon creation.
![Universal Note Editor & Auto-Tagging](assets/new_note.png)

### 🔐 System Administration & AI Configuration
Secure dashboard to update profile details and save custom Groq or OpenAI API credentials securely.
![System Administration & AI Configuration](assets/settings.png)

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 📝 **Universal Capture** | Save notes, PDFs, articles, links, meeting logs, and custom markdown files |
| 🤖 **Scoped AI Assistant** | Ask questions about your saved knowledge. Filter context to specific notes or projects |
| 🕸️ **AI Graph Generator** | Uses LLMs to discover note-to-note and tag-to-tag relationships automatically |
| 🔍 **AI-Driven Tag Search** | Semantic search that maps queries to database tags using AI, falling back to SQLite LIKE |
| 📊 **Cognitive Analytics** | Custom SVG ingestion graphs, logs activity feeds, and computes cognitive archetypes |
| 📁 **Workspace Projects** | Segment knowledge, files, tasks, and chats by work contexts |
| 🏷️ **Sync-Time Auto-Tagging** | Groq AI automatically tags notes on both creation and edit synchronously |
| ⚡ **Flexible Model Registry** | Hot-swaps dynamically between Llama 3.3, DeepSeek R1, GPT-4o-mini, and GPT-4o |

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 20+
- **SQLite / Prisma-compatible database** (Configured by default for SQLite zero-setup)
- **Groq API Key** (Get yours at [console.groq.com](https://console.groq.com)) or **OpenAI API Key**

### 1. Clone & Install

```bash
git clone https://github.com/yourusername/nexus.git
cd nexus
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and set your key (or set keys directly in the **Settings** page of the web UI):

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="your-super-secret-jwt-key-here"
GROQ_API_KEY="gsk_your-groq-api-key"
```

### 3. Setup Database Schema

```bash
# Run migrations & generate Prisma client
npx prisma db push
npx prisma generate
```

### 4. Run Development Workspace

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) 🎉

---

## 🏗️ Architecture

```
nexus/
├── assets/                    # Interface screenshots and showcase assets
├── src/
│   ├── app/                   # Next.js App Router
│   │   ├── api/               # Serverless Backend API Routes
│   │   │   ├── auth/          # Authentication & Session Handlers
│   │   │   ├── notes/         # Notes & Auto-Tagging Pipelines
│   │   │   ├── projects/      # Workspace Projects
│   │   │   ├── search/        # AI-Driven Tag Search & Retrieve
│   │   │   ├── ai/            # AI Chat Scoping & Generation
│   │   │   ├── upload/        # Document Ingestion & Summarization
│   │   │   └── knowledge-graph/ # AI Graph Connection Engine
│   │   ├── dashboard/         # Client Application Pages
│   │   │   ├── chat/          # Scoped Chat Dashboard
│   │   │   ├── graph/         # Interactive Node visualizer
│   │   │   ├── insights/      # Ingestion & Analytics
│   │   │   └── settings/      # AI Credentials Manager
│   ├── lib/
│   │   ├── ai/                # Groq, OpenAI & RAG Core Pipelines
│   │   ├── api.ts             # API Client Wrapper with local storage keys
│   │   └── db.ts              # Prisma database client
```

---

## 🤖 Advanced AI Stack

| Component | Technology |
|-----------|-----------|
| **Primary LLM** | **Llama 3.3 70B** or **DeepSeek R1** (via Groq Cloud API) |
| **Alternative LLM** | **GPT-4o** or **GPT-4o-Mini** (via OpenAI API) |
| **Model Registry** | Swappable configurations with telemetry parsing directly from responses |
| **Graph builder** | Generates conceptual relationships dynamically using note body contents & tags |
| **Search Engine** | Semantically queries tags with AI and retrieves associated items, with SQL fallback |

---

## 🔐 Security & Operations

- JWT authentication with secure session cookies
- bcrypt password hashing (12 rounds)
- XSS and SQL injection protection via Prisma parameters
- Client-side encryption for secure API credential injection (never sent to database, stays in browser memory)

---

## 🤝 Contributing

1. Fork the repository
2. Create your branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

---

## 📄 License

MIT License — see [LICENSE](LICENSE) file for details.

---

Built with ❤️ by the NEXUS Team.
