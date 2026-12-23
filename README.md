# Monsoon Window

**[Take the window seat](https://monsoon-window.farshaikh17.workers.dev)** · free, no account · खिड़की वाली सीट

![The first screen, with eight calm views](docs/show/home.jpg)

A window seat on an Indian train, free for anyone, in the browser. **Relax**: tap one picture and you are moving, with the rain or the rails and nothing to do. **Focus**: pick a journey, say what the ride is for, choose how long, and board; the train pulls into the next station when your time is up, your ticket is stamped, and there is time for a break on the platform.

## Why it was made

To have a peaceful train view to open at any time, with nothing to set up, and to be able to send that same feeling to anyone, free. It is made to feel familiar to people who grew up with Indian trains: the chai seller on the platform, the yellow station boards, the red chain, the ghats across the water.

![The Rajdhani at New Delhi, ready to board](docs/show/compartment.jpg)

A shorter introduction, with facts and pictures for sharing, is in [docs/PORTFOLIO.md](docs/PORTFOLIO.md).

## The journeys

Nine railways are running, with 79 real stations between them:

- **Konkan Railway**, Roha to Madgaon: paddy, palms, red rock and tunnels
- **Nilgiri Mountain Railway**, Mettupalayam to Udhagamandalam: jungle, then tea, then mist
- **Pamban Line**, Manamadurai to Rameswaram: palmyra country, then the bridge over the sea
- **Desert Line**, Jodhpur to Jaisalmer: dunes, camels and gold forts
- **Kashmir Valley**, Banihal to Baramulla: snow peaks, chinars, and boats on the lake
- **Rajdhani Route**, New Delhi to Mumbai Central: mustard fields, Humayun's Tomb, then the city
- **Ganga Mail Route**, Howrah to New Delhi: the great bridge, and the lit ghats of Varanasi across the water
- **Darjeeling Himalayan Railway**, New Jalpaiguri to Darjeeling: tea gardens under Kangchenjunga
- **Deccan Queen Route**, Mumbai CSMT to Pune: towers, then the ghats in the rain

Each has its own weather: rain from light to a downpour, clear sky and fog; dust storms in the desert; snowfall, and sun on lying snow, in Kashmir. Clear sky there is summer.

The first screen asks which you want, *Relax* or *Focus*, and remembers. A four-step tour points at the real controls on a first focus ride; *How it works* plays it again.

![The ghats of Varanasi at dawn](docs/preview.jpg)

## Trains

Each journey has its usual train: Rajdhani, Duronto, Vande Bharat, Shatabdi, the Deccan Queen, a palace train, a toy train or the blue mail express. The seat, curtains, walls, name plate, ticket and page take its colours. Tap the name plate, or *More*, to ride any journey in any train.

## Calm views and Zen

Eight views start with one tap: night rain, morning on the Ganga, tea in the mist, Kashmir snow, evening by the sea, desert stars, mustard fields, and the monsoon. Each sets its place, light, weather and sound. They are listed in `src/journey/moods.ts`.

They open in Zen, which *Zen* on the bar also gives you: only the window, with no timer, horns, callers or lightning. The train looks after itself. Every seven minutes or so it stands at the next station for a moment and goes on, for as long as you like. Move, and a small bar offers other views and light (or *Let the day pass*), sound levels, a breathing circle (four seconds in, six out), a sleep timer that fades picture and sound to nothing, full screen, *Send*, and the way back. A timed ride keeps its timer, and arriving ends Zen.

## Sending it to someone

*Send* gives a link such as `/ride/rain/`. Each view and each journey has one, with its own picture and words for messaging apps; opening it leads straight to that seat. `share-pages.ts` writes these pages at build time, with the sitemap and the not-found page. Their pictures are in `public/share`.

## Voices

The chai seller calls at every platform, and others sell what that place is known for: vada pav on the Konkan, kaapi in the south, peda at Mathura, kahwa in Kashmir. Loudspeakers name the station in Hindi. Now and then somebody walks down the coach. *Sound* has a slider for them.

## Ways to ride

- **Through ticket.** Two, three or four rides in a row. The break runs, then the train leaves by itself.
- **Ride together.** *Share* makes an invitation to your train. Whoever opens it takes a seat at the same point on the same line, and you arrive together. The link holds everything, so there is no account and no server. It never includes what you are working on.
- **Postcard.** A picture of the view as it is now, stamped and ready to keep.
- **Ticket book.** Every ride, the stamps for each railway, the last seven days, and a daily goal you can change.
- **Tell me.** An optional notification when the train comes in, for when you are in another tab.

## In the compartment

| Do this | What happens |
|---|---|
| Drag on the glass | It mists over and you draw in it with your finger |
| Slide the window by its metal rail | The weather gets louder and clearer |
| Pull the red chain | The train stops and your timer pauses; pull again to go on |
| Tap the lamp | Warm light, and its reflection in the pane after dark |
| Tap the radio | Flute and santoor over a tanpura, improvised live; the raga follows the time of day |
| Tap the chai | A sip; the chai seller comes to the window at each station and fills the glass |
| Tap the blue book | Every ticket, the stamps collected so far, and time ridden |

The light follows your own clock until you choose another. It goes from dawn to night. Light rain lets the sun and a rainbow through. *Weather* on the bar changes both.

Keys: `W` window, `L` lamp, `D` time of day, `P` weather, `S` speed, `T` radio, `Z` Zen, `N` change train, `V` full view, `B` ticket book, `C` postcard, `G` change journey, `Space` chain, `H` horn, `M` mute, `R` still view, `F` hide the controls, `?` help.

**Still view** stops the moving scenery and the lightning. It switches on by itself if your system asks for reduced motion.

**Light picture**, under Help, draws a softer scene that is easier on the computer. The app starts light, sharpens only if the machine keeps up, and never draws more than 30 times a second. If the page goes down while drawing, it comes back in this setting.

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
- `src/audio/` – sound is synthesised with Web Audio, and the radio composes as it plays. Only the voices are files (`src/assets/voices/`), made with a speech model and fetched when first needed.
- `src/ui/` – controls, timer, tickets, postcards, journeys, the tour and the ticket book.
- `src/assets/` – the journey pictures, taken from the app itself, and the voices.
- `public/` – icons, the app manifest, and `sw.js`, which makes it work offline.
- `worker/`, `mcp/` – the hosted app and its MCP connector. See [mcp/README.md](mcp/README.md).

## Links

The address bar always holds the current view, for example `#w=open&l=on&s=express&d=night&t=45`. `p` is the weather, `r` the radio, `tr` the train if you chose one, `d=now` follows the clock, and `j` is an invitation to a train. A shared link also has `a`, the number of the station it opens at. Older links without these still open. What you are working on is never put in a link. `?mode=showcase` starts a hands-free ride for demos.

Credits are in [CREDITS.md](CREDITS.md).
