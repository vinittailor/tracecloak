import React from 'react';
import { Composition } from 'remotion';
import { PromoComposition } from './PromoComposition';
import { VIDEO } from './theme';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="TraceCloakPromo"
        component={PromoComposition}
        durationInFrames={VIDEO.durationInFrames}
        fps={VIDEO.fps}
        width={VIDEO.width}
        height={VIDEO.height}
      />
    </>
  );
};
