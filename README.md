# Delphic Admin

Back-office for Delphic Arcana Collection: fund flows, exhibitions, and NFC links.

The panel is a Next.js app in `frontend/`. Production runs as standalone Next on the Delphic gateway (`server.delphic.studio`); Cloudflare Pages / D1 in this repo is legacy.

## Local development

Sign-in and API go through the **Delphic gateway** (browser use **`http://8.138.89.161:24080`**, not Cloudflare `*.delphic.studio` hosts):

- Login UI: `http://8.138.89.161:24080/auth/`
- Admin API: `http://8.138.89.161:24080/admin/api/...`

```bash
cd frontend && pnpm install && pnpm dev
```

Local `next.dev` redirects to the gateway auth URL and rewrites `/api/*` to `http://8.138.89.161:24080/admin/api/*` (same-origin, avoids CORS). See [`frontend/.env.example`](frontend/.env.example). Optional: run [`auth`](../auth) with `npm run.dev` only when changing the login page.

## Accent

The accent is `#F6ADC6` (抚子粉, Nadeshiko). The runner-up is `#FFB7C5` (樱花, cherry blossom).

The other candidates are in [`docs/accent-compare.html`](docs/accent-compare.html):

- `#F3B6C0`, the previous accent
- `#EFBBCC`, Cameo Pink (ISCC-NBS)
- `#F091A9`, Mauvelous (Crayola)

## CI

[`.github/workflows/ci-pr.yml`](.github/workflows/ci-pr.yml) typechecks and builds the frontend on pull requests to `main` and on pushes to `main`.
