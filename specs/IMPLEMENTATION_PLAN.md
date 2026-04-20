# MyQueue — Implementation Plan

**Audience:** AI coding assistant  
**Status:** Not started  
**Design reference:** Open `specs/What Im Watching App.html` in a browser, or fetch from: https://api.anthropic.com/v1/design/h/0ei3iRYYlO4TbFfVYO7aIg?open_file=Watchlist+App.html — all color values, typography, and component patterns are documented there.

---

## How to Use This Plan

- Work through phases in order. Each phase ends at a stable, testable checkpoint.
- Mark steps `[x]` as you complete them.
- Update the **Progress** section at the top of each phase when work begins/ends.
- Never skip ahead — later phases depend on earlier ones compiling and running.
- When in doubt about visual styling, open the HTML design file in a browser.

---

## Project Context

**MyQueue** is a mobile-first PWA for tracking movies and TV shows with an intimate social layer. Core differentiator: "On Today" — a daily view of new episodes airing from shows on your watchlist.

### V1 Scope
**In:** Content search (TMDB), watchlist tracking, per-episode progress, On Today schedule (TVMaze), 3-option rating system, mutual friend system, friends feed (view-only), friend profile pages, profile screen with friend code.  
**Out (defer to V2):** Push notifications, recommendation engine, comments/reactions/likes, public profiles, collaborative lists, native mobile app.

### Navigation (locked — do not change)
Five-tab bottom nav: **Home · Watchlist · + · Feed · Profile**

| Tab | Content |
|---|---|
| Home | Shortcut cards (Watchlist count, Feed updates) + "On Today" airing schedule |
| Watchlist | Sub-tabs: "To Watch" / "Watched" |
| + | Bottom sheet modal: search → configure → add to watchlist |
| Feed | Chronological friend activity feed |
| Profile | Stats, friend code, friends list |

Additional navigated screens (not tabs): Detail page, Friend Profile page.

---

## Tech Stack (locked)

| Layer | Choice |
|---|---|
| Frontend | React 18 + TypeScript + Vite |
| Routing | React Router v7 |
| Styling | Tailwind CSS v3 (with custom config for design tokens) |
| Backend / DB | Supabase (PostgreSQL + Auth + Realtime) |
| Auth | Supabase Auth (Email, Google, Apple) |
| Package manager | pnpm with workspaces |

---

## Repository Structure

```
MyQueue/
├── .env                          # Real credentials (gitignored)
├── .env.example                  # Template
├── CLAUDE.md                     # Project context for AI
├── package.json                  # Root workspace config
├── pnpm-workspace.yaml
├── specs/
│   ├── IMPLEMENTATION_PLAN.md    # This file
│   └── What Im Watching App.html # Visual design reference (open in browser)
├── apps/
│   └── web/
│       ├── index.html
│       ├── vite.config.ts
│       ├── tailwind.config.ts
│       └── src/
│           ├── main.tsx
│           ├── App.tsx           # Router + auth gate
│           ├── components/       # Shared UI components
│           ├── screens/          # One folder per tab/screen
│           │   ├── home/
│           │   ├── watchlist/
│           │   ├── add/
│           │   ├── feed/
│           │   ├── profile/
│           │   ├── detail/
│           │   ├── friend-profile/
│           │   └── auth/
│           ├── hooks/
│           │   ├── useAuth.ts
│           │   ├── useWatchlist.ts
│           │   ├── useFriends.ts
│           │   └── useFeed.ts
│           ├── lib/
│           │   ├── supabase.ts
│           │   ├── tmdb.ts
│           │   └── tvmaze.ts
│           └── types/
│               └── index.ts
└── packages/
    ├── db/
    │   └── migrations/
    │       └── 001_initial_schema.sql
    └── types/
        └── index.ts
```

---

## Environment Variables

File: `.env` (already populated at project root)

```
VITE_SUPABASE_URL=https://vcjhbdnbynpuzwjcsdji.supabase.co
VITE_SUPABASE_ANON_KEY=<see .env>
VITE_TMDB_BEARER_TOKEN=<see .env>
```

**Important:** TMDB uses Bearer token auth (`Authorization: Bearer ${token}`), not `?api_key=` query param. Use `VITE_TMDB_BEARER_TOKEN` everywhere.

---

## Design System

Apply these tokens via Tailwind config and/or CSS custom properties. Do not hardcode hex values in components — reference tokens.

### Colors

```ts
export const C = {
  bg:       '#0d0d14',
  surface:  '#16161f',
  surface2: '#1e1e2a',
  surface3: '#262635',
  text:     '#f0f0f5',
  muted:    'rgba(240,240,245,0.5)',
  dim:      'rgba(240,240,245,0.28)',
  border:   'rgba(255,255,255,0.07)',
  border2:  'rgba(255,255,255,0.12)',
};

export const accent = {
  main: 'oklch(72% 0.18 65)',   // amber default
  soft: 'oklch(72% 0.18 65 / 0.18)',
  glow: 'oklch(72% 0.18 65 / 0.4)',
};
// Alternate accents: indigo oklch(65% 0.18 265), teal oklch(68% 0.18 195)
// User's chosen accent is stored in profiles.accent_color ('amber' | 'indigo' | 'teal')
```

