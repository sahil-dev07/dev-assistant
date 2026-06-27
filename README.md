# Dev Assistant

A streaming AI chatbot that acts as a **senior full-stack developer** — it answers coding questions with production-minded, code-first responses. Built to practice the fundamentals of shipping LLM features: streaming UX, system prompts, multi-turn context, and a provider-agnostic architecture.

## ✨ Features

- **Token-by-token streaming** — responses render live, the expected modern chat UX
- **Custom system prompt** — a senior-dev persona tuned to a JS/TS · React · Express stack
- **Multi-turn memory** — the full conversation history is sent each turn (the API is stateless)
- **Rich markdown rendering** — headings, lists, and syntax-highlighted code blocks
- **Provider-agnostic** — built on the Vercel AI SDK, so swapping Claude ↔ GPT is a one-line change

## 🛠️ Tech Stack

- **Framework:** Next.js (App Router) · React · TypeScript
- **AI:** Vercel AI SDK (`ai`, `@ai-sdk/react`) with the Anthropic provider (`@ai-sdk/anthropic`)
- **Model:** Claude Haiku 4.5 (`claude-haiku-4-5-20251001`) — fast and cheap for dev loops
- **Styling:** Tailwind CSS
- **Markdown:** `react-markdown` · `remark-gfm` · `rehype-highlight`

## 🏗️ How it works

```text
Browser (useChat)  ──POST /api/chat──►  Route Handler (streamText → Claude)
       ▲                                              │
       └──────────  streamed tokens (SSE)  ◄──────────┘
```

- **`app/page.tsx`** — client UI using the `useChat` hook (message state, streaming, markdown, auto-scroll).
- **`app/api/chat/route.ts`** — server Route Handler that calls `streamText` with the system prompt and streams Claude's reply back as Server-Sent Events.

The Anthropic API is **stateless**, so the client resends the full message history on every request — that's what gives the conversation its memory.

## 🚀 Getting started

### Prerequisites

- Node.js 20+ and npm
- An [Anthropic API key](https://console.anthropic.com)

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Create your env file from the template, then add your key
cp .env.example .env.local       # Windows: copy .env.example .env.local

# 3. Run the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and start chatting.

> `.env.local` is gitignored — your API key is never committed.

## 📁 Key files

| File | Role |
| --- | --- |
| `app/api/chat/route.ts` | Streaming Claude endpoint + system prompt |
| `app/page.tsx` | Chat UI: `useChat`, markdown rendering, auto-scroll |
| `app/layout.tsx` | Root layout |

## 🗺️ Next steps

- [ ] Structured output (typed JSON responses)
- [ ] Tool calling / function use
- [ ] Retrieval-augmented generation (RAG) over a document set
