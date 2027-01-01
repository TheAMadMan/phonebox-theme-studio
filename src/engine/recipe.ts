export type SoundSlot = 'tap' | 'page' | 'finish' | 'approval' | 'notify';

export const SOUND_SLOTS: readonly SoundSlot[] = ['tap', 'page', 'finish', 'approval', 'notify'];

export type BundledFontId = 'share-tech-mono' | 'jetbrains-mono' | 'vt323' | 'doto' | 'cinzel';

export type SynthPresetId =
  | 'mechanical-click'
  | 'soft-wood'
  | 'glass-chime'
  | 'brass-ping'
  | 'retro-blip'
  | 'guild-horn'
  | 'minimal-sine'
  | 'warm-thock';

export type SurfaceMood = 'obsidian' | 'slate' | 'midnight' | 'forest' | 'vellum' | 'chalk' | 'mist';

export type BorderStyle = 'hairline' | 'double-rim' | 'beveled' | 'flat';
export type ShadowDepth = 'none' | 'soft' | 'deep';
export type OrnamentStyle = 'none' | 'precision-ticks' | 'filigree-brackets' | 'rivets' | 'cut-corners' | 'custom';
export type TrackStyle = 'smooth' | 'segmented' | 'ticked' | 'pill';
export type DialTrack = 'solid' | 'notched';
export type DialMarker = 'none' | 'diamond' | 'dot' | 'custom';
export type ButtonStyle = 'flat' | 'raised' | 'keycap' | 'plaque';
export type BackdropPattern = 'grid' | 'topo' | 'brushed' | 'dots' | 'vellum' | 'radial';

export interface BundledFontInfo {
  id: BundledFontId;
  family: string;
  label: string;
  fileName: string;
  path: string;
  licenseFile: string;
  role: 'mono' | 'display';
  weight: string;
}

export const BUNDLED_FONTS: readonly BundledFontInfo[] = [
  {
    id: 'share-tech-mono',
    family: 'Share Tech Mono',
    label: 'Share Tech Mono (Technical)',
    fileName: 'ShareTechMono-Regular.ttf',
    path: 'fonts/ShareTechMono-Regular.ttf',
    licenseFile: 'OFL-1.1.txt',
    role: 'mono',
    weight: '400',
  },
  {
    id: 'jetbrains-mono',
    family: 'JetBrains Mono',
    label: 'JetBrains Mono (Crisp Code)',
    fileName: 'JetBrainsMono.ttf',
    path: 'fonts/JetBrainsMono.ttf',
    licenseFile: 'OFL-1.1.txt',
    role: 'mono',
    weight: '400 700',
  },
  {
    id: 'vt323',
    family: 'VT323',
    label: 'VT323 (Retro CRT)',
    fileName: 'VT323-Regular.ttf',
    path: 'fonts/VT323-Regular.ttf',
    licenseFile: 'OFL-1.1.txt',
    role: 'mono',
    weight: '400',
  },
  {
    id: 'doto',
    family: 'Doto Round',
    label: 'Doto Round (Dot Matrix)',
    fileName: 'Doto-Round-Bold.ttf',
    path: 'fonts/Doto-Round-Bold.ttf',
    licenseFile: 'OFL-1.1.txt',
    role: 'display',
    weight: '700',
  },
  {
    id: 'cinzel',
    family: 'Cinzel',
    label: 'Cinzel (Engraved Serif)',
    fileName: 'Cinzel.ttf',
    path: 'fonts/Cinzel.ttf',
    licenseFile: 'OFL-1.1.txt',
    role: 'display',
    weight: '400 700',
  },
];

export function getBundledFont(id: string): BundledFontInfo | undefined {
  return BUNDLED_FONTS.find((f) => f.id === id);
}

export interface PaletteColors {
  bg: string;
  card: string;
  cardAlpha: number;
  cardHi: string;
  well: string;
  line: string;
  accent: string;
  text: string;
  muted: string;
  dim: string;
  ok: string;
  warn: string;
  err: string;
  info: string;
  cpu: string;
  gpu: string;
  ram: string;
  net: string;
}