### Typography

- Font: `-apple-system, BlinkMacSystemFont, sans-serif` (system-ui)
- Screen titles: `28px`, weight `800`, `letterSpacing: -0.5px`
- Section headers: `17px`, weight `800`, `letterSpacing: -0.3px`
- Card titles: `14–15px`, weight `700`
- Body / muted: `12–13px`
- Uppercase labels: `11–12px`, weight `700`, `letterSpacing: 0.7–0.8px`

### Component Patterns

- **Cards:** `borderRadius: 12–16px`, `background: C.surface`, `border: 1px solid C.border`
- **Primary button:** full-width, `borderRadius: 12–13px`, `background: accent.main`, `color: #000`, `boxShadow: 0 0 20px accent.glow`
- **Tab bar:** `height: 84px`, `background: rgba(13,13,20,0.94)`, `backdropFilter: blur(24px)`, fixed bottom
- **+ button in tab bar:** raised circle `46x46px`, `marginTop: -20px`, amber gradient, glow shadow
- **Bottom sheet:** `borderRadius: 20px 20px 0 0`, drag handle bar at top center
- **Sub-tabs (To Watch / Watched):** pill container `borderRadius: 10px`, active tab `background: C.surface3`
- **Poster placeholder:** gradient bg + diagonal stripe texture + color circle icon + label text
- **Avatar:** circular gradient with user initials, optional accent ring
- **RatingBadge:** dark pill, `backdropFilter: blur(6px)`, emoji (👍👍 loved / 👍 liked / 👎 disliked)
- **Network badge:** accent-colored chip, `borderRadius: 4px`, `fontSize: 10px`
- **Genre chips:** `background: accent.soft`, `borderRadius: 6px`, `padding: 3px 9px`

### Layout

- Target width: 390px (phone viewport), dark mode only
- Content area: full viewport height minus tab bar (84px)
- Safe area insets: account for notch/home indicator with `env(safe-area-inset-*)`

---

## Database Schema

Full schema lives in `packages/db/migrations/001_initial_schema.sql`. Apply it via Supabase dashboard or the `mcp__supabase__apply_migration` tool.

### Tables Summary

**profiles** — `id` (FK → auth.users), `username` (unique), `display_name`, `avatar_url`, `friend_code` (6-char unique, auto-generated by `generate_friend_code()`), `accent_color` (default `'amber'`), `created_at`

**friendships** — `id`, `requester_id`, `recipient_id`, `status` (`pending` | `accepted`), `created_at`; unique on `(requester_id, recipient_id)`

**watchlist_items** — `id`, `user_id`, `content_id` (TMDB ID), `content_type` (`movie` | `tv`), `status` (`want_to_watch` | `watching` | `watched`), `network` (streaming service string), `episodes_seen` (int, TV only), `total_episodes` (int, TV only), `air_day` (text, TV only), `sort_order`, `added_at`, `updated_at`; unique on `(user_id, content_id, content_type)`

**episode_progress** — `id`, `user_id`, `show_id` (TMDB), `episode_id` (TVMaze), `season_number`, `episode_number`, `watched_at`; unique on `(user_id, episode_id)`

**ratings** — `id`, `user_id`, `content_id`, `content_type`, `rating` (`loved` | `liked` | `disliked`), `created_at`, `updated_at`; unique on `(user_id, content_id, content_type)`

**feed_events** — `id`, `user_id`, `event_type` (`added_to_watchlist` | `started_watching` | `marked_watched` | `finished_show`), `content_id`, `content_type`, `metadata` (jsonb), `created_at`

### RLS Summary

- `profiles`: public read, own write
- `watchlist_items`: own write, mutual friends read
- `episode_progress`: own only
- `ratings`: own write, mutual friends read
- `friendships`: involved parties read/write (requester inserts, recipient updates)
- `feed_events`: own write, mutual friends read

### Auth Trigger

On `auth.users` insert → `handle_new_user()` auto-creates a `profiles` row. `friend_code` is generated by the DB function, not the app.

---

## External APIs

### TMDB

```ts
// apps/web/src/lib/tmdb.ts
const BASE = 'https://api.themoviedb.org/3'
const TOKEN = import.meta.env.VITE_TMDB_BEARER_TOKEN

const headers = {
  Authorization: `Bearer ${TOKEN}`,
  'Content-Type': 'application/json',
}

export const tmdb = {
  search: (query: string) =>
    fetch(`${BASE}/search/multi?query=${encodeURIComponent(query)}&include_adult=false`, { headers }).then(r => r.json()),
  movie: (id: number) =>
    fetch(`${BASE}/movie/${id}?append_to_response=credits,watch/providers`, { headers }).then(r => r.json()),
  tv: (id: number) =>
    fetch(`${BASE}/tv/${id}?append_to_response=credits,watch/providers,external_ids`, { headers }).then(r => r.json()),
  config: () =>
    fetch(`${BASE}/configuration`, { headers }).then(r => r.json()),
}
// Poster URL: `${config.images.secure_base_url}w342${poster_path}`
```

