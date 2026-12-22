import type { Train } from '../journey/trains';

const tint = (c: number[], k = 1, lift = 0) => `rgb(${c.map((v) => Math.min(255, Math.max(0, v * k + lift)) | 0).join(',')})`;
/** The inside of the compartment, painted flat; the shader lights it. */
export interface Rect { x: number; y: number; w: number; h: number; }
export interface Layout {
  w: number; h: number; portrait: boolean; dock: number;
  win: Rect; lamp: Rect; chain: Rect; chai: Rect; radio: Rect; diary: Rect; bag: Rect | null; curtain: Rect; plate: Rect | null; bulb: { x: number; y: number };
}

export function layoutRoom(w: number, h: number): Layout {
  const portrait = w < h * 0.95;
  const short = h < 560;
  const dock = portrait ? Math.min(344, h * 0.44) : short ? 118 : w < 1180 ? 196 : 186;
  const ledge = short ? 22 : 40;
  const topGap = portrait ? Math.max(104, h * 0.15) : Math.max(18, h * 0.05);
  const wh = h - dock - ledge - topGap;
  const ww = portrait ? w * 0.88 : Math.min(w * 0.76, wh * 1.95);
  const win = { x: (w - ww) / 2, y: topGap, w: ww, h: wh };
  const side = win.x;
  const lw = portrait ? 74 : Math.max(58, Math.min(130, side * 0.56));
  const lamp = portrait ? { x: win.x + 6, y: 8, w: lw, h: lw * 1.28 } : { x: side * 0.5 - lw / 2, y: win.y + wh * 0.13, w: lw, h: lw * 1.28 };
  const cw = portrait ? 116 : Math.max(76, Math.min(168, side * 0.74));
  const chain = portrait ? { x: win.x + ww - cw - 4, y: 12, w: cw, h: cw * 0.72 } : { x: w - side * 0.5 - cw / 2, y: win.y + wh * 0.14, w: cw, h: cw * 0.72 };
  const ch = Math.min(96, wh * 0.19);
  const chai = { x: win.x + ww * (portrait ? 0.76 : 0.8), y: win.y + wh + ledge * 0.42 - ch, w: ch * 0.7, h: ch };
  const foot = win.y + wh + ledge * 0.42;
  const rh = ch * (portrait ? 0.9 : 1.08), radio = { x: win.x + ww * (portrait ? 0.13 : 0.15), y: foot - rh, w: rh * 1.26, h: rh };
  const dh = ch * 1.0, diary = { x: radio.x + radio.w + (portrait ? 6 : 18), y: foot - dh, w: dh * 0.74, h: dh };
  const b = Math.min(1.25, side / 170), bag = !portrait && side > 120 && wh > 330 ? { x: w - side * 0.5 - 50 * b, y: win.y + wh * 0.47 - 12 * b, w: 104 * b, h: 226 * b } : null;
  const cwid = portrait ? ww * 0.17 : Math.min(ww * 0.15, wh * 0.26);
  const curtain = { x: win.x - 14, y: win.y - Math.max(16, wh * 0.036) * 0.7, w: cwid, h: wh + ledge * 0.55 };
  // The train's name, on an enamel plate: beside the window, or between the lamp and the chain on a phone
  const pk = Math.min(1.1, side / 190), gap = chain.x - (lamp.x + lamp.w), plate = portrait ? (gap > 84 ? { x: lamp.x + lamp.w + gap / 2 - Math.min(150, gap - 12) / 2, y: 16, w: Math.min(150, gap - 12), h: 46 } : null) : side > 120 && wh > 330 ? { x: side * 0.5 - 78 * pk, y: win.y + wh * 0.66 + 46 * Math.min(1, side / 210), w: 156 * pk, h: 60 * pk } : null;
  return { w, h, portrait, dock, win, plate, lamp, chain, chai, radio, diary, bag, curtain, bulb: { x: lamp.x + lamp.w * 0.5, y: lamp.y + lamp.h * 0.62 } };
}

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
}

