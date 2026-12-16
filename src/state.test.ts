import { describe, expect, it } from 'vitest';
import { DEMO_TEAM, isValidTimeZone, parseTeam } from './state';
import { CITIES, resolveLocation } from './data/cities';

describe('parseTeam', () => {
  it('returns the demo team when nothing is saved', () => {
    expect(parseTeam(null)).toBe(DEMO_TEAM);
  });

  it.each([
    ['not json', '{oops'],
    ['not an array', '{"name":"x"}'],
    ['empty team', '[]'],
    ['missing fields', '[{"id":"1"}]'],
    ['empty name', '[{"id":"1","name":"  ","timeZone":"Asia/Tokyo"}]'],
    ['bad time zone', '[{"id":"1","name":"Ana","timeZone":"Mars/Olympus"}]'],
  ])('falls back to the demo team on corrupted data (%s)', (_, raw) => {
    expect(parseTeam(raw)).toBe(DEMO_TEAM);
  });

  it('returns a valid saved team', () => {
    const team = [{ id: '1', name: 'Kai', city: 'Tokyo', timeZone: 'Asia/Tokyo' }];
    expect(parseTeam(JSON.stringify(team))).toEqual(team);
  });
});

describe('demo team', () => {
  it('has 5 people in Portland, New York, Buenos Aires, Madrid and Bangalore', () => {
    expect(DEMO_TEAM.map((p) => p.city)).toEqual(['Portland', 'New York', 'Buenos Aires', 'Madrid', 'Bangalore']);
    expect(DEMO_TEAM.every((p) => isValidTimeZone(p.timeZone))).toBe(true);
  });
});

describe('cities', () => {
  it('has at least 100 cities, all with valid IANA zones', () => {
    expect(CITIES.length).toBeGreaterThanOrEqual(100);
    const invalid = CITIES.filter((c) => !isValidTimeZone(c.timeZone));
    expect(invalid).toEqual([]);
  });
});

describe('resolveLocation', () => {
  it('resolves a city by name or label, case-insensitively', () => {
    expect(resolveLocation('tokyo')).toEqual({ city: 'Tokyo', timeZone: 'Asia/Tokyo' });
    expect(resolveLocation('Tokyo, Japan')).toEqual({ city: 'Tokyo', timeZone: 'Asia/Tokyo' });
  });

  it('accepts a raw IANA time zone', () => {
    expect(resolveLocation(' Pacific/Auckland ')).toEqual({ timeZone: 'Pacific/Auckland' });
  });

  it('rejects unknown input', () => {
    expect(resolveLocation('')).toBeNull();
    expect(resolveLocation('Atlantis')).toBeNull();
    expect(resolveLocation('local')).toBeNull();
    expect(resolveLocation('Mars/Olympus')).toBeNull();
  });
});
