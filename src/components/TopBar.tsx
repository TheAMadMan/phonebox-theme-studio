import React, { useRef } from 'react';
import {
  ArrowCounterClockwise,
  ArrowUUpLeft,
  ArrowUUpRight,
  DownloadSimple,
  FolderOpen,
  Palette,
  Question,
  ShareNetwork,
  Shuffle,
  UploadSimple,
} from '@phosphor-icons/react';
import { supportsDirectorySave } from '../engine/zipIO';

interface TopBarProps {
  themeName: string;
  canUndo: boolean;
  canRedo: boolean;
  canExport: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onReset: () => void;
  onSurprise: () => void;
  onOpenInstallGuide: () => void;
  onShareLink: () => void;
  onImportZip: (file: File) => void;
  onExportZip: () => void;
  onSaveFolder: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  themeName,
  canUndo,
  canRedo,
  canExport,
  onUndo,
  onRedo,
  onReset,
  onSurprise,
  onOpenInstallGuide,
  onShareLink,
  onImportZip,
  onExportZip,
  onSaveFolder,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const showDirSave = supportsDirectorySave();

  return (
    <header className="h-13 shrink-0 px-3.5 border-b border-[#262c3a] bg-[#151820] flex items-center justify-between gap-3">
      <input
        ref={fileRef}
        type="file"
        accept=".zip"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) onImportZip(f);
        }}
      />

      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-7 h-7 rounded-md bg-[#2dd4bf]/15 border border-[#2dd4bf]/45 flex items-center justify-center text-[#2dd4bf] shrink-0">
          <Palette size={17} weight="duotone" />
        </div>
        <div className="hidden sm:flex items-baseline gap-2 min-w-0">
          <span className="text-sm font-semibold text-[#edf1f5] whitespace-nowrap">
            PhoneBox Theme Studio
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#0f1115] border border-[#2c3445] text-[#96a2b4]">
            api: 1
          </span>
          <span className="hidden lg:inline text-xs text-[#7f8c9f] truncate">
            {themeName}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          className="p-1.5 rounded-md border border-[#262c3a] bg-[#1c202b] text-[#edf1f5] hover:border-[#3c4559] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        >
          <ArrowUUpLeft size={15} />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Shift+Z)"
          className="p-1.5 rounded-md border border-[#262c3a] bg-[#1c202b] text-[#edf1f5] hover:border-[#3c4559] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        >
          <ArrowUUpRight size={15} />
        </button>
        <button
          type="button"
          onClick={onReset}
          title="Reset to default preset"
          className="hidden sm:inline-flex p-1.5 rounded-md border border-[#262c3a] bg-[#1c202b] text-[#b5c0d0] hover:border-[#3c4559] hover:text-[#edf1f5] cursor-pointer"
        >
          <ArrowCounterClockwise size={15} />
        </button>

        <button
          type="button"
          onClick={onSurprise}
          title="Generate a random AA-accessible theme"
          className="hidden md:inline-flex p-1.5 rounded-md border border-[#262c3a] bg-[#1c202b] text-[#2dd4bf] hover:border-[#2dd4bf] cursor-pointer"
        >
          <Shuffle size={15} />
        </button>

        <button
          type="button"
          onClick={onOpenInstallGuide}
          title="How to install in PhoneBox"
          className="p-1.5 rounded-md border border-[#262c3a] bg-[#1c202b] text-[#b5c0d0] hover:border-[#3c4559] hover:text-[#edf1f5] cursor-pointer"
        >
          <Question size={15} />
        </button>

        <span className="w-px h-5 bg-[#262c3a] mx-0.5 sm:mx-1" />

        <button
          type="button"
          onClick={onShareLink}
          title="Copy shareable theme link"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#262c3a] bg-[#1c202b] hover:border-[#3c4559] text-xs font-medium text-[#edf1f5] whitespace-nowrap cursor-pointer"
        >
          <ShareNetwork size={14} />
          <span className="hidden md:inline">Share</span>
        </button>

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          title="Import .zip theme package"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#262c3a] bg-[#1c202b] hover:border-[#3c4559] text-xs font-medium text-[#edf1f5] whitespace-nowrap cursor-pointer"
        >
          <UploadSimple size={14} />
          <span className="hidden sm:inline">Import .zip</span>
        </button>

        {showDirSave ? (
          <button
            type="button"
            disabled={!canExport}
            onClick={onSaveFolder}
            title="Save directly into PhoneBox's themes folder"
            className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#262c3a] bg-[#1c202b] hover:border-[#3c4559] text-xs font-medium text-[#edf1f5] disabled:opacity-40 whitespace-nowrap cursor-pointer"
          >
            <FolderOpen size={14} />
            Save Folder
          </button>
        ) : null}

        <button
          type="button"
          disabled={!canExport}
          onClick={onExportZip}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#2dd4bf] hover:bg-[#5eead4] text-[#0b1116] text-xs font-semibold whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] transition-transform cursor-pointer"
        >
          <DownloadSimple size={15} weight="bold" />
          Export .zip
        </button>
      </div>
    </header>
  );
};
