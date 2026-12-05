# P2 Shop Scanner — Integration Guide for Aiden

## Current status

The P2 implementation is packaged in `P2-shop-feature.zip`, alongside this guide. **It is not yet on the Fei branch:** the GitHub connection returned HTTP 403 when attempting to write. Please obtain the ZIP from Fei or grant the GitHub integration repository contents write access so it can be pushed.

The implementation was built and checked against the scaffold from `ecoquest-scaffold.zip` on Aiden's branch. It uses the scaffold's city-neutral shared types, UI components, routes and game API.

## Integrate into the scaffold

1. First expand `ecoquest-scaffold.zip` and set up the shared project as planned. Work from the project root: the directory containing `package.json` and `src/`.
2. Extract `P2-shop-feature.zip` into that project root. Its contents are:
   - `src/features/shop/` — the P2 implementation and demo catalog.
   - `docs/status/P2.md` — feature status and limitations.
3. Allow the two existing scaffold placeholders, `src/features/shop/ShopPage.tsx` and `src/features/shop/ProductPage.tsx`, to be replaced by the P2 versions. Preserve the other scaffold files. Do not extract the ZIP into a nested `src/features/shop/src/` directory.
4. Run `npm install` and `npm run build` in the project root. Launch with `npm run dev` and check the demo below. Integrate P2 after the shared scaffold and game implementation are available, following the team's merge order.

If the P2 code is later pushed to Fei and the scaffold is committed separately, merge the P2 branch after the scaffold is in place. The two placeholder pages may appear as add/add conflicts; resolve them using the P2 implementations. Retain the rest of the P2 `src/features/shop/` files and `docs/status/P2.md`.

## Demo

1. Open **Shop** and choose **Target**.
2. Select **Coffee pods** under demo products.
3. The demo shows a 5% packaging estimate (F). The steel-can coffee alternative shows 95% (A).
4. Choose **I'll buy this instead**. The game API receives a `CHOOSE_ALTERNATIVE` award (+20). Loading the product calls `SCAN_PRODUCT` (+5).

The store choice is saved in local storage. Camera scanning requires HTTPS or localhost and camera permission. Please test the camera on the actual demo device.

## Limitations and integration notes

- The catalog has 17 **illustrative** products. Their packaging weights, scores, prices and retailer availability are sample data, not verified product or inventory data.
- The scanner can read barcodes, but the current catalog only recognizes the demo codes (`DEMO-001`, etc.). Open Food Facts and real product barcodes are not connected, so real scanned products will normally show the not-found state.
- Scores are estimates based on assumed packaging and broad US guidance; they do not determine whether an item is recyclable in a particular city or measure its full environmental impact. The UI tells users to check local rules.
- The scaffold's game engine is a temporary stub: it does not persist points or enforce daily de-duplication. P5's replacement is needed for those behaviors.
- The P2 build passed against the extracted Aiden scaffold. The full application after merging the other teammates' work has not yet been tested. The build emitted Vite's large JavaScript chunk warning.
