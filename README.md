# Kail Technology

### Owner & Founder | Full-Stack Developer | AI/ML Engineer

---

## About Me

- **Owner & Founder** of **Kail Technology**
- Building innovative AI-powered solutions
- Mastering **Claude AI**, **Machine Learning**, and **Cloud Architecture**
- Passionate about transforming ideas into scalable tech products
- Powered by **Claude AI** by Anthropic

---

## Pro Advocate — Voice Bot

A small browser voice bot in this repo: it listens to your question through the microphone and answers out loud like a confident professional advocate — a clear recommendation, a couple of concrete reasons, the strongest counterpoint addressed, and one actionable next step.

**Stack:** Node.js + Express backend calling the OpenAI API (`gpt-4o-mini`), plain HTML/CSS/JS frontend using the browser's Web Speech API for mic input and spoken output (falls back to a text box if the browser has no speech recognition).

### Run it locally

```bash
npm install
cp .env.example .env   # add your OPENAI_API_KEY
npm start
```

Then open `http://localhost:3000` in Chrome or Edge (best Web Speech API support), tap the mic, and ask a question.

### Files

| File | Purpose |
|------|---------|
| `server.js` | Express server for local/traditional hosting; `/api/chat` calls `lib/chat.js` |
| `api/chat.js` | Vercel serverless function version of the same `/api/chat` endpoint |
| `lib/chat.js` | Shared OpenAI API logic (system prompt, history sanitization, request) used by both `server.js` and `api/chat.js` |
| `public/index.html` | Voice bot UI |
| `public/app.js` | Mic capture (SpeechRecognition), text-to-speech playback (SpeechSynthesis), chat history |
| `public/style.css` | Styling |
| `vercel.json` | Routes `/api/chat` to the serverless function and everything else to the static `public/` files |

### Deploying to Vercel

The `.github/workflows/deploy-vercel.yml` workflow deploys automatically on push, given two GitHub Actions repo secrets: `VERCEL_TOKEN` and `OPENAI_API_KEY` (kept server-side only — never exposed to the browser).

Or manually: go to [vercel.com/new](https://vercel.com/new), sign in, import this repository, add an environment variable `OPENAI_API_KEY` = your OpenAI API key, and deploy. Vercel serves `public/` as static files and runs `api/chat.js` as a serverless function at `/api/chat`; no other configuration is needed.

---

## Claude AI Skills Available on GitHub

> Powered by [alirezarezvani/claude-skills](https://github.com/alirezarezvani/claude-skills) - 337 Claude Code skills & agent skills & plugins

### Agent Skills (30+ Agents)

| Category | Skills |
|----------|--------|
| Engineering | Code review, architecture design, debugging, performance optimization |
| Marketing | Content strategy, SEO, campaign planning, analytics |
| Product | Roadmap planning, feature specs, user stories, PRD creation |
| Compliance | Policy review, risk assessment, regulatory guidance |
| C-Level Advisory | Strategic planning, OKRs, board presentations, executive summaries |
| Research | Literature review, data analysis, competitive intelligence |
| Business Ops | Process automation, workflow optimization, reporting |
| Commercial & Finance | Financial modeling, pricing strategy, contract review |
| Daily Productivity | Task management, scheduling, summarization, writing assistance |

### Custom Commands (70+ Commands)

- **Code Generation** - Boilerplate, scaffolding, test generation
- **Documentation** - Auto-docs, README creation, API docs
- **Refactoring** - Code cleanup, optimization, modernization
- **Review & Analysis** - PR reviews, security audits, code quality
- **Project Management** - Sprint planning, ticket creation, estimates

### Plugins & Integrations (8+ Coding Agents)

| Platform | Integration |
|----------|------------|
| Claude Code | Native Claude Code skills |
| Codex | OpenAI Codex integration |
| Gemini CLI | Google Gemini CLI plugin |
| Cursor | Cursor IDE plugin |
| And 4 More | Additional coding agent integrations |

---

## Tech Stack

**Languages:** JavaScript, TypeScript, Python, Java

**Frameworks:** React, Node.js, Next.js, Express

**AI & ML:** Claude AI, TensorFlow, OpenAI API, LangChain

**Cloud & DevOps:** AWS, Docker, GitHub Actions, Kubernetes

**Databases:** PostgreSQL, MongoDB, Redis, MySQL

---

## Kail Technology

> Innovating at the intersection of AI and real-world solutions

At **Kail Technology**, we build:

- **AI-Powered Applications** using Claude AI and cutting-edge LLMs
- **Full-Stack Web Platforms** with modern frameworks
- **Data & Analytics Solutions** for business intelligence
- **Cloud-Native Architectures** for scalable products

---

**Powered by Claude AI | Built with passion at Kail Technology**
