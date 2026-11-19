# Monsoon Window Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a complete, responsive interactive Indian railway monsoon compartment web app with responsive window, lamp cord, landscape parallax, procedural Web Audio soundscapes, keyboard/mobile controls, reduced-motion mode, study timer, shareable presets, tests, and asset credits.

**Architecture:** Pure TypeScript + Vite architecture with no heavy runtime frameworks to maintain instant load times and 60fps rendering. A central reactive State Store orchestrates the Compartment Renderer (layered SVG + Canvas rain & parallax landscape), the Web Audio Synthesizer Engine (multi-layer noise, track rhythm, and lamp hum with smooth low-pass acoustic filtering), the URL Preset Synchronizer, and the Accessibility & Timer systems.

**Tech Stack:** TypeScript, Vite, Web Audio API, Canvas 2D API, CSS Custom Properties, Vitest.

**Spec:** Direct implementation of user request for "3 · Monsoon Window", an interactive cozy atmospheric compartment inspired by *Spirit City* and *A Soft Murmur*.

## Global Constraints

- Standalone project located in its own repository at `C:\Users\admin\.gemini\antigravity\scratch\monsoon-window`.
- Audio MUST start only after an intentional user tap/gesture (Web Audio autoplay policy).
- Zero external audio network dependencies: all audio is synthesized procedurally using Web Audio API nodes (pink noise, biquad filters, oscillators, LFOs) for seamless infinite looping and zero licensing risk.
- Preset links MUST encode settings entirely in the URL hash for zero-backend shareability.
- Strict accessibility compliance: full keyboard navigation, `prefers-reduced-motion` detection, manual still-view toggle, and clear ARIA states.
- 100% passing automated test suite with Vitest.

## Review Focus

1. **Audio Context Autoplay State:** Browsers suspend audio contexts until a deliberate user gesture; initial tap overlay must cleanly unlock and resume audio without pops or silent failures.
2. **Preset URL Serialization Round-trip:** Presets loaded from hash must cleanly restore all parameters (window position, lamp state, landscape speed, timer minutes, mute state, reduced-motion mode) without race conditions or overwriting the URL before initial state is applied.
3. **Audio Lowpass Filter Acoustic Transitions:** Toggling the window must smoothly ramp the biquad filter frequency (closed ~600Hz muffled vs open ~12kHz crisp downpour) via audio param ramps to prevent acoustic audio clicks/pops.
4. **Reduced Motion Graceful Degradation:** When reduced motion is active, animated parallax landscape loops and rapid rain streaks must pause or switch to a calm atmospheric still view while retaining audio ambiance.
5. **Timer Expiration Notification:** When the study timer hits 0:00, it must play a gentle compartment chime and visually indicate completion without disrupting ongoing ambient audio loops.

---

### Task 1: Project Scaffolding and Core Types

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `src/types.ts`
- Create: `src/state.ts`
- Test: `tests/state.test.ts`

**Interfaces:**
- Produces: `CompartmentState`, `CompartmentActions`, `AppStateStore`, `defaultState`
- Types:
  ```typescript
  export type WindowState = 'closed' | 'half' | 'open';
  export type LampState = 'off' | 'on';
  export type TrainSpeed = 'idle' | 'cruising' | 'express';
  export interface CompartmentState {
    window: WindowState;
    lamp: LampState;
    speed: TrainSpeed;
    muted: boolean;
    volume: number;
    reducedMotion: boolean;
    timerActive: boolean;
    timerDurationMinutes: number;
    timerRemainingSeconds: number;
    audioInitialized: boolean;
  }
  ```

- [ ] **Step 1: Write test for State Store & Actions (`tests/state.test.ts`)**
- [ ] **Step 2: Run test to confirm it fails before implementation**
- [ ] **Step 3: Implement `package.json`, `tsconfig.json`, `vite.config.ts`, `src/types.ts`, and `src/state.ts`**
- [ ] **Step 4: Run test to verify it passes**
- [ ] **Step 5: Git commit task deliverables**

---

### Task 2: URL Preset Engine & Round-Trip Serialization

**Files:**
- Create: `src/preset.ts`
- Test: `tests/preset.test.ts`

**Interfaces:**
- Consumes: `CompartmentState` from `src/types.ts`
- Produces: `serializePreset(state: CompartmentState): string`, `deserializePreset(hash: string): Partial<CompartmentState>`, `createShareableUrl(state: CompartmentState): string`

- [ ] **Step 1: Write unit tests for preset serialization, URL generation, and error-tolerant parsing (`tests/preset.test.ts`)**
- [ ] **Step 2: Run test to confirm failure**
- [ ] **Step 3: Implement `src/preset.ts` with compact hash encoding (e.g., `#w=open&l=on&s=express&m=0&v=80&rm=0&t=25`)**
- [ ] **Step 4: Verify round-trip idempotency in tests**
- [ ] **Step 5: Git commit task deliverables**

---

### Task 3: Procedural Web Audio Engine

