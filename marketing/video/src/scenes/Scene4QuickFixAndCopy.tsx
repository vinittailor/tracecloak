import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CheckCircle2, Copy, Wand2 } from 'lucide-react';
import { AmbientGridBackdrop } from '../components/IdeChrome';
import { AnimatedCursor } from '../components/AnimatedCursor';
import { MockIde, ScenePillOverlay } from '../components/MockIde';
import { COLORS, FONTS, SPRING_CONFIG } from '../theme';

export const Scene4QuickFixAndCopy: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const extracted = frame >= 70;
  const selectionProgress = interpolate(frame, [88, 118], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const showSelection = frame >= 88 && frame < 172;
  const showContextMenu = frame >= 124 && frame < 166;
  const pasted = frame >= 166;

  const quickFixSpring = spring({ frame: frame - 8, fps, config: SPRING_CONFIG.smooth });
  const menuSpring = spring({ frame: frame - 124, fps, config: SPRING_CONFIG.snappy });
  const pasteSpring = spring({ frame: frame - 166, fps, config: SPRING_CONFIG.smooth });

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
          paddingTop: 32,
        }}
      >
        <div style={{ position: 'relative' }}>
          <MockIde
            sidebarMode="security"
            activeTab="app.js"
            bottomTab="Debug Console"
            traceCloakMode="Partial"
            redactedCount={2}
            editorContent={
              <div style={{ fontFamily: FONTS.mono, fontSize: 16, lineHeight: 1.85, position: 'relative' }}>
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
                        color: COLORS.mint,
                        backgroundColor: COLORS.mintSoft,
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

                {/* Line with 1:1 synced animated drag-selection */}
                <div style={{ position: 'relative', display: 'inline-block' }}>
                  {showSelection && (
                    <div
                      style={{
                        position: 'absolute',
                        left: -2,
                        top: 2,
                        bottom: 2,
                        width: `${selectionProgress * 100}%`,
                        backgroundColor: COLORS.ideCodeHighlight,
                        borderRadius: 3,
                        pointerEvents: 'none',
                      }}
                    />
                  )}
                  <span style={{ position: 'relative', zIndex: 1 }}>
                    <span style={{ color: COLORS.syntaxKeyword }}>const</span>{' '}
                    <span style={{ color: COLORS.syntaxVar }}>githubToken</span> ={' '}
                    <span style={{ color: COLORS.syntaxString }}>
                      &quot;ghp_1234567890abcdefghijklmnopqrstuvwx&quot;
                    </span>
                    ;
                  </span>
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
                    top: 208,
                    left: 120,
                    backgroundColor: '#111A30',
                    border: `1.5px solid ${COLORS.cyan}`,
                    borderRadius: 10,
                    padding: '12px 18px',
                    boxShadow: '0 18px 44px rgba(0,0,0,0.75)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    fontSize: 14,
                    color: COLORS.cyan,
                    fontWeight: 600,
                    opacity: quickFixSpring,
                    transform: `translate3d(0, ${Math.round((1 - quickFixSpring) * 10)}px, 0)`,
                  }}
                >
                  <Wand2 size={17} />
                  <span>TraceCloak: Extract to .env as STRIPE_SECRET_KEY</span>
                </div>
              ) : undefined
            }
            contextMenuOverlay={
              showContextMenu ? (
                <div
                  style={{
                    position: 'absolute',
                    top: 94,
                    left: 520,
                    width: 390,
                    backgroundColor: COLORS.idePanel,
                    border: '1px solid #454545',
                    borderRadius: 8,
                    padding: '6px 0',
                    boxShadow: '0 20px 50px rgba(0,0,0,0.75)',
                    fontSize: 13,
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
              extracted ? (
                <div style={{ color: COLORS.mint }}>
                  <div>✓ .env updated → STRIPE_SECRET_KEY=sk_live_51Qz...9fQ2</div>
                  <div>✓ .gitignore verified → .env excluded from Git</div>
                </div>
              ) : (
                <div style={{ color: COLORS.textMuted }}>Waiting for Quick-Fix action...</div>
              )
            }
            aiChatContent={
              pasted ? (
                <div
                  style={{
                    backgroundColor: COLORS.idePanel,
                    border: `1px solid ${COLORS.mint}`,
                    borderRadius: 10,
                    padding: '12px 14px',
                    fontFamily: FONTS.mono,
                    fontSize: 12,
                    opacity: pasteSpring,
                    transform: `translate3d(0, ${Math.round((1 - pasteSpring) * 12)}px, 0)`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: COLORS.cyan, marginBottom: 8 }}>
                    <Copy size={14} />
                    <span>Pasted via Copy AI-Safe (Ctrl+Alt+C)</span>
                  </div>
                  <div style={{ color: COLORS.textPrimary }}>
                    const githubToken = &quot;<span style={{ color: COLORS.mint, fontWeight: 700 }}>ghp_****uvwx</span>&quot;;
                  </div>
                  <div
                    style={{
                      marginTop: 10,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      color: COLORS.mint,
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

          <AnimatedCursor
            accent={COLORS.cyan}
            waypoints={[
              { frame: 10, x: 520, y: 340 },
              { frame: 58, x: 650, y: 302 },
              { frame: 65, x: 650, y: 302, click: true },
              { frame: 82, x: 372, y: 166 },
              { frame: 88, x: 372, y: 166 },
              { frame: 118, x: 936, y: 166 },
              { frame: 122, x: 936, y: 166, click: true },
              { frame: 130, x: 936, y: 166 },
              { frame: 158, x: 1020, y: 285 },
              { frame: 162, x: 1020, y: 285, click: true },
              { frame: 198, x: 1460, y: 210 },
            ]}
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
