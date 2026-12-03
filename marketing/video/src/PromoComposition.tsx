import React from 'react';
import { Audio, Sequence, interpolate, staticFile } from 'remotion';
import { linearTiming, TransitionSeries } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import { Scene1Hook } from './scenes/Scene1Hook';
import { Scene2Reveal } from './scenes/Scene2Reveal';
import { Scene3LiveConsole } from './scenes/Scene3LiveConsole';
import { Scene4QuickFixAndCopy } from './scenes/Scene4QuickFixAndCopy';
import { Scene5GuardrailsAndConsole } from './scenes/Scene5GuardrailsAndConsole';
import { Scene6CTA } from './scenes/Scene6CTA';

const TRANSITION_FRAMES = 10;

// Exact global frames for synced UI clicks, confirmations, alert, & transitions
const MOUSE_CLICK_FRAMES = [332, 515, 572, 612];
const CONFIRM_FRAMES = [522, 616, 714];
const WHOOSH_FRAMES = [120, 270, 450, 690, 825];

// Total: 130 + 160 + 190 + 250 + 145 + 120 - (5 * 10) = 945 frames (31.5s @ 30fps)
export const PromoComposition: React.FC = () => {
  return (
    <>
      {/* Attention-grabbing Tech BGM with smooth fade-in & fade-out */}
      <Audio
        src={staticFile('audio/bgm-tech.mp3')}
        volume={(f) => {
          const fadeIn = interpolate(f, [0, 15], [0.15, 0.38], { extrapolateRight: 'clamp' });
          const fadeOut = interpolate(f, [870, 945], [0.38, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return Math.min(fadeIn, fadeOut);
        }}
      />

      {/* Scene 1: Alert SFX when raw keys are exposed to AI context */}
      <Sequence from={32} durationInFrames={45}>
        <Audio src={staticFile('audio/alert-expose.mp3')} volume={0.75} />
      </Sequence>

      {/* Real Mouse Click SFX (user-uploaded) */}
      {MOUSE_CLICK_FRAMES.map((f) => (
        <Sequence key={`click-${f}`} from={f} durationInFrames={24}>
          <Audio
            src={staticFile('audio/mixkit-fast-double-click-on-mouse-275.wav')}
            volume={0.85}
          />
        </Sequence>
      ))}

      {/* Positive Confirmation Chime (user-uploaded) */}
      {CONFIRM_FRAMES.map((f) => (
        <Sequence key={`confirm-${f}`} from={f} durationInFrames={36}>
          <Audio
            src={staticFile('audio/mixkit-positive-interface-click-1112.wav')}
            volume={0.65}
          />
        </Sequence>
      ))}

      {/* Scene Transition Whoosh SFX */}
      {WHOOSH_FRAMES.map((f) => (
        <Sequence key={`whoosh-${f}`} from={f} durationInFrames={25}>
          <Audio src={staticFile('audio/whoosh-sfx.mp3')} volume={0.55} />
        </Sequence>
      ))}

      <TransitionSeries>
        {/* 0:00 - 0:04 */}
        <TransitionSeries.Sequence durationInFrames={130}>
          <Scene1Hook />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        {/* 0:04 - 0:09 */}
        <TransitionSeries.Sequence durationInFrames={160}>
          <Scene2Reveal />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: 'from-right' })}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        {/* 0:09 - 0:15 */}
        <TransitionSeries.Sequence durationInFrames={190}>
          <Scene3LiveConsole />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        {/* 0:15 - 0:23 */}
        <TransitionSeries.Sequence durationInFrames={250}>
          <Scene4QuickFixAndCopy />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: 'from-bottom' })}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        {/* 0:23 - 0:27.5 */}
        <TransitionSeries.Sequence durationInFrames={145}>
          <Scene5GuardrailsAndConsole />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        {/* 0:27.5 - 0:31.5 */}
        <TransitionSeries.Sequence durationInFrames={120}>
          <Scene6CTA />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </>
  );
};
