import { describe, it, expect } from 'vitest';
import { lightAt, readInvite, whereIs, writeInvite } from '../src/journey/together';
import { deserializePreset, serializePreset } from '../src/preset';
import { defaultState } from '../src/types';

describe('Riding together', () => {
  const now = 1790000000000, i = { station: 15, minutes: 25, departs: now };
  it('carries a train in a link', () => { expect(readInvite(`#w=open&j=${writeInvite(i)}`)).toEqual(i); });
  it('ignores a broken invitation', () => { for (const h of ['', '#w=open', '#j=', '#j=99.25.abcdef', '#j=1.500.abcdef', '#j=1.25.<b>']) expect(readInvite(h)).toBeNull(); });
  it('knows where the train is', () => {
    expect(whereIs(i, now - 60000)).toEqual({ state: 'waiting', seconds: 60 }); expect(whereIs(i, now + 300000)).toEqual({ state: 'running', seconds: 300 });
    expect(whereIs(i, now + 1500000).state).toBe('gone'); expect(whereIs(i, now - 7200000).state).toBe('gone');
  });
  it('follows the hour outside', () => { expect([3, 6, 12, 18, 22].map((h) => lightAt(new Date(2026, 6, 1, h)))).toEqual(['night', 'dawn', 'day', 'dusk', 'night']); });
  it('keeps "by the clock" in a link', () => { const p = deserializePreset(serializePreset({ ...defaultState, byClock: true })); expect(p.byClock).toBe(true); expect(p.time).toBeUndefined(); });
});
