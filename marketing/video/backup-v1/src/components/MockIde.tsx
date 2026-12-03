import React from 'react';
import {
  Files,
  Search,
  GitBranch,
  Play,
  Blocks,
  Shield,
  ShieldAlert,
  KeyRound,
  Sparkles,
  Terminal,
  ChevronDown,
  ChevronRight,
  Send,
  FileCode2,
  FileLock2,
} from 'lucide-react';
import { COLORS, FONTS } from '../theme';

export interface MockIdeProps {
  sidebarMode?: 'security' | 'explorer';
  activeTab?: 'app.js' | '.env';
  bottomTab?: 'Debug Console' | 'Terminal';
  traceCloakMode?: 'Off' | 'Partial' | 'Full';
  redactedCount?: number;
  editorContent: React.ReactNode;
  consoleContent: React.ReactNode;
  aiChatContent: React.ReactNode;
  contextMenuOverlay?: React.ReactNode;
  quickFixOverlay?: React.ReactNode;
  statusTooltip?: string;
}

export const MockIde: React.FC<MockIdeProps> = ({
  sidebarMode = 'security',
  activeTab = 'app.js',
  bottomTab = 'Debug Console',
  traceCloakMode = 'Partial',
  redactedCount = 0,
  editorContent,
  consoleContent,
  aiChatContent,
  contextMenuOverlay,
  quickFixOverlay,
  statusTooltip,
}) => {
  const statusColor =
    traceCloakMode === 'Off'
      ? COLORS.crimson
      : traceCloakMode === 'Full'
      ? COLORS.cyan
      : COLORS.emerald;

  return (
    <div
      style={{
        width: 1760,
        height: 940,
        backgroundColor: COLORS.ideEditor,
        border: `1px solid #333333`,
        borderRadius: 14,
        boxShadow: '0 32px 90px rgba(0, 0, 0, 0.75)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        fontFamily: FONTS.sans,
        color: COLORS.textPrimary,
      }}
    >
      {/* Top Title Bar */}
      <div
        style={{
          height: 38,
          backgroundColor: COLORS.ideChrome,
          borderBottom: `1px solid ${COLORS.ideBorder}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ display: 'flex', gap: 7 }}>
            <span style={{ width: 11, height: 11, borderRadius: '50%', backgroundColor: '#FF5F56' }} />
            <span style={{ width: 11, height: 11, borderRadius: '50%', backgroundColor: '#FFBD2E' }} />
            <span style={{ width: 11, height: 11, borderRadius: '50%', backgroundColor: '#27C93F' }} />
          </div>
          <span style={{ fontSize: 12, color: COLORS.textSecondary }}>
            File &nbsp; Edit &nbsp; Selection &nbsp; View &nbsp; Go &nbsp; Run &nbsp; Terminal
          </span>
        </div>
        <div style={{ fontSize: 13, color: COLORS.textSecondary, fontWeight: 500 }}>
          VibeShield — Antigravity IDE — {activeTab}
        </div>
        <div style={{ width: 140 }} />
      </div>

      {/* Main 4-Pane Workspace */}
      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        {/* 1. Activity Bar */}
        <div
          style={{
            width: 50,
            backgroundColor: COLORS.ideChrome,
            borderRight: `1px solid ${COLORS.ideBorder}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            paddingTop: 14,
            gap: 20,
            flexShrink: 0,
          }}
        >
          <Files
            size={22}
            color={sidebarMode === 'explorer' ? '#FFFFFF' : COLORS.textMuted}
          />
          <Search size={22} color={COLORS.textMuted} />
          <GitBranch size={22} color={COLORS.textMuted} />
          <Play size={22} color={COLORS.textMuted} />
          <Blocks size={22} color={COLORS.textMuted} />
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: sidebarMode === 'security' ? 'rgba(16, 185, 129, 0.14)' : 'transparent',
              borderLeft: sidebarMode === 'security' ? `2px solid ${COLORS.emerald}` : '2px solid transparent',
            }}
          >
            <Shield
              size={22}
              color={sidebarMode === 'security' ? COLORS.emerald : COLORS.textMuted}
            />
          </div>
        </div>

        {/* 2. Left Sidebar (TraceCloak Security OR Explorer) */}
        <div
          style={{
            width: 300,
            backgroundColor: COLORS.ideChrome,
            borderRight: `1px solid ${COLORS.ideBorder}`,
            display: 'flex',
            flexDirection: 'column',
            flexShrink: 0,
            overflow: 'hidden',
          }}
        >
          {sidebarMode === 'security' ? (
            <>
              <div
                style={{
                  padding: '12px 14px',
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  color: COLORS.textSecondary,
                  borderBottom: `1px solid ${COLORS.ideBorder}`,
                  textTransform: 'uppercase',
                }}
              >
                TraceCloak Security: Exposed Secrets
              </div>
              <div style={{ padding: '10px 10px', fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                  <ChevronDown size={14} color={COLORS.textSecondary} />
                  <span>test-workspace/app.js (2 exposed)</span>
                </div>
                <div style={{ paddingLeft: 20, display: 'flex', alignItems: 'center', gap: 8, color: '#FCA5A5', fontSize: 12, fontFamily: FONTS.mono }}>
                  <ShieldAlert size={14} color={COLORS.crimson} />
                  <span>stripeSecretKey: sk_live_****9fQ2</span>
                </div>
                <div style={{ paddingLeft: 20, display: 'flex', alignItems: 'center', gap: 8, color: '#FDE68A', fontSize: 12, fontFamily: FONTS.mono }}>
                  <KeyRound size={14} color={COLORS.amber} />
                  <span>githubToken: ghp_****uvwx</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, marginTop: 8 }}>
                  <ChevronDown size={14} color={COLORS.textSecondary} />
                  <span>test-workspace/demo.go (2 exposed)</span>
                </div>
                <div style={{ paddingLeft: 20, display: 'flex', alignItems: 'center', gap: 8, color: '#FCA5A5', fontSize: 12, fontFamily: FONTS.mono }}>
                  <ShieldAlert size={14} color={COLORS.crimson} />
                  <span>awsAccessKey: AKIA****MPLE</span>
                </div>
                <div style={{ paddingLeft: 20, display: 'flex', alignItems: 'center', gap: 8, color: '#FCA5A5', fontSize: 12, fontFamily: FONTS.mono }}>
                  <ShieldAlert size={14} color={COLORS.crimson} />
                  <span>slackBotToken: xoxb-****uvwx</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, marginTop: 8 }}>
                  <ChevronRight size={14} color={COLORS.textSecondary} />
                  <span style={{ color: COLORS.textSecondary }}>test-workspace/demo.dart (2)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, marginTop: 4 }}>
                  <ChevronRight size={14} color={COLORS.textSecondary} />
                  <span style={{ color: COLORS.textSecondary }}>test-workspace/demo.ts (2)</span>
                </div>
              </div>
            </>
          ) : (
            <>
              <div
                style={{
                  padding: '12px 14px',
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  color: COLORS.textSecondary,
                  borderBottom: `1px solid ${COLORS.ideBorder}`,
                  textTransform: 'uppercase',
                }}
              >
                Explorer · VibeShield
              </div>
              <div style={{ padding: '10px 12px', fontSize: 13, fontFamily: FONTS.mono, display: 'flex', flexDirection: 'column', gap: 7 }}>
                {[
                  { name: '.aiexclude', tag: 'U', color: COLORS.emerald },
                  { name: '.aiignore', tag: 'U', color: COLORS.emerald },
                  { name: '.claudeignore', tag: 'U', color: COLORS.emerald },
                  { name: '.codeiumignore', tag: 'U', color: COLORS.emerald },
                  { name: '.copilotignore', tag: 'U', color: COLORS.emerald },
                  { name: '.cursorignore', tag: 'U', color: COLORS.emerald },
                  { name: '.claude/settings.json', tag: 'M', color: COLORS.cyan },
                  { name: '.env', tag: 'ignored', color: COLORS.textMuted },
                  { name: '.gitignore', tag: '', color: COLORS.textSecondary },
                  { name: 'app.js', tag: '2', color: COLORS.crimson },
                ].map((f, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '4px 8px',
                      borderRadius: 5,
                      backgroundColor: f.name === activeTab ? COLORS.ideHover : 'transparent',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {f.name.includes('ignore') || f.name.includes('exclude') ? (
                        <FileLock2 size={14} color={COLORS.emerald} />
                      ) : (
                        <FileCode2 size={14} color={COLORS.textSecondary} />
                      )}
                      <span style={{ color: f.name === activeTab ? '#FFF' : COLORS.textPrimary }}>{f.name}</span>
                    </div>
                    {f.tag && <span style={{ fontSize: 11, color: f.color, fontWeight: 700 }}>{f.tag}</span>}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* 3. Center Editor + Bottom Console */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, position: 'relative' }}>
          {/* Tabs */}
          <div
            style={{
              height: 36,
              backgroundColor: COLORS.ideChrome,
              borderBottom: `1px solid ${COLORS.ideBorder}`,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                height: '100%',
                padding: '0 16px',
                backgroundColor: COLORS.ideEditor,
                borderTop: `2px solid ${COLORS.ideBlue}`,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 13,
                fontFamily: FONTS.mono,
              }}
            >
              <span style={{ color: '#F7DF1E', fontWeight: 700 }}>JS</span>
              <span>{activeTab}</span>
              <span style={{ color: COLORS.crimson, fontSize: 11, fontWeight: 700 }}>2</span>
            </div>
          </div>

          {/* Code Editor Area */}
          <div style={{ flex: 1, position: 'relative', padding: '18px 22px', overflow: 'hidden' }}>
            {editorContent}
            {contextMenuOverlay}
            {quickFixOverlay}
          </div>

          {/* Bottom Panel (Debug Console) */}
          <div
            style={{
              height: 270,
              backgroundColor: COLORS.ideChrome,
              borderTop: `1px solid ${COLORS.ideBorder}`,
              display: 'flex',
              flexDirection: 'column',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                height: 34,
                borderBottom: `1px solid ${COLORS.ideBorder}`,
                display: 'flex',
                alignItems: 'center',
                padding: '0 16px',
                gap: 20,
                fontSize: 12,
                color: COLORS.textMuted,
              }}
            >
              <span>Problems</span>
              <span>Output</span>
              <span
                style={{
                  color: bottomTab === 'Debug Console' ? '#FFF' : COLORS.textMuted,
                  borderBottom: bottomTab === 'Debug Console' ? `2px solid ${COLORS.ideBlue}` : 'none',
                  padding: '6px 0',
                  fontWeight: 600,
                }}
              >
                Debug Console
              </span>
              <span
                style={{
                  color: bottomTab === 'Terminal' ? '#FFF' : COLORS.textMuted,
                  borderBottom: bottomTab === 'Terminal' ? `2px solid ${COLORS.ideBlue}` : 'none',
                  padding: '6px 0',
                }}
              >
                Terminal
              </span>
            </div>
            <div style={{ flex: 1, padding: '14px 18px', fontFamily: FONTS.mono, fontSize: 15, lineHeight: 1.7 }}>
              {consoleContent}
            </div>
          </div>
        </div>

        {/* 4. Right Sidebar: AI Coding Assistant Chat */}
        <div
          style={{
            width: 440,
            backgroundColor: COLORS.ideChrome,
            borderLeft: `1px solid ${COLORS.ideBorder}`,
            display: 'flex',
            flexDirection: 'column',
            flexShrink: 0,
          }}
        >
          <div
            style={{
              height: 36,
              borderBottom: `1px solid ${COLORS.ideBorder}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 14px',
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={15} color={COLORS.cyan} />
              <span>AI Assistant Chat</span>
            </div>
            <span style={{ fontSize: 11, color: COLORS.textMuted, fontFamily: FONTS.mono }}>
              Context-Aware
            </span>
          </div>

          <div style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>{aiChatContent}</div>

            {/* Chat Input Box */}
            <div
              style={{
                backgroundColor: COLORS.idePanel,
                border: `1px solid #3C3C3C`,
                borderRadius: 10,
                padding: '10px 12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                color: COLORS.textMuted,
                fontSize: 13,
              }}
            >
              <span>Ask anything, @ to mention, / for actions</span>
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  backgroundColor: COLORS.ideBlue,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Send size={13} color="#FFF" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Status Bar */}
      <div
        style={{
          height: 28,
          backgroundColor: COLORS.ideChrome,
          borderTop: `1px solid ${COLORS.ideBorder}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 14px',
          fontSize: 12,
          color: COLORS.textSecondary,
          position: 'relative',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span>main*</span>
          <span>JavaScript</span>
          <span>Ln 15, Col 1</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {statusTooltip && (
            <div
              style={{
                position: 'absolute',
                bottom: 34,
                right: 120,
                backgroundColor: COLORS.idePanel,
                border: `1px solid #454545`,
                color: COLORS.textPrimary,
                padding: '6px 12px',
                borderRadius: 6,
                fontSize: 12,
                boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
                whiteSpace: 'nowrap',
              }}
            >
              {statusTooltip}
            </div>
          )}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '2px 10px',
              borderRadius: 4,
              backgroundColor: `${statusColor}22`,
              color: statusColor,
              fontWeight: 700,
              fontFamily: FONTS.mono,
            }}
          >
            <Shield size={13} />
            <span>
              TraceCloak: {traceCloakMode}
              {redactedCount > 0 ? ` (${redactedCount} masked)` : ''}
            </span>
          </div>
          <span>Prettier</span>
        </div>
      </div>
    </div>
  );
};

export const ScenePillOverlay: React.FC<{
  eyebrow: string;
  headline: string;
  accent?: string;
}> = ({ eyebrow, headline, accent = COLORS.emerald }) => (
  <div
    style={{
      position: 'absolute',
      top: 18,
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 50,
      display: 'flex',
      alignItems: 'center',
      gap: 14,
      padding: '8px 20px',
      borderRadius: 999,
      backgroundColor: 'rgba(11, 14, 20, 0.92)',
      border: `1px solid ${accent}66`,
      boxShadow: '0 10px 30px rgba(0,0,0,0.6)',
    }}
  >
    <span
      style={{
        fontFamily: FONTS.mono,
        fontSize: 12,
        fontWeight: 700,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        color: accent,
      }}
    >
      {eyebrow}
    </span>
    <span style={{ color: '#475569' }}>|</span>
    <span style={{ fontFamily: FONTS.sans, fontSize: 16, fontWeight: 700, color: COLORS.textPrimary }}>
      {headline}
    </span>
  </div>
);
