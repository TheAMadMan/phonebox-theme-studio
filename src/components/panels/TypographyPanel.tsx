import React, { useRef } from 'react';
import { UploadSimple, Trash } from '@phosphor-icons/react';
import { AssetLibrary, BUNDLED_FONTS, BundledFontId, StoredAsset, ThemeRecipe } from '../../engine/recipe';
import { FieldLabel, PillGroup, SectionTitle, SelectInput, SliderRow, ToggleRow } from './PanelUI';

interface TypographyPanelProps {
  recipe: ThemeRecipe;
  assets: AssetLibrary;
  onUpdate: (fn: (draft: ThemeRecipe) => void) => void;
  onAddAsset: (asset: StoredAsset) => void;
  onRemoveAsset: (id: string) => void;
  onToast: (msg: string, isError?: boolean) => void;
}

export const TypographyPanel: React.FC<TypographyPanelProps> = ({
  recipe,
  assets,
  onUpdate,
  onAddAsset,
  onRemoveAsset,
  onToast,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const uploadTarget = useRef<'display' | 'mono' | 'ui'>('display');
  const ty = recipe.typography;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      onToast('Font file exceeds PhoneBox 4 MB limit.', true);
      return;
    }
    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!['.woff2', '.ttf', '.otf'].includes(ext)) {
      onToast('Upload a .woff2, .ttf, or .otf font file.', true);
      return;
    }
    const target = uploadTarget.current;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const family = file.name.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9 _-]/g, ' ').trim().slice(0, 40) || 'Custom Font';
    const assetId = `custom-font-${target}`;
    const relPath = `fonts/custom-${target}${ext}`;
    onAddAsset({
      id: assetId,
      name: file.name,
      path: relPath,
      mime: ext === '.woff2' ? 'font/woff2' : ext === '.otf' ? 'font/otf' : 'font/ttf',
      bytes,
      kind: 'font',
      fontFamily: family,
    });
    onUpdate((d) => {
      if (target === 'display') {
        d.typography.displayFont = 'custom';
        d.typography.customDisplayFontId = assetId;
      } else if (target === 'mono') {
        d.typography.monoFont = 'custom';
        d.typography.customMonoFontId = assetId;
      } else {
        d.typography.uiFont = 'custom';
        d.typography.customUiFontId = assetId;
      }
    });
    onToast(`Loaded font "${family}".`);
  };

  const triggerUpload = (target: 'display' | 'mono' | 'ui') => {
    uploadTarget.current = target;
    fileRef.current?.click();
  };

  const clearCustom = (target: 'display' | 'mono' | 'ui', id?: string) => {
    if (id) onRemoveAsset(id);
    onUpdate((d) => {
      if (target === 'display') {
        d.typography.displayFont = 'system-sans';
        delete d.typography.customDisplayFontId;
      } else if (target === 'mono') {
        d.typography.monoFont = 'jetbrains-mono';
        delete d.typography.customMonoFontId;
      } else {
        d.typography.uiFont = 'system-sans';
        delete d.typography.customUiFontId;
      }
    });
  };

  return (
    <div>
      <input ref={fileRef} type="file" accept=".woff2,.ttf,.otf" className="hidden" onChange={handleUpload} />

      <SectionTitle>Font Pairings (SIL OFL Bundled)</SectionTitle>
      <p className="text-[11px] text-[#8b96a8] mb-3 leading-relaxed">
        Bundled open-source fonts and their OFL license are packaged automatically inside exported `.zip` themes.
      </p>

      <FieldLabel label="Display / Clock Font">
        <div className="flex gap-1.5">
          <SelectInput
            value={ty.displayFont}
            onChange={(e) => onUpdate((d) => { d.typography.displayFont = e.target.value as BundledFontId | 'system-sans' | 'system-serif' | 'custom'; })}
          >
            <option value="system-sans">System Sans</option>
            <option value="system-serif">System Serif (Georgia)</option>
            {BUNDLED_FONTS.map((f) => (
              <option key={f.id} value={f.id}>{f.label}</option>
            ))}
            {ty.customDisplayFontId && assets[ty.customDisplayFontId] ? (
              <option value="custom">Custom: {assets[ty.customDisplayFontId].fontFamily}</option>
            ) : null}
          </SelectInput>
          <button
            type="button"
            onClick={() => triggerUpload('display')}
            title="Upload custom font"
            className="px-2 rounded-md border border-[#262c3a] bg-[#1c202b] hover:border-[#2dd4bf] text-[#b5c0d0] cursor-pointer"
          >
            <UploadSimple size={14} />
          </button>
          {ty.displayFont === 'custom' ? (
            <button
              type="button"
              onClick={() => clearCustom('display', ty.customDisplayFontId)}
              title="Remove custom font"
              className="px-2 rounded-md border border-[#262c3a] bg-[#1c202b] hover:border-[#f87171] text-[#f87171] cursor-pointer"
            >
              <Trash size={14} />
            </button>
          ) : null}
        </div>
      </FieldLabel>

      <FieldLabel label="Tabular Data / Labels Font">
        <div className="flex gap-1.5">
          <SelectInput
            value={ty.monoFont}
            onChange={(e) => onUpdate((d) => { d.typography.monoFont = e.target.value as BundledFontId | 'system-mono' | 'custom'; })}
          >
            <option value="system-mono">System Monospace</option>
            {BUNDLED_FONTS.map((f) => (
              <option key={f.id} value={f.id}>{f.label}</option>
            ))}
            {ty.customMonoFontId && assets[ty.customMonoFontId] ? (
              <option value="custom">Custom: {assets[ty.customMonoFontId].fontFamily}</option>
            ) : null}
          </SelectInput>
          <button
            type="button"
            onClick={() => triggerUpload('mono')}
            title="Upload custom font"
            className="px-2 rounded-md border border-[#262c3a] bg-[#1c202b] hover:border-[#2dd4bf] text-[#b5c0d0] cursor-pointer"
          >
            <UploadSimple size={14} />
          </button>
          {ty.monoFont === 'custom' ? (
            <button
              type="button"
              onClick={() => clearCustom('mono', ty.customMonoFontId)}
              title="Remove custom font"
              className="px-2 rounded-md border border-[#262c3a] bg-[#1c202b] hover:border-[#f87171] text-[#f87171] cursor-pointer"
            >
              <Trash size={14} />
            </button>
          ) : null}
        </div>
      </FieldLabel>

      <FieldLabel label="Body UI Font">
        <div className="flex gap-1.5">
          <SelectInput
            value={ty.uiFont}
            onChange={(e) => onUpdate((d) => { d.typography.uiFont = e.target.value as 'system-sans' | 'system-serif' | BundledFontId | 'custom'; })}
          >
            <option value="system-sans">System Sans</option>
            <option value="system-serif">System Serif</option>
            {BUNDLED_FONTS.map((f) => (
              <option key={f.id} value={f.id}>{f.label}</option>
            ))}
            {ty.customUiFontId && assets[ty.customUiFontId] ? (
              <option value="custom">Custom: {assets[ty.customUiFontId].fontFamily}</option>
            ) : null}
          </SelectInput>
          <button
            type="button"
            onClick={() => triggerUpload('ui')}
            title="Upload custom font"
            className="px-2 rounded-md border border-[#262c3a] bg-[#1c202b] hover:border-[#2dd4bf] text-[#b5c0d0] cursor-pointer"
          >
            <UploadSimple size={14} />
          </button>
        </div>
      </FieldLabel>

      <SectionTitle>Styling</SectionTitle>
      <ToggleRow
        label="Uppercase Widget Headers"
        checked={ty.uppercaseHeaders}
        onChange={(v) => onUpdate((d) => { d.typography.uppercaseHeaders = v; })}
      />
      <SliderRow
        label="Header Letter Spacing"
        value={Math.round(ty.headerTracking * 100)}
        min={0}
        max={18}
        display={`${ty.headerTracking.toFixed(2)}em`}
        onChange={(v) => onUpdate((d) => { d.typography.headerTracking = v / 100; })}
      />
      <FieldLabel label="Clock Weight">
        <PillGroup
          columns={4}
          value={String(ty.clockWeight) as '300' | '400' | '600' | '700'}
          onChange={(v) => onUpdate((d) => { d.typography.clockWeight = Number(v) as 300 | 400 | 600 | 700; })}
          options={[
            { value: '300', label: '300' },
            { value: '400', label: '400' },
            { value: '600', label: '600' },
            { value: '700', label: '700' },
          ]}
        />
      </FieldLabel>
    </div>
  );
};