export interface BackdropSpec {
  kind: 'none' | 'procedural' | 'custom';
  pattern: BackdropPattern;
  opacity: number;
  scale: number;
  tint: string;
  customAssetId?: string;
}

export interface SoundSlotSpec {
  mode: 'off' | 'synth' | 'custom';
  preset: SynthPresetId;
  pitch: number;
  decay: number;
  volume: number;
  customAssetId?: string;
}

export interface ThemeMeta {
  id: string;
  name: string;
  description: string;
  version: string;
  author: string;
  license: string;
  homepage: string;
  minPhoneBox: string;
  pagerFadeMs: number;
  locales: Record<string, { name: string; description?: string }>;
}

export interface ThemeRecipe {
  studioVersion: 1;
  meta: ThemeMeta;
  lightSide: boolean;
  lightBase: 'white' | 'none';
  palette: {
    dark: PaletteColors;
    light: PaletteColors;
  };
  cards: {
    radius: number;
    borderStyle: BorderStyle;
    shadowDepth: ShadowDepth;
    ornament: OrnamentStyle;
    ornamentOpacity: number;
    customOrnamentAssetId?: string;
  };
  meters: {
    trackStyle: TrackStyle;
    trackHeight: number;
    dangerPulse: boolean;
    dialTrack: DialTrack;
    dialMarker: DialMarker;
    customDialMarkerAssetId?: string;
  };
  controls: {
    buttonStyle: ButtonStyle;
    pressDepth: number;
    activeGlow: boolean;
  };
  typography: {
    displayFont: BundledFontId | 'system-sans' | 'system-serif' | 'custom';
    monoFont: BundledFontId | 'system-mono' | 'custom';
    uiFont: 'system-sans' | 'system-serif' | BundledFontId | 'custom';
    customDisplayFontId?: string;
    customMonoFontId?: string;
    customUiFontId?: string;
    uppercaseHeaders: boolean;
    headerTracking: number;
    clockWeight: 300 | 400 | 600 | 700;
  };
  backdrop: {
    dark: BackdropSpec;
    light: BackdropSpec;
  };
  sounds: Record<SoundSlot, SoundSlotSpec>;
  advancedCss: {
    dark: string;
    light: string;
  };
}

export interface StoredAsset {
  id: string;
  name: string;
  path: string;
  mime: string;
  bytes: Uint8Array;
  kind: 'image' | 'font' | 'sound' | 'other';
  fontFamily?: string;
  fontWeight?: string;
  fontStyle?: 'normal' | 'italic' | 'oblique';
  preserveInExport?: boolean;
}

export type AssetLibrary = Record<string, StoredAsset>;

export function cloneRecipe(recipe: ThemeRecipe): ThemeRecipe {
  return JSON.parse(JSON.stringify(recipe)) as ThemeRecipe;
}

export function slugifyThemeId(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  if (cleaned.length < 2) return 'custom-theme';
  return /^[a-z0-9]/.test(cleaned) ? cleaned : `t-${cleaned}`.slice(0, 40);
}

export function normalizeHex(input: string, fallback = '#000000'): string {
  const s = (input || '').trim();
  const short = /^#?([0-9a-f]{3})$/i.exec(s);
  if (short) {
    const [r, g, b] = short[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  const full = /^#?([0-9a-f]{6})$/i.exec(s);
  if (full) return `#${full[1]}`.toUpperCase();
  return fallback.toUpperCase();
}

export function hexToRgbTuple(hex: string): [number, number, number] {
  const norm = normalizeHex(hex, '#000000');
  const n = parseInt(norm.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbTupleToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function rgbTupleToString(hex: string): string {
  const [r, g, b] = hexToRgbTuple(hex);
  return `${r}, ${g}, ${b}`;
}

export function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgbTuple(hex);
  const a = Math.max(0, Math.min(1, Number.isFinite(alpha) ? alpha : 1));
  return `rgba(${r}, ${g}, ${b}, ${Number(a.toFixed(2))})`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
