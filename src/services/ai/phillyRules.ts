/**
 * TEMPORARY source of Philadelphia-specific curbside rules for P3.
 *
 * The P1 scaffold (Aiden: ecoquest-scaffold.zip) is city-agnostic and has no `@/shared/philly`.
 * These values are copied verbatim from the original CONTRACTS.md §4 (`src/shared/philly.ts`).
 * Both prompt.ts and mockRules.ts read from here so they cannot disagree. If P1 ever ships
 * `@/shared/philly`, delete this file and re-point those two imports.
 *
 * Known tension: the NO list says "Takeout containers & disposable plates", but the City accepts
 * clean paper cups and hard plastic takeout containers marked #1/#2/#5. The prompt and the
 * offline rules handle that nuance; the list is left as supplied.
 */
export const PHILLY_CURBSIDE_RESIN_CODES = [1, 2, 5];

export const PHILLY_CURBSIDE_YES = [
  'Paper (not shredded)',
  'Flattened cardboard (grease-free)',
  'Cartons',
  'Glass bottles & jars',
  'Metal cans, empty aerosol & paint cans',
  'Plastics #1, #2, #5 (empty, rinsed, caps ON)',
];

export const PHILLY_CURBSIDE_NO = [
  'Plastic bags / bagged recycling',
  'Food-soiled items',
  'Takeout containers & disposable plates',
  'Styrofoam',
  'Batteries',
  'Electronics',
  'Needles',
  'Hangers',
  'Tissues & napkins',
  'Pots, pans, ceramics',
  'Wood',
  'Shredded paper',
];

export const PHILLY_SCC_HOURS = 'Mon–Sat 8am–6pm (proof of Philly residency)';
