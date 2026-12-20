# Date or No Date

A romantic twist on the classic briefcase game show. A **game master** hides ten date ideas inside ten numbered love-letter envelopes and sends a link to their partner. The **player** picks an envelope, opens the others one by one against the clock, and at the very end sees the last two dates, without knowing which one is theirs. Keep it, or swap?

Built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS 4**, and **Supabase** (Postgres, Auth, Row Level Security). Deployed on **Vercel**.

---

## Features

**For game masters**
- Write ten date ideas and either **place them in specific envelopes** or **shuffle them for every play**, so you can be surprised too.
- Set the time limit for each envelope pick (default **10 s**) and for the final keep-or-swap decision (default **30 s**).
- Save the game, then copy a share link. You can keep editing the same game later.
- See **who played**, which envelope they picked, whether they swapped, and the date they won.
- Download each player's **date card** (PNG) and **replay video**.

**For players**
- Log in, open the link, and play **once**. Replays are blocked, because the answers would be known.
- If a timer runs out, the game makes the move for you (a random envelope, or "keep" at the end).
- A romantic soundtrack plays during the game, with sound effects for picking and opening envelopes, a ticking clock in the last seconds, and a heartbeat during the final decision. It's synthesized live with the Web Audio API (no audio files), and a mute button remembers your choice.
- Download your **date card** and a **replay video** of your game when it's over.

## How a game works

1. The player picks one of ten envelopes.
2. They open the other envelopes one at a time. Each opened envelope reveals a date they **won't** get.
3. When only their envelope and one other are left, both remaining dates are shown **in random order, without envelope numbers**.
4. The player keeps their envelope or swaps it. The chosen date is revealed.

All game rules run **on the server**. The browser never receives the content of a sealed envelope, so the result can't be found in developer tools or network traffic.

---

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Components, Server Actions, Route Handlers) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS 4, `next/font` (Playfair Display, Inter, Great Vibes) |
| Database and auth | Supabase Postgres + Supabase Auth via `@supabase/ssr` |
| Validation | Zod |
| Media | Canvas 2D for the date card, `MediaRecorder` for the replay video, Web Audio API for music |
| Tests | Vitest |
| Hosting | Vercel |

## Project structure

```
src/
├── app/
│   ├── actions/              Server Actions (auth, game create/update/delete)
│   ├── api/
│   │   ├── games/[gameId]/play     POST: start or resume a play
│   │   └── plays/[playId]/
│   │       ├── action              POST: choose / eliminate / decide
│   │       └── replay              GET: result + move history (player or owner only)
│   ├── auth/callback/        Email confirmation (PKCE code exchange)
│   ├── dashboard/            Game master's list of games
│   ├── games/new/            Create a game
│   ├── games/[gameId]/edit/  Edit a game and copy its share link
│   ├── games/[gameId]/results/  Who played and what they won
│   ├── play/[gameId]/        The game itself
│   ├── login/  signup/
│   └── layout.tsx, page.tsx, globals.css
├── components/               UI (Envelope, GameBoard, GameEditor, Countdown, …)
├── lib/
│   ├── game-engine.ts        Pure game rules (tested)
│   ├── validation.ts         Zod schemas and safe redirect helper
│   ├── client/render.ts      Date card and replay video rendering
│   ├── server/               Server-only data access
│   └── supabase/             Supabase clients (server, service role, proxy)
└── proxy.ts                  Refreshes the auth session on each request
supabase/
└── migrations/0001_init.sql  Tables, Row Level Security policies, triggers
```

## Data model

| Table | Purpose | Who can read it |
| --- | --- | --- |
| `profiles` | Display name and email, created by a trigger on sign-up | The user; game masters for people who played their games |
| `games` | Title, note, ten ideas, placement mode, timers | The owner only |
| `plays` | One row per player per game (`unique (game_id, player_id)`): status, moves, result | The player and the game's owner. Clients cannot write. |
| `play_secrets` | The envelope layout for a play | Nobody but the server (RLS on, no policies) |

When a play starts, the server snapshots the ideas into `play_secrets` (shuffled with a cryptographically secure RNG in "surprise" mode). Editing a game later never changes a play that has already started.

---

## Getting started

### Prerequisites

