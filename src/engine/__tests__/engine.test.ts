import fs from 'node:fs';
import path from 'node:path';
import { zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { compileThemePackageFiles } from '../compileCss';
import { autoFixContrast, evaluatePaletteContrast, generateHarmoniousPalette } from '../contrast';
import { STARTER_PRESETS, generateSurpriseRecipe, getPresetCopy } from '../presets';
import { SOUND_SLOTS } from '../recipe';
import { SYNTH_PRESETS, synthesizeSlotWav } from '../soundSynth';
import { lintCssText, validateThemePackage } from '../validatePackage';
import { exportThemeZip, importThemeZip } from '../zipIO';
import { decodeShareHash, encodeShareHash } from '../shareLink';

const enc = new TextEncoder();

function loadBundledFonts(): Record<string, Uint8Array> {
  const dir = path.resolve(process.cwd(), 'public', 'fonts');
  const out: Record<string, Uint8Array> = {};
  for (const name of fs.readdirSync(dir)) {
    out[name] = new Uint8Array(fs.readFileSync(path.join(dir, name)));
  }
  return out;
}

describe('Starter presets compile cleanly to PhoneBox api: 1', () => {
  const bundledFonts = loadBundledFonts();

  for (const preset of STARTER_PRESETS) {
    it(`preset "${preset.meta.name}" passes validation with zero errors/warnings and AA contrast`, () => {
      const compiled = compileThemePackageFiles(preset, {}, bundledFonts, true);
      expect(compiled.warnings).toEqual([]);

      const report = validateThemePackage(compiled.files);
      expect(report.errors).toEqual([]);
      expect(report.warnings).toEqual([]);
      expect(report.ok).toBe(true);

      const darkChecks = evaluatePaletteContrast(preset.palette.dark);
      for (const c of darkChecks) {
        expect(c.level, `${preset.meta.id} dark ${c.label}: ${c.ratio}`).not.toBe('fail');
      }
      if (preset.lightSide) {
        const lightChecks = evaluatePaletteContrast(preset.palette.light);
        for (const c of lightChecks) {
          expect(c.level, `${preset.meta.id} light ${c.label}: ${c.ratio}`).not.toBe('fail');
        }
      }
    });
  }
});

describe('ThemePackage validator mirrors PhoneBox security & Chromium 80 rules', () => {
  it('blocks @import, escapes, external URLs, image-set/env/var bypasses, and unsafe SVGs', () => {
    const blockedCss = [
      `@import url('other.css');`,
      `@\\69 mport 'https://evil.example/a.css';`,
      `body { background: url(https://evil.example/a.png); }`,
      `body { background-image: -webkit-image-set("https://attacker.example/a.png" 1x); }`,
      `body { background-image: image-set(var(--x, "https://attacker.example/a.png") 1x); }`,
      `body { background-image: -webkit-image-set(env(pb-missing, "https://attacker.example/a.png") 1x); }`,
      `body { background-image: cross-fade("https://attacker.example/a.png", "images/bg.png"); }`,
      `body::before { content: "/*"; }\nbody { background: url("https://attacker.example/a.png"); }`,
    ];

    for (const css of blockedCss) {
      const res = lintCssText('theme.css', css, {});
      expect(res.errors.length, `Expected error for: ${css}`).toBeGreaterThan(0);
    }

    const warnRes = lintCssText('theme.css', `.card:is(.a, .b) { inset: 0; }`, {});
    expect(warnRes.warnings.map((w) => w.code)).toContain('chromium80.is');
    expect(warnRes.warnings.map((w) => w.code)).toContain('chromium80.inset');

    const badSvgFiles: Record<string, Uint8Array> = {
      'theme.json': enc.encode(JSON.stringify({
        api: 1,
        id: 'bad-svg',
        name: 'Bad SVG',
        version: '1.0.0',
        author: 'Tester',
        license: 'MIT',
        css: ['theme.css'],
      })),
      'theme.css': enc.encode('html { color: #fff; }'),
      'images/evil.svg': enc.encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
    };
    const svgReport = validateThemePackage(badSvgFiles);
    expect(svgReport.ok).toBe(false);
    expect(svgReport.errors.some((e) => e.code === 'package.badAsset')).toBe(true);
  });

  it('rejects bad magic bytes and unknown manifest fields', () => {
    const report = validateThemePackage({
      'theme.json': enc.encode(JSON.stringify({
        api: 1,
        id: 'bad-pack',
        name: 'Bad',
        version: '1.0.0',
        author: 'Me',
        license: 'MIT',
        css: ['theme.css'],
        unknownKey: true,
      })),
      'theme.css': enc.encode('html { color: #fff; }'),
      'images/fake.png': enc.encode('not really a png'),
    });
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => e.code === 'manifest.unknownField')).toBe(true);
    expect(report.errors.some((e) => e.code === 'package.badAsset')).toBe(true);
  });
});

