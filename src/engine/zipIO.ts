import { unzipSync, zipSync } from 'fflate';
import { CompiledPackage, STUDIO_RECIPE_TAG } from './compileCss';
import { AssetLibrary, SOUND_SLOTS, StoredAsset, ThemeRecipe, cloneRecipe, normalizeHex, rgbTupleToHex } from './recipe';
import { STARTER_PRESETS } from './presets';

const dec = new TextDecoder('utf-8', { fatal: false });

export function exportThemeZip(compiled: CompiledPackage): Uint8Array {
  const prefix = compiled.manifest.id + '/';
  const entries: Record<string, Uint8Array> = {};
  for (const [rel, bytes] of Object.entries(compiled.files)) {
    entries[prefix + rel] = bytes;
  }
  return zipSync(entries, { level: 6 });
}

export interface ImportResult {
  recipe: ThemeRecipe;
  assets: AssetLibrary;
  rawExternalImport: boolean;
  warnings: string[];
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function stripCommonRoot(raw: Record<string, Uint8Array>): Record<string, Uint8Array> {
  const keys = Object.keys(raw).filter((k) => !k.endsWith('/'));
  if (keys.length === 0) return {};
  const firstParts = keys.map((k) => k.split('/')[0]);
  const allHaveSlash = keys.every((k) => k.includes('/'));
  const singleRoot = allHaveSlash && new Set(firstParts).size === 1;
  const rootPrefix = singleRoot ? firstParts[0] + '/' : '';
  const out: Record<string, Uint8Array> = {};
  for (const k of keys) {
    const clean = rootPrefix && k.startsWith(rootPrefix) ? k.slice(rootPrefix.length) : k;
    out[clean.replace(/\\/g, '/')] = raw[k];
  }
  return out;
}

function guessMime(path: string): string {
  const lower = path.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.woff2')) return 'font/woff2';
  if (lower.endsWith('.ttf')) return 'font/ttf';
  if (lower.endsWith('.otf')) return 'font/otf';
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.ogg')) return 'audio/ogg';
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  return 'application/octet-stream';
}

function extractCssVar(css: string, name: string): string | null {
  const re = new RegExp(`--${name}\\s*:\\s*([^;\\n}]+)`, 'i');
  const m = re.exec(css);
  return m ? m[1].trim() : null;
}

function parseColorVar(val: string | null): string | null {
  if (!val) return null;
  if (/^#?[0-9a-f]{3,6}$/i.test(val)) return normalizeHex(val);
  const rgb = /^\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*$/.exec(val);
  if (rgb) return rgbTupleToHex(Number(rgb[1]), Number(rgb[2]), Number(rgb[3]));
  return null;
}

export function importThemeZip(zipBytes: Uint8Array): ImportResult {
  const unzipped = unzipSync(zipBytes);
  const files = stripCommonRoot(unzipped);
  const warnings: string[] = [];

  const manifestBytes = files['theme.json'];
  if (!manifestBytes) throw new Error('This .zip does not contain a theme.json file.');
  const manifest = JSON.parse(dec.decode(manifestBytes)) as Record<string, unknown>;

  const assets: AssetLibrary = {};
  const cssList = Array.isArray(manifest.css) ? manifest.css.filter((x): x is string => typeof x === 'string') : [];
  const lightCssList = Array.isArray(manifest.lightCss) ? manifest.lightCss.filter((x): x is string => typeof x === 'string') : [];

  const combinedDark = cssList.map((p) => (files[p] ? dec.decode(files[p]) : '')).join('\n');
  const combinedLight = lightCssList.map((p) => (files[p] ? dec.decode(files[p]) : '')).join('\n');

  // Check for lossless PhoneBox Theme Studio recipe header.
  const recipeRe = new RegExp(`/\\*\\s*${STUDIO_RECIPE_TAG.replace(':', '\\:')}\\s+([A-Za-z0-9+/=]+)\\s*\\*/`);
  const match = recipeRe.exec(combinedDark);

  const registerAsset = (
    id: string,
    path: string,
    kind: StoredAsset['kind'],
    extra?: Partial<Pick<StoredAsset, 'fontFamily' | 'fontWeight' | 'fontStyle' | 'preserveInExport'>>,
  ) => {
    if (!files[path]) return;
    assets[id] = {
      id,
      name: path.split('/').pop() || path,
      path,
      mime: guessMime(path),
      bytes: files[path],
      kind,
      ...extra,
    };
  };

  if (match) {
    const parsed = JSON.parse(dec.decode(base64ToBytes(match[1]))) as ThemeRecipe;
    // Re-attach any custom assets referenced by the recipe.
    if (parsed.backdrop.dark.customAssetId) {
      const candidate = Object.keys(files).find((k) => k.startsWith('images/') && k.includes('custom-dark'));
      if (candidate) registerAsset(parsed.backdrop.dark.customAssetId, candidate, 'image');
    }
    if (parsed.backdrop.light.customAssetId) {
      const candidate = Object.keys(files).find((k) => k.startsWith('images/') && k.includes('custom-light'));
      if (candidate) registerAsset(parsed.backdrop.light.customAssetId, candidate, 'image');
    }
    if (parsed.cards.customOrnamentAssetId) {
      const candidate = Object.keys(files).find((k) => k.startsWith('images/corner-custom.'));
      if (candidate) registerAsset(parsed.cards.customOrnamentAssetId, candidate, 'image');
    }
    if (parsed.meters.customDialMarkerAssetId) {
      const candidate = Object.keys(files).find((k) => k.startsWith('images/dial-marker-custom.'));
      if (candidate) registerAsset(parsed.meters.customDialMarkerAssetId, candidate, 'image');
    }
    for (const slot of SOUND_SLOTS) {
      const s = parsed.sounds[slot];
      if (s.mode === 'custom' && s.customAssetId) {
        const soundsMap = (manifest.sounds || {}) as Record<string, string>;
        if (soundsMap[slot]) registerAsset(s.customAssetId, soundsMap[slot], 'sound');
      }
    }
    if (Array.isArray(manifest.fonts)) {
      for (const f of manifest.fonts as Array<{ family?: string; src?: string }>) {
        if (!f.src) continue;
        if (parsed.typography.customDisplayFontId && f.src.includes('custom-display')) {
          registerAsset(parsed.typography.customDisplayFontId, f.src, 'font', { fontFamily: f.family });
        } else if (parsed.typography.customMonoFontId && f.src.includes('custom-mono')) {
          registerAsset(parsed.typography.customMonoFontId, f.src, 'font', { fontFamily: f.family });
        } else if (parsed.typography.customUiFontId && f.src.includes('custom-ui')) {
          registerAsset(parsed.typography.customUiFontId, f.src, 'font', { fontFamily: f.family });
        }
      }
    }
    return { recipe: parsed, assets, rawExternalImport: false, warnings };
  }

  // External hand-crafted pack import: load metadata, extracted palette vars, all preserved assets, locales, and raw CSS.
  const recipe = cloneRecipe(STARTER_PRESETS[0]);
  recipe.meta.id = typeof manifest.id === 'string' ? manifest.id : recipe.meta.id;
  recipe.meta.name = typeof manifest.name === 'string' ? manifest.name : recipe.meta.name;
  recipe.meta.description = typeof manifest.description === 'string' ? manifest.description : '';
  recipe.meta.version = typeof manifest.version === 'string' ? manifest.version : '1.0.0';
  recipe.meta.author = typeof manifest.author === 'string' ? manifest.author : 'Author';
  recipe.meta.license = typeof manifest.license === 'string' ? manifest.license : 'MIT';
  recipe.meta.homepage = typeof manifest.homepage === 'string' ? manifest.homepage : '';
  recipe.meta.minPhoneBox = typeof manifest.minPhoneBox === 'string' ? manifest.minPhoneBox : '';
  recipe.meta.pagerFadeMs = typeof manifest.pagerFadeMs === 'number' ? manifest.pagerFadeMs : 180;
  recipe.meta.locales = {};
  recipe.lightSide = manifest.lightSide === true;
  recipe.lightBase = manifest.lightBase === 'none' ? 'none' : 'white';

  const applyVars = (srcCss: string, side: 'dark' | 'light') => {
    const bg = parseColorVar(extractCssVar(srcCss, 'bg'));
    if (bg) recipe.palette[side].bg = bg;
    const text = parseColorVar(extractCssVar(srcCss, 'text'));
    if (text) recipe.palette[side].text = text;
    const muted = parseColorVar(extractCssVar(srcCss, 'muted'));
    if (muted) recipe.palette[side].muted = muted;
    const accent = parseColorVar(extractCssVar(srcCss, 'ambient')) || parseColorVar(extractCssVar(srcCss, 'signal'));
    if (accent) recipe.palette[side].accent = accent;
    const ok = parseColorVar(extractCssVar(srcCss, 'ok'));
    if (ok) recipe.palette[side].ok = ok;
    const warn = parseColorVar(extractCssVar(srcCss, 'warn'));
    if (warn) recipe.palette[side].warn = warn;
    const err = parseColorVar(extractCssVar(srcCss, 'err'));
    if (err) recipe.palette[side].err = err;
  };

  const acc = parseColorVar(typeof manifest.accent === 'string' ? manifest.accent : null);
  if (acc) recipe.palette.dark.accent = acc;
  applyVars(combinedDark, 'dark');
  if (recipe.lightSide && combinedLight) applyVars(combinedLight, 'light');

  // Avoid duplicating Studio ornaments or bundled fonts over hand-crafted packs.
  recipe.backdrop.dark.kind = 'none';
  recipe.backdrop.light.kind = 'none';
  recipe.cards.ornament = 'none';
  recipe.meters.dialMarker = 'none';
  recipe.typography.displayFont = 'system-sans';
  recipe.typography.monoFont = 'system-mono';
  recipe.typography.uiFont = 'system-sans';
  recipe.advancedCss.dark = combinedDark;
  recipe.advancedCss.light = combinedLight;

  // Preserve external fonts with manifest metadata.
  const manifestFonts = Array.isArray(manifest.fonts)
    ? (manifest.fonts as Array<{ family?: string; src?: string; weight?: string; style?: string }>)
    : [];
  const fontByPath = new Map(manifestFonts.filter((f) => f.src).map((f) => [f.src!, f]));
  const manifestPreview = typeof manifest.preview === 'string' ? manifest.preview : null;

  for (const relPath of Object.keys(files)) {
    const lower = relPath.toLowerCase();
    if (relPath === manifestPreview) {
      registerAsset('ext-preview', relPath, 'image', { preserveInExport: true });
    } else if (relPath.startsWith('images/')) {
      registerAsset(`ext-img-${relPath}`, relPath, 'image', { preserveInExport: true });
    } else if (relPath.startsWith('fonts/')) {
      const fMeta = fontByPath.get(relPath);
      const isFontFile = lower.endsWith('.ttf') || lower.endsWith('.woff2') || lower.endsWith('.otf');
      registerAsset(`ext-font-${relPath}`, relPath, isFontFile ? 'font' : 'other', {
        preserveInExport: true,
        ...(isFontFile && fMeta?.family ? { fontFamily: fMeta.family } : {}),
        ...(isFontFile && fMeta?.weight ? { fontWeight: fMeta.weight } : {}),
        ...(isFontFile && (fMeta?.style === 'normal' || fMeta?.style === 'italic' || fMeta?.style === 'oblique')
          ? { fontStyle: fMeta.style }
          : {}),
      });
    } else if (relPath === 'LICENSE' || relPath === 'COPYING' || relPath === 'NOTICE' || /^ofl[^/]*\.txt$/i.test(relPath)) {
      registerAsset(`ext-doc-${relPath}`, relPath, 'other', { preserveInExport: true });
    } else if (relPath.startsWith('locales/') && relPath.endsWith('.json')) {
      const code = relPath.slice('locales/'.length, -'.json'.length);
      try {
        const loc = JSON.parse(dec.decode(files[relPath])) as { name?: string; description?: string };
        if (loc && typeof loc.name === 'string' && loc.name.trim()) {
          recipe.meta.locales[code] = {
            name: loc.name.trim(),
            ...(typeof loc.description === 'string' && loc.description.trim() ? { description: loc.description.trim() } : {}),
          };
        }
      } catch {
        // ignore invalid locale file
      }
    }
  }

  for (const slot of SOUND_SLOTS) {
    const soundsMap = (manifest.sounds && typeof manifest.sounds === 'object' ? manifest.sounds : {}) as Record<string, string>;
    const path = soundsMap[slot];
    if (path && files[path]) {
      const assetId = `ext-sound-${slot}`;
      registerAsset(assetId, path, 'sound');
      recipe.sounds[slot] = { ...recipe.sounds[slot], mode: 'custom', customAssetId: assetId };
    } else {
      recipe.sounds[slot] = { ...recipe.sounds[slot], mode: 'off' };
    }
  }

  warnings.push('Imported external pack: all images, fonts, sounds, locales, and CSS were preserved for editing.');
  return { recipe, assets, rawExternalImport: true, warnings };
}

export function supportsDirectorySave(): boolean {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
}

export async function saveThemeToDirectory(compiled: CompiledPackage): Promise<void> {
  const picker = (window as unknown as {
    showDirectoryPicker?: (opts?: { mode?: string }) => Promise<FileSystemDirectoryHandle>;
  }).showDirectoryPicker;
  if (!picker) throw new Error('Direct folder save is only supported in Chrome, Edge, and Chromium browsers.');

  const parent = await picker({ mode: 'readwrite' });
  const themeDir = await parent.getDirectoryHandle(compiled.manifest.id, { create: true });

  for (const [relPath, bytes] of Object.entries(compiled.files)) {
    const parts = relPath.split('/');
    let dir = themeDir;
    for (let i = 0; i < parts.length - 1; i++) {
      dir = await dir.getDirectoryHandle(parts[i], { create: true });
    }
    const fileHandle = await dir.getFileHandle(parts[parts.length - 1], { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(bytes as unknown as BufferSource);
    await writable.close();
  }
}

export async function optimizeUploadedImage(
  file: File,
  maxDim = 1600,
): Promise<{ bytes: Uint8Array; mime: string; ext: string }> {
  if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
    const text = await file.text();
    return { bytes: new TextEncoder().encode(text), mime: 'image/svg+xml', ext: '.svg' };
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');
  ctx.drawImage(bitmap, 0, 0, w, h);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.86));
  if (blob) {
    return { bytes: new Uint8Array(await blob.arrayBuffer()), mime: 'image/webp', ext: '.webp' };
  }
  const pngBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!pngBlob) throw new Error('Failed to encode image.');
  return { bytes: new Uint8Array(await pngBlob.arrayBuffer()), mime: 'image/png', ext: '.png' };
}
