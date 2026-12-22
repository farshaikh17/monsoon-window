import { describe, it, expect } from 'vitest';
import { ROUTES, STATIONS } from '../src/journey/stations';
import { TRAINS, isTrain, trainFor, trainOf } from '../src/journey/trains';
import { CLIPS, announcement, callFor, callGap } from '../src/audio/voices';
import { parseRides } from '../src/journey/rides';
import { deserializePreset, serializePreset } from '../src/preset';
import { defaultState } from '../src/types';
import worker from '../worker/index';

describe('Trains', () => {
  it('gives every journey a train, and the passenger the last word', () => {
    for (const r of ROUTES) { expect(isTrain(r.train)).toBe(true); expect(trainFor({ train: '', stationIndex: r.first })).toBe(r.train); expect(trainFor({ train: 'vande', stationIndex: r.first })).toBe('vande'); }
    expect(new Set(TRAINS.map((t) => t.id)).size).toBe(TRAINS.length); expect(isTrain('bullet')).toBe(false);
  });
  it('keeps white text readable on every seat colour', () => {
    const lum = (c: number[]) => c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    for (const t of TRAINS) for (const text of [[238, 244, 238], [207, 220, 220]]) expect((lum(text) + 0.05) / (lum(t.seat.map((v) => v * 0.82)) + 0.05), t.id).toBeGreaterThan(4.5);
  });
  it('travels in links and tickets, and ignores trains that do not exist', () => {
    expect(serializePreset(defaultState)).not.toContain('tr='); expect(deserializePreset(serializePreset({ ...defaultState, train: 'duronto' })).train).toBe('duronto'); expect(deserializePreset('#w=open&tr=<b>').train).toBeUndefined();
    const ride = { from: 0, to: 1, minutes: 25, task: '', at: 1 }; expect(parseRides(JSON.stringify([ride, { ...ride, train: 'rajdhani' }, { ...ride, train: 'x' }]), 5).map((r) => trainOf(r.train ?? 'express').id)).toEqual(['express', 'rajdhani', 'express']);
  });
  it('is offered by the connector', async () => {
    const res = await worker.fetch(new Request('https://x.test/mcp', { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'create_monsoon_preset', arguments: { journey: 'ganga', train: 'queen' } } }) }), { ASSETS: { fetch: async () => new Response('') } });
    expect(deserializePreset(new URL(JSON.parse(((await res.json()) as { result: { content: { text: string }[] } }).result.content[0].text).url).hash)).toMatchObject({ train: 'queen', stationIndex: 54 });
  });
});
describe('Voices', () => {
  it('has a recording for every station and every call that can be made', () => {
    for (const n of ['attention', 'leaving', 'crowd']) expect(CLIPS[n], n).toBeTruthy();
    STATIONS.forEach((s, i) => { expect(CLIPS[announcement(i)], s.name).toBeTruthy(); for (let n = 0; n < 24; n++) expect(CLIPS[callFor(i, n)], `${s.name} ${n} ${callFor(i, n)}`).toBeTruthy(); });
  });
  it('always starts with chai, and leaves a long break mostly quiet', () => {
    STATIONS.forEach((_, i) => expect(callFor(i, 0)).toMatch(/^chai/)); let t = 5.5, calls = 0; while (t < 600) { t += callGap(calls++); } expect(calls).toBeLessThan(14);
  });
});
