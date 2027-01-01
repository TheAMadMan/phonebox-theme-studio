import React, { useState } from 'react';
import { Shuffle } from '@phosphor-icons/react';
import { STARTER_PRESETS, generateSurpriseRecipe } from '../../engine/presets';
import { ThemeRecipe, cloneRecipe } from '../../engine/recipe';
import { SectionTitle, ToggleRow } from './PanelUI';

interface PresetsPanelProps {
  currentId: string;
  currentRecipe: ThemeRecipe;
  onApplyPreset: (next: ThemeRecipe) => void;
}

export const PresetsPanel: React.FC<PresetsPanelProps> = ({
  currentId,
  currentRecipe,
  onApplyPreset,
}) => {
  const [keepMeta, setKeepMeta] = useState(false);

  const handleApply = (preset: ThemeRecipe) => {
    const next = cloneRecipe(preset);
    if (keepMeta) {
      next.meta = cloneRecipe(currentRecipe).meta;
    }
    onApplyPreset(next);
  };

  const handleSurprise = () => {
    const next = generateSurpriseRecipe(currentRecipe.meta, keepMeta);
    onApplyPreset(next);
  };

  return (
    <div>
      <button
        type="button"
        onClick={handleSurprise}
        className="w-full mb-3 flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-[#2dd4bf]/60 bg-[#2dd4bf]/12 hover:bg-[#2dd4bf]/22 text-[#2dd4bf] text-xs font-semibold transition-colors cursor-pointer"
      >
        <Shuffle size={15} weight="bold" />
        Surprise Me (AA Accessible)
      </button>

      <SectionTitle>Starter Templates</SectionTitle>
      <p className="text-[11px] text-[#8b96a8] mb-3 leading-relaxed">
        Start with a pre-tuned, AA-contrast palette and customize every detail visually.
      </p>
      <ToggleRow
        label="Keep my pack name & author"
        description="Only replace colors, geometry, fonts & audio"
        checked={keepMeta}
        onChange={setKeepMeta}
      />

      <div className="flex flex-col gap-2 mt-3">
        {STARTER_PRESETS.map((preset) => {
          const active = preset.meta.id === currentId;
          return (
            <button
              key={preset.meta.id}
              type="button"
              onClick={() => handleApply(preset)}
              className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                active
                  ? 'border-[#2dd4bf] bg-[#2dd4bf]/10'
                  : 'border-[#262c3a] bg-[#1c202b] hover:border-[#3c4559]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-semibold text-[#edf1f5]">{preset.meta.name}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#0f1115] border border-[#2c3445] text-[#9aa6b8]">
                  {preset.lightSide ? 'Dark + Light' : 'Dark'}
                </span>
              </div>
              <p className="text-[11px] text-[#8b96a8] leading-snug mb-2">{preset.meta.description}</p>
              <div className="flex items-center gap-1.5">
                {[
                  preset.palette.dark.bg,
                  preset.palette.dark.card,
                  preset.palette.dark.accent,
                  preset.palette.dark.ok,
                  preset.palette.dark.warn,
                  preset.palette.dark.err,
                ].map((hex, idx) => (
                  <span
                    key={idx}
                    className="w-5 h-3.5 rounded-sm border border-white/15"
                    style={{ background: hex }}
                    title={hex}
                  />
                ))}
                {preset.lightSide ? (
                  <>
                    <span className="w-px h-3 bg-[#323b4e] mx-0.5" />
                    <span
                      className="w-5 h-3.5 rounded-sm border border-black/20"
                      style={{ background: preset.palette.light.bg }}
                      title={`Light BG: ${preset.palette.light.bg}`}
                    />
                    <span
                      className="w-5 h-3.5 rounded-sm border border-black/20"
                      style={{ background: preset.palette.light.accent }}
                      title={`Light Accent: ${preset.palette.light.accent}`}
                    />
                  </>
                ) : null}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
