#!/usr/bin/env node
/**
 * Monsoon Window — Antigravity & Local Stdio MCP Server
 * Implements MCP JSON-RPC 2.0 over stdin/stdout with SEP-1865 MCP App UI support.
 */
import readline from 'node:readline';

const APP_URI = 'ui://monsoon-window/app.html';
const DEFAULT_LIVE_URL = process.env.MONSOON_LIVE_URL || 'https://monsoon-window.farshaikh17.workers.dev';

const WEATHERS = ['easing', 'steady', 'downpour', 'clear', 'fog', 'snow', 'bright', 'dust'];
/** The first station of each railway. */
const JOURNEYS = { konkan: 0, nilgiri: 13, pamban: 21, desert: 27, kashmir: 36, rajdhani: 45, ganga: 54, darjeeling: 63, deccan: 71 };
/** Each journey has a usual train; any of these can run there instead. */
const TRAINS = ['express', 'rajdhani', 'duronto', 'shatabdi', 'vande', 'queen', 'palace', 'toy'];

function buildPresetHash(args = {}) {
  const w = ['closed', 'half', 'open'].includes(String(args.window)) ? String(args.window) : 'open';
  const l = ['off', 'on'].includes(String(args.lamp)) ? String(args.lamp) : 'on';
  const s = ['idle', 'cruising', 'express'].includes(String(args.speed)) ? String(args.speed) : 'cruising';
  const m = args.muted === true ? '1' : '0';
  const v = typeof args.volume === 'number' ? Math.max(0, Math.min(100, Math.round(args.volume))) : 75;
  const rm = args.reducedMotion === true ? '1' : '0';
  const t = typeof args.timerMinutes === 'number' ? Math.max(1, Math.min(120, Math.round(args.timerMinutes))) : 25;
  const d = ['dawn', 'day', 'dusk', 'night'].includes(String(args.time)) ? `&d=${String(args.time)}` : '';
  const p = WEATHERS.includes(String(args.rain)) ? `&p=${String(args.rain)}` : '';
  const r = typeof args.radio === 'boolean' ? `&r=${args.radio ? 1 : 0}` : '';
  const a = Object.hasOwn(JOURNEYS, String(args.journey)) ? `&a=${JOURNEYS[String(args.journey)]}` : '';
  const tr = TRAINS.includes(String(args.train)) ? `&tr=${String(args.train)}` : '';
  return `#w=${w}&l=${l}&s=${s}&m=${m}&v=${v}&rm=${rm}&t=${t}${d}${p}${r}${tr}${a}`;
}

