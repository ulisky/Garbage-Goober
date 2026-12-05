# Handoff P5: Gamification Engine, Rewards, Profile & Leaderboard

> Paste this whole file into your AI coding agent (Claude / ChatGPT / Codex). Also give it `docs/SPEC.md` and `docs/CONTRACTS.md` from the repo.

## Your mission
Make recycling **feel like a game**. You own the points engine every other feature calls (`awardPoints`), plus levels, streaks, badges, the daily challenge, toasts and confetti, the rewards store with redeemable coupons, the profile page, and a Philly **Neighborhood Cup** leaderboard. Your branch merges **first**, so ship a solid engine early (by ~minute 50) and polish UI after.

## Hard rules for the agent
- Work on branch `p5-game`. **Only create or edit files under `src/game/` and `src/features/rewards/`.**
- Keep the exact public API in `src/game/index.ts` (others already call it against P1's stub):
  ```ts
  export function awardPoints(action: PointsAction, opts?: AwardOptions): AwardResult;
  export function useGame(): { points: number; level: Level; nextLevel?: Level; progressPct: number;
    streak: number; badges: Badge[]; activity: ActivityItem[] };
  export function GameToaster(): JSX.Element;
  export function DailyChallengeCard(): JSX.Element;
  ```
- `awardPoints` must be **synchronous and callable from anywhere** (outside React too). Use `useGameStore.getState()` from zustand.
- Keep default exports of `RewardsPage.tsx` (`/rewards`), `ProfilePage.tsx` (`/profile`), `LeaderboardPage.tsx` (`/leaderboard`).
- Types from `@/shared/types` (`PointsAction`, `AwardOptions`, `AwardResult`, `Badge`, `ActivityItem`, `Level`, `Reward`). Don't redefine.
- Libraries already installed: `zustand` (+ `zustand/middleware` persist), `canvas-confetti`, `qrcode.react`, `lucide-react`. No new packages. UI from `@/shared/ui`, Tailwind only.

## Files to create
```
src/game/
  index.ts             // public API re-exports
  store.ts             // zustand store with persist (key 'ecoquest-game-v1')
  rules.ts             // POINTS table, LEVELS, BADGES definitions + check functions
  seed.ts              // demo starting state + resetDemo()
  challenges.ts        // daily challenge
  GameToaster.tsx      // toast stack + confetti
  DailyChallengeCard.tsx
  events.ts            // tiny pub/sub so awardPoints can trigger toasts
src/features/rewards/
  RewardsPage.tsx
  ProfilePage.tsx
  LeaderboardPage.tsx
  data/rewards.json
  data/leaderboard.json
  components/RedeemModal.tsx
  components/BadgeGrid.tsx
```

## Rules (`rules.ts`)
**Points** (must match CONTRACTS.md §5.1): SCAN_PRODUCT 5, CHOOSE_ALTERNATIVE 20, SORT_ITEM 10, PHOTO_SORT 15, DROPOFF_CHECKIN 50, DAILY_CHALLENGE 25, QUIZ_CORRECT 5.

**Levels:** 🌱 Seedling 0 · 🌿 Sprout 100 · 🪴 Sapling 300 · 🌳 Oak 600 · 🌲 Forest Guardian 1000. `progressPct` = progress from current level min to next level min.

**Badges** (checked after every award; each has id, name, emoji, description):
| id | name | rule |
|---|---|---|
| first-scan | 🔍 First Scan | ≥1 SCAN_PRODUCT |
| swap-star | ⭐ Swap Star | ≥3 CHOOSE_ALTERNATIVE |
| sorting-hat | 🎩 Sorting Hat | ≥5 SORT_ITEM or PHOTO_SORT |
| shutterbug | 📸 Shutterbug | ≥1 PHOTO_SORT |
| battery-hero | 🔋 Battery Hero | any award with `category === 'batteries'` |
| ewaste-warrior | 🔌 E-Waste Warrior | DROPOFF_CHECKIN with `category === 'electronics'` |
| on-fire | 🔥 On Fire | streak ≥ 3 |
| philly-phlipper | 🦅 Philly Phlipper | has used shop, sort, and drop-off at least once each |

**`awardPoints(action, opts)`**
1. De-dup: key = `${action}:${opts.refId ?? ''}:${YYYY-MM-DD}`; if already in `awardedKeys`, return `{ awarded: 0, ... }` (no toast).
2. Add points, push an `ActivityItem` (newest first, keep 50), increment per-action counters.
3. Streak: if `lastActiveDate` is yesterday → streak+1; if today → unchanged; otherwise → 1. Set `lastActiveDate` today.
4. Daily challenge: if today's challenge is now complete and not yet paid → also add DAILY_CHALLENGE 25 + activity item + its own toast.
5. Evaluate badges → newly earned get `earnedAt`.
6. Detect level-up.
7. Emit a toast event: `{ points, label, newBadges, leveledUp, level }`.
8. Return `AwardResult`.

**Daily challenge** (`challenges.ts`): for the demo, today's challenge is **"Drop off one item today: +25"** (completes on DROPOFF_CHECKIN). Keep a small list of others (scan 3 products, sort 2 items, make 1 swap) rotated by day-of-year, but **force the drop-off one when the demo seed is active** so the level-up lands on the check-in.

**Demo seed (`seed.ts`):** points **240** (Sprout), streak **3** (lastActiveDate = yesterday so today's first action makes it 4), badges `first-scan` and `on-fire` pre-earned, 5 plausible past activity items. `resetDemo()` restores it. Apply seed when no persisted state exists.
Demo math to preserve: 240 + 5 (scan) + 20 (swap) + 10 (sort) + 15 (photo) = **290**, then +50 check-in (+25 challenge) **crosses 300 → Sapling** with confetti.

## UI
**`GameToaster`** (mounted once by P1 in the layout): toasts stack at top center above the bottom nav, auto-dismiss 2.5s. Style: amber pill "+20 ⭐ Swapped to X". Badge toast: bigger card "🏅 New badge: Battery Hero". Level-up: full-width banner "🎉 Level up! You're a 🪴 Sapling" + `canvas-confetti` burst (emerald/amber colors).

**`DailyChallengeCard`**: title, progress (0/1), reward "+25", checkmark when done. Fits on the Home page as a `Card`.

**`/rewards`**: header with points balance. Grid of rewards from `rewards.json` (8 items, all **mock partners**, e.g. 🎬 Movie ticket 500, ☕ Free coffee at a local café 150, 👜 EcoQuest tote 300, 🌳 Plant a tree 200, 🛍️ $5 off at a zero-waste shop 250, 🚲 Day bike-share pass 350, 🧃 Smoothie BOGO 120, 🎟️ Local museum pass 800). Affordable ones are enabled; others show "Need X more". Redeem → `RedeemModal` confirm → deduct points (activity `REDEEM`, negative) → show coupon code (e.g. `ECO-7F3K-29QD`) + `QRCodeSVG` + "Show this at checkout". Keep redeemed coupons in the store; list under "My coupons".
Link to `/leaderboard`.

**`/profile`**: avatar emoji, level card with progress bar, streak 🔥, stats (scans, swaps, sorts, drop-offs, estimated kg diverted ≈ swaps×0.05 + sorts×0.2 + dropoffs×2, label it "estimated"), `BadgeGrid` (earned in color, locked greyed with hint), full activity list. Small muted **"Reset demo"** button at the bottom → `resetDemo()`.

**`/leaderboard`**: two tabs.
- **Neighbors**: ~10 seeded users with Philly-flavored names and neighborhoods (e.g. "Jawn Recycler, Fishtown"), user inserted live by current points, highlighted row, rank medals 🥇🥈🥉.
- **Neighborhood Cup**: 6 neighborhoods (Fishtown, South Philly, West Philly, Kensington, Germantown, Center City) with team points; user's neighborhood (default West Philly) gets the user's points added, so the demo shows "your neighborhood is #2, 120 pts behind Fishtown."

## Demo path to make bulletproof
Fresh load → home shows 240 pts / Sprout / 3-day streak → each action pops a toast → check-in triggers challenge + level-up confetti → Rewards → redeem Free coffee (150) → QR coupon → Leaderboard shows Neighborhood Cup. Then **Reset demo** works.

## When done
- `npm run build` passes; push `p5-game` early (engine first, by ~minute 50) so P1 can merge it first.
- Write `docs/status/P5.md`: what works, points/badges summary, known bugs, exact demo clicks.
