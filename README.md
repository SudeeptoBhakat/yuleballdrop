# YuleBallDrop 🎁❄️

**Secret Santa, sorted.** An enchanted winter gift-exchange app where you create an exchange, invite your guests, collect wishlists, and draw names — all wrapped in a candlelit, snow-dusted interface.

Built with React + TypeScript + Vite, styled with Tailwind CSS, animated with Framer Motion, and wired to AWS (Cognito for auth, API Gateway + Lambda for the backend).

---

## Features

- **Create an exchange** with a name, budget range, and gift-exchange date.
- **Invite guests** with a shareable invite code and email invites.
- **Wishlists** — guests add gift ideas, links, and notes before the deadline.
- **Restricted pairs** — keep partners, siblings, or anyone else from drawing each other.
- **Secret draw** — random, no-repeat assignment generation with a guaranteed valid derangement.
- **Reveal page** — each guest privately sees who they're gifting and that person's wishlist.
- **Dashboard** — track joined, withdrawn, and wishlist-ready guests at a glance.
- **Auth** — Amazon Cognito email sign-up / sign-in with password recovery, backed by AWS Amplify.
- **Snowfall, candles, and winter typography** because a gift exchange should feel like a ball.

## Tech Stack

| Layer | Tech |
| --- | --- |
| UI | React 18, TypeScript, Tailwind CSS, Framer Motion, Lucide icons |
| Build | Vite 5 |
| Routing | React Router 6 |
| Auth | AWS Amplify + Amazon Cognito |
| API | REST via `fetch` / Axios (API Gateway) |
| Tests | Vitest |

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env

# 3. Start the dev server
npm run dev
```

The app runs at `http://localhost:5173`.

### Environment Variables

All configuration is read from Vite environment variables. **No credentials are hardcoded in the source**, and `.env` files are git-ignored.

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_APP_NAME` | No | Display name. Defaults to `YuleBallDrop`. |
| `VITE_API_BASE_URL` | Yes | API Gateway base URL including stage, no trailing slash. In dev, `/aws-api/*` is proxied here. |
| `VITE_AWS_REGION` | With Cognito | AWS region of the user pool. |
| `VITE_COGNITO_USER_POOL_ID` | Yes | Cognito User Pool ID. |
| `VITE_COGNITO_CLIENT_ID` | Yes | Cognito SPA app client ID. |
| `VITE_COGNITO_CLIENT_SECRET` | Only if the app client has a secret | App client secret. Prefer a public client with no secret. |

> ⚠️ **Security note:** Vite inlines every `VITE_*` variable into the browser bundle. Never put AWS secret access keys, database passwords, or other long-lived secrets in `VITE_*` variables. `VITE_COGNITO_CLIENT_SECRET` is only acceptable for a throwaway/dev app client — production SPAs should use a public Cognito app client with no secret.

During `npm run dev`, requests to `/aws-api/*` are proxied to `VITE_API_BASE_URL`, so the browser never hits the API cross-origin.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server with API proxy. |
| `npm run build` | Type-check and build for production into `dist/`. |
| `npm run preview` | Preview the production build. |
| `npm run typecheck` | Run TypeScript checks only. |
| `npm test` | Run the Vitest suite. |

## Project Structure

```
src/
├── assets/          # SVG vectors and static art
├── components/      # Brand, layout, exchange, and UI primitives
├── context/         # Auth and toast providers
├── hooks/           # Countdown, document title, mount helpers
├── lib/             # Draw algorithm, validation, formatting, Cognito secret hash
├── pages/           # Route-level screens (landing, dashboard, reveal, auth, …)
├── services/        # API client, HTTP layer, Cognito auth service
├── types/           # Shared domain types
├── aws-config.ts    # Amplify / Cognito configuration from env
└── main.tsx         # App entry point
```

## How the Draw Works

Names are drawn with a backtracking derangement algorithm (`src/lib/draw.ts`):

1. Every participant is assigned exactly one recipient.
2. Nobody can draw themselves.
3. Restricted pairs are respected.
4. At least three participants are required.
5. If no valid arrangement exists, the draw fails loudly instead of producing a broken assignment.

## License

No license file is included yet. Add one before distributing or accepting contributions.
