import React, { useState } from 'react';
import { CaretDown, CaretUp, CheckCircle, WarningCircle, XCircle } from '@phosphor-icons/react';
import { CompiledPackage } from '../engine/compileCss';
import { evaluatePaletteContrast } from '../engine/contrast';
import { ThemeRecipe, formatBytes } from '../engine/recipe';
import { ValidationReport } from '../engine/validatePackage';

interface PreflightBarProps {
  recipe: ThemeRecipe;
  compiled: CompiledPackage;
  report: ValidationReport;
  side: 'dark' | 'light';
}

export const PreflightBar: React.FC<PreflightBarProps> = ({ recipe, compiled, report, side }) => {
  const [open, setOpen] = useState(false);
  const effectiveSide = side === 'light' && recipe.lightSide ? 'light' : 'dark';
  const contrastChecks = evaluatePaletteContrast(recipe.palette[effectiveSide]);
  const worstRatio = Math.min(...contrastChecks.map((c) => c.ratio));
  const sizePct = Math.min(100, (report.stats.totalBytes / report.stats.maxTotalBytes) * 100);
  const fileEntries = Object.entries(compiled.files).sort(([a], [b]) => a.localeCompare(b));

  return (
    <footer className="shrink-0 border-t border-[#262c3a] bg-[#151820] text-[11px]">
      {open ? (
        <div className="max-h-56 overflow-y-auto border-b border-[#262c3a] bg-[#11141b] px-4 py-3 grid grid-cols-1 md:grid-cols-2 gap-4">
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
              {fileEntries.map(([name, bytes]) => (
                <div key={name} className="flex justify-between gap-2 truncate">
                  <span className="truncate text-[#cbd5e1]">{name}</span>
                  <span className="shrink-0 tabular-nums">{formatBytes(bytes.length)}</span>
                </div>
              ))}
            </div>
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
