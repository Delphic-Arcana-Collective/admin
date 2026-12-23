# Delphic Admin

Back-office for Delphic Arcana Collection: fund flows, exhibitions, and NFC links.

The panel is a Next.js app in `frontend/`. Production runs as standalone Next on the Delphic gateway (`server.delphic.studio`); Cloudflare Pages / D1 in this repo is legacy.

## Local development

Sign-in and admin API go through the **Delphic gateway** (use **`http://8.138.89.161:24080`**):

- Login UI: `http://8.138.89.161:24080/auth/`
- Admin API: rewritten from `/api/{dashboard,fund-flows,...}` → gateway `/admin/api/...`

Agent chat uses **LangGraph / LangSmith Deployment** via same-origin `/api/langgraph` (see below).

```bash
# terminal 1 — DEEPSEEK_API_KEY already exported; then LangGraph
cd ../delphic && uv run langgraph dev   # graph id `chat`, model deepseek-flash

# terminal 2 — admin UI
cd frontend
pnpm install && pnpm dev   # .env.local → LANGGRAPH_API_URL=http://127.0.0.1:2024
```

Open `/agent`. Threads create / delete / continue on the same LangGraph `thread_id`.

See [`frontend/.env.example`](frontend/.env.example).

## Accent

The accent is `#F6ADC6` (抚子粉, Nadeshiko). The runner-up is `#FFB7C5` (樱花, cherry blossom).

The other candidates are in [`docs/accent-compare.html`](docs/accent-compare.html):

- `#F3B6C0`, the previous accent
- `#EFBBCC`, Cameo Pink (ISCC-NBS)
- `#F091A9`, Mauvelous (Crayola)

## CI

[`.github/workflows/ci-pr.yml`](.github/workflows/ci-pr.yml) typechecks and builds the frontend on pull requests to `main` and on pushes to `main`.
