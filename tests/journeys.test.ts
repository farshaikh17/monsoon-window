import { describe, it, expect } from 'vitest';
import { ROUTES, STATIONS, routeOf, weatherAt } from '../src/journey/stations';
import { Line } from '../src/journey/world';
import { createShareableUrl, deserializePreset, serializePreset } from '../src/preset';
import { WEATHERS, defaultState } from '../src/types';
import worker from '../worker/index';

describe('Journeys and their weather', () => {
  it('joins the railways end to end, each with weather of its own', () => {
    ROUTES.forEach((r, i) => { expect(r.first).toBe(i ? ROUTES[i - 1].end : 0); expect(r.sky.length).toBeGreaterThan(2); expect(new Set(r.sky).size).toBe(r.sky.length); });
    for (const w of WEATHERS) expect(ROUTES.some((r) => r.sky.includes(w))).toBe(true);
  });
  it('snows only in Kashmir, and never leaves a railway with weather it cannot have', () => {
    for (let i = 0; i < STATIONS.length; i++) for (const w of WEATHERS) expect(routeOf(i).sky).toContain(weatherAt(i, w));
    expect(weatherAt(0, 'snow')).toBe('steady'); expect(weatherAt(40, 'snow')).toBe('snow'); expect(weatherAt(30, 'downpour')).toBe('steady'); expect(weatherAt(30, 'snow')).toBe('clear');
  });
  it('crosses the desert without a river, and leaves Banihal by the long tunnel', () => {
    const d = new Line(27); expect(d.feature('river', 0, 5000)).toBeNull(); expect(d.crossings(0, 9000).length).toBeGreaterThan(0);
    const t = new Line(36).feature('tunnel', 0, 2900)!; expect(t.to - t.from).toBeGreaterThan(900);
  });
  it('puts the station in a shared link but not in the address bar', () => {
    const s = { ...defaultState, stationIndex: 36, rain: 'snow' as const };
    expect(deserializePreset(new URL(createShareableUrl(s, 'https://x.test/')).hash)).toMatchObject({ stationIndex: 36, rain: 'snow' });
    expect(deserializePreset(serializePreset(s)).stationIndex).toBeUndefined(); expect(deserializePreset('#a=999').stationIndex).toBeUndefined();
  });
  it('opens any journey from the connector', async () => {
    for (const r of ROUTES) {
      const res = await worker.fetch(new Request('https://x.test/mcp', { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'create_monsoon_preset', arguments: { journey: r.id, rain: r.sky[0] } } }) }), { ASSETS: { fetch: async () => new Response('') } });
      const url = JSON.parse(((await res.json()) as { result: { content: { text: string }[] } }).result.content[0].text).url; expect(deserializePreset(new URL(url).hash)).toMatchObject({ stationIndex: r.first, rain: r.sky[0] });
    }
  });
});