export function paintRoom(c: CanvasRenderingContext2D, L: Layout, train: Train) {
  const { w, h, win } = L;
  c.clearRect(0, 0, w, h);
  // Laminate, in the colour of the train
  c.fillStyle = tint(train.wall); c.fillRect(0, 0, w, h);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${r() > 0.5 ? '255,255,246' : '58,78,66'},${r() * 0.055})`; c.fillRect(r() * w, r() * h, 1 + r() * 1.6, 8 + r() * 70); }
  // Panel joints under riveted aluminium strips
  const strip = (x: number, y: number, len: number, vert: boolean) => {
    const t = 9, g = vert ? c.createLinearGradient(x, 0, x + t, 0) : c.createLinearGradient(0, y, 0, y + t);
    g.addColorStop(0, 'rgb(206,210,204)'); g.addColorStop(0.45, 'rgb(236,238,232)'); g.addColorStop(1, 'rgb(112,118,114)');
    c.fillStyle = 'rgba(20,30,26,.3)'; c.fillRect(vert ? x + 2 : x, vert ? y : y + 3, vert ? t + 2 : len, vert ? len : t + 2);
    c.fillStyle = g; c.fillRect(x, y, vert ? t : len, vert ? len : t);
    for (let k = 22; k < len; k += 64) { const X = vert ? x + t / 2 : x + k, Y = vert ? y + k : y + t / 2; c.fillStyle = 'rgba(40,46,44,.6)'; c.beginPath(); c.arc(X + 0.6, Y + 0.8, 2.3, 0, 7); c.fill(); c.fillStyle = 'rgb(226,230,224)'; c.beginPath(); c.arc(X, Y, 1.9, 0, 7); c.fill(); }
  };
  if (!L.portrait) { strip(Math.max(8, win.x * 0.06), 0, h, true); strip(w - Math.max(8, win.x * 0.06) - 9, 0, h, true); }
  // A painted border along the wall
  const border = (y: number, hh: number) => { c.fillStyle = tint(train.trim); c.fillRect(0, y, w, hh); c.fillStyle = tint(train.trim, 0.6); c.fillRect(0, y + hh, w, 1.5); c.fillStyle = tint(train.print); for (let x = 9; x < w; x += hh * 1.5) { c.beginPath(); c.moveTo(x, y + hh * 0.18); c.lineTo(x + hh * 0.36, y + hh / 2); c.lineTo(x, y + hh * 0.82); c.lineTo(x - hh * 0.36, y + hh / 2); c.fill(); } };
  border(0, L.portrait ? 9 : 13); if (!L.portrait) border(win.y + win.h * 0.965, 17);
  // Rust and damp creeping from the frame
  for (let i = 0; i < 70; i++) { const x = win.x - 20 + r() * (win.w + 40); c.fillStyle = `rgba(92,58,34,${r() * 0.1})`; c.fillRect(x, win.y + win.h + 8, 1 + r() * 3, 10 + r() * 60); }
  // Frame
  const f = Math.max(16, win.h * 0.036);
  c.save(); c.shadowColor = 'rgba(10,20,16,.5)'; c.shadowBlur = 18; c.shadowOffsetY = 5;
  const fg = c.createLinearGradient(win.x, win.y - f, win.x + win.w * 0.25, win.y + win.h + f);
  fg.addColorStop(0, 'rgb(226,230,224)'); fg.addColorStop(0.3, 'rgb(166,174,168)'); fg.addColorStop(0.55, 'rgb(204,210,204)'); fg.addColorStop(1, 'rgb(128,136,130)');
  c.fillStyle = fg; rr(c, win.x - f, win.y - f, win.w + f * 2, win.h + f * 2, f * 1.7); c.fill(); c.restore();
  c.strokeStyle = 'rgba(255,255,250,.65)'; c.lineWidth = 1.5; rr(c, win.x - f + 1.5, win.y - f + 1.5, win.w + f * 2 - 3, win.h + f * 2 - 3, f * 1.6); c.stroke();
  for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(255,255,255,${r() * 0.09})`; const y = win.y - f + r() * (win.h + 2 * f); c.fillRect(win.x - f + 2, y, f - 5, 0.7); c.fillRect(win.x + win.w + 4, y, f - 6, 0.7); }
  const screws: [number, number][] = [];
  for (let i = 0; i < 5; i++) { const t = (i + 0.5) / 5; screws.push([win.x + win.w * t, win.y - f / 2], [win.x - f / 2, win.y + win.h * t], [win.x + win.w + f / 2, win.y + win.h * t]); }
  for (const [x, y] of screws) { c.fillStyle = 'rgb(104,110,106)'; c.beginPath(); c.arc(x, y, 3.6, 0, 7); c.fill(); c.strokeStyle = 'rgb(48,52,50)'; c.lineWidth = 1.2; const a = x * 1.3 + y; c.beginPath(); c.moveTo(x - Math.cos(a) * 3, y - Math.sin(a) * 3); c.lineTo(x + Math.cos(a) * 3, y + Math.sin(a) * 3); c.stroke(); }
  // Curtain rod across the head of the frame
  { const y = win.y - f * 0.62, g = c.createLinearGradient(0, y - 5, 0, y + 5); g.addColorStop(0, 'rgb(244,214,142)'); g.addColorStop(0.5, 'rgb(190,142,66)'); g.addColorStop(1, 'rgb(92,60,24)'); c.fillStyle = 'rgba(10,20,16,.3)'; c.fillRect(win.x - f, y + 4, win.w + f * 2, 5); c.fillStyle = g; rr(c, win.x - f - 6, y - 4, win.w + f * 2 + 12, 8, 4); c.fill(); for (const x of [win.x - f - 8, win.x + win.w + f + 8]) { c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); } }
  c.fillStyle = 'rgb(24,28,27)'; rr(c, win.x - 6, win.y - 6, win.w + 12, win.h + 12, 15); c.fill(); // rubber gasket
  // Folding table
  const ty = win.y + win.h + f * 0.35, th = h - L.dock - ty, tx = win.x - f * 0.6, tw = win.w + f * 1.2;
  c.fillStyle = 'rgba(10,20,16,.4)'; c.fillRect(tx + 6, ty + th - 2, tw - 12, 14);
  const tg = c.createLinearGradient(0, ty, 0, ty + th); tg.addColorStop(0, 'rgb(150,104,66)'); tg.addColorStop(0.72, 'rgb(178,126,82)'); tg.addColorStop(0.73, 'rgb(222,224,214)'); tg.addColorStop(1, 'rgb(118,122,116)');
  c.fillStyle = tg; rr(c, tx, ty, tw, th, 4); c.fill();
  for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(66,34,16,${r() * 0.22})`; c.fillRect(tx + 4 + r() * tw * 0.8, ty + 1 + r() * th * 0.66, 30 + r() * tw * 0.18, 0.9); }
  // Seat back in buttoned rexine
  const sy = h - L.dock, sg = c.createLinearGradient(0, sy, 0, h);
  sg.addColorStop(0, tint(train.seat, 1.25, 42)); sg.addColorStop(0.07, tint(train.seat, 1.15, 10)); sg.addColorStop(0.4, tint(train.seat)); sg.addColorStop(1, tint(train.seat, 0.68));
  c.fillStyle = sg; c.fillRect(0, sy, w, L.dock);
  for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(${r() > 0.5 ? '236,232,220' : '0,8,14'},${r() * 0.07})`; c.fillRect(r() * w, sy + r() * L.dock, 1 + r() * 7, 1); }
  c.strokeStyle = 'rgba(0,0,0,.42)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, sy + 9); c.lineTo(w, sy + 9); c.stroke();
  c.setLineDash([6, 5]); c.strokeStyle = 'rgba(240,236,220,.4)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, sy + 14); c.lineTo(w, sy + 14); c.stroke(); c.setLineDash([]);
  // The opening itself
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; rr(c, win.x, win.y, win.w, win.h, 10); c.fill(); c.globalCompositeOperation = 'source-over';
  if (L.plate) {
    const q = L.plate, fit = (t: string, px: number, y: number) => { c.font = `700 ${px}px Khand`; c.fillText(t, q.x + q.w / 2, q.y + q.h * y, q.w * 0.88); }, dark = train.body[0] + train.body[1] + train.body[2] < 480;
    c.fillStyle = 'rgba(10,16,16,.4)'; rr(c, q.x + 2, q.y + 4, q.w, q.h, 5); c.fill(); c.fillStyle = tint(train.body); rr(c, q.x, q.y, q.w, q.h, 5); c.fill(); c.strokeStyle = tint(dark ? train.band : train.line); c.lineWidth = Math.max(1.5, q.h * 0.04); rr(c, q.x + 4, q.y + 4, q.w - 8, q.h - 8, 3); c.stroke();
    c.fillStyle = dark ? 'rgb(252,246,228)' : tint(train.line); c.textAlign = 'center'; c.textBaseline = 'middle'; fit(train.local, q.h * 0.4, 0.4); fit(train.name, q.h * 0.27, 0.74);
  }
  if (!L.portrait && win.x > 120 && win.h > 330) {
    // Berth plate
    const px = win.x * 0.5, py = win.y + win.h * 0.66, k = Math.min(1, win.x / 210);
    c.fillStyle = 'rgba(10,20,16,.35)'; rr(c, px - 52 * k, py - 30 * k, 106 * k, 66 * k, 5); c.fill();
    c.fillStyle = 'rgb(226,228,216)'; rr(c, px - 53 * k, py - 33 * k, 106 * k, 66 * k, 5); c.fill();
    c.fillStyle = 'rgb(24,58,88)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${40 * k}px Khand`; c.fillText('37', px - 22 * k, py + 3 * k);
    c.font = `600 ${15 * k}px Khand`; c.fillText('खिड़की', px + 24 * k, py - 9 * k); c.fillText('Window', px + 24 * k, py + 11 * k);
  }
}