function buildMcpAppHtml(targetUrl) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Monsoon Window · Antigravity MCP App</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; background: #0a0e17; color: #f8fafc; font-family: system-ui, sans-serif; overflow: hidden; }
    .wrap { display: flex; flex-direction: column; width: 100%; height: 100vh; min-height: 540px; }
    .bar { display: flex; justify-content: space-between; align-items: center; padding: 8px 14px; background: #101826; border-bottom: 1px solid rgba(226, 183, 85, 0.25); font-size: 13px; }
    .bar strong { color: #e2b755; }
    .bar a { color: #2dd4bf; text-decoration: none; font-weight: 600; }
    iframe { flex: 1; width: 100%; border: none; background: #0a0e17; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="bar">
      <span><strong>Monsoon Window</strong> · Berth 37 (Antigravity MCP)</span>
      <a href="${targetUrl}" target="_blank" rel="noopener noreferrer">Open in a tab</a>
    </div>
    <iframe src="${targetUrl}" allow="autoplay" title="Monsoon Window Compartment"></iframe>
  </div>
</body>
</html>`;
}

function handleMessage(msg) {
  const { id, method, params = {} } = msg;

  switch (method) {
    case 'initialize':
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: {
            tools: { listChanged: false },
            resources: { subscribe: false, listChanged: false },
          },
          serverInfo: {
            name: 'monsoon-window-mcp',
            version: '1.1.0',
          },
        },
      };

    case 'notifications/initialized':
      return null;

    case 'tools/list':
      return {
        jsonrpc: '2.0',
        id,
        result: {
          tools: [
            {
              name: 'open_monsoon_window',
              description: 'Open the interactive Monsoon Window railway compartment in Antigravity with optional settings, or as a hands-free ride.',
              inputSchema: {
                type: 'object',
                properties: {
                  showcase: { type: 'boolean', description: 'Start a hands-free ride that changes light and weather by itself' },
                  window: { type: 'string', enum: ['closed', 'half', 'open'] },
                  lamp: { type: 'string', enum: ['off', 'on'] },
                  speed: { type: 'string', enum: ['idle', 'cruising', 'express'] },
                  time: { type: 'string', enum: ['dawn', 'day', 'dusk', 'night'], description: 'Time of day outside' },
                  rain: { type: 'string', enum: WEATHERS, description: 'The weather: light rain, steady rain, downpour, clear sky, fog, snowfall, sun on snow, or dust storm. Snow is only in Kashmir and dust only in the desert; a railway without the weather you ask for shows its usual one' },
                  journey: { type: 'string', enum: Object.keys(JOURNEYS), description: 'Which railway to ride: the Konkan coast, the Nilgiri hills, the Pamban sea bridge, the Rajasthan desert, the Kashmir valley, Delhi to Mumbai, Howrah to Delhi by Varanasi, the Darjeeling toy train, or Mumbai to Pune' },
                  train: { type: 'string', enum: TRAINS, description: 'Which train to sit in: it sets the colours of the seat, curtains and ticket' },
                  radio: { type: 'boolean', description: 'Play the radio: flute and santoor over a drone' },
                  timerMinutes: { type: 'number' },
                },
              },
              _meta: {
                ui: { resourceUri: APP_URI },
                'com.google.antigravity/ui': {
                  resourceUri: APP_URI,
                  title: 'Monsoon Window · Berth 37',
                },
              },
            },
            {
              name: 'create_monsoon_preset',
              description: 'Generate a shareable Monsoon Window preset URL.',
              inputSchema: {
                type: 'object',
                properties: {
                  window: { type: 'string', enum: ['closed', 'half', 'open'] },
                  lamp: { type: 'string', enum: ['off', 'on'] },
                  speed: { type: 'string', enum: ['idle', 'cruising', 'express'] },
                  time: { type: 'string', enum: ['dawn', 'day', 'dusk', 'night'], description: 'Time of day outside' },
                  rain: { type: 'string', enum: WEATHERS, description: 'The weather: light rain, steady rain, downpour, clear sky, fog, snowfall, sun on snow, or dust storm. Snow is only in Kashmir and dust only in the desert; a railway without the weather you ask for shows its usual one' },
                  journey: { type: 'string', enum: Object.keys(JOURNEYS), description: 'Which railway to ride: the Konkan coast, the Nilgiri hills, the Pamban sea bridge, the Rajasthan desert, the Kashmir valley, Delhi to Mumbai, Howrah to Delhi by Varanasi, the Darjeeling toy train, or Mumbai to Pune' },
                  train: { type: 'string', enum: TRAINS, description: 'Which train to sit in: it sets the colours of the seat, curtains and ticket' },
                  radio: { type: 'boolean', description: 'Play the radio: flute and santoor over a drone' },
                  timerMinutes: { type: 'number' },
                },
              },
            },
          ],
        },
      };

    case 'tools/call': {
      const toolName = params.name;
      const args = params.arguments || {};
      const hash = buildPresetHash(args);
      const query = args.showcase ? '?mode=showcase' : '';
      const url = `${DEFAULT_LIVE_URL}/${query}${hash}`;

      if (toolName === 'open_monsoon_window') {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: `Opened Monsoon Window (${url})` }],
            _meta: { ui: { resourceUri: APP_URI } },
          },
        };
      }

      if (toolName === 'create_monsoon_preset') {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify({ url, hash }, null, 2) }],
          },
        };
      }

      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Unknown tool: ${toolName}` },
      };
    }

    case 'resources/list':
      return {
        jsonrpc: '2.0',
        id,
        result: {
          resources: [
            {
              uri: APP_URI,
              name: 'Monsoon Window Interactive Compartment',
              mimeType: 'text/html;profile=mcp-app',
            },
          ],
        },
      };

    case 'resources/read': {
      if (params.uri === APP_URI) {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            contents: [
              {
                uri: APP_URI,
                mimeType: 'text/html;profile=mcp-app',
                text: buildMcpAppHtml(`${DEFAULT_LIVE_URL}/?mode=showcase`),
                _meta: {
                  ui: {
                    csp: {
                      frameDomains: [DEFAULT_LIVE_URL, 'http://localhost:3000'],
                      connectDomains: [DEFAULT_LIVE_URL, 'http://localhost:3000'],
                      resourceDomains: [DEFAULT_LIVE_URL, 'http://localhost:3000'],
                    },
                  },
                },
              },
            ],
          },
        };
      }
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32002, message: `Resource not found: ${params.uri}` },
      };
    }

    default:
      if (id === undefined) return null;
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      };
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  if (!line.trim()) return;
  try {
    const req = JSON.parse(line);
    const res = handleMessage(req);
    if (res) {
      process.stdout.write(`${JSON.stringify(res)}\n`);
    }
  } catch (err) {
    process.stdout.write(
      `${JSON.stringify({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: String(err) },
      })}\n`
    );
  }
});
