import React, { useState } from 'react';
import { MagicWand, CheckCircle, WarningCircle } from '@phosphor-icons/react';
import {
  autoFixContrast,
  evaluatePaletteContrast,
  generateHarmoniousPalette,
} from '../../engine/contrast';
import { PaletteColors, SurfaceMood, ThemeRecipe } from '../../engine/recipe';
import { ColorField, FieldLabel, PillGroup, SectionTitle, SelectInput, ToggleRow } from './PanelUI';

interface ColorsPanelProps {
  recipe: ThemeRecipe;
  side: 'dark' | 'light';
  onSideChange: (side: 'dark' | 'light') => void;
  onUpdate: (fn: (draft: ThemeRecipe) => void) => void;
}

const DARK_MOODS: SurfaceMood[] = ['obsidian', 'slate', 'midnight', 'forest'];
const LIGHT_MOODS: SurfaceMood[] = ['vellum', 'chalk', 'mist'];

export const ColorsPanel: React.FC<ColorsPanelProps> = ({
  recipe,
  side,
  onSideChange,
  onUpdate,
}) => {
  const effectiveSide: 'dark' | 'light' = side === 'light' && recipe.lightSide ? 'light' : 'dark';
  const palette = recipe.palette[effectiveSide];
  const [mood, setMood] = useState<SurfaceMood>(effectiveSide === 'light' ? 'vellum' : 'obsidian');
  const checks = evaluatePaletteContrast(palette);

  const setColor = (key: keyof PaletteColors, val: string) => {
    onUpdate((draft) => {
      draft.palette[effectiveSide][key] = val as never;
    });
  };

  const applyHarmony = () => {
    const isLight = effectiveSide === 'light';
    const nextMood = (isLight ? LIGHT_MOODS : DARK_MOODS).includes(mood)
      ? mood
      : isLight
        ? 'vellum'
        : 'obsidian';
    const generated = generateHarmoniousPalette(palette.accent, nextMood, isLight);
    onUpdate((draft) => {
      draft.palette[effectiveSide] = generated;
    });
  };

  const applyAutoFix = () => {
    const fixed = autoFixContrast(palette, effectiveSide === 'light');
    onUpdate((draft) => {
      draft.palette[effectiveSide] = fixed;
    });
  };

  return (
    <div>
      <SectionTitle>Mode &amp; Light Side</SectionTitle>
      <ToggleRow
        label="Include Light Mode"
        description="Adds a warm daylight side to your theme"
        checked={recipe.lightSide}
        onChange={(v) =>
          onUpdate((d) => {
            d.lightSide = v;
            if (!v && side === 'light') onSideChange('dark');
          })
        }
      />

      {recipe.lightSide ? (
        <>
          <PillGroup
            value={effectiveSide}
            onChange={onSideChange}
            options={[
              { value: 'dark', label: 'Edit Dark' },
              { value: 'light', label: 'Edit Light' },
            ]}
          />
          {effectiveSide === 'light' ? (
            <FieldLabel label="Light Base">
              <SelectInput
                value={recipe.lightBase}
                onChange={(e) =>
                  onUpdate((d) => {
                    d.lightBase = e.target.value as 'white' | 'none';
                  })
                }
              >
                <option value="white">PhoneBox White base (recommended)</option>
                <option value="none">Standalone (custom rules only)</option>
              </SelectInput>
            </FieldLabel>
          ) : null}
        </>
      ) : null}

      <SectionTitle>One-Click Harmony</SectionTitle>
      <div className="p-2.5 rounded-lg border border-[#262c3a] bg-[#1c202b] mb-3">
        <ColorField label="Base Accent" value={palette.accent} onChange={(v) => setColor('accent', v)} />
        <FieldLabel label="Surface Mood">
          <SelectInput value={mood} onChange={(e) => setMood(e.target.value as SurfaceMood)}>
            {(effectiveSide === 'light' ? LIGHT_MOODS : DARK_MOODS).map((m) => (
              <option key={m} value={m}>
                {m.charAt(0).toUpperCase() + m.slice(1)}
              </option>
            ))}
          </SelectInput>
        </FieldLabel>
        <button
          type="button"
          onClick={applyHarmony}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-[#2dd4bf]/15 border border-[#2dd4bf]/70 text-[#2dd4bf] text-xs font-medium hover:bg-[#2dd4bf]/25 transition-colors cursor-pointer"
        >
          <MagicWand size={14} weight="bold" />
          Generate {effectiveSide === 'light' ? 'Light' : 'Dark'} Palette
        </button>
      </div>

      <SectionTitle>Surfaces</SectionTitle>
      <div className="px-1">
        <ColorField label="Canvas Background" value={palette.bg} onChange={(v) => setColor('bg', v)} />
        <ColorField label="Card Surface" value={palette.card} onChange={(v) => setColor('card', v)} />
        <ColorField label="Elevated Card" value={palette.cardHi} onChange={(v) => setColor('cardHi', v)} />
        <ColorField label="Recessed Track / Well" value={palette.well} onChange={(v) => setColor('well', v)} />
        <ColorField label="Border / Hairline" value={palette.line} onChange={(v) => setColor('line', v)} />
      </div>

      <SectionTitle>Typography &amp; Accent</SectionTitle>
      <div className="px-1">
        <ColorField label="Accent" value={palette.accent} onChange={(v) => setColor('accent', v)} />
        <ColorField label="Primary Text" value={palette.text} onChange={(v) => setColor('text', v)} />
        <ColorField label="Sub-Labels / Muted" value={palette.muted} onChange={(v) => setColor('muted', v)} />
        <ColorField label="Dim Text" value={palette.dim} onChange={(v) => setColor('dim', v)} />
      </div>

      <SectionTitle>Semantic Status Inks</SectionTitle>
      <div className="px-1">
        <ColorField label="OK / Safe" value={palette.ok} onChange={(v) => setColor('ok', v)} />
        <ColorField label="Warning / Elevated" value={palette.warn} onChange={(v) => setColor('warn', v)} />
        <ColorField label="Danger / Alert" value={palette.err} onChange={(v) => setColor('err', v)} />
        <ColorField label="Info / Network" value={palette.info} onChange={(v) => setColor('info', v)} />
      </div>

      <SectionTitle>WCAG Contrast Check</SectionTitle>
      <div className="rounded-lg border border-[#262c3a] bg-[#1c202b] p-2.5">
        <div className="flex flex-col gap-1.5 mb-2.5">
          {checks.map((c) => (
            <div key={c.id} className="flex items-center justify-between text-[11px]">
              <span className="text-[#b5c0d0] truncate">{c.label}</span>
              <span
                className={`inline-flex items-center gap-1 tabular-nums font-medium ${
                  c.level === 'pass'
                    ? 'text-[#34d399]'
                    : c.level === 'warn'
                      ? 'text-[#fbbf24]'
                      : 'text-[#f87171]'
                }`}
              >
                {c.level === 'pass' ? (
                  <CheckCircle size={13} weight="fill" />
                ) : (
                  <WarningCircle size={13} weight="fill" />
                )}
                {c.ratio}:1
              </span>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={applyAutoFix}
          className="w-full py-1.5 rounded-md border border-[#323b4e] bg-[#0f1115] hover:border-[#2dd4bf] text-xs font-medium text-[#edf1f5] transition-colors cursor-pointer"
        >
          Auto-Fix Contrast
        </button>
      </div>
    </div>
  );
};
