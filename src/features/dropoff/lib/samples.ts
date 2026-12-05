import type { DropoffLocation, LatLng } from '@/shared/types';
import { cacheLocations } from './cache';
import { haversineKm } from './geo';

interface SampleTemplate {
  id: string;
  name: string;
  type: DropoffLocation['type'];
  dLat: number;
  dLng: number;
  accepts: DropoffLocation['accepts'];
  hours: string;
  notes: string;
}

const SAMPLE_TEMPLATES: readonly SampleTemplate[] = [
  {
    id: 'sample-center',
    name: 'Sample: City Recycling Center',
    type: 'center',
    dLat: 0.016,
    dLng: 0.014,
    accepts: [
      'electronics',
      'batteries',
      'bulky',
      'hazardous',
      'plastic',
      'paper',
      'cardboard',
      'glass',
      'metal',
      'carton',
      'organics',
    ],
    hours: 'Mon–Sat 8am–6pm',
    notes: 'Sample offline location generated around your map center.',
  },
  {
    id: 'sample-ewaste',
    name: 'Sample: E-waste Drop-off',
    type: 'retailer',
    dLat: -0.008,
    dLng: 0.011,
    accepts: ['electronics', 'batteries'],
    hours: 'Daily 9am–9pm',
    notes: 'Sample offline store electronics & rechargeable battery take-back.',
  },
  {
    id: 'sample-bag-bin',
    name: 'Sample: Grocery Bag Bin',
    type: 'retailer',
    dLat: 0.005,
    dLng: -0.009,
    accepts: ['plastic-film'],
    hours: 'Daily 7am–10pm',
    notes: 'Sample offline front-of-store clean plastic bag & film bin.',
  },
  {
    id: 'sample-donation',
    name: 'Sample: Clothing Donation',
    type: 'donation',
    dLat: -0.014,
    dLng: -0.013,
    accepts: ['textiles'],
    hours: 'Daily 9am–7pm',
    notes: 'Sample offline clean clothing & shoes donation center.',
  },
  {
    id: 'sample-glass-can',
    name: 'Sample: Glass & Can Bank',
    type: 'container',
    dLat: 0.006,
    dLng: 0.004,
    accepts: ['glass', 'metal'],
    hours: '24/7',
    notes: 'Sample offline neighborhood bottle & can drop-off container.',
  },
];

/** Generate 5 clearly labeled sample spots (0.5–4 km) around any center for offline fallback. */
export function makeSampleSpots(center: LatLng): DropoffLocation[] {
  const spots: DropoffLocation[] = SAMPLE_TEMPLATES.map((tpl) => {
    const lat = Number((center.lat + tpl.dLat).toFixed(5));
    const lng = Number((center.lng + tpl.dLng).toFixed(5));
    return {
      id: tpl.id,
      name: tpl.name,
      type: tpl.type,
      lat,
      lng,
      accepts: [...tpl.accepts],
      hours: tpl.hours,
      notes: tpl.notes,
      distanceKm: haversineKm(center, { lat, lng }),
      source: 'sample',
    };
  });

  cacheLocations(spots);
  return spots;
}
