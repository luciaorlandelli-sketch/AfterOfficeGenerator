import type { Theme } from './state';
import { EXTRA_ICEBREAKERS, EXTRA_PROPS, THEMES, type ThemeIdea } from './data/themes';

export const API_KEY_STORAGE_KEY = 'afterhours.anthropicKey.v1';
const AI_TIMEOUT_MS = 15_000;

const pick = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

/** A random built-in theme, never named like `previousName`, with an extra icebreaker or prop mixed in. */
export function builtInTheme(previousName?: string): Theme {
  const base = pick(THEMES.filter((t) => t.name !== previousName));
  const theme: Theme = { ...base, source: 'built-in' };
  // Half the time keep the theme as written; otherwise swap in a random icebreaker or prop.
  const roll = Math.random();
  if (roll < 0.25) theme.icebreaker = pick(EXTRA_ICEBREAKERS);
  else if (roll < 0.5) theme.dressCode = pick(EXTRA_PROPS);
  return theme;
}

const activitySchema = (minutes: number) => ({
  type: 'object',
  properties: {
    title: { type: 'string' },
    description: { type: 'string' },
    minutes: { type: 'integer', enum: [minutes] },
  },
  required: ['title', 'description', 'minutes'],
  additionalProperties: false,
});

const THEME_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    hype: { type: 'string' },
    icebreaker: activitySchema(10),
    mainActivity: activitySchema(30),
    dressCode: { type: 'string' },
  },
  required: ['name', 'hype', 'icebreaker', 'mainActivity', 'dressCode'],
  additionalProperties: false,
};

const filled = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

function isActivity(v: unknown, minutes: number): boolean {
  if (typeof v !== 'object' || v === null) return false;
  const a = v as Record<string, unknown>;
  return filled(a.title) && filled(a.description) && a.minutes === minutes;
}

/** Parses Claude's JSON reply into an AI theme; returns null for invalid JSON or any missing/empty field. */
export function parseAiTheme(text: string): Theme | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null) return null;
  const t = data as Record<string, unknown>;
  if (!filled(t.name) || !filled(t.hype) || !filled(t.dressCode)) return null;
  if (!isActivity(t.icebreaker, 10) || !isActivity(t.mainActivity, 30)) return null;
  return { ...(t as unknown as ThemeIdea), source: 'ai' };
}

async function aiTheme(apiKey: string, teamSize: number, previous: Theme | null): Promise<Theme | null> {
  const { default: Anthropic } = await import('@anthropic-ai/sdk'); // loaded only when a key is used
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, timeout: AI_TIMEOUT_MS, maxRetries: 0 });
  const response = await client.beta.messages.create({
    model: 'claude-opus-5-5',
    max_tokens: 2000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low', format: { type: 'json_schema', schema: THEME_SCHEMA } },
    system:
      'You design themes for short, fun, remote after-office video calls with zero preparation. ' +
      'A theme has a catchy name, a one-sentence hype line, a 10-minute icebreaker, a 30-minute main activity ' +
      'and a simple dress code or prop people already have at home. Keep every text short and inclusive.',
    messages: [
      {
        role: 'user',
        content:
          `Create a theme for a remote team of ${teamSize} people.` +
          (previous ? ` The previous theme was "${previous.name}" (${previous.hype}); make this one a clearly different vibe.` : ''),
      },
    ],
  });
  if (response.stop_reason !== 'end_turn') return null;
  const text = response.content.find((b) => b.type === 'text');
  return text ? parseAiTheme(text.text) : null;
}

export interface GeneratedTheme {
  theme: Theme;
  /** Set when AI was requested but a built-in theme was used instead. */
  fellBack: boolean;
}

/** Asks Claude when a key is given; any failure falls back to the built-in library. */
export async function generateTheme(apiKey: string | null, teamSize: number, previous: Theme | null): Promise<GeneratedTheme> {
  if (apiKey) {
    try {
      const theme = await aiTheme(apiKey, teamSize, previous);
      if (theme && theme.name !== previous?.name) return { theme, fellBack: false };
    } catch {
      // invalid key, network error or timeout: fall back below (never log: the error may echo request details)
    }
  }
  return { theme: builtInTheme(previous?.name), fellBack: apiKey !== null };
}

export type ThemePart = 'icebreaker' | 'mainActivity' | 'dressCode';
export type ThemeLocks = Record<ThemePart, boolean>;
export const NO_LOCKS: ThemeLocks = { icebreaker: false, mainActivity: false, dressCode: false };

/** Keeps the locked parts of `previous` in the freshly shuffled theme. */
export function applyLocks(next: Theme, previous: Theme | null, locks: ThemeLocks): Theme {
  if (!previous) return next;
  return {
    ...next,
    icebreaker: locks.icebreaker ? previous.icebreaker : next.icebreaker,
    mainActivity: locks.mainActivity ? previous.mainActivity : next.mainActivity,
    dressCode: locks.dressCode ? previous.dressCode : next.dressCode,
  };
}
