# Monsoon Window: portfolio notes

Everything needed to present this project elsewhere. The facts here match version 6.0.1, live since December 2026.

| | |
|---|---|
| **Name** | Monsoon Window (खिड़की वाली सीट, "the window seat") |
| **Live** | https://monsoon-window.farshaikh17.workers.dev |
| **Code** | https://github.com/farshaikh17/monsoon-window |
| **Type** | Web app for relaxing, falling asleep and focusing. Installs on a phone or computer |
| **Cost to use** | Free. No account, no advertising, nothing collected |

## One line

A window seat on an Indian train, in your browser, to rest your eyes or work until the next station.

## Short version

Monsoon Window puts you by the window of an Indian train. Tap one picture and you are moving: night rain, morning on the Ganga, snow in Kashmir. Or choose a journey and a length of time, and work until the train pulls into the next station. It is free, needs no account, and any view can be sent to a friend as a link.

## Why it was made

To have a peaceful train view to open at any time, with nothing to set up and nothing to worry about, and to be able to send that same feeling to anyone, free.

It is made to feel familiar to people who grew up with Indian trains: the chai seller calling along the platform, the yellow station boards, the Rajdhani and the Deccan Queen, the red chain, the ghats of Varanasi across the water.

## What it does

- **Relax.** Eight calm views start with one tap. The train travels on by itself for as long as you like, with a breathing guide and a sleep timer that fades the picture and sound away.
- **Focus.** A timer you ride. The train arrives when your time is up, your ticket is stamped, and there is a break on the platform.
- **Nine railways, 79 real stations**, from the Konkan coast to Kashmir, Darjeeling and the Rajasthan desert, each with its own land, weather and light.
- **Eight trains**, each with its own colours, among them the Rajdhani, Vande Bharat and a toy train.
- **Sharing.** Every view and journey has its own link with its own picture. Two people can ride the same train at the same time.
- **Small things to touch.** Draw on the misted glass, slide the window, light the lamp, sip the chai, play the radio, pull the chain.

## What is interesting about it

- **The scenery is drawn by code as it goes past.** There is no video. The landscape, rain on the glass and compartment are drawn live with WebGL 2.
- **The sound is made live too.** Rain, rails and an improvising flute and santoor are synthesised with Web Audio. Only the voices are recordings, made with a speech model.
- **It looks after the computer.** It starts light, sharpens only if the machine keeps up, and never draws more than 30 times a second.
- **It works offline** after the first visit, and keeps tickets and settings only on the visitor's own device.

## How it was checked

- 150 automated tests
- Main path run in Chrome, Firefox and WebKit, the engine behind Safari
- A simulated eight-hour night: 57 station stops, no errors, no growth in memory
- Automated accessibility checks clean on nine screens

## Built with

TypeScript, WebGL 2, Web Audio, Vite, Vitest and Cloudflare Workers. Designed and built with AI, using Claude Code. Credits are in [CREDITS.md](../CREDITS.md).

## Pictures

| File | Shows |
|---|---|
| [`show/home.jpg`](show/home.jpg) | First screen with the eight calm views (2560 × 1440) |
| [`show/compartment.jpg`](show/compartment.jpg) | The Rajdhani at New Delhi, ready to board (2560 × 1440) |
| [`show/phone.jpg`](show/phone.jpg) | The fields near Mathura on a phone (780 × 1688) |
| [`preview.jpg`](preview.jpg) | The ghats of Varanasi at dawn (1280 × 720) |
| [`show/ganga.jpg`](show/ganga.jpg), [`show/snow.jpg`](show/snow.jpg), [`show/rain.jpg`](show/rain.jpg) | Cards with titles (1200 × 630) |

Links that open straight into a view: [night rain](https://monsoon-window.farshaikh17.workers.dev/ride/rain/), [morning on the Ganga](https://monsoon-window.farshaikh17.workers.dev/ride/ganga/), [Kashmir snow](https://monsoon-window.farshaikh17.workers.dev/ride/snow/).

Suggested tags: web app, creative coding, WebGL, generative audio, focus timer, sleep, India, railways.
