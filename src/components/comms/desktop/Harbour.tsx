import { useEffect, useRef } from 'react';

/** A static pixel painting. One draw per palette change, independent of the world render loop. */
function paint(ctx: CanvasRenderingContext2D, night: boolean) {
  const W = 480,
    H = 270,
    horizon = 155,
    sx = 303,
    sy = 102;
  let seed = 7391;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const int = (n: number) => Math.floor(rand() * n);
  const pixel = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  function band(y: number, height: number, colors: string[]) {
    const ramp = ctx.createLinearGradient(0, y, 0, y + height);
    colors.forEach((color, n) => ramp.addColorStop(n / (colors.length - 1), color));
    ctx.fillStyle = ramp;
    ctx.fillRect(0, y, W, height);
  }
  function ellipse(x: number, y: number, rx: number, ry: number, color: string) {
    for (let dy = -ry; dy <= ry; dy++) {
      const half = Math.round(rx * Math.sqrt(1 - (dy / ry) ** 2));
      pixel(x - half, y + dy, 2 * half + 1, 1, color);
    }
  }
  band(
    0,
    horizon,
    night
      ? ['#151b47', '#273974', '#4262a4', '#9276bb', '#f69e9e']
      : ['#394a91', '#8074b6', '#cc89ad', '#ffad89', '#ffdf9a']
  );
  for (let i = 0; i < (night ? 194 : 47); i++) {
    const x = int(W),
      y = int(night ? 104 : 60);
    pixel(x, y, 1, 1, i % 4 ? '#fef1d087' : '#fff0ca');
    if (i % 17 === 4) {
      pixel(x - 1, y, 3, 1, '#fff2d386');
      pixel(x, y - 1, 1, 3, '#fff2d386');
    }
  }
  const halo = ctx.createRadialGradient(sx, sy, 16, sx, sy, 104);
  halo.addColorStop(0, night ? '#90baff90' : '#ffdf91d0');
  halo.addColorStop(1, night ? '#90baff00' : '#ffb67500');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, horizon);
  ellipse(sx, sy, 25, 25, night ? '#dfebff' : '#fff4bd');
  if (night) {
    for (let i = 0; i < 15; i++)
      ellipse(sx - 15 + int(28), sy - 15 + int(30), 2 + int(4), 1 + int(3), '#c1d9f36e');
  }
  // Anvils and ribbons tangentially lit from below.
  function cloud(x: number, y: number, width: number) {
    const peaks = Array.from({ length: 10 }, () => [int(width), 3 + int(width / 7)]);
    for (let dx = 0; dx < width; dx += 2) {
      const h = Math.round(
        Math.max(0, ...peaks.map(([u, r]) => Math.sqrt(Math.max(0, r * r - (dx - u) ** 2)))) *
          Math.sin((Math.PI * dx) / width)
      );
      if (h > 0) {
        pixel(x + dx, y - h, 2, h, night ? '#384877b5' : '#c582a9ae');
        pixel(x + dx, y - h, 2, h > 4 ? 2 : 1, night ? '#8990c0' : '#ffceac');
      }
    }
    pixel(x - 5, y, width + 8, 1, night ? '#9499c1' : '#ffcfac');
    for (let i = 0; i < 6; i++)
      pixel(x + int(width), y + int(6), 3 + int(width / 4), 1, night ? '#6778ab' : '#ffc6a3');
  }
  cloud(15, 68, 147);
  cloud(163, 87, 73);
  cloud(361, 57, 136);
  cloud(220, 108, 58);
  cloud(317, 98, 98);
  for (let i = 0; i < 48; i++) pixel(int(W), 86 + int(51), 3 + int(25), 1, night ? '#a9a9d340' : '#ffefbd75');
  for (let i = 0; i < 5; i++) {
    const x = 227 + i * 9,
      y = 64 - i * 3 + int(8);
    pixel(x, y, 2, 1, '#4d3c6199');
    pixel(x + 2, y + 1, 1, 1, '#4d3c6199');
    pixel(x + 3, y, 2, 1, '#4d3c6199');
  }
  for (let layer = 0; layer < 3; layer++) {
    let jitter = 0;
    for (let x = 0; x < W; x++) {
      jitter = jitter * 0.86 + (rand() - 0.5) * 1.2;
      const y = Math.round(
        140 +
          layer * 8 -
          Math.abs(x - sx) * 0.14 +
          Math.sin(x / 32 + layer * 2) * 8 +
          Math.sin(x / 11 + layer) * 2 +
          jitter
      );
      pixel(
        x,
        y,
        1,
        Math.max(0, horizon - y),
        (night ? ['#6864a0', '#4f508d', '#393e76'] : ['#bd7e9c', '#946c99', '#735f90'])[layer]
      );
    }
  }
  band(
    horizon,
    H - horizon,
    night ? ['#6867aa', '#303d77', '#171f49'] : ['#e48aa2', '#8b77ac', '#414c87', '#282951']
  );
  for (let i = 0; i < 930; i++) {
    const x = int(W),
      y = horizon + int(88);
    const glint = Math.abs(x - sx) < rand() * (27 + (y - horizon) * 0.69);
    pixel(
      x,
      y,
      1 + int(10),
      1,
      glint ? (night ? '#b5daffc0' : '#ffda99bc') : i % 2 ? '#fed3c630' : '#24366330'
    );
  }
  // Each building owns its silhouette, shaded facade and window pattern.
  function city(start: number, end: number, base: number, height: number, dark: string, side: string) {
    for (let x = start; x < end;) {
      const w = 4 + int(10),
        h = 3 + int(height),
        y = base - h;
      pixel(x, y, w, h, dark);
      pixel(x + (x < sx ? w - 3 : 0), y, 3, h, side);
      if (h > 18) {
        pixel(x + 1, y - 2, w - 3, 2, dark);
        if (rand() > 0.6) pixel(x + 3, y - 8, 1, 8, dark);
      }
      for (let row = y + 2; row < base - 1; row += 3)
        for (let col = x + 1; col < x + w - 1; col += 3)
          if (rand() > 0.52) pixel(col, row, 1 + int(2), 1, rand() > 0.4 ? '#ffe09b' : '#ee9186');
      for (let i = 0; i < 6; i++) pixel(x + int(w), base + int(11), 1 + int(4), 1, '#ffc87879');
      x += w + int(3);
    }
  }
  city(0, 202, 157, 34, '#4d487c', '#805582');
  city(356, 484, 156, 28, '#4d487c', '#805582');
  city(0, 134, 164, 47, '#302f61', '#534977');
  city(408, 481, 162, 34, '#302f61', '#534977');
  // Suspension bridge and a tiny orange commuter train.
  for (const tower of [205, 349]) {
    pixel(tower - 1, 122, 4, 45, '#48416a');
    pixel(tower, 122, 1, 45, '#e79285');
    pixel(tower, 120, 2, 2, '#fff5ae');
    pixel(tower - 4, 165, 10, 2, '#363558');
  }
  for (let x = 133; x < 430; x++) {
    const u = (x - 205) / 144;
    const h = x < 205 ? (205 - x) / 72 : x > 349 ? (x - 349) / 81 : 4 * u * (1 - u);
    const y = Math.round(125 + h * 25);
    pixel(x, y, 1, 1, '#53456b');
    if (x % 8 === 0) pixel(x, y, 1, 154 - y, '#624b78');
  }
  pixel(130, 154, 304, 3, '#433d6c');
  pixel(133, 154, 300, 1, '#df908b');
  for (let x = 229; x < 269; x += 14) {
    pixel(x, 150, 13, 4, '#b4575f');
    pixel(x, 150, 13, 1, '#ffc38c');
    for (let j = 1; j < 12; j += 3) pixel(x + j, 151, 2, 1, '#fff1b1');
  }
  for (const [x, y] of [
    [237, 188],
    [330, 180],
    [385, 201],
  ]) {
    pixel(x, y, 12, 2, '#393861');
    pixel(x + 2, y - 2, 6, 2, '#ffe0bb');
    pixel(x + 4, y - 6, 1, 4, '#47395b');
    pixel(x - 8, y + 3, 24, 1, '#f7bbac8a');
  }
  // Sloping foreground roofs, rooftop antennas, cedar trees and street lamps.
  for (let x = 0; x < W; x++) {
    const y = 236 - Math.pow(Math.abs(x - 280), 1.3) / 23 + Math.sin(x / 21) * 3 + int(4);
    pixel(x, y, 1, H, '#32355e');
  }
  for (let x = -10; x < W; x += 35 + int(17)) {
    const y = 238 - Math.pow(Math.abs(x - 280), 1.3) / 23 + int(15);
    pixel(x, y, 34, 52, '#242749');
    pixel(x + 25, y - 16, 5, 17, '#191e3b');
    for (let i = 0; i < 9; i++) pixel(x - 4 + i, y - i, 42 - i * 2, 1, i === 8 ? '#e08780' : '#3e3860');
    for (let i = 0; i < 4; i++) {
      const lamp = rand() > 0.35 ? '#ffc481' : '#4e4d7c';
      pixel(x + 3 + i * 8, y + 5, 5, 7, lamp);
      pixel(x + 5 + i * 8, y + 5, 1, 7, '#393456');
    }
    const h = 14 + int(25);
    for (let k = 0; k < h; k += 2) {
      const span = Math.max(1, Math.round(k / 4 + int(4) - 2));
      pixel(x + 38 - span, y + 8 - h + k, span * 2 + 1, 2, '#202443');
    }
  }
  for (let x = 0; x < W; x++) {
    const y = Math.round(211 + Math.sin(x / 100) * 20 + Math.cos(x / 66) * 4);
    pixel(x, y, 1, 1, '#221f43');
    pixel(x, y + 4, 1, 1, '#221f43');
    if (x % 19 === 4) {
      pixel(x, y + 1, 1, 4, '#241f43');
      pixel(x - 1, y + 5, 3, 3, '#ffd18e');
      pixel(x, y + 6, 1, 1, '#fffad9');
    }
  }
}

export function Harbour({ night }: { night: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (ctx) paint(ctx, night);
  }, [night]);
  return <canvas className="sdesk-harbour" ref={ref} width={480} height={270} aria-hidden="true" />;
}
