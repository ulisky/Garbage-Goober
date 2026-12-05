# Handoff P4: Drop-off Finder (works in any city)

> Paste this whole file into your AI coding agent (Claude / ChatGPT / Codex). Also give it `docs/SPEC.md` and `docs/CONTRACTS.md` from the repo.

## Your mission
Show users **where to take the stuff their bin can't take** (electronics, batteries, clothes, glass, plastic bags...), **wherever they are**. Use the user's location (or a typed city/address), pull real recycling points from **OpenStreetMap** (free, no API key, worldwide), filter by material, show them on a map and list sorted by distance, and let users **check in for points**. Also ship a small reusable component the Sort feature embeds.

Philadelphia is the **demo city**: if location or the network fails on stage, fall back to a bundled Philly seed list so the demo never breaks.

## Hard rules for the agent
- Work on branch `p4-dropoff`. **Only create or edit files under `src/features/dropoff/`.**
- Keep default exports of `DropoffPage.tsx` (`/dropoff`) and `DropoffDetailPage.tsx` (`/dropoff/:id`).
- Keep the exact API in `src/features/dropoff/api.ts` (P3 depends on it, see CONTRACTS.md §5.3):
  ```ts
  export async function findDropoffs(q: DropoffQuery): Promise<DropoffLocation[]>; // never throws
  export async function getDropoff(id: string): Promise<DropoffLocation | undefined>;
  export function DropoffMiniList(props: { category: MaterialCategory; limit?: number }): JSX.Element;
  ```
