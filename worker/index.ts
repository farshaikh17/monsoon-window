export interface Env {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
}

interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, Mcp-Session-Id',
};

const MCP_APP_URI = 'ui://monsoon-window/app.html';

const WEATHERS = ['easing', 'steady', 'downpour', 'clear', 'fog', 'snow', 'bright', 'dust'];
/** The first station of each railway. */
const JOURNEYS: Record<string, number> = { konkan: 0, nilgiri: 13, pamban: 21, desert: 27, kashmir: 36, rajdhani: 45, ganga: 54, darjeeling: 63, deccan: 71 };
/** Each journey has a usual train; any of these can run there instead. */
const TRAINS = ['express', 'rajdhani', 'duronto', 'shatabdi', 'vande', 'queen', 'palace', 'toy'];

function buildPresetHash(args: Record<string, unknown>): string {
  const w = ['closed', 'half', 'open'].includes(String(args.window)) ? String(args.window) : 'open';
  const l = ['off', 'on'].includes(String(args.lamp)) ? String(args.lamp) : 'on';
  const s = ['idle', 'cruising', 'express'].includes(String(args.speed)) ? String(args.speed) : 'cruising';
  const m = args.muted === true ? '1' : '0';
  const volNum = typeof args.volume === 'number' ? Math.max(0, Math.min(100, Math.round(args.volume))) : 75;
  const rm = args.reducedMotion === true ? '1' : '0';
  const t = typeof args.timerMinutes === 'number' ? Math.max(1, Math.min(120, Math.round(args.timerMinutes))) : 25;
  const d = ['dawn', 'day', 'dusk', 'night'].includes(String(args.time)) ? `&d=${String(args.time)}` : '';
  const p = WEATHERS.includes(String(args.rain)) ? `&p=${String(args.rain)}` : '';
  const r = typeof args.radio === 'boolean' ? `&r=${args.radio ? 1 : 0}` : '';
  const a = Object.hasOwn(JOURNEYS, String(args.journey)) ? `&a=${JOURNEYS[String(args.journey)]}` : '';
  const tr = TRAINS.includes(String(args.train)) ? `&tr=${String(args.train)}` : '';
  return `#w=${w}&l=${l}&s=${s}&m=${m}&v=${volNum}&rm=${rm}&t=${t}${d}${p}${r}${tr}${a}`;
}

function buildMcpAppHtml(origin: string, presetHash: string = '#w=open&l=on&s=cruising&m=0&v=75&rm=0&t=25'): string {
  const targetUrl = `${origin}/${presetHash}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Monsoon Window · MCP App</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; background: #0a0e17; color: #f8fafc; font-family: system-ui, sans-serif; overflow: hidden; }
    .frame-wrap { position: relative; width: 100%; height: 100vh; min-height: 520px; display: flex; flex-direction: column; }
    .mcp-bar { display: flex; justify-content: space-between; align-items: center; padding: 8px 14px; background: #101826; border-bottom: 1px solid rgba(226, 183, 85, 0.25); font-size: 13px; }
    .mcp-bar strong { color: #e2b755; }
    .mcp-bar a { color: #2dd4bf; text-decoration: none; font-weight: 600; }
    iframe { flex: 1; width: 100%; border: none; background: #0a0e17; }
  </style>
</head>
<body>
  <div class="frame-wrap">
    <div class="mcp-bar">
      <span><strong>Monsoon Window</strong> · Berth 37 (Cloud MCP App)</span>
      <a href="${targetUrl}" target="_blank" rel="noopener noreferrer">Open in a tab</a>
    </div>
    <iframe src="${targetUrl}" allow="autoplay" title="Monsoon Window Interactive Compartment"></iframe>
  </div>
</body>
</html>`;
}

