import { deserializePreset } from '../src/preset';
import { describe, it, expect } from 'vitest';
import worker from '../worker/index';

const mockEnv = {
  ASSETS: {
    fetch: async () => new Response('<html>Mock SPA</html>', { status: 200 }),
  },
};

describe('Cloudflare Worker & Cloud MCP Endpoint', () => {
  it('returns health status at /api/health', async () => {
    const req = new Request('https://monsoon.example.com/api/health');
    const res = await worker.fetch(req, mockEnv);
    expect(res.status).toBe(200);
    const json = (await res.json()) as { status: string; app: string; mcpEndpoint: string };
    expect(json.status).toBe('ok');
    expect(json.app).toBe('monsoon-window');
    expect(json.mcpEndpoint).toBe('https://monsoon.example.com/mcp');
  });

  it('responds to MCP initialize and tools/list over POST /mcp', async () => {
    const initReq = new Request('https://monsoon.example.com/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize' }),
    });
    const initRes = await worker.fetch(initReq, mockEnv);
    const initJson = (await initRes.json()) as { result: { serverInfo: { name: string } } };
    expect(initJson.result.serverInfo.name).toBe('monsoon-window-cloud-mcp');

    const listReq = new Request('https://monsoon.example.com/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }),
    });
    const listRes = await worker.fetch(listReq, mockEnv);
    const listJson = (await listRes.json()) as { result: { tools: Array<{ name: string }> } };
    const names = listJson.result.tools.map((t) => t.name);
    expect(names).toContain('get_compartment_presets');
    expect(names).toContain('create_monsoon_preset');
    expect(names).toContain('open_monsoon_window');
  });

  it('creates custom preset URLs via Cloud MCP tools/call', async () => {
    const callReq = new Request('https://monsoon.example.com/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'create_monsoon_preset',
          arguments: { window: 'open', lamp: 'on', speed: 'express', timerMinutes: 45 },
        },
      }),
    });
    const callRes = await worker.fetch(callReq, mockEnv);
    const callJson = (await callRes.json()) as { result: { content: Array<{ text: string }> } };
    const parsed = JSON.parse(callJson.result.content[0].text) as { url: string };
    expect(parsed.url).toBe('https://monsoon.example.com/#w=open&l=on&s=express&m=0&v=75&rm=0&t=45');
  });

  it('serves ui://monsoon-window/app.html MCP App resource', async () => {
    const resReq = new Request('https://monsoon.example.com/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 4,
        method: 'resources/read',
        params: { uri: 'ui://monsoon-window/app.html' },
      }),
    });
    const resRes = await worker.fetch(resReq, mockEnv);
    const resJson = (await resRes.json()) as {
      result: { contents: Array<{ mimeType: string; text: string }> };
    };
    expect(resJson.result.contents[0].mimeType).toBe('text/html;profile=mcp-app');
    expect(resJson.result.contents[0].text).toContain('Monsoon Window');
  });
});

describe('Rain, dawn and radio in the connector', () => {
  it('puts them in the link, and leaves them out when not asked for', async () => {
    const call = async (args: Record<string, unknown>) => { const res = await worker.fetch(new Request('https://x.test/mcp', { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'create_monsoon_preset', arguments: args } }) }), { ASSETS: { fetch: async () => new Response('') } }); return JSON.parse(((await res.json()) as { result: { content: { text: string }[] } }).result.content[0].text).hash as string; };
    const h = await call({ time: 'dawn', rain: 'downpour', radio: true }); expect(deserializePreset(h)).toMatchObject({ time: 'dawn', rain: 'downpour', radio: true });
    expect(await call({ rain: 'hail' })).not.toMatch(/&[pr]=/);
  });
});
