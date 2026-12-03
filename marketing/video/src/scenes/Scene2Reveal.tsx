import React from 'react';
import { AbsoluteFill, Img, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ShieldCheck, Cpu, Lock } from 'lucide-react';
import { AmbientGridBackdrop } from '../components/IdeChrome';
import { COLORS, FONTS, SPRING_CONFIG } from '../theme';

export const Scene2Reveal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const iconSpring = spring({ frame, fps, config: SPRING_CONFIG.smooth });
  const titleSpring = spring({ frame: frame - 8, fps, config: SPRING_CONFIG.smooth });
  const subtitleSpring = spring({ frame: frame - 16, fps, config: SPRING_CONFIG.smooth });
  const pillsSpring = spring({ frame: frame - 26, fps, config: SPRING_CONFIG.snappy });

  const pillars = [
    { icon: Lock, label: 'Zero Custody', sub: 'No vault or disk persistence', color: COLORS.violet },
    { icon: ShieldCheck, label: 'Local-First', sub: '100% offline · 127.0.0.1 only', color: COLORS.cyan },
    { icon: Cpu, label: '0 KB Prod Footprint', sub: 'Tree-shaken in release builds', color: COLORS.mint },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, overflow: 'hidden' }}>
      <AmbientGridBackdrop accentColor={COLORS.cyan} intensity={0.24} />

      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            transform: `scale(${0.86 + iconSpring * 0.14})`,
            opacity: iconSpring,
            borderRadius: 34,
            boxShadow: '0 0 70px rgba(0, 229, 255, 0.28), 0 0 110px rgba(139, 92, 246, 0.22)',
            marginBottom: 26,
          }}
        >
          <Img
            src={staticFile('TraceCloak_icon.png')}
            style={{ width: 156, height: 156, objectFit: 'contain', borderRadius: 34 }}
          />
        </div>

        <div
          style={{
            fontFamily: FONTS.sans,
            fontSize: 92,
            fontWeight: 800,
            letterSpacing: '-0.03em',
            color: COLORS.textPrimary,
            opacity: titleSpring,
            transform: `translate3d(0, ${Math.round((1 - titleSpring) * 16)}px, 0)`,
            lineHeight: 1.05,
          }}
        >
          Trace
          <span
            style={{
              backgroundImage: COLORS.brandGradient,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Cloak
          </span>
        </div>

        <div
          style={{
            fontFamily: FONTS.sans,
            fontSize: 30,
            fontWeight: 500,
            color: COLORS.textSecondary,
            marginTop: 12,
            opacity: subtitleSpring,
            transform: `translate3d(0, ${Math.round((1 - subtitleSpring) * 12)}px, 0)`,
          }}
        >
          Airtight Logs for Vibe Coding
        </div>

        <div
          style={{
            display: 'flex',
            gap: 20,
            marginTop: 44,
            opacity: pillsSpring,
            transform: `translate3d(0, ${Math.round((1 - pillsSpring) * 18)}px, 0)`,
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
                  padding: '15px 22px',
                  borderRadius: 14,
                  backgroundColor: 'rgba(11, 18, 36, 0.92)',
                  border: `1px solid ${p.color}44`,
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    backgroundColor: `${p.color}22`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: p.color,
                  }}
                >
                  <Icon size={21} />
                </div>
                <div>
                  <div style={{ fontFamily: FONTS.sans, fontSize: 18, fontWeight: 700, color: COLORS.textPrimary }}>
                    {p.label}
                  </div>
                  <div style={{ fontFamily: FONTS.mono, fontSize: 12, color: COLORS.textSecondary, marginTop: 2 }}>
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
