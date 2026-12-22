import { isTrain } from './journey/trains';
import { CompartmentState, WindowState, LampState, TrainSpeed, TimeOfDay, RainLevel, WEATHERS } from './types';

export function serializePreset(state: CompartmentState): string {
  const params = new URLSearchParams();
  params.set('w', state.window);
  params.set('l', state.lamp);
  params.set('s', state.speed);
  params.set('d', state.byClock ? 'now' : state.time);
  params.set('p', state.rain);
  params.set('r', state.radio ? '1' : '0');
  params.set('m', state.muted ? '1' : '0');
  params.set('v', Math.round(state.volume * 100).toString());
  params.set('rm', state.reducedMotion ? '1' : '0');
  params.set('t', state.timerDurationMinutes.toString());
  if (state.train) params.set('tr', state.train);
  return `#${params.toString()}`;
}

export function deserializePreset(hash: string): Partial<CompartmentState> {
  if (!hash || hash === '#' || !hash.includes('=')) {
    return {};
  }

  const cleanHash = hash.startsWith('#') ? hash.slice(1) : hash;
  const params = new URLSearchParams(cleanHash);
  const patch: Partial<CompartmentState> = {};

  const windowVal = params.get('w');
  if (windowVal === 'closed' || windowVal === 'half' || windowVal === 'open') {
    patch.window = windowVal as WindowState;
  }

  const lampVal = params.get('l');
  if (lampVal === 'off' || lampVal === 'on') {
    patch.lamp = lampVal as LampState;
  }

  const speedVal = params.get('s');
  if (speedVal === 'idle' || speedVal === 'cruising' || speedVal === 'express') {
    patch.speed = speedVal as TrainSpeed;
  }

  const timeVal = params.get('d');
  if (timeVal === 'now') {
    patch.byClock = true;
  } else if (timeVal === 'dawn' || timeVal === 'day' || timeVal === 'dusk' || timeVal === 'night') {
    patch.time = timeVal as TimeOfDay;
  } else if (patch.lamp) {
    // Links made before time of day had its own control: the lamp implied it.
    patch.time = patch.lamp === 'on' ? 'night' : 'dusk';
  }

  const rainVal = params.get('p');
  if (WEATHERS.includes(rainVal as RainLevel)) {
    patch.rain = rainVal as RainLevel;
  }

  const radioVal = params.get('r');
  if (radioVal === '1' || radioVal === '0') {
    patch.radio = radioVal === '1';
  }

  const mutedVal = params.get('m');
  if (mutedVal === '1' || mutedVal === '0') {
    patch.muted = mutedVal === '1';
  }

  const volVal = params.get('v');
  if (volVal !== null) {
    const parsedVol = parseInt(volVal, 10);
    if (!isNaN(parsedVol) && parsedVol >= 0 && parsedVol <= 100) {
      patch.volume = parsedVol / 100;
    }
  }

  const rmVal = params.get('rm');
  if (rmVal === '1' || rmVal === '0') {
    patch.reducedMotion = rmVal === '1';
  }

  const timerVal = params.get('t');
  if (timerVal !== null) {
    const parsedTimer = parseInt(timerVal, 10);
    if (!isNaN(parsedTimer) && parsedTimer >= 1 && parsedTimer <= 120) {
      patch.timerDurationMinutes = parsedTimer;
      patch.timerRemainingSeconds = parsedTimer * 60;
    }
  }

  const train = params.get('tr');
  if (isTrain(train)) patch.train = train;

  // Only links made to be shared say where the train is; the address bar does not, so a bookmark never moves you.
  const place = params.get('a');
  if (place && /^\d{1,2}$/.test(place)) patch.stationIndex = +place;

  return patch;
}

export function createShareableUrl(state: CompartmentState, baseUrl?: string): string {
  const hash = `${serializePreset(state)}&a=${state.stationIndex}`;
  const base = baseUrl || (typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '');
  return `${base}${hash}`;
}
