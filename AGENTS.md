# AGENTS.md — EcoQuest (Garbage-Goober)

Shared instructions for AI coding agents (**OpenAI Codex**, **Claude Code**, and other `AGENTS.md`-compatible tools) collaborating on **EcoQuest**, a 2-hour hackathon web app for gamified recycling in Philadelphia.

## 1. First Step: Identify Your Collaborator Role

Before editing or creating any files:

1. Determine which role (`P1`–`P5`) the user is working on. Check the current git branch (`git branch --show-current`) or ask the user if unclear.
2. Read the required docs for that role:
   - Always read `SPEC.md` and `CONTRACTS.md` (or `docs/SPEC.md` and `docs/CONTRACTS.md` once P1 pushes the scaffold).
   - Read the matching handoff file (at repo root or under `docs/handoffs/`):
     - **P1 (Shell, integration, pitch):** `P1-shell-integration-pitch.md` (or follow `SPEC.md` + `CONTRACTS.md` directly)
     - **P2 (Shop scanner):** `P2-shop-scanner.md`
     - **P3 (Trash sorter & AI):** `P3-trash-sorter-ai.md`
     - **P4 (Drop-off finder):** `P4-dropoff-finder.md` *(general any-city version matching the scaffold's `api.tsx` contract)*
     - **P5 (Gamification & rewards):** `P5-gamification-rewards.md`

## 2. Hard Rules (Non-Negotiable)

### Strict Folder Ownership (`CONTRACTS.md §2`)
Edit **only** the paths owned by your role so parallel branches merge cleanly without conflicts:

| Role | Branch | Allowed Paths |
|---|---|---|
| **P1** Shell, shared UI, Home, integration | `p1-shell` | `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig*.json`, `tailwind.config.js`, `postcss.config.js`, `index.html`, `.env.example`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/components/**`, `src/shared/**`, `src/features/home/**`, `public/**`, `docs/**` (except `docs/status/P2-5.md`), `pitch/**`, `README.md`, `AGENTS.md`, `CLAUDE.md` |
| **P2** Shop scanner + alternatives | `p2-shop` | `src/features/shop/**`, `docs/status/P2.md` |
| **P3** Trash sorter + AI service | `p3-sort` | `src/features/sort/**`, `src/services/ai/**`, `docs/status/P3.md` |
| **P4** Philly drop-off finder | `p4-dropoff` | `src/features/dropoff/**`, `docs/status/P4.md` |
| **P5** Gamification + rewards | `p5-game` | `src/game/**`, `src/features/rewards/**`, `docs/status/P5.md` |

### Contract Freeze Rules
- **Do NOT edit** `CONTRACTS.md`, `src/shared/**`, `src/App.tsx`, or `package.json` unless you are **P1**.
- **No new npm packages** without asking P1. Pre-installed dependencies are listed in `CONTRACTS.md §6`.
- **Keep exact default exports** on all route entry pages (`CONTRACTS.md §3`).
- **Keep exact public API signatures** for cross-feature modules (`CONTRACTS.md §5`):
  - `src/game/index.ts` (P5): `awardPoints`, `useGame`, `GameToaster`, `DailyChallengeCard`
  - `src/services/ai/index.ts` (P3): `classifyItem` (never throws), `isAiEnabled`
  - `src/features/dropoff/api.tsx` (P4): `findDropoffs`, `getDropoff`, `DropoffMiniList`
- **Never redefine shared types.** Import them from `@/shared/types` and shared curbside rules from `@/shared/rules` (or `@/shared/philly` if present).
- **Never commit secrets.** AI API keys (`VITE_AI_KEY`) go only in `.env.local` (gitignored).

## 3. Git Workflow

- Wait for P1 to push the Vite/React scaffold to `main` before committing app code, or prep data/logic files locally in your owned folder.
- Pull latest `main` and work on your feature branch (`p2-shop`, `p3-sort`, `p4-dropoff`, `p5-game`, or `p1-shell`).
- Commit and push to your branch frequently (~every 20 minutes).
- **Only P1 merges into `main`** (merge order: `p5-game` → `p4-dropoff` → `p3-sort` → `p2-shop` → `p1-shell`).

## 4. Tech Stack & UI Conventions

- **Stack:** Vite + React 18 + TypeScript + Tailwind CSS + `react-router-dom` v6 + `zustand` (`persist` to `localStorage`).
- **Path alias:** `@/` maps to `src/`.
- **Layout:** P1 provides the mobile-width shell (`max-w-md mx-auto`), top bar, and bottom navigation. **Do not add your own bottom nav.**
- **Shared UI (`@/shared/ui`):** Use `Card`, `Button`, `Pill`, `PageHeader`, `GradeBadge`, and `ProgressBar`.
- **Styling:** Tailwind CSS only. Palette: `emerald` (primary), `amber` (points/rewards), `slate` (text), `rose` (warnings). Rounded `2xl` cards with `shadow-sm` and mobile-friendly tap targets. Icons from `lucide-react`.
- **Gamification:** Call `awardPoints(action, opts)` from `@/game`. Do not build your own points toast or confetti UI.
- **Offline resilience:** The demo must never crash without internet or API keys (P2 seed data, P3 mock rules fallback, P4 local Philly seed locations).

## 5. Verification & Handoff

Once the scaffold (`package.json`) is on `main`:
- Run `npm run build` (and `npx tsc --noEmit` if available) before pushing to ensure zero TypeScript or build errors.
- Before the final freeze, write `docs/status/P<n>.md` summarizing: what works, what is mocked, known bugs, and demo click steps.