**Attribution required:** Display "This product uses the TMDB API" + TMDB logo. Place in app footer or About screen.

### TVMaze

```ts
// apps/web/src/lib/tvmaze.ts
const BASE = 'https://api.tvmaze.com'
// No auth required

export const tvmaze = {
  schedule: (date: string) =>   // date format: YYYY-MM-DD
    fetch(`${BASE}/schedule?date=${date}&country=US`).then(r => r.json()),
  episodes: (showId: string | number) =>
    fetch(`${BASE}/shows/${showId}/episodes`).then(r => r.json()),
  lookupByImdb: (imdbId: string) =>
    fetch(`${BASE}/lookup/shows?imdb=${imdbId}`).then(r => r.json()),
}
```

**Cross-reference strategy:** TMDB TV endpoint returns `external_ids.imdb_id`. Pass that to `tvmaze.lookupByImdb()` to get the TVMaze show ID. Store the TVMaze show ID alongside watchlist items (add a `tvmaze_id` column to `watchlist_items`) to avoid repeated lookups.

**Attribution required:** Credit TVMaze with a link to tvmaze.com (CC BY-SA).

**Rate limit:** 20 req / 10 sec. Cache schedule response for the session.

---

## Supabase Client

```ts
// apps/web/src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)
```

---

## Shared Types

Define in `packages/types/index.ts` and import in the web app. Key types:

```ts
export type ContentType = 'movie' | 'tv'
export type WatchStatus = 'want_to_watch' | 'watching' | 'watched'
export type Rating = 'loved' | 'liked' | 'disliked'
export type FriendshipStatus = 'pending' | 'accepted'
export type AccentColor = 'amber' | 'indigo' | 'teal'
export type FeedEventType = 'added_to_watchlist' | 'started_watching' | 'marked_watched' | 'finished_show'

export interface Profile {
  id: string
  username: string
  display_name: string | null
  avatar_url: string | null
  friend_code: string
  accent_color: AccentColor
  created_at: string
}

export interface WatchlistItem {
  id: string
  user_id: string
  content_id: string
  content_type: ContentType
  status: WatchStatus
  network: string | null
  episodes_seen: number
  total_episodes: number | null
  air_day: string | null
  tvmaze_id: string | null
  sort_order: number | null
  added_at: string
  updated_at: string
}

export interface EpisodeProgress {
  id: string
  user_id: string
  show_id: string
  episode_id: string
  season_number: number
  episode_number: number
  watched_at: string
}

export interface RatingRow {
  id: string
  user_id: string
  content_id: string
  content_type: ContentType
  rating: Rating
  created_at: string
  updated_at: string
}

export interface FeedEvent {
  id: string
  user_id: string
  event_type: FeedEventType
  content_id: string
  content_type: ContentType
  metadata: Record<string, unknown>
  created_at: string
}

export interface Friendship {
  id: string
  requester_id: string
  recipient_id: string
  status: FriendshipStatus
  created_at: string
}
```

---

## Screen Specifications

### Home Screen

**Header:** Greeting ("Good evening,") + display_name + avatar (top right)  
**Shortcut cards (side-by-side):** "Watchlist" card showing To Watch count; "Feed" card showing new updates count since last visit. Tapping navigates to respective tab.  
**"On Today" section:** Header "On Today" + date. Episode cards: poster thumbnail, show name, episode number + title, network badge, air time. Tapping opens Detail page. Empty state if no episodes today.  

**Data sources:**
- Watchlist count: `watchlist_items` where `status != 'watched'`
- On Today: TVMaze `/schedule?date=today` cross-referenced against user's watchlist by `tvmaze_id`

### Watchlist Screen

**Header:** "Watchlist"  
**Sub-tabs:** "To Watch · N" / "Watched · N" (pill selector)

**To Watch tab:** List rows — poster (44px), title, `type · network` (network in accent color), progress bar (36px wide, 3px tall) for TV showing episodes_seen/total_episodes, progress text e.g. "S1 · 4 of 22 ep". Tapping opens Detail page.

**Watched tab:** List rows — poster, title, `type · year`, RatingBadge (👍👍 / 👍 / 👎 or none). Tapping opens Detail page.

### Add Modal (bottom sheet)

Triggered by + tab. Two steps:

**Step 1 — Search:** Text input autofocused, debounced TMDB `/search/multi` query. Results list: poster, title, year, type badge (Movie / TV). Tap result → Step 2.

**Step 2 — Configure:**
- Show title at top (poster + name)
- Network picker: horizontal chip row — Netflix, HBO/Max, Hulu, Apple TV+, Disney+, Prime Video, Peacock, Paramount+, AMC+, Showtime, Starz, Live TV/Cable, Other. Single select.
- **TV only:** "Episodes seen" number input + "Total episodes" number input; Air day picker chips (Mon Tue Wed Thu Fri Sat Sun). Single select.
- **Movie only:** Display runtime from TMDB.
- "Add [Title]" primary button → inserts to `watchlist_items`, logs `added_to_watchlist` feed event, closes sheet.

