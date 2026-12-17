# Connecting Monsoon Window to Antigravity MCP & Cloud MCP

Monsoon Window supports **both** local Antigravity MCP App integration (stdio) and remote Cloud MCP (HTTP JSON-RPC 2.0 hosted on Cloudflare Workers).

## Option 1: Cloud MCP (Remote URL on Cloudflare Workers)

Once deployed to Cloudflare Workers, your live Worker exposes an MCP endpoint at:

```text
https://<your-worker-subdomain>.workers.dev/mcp
```

Supported JSON-RPC 2.0 methods (`POST /mcp`):
- `initialize`
- `tools/list` -> `get_compartment_presets`, `create_monsoon_preset`, `open_monsoon_window`
- `tools/call`
- `resources/list` -> `ui://monsoon-window/app.html` (`text/html;profile=mcp-app`)
- `resources/read`

Health check:
```text
GET https://<your-worker-subdomain>.workers.dev/api/health
```

## Option 2: Antigravity Local Stdio MCP (`mcp/server.mjs`)

Add this entry to your Antigravity `mcp_config.json`:

```json
{
  "mcpServers": {
    "monsoon-window": {
      "command": "node",
      "args": [
        "C:/Users/admin/.gemini/antigravity/scratch/monsoon-window/mcp/server.mjs"
      ],
      "env": {
        "MONSOON_LIVE_URL": "https://<your-worker-subdomain>.workers.dev"
      }
    }
  }
}
```

When you invoke `open_monsoon_window` in Antigravity, it renders the interactive Monsoon Window compartment directly in the MCP App frame.
