import React, { useRef } from 'react';
import { UploadSimple, Trash } from '@phosphor-icons/react';
import { AssetLibrary, BackdropPattern, StoredAsset, ThemeRecipe, formatBytes } from '../../engine/recipe';
import { optimizeUploadedImage } from '../../engine/zipIO';
import { ColorField, PillGroup, SectionTitle, SliderRow } from './PanelUI';

interface BackdropsPanelProps {
  recipe: ThemeRecipe;
  assets: AssetLibrary;
  side: 'dark' | 'light';
  onSideChange: (side: 'dark' | 'light') => void;
  onUpdate: (fn: (draft: ThemeRecipe) => void) => void;
  onAddAsset: (asset: StoredAsset) => void;
  onRemoveAsset: (id: string) => void;
  onToast: (msg: string, isError?: boolean) => void;
}

const PATTERNS: Array<{ value: BackdropPattern; label: string }> = [
  { value: 'grid', label: 'Drafting Grid' },
  { value: 'topo', label: 'Topo Lines' },
  { value: 'brushed', label: 'Brushed Metal' },
  { value: 'dots', label: 'Subtle Dots' },
  { value: 'vellum', label: 'Vellum Grain' },
  { value: 'radial', label: 'Radial Glow' },
];

export const BackdropsPanel: React.FC<BackdropsPanelProps> = ({
  recipe,
  assets,
  side,
  onSideChange,
  onUpdate,
  onAddAsset,
  onRemoveAsset,
  onToast,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const effectiveSide: 'dark' | 'light' = side === 'light' && recipe.lightSide ? 'light' : 'dark';
  const spec = recipe.backdrop[effectiveSide];
  const customAsset = spec.customAssetId ? assets[spec.customAssetId] : undefined;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const opt = await optimizeUploadedImage(file, 1600);
      if (opt.bytes.length > 4 * 1024 * 1024) {
        onToast('Compressed image still exceeds PhoneBox 4 MB limit.', true);
        return;
      }
      const assetId = `custom-bg-${effectiveSide}`;
      onAddAsset({
        id: assetId,
        name: file.name,
        path: `images/custom-${effectiveSide}${opt.ext}`,
        mime: opt.mime,
        bytes: opt.bytes,
        kind: 'image',
      });
      onUpdate((d) => {
        d.backdrop[effectiveSide].kind = 'custom';
        d.backdrop[effectiveSide].customAssetId = assetId;
      });
      onToast(`Backdrop loaded (${formatBytes(opt.bytes.length)}).`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load image.', true);
    }
  };

  return (
    <div>
      <input ref={fileRef} type="file" accept=".png,.jpg,.jpeg,.webp,.svg" className="hidden" onChange={handleUpload} />

      {recipe.lightSide ? (
        <>
          <SectionTitle>Editing Side</SectionTitle>
          <PillGroup
            value={effectiveSide}
            onChange={onSideChange}
            options={[
              { value: 'dark', label: 'Dark Backdrop' },
              { value: 'light', label: 'Light Backdrop' },
            ]}
          />
        </>
      ) : null}

      <SectionTitle>Backdrop Mode</SectionTitle>
      <PillGroup<'none' | 'procedural' | 'custom'>
        columns={3}
        value={spec.kind}
        onChange={(v) => onUpdate((d) => { d.backdrop[effectiveSide].kind = v; })}
        options={[
          { value: 'none', label: 'None' },
          { value: 'procedural', label: 'Generated' },
          { value: 'custom', label: 'Image' },
        ]}
      />

      {spec.kind === 'procedural' ? (
        <>
          <SectionTitle>Procedural SVG Pattern</SectionTitle>
          <p className="text-[11px] text-[#8b96a8] mb-2">
            Crisp, script-free SVG artwork under 8 KB at any screen resolution.
          </p>
          <PillGroup<BackdropPattern>
            value={spec.pattern}
            onChange={(v) => onUpdate((d) => { d.backdrop[effectiveSide].pattern = v; })}
            options={PATTERNS}
          />
          <ColorField
            label="Pattern Tint"
            value={spec.tint}
            onChange={(v) => onUpdate((d) => { d.backdrop[effectiveSide].tint = v; })}
          />
          <SliderRow
            label="Opacity"
            value={Math.round(spec.opacity * 100)}
            min={4}
            max={55}
            display={`${Math.round(spec.opacity * 100)}%`}
            onChange={(v) => onUpdate((d) => { d.backdrop[effectiveSide].opacity = v / 100; })}
          />
          <SliderRow
            label="Pattern Scale"
            value={Math.round(spec.scale * 100)}
            min={50}
            max={220}
            display={`${spec.scale.toFixed(1)}×`}
            onChange={(v) => onUpdate((d) => { d.backdrop[effectiveSide].scale = v / 100; })}
          />
        </>
      ) : null}

      {spec.kind === 'custom' ? (
        <>
          <SectionTitle>Custom Backdrop Image</SectionTitle>
          <p className="text-[11px] text-[#8b96a8] mb-3 leading-relaxed">
            PNG, JPG, WebP, or SVG. Raster images are automatically resized and converted to compact WebP.
          </p>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border border-dashed border-[#384359] bg-[#1c202b] hover:border-[#2dd4bf] text-xs font-medium text-[#edf1f5] transition-colors cursor-pointer"
          >
            <UploadSimple size={16} />
            {customAsset ? 'Replace Backdrop Image' : 'Upload Backdrop Image'}
          </button>

          {customAsset ? (
            <div className="mt-3 p-2.5 rounded-lg border border-[#262c3a] bg-[#1c202b] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#edf1f5] truncate">{customAsset.name}</div>
                <div className="text-[11px] text-[#8b96a8] tabular-nums">{formatBytes(customAsset.bytes.length)}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onRemoveAsset(customAsset.id);
                  onUpdate((d) => {
                    d.backdrop[effectiveSide].kind = 'procedural';
                    delete d.backdrop[effectiveSide].customAssetId;
                  });
                }}
                className="p-1.5 rounded hover:bg-[#f87171]/15 text-[#f87171] cursor-pointer"
                title="Remove backdrop image"
              >
                <Trash size={14} />
              </button>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
};
