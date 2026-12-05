# EcoQuest: Shared Contracts (FROZEN)

Every agent reads this file first. It is the single source of truth for folders, types, routes, and cross-feature APIs.
**Only P1 may change anything in this file or in `src/shared/`.** If you need a change, tell P1 (human) instead of editing.

---

## 1. Repo and git

- One GitHub repo, `main` branch. P1 pushes the scaffold first (target: minute 15).
- Each person works on their own branch: `p1-shell`, `p2-shop`, `p3-sort`, `p4-dropoff`, `p5-game`.
- Commit and push to your branch at least every 20 minutes. Only P1 merges into `main`.
- Copy of these docs lives in the repo at `docs/` (`docs/SPEC.md`, `docs/CONTRACTS.md`, `docs/handoffs/*`).
- Each person writes `docs/status/P<n>.md` at the end (what works, what's mocked, known bugs, how to demo it).

## 2. Folder ownership (edit ONLY your own paths)

| Owner | Paths |
|---|---|
| **P1** Shell, integration, pitch | `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig*.json`, `tailwind.config.js`, `postcss.config.js`, `index.html`, `.env.example`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/components/**`, `src/shared/**`, `src/features/home/**`, `public/**`, `docs/**` (except `docs/status/P2-5.md`), `pitch/**`, `README.md` |
| **P2** Shop scanner + alternatives | `src/features/shop/**` |
| **P3** Trash sorter + AI | `src/features/sort/**`, `src/services/ai/**` |
| **P4** Philly drop-off finder | `src/features/dropoff/**` |
| **P5** Gamification | `src/game/**`, `src/features/rewards/**` |

Rules:
- **No new npm dependencies** without asking P1. Everything in §6 is already installed.
- **Do not edit `src/App.tsx` routes.** They're already wired to your page components (§3).
- Put your own data JSON inside your folder (e.g. `src/features/shop/data/products.json`).
- Import alias: `@/` = `src/`.

## 3. Routes and page entry files

P1 creates every file below as a stub. The owner **replaces the stub contents** but keeps the file path and the **default export**.

| Route | File (default export) | Owner |
|---|---|---|
| `/` | `src/features/home/HomePage.tsx` | P1 |
| `/shop` | `src/features/shop/ShopPage.tsx` | P2 |
| `/shop/:barcode` | `src/features/shop/ProductPage.tsx` | P2 |
| `/sort` | `src/features/sort/SortPage.tsx` | P3 |
| `/dropoff` | `src/features/dropoff/DropoffPage.tsx` | P4 |
| `/dropoff/:id` | `src/features/dropoff/DropoffDetailPage.tsx` | P4 |
| `/rewards` | `src/features/rewards/RewardsPage.tsx` | P5 |
| `/profile` | `src/features/rewards/ProfilePage.tsx` | P5 |
| `/leaderboard` | `src/features/rewards/LeaderboardPage.tsx` | P5 |

Layout (P1): a mobile-width container (`max-w-md mx-auto`), a top bar with app name and points pill (links to `/profile`), and a bottom nav: **Home · Shop · Sort · Map · Rewards**. Pages render inside it; **don't add your own bottom nav**.

## 4. Shared types: `src/shared/types.ts` (P1 creates exactly this)

```ts
// ---------- Materials & disposal ----------
export type MaterialCategory =
  | 'plastic' | 'paper' | 'cardboard' | 'glass' | 'metal' | 'carton'
  | 'electronics' | 'batteries' | 'textiles' | 'organics'
  | 'hazardous' | 'bulky' | 'plastic-film' | 'styrofoam' | 'landfill';

export type DisposalMethod =
  | 'curbside'          // Philly blue bin
  | 'dropoff'           // Sanitation Convenience Center or similar
  | 'special-event'     // Household Hazardous Waste event
  | 'retailer-takeback' // e.g. store bag bins, battery bins, electronics take-back
  | 'donate'
  | 'compost'
  | 'trash';

export type StoreChain = 'target' | 'walmart' | 'other';

// ---------- Shop (P2) ----------
export interface PackagingPart {
  part: string;               // "bottle", "cap", "label", "film wrap"
  material: string;           // "PET", "PP", "LDPE film", "cardboard", "aluminum"
  resinCode?: number;         // 1-7 for plastics
  weightPct: number;          // share of packaging weight; parts sum to 100
  recyclableInPhilly: boolean;
}

export interface Product {
  barcode: string;            // EAN/UPC or "DEMO-xxx"
  name: string;
  brand: string;
  imageUrl?: string;
  categoryTags: string[];     // e.g. ["water", "beverage"]; used to match alternatives
  stores: StoreChain[];       // where it's sold
  price?: number;             // USD
  packaging: PackagingPart[];
  recyclabilityPct: number;   // 0-100, = computeRecyclability(packaging)
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  tip?: string;               // "Keep the cap on! Philly takes #5 caps."
  source: 'seed' | 'openfoodfacts';
}

// ---------- Sort (P3) ----------
export interface SortResult {
  itemName: string;               // "Hair dryer (no battery)"
  category: MaterialCategory;
  method: DisposalMethod;
  confidence: number;             // 0-1
  summary: string;                // one sentence: "Small electronics can't go curbside. Take it to a Sanitation Convenience Center."
  steps: string[];                // prep / what to do
  warnings?: string[];
  source: 'ai' | 'mock';
}

export interface SortInput {
  text?: string;
  imageDataUrl?: string;          // "data:image/jpeg;base64,..."
}

// ---------- Drop-off (P4) ----------
export interface DropoffLocation {
  id: string;                     // kebab-case, e.g. "scc-port-richmond"
  name: string;
  type: 'city-center' | 'retailer' | 'nonprofit' | 'event';
  address: string;
  lat: number;
  lng: number;
  accepts: MaterialCategory[];
  hours: string;
  url?: string;
  notes?: string;                 // "Proof of Philly residency required"
}

// ---------- Game (P5) ----------
export type PointsAction =
  | 'SCAN_PRODUCT'
  | 'CHOOSE_ALTERNATIVE'
  | 'SORT_ITEM'
  | 'PHOTO_SORT'
  | 'DROPOFF_CHECKIN'
  | 'DAILY_CHALLENGE'
  | 'QUIZ_CORRECT';

export interface AwardOptions {
  refId?: string;                 // barcode, dropoff id, item name: used for de-dup
  label?: string;                 // human text for the activity feed: "Scanned Dasani 20oz"
  category?: MaterialCategory;    // lets badges like Battery Hero trigger
}

export interface AwardResult {
  awarded: number;                // 0 if de-duplicated
  total: number;
  leveledUp: boolean;
  newBadges: Badge[];
}

export interface Badge {
  id: string;
  name: string;
  emoji: string;
  description: string;
  earnedAt?: string;              // ISO date if earned
}

export interface ActivityItem {
  id: string;
  action: PointsAction | 'REDEEM';
  points: number;                 // negative for redeem
  label: string;
  at: string;                     // ISO
}

export interface Level { name: string; min: number; emoji: string; }

export interface Reward {
  id: string;
  name: string;
  cost: number;
  emoji: string;
  partner: string;                // mock partner name
  description: string;
}
```

Also in `src/shared/philly.ts` (P1):

```ts
export const PHILLY_CURBSIDE_RESIN_CODES = [1, 2, 5];
export const PHILLY_CURBSIDE_YES = ['Paper (not shredded)', 'Flattened cardboard (grease-free)', 'Cartons', 'Glass bottles & jars', 'Metal cans, empty aerosol & paint cans', 'Plastics #1, #2, #5 (empty, rinsed, caps ON)'];
export const PHILLY_CURBSIDE_NO = ['Plastic bags / bagged recycling', 'Food-soiled items', 'Takeout containers & disposable plates', 'Styrofoam', 'Batteries', 'Electronics', 'Needles', 'Hangers', 'Tissues & napkins', 'Pots, pans, ceramics', 'Wood', 'Shredded paper'];
export const PHILLY_SCC_HOURS = 'Mon–Sat 8am–6pm (proof of Philly residency)';
```

## 5. Cross-feature APIs

Only these imports may cross feature boundaries. P1 ships a **working stub** of each so nobody is blocked; the owner replaces the implementation and keeps the signature.

### 5.1 Game API (owner P5): `src/game/index.ts`
```ts
export function awardPoints(action: PointsAction, opts?: AwardOptions): AwardResult;
export function useGame(): {
  points: number; level: Level; nextLevel?: Level; progressPct: number;
  streak: number; badges: Badge[]; activity: ActivityItem[];
};
export function GameToaster(): JSX.Element;      // P1 mounts once in the layout
export function DailyChallengeCard(): JSX.Element; // P1 shows on Home
```
- Callers **just call `awardPoints(...)`**: the toast/confetti is handled by P5 inside the game module. Don't build your own points UI.
- De-dup rule: same `action` + `refId` only pays once per day.

**Points table (P5 implements, others rely on):**

| Action | Points | Called by |
|---|---|---|
| SCAN_PRODUCT | 5 | P2, when a product card loads |
| CHOOSE_ALTERNATIVE | 20 | P2, "I'll buy this instead" |
| SORT_ITEM | 10 | P3, text sort result shown |
| PHOTO_SORT | 15 | P3, photo sort result shown (instead of SORT_ITEM) |
| DROPOFF_CHECKIN | 50 | P4, check-in button |
| DAILY_CHALLENGE | 25 | P5 internal |
| QUIZ_CORRECT | 5 | P5 stretch |

### 5.2 AI API (owner P3): `src/services/ai/index.ts`
```ts
export async function classifyItem(input: SortInput): Promise<SortResult>; // NEVER throws: falls back to mock
export function isAiEnabled(): boolean;
```
Env (in `.env.local`, never committed; P1 puts names in `.env.example`):
```
VITE_AI_PROVIDER=openai   # openai | anthropic | mock
VITE_AI_KEY=
VITE_AI_MODEL=            # optional override
```

### 5.3 Drop-off API (owner P4): `src/features/dropoff/api.ts`
```ts
export function getDropoffsFor(category: MaterialCategory): DropoffLocation[];
export function getDropoff(id: string): DropoffLocation | undefined;
export function DropoffMiniList(props: { category: MaterialCategory; limit?: number }): JSX.Element;
// renders up to `limit` (default 2) matching locations as small cards linking to /dropoff/:id
```
P3 embeds `<DropoffMiniList category={result.category} />` under sort results when `method` is `dropoff`, `special-event`, or `retailer-takeback`.

### 5.4 Shop: no cross-feature API. Others link to `/shop` only.

## 6. Pre-installed dependencies (P1)
```
react react-dom react-router-dom zustand lucide-react clsx
html5-qrcode leaflet react-leaflet canvas-confetti qrcode.react
tailwindcss postcss autoprefixer typescript @types/leaflet @types/canvas-confetti
```
Leaflet CSS is imported once by P1 in `src/main.tsx`: `import 'leaflet/dist/leaflet.css'`.

## 7. Shared UI and style

- Tailwind only, no other CSS frameworks. Palette: `emerald` primary, `amber` for points/rewards, `slate` text, `rose` for warnings. Rounded `2xl` cards with `shadow-sm`, big friendly tap targets.
- P1 provides in `src/shared/ui.tsx`: `Card`, `Button` (variants `primary | secondary | ghost`), `Pill`, `PageHeader({ title, subtitle })`, `GradeBadge({ grade })`, `ProgressBar({ pct })`. Use them so the app looks like one product.
- Icons: `lucide-react`. Emoji are encouraged (it's a game).

## 8. Integration order (P1 runs this)

1. **0:00–0:15** P1 pushes scaffold with every stub from §3 and §5. Everyone else uses this time to prep data and prompts locally, not in the repo.
2. **0:15–1:15** everyone builds on their branch.
3. **1:15** merge freeze #1. P1 merges in this order (each one depends only on what's before it):
   1. `p5-game` (replaces game stub; everyone's points calls light up)
   2. `p4-dropoff` (provides `DropoffMiniList` for Sort)
   3. `p3-sort`
   4. `p2-shop`
   5. `p1-shell` (home polish)
4. **1:15–1:40** bug-fix only, on `main`, each person in their own folder.
5. **1:40** code freeze. Deploy or run locally, reset demo state, rehearse.

Demo seed: `src/game` starts a fresh user at **240 points, 3-day streak, 2 badges** so the leaderboard and level bar look alive. A hidden "Reset demo" button on `/profile` restores this.