/** Lamp, alarm chain and tea, on one sheet. Cells are 256 square. */
export function paintProps(): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const c = cv.getContext('2d')!;
  // Reading lamp (0,0) 200x256
  c.fillStyle = 'rgba(10,20,16,.35)'; c.beginPath(); c.ellipse(106, 66, 40, 40, 0, 0, 7); c.fill();
  let g = c.createRadialGradient(90, 48, 4, 100, 60, 42); g.addColorStop(0, 'rgb(250,232,176)'); g.addColorStop(0.5, 'rgb(190,142,66)'); g.addColorStop(1, 'rgb(104,68,28)');
  c.fillStyle = g; c.beginPath(); c.arc(100, 60, 38, 0, 7); c.fill();
  c.strokeStyle = 'rgb(172,124,56)'; c.lineWidth = 13; c.beginPath(); c.moveTo(100, 60); c.lineTo(100, 104); c.stroke(); c.strokeStyle = 'rgb(240,212,144)'; c.lineWidth = 3; c.beginPath(); c.moveTo(97, 62); c.lineTo(97, 104); c.stroke();
  let sg = c.createLinearGradient(26, 0, 174, 0); sg.addColorStop(0, 'rgb(98,62,26)'); sg.addColorStop(0.28, 'rgb(236,196,116)'); sg.addColorStop(0.5, 'rgb(192,140,62)'); sg.addColorStop(1, 'rgb(84,50,20)');
  c.fillStyle = sg; c.beginPath(); c.moveTo(78, 98); c.quadraticCurveTo(76, 130, 24, 164); c.lineTo(176, 164); c.quadraticCurveTo(124, 130, 122, 98); c.closePath(); c.fill();
  c.fillStyle = 'rgb(120,82,36)'; c.beginPath(); c.ellipse(100, 164, 76, 12, 0, 0, 7); c.fill();
  c.fillStyle = 'rgb(226,206,160)'; c.beginPath(); c.ellipse(100, 166, 64, 8, 0, 0, 7); c.fill(); c.beginPath(); c.arc(100, 168, 19, 0, Math.PI); c.fill();
  c.fillStyle = 'rgb(206,170,96)'; for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(150, 176 + i * 5.2, 1.9, 0, 7); c.fill(); } c.beginPath(); c.ellipse(150, 244, 5, 8, 0, 0, 7); c.fill();
  // Alarm chain plate (256,0) 350x130, and pull handle (256,140)
  c.save(); c.translate(256, 0); c.fillStyle = 'rgba(10,20,16,.35)'; c.beginPath(); c.roundRect(4, 6, 346, 128, 8); c.fill();
  c.fillStyle = 'rgb(232,232,220)'; c.beginPath(); c.roundRect(0, 0, 346, 128, 8); c.fill(); c.strokeStyle = 'rgb(176,28,26)'; c.lineWidth = 5; c.beginPath(); c.roundRect(7, 7, 332, 114, 5); c.stroke();
  c.fillStyle = 'rgb(168,24,24)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 33px Khand'; c.fillText('गाड़ी रोकने के लिए ज़ंजीर खींचिए', 173, 44, 312); c.font = '700 35px Khand'; c.fillText('To stop train, pull chain', 173, 88, 312); c.restore();
  c.save(); c.translate(256, 150);
  c.strokeStyle = 'rgb(150,156,150)'; c.lineWidth = 5; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(173, 6 + i * 11, i % 2 ? 3 : 6, 8, 0, 0, 7); c.stroke(); }
  c.fillStyle = 'rgba(10,20,16,.3)'; c.beginPath(); c.roundRect(103, 84, 148, 32, 16); c.fill();
  g = c.createRadialGradient(150, 88, 2, 173, 94, 90); g.addColorStop(0, 'rgb(255,138,112)'); g.addColorStop(0.25, 'rgb(216,38,30)'); g.addColorStop(1, 'rgb(122,12,12)');
  c.fillStyle = g; c.beginPath(); c.roundRect(98, 78, 150, 30, 15); c.fill(); c.restore();
  // Cloth bag on its hook
  c.save(); c.translate(670, 280); let bg0: CanvasGradient;
    c.strokeStyle = 'rgb(150,52,40)'; c.lineWidth = 6; c.beginPath(); c.moveTo(-28, 86); c.quadraticCurveTo(-8, 30, 0, 6); c.quadraticCurveTo(8, 30, 32, 86); c.stroke();
    bg0 = c.createLinearGradient(-38, 0, 42, 0); bg0.addColorStop(0, 'rgb(206,94,54)'); bg0.addColorStop(0.5, 'rgb(184,66,46)'); bg0.addColorStop(1, 'rgb(128,42,36)');
    c.fillStyle = bg0; c.beginPath(); c.moveTo(-32, 80); c.quadraticCurveTo(-42, 160, -34, 198); c.quadraticCurveTo(4, 208, 40, 198); c.quadraticCurveTo(46, 150, 36, 80); c.quadraticCurveTo(2, 92, -32, 80); c.fill();
    c.fillStyle = 'rgb(236,186,74)'; c.fillRect(-37, 122, 77, 3); c.fillRect(-37, 158, 77, 3);
    for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-34 + i * 12.6, 154); c.lineTo(-28 + i * 12.6, 130); c.lineTo(-22 + i * 12.6, 154); c.fill(); }
    for (let i = 0; i < 12; i++) { c.fillRect(-32 + i * 6.2, 199, 2, 9); }
    c.fillStyle = 'rgb(212,216,208)'; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); c.fillStyle = 'rgb(96,102,98)'; c.beginPath(); c.arc(0, 1, 4.6, 0, 7); c.fill();
  c.restore();
  // Transistor radio
  c.save(); c.translate(4, 272);
  c.fillStyle = 'rgba(20,8,2,.42)'; c.beginPath(); c.ellipse(150, 226, 138, 8, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgb(196,198,190)'; c.lineWidth = 4; c.beginPath(); c.moveTo(248, 62); c.lineTo(286, 2); c.stroke();
  c.strokeStyle = 'rgb(92,56,36)'; c.lineWidth = 9; c.beginPath(); c.moveTo(40, 60); c.quadraticCurveTo(150, 14, 236, 60); c.stroke();
  g = c.createLinearGradient(0, 56, 0, 226); g.addColorStop(0, 'rgb(214,84,52)'); g.addColorStop(0.1, 'rgb(186,58,38)'); g.addColorStop(1, 'rgb(116,30,24)'); c.fillStyle = g; c.beginPath(); c.roundRect(12, 54, 276, 172, 16); c.fill();
  c.fillStyle = 'rgb(232,222,196)'; c.beginPath(); c.roundRect(24, 68, 252, 144, 9); c.fill();
  c.fillStyle = 'rgb(64,42,32)'; c.beginPath(); c.roundRect(34, 80, 130, 120, 7); c.fill(); c.fillStyle = 'rgb(176,140,84)'; for (let i = 0; i < 13; i++) for (let j = 0; j < 12; j++) { c.beginPath(); c.arc(43 + i * 9.4, 89 + j * 9.4, 2.7, 0, 7); c.fill(); }
  c.fillStyle = 'rgb(44,36,30)'; c.beginPath(); c.roundRect(176, 80, 90, 46, 5); c.fill(); c.fillStyle = 'rgb(246,206,120)'; c.beginPath(); c.roundRect(181, 85, 80, 36, 3); c.fill();
  c.fillStyle = 'rgb(66,40,24)'; for (let i = 0; i < 12; i++) c.fillRect(186 + i * 6.3, 92, 1.4, i % 3 ? 7 : 13); c.fillStyle = 'rgb(196,40,30)'; c.fillRect(222, 88, 2.6, 30); c.font = '700 14px Khand'; c.fillStyle = 'rgb(66,40,24)'; c.textAlign = 'center'; c.fillText('MW', 204, 112);
  for (const x of [198, 244]) { g = c.createRadialGradient(x - 5, 158, 2, x, 164, 20); g.addColorStop(0, 'rgb(250,248,236)'); g.addColorStop(0.6, 'rgb(170,168,156)'); g.addColorStop(1, 'rgb(86,82,74)'); c.fillStyle = g; c.beginPath(); c.arc(x, 164, 18, 0, 7); c.fill(); c.strokeStyle = 'rgb(66,60,52)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, 164); c.lineTo(x + 9, 153); c.stroke(); }
  c.restore();
  // Diary, a ticket showing for a bookmark
  c.save(); c.translate(330, 286);
  c.fillStyle = 'rgba(20,8,2,.42)'; c.beginPath(); c.ellipse(84, 214, 80, 7, 0, 0, 7); c.fill();
  c.fillStyle = 'rgb(236,206,140)'; c.save(); c.rotate(0.05); c.fillRect(92, -4, 34, 44); c.fillStyle = 'rgb(178,44,36)'; c.fillRect(92, 6, 34, 7); c.restore();
  c.fillStyle = 'rgb(236,230,210)'; c.beginPath(); c.roundRect(20, 18, 130, 196, 5); c.fill();
  g = c.createLinearGradient(8, 0, 146, 0); g.addColorStop(0, 'rgb(20,50,60)'); g.addColorStop(0.12, 'rgb(38,92,104)'); g.addColorStop(0.16, 'rgb(24,64,76)'); g.addColorStop(0.3, 'rgb(40,96,108)'); g.addColorStop(1, 'rgb(28,72,84)'); c.fillStyle = g; c.beginPath(); c.roundRect(8, 14, 136, 200, 7); c.fill();
  c.strokeStyle = 'rgb(226,180,84)'; c.lineWidth = 2.5; c.beginPath(); c.roundRect(38, 28, 94, 172, 4); c.stroke(); c.fillStyle = 'rgb(236,192,96)'; c.font = '700 25px Khand'; c.textAlign = 'center'; c.fillText('Tickets', 85, 82); c.lineWidth = 3; c.beginPath(); c.moveTo(60, 160); c.lineTo(75, 112); c.moveTo(110, 160); c.lineTo(95, 112); c.moveTo(64, 148); c.lineTo(106, 148); c.moveTo(68, 134); c.lineTo(102, 134); c.moveTo(73, 120); c.lineTo(97, 120); c.stroke();
  c.restore();
  return cv;
}

/** A block-printed curtain in the train's own colours, caught back with a band. */
export function paintCurtain(train: Train): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = 384; cv.height = 1024; const c = cv.getContext('2d')!, W = 384, H = 1024, tie = 0.6;
  const edge = (t: number) => t < tie ? 0.93 - 0.5 * Math.pow(t / tie, 2.1) : 0.43 + 0.3 * Math.pow((t - tie) / (1 - tie), 0.6);
  for (let y = 0; y < H; y++) {
    const t = y / H, w = edge(t) * W;
    for (let x = 0; x < w; x += 2) {
      const u = x / w, fold = Math.sin(u * 34 + Math.sin(t * 5) * 0.5) * 0.5 + 0.5, soft = Math.sin(u * 13 + 1) * 0.5 + 0.5, k = (0.36 + 0.5 * fold + 0.24 * soft) * (1 - 0.35 * Math.exp(-Math.pow((t - tie) * 14, 2)));
      const v = t * 34 + Math.sin(u * 34) * 0.15, cu = u * 11, row = Math.floor(v), fx = ((cu + (row % 2) * 0.5) % 1) - 0.5, fy = (v % 1) - 0.5, d = Math.hypot(fx, fy * 1.1), motif = d < 0.2 && d > 0.11 || d < 0.055, hem = u > 0.93 || t > 0.965;
      const col = hem ? train.hem : motif ? train.print : train.cloth;
      c.fillStyle = `rgb(${col[0] * k * 1.1},${col[1] * k * 1.05},${col[2] * k})`; c.fillRect(x, y, 2, 1);
    }
  }
  const by = H * tie, bw = edge(tie) * W + 8; const g = c.createLinearGradient(0, by - 16, 0, by + 18); g.addColorStop(0, 'rgb(246,202,110)'); g.addColorStop(1, 'rgb(140,88,30)'); c.fillStyle = g; c.beginPath(); c.roundRect(-10, by - 17, bw + 6, 34, 12); c.fill();
  return cv;
}

