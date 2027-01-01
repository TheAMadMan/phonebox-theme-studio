import {
  AssetLibrary,
  BUNDLED_FONTS,
  PaletteColors,
  SOUND_SLOTS,
  ThemeRecipe,
  getBundledFont,
  hexToRgbTuple,
  hexToRgba,
  normalizeHex,
  rgbTupleToString,
} from './recipe';
import {
  generateBackdropSvg,
  generateCornerOrnamentSvg,
  generateDialMarkerSvg,
  generatePreviewSvg,
} from './svgArt';
import { synthesizeSlotWav } from './soundSynth';

export interface ThemeManifestFont {
  family: string;
  src: string;
  weight?: string;
  style?: 'normal' | 'italic' | 'oblique';
}

export interface ThemeManifestV1 {
  api: 1;
  id: string;
  name: string;
  description?: string;
  version: string;
  author: string;
  license: string;
  homepage?: string;
  minPhoneBox?: string;
  accent?: string;
  lightSide: boolean;
  lightBase: 'white' | 'none';
  pagerFadeMs?: number;
  preview?: string;
  css: string[];
  lightCss?: string[];
  fonts?: ThemeManifestFont[];
  sounds?: Record<string, string>;
  locales?: string[];
}

export interface CompiledPackage {
  manifest: ThemeManifestV1;
  files: Record<string, Uint8Array>;
  darkCss: string;
  lightCss: string | null;
  previewSvg: string;
  warnings: string[];
}

const enc = new TextEncoder();

export const STUDIO_RECIPE_TAG = '@pb-studio-recipe:v1';

function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function encodeRecipeHeader(recipe: ThemeRecipe): string {
  // Never include external base64 binaries; store pure JSON recipe cleanly.
  const b64 = bytesToBase64(enc.encode(JSON.stringify(recipe)));
  return `/* ${STUDIO_RECIPE_TAG} ${b64} */\n`;
}

function fontStackFor(
  choice: string,
  role: 'display' | 'mono' | 'ui',
  assets: AssetLibrary,
  customId?: string,
): string {
  if (choice === 'custom' && customId && assets[customId]?.fontFamily) {
    const fam = assets[customId].fontFamily!;
    const fb = role === 'mono' ? 'ui-monospace, monospace' : role === 'display' ? 'Georgia, serif' : 'system-ui, sans-serif';
    return `"${fam}", ${fb}`;
  }
  const bundled = getBundledFont(choice);
  if (bundled) {
    if (bundled.id === 'cinzel') return `"${bundled.family}", Georgia, "Palatino Linotype", serif`;
    if (bundled.id === 'doto') return `"${bundled.family}", ui-monospace, monospace`;
    return `"${bundled.family}", ui-monospace, monospace`;
  }
  if (choice === 'system-serif') return 'Georgia, "Palatino Linotype", "Book Antiqua", serif';
  if (choice === 'system-mono') return 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';
  return 'Inter, Roboto, "Segoe UI", system-ui, sans-serif';
}

function linearFillGradient(p: PaletteColors, trackStyle: ThemeRecipe['meters']['trackStyle']): string {
  const base = `linear-gradient(90deg, ${normalizeHex(p.ok)}, ${normalizeHex(p.accent)})`;
  if (trackStyle === 'segmented') {
    return `repeating-linear-gradient(90deg, transparent, transparent 13px, ${hexToRgba(p.well, 0.72)} 13px, ${hexToRgba(p.well, 0.72)} 15px), ${base}`;
  }
  if (trackStyle === 'ticked') {
    return `repeating-linear-gradient(90deg, transparent, transparent 9px, ${hexToRgba(p.bg, 0.52)} 9px, ${hexToRgba(p.bg, 0.52)} 10px), ${base}`;
  }
  return base;
}

function meterTrackRadius(trackStyle: ThemeRecipe['meters']['trackStyle'], h: number): string {
  if (trackStyle === 'pill') return `${Math.ceil(h / 2) + 2}px`;
  if (trackStyle === 'segmented') return '2px';
  if (trackStyle === 'ticked') return '3px';
  return '4px';
}

function shadowCss(depth: ThemeRecipe['cards']['shadowDepth'], isLight: boolean): string {
  if (depth === 'none') return 'none';
  if (depth === 'deep') {
    return isLight ? '0 8px 24px rgba(24, 28, 36, 0.22)' : '0 10px 28px rgba(0, 0, 0, 0.58)';
  }
  return isLight ? '0 4px 12px rgba(24, 28, 36, 0.14)' : '0 6px 18px rgba(0, 0, 0, 0.42)';
}

function cardBorderAndInset(
  p: PaletteColors,
  cards: ThemeRecipe['cards'],
  isLight: boolean,
): { border: string; boxShadow: string } {
  const elev = shadowCss(cards.shadowDepth, isLight);
  const parts: string[] = [];
  if (cards.borderStyle === 'flat') {
    return { border: '1px solid transparent', boxShadow: elev };
  }
  if (cards.borderStyle === 'double-rim') {
    parts.push(`inset 0 0 0 1px ${hexToRgba(isLight ? '#FFFFFF' : '#000000', isLight ? 0.65 : 0.62)}`);
    parts.push(`inset 0 0 0 2px ${hexToRgba(p.accent, isLight ? 0.22 : 0.24)}`);
    if (elev !== 'none') parts.push(elev);
    return { border: `1px solid ${hexToRgba(p.line, 0.95)}`, boxShadow: parts.join(', ') };
  }
  if (cards.borderStyle === 'beveled') {
    parts.push(`inset 0 1px 0 ${hexToRgba('#FFFFFF', isLight ? 0.78 : 0.16)}`);
    parts.push(`inset 0 -1px 0 ${hexToRgba('#000000', isLight ? 0.16 : 0.48)}`);
    if (elev !== 'none') parts.push(elev);
    return { border: `1px solid ${hexToRgba(p.line, 0.9)}`, boxShadow: parts.join(', ') };
  }
  // hairline
  parts.push(`inset 0 1px 0 ${hexToRgba('#FFFFFF', isLight ? 0.5 : 0.08)}`);
  if (elev !== 'none') parts.push(elev);
  return { border: `1px solid ${hexToRgba(p.line, 0.9)}`, boxShadow: parts.join(', ') };
}

