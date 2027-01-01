import { deflateSync, inflateSync } from 'fflate';
import { ThemeRecipe } from './recipe';

const SHARE_PREFIX = '#theme=';
const enc = new TextEncoder();
const dec = new TextDecoder('utf-8', { fatal: true });

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  const bin = atob(normalized + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function encodeShareHash(recipe: ThemeRecipe): string {
  const json = JSON.stringify(recipe);
  const compressed = deflateSync(enc.encode(json), { level: 6 });
  return SHARE_PREFIX + bytesToBase64Url(compressed);
}

export function decodeShareHash(hash: string): ThemeRecipe | null {
  if (!hash || !hash.startsWith(SHARE_PREFIX)) return null;
  const payload = hash.slice(SHARE_PREFIX.length).trim();
  if (!payload || !/^[A-Za-z0-9\-_]+$/.test(payload)) return null;
  try {
    const raw = inflateSync(base64UrlToBytes(payload));
    const parsed = JSON.parse(dec.decode(raw)) as Partial<ThemeRecipe>;
    if (
      !parsed ||
      parsed.studioVersion !== 1 ||
      !parsed.meta ||
      typeof parsed.meta.id !== 'string' ||
      typeof parsed.meta.name !== 'string' ||
      !parsed.palette ||
      !parsed.palette.dark ||
      !parsed.palette.light
    ) {
      return null;
    }
    return parsed as ThemeRecipe;
  } catch {
    return null;
  }
}

export function buildShareUrl(recipe: ThemeRecipe): string {
  return window.location.origin + window.location.pathname + encodeShareHash(recipe);
}
