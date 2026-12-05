# Handoff P4: Philly Drop-off Finder & Rules Guide

> Paste this whole file into your AI coding agent (Claude / ChatGPT / Codex). Also give it `docs/SPEC.md` and `docs/CONTRACTS.md` from the repo.

## Your mission
Show Philadelphians **where to take what**: a map and list of drop-off locations filterable by material, a detail page with a **check-in for points**, a "Philly Rules" cheat sheet, and a small reusable component the Sort feature embeds. This is the app's **Philly-specific** differentiator, so make the data feel local and real.

## Hard rules for the agent
- Work on branch `p4-dropoff`. **Only create or edit files under `src/features/dropoff/`.**
- Keep default exports of `DropoffPage.tsx` (`/dropoff`) and `DropoffDetailPage.tsx` (`/dropoff/:id`).
- Keep the exact API in `src/features/dropoff/api.ts` (P3 depends on it):
  ```ts
  export function getDropoffsFor(category: MaterialCategory): DropoffLocation[];
  export function getDropoff(id: string): DropoffLocation | undefined;
  export function DropoffMiniList(props: { category: MaterialCategory; limit?: number }): JSX.Element;
  ```
- Types from `@/shared/types` (`DropoffLocation`, `MaterialCategory`); Philly constants from `@/shared/philly`. Don't redefine.
- Points: `import { awardPoints } from '@/game'`. UI from `@/shared/ui`. Tailwind only.
- Map: `react-leaflet` + OpenStreetMap tiles (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`, with attribution). Leaflet CSS is already imported by P1. No new npm packages, no API keys.
- Wait for P1's scaffold (~minute 15). Until then, build the data file.

## Files to create
```
src/features/dropoff/
  api.ts                    // public API (above)
  data/locations.json       // DropoffLocation[]
  DropoffPage.tsx           // tabs: Map | List | Philly Rules
  DropoffDetailPage.tsx
  components/CategoryFilter.tsx
  components/DropoffMap.tsx
  components/DropoffCard.tsx
  components/PhillyRules.tsx
  components/CheckInButton.tsx
  lib/categoryMeta.ts       // emoji + label + color per MaterialCategory
```

## Data (`data/locations.json`), 12–18 locations
**City Sanitation Convenience Centers (6), `type: 'city-center'`, hours = `PHILLY_SCC_HOURS`.** They accept: `electronics, batteries (lithium/rechargeable/lead-acid), bulky (appliances, mattresses, furniture), hazardous (fluorescent bulbs, solidified latex paint), plastic, paper, cardboard, glass, metal, carton, organics (yard waste in paper bags)` and tires. Notes: "Proof of Philly residency required. No construction debris."

| id | name | address | approx lat, lng |
|---|---|---|---|
| scc-port-richmond | Port Richmond SCC | 3901 Delaware Ave | 39.990, -75.087 |
| scc-strawberry-mansion | Strawberry Mansion SCC | 2601 W Glenwood Ave | 39.995, -75.175 |
| scc-west-philly | West Philadelphia SCC | 5100 Grays Ave | 39.935, -75.210 |
| scc-southwest | Southwest Philadelphia SCC | 3033 S 63rd St | 39.912, -75.228 |
| scc-northwest | Northwest Philadelphia SCC | 300 block Domino Ln (near Umbria St) | 40.037, -75.229 |
| scc-northeast | Northeast Philadelphia SCC | State Rd & Ashburner St | 40.040, -75.010 |

These addresses come from an older phila.gov page and the coordinates are approximate. **Have your agent verify them** (phila.gov "Find a sanitation convenience center") and correct lat/lng from the address (e.g. via openstreetmap.org search) if you have 10 minutes. Don't block on it.

**Add 6–12 more** so filters feel rich. Have your agent look up real Philly spots and use their real addresses; if you can't verify one in time, label it `(sample)` in its name:
- `type: 'event'`: "Household Hazardous Waste Collection Event" (city runs several per year; link phila.gov; `accepts: ['hazardous', 'batteries', 'electronics']`, hours "See phila.gov for 2026 dates").
- `type: 'retailer'`: a big-box electronics store's in-store e-waste/battery take-back, a home-improvement store's rechargeable-battery drop box, grocery stores' plastic-bag bins (`plastic-film`), a big-chain store's front-of-store recycling station. Only list the materials you actually verified it takes.
- `type: 'nonprofit'`: clothing/textile donation (`textiles`), a creative-reuse or furniture-donation org (`bulky`), a community compost drop-off (`organics`).

## API behavior
- `getDropoffsFor(category)`: locations whose `accepts` includes `category`, city centers first. Category aliases: `plastic-film` also matches retailer bag bins; `styrofoam` returns `[]` (Philly: trash).
- `DropoffMiniList`: up to `limit` (default 2) compact `DropoffCard`s (name, type icon, address, hours, chevron → `/dropoff/:id`). Empty state: "No special drop-off needed. Check the Philly Rules tab." Must look good inside P3's result card (no outer page padding, no header).

## UI
**`/dropoff`**
- `PageHeader` "Drop it off right" / "Philly spots for the stuff your bin can't take".
- Read `?category=` from the URL (P3 links here with it) to preselect the filter.
- `CategoryFilter`: horizontal scroll chips with emoji: All, 🔌 Electronics, 🔋 Batteries, 🛋️ Bulky, ☣️ Hazardous, 🛍️ Plastic bags, 👕 Textiles, 🍂 Organics, ♻️ Recyclables.
- Tabs: **Map** (Leaflet map, height ~55vh, centered on Philly `[39.9526, -75.1652]`, zoom 11; `CircleMarker`s colored by `type`, popup with name + "Details" link) and **List** (cards below map or in a separate tab).
- **Philly Rules** tab (`PhillyRules`): two columns "✅ Blue bin YES" / "❌ Blue bin NO" from `PHILLY_CURBSIDE_YES/NO`, plus 3 pro tips: "Loose, never bagged", "Caps ON plastic bottles", "Only #1, #2, #5 plastics: check the triangle".
- Optional: "Use my location" button → `navigator.geolocation` → sort the list by distance (haversine), show "2.3 mi". If denied, ignore silently.

**`/dropoff/:id`**
- Name, type pill, address (link to Google Maps directions `https://www.google.com/maps/dir/?api=1&destination=<encoded address>`), hours, notes, accepted categories as emoji chips, small map.
- `CheckInButton`: "📍 I dropped stuff off here" → optional quick picker "What did you drop?" (category chips) → `awardPoints('DROPOFF_CHECKIN', { refId: id, label: \`Dropped off at ${name}\`, category })`. Then show "✓ Checked in today". The game module handles de-dup, the toast, and level-up confetti.

## Demo path to make bulletproof
Map tab loads fast with markers → tap Port Richmond SCC → detail → "I dropped stuff off here" → pick Electronics → **+50 and level-up confetti** (from P5).
Also check that `/sort` → "hair dryer" shows your mini list correctly after merge.

## When done
- `npm run build` passes; push `p4-dropoff`.
- Write `docs/status/P4.md`: which locations are verified vs sample, known bugs, exact demo clicks.