function buttonBoxShadow(
  p: PaletteColors,
  controls: ThemeRecipe['controls'],
  isLight: boolean,
): string {
  if (controls.buttonStyle === 'flat') return 'none';
  if (controls.buttonStyle === 'keycap') {
    return `inset 0 2px 0 ${hexToRgba('#FFFFFF', isLight ? 0.65 : 0.16)}, inset 0 -3px 0 ${hexToRgba('#000000', isLight ? 0.18 : 0.55)}, 0 2px 4px ${hexToRgba('#000000', isLight ? 0.14 : 0.36)}`;
  }
  if (controls.buttonStyle === 'plaque') {
    return `inset 0 0 0 1px ${hexToRgba(p.accent, 0.3)}, inset 0 1px 0 ${hexToRgba('#FFFFFF', isLight ? 0.5 : 0.1)}`;
  }
  // raised
  return `inset 0 1px 0 ${hexToRgba('#FFFFFF', isLight ? 0.72 : 0.14)}, 0 2px 6px ${hexToRgba('#000000', isLight ? 0.14 : 0.35)}`;
}

function generateDarkCss(
  recipe: ThemeRecipe,
  assets: AssetLibrary,
  darkBackdropUrl: string | null,
  cornerUrl: string | null,
  dialMarkerUrl: string | null,
): string {
  const id = recipe.meta.id;
  const scope = `html[data-theme="custom:${id}"]`;
  const p = recipe.palette.dark;
  const c = recipe.cards;
  const m = recipe.meters;
  const ctrl = recipe.controls;
  const ty = recipe.typography;

  const displayStack = fontStackFor(ty.displayFont, 'display', assets, ty.customDisplayFontId);
  const monoStack = fontStackFor(ty.monoFont, 'mono', assets, ty.customMonoFontId);
  const uiStack = fontStackFor(ty.uiFont, 'ui', assets, ty.customUiFontId);

  const cardRgb = rgbTupleToString(p.card);
  const accentRgb = rgbTupleToString(p.accent);
  const okRgb = rgbTupleToString(p.ok);
  const errRgb = rgbTupleToString(p.err);
  const warnRgb = rgbTupleToString(p.warn);
  const [textR, textG, textB] = hexToRgbTuple(p.text);
  const cardLook = cardBorderAndInset(p, c, false);
  const trRadius = meterTrackRadius(m.trackStyle, m.trackHeight);
  const tickOverlay =
    m.trackStyle === 'segmented'
      ? `repeating-linear-gradient(90deg, transparent, transparent 13px, ${hexToRgba(p.well, 0.72)} 13px, ${hexToRgba(p.well, 0.72)} 15px)`
      : m.trackStyle === 'ticked'
        ? `repeating-linear-gradient(90deg, transparent, transparent 9px, ${hexToRgba(p.bg, 0.55)} 9px, ${hexToRgba(p.bg, 0.55)} 10px)`
        : 'none';

  const cardRadius = Math.max(0, Math.min(22, Math.round(c.radius)));
  const btnRadius = Math.max(0, Math.min(18, Math.round(cardRadius * 0.78)));
  const pressPx = Math.max(0, Math.min(3, ctrl.pressDepth));
  const glowShadow = ctrl.activeGlow ? `, 0 0 10px ${hexToRgba(p.accent, 0.36)}` : '';
  const ornamentOp = Math.max(0, Math.min(1, c.ornamentOpacity)).toFixed(2);
  const hdrTransform = ty.uppercaseHeaders ? 'uppercase' : 'none';
  const hdrTrack = `${Math.max(0, Math.min(0.2, ty.headerTracking)).toFixed(2)}em`;

  const lines: string[] = [
    `/* ${recipe.meta.name} — Generated by PhoneBox Theme Studio (api: 1, Chromium 80 compatible) */`,
    `${scope},`,
    `body[data-theme="custom:${id}"] {`,
    `  --pb-bg: ${normalizeHex(p.bg)};`,
    `  --pb-card: ${hexToRgba(p.card, p.cardAlpha)};`,
    `  --pb-card-hi: ${normalizeHex(p.cardHi)};`,
    `  --pb-well: ${normalizeHex(p.well)};`,
    `  --pb-line: ${normalizeHex(p.line)};`,
    `  --pb-accent: ${normalizeHex(p.accent)};`,
    `  --pb-accent-soft: ${hexToRgba(p.accent, 0.18)};`,
    `  --pb-text: ${normalizeHex(p.text)};`,
    `  --pb-muted: ${normalizeHex(p.muted)};`,
    `  --pb-dim: ${normalizeHex(p.dim)};`,
    `  --bg: ${normalizeHex(p.bg)};`,
    `  --card-rgb: ${cardRgb};`,
    `  --card-alpha: ${p.cardAlpha.toFixed(2)};`,
    `  --card-hi: ${normalizeHex(p.cardHi)};`,
    `  --line: ${hexToRgba(p.line, 0.85)};`,
    `  --text: ${normalizeHex(p.text)};`,
    `  --muted: ${normalizeHex(p.muted)};`,
    `  --dim: ${normalizeHex(p.dim)};`,
    `  --ambient: ${accentRgb};`,
    `  --cpu: ${normalizeHex(p.cpu)};`,
    `  --gpu: ${normalizeHex(p.gpu)};`,
    `  --ram: ${normalizeHex(p.ram)};`,
    `  --swap: ${normalizeHex(p.warn)};`,
    `  --disk: ${normalizeHex(p.muted)};`,
    `  --net: ${normalizeHex(p.net)};`,
    `  --up: ${normalizeHex(p.ok)};`,
    `  --ping: ${normalizeHex(p.info)};`,
    `  --ok: ${normalizeHex(p.ok)};`,
    `  --warn: ${normalizeHex(p.warn)};`,
    `  --err: ${normalizeHex(p.err)};`,
    `  --info: ${normalizeHex(p.info)};`,
    `  --signal: ${normalizeHex(p.accent)};`,
    `  --pb-font-display: ${displayStack};`,
    `  --pb-font-mono: ${monoStack};`,
    `  --pb-font-ui: ${uiStack};`,
    `  --theme-font: var(--pb-font-ui);`,
    `}`,
    '',
  ];

  // Backdrop
  if (darkBackdropUrl) {
    lines.push(
      `${scope} body:not(.e-ink)::before {`,
      `  display: block;`,
      `  opacity: 1;`,
      `  background-color: ${normalizeHex(p.bg)};`,
      `  background-image: url("${darkBackdropUrl}");`,
      `  background-size: cover;`,
      `  background-position: center center;`,
      `  background-repeat: no-repeat;`,
      `}`,
      '',
    );
  } else {
    lines.push(`${scope} body::before { display: none; }`, '');
  }

  // Typography
  lines.push(
    `${scope} body,`,
    `${scope} .w,`,
    `${scope} button,`,
    `${scope} input,`,
    `${scope} textarea,`,
    `${scope} select {`,
    `  font-family: var(--w-font, var(--panel-font, var(--pb-font-ui)));`,
    `}`,
    '',
    `${scope} .clock,`,
    `${scope} #nClock,`,
    `${scope} .ap-tool,`,
    `${scope} .ov-head {`,
    `  font-family: var(--w-font, var(--panel-font, var(--pb-font-display)));`,
    `}`,
    '',
    `${scope} .clock {`,
    `  font-weight: ${ty.clockWeight};`,
    `  color: var(--text);`,
    `}`,
    '',
    `${scope} .clock .colon { color: var(--pb-accent); }`,
    `${scope} .date { color: var(--muted); }`,
    '',
    `${scope} .w-title,`,
    `${scope} .t-label,`,
    `${scope} .s-label,`,
    `${scope} .g-label,`,
    `${scope} .q-name,`,
    `${scope} .m-app {`,
    `  font-family: var(--w-font, var(--panel-font, var(--pb-font-mono)));`,
    `  text-transform: ${hdrTransform};`,
    `  letter-spacing: ${hdrTrack};`,
    `  color: var(--pb-accent);`,
    `}`,
    '',
    `${scope} .w-stat .t-label,`,
    `${scope} .w-chart .s-label { color: var(--c, var(--pb-accent)); }`,
    '',
    `${scope} .t-val b,`,
    `${scope} .s-main b,`,
    `${scope} .g-val,`,
    `${scope} .q-pct,`,
    `${scope} .qr-v1,`,
    `${scope} .qr-v2,`,
    `${scope} .qr-bar-pct,`,
    `${scope} .deck-value,`,
    `${scope} .vb-v,`,
    `${scope} .m-row span:last-child,`,
    `${scope} .s-count b,`,
    `${scope} .ap-time,`,
    `${scope} .times {`,
    `  font-family: var(--w-font, var(--panel-font, var(--pb-font-mono)));`,
    `  font-variant-numeric: tabular-nums;`,
    `}`,
    '',
  );

  // Cards & Ornaments
  lines.push(
    `${scope} .w.card:not([data-widget-surface="flat"]):not([data-widget-surface="borderless"]):not([data-widget-surface="glass"]):not(.w-shortcuts):not(.w-processes):not(.w-quotas):not(.w-note):not(.w-image):not(.w-discord-bar):not(.bare-html) {`,
    `  background: var(--tile-card, var(--card));`,
    `  border: ${cardLook.border};`,
    `  border-radius: ${cardRadius}px;`,
    `  box-shadow: ${cardLook.boxShadow};`,
    `}`,
    '',
    `${scope} .w:not([data-widget-surface="glass"]) .q-card,`,
    `${scope} .w:not([data-widget-surface="glass"]) .proc {`,
    `  background: var(--tile-card, var(--card));`,
    `  border: ${cardLook.border};`,
    `  border-radius: var(--widget-inner-radius, ${cardRadius}px);`,
    `  box-shadow: ${cardLook.boxShadow};`,
    `}`,
    '',
  );

  if (c.ornament === 'precision-ticks') {
    lines.push(
      `${scope} .w.card:not([data-widget-border="false"]):not([data-widget-surface="borderless"]):not(.w-shortcuts):not(.w-processes):not(.w-quotas):not(.w-note):not(.w-image):not(.w-discord-bar):not(.bare-html)::after,`,
      `${scope} .w:not([data-widget-surface="glass"]) .q-card::after {`,
      `  content: "";`,
      `  position: absolute;`,
      `  top: -1px; right: -1px; bottom: -1px; left: -1px;`,
      `  pointer-events: none;`,
      `  z-index: 3;`,
      `  border-radius: inherit;`,
      `  opacity: ${ornamentOp};`,
      `  background:`,
      `    linear-gradient(var(--pb-accent), var(--pb-accent)) top left / 10px 1.5px no-repeat,`,
      `    linear-gradient(var(--pb-accent), var(--pb-accent)) top left / 1.5px 10px no-repeat,`,
      `    linear-gradient(var(--pb-accent), var(--pb-accent)) top right / 10px 1.5px no-repeat,`,
      `    linear-gradient(var(--pb-accent), var(--pb-accent)) top right / 1.5px 10px no-repeat,`,
      `    linear-gradient(var(--pb-accent), var(--pb-accent)) bottom left / 10px 1.5px no-repeat,`,
      `    linear-gradient(var(--pb-accent), var(--pb-accent)) bottom left / 1.5px 10px no-repeat,`,
      `    linear-gradient(var(--pb-accent), var(--pb-accent)) bottom right / 10px 1.5px no-repeat,`,
      `    linear-gradient(var(--pb-accent), var(--pb-accent)) bottom right / 1.5px 10px no-repeat;`,
      `}`,
      '',
    );
  } else if (cornerUrl) {
    lines.push(
      `${scope} .w.card:not([data-widget-border="false"]):not([data-widget-surface="borderless"]):not(.w-shortcuts):not(.w-processes):not(.w-quotas):not(.w-note):not(.w-image):not(.w-discord-bar):not(.bare-html)::before {`,
      `  content: "";`,
      `  position: absolute;`,
      `  top: -1px; left: -1px;`,
      `  width: 20px; height: 20px;`,
      `  opacity: ${ornamentOp};`,
      `  background: url("${cornerUrl}") top left / contain no-repeat;`,
      `  pointer-events: none;`,
      `  z-index: 4;`,
      `}`,
      '',
    );
  }

  // Appearance Override Defaults
  lines.push(
    `${scope} .w:not([data-widget-controls]) {`,
    `  --widget-control-default-rgb: ${textR}, ${textG}, ${textB};`,
    `  --widget-control-bg: ${hexToRgba(p.cardHi, 0.94)};`,
    `}`,
    '',
    `${scope} .w:not([data-widget-sliders]) {`,
    `  --widget-slider-track: ${normalizeHex(p.well)};`,
    `  --widget-slider-fill: ${normalizeHex(p.accent)};`,
    `  --widget-slider-thumb: ${normalizeHex(p.text)};`,
    `  --widget-slider-solid: ${normalizeHex(p.accent)};`,
    `}`,
    '',
  );

  // Controls & Keys
  const btnShadow = buttonBoxShadow(p, ctrl, false);
  lines.push(
    `${scope} .w:not([data-widget-surface="glass"]) .key:not(.k-cover) {`,
    `  background: ${hexToRgba(p.cardHi, 0.94)};`,
    `  border: 1px solid ${hexToRgba(p.line, 0.85)};`,
    `  border-radius: ${btnRadius}px;`,
    `  box-shadow: ${btnShadow};`,
    `  transition: transform 90ms ease, border-color 90ms ease, box-shadow 90ms ease;`,
    `}`,
    '',
    `${scope} .w:not([data-widget-surface="glass"]) .key:not(.k-cover):active {`,
    `  transform: translateY(${pressPx}px);`,
    `  border-color: var(--pb-accent);`,
    `  box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.55)${glowShadow};`,
    `}`,
    '',
    `${scope} .w:not([data-widget-surface="glass"]) .key.toggle.on {`,
    `  border-color: var(--pb-accent);`,
    `  box-shadow: inset 0 0 0 1px ${hexToRgba(p.accent, 0.4)}${glowShadow};`,
    `}`,
    '',
    `${scope} .w:not([data-widget-surface="glass"]) .key:not(.k-cover) .k-label { color: var(--text); }`,
    '',
    `${scope} .w:not(.remote-strip-mode):not([data-widget-controls]) .deck-button,`,
    `${scope} .w:not(.remote-strip-mode):not([data-widget-controls]) .deck-hold,`,
    `${scope} .pb,`,
    `${scope} .mini-btn {`,
    `  background: var(--widget-control-bg);`,
    `  border: 1px solid ${hexToRgba(p.line, 0.85)};`,
    `  border-radius: ${btnRadius}px;`,
    `  color: var(--text);`,
    `  box-shadow: ${btnShadow};`,
    `  transition: transform 90ms ease, border-color 90ms ease, background 90ms ease;`,
    `}`,
    '',
    `${scope} .w:not(.remote-strip-mode):not([data-widget-controls]) .deck-button:active,`,
    `${scope} .w:not(.remote-strip-mode):not([data-widget-controls]) .deck-button.selected,`,
    `${scope} .w:not(.remote-strip-mode):not([data-widget-controls]) .deck-hold.held,`,
    `${scope} .pb:active,`,
    `${scope} .mini-btn:active {`,
    `  transform: translateY(${pressPx}px);`,
    `  border-color: var(--pb-accent);`,
    `  background: var(--pb-accent-soft);`,
    `  color: var(--text);`,
    `}`,
    '',
    `${scope} .pb.main,`,
    `${scope} .w-media .ic.play {`,
    `  background: var(--pb-accent);`,
    `  border-color: var(--pb-accent);`,
    `  color: ${normalizeHex(p.bg)};`,
    `}`,
    '',
  );

  // Meters & Sliders
  if (m.dangerPulse) {
    lines.push(
      `@keyframes pb-studio-pulse {`,
      `  0%, 100% { border-color: ${normalizeHex(p.err)}; box-shadow: 0 0 0 2px ${hexToRgba(p.err, 0.24)}; }`,
      `  50% { border-color: ${normalizeHex(p.warn)}; box-shadow: 0 0 0 3px ${hexToRgba(p.warn, 0.36)}; }`,
      `}`,
      '',
    );
  }

  lines.push(
    `${scope} .track,`,
    `${scope} .qr-bar-track {`,
    `  position: relative;`,
    `  height: ${m.trackHeight}px;`,
    `  background: ${normalizeHex(p.well)};`,
    `  border: 1px solid ${hexToRgba(p.line, 0.75)};`,
    `  border-radius: ${trRadius};`,
    `  overflow: hidden;`,
    `}`,
    '',
    `${scope} .track i {`,
    `  height: 100%;`,
    `  border-radius: 0;`,
    `  background: ${linearFillGradient(p, m.trackStyle)};`,
    `}`,
    '',
  );

  if (tickOverlay !== 'none') {
    lines.push(
      `${scope} .qr-bar-track::after {`,
      `  content: "";`,
      `  position: absolute;`,
      `  top: 0; right: 0; bottom: 0; left: 0;`,
      `  pointer-events: none;`,
      `  background: ${tickOverlay};`,
      `}`,
      '',
    );
  }

  lines.push(
    `${scope} .qr-bar-fill {`,
    `  border-radius: 0;`,
    `  background: linear-gradient(90deg, ${hexToRgba(p.ok, 0.78)}, ${normalizeHex(p.ok)});`,
    `}`,
    `${scope} .qr-bar-fill[style*="var(--warn)"] {`,
    `  background: linear-gradient(90deg, ${hexToRgba(p.warn, 0.78)}, ${normalizeHex(p.warn)});`,
    `}`,
    `${scope} .qr-bar-fill[style*="var(--err)"] {`,
    `  background: linear-gradient(90deg, ${hexToRgba(p.err, 0.78)}, ${normalizeHex(p.err)});`,
    m.dangerPulse ? `  animation: pb-studio-pulse 1.9s ease-in-out infinite;` : '',
    `}`,
    '',
    `${scope} body:not(.thick-sliders) .w:not([data-widget-sliders]):not(.remote-strip-mode) input[type="range"]::-webkit-slider-runnable-track {`,
    `  height: ${Math.max(8, m.trackHeight - 1)}px;`,
    `  border: 1px solid ${hexToRgba(p.line, 0.75)};`,
    `  border-radius: ${trRadius};`,
    `  background: linear-gradient(to right, transparent var(--p, 50%), var(--widget-slider-track, ${normalizeHex(p.well)}) var(--p, 50%)), ${linearFillGradient(p, m.trackStyle)};`,
    `}`,
    '',
    `${scope} body:not(.thick-sliders) .w:not([data-widget-sliders]):not(.remote-strip-mode) input[type="range"]::-webkit-slider-thumb {`,
    `  width: 12px;`,
    `  height: 12px;`,
    `  margin-top: -2px;`,
    `  border-radius: ${m.trackStyle === 'pill' ? '50%' : '2px'};`,
    `  background: var(--widget-slider-thumb, ${normalizeHex(p.text)});`,
    `  border: 1.5px solid var(--widget-slider-solid, ${normalizeHex(p.accent)});`,
    `}`,
    '',
    // Focus-visible twin pairs (Chromium 80 compliant)
    `${scope} .w-media .bar:focus-visible .fill::after { transform: scale(1.25); }`,
    `${scope} .w-media .bar.pb-focus-visible .fill::after { transform: scale(1.25); }`,
    `${scope} button:focus-visible { outline: 2px solid var(--pb-accent); outline-offset: 2px; }`,
    `${scope} button.pb-focus-visible { outline: 2px solid var(--pb-accent); outline-offset: 2px; }`,
    '',
  );

  // Dials
  lines.push(
    `${scope} .g-dial .bg,`,
    `${scope} .q-dial .bg {`,
    `  stroke: ${hexToRgba(p.muted, 0.28)};`,
    m.dialTrack === 'notched' ? `  stroke-dasharray: 3 2;` : `  stroke-dasharray: none;`,
    `}`,
    `${scope} .g-dial .pace,`,
    `${scope} .q-dial .pace { stroke: var(--pb-accent); stroke-width: 2.5; }`,
    '',
  );
  if (dialMarkerUrl) {
    lines.push(
      `${scope} .g-dial::after,`,
      `${scope} .q-dial::after {`,
      `  content: "";`,
      `  position: absolute;`,
      `  top: -2px; left: 50%;`,
      `  width: 9px; height: 9px;`,
      `  margin-left: -4.5px;`,
      `  background: url("${dialMarkerUrl}") center / contain no-repeat;`,
      `  pointer-events: none;`,
      `}`,
      '',
    );
  }

  // Sessions & Approval Modal
  lines.push(
    `${scope} .sess {`,
    `  background: ${hexToRgba(p.cardHi, 0.9)};`,
    `  border: 1px solid ${hexToRgba(p.muted, 0.24)};`,
    `  border-inline-start: 3px solid ${hexToRgba(p.accent, 0.5)};`,
    `  border-radius: ${Math.max(2, btnRadius)}px;`,
    `}`,
    `${scope} .sess.busy { border-inline-start-color: var(--ok); }`,
    `${scope} .sess.busy .st { background: var(--ok); box-shadow: 0 0 6px rgba(${okRgb}, 0.72); }`,
    `${scope} .sess.waiting {`,
    `  border-color: var(--err);`,
    `  border-inline-start: 3px solid var(--pb-accent);`,
    `  background: rgba(${errRgb}, 0.14);`,
    m.dangerPulse ? `  animation: pb-studio-pulse 1.9s ease-in-out infinite;` : '',
    `}`,
    `${scope} .sess.waiting .st { background: var(--err); box-shadow: 0 0 8px rgba(${errRgb}, 0.8); }`,
    `${scope} #approval { background: rgba(7, 9, 13, 0.88); }`,
    `${scope} .ap-card {`,
    `  border-radius: ${Math.max(4, cardRadius)}px;`,
    `  background: ${normalizeHex(p.card)};`,
    `  border: 1.5px solid var(--err);`,
    `  box-shadow: 0 0 0 3px rgba(${warnRgb}, 0.18), 0 20px 52px rgba(0, 0, 0, 0.65);`,
    m.dangerPulse ? `  animation: pb-studio-pulse 2s ease-in-out infinite;` : '',
    `}`,
    `${scope} .ap-btn.allow { background: #15803D; color: #FFFFFF; border: 1px solid #34D399; }`,
    `${scope} .ap-btn.deny { background: #DC2626; color: #FFFFFF; border: 1px solid #FCA5A5; }`,
    '',
    // Navigation & dot clearance
    `${scope} #dots { background: ${hexToRgba(p.card, 0.92)}; border: 1px solid ${hexToRgba(p.line, 0.8)}; border-radius: ${Math.max(4, btnRadius)}px; }`,
    `${scope} #dots:not(.pagebar) { bottom: 4px; bottom: max(4px, env(safe-area-inset-bottom, 0px)); padding: 0 6px; }`,
    `${scope} body:not(.dots-hidden):not(.pagebar-docked) .page { padding-bottom: 32px; }`,
    `${scope} #dots i.on { background: var(--pb-accent); }`,
    '',
    // Reduced motion, no-shadows, e-ink
    `@media (prefers-reduced-motion: reduce) {`,
    `  ${scope} .sess.waiting,`,
    `  ${scope} .ap-card,`,
    `  ${scope} .qr-bar-fill[style*="var(--err)"] { animation: none; }`,
    `  ${scope} .w:not([data-widget-surface="glass"]) .key:not(.k-cover),`,
    `  ${scope} .w:not(.remote-strip-mode):not([data-widget-controls]) .deck-button,`,
    `  ${scope} .w:not(.remote-strip-mode):not([data-widget-controls]) .deck-hold,`,
    `  ${scope} .pb,`,
    `  ${scope} .mini-btn { transition: none; }`,
    `}`,
    '',
    `${scope} body.no-shadows .w.card:not([data-widget-surface="flat"]):not([data-widget-surface="borderless"]):not([data-widget-surface="glass"]):not(.w-shortcuts):not(.w-processes):not(.w-quotas):not(.w-note):not(.w-image):not(.w-discord-bar):not(.bare-html),`,
    `${scope} body.no-shadows .q-card,`,
    `${scope} body.no-shadows .proc,`,
    `${scope} body.no-shadows .key:not(.k-cover),`,
    `${scope} body.no-shadows .ap-card { box-shadow: none; }`,
    '',
    `${scope} body.e-ink,`,
    `${scope}.e-ink { --card-alpha: 1; }`,
    `${scope} body.e-ink::before { display: none; }`,
    `${scope} body.e-ink .w.card,`,
    `${scope} body.e-ink .q-card,`,
    `${scope} body.e-ink .proc,`,
    `${scope} body.e-ink .key,`,
    `${scope} body.e-ink .deck-button,`,
    `${scope} body.e-ink .deck-hold,`,
    `${scope} body.e-ink .track,`,
    `${scope} body.e-ink .qr-bar-track,`,
    `${scope} body.e-ink .sess,`,
    `${scope} body.e-ink .ap-card { box-shadow: none !important; filter: none !important; animation: none !important; }`,
  );

  if (recipe.advancedCss.dark.trim()) {
    lines.push('', '/* Custom CSS (Dark) */', recipe.advancedCss.dark.trim());
  }

  return lines.filter((l) => l !== '').join('\n') + '\n';
}

