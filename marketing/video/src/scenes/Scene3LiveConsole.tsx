import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Video, ShieldCheck } from 'lucide-react';
import { AmbientGridBackdrop } from '../components/IdeChrome';
import { AnimatedCursor } from '../components/AnimatedCursor';
import { MockIde, ScenePillOverlay } from '../components/MockIde';
import { COLORS, FONTS, SPRING_CONFIG } from '../theme';

export const Scene3LiveConsole: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const isFullMode = frame >= 65;
  const showObsToast = frame >= 120;
  const obsSpring = spring({ frame: frame - 120, fps, config: SPRING_CONFIG.snappy });

  const stripeMasked = isFullMode ? 'bb_b1bb_00BbBbbbBbb00000000000000bQ0' : 'sk_live_****9fQ2';
  const ghMasked = isFullMode ? 'bbb_0000000000bbbbbbbbbbbbbbbbbbbbbbbb' : 'ghp_****uvwx';
  const badgeColor = isFullMode ? COLORS.cyan : COLORS.mint;
  const badgeBg = isFullMode ? COLORS.cyanSoft : COLORS.mintSoft;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, overflow: 'hidden' }}>
      <AmbientGridBackdrop accentColor={badgeColor} intensity={0.2} />

      <ScenePillOverlay
        eyebrow="Feature 01 · Live Console Redaction"
        headline="Partial → Full Shape-Mask · Auto-escalates on screen share"
        accent={badgeColor}
      />

      {showObsToast && (
        <div
          style={{
            position: 'absolute',
            top: 78,
            right: 76,
            zIndex: 60,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '12px 20px',
            borderRadius: 12,
            backgroundColor: 'rgba(11, 18, 36, 0.96)',
            border: `1px solid ${COLORS.cyan}`,
            boxShadow: '0 16px 36px rgba(0,0,0,0.6)',
            transform: `translate3d(0, ${Math.round((1 - obsSpring) * -16)}px, 0)`,
            opacity: obsSpring,
          }}
        >
          <Video size={20} color={COLORS.cyan} />
          <div>
            <div style={{ fontFamily: FONTS.sans, fontSize: 14, fontWeight: 700, color: COLORS.textPrimary }}>
              OBS / Zoom Detected
            </div>
            <div style={{ fontFamily: FONTS.mono, fontSize: 12, color: COLORS.cyan }}>
              Auto-escalated to Full (0% overlap)
            </div>
          </div>
        </div>
      )}

      <AbsoluteFill
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          paddingTop: 32,
        }}
      >
        <div style={{ position: 'relative' }}>
          <MockIde
            sidebarMode="security"
            activeTab="app.js"
            bottomTab="Debug Console"
            traceCloakMode={isFullMode ? 'Full' : 'Partial'}
            redactedCount={2}
            statusTooltip={
              isFullMode
                ? 'TraceCloak: Full Shape-Mask Mode (0% char overlap)'
                : 'Click or Ctrl+Alt+S to cycle to Full'
            }
            editorContent={
              <div style={{ fontFamily: FONTS.mono, fontSize: 16, lineHeight: 1.8 }}>
                <div style={{ color: COLORS.syntaxComment }}>// TraceCloak [CWE-798] inline diagnostics active</div>
                <div>
                  <span style={{ color: COLORS.syntaxKeyword }}>const</span>{' '}
                  <span style={{ color: COLORS.syntaxVar }}>stripeSecretKey</span> ={' '}
                  <span
                    style={{
                      color: COLORS.syntaxString,
                      borderBottom: `2px wavy ${COLORS.crimson}`,
                    }}
                  >
                    &quot;sk_live_51QzTestApiKey00000000000009fQ2&quot;
                  </span>
                  ;{' '}
                  <span style={{ color: COLORS.crimson, fontSize: 13 }}>TraceCloak [CWE-798]</span>
                </div>
                <div>
                  <span style={{ color: COLORS.syntaxKeyword }}>const</span>{' '}
                  <span style={{ color: COLORS.syntaxVar }}>githubToken</span> ={' '}
                  <span
                    style={{
                      color: COLORS.syntaxString,
                      borderBottom: `2px wavy ${COLORS.amber}`,
                    }}
                  >
                    &quot;ghp_1234567890abcdefghijklmnopqrstuvwx&quot;
                  </span>
                  ;{' '}
                  <span style={{ color: COLORS.amber, fontSize: 13 }}>TraceCloak [CWE-798]</span>
                </div>
              </div>
            }
            consoleContent={
              <div>
                <div style={{ color: COLORS.textMuted, marginBottom: 6 }}>
                  [DAP OutputEvent] Intercepted by TraceCloakDebugTracker
                </div>
                <div style={{ marginBottom: 6 }}>
                  <span>Connecting to Stripe with key: </span>
                  <span
                    style={{
                      backgroundColor: badgeBg,
                      border: `1px solid ${badgeColor}`,
                      color: badgeColor,
                      padding: '1px 10px',
                      borderRadius: 5,
                      fontWeight: 700,
                    }}
                  >
                    {stripeMasked}
                  </span>
                </div>
                <div>
                  <span>Connecting to GitHub with token: </span>
                  <span
                    style={{
                      backgroundColor: badgeBg,
                      border: `1px solid ${badgeColor}`,
                      color: badgeColor,
                      padding: '1px 10px',
                      borderRadius: 5,
                      fontWeight: 700,
                    }}
                  >
                    {ghMasked}
                  </span>
                </div>
              </div>
            }
            aiChatContent={
              <div
                style={{
                  backgroundColor: badgeBg,
                  border: `1px solid ${badgeColor}`,
                  borderRadius: 10,
                  padding: '12px 14px',
                  fontSize: 13,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: badgeColor, fontWeight: 700 }}>
                  <ShieldCheck size={16} />
                  <span>Console Stream Protected</span>
                </div>
                <div style={{ fontFamily: FONTS.mono, fontSize: 12, color: COLORS.textPrimary, marginTop: 8 }}>
                  {stripeMasked}
                </div>
                <div style={{ fontFamily: FONTS.mono, fontSize: 12, color: COLORS.textPrimary, marginTop: 4 }}>
                  {ghMasked}
                </div>
              </div>
            }
          />

          <AnimatedCursor
            accent={COLORS.cyan}
            waypoints={[
              { frame: 12, x: 980, y: 680 },
              { frame: 58, x: 1572, y: 926 },
              { frame: 62, x: 1572, y: 926, click: true },
              { frame: 115, x: 1320, y: 740 },
            ]}
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