- Types from `@/shared/types` (`DropoffLocation`, `DropoffQuery`, `MaterialCategory`, `LatLng`). Don't redefine.
- Points: `import { awardPoints } from '@/game'`. UI from `@/shared/ui`. Tailwind only.
- Map: `react-leaflet` + OSM tiles (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png` with attribution). Leaflet CSS is imported by P1. No new npm packages, no API keys.
- Wait for P1's scaffold (~minute 15). Until then, write the Overpass query + tag mapping and the seed file, and test the query at https://overpass-turbo.eu.

## Files to create
```
src/features/dropoff/
  api.ts                     // public API (above)
  lib/overpass.ts            // build query, fetch, map OSM elements -> DropoffLocation
  lib/categoryTags.ts        // MaterialCategory <-> OSM recycling:* tags
  lib/geo.ts                 // haversine distance, geolocation helper, Nominatim geocode
  lib/useUserLocation.ts     // hook: GPS -> typed place -> demo city fallback
  lib/cache.ts               // in-memory Map<id, DropoffLocation>
  data/seed-philadelphia.json// demo fallback (6–10 locations)
  DropoffPage.tsx
  DropoffDetailPage.tsx
  components/LocationBar.tsx
  components/CategoryFilter.tsx
  components/DropoffMap.tsx
  components/DropoffCard.tsx
  components/CheckInButton.tsx
```

## Location (`useUserLocation`)
Order: 1) `navigator.geolocation` (5s timeout) → 2) the place the user types in `LocationBar` ("Search a city or address"), geocoded with Nominatim `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=<encoded>` (fair use: debounce, only on submit) → 3) demo city: Philadelphia `{ lat: 39.9526, lng: -75.1652 }`. Show the current source: "📍 Near you", "📍 Near Austin, TX", or "📍 Demo city: Philadelphia". Remember the last location in localStorage.

## Data: OpenStreetMap via Overpass
POST `https://overpass-api.de/api/interpreter` with body `data=<query>` (form-encoded), 10s timeout via `AbortController`:
```
[out:json][timeout:10];
(
  nwr["amenity"="recycling"](around:{radiusM},{lat},{lng});
  nwr["amenity"="waste_transfer_station"](around:{radiusM},{lat},{lng});
  nwr["shop"~"second_hand|charity"](around:{radiusM},{lat},{lng});
);
out center 80;
```
Default radius 8 km; if fewer than 3 results for a category, retry once at 20 km.

**Tag mapping (`categoryTags.ts`)**, material → OSM tags that mean "accepted":
| MaterialCategory | OSM tags (`=yes`) |
|---|---|
| electronics | `recycling:electrical_appliances`, `recycling:small_appliances`, `recycling:computers`, `recycling:mobile_phones`, `recycling:electrical_items` |
| batteries | `recycling:batteries`, `recycling:car_batteries` |
| textiles | `recycling:clothes`, `recycling:shoes`, plus any `shop=second_hand/charity` |
| glass | `recycling:glass`, `recycling:glass_bottles` |
| metal | `recycling:cans`, `recycling:scrap_metal` |
| paper / cardboard | `recycling:paper`, `recycling:cardboard` |
| plastic | `recycling:plastic`, `recycling:plastic_bottles`, `recycling:plastic_packaging` |
| plastic-film | `recycling:plastic_bags` |
| hazardous | `recycling:low_energy_bulbs`, `recycling:paint`, `recycling:hazardous_waste`, `recycling:oil` |
| organics | `recycling:organic`, `recycling:green_waste` |
| bulky | `recycling:furniture`, `recycling:tyres`, `amenity=waste_transfer_station` |

**Mapping an element → `DropoffLocation`:** `id = osm-<type>-<id>`; name = `name` tag, else "Recycling point" / "Recycling center" from `recycling_type`; `type`: `recycling_type=centre` or transfer station → `center`, `container` → `container`, shops → `donation`; address from `addr:housenumber addr:street, addr:city` (may be missing); `hours` = `opening_hours` (may be missing); `accepts` from the table; `lat/lng` from `lat/lon` or `center`; `distanceKm` by haversine; `source: 'osm'`. Put every result in the cache so `getDropoff(id)` works on the detail page; on a cache miss, fetch the single element by id from Overpass.

**`findDropoffs(q)`:** fetch → map → filter by `q.category` (if given) → sort by distance → return. **On any failure or zero results, return the seed list** filtered the same way (and the page shows a small "Showing demo data" note). Never throw.
OSM coverage varies a lot by city and big city-run centers are often untagged, so **when the location is within 30 km of Philadelphia, always merge the seed list into the OSM results** (drop OSM points within 100 m of a seed point). Check the Philly results in overpass-turbo in the first 15 minutes so you know what the demo will show.

## Seed fallback (`data/seed-philadelphia.json`), `source: 'seed'`
Philadelphia's 6 Sanitation Convenience Centers (Mon–Sat 8am–6pm, proof of residency). They take electronics, rechargeable/lithium/lead-acid batteries, fluorescent bulbs, tires, bulk items and mattresses, solidified latex paint, regular recyclables, and yard waste in paper bags. Addresses come from an older phila.gov page; coordinates are approximate:
| id | name | address | lat, lng |
|---|---|---|---|
| seed-port-richmond | Port Richmond Sanitation Center | 3901 Delaware Ave | 39.990, -75.087 |
| seed-strawberry-mansion | Strawberry Mansion Sanitation Center | 2601 W Glenwood Ave | 39.995, -75.175 |
| seed-west-philly | West Philadelphia Sanitation Center | 5100 Grays Ave | 39.935, -75.210 |
| seed-southwest | Southwest Philadelphia Sanitation Center | 3033 S 63rd St | 39.912, -75.228 |
| seed-northwest | Northwest Philadelphia Sanitation Center | 300 block Domino Ln | 40.037, -75.229 |
| seed-northeast | Northeast Philadelphia Sanitation Center | State Rd & Ashburner St | 40.040, -75.010 |
Add 2–4 more (clothing donation, a retailer battery/bag drop-off) only if you can verify them, else skip.

## UI
**`/dropoff`**
- `PageHeader` "Drop it off right" / "Recycling spots near you".
- `LocationBar`: current location label + "Use my location" + a search box.
- Read `?category=` from the URL (P3 links here with it) to preselect the filter.
- `CategoryFilter`: horizontal chips with emoji: All, 🔌 Electronics, 🔋 Batteries, 👕 Clothes, 🍾 Glass, 🛍️ Plastic bags, ☣️ Hazardous, 🛋️ Bulky, 🍂 Organics.
- Map (about 50vh, centered on the location, a blue dot for the user, `CircleMarker`s colored by `type`: center emerald, container sky, donation pink; popup with name + "Details") and a list of `DropoffCard`s below (name, type icon, accepted-material emoji, distance "1.2 km", hours if known).
- Loading skeleton while fetching. Empty state: "Nothing tagged nearby for this material. Try a bigger area or check your city's website."

**`/dropoff/:id`**
- Name, type pill, address (or coordinates), hours, accepted materials as chips, small map, **Directions** link `https://www.google.com/maps/dir/?api=1&destination=<lat>,<lng>`, an "OpenStreetMap" source line (for OSM results, a link to `https://www.openstreetmap.org/<type>/<id>`).
- `CheckInButton`: "📍 I dropped stuff off here" → pick what you dropped (category chips) → `awardPoints('DROPOFF_CHECKIN', { refId: id, label: \`Dropped off at ${name}\`, category })` → "✓ Checked in today". The game module handles de-dup, toasts and level-up confetti.

**`DropoffMiniList`** (embedded in P3's sort result): uses `useUserLocation` + `findDropoffs({ category, limit })`, shows up to `limit` (default 2) compact cards with distance, links to `/dropoff/:id`, and a "See all on map" link to `/dropoff?category=<category>`. Small loading state. No page padding or header.

## Demo path to make bulletproof
On the demo laptop, location is Philadelphia (allow GPS or type "Philadelphia"). Map loads with markers → filter 🔌 Electronics → tap a sanitation center → "I dropped stuff off here" → Electronics → **+50 and level-up confetti** (from P5). Then **turn off Wi-Fi and reload** to check that the seed fallback still shows locations. Also check that `/sort` → "hair dryer" shows your mini list after merge.

## When done
- `npm run build` passes; push `p4-dropoff`.
- Write `docs/status/P4.md`: what works, whether OSM results showed up for the demo city, known bugs, exact demo clicks.
