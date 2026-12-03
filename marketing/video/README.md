# TraceCloak Promo Video (Remotion)

Isolated 40-second 1080p@30fps product launch video for **TraceCloak**, built with Remotion + React + TypeScript.

## Setup

```bash
cd promo-video
pnpm install --ignore-workspace
```

## Preview & Render Commands

```bash
# Open interactive Remotion Studio preview
npx remotion studio

# Render final 1080p MP4
npx remotion render TraceCloakPromo out/tracecloak-promo.mp4

# Render a single preview frame (e.g., frame 210 in Reveal)
npx remotion still TraceCloakPromo out/preview.png --frame=210
```
