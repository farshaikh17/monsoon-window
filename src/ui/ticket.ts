import { STATIONS } from '../journey/stations';
import { trainOf } from '../journey/trains';
import { describeMinutes, type Ride } from '../journey/rides';

export const TICKET_W = 1200, TICKET_H = 660;
export interface TicketLook { ride: Ride; number: number; punched: boolean; stamped: boolean }

const INK = 'rgb(38,30,26)', RED = 'rgb(168,38,32)';
const seeded = (n: number) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };

/** Draws the round rubber stamp of a station, slightly worn. */
export function paintStamp(c: CanvasRenderingContext2D, station: number, x: number, y: number, r: number, turn: number, colour: string) {
  const s = STATIONS[station], cv = document.createElement('canvas'); cv.width = cv.height = Math.ceil(r * 2.2); const k = cv.getContext('2d')!; k.translate(cv.width / 2, cv.height / 2);
  k.strokeStyle = k.fillStyle = colour; k.lineCap = k.lineJoin = 'round';
  k.lineWidth = r * 0.045; k.beginPath(); k.arc(0, 0, r * 0.96, 0, 7); k.stroke(); k.lineWidth = r * 0.02; k.beginPath(); k.arc(0, 0, r * 0.64, 0, 7); k.stroke();
  const arc = (text: string, font: string, rad: number, mid: number, flip: boolean) => {
    k.font = font; k.textAlign = 'center'; k.textBaseline = 'middle'; const chars = [...text], ws = chars.map((ch) => k.measureText(ch).width + r * 0.035), total = ws.reduce((a, b) => a + b, 0); let a = -total / 2;
    chars.forEach((ch, i) => { const at = mid + ((flip ? -1 : 1) * (a + ws[i] / 2)) / rad; a += ws[i]; k.save(); k.rotate(at); k.translate(0, flip ? rad : -rad); k.fillText(ch, 0, 0); k.restore(); });
  };
  const size = Math.min(0.27, 2.5 / s.name.length); arc(s.name.toUpperCase(), `700 ${r * size}px Khand`, r * 0.79, 0, false); arc('MONSOON WINDOW', `600 ${r * 0.17}px Khand`, r * 0.8, 0, true);
  k.save(); const z = (r * 0.92) / 48; k.scale(z, z); k.translate(-24, -24); k.lineWidth = 2.1; k.stroke(new Path2D(s.stamp)); k.restore();
  // Dry patches where the pad had no ink
  k.globalCompositeOperation = 'destination-out'; const rnd = seeded(station * 71 + 13); for (let i = 0; i < 420; i++) { k.globalAlpha = 0.25 + rnd() * 0.6; k.beginPath(); k.arc((rnd() - 0.5) * r * 2.1, (rnd() - 0.5) * r * 2.1, rnd() * r * 0.022, 0, 7); k.fill(); }
  c.save(); c.translate(x, y); c.rotate(turn); c.globalCompositeOperation = 'multiply'; c.drawImage(cv, -cv.width / 2, -cv.height / 2); c.restore();
}

function fit(c: CanvasRenderingContext2D, text: string, font: (px: number) => string, px: number, max: number): number {
  c.font = font(px); while (px > 20 && c.measureText(text).width > max) c.font = font((px -= 2)); return px;
}

