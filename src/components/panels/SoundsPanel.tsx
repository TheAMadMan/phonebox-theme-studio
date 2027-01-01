import React, { useRef, useState } from 'react';
import { Play, UploadSimple, Trash } from '@phosphor-icons/react';
import { AssetLibrary, SOUND_SLOTS, SoundSlot, StoredAsset, SynthPresetId, ThemeRecipe, formatBytes } from '../../engine/recipe';
import { SYNTH_PRESETS, synthesizeSlotWav } from '../../engine/soundSynth';
import { FieldLabel, PillGroup, SectionTitle, SelectInput, SliderRow } from './PanelUI';

interface SoundsPanelProps {
  recipe: ThemeRecipe;
  assets: AssetLibrary;
  onUpdate: (fn: (draft: ThemeRecipe) => void) => void;
  onAddAsset: (asset: StoredAsset) => void;
  onRemoveAsset: (id: string) => void;
  onToast: (msg: string, isError?: boolean) => void;
}

const SLOT_LABELS: Record<SoundSlot, string> = {
  tap: 'Button Tap',
  page: 'Page Swipe',
  finish: 'Task Finish',
  approval: 'Approval Alert',
  notify: 'Notification',
};

export const SoundsPanel: React.FC<SoundsPanelProps> = ({
  recipe,
  assets,
  onUpdate,
  onAddAsset,
  onRemoveAsset,
  onToast,
}) => {
  const [activeSlot, setActiveSlot] = useState<SoundSlot>('tap');
  const [playing, setPlaying] = useState<SoundSlot | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const spec = recipe.sounds[activeSlot];
  const customAsset = spec.customAssetId ? assets[spec.customAssetId] : undefined;

  const audition = (slot: SoundSlot) => {
    const s = recipe.sounds[slot];
    if (s.mode === 'off') return;
    let blob: Blob;
    if (s.mode === 'custom' && s.customAssetId && assets[s.customAssetId]) {
      const a = assets[s.customAssetId];
      blob = new Blob([a.bytes as unknown as BlobPart], { type: a.mime });
    } else {
      const wav = synthesizeSlotWav(slot, s);
      blob = new Blob([wav as unknown as BlobPart], { type: 'audio/wav' });
    }
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    setPlaying(slot);
    const cleanup = () => {
      URL.revokeObjectURL(url);
      setPlaying((cur) => (cur === slot ? null : cur));
    };
    audio.onended = cleanup;
    audio.onerror = cleanup;
    audio.play().catch(() => {
      cleanup();
      onToast('Browser blocked audio playback — click Play again.', true);
    });
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 512 * 1024) {
      onToast('Audio file exceeds PhoneBox 512 KB cap per sound.', true);
      return;
    }
    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!['.wav', '.ogg', '.mp3'].includes(ext)) {
      onToast('Upload a .wav, .ogg, or .mp3 audio file.', true);
      return;
    }
    const assetId = `custom-sound-${activeSlot}`;
    const bytes = new Uint8Array(await file.arrayBuffer());
    onAddAsset({
      id: assetId,
      name: file.name,
      path: `sounds/${activeSlot}${ext}`,
      mime: ext === '.ogg' ? 'audio/ogg' : ext === '.mp3' ? 'audio/mpeg' : 'audio/wav',
      bytes,
      kind: 'sound',
    });
    onUpdate((d) => {
      d.sounds[activeSlot].mode = 'custom';
      d.sounds[activeSlot].customAssetId = assetId;
    });
    onToast(`Loaded ${SLOT_LABELS[activeSlot]} sound (${formatBytes(bytes.length)}).`);
  };

  const applyFamilyToAll = (preset: SynthPresetId) => {
    onUpdate((d) => {
      for (const slot of SOUND_SLOTS) {
        d.sounds[slot].mode = 'synth';
        d.sounds[slot].preset = preset;
      }
    });
    onToast(`Applied "${preset}" across all 5 slots.`);
  };

  return (
    <div>
      <input ref={fileRef} type="file" accept=".wav,.ogg,.mp3" className="hidden" onChange={handleUpload} />

      <SectionTitle>Sound Slots (5)</SectionTitle>
      <div className="flex flex-col gap-1.5 mb-4">
        {SOUND_SLOTS.map((slot) => {
          const s = recipe.sounds[slot];
          const selected = slot === activeSlot;
          return (
            <div
              key={slot}
              className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border transition-colors ${
                selected ? 'border-[#2dd4bf] bg-[#2dd4bf]/10' : 'border-[#262c3a] bg-[#1c202b]'
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveSlot(slot)}
                className="flex-1 text-left cursor-pointer min-w-0"
              >
                <div className="text-xs font-medium text-[#edf1f5]">{SLOT_LABELS[slot]}</div>
                <div className="text-[10px] text-[#8b96a8] truncate">
                  {s.mode === 'off' ? 'Silent' : s.mode === 'custom' ? (s.customAssetId && assets[s.customAssetId]?.name) || 'Custom audio' : `Synth · ${s.preset}`}
                </div>
              </button>
              <button
                type="button"
                disabled={s.mode === 'off'}
                onClick={() => audition(slot)}
                className={`p-1.5 rounded-md border text-[#edf1f5] transition-colors ${
                  s.mode === 'off'
                    ? 'opacity-35 border-[#262c3a] cursor-not-allowed'
                    : playing === slot
                      ? 'border-[#2dd4bf] bg-[#2dd4bf] text-[#0f1115] cursor-pointer'
                      : 'border-[#333c4f] bg-[#0f1115] hover:border-[#2dd4bf] cursor-pointer'
                }`}
                title={`Play ${SLOT_LABELS[slot]}`}
              >
                <Play size={13} weight="fill" />
              </button>
            </div>
          );
        })}
      </div>

      <SectionTitle>Edit: {SLOT_LABELS[activeSlot]}</SectionTitle>
      <PillGroup<'off' | 'synth' | 'custom'>
        columns={3}
        value={spec.mode}
        onChange={(v) => onUpdate((d) => { d.sounds[activeSlot].mode = v; })}
        options={[
          { value: 'off', label: 'Off' },
          { value: 'synth', label: 'Synth' },
          { value: 'custom', label: 'Upload' },
        ]}
      />

      {spec.mode === 'synth' ? (
        <>
          <FieldLabel label="Synth Preset">
            <SelectInput
              value={spec.preset}
              onChange={(e) => onUpdate((d) => { d.sounds[activeSlot].preset = e.target.value as SynthPresetId; })}
            >
              {SYNTH_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} — {p.description}
                </option>
              ))}
            </SelectInput>
          </FieldLabel>
          <SliderRow
            label="Pitch"
            value={Math.round(spec.pitch * 100)}
            min={50}
            max={200}
            display={`${spec.pitch.toFixed(2)}×`}
            onChange={(v) => onUpdate((d) => { d.sounds[activeSlot].pitch = v / 100; })}
          />
          <SliderRow
            label="Decay"
            value={Math.round(spec.decay * 100)}
            min={10}
            max={100}
            display={`${Math.round(spec.decay * 100)}%`}
            onChange={(v) => onUpdate((d) => { d.sounds[activeSlot].decay = v / 100; })}
          />
          <SliderRow
            label="Volume"
            value={Math.round(spec.volume * 100)}
            min={10}
            max={100}
            display={`${Math.round(spec.volume * 100)}%`}
            onChange={(v) => onUpdate((d) => { d.sounds[activeSlot].volume = v / 100; })}
          />
          <div className="flex gap-1.5 mt-2">
            <button
              type="button"
              onClick={() => audition(activeSlot)}
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-[#2dd4bf]/15 border border-[#2dd4bf]/70 text-[#2dd4bf] text-xs font-medium cursor-pointer"
            >
              <Play size={13} weight="fill" /> Preview WAV
            </button>
            <button
              type="button"
              onClick={() => applyFamilyToAll(spec.preset)}
              className="flex-1 py-1.5 rounded-md border border-[#323b4e] bg-[#1c202b] hover:border-[#2dd4bf] text-[11px] font-medium text-[#edf1f5] cursor-pointer"
            >
              Use on All 5
            </button>
          </div>
        </>
      ) : null}

      {spec.mode === 'custom' ? (
        <div className="mt-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-dashed border-[#384359] bg-[#1c202b] hover:border-[#2dd4bf] text-xs font-medium text-[#edf1f5] cursor-pointer"
          >
            <UploadSimple size={15} />
            Upload .wav / .ogg / .mp3 (max 512 KB)
          </button>
          {customAsset ? (
            <div className="mt-2 p-2.5 rounded-lg border border-[#262c3a] bg-[#1c202b] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs text-[#edf1f5] truncate">{customAsset.name}</div>
                <div className="text-[11px] text-[#8b96a8] tabular-nums">{formatBytes(customAsset.bytes.length)}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onRemoveAsset(customAsset.id);
                  onUpdate((d) => {
                    d.sounds[activeSlot].mode = 'synth';
                    delete d.sounds[activeSlot].customAssetId;
                  });
                }}
                className="p-1.5 rounded hover:bg-[#f87171]/15 text-[#f87171] cursor-pointer"
              >
                <Trash size={14} />
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