function generateLightCss(
  recipe: ThemeRecipe,
  lightBackdropUrl: string | null,
): string {
  const id = recipe.meta.id;
  const scope = `html[data-theme="custom:${id}"][data-theme-side="light"]`;
  const p = recipe.palette.light;
  const c = recipe.cards;
  const ctrl = recipe.controls;
  const cardLook = cardBorderAndInset(p, c, true);
  const btnShadow = buttonBoxShadow(p, ctrl, true);
  const [textR, textG, textB] = hexToRgbTuple(p.text);
  const cardRgb = rgbTupleToString(p.card);
  const accentRgb = rgbTupleToString(p.accent);

  const lines: string[] = [
    `/* ${recipe.meta.name} — Light Mode Override (data-theme-side="light") */`,
    `${scope},`,
    `body[data-theme-side="light"][data-theme="${recipe.lightBase === 'white' ? 'white' : `custom:${id}`}"] {`,
    `  --pb-bg: ${normalizeHex(p.bg)};`,
    `  --pb-card: ${hexToRgba(p.card, p.cardAlpha)};`,
    `  --pb-card-hi: ${normalizeHex(p.cardHi)};`,
    `  --pb-well: ${normalizeHex(p.well)};`,
    `  --pb-line: ${normalizeHex(p.line)};`,
    `  --pb-accent: ${normalizeHex(p.accent)};`,
    `  --pb-accent-soft: ${hexToRgba(p.accent, 0.16)};`,
    `  --pb-text: ${normalizeHex(p.text)};`,
    `  --pb-muted: ${normalizeHex(p.muted)};`,
    `  --pb-dim: ${normalizeHex(p.dim)};`,
    `  --bg: ${normalizeHex(p.bg)};`,
    `  --card-rgb: ${cardRgb};`,
    `  --card-alpha: ${p.cardAlpha.toFixed(2)};`,
    `  --card-hi: ${normalizeHex(p.cardHi)};`,
    `  --line: ${hexToRgba(p.line, 0.85)};`,
    `  --text: ${normalizeHex(p.text)};`,
    `  --muted: ${normalizeHex(p.muted)};`,
    `  --dim: ${normalizeHex(p.dim)};`,
    `  --ambient: ${accentRgb};`,
    `  --cpu: ${normalizeHex(p.cpu)};`,
    `  --gpu: ${normalizeHex(p.gpu)};`,
    `  --ram: ${normalizeHex(p.ram)};`,
    `  --net: ${normalizeHex(p.net)};`,
    `  --ok: ${normalizeHex(p.ok)};`,
    `  --warn: ${normalizeHex(p.warn)};`,
    `  --err: ${normalizeHex(p.err)};`,
    `  --info: ${normalizeHex(p.info)};`,
    `  --signal: ${normalizeHex(p.accent)};`,
    `  color-scheme: light;`,
    `}`,
  ];

  if (lightBackdropUrl) {
    lines.push(
      `${scope} body:not(.e-ink)::before {`,
      `  display: block;`,
      `  opacity: 1;`,
      `  background-color: ${normalizeHex(p.bg)};`,
      `  background-image: url("${lightBackdropUrl}");`,
      `  background-size: cover;`,
      `  background-position: center center;`,
      `  background-repeat: no-repeat;`,
      `}`,
    );
  } else {
    lines.push(`${scope} body::before { display: none; }`);
  }

  lines.push(
    `${scope} .w.card:not([data-widget-surface="flat"]):not([data-widget-surface="borderless"]):not([data-widget-surface="glass"]):not(.w-shortcuts):not(.w-processes):not(.w-quotas):not(.w-note):not(.w-image):not(.w-discord-bar):not(.bare-html),`,
    `${scope} .w:not([data-widget-surface="glass"]) .q-card,`,
    `${scope} .w:not([data-widget-surface="glass"]) .proc {`,
    `  background: var(--tile-card, var(--card));`,
    `  border: ${cardLook.border};`,
    `  box-shadow: ${cardLook.boxShadow};`,
    `}`,
    `${scope} .w:not([data-widget-controls]) {`,
    `  --widget-control-default-rgb: ${textR}, ${textG}, ${textB};`,
    `  --widget-control-bg: ${hexToRgba(p.cardHi, 0.96)};`,
    `}`,
    `${scope} .w:not([data-widget-sliders]) {`,
    `  --widget-slider-track: ${normalizeHex(p.well)};`,
    `  --widget-slider-fill: ${normalizeHex(p.accent)};`,
    `  --widget-slider-thumb: ${normalizeHex(p.card)};`,
    `  --widget-slider-solid: ${normalizeHex(p.accent)};`,
    `}`,
    `${scope} .w:not([data-widget-surface="glass"]) .key:not(.k-cover) {`,
    `  background: ${hexToRgba(p.card, 0.96)};`,
    `  border: 1px solid ${hexToRgba(p.line, 0.85)};`,
    `  box-shadow: ${btnShadow};`,
    `}`,
    `${scope} .w:not(.remote-strip-mode):not([data-widget-controls]) .deck-button,`,
    `${scope} .w:not(.remote-strip-mode):not([data-widget-controls]) .deck-hold,`,
    `${scope} .pb,`,
    `${scope} .mini-btn {`,
    `  background: var(--widget-control-bg);`,
    `  border-color: ${hexToRgba(p.line, 0.85)};`,
    `  color: var(--text);`,
    `  box-shadow: ${btnShadow};`,
    `}`,
    `${scope} .pb.main,`,
    `${scope} .w-media .ic.play {`,
    `  background: var(--pb-accent);`,
    `  border-color: var(--pb-accent);`,
    `  color: #FFFFFF;`,
    `}`,
    `${scope} .ap-card { background: ${normalizeHex(p.card)}; color: var(--text); }`,
    `${scope} #dots { background: ${hexToRgba(p.card, 0.94)}; border-color: ${hexToRgba(p.line, 0.8)}; }`,
  );

  if (recipe.advancedCss.light.trim()) {
    lines.push('/* Custom CSS (Light) */', recipe.advancedCss.light.trim());
  }

  return lines.join('\n') + '\n';
}

