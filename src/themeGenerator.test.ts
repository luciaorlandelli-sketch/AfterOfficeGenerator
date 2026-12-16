import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Theme } from './state';
import { THEMES } from './data/themes';

const create = vi.fn();
vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    beta = { messages: { create } };
  },
}));

const { builtInTheme, generateTheme, parseAiTheme } = await import('./themeGenerator');

function isComplete(t: Omit<Theme, 'source'>): boolean {
  const filled = (s: string) => s.trim() !== '';
  return (
    filled(t.name) &&
    filled(t.hype) &&
    filled(t.dressCode) &&
    filled(t.icebreaker.title) &&
    filled(t.icebreaker.description) &&
    t.icebreaker.minutes === 10 &&
    filled(t.mainActivity.title) &&
    filled(t.mainActivity.description) &&
    t.mainActivity.minutes === 30
  );
}

const AI_THEME = {
  name: 'Space Cadets',
  hype: 'Blast off together.',
  icebreaker: { title: 'Alien name', description: 'Invent your alien name.', minutes: 10 },
  mainActivity: { title: 'Planet pitch', description: 'Pitch a planet to live on.', minutes: 30 },
  dressCode: 'Wear something shiny.',
};

const reply = (text: string, stop_reason = 'end_turn') => ({ stop_reason, content: [{ type: 'text', text }] });

beforeEach(() => {
  create.mockReset();
});

describe('built-in library', () => {
  it('has at least 20 complete themes with unique names', () => {
    expect(THEMES.length).toBeGreaterThanOrEqual(20);
    expect(THEMES.every(isComplete)).toBe(true);
    expect(new Set(THEMES.map((t) => t.name)).size).toBe(THEMES.length);
  });

  it('gives 20 complete shuffles in a row, never repeating the previous theme', async () => {
    let previous: Theme | null = builtInTheme();
    for (let i = 0; i < 20; i++) {
      const { theme, fellBack } = await generateTheme(null, 5, previous);
      expect(isComplete(theme)).toBe(true);
      expect(theme.source).toBe('built-in');
      expect(theme.name).not.toBe(previous.name);
      expect(fellBack).toBe(false);
      previous = theme;
    }
    expect(create).not.toHaveBeenCalled();
  });
});

describe('AI themes', () => {
  it('returns an AI-tagged theme from a valid reply', async () => {
    create.mockResolvedValue(reply(JSON.stringify(AI_THEME)));
    const { theme, fellBack } = await generateTheme('key', 5, null);
    expect(theme).toEqual({ ...AI_THEME, source: 'ai' });
    expect(fellBack).toBe(false);
  });

  it.each([
    ['invalid JSON', reply('{oops')],
    ['a missing field', reply(JSON.stringify({ ...AI_THEME, dressCode: undefined }))],
    ['wrong minutes', reply(JSON.stringify({ ...AI_THEME, icebreaker: { ...AI_THEME.icebreaker, minutes: 15 } }))],
    ['a refusal', reply('', 'refusal')],
  ])('falls back to a built-in theme on %s', async (_, response) => {
    create.mockResolvedValue(response);
    const { theme, fellBack } = await generateTheme('key', 5, null);
    expect(theme.source).toBe('built-in');
    expect(isComplete(theme)).toBe(true);
    expect(fellBack).toBe(true);
  });

  it('falls back to a built-in theme when the request fails', async () => {
    create.mockRejectedValue(new Error('network down'));
    const { theme, fellBack } = await generateTheme('key', 5, null);
    expect(theme.source).toBe('built-in');
    expect(fellBack).toBe(true);
  });

  it('parseAiTheme rejects empty strings', () => {
    expect(parseAiTheme(JSON.stringify({ ...AI_THEME, name: '  ' }))).toBeNull();
  });
});
