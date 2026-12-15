import { getSceneDisplayTitle } from '@/engine/game/npcSchedule';
import { formatGameClock, getGameSeason } from './rpgSceneRenderer';
import type { GameState } from '@/engine/game/types';

export interface PolaroidPostcardMeta {
  locationTitle: string;
  stampText: string;
  captionLine: string;
  filename: string;
}

export function buildPolaroidMeta(gs: GameState): PolaroidPostcardMeta {
  const locationTitle = getSceneDisplayTitle(gs.currentScene);
  const season = getGameSeason(gs.week);
  const clock = formatGameClock(gs.timeOfDayMinutes);
  return {
    locationTitle,
    stampText: `[W${gs.week}] ${season.label} ${clock}`,
    captionLine: `${gs.companyName} x ${gs.botCustomName || '小像素 Bot'} · 算力纪元实景留念`,
    filename: `ai-frontier-postcard-w${gs.week}-${gs.currentScene}.png`,
  };
}

/**
 * Captures the live 640x360 RPG canvas and frames it into a crisp 760x480 vintage
 * pixel-art Polaroid postcard PNG data URL.
 */
export function capturePolaroidPostcardDataUrl(
  sourceCanvas: HTMLCanvasElement,
  gs: GameState
): { dataUrl: string; meta: PolaroidPostcardMeta } {
  const meta = buildPolaroidMeta(gs);
  const out = document.createElement('canvas');
  out.width = 760;
  out.height = 480;
  const ctx = out.getContext('2d');
  if (!ctx) return { dataUrl: sourceCanvas.toDataURL('image/png'), meta };

  // Warm cream Polaroid matte card background
  ctx.fillStyle = '#f8f4e8';
  ctx.fillRect(0, 0, out.width, out.height);

  // Subtle vintage border frame
  ctx.strokeStyle = '#d6cbb5';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, out.width - 8, out.height - 8);

  // Crisp pixel-nearest photograph area (640x360 centered at x=60, y=26)
  ctx.fillStyle = '#090d1a';
  ctx.fillRect(56, 22, 648, 368);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sourceCanvas, 0, 0, sourceCanvas.width, sourceCanvas.height, 60, 26, 640, 360);

  // Bottom Polaroid handwritten-style caption & postal stamp (zero-tofu crisp symbols!)
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 17px "FusionPixelZH", "Noto Sans SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`◆ ${meta.locationTitle}`, 60, 418);

  ctx.fillStyle = '#475569';
  ctx.font = 'bold 12px "FusionPixelZH", "Noto Sans SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(meta.captionLine, 60, 448);

  // Right-side vintage airmail stamp badge
  ctx.save();
  ctx.translate(612, 430);
  ctx.rotate(-0.06);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 2;
  ctx.strokeRect(-78, -22, 156, 44);
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 11px "FusionPixelZH", "Noto Sans SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(meta.stampText, 0, -5);
  ctx.font = 'bold 9px monospace';
  ctx.fillText('AI FRONTIER POST', 0, 12);
  ctx.restore();

  return { dataUrl: out.toDataURL('image/png'), meta };
}
