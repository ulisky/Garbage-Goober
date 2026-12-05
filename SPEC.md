# EcoQuest: Product Spec (working name)

> Gamified recycling for Philadelphians. Shop smarter, sort right, drop off properly, and earn real-feeling rewards for it.
> Hackathon scope: **2 hours of build time, 5 people, 1 demo.** Everything below is tagged **MVP** (must be in the demo) or **Stretch** (only if MVP is done).

---

## 1. Problem and audience

- In cities where recycling isn't enforced, like **Philadelphia**, people want to do the right thing but don't know the rules. Philly curbside only takes plastics **#1, #2, and #5**, and "not everything with a recycling symbol is accepted." Electronics, batteries, and bulk items have to go to special drop-offs.
- **Target users:** eco-curious shoppers and renters in Philly (students, young professionals) who are willing to recycle if it's easy, clear, and a bit fun.
- **Insight:** the decision happens at two moments: **at the shelf** (what I buy) and **at the bin** (how I get rid of it). EcoQuest covers both and adds a game loop so people keep coming back.

## 2. Core loop

```
Shop (scan a product) ──► see recyclability % ──► pick a greener swap ──► +points
Sort (describe/photo trash) ──► category + method + Philly drop-off ──► +points
Drop off (check in at a center) ──► +big points
Points ──► levels, badges, streaks, neighborhood leaderboard ──► redeem rewards
```

## 3. Features

