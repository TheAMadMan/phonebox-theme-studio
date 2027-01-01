import React, { useMemo } from 'react';
import { WarningCircle, CheckCircle } from '@phosphor-icons/react';
import { CompiledPackage } from '../../engine/compileCss';
import { ThemeRecipe } from '../../engine/recipe';
import { lintCssText } from '../../engine/validatePackage';
import { SectionTitle } from './PanelUI';

interface AdvancedCssPanelProps {
  recipe: ThemeRecipe;
  compiled: CompiledPackage;
  onUpdate: (fn: (draft: ThemeRecipe) => void) => void;
}

export const AdvancedCssPanel: React.FC<AdvancedCssPanelProps> = ({ recipe, compiled, onUpdate }) => {
  const darkLint = useMemo(
    () => (recipe.advancedCss.dark.trim() ? lintCssText('theme.css', recipe.advancedCss.dark, compiled.files) : { errors: [], warnings: [] }),
    [recipe.advancedCss.dark, compiled.files],
  );
  const lightLint = useMemo(
    () => (recipe.advancedCss.light.trim() ? lintCssText('theme-light.css', recipe.advancedCss.light, compiled.files) : { errors: [], warnings: [] }),
    [recipe.advancedCss.light, compiled.files],
  );

  const issues = [...darkLint.errors, ...lightLint.errors, ...darkLint.warnings, ...lightLint.warnings];

  return (
    <div>
      <SectionTitle>Advanced CSS (Optional)</SectionTitle>
      <div className="p-2.5 rounded-lg border border-[#2c3445] bg-[#1c202b] text-[11px] text-[#9aa6b8] leading-relaxed mb-3">
        Everything in PhoneBox Theme Studio works visually without touching CSS. Use these boxes only if you want extra hand-crafted rules appended to your exported stylesheet.
      </div>

      <label className="flex flex-col gap-1.5 mb-3">
        <span className="text-[11px] font-medium text-[#b5c0d0]">Custom Dark CSS</span>
        <textarea
          rows={7}
          spellCheck={false}
          value={recipe.advancedCss.dark}
          onChange={(e) => onUpdate((d) => { d.advancedCss.dark = e.target.value; })}
          placeholder={`/* Example:\nhtml[data-theme="custom:${recipe.meta.id}"] .clock { letter-spacing: 0.04em; }\n*/`}
          className="w-full p-2.5 rounded-md bg-[#0f1115] border border-[#262c3a] text-[11px] font-mono text-[#edf1f5] focus:outline-none focus:border-[#2dd4bf] resize-y"
        />
      </label>

      {recipe.lightSide ? (
        <label className="flex flex-col gap-1.5 mb-3">
          <span className="text-[11px] font-medium text-[#b5c0d0]">Custom Light CSS</span>
          <textarea
            rows={5}
            spellCheck={false}
            value={recipe.advancedCss.light}
            onChange={(e) => onUpdate((d) => { d.advancedCss.light = e.target.value; })}
            placeholder="/* Appended in light mode */"
            className="w-full p-2.5 rounded-md bg-[#0f1115] border border-[#262c3a] text-[11px] font-mono text-[#edf1f5] focus:outline-none focus:border-[#2dd4bf] resize-y"
          />
        </label>
      ) : null}

      <SectionTitle>Chromium 80 &amp; Offline Linter</SectionTitle>
      {issues.length === 0 ? (
        <div className="flex items-center gap-2 text-[11px] text-[#34d399] p-2.5 rounded-lg border border-[#34d399]/30 bg-[#34d399]/10">
          <CheckCircle size={15} weight="fill" />
          No security or Chromium 80 issues detected.
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {issues.map((it, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2 text-[11px] p-2 rounded-md border border-[#f87171]/35 bg-[#f87171]/10 text-[#fecaca]"
            >
              <WarningCircle size={14} weight="fill" className="shrink-0 mt-0.5 text-[#f87171]" />
              <span>
                <strong className="font-mono">{it.code}</strong>: {it.detail}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
