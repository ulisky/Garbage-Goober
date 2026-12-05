import type { DisposalMethod, MaterialCategory } from '@/shared/types';

/**
 * Coverage checklist for the offline rules: phrase -> expected category, method and a snippet
 * that must appear in the steps/warnings/summary (case-insensitive). Data only; not imported by
 * the app. Run it with any test runner: for each row, `mockRules(phrase)` must match.
 */
export interface Coverage {
  phrase: string;
  category: MaterialCategory;
  method: DisposalMethod;
  mustMention?: string;
  /** Each must appear (case-insensitive) in the steps. */
  mustStep?: string[];
  /** Each must appear (case-insensitive) in the warnings. */
  mustWarn?: string[];
  /** Must NOT appear anywhere in the result (e.g. never claim a place accepts it). */
  mustNotSay?: string[];
}

export const COVERAGE: Coverage[] = [
  // The six example chips
  { phrase: 'hair dryer without battery', category: 'electronics', method: 'dropoff', mustMention: 'Sanitation Convenience Center' },
  { phrase: 'greasy pizza box', category: 'cardboard', method: 'curbside', mustMention: 'trash', mustStep: ['tear off the clean', 'flatten', 'greasy, food-soaked part in the trash'], mustWarn: ['grease'] },
  { phrase: 'AA batteries', category: 'batteries', method: 'retailer-takeback', mustMention: 'blue bin' },
  { phrase: 'plastic grocery bag', category: 'plastic-film', method: 'retailer-takeback', mustMention: 'store' },
  { phrase: 'yogurt cup #5', category: 'plastic', method: 'curbside', mustMention: 'blue bin' },
  { phrase: 'old t-shirt', category: 'textiles', method: 'donate' },

  // Overlapping phrases: specific exception must beat the general term
  { phrase: 'pizza box', category: 'cardboard', method: 'curbside' },
  { phrase: 'pizza box with no grease', category: 'cardboard', method: 'curbside' },
  { phrase: 'rechargeable AA batteries', category: 'batteries', method: 'dropoff', mustStep: ['tape over the terminals', 'Sanitation Convenience Center'], mustWarn: ['fire risk'] },
  { phrase: 'lithium AAA', category: 'batteries', method: 'dropoff' },
  { phrase: 'phone battery', category: 'batteries', method: 'dropoff' },
  { phrase: 'CFL bulb', category: 'hazardous', method: 'dropoff', mustMention: 'mercury' },
  { phrase: 'LED light bulb', category: 'landfill', method: 'trash' },
  { phrase: 'oil paint', category: 'hazardous', method: 'special-event' },
  { phrase: 'latex paint', category: 'hazardous', method: 'dropoff', mustStep: ['Fully solidify it first', 'until no liquid remains', 'Do not bring liquid paint', 'Sanitation Convenience Center'], mustWarn: ['fully solidified'], mustMention: 'fully solidify latex or water-based paint' },
  { phrase: 'solidified latex paint', category: 'hazardous', method: 'dropoff', mustStep: ['Sanitation Convenience Center'] },
  { phrase: 'empty paint can', category: 'metal', method: 'curbside' },
  { phrase: 'milk carton', category: 'carton', method: 'curbside' },
  { phrase: 'milk jug', category: 'plastic', method: 'curbside', mustMention: 'cap' },
  { phrase: 'egg carton', category: 'cardboard', method: 'curbside' },
  { phrase: 'shredded paper', category: 'paper', method: 'trash' },
  { phrase: 'newspaper', category: 'paper', method: 'curbside' },
  { phrase: 'phone book', category: 'paper', method: 'curbside' },
  { phrase: 'clothes hanger', category: 'metal', method: 'trash' },
  { phrase: 'foam takeout container', category: 'styrofoam', method: 'trash' },
  { phrase: 'takeout container #5', category: 'plastic', method: 'curbside' },
  { phrase: 'takeout container', category: 'plastic', method: 'trash', mustMention: '#5' },
  { phrase: 'clean paper cup', category: 'paper', method: 'curbside' },
  { phrase: 'coffee cup', category: 'paper', method: 'trash', mustMention: '#5' },
  { phrase: 'bubble wrap', category: 'plastic-film', method: 'retailer-takeback' },
  { phrase: 'plastic bag #4', category: 'plastic-film', method: 'retailer-takeback' },
  { phrase: 'wine bottle', category: 'glass', method: 'curbside' },
  { phrase: 'drinking glass', category: 'landfill', method: 'trash' },

  // Resin aliases
  { phrase: 'tub, number 5', category: 'plastic', method: 'curbside' },
  { phrase: 'container no. 2', category: 'plastic', method: 'curbside' },
  { phrase: 'resin 1 bottle', category: 'plastic', method: 'curbside' },
  { phrase: 'plastic 6 container', category: 'plastic', method: 'trash' },
  { phrase: '#3 plastic', category: 'plastic', method: 'trash' },
  { phrase: '7 plastic', category: 'plastic', method: 'trash' },

  // Electronics and hazardous
  { phrase: 'toaster', category: 'electronics', method: 'dropoff', mustMention: 'batteries' },
  { phrase: 'iPhone', category: 'electronics', method: 'dropoff' },
  { phrase: 'laptops', category: 'electronics', method: 'dropoff' },
  { phrase: 'USB charger', category: 'electronics', method: 'dropoff' },
  { phrase: 'TV', category: 'electronics', method: 'dropoff' },
  { phrase: 'disposable vape', category: 'batteries', method: 'dropoff', mustMention: 'fire' },
  { phrase: 'car battery', category: 'batteries', method: 'dropoff' },
  { phrase: 'propane tank', category: 'hazardous', method: 'special-event', mustWarn: ['never put propane tanks in the trash', 'confirm before you travel'], mustMention: 'confirm that the receiving program accepts', mustNotSay: ['accepts propane.', 'will take'] },
  { phrase: 'propane cylinder', category: 'hazardous', method: 'special-event', mustMention: 'confirm' },
  { phrase: 'pesticide', category: 'hazardous', method: 'special-event' },
  { phrase: 'needles', category: 'hazardous', method: 'trash', mustMention: 'hard' },
  { phrase: 'tire', category: 'bulky', method: 'dropoff' },
  { phrase: 'mattress', category: 'bulky', method: 'dropoff' },
  { phrase: 'old couch', category: 'bulky', method: 'dropoff' },
  { phrase: 'pots and pans', category: 'metal', method: 'dropoff' },

  // Everyday curbside and trash
  { phrase: 'water bottle', category: 'plastic', method: 'curbside', mustMention: 'cap' },
  { phrase: 'glass jar', category: 'glass', method: 'curbside' },
  { phrase: 'aluminum can', category: 'metal', method: 'curbside' },
  { phrase: 'foil tray', category: 'metal', method: 'curbside' },
  { phrase: 'cardboard box', category: 'cardboard', method: 'curbside', mustMention: 'flatten' },
  { phrase: 'junk mail', category: 'paper', method: 'curbside' },
  { phrase: 'styrofoam', category: 'styrofoam', method: 'trash' },
  { phrase: 'used napkins', category: 'paper', method: 'trash' },
  { phrase: 'banana peel', category: 'organics', method: 'compost' },
  { phrase: 'sneakers', category: 'textiles', method: 'donate' },
  { phrase: 'diapers', category: 'landfill', method: 'trash' },
];
