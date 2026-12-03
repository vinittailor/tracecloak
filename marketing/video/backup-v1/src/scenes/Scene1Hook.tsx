import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { AlertTriangle, Eye } from 'lucide-react';
import { AmbientGridBackdrop } from '../components/IdeChrome';
import { MockIde, ScenePillOverlay } from '../components/MockIde';
import { COLORS, FONTS, SPRING_CONFIG } from '../theme';

export const Scene1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Dynamic camera: start wide, zoom smoothly toward Debug Console + AI Chat
  const camScale = interpolate(frame, [0, 70, 150], [0.98, 1.12, 1.18], {
    easing: Easing.out(Easing.cubic),
    extrapolateRight: 'clamp',
  });
  const camX = interpolate(frame, [0, 70, 150], [0, -140, -210], {
    easing: Easing.out(Easing.cubic),
    extrapolateRight: 'clamp',
  });
  const camY = interpolate(frame, [0, 70, 150], [10, -70, -110], {
    easing: Easing.out(Easing.cubic),
    extrapolateRight: 'clamp',
  });

  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.3);
  const aiAlertSpring = spring({ frame: frame - 42, fps, config: SPRING_CONFIG.snappy });

  const consoleLines = [
    { text: 'node --inspect test-workspace/app.js', isCmd: true },
    { text: 'Connecting to Stripe with key: ', secret: 'sk_live_51QzTestApiKey00000000000009fQ2' },
    { text: 'Connecting to GitHub with token: ', secret: 'ghp_1234567890abcdefghijklmnopqrstuvwx' },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, overflow: 'hidden' }}>
      <AmbientGridBackdrop accentColor={COLORS.crimson} intensity={0.18} />

      <ScenePillOverlay
        eyebrow="The Vibe-Coding Risk"
        headline="AI assistants read your console & open files."
        accent={COLORS.crimson}
      />

      <AbsoluteFill
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `translate3d(${camX}px, ${camY}px, 0) scale(${camScale})`,
        }}
      >
        <MockIde
          sidebarMode="explorer"
          activeTab="app.js"
          bottomTab="Debug Console"
          traceCloakMode="Off"
          editorContent={
            <div style={{ fontFamily: FONTS.mono, fontSize: 16, lineHeight: 1.8 }}>
              <div style={{ color: COLORS.syntaxComment }}>// Sample application in Antigravity IDE</div>
              <div>
                <span style={{ color: COLORS.syntaxKeyword }}>const</span>{' '}
                <span style={{ color: COLORS.syntaxVar }}>stripeSecretKey</span> ={' '}
                <span style={{ color: COLORS.syntaxString }}>
                  &quot;sk_live_51QzTestApiKey00000000000009fQ2&quot;
                </span>
                ;
              </div>
              <div>
                <span style={{ color: COLORS.syntaxKeyword }}>const</span>{' '}
                <span style={{ color: COLORS.syntaxVar }}>githubToken</span> ={' '}
                <span style={{ color: COLORS.syntaxString }}>
                  &quot;ghp_1234567890abcdefghijklmnopqrstuvwx&quot;
                </span>
                ;
              </div>
              <div style={{ marginTop: 10 }}>
                <span style={{ color: COLORS.syntaxVar }}>console</span>.
                <span style={{ color: COLORS.syntaxFunc }}>log</span>(
                <span style={{ color: COLORS.syntaxString }}>&quot;Connecting to Stripe with key:&quot;</span>,
                stripeSecretKey);
              </div>
              <div>
                <span style={{ color: COLORS.syntaxVar }}>console</span>.
                <span style={{ color: COLORS.syntaxFunc }}>log</span>(
                <span style={{ color: COLORS.syntaxString }}>&quot;Connecting to GitHub with token:&quot;</span>,
                githubToken);
              </div>
            </div>
          }
          consoleContent={
            <div>
              {consoleLines.map((line, i) => {
                const lineSpring = spring({ frame: frame - i * 12, fps, config: SPRING_CONFIG.smooth });
                return (
                  <div
                    key={i}
                    style={{
                      opacity: lineSpring,
                      transform: `translateX(${(1 - lineSpring) * -14}px)`,
                      marginBottom: 6,
                      color: line.isCmd ? COLORS.textMuted : COLORS.textPrimary,
                    }}
                  >
                    <span>{line.text}</span>
                    {line.secret && (
                      <span
                        style={{
                          backgroundColor: `rgba(239, 68, 68, ${0.18 + pulse * 0.16})`,
                          border: `1px solid rgba(239, 68, 68, ${0.5 + pulse * 0.4})`,
                          color: '#FCA5A5',
                          padding: '1px 8px',
                          borderRadius: 5,
                          fontWeight: 700,
                        }}
                      >
                        {line.secret}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          }
          aiChatContent={
            <>
              <div
                style={{
                  backgroundColor: COLORS.idePanel,
                  borderRadius: 10,
                  padding: '12px 14px',
                  fontSize: 13,
                  border: `1px solid ${COLORS.ideBorder}`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: COLORS.amber, fontWeight: 600 }}>
                  <Eye size={14} />
                  <span>Reading @app.js &amp; @DebugConsole...</span>
                </div>
                <div style={{ color: COLORS.textSecondary, marginTop: 6 }}>
                  Why is my Stripe API call returning 401?
                </div>
              </div>

              <div
                style={{
                  backgroundColor: COLORS.crimsonSoft,
                  border: `1px solid ${COLORS.crimson}`,
                  borderRadius: 10,
                  padding: '12px 14px',
                  fontFamily: FONTS.mono,
                  fontSize: 12,
                  color: '#FECACA',
                  opacity: aiAlertSpring,
                  transform: `translateY(${(1 - aiAlertSpring) * 14}px)`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 6 }}>
                  <AlertTriangle size={14} color={COLORS.crimson} />
                  <span>RAW KEYS EXPOSED TO AI CONTEXT</span>
                </div>
                <div>sk_live_51QzTestApiKey00000000000009fQ2</div>
                <div>ghp_1234567890abcdefghijklmnopqrstuvwx</div>
              </div>
            </>
          }
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