### Feed Screen

**Header:** "Feed" + subtitle "What your circle is watching"  
**List:** Chronological, newest first. Each row: avatar, "[Name] [action] [content title]" text, optional RatingBadge if action = marked_watched, relative timestamp.  
Actions map to event_type: "added to their list" / "started watching" / "watched" / "finished".  
Tapping any row → Detail page for that content.  
Empty state if no friends or no activity.

### Profile Screen

**Layout:** Centered avatar (gradient + initials), display_name, @username below.  
**Friend code card:** Large display: e.g. `W4TCH9`, `fontSize: 22px`, weight `800`, accent color, `letterSpacing: 3px`. Tappable to copy.  
**Stats row:** Shows count · Movies count · Friends count.  
**"My Friends" section:** List of accepted friends (avatar + name). "+ Add Friend" button opens inline panel.  
**Add Friend panel:** 6-char monospace input + "Add" button → inserts `friendships` row with status `pending`.

### Detail Page

Navigated to via `content_type` + `content_id` params.

**Layout:**
- Full-width hero poster (230px tall, gradient overlay fading to bg)
- Back button: circular blurred dark bg, top-left
- Title, year · seasons or runtime, ★ TMDB rating
- Genre chips (accent soft background)
- Synopsis (13px, lineHeight 1.65), truncated with "more" toggle
- "Where to Watch" service chips (from TMDB watch/providers, US region)
- Cast horizontal scroll: circular avatar + first name
- Action buttons side-by-side: "Add to Watchlist" / "Mark Watched"
- "My Rating" section: 3 buttons — Loved it (👍👍) / Liked it (👍) / Didn't like (👎). Shows current rating if set.
- **TV only:** "Friends' Ratings" list: avatar + name + RatingBadge

**On "Mark Watched":** Update `watchlist_items.status = 'watched'`, log `marked_watched` feed event, then show rating bottom sheet (skippable). If all episodes watched for a TV show: log `finished_show` instead.

### Friend Profile Page

Navigated to via `profile_id` param.

**Layout:**
- Back button, centered avatar + name, @username
- Stats row: Shows count · Movies count
- "Currently Watching" section: show cards with progress "S1 E9 of 10"
- "Recently Watched" section: horizontal poster scroll, each with RatingBadge overlay

**Data sources:** Query `watchlist_items` and `ratings` for the friend's `user_id` (accessible via friend RLS policy).

---

## Implementation Phases

---

### Phase 1: Monorepo Scaffold

**Goal:** `pnpm dev` runs and shows a blank React app with no errors.  
**Status:** [x] Complete

#### Steps
- [x] 1.1 Create root `package.json` with `"private": true` and workspaces config
- [x] 1.2 Create `pnpm-workspace.yaml` pointing to `apps/*` and `packages/*`
- [x] 1.3 Scaffold `apps/web`: `pnpm create vite` → React + TypeScript template
- [x] 1.4 Install Tailwind CSS v3 in `apps/web`: `tailwindcss`, `postcss`, `autoprefixer`
- [x] 1.5 Configure `tailwind.config.ts` with design tokens (colors, font sizes, border radii from design system above)
- [x] 1.6 Install React Router v7: `react-router-dom`
- [x] 1.7 Install Supabase client: `@supabase/supabase-js`
- [x] 1.8 Create `packages/types/index.ts` with all shared types (see Shared Types section)
- [x] 1.9 Create `packages/db/` directory structure
- [x] 1.10 Verify: `pnpm dev` runs at localhost, no TS errors, Tailwind classes work

**Tailwind config must include:**
```ts
theme: {
  extend: {
    colors: {
      bg: '#0d0d14',
      surface: '#16161f',
      surface2: '#1e1e2a',
      surface3: '#262635',
    },
    fontFamily: {
      sans: ['-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
    },
  }
}
```

---

### Phase 2: Database

**Goal:** All tables exist in Supabase with RLS enabled. Auth trigger works.  
**Status:** [x] Complete

#### Steps
- [x] 2.1 Apply `packages/db/migrations/001_initial_schema.sql` via Supabase dashboard SQL editor or `mcp__supabase__apply_migration`
- [x] 2.2 Verify tables exist: `profiles`, `friendships`, `watchlist_items`, `episode_progress`, `ratings`, `feed_events`
- [x] 2.3 Verify `generate_friend_code()` function exists
- [x] 2.4 Verify `on_auth_user_created` trigger exists on `auth.users`
- [x] 2.5 Verify RLS is enabled on all tables (check via Supabase dashboard → Table Editor → each table → RLS tab)
- [ ] 2.6 Test: create a test user via Supabase Auth dashboard → verify a `profiles` row is auto-created with a `friend_code`
- [x] 2.7 Add `tvmaze_id text` column to `watchlist_items` (needed for On Today cross-reference — missing from initial schema, add as separate migration `002_add_tvmaze_id.sql`)

