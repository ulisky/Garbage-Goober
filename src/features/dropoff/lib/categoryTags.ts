import type { DropoffLocation, MaterialCategory } from '@/shared/types';

/** OSM recycling:*=yes tags that indicate a location accepts a MaterialCategory. */
export const CATEGORY_OSM_TAGS: Partial<Record<MaterialCategory, readonly string[]>> = {
  electronics: [
    'recycling:electrical_appliances',
    'recycling:small_appliances',
    'recycling:computers',
    'recycling:mobile_phones',
    'recycling:electrical_items',
  ],
  batteries: ['recycling:batteries', 'recycling:car_batteries'],
  textiles: ['recycling:clothes', 'recycling:shoes'],
  glass: ['recycling:glass', 'recycling:glass_bottles'],
  metal: ['recycling:cans', 'recycling:scrap_metal'],
  paper: ['recycling:paper'],
  cardboard: ['recycling:cardboard'],
  carton: ['recycling:beverage_cartons', 'recycling:cartons'],
  plastic: ['recycling:plastic', 'recycling:plastic_bottles', 'recycling:plastic_packaging'],
  'plastic-film': ['recycling:plastic_bags'],
  hazardous: [
    'recycling:low_energy_bulbs',
    'recycling:paint',
    'recycling:hazardous_waste',
    'recycling:oil',
  ],
  organics: ['recycling:organic', 'recycling:green_waste'],
  bulky: ['recycling:furniture', 'recycling:tyres'],
};

export interface CategoryMeta {
  label: string;
  shortLabel: string;
  emoji: string;
}

export const CATEGORY_META: Record<MaterialCategory, CategoryMeta> = {
  electronics: { label: 'Electronics', shortLabel: 'Electronics', emoji: '🔌' },
  batteries: { label: 'Batteries', shortLabel: 'Batteries', emoji: '🔋' },
  textiles: { label: 'Clothes & textiles', shortLabel: 'Clothes', emoji: '👕' },
  glass: { label: 'Glass', shortLabel: 'Glass', emoji: '🍾' },
  'plastic-film': { label: 'Plastic bags', shortLabel: 'Plastic bags', emoji: '🛍️' },
  hazardous: { label: 'Hazardous', shortLabel: 'Hazardous', emoji: '☣️' },
  bulky: { label: 'Bulky items', shortLabel: 'Bulky', emoji: '🛋️' },
  organics: { label: 'Organics', shortLabel: 'Organics', emoji: '🍂' },
  metal: { label: 'Metal & cans', shortLabel: 'Metal', emoji: '🥫' },
  plastic: { label: 'Plastics', shortLabel: 'Plastic', emoji: '🧴' },
  paper: { label: 'Paper', shortLabel: 'Paper', emoji: '📄' },
  cardboard: { label: 'Cardboard', shortLabel: 'Cardboard', emoji: '📦' },
  carton: { label: 'Cartons', shortLabel: 'Cartons', emoji: '🧃' },
  styrofoam: { label: 'Styrofoam', shortLabel: 'Styrofoam', emoji: '🥡' },
  landfill: { label: 'Trash', shortLabel: 'Trash', emoji: '🗑️' },
};

/** Primary filter chips shown in CategoryFilter on /dropoff. */
export const FILTER_CATEGORIES: readonly MaterialCategory[] = [
  'electronics',
  'batteries',
  'textiles',
  'glass',
  'plastic-film',
  'hazardous',
  'bulky',
  'organics',
];

export function isMaterialCategory(value: string | null | undefined): value is MaterialCategory {
  return Boolean(value && value in CATEGORY_META);
}

/** Map raw OSM element tags to accepted MaterialCategory values. */
export function extractAcceptedCategories(tags: Record<string, string>): MaterialCategory[] {
  const accepted = new Set<MaterialCategory>();

  for (const [category, osmTags] of Object.entries(CATEGORY_OSM_TAGS) as [
    MaterialCategory,
    readonly string[],
  ][]) {
    if (osmTags.some((tag) => tags[tag] === 'yes')) {
      accepted.add(category);
    }
  }

  if (tags.shop === 'second_hand' || tags.shop === 'charity') {
    accepted.add('textiles');
  }

  if (tags.amenity === 'waste_transfer_station') {
    accepted.add('bulky');
  }

  return Array.from(accepted);
}

export interface DropoffTypeMeta {
  label: string;
  emoji: string;
  markerColor: string;
  pillColor: 'emerald' | 'sky' | 'rose' | 'amber' | 'violet';
}

export const DROPOFF_TYPE_META: Record<DropoffLocation['type'], DropoffTypeMeta> = {
  center: {
    label: 'Recycling center',
    emoji: '🏭',
    markerColor: '#059669', // emerald-600
    pillColor: 'emerald',
  },
  container: {
    label: 'Drop-off bin',
    emoji: '♻️',
    markerColor: '#0284c7', // sky-600
    pillColor: 'sky',
  },
  donation: {
    label: 'Donation spot',
    emoji: '💜',
    markerColor: '#db2777', // pink-600
    pillColor: 'rose',
  },
  retailer: {
    label: 'Store take-back',
    emoji: '🏪',
    markerColor: '#d97706', // amber-600
    pillColor: 'amber',
  },
  event: {
    label: 'Collection event',
    emoji: '📅',
    markerColor: '#7c3aed', // violet-600
    pillColor: 'violet',
  },
};
