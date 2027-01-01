import React from 'react';
import { BorderStyle, OrnamentStyle, ShadowDepth, ThemeRecipe } from '../../engine/recipe';
import { PillGroup, SectionTitle, SliderRow } from './PanelUI';

interface CardsPanelProps {
  recipe: ThemeRecipe;
  side: 'dark' | 'light';
  onUpdate: (fn: (draft: ThemeRecipe) => void) => void;
}

export const CardsPanel: React.FC<CardsPanelProps> = ({ recipe, side, onUpdate }) => {
  const effectiveSide: 'dark' | 'light' = side === 'light' && recipe.lightSide ? 'light' : 'dark';
  const cards = recipe.cards;

  return (
    <div>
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
        Rendered with pure CSS or script-free SVGs generated at export time.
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
        ]}
      />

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