**Note on step 2.7:** The `tvmaze_id` column stores the TVMaze show ID retrieved via `tvmaze.lookupByImdb(tmdb_external_ids.imdb_id)`. It's cached on the watchlist item to avoid repeated API calls.

---

### Phase 3: Auth Screens

**Goal:** User can sign up, sign in, and sign out. Session persists across refreshes.  
**Status:** [x] Complete

#### Steps
- [x] 3.1 Create `apps/web/src/lib/supabase.ts` (see Supabase Client section above)
- [x] 3.2 Create `apps/web/src/hooks/useAuth.ts` — wraps `supabase.auth.onAuthStateChange()`, exposes `{ user, session, loading, signOut }`
- [x] 3.3 Create `screens/auth/AuthScreen.tsx` — sign in / sign up toggle
  - "Sign in with Google" button → `supabase.auth.signInWithOAuth({ provider: 'google' })`
  - Divider ("or")
  - Email + password fields
  - "Sign In" and "Sign Up" buttons
  - On sign up: pass `username` in `raw_user_meta_data` (so the trigger uses it)
  - Show error messages from Supabase
- [x] 3.4 Wrap `App.tsx` router in auth gate: unauthenticated → `<AuthScreen>`, authenticated → main app
- [ ] 3.5 Sign out button accessible from Profile screen (add in Phase 9 when Profile is built)
- [x] 3.6 Verify: sign up creates auth user + triggers profile creation with `friend_code`

**Auth providers for V1:** Google OAuth (enabled in Supabase dashboard) + email/password. Apple deferred to V2 (requires Apple Developer account and App Store distribution). Supabase redirect URL for Google: `https://vcjhbdnbynpuzwjcsdji.supabase.co/auth/v1/callback`.

---

### Phase 4: App Shell

**Goal:** Five-tab bottom nav renders. All tabs show placeholder screens. Routing works.  
**Status:** [x] Complete

#### Steps
- [x] 4.1 Create `components/TabBar.tsx` — fixed bottom nav, 84px height, blur background
  - Five tabs: Home (house icon), Watchlist (list icon), + (circle button, raised 20px, amber gradient), Feed (broadcast icon), Profile (person icon)
  - Active tab: accent color icon + label; inactive: dim color
  - + button is a special raised circle, not a standard tab icon
- [x] 4.2 Create placeholder screen components for all 5 tabs + Detail + FriendProfile
- [x] 4.3 Set up React Router v7 routes in `App.tsx`:
  ```
  /           → HomeScreen
  /watchlist  → WatchlistScreen
  /feed       → FeedScreen
  /profile    → ProfileScreen
  /detail/:type/:id  → DetailScreen
  /friend/:id → FriendProfileScreen
  ```
  The + modal is not a route — it overlays the current screen as a bottom sheet.
- [x] 4.4 Tab bar persists across all tab routes (use a layout route)
- [x] 4.5 + button opens/closes the Add modal state (manage via React state or context in layout)
- [ ] 4.6 Verify: tapping tabs navigates, active tab highlights, + opens an empty bottom sheet

**Tab bar implementation note:** The + button's `marginTop: -20px` raises it above the tab bar visually. It should not change the active tab — tapping it toggles the Add modal sheet over whatever screen is currently active.

---

### Phase 5: Home Screen (Static)

**Goal:** Home screen renders with correct layout using mock data.  
**Status:** [x] Complete

#### Steps
- [x] 5.1 Create `screens/home/HomeScreen.tsx`
- [x] 5.2 Header: "Good [morning/evening]," greeting (based on hour) + `display_name` + avatar circle (initials)
- [x] 5.3 Shortcut cards: two side-by-side cards — "Watchlist" with a count pill, "Feed" with a count pill. Use `C.surface` background, rounded, border. Tapping navigates to respective tab.
- [x] 5.4 "On Today" section header with today's date
- [x] 5.5 Episode card component `components/EpisodeCard.tsx`: poster thumbnail (44px wide), show name (bold), episode number + title (muted), network badge (accent chip), air time. Full width, surface background.
- [x] 5.6 Use mock data for 2–3 episode cards to validate layout
- [x] 5.7 Empty state: "No new episodes today" with muted text
- [x] 5.8 Verify: layout matches design, no overflow, correct typography scale

---

### Phase 6: Watchlist Screen (Static)

**Goal:** Watchlist renders with sub-tabs and correct list row layout using mock data.  
**Status:** [x] Complete

#### Steps
- [x] 6.1 Create `screens/watchlist/WatchlistScreen.tsx`
- [x] 6.2 Sub-tab pill selector component (reusable): "To Watch · N" / "Watched · N"
- [x] 6.3 **To Watch list row** `components/WatchlistRow.tsx`:
  - Poster thumbnail (44px), title (bold 15px), `type · network` line (network in accent color, 12px), optional progress bar (36px wide, 3px, accent color) + progress text "S1 · 4 of 22 ep"
  - No poster image yet — use placeholder (gradient + icon)
