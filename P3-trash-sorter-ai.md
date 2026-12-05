# Handoff P3: Trash Sorter (text + photo) & AI Service

> Paste this whole file into your AI coding agent (Claude / ChatGPT / Codex). Also give it `docs/SPEC.md` and `docs/CONTRACTS.md` from the repo.

## Your mission
A user describes an item ("hair dryer without battery", "greasy pizza box") **or snaps a photo**, and the app tells them **what category it is, how to dispose of it in Philadelphia, how to prep it, and where to take it**. It must work on stage even with no internet or API key (mock rules engine fallback).

## Hard rules for the agent
- Work on branch `p3-sort`. **Only create or edit files under `src/features/sort/` and `src/services/ai/`.**
- Keep the default export of `src/features/sort/SortPage.tsx` (route `/sort` is wired by P1).
- Keep the exact API in `src/services/ai/index.ts`: `classifyItem(input: SortInput): Promise<SortResult>` (**never throws**) and `isAiEnabled(): boolean`.
- Types from `@/shared/types` (`SortInput`, `SortResult`, `MaterialCategory`, `DisposalMethod`); Philly lists from `@/shared/philly`. Don't redefine.
- Drop-off spots: `import { DropoffMiniList } from '@/features/dropoff/api'` (owned by P4; a stub exists until P4 merges). Don't build your own location list.
- Points: `import { awardPoints } from '@/game'`.
- UI from `@/shared/ui`, Tailwind only, no new npm packages. API calls with plain `fetch`.
- Wait for P1's scaffold (~minute 15). Until then, write the mock rules table and the prompt.

## Files to create
```
src/services/ai/
  index.ts         // classifyItem, isAiEnabled (public API)
  providers.ts     // callOpenAI, callAnthropic
  prompt.ts        // system prompt + JSON schema text
  mockRules.ts     // keyword rules engine (offline fallback)
  normalize.ts     // validate/coerce LLM JSON into SortResult
src/features/sort/
  SortPage.tsx
  components/DescribeInput.tsx
  components/PhotoInput.tsx       // <input type="file" accept="image/*" capture="environment">
  components/SortResultCard.tsx
  components/ExampleChips.tsx
  lib/resizeImage.ts              // downscale to max 768px JPEG before sending
```

## AI service
**Env** (`import.meta.env`): `VITE_AI_PROVIDER` = `openai | anthropic | mock` (default mock), `VITE_AI_KEY`, `VITE_AI_MODEL` (optional).
`isAiEnabled()` = provider isn't `mock` and a key is present.

**`classifyItem(input)`**
1. If AI is enabled: call the provider with a 12s timeout (`AbortController`). Parse JSON → `normalize()` → `source: 'ai'`.
2. On any error, invalid JSON, or AI disabled: `mockRules(input.text ?? '')` → `source: 'mock'`. For a photo with no AI, return a friendly result asking the user to describe it in text (category `landfill`, confidence 0.2), or match the image filename if available.

**Providers** (browser-side fetch; fine for a demo, the key is visible in the bundle so use a throwaway key with a spend cap):
- **OpenAI**: `POST https://api.openai.com/v1/chat/completions`, header `Authorization: Bearer KEY`, a current small vision-capable model (check OpenAI docs for the current name; let `VITE_AI_MODEL` override), `response_format: { type: 'json_object' }`, messages = system prompt + user content `[{type:'text', text}, {type:'image_url', image_url:{url: dataUrl}}]`.
- **Anthropic**: `POST https://api.anthropic.com/v1/messages`, headers `x-api-key`, `anthropic-version: 2023-06-01`, `anthropic-dangerous-direct-browser-access: true`, `content-type: application/json`. Default model `claude-haiku-5-5` (override via env). Image block: `{type:'image', source:{type:'base64', media_type:'image/jpeg', data: <base64 without prefix>}}`. Ask for JSON only and extract the first `{...}` from the text.

