import React from 'react';
import { linearTiming, TransitionSeries } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import { Scene1Hook } from './scenes/Scene1Hook';
import { Scene2Reveal } from './scenes/Scene2Reveal';
import { Scene3LiveConsole } from './scenes/Scene3LiveConsole';
import { Scene4QuickFixAndCopy } from './scenes/Scene4QuickFixAndCopy';
import { Scene5GuardrailsAndConsole } from './scenes/Scene5GuardrailsAndConsole';
import { Scene6CTA } from './scenes/Scene6CTA';

const TRANSITION_FRAMES = 15;

export const PromoComposition: React.FC = () => {
  return (
    <TransitionSeries>
      {/* 0:00 - 0:05 (165f - 15f overlap = 150f net) */}
      <TransitionSeries.Sequence durationInFrames={165}>
        <Scene1Hook />
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
      />

      {/* 0:05 - 0:12 (225f - 15f overlap = 210f net) */}
      <TransitionSeries.Sequence durationInFrames={225}>
        <Scene2Reveal />
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={slide({ direction: 'from-right' })}
        timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
      />

      {/* 0:12 - 0:19 (225f - 15f overlap = 210f net) */}
      <TransitionSeries.Sequence durationInFrames={225}>
        <Scene3LiveConsole />
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
      />

      {/* 0:19 - 0:26 (225f - 15f overlap = 210f net) */}
      <TransitionSeries.Sequence durationInFrames={225}>
        <Scene4QuickFixAndCopy />
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={slide({ direction: 'from-bottom' })}
        timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
      />

      {/* 0:26 - 0:32 (195f - 15f overlap = 180f net) */}
      <TransitionSeries.Sequence durationInFrames={195}>
        <Scene5GuardrailsAndConsole />
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
      />

      {/* 0:32 - 0:40 (240f) */}
      <TransitionSeries.Sequence durationInFrames={240}>
        <Scene6CTA />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  );
};