describe('Sound synth generates valid PhoneBox WAV files', () => {
  it('encodes RIFF/WAVE mono 16-bit files under 512 KB for every slot and preset', () => {
    for (const preset of SYNTH_PRESETS) {
      for (const slot of SOUND_SLOTS) {
        const wav = synthesizeSlotWav(slot, {
          mode: 'synth',
          preset: preset.id,
          pitch: preset.defaultPitch,
          decay: preset.defaultDecay,
          volume: 0.7,
        });
        expect(String.fromCharCode(...wav.slice(0, 4))).toBe('RIFF');
        expect(String.fromCharCode(...wav.slice(8, 12))).toBe('WAVE');
        expect(wav.length).toBeGreaterThan(1000);
        expect(wav.length).toBeLessThan(512 * 1024);
      }
    }
  });
});

describe('Contrast harmony & auto-fix helpers', () => {
  it('fixes low-contrast palette entries to pass AA checks', () => {
    const lowContrast = {
      ...getPresetCopy(0).palette.dark,
      text: '#333B48',
      muted: '#252B36',
      accent: '#202833',
    };
    const fixed = autoFixContrast(lowContrast, false);
    const checks = evaluatePaletteContrast(fixed);
    expect(checks.every((c) => c.level === 'pass')).toBe(true);

    const vellum = generateHarmoniousPalette('#C26D2D', 'vellum');
    expect(evaluatePaletteContrast(vellum).every((c) => c.level === 'pass')).toBe(true);
  });
});

describe('ZIP export & lossless round-trip import', () => {
  const bundledFonts = loadBundledFonts();

  it('round-trips a Studio-exported .zip losslessly and imports external packs cleanly', () => {
    const original = getPresetCopy(3); // Guild Archive (dark + light + Cinzel + synth sounds + topo/vellum)
    original.meta.locales = { de: { name: 'Gildenarchiv', description: 'Doppelter Goldrahmen.' } };
    const compiled = compileThemePackageFiles(original, {}, bundledFonts, true);
    const zipBytes = exportThemeZip(compiled);
    expect(zipBytes.length).toBeGreaterThan(50_000);

    const imported = importThemeZip(zipBytes);
    expect(imported.rawExternalImport).toBe(false);
    expect(imported.recipe.meta.id).toBe(original.meta.id);
    expect(imported.recipe.meta.locales.de?.name).toBe('Gildenarchiv');
    expect(imported.recipe.palette.dark.accent).toBe(original.palette.dark.accent);
    expect(imported.recipe.cards.ornament).toBe('filigree-brackets');

    const recompiled = compileThemePackageFiles(imported.recipe, imported.assets, bundledFonts, true);
    const report = validateThemePackage(recompiled.files);
    expect(report.ok).toBe(true);
    expect(report.errors).toEqual([]);

    // External hand-crafted zip without @pb-studio-recipe header
    const extZip = zipSync({
      'my-ext/theme.json': enc.encode(JSON.stringify({
        api: 1,
        id: 'my-ext',
        name: 'My External Theme',
        version: '1.2.3',
        author: 'Someone',
        license: 'MIT',
        accent: '96, 165, 250',
        lightSide: false,
        css: ['theme.css'],
      })),
      'my-ext/theme.css': enc.encode('html[data-theme="custom:my-ext"] { --bg: #0A0B0E; color: #FFFFFF; }'),
    });
    const extImported = importThemeZip(extZip);
    expect(extImported.rawExternalImport).toBe(true);
    expect(extImported.recipe.meta.id).toBe('my-ext');
    expect(extImported.recipe.meta.version).toBe('1.2.3');
    expect(extImported.recipe.palette.dark.bg).toBe('#0A0B0E');
    expect(extImported.recipe.advancedCss.dark).toContain('--bg: #0A0B0E');
  });
});

