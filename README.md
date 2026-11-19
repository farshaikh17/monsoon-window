# 🌧️ Monsoon Window (बारिश की खिड़की)

> An interactive cozy Indian railway compartment soundscape and illustrated focus space. Open the window, pull the brass reading lamp cord, and watch the scenery shift from dusk into nighttime monsoon rain.

![Monsoon Window Compartment](https://raw.githubusercontent.com/user/monsoon-window/main/preview.png)

## 📖 Visual Walkthrough

Monsoon Window places you on Lower Berth #37 of an Indian Railways coach rolling through the lush Western Ghats / Konkan Coast during a steady monsoon twilight. Every element on screen acts as an organic control for both the image and the procedural soundscape:

1. **The Window Sash:**
   - **Visual:** A teakwood and glass sash that slides vertically between *Closed*, *Half*, and *Open*. Rain streaking and condensing on the glass updates dynamically.
   - **Audio:** A dynamic Biquad acoustic filter transitions the sound from a cozy, muffled interior patter (~650 Hz cutoff) to an invigorating, crisp outdoor downpour (~12,000 Hz cutoff).
2. **The Berth Reading Lamp:**
   - **Visual:** An authentic brass lamp fixture with a beaded pull cord. Pulling the cord toggles warm 2200K tungsten illumination across the teal leatherette seat and shifts the atmosphere from twilight dusk into deep midnight rain.
   - **Audio:** Plays a mechanical brass chain pull click and introduces a gentle 50 Hz electrical mains hum.
3. **The Passing Landscape & Speed:**
   - **Visual:** Multi-layer 60fps parallax showing rolling thunder clouds, distant banyan and coconut palms, emerald paddy fields with water reflections, flickering village lanterns, and trackside telegraph poles with dipping wires.
   - **Audio:** Toggling speed (*Stationary / Idle*, *Cruising*, *Express*) directly shifts the rhythm and tempo of the steel track clatter ("ta-tak ... ta-tak").

---

## 🚀 5-Minute Quickstart (Playable Demo)

### Prerequisites
- Node.js (v18+) & npm

### Run Locally
```bash
# 1. Clone repository or navigate to directory
cd C:\Users\admin\.gemini\antigravity\scratch\monsoon-window

# 2. Install dependencies (instant, minimal footprint)
npm install

# 3. Start local development server
npm run dev
```
Open **`http://localhost:3000`** in any modern web browser (desktop, tablet, or phone).

### Production Build
```bash
npm run build
npm run preview
```
The entire production bundle is under **16 kB (gzipped)** with zero external audio assets!

---

## ⌨️ Keyboard & Accessibility Controls

Monsoon Window can be completely inhabited via keyboard shortcuts or touch gestures:

| Key | Action | Details |
|---|---|---|
| <kbd>W</kbd> | **Toggle Window** | Cycles between Closed ➔ Half ➔ Open |
| <kbd>L</kbd> | **Pull Lamp Cord** | Toggles warm tungsten light & dusk/night shift |
| <kbd>S</kbd> | **Cycle Speed** | Shifts between Idle, Cruising, and Express |
| <kbd>M</kbd> | **Mute / Unmute** | Silences or restores audio smoothly |
| <kbd>T</kbd> | **Toggle Timer** | Starts or pauses the focus study countdown |
| <kbd>R</kbd> | **Still View** | Toggles Reduced Motion (freezes parallax scroll) |
| <kbd>?</kbd> | **Help & Guide** | Opens keyboard shortcuts and guide dialog |
| <kbd>Esc</kbd> | **Close Dialog** | Closes help dialog or overlays |

### Accessibility & Reduced Motion
- Auto-detects `prefers-reduced-motion` from OS settings and provides an explicit **Still View** button.
- In Still View, high-speed horizontal scrolling is disabled in favor of a calm, serene still frame with soft raindrops.
- Full `:focus-visible` high-contrast indicator rings and ARIA labels on all controls.

---

## 🔗 Shareable Atmosphere Presets

Monsoon Window allows anyone to share their exact cozy setup via URL hash links—no server database or account needed!

For example:
- **Night Express with Open Window:** `#w=open&l=on&s=express&m=0&v=80&rm=0&t=45`
- **Quiet Reading at Dusk (Closed Window, Still View):** `#w=closed&l=off&s=idle&m=0&v=60&rm=1&t=25`

Clicking the **"🔗 Share Atmosphere"** button in the top bar automatically copies your customized URL to the clipboard.

---

## 🧪 Automated Testing & QA

Run the full automated test suite:
```bash
npm test
```

### Test Coverage Highlights
- `tests/state.test.ts`: Reactive state store mutations, action dispatchers, volume clamping, and subscriber lifecycle.
- `tests/preset.test.ts`: URL preset serialization, deserialization, and error-tolerant recovery against malformed parameters.
- `tests/audio-math.test.ts`: Acoustic lowpass filter cutoff math (closed ~650Hz vs open ~12000Hz), track rhythm BPM schedules, and lamp hum gain bounds.
- `tests/renderer-logic.test.ts`: Window sash vertical offsets, parallax layer speed scaling, and rain particle boundary resets.
- `tests/timer.test.ts`: Countdown timer interval ticks, formatting (`MM:SS`), pause/resume, and completion chime event emission.
- `tests/integration-preset-roundtrip.test.ts`: Exhaustive matrix round-trip testing across all combinations of window, lamp, speed, volume, and timer parameters, as well as resilience against malicious or corrupted URLs.

---

## 📜 Credits & License

See [CREDITS.md](CREDITS.md) for full technical provenance.
- Original vector SVG illustrations and Canvas animations created specifically for Monsoon Window.
- 100% procedural sound design generated in real-time via the Web Audio API. Zero external audio file dependencies.
