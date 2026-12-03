import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import { loadFont as loadJetBrainsMono } from '@remotion/google-fonts/JetBrainsMono';

const inter = loadInter('normal', {
  weights: ['400', '500', '600', '700', '800'],
  subsets: ['latin'],
  ignoreTooManyRequestsWarning: true,
});

const jetbrainsMono = loadJetBrainsMono('normal', {
  weights: ['400', '500', '600', '700'],
  subsets: ['latin'],
  ignoreTooManyRequestsWarning: true,
});

export const FONTS = {
  sans: inter.fontFamily,
  mono: jetbrainsMono.fontFamily,
} as const;

export const COLORS = {
  bg: '#0B0E14',
  surface: '#131822',
  surfaceElevated: '#1A2130',
  border: 'rgba(148, 163, 184, 0.16)',
  borderStrong: 'rgba(148, 163, 184, 0.28)',
  ideEditor: '#1E1E1E',
  ideChrome: '#181818',
  idePanel: '#252526',
  ideHover: '#2A2D2E',
  ideBorder: '#2B2B2B',
  ideSelection: '#04395E',
  ideBlue: '#007ACC',
  textPrimary: '#F3F4F6',
  textSecondary: '#A1A1AA',
  textMuted: '#71717A',
  emerald: '#10B981',
  emeraldSoft: 'rgba(16, 185, 129, 0.16)',
  emeraldGlow: 'rgba(16, 185, 129, 0.35)',
  cyan: '#06B6D4',
  cyanSoft: 'rgba(6, 182, 212, 0.16)',
  crimson: '#EF4444',
  crimsonSoft: 'rgba(239, 68, 68, 0.18)',
  crimsonGlow: 'rgba(239, 68, 68, 0.4)',
  amber: '#F59E0B',
  amberSoft: 'rgba(245, 158, 11, 0.18)',
  syntaxKeyword: '#569CD6',
  syntaxVar: '#9CDCFE',
  syntaxString: '#CE9178',
  syntaxFunc: '#DCDCAA',
  syntaxComment: '#6A9955',
} as const;

export const VIDEO = {
  fps: 30,
  width: 1920,
  height: 1080,
  durationInFrames: 1200, // 40 seconds
} as const;

export const SPRING_CONFIG = {
  smooth: { damping: 20, stiffness: 130, mass: 0.8 },
  snappy: { damping: 16, stiffness: 220, mass: 0.6 },
} as const;