### 3.1 Shop Scanner: "Is this recyclable?" (MVP)
- Scan a barcode with the phone camera, type it in, or tap a **demo product** chip (the camera is unreliable on stage, so demo chips are the safety net).
- Show a **product card**: name, brand, image, **Recyclability score 0–100%**, letter grade A–F, and a **packaging breakdown** (e.g. bottle PET #1 ✅, cap PP #5 ✅, label film ❌).
- **Recyclability % formula** (deterministic, explainable): sum of `weightPct` of the packaging parts that are recyclable in Philly curbside. Grade: A ≥ 90, B ≥ 70, C ≥ 50, D ≥ 30, else F.
- Data: seed `products.json` (~15 items) first, then optionally **Open Food Facts** public API (no key) for unknown barcodes, mapped to an estimate.
- +5 pts per unique product scanned per day.

### 3.2 Greener Alternatives at big chains (MVP)
- "I'm shopping at: **Target / Walmart / Other**" selector, remembered for the session.
- For the scanned product, list up to 3 alternatives from the same category, **available at that store**, with a higher recyclability %. Show the % gain ("+45% more recyclable") and the price difference.
- Button **"I'll buy this instead"** gives +20 pts (the eco-swap).
- Data: `alternatives` come from the same seed products, filtered by `categoryTags` + `stores`. No real retailer APIs.

### 3.3 Trash Sorter: describe it or snap it (MVP)
- Text box: "hair dryer without battery", "greasy pizza box", "AA batteries".
- **Photo identification** (MVP if time, else Stretch): upload or take a photo; an LLM vision call identifies the item.
- Output **SortResult**: item name, material category, disposal method (curbside / drop-off / special event / retailer take-back / donate / compost / trash), step-by-step prep ("remove cord", "rinse and dry, cap on"), warnings ("never put lithium batteries in the bin: fire risk"), and the **nearest matching Philly drop-offs**.
- Always works offline: if no API key or the call fails, a **keyword rules engine** with ~40 common items answers instead (`source: "mock"`).
- +10 pts per text sort, +15 per photo sort.

### 3.4 Philly Drop-off Finder (MVP)
- Map (Leaflet + OpenStreetMap, no key) and list of drop-off locations, filterable by category (electronics, batteries, bulk, paint, textiles, plastic bags...).
- Seeded with the city's **6 Sanitation Convenience Centers** (Mon–Sat 8am–6pm; accept e-waste, rechargeable/lithium batteries, fluorescent bulbs, tires, bulk, latex paint solidified, mattresses, recyclables, yard waste in paper bags; proof of Philly residency required) plus retailer take-backs and donation spots.
- **"Philly Rules" cheat sheet** tab: what goes in the curbside bin, what doesn't.
- **Check-in**: "I dropped stuff off here" (optional photo) gives +50 pts. Honor system for the demo.

### 3.5 Gamification (MVP)
- **Points** for every action (table in CONTRACTS.md §5), shown as an animated toast plus confetti on level-up.
- **Levels:** Seedling (0) → Sprout (100) → Sapling (300) → Oak (600) → Forest Guardian (1000).
- **Streaks:** consecutive days with at least one action; streak flame on the home screen.
- **Badges** (8): First Scan, Swap Star (3 swaps), Sorting Hat (5 sorts), Shutterbug (first photo sort), Battery Hero (sort or drop off batteries), E-Waste Warrior (electronics drop-off), On Fire (3-day streak), Philly Phlipper (all 3 feature types used).
- **Neighborhood leaderboard:** you vs seeded neighbors, plus a "Neighborhood Cup" (Fishtown vs South Philly vs West Philly vs Kensington...). This is the Philly community hook.
- **Rewards store:** mock catalog (movie ticket, coffee coupon, tote bag merch, zero-waste shop discount, plant a tree donation). Redeem deducts points and shows a coupon code + QR.
- **Daily challenge** card ("Drop off one item today: +25 bonus"). Chosen so it fires together with the drop-off check-in in the demo.

### 3.6 Home dashboard (MVP)
- Greeting, points, level progress bar, streak, daily challenge, three big action cards (Scan, Sort, Drop off), recent activity feed.

### 3.7 Stretch ideas (only after MVP is merged)
- "Bin or Not?" 5-question quiz for points.
- Impact stats ("you diverted ~2.3 kg from landfill, ≈ X kWh saved").
- Share card image of your badge.
- Pickup-day reminder by address.
- Real geolocation sort by distance.

## 4. Non-goals for the hackathon
- Real accounts or backend: everything is local (localStorage). One demo user.
- Real retailer APIs or real reward redemption.
- Exhaustive product database.

## 5. Tech choices (fixed: do not change)
- **Vite + React 18 + TypeScript + Tailwind CSS + react-router-dom v6**, a single web app, mobile-first (demo in a phone-sized browser window or on a phone).
- State: **zustand** with `persist` (localStorage) for game state.
- Libraries pre-installed by P1: `react-router-dom zustand lucide-react html5-qrcode leaflet react-leaflet canvas-confetti qrcode.react clsx` (+ `@types/leaflet @types/canvas-confetti`).
- AI: browser-side `fetch` to OpenAI **or** Anthropic, picked by env var; **mock rules engine fallback always on**. Keys live only in `.env.local` (never committed). Fine for a demo, not for production.
- Deploy: Vercel or Netlify from `main` (P1), or just run `npm run dev` on the demo laptop.

## 6. Philly reference data (verified Dec 2026 from phila.gov)
- Curbside accepted: paper (not shredded), cardboard (flattened, grease-free; clean pizza boxes OK), cartons, glass bottles and jars, metal cans, empty aerosol and paint cans, aluminum trays, **plastics #1, #2, #5 only** (empty, rinse, dry, **caps stay on**). Put recyclables **loose**, never bagged.
- Curbside NOT accepted: plastic bags, bagged recycling, food-soiled items, disposable plates and takeout containers, Styrofoam, batteries, electronics, needles, hangers, tissues and napkins, pots and pans, ceramics, wood, shredded paper.
- Sanitation Convenience Centers (6), Mon–Sat 8am–6pm, proof of residency: Port Richmond (3901 Delaware Ave), Strawberry Mansion (2601 W Glenwood Ave), West Philly (5100 Grays Ave), Southwest (3033 S 63rd St), Northwest (300 block Domino Ln near Umbria St), Northeast (State Rd & Ashburner St). The address list comes from an older city page, so P4 re-checks it.
- Household Hazardous Waste: periodic city collection events; dates announced yearly on phila.gov.
- Sources: [phila.gov What to recycle](https://phila.gov/programs/recycling-program/what-to-recycle/), [Sanitation convenience centers](https://www.phila.gov/services/trash-recycling-city-upkeep/residential-trash-and-recycling/find-a-sanitation-convenience-center-to-drop-off-trash-or-recycling/), [center addresses](https://www.phila.gov/news/department-of-streets/sanitation-convenience-centers/).
