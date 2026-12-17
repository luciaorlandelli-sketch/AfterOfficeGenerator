import type { Participant, SelectedSlot, Theme } from './state';
import { isValidTimeZone } from './state';

/** Everything needed to open the same plan on another computer. */
export interface SharedPlan {
  team: Participant[];
  slot: SelectedSlot | null;
  theme: Theme | null;
}

export const SHARE_PARAM = 'plan';

const toBase64Url = (s: string) => {
  let bin = '';
  for (const b of new TextEncoder().encode(s)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromBase64Url = (s: string) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

/** Compact JSON: short keys keep links short enough for chat apps. */
export function encodePlan(plan: SharedPlan): string {
  const data = {
    v: 1,
    t: plan.team.map((p) => [p.name, p.city ?? '', p.timeZone, p.id]),
    s: plan.slot?.startUtc ?? null,
    th: plan.theme,
  };
  return toBase64Url(JSON.stringify(data));
}

const str = (v: unknown): v is string => typeof v === 'string';

function isTheme(v: unknown): v is Theme {
  if (typeof v !== 'object' || v === null) return false;
  const t = v as Record<string, unknown>;
  const act = (a: unknown) => typeof a === 'object' && a !== null && str((a as Record<string, unknown>).title) && str((a as Record<string, unknown>).description);
  return str(t.name) && str(t.hype) && str(t.dressCode) && act(t.icebreaker) && act(t.mainActivity);
}

/** Returns null for anything malformed, so a broken link never breaks the page. */
export function decodePlan(encoded: string): SharedPlan | null {
  try {
    const data = JSON.parse(fromBase64Url(encoded)) as Record<string, unknown>;
    if (data.v !== 1 || !Array.isArray(data.t) || data.t.length === 0) return null;
    const team: Participant[] = [];
    for (const row of data.t) {
      if (!Array.isArray(row) || !str(row[0]) || !row[0].trim() || !str(row[2]) || !isValidTimeZone(row[2])) return null;
      team.push({
        id: str(row[3]) && row[3] ? row[3] : `shared-${team.length}`,
        name: row[0].trim(),
        ...(str(row[1]) && row[1] ? { city: row[1] } : {}),
        timeZone: row[2],
      });
    }
    const slot = str(data.s) && !Number.isNaN(Date.parse(data.s)) ? { startUtc: data.s, durationMinutes: 60 } : null;
    const theme = isTheme(data.th) ? { ...data.th, source: data.th.source === 'ai' ? ('ai' as const) : ('built-in' as const) } : null;
    return { team, slot, theme };
  } catch {
    return null;
  }
}

/** The page address with the plan in the hash (the hash never reaches the server). */
export function shareUrl(plan: SharedPlan, base: string = window.location.href): string {
  const url = new URL(base);
  url.hash = `${SHARE_PARAM}=${encodePlan(plan)}`;
  return url.toString();
}

export function planFromHash(hash: string): SharedPlan | null {
  const m = hash.match(new RegExp(`[#&]${SHARE_PARAM}=([A-Za-z0-9_-]+)`));
  return m ? decodePlan(m[1]) : null;
}