describe('Shareable URL hashes', () => {
  it('round-trips recipes losslessly through compressed #theme= hashes and rejects invalid hashes', () => {
    const recipe = getPresetCopy(3);
    recipe.meta.name = 'Gilden Archiv — Test';
    recipe.meta.locales = { de: { name: 'Gildenarchiv' }, ja: { name: 'ギルド記録庫' } };
    const hash = encodeShareHash(recipe);
    expect(hash.startsWith('#theme=')).toBe(true);
    expect(hash).toMatch(/^#theme=[A-Za-z0-9\-_]+$/);

    const decoded = decodeShareHash(hash);
    expect(decoded).not.toBeNull();
    expect(decoded?.meta.id).toBe(recipe.meta.id);
    expect(decoded?.meta.locales.ja?.name).toBe('ギルド記録庫');
    expect(decoded?.palette.dark.accent).toBe(recipe.palette.dark.accent);

    expect(decodeShareHash('')).toBeNull();
    expect(decodeShareHash('#other=abc')).toBeNull();
    expect(decodeShareHash('#theme=!!!not-valid!!!')).toBeNull();
    expect(decodeShareHash('#theme=eJxLTEoFAAKrAT4')).toBeNull();
  });
});

describe('External multi-asset .zip preservation', () => {
  const bundledFonts = loadBundledFonts();

  it('preserves images, fonts, sounds, locales, and LICENSE across external .zip re-export', () => {
    const fontBytes = bundledFonts['ShareTechMono-Regular.ttf'];
    const wavBytes = synthesizeSlotWav('tap', { mode: 'synth', preset: 'soft-wood', pitch: 1, decay: 0.25, volume: 0.6 });
    const extZip = zipSync({
      'ext-studio/theme.json': enc.encode(JSON.stringify({
        api: 1,
        id: 'ext-studio',
        name: 'External Studio',
        version: '2.0.0',
        author: 'External Author',
        license: 'SEE LICENSE',
        accent: '217, 138, 64',
        lightSide: true,
        lightBase: 'white',
        preview: 'images/preview.svg',
        css: ['theme.css'],
        lightCss: ['theme-light.css'],
        fonts: [{ family: 'Ext Mono', src: 'fonts/ext-mono.ttf', weight: '400', style: 'normal' }],
        sounds: { tap: 'sounds/tap.wav' },
        locales: ['de'],
      })),
      'ext-studio/theme.css': enc.encode('html[data-theme="custom:ext-studio"] { --bg: #11151C; --text: #EDF1F5; background-image: url("images/bg.svg"); }'),
      'ext-studio/theme-light.css': enc.encode('html[data-theme="custom:ext-studio"][data-theme-side="light"] { --bg: #ECE6DA; --text: #1F242B; }'),
      'ext-studio/images/bg.svg': enc.encode('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#11151C"/></svg>'),
      'ext-studio/images/preview.svg': enc.encode('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60"><rect width="100" height="60" fill="#11151C"/></svg>'),
      'ext-studio/fonts/ext-mono.ttf': fontBytes,
      'ext-studio/sounds/tap.wav': wavBytes,
      'ext-studio/locales/de.json': enc.encode(JSON.stringify({ name: 'Externes Studio' })),
      'ext-studio/LICENSE': enc.encode('Custom test license text'),
    });

    const imported = importThemeZip(extZip);
    expect(imported.rawExternalImport).toBe(true);
    expect(imported.recipe.meta.locales.de?.name).toBe('Externes Studio');
    expect(imported.recipe.palette.light.bg).toBe('#ECE6DA');

    const recompiled = compileThemePackageFiles(imported.recipe, imported.assets, bundledFonts, true);
    expect(recompiled.files['images/bg.svg']).toBeDefined();
    expect(recompiled.files['fonts/ext-mono.ttf']).toBeDefined();
    expect(recompiled.files['sounds/tap.wav']).toBeDefined();
    expect(recompiled.files['LICENSE']).toBeDefined();
    expect(recompiled.files['locales/de.json']).toBeDefined();

    const report = validateThemePackage(recompiled.files);
    expect(report.errors).toEqual([]);
    expect(report.warnings).toEqual([]);
    expect(report.ok).toBe(true);
  });

  it('imports real PhoneBox Atelier reference theme cleanly when present on disk', () => {
    const atelierDir = 'T:\\Dev\\phonebox\\docs\\examples\\themes\\atelier';
    if (!fs.existsSync(atelierDir)) return;

    const entries: Record<string, Uint8Array> = {};
    const walk = (dir: string, relBase: string) => {
      for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, item.name);
        const rel = relBase ? `${relBase}/${item.name}` : item.name;
        if (item.isDirectory()) walk(full, rel);
        else entries[`atelier/${rel}`] = new Uint8Array(fs.readFileSync(full));
      }
    };
    walk(atelierDir, '');
    const atelierZip = zipSync(entries);
    const imported = importThemeZip(atelierZip);
    expect(imported.recipe.meta.id).toBe('atelier');
    expect(imported.recipe.lightSide).toBe(true);

    const recompiled = compileThemePackageFiles(imported.recipe, imported.assets, bundledFonts, true);
    const report = validateThemePackage(recompiled.files);
    expect(report.errors).toEqual([]);
    expect(report.warnings).toEqual([]);
    expect(report.ok).toBe(true);
  });
});

