import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { ShieldCheck, Lock, Server } from 'lucide-react';
import { AmbientGridBackdrop } from '../components/IdeChrome';
import { MockIde, ScenePillOverlay } from '../components/MockIde';
import { COLORS, FONTS, SPRING_CONFIG } from '../theme';

export const Scene5GuardrailsAndConsole: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const blockSpring = spring({ frame: frame - 24, fps, config: SPRING_CONFIG.snappy });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, overflow: 'hidden' }}>
      <AmbientGridBackdrop accentColor={COLORS.cyan} intensity={0.22} />

      <ScenePillOverlay
        eyebrow="Feature 03 · AI Guardrails & 127.0.0.1 Console"
        headline="Blocks AI from reading .env · Local MCP Telemetry"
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
        <MockIde
          sidebarMode="explorer"
          activeTab=".env"
          bottomTab="Terminal"
          traceCloakMode="Partial"
          redactedCount={6}
          editorContent={
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.textSecondary }}>
                // Local Dashboard &amp; Read-Only MCP Server (http://127.0.0.1:49210)
              </div>
              <div style={{ display: 'flex', gap: 14 }}>
                {[
                  { label: 'Host Binding', value: '127.0.0.1 ONLY' },
                  { label: 'Session Auth', value: '32-Byte Token' },
                  { label: 'Raw Storage', value: '0 Bytes' },
                ].map((stat, i) => (
                  <div
                    key={i}
                    style={{
                      flex: 1,
                      padding: '12px 14px',
                      borderRadius: 8,
                      backgroundColor: COLORS.idePanel,
                      border: `1px solid ${COLORS.ideBorder}`,
                    }}
                  >
                    <div style={{ fontSize: 12, color: COLORS.textMuted }}>{stat.label}</div>
                    <div style={{ fontFamily: FONTS.mono, fontSize: 16, fontWeight: 700, color: COLORS.cyan, marginTop: 4 }}>
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>
              <div
                style={{
                  backgroundColor: '#121212',
                  border: `1px solid ${COLORS.ideBorder}`,
                  borderRadius: 8,
                  padding: '12px 16px',
                  fontFamily: FONTS.mono,
                  fontSize: 13,
                  lineHeight: 1.8,
                }}
              >
                <div style={{ color: COLORS.textMuted, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Server size={14} color={COLORS.mint} />
                  <span>MCP tools/call → get_redacted_logs</span>
                </div>
                <div style={{ color: COLORS.mint }}>[DAP] Stripe: sk_live_****9fQ2</div>
                <div style={{ color: COLORS.mint }}>[CLI] AWS: AKIA****MPLE</div>
              </div>
            </div>
          }
          consoleContent={
            <div style={{ color: COLORS.textPrimary }}>
              <div style={{ color: COLORS.textMuted }}>PS C:\Vicky\VibeShield&gt; npx tracecloak sync-guardrails</div>
              <div style={{ color: COLORS.mint }}>
                ✓ Synced .cursorignore, .aiignore, .aiexclude, .copilotignore, .claudeignore
              </div>
              <div style={{ color: COLORS.cyan }}>
                ✓ Merged Read/Edit/Write deny rules into .claude/settings.json
              </div>
            </div>
          }
          aiChatContent={
            <div
              style={{
                backgroundColor: COLORS.mintSoft,
                border: `1px solid ${COLORS.mint}`,
                borderRadius: 10,
                padding: '14px',
                opacity: blockSpring,
                transform: `translate3d(0, ${Math.round((1 - blockSpring) * 12)}px, 0)`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: COLORS.mint, fontWeight: 700, fontSize: 13 }}>
                <Lock size={15} />
                <span>AI File Access Blocked</span>
              </div>
              <div style={{ fontFamily: FONTS.mono, fontSize: 12, color: COLORS.textPrimary, marginTop: 8 }}>
                .env is protected by .cursorignore &amp; .claude/settings.json
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: COLORS.cyan, fontSize: 12, marginTop: 10 }}>
                <ShieldCheck size={14} />
                <span>MCP serving masked stream only</span>
              </div>
            </div>
          }
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