- Node.js 20.9 or newer
- A free [Supabase](https://supabase.com) project

### 1. Install

```bash
git clone https://github.com/<your-username>/Date-or-No-Date.git
cd Date-or-No-Date
npm install
```

### 2. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste the contents of [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql), and run it.
   (Or, with the Supabase CLI: `supabase link` then `supabase db push`.)
3. Go to **Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:3000` for local development (your real domain in production).
   - **Redirect URLs**: add `http://localhost:3000/auth/callback` and `https://your-domain.com/auth/callback`.
4. Go to **Authentication → Providers → Email** and keep **Confirm email** turned on (recommended).

### 3. Configure environment variables

```bash
cp .env.example .env.local
```

| Variable | Where to find it | Exposed to browser? |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → API | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Project Settings → API (anon / publishable key) | Yes, protected by RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | Project Settings → API (service role / secret key) | **No. Server only.** |
| `NEXT_PUBLIC_SITE_URL` | Your site's URL, e.g. `http://localhost:3000` | Yes |

### 4. Run

```bash
npm run dev        # http://localhost:3000
```

To try a full game you need **two accounts**: one to create the game, one to play it (you can't play your own game).

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript type check |
| `npm test` | Unit tests for the game engine |

---

## Deploying to Vercel

1. Push the repository to GitHub.
2. In [Vercel](https://vercel.com/new), import the repository. The Next.js preset is detected automatically.
3. Add the four environment variables from the table above under **Settings → Environment Variables**. Set `NEXT_PUBLIC_SITE_URL` to your final domain, e.g. `https://dateornodate.com`.
4. Deploy.

### Connecting a custom domain

1. In Vercel, open the project and go to **Settings → Domains**, then add your domain (for example `dateornodate.com` and `www.dateornodate.com`).
2. At your domain registrar, add the DNS records Vercel shows you. Usually:
   - Apex domain: an `A` record pointing to the IP Vercel gives you.
   - `www`: a `CNAME` record pointing to the value Vercel gives you.
3. Wait for DNS to propagate. Vercel issues the HTTPS certificate automatically.
4. Update Supabase **Authentication → URL Configuration**: set **Site URL** to `https://your-domain.com` and add `https://your-domain.com/auth/callback` to **Redirect URLs**.
5. Make sure `NEXT_PUBLIC_SITE_URL` in Vercel matches the domain, then redeploy.

For real users, configure a custom SMTP provider in Supabase (**Authentication → Emails → SMTP Settings**). The built-in email service is rate limited and meant for testing.

---

## Security

- **Server-side game logic.** Every move goes through a Route Handler that validates it with Zod and applies it with the rules in `lib/game-engine.ts`. Sealed envelope contents live in `play_secrets`, a table no client can read.
- **Row Level Security** is enabled on every table. Game masters can only see and change their own games and the plays of those games. Players can only see their own plays. Clients have no write access to plays at all.
- **Least privilege for the service role key.** It is used only in server-only modules (guarded by the `server-only` package), and only after the request has been authenticated and authorized.
- **One play per player.** A database unique constraint, not just the UI, blocks replays. An optimistic concurrency check (`step`) stops double submissions and race conditions.
- **Unpredictable randomness.** Shuffling uses Node's `crypto.randomInt`. The two final dates are shown in random order so their envelope numbers can't be inferred.
- **Authentication** is handled by Supabase Auth with HTTP-only cookies and session refresh in `proxy.ts`. Sessions are verified with `auth.getUser()` on the server. Login errors don't reveal whether an email is registered.
- **CSRF protection.** Session cookies are `SameSite=Lax`, Server Actions check the origin, and the game API rejects requests whose `Origin` doesn't match the host.
- **No open redirects.** The `next` parameter used after login is restricted to same-site paths.
- **HTTP security headers** (`next.config.ts`): Content Security Policy, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, a strict Referrer Policy, and a restrictive Permissions Policy.
- **Input limits** are enforced both in Zod and as database `CHECK` constraints.
- **No secrets in the repository.** `.env*` files are git-ignored. Only `.env.example` with placeholders is committed.

### Known limitations

- Timers run in the browser. Reloading the page mid-game restarts the current countdown, though the game state itself is saved on the server and can't be reset.
- The replay video is rendered in the browser from the saved move history, which takes about as long as the video (15 to 20 seconds). Safari produces MP4; Chrome and Firefox produce WebM.

## License

All rights reserved unless a license file is added.
