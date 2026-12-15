import React from 'react';
import type { CharacterSpriteId } from '@/engine/game/types';
import { withBase } from '@/engine/world/assetUrl';

interface PixelSpritePortraitProps {
  character: CharacterSpriteId;
  size?: number;
  animateWalk?: boolean;
  facing?: 'right' | 'left';
  className?: string;
}

/**
 * Renders a crisp integer-pixelated frame (or animated 4-frame walk cycle)
 * from a 256x128 (4 cols x 2 rows of 64x64) nb3-pixel-character-craft V2 side2 sheet.
 */
export const PixelSpritePortrait: React.FC<PixelSpritePortraitProps> = ({
  character,
  size = 64,
  animateWalk = false,
  facing = 'right',
  className = '',
}) => {
  const [frame, setFrame] = React.useState(0);

  React.useEffect(() => {
    if (!animateWalk) {
      setFrame(0);
      return;
    }
    const timer = window.setInterval(() => {
      setFrame((f) => (f + 1) % 4);
    }, 180);
    return () => window.clearInterval(timer);
  }, [animateWalk]);

  const row = facing === 'right' ? 0 : 1;
  const bgPosX = -frame * size;
  const bgPosY = -row * size;

  return (
    <div
      className={`pixelated shrink-0 select-none ${className}`}
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${withBase(`/sprites/${character}_walk_side2.png`)})`,
        backgroundSize: `${size * 4}px ${size * 2}px`,
        backgroundPosition: `${bgPosX}px ${bgPosY}px`,
        backgroundRepeat: 'no-repeat',
      }}
      aria-label={character}
    />
  );
};
