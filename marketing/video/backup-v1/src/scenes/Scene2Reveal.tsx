import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ShieldCheck, Cpu, Lock } from 'lucide-react';
import { AmbientGridBackdrop } from '../components/IdeChrome';
import { COLORS, FONTS, SPRING_CONFIG } from '../theme';

export const Scene2Reveal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const heroScale = interpolate(frame, [0, 65], [1.14, 1.0], {
    extrapolateRight: 'clamp',
  });
  const iconSpring = spring({ frame, fps, config: SPRING_CONFIG.smooth });
  const titleSpring = spring({ frame: frame - 12, fps, config: SPRING_CONFIG.smooth });
  const subtitleSpring = spring({ frame: frame - 22, fps, config: SPRING_CONFIG.smooth });
  const pillsSpring = spring({ frame: frame - 36, fps, config: SPRING_CONFIG.snappy });

  const pillars = [
    { icon: Lock, label: 'Zero Custody', sub: 'No vault or disk persistence' },
    { icon: ShieldCheck, label: 'Local-First', sub: '100% offline · 127.0.0.1 only' },
    { icon: Cpu, label: '0 KB Prod Footprint', sub: 'Tree-shaken in release builds' },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, overflow: 'hidden' }}>
      <AmbientGridBackdrop accentColor={COLORS.emerald} intensity={0.28} />

      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${heroScale})`,
        }}
      >
        <div
          style={{
            transform: `scale(${0.75 + iconSpring * 0.25})`,
            opacity: iconSpring,
            padding: 22,
            borderRadius: 34,
            background: 'linear-gradient(145deg, rgba(16,185,129,0.18), rgba(6,182,212,0.08))',
            border: '1px solid rgba(16, 185, 129, 0.42)',
            boxShadow: `0 0 60px ${COLORS.emeraldGlow}`,
            marginBottom: 26,
          }}
        >
          <Img
            src={staticFile('TraceCloak_icon.png')}
            style={{ width: 116, height: 116, objectFit: 'contain' }}
          />
        </div>

        <div
          style={{
            fontFamily: FONTS.sans,
            fontSize: 88,
            fontWeight: 800,
            letterSpacing: '-0.03em',
            color: COLORS.textPrimary,
            opacity: titleSpring,
            transform: `translateY(${(1 - titleSpring) * 18}px)`,
            lineHeight: 1.05,
          }}
        >
          Trace<span style={{ color: COLORS.emerald }}>Cloak</span>
        </div>

        <div
          style={{
            fontFamily: FONTS.sans,
            fontSize: 32,
            fontWeight: 500,
            color: COLORS.textSecondary,
            marginTop: 12,
            opacity: subtitleSpring,
            transform: `translateY(${(1 - subtitleSpring) * 14}px)`,
          }}
        >
          IDE-Native Secret Redaction for AI Coding
        </div>

        <div
          style={{
            display: 'flex',
            gap: 22,
            marginTop: 48,
            opacity: pillsSpring,
            transform: `translateY(${(1 - pillsSpring) * 20}px)`,
          }}
        >
          {pillars.map((p, idx) => {
            const Icon = p.icon;
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  padding: '16px 24px',
                  borderRadius: 14,
                  backgroundColor: 'rgba(19, 24, 34, 0.92)',
                  border: `1px solid ${COLORS.borderStrong}`,
                }}
              >
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 10,
                    backgroundColor: COLORS.emeraldSoft,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: COLORS.emerald,
                  }}
                >
                  <Icon size={22} />
                </div>
                <div>
                  <div style={{ fontFamily: FONTS.sans, fontSize: 19, fontWeight: 700, color: COLORS.textPrimary }}>
                    {p.label}
                  </div>
                  <div style={{ fontFamily: FONTS.mono, fontSize: 13, color: COLORS.textSecondary, marginTop: 2 }}>
                    {p.sub}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
