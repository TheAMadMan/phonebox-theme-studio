export const MAX_TOTAL_BYTES = 16 * 1024 * 1024;
export const MAX_FILES = 120;
export const MAX_MANIFEST_BYTES = 32 * 1024;
export const MAX_CSS_BYTES = 512 * 1024;
export const MAX_IMAGE_OR_FONT_BYTES = 4 * 1024 * 1024;
export const MAX_PREVIEW_BYTES = 256 * 1024;
export const MAX_SOUND_BYTES = 512 * 1024;
export const MAX_LOCALE_BYTES = 16 * 1024;
export const MAX_DEPTH = 4;

export interface ValidationIssue {
  code: string;
  detail?: string;
  file?: string;
}

export interface ValidationReport {
  ok: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  stats: {
    totalBytes: number;
    fileCount: number;
    maxTotalBytes: number;
    maxFiles: number;
  };
}

const ALLOWED_MANIFEST_FIELDS = new Set([
  'api', 'id', 'name', 'description', 'version', 'author', 'license', 'homepage', 'minPhoneBox',
  'accent', 'lightSide', 'lightBase', 'pagerFadeMs', 'preview',
  'css', 'lightCss', 'fonts', 'sounds', 'locales',
]);

const ALLOWED_FONT_FIELDS = new Set(['family', 'src', 'weight', 'style']);
const VALID_SOUND_SLOTS = new Set(['tap', 'page', 'finish', 'approval', 'notify']);

