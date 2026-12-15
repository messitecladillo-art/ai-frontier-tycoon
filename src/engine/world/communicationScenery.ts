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
  if (gs.currentScene === 'town_hub') return { x: 924, y: 618, public: true };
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
  const ink = '#1e1626';
  // Soft rounded pixel contact shadow
  fill('rgba(12, 10, 24, 0.36)', -17, -3, 34, 5);
  fill('rgba(12, 10, 24, 0.22)', -19, -2, 38, 3);

  if (stand.public) {
    // 32-bit Stardew × Eastward shaded vintage teal-brass glass phone booth
    // Base stone plinth
    fill(ink, -16, -6, 32, 6);
    fill('#334155', -15, -5, 30, 4);
    fill('#64748b', -14, -5, 28, 1);

    // Main booth frame & domed cornice roof
    fill(ink, -15, -58, 30, 53);
    fill(ink, -12, -62, 24, 5);
    fill('#1d5e63', -14, -57, 28, 51);
    fill('#2c8284', -13, -56, 24, 49);
    fill('#4db3ad', -12, -56, 4, 48); // sunlit left pillar highlight

    // Domed copper-teal roof crown + warm illuminated "TEL" sign
    fill('#266f73', -11, -61, 22, 4);
    fill('#5cc4bc', -9, -61, 14, 1);
    fill('#fef08a', -10, -54, 20, 6);
    fill('#ffffff', -9, -53, 18, 2);

    // Warm sunlit glass window panes with diagonal reflections & glowing interior
    fill('#17253a', -10, -45, 20, 28);
    fill('rgba(253, 224, 71, 0.24)', -9, -44, 18, 26); // warm interior lamp glow
    // Mullion grid
    fill('#1d5e63', -10, -32, 20, 2);
    fill('#1d5e63', -1, -45, 2, 28);
    // Crisp glass diagonal highlights
    fill('rgba(224, 242, 254, 0.42)', -8, -42, 3, 2);
    fill('rgba(224, 242, 254, 0.35)', -6, -40, 3, 2);
    fill('rgba(224, 242, 254, 0.35)', 3, -29, 3, 2);

    // Warm lower kick-panel
    fill('#194d54', -10, -15, 20, 9);
    fill('#2a767a', -9, -14, 18, 7);
    fill('#133940', -7, -11, 14, 2);

    // Subtle interior amber lamp glow halo
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(0, -34, 2, 0, -34, 22);
    glow.addColorStop(0, ring ? 'rgba(253, 224, 71, 0.45)' : 'rgba(253, 224, 71, 0.22)');
    glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -34, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.translate(0, -21);
  } else {
    // 32-bit shaded warm walnut bedside table (harmonizes with Home LV.1-3 wood grain!)
    fill(ink, -13, -17, 26, 17);
    fill('#6b3f2b', -12, -16, 24, 15);
    fill('#8c5539', -11, -15, 20, 12);
    // Top overhanging tabletop bevel
    fill(ink, -15, -20, 30, 5);
    fill('#b8764c', -14, -19, 28, 3);
    fill('#e0a675', -13, -19, 26, 1);
    // Subtle drawer trim & brass knob
    fill('#522e1f', -9, -12, 18, 7);
    fill('#7a4831', -8, -11, 16, 5);
    fill('#f6c96e', -2, -9, 4, 2);
    ctx.translate(0, -20);
  }

  // Refined retro crimson-ivory handset with warm shading
  fill(ink, -8, -9, 16, 9);
  fill('#9f3a38', -7, -8, 14, 7);
  fill('#c8514a', -6, -8, 11, 4);
  // Cream rotary dial face
  fill('#fef3c7', -3, -6, 6, 4);
  fill('#92400e', -1, -5, 2, 2);
  // Handset cradle on top
  fill(ink, -10, -13, 20, 4);
  fill('#dc6855', -9, -12, 18, 2);
  fill('#fca5a5', -6, -12, 12, 1);
  fill('#8f2d2d', -10, -11, 4, 3);
  fill('#8f2d2d', 6, -11, 4, 3);

  if (ring) {
    // Subtle golden vibration arcs when incoming call rings
    fill('#fde047', -14, -16, 2, 4);
    fill('#fde047', 12, -16, 2, 4);
    fill('#fef9c3', -16, -14, 2, 2);
    fill('#fef9c3', 14, -14, 2, 2);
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
