import React from 'react';
import { AbsoluteFill, Img, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Terminal, ShieldCheck } from 'lucide-react';
import { AmbientGridBackdrop } from '../components/IdeChrome';
import { COLORS, FONTS, SPRING_CONFIG } from '../theme';

export const Scene6CTA: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoSpring = spring({ frame, fps, config: SPRING_CONFIG.smooth });
  const badgesSpring = spring({ frame: frame - 14, fps, config: SPRING_CONFIG.snappy });
  const cmdSpring = spring({ frame: frame - 24, fps, config: SPRING_CONFIG.smooth });

  const platforms = ['VS Code', 'JetBrains', 'Flutter / pub.dev', 'Node / CLI'];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, overflow: 'hidden' }}>
      <AmbientGridBackdrop accentColor={COLORS.cyan} intensity={0.26} />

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
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            opacity: logoSpring,
            transform: `translate3d(0, ${Math.round((1 - logoSpring) * 16)}px, 0)`,
          }}
        >
          <div
            style={{
              borderRadius: 26,
              boxShadow: '0 0 55px rgba(0, 229, 255, 0.3), 0 0 90px rgba(139, 92, 246, 0.22)',
            }}
          >
            <Img
              src={staticFile('TraceCloak_icon.png')}
              style={{ width: 108, height: 108, objectFit: 'contain', borderRadius: 26 }}
            />
          </div>
          <div>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 78,
                fontWeight: 800,
                letterSpacing: '-0.03em',
                color: COLORS.textPrimary,
                lineHeight: 1,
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
                fontSize: 25,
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
            marginTop: 40,
            opacity: badgesSpring,
            transform: `translate3d(0, ${Math.round((1 - badgesSpring) * 14)}px, 0)`,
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
              <ShieldCheck size={18} color={COLORS.cyan} />
              <span>{p}</span>
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: 34,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            opacity: cmdSpring,
            transform: `translate3d(0, ${Math.round((1 - cmdSpring) * 14)}px, 0)`,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '15px 28px',
              borderRadius: 14,
              backgroundColor: COLORS.surface,
              border: `1px solid ${COLORS.cyan}66`,
              fontFamily: FONTS.mono,
              fontSize: 21,
              color: COLORS.textPrimary,
            }}
          >
            <Terminal size={22} color={COLORS.mint} />
            <span>code --install-extension tracecloak.tracecloak</span>
          </div>
          <div
            style={{
              textAlign: 'center',
              fontFamily: FONTS.mono,
              fontSize: 17,
              color: COLORS.cyan,
              marginTop: 4,
            }}
          >
            dart pub add tracecloak &nbsp;·&nbsp; github.com/vinittailor/tracecloak
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
