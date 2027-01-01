import { BackdropSpec, PaletteColors, ThemeRecipe, normalizeHex } from './recipe';

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Number.isFinite(n) ? n : min));
}

function escAttr(v: string): string {
  return v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function generateBackdropSvg(spec: BackdropSpec, palette: PaletteColors, isLight: boolean): string {
  const bg = normalizeHex(palette.bg);
  const tint = normalizeHex(spec.tint || palette.accent);
  const opacity = clamp(spec.opacity, 0.04, 0.65);
  const scale = clamp(spec.scale, 0.5, 2.5);
  const step = Math.round(32 * scale);
  const fine = Math.max(8, Math.round(step / 2));

  let defs = '';
  let body = '';

  switch (spec.pattern) {
    case 'grid': {
      defs = `<pattern id="g" width="${step}" height="${step}" patternUnits="userSpaceOnUse">
  <path d="M ${fine} 0 L ${fine} ${step} M 0 ${fine} L ${step} ${fine}" fill="none" stroke="${tint}" stroke-width="0.6" stroke-opacity="${(opacity * 0.45).toFixed(3)}"/>
  <path d="M ${step} 0 L 0 0 0 ${step}" fill="none" stroke="${tint}" stroke-width="0.9" stroke-opacity="${opacity.toFixed(3)}"/>
</pattern>
<radialGradient id="vig" cx="50%" cy="45%" r="72%">
  <stop offset="0%" stop-color="${bg}" stop-opacity="0"/>
  <stop offset="100%" stop-color="${isLight ? '#2C261E' : '#000000'}" stop-opacity="${isLight ? '0.14' : '0.42'}"/>
</radialGradient>`;
      body = `<rect width="960" height="540" fill="url(#g)"/><rect width="960" height="540" fill="url(#vig)"/>`;
      break;
    }
    case 'topo': {
      const rings: string[] = [];
      for (let i = 0; i < 8; i++) {
        const r = Math.round((80 + i * 54) * scale);
        const op = (opacity * (0.35 + (i % 3) * 0.22)).toFixed(3);
        rings.push(
          `<ellipse cx="${Math.round(180 + i * 16)}" cy="${Math.round(130 + i * 10)}" rx="${r}" ry="${Math.round(r * 0.58)}" fill="none" stroke="${tint}" stroke-width="1" stroke-opacity="${op}" transform="rotate(-12 240 160)"/>`,
        );
        rings.push(
          `<ellipse cx="${Math.round(800 - i * 12)}" cy="${Math.round(420 - i * 8)}" rx="${Math.round(r * 0.85)}" ry="${Math.round(r * 0.5)}" fill="none" stroke="${tint}" stroke-width="1" stroke-opacity="${op}" transform="rotate(14 780 410)"/>`,
        );
      }
      body = rings.join('\n');
      break;
    }
    case 'brushed': {
      defs = `<pattern id="br" width="120" height="${Math.max(4, Math.round(6 * scale))}" patternUnits="userSpaceOnUse">
  <line x1="0" y1="1" x2="120" y2="1" stroke="${isLight ? '#000000' : '#FFFFFF'}" stroke-width="0.8" stroke-opacity="${(opacity * 0.28).toFixed(3)}"/>
  <line x1="0" y1="3.5" x2="120" y2="3.5" stroke="${tint}" stroke-width="0.6" stroke-opacity="${(opacity * 0.22).toFixed(3)}"/>
</pattern>
<linearGradient id="sheen" x1="0%" y1="0%" x2="100%" y2="100%">
  <stop offset="0%" stop-color="${tint}" stop-opacity="${(opacity * 0.32).toFixed(3)}"/>
  <stop offset="50%" stop-color="${bg}" stop-opacity="0"/>
  <stop offset="100%" stop-color="${isLight ? '#2C261E' : '#000000'}" stop-opacity="${isLight ? '0.12' : '0.36'}"/>
</linearGradient>`;
      body = `<rect width="960" height="540" fill="url(#br)"/><rect width="960" height="540" fill="url(#sheen)"/>`;
      break;
    }
    case 'dots': {
      const sp = Math.round(24 * scale);
      const rad = (1.15 * Math.min(1.8, Math.max(0.7, scale))).toFixed(2);
      defs = `<pattern id="dt" width="${sp}" height="${sp}" patternUnits="userSpaceOnUse">
  <circle cx="${(sp / 2).toFixed(1)}" cy="${(sp / 2).toFixed(1)}" r="${rad}" fill="${tint}" fill-opacity="${opacity.toFixed(3)}"/>
</pattern>`;
      body = `<rect width="960" height="540" fill="url(#dt)"/>`;
      break;
    }
    case 'vellum': {
      const sp = Math.round(48 * scale);
      defs = `<pattern id="vl" width="${sp}" height="${sp}" patternUnits="userSpaceOnUse">
  <path d="M 0 ${Math.round(sp * 0.3)} L ${sp} ${Math.round(sp * 0.3)} M ${Math.round(sp * 0.65)} 0 L ${Math.round(sp * 0.65)} ${sp}" fill="none" stroke="${tint}" stroke-width="0.6" stroke-opacity="${(opacity * 0.28).toFixed(3)}"/>
  <circle cx="${Math.round(sp * 0.2)}" cy="${Math.round(sp * 0.72)}" r="1" fill="${tint}" fill-opacity="${(opacity * 0.22).toFixed(3)}"/>
  <circle cx="${Math.round(sp * 0.82)}" cy="${Math.round(sp * 0.22)}" r="0.8" fill="${isLight ? '#2C2218' : '#FFFFFF'}" fill-opacity="${(opacity * 0.16).toFixed(3)}"/>
</pattern>
<radialGradient id="edge" cx="50%" cy="50%" r="68%">
  <stop offset="55%" stop-color="${bg}" stop-opacity="0"/>
  <stop offset="100%" stop-color="${isLight ? '#6B583E' : '#000000'}" stop-opacity="${isLight ? '0.18' : '0.45'}"/>
</radialGradient>`;
      body = `<rect width="960" height="540" fill="url(#vl)"/><rect width="960" height="540" fill="url(#edge)"/>`;
      break;
    }
    case 'radial':
    default: {
      defs = `<radialGradient id="r1" cx="18%" cy="16%" r="58%">
  <stop offset="0%" stop-color="${tint}" stop-opacity="${(opacity * 0.65).toFixed(3)}"/>
  <stop offset="100%" stop-color="${bg}" stop-opacity="0"/>
</radialGradient>
<radialGradient id="r2" cx="84%" cy="88%" r="54%">
  <stop offset="0%" stop-color="${normalizeHex(palette.info)}" stop-opacity="${(opacity * 0.4).toFixed(3)}"/>
  <stop offset="100%" stop-color="${bg}" stop-opacity="0"/>
</radialGradient>`;
      body = `<rect width="960" height="540" fill="url(#r1)"/><rect width="960" height="540" fill="url(#r2)"/>`;
      break;
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice">
<defs>${defs}</defs>
<rect width="960" height="540" fill="${bg}"/>
${body}
</svg>`;
}

export function generateCornerOrnamentSvg(
  style: 'filigree-brackets' | 'rivets' | 'cut-corners',
  accentHex: string,
): string {
  const c = normalizeHex(accentHex);
  if (style === 'rivets') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <circle cx="6" cy="6" r="2.2" fill="${c}" fill-opacity="0.9"/>
  <circle cx="6" cy="6" r="0.9" fill="#000000" fill-opacity="0.45"/>
</svg>`;
  }
  if (style === 'cut-corners') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <path d="M 1 11 L 11 1 L 14 1 L 1 14 Z" fill="${c}" fill-opacity="0.92"/>
  <line x1="1" y1="17" x2="17" y2="1" stroke="${c}" stroke-width="1" stroke-opacity="0.5"/>
</svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <path d="M 1 18 L 1 1 L 18 1" fill="none" stroke="${c}" stroke-width="2"/>
  <path d="M 5 13 L 5 5 L 13 5" fill="none" stroke="${c}" stroke-width="1" stroke-opacity="0.7"/>
  <polygon points="5,5 8,5 5,8" fill="${c}"/>
</svg>`;
}

export function generateDialMarkerSvg(style: 'diamond' | 'dot', accentHex: string): string {
  const c = normalizeHex(accentHex);
  if (style === 'dot') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">
  <circle cx="8" cy="8" r="4.2" fill="${c}" stroke="#000000" stroke-opacity="0.35" stroke-width="1"/>
</svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">
  <polygon points="8,1 15,8 8,15 1,8" fill="${c}" stroke="#000000" stroke-opacity="0.35" stroke-width="1"/>
</svg>`;
}

export function generatePreviewSvg(recipe: ThemeRecipe): string {
  const d = recipe.palette.dark;
  const l = recipe.palette.light;
  const r = clamp(recipe.cards.radius, 0, 14);
  const title = escAttr(recipe.meta.name.slice(0, 26));

  const renderHalf = (x: number, w: number, p: PaletteColors, clipId: string) => `
<g clip-path="url(#${clipId})">
  <rect x="${x}" y="0" width="${w}" height="180" fill="${normalizeHex(p.bg)}"/>
  <rect x="${x + 12}" y="14" width="${Math.max(40, w - 24)}" height="68" rx="${r}" fill="${normalizeHex(p.card)}" stroke="${normalizeHex(p.line)}" stroke-width="1.2"/>
  <rect x="${x + 22}" y="26" width="46" height="7" rx="2" fill="${normalizeHex(p.accent)}"/>
  <rect x="${x + 22}" y="42" width="84" height="18" rx="3" fill="${normalizeHex(p.text)}"/>
  <rect x="${x + 22}" y="66" width="60" height="5" rx="2" fill="${normalizeHex(p.muted)}"/>
  <rect x="${x + 12}" y="92" width="${Math.max(40, w - 24)}" height="70" rx="${r}" fill="${normalizeHex(p.card)}" stroke="${normalizeHex(p.line)}" stroke-width="1.2"/>
  <rect x="${x + 22}" y="106" width="${Math.max(20, w - 44)}" height="10" rx="2" fill="${normalizeHex(p.well)}"/>
  <rect x="${x + 22}" y="106" width="${Math.round(Math.max(20, w - 44) * 0.68)}" height="10" rx="2" fill="${normalizeHex(p.ok)}"/>
  <rect x="${x + 22}" y="124" width="${Math.max(20, w - 44)}" height="10" rx="2" fill="${normalizeHex(p.well)}"/>
  <rect x="${x + 22}" y="124" width="${Math.round(Math.max(20, w - 44) * 0.48)}" height="10" rx="2" fill="${normalizeHex(p.warn)}"/>
  <rect x="${x + 22}" y="142" width="${Math.max(20, w - 44)}" height="10" rx="2" fill="${normalizeHex(p.well)}"/>
  <rect x="${x + 22}" y="142" width="${Math.round(Math.max(20, w - 44) * 0.84)}" height="10" rx="2" fill="${normalizeHex(p.accent)}"/>
</g>`;

  if (!recipe.lightSide) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">
<title>${title}</title>
<defs><clipPath id="c0"><rect x="0" y="0" width="320" height="180"/></clipPath></defs>
${renderHalf(0, 320, d, 'c0')}
</svg>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">
<title>${title}</title>
<defs>
  <clipPath id="cL"><rect x="0" y="0" width="160" height="180"/></clipPath>
  <clipPath id="cR"><rect x="160" y="0" width="160" height="180"/></clipPath>
</defs>
${renderHalf(0, 160, d, 'cL')}
${renderHalf(160, 160, l, 'cR')}
<line x1="160" y1="0" x2="160" y2="180" stroke="${normalizeHex(d.accent)}" stroke-width="1.5"/>
</svg>`;
}