const VALID_ID_RE = /^[a-z0-9][a-z0-9-]{1,39}$/;
const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const ACCENT_RE = /^\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*$/;
const UNSAFE_SVG_RE = /<script\b|<foreignObject\b|\bon[a-z]+\s*=|javascript:|(?:href|xlink:href)\s*=\s*['"]?\s*(?:https?:|\/\/|file:|javascript:)/i;
const EXTERNAL_SCHEME_RE = /^[A-Za-z][A-Za-z0-9+.-]*:/;

const IMAGE_ARG_FUNCS = new Set(['image', 'image-set', '-webkit-image-set', 'cross-fade', '-webkit-cross-fade']);
const ALLOWED_IN_IMAGE_FUNCS = new Set([
  ...IMAGE_ARG_FUNCS,
  'type',
  'linear-gradient', 'repeating-linear-gradient', '-webkit-linear-gradient',
  'radial-gradient', 'repeating-radial-gradient', '-webkit-radial-gradient',
  'conic-gradient', 'repeating-conic-gradient',
  'rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch',
  'color', 'color-mix', 'light-dark',
  'calc', 'min', 'max', 'clamp',
]);

const dec = new TextDecoder('utf-8', { fatal: true });

function extOf(path: string): string {
  const dot = path.lastIndexOf('.');
  return dot >= 0 ? path.slice(dot).toLowerCase() : '';
}

function startsWith(bytes: Uint8Array, sig: number[]): boolean {
  if (bytes.length < sig.length) return false;
  for (let i = 0; i < sig.length; i++) if (bytes[i] !== sig[i]) return false;
  return true;
}

function asciiAt(bytes: Uint8Array, offset: number, str: string): boolean {
  if (bytes.length < offset + str.length) return false;
  for (let i = 0; i < str.length; i++) if (bytes[offset + i] !== str.charCodeAt(i)) return false;
  return true;
}

function checkMagicBytes(path: string, bytes: Uint8Array): boolean {
  const ext = extOf(path);
  if (bytes.length === 0) return false;
  switch (ext) {
    case '.png':
      return startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case '.jpg':
    case '.jpeg':
      return startsWith(bytes, [0xff, 0xd8, 0xff]);
    case '.webp':
      return asciiAt(bytes, 0, 'RIFF') && asciiAt(bytes, 8, 'WEBP');
    case '.svg': {
      try {
        const text = dec.decode(bytes);
        return /^\s*(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)*<svg[\s>]/i.test(text) && !UNSAFE_SVG_RE.test(text);
      } catch {
        return false;
      }
    }
    case '.woff2':
      return asciiAt(bytes, 0, 'wOF2');
    case '.ttf':
      return startsWith(bytes, [0x00, 0x01, 0x00, 0x00]) || asciiAt(bytes, 0, 'true') || asciiAt(bytes, 0, 'typ1');
    case '.otf':
      return asciiAt(bytes, 0, 'OTTO');
    case '.wav':
      return asciiAt(bytes, 0, 'RIFF') && asciiAt(bytes, 8, 'WAVE');
    case '.ogg':
      return asciiAt(bytes, 0, 'OggS');
    case '.mp3':
      return asciiAt(bytes, 0, 'ID3') || (bytes.length >= 2 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
    default:
      return true;
  }
}

function isHexDigit(ch: string): boolean {
  return /^[0-9a-fA-F]$/.test(ch);
}

function readCssEscape(s: string, state: { i: number }): string {
  state.i++; // skip '\\'
  if (state.i >= s.length) return '';
  if (isHexDigit(s[state.i])) {
    let val = 0;
    let count = 0;
    while (state.i < s.length && count < 6 && isHexDigit(s[state.i])) {
      val = (val << 4) + parseInt(s[state.i++], 16);
      count++;
    }
    if (state.i < s.length && (s[state.i] === ' ' || s[state.i] === '\t' || s[state.i] === '\n' || s[state.i] === '\f')) {
      state.i++;
    } else if (state.i + 1 < s.length && s[state.i] === '\r' && s[state.i + 1] === '\n') {
      state.i += 2;
    } else if (state.i < s.length && s[state.i] === '\r') {
      state.i++;
    }
    return val > 0 && val <= 0x10ffff ? String.fromCodePoint(val) : '\ufffd';
  }
  return s[state.i++];
}

function isIdentStart(c: string, s: string, i: number): boolean {
  return /[A-Za-z_-]/.test(c) || c.charCodeAt(0) >= 0x80 || (c === '\\' && i + 1 < s.length && s[i + 1] !== '\n' && s[i + 1] !== '\r');
}

function isIdentChar(c: string, s: string, i: number): boolean {
  return /[A-Za-z0-9_-]/.test(c) || c.charCodeAt(0) >= 0x80 || (c === '\\' && i + 1 < s.length && s[i + 1] !== '\n' && s[i + 1] !== '\r');
}

function readIdent(s: string, state: { i: number }): string {
  let out = '';
  while (state.i < s.length && isIdentChar(s[state.i], s, state.i)) {
    if (s[state.i] === '\\') out += readCssEscape(s, state);
    else out += s[state.i++];
  }
  return out;
}

function readStringBody(s: string, state: { i: number }, quote: string): string | null {
  let out = '';
  while (state.i < s.length) {
    const c = s[state.i];
    if (c === quote) {
      state.i++;
      return out;
    }
    if (c === '\n' || c === '\r' || c === '\f') return null;
    if (c === '\\') {
      if (state.i + 1 < s.length && s[state.i + 1] === '\n') { state.i += 2; continue; }
      if (state.i + 2 < s.length && s[state.i + 1] === '\r' && s[state.i + 2] === '\n') { state.i += 3; continue; }
      if (state.i + 1 < s.length && s[state.i + 1] === '\r') { state.i += 2; continue; }
      out += readCssEscape(s, state);
      continue;
    }
    out += c;
    state.i++;
  }
  return null;
}

function resolveRelative(baseDir: string, target: string): string | null {
  if (target.startsWith('/') || target.includes('\\') || target.includes(':')) return null;
  const parts = baseDir ? baseDir.split('/').filter(Boolean) : [];
  for (const seg of target.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (parts.length === 0) return null;
      parts.pop();
    } else {
      parts.push(seg);
    }
  }
  return parts.length ? parts.join('/') : null;
}

function checkUrl(
  cssPath: string,
  baseDir: string,
  target: string,
  files: Record<string, Uint8Array>,
  errors: ValidationIssue[],
): void {
  const t = target.trim();
  if (!t || t.startsWith('#')) return;
  if (t.toLowerCase().startsWith('data:')) {
    const lower = t.toLowerCase();
    const ok =
      lower.startsWith('data:image/png;') ||
      lower.startsWith('data:image/webp;') ||
      lower.startsWith('data:image/jpeg;') ||
      lower.startsWith('data:image/svg+xml');
    if (!ok) {
      errors.push({ code: 'theme.cssExternalUrl', detail: t.slice(0, 64), file: cssPath });
      return;
    }
    if (lower.startsWith('data:image/svg+xml')) {
      const comma = t.indexOf(',');
      if (comma < 0) {
        errors.push({ code: 'package.badAsset', detail: 'Malformed SVG data URI', file: cssPath });
        return;
      }
      try {
        const meta = lower.slice(0, comma);
        const payload = t.slice(comma + 1);
        const decoded = meta.includes(';base64')
          ? atob(payload)
          : decodeURIComponent(payload);
        if (UNSAFE_SVG_RE.test(decoded)) {
          errors.push({ code: 'package.badAsset', detail: 'Unsafe SVG data URI', file: cssPath });
        }
      } catch {
        errors.push({ code: 'package.badAsset', detail: 'Invalid SVG data URI encoding', file: cssPath });
      }
    }
    return;
  }
  if (t.startsWith('//') || EXTERNAL_SCHEME_RE.test(t)) {
    errors.push({ code: 'theme.cssExternalUrl', detail: t.slice(0, 64), file: cssPath });
    return;
  }
  const clean = t.split('#')[0].split('?')[0];
  const resolved = resolveRelative(baseDir, clean);
  if (!resolved || !(resolved in files)) {
    errors.push({ code: 'theme.missingAsset', detail: t.slice(0, 64), file: cssPath });
  }
}

export function lintCssText(
  cssPath: string,
  cssText: string,
  files: Record<string, Uint8Array>,
): { errors: ValidationIssue[]; warnings: ValidationIssue[] } {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const slash = cssPath.lastIndexOf('/');
  const baseDir = slash >= 0 ? cssPath.slice(0, slash) : '';
  const state = { i: 0 };
  const funcStack: string[] = [];
  let imageFuncDepth = 0;
  let codeOnly = '';

  while (state.i < cssText.length) {
    const c = cssText[state.i];
    if (c === '/' && cssText[state.i + 1] === '*') {
      const end = cssText.indexOf('*/', state.i + 2);
      const stop = end < 0 ? cssText.length : end + 2;
      codeOnly += ' ';
      state.i = stop;
      continue;
    }
    if (c === '"' || c === "'") {
      if (funcStack.length > 0 && IMAGE_ARG_FUNCS.has(funcStack[funcStack.length - 1])) {
        state.i++;
        const inner = readStringBody(cssText, state, c);
        if (inner === null) {
          errors.push({ code: 'theme.cssExternalUrl', detail: 'Unclosed CSS string', file: cssPath });
          return { errors, warnings };
        }
        checkUrl(cssPath, baseDir, inner, files, errors);
        continue;
      }
      state.i++;
      while (state.i < cssText.length) {
        if (cssText[state.i] === '\\') {
          if (cssText[state.i + 1] === '\r' && cssText[state.i + 2] === '\n') state.i += 3;
          else state.i += 2;
          continue;
        }
        if (cssText[state.i] === c) { state.i++; break; }
        if (cssText[state.i] === '\n' || cssText[state.i] === '\r' || cssText[state.i] === '\f') break;
        state.i++;
      }
      codeOnly += ' ';
      continue;
    }
    if (c === '@') {
      state.i++;
      const ident = readIdent(cssText, state);
      if (ident.toLowerCase() === 'import') {
        errors.push({ code: 'theme.cssImport', detail: '@import is forbidden', file: cssPath });
      }
      codeOnly += '@' + ident;
      continue;
    }
    if (isIdentStart(c, cssText, state.i)) {
      const ident = readIdent(cssText, state);
      const lowered = ident.toLowerCase();
      if (cssText[state.i] === '(' && (lowered === 'url' || lowered === 'src')) {
        state.i++; // skip '('
        while (state.i < cssText.length && /\s/.test(cssText[state.i])) state.i++;
        let inner: string | null = '';
        if (cssText[state.i] === '"' || cssText[state.i] === "'") {
          const q = cssText[state.i++];
          inner = readStringBody(cssText, state, q);
          while (state.i < cssText.length && /\s/.test(cssText[state.i])) state.i++;
        } else {
          while (state.i < cssText.length && cssText[state.i] !== ')') {
            if (cssText[state.i] === '\\') inner += readCssEscape(cssText, state);
            else inner += cssText[state.i++];
          }
        }
        if (inner === null || cssText[state.i] !== ')') {
          errors.push({ code: 'theme.cssExternalUrl', detail: 'Malformed url()', file: cssPath });
          return { errors, warnings };
        }
        state.i++; // skip ')'
        checkUrl(cssPath, baseDir, inner, files, errors);
        codeOnly += `${lowered}()`;
        continue;
      }
      if (cssText[state.i] === '(') {
        if (imageFuncDepth > 0 && !ALLOWED_IN_IMAGE_FUNCS.has(lowered)) {
          errors.push({ code: 'theme.cssExternalUrl', detail: `Disallowed ${lowered}() inside image function`, file: cssPath });
        }
        funcStack.push(lowered);
        if (IMAGE_ARG_FUNCS.has(lowered)) imageFuncDepth++;
        state.i++;
        codeOnly += lowered + '(';
        continue;
      }
      codeOnly += ident;
      continue;
    }
    if (c === '(') {
      funcStack.push('');
      state.i++;
      codeOnly += c;
      continue;
    }
    if (c === ')') {
      if (funcStack.length > 0 && IMAGE_ARG_FUNCS.has(funcStack.pop()!)) imageFuncDepth--;
      state.i++;
      codeOnly += c;
      continue;
    }
    codeOnly += c;
    state.i++;
  }

  if (codeOnly.includes(':is(')) warnings.push({ code: 'chromium80.is', detail: 'Avoid :is() for Chromium 80', file: cssPath });
  if (codeOnly.includes(':where(')) warnings.push({ code: 'chromium80.where', detail: 'Avoid :where() for Chromium 80', file: cssPath });
  if (codeOnly.includes(':has(')) warnings.push({ code: 'chromium80.has', detail: 'Avoid :has() for Chromium 80', file: cssPath });
  if (/(?:^|[\s;{])inset(?:-(?:inline|block))?(?:-(?:start|end))?\s*:/i.test(codeOnly)) {
    warnings.push({ code: 'chromium80.inset', detail: 'Avoid inset shorthand for Chromium 80', file: cssPath });
  }
  if (/:not\([^)]*,[^)]*\)/.test(codeOnly)) {
    warnings.push({ code: 'chromium80.notList', detail: 'Avoid selector-list :not(a, b) for Chromium 80', file: cssPath });
  }

  return { errors, warnings };
}

