import { memo, useLayoutEffect, useRef } from 'react';

export type SkyTheme = 'dusk' | 'night' | 'day';

const skies = {
  dusk: ['#37366d', '#7466aa', '#cf829f', '#ffa283', '#ffce90', '#ffe1a6'],
  night: ['#0b163c', '#1e2b65', '#3d458c', '#695eab', '#9183bf', '#b19dc5'],
  day: ['#174b80', '#237ba5', '#4cabc1', '#82ced1', '#afe4db', '#ffe2aa'],
};

// Integer pixels and a stable seed keep every house and tree in place on redraw.
function paint(canvas: HTMLCanvasElement, theme: SkyTheme, rain: boolean) {
  const g = canvas.getContext('2d');
  if (!g || !canvas.clientWidth || !canvas.clientHeight) return;
  const h = (canvas.height = 256);
  const w = (canvas.width = Math.max(
    102,
    Math.min(650, Math.round((h * canvas.clientWidth) / canvas.clientHeight))
  ));
  let seed = 31;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const box = (x: number, y: number, width: number, height: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
  };
  const disc = (x: number, y: number, r: number, color: string) => {
    for (let i = -r; i <= r; i++) {
      const half = Math.round(Math.sqrt(r * r - i * i));
      box(x - half, y + i, 2 * half + 1, 1, color);
    }
  };
  const wash = (from: number, to: number, shades: string[]) => {
    const gradient = g.createLinearGradient(0, from, 0, to);
    shades.forEach((value, i) => gradient.addColorStop(i / (shades.length - 1), value));
    g.fillStyle = gradient;
    g.fillRect(0, from, w, to - from);
  };
  const night = theme === 'night';
  const blue = theme === 'day';
  const sky = skies[theme];
  const far = night ? '#464979' : blue ? '#6a9bb3' : '#a66e95';
  const mid = night ? '#333665' : blue ? '#416e8c' : '#6c568a';
  const town = night ? '#252951' : blue ? '#345476' : '#464074';
  const ink = night ? '#101738' : blue ? '#1b3555' : '#232447';
  const gold = night ? '#fff4c4' : '#fff0ad';
  const coral = blue ? '#f9d29e' : '#fc9f77';
  wash(0, 142, sky);
  for (let i = 0; i < w / 1.8; i++) {
    const x = random() * w;
    const y = random() * 94;
    if (blue && i % 4) continue;
    box(x, y, 1, 1, i % 3 ? '#fff8da88' : '#fffce8c4');
    if (i % 17 === 0) {
      box(x - 1, y, 3, 1, '#fff6d9c4');
      box(x, y - 2, 1, 5, '#fff6d9c4');
    }
  }
  const sun = Math.round(w * 0.68);
  const sy = night ? 82 : 107;
  for (let r = 41; r >= 17; r -= 4) disc(sun, sy, r, '#fff1bc09');
  disc(sun, sy, 13, night ? '#f6f0e3' : '#fff7cf');
  if (night) disc(sun - 5, sy - 4, 11, '#4a4d93');
  for (let i = 0; i < w / 10; i++) {
    const y = 46 + random() * 78;
    const x = random() * (w + 45) - 35;
    const shade = night ? '#8982c75a' : blue ? '#e5f9eb96' : '#ffb29d8a';
    box(x, y, 12 + random() * 27, 1, shade);
    box(x + 3, y - 1, 8 + random() * 18, 1, shade);
    if (i % 3 === 0) {
      box(x + 7, y - 4, 9, 3, shade);
      box(x + 15, y - 2, 8, 2, shade);
      box(x + 8, y, 16, 1, '#fff2c86e');
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = w * 0.18 + 7 * i;
    const y = 88 - (i % 3) * 3;
    box(x - 1, y, 1, 1, town);
    box(x, y + 1, 2, 1, town);
    box(x + 2, y, 1, 1, town);
  }
  // A pair of receding ridges, with the quiet bay in the middle.
  [far, mid, town].forEach((shade, i) => {
    for (let x = 0; x < w; x++) {
      const ridge = Math.sin(x / 19 + i * 4) * 6 + Math.sin(x / 8 + i) * 2;
      const y = 125 + 13 * i + ridge - Math.abs(x / w - 0.55) * 47 + random() * (i + 1);
      box(x, y, 1, 163 - y, shade);
    }
  });
  for (let x = -4; x < w;) {
    const bw = 3 + Math.floor(random() * 10);
    const y = 151 - Math.floor(random() * 19 + (x < w * 0.24 ? 9 : 0));
    box(x, y, bw, 165 - y, town);
    box(x, y, 1, 165 - y, mid);
    if (random() > 0.66) box(x + 2, y - 4, 1, 5, town);
    for (let j = 1; j < bw - 1; j += 2) {
      for (let k = y + 2; k < 160; k += 3) {
        if (random() < 0.5) box(x + j, k, 1, 1, random() > 0.35 ? coral : gold);
      }
    }
    x += bw + random() * 2;
  }
  const beacon = w * 0.25;
  box(beacon - 2, 119, 5, 45, ink);
  box(beacon - 1, 113, 3, 9, ink);
  box(beacon, 103, 1, 13, ink);
  box(beacon, 103, 1, 1, '#ff735c');
  box(beacon - 4, 117, 9, 4, ink);
  box(beacon - 3, 118, 7, 1, gold);
  box(beacon - 1, 123, 1, 18, mid);
  wash(163, h, [sky[3], mid, town, ink]);
  for (let i = 0; i < w * 2; i++) {
    const x = random() * w;
    const y = 164 + random() * 82;
    const reflection = Math.abs(x - sun) < 2 + (y - 160) * 0.33;
    box(x, y, random() * 8 + 1, 1, reflection ? '#ffe09ab0' : i % 2 ? '#efe9f42b' : '#18244a55');
  }
  // Rail viaduct and a lit two-car commuter train.
  box(0, 185, w, 3, ink);
  box(0, 185, w, 1, town);
  for (let x = 4; x < w; x += 24) {
    box(x, 188, 4, 19, ink);
    box(x - 2, 188, 8, 2, ink);
    box(x, 208, 5, 1, '#14123470');
  }
  for (let i = 0; i < 2; i++) {
    const x = w * 0.35 + i * 26;
    box(x, 178, 25, 6, '#ffb892');
    box(x + 2, 177, 21, 1, gold);
    box(x, 182, 25, 1, '#b94f69');
    box(x + 1, 184, 22, 1, ink);
    for (let j = 2; j < 24; j += 4) box(x + j, 179, 3, 2, j === 22 ? ink : gold);
  }
  for (let x = -3; x < w + 9; x += 5) {
    const y = 235 - (0.5 + Math.sin(x / 19)) * 6 - Math.abs(x / w - 0.46) * 47;
    const r = 6 + Math.round(random() * 7);
    disc(x, y, r, town);
    disc(x, y + 3, r, ink);
    box(x - 4, y, 9, Math.max(0, h - y), ink);
  }
  for (let i = 0; i < w / 4; i++) {
    box(random() * w, 233 + random() * 23, 1, 1, random() < 0.5 ? '#fbc477' : mid);
  }
  if (rain) {
    box(0, 0, w, h, '#333b6638');
    for (let i = 0; i < w * 0.6; i++) box(random() * w, random() * h, 1, random() * 6 + 1, '#c0deff35');
  }
}

export const IslandSky = memo(function IslandSky({
  theme = 'dusk',
  rain = false,
}: {
  theme?: SkyTheme;
  rain?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const redraw = () => paint(el, theme, rain);
    const observer = new ResizeObserver(redraw);
    observer.observe(el);
    redraw();
    return () => observer.disconnect();
  }, [rain, theme]);
  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        imageRendering: 'pixelated',
        pointerEvents: 'none',
      }}
    />
  );
});
