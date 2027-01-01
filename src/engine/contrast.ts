import {
  PaletteColors,
  SurfaceMood,
  hexToRgbTuple,
  normalizeHex,
  rgbTupleToHex,
} from './recipe';

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgbTuple(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export interface ContrastCheckItem {
  id: string;
  label: string;
  fgKey: keyof PaletteColors;
  bgKey: keyof PaletteColors;
  fg: string;
  bg: string;
  ratio: number;
  target: number;
  level: 'pass' | 'warn' | 'fail';
}

function blendHex(fgHex: string, bgHex: string, alpha: number): string {
  const [r1, g1, b1] = hexToRgbTuple(fgHex);
  const [r2, g2, b2] = hexToRgbTuple(bgHex);
  return rgbTupleToHex(
    r1 * alpha + r2 * (1 - alpha),
    g1 * alpha + g2 * (1 - alpha),
    b1 * alpha + b2 * (1 - alpha),
  );
}

export function evaluatePaletteContrast(p: PaletteColors): ContrastCheckItem[] {
  const effectiveCard = blendHex(p.card, p.bg, p.cardAlpha);
  const pairs: Array<{
    id: string;
    label: string;
    fgKey: keyof PaletteColors;
    bgKey: keyof PaletteColors;
    bg: string;
    target: number;
  }> = [
    { id: 'text-card', label: 'Body text / card', fgKey: 'text', bgKey: 'card', bg: effectiveCard, target: 4.5 },
    { id: 'muted-card', label: 'Sub-labels / card', fgKey: 'muted', bgKey: 'card', bg: effectiveCard, target: 4.5 },
    { id: 'accent-card', label: 'Accent / card', fgKey: 'accent', bgKey: 'card', bg: effectiveCard, target: 3.0 },
    { id: 'text-well', label: 'Text / well', fgKey: 'text', bgKey: 'well', bg: p.well, target: 4.5 },
    { id: 'ok-card', label: 'OK / card', fgKey: 'ok', bgKey: 'card', bg: effectiveCard, target: 3.0 },
    { id: 'warn-card', label: 'Warning / card', fgKey: 'warn', bgKey: 'card', bg: effectiveCard, target: 3.0 },
    { id: 'err-card', label: 'Danger / card', fgKey: 'err', bgKey: 'card', bg: effectiveCard, target: 3.0 },
  ];

  return pairs.map((pair) => {
    const fg = normalizeHex(String(p[pair.fgKey]));
    const ratio = contrastRatio(fg, pair.bg);
    const level: 'pass' | 'warn' | 'fail' =
      ratio >= pair.target ? 'pass' : ratio >= pair.target * 0.8 ? 'warn' : 'fail';
    return {
      id: pair.id,
      label: pair.label,
      fgKey: pair.fgKey,
      bgKey: pair.bgKey,
      fg,
      bg: pair.bg,
      ratio: Number(ratio.toFixed(2)),
      target: pair.target,
      level,
    };
  });
}

function nudgeToward(fgHex: string, targetBgHex: string, targetRatio: number, isLightBg: boolean): string {
  let current = normalizeHex(fgHex);
  if (contrastRatio(current, targetBgHex) >= targetRatio) return current;
  const endpoint = isLightBg ? '#0B0D12' : '#F8FAFC';
  for (let step = 1; step <= 24; step++) {
    const candidate = blendHex(endpoint, current, step / 24);
    if (contrastRatio(candidate, targetBgHex) >= targetRatio) return candidate;
  }
  return endpoint;
}

export function autoFixContrast(p: PaletteColors, isLight: boolean): PaletteColors {
  const effectiveCard = blendHex(p.card, p.bg, p.cardAlpha);
  const next: PaletteColors = { ...p };
  next.text = nudgeToward(next.text, effectiveCard, 7.0, isLight);
  next.text = nudgeToward(next.text, next.well, 4.8, isLight);
  next.muted = nudgeToward(next.muted, effectiveCard, 4.8, isLight);
  next.dim = nudgeToward(next.dim, effectiveCard, 3.6, isLight);
  next.accent = nudgeToward(next.accent, effectiveCard, 4.6, isLight);
  next.ok = nudgeToward(next.ok, effectiveCard, 4.5, isLight);
  next.warn = nudgeToward(next.warn, effectiveCard, 4.5, isLight);
  next.err = nudgeToward(next.err, effectiveCard, 4.5, isLight);
  next.info = nudgeToward(next.info, effectiveCard, 4.5, isLight);
  next.cpu = nudgeToward(next.cpu, effectiveCard, 4.5, isLight);
  next.gpu = nudgeToward(next.gpu, effectiveCard, 4.5, isLight);
  next.ram = nudgeToward(next.ram, effectiveCard, 4.5, isLight);
  next.net = nudgeToward(next.net, effectiveCard, 4.5, isLight);
  return next;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h * 60, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbTupleToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

const MOOD_BASES: Record<
  SurfaceMood,
  { bg: string; card: string; cardHi: string; well: string; text: string; muted: string; dim: string; isLight: boolean }
> = {
  obsidian: { bg: '#0C0F14', card: '#141922', cardHi: '#1C2330', well: '#090C10', text: '#EEF2F6', muted: '#9AA7B8', dim: '#788596', isLight: false },
  slate: { bg: '#12161E', card: '#1B212C', cardHi: '#242C3A', well: '#0E1219', text: '#F0F4F8', muted: '#A3B0C0', dim: '#7F8D9F', isLight: false },
  midnight: { bg: '#0A0D18', card: '#121728', cardHi: '#1A2138', well: '#070A12', text: '#EBF0FA', muted: '#98A4BE', dim: '#77839E', isLight: false },
  forest: { bg: '#0D1310', card: '#151F1A', cardHi: '#1D2B24', well: '#090E0B', text: '#ECF3EE', muted: '#98ACA0', dim: '#768B7E', isLight: false },
  vellum: { bg: '#EDE6D8', card: '#F7F2E7', cardHi: '#EFE9DC', well: '#E1D8C7', text: '#1F2329', muted: '#505661', dim: '#646A75', isLight: true },
  chalk: { bg: '#F2F4F7', card: '#FFFFFF', cardHi: '#EDF1F6', well: '#E3E8EF', text: '#171C24', muted: '#4B5563', dim: '#606B7B', isLight: true },
  mist: { bg: '#E7EDF2', card: '#F5F8FB', cardHi: '#EBF0F5', well: '#DCE4EC', text: '#18212C', muted: '#4B5968', dim: '#5F6E7E', isLight: true },
};

export function generateHarmoniousPalette(
  accentHex: string,
  mood: SurfaceMood,
  isLightOverride?: boolean,
): PaletteColors {
  const base = MOOD_BASES[mood];
  const isLight = isLightOverride ?? base.isLight;
  const [ar, ag, ab] = hexToRgbTuple(accentHex);
  const [h, s] = rgbToHsl(ar, ag, ab);
  const accent = isLight
    ? hslToHex(h, Math.min(0.78, Math.max(0.45, s)), 0.34)
    : hslToHex(h, Math.min(0.82, Math.max(0.45, s)), 0.62);

  const line = blendHex(accent, base.card, isLight ? 0.34 : 0.38);

  const palette: PaletteColors = isLight
    ? {
        bg: base.bg,
        card: base.card,
        cardAlpha: 0.94,
        cardHi: base.cardHi,
        well: base.well,
        line,
        accent,
        text: base.text,
        muted: base.muted,
        dim: base.dim,
        ok: '#15803D',
        warn: '#B45309',
        err: '#B91C1C',
        info: '#0369A1',
        cpu: '#15803D',
        gpu: accent,
        ram: '#92400E',
        net: '#0369A1',
      }
    : {
        bg: base.bg,
        card: base.card,
        cardAlpha: 0.9,
        cardHi: base.cardHi,
        well: base.well,
        line,
        accent,
        text: base.text,
        muted: base.muted,
        dim: base.dim,
        ok: '#34D399',
        warn: '#FBBF24',
        err: '#F87171',
        info: '#38BDF8',
        cpu: '#34D399',
        gpu: accent,
        ram: '#FBBF24',
        net: '#38BDF8',
      };

  return autoFixContrast(palette, isLight);
}
