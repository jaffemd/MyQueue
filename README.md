# MyQueue

A mobile-first web app for tracking movies and TV shows with a social layer. Track what you're watching, see what new episodes have aired, and share your taste with a small circle of friends.

## Tech Stack

- **Frontend:** React 18 + TypeScript + Vite
- **Routing:** React Router v7
- **Styling:** Tailwind CSS v3
- **Backend / DB:** Supabase (PostgreSQL + Auth)
- **APIs:** TMDB (content metadata), TVMaze (episode schedules)
- **Package manager:** pnpm workspaces

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm (`npm install -g pnpm`)
- A [Supabase](https://supabase.com) project
- A [TMDB](https://www.themoviedb.org/settings/api) API read access token

### Setup

1. **Clone and install**

   ```bash
   git clone <repo-url>
   cd MyQueue
   pnpm install
   ```

2. **Configure environment variables**

   Copy the example file and fill in your credentials:

   ```bash
   cp .env.example .env
   ```

   Open `.env` and set:

   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   VITE_TMDB_BEARER_TOKEN=your_tmdb_read_access_token
   ```

   > **Never commit `.env`** — it's gitignored. Only `.env.example` (with placeholder values) should be committed.

3. **Apply database migrations**

   Run each file in `packages/db/migrations/` against your Supabase project via the SQL editor or the Supabase CLI.

4. **Start the dev server**

   ```bash
   pnpm dev
   ```

   Open [http://localhost:5173](http://localhost:5173).

## Project Structure

```
MyQueue/
├── .env.example          # Environment variable template (commit this)
├── .env                  # Real credentials (gitignored — never commit)
├── apps/
│   └── web/              # Vite + React app
│       └── src/
│           ├── components/
│           ├── hooks/
│           ├── lib/       # supabase.ts, tmdb.ts, tvmaze.ts
│           └── screens/
└── packages/
    ├── db/
    │   └── migrations/    # SQL migrations — apply in order
    └── types/             # Shared TypeScript types
```

## Environment Variables

| Variable | Description |
|---|---|
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon/public key (safe for client use, RLS enforced) |
| `VITE_TMDB_BEARER_TOKEN` | TMDB API Read Access Token — used as `Authorization: Bearer` header |

## Attribution

- Content data provided by [TMDB](https://www.themoviedb.org/) — *This product uses the TMDB API but is not endorsed or certified by TMDB.*
- Episode schedule data provided by [TVMaze](https://www.tvmaze.com) (CC BY-SA).
