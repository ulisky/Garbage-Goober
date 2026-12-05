import type { SortInput, SortResult } from '@/shared/types';
import { PHILLY_CURBSIDE_RESIN_CODES, PHILLY_SCC_HOURS } from './phillyRules';

/**
 * Offline rules engine. First matching rule wins, so SPECIFIC EXCEPTIONS MUST COME BEFORE
 * GENERAL TERMS. No network, no UI. The service boundary (index.ts) adds `source`.
 *
 * Rule matching:
 *  - `keywords`: any one phrase must match (whole words, case-insensitive, hyphen/space
 *    insensitive, ordinary plurals allowed).
 *  - `also`: optional; if present, at least one of these must ALSO match. Negated mentions
 *    ("no grease", "grease free") are ignored for `also`.
 *  - Resin aliases ("number 5", "no. 5", "resin 5", "plastic 5", "5 plastic") become "#5".
 */
type Result = Omit<SortResult, 'source'>;
export interface Rule {
  id: string;
  keywords: string[];
  also?: string[];
  result: Result;
}

export const UNKNOWN_CONFIDENCE = 0.3;
export const NEED_DESCRIPTION_CONFIDENCE = 0.2;

const SCC = `Take it to a Philadelphia Sanitation Convenience Center, ${PHILLY_SCC_HOURS}.`;
const BLUE_BIN = 'Put it loose in the blue bin (not bagged).';
const RINSE = 'Empty it and give it a quick rinse.';

