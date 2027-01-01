import React, { useMemo, useState } from 'react';
import { CaretDown, CaretUp, CheckCircle, Copy, WarningCircle, XCircle } from '@phosphor-icons/react';
import { CompiledPackage, STUDIO_RECIPE_TAG } from '../engine/compileCss';
import { evaluatePaletteContrast } from '../engine/contrast';
import { ThemeRecipe, formatBytes } from '../engine/recipe';
import { ValidationReport } from '../engine/validatePackage';

interface PreflightBarProps {
  recipe: ThemeRecipe;
  compiled: CompiledPackage;
  report: ValidationReport;
  side: 'dark' | 'light';
  onToast: (msg: string, isError?: boolean) => void;
}

type InspectorTab = 'overview' | 'manifest' | 'darkCss' | 'lightCss';

export const PreflightBar: React.FC<PreflightBarProps> = ({ recipe, compiled, report, side, onToast }) => {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<InspectorTab>('overview');
  const [hideRecipeHeader, setHideRecipeHeader] = useState(true);

  const effectiveSide = side === 'light' && recipe.lightSide ? 'light' : 'dark';
  const contrastChecks = evaluatePaletteContrast(recipe.palette[effectiveSide]);
  const worstRatio = Math.min(...contrastChecks.map((c) => c.ratio));
  const sizePct = Math.min(100, (report.stats.totalBytes / report.stats.maxTotalBytes) * 100);
  const fileEntries = Object.entries(compiled.files).sort(([a], [b]) => a.localeCompare(b));

  const manifestJson = useMemo(() => JSON.stringify(compiled.manifest, null, 2), [compiled.manifest]);
  const displayDarkCss = useMemo(() => {
    if (!hideRecipeHeader) return compiled.darkCss;
    const re = new RegExp(`^/\\*\\s*${STUDIO_RECIPE_TAG.replace(':', '\\:')}\\s+[A-Za-z0-9+/=]+\\s*\\*/\\r?\\n?`);
    return compiled.darkCss.replace(re, '/* (@pb-studio-recipe:v1 header hidden for readability) */\n');
  }, [compiled.darkCss, hideRecipeHeader]);

  const activeCode =
    tab === 'manifest'
      ? manifestJson
      : tab === 'darkCss'
        ? compiled.darkCss
        : tab === 'lightCss'
          ? compiled.lightCss || ''
          : '';

  const copyCode = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast(`Copied ${label} to clipboard.`);
    } catch {
      onToast(`Could not copy ${label}.`, true);
    }
  };

  return (
    <footer className="shrink-0 border-t border-[#262c3a] bg-[#151820] text-[11px]">
      {open ? (
        <div className="border-b border-[#262c3a] bg-[#11141b] flex flex-col max-h-72">
          <div className="shrink-0 px-3 py-1.5 border-b border-[#262c3a] flex items-center justify-between gap-2 bg-[#13161e]">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {([
                { id: 'overview', label: 'Overview' },
                { id: 'manifest', label: 'theme.json' },
                { id: 'darkCss', label: 'theme.css' },
                ...(compiled.lightCss ? [{ id: 'lightCss', label: 'theme-light.css' }] : []),
              ] as Array<{ id: InspectorTab; label: string }>).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                    tab === t.id
                      ? 'bg-[#2dd4bf]/15 text-[#2dd4bf] border border-[#2dd4bf]/45'
                      : 'text-[#9aa6b8] hover:text-[#edf1f5] border border-transparent'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {tab !== 'overview' ? (
              <div className="flex items-center gap-2 shrink-0">
                {tab === 'darkCss' ? (
                  <label className="hidden sm:inline-flex items-center gap-1.5 text-[10px] text-[#9aa6b8] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hideRecipeHeader}
                      onChange={(e) => setHideRecipeHeader(e.target.checked)}
                    />
                    Hide recipe header
                  </label>
                ) : null}
                <button
                  type="button"
                  onClick={() =>
                    copyCode(
                      tab === 'darkCss' && hideRecipeHeader ? displayDarkCss : activeCode,
                      tab === 'manifest' ? 'theme.json' : tab === 'darkCss' ? 'theme.css' : 'theme-light.css',
                    )
                  }
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#2c3445] bg-[#1c202b] hover:border-[#2dd4bf] text-[10px] font-medium text-[#edf1f5] cursor-pointer"
                >
                  <Copy size={12} /> Copy
                </button>
              </div>
            ) : null}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3">
            {tab === 'overview' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="font-semibold text-[#edf1f5] mb-2">Validation Issues</div>
                  {report.errors.length === 0 && report.warnings.length === 0 ? (
                    <div className="text-[#34d399] flex items-center gap-1.5">
                      <CheckCircle size={14} weight="fill" />
                      Zero errors and zero Chromium 80 warnings. Ready for PhoneBox api: 1.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      {report.errors.map((e, i) => (
                        <div key={`e${i}`} className="text-[#fca5a5] flex items-start gap-1.5">
                          <XCircle size={14} weight="fill" className="shrink-0 mt-0.5 text-[#f87171]" />
                          <span>
                            <strong className="font-mono">{e.code}</strong> {e.file ? `(${e.file})` : ''}: {e.detail}
                          </span>
                        </div>
                      ))}
                      {report.warnings.map((w, i) => (
                        <div key={`w${i}`} className="text-[#fde68a] flex items-start gap-1.5">
                          <WarningCircle size={14} weight="fill" className="shrink-0 mt-0.5 text-[#fbbf24]" />
                          <span>
                            <strong className="font-mono">{w.code}</strong> {w.file ? `(${w.file})` : ''}: {w.detail}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <div className="font-semibold text-[#edf1f5] mb-2">Packaged Files ({fileEntries.length})</div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-[10px] text-[#9aa6b8]">
                    {fileEntries.map(([name, bytes]) => {
                      const inspectTarget: InspectorTab | null =
                        name === 'theme.json'
                          ? 'manifest'
                          : name === 'theme.css'
                            ? 'darkCss'
                            : name === 'theme-light.css'
                              ? 'lightCss'
                              : null;
                      return (
                        <div key={name} className="flex justify-between gap-2 truncate">
                          {inspectTarget ? (
                            <button
                              type="button"
                              onClick={() => setTab(inspectTarget)}
                              className="truncate text-[#2dd4bf] hover:underline text-left cursor-pointer"
                            >
                              {name}
                            </button>
                          ) : (
                            <span className="truncate text-[#cbd5e1]">{name}</span>
                          )}
                          <span className="shrink-0 tabular-nums">{formatBytes(bytes.length)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <pre className="m-0 font-mono text-[10.5px] leading-relaxed text-[#d7e0ea] whitespace-pre overflow-x-auto">
                {tab === 'darkCss' ? displayDarkCss : activeCode}
              </pre>
            )}
          </div>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full h-9 px-3.5 flex items-center justify-between gap-4 hover:bg-[#1c202b] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          {report.ok ? (
            <span className="inline-flex items-center gap-1.5 text-[#34d399] font-medium whitespace-nowrap">
              <CheckCircle size={14} weight="fill" />
              PhoneBox api: 1 Ready
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[#f87171] font-medium whitespace-nowrap">
              <XCircle size={14} weight="fill" />
              {report.errors.length} {report.errors.length === 1 ? 'error' : 'errors'}
            </span>
          )}
          {report.warnings.length > 0 ? (
            <span className="inline-flex items-center gap-1 text-[#fbbf24] whitespace-nowrap">
              <WarningCircle size={14} weight="fill" />
              {report.warnings.length} warnings
            </span>
          ) : null}
          <span className="hidden sm:inline text-[#7e8a9c] tabular-nums">
            Min contrast: {worstRatio.toFixed(2)}:1
          </span>
          <span className="hidden md:inline text-[#6c788b]">
            · Inspect JSON / CSS
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-2">
            <div className="w-24 h-1.5 rounded-full bg-[#262c3a] overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.max(2, sizePct)}%`,
                  background: sizePct > 85 ? '#f87171' : '#2dd4bf',
                }}
              />
            </div>
            <span className="text-[#96a2b4] tabular-nums">
              {formatBytes(report.stats.totalBytes)} / 16 MB
            </span>
          </div>
          <span className="text-[#96a2b4] tabular-nums">
            {report.stats.fileCount} / {report.stats.maxFiles} files
          </span>
          {open ? <CaretDown size={14} className="text-[#8b96a8]" /> : <CaretUp size={14} className="text-[#8b96a8]" />}
        </div>
      </button>
    </footer>
  );
};