/** A stiff card ticket, in the manner of the old railway kind. */
export function paintTicket(cv: HTMLCanvasElement, { ride, number, punched, stamped }: TicketLook) {
  cv.width = TICKET_W; cv.height = TICKET_H; const c = cv.getContext('2d')!, W = TICKET_W, H = TICKET_H, from = STATIONS[ride.from], to = STATIONS[ride.to], rnd = seeded(number * 131 + 7);
  c.clearRect(0, 0, W, H); c.save(); c.beginPath(); c.roundRect(0, 0, W, H, 16); c.clip();
  c.fillStyle = 'rgb(240,226,192)'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${rnd() > 0.5 ? '255,250,230' : '130,96,48'},${rnd() * 0.11})`; c.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 12, 1 + rnd() * 1.6); }
  // Fine wavy safety print across the middle
  c.strokeStyle = 'rgba(38,112,122,.17)'; c.lineWidth = 1.6; for (let j = 0; j < 26; j++) { c.beginPath(); for (let x = 0; x <= W; x += 10) { const y = 128 + j * 16 + Math.sin(x * 0.021 + j * 0.55) * 11; if (x) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
  const train = ride.train && trainOf(ride.train), band = train ? `rgb(${train.seat.join(',')})` : RED; c.fillStyle = band; c.fillRect(0, 0, W, 104); c.fillRect(0, H - 22, W, 22);
  c.fillStyle = 'rgb(246,234,204)'; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.font = '700 58px Khand'; c.fillText('Monsoon Window', 50, 72); c.textAlign = 'right'; c.font = '600 38px Khand'; c.fillText(train ? `${train.name}, seat 37` : 'Window seat 37', W - 50, 68);
  const y = 262, half = 440; c.fillStyle = INK;
  c.textAlign = 'left'; fit(c, from.name, (p) => `700 ${p}px Khand`, 100, half); c.fillText(from.name, 50, y); c.font = '600 42px Khand, Catamaran, "Hind Siliguri", "Noto Nastaliq Urdu"'; c.fillStyle = 'rgba(38,30,26,.72)'; c.fillText(from.local, 52, y + 56);
  c.fillStyle = INK; c.textAlign = 'right'; fit(c, to.name, (p) => `700 ${p}px Khand`, 100, half); c.fillText(to.name, W - 50, y); c.font = '600 42px Khand, Catamaran, "Hind Siliguri", "Noto Nastaliq Urdu"'; c.fillStyle = 'rgba(38,30,26,.72)'; c.fillText(to.local, W - 52, y + 56);
  c.strokeStyle = band; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(W / 2 - 58, y - 28); c.lineTo(W / 2 + 54, y - 28); c.moveTo(W / 2 + 28, y - 54); c.lineTo(W / 2 + 56, y - 28); c.lineTo(W / 2 + 28, y - 2); c.stroke();
  c.textAlign = 'left'; c.fillStyle = INK; if (ride.task) { let t = ride.task; const px = fit(c, t, (p) => `600 ${p}px Mukta`, 50, 740); if (px <= 28) while (c.measureText(t + '…').width > 740 && t.length > 4) t = t.slice(0, -1); c.fillText(t === ride.task ? t : t + '…', 50, 420); }
  const when = new Date(ride.at); c.font = '700 66px Khand'; const time = ride.minutes ? describeMinutes(ride.minutes) : stamped ? 'A short hop' : 'Open ticket'; c.fillText(time, 50, 540);
  c.font = '400 32px Mukta'; c.fillStyle = 'rgba(38,30,26,.78)'; c.fillText(when.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }), 52, 594);
  c.save(); c.textAlign = 'right'; c.font = '700 44px Khand'; c.fillStyle = INK; if (!stamped) c.fillText(String(number).padStart(4, '0'), W - 50, 592); else c.fillText(String(number).padStart(4, '0'), 640, 592); c.restore();
  if (stamped) paintStamp(c, ride.to, 900, 470, 158, -0.16 + rnd() * 0.24, 'rgb(28,62,128)');
  c.restore();
  if (punched) { c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(W / 2, H - 4, 34, 0, 7); c.fill(); c.restore(); }
}

export function describeTicket(r: Ride): string { return `${STATIONS[r.from].name} to ${STATIONS[r.to].name}${r.minutes ? `, ${describeMinutes(r.minutes)}` : ''}${r.task ? `, ${r.task}` : ''}`; }

/** Hands the picture to the phone's share sheet, or saves it. */
export async function saveTicket(cv: HTMLCanvasElement, name: string) {
  const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, 'image/png')); if (!blob) throw new Error('No picture');
  const file = new File([blob], name, { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { if ((e as Error).name !== 'AbortError') throw e; } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