- [x] 6.4 **Watched list row**: poster, title, `type · year` line, RatingBadge on right
- [x] 6.5 `components/RatingBadge.tsx`: dark pill, blurred bg, emoji (👍👍 / 👍 / 👎)
- [x] 6.6 Populate with 3–4 mock items per tab
- [x] 6.7 Verify: sub-tab switching works, layout correct, progress bar visible on TV items

---

### Phase 7: Add Modal — TMDB Search

**Goal:** Tapping + opens sheet, user can search TMDB, select a result, configure, and add to watchlist (stored locally for now, no Supabase yet).  
**Status:** [x] Complete

#### Steps
- [x] 7.1 Create `screens/add/AddModal.tsx` — bottom sheet, `borderRadius: 20px 20px 0 0`, drag handle
- [x] 7.2 Animate sheet in from bottom. Close on backdrop tap or drag down.
- [x] 7.3 Create `apps/web/src/lib/tmdb.ts` (see TMDB section above — use Bearer token)
- [x] 7.4 Step 1: Search input (autofocused), debounced (300ms) call to `tmdb.search(query)`. Results list: poster (40px), title, year, type badge (Movie / TV). Show spinner during fetch.
- [x] 7.5 `components/PosterImage.tsx`: displays TMDB poster via URL from config, falls back to poster placeholder (gradient bg, diagonal stripes, icon, label)
- [x] 7.6 Step 2 — Configure:
  - Poster + title at top
  - Network chip picker (13 options, horizontal scroll, single select): Netflix, HBO/Max, Hulu, Apple TV+, Disney+, Prime Video, Peacock, Paramount+, AMC+, Showtime, Starz, Live TV/Cable, Other
  - TV: "Episodes seen" + "Total episodes" number inputs; Air day chips (Mon–Sun, single select)
  - Movie: display runtime from TMDB data
  - "Add [Title]" primary button
- [x] 7.7 On "Add": console.log the item data (Supabase insert in Phase 9)
- [x] 7.8 Verify: search works, results render with posters, configure step shows correct fields for movie vs TV

---

### Phase 8: Detail Page

**Goal:** Detail page renders full metadata for movies and TV shows using TMDB data.  
**Status:** [x] Complete

