import React, { useRef } from 'react';
import { Trash, UploadSimple } from '@phosphor-icons/react';
import {
  AssetLibrary,
  ButtonStyle,
  DialMarker,
  DialTrack,
  StoredAsset,
  ThemeRecipe,
  TrackStyle,
  formatBytes,
} from '../../engine/recipe';
import { optimizeUploadedImage } from '../../engine/zipIO';
import { PillGroup, SectionTitle, SliderRow, ToggleRow } from './PanelUI';

interface MetersPanelProps {
  recipe: ThemeRecipe;
  assets: AssetLibrary;
  onUpdate: (fn: (draft: ThemeRecipe) => void) => void;
  onAddAsset: (asset: StoredAsset) => void;
  onRemoveAsset: (id: string) => void;
  onToast: (msg: string, isError?: boolean) => void;
}

export const MetersPanel: React.FC<MetersPanelProps> = ({
  recipe,
  assets,
  onUpdate,
  onAddAsset,
  onRemoveAsset,
  onToast,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const { meters, controls } = recipe;
  const customAsset = meters.customDialMarkerAssetId ? assets[meters.customDialMarkerAssetId] : undefined;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const opt = await optimizeUploadedImage(file, 128);
      const assetId = 'custom-dial-marker';
      onAddAsset({
        id: assetId,
        name: file.name,
        path: `images/dial-marker-custom${opt.ext}`,
        mime: opt.mime,
        bytes: opt.bytes,
        kind: 'image',
      });
      onUpdate((d) => {
        d.meters.dialMarker = 'custom';
        d.meters.customDialMarkerAssetId = assetId;
      });
      onToast(`Dial marker loaded (${formatBytes(opt.bytes.length)}).`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load dial marker image.', true);
    }
  };

  return (
    <div>
      <input ref={fileRef} type="file" accept=".svg,.png,.webp" className="hidden" onChange={handleUpload} />

      <SectionTitle>Linear Status Bars</SectionTitle>
      <PillGroup<TrackStyle>
        value={meters.trackStyle}
        onChange={(v) => onUpdate((d) => { d.meters.trackStyle = v; })}
        options={[
          { value: 'smooth', label: 'Smooth' },
          { value: 'segmented', label: 'Segmented' },
          { value: 'ticked', label: 'Ticked Scale' },
          { value: 'pill', label: 'Pill' },
        ]}
      />
      <SliderRow
        label="Track Height"
        value={meters.trackHeight}
        min={6}
        max={14}
        display={`${meters.trackHeight}px`}
        onChange={(v) => onUpdate((d) => { d.meters.trackHeight = v; })}
      />
      <ToggleRow
        label="Danger Pulse Animation"
        description="Pulses borders when load hits ≥85% (off under reduced motion)"
        checked={meters.dangerPulse}
        onChange={(v) => onUpdate((d) => { d.meters.dangerPulse = v; })}
      />

      <SectionTitle>Radial Instrument Dials</SectionTitle>
      <PillGroup<DialTrack>
        value={meters.dialTrack}
        onChange={(v) => onUpdate((d) => { d.meters.dialTrack = v; })}
        options={[
          { value: 'solid', label: 'Solid Track' },
          { value: 'notched', label: 'Notched Ring' },
        ]}
      />
      <PillGroup<DialMarker>
        columns={2}
        value={meters.dialMarker}
        onChange={(v) => onUpdate((d) => { d.meters.dialMarker = v; })}
        options={[
          { value: 'none', label: 'None' },
          { value: 'diamond', label: 'Diamond' },
          { value: 'dot', label: 'Dot' },
          { value: 'custom', label: 'Custom' },
        ]}
      />

      {meters.dialMarker === 'custom' ? (
        <div className="mb-3">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-dashed border-[#384359] bg-[#1c202b] hover:border-[#2dd4bf] text-xs font-medium text-[#edf1f5] cursor-pointer"
          >
            <UploadSimple size={14} />
            {customAsset ? 'Replace Dial Marker' : 'Upload Dial Marker'}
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
                    d.meters.dialMarker = 'diamond';
                    delete d.meters.customDialMarkerAssetId;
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

      <SectionTitle>Buttons &amp; Keys</SectionTitle>
      <PillGroup<ButtonStyle>
        value={controls.buttonStyle}
        onChange={(v) => onUpdate((d) => { d.controls.buttonStyle = v; })}
        options={[
          { value: 'flat', label: 'Flat' },
          { value: 'raised', label: 'Raised' },
          { value: 'keycap', label: 'Keycap' },
          { value: 'plaque', label: 'Plaque' },
        ]}
      />
      <SliderRow
        label="Press Depth"
        value={controls.pressDepth}
        min={0}
        max={3}
        display={`${controls.pressDepth}px`}
        onChange={(v) => onUpdate((d) => { d.controls.pressDepth = v; })}
      />
      <ToggleRow
        label="Active Glow"
        description="Subtle accent glow when toggled or pressed"
        checked={controls.activeGlow}
        onChange={(v) => onUpdate((d) => { d.controls.activeGlow = v; })}
      />
    </div>
  );
};
