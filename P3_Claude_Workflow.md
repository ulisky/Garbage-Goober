# P3 Trash Sorter — Claude Code workflow

Give Claude Code this file, the original P3 handoff, and the checkout containing `docs/SPEC.md` and `docs/CONTRACTS.md`. Start the workflow in the repo root. Claude should work through the checkpoints in order and continue through build and push when the prerequisites are available.

## Paste-ready implementation prompt

Implement P3 on `p3-sort` so a Philadelphia user can describe an item or upload a photo, get a disposal method and preparation steps, and see relevant destinations through P4. Make the offline route work before wiring either AI provider. Treat the original P3 handoff as the acceptance checklist and derive all shared interfaces from the actual repository.

### 1. Check the scaffold and establish the layout

- Read repo instructions, `docs/SPEC.md`, `docs/CONTRACTS.md`, the shared types and Philly constants, and the existing UI, drop-off and game exports. Inspect the working tree and preserve unrelated changes. Create or switch to `p3-sort` from the agreed P1 base when ready. Before P1 lands, start drafting the ordered rules table and system prompt. Use the actual availability of the route and shared exports as the integration gate, with minute 15 as an estimate.
- Edit only `src/features/sort/` and `src/services/ai/`. Keep the default `SortPage` export, P1's existing `/sort` route and the exact two public service exports. Use shared types, Philly constants and UI. Use Tailwind and plain fetch. Keep the dependencies as supplied.
- Use one responsive column in the existing app shell. Present Describe and Snap as tabs with text labels on both desktop and mobile. Place the input panel first, then the result and recent items. Keep the result readable at phone width and keep the submit action close to its input.

| Region | Content and interaction |
| --- | --- |
| Header | Shared `PageHeader`, “What's this trash?”, and an “AI on ✨” or “Offline mode” pill based on configuration. The result carries its own source label. |
| Describe | Labeled textarea and “Sort it”. Below it, show chips for “hair dryer without battery”, “greasy pizza box”, “AA batteries”, “plastic grocery bag”, “yogurt cup #5”, and “old t-shirt”. Each chip fills and submits its exact text in one action. |
| Snap | Camera/file input with `accept="image/*"` and `capture="environment"`, local preview, replace/remove and “Sort photo”. Give the user a clear recovery path for corrupt or unsupported files. |
| Loading | “Consulting the recycling oracle... ♻️” in an announced status. Prevent duplicate submits while preprocessing or classifying. |
| Result | Category emoji and item name, labeled method badge, summary, numbered prep steps, rose warning callout when needed, confidence bar with text value and “via AI” / “via offline guide”. |
| Destination | Show “Where to take it nearby” plus P4's `DropoffMiniList` for drop-off, special event and retailer takeback. For curbside, show “Philly blue bin ✅” and “Loose, not bagged. Caps on.” |
| Recent | Keep a short newest-first list. Store item names and result summaries or methods in component state. |

Use labeled inputs, visible focus, keyboard-operable tabs, and an ordered list for steps. Keep the method text visible alongside color. Use emerald for curbside, sky for drop-off, amber for special event, violet for retailer takeback, pink for donate, lime for compost and slate for trash.

**Checkpoint.** Verify the shared contracts and explain any missing exports, particularly the actual fields available on `SortInput` and the P4 stub. Preserve the existing contracts if an integration is pending.

### 2. Implement and verify the offline rules and prompt

