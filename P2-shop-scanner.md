# Handoff P2: Shop Scanner & Greener Alternatives

> Paste this whole file into your AI coding agent (Claude / ChatGPT / Codex). Also give it `docs/SPEC.md` and `docs/CONTRACTS.md` from the repo.

## Your mission
When a user is shopping, they scan or pick a product and instantly see **how recyclable it is in Philly (0–100%)**, a letter grade, what each packaging part is, and **up to 3 greener alternatives sold at the store they're in (Target / Walmart)**. Choosing an alternative earns points.

## Hard rules for the agent
- Work on branch `p2-shop`. **Only create or edit files under `src/features/shop/`.**
- Keep the default exports of `src/features/shop/ShopPage.tsx` and `src/features/shop/ProductPage.tsx` (routes `/shop` and `/shop/:barcode` are already wired by P1).
- Use types from `@/shared/types` (`Product`, `PackagingPart`, `StoreChain`): **don't redefine them**. Use `PHILLY_CURBSIDE_RESIN_CODES` from `@/shared/philly`.
- UI primitives from `@/shared/ui` (`Card`, `Button`, `Pill`, `PageHeader`, `GradeBadge`, `ProgressBar`). Tailwind only.
- Points: `import { awardPoints } from '@/game'`. Don't build your own toast.
- No new npm packages. `html5-qrcode` is already installed.
- Wait for P1's scaffold (~minute 15) before touching the repo. Until then, write the seed data.

## Files to create
```
src/features/shop/
  ShopPage.tsx          // /shop
  ProductPage.tsx       // /shop/:barcode
  data/products.json    // ~15 seed products
  lib/recyclability.ts  // computeRecyclability, gradeFor
  lib/catalog.ts        // lookupProduct, getAlternatives
  lib/openFoodFacts.ts  // optional live lookup
  components/BarcodeScanner.tsx
  components/StorePicker.tsx
  components/ScoreRing.tsx
  components/PackagingBreakdown.tsx
  components/AlternativeCard.tsx
  storeChoice.ts        // tiny zustand or localStorage helper for selected store
```

## Logic
**`computeRecyclability(parts: PackagingPart[]): number`**: sum of `weightPct` where `recyclableInPhilly`, rounded, clamped 0–100.
**`gradeFor(pct)`**: A ≥ 90, B ≥ 70, C ≥ 50, D ≥ 30, else F.
When building seed data, derive `recyclableInPhilly` from Philly rules: plastics only if `resinCode` in [1,2,5]; paper/cardboard/carton/glass/aluminum/steel = true; films, multilayer pouches, Styrofoam (#6), #3, #4, #7 = false. At load time, recompute `recyclabilityPct` and `grade` from parts so data can't drift.

**`lookupProduct(barcode): Promise<Product | null>`**
1. Seed JSON match → return.
2. Else (optional) Open Food Facts: `GET https://world.openfoodfacts.org/api/v2/product/{barcode}.json?fields=product_name,brands,image_front_small_url,packaging_tags,packaging,categories_tags` (no key, CORS OK). Map packaging tags to rough parts (e.g. `en:plastic-bottle` → PET bottle 85%, `en:plastic-cap` → PP cap 10%, unknown → label 5% not recyclable). `source: 'openfoodfacts'`, `stores: ['other']`. Wrap in try/catch with a 4s timeout; on failure return null.
3. null → show "We don't know this one yet. Try Sort to describe it" with a link to `/sort`.

**`getAlternatives(product, store): Product[]`**: other seed products sharing at least one `categoryTag`, whose `stores` include the selected store (or any store if `other`), with `recyclabilityPct > product.recyclabilityPct`; sort by pct desc; take 3.

## Seed data (`data/products.json`)
~15 products in **pairs/trios that make good swaps**, sold at `target` and/or `walmart`. Use `DEMO-001`-style barcodes, **plus 2–3 real products your team physically has**: scan their real barcode and add them so the live camera demo works. Suggested set:
| Category tag | "Bad" product (low %) | Better swaps |
|---|---|---|
| `water` | Water in a #1 bottle with shrink-film multipack (~80%) | Aluminum-can water (~98%), boxed water carton (~90%) |
| `coffee` | Plastic/foil coffee pods (~5%) | Ground coffee in steel can (~95%), paper-bag coffee (~70%) |
| `chips` | Multilayer chip bag (0%) | Chips in a paper canister (~60%) |
| `laundry` | Laundry pods in #7 tub (~10%) | Powder in cardboard box (~95%), detergent in #2 jug (~95%) |
| `shampoo` | Shampoo in #3/#7 bottle (~15%) | Shampoo bar in paper (~100%), #2 bottle (~90%) |
| `yogurt` | Yogurt in #6 PS cups (~0%) | #5 PP tub (~95%), glass jar (~95%) |
| `paper-towels` | Plastic-film wrapped rolls (~85%) | Paper-wrapped rolls (~100%) |
Use generic but realistic names (e.g. "SparkleSpring Water 24pk"). Add `price` and a one-line `tip` (e.g. "Keep the cap ON, Philly takes #5 caps").

## UI
**`/shop` (ShopPage)**
- `PageHeader` "Shop smarter", subtitle "Scan before you buy".
- `StorePicker`: three chips 🎯 Target / 🛒 Walmart / 🏪 Other; persist selection in localStorage.
- Scan area: "Start camera" button → `BarcodeScanner` (html5-qrcode `Html5QrcodeScanner` or `Html5Qrcode` in a div, EAN-13/UPC-A formats); on decode → `navigate('/shop/' + code)`; stop the camera on unmount. Handle permission denied gracefully.
- Manual input: barcode text field + "Look up".
- **Demo products**: a row of 4–6 tappable chips for the "bad" products. This is the stage-safe path.

**`/shop/:barcode` (ProductPage)**
- Product image (or a big category emoji fallback), name, brand, price.
- `ScoreRing`: big circular % (SVG), colored by grade (A emerald → F rose), with `GradeBadge`.
- `PackagingBreakdown`: list each part with material, resin code badge (e.g. "♳ PET #1"), weight %, ✅ / ❌ "Philly curbside".
- Tip callout.
- **"Better at Target"** section: `AlternativeCard`s showing name, %, "+X% more recyclable", price diff, and **"I'll buy this instead"** → `awardPoints('CHOOSE_ALTERNATIVE', { refId: alt.barcode, label: \`Swapped to ${alt.name}\` })`, then the button turns to "✓ Swapped!". If no alternatives: "This is already a top pick 🌟".
- On load of a found product: `awardPoints('SCAN_PRODUCT', { refId: barcode, label: \`Scanned ${name}\` })` once (guard against React StrictMode double effects with a ref).

## Demo path to make bulletproof
Store = Target → tap the coffee pods chip → **5%, F** → alternatives show steel-can coffee **95%, A** → "I'll buy this instead" → +20 toast.

## When done
- `npm run build` passes on your branch; push `p2-shop`.
- Write `docs/status/P2.md`: what works, what's mocked, which real barcodes are in the seed, known bugs, the exact demo clicks.
