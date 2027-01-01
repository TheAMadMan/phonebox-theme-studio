import fs from 'node:fs';
import path from 'node:path';
import { zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { compileThemePackageFiles } from '../compileCss';
import { autoFixContrast, evaluatePaletteContrast, generateHarmoniousPalette } from '../contrast';
import { STARTER_PRESETS, getPresetCopy } from '../presets';
import { SOUND_SLOTS } from '../recipe';
import { SYNTH_PRESETS, synthesizeSlotWav } from '../soundSynth';
import { lintCssText, validateThemePackage } from '../validatePackage';
import { exportThemeZip, importThemeZip } from '../zipIO';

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