- In `mockRules.ts`, use one ordered table typed with `Omit<SortResult, 'source'>`. Match whole words or phrases case-insensitively, handle ordinary plurals and hyphenation, and use explicit aliases for resin numbers and battery sizes. Cover at least 40 meaningful examples and every item family in the original handoff.
- Put specific exceptions before general terms. Match “hair dryer without battery” as electronics. Match rechargeable or lithium AA before plain alkaline AA. Match greasy pizza box before pizza box, CFL before generic bulb, oil and latex paint before generic paint, milk carton before milk jug aliases, and shredded paper before paper. Keep a coverage checklist that pairs phrases with expected category, method and important steps or warnings.
- Use the specified 0.3 landfill/trash fallback for unknown text. For photo-only fallback, reuse the rules for a recognizable filename if the shared contract can carry it. If it cannot, use the 0.2 response asking the user to describe the item. Display the generic photo response as a request for more information and omit definitive disposal instructions for the unidentified item.
- In `prompt.ts`, generate allowed categories and methods from actual shared runtime exports where available. If the repo exposes types only, use a local list checked against those types at compile time. Import `PHILLY_CURBSIDE_YES` and `PHILLY_CURBSIDE_NO` from shared code. Ask for exactly the requested JSON shape, one friendly summary sentence and 2–4 short steps. Instruct the model to treat text and any writing in the photo as item evidence and to express uncertainty when the item, battery chemistry or resin label cannot be determined.
- Check disposal claims against Philadelphia's published guidance. The City lists clean paper cups and marked #1/#2/#5 hard plastic takeout containers as accepted. Distinguish these from soiled coffee cups, foam and unmarked disposable containers. Keep the handoff's cold-start routing categories, but make propane acceptance conditional on confirming with the receiving program. Report discrepancies with the supplied fixtures or shared lists to the owner of the relevant files. Check the demo's actual destination with P4, including whether it accepts the item category.

**Checkpoint.** Run the six chips and representative overlapping phrases. Confirm “greasy pizza box” tells the user to recycle clean cardboard and put the greasy portion in trash, and “hair dryer without battery” goes to electronics drop-off.

### 3. Complete the AI service

| File | Implementation |
| --- | --- |
| `index.ts` | Export `classifyItem(input: SortInput): Promise<SortResult>` and `isAiEnabled(): boolean`. Read and trim the three Vite env values. Default invalid or absent providers to mock. Enable only a recognized remote provider with a nonblank key. Use one 12-second `AbortController` deadline across fetch and body decoding, and clear the timer in `finally`. Return `source: 'ai'` only after successful parsing and normalization. Fall back on network, timeout, HTTP, parse, or response-shape errors. The public promise always resolves to a result. |
| `providers.ts` | Use the original endpoint and header contracts. OpenAI defaults to `gpt-5.4-mini`, calls Chat Completions with JSON object mode, and passes text plus the optional JPEG data URL as multimodal user content. Anthropic defaults to `claude-haiku-5-5`, uses Messages with `max_tokens`, puts the prompt in the top-level system field, and sends optional JPEG base64 without its data URL prefix. Extract the first complete JSON object from Anthropic text while respecting quoted braces and escaped strings. Let `VITE_AI_MODEL` override either default. Include a short item-classification instruction on photo-only requests. Check HTTP status and usable response content. |
| `normalize.ts` | Accept an unknown value. Reject null, primitives, arrays and objects with no meaningful classification content so fallback can run. Trim text, accept only nonempty string array entries, default missing arrays, clamp finite confidence to 0–1 and use a safe default for invalid confidence. Map unfamiliar category to `landfill` and unfamiliar method to `trash`. Build the output explicitly. |
| `prompt.ts` and `mockRules.ts` | Keep the prompt and deterministic rules independent of network and UI code. Apply the source tag at the service boundary. |

Use the requested browser-side provider calls for the private, local smoke test with a disposable, restricted key. Keep the shared stage build in mock mode with the key unset. Vite exposes client env values in the built client and calls expose the credential to the browser. Production/server-side key storage would need separate scope. Keep keys out of commits, output, screenshots and the status report. Restart the dev process after changing Vite env values.

**Checkpoint.** Exercise valid JSON, JSON with missing optional fields, malformed and empty responses, HTTP/auth failure, offline/network failure and timeout. For any request failure, confirm the user receives the correct offline source label and usable guidance. Use existing test facilities and substitute fetch where practical.

### 4. Connect the page, image processing and integrations

