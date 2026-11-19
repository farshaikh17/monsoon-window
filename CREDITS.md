# Asset Credits & Technical Provenance

All assets, procedural audio graphs, vector artwork, and simulations in **Monsoon Window** are original, self-contained, and redistribution-cleared.

## 1. Visual Artwork
- **Compartment Illustration (`src/graphics/compartmentSvg.ts`):** Original vector artwork created directly in SVG for this project, modeling an authentic Indian Railways (IR) Sleeper / 2AC compartment. Includes teak window framing, classic brass latches, iconic three-tier horizontal safety bars, quilted blue/teal leatherette lower berth seat #37, steaming clay chai kullad, and brass wall-mount reading lamp with beaded pull cord.
- **Monsoon Landscape Parallax (`src/graphics/landscapeCanvas.ts`):** Original multi-layer 60fps Canvas procedural scene depicting the Konkan Coast railway route (rolling thunder clouds, twilight sky gradient, coconut and toddy palm silhouettes, banyan trees, emerald paddy field water reflections, distant flickering kerosene village lanterns, and trackside telegraph poles with dipping copper wires).
- **Rain Physics & Glass Condensation (`src/graphics/rainCanvas.ts`):** Original procedural physics particle engine rendering wind-whipped outdoor rain streaks and glass condensation beads that run down the pane with surface tension.

## 2. Procedural Web Audio Design
To ensure zero broken external CDN links, zero licensing ambiguity, and zero audio loop seams, 100% of the soundscape is synthesized procedurally in real-time via the native browser **Web Audio API**:
- **Monsoon Rainfall:** Generated via Paul Kellet's filtered pink noise algorithm (`src/audio/noise.ts`), routed through dynamic BiquadFilter nodes with exponential frequency ramping based on window sash occlusion.
- **Carriage Rumble:** Low-frequency Brownian noise buffer simulating carriage suspension and bogie resonance over track ballast.
- **Track Clatter ("Ta-tak ... Ta-tak"):** Resonant bandpass-filtered triangle oscillators fired on a dual-bogie rhythm schedule (`src/audio/trackRhythm.ts`), synchronously matched to the visual train speed.
- **Berth Reading Lamp:** 50 Hz fundamental sine wave with subtle 100 Hz harmonic overtone recreating authentic Indian mains hum (`src/audio/lampHum.ts`), accompanied by a mechanical brass pull-chain click transient.
- **Focus Timer Completion Chime:** Tri-harmonic brass bell tone (528 Hz, 1056 Hz, 1584 Hz) with exponential decay envelope simulating a railway bell.

## 3. Typography & Dependencies
- System font stack (`system-ui`, `-apple-system`, `Courier New`) to guarantee zero network latency and privacy.
- Tooling: Vite & TypeScript for build bundling; Vitest for automated testing.