describe('v0.3: Surprise Me generator & custom ornaments/markers', () => {
  const bundledFonts = loadBundledFonts();

  it('generates valid AA-contrast themes across 10 deterministic seeds', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const recipe = generateSurpriseRecipe(undefined, false, seed * 7919);
      const compiled = compileThemePackageFiles(recipe, {}, bundledFonts, true);
      expect(compiled.warnings).toEqual([]);
      const report = validateThemePackage(compiled.files);
      expect(report.errors).toEqual([]);
      expect(report.warnings).toEqual([]);
      expect(report.ok).toBe(true);
      expect(evaluatePaletteContrast(recipe.palette.dark).every((c) => c.level !== 'fail')).toBe(true);
      expect(evaluatePaletteContrast(recipe.palette.light).every((c) => c.level !== 'fail')).toBe(true);
    }
  });

  it('packages and round-trips custom corner ornament and dial marker SVGs', () => {
    const recipe = getPresetCopy(0);
    recipe.cards.ornament = 'custom';
    recipe.cards.customOrnamentAssetId = 'custom-corner-ornament';
    recipe.meters.dialMarker = 'custom';
    recipe.meters.customDialMarkerAssetId = 'custom-dial-marker';
    const cornerSvg = enc.encode('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M2 22V2h20" stroke="#2DD4BF" fill="none"/></svg>');
    const dialSvg = enc.encode('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><polygon points="8,1 15,8 8,15 1,8" fill="#2DD4BF"/></svg>');
    const assets = {
      'custom-corner-ornament': {
        id: 'custom-corner-ornament',
        name: 'my-corner.svg',
        path: 'images/corner-custom.svg',
        mime: 'image/svg+xml',
        bytes: cornerSvg,
        kind: 'image' as const,
      },
      'custom-dial-marker': {
        id: 'custom-dial-marker',
        name: 'my-marker.svg',
        path: 'images/dial-marker-custom.svg',
        mime: 'image/svg+xml',
        bytes: dialSvg,
        kind: 'image' as const,
      },
    };
    const compiled = compileThemePackageFiles(recipe, assets, bundledFonts, true);
    expect(compiled.files['images/corner-custom.svg']).toBeDefined();
    expect(compiled.files['images/dial-marker-custom.svg']).toBeDefined();
    const report = validateThemePackage(compiled.files);
    expect(report.ok).toBe(true);
    expect(report.errors).toEqual([]);

    const reimported = importThemeZip(exportThemeZip(compiled));
    expect(reimported.assets['custom-corner-ornament']?.path).toBe('images/corner-custom.svg');
    expect(reimported.assets['custom-dial-marker']?.path).toBe('images/dial-marker-custom.svg');
  });
});
