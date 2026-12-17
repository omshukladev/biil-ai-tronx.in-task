# AGENTS.md — BillAI

This repo is **BillAI**, a fullstack MVP: restaurant bills (seed data) + dashboard + AI notifications + grounded AI chat bot. Plain JavaScript (ES modules), no TypeScript.

## Read these first — every session, before writing code
| Doc | What it defines |
|-----|-----------------|
| [docs/prd.md](docs/prd.md) | Product scope, requirements, anti-hallucination rules, forecast definition, demo flow, golden eval questions |
| [docs/trd.md](docs/trd.md) | Stack, folder structure, Mongoose models, API endpoints, services design, agent loop, seeding, .env vars, install commands, code conventions |
| [docs/ui.md](docs/ui.md) | Frontend layout, pages, components, states, API usage, visual tokens |

If a request conflicts with these docs, ask which wins. When architecture changes, update the docs in the same change.

## Hard rules
- **JavaScript only** (`.js` / `.jsx`, `"type": "module"`). Never introduce TypeScript.
- **Keep it simple and explainable:** plain `async/await` + `try/catch`, plain `if` validation, thin controllers, plain exported functions. No classes/DI/abstractions.
- **No extra libraries:** no LangChain/LangGraph, no vector DB/Qdrant/RAG on bills, no zod, no axios, no frontend router lib. Backend deps: express, mongoose, dotenv, cors, node-cron, openai (+ nodemon, @faker-js/faker dev-only).
- **Never print or commit secrets** from `backend/.env`. Reference variable names only.
- **No comments** unless logic is non-obvious.
- Stay inside MVP scope in `docs/prd.md` §5. Don't add auth, payments, websockets, realtime, or AI features not requested.

## AI invariants (must never regress)
1. LLM never computes numbers — all figures come from deterministic tools (`services/tools.js`, `services/forecast.js`).
2. Forecast is pure deterministic JS (day-of-week averages); LLM only narrates.
3. Every chat response returns `{ answer, trace }`; trace lists tools + args + summary; UI shows it.
4. Missing data → honest "I don't have data for that." No invented values.
5. `notifier.js` stores `facts` untouched; LLM writes only `title` + `body`.
6. `agent.js` tool loop caps iterations (~4) and executes tools by name against a whitelist.

## Current repo state (verify before assuming)
- `backend/`: implemented — models, seed script, forecast/tools, chat agent (`/api/chat`), notifications (`/api/notifications`, cron). Run `npm run seed` then `npm run dev`.
  - `.env` has `OPENAI_BASE_URL=https://api.commandcode.ai/provider/v1` and `/billai` in `MONGODB_URI`; `src/config/env.js` loads it with `override: true` (shell env may export conflicting `OPENAI_*` vars).
- `frontend/`: implemented — Vite React app with App tabs (Dashboard, Notifications, Chat), `src/api.js`, pages/components, `src/index.css`. Build passes (`npm run build`). Run `npm run dev`.

## Key config
- LLM via OpenAI SDK against Command Code gateway: baseURL `https://api.commandcode.ai/provider/v1`, model `deepseek/deepseek-v4.1-flash`, endpoint `/chat/completions` (tool calling works). Note: shell env may export OPENAI_* vars for another provider, so `src/config/env.js` loads `.env` with `override: true` — always import it before app code.
- Cron: `CRON_SCHEDULE=0 23 * * *` **with** `{ timezone: TIMEZONE }` (`Asia/Kolkata`) — otherwise it fires 11pm UTC.
- Frontend calls backend at `http://localhost:5000` via `frontend/.env` (`VITE_API_URL`). Backend allows the frontend origin via `CORS_ORIGIN` in `backend/.env` (comma-separated list supported).

## Run commands
```bash
cd backend && npm run seed && npm run dev     # backend
cd frontend && npm run dev                    # frontend (Vite, port 5173)
```
Backend scripts already exist in `backend/package.json` (`seed`, `dev`, `start`).

## Working style
- Work in phases; verify each phase (run seed/endpoints/frontend build) before claiming done.
- Test at least one real tool call through the LLM provider early — if tool calling fails on the model/gateway, fall back to `tool_choice: "required"` on step 1 or a JSON-output prompt.
- Match file names and endpoint paths exactly as listed in `docs/trd.md`.
- Keep changes minimal and focused; don't refactor unrelated code.
