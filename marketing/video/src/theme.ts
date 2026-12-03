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
  bg: '#050A18', // Deep midnight navy matching TraceCloak_logo.png
  surface: '#0B1224',
  surfaceElevated: '#111A30',
  border: 'rgba(148, 163, 184, 0.16)',
  borderStrong: 'rgba(0, 229, 255, 0.28)',
  ideEditor: '#1E1E1E',
  ideChrome: '#181818',
  idePanel: '#252526',
  ideHover: '#2A2D2E',
  ideBorder: '#2B2B2B',
  ideSelection: '#04395E',
  ideCodeHighlight: 'rgba(38, 79, 120, 0.72)',
  ideBlue: '#007ACC',
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  // Brand palette from TraceCloak_icon.png & TraceCloak_logo.png
  violet: '#8B5CF6',
  violetSoft: 'rgba(139, 92, 246, 0.18)',
  cyan: '#00E5FF',
  cyanSoft: 'rgba(0, 229, 255, 0.14)',
  cyanGlow: 'rgba(0, 229, 255, 0.35)',
  mint: '#10E89B',
  mintSoft: 'rgba(16, 232, 155, 0.15)',
  emerald: '#10E89B',
  emeraldSoft: 'rgba(16, 232, 155, 0.15)',
  emeraldGlow: 'rgba(0, 229, 255, 0.35)',
  brandGradient: 'linear-gradient(90deg, #00E5FF 0%, #10E89B 100%)',
  brandFullGradient: 'linear-gradient(90deg, #8B5CF6 0%, #00E5FF 55%, #10E89B 100%)',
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
  durationInFrames: 945, // 31.5 seconds
} as const;

export const SPRING_CONFIG = {
  smooth: { damping: 20, stiffness: 150, mass: 0.7 },
  snappy: { damping: 16, stiffness: 240, mass: 0.55 },
} as const;
