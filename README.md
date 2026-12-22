# Monsoon Window

A focus timer you ride. You have the window seat in an old Indian sleeper coach, in the rain, on the Konkan line. Choose how long you want to focus and board; the train pulls into the next station when your time is up. There are 13 stations from Roha to Madgaon, and your place is kept on your device.

![The compartment at Roha station](docs/preview.jpg)

## In the compartment

| Do this | What happens |
|---|---|
| Drag on the glass | It mists over and you draw in it with your finger |
| Slide the window by its metal rail | The rain gets louder and clearer |
| Pull the red chain | The train stops and your timer pauses; pull again to go on |
| Tap the lamp | Warm light, and its reflection in the pane after dark |
| Tap the chai | A sip; the glass is filled again at each station |

On the way there are paddy fields, villages, a river, a rock cutting and a tunnel.

Keys: `W` window, `L` lamp, `D` time of day, `S` speed, `Space` chain, `H` horn, `M` mute, `R` still view, `F` hide the controls, `?` help.

**Still view** stops the moving scenery and the lightning. It switches on by itself if your system asks for reduced motion.

## Run it

Needs Node.js 18 or later.

```bash
npm install
npm run dev      # http://localhost:3000
npm test
npm run build    # checks types, then writes dist/
npm run deploy   # builds and deploys to Cloudflare Workers
```

## How it is made

- `src/journey/` – the stations, and the train's position and speed. Drawing and sound both follow this, so they stay in step.
- `src/graphics/` – WebGL 2. The landscape is drawn first, then seen through the wet glass and the compartment. All artwork is painted in code at start-up.
- `src/audio/` – all sound is synthesised with Web Audio. There are no recordings.
- `src/ui/` – controls, timer and messages.
- `worker/`, `mcp/` – the hosted app and its MCP connector. See [mcp/README.md](mcp/README.md).

## Links

The address bar always holds the current view, for example `#w=open&l=on&s=express&d=night&t=45`. Older links without `d` (time of day) still open as they used to. `?mode=showcase` starts a hands-free ride for demos.

Credits are in [CREDITS.md](CREDITS.md).