function handleMcpRpc(body: JsonRpcRequest, origin: string) {
  const id = body.id ?? null;

  switch (body.method) {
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
            name: 'monsoon-window-cloud-mcp',
            version: '6.0.1',
          },
        },
      };

    case 'notifications/initialized':
      return { jsonrpc: '2.0', id, result: {} };

    case 'tools/list':
      return {
        jsonrpc: '2.0',
        id,
        result: {
          tools: [
            {
              name: 'get_compartment_presets',
              description: 'Get curated Monsoon Window atmosphere preset URLs (Midnight Express, Twilight Chai, Quiet Study).',
              inputSchema: { type: 'object', properties: {} },
            },
            {
              name: 'create_monsoon_preset',
              description: 'Generate a shareable Monsoon Window preset URL with custom window, lamp, train speed, and study timer settings.',
              inputSchema: {
                type: 'object',
                properties: {
                  window: { type: 'string', enum: ['closed', 'half', 'open'], description: 'Window sash position' },
                  lamp: { type: 'string', enum: ['off', 'on'], description: 'Berth reading lamp' },
                  speed: { type: 'string', enum: ['idle', 'cruising', 'express'], description: 'Train speed; idle is treated as cruising until the ride begins' },
                  time: { type: 'string', enum: ['dawn', 'day', 'dusk', 'night'], description: 'Time of day outside' },
                  rain: { type: 'string', enum: WEATHERS, description: 'The weather: light rain, steady rain, downpour, clear sky, fog, snowfall, sun on snow, or dust storm. Snow is only in Kashmir and dust only in the desert; a railway without the weather you ask for shows its usual one' },
                  journey: { type: 'string', enum: Object.keys(JOURNEYS), description: 'Which railway to ride: the Konkan coast, the Nilgiri hills, the Pamban sea bridge, the Rajasthan desert, the Kashmir valley, Delhi to Mumbai, Howrah to Delhi by Varanasi, the Darjeeling toy train, or Mumbai to Pune' },
                  train: { type: 'string', enum: TRAINS, description: 'Which train to sit in: it sets the colours of the seat, curtains and ticket' },
                  radio: { type: 'boolean', description: 'Play the radio: flute and santoor over a drone' },
                  timerMinutes: { type: 'number', description: 'Focus time; the train reaches the next station when it ends. Duration in minutes (1-120)' },
                  reducedMotion: { type: 'boolean', description: 'Enable calm still-view mode' },
                },
              },
            },
            {
              name: 'open_monsoon_window',
              description: 'Launch the interactive Monsoon Window railway compartment UI in Antigravity or MCP App hosts.',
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
                },
              },
              _meta: {
                ui: { resourceUri: MCP_APP_URI },
                'com.google.antigravity/ui': {
                  resourceUri: MCP_APP_URI,
                  title: 'Monsoon Window · Berth 37',
                },
              },
            },
          ],
        },
      };

    case 'tools/call': {
      const params = body.params || {};
      const toolName = String(params.name || '');
      const args = (params.arguments as Record<string, unknown>) || {};

      if (toolName === 'get_compartment_presets') {
        const presets = [
          {
            name: 'Midnight Express',
            description: 'Open window, warm berth lamp ON, express train clatter.',
            url: `${origin}/#w=open&l=on&s=express&d=night&m=0&v=80&rm=0&t=45`,
          },
          {
            name: 'Twilight Chai',
            description: 'Half-open window at dusk, gentle cruising rhythm.',
            url: `${origin}/#w=half&l=off&s=cruising&d=dusk&m=0&v=75&rm=0&t=25`,
          },
          {
            name: 'Quiet Study',
            description: 'Closed window and a warm lamp, at night.',
            url: `${origin}/#w=closed&l=on&s=cruising&d=night&m=0&v=60&rm=0&t=25`,
          },
          {
            name: 'Hands-free ride',
            description: 'Boards by itself and moves through afternoon, dusk and night.',
            url: `${origin}/?mode=showcase`,
          },
        ];
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify({ presets }, null, 2) }],
          },
        };
      }

      if (toolName === 'create_monsoon_preset') {
        const hash = buildPresetHash(args);
        const url = `${origin}/${hash}`;
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify({ url, hash }, null, 2) }],
          },
        };
      }

      if (toolName === 'open_monsoon_window') {
        const hash = buildPresetHash(args);
        const query = args.showcase ? '?mode=showcase' : '';
        const url = `${origin}/${query}${hash}`;
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [
              {
                type: 'text',
                text: `Monsoon Window is ready at ${url}`,
              },
            ],
            _meta: {
              ui: { resourceUri: MCP_APP_URI },
            },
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
              uri: MCP_APP_URI,
              name: 'Monsoon Window Interactive UI',
              mimeType: 'text/html;profile=mcp-app',
              description: 'Interactive Indian railway monsoon compartment MCP App.',
            },
          ],
        },
      };

    case 'resources/read': {
      const uri = String((body.params || {}).uri || '');
      if (uri === MCP_APP_URI) {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            contents: [
              {
                uri: MCP_APP_URI,
                mimeType: 'text/html;profile=mcp-app',
                text: buildMcpAppHtml(origin),
                _meta: {
                  ui: {
                    csp: {
                      frameDomains: [origin],
                      connectDomains: [origin],
                      resourceDomains: [origin],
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
        error: { code: -32002, message: `Resource not found: ${uri}` },
      };
    }

    default:
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not found: ${body.method}` },
      };
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (url.pathname === '/api/health') {
      return Response.json(
        {
          status: 'ok',
          app: 'monsoon-window',
          version: '6.0.1',
          mcpEndpoint: `${url.origin}/mcp`,
          showcaseUrl: `${url.origin}/?mode=showcase`,
        },
        { headers: CORS_HEADERS }
      );
    }

    if (url.pathname === '/mcp') {
      if (request.method === 'GET') {
        return Response.json(
          {
            name: 'monsoon-window-cloud-mcp',
            version: '6.0.1',
            protocol: 'MCP JSON-RPC 2.0 over HTTP POST',
            endpoint: `${url.origin}/mcp`,
            tools: ['get_compartment_presets', 'create_monsoon_preset', 'open_monsoon_window'],
          },
          { headers: CORS_HEADERS }
        );
      }

      if (request.method === 'POST') {
        try {
          const body = (await request.json()) as JsonRpcRequest;
          const rpcResponse = handleMcpRpc(body, url.origin);
          return Response.json(rpcResponse, { headers: CORS_HEADERS });
        } catch {
          return Response.json(
            { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } },
            { status: 400, headers: CORS_HEADERS }
          );
        }
      }
    }

    return env.ASSETS.fetch(request);
  },
};