**Files:**
- Create: `src/audio/noise.ts`
- Create: `src/audio/trackRhythm.ts`
- Create: `src/audio/lampHum.ts`
- Create: `src/audio/chime.ts`
- Create: `src/audio/engine.ts`
- Test: `tests/audio-math.test.ts`

**Interfaces:**
- Consumes: `CompartmentState`
- Produces: `AudioEngine` class with `init()`, `updateState(state: CompartmentState)`, `setMuted(muted: boolean)`, `setVolume(vol: number)`, `playChime()`, `playCordPull()`
- Internal nodes: Pink noise rain generator, BiquadFilter (cutoff modulated by window state: 600Hz closed -> 12000Hz open), resonant pulse oscillator for track rhythm (tempo modulated by speed: 0 bpm idle, 75 bpm cruising, 120 bpm express), 50Hz subtle sine hum modulated by lamp state.

- [ ] **Step 1: Write tests for audio parameters calculation & filter cutoffs (`tests/audio-math.test.ts`)**
- [ ] **Step 2: Run test to confirm failure**
- [ ] **Step 3: Implement procedural noise generators, rhythm scheduler, lamp hum, chime generator, and master `AudioEngine`**
- [ ] **Step 4: Run tests to verify audio parameter math passes**
- [ ] **Step 5: Git commit task deliverables**

---

### Task 4: Interactive Visual Compartment & Canvas Rain Layer

**Files:**
- Create: `src/graphics/compartmentSvg.ts`
- Create: `src/graphics/rainCanvas.ts`
- Create: `src/graphics/landscapeCanvas.ts`
- Create: `src/graphics/renderer.ts`
- Test: `tests/renderer-logic.test.ts`

**Interfaces:**
- Consumes: `CompartmentState`
- Produces: `SceneRenderer` that mounts SVG compartment artwork, coordinates the Canvas rain layer (streaks running down glass, splashes on windowsill), and Canvas parallax landscape (paddy fields, palm trees, monsoon dusk sky, telegraph wires, passing station lights).

- [ ] **Step 1: Write tests for renderer calculation (view bounds, rain droplet physics, parallax offsets) in `tests/renderer-logic.test.ts`**
- [ ] **Step 2: Run test to confirm failure**
- [ ] **Step 3: Implement authentic Indian railway compartment SVG (upper berth, leatherette cushion, brass window frame and grill, reading lamp with pull cord)**
- [ ] **Step 4: Implement Canvas rain simulation (glass streaks when closed, mist spray when open)**
- [ ] **Step 5: Implement Canvas multi-layer parallax landscape (dusk/night sky gradient, rolling monsoon clouds, silhouetted palms, telegraph poles, trackside lights)**
- [ ] **Step 6: Run tests and verify visual math**
- [ ] **Step 7: Git commit task deliverables**

---

### Task 5: Controls, Keyboard Shortcuts, Timer & UI Layer

**Files:**
- Create: `src/ui/controls.ts`
- Create: `src/ui/timer.ts`
- Create: `src/ui/modal.ts`
- Create: `src/ui/toast.ts`
- Create: `src/styles.css`
- Create: `index.html`
- Create: `src/main.ts`
- Test: `tests/timer.test.ts`

**Interfaces:**
- Consumes: `AppStateStore`, `AudioEngine`, `SceneRenderer`, `preset`
- Produces: Complete interactive UI, tap-to-start boarding screen, accessible controls bar, HUD clock/timer, keyboard listener (W, L, S, M, T, R), copy preset link with toast.

- [ ] **Step 1: Write unit tests for Timer state and tick calculations (`tests/timer.test.ts`)**
- [ ] **Step 2: Run test to confirm failure**
- [ ] **Step 3: Implement Timer logic with gentle finish chime trigger**
- [ ] **Step 4: Implement Controls overlay, interactive hot-spots on the window sash, lamp pull cord, and landscape**
- [ ] **Step 5: Implement Keyboard shortcuts and high-contrast accessibility focus indicators**
- [ ] **Step 6: Implement Preset share button with copy-to-clipboard and toast feedback**
- [ ] **Step 7: Wire everything together in `src/main.ts` and `index.html`**
- [ ] **Step 8: Run all unit tests**
- [ ] **Step 9: Git commit task deliverables**

---

### Task 6: Comprehensive QA, Verification & Documentation

**Files:**
- Create: `README.md` (5-minute quickstart, architecture, controls, test evidence)
- Create: `CREDITS.md` (Asset credits for original SVG art, procedural audio design, fonts)
- Test: Build production bundle (`npm run build`)
- Test: Full Vitest test suite (`npm run test`)
- Verify: Preset URL round-trip, keyboard shortcuts, mobile responsiveness, audio context unlocking

- [ ] **Step 1: Run complete test suite and fix any test regressions**
- [ ] **Step 2: Execute Vite production build and verify bundle zero-error output**
- [ ] **Step 3: Verify preset URL parsing and round-tripping across edge cases**
- [ ] **Step 4: Author `CREDITS.md` with transparent asset attribution**
- [ ] **Step 5: Author `README.md` with visual walkthrough, 5-minute setup, and keyboard cheat sheet**
- [ ] **Step 6: Git commit final release and record exact resume point**