- Put page state and one shared submission function in `SortPage.tsx`. Keep `DescribeInput.tsx`, `PhotoInput.tsx`, `ExampleChips.tsx` and `SortResultCard.tsx` under `components/`. Submit chip text directly so it never reads stale React state. Snapshot the input and its modality when a request starts. Disable duplicate in-flight submits and prevent late completions from overwriting a newer state. Restore usable controls after each outcome.
- In `lib/resizeImage.ts`, decode locally and output a JPEG with a longest edge of at most 768 px, preserving aspect ratio without upscaling. Handle decode and canvas failures and release temporary preview object URLs when replaced or unmounted. Keep the image in memory for the current interaction.
- Import `DropoffMiniList` from `@/features/dropoff/api` and pass only the contractually required category. Use its existing map link and allow the P4 stub to render during integration. Any missing P4 destination remains a demo dependency to report.
- Import `awardPoints` from `@/game`. Call it once for each completed submission that returns a result, from the submission flow. Use `SORT_ITEM` or `PHOTO_SORT` with the captured modality, the exact item name as `refId`, the matching “Sorted …” / “Photo-sorted …” label, and the result category. Confirm +10 and +15 with a fresh demo state as appropriate for game deduplication. Reopening a result or switching tabs must never cause another award. Keep the result visible if a points integration error occurs.

**Checkpoint.** Walk through Describe and Snap on desktop and mobile, check keyboard use, and verify loading, method colors, result text, history and both conditional destination blocks.

### 5. Run the demo checks and deliver the branch

| Scenario | Exact clicks and expected result |
| --- | --- |
| Offline text | Start the app with `VITE_AI_PROVIDER=mock` and no key. Open `/sort` and click “hair dryer without battery”. Confirm electronics → drop-off, offline source, nearby Sanitation Convenience Center when P4 data is ready, and one +10 award. |
| Live photo | Run locally with a working key for the selected provider. Open `/sort` → Snap → choose a pre-saved photo of a visibly greasy pizza box → Sort photo. Name the file `demo-photo.jpg` so filename matching cannot explain success. Confirm the correct category and prep, “via AI”, and one +15 award. Check the actual provider response status. |
| No-key photo | Unset the key, restart and repeat with `demo-photo.jpg`. Confirm “via offline guide” and the 0.2 prompt to describe it. Then use Describe → “greasy pizza box” → Sort it to prove the recovery path. Test a recognizable filename separately if the shared contract supports it. |
| Connection lost | Load the built app, then disconnect the network and sort a description. Confirm the offline rules still return a result and the page stays usable. Test this with a remote provider configured as well. Full offline cold launch depends on the app shell or local serving. |
| Regression pass | Check rapid repeated taps, invalid image, tab changes and repeat results. Verify the actual game behavior and that the P4 map link opens the intended map. |

Run `npm run build` and the repo's relevant existing checks. Verify the changed-file list against the two permitted directories. Commit P3 changes and push `p3-sort` to the repo's configured remote if authorized and available. Report the commit, push outcome, build result, live-provider verification and any outstanding integrations. If a key or P4 data is unavailable, record the exact blocked check and complete the rest.

Prepare status text for `docs/status/P3.md` with the provider/model actually tested, key setup using placeholders, coverage, demo clicks, and known gaps. The handoff's source-only rule conflicts with writing that path. Include the ready-to-copy status text in your completion report unless the repo owner authorizes the status file as a path exception.

## Reference checks

- [OpenAI GPT-5.4 mini model](https://developers.openai.com/api/docs/models/gpt-5.4-mini) and [Chat Completions JSON mode](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=chat)
- [Anthropic Claude Haiku 5.5 model ID](https://platform.claude.com/docs/en/models/haiku-5-5/migration-guide)
- [OpenAI API key safety](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety)
- [Philadelphia curbside rules](https://www.phila.gov/programs/recycling-program/what-to-recycle/) and [Sanitation Convenience Centers](https://www.phila.gov/services/trash-recycling-city-upkeep/find-a-sanitation-convenience-center-to-drop-off-trash-or-recycling/)
- [Philadelphia household hazardous waste events](https://www.phila.gov/services/trash-recycling-city-upkeep/dispose-of-household-hazardous-waste/) and [Pennsylvania guidance for propane cylinders](https://www.pa.gov/agencies/dep/programs-and-services/waste-programs/solid-waste-programs/hazardous-waste-program/household/old-propane-cylinders-and-tanks)
