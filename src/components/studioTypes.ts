export type StudioTab =
  | 'presets'
  | 'colors'
  | 'cards'
  | 'meters'
  | 'typography'
  | 'backdrops'
  | 'sounds'
  | 'pack'
  | 'advanced';

export type PreviewPage = 'home' | 'system' | 'sessions' | 'deck' | 'extras';

export type PreviewSideMode = 'dark' | 'light' | 'split';

export type PreviewViewport = 'phone' | 'portrait' | 'tablet' | 'browser';

export interface PreviewQaState {
  eInk: boolean;
  noShadows: boolean;
  thickSliders: boolean;
  showGlass: boolean;
  reducedMotion: boolean;
  showApproval: boolean;
  showPet: boolean;
  metricLoad: number;
  viewport: PreviewViewport;
}

export const VIEWPORT_SIZES: Record<PreviewViewport, { label: string; w: number; h: number }> = {
  phone: { label: 'Phone 780×360', w: 780, h: 360 },
  portrait: { label: 'Portrait 412×760', w: 412, h: 760 },
  tablet: { label: 'Tablet 1024×600', w: 1024, h: 600 },
  browser: { label: 'Browser 1100×620', w: 1100, h: 620 },
};