export const RULES: Rule[] = [
  // ───────────── Pizza boxes (greasy before clean) ─────────────
  {
    id: 'pizza-box-greasy',
    keywords: ['pizza box'],
    also: ['greasy', 'grease', 'oily', 'oil', 'soiled', 'dirty', 'stained', 'cheesy', 'cheese', 'sauce', 'food stained'],
    result: {
      itemName: 'Greasy pizza box',
      category: 'cardboard',
      method: 'curbside',
      confidence: 0.9,
      summary: 'Recycle the clean cardboard, but the greasy part has to go in the trash.',
      steps: [
        'Tear off the clean lid or any cardboard without grease.',
        'Flatten the clean cardboard and put it loose in the blue bin.',
        'Throw the greasy, food-soaked part in the trash.',
      ],
      warnings: ['Grease and cheese contaminate paper recycling.'],
    },
  },
  {
    id: 'pizza-box-clean',
    keywords: ['pizza box'],
    result: {
      itemName: 'Pizza box (clean)',
      category: 'cardboard',
      method: 'curbside',
      confidence: 0.8,
      summary: 'A grease-free pizza box can be recycled.',
      steps: ['Check for grease; tear off any greasy part and trash it.', 'Flatten the clean cardboard.', BLUE_BIN],
    },
  },

  // "phone book" must precede the phone/electronics rules.
  {
    id: 'phone-book',
    keywords: ['phone book', 'phonebook', 'yellow pages'],
    result: {
      itemName: 'Phone book',
      category: 'paper',
      method: 'curbside',
      confidence: 0.85,
      summary: 'Phone books are paper and can be recycled in the blue bin.',
      steps: ['Keep it dry.', BLUE_BIN],
    },
  },

  // ───────────── Electronics (before batteries so "hair dryer without battery" lands here) ─────────────
  {
    id: 'hair-dryer',
    keywords: ['hair dryer', 'hairdryer', 'blow dryer', 'hair straightener', 'flat iron', 'curling iron', 'hair curler'],
    result: {
      itemName: 'Hair dryer / styling tool',
      category: 'electronics',
      method: 'dropoff',
      confidence: 0.9,
      summary: "Small electronics can't go curbside; take them to a Sanitation Convenience Center.",
      steps: ['Remove any batteries first.', 'Let it cool and wrap the cord.', SCC],
    },
  },
  // Lithium / rechargeable device batteries are caught by the battery rules BELOW only when the
  // phrase names the battery; devices themselves fall through to these rules.
  {
    id: 'lithium-battery',
    keywords: [
      'lithium', 'li ion', 'lithium ion', 'lipo', 'rechargeable', 'nimh', 'ni mh', 'nicd', 'ni cd',
      'vape', 'vaping', 'e cigarette', 'disposable vape', 'power bank', 'phone battery', 'laptop battery',
      'tablet battery', 'e bike battery', 'scooter battery', 'button cell', 'coin cell', 'cr2032', 'cr2025',
      'hearing aid battery', '18650', 'camera battery', 'drill battery', 'tool battery',
    ],
    result: {
      itemName: 'Lithium / rechargeable battery',
      category: 'batteries',
      method: 'dropoff',
      confidence: 0.9,
      summary: 'Rechargeable and lithium batteries can start fires, so never put them in the trash or blue bin.',
      steps: [
        'Tape over the terminals or put each battery in its own small bag.',
        'Keep it somewhere cool and dry until drop-off.',
        SCC,
      ],
      warnings: ['Fire risk: damaged or swollen batteries should be kept away from anything flammable.'],
    },
  },
  {
    id: 'car-battery',
    keywords: ['car battery', 'lead acid', 'automotive battery', 'truck battery', 'motorcycle battery', 'boat battery'],
    result: {
      itemName: 'Car (lead-acid) battery',
      category: 'batteries',
      method: 'dropoff',
      confidence: 0.85,
      summary: 'Car batteries must be recycled; many auto parts stores take them back too.',
      steps: ['Keep it upright and do not stack other items on it.', SCC, 'Or ask an auto parts store about take-back.'],
      warnings: ['Contains acid and lead. Handle with gloves and keep it upright.'],
    },
  },
  {
    id: 'alkaline-battery',
    keywords: ['aa', 'aaa', 'c battery', 'd battery', '9v', '9 volt', 'double a', 'triple a', 'alkaline', 'duracell', 'energizer'],
    result: {
      itemName: 'Alkaline batteries (AA/AAA/C/D/9V)',
      category: 'batteries',
      method: 'retailer-takeback',
      confidence: 0.8,
      summary: 'Alkaline batteries are allowed in Pennsylvania trash, but a store battery drop-off is the better choice.',
      steps: [
        'Tape the terminals of 9V batteries.',
        'Collect used batteries in a small container.',
        'Drop them in a retailer battery bin when you shop.',
      ],
      warnings: ['Never put batteries in the blue bin.'],
    },
  },
  {
    id: 'battery-generic',
    keywords: ['battery', 'batteries'],
    result: {
      itemName: 'Battery (type unknown)',
      category: 'batteries',
      method: 'dropoff',
      confidence: 0.6,
      summary: "If you can't tell the battery type, treat it like a rechargeable and drop it off.",
      steps: ['Tape the terminals.', 'Check the label for lithium, Li-ion or rechargeable.', SCC],
      warnings: ['Never put batteries in the blue bin.'],
    },
  },
  {
    id: 'tv',
    keywords: ['tv', 'television', 'flat screen', 'flatscreen', 'crt'],
    result: {
      itemName: 'Television',
      category: 'electronics',
      method: 'dropoff',
      confidence: 0.9,
      summary: 'TVs are electronics and need a drop-off, not the curb.',
      steps: ['Unplug it and remove any batteries from the remote.', 'Keep the screen from cracking while you carry it.', SCC],
    },
  },
  {
    id: 'phones-computers',
    keywords: [
      'phone', 'cell phone', 'smartphone', 'iphone', 'android', 'tablet', 'ipad', 'laptop', 'computer',
      'desktop', 'monitor', 'keyboard', 'computer mouse', 'printer', 'game console', 'video game console',
      'e reader', 'kindle', 'router', 'modem',
    ],
    result: {
      itemName: 'Phone / computer / device',
      category: 'electronics',
      method: 'dropoff',
      confidence: 0.9,
      summary: "Electronics can't go curbside; recycle them at a Sanitation Convenience Center.",
      steps: ['Back up and wipe personal data.', 'Remove any removable battery and tape the terminals.', SCC],
    },
  },
  {
    id: 'chargers-cables',
    keywords: [
      'charger', 'cable', 'cord', 'usb', 'power adapter', 'adapter', 'extension cord', 'headphones',
      'earbuds', 'speaker', 'remote control', 'remote',
    ],
    result: {
      itemName: 'Charger / cable / small accessory',
      category: 'electronics',
      method: 'dropoff',
      confidence: 0.85,
      summary: 'Cords and chargers are electronics. Take them to a Sanitation Convenience Center.',
      steps: ['Wrap the cord loosely.', 'Remove any batteries first.', SCC],
    },
  },
  {
    id: 'small-appliances',
    keywords: [
      'toaster', 'toaster oven', 'microwave', 'blender', 'coffee maker', 'kettle', 'clothes iron', 'vacuum',
      'vacuum cleaner', 'space heater', 'fan', 'air fryer', 'mixer', 'electric razor', 'electric toothbrush',
    ],
    result: {
      itemName: 'Small appliance',
      category: 'electronics',
      method: 'dropoff',
      confidence: 0.85,
      summary: 'Small appliances count as electronics. Take them to a Sanitation Convenience Center.',
      steps: ['Unplug it and remove any batteries first.', 'Empty any crumbs, water or liquids.', SCC],
    },
  },
  {
    id: 'large-appliances',
    keywords: ['refrigerator', 'fridge', 'freezer', 'washer', 'washing machine', 'dryer', 'dishwasher', 'stove', 'oven', 'air conditioner', 'water heater'],
    result: {
      itemName: 'Large appliance',
      category: 'bulky',
      method: 'dropoff',
      confidence: 0.75,
      summary: 'Large appliances are bulky items. Ask the center or the City how to dispose of them.',
      steps: ['Empty and unplug it.', 'Tape doors shut or remove them.', SCC],
      warnings: ['Refrigerators and air conditioners contain refrigerant; confirm acceptance before you haul one.'],
    },
  },

  // ───────────── Light bulbs (CFL before generic) ─────────────
  {
    id: 'cfl-bulb',
    keywords: ['cfl', 'compact fluorescent', 'fluorescent', 'fluorescent tube', 'tube light', 'mercury bulb', 'mercury'],
    result: {
      itemName: 'CFL / fluorescent bulb',
      category: 'hazardous',
      method: 'dropoff',
      confidence: 0.9,
      summary: 'Fluorescent bulbs contain mercury and should be dropped off, not trashed.',
      steps: ['Keep it intact in its original box or a padded bag.', SCC],
      warnings: ['If it breaks, air out the room and do not vacuum the pieces right away.'],
    },
  },
  {
    id: 'light-bulb',
    keywords: ['led bulb', 'led light bulb', 'incandescent', 'halogen', 'light bulb', 'lightbulb', 'bulb'],
    result: {
      itemName: 'LED / incandescent light bulb',
      category: 'landfill',
      method: 'trash',
      confidence: 0.8,
      summary: 'LED and incandescent bulbs go in the regular trash.',
      steps: ['Wrap it in paper so it will not cut anyone.', 'Put it in the trash.'],
    },
  },

  // ───────────── Paint, aerosols, chemicals, propane ─────────────
  {
    id: 'empty-metal-can',
    keywords: ['empty aerosol', 'empty spray can', 'empty paint can', 'empty aerosol can', 'empty spray paint'],
    result: {
      itemName: 'Empty aerosol or paint can',
      category: 'metal',
      method: 'curbside',
      confidence: 0.8,
      summary: 'Completely empty aerosol and paint cans can go in the blue bin.',
      steps: ['Make sure it is completely empty and dry.', BLUE_BIN],
      warnings: ['If any liquid or pressure remains, do not recycle it.'],
    },
  },
  {
    id: 'oil-paint',
    keywords: [
      'oil paint', 'oil based paint', 'oil based', 'stain', 'varnish', 'lacquer', 'paint thinner',
      'thinner', 'solvent', 'turpentine', 'primer',
    ],
    result: {
      itemName: 'Oil-based paint / solvent',
      category: 'hazardous',
      method: 'special-event',
      confidence: 0.85,
      summary: 'Oil-based paint and solvents are household hazardous waste and need a special collection event.',
      steps: ['Keep it in the original, tightly closed container.', 'Store it upright, cool and away from kids and pets.', 'Bring it to the next Household Hazardous Waste event.'],
      warnings: ['Never pour it down a drain or put it in the trash.'],
    },
  },
  {
    id: 'latex-paint',
    keywords: ['latex paint', 'latex', 'acrylic paint', 'water based paint', 'wall paint', 'house paint', 'interior paint'],
    result: {
      itemName: 'Latex (water-based) paint',
      category: 'hazardous',
      method: 'dropoff',
      confidence: 0.85,
      summary: 'Fully solidify latex or water-based paint, then take it to a Sanitation Convenience Center.',
      steps: [
        'Fully solidify it first: leave the lid off in a ventilated spot, or stir in an absorbent such as kitty litter, until no liquid remains.',
        'Do not bring liquid paint.',
        SCC,
      ],
      warnings: ['Only fully solidified paint should be dropped off.'],
    },
  },
  {
    id: 'aerosol-full',
    keywords: ['aerosol', 'spray can', 'spray paint', 'spray cans'],
    result: {
      itemName: 'Aerosol / spray can (not empty)',
      category: 'hazardous',
      method: 'special-event',
      confidence: 0.7,
      summary: 'Aerosol cans with product in them are hazardous; use up the contents or bring them to a collection event.',
      steps: ['Use it up if you can, or keep it sealed.', 'Bring it to a Household Hazardous Waste event.', 'Once completely empty, it can go in the blue bin.'],
      warnings: ['Do not puncture, crush or burn aerosol cans.'],
    },
  },
  {
    id: 'paint-generic',
    keywords: ['paint', 'paint can'],
    result: {
      itemName: 'Paint (type unknown)',
      category: 'hazardous',
      method: 'special-event',
      confidence: 0.55,
      summary: 'Check the label: oil-based paint needs a hazardous waste event, and water-based latex can be dried out.',
      steps: ['Read the label to see if it is oil-based or latex.', 'Keep it sealed in the original can.', 'Bring oil-based paint to a Household Hazardous Waste event.'],
      warnings: ['Never pour paint down a drain.'],
    },
  },
  {
    id: 'propane',
    keywords: ['propane', 'propane tank', 'propane cylinder', 'gas cylinder', 'camping fuel', 'butane', 'fuel canister'],
    result: {
      itemName: 'Propane tank / fuel canister',
      category: 'hazardous',
      method: 'special-event',
      confidence: 0.65,
      summary: 'Propane tanks are hazardous waste; confirm that the receiving program accepts them before you go.',
      steps: ['Close the valve and keep the tank upright.', 'Ask a collection event or your retailer if they accept it, or exchange it.', 'Transport it upright in a ventilated space.'],
      warnings: ['Never put propane tanks in the trash or blue bin.', 'Acceptance varies; confirm before you travel.'],
    },
  },
  {
    id: 'chemicals',
    keywords: [
      'pesticide', 'herbicide', 'weed killer', 'bleach', 'drain cleaner', 'chemical', 'motor oil', 'antifreeze',
      'gasoline', 'ammonia', 'pool chemicals', 'fertilizer', 'insecticide', 'oven cleaner',
    ],
    result: {
      itemName: 'Household chemicals',
      category: 'hazardous',
      method: 'special-event',
      confidence: 0.8,
      summary: 'Household chemicals are hazardous waste and belong at a special collection event.',
      steps: ['Keep it in its original labeled container.', 'Never mix chemicals.', 'Bring it to a Household Hazardous Waste event.'],
      warnings: ['Do not pour it down a drain or into the trash.'],
    },
  },

  // ───────────── Bulky ─────────────
  {
    id: 'tires',
    keywords: ['tire', 'tyre'],
    result: {
      itemName: 'Tires',
      category: 'bulky',
      method: 'dropoff',
      confidence: 0.85,
      summary: 'Tires are not accepted curbside; take them to a Sanitation Convenience Center.',
      steps: ['Remove the tires from rims if the center asks.', SCC],
    },
  },
  {
    id: 'mattress-furniture',
    keywords: ['mattress', 'box spring', 'couch', 'sofa', 'furniture', 'recliner', 'bed frame', 'dresser', 'bookshelf', 'carpet', 'rug'],
    result: {
      itemName: 'Mattress / couch / bulky item',
      category: 'bulky',
      method: 'dropoff',
      confidence: 0.8,
      summary: 'Bulky items need a drop-off; usable furniture can be donated instead.',
      steps: ['If it is clean and in good condition, try donating it first.', 'Wrap a mattress in plastic if you can.', SCC],
    },
  },

  // ───────────── Plastic film and foam (before generic plastic / resin rules) ─────────────
  {
    id: 'plastic-film',
    keywords: [
      'plastic bag', 'grocery bag', 'shopping bag', 'bubble wrap', 'plastic film', 'shrink wrap', 'cling wrap',
      'stretch film', 'ziploc', 'zip bag', 'bread bag', 'produce bag', 'air pillow', 'plastic wrap',
    ],
    result: {
      itemName: 'Plastic bag / film / bubble wrap',
      category: 'plastic-film',
      method: 'retailer-takeback',
      confidence: 0.9,
      summary: 'Plastic bags and film jam the sorting machines; return them to a store bin.',
      steps: ['Make sure it is clean and dry.', 'Bundle bags together inside one bag.', 'Drop them in a store plastic-film bin.'],
      warnings: ['Never put bags or bagged recycling in the blue bin.'],
    },
  },
  {
    id: 'styrofoam',
    keywords: ['styrofoam', 'foam', 'polystyrene', 'packing peanuts', 'foam cup', 'foam plate', 'foam container', 'foam clamshell'],
    result: {
      itemName: 'Styrofoam / foam',
      category: 'styrofoam',
      method: 'trash',
      confidence: 0.9,
      summary: 'Styrofoam is not recyclable in Philadelphia and goes in the trash.',
      steps: ['Shake out any food or packing crumbs.', 'Put it in the trash.'],
    },
  },

  // ───────────── Plastics by resin number ─────────────
  {
    id: 'resin-yes',
    keywords: PHILLY_CURBSIDE_RESIN_CODES.map((n) => `#${n}`),
    result: {
      itemName: 'Plastic container marked #1, #2 or #5',
      category: 'plastic',
      method: 'curbside',
      confidence: 0.85,
      summary: 'Plastics #1, #2 and #5 are recyclable curbside when they are empty and clean.',
      steps: [RINSE, 'Leave the cap on.', BLUE_BIN],
    },
  },
  {
    id: 'resin-no',
    keywords: [1, 2, 3, 4, 5, 6, 7].filter((n) => !PHILLY_CURBSIDE_RESIN_CODES.includes(n)).map((n) => `#${n}`),
    result: {
      itemName: 'Plastic marked #3, #4, #6 or #7',
      category: 'plastic',
      method: 'trash',
      confidence: 0.85,
      summary: 'Philadelphia curbside only takes plastics #1, #2 and #5, so this one goes in the trash.',
      steps: ['Empty it.', 'Put it in the trash.', 'If it is a bag or wrap, use a store film drop-off instead.'],
    },
  },
  {
    id: 'takeout-container',
    keywords: [
      'takeout container', 'takeout box', 'to go container', 'take out container', 'takeout', 'clamshell',
      'disposable container', 'disposable plate', 'plastic plate', 'paper plate',
    ],
    result: {
      itemName: 'Takeout container / disposable plate',
      category: 'plastic',
      method: 'trash',
      confidence: 0.7,
      summary: 'Unmarked disposable takeout containers and plates go in the trash.',
      steps: [
        'Check the bottom: a hard plastic container stamped #1, #2 or #5 can be recycled if it is empty and clean.',
        'Otherwise, throw it in the trash.',
      ],
    },
  },

  // ───────────── Cartons (egg carton and milk carton before milk jug / generic) ─────────────
  {
    id: 'egg-carton',
    keywords: ['egg carton', 'egg box'],
    result: {
      itemName: 'Egg carton (cardboard)',
      category: 'cardboard',
      method: 'curbside',
      confidence: 0.65,
      summary: 'Cardboard egg cartons can be recycled; foam ones cannot.',
      steps: ['Check that it is cardboard, not foam.', 'Flatten it.', BLUE_BIN],
    },
  },
  {
    id: 'carton',
    keywords: ['milk carton', 'juice carton', 'carton', 'soup carton', 'broth carton', 'tetra pak', 'almond milk carton', 'oat milk carton', 'cream carton'],
    result: {
      itemName: 'Food or drink carton',
      category: 'carton',
      method: 'curbside',
      confidence: 0.85,
      summary: 'Cartons are accepted in the blue bin.',
      steps: [RINSE, 'Replace the cap, or leave it on.', BLUE_BIN],
    },
  },

  // ───────────── Containers ─────────────
  {
    id: 'plastic-bottle',
    keywords: [
      'water bottle', 'plastic bottle', 'soda bottle', 'milk jug', 'detergent bottle', 'shampoo bottle',
      'juice bottle', 'pet bottle', 'bottle cap', 'laundry jug', 'plastic jug', 'detergent jug',
    ],
    result: {
      itemName: 'Plastic bottle or jug',
      category: 'plastic',
      method: 'curbside',
      confidence: 0.85,
      summary: 'Plastic bottles and jugs marked #1, #2 or #5 are recyclable.',
      steps: [RINSE, 'Screw the cap back on.', BLUE_BIN],
    },
  },
  {
    id: 'plastic-tub',
    keywords: ['yogurt cup', 'yogurt tub', 'margarine tub', 'butter tub', 'cottage cheese tub', 'plastic tub', 'plastic cup', 'plastic container'],
    result: {
      itemName: 'Plastic tub / cup',
      category: 'plastic',
      method: 'curbside',
      confidence: 0.6,
      summary: 'Most tubs and cups are #5 and recyclable; check the number on the bottom.',
      steps: ['Check the bottom: only #1, #2 and #5 can be recycled; all others go in the trash.', RINSE, BLUE_BIN],
    },
  },
  {
    id: 'glass-ceramic-trash',
    keywords: ['drinking glass', 'mirror', 'window glass', 'pyrex', 'ceramic', 'dishes', 'plate', 'mug', 'broken glass', 'porcelain', 'vase'],
    result: {
      itemName: 'Drinking glass / ceramics / mirror',
      category: 'landfill',
      method: 'trash',
      confidence: 0.8,
      summary: 'Drinking glass, dishes, mirrors and ceramics are not recyclable and belong in the trash.',
      steps: ['Wrap sharp pieces in newspaper or put them in a box.', 'Label it "broken glass" and put it in the trash.'],
      warnings: ['Do not put these in the blue bin.'],
    },
  },
  {
    id: 'glass-jar',
    keywords: ['glass jar', 'glass bottle', 'wine bottle', 'beer bottle', 'jar', 'pickle jar', 'sauce jar', 'mason jar', 'liquor bottle'],
    result: {
      itemName: 'Glass bottle or jar',
      category: 'glass',
      method: 'curbside',
      confidence: 0.9,
      summary: 'Glass bottles and jars are recyclable in the blue bin.',
      steps: [RINSE, 'Remove the lid and recycle it separately.', BLUE_BIN],
    },
  },
  {
    id: 'pots-pans',
    keywords: ['pot', 'pan', 'frying pan', 'skillet', 'cookware', 'pots and pans', 'baking sheet'],
    result: {
      itemName: 'Pots & pans',
      category: 'metal',
      method: 'dropoff',
      confidence: 0.75,
      summary: 'Pots and pans are not curbside recyclable; take them to a Sanitation Convenience Center.',
      steps: ['Remove any plastic or wooden handles if you can.', SCC],
    },
  },
  {
    id: 'foil',
    keywords: ['aluminum foil', 'foil tray', 'aluminum tray', 'foil pan', 'tin foil'],
    result: {
      itemName: 'Aluminum foil / foil tray',
      category: 'metal',
      method: 'curbside',
      confidence: 0.8,
      summary: 'Clean foil and foil trays are recyclable.',
      steps: ['Scrape off food residue.', 'Scrunch loose foil into a ball.', BLUE_BIN],
    },
  },
  {
    id: 'metal-can',
    keywords: ['aluminum can', 'soda can', 'tin can', 'beer can', 'soup can', 'food can', 'metal can', 'steel can', 'can lid'],
    result: {
      itemName: 'Metal can',
      category: 'metal',
      method: 'curbside',
      confidence: 0.9,
      summary: 'Metal food and drink cans are recyclable in the blue bin.',
      steps: [RINSE, 'Leave the label on, no need to peel it.', BLUE_BIN],
    },
  },
  {
    id: 'scrap-metal',
    keywords: ['scrap metal', 'metal pipe', 'metal'],
    result: {
      itemName: 'Scrap metal',
      category: 'metal',
      method: 'dropoff',
      confidence: 0.6,
      summary: 'Large pieces of metal belong at a drop-off site, not in the blue bin.',
      steps: ['Remove non-metal parts if you can.', SCC],
    },
  },

  // ───────────── Paper & cardboard ─────────────
  {
    id: 'cardboard',
    keywords: [
      'cardboard', 'cardboard box', 'shipping box', 'cereal box', 'shoe box', 'moving box', 'delivery box',
      'amazon box', 'gift box', 'paper towel tube', 'paper towel roll', 'toilet paper roll',
    ],
    result: {
      itemName: 'Cardboard box',
      category: 'cardboard',
      method: 'curbside',
      confidence: 0.9,
      summary: 'Clean, dry cardboard is recyclable in the blue bin.',
      steps: ['Remove packing foam, plastic and bags.', 'Flatten the box.', BLUE_BIN],
    },
  },
  {
    id: 'shredded-paper',
    keywords: ['shredded paper', 'shredded documents', 'paper shreds', 'shredding'],
    result: {
      itemName: 'Shredded paper',
      category: 'paper',
      method: 'trash',
      confidence: 0.8,
      summary: 'Shredded paper is too small to sort, so it goes in the trash (or home compost).',
      steps: ['Put it in a paper bag or tie it in a bag for the trash.', 'You can compost it at home instead.'],
    },
  },
  {
    id: 'napkins',
    keywords: ['napkin', 'tissue', 'paper towel', 'kleenex', 'facial tissue', 'toilet paper', 'wipes', 'baby wipes'],
    result: {
      itemName: 'Napkins / tissues / paper towels',
      category: 'paper',
      method: 'trash',
      confidence: 0.85,
      summary: 'Used napkins, tissues and paper towels are not recyclable and go in the trash.',
      steps: ['Put them in the trash.', 'Clean, unbleached paper towels can go to home compost.'],
    },
  },
  {
    id: 'paper-cup-clean',
    keywords: ['paper cup'],
    also: ['clean', 'rinsed', 'empty', 'unused'],
    result: {
      itemName: 'Clean paper cup',
      category: 'paper',
      method: 'curbside',
      confidence: 0.7,
      summary: 'A clean, empty paper cup can be recycled.',
      steps: ['Make sure it is empty and rinsed.', BLUE_BIN],
    },
  },
  {
    id: 'coffee-cup',
    keywords: ['coffee cup', 'paper cup', 'takeout coffee cup', 'hot cup', 'latte cup', 'starbucks cup', 'dunkin cup'],
    result: {
      itemName: 'Coffee cup',
      category: 'paper',
      method: 'trash',
      confidence: 0.75,
      summary: 'Used coffee cups are soiled and go in the trash; a clean empty paper cup can be recycled.',
      steps: [
        'Empty any liquid.',
        'If the cup is clean and empty, rinse it and recycle it loose.',
        'If it is stained or has residue, put it in the trash. A clean lid marked #5 can be recycled.',
      ],
    },
  },
  {
    id: 'paper',
    keywords: [
      'paper', 'newspaper', 'magazine', 'mail', 'junk mail', 'envelope', 'office paper', 'printer paper',
      'notebook', 'catalog', 'paperback', 'book', 'paper bag', 'wrapping paper',
    ],
    result: {
      itemName: 'Paper / mail / magazines',
      category: 'paper',
      method: 'curbside',
      confidence: 0.85,
      summary: 'Clean paper, mail and magazines are recyclable in the blue bin.',
      steps: ['Remove plastic windows or wrap if easy.', 'Keep it dry and unshredded.', BLUE_BIN],
    },
  },

  // ───────────── Textiles / donate / hangers ─────────────
  {
    id: 'hangers',
    keywords: ['hanger', 'clothes hanger', 'wire hanger', 'plastic hanger', 'coat hanger'],
    result: {
      itemName: 'Clothes hangers',
      category: 'metal',
      method: 'trash',
      confidence: 0.75,
      summary: 'Hangers are not curbside recyclable; reuse them or return wire hangers to a dry cleaner.',
      steps: ['Ask a dry cleaner whether they will take wire hangers back.', 'Otherwise put them in the trash.'],
    },
  },
  {
    id: 'clothing',
    keywords: [
      'clothes', 'clothing', 't shirt', 'tshirt', 'shirt', 'jeans', 'pants', 'dress', 'jacket', 'coat',
      'sweater', 'shoes', 'sneakers', 'boots', 'socks', 'towel', 'sheets', 'blanket', 'curtains', 'fabric',
    ],
    result: {
      itemName: 'Clothing / shoes / textiles',
      category: 'textiles',
      method: 'donate',
      confidence: 0.8,
      summary: 'Clean, wearable clothing and shoes can be donated; worn-out textiles need a textile recycler.',
      steps: [
        'Wash it and tie shoes together in pairs.',
        'Donate wearable items to a thrift shop or donation center.',
        'For worn-out items, ask the donation center about textile recycling, and keep them out of the blue bin.',
      ],
    },
  },
  {
    id: 'toys',
    keywords: ['toy', 'toys', 'stuffed animal', 'board game', 'puzzle', 'baby clothes'],
    result: {
      itemName: 'Toys & games',
      category: 'textiles',
      method: 'donate',
      confidence: 0.65,
      summary: 'Toys in good condition can be donated.',
      steps: ['Check that all pieces are present and clean.', 'Remove batteries.', 'Donate to a thrift shop or charity.'],
    },
  },

  // ───────────── Organics, sharps, misc trash ─────────────
  {
    id: 'food-scraps',
    keywords: [
      'food scraps', 'food waste', 'leftovers', 'banana peel', 'apple core', 'vegetable scraps', 'fruit peel',
      'coffee grounds', 'egg shells', 'eggshell', 'tea bag', 'produce scraps', 'compost',
    ],
    result: {
      itemName: 'Food scraps',
      category: 'organics',
      method: 'compost',
      confidence: 0.85,
      summary: 'Food scraps are best composted; if you can not compost, bag them and throw them out.',
      steps: ['Put them in a home compost bin or local food-scrap drop-off.', 'If you can not compost, seal them in a bag and trash them.'],
    },
  },
  {
    id: 'cooking-oil',
    keywords: ['cooking oil', 'frying oil', 'bacon grease', 'grease', 'used oil'],
    result: {
      itemName: 'Cooking oil / grease',
      category: 'organics',
      method: 'trash',
      confidence: 0.7,
      summary: 'Let cooking grease cool, seal it in a container, and throw it out; never pour it down the drain.',
      steps: ['Let it cool completely.', 'Pour it into a sealable container, such as an old can or jar.', 'Close it and put it in the trash.'],
      warnings: ['Do not pour grease down the drain; it clogs pipes.'],
    },
  },
  {
    id: 'sharps',
    keywords: ['needle', 'syringe', 'sharps', 'lancet', 'insulin pen', 'razor blade'],
    result: {
      itemName: 'Needles / sharps',
      category: 'hazardous',
      method: 'trash',
      confidence: 0.8,
      summary: 'Seal needles in a hard container and put it in the trash; never loose, never in the blue bin.',
      steps: [
        'Put them in a hard, puncture-resistant container such as a laundry detergent bottle.',
        'Screw the cap on and tape it shut.',
        'Label it "sharps" and put it in the trash.',
      ],
      warnings: ['Never put needles loose in a bag or in the blue bin.'],
    },
  },
  {
    id: 'diapers-pets',
    keywords: ['diaper', 'diapers', 'pull ups', 'cat litter', 'pet waste', 'dog poop', 'dog waste'],
    result: {
      itemName: 'Diapers / pet waste',
      category: 'landfill',
      method: 'trash',
      confidence: 0.9,
      summary: 'Diapers, litter and pet waste go in the trash.',
      steps: ['Seal it in a bag.', 'Put it in the trash.'],
    },
  },
  {
    id: 'wrappers-straws',
    keywords: ['chip bag', 'snack wrapper', 'candy wrapper', 'wrapper', 'straw', 'plastic straw', 'plastic utensil', 'plastic fork', 'plastic cutlery', 'utensils'],
    result: {
      itemName: 'Wrappers / straws / utensils',
      category: 'landfill',
      method: 'trash',
      confidence: 0.8,
      summary: 'Wrappers, straws and disposable utensils are too small or mixed to recycle and go in the trash.',
      steps: ['Put them in the trash.'],
    },
  },
];

