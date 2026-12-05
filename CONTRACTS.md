# EcoQuest: Shared Contracts (FROZEN)

Every agent reads this file first. It is the single source of truth for folders, types, routes, and cross-feature APIs.
**Only P1 may change anything in this file or in `src/shared/`.** If you need a change, tell P1 (human) instead of editing.

---

## 1. Repo and git

- One GitHub repo, `main` branch. P1 pushes the scaffold first (it's already written: just push).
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
| **P4** Drop-off finder (any city) | `src/features/dropoff/**` |
| **P5** Gamification | `src/game/**`, `src/features/rewards/**` |

Rules:
- **No new npm dependencies** without asking P1. Everything in §6 is already installed.
- **Do not edit `src/App.tsx` routes.** They're already wired to your page components (§3).
- Put your own data JSON inside your folder (e.g. `src/features/shop/data/products.json`).
- Import alias: `@/` = `src/`.

## 3. Routes and page entry files

Every file below already exists in the scaffold as a stub. The owner **replaces the stub contents** but keeps the file path and the **default export**.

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

## 4. Shared types: `src/shared/types.ts` (already in the scaffold)

The app is **general, not tied to any city.** Rules use common US curbside guidance and always show a "rules vary by city" note.

```ts
// FROZEN shared contract (CONTRACTS.md §4). Only P1 edits this file.

// ---------- Materials & disposal ----------
export type MaterialCategory =
  | 'plastic' | 'paper' | 'cardboard' | 'glass' | 'metal' | 'carton'
  | 'electronics' | 'batteries' | 'textiles' | 'organics'
  | 'hazardous' | 'bulky' | 'plastic-film' | 'styrofoam' | 'landfill';

export type DisposalMethod =
  | 'curbside'          // regular recycling bin
  | 'dropoff'           // recycling center / drop-off site
  | 'special-event'     // household hazardous waste collection
  | 'retailer-takeback' // store bag bins, battery bins, electronics take-back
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
  recyclableCurbside: boolean; // accepted by most curbside programs (see rules.ts)
}

export interface Product {
  barcode: string;            // EAN/UPC or "DEMO-xxx"
  name: string;
  brand: string;
  imageUrl?: string;
  categoryTags: string[];     // e.g. ["water", "beverage"]; used to match alternatives
  stores: StoreChain[];
  price?: number;             // USD
  packaging: PackagingPart[];
  recyclabilityPct: number;   // 0-100
  grade: Grade;
  tip?: string;
  source: 'seed' | 'openfoodfacts';
}

export type Grade = 'A' | 'B' | 'C' | 'D' | 'F';

// ---------- Sort (P3) ----------
export interface SortResult {
  itemName: string;
  category: MaterialCategory;
  method: DisposalMethod;
  confidence: number;         // 0-1
  summary: string;            // one friendly sentence
  steps: string[];
  warnings?: string[];
  source: 'ai' | 'mock';
}

export interface SortInput {
  text?: string;
  imageDataUrl?: string;      // "data:image/jpeg;base64,..."
}

// ---------- Drop-off (P4) ----------
export interface LatLng { lat: number; lng: number; }

export interface DropoffLocation {
  id: string;                 // "osm-node-123456" or "sample-1"
  name: string;
  type: 'center' | 'container' | 'donation' | 'retailer' | 'event';
  lat: number;
  lng: number;
  address?: string;
  accepts: MaterialCategory[];
  hours?: string;
  url?: string;
  notes?: string;
  distanceKm?: number;
  source: 'osm' | 'sample';
}

export interface DropoffQuery {
  category?: MaterialCategory;
  center?: LatLng;            // default: user's location
  radiusKm?: number;          // default 8
  limit?: number;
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
  refId?: string;             // used for de-dup (once per action+refId per day)
  label?: string;             // activity feed text
  category?: MaterialCategory;
}

export interface AwardResult {
  awarded: number;            // 0 if de-duplicated
  total: number;
  leveledUp: boolean;
  newBadges: Badge[];
}

export interface Badge {
  id: string;
  name: string;
  emoji: string;
  description: string;
  earnedAt?: string;          // ISO
}

export interface ActivityItem {
  id: string;
  action: PointsAction | 'REDEEM';
  points: number;             // negative for redeem
  label: string;
  at: string;                 // ISO
}

export interface Level { name: string; min: number; emoji: string; }

export interface Reward {
  id: string;
  name: string;
  cost: number;
  emoji: string;
  partner: string;            // mock partner
  description: string;
}

export interface GameSnapshot {
  points: number;
  level: Level;
  nextLevel?: Level;
  progressPct: number;        // 0-100 toward nextLevel
  streak: number;
  badges: Badge[];            // all badges, earned ones have earnedAt
  activity: ActivityItem[];   // newest first
}
```

And `src/shared/rules.ts`:

```ts
// FROZEN shared contract (CONTRACTS.md §4). Only P1 edits this file.
// General recycling guidance that holds for most US curbside programs.
// The app always reminds users that local rules vary.

/** Plastic resin codes accepted by most curbside programs. */
export const COMMON_CURBSIDE_RESIN_CODES = [1, 2, 5];

export const CURBSIDE_YES = [
  'Paper & mail (not shredded)',
  'Flattened cardboard (grease-free)',
  'Cartons (milk, juice, soup)',
  'Glass bottles & jars',
  'Metal cans & clean foil trays',
  'Plastic bottles, jugs & tubs #1, #2, #5 (empty, rinsed)',
];

export const CURBSIDE_NO = [
  'Plastic bags & film (use store drop-off bins)',
  'Anything bagged (put recyclables in loose)',
  'Food-soiled paper & greasy boxes',
  'Styrofoam / foam #6',
  'Batteries (fire risk!)',
  'Electronics & cords',
  'Needles & medical waste',
  'Clothes hangers, hoses, cords (tanglers)',
  'Tissues, napkins, paper towels',
  'Ceramics, pots & pans',
];

export const LOCAL_RULES_DISCLAIMER =
  'Rules vary by city. Check your local recycling program for the final word.';
```

## 5. Cross-feature APIs

Only these imports may cross feature boundaries. The scaffold ships a **working stub** of each so nobody is blocked; the owner replaces the implementation and keeps the signature.

### 5.1 Game API (owner P5): `src/game/index.ts` (re-exports; components live in `.tsx` files)
```ts
export function awardPoints(action: PointsAction, opts?: AwardOptions): AwardResult;
export function useGame(): GameSnapshot;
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

### 5.3 Drop-off API (owner P4): `src/features/dropoff/api.tsx`
Works in any city: live recycling points from OpenStreetMap (Overpass API, no key) near the user's location, with generated "sample" spots as the offline fallback.
```ts
export async function findDropoffs(q: DropoffQuery): Promise<DropoffLocation[]>; // never throws, sorted by distance
export async function getDropoff(id: string): Promise<DropoffLocation | undefined>;
export function DropoffMiniList(props: { category: MaterialCategory; limit?: number }): JSX.Element;
// handles location + loading itself; renders up to `limit` (default 2) nearby matches linking to /dropoff/:id,
// plus a "See all on map" link to /dropoff?category=<category>
```
P3 embeds `<DropoffMiniList category={result.category} />` under sort results when `method` is `dropoff`, `special-event`, or `retailer-takeback`.

### 5.4 Shop: no cross-feature API. Others link to `/shop` only.

## 6. Pre-installed dependencies (P1)
```
react react-dom react-router-dom zustand lucide-react clsx
html5-qrcode leaflet react-leaflet canvas-confetti qrcode.react
tailwindcss postcss autoprefixer typescript @types/leaflet @types/canvas-confetti
```
Leaflet CSS is already imported in `src/main.tsx`: `import 'leaflet/dist/leaflet.css'`.

## 7. Shared UI and style

- Tailwind only, no other CSS frameworks. Palette: `emerald` primary, `amber` for points/rewards, `slate` text, `rose` for warnings. Rounded `2xl` cards with `shadow-sm`, big friendly tap targets.
- P1 provides in `src/shared/ui.tsx`: `Card`, `Button` (variants `primary | secondary | ghost`), `Pill`, `PageHeader({ title, subtitle })`, `GradeBadge({ grade })`, `ProgressBar({ pct })`. Use them so the app looks like one product.
- Icons: `lucide-react`. Emoji are encouraged (it's a game).

## 8. Integration order (P1 runs this)

1. **0:00–0:10** P1 pushes the ready-made scaffold (already written and building). Everyone clones and creates their branch.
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