export function validateThemePackage(files: Record<string, Uint8Array>): ValidationReport {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const entries = Object.entries(files);
  const totalBytes = entries.reduce((sum, [, b]) => sum + b.length, 0);

  if (entries.length > MAX_FILES) {
    errors.push({ code: 'package.tooManyFiles', detail: `${entries.length} / ${MAX_FILES} files` });
  }
  if (totalBytes > MAX_TOTAL_BYTES) {
    errors.push({ code: 'package.tooLarge', detail: `${(totalBytes / (1024 * 1024)).toFixed(2)} MB / 16 MB` });
  }

  for (const [path, bytes] of entries) {
    const parts = path.split('/');
    if (parts.length > MAX_DEPTH || path.startsWith('/') || path.includes('..') || path.includes('\\')) {
      errors.push({ code: 'package.badName', detail: path, file: path });
      continue;
    }
    const ext = extOf(path);
    if (['.png', '.jpg', '.jpeg', '.webp', '.svg', '.woff2', '.ttf', '.otf'].includes(ext)) {
      if (bytes.length > MAX_IMAGE_OR_FONT_BYTES) {
        errors.push({ code: 'package.fileTooLarge', detail: 'Exceeds 4 MB cap', file: path });
      }
      if (!checkMagicBytes(path, bytes)) {
        errors.push({ code: 'package.badAsset', detail: `Invalid ${ext} file`, file: path });
      }
    } else if (['.wav', '.ogg', '.mp3'].includes(ext)) {
      if (bytes.length > MAX_SOUND_BYTES) {
        errors.push({ code: 'package.fileTooLarge', detail: 'Exceeds 512 KB cap', file: path });
      }
      if (!checkMagicBytes(path, bytes)) {
        errors.push({ code: 'package.badAsset', detail: `Invalid ${ext} file`, file: path });
      }
    } else if (ext === '.css' && bytes.length > MAX_CSS_BYTES) {
      errors.push({ code: 'package.fileTooLarge', detail: 'Exceeds 512 KB cap', file: path });
    }
  }

  const manifestBytes = files['theme.json'];
  if (!manifestBytes) {
    errors.push({ code: 'manifest.missing', detail: 'theme.json is required' });
    return { ok: false, errors, warnings, stats: { totalBytes, fileCount: entries.length, maxTotalBytes: MAX_TOTAL_BYTES, maxFiles: MAX_FILES } };
  }
  if (manifestBytes.length > MAX_MANIFEST_BYTES) {
    errors.push({ code: 'package.fileTooLarge', detail: 'theme.json exceeds 32 KB', file: 'theme.json' });
  }

  let manifest: Record<string, unknown>;
  try {
    const parsed = JSON.parse(dec.decode(manifestBytes));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      errors.push({ code: 'manifest.notObject', file: 'theme.json' });
      return { ok: false, errors, warnings, stats: { totalBytes, fileCount: entries.length, maxTotalBytes: MAX_TOTAL_BYTES, maxFiles: MAX_FILES } };
    }
    manifest = parsed as Record<string, unknown>;
  } catch {
    errors.push({ code: 'manifest.badJson', detail: 'Invalid UTF-8 JSON', file: 'theme.json' });
    return { ok: false, errors, warnings, stats: { totalBytes, fileCount: entries.length, maxTotalBytes: MAX_TOTAL_BYTES, maxFiles: MAX_FILES } };
  }

  for (const key of Object.keys(manifest)) {
    if (!ALLOWED_MANIFEST_FIELDS.has(key)) {
      errors.push({ code: 'manifest.unknownField', detail: key, file: 'theme.json' });
    }
  }

  if (manifest.api !== 1) errors.push({ code: 'manifest.badField', detail: 'api must be 1', file: 'theme.json' });
  if (typeof manifest.id !== 'string' || !VALID_ID_RE.test(manifest.id)) {
    errors.push({ code: 'manifest.badField', detail: 'id must be 2–40 lowercase letters, digits, or -', file: 'theme.json' });
  }
  if (typeof manifest.name !== 'string' || !manifest.name.trim() || manifest.name.length > 40) {
    errors.push({ code: 'manifest.badField', detail: 'name is required (1–40 chars)', file: 'theme.json' });
  }
  if (typeof manifest.version !== 'string' || !SEMVER_RE.test(manifest.version)) {
    errors.push({ code: 'manifest.badField', detail: 'version must be SemVer (e.g. 1.0.0)', file: 'theme.json' });
  }
  if (typeof manifest.author !== 'string' || !manifest.author.trim() || manifest.author.length > 80) {
    errors.push({ code: 'manifest.badField', detail: 'author is required (1–80 chars)', file: 'theme.json' });
  }
  if (typeof manifest.license !== 'string' || !manifest.license.trim() || manifest.license.length > 80) {
    errors.push({ code: 'manifest.badField', detail: 'license is required', file: 'theme.json' });
  }
  if (manifest.accent !== undefined) {
    const m = typeof manifest.accent === 'string' ? ACCENT_RE.exec(manifest.accent) : null;
    if (!m || Number(m[1]) > 255 || Number(m[2]) > 255 || Number(m[3]) > 255) {
      errors.push({ code: 'manifest.badField', detail: 'accent must be "R, G, B" (0–255)', file: 'theme.json' });
    }
  }
  if (manifest.pagerFadeMs !== undefined) {
    if (typeof manifest.pagerFadeMs !== 'number' || !Number.isInteger(manifest.pagerFadeMs) || manifest.pagerFadeMs < 0 || manifest.pagerFadeMs > 1000) {
      errors.push({ code: 'manifest.badField', detail: 'pagerFadeMs must be integer 0–1000', file: 'theme.json' });
    }
  }
  if (typeof manifest.preview === 'string') {
    const pb = files[manifest.preview];
    if (!pb) errors.push({ code: 'theme.missingAsset', detail: manifest.preview, file: 'theme.json' });
    else if (pb.length > MAX_PREVIEW_BYTES) errors.push({ code: 'package.fileTooLarge', detail: 'preview exceeds 256 KB', file: manifest.preview });
  }

  const cssList = Array.isArray(manifest.css) ? manifest.css.filter((x): x is string => typeof x === 'string') : [];
  if (cssList.length === 0) errors.push({ code: 'manifest.badField', detail: 'css[] must be non-empty', file: 'theme.json' });
  const lightCssList = Array.isArray(manifest.lightCss) ? manifest.lightCss.filter((x): x is string => typeof x === 'string') : [];

  for (const cssPath of [...cssList, ...lightCssList]) {
    const cb = files[cssPath];
    if (!cb) {
      errors.push({ code: 'theme.missingAsset', detail: cssPath, file: 'theme.json' });
      continue;
    }
    try {
      const lint = lintCssText(cssPath, dec.decode(cb), files);
      errors.push(...lint.errors);
      warnings.push(...lint.warnings);
    } catch {
      errors.push({ code: 'package.badAsset', detail: 'Invalid UTF-8 CSS', file: cssPath });
    }
  }

  if (Array.isArray(manifest.fonts)) {
    for (const f of manifest.fonts) {
      if (!f || typeof f !== 'object') continue;
      const fo = f as Record<string, unknown>;
      for (const k of Object.keys(fo)) {
        if (!ALLOWED_FONT_FIELDS.has(k)) errors.push({ code: 'manifest.unknownField', detail: `fonts.${k}`, file: 'theme.json' });
      }
      if (typeof fo.src !== 'string' || !files[fo.src]) {
        errors.push({ code: 'theme.missingAsset', detail: String(fo.src || 'font'), file: 'theme.json' });
      }
    }
  }

  if (manifest.sounds && typeof manifest.sounds === 'object' && !Array.isArray(manifest.sounds)) {
    for (const [slot, path] of Object.entries(manifest.sounds as Record<string, unknown>)) {
      if (!VALID_SOUND_SLOTS.has(slot)) {
        errors.push({ code: 'manifest.badField', detail: `sounds.${slot}`, file: 'theme.json' });
      } else if (typeof path !== 'string' || !files[path]) {
        errors.push({ code: 'theme.missingAsset', detail: String(path), file: 'theme.json' });
      }
    }
  }

  if (Array.isArray(manifest.locales)) {
    for (const code of manifest.locales) {
      if (typeof code !== 'string') continue;
      const lp = `locales/${code}.json`;
      const lb = files[lp];
      if (!lb) errors.push({ code: 'theme.missingAsset', detail: lp, file: 'theme.json' });
      else if (lb.length > MAX_LOCALE_BYTES) errors.push({ code: 'package.fileTooLarge', detail: 'locale exceeds 16 KB', file: lp });
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats: {
      totalBytes,
      fileCount: entries.length,
      maxTotalBytes: MAX_TOTAL_BYTES,
      maxFiles: MAX_FILES,
    },
  };
}