/* ───────────── normalisation & compilation ───────────── */

const NEGATED =
  /\b(?:no|without|non|not|zero|free of)\s+(?:any\s+)?(?:grease|greasy|oil|oily|stains?|stained|dirty|soiled|sauce|cheese|cheesy)\b|\b(?:grease|oil|stain|sauce|cheese)\s+free\b/g;

export function normalizeText(raw: string): string {
  let t = raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9#\s]/g, ' ')
    .replace(/#\s+([1-7])\b/g, '#$1');
  t = t.replace(/\b(?:number|num|no|resin(?:\s+code)?|plastic|type|code|recycling\s+(?:symbol|code))\s*#?\s*([1-7])\b/g, '#$1');
  t = t.replace(/#?\s*\b([1-7])\s+plastic\b/g, '#$1');
  return t.replace(/\s+/g, ' ').trim();
}

function compilePhrase(phrase: string): RegExp {
  const tokens = normalizeText(phrase).split(' ');
  const last = tokens[tokens.length - 1];
  const esc = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (/y$/.test(last) && last.length > 2 && !/[aeiou]y$/.test(last)) {
    esc[esc.length - 1] = `${esc[esc.length - 1].slice(0, -1)}(?:y|ies)`;
  } else if (/[a-z]$/.test(last)) {
    esc[esc.length - 1] = `${esc[esc.length - 1]}(?:s|es)?`;
  }
  return new RegExp(`(?<![a-z0-9])${esc.join('\\s+')}(?![a-z0-9])`);
}

interface Compiled {
  rule: Rule;
  keywords: RegExp[];
  also?: RegExp[];
}
const COMPILED: Compiled[] = RULES.map((rule) => ({
  rule,
  keywords: rule.keywords.map(compilePhrase),
  also: rule.also?.map(compilePhrase),
}));

/** Returns the first matching rule's result, or undefined. */
export function matchRule(text: string): { rule: Rule; result: Result } | undefined {
  const t = normalizeText(text);
  if (!t) return undefined;
  const positive = t.replace(NEGATED, ' ');
  for (const c of COMPILED) {
    if (!c.keywords.some((re) => re.test(t))) continue;
    if (c.also && !c.also.some((re) => re.test(positive))) continue;
    return { rule: c.rule, result: c.rule.result };
  }
  return undefined;
}

/* ───────────── fallbacks ───────────── */

export const UNKNOWN_RESULT: Result = {
  itemName: 'Not sure',
  category: 'landfill',
  method: 'trash',
  confidence: UNKNOWN_CONFIDENCE,
  summary: "Not sure: when in doubt, throw it out. Contamination can ruin a whole bin of recycling.",
  steps: ['Try describing it with more detail, such as what it is made of.', 'If you still are not sure, put it in the trash.'],
};

/** Photo (or empty text) with no AI: ask for a description; no definitive disposal advice. */
export const NEED_DESCRIPTION_RESULT: Result = {
  itemName: 'Item not identified',
  category: 'landfill',
  method: 'trash',
  confidence: NEED_DESCRIPTION_CONFIDENCE,
  summary: "I can't identify items from photos in offline mode. Describe the item in text and I'll sort it.",
  steps: ['Open the Describe tab.', 'Type what the item is, for example "greasy pizza box".', 'Tap "Sort it".'],
};

/** True when a result is the photo "please describe it" response (UI shows it as a request, not a verdict). */
export function isNeedDescription(r: Pick<SortResult, 'confidence' | 'itemName'>): boolean {
  return r.confidence === NEED_DESCRIPTION_CONFIDENCE && r.itemName === NEED_DESCRIPTION_RESULT.itemName;
}

function clone(r: Result): Result {
  return { ...r, steps: [...r.steps], warnings: r.warnings ? [...r.warnings] : undefined };
}

/** Handoff signature: classify free text offline. Always returns a result. */
export function mockRules(text: string): Result {
  const m = matchRule(text);
  return clone(m ? m.result : UNKNOWN_RESULT);
}

/** Offline classification for a full input. SortInput has no filename, so photo-only gets the 0.2 response. */
export function mockClassify(input: SortInput): Result {
  const text = input.text?.trim() ?? '';
  if (text) return mockRules(text);
  if (input.imageDataUrl) return clone(NEED_DESCRIPTION_RESULT);
  return clone(UNKNOWN_RESULT);
}