#### Steps
- [x] 8.1 Create `screens/detail/DetailScreen.tsx`, receives `type` and `id` params from route
- [x] 8.2 Fetch: `tmdb.movie(id)` or `tmdb.tv(id)` on mount, show skeleton/spinner while loading
- [x] 8.3 Hero poster: full width, 230px tall, `object-fit: cover`, gradient overlay (`linear-gradient(to bottom, transparent 40%, C.bg)`)
- [x] 8.4 Back button: circular `40px`, `background: rgba(13,13,20,0.7)`, `backdropFilter: blur(12px)`, top-left over poster
- [x] 8.5 Title, year · seasons (TV) or runtime (movie), ★ `vote_average` from TMDB (1 decimal)
- [x] 8.6 Genre chips row (horizontal scroll)
- [x] 8.7 Synopsis with "Show more" toggle at ~4 lines
- [x] 8.8 "Where to Watch" chips — from `watch/providers.results.US.flatrate` (or `free`, `ads`). Show provider logo + name chips.
- [x] 8.9 Cast horizontal scroll — top 8 from `credits.cast`: circular avatar (initials fallback) + first name
- [x] 8.10 Action buttons: "Add to Watchlist" / "Mark Watched" (side by side). Both are placeholders for now (wire up in Phase 9).
- [x] 8.11 "My Rating" row: 3 buttons (Loved it / Liked it / Didn't like). Inactive state only for now.
- [ ] 8.12 "Friends' Ratings" — empty for now
- [x] 8.13 Verify: movie and TV pages both render correctly, poster loads, back navigation works

---

### Phase 9: Watchlist Data Layer

**Goal:** All watchlist actions persist to Supabase. Watchlist screen and Home screen show real data.  
**Status:** [x] Complete

#### Steps
- [x] 9.1 Create `hooks/useWatchlist.ts`
- [x] 9.2 Wire Add modal "Add [Title]" button to `addItem()`
- [x] 9.3 Wire Detail page "Add to Watchlist" → `addItem()`. "Mark Watched" → `markWatched()` → show rating sheet.
- [x] 9.4 Rating bottom sheet `components/RatingSheet.tsx`
- [x] 9.5 Connect Watchlist screen to real data via `useWatchlist`. Replace mock data.
- [x] 9.6 Connect Home screen shortcut card counts to real data.
- [x] 9.7 Detail page: show current user's rating, allow re-rate.
- [x] 9.8 Sign out button on Profile screen → `supabase.auth.signOut()`
- [ ] 9.9 Verify: add item → appears in Watchlist; mark watched → moves to Watched tab; rating saved

**Feed event logging:** Every mutating action must also insert a `feed_events` row. Do this in the same `useWatchlist` function call. Events visible to friends via RLS.

---

### Phase 10: TVMaze "On Today"

**Goal:** Home screen "On Today" shows real episodes from user's watchlist airing today.  
**Status:** [x] Complete

#### Steps
- [x] 10.1 Add `tvmaze_id` column to `watchlist_items` via migration `002_add_tvmaze_id.sql` (done in Phase 2)
- [x] 10.2 In `addItem()`: after adding a TV show, fetch `tmdb.tv(id)` to get `external_ids.imdb_id`, then call `tvmaze.lookupByImdb(imdb_id)` to get TVMaze show ID. Store as `tvmaze_id` on the watchlist item.
- [x] 10.3 Create `hooks/useOnToday.ts` with session-cached TVMaze schedule + cross-reference
- [x] 10.4 Wire `useOnToday` into Home screen "On Today" section. Replace mock data.
- [x] 10.5 Episode card taps → navigate to Detail page for that show
- [ ] 10.6 Verify: add a currently-airing TV show to watchlist → it appears in On Today if it has an episode today

**Schedule caching:** Store the TVMaze schedule response in component state or a module-level cache keyed by date. Don't re-fetch on every render.

---

### Phase 11: Episode Tracking

**Goal:** User can mark individual episodes watched from Detail page. Show progress updates automatically.  
**Status:** [x] Complete

#### Steps
- [x] 11.1 On TV show Detail page: fetch episode list via `tvmaze.episodes(tvmaze_id)` (grouped by season)
- [x] 11.2 Render collapsible season sections with episode rows: episode number, title, air date, watched toggle
- [x] 11.3 Create `hooks/useEpisodeProgress.ts`
- [x] 11.4 Watched toggle: ticking marks episode watched, unticking unmarks
- [x] 11.5 Auto-update `watchlist_items.episodes_seen` when episode progress changes
- [x] 11.6 Auto-update `watchlist_items.status`: first episode → `watching`; all episodes → `watched` + rating sheet
- [x] 11.7 Progress bar driven by episode_progress data
- [ ] 11.8 On Today card mark watched — deferred (On Today replaced by On Deck)
- [ ] 11.9 Verify: mark episodes → progress updates → status auto-transitions

---

### Phase 12: Rating System (Polish)

**Goal:** Ratings flow is complete — prompt on watched, visible on Detail and Watchlist, editable.  
**Status:** [ ] Not started

#### Steps
- [ ] 12.1 Rating sheet already built in Phase 9. Verify it appears after all "watched" triggers (mark watched button, finishing all episodes).
- [ ] 12.2 Show current rating on Detail page "My Rating" buttons (highlight active option)
- [ ] 12.3 Allow changing rating: tapping a different option updates `ratings` row (`updated_at`)
- [ ] 12.4 Allow removing rating: long-press or a "Remove rating" option
- [ ] 12.5 RatingBadge on Watched tab list rows should show user's rating
- [ ] 12.6 Log feed event when rating is first set (include `metadata.rating`)
- [ ] 12.7 Verify: rate → badge appears → change rating → badge updates → remove → badge gone

---

### Phase 13: Feed Screen

**Goal:** Feed shows real chronological activity from mutual friends.  
**Status:** [ ] Not started

#### Steps
- [ ] 13.1 Create `hooks/useFeed.ts`:
  - Query `feed_events` — Supabase RLS automatically returns only mutual friends' events
  - Order by `created_at desc`
  - Join with `profiles` for avatar/name (or fetch separately)
- [ ] 13.2 Build `screens/feed/FeedScreen.tsx` with activity list
- [ ] 13.3 Each row: `components/FeedRow.tsx` — avatar circle (initials + gradient), "[Name] [action text] [content title]", optional RatingBadge, relative timestamp ("2h ago", "yesterday")
- [ ] 13.4 Action text mapping:
  - `added_to_watchlist` → "added [title] to their list"
  - `started_watching` → "started watching [title]"
  - `marked_watched` → "watched [title]"
  - `finished_show` → "finished [title]"
- [ ] 13.5 Tapping any row → Detail page for that content
- [ ] 13.6 Empty state: "Add some friends to see their activity" with friend code CTA
- [ ] 13.7 Update Home screen "Feed" shortcut card count to show unread events (events since last Feed visit — use localStorage timestamp)
- [ ] 13.8 Verify: two test accounts as mutual friends → actions appear in each other's Feed

---

### Phase 14: Friends System

**Goal:** Users can send and accept friend requests via friend code. Mutual friendship model.  
**Status:** [ ] Not started

#### Steps
- [ ] 14.1 Create `hooks/useFriends.ts`:
  - `fetchFriends(userId)` — query accepted friendships, join profiles
  - `fetchPendingRequests(userId)` — query pending friendships where `recipient_id = userId`
  - `sendRequest(friendCode)` — look up profile by `friend_code`, insert friendship with `status: 'pending'`
  - `acceptRequest(friendshipId)` — update `status` to `accepted`
  - `removeFriend(friendshipId)` — delete row
- [ ] 14.2 Profile screen: render friends list with avatars + names. Tapping a friend → Friend Profile page.
- [ ] 14.3 "+ Add Friend" button → inline panel: 6-char monospace input (uppercase, alphanumeric), "Add" button
- [ ] 14.4 Show error if friend code not found or already friends
- [ ] 14.5 Pending requests section: incoming requests show with "Accept" / "Decline" buttons
- [ ] 14.6 Friends count in stats row (accepted only)
- [ ] 14.7 Verify: user A sends request to user B via B's code → B sees pending → B accepts → both see each other in friends list → each can see the other's feed events

---

### Phase 15: Friend Profile Pages

**Goal:** Tapping a friend in friends list navigates to their profile page.  
**Status:** [ ] Not started

#### Steps
- [ ] 15.1 Create `screens/friend-profile/FriendProfileScreen.tsx`, receives `id` param
- [ ] 15.2 Fetch friend's profile + their watchlist items (RLS permits mutual friend access)
- [ ] 15.3 Back button, centered avatar + name, @username
- [ ] 15.4 Stats row: Shows watched count · Movies watched count
- [ ] 15.5 "Currently Watching" section: TV show cards with progress "S1 E9 of 10" (use `episodes_seen` / `total_episodes`)
- [ ] 15.6 "Recently Watched" section: horizontal poster scroll, each poster with RatingBadge overlay (their rating)
- [ ] 15.7 Poster images via TMDB (need `content_id` + TMDB config for poster URLs)
- [ ] 15.8 Tapping any item → Detail page (user can see friends' ratings on Detail page's "Friends' Ratings" section)
- [ ] 15.9 Verify: friend's watched content and progress visible; ratings shown correctly

---

### Phase 16: Profile Screen (Complete)

**Goal:** Profile screen shows real stats, friend code, friends list, and accent color picker.  
**Status:** [ ] Not started

#### Steps
- [ ] 16.1 Complete `screens/profile/ProfileScreen.tsx` with real data from Supabase
- [ ] 16.2 Avatar: gradient circle using accent color, user initials
- [ ] 16.3 Friend code: large display, accent color, letter-spacing, tap to copy to clipboard (show "Copied!" toast)
- [ ] 16.4 Stats: query counts — TV shows watched, movies watched, friends
- [ ] 16.5 Friends list: from `useFriends`, tap → Friend Profile
- [ ] 16.6 Pending incoming requests badge/section
- [ ] 16.7 Accent color picker: 3 swatches (amber / indigo / teal). Selecting updates `profiles.accent_color` and applies globally.
- [ ] 16.8 Sign out button (bottom of screen, destructive style)
- [ ] 16.9 TMDB + TVMaze attribution text/links (footer of this screen or About section)
- [ ] 16.10 Verify: all counts correct, friend code copies, accent color change persists

---

### Phase 17: PWA Configuration

**Goal:** App is installable on mobile home screen and works offline for cached content.  
**Status:** [ ] Not started

#### Steps
- [ ] 17.1 Add `vite-plugin-pwa` to `apps/web`
- [ ] 17.2 Create `apps/web/public/manifest.json`: name "MyQueue", short_name "MyQueue", theme_color `#0d0d14`, background_color `#0d0d14`, display `standalone`, icons (192px and 512px)
- [ ] 17.3 Configure service worker via `vite-plugin-pwa` — cache static assets, precache shell
- [ ] 17.4 Add app icons (generate from a simple icon if no design asset available)
- [ ] 17.5 Add iOS meta tags in `index.html`: `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`
- [ ] 17.6 Verify: Lighthouse PWA audit passes, app installable on iOS Safari and Chrome Android

---

## Progress Log

Record completed phases here as work proceeds.

| Phase | Status | Notes |
|---|---|---|
| 1 — Scaffold | Complete | pnpm workspace, Vite/React/TS, Tailwind v3, React Router v7, Supabase client, shared types |
| 2 — Database | Complete (pending manual trigger test 2.6) | All tables + RLS + functions applied; tvmaze_id added |
| 3 — Auth | Complete (sign out + trigger test pending Phase 9) | Google OAuth + email/password; auth gate in App.tsx |
| 4 — App Shell | Complete (pending visual verify) | TabBar, all routes, Add modal placeholder |
| 5 — Home (static) | Complete (pending visual verify) | Greeting, avatar, shortcut cards, On Today with mock episodes |
| 6 — Watchlist (static) | Complete (pending visual verify) | Sub-tabs, To Watch with progress bars, Watched with RatingBadge |
| 7 — Add Modal | Complete (pending visual verify) | TMDB search, debounced, configure step with network/TV/movie fields |
| 8 — Detail Page | Complete (pending visual verify) | Hero poster, genres, synopsis, providers, cast, action buttons, rating |
| 9 — Data Layer | Complete (pending verify) | useWatchlist, WatchlistContext, RatingSheet, real data in all screens |
| 10 — On Today | Complete (pending verify) | useOnToday with session cache, real TVMaze schedule cross-referenced against watchlist |
| 11 — Episode Tracking | Complete (pending verify) | Collapsible season/episode list on Detail, useEpisodeProgress, auto status transitions |
| 12 — Ratings Polish | Not started | |
| 13 — Feed | Not started | |
| 14 — Friends System | Not started | |
| 15 — Friend Profiles | Not started | |
| 16 — Profile Screen | Not started | |
| 17 — PWA | Not started | |