/** Cutting chai in its ribbed glass. fill is 1 when freshly poured. */
export function paintChai(c: CanvasRenderingContext2D, x: number, y: number, fill: number) {
  const W = 180, H = 256; c.save(); c.clearRect(x, y, W, H); c.translate(x, y);
  c.fillStyle = 'rgba(20,8,2,.42)'; c.beginPath(); c.ellipse(96, 243, 66, 10, 0, 0, 7); c.fill();
  const lx = (t: number) => 32 + 20 * t, rx = (t: number) => 148 - 20 * t; // t from rim (0) to base (1)
  const Y = (t: number) => 34 + 206 * t, top = 0.14 + (1 - fill) * 0.68;
  c.fillStyle = 'rgba(214,230,226,.30)'; c.beginPath(); c.moveTo(lx(0), Y(0)); c.lineTo(rx(0), Y(0)); c.lineTo(rx(1), Y(1)); c.lineTo(lx(1), Y(1)); c.fill();
  const g = c.createLinearGradient(32, 0, 148, 0); g.addColorStop(0, 'rgb(118,58,24)'); g.addColorStop(0.3, 'rgb(212,136,76)'); g.addColorStop(0.7, 'rgb(188,108,54)'); g.addColorStop(1, 'rgb(98,46,20)');
  c.fillStyle = g; c.beginPath(); c.moveTo(lx(top) + 5, Y(top)); c.lineTo(rx(top) - 5, Y(top)); c.lineTo(rx(0.93) - 5, Y(0.93)); c.lineTo(lx(0.93) + 5, Y(0.93)); c.fill();
  c.fillStyle = 'rgb(226,164,108)'; c.beginPath(); c.ellipse(90, Y(top), (rx(top) - lx(top)) / 2 - 5, 7, 0, 0, 7); c.fill();
  for (let i = 1; i < 7; i++) { const k = i / 7; c.strokeStyle = `rgba(255,250,236,${i === 2 ? 0.55 : 0.2})`; c.lineWidth = i === 2 ? 5 : 2.5; c.beginPath(); c.moveTo(lx(0.3) + (rx(0.3) - lx(0.3)) * k, Y(0.3)); c.lineTo(lx(0.92) + (rx(0.92) - lx(0.92)) * k, Y(0.92)); c.stroke(); }
  c.strokeStyle = 'rgba(244,252,248,.8)'; c.lineWidth = 3; c.beginPath(); c.ellipse(90, Y(0), 58, 8, 0, 0, 7); c.stroke();
  c.strokeStyle = 'rgba(236,246,242,.4)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(lx(0), Y(0)); c.lineTo(lx(1), Y(1)); c.moveTo(rx(0), Y(0)); c.lineTo(rx(1), Y(1)); c.stroke();
  c.fillStyle = 'rgba(232,244,240,.5)'; c.beginPath(); c.roundRect(lx(1), Y(0.95), rx(1) - lx(1), 12, 5); c.fill();
  c.restore();
}
