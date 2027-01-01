import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CompiledPackage } from '../engine/compileCss';
import { ThemeRecipe } from '../engine/recipe';
import { PHONEBOX_BASE_CSS } from './phoneboxBaseCss';
import { PreviewPage, PreviewQaState, PreviewSideMode, StudioTab, VIEWPORT_SIZES } from './studioTypes';

interface PreviewCanvasProps {
  recipe: ThemeRecipe;
  compiled: CompiledPackage;
  activePage: PreviewPage;
  sideMode: PreviewSideMode;
  qa: PreviewQaState;
  onSelectTab: (tab: StudioTab) => void;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function mimeForPath(path: string): string {
  const lower = path.toLowerCase();
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.woff2')) return 'font/woff2';
  if (lower.endsWith('.ttf')) return 'font/ttf';
  if (lower.endsWith('.otf')) return 'font/otf';
  return 'application/octet-stream';
}

function buildFontFaceCss(compiled: CompiledPackage, blobUrls: Map<string, string>): string {
  const fonts = compiled.manifest.fonts || [];
  return fonts
    .map((f) => {
      const url = blobUrls.get(f.src);
      if (!url) return '';
      const fmt = f.src.toLowerCase().endsWith('.woff2')
        ? 'woff2'
        : f.src.toLowerCase().endsWith('.otf')
          ? 'opentype'
          : 'truetype';
      return `@font-face { font-family: "${f.family}"; src: url("${url}") format("${fmt}"); font-display: swap;${f.weight ? ` font-weight: ${f.weight};` : ''}${f.style ? ` font-style: ${f.style};` : ''} }`;
    })
    .filter(Boolean)
    .join('\n');
}

function buildPreviewHtml(page: PreviewPage, qa: PreviewQaState): string {
  const load = Math.max(0, Math.min(100, Math.round(qa.metricLoad)));
  const warnColor = load >= 85 ? 'var(--err)' : load >= 65 ? 'var(--warn)' : 'var(--ok)';
  const gpuLoad = Math.min(100, Math.max(8, load - 12));
  const ramLoad = Math.min(100, Math.max(18, load + 6));
  const dialCirc = 2 * Math.PI * 30;
  const dialOffset = (dialCirc * (1 - load / 100)).toFixed(1);
  const ramOffset = (dialCirc * (1 - ramLoad / 100)).toFixed(1);
  const glassAttr = qa.showGlass ? ' data-widget-surface="glass"' : '';

  let content = '';
  if (page === 'home') {
    content = `
      <div class="w card" data-studio-target="typography" style="grid-column: 1 / 8; grid-row: 1 / 4;">
        <div class="w-title"><span>Desk Clock</span><span>MON · 01 JAN</span></div>
        <div class="clock-box">
          <div class="clock">14<span class="colon">:</span>38</div>
          <div class="date">Studio Preview · Desk Panel</div>
        </div>
      </div>
      <div class="w card w-stat" data-studio-target="colors" style="grid-column: 8 / 13; grid-row: 1 / 4; --c: var(--info);"${glassAttr}>
        <div class="w-title"><span class="t-label">Weather</span><span>Clear</span></div>
        <div class="stat-row">
          <div class="t-val"><b>21°</b></div>
          <div class="t-sub">H 23° · L 14°</div>
        </div>
        <div class="t-sub" style="margin-top:6px;">Humidity 46% · Wind 6 km/h</div>
      </div>
      <div class="w card w-media" data-studio-target="meters" style="grid-column: 1 / 13; grid-row: 4 / 7;">
        <div class="media-body">
          <div class="art-wrap">PB</div>
          <div class="media-info">
            <div class="m-app">NOW PLAYING</div>
            <div class="m-title">Midnight Workshop Session</div>
            <div class="m-artist">PhoneBox Ambient Collective</div>
            <div class="bar" tabindex="0"><div class="fill"></div></div>
          </div>
          <div class="media-ctrls">
            <button class="ic" type="button">◄</button>
            <button class="ic play" type="button">❚❚</button>
            <button class="ic" type="button">►</button>
          </div>
        </div>
      </div>`;
  } else if (page === 'system') {
    content = `
      <div class="w card w-meters" data-studio-target="meters" style="grid-column: 1 / 7; grid-row: 1 / 4;">
        <div class="w-title"><span>System Meters</span><span>Live Load ${load}%</span></div>
        <div class="meter">
          <div class="m-row"><span>CPU</span><span>${load}%</span></div>
          <div class="track"><i style="width:${load}%;background:${warnColor}"></i></div>
        </div>
        <div class="meter">
          <div class="m-row"><span>GPU</span><span>${gpuLoad}%</span></div>
          <div class="track"><i style="width:${gpuLoad}%"></i></div>
        </div>
        <div class="meter" style="margin-bottom:0">
          <div class="m-row"><span>RAM</span><span>${ramLoad}%</span></div>
          <div class="track"><i style="width:${ramLoad}%"></i></div>
        </div>
      </div>
      <div class="w card" data-studio-target="meters" style="grid-column: 7 / 13; grid-row: 1 / 4;"${glassAttr}>
        <div class="w-title"><span>Radial Dials</span><span>API 1</span></div>
        <div class="dial-row">
          <div class="g-dial">
            <svg viewBox="0 0 72 72">
              <circle class="bg" cx="36" cy="36" r="30"/>
              <circle class="fg" cx="36" cy="36" r="30" stroke-dasharray="${dialCirc.toFixed(1)}" stroke-dashoffset="${dialOffset}" style="stroke:${warnColor}"/>
            </svg>
            <div class="dial-center"><span class="g-val">${load}%</span><span class="g-label">CPU</span></div>
          </div>
          <div class="q-dial">
            <svg viewBox="0 0 72 72">
              <circle class="bg" cx="36" cy="36" r="30"/>
              <circle class="fg" cx="36" cy="36" r="30" stroke-dasharray="${dialCirc.toFixed(1)}" stroke-dashoffset="${ramOffset}"/>
            </svg>
            <div class="dial-center"><span class="g-val">${ramLoad}%</span><span class="g-label">RAM</span></div>
          </div>
        </div>
      </div>
      <div class="w w-quotas" data-studio-target="cards" style="grid-column: 1 / 8; grid-row: 4 / 7;"${glassAttr}>
        <div class="q-card">
          <div class="q-head"><span class="q-name">Session Quota</span><span class="q-plan">PRO</span></div>
          <div class="q-pct">${load}%</div>
          <div class="qr-bar-track"><i class="qr-bar-fill" style="width:${load}%;background:${warnColor}"></i></div>
        </div>
        <div class="q-card">
          <div class="q-head"><span class="q-name">Weekly Pool</span><span class="q-plan">MAX</span></div>
          <div class="q-pct">${gpuLoad}%</div>
          <div class="qr-bar-track"><i class="qr-bar-fill" style="width:${gpuLoad}%;background:${gpuLoad >= 85 ? 'var(--err)' : gpuLoad >= 65 ? 'var(--warn)' : 'var(--ok)'}"></i></div>
        </div>
      </div>
      <div class="w proc-list" data-studio-target="cards" style="grid-column: 8 / 13; grid-row: 4 / 7;">
        <div class="proc"><span>PhoneBoxAgent</span><span class="tabular-nums">1.2%</span></div>
        <div class="proc"><span>Code Studio</span><span class="tabular-nums">${Math.max(4, Math.round(load * 0.45))}%</span></div>
        <div class="proc"><span>Browser Tab</span><span class="tabular-nums">8.4%</span></div>
      </div>`;
  } else if (page === 'sessions') {
    content = `
      <div class="w card" data-studio-target="cards" style="grid-column: 1 / 13; grid-row: 1 / 7;">
        <div class="w-title"><span>AI Coding Sessions</span><span class="s-count"><b>3</b> active</span></div>
        <div class="sess-list">
          <div class="sess busy">
            <span class="st"></span>
            <div class="s-meta">
              <div class="s-name">theme-studio-ui</div>
              <div class="s-sub">Streaming live preview renderer and panel controls…</div>
            </div>
            <span class="s-count">Running</span>
          </div>
          <div class="sess">
            <span class="st"></span>
            <div class="s-meta">
              <div class="s-name">docs-audit</div>
              <div class="s-sub">Idle — ready for next prompt</div>
            </div>
            <span class="s-count">Ready</span>
          </div>
          <div class="sess waiting" data-studio-target="meters">
            <span class="st"></span>
            <div class="s-meta">
              <div class="s-name">release-checks</div>
              <div class="s-sub">Waiting for permission: run test suite</div>
            </div>
            <button class="pb main" type="button">Review</button>
          </div>
        </div>
      </div>`;
  } else if (page === 'deck') {
    content = `
      <div class="w card" data-studio-target="meters" style="grid-column: 1 / 8; grid-row: 1 / 7;"${glassAttr}>
        <div class="w-title"><span>Shortcut Deck</span><span>Page 4</span></div>
        <div class="keys-grid">
          <button class="key toggle on" type="button"><span class="k-label">Focus</span></button>
          <button class="key" type="button"><span class="k-label">Terminal</span></button>
          <button class="key" type="button"><span class="k-label">Mute Mic</span></button>
          <button class="key" type="button"><span class="k-label">Screenshot</span></button>
          <button class="key" type="button"><span class="k-label">Lights</span></button>
          <button class="key" type="button"><span class="k-label">Build</span></button>
        </div>
      </div>
      <div class="w card" data-studio-target="meters" style="grid-column: 8 / 13; grid-row: 1 / 7;">
        <div class="w-title"><span>Audio &amp; Controls</span><span>Master</span></div>
        <div class="deck-channel">
          <div style="display:flex;justify-content:space-between;"><span class="k-label">Master Volume</span><span class="deck-value">${load}%</span></div>
          <input type="range" min="0" max="100" value="${load}" style="--p:${load}%" />
          <div class="deck-row" style="margin-top:8px;">
            <button class="deck-button selected" type="button">Desk</button>
            <button class="deck-button" type="button">Headset</button>
          </div>
          <div class="deck-row">
            <button class="pb" type="button">Prev</button>
            <button class="pb main" type="button">Play</button>
            <button class="pb" type="button">Next</button>
          </div>
        </div>
      </div>`;
  } else {
    const nozzle = Math.round(185 + load * 0.45);
    const bed = Math.round(50 + load * 0.15);
    content = `
      <div class="w card" data-studio-target="typography" style="grid-column: 1 / 7; grid-row: 1 / 4;">
        <div class="w-title"><span>Calendar · Next Up</span><span>3 events</span></div>
        <div class="agenda-list">
          <div class="agenda-item"><span class="agenda-title">Theme Review Sync</span><span class="chip">15:00</span></div>
          <div class="agenda-item"><span class="agenda-title">Print Bed Check</span><span class="chip">16:30</span></div>
          <div class="agenda-item"><span class="agenda-title">Ship Release v0.2</span><span class="chip">18:00</span></div>
        </div>
      </div>
      <div class="w card" data-studio-target="colors" style="grid-column: 7 / 13; grid-row: 1 / 4;"${glassAttr}>
        <div class="w-title"><span>Watchlist</span><span>LIVE</span></div>
        <div class="ticker-list">
          <div class="ticker-row"><span class="ticker-sym">ACME</span><span class="ticker-val">184.20</span><span class="ticker-delta up">+2.4%</span></div>
          <div class="ticker-row"><span class="ticker-sym">NVX</span><span class="ticker-val">92.65</span><span class="ticker-delta down">-0.8%</span></div>
          <div class="ticker-row"><span class="ticker-sym">BTC</span><span class="ticker-val">94,120</span><span class="ticker-delta up">+1.6%</span></div>
        </div>
      </div>
      <div class="w card" data-studio-target="meters" style="grid-column: 1 / 7; grid-row: 4 / 7;">
        <div class="w-title"><span>3D Printer · CoreXY</span><span>Printing</span></div>
        <div class="meter" style="margin-top:4px;margin-bottom:4px;">
          <div class="m-row"><span>desk-stand-v3.gcode</span><span>${load}%</span></div>
          <div class="track"><i style="width:${load}%;background:${warnColor}"></i></div>
        </div>
        <div class="printer-meta">
          <span class="chip">Nozzle ${nozzle}°C</span>
          <span class="chip">Bed ${bed}°C</span>
          <span class="chip">ETA ${Math.max(4, Math.round((100 - load) * 1.4))}m</span>
        </div>
      </div>
      <div class="w card" data-studio-target="cards" style="grid-column: 7 / 13; grid-row: 4 / 7;">
        <div class="w-title"><span>Desk Notes</span><span>Contrast</span></div>
        <p class="note-body">Primary body text should remain crisp at desk distance in both dark and daylight setups.</p>
        <div class="note-sub">Muted label · Secondary hierarchy sample</div>
        <div class="note-dim">Dim caption · Subtle footer reference</div>
      </div>`;
  }

  const approval = qa.showApproval
    ? `<div id="approval" data-studio-target="colors">
        <div class="ap-card">
          <div class="ap-tool">Permission Request · Shell Command</div>
          <div class="ap-detail">npm test &amp;&amp; npm run build</div>
          <div class="ap-risk">Review command scope before approving on this desk panel.</div>
          <div class="ap-actions">
            <button class="ap-btn deny" type="button">Deny</button>
            <button class="ap-btn allow" type="button">Allow</button>
          </div>
        </div>
      </div>`
    : '';

  const petOverlay = qa.showPet
    ? `<div class="pb-pet-preview" title="Pet overlay preview">
        <svg viewBox="0 0 64 64" width="58" height="58" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="32" cy="57" rx="16" ry="4" fill="rgba(0,0,0,0.32)"/>
          <ellipse cx="32" cy="40" rx="19" ry="15" fill="#f3c6c0" stroke="#2c1d1b" stroke-width="2.2"/>
          <ellipse cx="22" cy="52" rx="4.5" ry="4" fill="#e9b2aa" stroke="#2c1d1b" stroke-width="2"/>
          <ellipse cx="42" cy="52" rx="4.5" ry="4" fill="#e9b2aa" stroke="#2c1d1b" stroke-width="2"/>
          <path d="M16 32 L14 21 L24 27 Z" fill="#f3c6c0" stroke="#2c1d1b" stroke-width="2" stroke-linejoin="round"/>
          <path d="M48 32 L50 21 L40 27 Z" fill="#f3c6c0" stroke="#2c1d1b" stroke-width="2" stroke-linejoin="round"/>
          <rect x="17" y="42" width="30" height="5" rx="2.5" fill="var(--pb-accent, var(--accent))" stroke="#2c1d1b" stroke-width="1.6"/>
          <circle cx="32" cy="45" r="3" fill="#fde047" stroke="#2c1d1b" stroke-width="1.4"/>
          <ellipse cx="32" cy="39" rx="7" ry="4.6" fill="#e69e95" stroke="#2c1d1b" stroke-width="1.8"/>
          <circle cx="29.5" cy="39" r="1.2" fill="#2c1d1b"/>
          <circle cx="34.5" cy="39" r="1.2" fill="#2c1d1b"/>
          <circle cx="23" cy="34" r="2.2" fill="#2c1d1b"/>
          <circle cx="41" cy="34" r="2.2" fill="#2c1d1b"/>
          <circle cx="22.3" cy="33.3" r="0.8" fill="#ffffff"/>
          <circle cx="40.3" cy="33.3" r="0.8" fill="#ffffff"/>
        </svg>
      </div>`
    : '';

  const pageIds: PreviewPage[] = ['home', 'system', 'sessions', 'deck', 'extras'];
  const dots = `<div id="dots">${pageIds.map((p) => `<i class="${p === page ? 'on' : ''}"></i>`).join('')}</div>`;

  return `<div class="page">${content}</div>${petOverlay}${approval}${dots}`;
}

interface FrameInstanceProps {
  recipe: ThemeRecipe;
  cssText: string;
  effectiveSide: 'dark' | 'light';
  activePage: PreviewPage;
  qa: PreviewQaState;
  scale: number;
  vp: { w: number; h: number };
  label?: string;
  onSelectTab: (tab: StudioTab) => void;
}

const PreviewFrame: React.FC<FrameInstanceProps> = ({
  recipe,
  cssText,
  effectiveSide,
  activePage,
  qa,
  scale,
  vp,
  label,
  onSelectTab,
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const initialSrcDoc = useMemo(
    () => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style id="pbBaseStyle">${PHONEBOX_BASE_CSS}</style>
<style id="pbCustomThemeStyle"></style>
</head>
<body>
<div id="pbRoot"></div>
<script>
document.addEventListener('click', function (e) {
  var el = e.target && e.target.closest ? e.target.closest('[data-studio-target]') : null;
  if (el) {
    parent.postMessage({ type: 'pb-studio-select', tab: el.getAttribute('data-studio-target') }, '*');
  }
});
</script>
</body>
</html>`,
    [],
  );

  const syncIframe = () => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc || !doc.body) return;
    const html = doc.documentElement;
    const themeAttr = `custom:${recipe.meta.id}`;
    html.dataset.theme = themeAttr;
    if (effectiveSide === 'light') {
      html.dataset.themeSide = 'light';
      doc.body.dataset.themeSide = 'light';
      doc.body.dataset.theme = recipe.lightBase === 'white' ? 'white' : themeAttr;
    } else {
      delete html.dataset.themeSide;
      delete doc.body.dataset.themeSide;
      doc.body.dataset.theme = themeAttr;
    }

    doc.body.classList.toggle('e-ink', qa.eInk);
    html.classList.toggle('e-ink', qa.eInk);
    doc.body.classList.toggle('no-shadows', qa.noShadows);
    doc.body.classList.toggle('thick-sliders', qa.thickSliders);
    doc.body.classList.toggle('force-reduced-motion', qa.reducedMotion);

    const styleEl = doc.getElementById('pbCustomThemeStyle');
    if (styleEl && styleEl.textContent !== cssText) {
      styleEl.textContent = cssText;
    }
    const root = doc.getElementById('pbRoot');
    if (root) {
      root.innerHTML = buildPreviewHtml(activePage, qa);
    }
  };

  useEffect(() => {
    syncIframe();
  });

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== iframeRef.current?.contentWindow) return;
      if (e.data && e.data.type === 'pb-studio-select' && typeof e.data.tab === 'string') {
        onSelectTab(e.data.tab as StudioTab);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [onSelectTab]);

  return (
    <div className="relative shrink-0">
      {label ? (
        <span className="absolute -top-5 left-1 text-[10px] font-semibold tracking-wider uppercase text-[#8b96a8] select-none">
          {label}
        </span>
      ) : null}
      <div
        className="relative rounded-2xl border border-[#2a3140] shadow-[0_24px_80px_rgba(0,0,0,0.65)] overflow-hidden bg-black"
        style={{
          width: Math.round(vp.w * scale),
          height: Math.round(vp.h * scale),
        }}
      >
        <iframe
          ref={iframeRef}
          title={label ? `PhoneBox ${label} preview` : 'PhoneBox live preview'}
          sandbox="allow-scripts allow-same-origin"
          srcDoc={initialSrcDoc}
          onLoad={syncIframe}
          style={{
            width: vp.w,
            height: vp.h,
            border: 0,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            display: 'block',
          }}
        />
      </div>
    </div>
  );
};

export const PreviewCanvas: React.FC<PreviewCanvasProps> = ({
  recipe,
  compiled,
  activePage,
  sideMode,
  qa,
  onSelectTab,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 960, h: 640 });

  const isSplit = sideMode === 'split' && recipe.lightSide;
  const singleSide: 'dark' | 'light' = sideMode === 'light' && recipe.lightSide ? 'light' : 'dark';
  const vp = VIEWPORT_SIZES[qa.viewport];

  // Compile blob URLs for preview assets (images + fonts) once per package change and clean them up.
  const cssBundle = useMemo(() => {
    const blobUrls = new Map<string, string>();
    const created: string[] = [];
    for (const [rel, bytes] of Object.entries(compiled.files)) {
      if (rel.startsWith('images/') || rel.startsWith('fonts/')) {
        const url = URL.createObjectURL(new Blob([bytes as unknown as BlobPart], { type: mimeForPath(rel) }));
        blobUrls.set(rel, url);
        created.push(url);
      }
    }
    const rewrite = (raw: string) => {
      let out = raw;
      for (const [rel, blobUrl] of blobUrls.entries()) {
        const re = new RegExp(`url\\((["']?)${escapeRegExp(rel)}\\1\\)`, 'g');
        out = out.replace(re, `url("${blobUrl}")`);
      }
      return out;
    };
    const fontsCss = buildFontFaceCss(compiled, blobUrls);
    const dark = rewrite(fontsCss + '\n' + compiled.darkCss);
    const light = rewrite(fontsCss + '\n' + compiled.darkCss + '\n' + (compiled.lightCss || ''));
    return { dark, light, created };
  }, [compiled]);

  useEffect(() => {
    return () => {
      for (const u of cssBundle.created) {
        try { URL.revokeObjectURL(u); } catch { /* ignore */ }
      }
    };
  }, [cssBundle]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const stackSplit = isSplit && size.w < 920;
  let scale = 1;
  if (isSplit) {
    if (stackSplit) {
      const availW = Math.max(200, size.w - 32);
      const availH = Math.max(120, (size.h - 78) / 2);
      scale = Math.min(1.0, availW / vp.w, availH / vp.h);
    } else {
      const availW = Math.max(200, (size.w - 56) / 2);
      const availH = Math.max(160, size.h - 60);
      scale = Math.min(1.0, availW / vp.w, availH / vp.h);
    }
  } else {
    const availW = Math.max(220, size.w - 36);
    const availH = Math.max(150, size.h - 36);
    scale = Math.min(1.18, availW / vp.w, availH / vp.h);
  }
  scale = Math.max(0.24, Number(scale.toFixed(3)));

  return (
    <div
      ref={containerRef}
      className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden bg-[#0b0d11] p-3"
      style={{
        backgroundImage: 'radial-gradient(rgba(150,162,180,0.09) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }}
    >
      {isSplit ? (
        <div className={`flex max-w-full items-center justify-center ${stackSplit ? 'flex-col gap-7 pt-3' : 'flex-row gap-5 pt-4'}`}>
          <PreviewFrame
            recipe={recipe}
            cssText={cssBundle.dark}
            effectiveSide="dark"
            activePage={activePage}
            qa={qa}
            scale={scale}
            vp={vp}
            label="Dark"
            onSelectTab={onSelectTab}
          />
          <PreviewFrame
            recipe={recipe}
            cssText={cssBundle.light}
            effectiveSide="light"
            activePage={activePage}
            qa={qa}
            scale={scale}
            vp={vp}
            label="Light"
            onSelectTab={onSelectTab}
          />
        </div>
      ) : (
        <PreviewFrame
          recipe={recipe}
          cssText={singleSide === 'light' ? cssBundle.light : cssBundle.dark}
          effectiveSide={singleSide}
          activePage={activePage}
          qa={qa}
          scale={scale}
          vp={vp}
          onSelectTab={onSelectTab}
        />
      )}

      <div className="hidden sm:block absolute bottom-2 right-3 text-[11px] text-[#7c8899] tabular-nums pointer-events-none select-none">
        {vp.w}×{vp.h} · {Math.round(scale * 100)}%{isSplit ? ' · Split' : ''} · Click any widget to edit
      </div>
    </div>
  );
};
