import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CheckCircle2, Copy, Wand2 } from 'lucide-react';
import { AmbientGridBackdrop } from '../components/IdeChrome';
import { MockIde, ScenePillOverlay } from '../components/MockIde';
import { COLORS, FONTS, SPRING_CONFIG } from '../theme';

export const Scene4QuickFixAndCopy: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 0..70: Quick-Fix Extract to .env
  // 70..145: Right-click menu -> TraceCloak: Copy AI-Safe (Ctrl+Alt+C)
  // 145..210: AI Chat receives masked snippet
  const extracted = frame >= 60;
  const showContextMenu = frame >= 80 && frame < 150;
  const pasted = frame >= 145;

  const camScale = interpolate(frame, [0, 80, 150, 210], [1.0, 1.12, 1.14, 1.04], {
    easing: Easing.out(Easing.cubic),
    extrapolateRight: 'clamp',
  });
  const camX = interpolate(frame, [0, 80, 150, 210], [40, 20, -180, -110], {
    easing: Easing.out(Easing.cubic),
    extrapolateRight: 'clamp',
  });
  const camY = interpolate(frame, [0, 80, 210], [40, 60, 40], {
    easing: Easing.out(Easing.cubic),
    extrapolateRight: 'clamp',
  });

  const menuSpring = spring({ frame: frame - 80, fps, config: SPRING_CONFIG.snappy });
  const pasteSpring = spring({ frame: frame - 145, fps, config: SPRING_CONFIG.smooth });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, overflow: 'hidden' }}>
      <AmbientGridBackdrop accentColor={COLORS.cyan} intensity={0.22} />

      <ScenePillOverlay
        eyebrow="Feature 02 · Quick-Fix & Copy AI-Safe"
        headline="1-Click Extract to .env · Copy AI-Safe (Ctrl+Alt+C)"
        accent={COLORS.cyan}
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
          sidebarMode="security"
          activeTab="app.js"
          bottomTab="Debug Console"
          traceCloakMode="Partial"
          redactedCount={2}
          editorContent={
            <div style={{ fontFamily: FONTS.mono, fontSize: 16, lineHeight: 1.85 }}>
              <div style={{ color: COLORS.syntaxComment }}>// 1-Click Quick-Fix extracts to .env &amp; .gitignore</div>
              <div>
                <span style={{ color: COLORS.syntaxKeyword }}>const</span>{' '}
                <span style={{ color: COLORS.syntaxVar }}>stripeSecretKey</span> ={' '}
                {!extracted ? (
                  <span
                    style={{
                      color: COLORS.syntaxString,
                      borderBottom: `2px wavy ${COLORS.crimson}`,
                    }}
                  >
                    &quot;sk_live_51QzTestApiKey00000000000009fQ2&quot;
                  </span>
                ) : (
                  <span
                    style={{
                      color: COLORS.emerald,
                      backgroundColor: COLORS.emeraldSoft,
                      padding: '2px 8px',
                      borderRadius: 4,
                      fontWeight: 700,
                    }}
                  >
                    process.env.STRIPE_SECRET_KEY
                  </span>
                )}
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
                <span style={{ color: COLORS.syntaxString }}>&quot;Connecting to Stripe:&quot;</span>,
                stripeSecretKey);
              </div>
            </div>
          }
          quickFixOverlay={
            !extracted ? (
              <div
                style={{
                  position: 'absolute',
                  top: 78,
                  left: 140,
                  backgroundColor: COLORS.idePanel,
                  border: `1px solid ${COLORS.cyan}`,
                  borderRadius: 8,
                  padding: '10px 14px',
                  boxShadow: '0 16px 40px rgba(0,0,0,0.65)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  fontSize: 13,
                  color: COLORS.cyan,
                  fontWeight: 600,
                }}
              >
                <Wand2 size={16} />
                <span>TraceCloak: Extract to .env as STRIPE_SECRET_KEY</span>
              </div>
            ) : undefined
          }
          contextMenuOverlay={
            showContextMenu ? (
              <div
                style={{
                  position: 'absolute',
                  top: 90,
                  left: 220,
                  width: 390,
                  backgroundColor: COLORS.idePanel,
                  border: '1px solid #454545',
                  borderRadius: 8,
                  padding: '6px 0',
                  boxShadow: '0 20px 50px rgba(0,0,0,0.75)',
                  fontSize: 13,
                  transform: `scale(${0.95 + menuSpring * 0.05})`,
                  opacity: menuSpring,
                  zIndex: 30,
                }}
              >
                {['Cut', 'Copy', 'Paste'].map((item) => (
                  <div
                    key={item}
                    style={{
                      padding: '6px 16px',
                      color: COLORS.textSecondary,
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>{item}</span>
                    <span style={{ color: COLORS.textMuted }}>Ctrl+{item[0]}</span>
                  </div>
                ))}
                <div style={{ height: 1, backgroundColor: '#3C3C3C', margin: '4px 0' }} />
                <div
                  style={{
                    padding: '7px 16px',
                    backgroundColor: COLORS.ideSelection,
                    color: '#FFFFFF',
                    fontWeight: 600,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span>TraceCloak: Copy AI-Safe (Masked for Chat)</span>
                  <span style={{ fontFamily: FONTS.mono, fontSize: 12 }}>Ctrl+Alt+C</span>
                </div>
                <div style={{ padding: '6px 16px', color: COLORS.textPrimary }}>
                  TraceCloak: Always Treat Selection as Secret
                </div>
              </div>
            ) : undefined
          }
          consoleContent={
            <div style={{ color: COLORS.emerald }}>
              <div>✓ .env updated → STRIPE_SECRET_KEY=sk_live_51Qz...9fQ2</div>
              <div>✓ .gitignore verified → .env excluded from Git</div>
            </div>
          }
          aiChatContent={
            pasted ? (
              <div
                style={{
                  backgroundColor: COLORS.idePanel,
                  border: `1px solid ${COLORS.emerald}`,
                  borderRadius: 10,
                  padding: '12px 14px',
                  fontFamily: FONTS.mono,
                  fontSize: 12,
                  opacity: pasteSpring,
                  transform: `translateY(${(1 - pasteSpring) * 12}px)`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: COLORS.cyan, marginBottom: 8 }}>
                  <Copy size={14} />
                  <span>Pasted via Copy AI-Safe (Ctrl+Alt+C)</span>
                </div>
                <div style={{ color: COLORS.textPrimary }}>
                  const githubToken = &quot;<span style={{ color: COLORS.emerald, fontWeight: 700 }}>ghp_****uvwx</span>&quot;;
                </div>
                <div
                  style={{
                    marginTop: 10,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    color: COLORS.emerald,
                    fontFamily: FONTS.sans,
                    fontWeight: 700,
                  }}
                >
                  <CheckCircle2 size={14} />
                  <span>Zero raw secrets pasted into AI chat</span>
                </div>
              </div>
            ) : (
              <div style={{ color: COLORS.textMuted, fontSize: 13 }}>
                Select code &amp; press Ctrl+Alt+C to copy AI-safe...
              </div>
            )
          }
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
