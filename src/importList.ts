import type { Participant } from './state';
import { resolveLocation } from './data/cities';

export interface ImportResult {
  players: Omit<Participant, 'id'>[];
  /** Lines that could not be read, with why. */
  problems: string[];
}

/**
 * One player per line (or separated by ";"): "Ana, Madrid", "Tom - Tokyo", "Kai<TAB>Pacific/Auckland"
 * or "Lee: Seoul". The name is everything before the first separator.
 */
export function parsePlayerList(text: string): ImportResult {
  const players: ImportResult['players'] = [];
  const problems: string[] = [];
  for (const raw of text.split(/[\n;]/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^(.+?)\s*(?:,|\t|\s-\s|:)\s*(.+)$/);
    if (!m) {
      problems.push(`"${line}": add a city after the name, like "Ana, Madrid"`);
      continue;
    }
    const name = m[1].trim();
    const location = resolveLocation(m[2]);
    if (!location) {
      problems.push(`"${line}": we don't know "${m[2].trim()}" (try a big city nearby or a zone like Europe/Lisbon)`);
      continue;
    }
    players.push({ name, ...location });
  }
  return { players, problems };
}
