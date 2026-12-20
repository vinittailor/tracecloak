# TraceCloak brand

The icon is a funnel that takes in raw bits and lets out a masked value (`****`), with a shield in the middle. It is drawn flat in three colours.

| Colour | Hex | Use |
| :--- | :--- | :--- |
| Indigo | `#5161D6` | Rings (shadow `#2F3A9E`, light `#7584EE`) |
| Graphite | `#14161F` | Icon tile, text on light backgrounds |
| Amber | `#F5B83D` | The masked `****` field |
| Light indigo | `#8D98F5` | Bits, "Cloak" on dark backgrounds |
| Deep indigo | `#4351C8` | "Cloak" on light backgrounds |
| Off-white | `#EEF0FF` | Shield, "Trace" on dark backgrounds |

The name is set in Outfit (SIL Open Font License). Every letter in the SVGs is outlined, so no font is needed.

## Files

| File | Use |
| :--- | :--- |
| `TraceCloak_logo.png` | README banner (also copied to `packages/flutter-sdk/assets/`) |
| `TraceCloak_icon.png` | Icon, 512 px |
| `tracecloak-social-preview.png` | GitHub social preview, 1280×640 |
| `favicon.ico` | Websites (16, 32, 48 px) |
| `svg/tracecloak-icon.svg` | Icon master |
| `svg/tracecloak-icon-small.svg` | Icon for 40 px and below (no bits, no keyhole) |
| `svg/tracecloak-icon-bare.svg` | Icon without its tile, for dark backgrounds |
| `svg/tracecloak-horizontal-on-light.svg`, `-on-dark.svg` | Icon, name and tagline in a row |
| `svg/tracecloak-stacked-on-light.svg`, `-on-dark.svg` | Icon above the name |
| `svg/tracecloak-wordmark-on-light.svg`, `-on-dark.svg` | Name only |
| `svg/tracecloak-banner.svg` | Master for the banner and social preview |

The store icons are `packages/vscode-extension/media/icon.png` and the JetBrains `pluginIcon.svg` / `pluginIcon_dark.svg`.

## Rules

- Use the small icon below 48 px.
- Leave space around the icon of at least a quarter of its width.
- Don't recolour, stretch, or add a glow or gradient.
- Light-text versions go on dark backgrounds, dark-text versions on light ones.
