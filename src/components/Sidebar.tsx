import React from 'react';
import {
  Code,
  FrameCorners,
  Gauge,
  Image,
  Package,
  Palette,
  SpeakerHigh,
  Swatches,
  TextT,
} from '@phosphor-icons/react';
import { StudioTab } from './studioTypes';

interface SidebarProps {
  activeTab: StudioTab;
  onTabChange: (tab: StudioTab) => void;
  children: React.ReactNode;
}

const TABS: Array<{ id: StudioTab; label: string; icon: React.ReactNode }> = [
  { id: 'presets', label: 'Presets', icon: <Swatches size={18} /> },
  { id: 'colors', label: 'Colors', icon: <Palette size={18} /> },
  { id: 'cards', label: 'Cards', icon: <FrameCorners size={18} /> },
  { id: 'meters', label: 'Meters', icon: <Gauge size={18} /> },
  { id: 'typography', label: 'Fonts', icon: <TextT size={18} /> },
  { id: 'backdrops', label: 'Backdrops', icon: <Image size={18} /> },
  { id: 'sounds', label: 'Sounds', icon: <SpeakerHigh size={18} /> },
  { id: 'pack', label: 'Pack Info', icon: <Package size={18} /> },
  { id: 'advanced', label: 'Pro CSS', icon: <Code size={18} /> },
];

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange, children }) => (
  <aside className="flex flex-col lg:flex-row shrink-0 lg:order-first w-full flex-1 lg:flex-none lg:w-[348px] min-h-0 lg:h-full border-t lg:border-t-0 lg:border-r border-[#262c3a] bg-[#151820]">
    <nav className="shrink-0 w-full lg:w-[62px] border-b lg:border-b-0 lg:border-r border-[#262c3a] bg-[#11141b] flex flex-row lg:flex-col items-center px-2 py-1.5 lg:px-0 lg:py-2 gap-1 overflow-x-auto lg:overflow-y-auto no-scrollbar">
      {TABS.map((tab) => {
        const active = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            title={tab.label}
            className={`shrink-0 px-2.5 lg:px-0 lg:w-[50px] py-1.5 rounded-lg flex flex-col items-center gap-0.5 transition-colors cursor-pointer ${
              active
                ? 'bg-[#2dd4bf]/15 text-[#2dd4bf]'
                : 'text-[#8b96a8] hover:text-[#edf1f5] hover:bg-[#1c202b]'
            }`}
          >
            {tab.icon}
            <span className="text-[9px] font-medium leading-tight whitespace-nowrap">{tab.label}</span>
          </button>
        );
      })}
    </nav>
    <div className="flex-1 min-w-0 min-h-0 overflow-y-auto p-3.5">{children}</div>
  </aside>
);