export function compileThemePackageFiles(
  recipe: ThemeRecipe,
  assets: AssetLibrary,
  bundledFontFiles: Record<string, Uint8Array>,
  embedRecipeComment = true,
): CompiledPackage {
  const files: Record<string, Uint8Array> = {};
  const warnings: string[] = [];

  // Fonts
  const fonts: ThemeManifestFont[] = [];
  const usedBundled = new Set<string>();
  const maybeAddFont = (choice: string, customId?: string) => {
    if (choice === 'custom' && customId && assets[customId]) {
      const a = assets[customId];
      if (!files[a.path]) {
        files[a.path] = a.bytes;
        fonts.push({ family: a.fontFamily || 'Custom Font', src: a.path, weight: '400 700', style: 'normal' });
      }
      return;
    }
    const b = getBundledFont(choice);
    if (!b || usedBundled.has(b.id)) return;
    const bytes = bundledFontFiles[b.fileName];
    if (!bytes) {
      warnings.push(`Bundled font "${b.fileName}" is not loaded yet — export will omit it until ready.`);
      return;
    }
    usedBundled.add(b.id);
    files[b.path] = bytes;
    fonts.push({ family: b.family, src: b.path, weight: b.weight, style: 'normal' });
  };
  maybeAddFont(recipe.typography.displayFont, recipe.typography.customDisplayFontId);
  maybeAddFont(recipe.typography.monoFont, recipe.typography.customMonoFontId);
  maybeAddFont(recipe.typography.uiFont, recipe.typography.customUiFontId);

  if (usedBundled.size > 0 && bundledFontFiles['OFL-1.1.txt']) {
    files['fonts/OFL-1.1.txt'] = bundledFontFiles['OFL-1.1.txt'];
  }

  // Backdrops
  let darkBackdropUrl: string | null = null;
  if (recipe.backdrop.dark.kind === 'procedural') {
    const svg = generateBackdropSvg(recipe.backdrop.dark, recipe.palette.dark, false);
    files['images/backdrop-dark.svg'] = enc.encode(svg);
    darkBackdropUrl = 'images/backdrop-dark.svg';
  } else if (recipe.backdrop.dark.kind === 'custom' && recipe.backdrop.dark.customAssetId) {
    const a = assets[recipe.backdrop.dark.customAssetId];
    if (a) {
      files[a.path] = a.bytes;
      darkBackdropUrl = a.path;
    }
  }

  let lightBackdropUrl: string | null = null;
  if (recipe.lightSide) {
    if (recipe.backdrop.light.kind === 'procedural') {
      const svg = generateBackdropSvg(recipe.backdrop.light, recipe.palette.light, true);
      files['images/backdrop-light.svg'] = enc.encode(svg);
      lightBackdropUrl = 'images/backdrop-light.svg';
    } else if (recipe.backdrop.light.kind === 'custom' && recipe.backdrop.light.customAssetId) {
      const a = assets[recipe.backdrop.light.customAssetId];
      if (a) {
        files[a.path] = a.bytes;
        lightBackdropUrl = a.path;
      }
    }
  }

  // Ornaments & Dial marker
  let cornerUrl: string | null = null;
  if (recipe.cards.ornament === 'filigree-brackets' || recipe.cards.ornament === 'rivets' || recipe.cards.ornament === 'cut-corners') {
    files['images/corner.svg'] = enc.encode(generateCornerOrnamentSvg(recipe.cards.ornament, recipe.palette.dark.accent));
    cornerUrl = 'images/corner.svg';
  } else if (recipe.cards.ornament === 'custom' && recipe.cards.customOrnamentAssetId) {
    const a = assets[recipe.cards.customOrnamentAssetId];
    if (a) {
      files[a.path] = a.bytes;
      cornerUrl = a.path;
    }
  }

  let dialMarkerUrl: string | null = null;
  if (recipe.meters.dialMarker === 'diamond' || recipe.meters.dialMarker === 'dot') {
    files['images/dial-marker.svg'] = enc.encode(generateDialMarkerSvg(recipe.meters.dialMarker, recipe.palette.dark.accent));
    dialMarkerUrl = 'images/dial-marker.svg';
  } else if (recipe.meters.dialMarker === 'custom' && recipe.meters.customDialMarkerAssetId) {
    const a = assets[recipe.meters.customDialMarkerAssetId];
    if (a) {
      files[a.path] = a.bytes;
      dialMarkerUrl = a.path;
    }
  }

  // Carry over preserved assets from imported external theme packs (images, fonts, licenses, docs).
  let preservedPreviewPath: string | null = null;
  for (const asset of Object.values(assets)) {
    if (!asset.preserveInExport) continue;
    if (!files[asset.path]) {
      files[asset.path] = asset.bytes;
    }
    if (asset.kind === 'font' && !fonts.some((f) => f.src === asset.path)) {
      fonts.push({
        family: asset.fontFamily || 'Custom Font',
        src: asset.path,
        ...(asset.fontWeight ? { weight: asset.fontWeight } : {}),
        ...(asset.fontStyle ? { style: asset.fontStyle } : {}),
      });
    }
    if (asset.id === 'ext-preview' && asset.kind === 'image') {
      preservedPreviewPath = asset.path;
    }
  }

  // Ensure SEE LICENSE packages always ship a LICENSE file.
  if (recipe.meta.license.trim() === 'SEE LICENSE' && !files['LICENSE']) {
    files['LICENSE'] = enc.encode(
      `License information for ${recipe.meta.name}\n\nAuthor: ${recipe.meta.author}\n`,
    );
  }

  // Preview image (keep imported external pack preview if preserved).
  const previewSvg = generatePreviewSvg(recipe);
  if (!preservedPreviewPath) {
    files['images/preview.svg'] = enc.encode(previewSvg);
  }

  // Sounds
  const sounds: Record<string, string> = {};
  for (const slot of SOUND_SLOTS) {
    const spec = recipe.sounds[slot];
    if (spec.mode === 'synth') {
      const wav = synthesizeSlotWav(slot, spec);
      const path = `sounds/${slot}.wav`;
      files[path] = wav;
      sounds[slot] = path;
    } else if (spec.mode === 'custom' && spec.customAssetId && assets[spec.customAssetId]) {
      const a = assets[spec.customAssetId];
      files[a.path] = a.bytes;
      sounds[slot] = a.path;
    }
  }

  // Stylesheets
  const recipeHeader = embedRecipeComment ? encodeRecipeHeader(recipe) : '';
  const darkCssBody = generateDarkCss(recipe, assets, darkBackdropUrl, cornerUrl, dialMarkerUrl);
  const darkCss = recipeHeader + darkCssBody;
  files['theme.css'] = enc.encode(darkCss);

  let lightCss: string | null = null;
  if (recipe.lightSide) {
    lightCss = generateLightCss(recipe, lightBackdropUrl);
    files['theme-light.css'] = enc.encode(lightCss);
  }

  // Locales
  const localeCodes = Object.keys(recipe.meta.locales).filter((code) => {
    const entry = recipe.meta.locales[code];
    return entry && entry.name.trim().length > 0;
  });
  for (const code of localeCodes) {
    const entry = recipe.meta.locales[code];
    const obj: Record<string, string> = { name: entry.name.trim().slice(0, 40) };
    if (entry.description?.trim()) obj.description = entry.description.trim().slice(0, 200);
    files[`locales/${code}.json`] = enc.encode(JSON.stringify(obj, null, 2) + '\n');
  }

  // Manifest (strict ThemeManifest.cs keys only!)
  const manifest: ThemeManifestV1 = {
    api: 1,
    id: recipe.meta.id,
    name: recipe.meta.name.trim().slice(0, 40),
    ...(recipe.meta.description.trim() ? { description: recipe.meta.description.trim().slice(0, 200) } : {}),
    version: recipe.meta.version.trim(),
    author: recipe.meta.author.trim().slice(0, 80),
    license: recipe.meta.license.trim().slice(0, 80),
    ...(recipe.meta.homepage.trim().startsWith('https://') ? { homepage: recipe.meta.homepage.trim().slice(0, 300) } : {}),
    ...(recipe.meta.minPhoneBox.trim() ? { minPhoneBox: recipe.meta.minPhoneBox.trim() } : {}),
    accent: rgbTupleToString(recipe.palette.dark.accent),
    lightSide: recipe.lightSide,
    lightBase: recipe.lightSide ? recipe.lightBase : 'none',
    pagerFadeMs: Math.max(0, Math.min(1000, Math.round(recipe.meta.pagerFadeMs))),
    preview: preservedPreviewPath || 'images/preview.svg',
    css: ['theme.css'],
    ...(recipe.lightSide ? { lightCss: ['theme-light.css'] } : {}),
    ...(fonts.length ? { fonts } : {}),
    ...(Object.keys(sounds).length ? { sounds } : {}),
    ...(localeCodes.length ? { locales: localeCodes } : {}),
  };

  files['theme.json'] = enc.encode(JSON.stringify(manifest, null, 2) + '\n');

  const bundledNames = BUNDLED_FONTS.filter((b) => usedBundled.has(b.id)).map((b) => b.family);
  const readmeLines = [
    `# ${manifest.name}`,
    '',
    manifest.description || 'Custom theme package for PhoneBox (api: 1).',
    '',
    `- **Author:** ${manifest.author}`,
    `- **Version:** ${manifest.version}`,
    `- **License:** ${manifest.license}`,
    `- **Modes:** ${manifest.lightSide ? 'Dark + Light' : 'Dark'}`,
    ...(bundledNames.length ? [`- **Bundled Fonts (SIL OFL 1.1):** ${bundledNames.join(', ')}`] : []),
    '',
    '## Install in PhoneBox',
    '',
    '1. Open **Settings › General › Custom themes**.',
    '2. Click **Install .zip** and select this package.',
    '3. Choose it under **Display › Theme**.',
    '',
    '_Created with PhoneBox Theme Studio._',
    '',
  ];
  files['README.md'] = enc.encode(readmeLines.join('\n'));

  return { manifest, files, darkCss, lightCss, previewSvg, warnings };
}
