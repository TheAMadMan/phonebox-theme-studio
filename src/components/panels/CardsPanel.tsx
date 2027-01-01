import React, { useRef } from 'react';
import { Trash, UploadSimple } from '@phosphor-icons/react';
import {
  AssetLibrary,
  BorderStyle,
  OrnamentStyle,
  ShadowDepth,
  StoredAsset,
  ThemeRecipe,
  formatBytes,
} from '../../engine/recipe';
import { optimizeUploadedImage } from '../../engine/zipIO';
import { PillGroup, SectionTitle, SliderRow } from './PanelUI';

interface CardsPanelProps {
  recipe: ThemeRecipe;
  assets: AssetLibrary;
  side: 'dark' | 'light';
  onUpdate: (fn: (draft: ThemeRecipe) => void) => void;
  onAddAsset: (asset: StoredAsset) => void;
  onRemoveAsset: (id: string) => void;
  onToast: (msg: string, isError?: boolean) => void;
}

export const CardsPanel: React.FC<CardsPanelProps> = ({
  recipe,
  assets,
  side,
  onUpdate,
  onAddAsset,
  onRemoveAsset,
  onToast,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const effectiveSide: 'dark' | 'light' = side === 'light' && recipe.lightSide ? 'light' : 'dark';
  const cards = recipe.cards;
  const customAsset = cards.customOrnamentAssetId ? assets[cards.customOrnamentAssetId] : undefined;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const opt = await optimizeUploadedImage(file, 256);
      const assetId = 'custom-corner-ornament';
      onAddAsset({
        id: assetId,
        name: file.name,
        path: `images/corner-custom${opt.ext}`,
        mime: opt.mime,
        bytes: opt.bytes,
        kind: 'image',
      });
      onUpdate((d) => {
        d.cards.ornament = 'custom';
        d.cards.customOrnamentAssetId = assetId;
      });
      onToast(`Corner ornament loaded (${formatBytes(opt.bytes.length)}).`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load ornament image.', true);
    }
  };

  return (
    <div>
      <input ref={fileRef} type="file" accept=".svg,.png,.webp" className="hidden" onChange={handleUpload} />

      <SectionTitle>Card Geometry</SectionTitle>
      <SliderRow
        label="Corner Radius"
        value={cards.radius}
        min={0}
        max={22}
        display={`${cards.radius}px`}
        onChange={(v) => onUpdate((d) => { d.cards.radius = v; })}
      />
      <SliderRow
        label={`Card Opacity (${effectiveSide})`}
        value={Math.round(recipe.palette[effectiveSide].cardAlpha * 100)}
        min={50}
        max={100}
        display={`${Math.round(recipe.palette[effectiveSide].cardAlpha * 100)}%`}
        onChange={(v) => onUpdate((d) => { d.palette[effectiveSide].cardAlpha = v / 100; })}
      />

      <SectionTitle>Border Style</SectionTitle>
      <PillGroup<BorderStyle>
        value={cards.borderStyle}
        onChange={(v) => onUpdate((d) => { d.cards.borderStyle = v; })}
        options={[
          { value: 'hairline', label: 'Hairline' },
          { value: 'double-rim', label: 'Double-Rim' },
          { value: 'beveled', label: 'Beveled' },
          { value: 'flat', label: 'Flat' },
        ]}
      />

      <SectionTitle>Shadow Depth</SectionTitle>
      <PillGroup<ShadowDepth>
        columns={3}
        value={cards.shadowDepth}
        onChange={(v) => onUpdate((d) => { d.cards.shadowDepth = v; })}
        options={[
          { value: 'none', label: 'None' },
          { value: 'soft', label: 'Soft' },
          { value: 'deep', label: 'Deep' },
        ]}
      />

      <SectionTitle>Corner Ornaments</SectionTitle>
      <p className="text-[11px] text-[#8b96a8] mb-2">
        Pure CSS, script-free SVG, or upload your own corner badge (.svg, .png, .webp).
      </p>
      <PillGroup<OrnamentStyle>
        value={cards.ornament}
        onChange={(v) => onUpdate((d) => { d.cards.ornament = v; })}
        options={[
          { value: 'none', label: 'None' },
          { value: 'precision-ticks', label: 'Precision Ticks' },
          { value: 'filigree-brackets', label: 'Filigree Brackets' },
          { value: 'rivets', label: 'Rivets' },
          { value: 'cut-corners', label: 'Cut Corners' },
          { value: 'custom', label: 'Custom SVG/PNG' },
        ]}
      />

      {cards.ornament === 'custom' ? (
        <div className="mb-3">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-dashed border-[#384359] bg-[#1c202b] hover:border-[#2dd4bf] text-xs font-medium text-[#edf1f5] cursor-pointer"
          >
            <UploadSimple size={14} />
            {customAsset ? 'Replace Corner Badge' : 'Upload Corner Badge'}
          </button>
          {customAsset ? (
            <div className="mt-2 p-2 rounded-lg border border-[#262c3a] bg-[#1c202b] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] text-[#edf1f5] truncate">{customAsset.name}</div>
                <div className="text-[10px] text-[#8b96a8] tabular-nums">{formatBytes(customAsset.bytes.length)}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onRemoveAsset(customAsset.id);
                  onUpdate((d) => {
                    d.cards.ornament = 'precision-ticks';
                    delete d.cards.customOrnamentAssetId;
                  });
                }}
                className="p-1.5 rounded hover:bg-[#f87171]/15 text-[#f87171] cursor-pointer"
              >
                <Trash size={13} />
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {cards.ornament !== 'none' ? (
        <SliderRow
          label="Ornament Opacity"
          value={Math.round(cards.ornamentOpacity * 100)}
          min={15}
          max={100}
          display={`${Math.round(cards.ornamentOpacity * 100)}%`}
          onChange={(v) => onUpdate((d) => { d.cards.ornamentOpacity = v / 100; })}
        />
      ) : null}
    </div>
  );
};
