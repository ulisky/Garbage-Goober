import type { SortResult } from '@/shared/types';
import { matchRule } from './mockRules';

/**
 * EXPERIMENTAL offline photo guess. No API, no model, no dependencies: it only looks at color.
 * It can recognise exactly one family (brown corrugated cardboard) and always reports low confidence.
 * Anything else returns null so the caller shows the "describe it in text" prompt.
 */
export const PHOTO_GUESS_MARKER = 'Offline photo guess: low confidence.';
export const PHOTO_GUESS_CONFIDENCE = 0.3;

const GRID = 32;
const BROWN_SHARE_MIN = 0.55;

function isBrown(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const v = max / 255;
  const s = max === 0 ? 0 : (max - min) / max;
  if (max === min) return false;
  let h: number;
  const d = max - min;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  return h >= 15 && h <= 45 && s >= 0.2 && s <= 0.75 && v >= 0.3 && v <= 0.92;
}

/** Returns 'cardboard' when most of the picture is cardboard brown, else null. Never throws. */
export async function guessFromPhoto(dataUrl: string): Promise<'cardboard' | null> {
  try {
    if (typeof document === 'undefined' || typeof Image === 'undefined') return null;
    const img = new Image();
    img.src = dataUrl;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = GRID;
    canvas.height = GRID;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, GRID, GRID);
    const px = ctx.getImageData(0, 0, GRID, GRID).data;
    let brown = 0;
    for (let i = 0; i < px.length; i += 4) if (isBrown(px[i], px[i + 1], px[i + 2])) brown++;
    return brown / (GRID * GRID) >= BROWN_SHARE_MIN ? 'cardboard' : null;
  } catch {
    return null;
  }
}

/** Build the low-confidence result for a guess. Reuses the cardboard rule so the advice stays consistent. */
export function photoGuessResult(guess: 'cardboard'): Omit<SortResult, 'source'> {
  const rule = matchRule(guess === 'cardboard' ? 'cardboard box' : '')?.result;
  if (!rule) throw new Error('missing rule');
  return {
    ...rule,
    itemName: 'Cardboard (photo guess)',
    confidence: PHOTO_GUESS_CONFIDENCE,
    summary: 'Best guess from your photo: it looks like cardboard. Describe the item to be sure.',
    steps: [...rule.steps],
    warnings: [PHOTO_GUESS_MARKER, 'If it is greasy or food-soiled, the soiled part goes in the trash.'],
  };
}

/** True for the offline guess, so the UI can prompt for a description and skip points. */
export function isPhotoGuess(r: Pick<SortResult, 'warnings'>): boolean {
  return r.warnings?.includes(PHOTO_GUESS_MARKER) ?? false;
}
