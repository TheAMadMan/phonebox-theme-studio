import React, { useEffect } from 'react';
import { Copy, X } from '@phosphor-icons/react';

interface InstallGuideModalProps {
  themeId: string;
  themeName: string;
  onClose: () => void;
  onToast: (msg: string, isError?: boolean) => void;
}

export const InstallGuideModal: React.FC<InstallGuideModalProps> = ({
  themeId,
  themeName,
  onClose,
  onToast,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const paths = [
    { os: 'Windows', path: `%APPDATA%\\PhoneBox\\themes\\${themeId}\\` },
    { os: 'Linux', path: `~/.config/PhoneBox/themes/${themeId}/` },
    { os: 'macOS', path: `~/Library/Application Support/PhoneBox/themes/${themeId}/` },
  ];

  const copyPath = async (os: string, p: string) => {
    try {
      await navigator.clipboard.writeText(p);
      onToast(`Copied ${os} folder path.`);
    } catch {
      onToast('Could not copy path.', true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-xl border border-[#2c3445] bg-[#151820] shadow-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#262c3a] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#edf1f5]">Install &ldquo;{themeName}&rdquo; in PhoneBox</h2>
            <p className="text-[11px] text-[#8b96a8]">PhoneBox Custom Theme Package (api: 1)</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-[#1c202b] text-[#9aa6b8] hover:text-[#edf1f5] cursor-pointer"
            title="Close"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-4 flex flex-col gap-4 text-xs text-[#cbd5e1] leading-relaxed">
          <div>
            <h3 className="text-xs font-semibold text-[#edf1f5] mb-1.5">Option 1 · Recommended (.zip upload)</h3>
            <ol className="list-decimal list-inside space-y-1 text-[#b5c0d0]">
              <li>Click <strong className="text-[#edf1f5]">Export .zip</strong> in the top bar.</li>
              <li>Open PhoneBox <strong className="text-[#edf1f5]">Settings › General › Custom themes</strong>.</li>
              <li>Click <strong className="text-[#edf1f5]">Install .zip</strong> and pick the downloaded file.</li>
              <li>Select your theme under <strong className="text-[#edf1f5]">Display › Theme</strong>.</li>
            </ol>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-[#edf1f5] mb-1.5">Option 2 · Manual Folder Install + Rescan</h3>
            <p className="text-[11px] text-[#8b96a8] mb-2">
              Unzip (or use Chrome/Edge <strong className="text-[#edf1f5]">Save Folder</strong>) directly into your PhoneBox themes folder, then click <strong className="text-[#edf1f5]">Rescan</strong> in Settings:
            </p>
            <div className="flex flex-col gap-1.5">
              {paths.map((item) => (
                <div
                  key={item.os}
                  className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-[#262c3a] bg-[#0f1115]"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-[#8b96a8] mr-2">
                      {item.os}
                    </span>
                    <code className="text-[11px] font-mono text-[#edf1f5] break-all">{item.path}</code>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyPath(item.os, item.path)}
                    className="shrink-0 p-1.5 rounded border border-[#2c3445] bg-[#1c202b] hover:border-[#2dd4bf] text-[#b5c0d0] hover:text-[#edf1f5] cursor-pointer"
                    title={`Copy ${item.os} path`}
                  >
                    <Copy size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="text-[11px] text-[#8b96a8] p-2.5 rounded-lg border border-[#262c3a] bg-[#1c202b]">
            Both Android devices and Browser Panels render your exported theme automatically once selected.
          </div>
        </div>
      </div>
    </div>
  );
};
