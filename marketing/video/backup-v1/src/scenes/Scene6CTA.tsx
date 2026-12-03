import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Terminal, ShieldCheck } from 'lucide-react';
import { AmbientGridBackdrop } from '../components/IdeChrome';
import { COLORS, FONTS, SPRING_CONFIG } from '../theme';

export const Scene6CTA: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoSpring = spring({ frame, fps, config: SPRING_CONFIG.smooth });
  const badgesSpring = spring({ frame: frame - 20, fps, config: SPRING_CONFIG.snappy });
  const cmdSpring = spring({ frame: frame - 36, fps, config: SPRING_CONFIG.smooth });
  const pushIn = interpolate(frame, [0, 240], [0.97, 1.03], { extrapolateRight: 'clamp' });

  const platforms = ['VS Code', 'JetBrains', 'Flutter / pub.dev', 'Node / CLI'];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, overflow: 'hidden' }}>
      <AmbientGridBackdrop accentColor={COLORS.emerald} intensity={0.3} />

      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${pushIn})`,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            opacity: logoSpring,
            transform: `translateY(${(1 - logoSpring) * 18}px)`,
          }}
        >
          <div
            style={{
              padding: 16,
              borderRadius: 24,
              backgroundColor: 'rgba(16, 185, 129, 0.14)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              boxShadow: `0 0 50px ${COLORS.emeraldGlow}`,
            }}
          >
            <Img
              src={staticFile('TraceCloak_icon.png')}
              style={{ width: 84, height: 84, objectFit: 'contain' }}
            />
          </div>
          <div>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 76,
                fontWeight: 800,
                letterSpacing: '-0.03em',
                color: COLORS.textPrimary,
                lineHeight: 1,
              }}
            >
              Trace<span style={{ color: COLORS.emerald }}>Cloak</span>
            </div>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 26,
                color: COLORS.textSecondary,
                marginTop: 8,
              }}
            >
              Keep your secrets yours.
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            gap: 16,
            marginTop: 44,
            opacity: badgesSpring,
            transform: `translateY(${(1 - badgesSpring) * 16}px)`,
          }}
        >
          {platforms.map((p, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 22px',
                borderRadius: 999,
                backgroundColor: COLORS.surfaceElevated,
                border: `1px solid ${COLORS.borderStrong}`,
                fontFamily: FONTS.sans,
                fontSize: 18,
                fontWeight: 600,
                color: COLORS.textPrimary,
              }}
            >
              <ShieldCheck size={18} color={COLORS.emerald} />
              <span>{p}</span>
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: 38,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            opacity: cmdSpring,
            transform: `translateY(${(1 - cmdSpring) * 16}px)`,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '16px 28px',
              borderRadius: 14,
              backgroundColor: COLORS.surface,
              border: `1px solid ${COLORS.emerald}66`,
              fontFamily: FONTS.mono,
              fontSize: 21,
              color: COLORS.textPrimary,
            }}
          >
            <Terminal size={22} color={COLORS.emerald} />
            <span>code --install-extension tracecloak.tracecloak</span>
          </div>
          <div
            style={{
              textAlign: 'center',
              fontFamily: FONTS.mono,
              fontSize: 17,
              color: COLORS.cyan,
              marginTop: 6,
            }}
          >
            dart pub add tracecloak &nbsp;·&nbsp; github.com/vinittailor/tracecloak
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
