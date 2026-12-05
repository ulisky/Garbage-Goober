# Handoff P1: App Shell, Shared Contracts, Integration & Pitch

> Paste this whole file into your AI coding agent (Claude / ChatGPT / Codex). Also give it `SPEC.md` and `CONTRACTS.md`.
> Suggested owner: the team lead (Aiden). You are the only one who touches shared files and merges to `main`.

## Your mission
1. **Push the ready-made scaffold** (`ecoquest-scaffold.zip`, already written by Claude and building clean) to GitHub in the first 10 minutes, so the other four can clone and branch.
2. Polish the **layout and Home dashboard** (already working) while the others build.
3. **Merge** everyone's branches in order, fix integration issues, and **own the demo + pitch**.

## Hard rules for the agent
- Follow `docs/CONTRACTS.md` exactly: file paths, default exports, type names, function signatures.
- You own `src/shared/`, `src/components/`, `src/features/home/`, `src/App.tsx`, `src/main.tsx`, config files, `docs/`, `pitch/`. Don't build feature logic that belongs to P2–P5.
- The app is **general, not tied to any city**. Keep copy city-neutral.

## Step 1: Push the scaffold (minute 0–10)
```bash
unzip ecoquest-scaffold.zip && cd ecoquest
npm i && npm run build          # should pass
git init && git add . && git commit -m "EcoQuest scaffold"
git branch -M main
git remote add origin https://github.com/<you>/ecoquest.git
git push -u origin main
```
Then tell the team: "Scaffold is up. Clone, `npm i`, `git checkout -b p<n>-<name>`, `npm run dev`."

What's already in it:
- Vite 6 + React 19 + TypeScript + Tailwind 3 + react-router-dom 6, `@/` alias, all libraries from CONTRACTS.md §6 installed.
- `src/shared/types.ts`, `src/shared/rules.ts` (general curbside rules), `src/shared/ui.tsx` (`Card`, `Button`, `Pill`, `PageHeader`, `GradeBadge`, `ProgressBar`, `ComingSoon`).
- `src/App.tsx` with every route; `src/components/Layout.tsx` (top bar with level + points pill, bottom nav Home · Shop · Sort · Map · Rewards, `GameToaster` mounted).
- `src/features/home/HomePage.tsx`: level card with progress, streak, daily challenge, 3 action cards, rotating "Did you know?" facts, recent activity.
- Working stubs: `src/game/` (points start at 240, toast on award), `src/services/ai/index.ts`, `src/features/dropoff/api.tsx`, and a "Coming soon" page for every other route.
- `docs/` with the spec, contracts and handoffs, and `.env.example`.

## Step 2: Polish (minute 10–75), branch `p1-shell`
- Check the app on a phone-sized window (Chrome devtools, iPhone 14) and on a real phone via `npm run dev -- --host`.
- Home: tweak copy, add a small onboarding hint for first-time users, make sure numbers update live after other features call `awardPoints`.
- Optional: app icon + `manifest.json` in `public/` so it can be added to a phone home screen.
- Start the pitch (Step 4) early. It matters as much as the code.

## Step 3: Integration (minute 75–100)
Merge order (CONTRACTS.md §8): **p5-game → p4-dropoff → p3-sort → p2-shop → p1-shell**.
After each merge: `npm run build`, click through every tab, fix only glue issues (imports, types). If a feature is broken, ask its owner to fix in their folder; don't rewrite it yourself.
If a branch isn't ready at the freeze, keep its stub; the demo still works.

## Step 4: Demo & pitch (minute 100–120)
Write `pitch/DEMO_SCRIPT.md` and `pitch/PITCH.md` (outline below), then rehearse twice.

**Pitch outline (3 min):**
1. **Hook (20s):** "The US recycles only about a third of its waste, and a lot of what lands in the bin is contamination. Most of us want to do better, but the rules are confusing: most bins only take plastics #1, #2, #5, and nobody tells you where a dead hair dryer goes." (Look up a current EPA recycling-rate stat before quoting a number.)
2. **Solution (20s):** EcoQuest makes recycling a game at the two moments that matter: at the shelf and at the bin.
3. **Live demo (90s):** see script below.
4. **Why it works (20s):** instant, local answers + game loop (streaks, Team Cup) + rewards from local partners.
5. **Business/impact (20s):** partners fund rewards (brands with recyclable packaging, local businesses), cities get diversion data, users save money with coupons.
6. **Next (10s):** real retailer product data, city-specific rule profiles, pickup-day reminders, partnerships with local governments.

**Demo script (90s), using the seeded demo user (240 pts, Sprout 🌿):**
1. Home: show level, streak, challenge.
2. Shop → pick store "Target" → tap the coffee pods demo chip → **5%, grade F** → alternatives → "I'll buy this instead" → +20 toast.
3. Sort → type "hair dryer without battery" → electronics → drop-off → mini list shows nearby drop-offs → +10.
4. Sort → photo of a battery or a pizza box (pre-saved image on the laptop) → result → +15 → badge pops.
5. Map (your current location) → filter Electronics → tap a recycling center → "I dropped it off" → +50 → **level up confetti** (240 + 5 + 20 + 10 + 15 = 290, so the +50 check-in crosses 300 → **Sapling**. Re-check if any numbers change).
6. Rewards → redeem a free coffee → coupon QR. Leaderboard → "your team is #2 in the Team Cup."

## Deliverable checklist
- [ ] Scaffold pushed to `main` by minute ~10
- [ ] Layout and Home polished on a phone-sized screen
- [ ] All branches merged, `npm run build` passes
- [ ] Demo state reset, demo photos saved on demo laptop
- [ ] `pitch/PITCH.md`, `pitch/DEMO_SCRIPT.md`
- [ ] `docs/status/P1.md`: what works, what's mocked, known issues
