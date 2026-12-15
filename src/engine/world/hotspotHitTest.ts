export interface ClickBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface HitTestableHotspot {
  id: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  /** Explicit visual click bounding box in world coordinates (prevents bleed onto walkways). */
  clickBox?: ClickBox;
  /** Max player-to-hotspot distance allowed to auto-enter/trigger after clicking (omit for unlimited). */
  maxAutoTriggerDist?: number;
}

export type ClickTriggerMode = 'trigger_now' | 'walk_and_trigger' | 'walk_only';

/**
 * Pixel-accurate click & hover hit test:
 * - Uses explicit `clickBox` when provided so building doors/plaques never bleed down onto the sidewalk.
 * - Falls back to tight symmetric `rx/ry` around `(x, y)` (zero bloated downward offset).
 * - Resolves overlapping hitboxes in favor of the smallest (most specific) bounding area.
 */
export function findClickedHotspot<T extends HitTestableHotspot>(
  spots: readonly T[],
  worldX: number,
  worldY: number
): T | null {
  let best: T | null = null;
  let bestArea = Number.POSITIVE_INFINITY;
  for (const z of spots) {
    const left = z.clickBox ? z.clickBox.left : z.x - z.rx;
    const right = z.clickBox ? z.clickBox.right : z.x + z.rx;
    const top = z.clickBox ? z.clickBox.top : z.y - z.ry;
    const bottom = z.clickBox ? z.clickBox.bottom : z.y + z.ry;
    if (worldX >= left && worldX <= right && worldY >= top && worldY <= bottom) {
      const area = Math.max(1, (right - left) * (bottom - top));
      if (area < bestArea) {
        bestArea = area;
        best = z;
      }
    }
  }
  return best;
}

/**
 * Decides what happens when the player clicks a matched hotspot:
 * - Already standing right at the doorstep/prop (`<= rx+6, <= ry+8`) -> trigger immediately.
 * - Within `maxAutoTriggerDist` -> walk cleanly to doorstep and trigger on arrival.
 * - Far away (`> maxAutoTriggerDist`) -> walk over to the doorstep ONLY (no accidental remote entry!).
 */
export function resolveHotspotClickMode(
  px: number,
  py: number,
  spot: HitTestableHotspot
): ClickTriggerMode {
  if (Math.abs(px - spot.x) <= spot.rx + 6 && Math.abs(py - spot.y) <= spot.ry + 8) {
    return 'trigger_now';
  }
  if (spot.maxAutoTriggerDist !== undefined) {
    const dist = Math.hypot(px - spot.x, py - spot.y);
    if (dist > spot.maxAutoTriggerDist) {
      return 'walk_only';
    }
  }
  return 'walk_and_trigger';
}
