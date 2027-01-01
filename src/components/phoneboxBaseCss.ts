// Faithful lightweight subset of PhoneBox's base styles for isolated preview iframe rendering.
export const PHONEBOX_BASE_CSS = `
:root {
  --bg: #070a10;
  --card-rgb: 16, 22, 32;
  --card-alpha: 0.92;
  --card: rgba(var(--card-rgb), var(--card-alpha));
  --card-hi: #1b2434;
  --line: rgba(255, 255, 255, 0.14);
  --text: #eef2f7;
  --muted: #98a6b8;
  --dim: #738296;
  --accent: rgb(var(--ambient, 45, 212, 191));
  --ok: #34d399;
  --warn: #fbbf24;
  --err: #f87171;
  --info: #38bdf8;
  --cpu: #34d399;
  --gpu: #2dd4bf;
  --ram: #fbbf24;
  --net: #38bdf8;
}

body[data-theme="white"] {
  --bg: #f1f5f9;
  --card-rgb: 255, 255, 255;
  --card-alpha: 0.96;
  --card-hi: #eef2f7;
  --line: rgba(15, 23, 42, 0.16);
  --text: #0f172a;
  --muted: #475569;
  --dim: #64748b;
  --ok: #15803d;
  --warn: #b45309;
  --err: #b91c1c;
  --info: #0369a1;
}

* { box-sizing: border-box; }

html, body {
  margin: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--bg);
  color: var(--text);
  font-family: Inter, Roboto, "Segoe UI", system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
}

body::before {
  content: "";
  position: fixed;
  top: 0; right: 0; bottom: 0; left: 0;
  z-index: 0;
  pointer-events: none;
  display: none;
}

.page {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  grid-template-rows: repeat(6, minmax(0, 1fr));
  gap: 8px;
  width: 100%;
  height: 100%;
  padding: 10px 10px 32px;
}

.w {
  --card: rgba(var(--card-rgb), var(--card-alpha));
  --widget-control-bg: rgba(255, 255, 255, 0.1);
  --widget-slider-track: rgba(255, 255, 255, 0.15);
  --widget-slider-fill: var(--accent);
  --widget-slider-thumb: #ffffff;
  --widget-slider-solid: var(--accent);
  position: relative;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 10px 12px;
  overflow: hidden;
}

.w.card {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 14px;
}

.w[data-widget-surface="glass"] {
  background: rgba(255, 255, 255, 0.1) !important;
  border: 1px solid rgba(255, 255, 255, 0.25) !important;
  backdrop-filter: blur(16px) saturate(140%);
  -webkit-backdrop-filter: blur(16px) saturate(140%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 8px 24px rgba(0, 0, 0, 0.28) !important;
}

body[data-theme="white"] .w[data-widget-surface="glass"] {
  background: rgba(255, 255, 255, 0.45) !important;
  border: 1px solid rgba(15, 23, 42, 0.16) !important;
}

.w-title {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--muted);
  margin-bottom: 6px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.clock-box {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.clock {
  font-size: clamp(34px, 6.2vw, 56px);
  line-height: 1;
  letter-spacing: -0.02em;
  display: flex;
  align-items: baseline;
  gap: 2px;
}

.date {
  margin-top: 6px;
  font-size: 12px;
  color: var(--muted);
}

.stat-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
  margin-top: auto;
}
.t-label { font-size: 10px; color: var(--muted); }
.t-val { font-size: 26px; line-height: 1.05; color: var(--text); }
.t-val b { font-weight: 700; }
.t-sub { font-size: 10px; color: var(--muted); }

/* Media */
.media-body { display: flex; gap: 10px; align-items: center; flex: 1; min-height: 0; }
.art-wrap {
  width: 62px; height: 62px; flex: none; border-radius: 10px;
  background: linear-gradient(135deg, var(--accent), #1e293b);
  display: flex; align-items: center; justify-content: center;
  color: #fff; font-weight: 700; font-size: 18px;
}
.media-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.m-app { font-size: 9px; color: var(--accent); letter-spacing: 0.08em; }
.m-title { font-size: 13px; font-weight: 600; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.m-artist { font-size: 11px; color: var(--muted); }
.w-media .bar {
  position: relative; width: 100%; height: 10px; display: flex; align-items: center; margin-top: 6px;
}
.w-media .bar::before {
  content: ""; position: absolute; left: 0; right: 0; height: 5px;
  border-radius: 99px; background: rgba(255,255,255,0.14);
}
.w-media .fill {
  position: relative; height: 5px; width: 62%; border-radius: 99px; background: var(--accent);
}
.w-media .fill::after {
  content: ""; position: absolute; right: -4px; top: -3px; width: 11px; height: 11px;
  border-radius: 50%; background: var(--text);
}
.media-ctrls { display: flex; gap: 6px; align-items: center; margin-top: 6px; }
.ic {
  width: 28px; height: 28px; border-radius: 50%; border: 1px solid var(--line);
  background: var(--widget-control-bg); color: var(--text);
  display: inline-flex; align-items: center; justify-content: center; font-size: 11px; cursor: pointer;
}
.ic.play { background: var(--accent); color: #0b0e14; border-color: transparent; font-weight: 700; }

/* Meters & Quotas */
.meter { display: flex; flex-direction: column; gap: 4px; margin-bottom: 8px; }
.m-row { display: flex; justify-content: space-between; font-size: 11px; color: var(--muted); }
.m-row span:last-child { color: var(--text); font-weight: 600; }
.track { width: 100%; height: 9px; border-radius: 99px; background: rgba(255,255,255,0.12); overflow: hidden; }
.track i { display: block; height: 100%; background: var(--ok); border-radius: inherit; }

.w-quotas { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 0; border: none; background: transparent; }
.q-card {
  position: relative; padding: 10px 12px; border: 1px solid var(--line);
  border-radius: 16px; background: var(--card); display: flex; flex-direction: column; gap: 6px; overflow: hidden;
}
.q-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
.q-name { font-size: 11px; font-weight: 600; color: var(--text); }
.q-plan { font-size: 9px; padding: 1px 6px; border-radius: 4px; border: 1px solid var(--line); color: var(--muted); }
.q-pct { font-size: 18px; font-weight: 700; color: var(--text); }
.qr-bar-track { position: relative; height: 8px; border-radius: 4px; background: rgba(255,255,255,0.12); overflow: hidden; }
.qr-bar-fill { display: block; height: 100%; background: var(--ok); }

/* Dials */
.dial-row { display: flex; align-items: center; justify-content: space-around; flex: 1; gap: 8px; }
.g-dial, .q-dial { position: relative; width: 78px; height: 78px; display: flex; align-items: center; justify-content: center; }
.g-dial svg, .q-dial svg { width: 100%; height: 100%; transform: rotate(-90deg); }
.g-dial .bg, .q-dial .bg { fill: none; stroke: rgba(255,255,255,0.14); stroke-width: 7; }
.g-dial .fg, .q-dial .fg { fill: none; stroke: var(--accent); stroke-width: 7; stroke-linecap: butt; transition: stroke-dashoffset 180ms ease; }
.g-dial .pace, .q-dial .pace { fill: none; stroke: var(--accent); stroke-width: 2; }
.dial-center { position: absolute; text-align: center; pointer-events: none; }
.g-val { font-size: 16px; font-weight: 700; color: var(--text); display: block; line-height: 1; }
.g-label { font-size: 9px; color: var(--muted); display: block; margin-top: 2px; }

/* Processes */
.proc-list { display: flex; flex-direction: column; gap: 5px; padding: 0; border: none; background: transparent; }
.proc {
  display: flex; align-items: center; justify-content: space-between;
  padding: 6px 10px; border: 1px solid var(--line); border-radius: 10px; background: var(--card);
  font-size: 11px; color: var(--text);
}

/* AI Sessions */
.sess-list { display: flex; flex-direction: column; gap: 7px; flex: 1; min-height: 0; }
.sess {
  display: flex; align-items: center; gap: 9px; padding: 9px 11px;
  border: 1px solid var(--line); border-radius: 10px; background: rgba(255,255,255,0.04);
}
.st { width: 8px; height: 8px; border-radius: 50%; background: var(--muted); flex: none; }
.s-meta { flex: 1; min-width: 0; }
.s-name { font-size: 12px; font-weight: 600; color: var(--text); }
.s-sub { font-size: 10px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.s-count { padding: 4px 9px; border-radius: 6px; border: 1px solid var(--line); font-size: 11px; color: var(--text); }

/* Control Deck & Shortcuts */
.keys-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; flex: 1; }
.key {
  border: 1px solid var(--line); border-radius: 10px; background: var(--card-hi);
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
  padding: 8px; cursor: pointer; color: var(--text);
}
.k-label { font-size: 11px; font-weight: 600; }
.deck-channel { display: flex; flex-direction: column; gap: 8px; padding: 10px; border-radius: 10px; border: 1px solid var(--line); background: rgba(0,0,0,0.2); flex: 1; justify-content: center; }
.deck-row { display: flex; gap: 6px; }
.deck-button, .pb, .mini-btn {
  padding: 7px 12px; border-radius: 8px; border: 1px solid var(--line);
  background: var(--widget-control-bg); color: var(--text); font-size: 11px; font-weight: 600; cursor: pointer;
}
.deck-value { font-size: 11px; color: var(--muted); }

input[type="range"] {
  -webkit-appearance: none; appearance: none; width: 100%; background: transparent; cursor: pointer;
}
input[type="range"]::-webkit-slider-runnable-track {
  height: 8px; border-radius: 4px; background: var(--widget-slider-track);
}
input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none; appearance: none; width: 14px; height: 14px; margin-top: -3px;
  border-radius: 50%; background: var(--widget-slider-thumb); border: 1.5px solid var(--widget-slider-solid);
}

body.thick-sliders input[type="range"]::-webkit-slider-runnable-track { height: 20px !important; border-radius: 10px !important; }
body.thick-sliders input[type="range"]::-webkit-slider-thumb { width: 20px !important; height: 20px !important; margin-top: 0 !important; }

/* Approval Modal */
#approval {
  position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 40;
  display: flex; align-items: center; justify-content: center; padding: 18px;
  background: rgba(5, 8, 13, 0.72);
}
.ap-card {
  width: min(440px, 100%); padding: 16px 18px; border-radius: 14px;
  background: #141a24; border: 1.5px solid var(--err); color: var(--text);
  display: flex; flex-direction: column; gap: 10px;
}
.ap-tool { font-size: 15px; font-weight: 700; }
.ap-detail { font-size: 11px; padding: 8px 10px; border-radius: 6px; border: 1px solid var(--line); background: rgba(0,0,0,0.3); font-family: ui-monospace, monospace; }
.ap-risk { font-size: 11px; padding: 6px 10px; border-radius: 6px; background: rgba(248, 113, 113, 0.16); border: 1px solid var(--err); color: var(--text); }
.ap-actions { display: flex; gap: 8px; }
.ap-btn { flex: 1; padding: 9px 12px; border-radius: 8px; font-size: 12px; font-weight: 700; cursor: pointer; border: none; }
.ap-btn.allow { background: #16a34a; color: #fff; }
.ap-btn.deny { background: #dc2626; color: #fff; }

/* Page dots */
#dots {
  position: fixed; left: 50%; transform: translateX(-50%); bottom: 6px; z-index: 10;
  height: 18px; padding: 0 8px; border-radius: 99px;
  display: flex; align-items: center; gap: 6px;
  background: rgba(15, 20, 28, 0.72); border: 1px solid var(--line);
}
#dots i { display: block; width: 6px; height: 6px; border-radius: 50%; background: rgba(150, 162, 180, 0.45); }
#dots i.on { width: 14px; background: var(--accent); border-radius: 99px; }

/* Desk & Extras widgets */
.agenda-list { display: flex; flex-direction: column; gap: 6px; flex: 1; justify-content: center; }
.agenda-item {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 5px 8px; border-radius: 6px; border: 1px solid var(--line); background: rgba(255,255,255,0.03);
  font-size: 11px; color: var(--text);
}
.agenda-title { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: 500; }
.chip {
  flex: none; font-size: 9.5px; padding: 2px 6px; border-radius: 4px;
  border: 1px solid var(--line); background: rgba(255,255,255,0.06); color: var(--text);
  font-variant-numeric: tabular-nums;
}
.ticker-list { display: flex; flex-direction: column; gap: 6px; flex: 1; justify-content: center; }
.ticker-row {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-size: 11.5px; padding: 4px 2px; border-bottom: 1px solid rgba(150,162,180,0.14);
}
.ticker-row:last-child { border-bottom: 0; }
.ticker-sym { font-weight: 700; color: var(--text); }
.ticker-val { color: var(--text); font-variant-numeric: tabular-nums; margin-left: auto; margin-right: 8px; }
.ticker-delta { font-size: 10px; font-weight: 600; font-variant-numeric: tabular-nums; min-width: 44px; text-align: right; }
.ticker-delta.up { color: var(--ok); }
.ticker-delta.down { color: var(--err); }
.printer-meta { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
.note-body { font-size: 11.5px; line-height: 1.45; color: var(--text); margin: 0; }
.note-sub { font-size: 10px; color: var(--muted); margin-top: auto; }
.note-dim { font-size: 9.5px; color: var(--dim); }

/* Optional pet companion preview overlay */
@keyframes pb-pet-bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}
.pb-pet-preview {
  position: fixed;
  right: 16px;
  bottom: 28px;
  z-index: 25;
  width: 58px;
  height: 58px;
  pointer-events: none;
  filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.45));
  animation: pb-pet-bob 2.2s ease-in-out infinite;
}
body.e-ink .pb-pet-preview { filter: none !important; animation: none !important; }

/* Subtle studio click-to-edit ring */
[data-studio-target] { cursor: pointer; }
[data-studio-target]:hover { outline: 1.5px dashed rgba(45, 212, 191, 0.65); outline-offset: -1px; }

/* Simulated reduced motion toggle */
body.force-reduced-motion *,
body.force-reduced-motion *::before,
body.force-reduced-motion *::after {
  animation: none !important;
  transition: none !important;
}
`;
