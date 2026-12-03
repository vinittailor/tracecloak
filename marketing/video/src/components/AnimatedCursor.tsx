import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { COLORS } from '../theme';

export interface CursorWaypoint {
  frame: number;
  x: number;
  y: number;
  click?: boolean;
}

export const AnimatedCursor: React.FC<{
  waypoints: CursorWaypoint[];
  accent?: string;
}> = ({ waypoints, accent = COLORS.cyan }) => {
  const frame = useCurrentFrame();
  if (waypoints.length === 0) return null;

  const frames = waypoints.map((w) => w.frame);
  const xs = waypoints.map((w) => w.x);
  const ys = waypoints.map((w) => w.y);

  const x =
    waypoints.length === 1
      ? xs[0]
      : interpolate(frame, frames, xs, {
          easing: Easing.inOut(Easing.cubic),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

  const y =
    waypoints.length === 1
      ? ys[0]
      : interpolate(frame, frames, ys, {
          easing: Easing.inOut(Easing.cubic),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

  // Check if any click happens near current frame
  let clickScale = 1;
  let rippleProgress = -1;
  for (const w of waypoints) {
    if (w.click && frame >= w.frame && frame <= w.frame + 16) {
      const dt = frame - w.frame;
      clickScale = dt < 5 ? interpolate(dt, [0, 5], [1, 0.84]) : interpolate(dt, [5, 10], [0.84, 1], { extrapolateRight: 'clamp' });
      rippleProgress = dt / 16;
    }
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        zIndex: 100,
        pointerEvents: 'none',
        transform: `translate(-4px, -4px) scale(${clickScale})`,
      }}
    >
      {/* Click Ripple */}
      {rippleProgress >= 0 && (
        <div
          style={{
            position: 'absolute',
            left: -18,
            top: -18,
            width: 44,
            height: 44,
            borderRadius: '50%',
            border: `2.5px solid ${accent}`,
            transform: `scale(${0.4 + rippleProgress * 1.4})`,
            opacity: 1 - rippleProgress,
          }}
        />
      )}

      {/* Crisp IDE Pointer SVG */}
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
        <path
          d="M5.5 3.2L19.2 12.6L12.7 13.9L9.4 19.8L5.5 3.2Z"
          fill="#FFFFFF"
          stroke="#050A18"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
