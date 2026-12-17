import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { planFromHash } from './share';
import { loadSacrifices, recordSacrifice, saveSacrifices, type SacrificeLog } from './sacrifices';
import { evaluateParticipant } from './bestTime';
import { setSoundEnabled } from './sound';
import { DateTime } from 'luxon';

// ---- Shared contract (used by every step; keep names and shapes stable) ----

export interface Participant {
  id: string;
  name: string;
  city?: string;
  timeZone: string; // IANA, e.g. 'America/Los_Angeles'
}

export interface SelectedSlot {
  startUtc: string; // ISO 8601 UTC
  durationMinutes: number; // 60
}

export interface Theme {
  name: string;
  hype: string;
  icebreaker: { title: string; description: string; minutes: 10 };
  mainActivity: { title: string; description: string; minutes: 30 };
  dressCode: string;
  source: 'built-in' | 'ai';
}

export interface AppState {
  team: Participant[];
  addParticipant: (p: Omit<Participant, 'id'>) => void;
  updateParticipant: (id: string, changes: Partial<Omit<Participant, 'id'>>) => void;
  removeParticipant: (id: string) => void;
  restoreParticipant: (p: Participant, index: number) => void;
  resetToDemoTeam: () => void;
  selectedSlot: SelectedSlot | null;
  setSelectedSlot: (slot: SelectedSlot | null) => void;
  theme: Theme | null;
  setTheme: (theme: Theme | null) => void;
  addParticipants: (list: Omit<Participant, 'id'>[]) => void;
  /** True when the page was opened from a share link and the visitor hasn't dismissed the banner. */
  viewingShared: boolean;
  dismissShared: () => void;
  restoreOwnSquad: () => void;
  sacrificeLog: SacrificeLog;
  /** Logs who sacrifices in the chosen slot (called when the invite is copied, downloaded or shared). */
  lockIn: () => void;
  clearSacrifices: () => void;
  soundOn: boolean;
  toggleSound: () => void;
}

export const TEAM_STORAGE_KEY = 'afterhours.team.v1';
export const TEAM_BACKUP_KEY = 'afterhours.team.backup.v1';
export const SOUND_STORAGE_KEY = 'afterhours.sound.v1';

// ---- Team helpers ----

export const DEMO_TEAM: Participant[] = [
  { id: 'demo-1', name: 'Pixel Paula', city: 'Portland', timeZone: 'America/Los_Angeles' },
  { id: 'demo-2', name: 'Neon Nate', city: 'New York', timeZone: 'America/New_York' },
  { id: 'demo-3', name: 'Bonus Belén', city: 'Buenos Aires', timeZone: 'America/Argentina/Buenos_Aires' },
  { id: 'demo-4', name: 'Mario-ish Marta', city: 'Madrid', timeZone: 'Europe/Madrid' },
  { id: 'demo-5', name: 'Boss-Level Bala', city: 'Bangalore', timeZone: 'Asia/Kolkata' },
];

export function isValidTimeZone(tz: string): boolean {
  return DateTime.now().setZone(tz).isValid;
}

function isParticipant(v: unknown): v is Participant {
  if (typeof v !== 'object' || v === null) return false;
  const p = v as Record<string, unknown>;
  return (
    typeof p.id === 'string' &&
    typeof p.name === 'string' &&
    p.name.trim() !== '' &&
    (p.city === undefined || typeof p.city === 'string') &&
    typeof p.timeZone === 'string' &&
    isValidTimeZone(p.timeZone)
  );
}

/** Parses the stored team; anything missing, corrupted or empty falls back to the demo team. */
export function parseTeam(raw: string | null): Participant[] {
  if (raw === null) return DEMO_TEAM;
  try {
    const data: unknown = JSON.parse(raw);
    if (Array.isArray(data) && data.length > 0 && data.every(isParticipant)) return data;
  } catch {
    // fall through to demo team
  }
  return DEMO_TEAM;
}

function loadTeam(): Participant[] {
  try {
    return parseTeam(localStorage.getItem(TEAM_STORAGE_KEY));
  } catch {
    return DEMO_TEAM; // storage unavailable (e.g. blocked by privacy settings)
  }
}

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

// ---- Provider + hook ----

const AppStateContext = createContext<AppState | null>(null);

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // storage unavailable: keep working in memory
  }
}

/** Reads a share link once at start-up; the visitor's own squad is backed up before it is replaced. */
function initialState() {
  const shared = typeof window === 'undefined' ? null : planFromHash(window.location.hash);
  if (!shared) return { team: loadTeam(), slot: null, theme: null, shared: false };
  writeStorage(TEAM_BACKUP_KEY, JSON.stringify(loadTeam()));
  // Drop the plan from the address so a reload or later edits aren't overwritten by it again.
  history.replaceState(null, '', window.location.pathname + window.location.search);
  return { team: shared.team, slot: shared.slot, theme: shared.theme, shared: true };
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [init] = useState(initialState);
  const [team, setTeam] = useState<Participant[]>(init.team);
  const [selectedSlot, setSelectedSlot] = useState<SelectedSlot | null>(
    init.slot ? { startUtc: init.slot.startUtc, durationMinutes: init.slot.durationMinutes } : null,
  );
  const [theme, setTheme] = useState<Theme | null>(init.theme);
  const [viewingShared, setViewingShared] = useState(init.shared);
  const [sacrificeLog, setSacrificeLog] = useState<SacrificeLog>(loadSacrifices);
  const [soundOn, setSoundOn] = useState(() => readStorage(SOUND_STORAGE_KEY) === 'on');

  useEffect(() => {
    writeStorage(TEAM_STORAGE_KEY, JSON.stringify(team));
  }, [team]);

  useEffect(() => {
    setSoundEnabled(soundOn);
    writeStorage(SOUND_STORAGE_KEY, soundOn ? 'on' : 'off');
  }, [soundOn]);

  const value: AppState = {
    team,
    addParticipant: (p) => setTeam((t) => [...t, { ...p, id: newId() }]),
    addParticipants: (list) => setTeam((t) => [...t, ...list.map((p) => ({ ...p, id: newId() }))]),
    updateParticipant: (id, changes) =>
      setTeam((t) => t.map((p) => (p.id === id ? { ...p, ...changes } : p))),
    removeParticipant: (id) => setTeam((t) => (t.length > 1 ? t.filter((p) => p.id !== id) : t)),
    restoreParticipant: (p, index) =>
      setTeam((t) => (t.some((x) => x.id === p.id) ? t : [...t.slice(0, index), p, ...t.slice(index)])),
    resetToDemoTeam: () => setTeam(DEMO_TEAM),
    selectedSlot,
    setSelectedSlot,
    theme,
    setTheme,
    viewingShared,
    dismissShared: () => setViewingShared(false),
    restoreOwnSquad: () => {
      setTeam(parseTeam(readStorage(TEAM_BACKUP_KEY)));
      writeStorage(TEAM_BACKUP_KEY, null);
      setViewingShared(false);
    },
    sacrificeLog,
    lockIn: () => {
      if (!selectedSlot) return;
      const ids = team
        .filter((p) => evaluateParticipant(p, selectedSlot.startUtc).status === 'sacrificing')
        .map((p) => p.id);
      const next = recordSacrifice(sacrificeLog, selectedSlot.startUtc, ids);
      setSacrificeLog(next);
      saveSacrifices(next);
    },
    clearSacrifices: () => {
      setSacrificeLog({});
      saveSacrifices({});
    },
    soundOn,
    toggleSound: () => setSoundOn((on) => !on),
  };

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppState {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside <AppStateProvider>');
  return ctx;
}
