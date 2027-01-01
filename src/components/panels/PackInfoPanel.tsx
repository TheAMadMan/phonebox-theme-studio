import React, { useMemo, useState } from 'react';
import { Plus, Trash } from '@phosphor-icons/react';
import { ThemeRecipe, slugifyThemeId } from '../../engine/recipe';
import { FieldLabel, SectionTitle, SelectInput, SliderRow, TextInput } from './PanelUI';

interface PackInfoPanelProps {
  recipe: ThemeRecipe;
  previewSvg: string;
  onUpdate: (fn: (draft: ThemeRecipe) => void) => void;
}

const LOCALE_OPTIONS = [
  { code: 'de', label: 'Deutsch (de)' },
  { code: 'fr', label: 'Français (fr)' },
  { code: 'es', label: 'Español (es)' },
  { code: 'ja', label: '日本語 (ja)' },
  { code: 'ko', label: '한국어 (ko)' },
  { code: 'tr', label: 'Türkçe (tr)' },
  { code: 'pt-BR', label: 'Português BR (pt-BR)' },
  { code: 'zh-CN', label: '简体中文 (zh-CN)' },
  { code: 'it', label: 'Italiano (it)' },
  { code: 'pl', label: 'Polski (pl)' },
];

export const PackInfoPanel: React.FC<PackInfoPanelProps> = ({ recipe, previewSvg, onUpdate }) => {
  const [idLocked, setIdLocked] = useState(false);
  const [newLocale, setNewLocale] = useState('de');
  const m = recipe.meta;

  const previewDataUri = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(previewSvg)}`,
    [previewSvg],
  );

  const localeKeys = Object.keys(m.locales);

  return (
    <div>
      <SectionTitle>Thumbnail Preview</SectionTitle>
      <div className="rounded-lg overflow-hidden border border-[#262c3a] mb-3 bg-[#0f1115]">
        <img src={previewDataUri} alt="Theme preview thumbnail" className="w-full h-auto block" />
      </div>

      <SectionTitle>Package Identity</SectionTitle>
      <FieldLabel label="Theme Name" hint={`${m.name.length}/40`}>
        <TextInput
          maxLength={40}
          value={m.name}
          onChange={(e) => {
            const val = e.target.value;
            onUpdate((d) => {
              d.meta.name = val;
              if (!idLocked) d.meta.id = slugifyThemeId(val);
            });
          }}
        />
      </FieldLabel>

      <FieldLabel label="Package ID" hint="folder name">
        <TextInput
          maxLength={40}
          className="font-mono"
          value={m.id}
          onChange={(e) => {
            setIdLocked(true);
            onUpdate((d) => {
              d.meta.id = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
            });
          }}
        />
      </FieldLabel>

      <div className="grid grid-cols-2 gap-2">
        <FieldLabel label="Version">
          <TextInput
            value={m.version}
            onChange={(e) => onUpdate((d) => { d.meta.version = e.target.value; })}
          />
        </FieldLabel>
        <FieldLabel label="License">
          <SelectInput
            value={['MIT', 'CC0-1.0', 'CC-BY-4.0', 'Apache-2.0', 'SEE LICENSE'].includes(m.license) ? m.license : 'MIT'}
            onChange={(e) => onUpdate((d) => { d.meta.license = e.target.value; })}
          >
            <option value="MIT">MIT</option>
            <option value="CC0-1.0">CC0-1.0</option>
            <option value="CC-BY-4.0">CC-BY-4.0</option>
            <option value="Apache-2.0">Apache-2.0</option>
            <option value="SEE LICENSE">SEE LICENSE</option>
          </SelectInput>
        </FieldLabel>
      </div>

      <FieldLabel label="Author">
        <TextInput
          maxLength={80}
          value={m.author}
          onChange={(e) => onUpdate((d) => { d.meta.author = e.target.value; })}
        />
      </FieldLabel>

      <FieldLabel label="Description" hint={`${m.description.length}/200`}>
        <textarea
          maxLength={200}
          rows={2}
          value={m.description}
          onChange={(e) => onUpdate((d) => { d.meta.description = e.target.value; })}
          className="w-full px-2.5 py-1.5 rounded-md bg-[#1c202b] border border-[#262c3a] text-xs text-[#edf1f5] focus:outline-none focus:border-[#2dd4bf] resize-none"
        />
      </FieldLabel>

      <SliderRow
        label="Page Transition Fade"
        value={m.pagerFadeMs}
        min={0}
        max={1000}
        step={20}
        display={`${m.pagerFadeMs} ms`}
        onChange={(v) => onUpdate((d) => { d.meta.pagerFadeMs = v; })}
      />

      <FieldLabel label="Homepage (optional https://)">
        <TextInput
          placeholder="https://github.com/..."
          value={m.homepage}
          onChange={(e) => onUpdate((d) => { d.meta.homepage = e.target.value; })}
        />
      </FieldLabel>

      <SectionTitle>Localized Names (optional)</SectionTitle>
      <div className="flex gap-1.5 mb-2">
        <SelectInput value={newLocale} onChange={(e) => setNewLocale(e.target.value)}>
          {LOCALE_OPTIONS.map((l) => (
            <option key={l.code} value={l.code}>{l.label}</option>
          ))}
        </SelectInput>
        <button
          type="button"
          onClick={() =>
            onUpdate((d) => {
              if (!d.meta.locales[newLocale]) d.meta.locales[newLocale] = { name: d.meta.name };
            })
          }
          className="px-2.5 rounded-md border border-[#262c3a] bg-[#1c202b] hover:border-[#2dd4bf] text-[#edf1f5] cursor-pointer"
          title="Add locale"
        >
          <Plus size={14} />
        </button>
      </div>

      {localeKeys.map((code) => (
        <div key={code} className="flex items-center gap-1.5 mb-1.5">
          <span className="w-12 text-[11px] font-mono text-[#8b96a8] shrink-0">{code}</span>
          <TextInput
            value={m.locales[code]?.name || ''}
            maxLength={40}
            onChange={(e) =>
              onUpdate((d) => {
                d.meta.locales[code] = { ...d.meta.locales[code], name: e.target.value };
              })
            }
          />
          <button
            type="button"
            onClick={() =>
              onUpdate((d) => {
                delete d.meta.locales[code];
              })
            }
            className="p-1.5 rounded hover:bg-[#f87171]/15 text-[#f87171] cursor-pointer"
          >
            <Trash size={13} />
          </button>
        </div>
      ))}
    </div>
  );
};
