import { routeOf } from './stations';

/** The trains. Each paints the compartment, its curtains and the coaches its own way. */
type RGB = [number, number, number];
export type TrainId = 'express' | 'rajdhani' | 'duronto' | 'shatabdi' | 'vande' | 'queen' | 'palace' | 'toy';
export interface Train {
  id: TrainId; name: string; local: string; say: string;
  /** Laminate, seat, and the curtain's cloth, print and hem. */
  wall: RGB; seat: RGB; cloth: RGB; print: RGB; hem: RGB;
  /** The outside of the coaches: body, band, and the line under the windows. */
  body: RGB; band: RGB; line: RGB;
  /** A border painted round the head of the wall. */
  trim: RGB;
}
export const TRAINS: Train[] = [
  { id: 'express', name: 'Mail Express', local: 'मेल एक्सप्रेस', say: 'The blue sleeper coach everyone grew up with', wall: [172, 190, 172], seat: [34, 78, 102], cloth: [168, 44, 38], print: [226, 178, 104], hem: [214, 160, 68], body: [30, 72, 122], band: [142, 186, 214], line: [142, 186, 214], trim: [60, 104, 112] },
  { id: 'rajdhani', name: 'Rajdhani', local: 'राजधानी एक्सप्रेस', say: 'Red and grey, and the pride of the line', wall: [208, 196, 178], seat: [112, 26, 30], cloth: [128, 28, 34], print: [220, 172, 96], hem: [212, 164, 78], body: [176, 34, 32], band: [206, 204, 198], line: [236, 196, 92], trim: [156, 32, 34] },
  { id: 'duronto', name: 'Duronto', local: 'दूरंतो एक्सप्रेस', say: 'Green and yellow, painted like a meadow', wall: [204, 208, 158], seat: [24, 86, 62], cloth: [52, 122, 62], print: [240, 208, 76], hem: [236, 190, 52], body: [98, 164, 52], band: [244, 210, 58], line: [226, 108, 44], trim: [88, 148, 52] },
  { id: 'shatabdi', name: 'Shatabdi', local: 'शताब्दी एक्सप्रेस', say: 'Cool blue, out in the morning and home by night', wall: [188, 200, 208], seat: [30, 62, 118], cloth: [38, 78, 140], print: [186, 208, 226], hem: [206, 212, 214], body: [44, 92, 160], band: [212, 218, 220], line: [212, 218, 220], trim: [44, 88, 150] },
  { id: 'vande', name: 'Vande Bharat', local: 'वंदे भारत एक्सप्रेस', say: 'White, saffron and new', wall: [220, 220, 212], seat: [42, 56, 78], cloth: [206, 104, 36], print: [246, 226, 194], hem: [244, 236, 220], body: [236, 236, 232], band: [226, 108, 34], line: [44, 72, 112], trim: [222, 112, 40] },
  { id: 'queen', name: 'Deccan Queen', local: 'दख्खनची राणी', say: 'Green, cream and red. Running since 1930', wall: [212, 204, 176], seat: [28, 74, 58], cloth: [38, 96, 72], print: [232, 206, 140], hem: [196, 52, 44], body: [34, 92, 70], band: [236, 222, 184], line: [190, 44, 40], trim: [40, 96, 74] },
  { id: 'palace', name: 'Palace Train', local: 'शाही रेल', say: 'Maroon, gold and velvet', wall: [150, 92, 66], seat: [92, 22, 42], cloth: [112, 24, 50], print: [236, 188, 86], hem: [240, 194, 90], body: [112, 28, 40], band: [226, 186, 104], line: [226, 186, 104], trim: [214, 164, 72] },
  { id: 'toy', name: 'Toy Train', local: 'टॉय ट्रेन', say: 'Small, blue and very slow', wall: [214, 206, 176], seat: [26, 82, 128], cloth: [44, 116, 160], print: [244, 232, 200], hem: [240, 222, 170], body: [42, 112, 168], band: [240, 228, 196], line: [240, 228, 196], trim: [52, 118, 164] },
];
/** The train you are on: your own choice, or the one that runs here. */
export const trainFor = (s: { train: TrainId | ''; stationIndex: number }): TrainId => s.train || routeOf(s.stationIndex).train;
export const isTrain = (id: unknown): id is TrainId => TRAINS.some((t) => t.id === id);
export const trainOf = (id: TrainId): Train => TRAINS.find((t) => t.id === id)!;
