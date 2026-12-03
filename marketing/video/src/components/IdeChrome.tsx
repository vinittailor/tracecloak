import React from 'react';
import { COLORS, FONTS } from '../theme';

export const AmbientGridBackdrop: React.FC<{
  accentColor?: string;
  intensity?: number;
}> = ({ accentColor = COLORS.cyan, intensity = 0.18 }) => {
  const alphaHex = Math.round(intensity * 255)
    .toString(16)
    .padStart(2, '0');

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: COLORS.bg,
        overflow: 'hidden',
      }}
    >
      {/* Symmetrical centered brand glow */}
      <div
        style={{
          position: 'absolute',
          inset: '-10%',
          background: `
            radial-gradient(circle at 50% 45%, ${accentColor}${alphaHex} 0%, rgba(139, 92, 246, 0.08) 32%, rgba(5, 10, 24, 0) 62%)
          `,
        }}
      />
      {/* Crisp technical grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `
            linear-gradient(to right, rgba(0, 229, 255, 0.045) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(0, 229, 255, 0.045) 1px, transparent 1px)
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
        boxShadow: '0 32px 80px rgba(0, 0, 0, 0.65)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: FONTS.sans,
        ...style,
      }}
    >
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
