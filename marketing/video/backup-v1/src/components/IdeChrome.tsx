import React from 'react';
import { COLORS, FONTS } from '../theme';

export const AmbientGridBackdrop: React.FC<{
  accentColor?: string;
  intensity?: number;
}> = ({ accentColor = COLORS.emerald, intensity = 0.22 }) => {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: COLORS.bg,
        overflow: 'hidden',
      }}
    >
      {/* Subtle radial studio glow */}
      <div
        style={{
          position: 'absolute',
          inset: '-20%',
          background: `radial-gradient(circle at 50% 42%, ${accentColor}${Math.round(
            intensity * 255
          )
            .toString(16)
            .padStart(2, '0')} 0%, rgba(11, 14, 20, 0) 62%)`,
        }}
      />
      {/* Crisp technical dot/line grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `
            linear-gradient(to right, rgba(148, 163, 184, 0.05) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(148, 163, 184, 0.05) 1px, transparent 1px)
          `,
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(ellipse at center, black 35%, transparent 85%)',
        }}
      />
    </div>
  );
};

export const IdeWindow: React.FC<{
  title: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
  style?: React.CSSProperties;
  borderColor?: string;
}> = ({ title, badge, children, style, borderColor = COLORS.borderStrong }) => {
  return (
    <div
      style={{
        backgroundColor: COLORS.surface,
        border: `1px solid ${borderColor}`,
        borderRadius: 16,
        boxShadow: '0 32px 80px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255,255,255,0.03)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: FONTS.sans,
        ...style,
      }}
    >
      {/* Titlebar */}
      <div
        style={{
          height: 44,
          backgroundColor: COLORS.surfaceElevated,
          borderBottom: `1px solid ${COLORS.border}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 18px',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: '#EF4444' }} />
          <span style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: '#F59E0B' }} />
          <span style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: '#10B981' }} />
          <span
            style={{
              marginLeft: 12,
              fontSize: 14,
              color: COLORS.textSecondary,
              fontFamily: FONTS.mono,
              fontWeight: 500,
            }}
          >
            {title}
          </span>
        </div>
        {badge && <div>{badge}</div>}
      </div>
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>{children}</div>
    </div>
  );
};

export const SceneCaption: React.FC<{
  eyebrow: string;
  headline: string;
  accent?: string;
  opacity?: number;
  translateY?: number;
}> = ({ eyebrow, headline, accent = COLORS.emerald, opacity = 1, translateY = 0 }) => {
  return (
    <div
      style={{
        position: 'absolute',
        bottom: 54,
        left: 0,
        right: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 8,
        opacity,
        transform: `translateY(${translateY}px)`,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          fontFamily: FONTS.mono,
          fontSize: 15,
          fontWeight: 600,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          color: accent,
          backgroundColor: 'rgba(11, 14, 20, 0.85)',
          border: `1px solid ${accent}44`,
          padding: '5px 14px',
          borderRadius: 999,
        }}
      >
        {eyebrow}
      </div>
      <div
        style={{
          fontFamily: FONTS.sans,
          fontSize: 34,
          fontWeight: 700,
          color: COLORS.textPrimary,
          letterSpacing: '-0.02em',
          textShadow: '0 4px 24px rgba(0,0,0,0.8)',
        }}
      >
        {headline}
      </div>
    </div>
  );
};