**Prompt (`prompt.ts`)**, essentials:
> You are a Philadelphia recycling expert. Given an item description and/or photo, return ONLY JSON matching: `{ itemName, category, method, confidence, summary, steps[], warnings[] }`.
> `category` ∈ (paste the MaterialCategory list). `method` ∈ (paste the DisposalMethod list).
> Philly curbside rules: (paste PHILLY_CURBSIDE_YES and PHILLY_CURBSIDE_NO). Plastics only #1, #2, #5, caps on, loose not bagged.
> Electronics, rechargeable/lithium batteries, fluorescent bulbs, tires, mattresses, bulk items, solidified latex paint → `dropoff` (Sanitation Convenience Centers, Mon–Sat 8–6, proof of residency). Oil paint, chemicals, pesticides → `special-event` (Household Hazardous Waste events). Plastic bags/film → `retailer-takeback`. Usable clothing/furniture → `donate`. Food scraps → `compost` (or `trash` if no compost). Keep `summary` to one friendly sentence, `steps` 2–4 short imperative lines.
Build the lists from the shared constants so they can't drift.

**`normalize()`**: coerce unknown category → `landfill`, unknown method → `trash`, clamp confidence 0–1, default arrays, trim strings.

## Mock rules engine (`mockRules.ts`), must be good, it's the stage fallback
An ordered array of `{ keywords: string[], result: Omit<SortResult,'source'> }`, first match wins, case-insensitive. Cover **at least 40 items**, including all of these:
hair dryer / toaster / phone / laptop / charger / cable / TV (→ electronics, dropoff, "remove batteries first"); AA/AAA alkaline (→ batteries, trash in PA is allowed but recommend retailer battery drop-off) vs lithium / rechargeable / vape (→ batteries, dropoff, warning: fire risk, tape terminals); pizza box (clean → cardboard curbside; greasy → tear off clean lid, greasy part trash); plastic bag / bubble wrap / film (→ plastic-film, retailer-takeback); styrofoam / takeout clamshell (→ trash); water bottle, milk jug, yogurt #5 tub (→ curbside, caps on); #3/#4/#6/#7 plastics (→ trash); glass jar, wine bottle (→ curbside); aluminum can, foil tray (→ curbside); juice/milk carton (→ curbside); cardboard box (flatten); paper, mail, magazine (curbside), shredded paper (→ trash or compost); clothes, shoes (→ donate / textiles); mattress, couch (→ bulky, dropoff); tires; paint (latex → solidify, dropoff; oil → special-event); light bulb (CFL/fluorescent → dropoff; LED/incandescent → trash); coffee cup (→ trash, lid #5 curbside); food scraps (→ compost); napkins/tissues (→ trash/compost); needles (→ trash in a sealed hard container); hangers (→ trash or return to dry cleaner); pots & pans (→ metal, dropoff); propane tank (→ special-event).
No match → generic "Not sure: when in doubt, throw it out (contamination ruins whole bins)" with category `landfill`, confidence 0.3.

## UI (`/sort`)
- `PageHeader` "What's this trash?" + a small pill "AI on ✨" / "Offline mode" from `isAiEnabled()`.
- Two tabs or side-by-side: **Describe** (textarea + "Sort it" button) and **Snap** (camera/file input with preview).
- `ExampleChips`: "hair dryer without battery", "greasy pizza box", "AA batteries", "plastic grocery bag", "yogurt cup #5", "old t-shirt". Tap = fill + submit.
- Loading state with a fun line ("Consulting the recycling oracle... ♻️").
- **`SortResultCard`**: big category emoji + item name, method badge (colored: curbside emerald, dropoff sky, special-event amber, takeback violet, donate pink, compost lime, trash slate), summary sentence, numbered `steps`, `warnings` in a rose callout, confidence bar, tiny "via AI" / "via offline guide".
  - If method ∈ `dropoff | special-event | retailer-takeback`: section "Where in Philly" → `<DropoffMiniList category={result.category} />` + link "See all on map" → `/dropoff?category=<category>`.
  - If method = `curbside`: a "Philly blue bin ✅" callout: "Loose, not bagged. Caps on."
- Award once per result: photo → `awardPoints('PHOTO_SORT', { refId: itemName, label: \`Photo-sorted ${itemName}\`, category })`, text → `awardPoints('SORT_ITEM', { ... })`.
- Keep a short "Recently sorted" list in component state (or sessionStorage).

## Demo path to make bulletproof
1. Tap "hair dryer without battery" → electronics → dropoff → mini list of a Sanitation Convenience Center → +10.
2. Upload a pre-saved photo of a battery or pizza box → correct result → +15. **Test this with the real key before the demo**, and also test with the key removed (mock path).

## When done
- `npm run build` passes on your branch; push `p3-sort`.
- Write `docs/status/P3.md`: provider/model used, how to set the key, which inputs are mock-covered, known bugs, exact demo clicks.
