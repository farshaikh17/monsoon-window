# Monsoon Window

A focus timer you ride. You have the window seat in an old Indian sleeper coach, in the rain, on the Konkan line. Say what the ride is for, choose how long, and board; the train pulls into the next station when your time is up, your ticket is stamped, and there is time for a break on the platform. There are 13 stations from Roha to Madgaon, with different country between each.

![The compartment on the way to Karmali](docs/preview.jpg)

## In the compartment

| Do this | What happens |
|---|---|
| Drag on the glass | It mists over and you draw in it with your finger |
| Slide the window by its metal rail | The rain gets louder and clearer |
| Pull the red chain | The train stops and your timer pauses; pull again to go on |
| Tap the lamp | Warm light, and its reflection in the pane after dark |
| Tap the radio | Flute and santoor over a tanpura, improvised live; the raga follows the time of day |
| Tap the chai | A sip; the glass is filled again at each station |
| Tap the blue book | Every ticket, the stamps collected so far, and time ridden |

The light goes from dawn to night, and the rain from easing off, which lets the sun and a rainbow through, to a downpour.

Keys: `W` window, `L` lamp, `D` time of day, `P` rain, `S` speed, `T` radio, `V` lean in, `B` ticket book, `Space` chain, `H` horn, `M` mute, `R` still view, `F` hide the controls, `?` help.

**Still view** stops the moving scenery and the lightning. It switches on by itself if your system asks for reduced motion.

**Your record stays with you.** Tickets, stamps, tasks and settings are kept in the browser and sent nowhere. The site can be installed as an app and opens without a connection.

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

- `src/journey/` – the stations, the country between them, the rides taken, and the train's position and speed. Drawing and sound both follow this, so they stay in step.
- `src/graphics/` – WebGL 2. The landscape is drawn first, then seen through the wet glass and the compartment. All artwork is painted in code at start-up.
- `src/audio/` – all sound is synthesised with Web Audio. The radio composes as it plays. There are no recordings.
- `src/ui/` – controls, timer, tickets and the ticket book.
- `public/` – icons, the app manifest, and `sw.js`, which makes it work offline.
- `worker/`, `mcp/` – the hosted app and its MCP connector. See [mcp/README.md](mcp/README.md).

## Links

The address bar always holds the current view, for example `#w=open&l=on&s=express&d=night&t=45`. `p` is the rain and `r` the radio. Older links without these still open. What you are working on is never put in a link. `?mode=showcase` starts a hands-free ride for demos.

Credits are in [CREDITS.md](CREDITS.md).
