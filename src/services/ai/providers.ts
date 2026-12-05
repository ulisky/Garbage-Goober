import type { SortInput } from '@/shared/types';
import { PHOTO_ONLY_INSTRUCTION, SYSTEM_PROMPT } from './prompt';

export const DEFAULT_OPENAI_MODEL = 'gpt-5.4-mini';
export const DEFAULT_ANTHROPIC_MODEL = 'claude-haiku-5-5';

export interface ProviderCall {
  apiKey: string;
  model?: string;
  signal: AbortSignal;
}

function userText(input: SortInput): string {
  return input.text?.trim() || PHOTO_ONLY_INSTRUCTION;
}

/** Never put response bodies in errors: they may echo request content. */
async function expectOk(res: Response): Promise<void> {
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

export async function callOpenAI(input: SortInput, { apiKey, model, signal }: ProviderCall): Promise<unknown> {
  const content: unknown[] = [{ type: 'text', text: userText(input) }];
  if (input.imageDataUrl) content.push({ type: 'image_url', image_url: { url: input.imageDataUrl } });

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: model || DEFAULT_OPENAI_MODEL,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content },
      ],
    }),
  });
  await expectOk(res);
  const data = (await res.json()) as { choices?: { message?: { content?: unknown } }[] };
  const text = data?.choices?.[0]?.message?.content;
  if (typeof text !== 'string' || !text.trim()) throw new Error('empty response');
  return JSON.parse(text);
}

/** First complete JSON object in `text`, respecting quoted braces and escapes. */
export function extractFirstJsonObject(text: string): unknown {
  for (let start = text.indexOf('{'); start !== -1; start = text.indexOf('{', start + 1)) {
    let depth = 0;
    let inStr = false;
    let esc = false;
    for (let i = start; i < text.length; i++) {
      const ch = text[i];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === '\\') esc = true;
        else if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') inStr = true;
      else if (ch === '{') depth++;
      else if (ch === '}' && --depth === 0) {
        try {
          return JSON.parse(text.slice(start, i + 1));
        } catch {
          break; // not valid JSON from this "{"; try the next one
        }
      }
    }
  }
  throw new Error('no JSON object');
}

export async function callAnthropic(input: SortInput, { apiKey, model, signal }: ProviderCall): Promise<unknown> {
  const content: unknown[] = [];
  if (input.imageDataUrl) {
    const m = /^data:(image\/[a-z0-9.+-]+);base64,(.*)$/is.exec(input.imageDataUrl);
    if (!m) throw new Error('bad image data');
    content.push({ type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } });
  }
  content.push({ type: 'text', text: userText(input) });

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    signal,
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: model || DEFAULT_ANTHROPIC_MODEL,
      max_tokens: 700,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content }],
    }),
  });
  await expectOk(res);
  const data = (await res.json()) as { content?: { type?: string; text?: string }[] };
  const text = (data?.content ?? [])
    .filter((b) => b?.type === 'text' && typeof b.text === 'string')
    .map((b) => b.text)
    .join('\n');
  if (!text.trim()) throw new Error('empty response');
  return extractFirstJsonObject(text);
}
