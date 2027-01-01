import React from 'react';
import { ButtonStyle, DialMarker, DialTrack, ThemeRecipe, TrackStyle } from '../../engine/recipe';
import { PillGroup, SectionTitle, SliderRow, ToggleRow } from './PanelUI';

interface MetersPanelProps {
  recipe: ThemeRecipe;
  onUpdate: (fn: (draft: ThemeRecipe) => void) => void;
}

export const MetersPanel: React.FC<MetersPanelProps> = ({ recipe, onUpdate }) => {
  const { meters, controls } = recipe;

  return (
    <div>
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
        columns={3}
        value={meters.dialMarker}
        onChange={(v) => onUpdate((d) => { d.meters.dialMarker = v; })}
        options={[
          { value: 'none', label: 'None' },
          { value: 'diamond', label: 'Diamond' },
          { value: 'dot', label: 'Dot' },
        ]}
      />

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
