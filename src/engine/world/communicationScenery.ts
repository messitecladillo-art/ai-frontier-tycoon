import { contactById } from '../game/communications';
import type { GameState } from '../game/types';

export function nearbyMeeting(gs: GameState) {
  return gs.comms.appointments.find(
    (a) =>
      a.place === gs.currentScene &&
      a.status === 'accepted' &&
      a.at - gs.comms.now <= 30 &&
      gs.comms.now - a.at <= 60
  );
}
export function phoneStand(gs: GameState) {
  if (gs.currentScene === 'home') return { x: 147, y: 232, public: false };
  if (gs.currentScene === 'festival_plaza') return { x: 436, y: 271, public: true };
  return null;
}
export const meetPoint = { x: 385, y: 312 };
export function drawPhone(
  ctx: CanvasRenderingContext2D,
  stand: NonNullable<ReturnType<typeof phoneStand>>,
  ring: boolean
) {
  ctx.save();
  ctx.translate(stand.x, stand.y);
  const fill = (color: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const dark = '#342430';
  fill('#21192c55', -20, -4, 42, 6);
  if (stand.public) {
    fill(dark, -17, -63, 34, 63);
    fill('#247478', -15, -60, 30, 59);
    fill('#3d9c94', -13, -58, 25, 54);
    fill('#164555', -10, -45, 20, 26);
    fill('#fcda82', -12, -58, 24, 9);
    fill('#ffedbb', -10, -57, 20, 4);
    fill('#20626b', -11, -14, 22, 10);
    fill('#163949', -8, -10, 16, 2);
    for (let i = 0; i < 3; i++) fill('#f8dc90', -5 + i * 4, -39, 2, 2);
    ctx.translate(0, -19);
  } else {
    fill(dark, -14, -19, 28, 18);
    fill('#a96343', -12, -17, 24, 14);
    fill('#f0ac6b', -15, -20, 30, 4);
    fill('#efa65d', -3, -12, 6, 2);
    ctx.translate(0, -20);
  }
  fill(dark, -10, -10, 20, 10);
  fill('#b94e46', -8, -9, 16, 8);
  fill('#fcda9c', -4, -7, 8, 5);
  fill('#653a3a', -2, -6, 4, 3);
  fill(dark, -12, -15, 24, 5);
  fill('#e47a53', -10, -14, 20, 3);
  fill('#b14142', -12, -12, 5, 4);
  fill('#b14142', 7, -12, 5, 4);
  if (ring) {
    fill('#ffe79c', -16, -20, 3, 5);
    fill('#ffe79c', 13, -20, 3, 5);
  }
  ctx.restore();
}
export function drawFriend(ctx: CanvasRenderingContext2D, person: string, cam: number, now: number) {
  const { x, y } = meetPoint;
  ctx.save();
  ctx.translate(Math.round(x - cam), y);
  const who = contactById(person);
  const hair: Record<string, string> = {
    xia: '#934a45',
    zhou: '#777275',
    mom: '#683f48',
    gu: '#292a43',
    su: '#422e4e',
    nian: '#61383e',
    mo: '#34334a',
    yu: '#263651',
    yao: '#653047',
  };
  const p = (col: string, l: number, t: number, w: number, h: number) => {
    ctx.fillStyle = col;
    ctx.fillRect(l, t, w, h);
  };
  const ink = '#302032',
    skin = person === 'yu' || person === 'zhou' ? '#f2ba90' : '#ffdbbb',
    locks = hair[person] ?? ink;
  const shade = '#d4836c',
    paper = '#fff1da',
    cloth = who.color;
  const long = ['xia', 'mom', 'su', 'nian', 'yao'].includes(person);
  const profile = (color: string, cx: number, top: number, radii: number[]) => {
    radii.forEach((r, i) => p(color, cx - r, top + i, 2 * r + 1, 1));
  };
  profile('#1d142d55', 0, -4, [9, 14, 16, 15, 12, 8]);
  for (const x of [-7, 1]) {
    p(ink, x, -16, 7, 15);
    p('#514356', x + 1, -15, 5, 11);
    p('#72607a', x + 1, -13, 2, 6);
    p(ink, x - 2, -4, 9, 4);
    p(paper, x - 1, -4, 6, 2);
    p('#b9816e', x - 1, -2, 7, 1);
  }
  ctx.translate(0, Math.round(Math.sin(now / 610)));
  if (long) {
    profile(ink, 1, -41, [11, 12, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 12, 12, 11, 10, 8]);
    p(locks, -11, -37, 24, 14);
    p('#28183450', -11, -34, 23, 11);
  }
  // Jacket, shirt, cuffs and the strap of a small cross-body satchel.
  profile(ink, 0, -29, [4, 6, 8, 9, 9, 10, 10, 10, 11, 11, 11, 11, 11, 10, 10, 9, 8, 8]);
  profile(cloth, 0, -28, [4, 6, 8, 8, 9, 9, 9, 10, 10, 10, 10, 10, 9, 9, 8, 7]);
  p('#2a17394d', 5, -23, 3, 10);
  p('#fff3cf45', -6, -25, 2, 11);
  p('#fff0cf', -3, -27, 6, 13);
  p(shade, -2, -28, 4, 5);
  p(paper, -5, -26, 3, 3);
  p(paper, 2, -26, 3, 3);
  for (let i = 0; i < 12; i++) p('#79464b', 5 - i, -26 + i, 2, 2);
  p(ink, -9, -16, 10, 7);
  p('#a75d38', -8, -15, 8, 5);
  p('#e99a5c', -8, -15, 8, 2);
  p('#ffdb8d', -5, -14, 2, 2);
  for (const x of [-10, 10]) {
    p(ink, x - 2, -21, 5, 6);
    p(cloth, x - 2, -22, 5, 4);
    p(paper, x - 2, -19, 5, 1);
    profile(ink, x, -18, [2, 3, 3, 3, 2, 1]);
    profile(shade, x, -17, [2, 2, 2, 1]);
    p(skin, x - 2, -17, 4, 3);
  }
  // Stepped contours keep the face legible at native canvas resolution.
  profile(
    ink,
    0,
    -55,
    [5, 8, 10, 11, 12, 13, 14, 14, 15, 15, 15, 15, 15, 15, 15, 15, 14, 14, 13, 13, 12, 11, 10, 9, 8, 6, 4]
  );
  profile(
    locks,
    0,
    -54,
    [5, 8, 10, 11, 12, 13, 13, 14, 14, 14, 14, 14, 14, 14, 14, 13, 13, 12, 12, 11, 10, 9, 8, 6, 4]
  );
  profile(shade, -1, -46, [5, 8, 10, 11, 11, 12, 12, 12, 12, 12, 12, 11, 10, 9, 8, 7, 5, 3]);
  profile(skin, -1, -45, [5, 8, 10, 10, 10, 11, 11, 11, 11, 11, 11, 10, 9, 8, 7, 5]);
  profile(locks, -2, -51, [6, 9, 10, 11, 11, 11, 10, 9, 7, 4]);
  for (let i = 0; i < 8; i++) {
    p(locks, -10 + i, -43 - Math.floor(i / 2), 3, 4);
    p(locks, 3 + i, -46 + i, 3, 4);
  }
  p('#ffe6c336', -7, -52, 9, 1);
  p('#ffe6c343', -10, -51, 8, 2);
  p('#ffe6c32b', -12, -49, 6, 2);
  p('#ffe6c333', 5, -50, 4, 2);
  p('#ffe6c32e', 9, -48, 2, 3);
  if (long) {
    p(locks, 10, -42, 2, 12);
    p(locks, -12, -42, 2, 10);
    p('#ffd57d', 10, -44, 4, 2);
    p(paper, 11, -45, 2, 1);
  }
  for (const x of [-7, 3]) {
    p('#7c4943', x - 1, -41, 4, 1);
    p('#ec9482', x - 2, -34, 4, 1);
    if (now % 3700 < 115) p(ink, x - 1, -37, 5, 1);
    else {
      p(ink, x - 1, -39, 5, 1);
      p(ink, x, -39, 3, 5);
      p('#70424c', x, -35, 3, 1);
      p('#fffef0', x, -38, 1, 2);
    }
    if (['yu', 'zhou', 'yao'].includes(person)) {
      p('#493347', x - 3, -40, 9, 1);
      p('#493347', x - 3, -39, 1, 5);
      p('#493347', x + 5, -39, 1, 5);
      p('#493347', x - 2, -34, 7, 1);
      p('#493347', -2, -38, 3, 1);
    }
  }
  p('#b85f56', -3, -32, 3, 1);
  ctx.restore();
}
