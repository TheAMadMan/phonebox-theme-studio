import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Desktop,
  PawPrint,
  ShieldWarning,
  SlidersHorizontal,
} from '@phosphor-icons/react';
import { compileThemePackageFiles } from './engine/compileCss';
import { generateSurpriseRecipe, getPresetCopy } from './engine/presets';
import {
  AssetLibrary,
  BUNDLED_FONTS,
  StoredAsset,
  ThemeRecipe,
  cloneRecipe,
} from './engine/recipe';
import { buildShareUrl, decodeShareHash, encodeShareHash } from './engine/shareLink';
import { validateThemePackage } from './engine/validatePackage';
import { exportThemeZip, importThemeZip, saveThemeToDirectory } from './engine/zipIO';
import { InstallGuideModal } from './components/InstallGuideModal';
import { PreflightBar } from './components/PreflightBar';
import { PreviewCanvas } from './components/PreviewCanvas';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import {
  PreviewPage,
  PreviewQaState,
  PreviewSideMode,
  PreviewViewport,
  StudioTab,
} from './components/studioTypes';
import { AdvancedCssPanel } from './components/panels/AdvancedCssPanel';
import { BackdropsPanel } from './components/panels/BackdropsPanel';
import { CardsPanel } from './components/panels/CardsPanel';
import { ColorsPanel } from './components/panels/ColorsPanel';
import { MetersPanel } from './components/panels/MetersPanel';
import { PackInfoPanel } from './components/panels/PackInfoPanel';
import { PresetsPanel } from './components/panels/PresetsPanel';
import { SoundsPanel } from './components/panels/SoundsPanel';
import { TypographyPanel } from './components/panels/TypographyPanel';

const STORAGE_KEY = 'pb-studio-recipe-v1';
const MAX_HISTORY = 40;

function loadInitialRecipe(): { recipe: ThemeRecipe; fromShare: boolean } {
  try {
    const shared = decodeShareHash(window.location.hash);
    if (shared) return { recipe: shared, fromShare: true };
  } catch {
    // ignore invalid hash
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ThemeRecipe;
      if (parsed && parsed.studioVersion === 1 && parsed.meta && parsed.palette) {
        return { recipe: parsed, fromShare: false };
      }
    }
  } catch {
    // ignore corrupt storage
  }
  return { recipe: getPresetCopy(0), fromShare: false };
}

export const App: React.FC = () => {
  const initial = useMemo(() => loadInitialRecipe(), []);
  const [recipe, setRecipe] = useState<ThemeRecipe>(initial.recipe);
  const [past, setPast] = useState<ThemeRecipe[]>([]);
  const [future, setFuture] = useState<ThemeRecipe[]>([]);
  const [assets, setAssets] = useState<AssetLibrary>({});
  const [bundledFonts, setBundledFonts] = useState<Record<string, Uint8Array>>({});

  const [activeTab, setActiveTab] = useState<StudioTab>('presets');
  const [activePage, setActivePage] = useState<PreviewPage>('home');
  const [sideMode, setSideMode] = useState<PreviewSideMode>('dark');
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [qa, setQa] = useState<PreviewQaState>({
    eInk: false,
    noShadows: false,
    thickSliders: false,
    showGlass: false,
    reducedMotion: false,
    showApproval: false,
    showPet: false,
    metricLoad: 48,
    viewport: 'phone',
  });
  const [toast, setToast] = useState<{ msg: string; isError: boolean } | null>(() =>
    initial.fromShare ? { msg: `Loaded shared theme: "${initial.recipe.meta.name}"`, isError: false } : null,
  );

  const showToast = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist recipe draft locally so reloads never lose work.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(recipe));
    } catch {
      // ignore quota errors
    }
  }, [recipe]);

  // Load bundled SIL OFL fonts + license once from ./fonts/.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const files: Record<string, Uint8Array> = {};
      const names = [...BUNDLED_FONTS.map((f) => f.fileName), 'OFL-1.1.txt'];
      await Promise.all(
        names.map(async (name) => {
          try {
            const res = await fetch(`./fonts/${name}`);
            if (res.ok) files[name] = new Uint8Array(await res.arrayBuffer());
          } catch {
            // tolerate missing font during partial dev setup
          }
        }),
      );
      if (!cancelled) setBundledFonts(files);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const updateRecipe = useCallback((fn: (draft: ThemeRecipe) => void) => {
    setRecipe((prev) => {
      const next = cloneRecipe(prev);
      fn(next);
      setPast((p) => (p.length >= MAX_HISTORY ? [...p.slice(1), prev] : [...p, prev]));
      setFuture([]);
      return next;
    });
  }, []);

  const undo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const previous = p[p.length - 1];
      setFuture((f) => [recipe, ...f.slice(0, MAX_HISTORY - 1)]);
      setRecipe(previous);
      return p.slice(0, -1);
    });
  }, [recipe]);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), recipe]);
      setRecipe(next);
      return f.slice(1);
    });
  }, [recipe]);

  // Keyboard Undo / Redo
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  const compiled = useMemo(
    () => compileThemePackageFiles(recipe, assets, bundledFonts, true),
    [recipe, assets, bundledFonts],
  );
  const report = useMemo(() => validateThemePackage(compiled.files), [compiled.files]);

  const handleImportFile = useCallback(
    async (file: File) => {
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const res = importThemeZip(bytes);
        setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), recipe]);
        setFuture([]);
        setRecipe(res.recipe);
        setAssets(res.assets);
        if (!res.recipe.lightSide) setSideMode('dark');
        showToast(
          res.rawExternalImport
            ? `Imported "${res.recipe.meta.name}" (assets preserved; raw CSS in Pro CSS).`
            : `Imported "${res.recipe.meta.name}" — ready to edit visually.`,
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to import .zip package.', true);
      }
    },
    [recipe, showToast],
  );

  // Drag-and-drop .zip import onto the studio window.
  useEffect(() => {
    const onDragOver = (e: DragEvent) => {
      if (e.dataTransfer?.types?.includes('Files')) e.preventDefault();
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer?.files?.[0];
      if (file && file.name.toLowerCase().endsWith('.zip')) {
        handleImportFile(file);
      }
    };
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
    };
  }, [handleImportFile]);

  const handleExportZip = () => {
    try {
      const zip = exportThemeZip(compiled);
      const blob = new Blob([zip as unknown as BlobPart], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${compiled.manifest.id}-v${compiled.manifest.version}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Exported ${a.download}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed.', true);
    }
  };

  const handleSaveFolder = async () => {
    try {
      await saveThemeToDirectory(compiled);
      showToast(`Saved "${compiled.manifest.id}" folder! Click Rescan in PhoneBox Settings.`);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      showToast(err instanceof Error ? err.message : 'Folder save failed.', true);
    }
  };

  const handleShareLink = async () => {
    try {
      const hash = encodeShareHash(recipe);
      const url = buildShareUrl(recipe);
      window.history.replaceState(null, '', hash);
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
      const hasCustomBinaries = Object.keys(assets).length > 0;
      showToast(
        hasCustomBinaries
          ? 'Share link copied! (Note: custom uploaded files stay local — share the .zip to include them.)'
          : 'Shareable theme link copied to clipboard!',
      );
    } catch {
      showToast('Updated URL hash — copy the link from your address bar.', false);
    }
  };

  const handleAddAsset = (asset: StoredAsset) => {
    setAssets((prev) => ({ ...prev, [asset.id]: asset }));
  };

  const handleRemoveAsset = (id: string) => {
    setAssets((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const effectiveSideMode: PreviewSideMode = recipe.lightSide ? sideMode : 'dark';
  const editSide: 'dark' | 'light' = effectiveSideMode === 'light' ? 'light' : 'dark';
  const handleEditSideChange = (nextSide: 'dark' | 'light') => setSideMode(nextSide);

  const renderPanel = () => {
    switch (activeTab) {
      case 'presets':
        return (
          <PresetsPanel
            currentId={recipe.meta.id}
            currentRecipe={recipe}
            onApplyPreset={(next) => {
              setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), recipe]);
              setFuture([]);
              setRecipe(next);
              if (!next.lightSide) setSideMode('dark');
              showToast(`Applied "${next.meta.name}" template.`);
            }}
          />
        );
      case 'colors':
        return <ColorsPanel recipe={recipe} side={editSide} onSideChange={handleEditSideChange} onUpdate={updateRecipe} />;
      case 'cards':
        return (
          <CardsPanel
            recipe={recipe}
            assets={assets}
            side={editSide}
            onUpdate={updateRecipe}
            onAddAsset={handleAddAsset}
            onRemoveAsset={handleRemoveAsset}
            onToast={showToast}
          />
        );
      case 'meters':
        return (
          <MetersPanel
            recipe={recipe}
            assets={assets}
            onUpdate={updateRecipe}
            onAddAsset={handleAddAsset}
            onRemoveAsset={handleRemoveAsset}
            onToast={showToast}
          />
        );
      case 'typography':
        return (
          <TypographyPanel
            recipe={recipe}
            assets={assets}
            onUpdate={updateRecipe}
            onAddAsset={handleAddAsset}
            onRemoveAsset={handleRemoveAsset}
            onToast={showToast}
          />
        );
      case 'backdrops':
        return (
          <BackdropsPanel
            recipe={recipe}
            assets={assets}
            side={editSide}
            onSideChange={handleEditSideChange}
            onUpdate={updateRecipe}
            onAddAsset={handleAddAsset}
            onRemoveAsset={handleRemoveAsset}
            onToast={showToast}
          />
        );
      case 'sounds':
        return (
          <SoundsPanel
            recipe={recipe}
            assets={assets}
            onUpdate={updateRecipe}
            onAddAsset={handleAddAsset}
            onRemoveAsset={handleRemoveAsset}
            onToast={showToast}
          />
        );
      case 'pack':
        return <PackInfoPanel recipe={recipe} previewSvg={compiled.previewSvg} onUpdate={updateRecipe} />;
      case 'advanced':
        return <AdvancedCssPanel recipe={recipe} compiled={compiled} onUpdate={updateRecipe} />;
    }
  };

  return (
    <div className="h-[100dvh] w-screen flex flex-col overflow-hidden bg-[#0f1115] text-[#edf1f5]">
      <TopBar
        themeName={recipe.meta.name}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        canExport={report.ok}
        onUndo={undo}
        onRedo={redo}
        onReset={() => {
          setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), recipe]);
          setFuture([]);
          setRecipe(getPresetCopy(0));
          setAssets({});
          setSideMode('dark');
          showToast('Reset to Obsidian Studio.');
        }}
        onSurprise={() => {
          const next = generateSurpriseRecipe(recipe.meta, false);
          setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), recipe]);
          setFuture([]);
          setRecipe(next);
          showToast(`Generated "${next.meta.name}"!`);
        }}
        onOpenInstallGuide={() => setShowInstallGuide(true)}
        onShareLink={handleShareLink}
        onImportZip={handleImportFile}
        onExportZip={handleExportZip}
        onSaveFolder={handleSaveFolder}
      />

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        <main className="h-[44vh] min-h-[240px] lg:h-auto lg:flex-1 shrink-0 lg:shrink min-w-0 flex flex-col min-h-0">
          {/* Preview Page & QA Toolbar */}
          <div className="shrink-0 px-2.5 py-1.5 border-b border-[#262c3a] bg-[#13161d] flex items-center lg:flex-wrap justify-between gap-x-2 gap-y-1.5 overflow-x-auto lg:overflow-x-visible no-scrollbar">
            <div className="flex items-center gap-1 shrink-0">
              {([
                { id: 'home', label: 'Home' },
                { id: 'system', label: 'System' },
                { id: 'sessions', label: 'AI Sessions' },
                { id: 'deck', label: 'Control Deck' },
                { id: 'extras', label: 'Desk & Extras' },
              ] as Array<{ id: PreviewPage; label: string }>).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActivePage(p.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    activePage === p.id
                      ? 'bg-[#2dd4bf]/15 text-[#2dd4bf] border border-[#2dd4bf]/50'
                      : 'text-[#9aa6b8] hover:text-[#edf1f5] border border-transparent hover:bg-[#1c202b]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {recipe.lightSide ? (
                <div className="inline-flex rounded-md border border-[#262c3a] bg-[#1c202b] p-0.5">
                  {(['dark', 'light', 'split'] as PreviewSideMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSideMode(m)}
                      className={`px-2 py-0.5 rounded text-[10px] font-medium capitalize cursor-pointer whitespace-nowrap ${
                        effectiveSideMode === m
                          ? 'bg-[#2dd4bf]/20 text-[#2dd4bf]'
                          : 'text-[#9aa6b8] hover:text-[#edf1f5]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              ) : null}

              <button
                type="button"
                onClick={() => setQa((q) => ({ ...q, showPet: !q.showPet }))}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] border whitespace-nowrap cursor-pointer ${
                  qa.showPet
                    ? 'border-[#2dd4bf] bg-[#2dd4bf]/15 text-[#2dd4bf]'
                    : 'border-[#262c3a] bg-[#1c202b] text-[#9aa6b8] hover:text-[#edf1f5]'
                }`}
                title="Toggle pet companion overlay preview"
              >
                <PawPrint size={13} />
                Pet
              </button>

              <button
                type="button"
                onClick={() => setQa((q) => ({ ...q, showApproval: !q.showApproval }))}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] border whitespace-nowrap cursor-pointer ${
                  qa.showApproval
                    ? 'border-[#f87171] bg-[#f87171]/15 text-[#fca5a5]'
                    : 'border-[#262c3a] bg-[#1c202b] text-[#9aa6b8] hover:text-[#edf1f5]'
                }`}
                title="Toggle AI permission approval modal"
              >
                <ShieldWarning size={13} />
                Alert
              </button>

              {([
                { key: 'eInk', label: 'E-Ink' },
                { key: 'showGlass', label: 'Glass' },
                { key: 'thickSliders', label: 'Thick Sliders' },
                { key: 'noShadows', label: 'No Shadows' },
                { key: 'reducedMotion', label: 'No Motion' },
              ] as const).map((toggle) => (
                <button
                  key={toggle.key}
                  type="button"
                  onClick={() => setQa((q) => ({ ...q, [toggle.key]: !q[toggle.key] }))}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border whitespace-nowrap cursor-pointer ${
                    qa[toggle.key]
                      ? 'border-[#2dd4bf] bg-[#2dd4bf]/15 text-[#2dd4bf]'
                      : 'border-[#262c3a] bg-[#1c202b] text-[#8b96a8] hover:text-[#edf1f5]'
                  }`}
                >
                  {toggle.label}
                </button>
              ))}

              <div className="flex items-center gap-1.5 pl-1.5 border-l border-[#262c3a]">
                <SlidersHorizontal size={13} className="text-[#8b96a8]" />
                <input
                  type="range"
                  min={10}
                  max={98}
                  value={qa.metricLoad}
                  onChange={(e) => setQa((q) => ({ ...q, metricLoad: Number(e.target.value) }))}
                  className="studio-range w-16"
                  title={`Simulated load: ${qa.metricLoad}%`}
                />
                <span className="text-[10px] text-[#9aa6b8] tabular-nums w-7">{qa.metricLoad}%</span>
              </div>

              <div className="flex items-center gap-1 pl-1.5 border-l border-[#262c3a]">
                <Desktop size={13} className="text-[#8b96a8]" />
                <select
                  value={qa.viewport}
                  onChange={(e) => setQa((q) => ({ ...q, viewport: e.target.value as PreviewViewport }))}
                  className="bg-[#1c202b] border border-[#262c3a] rounded px-1.5 py-0.5 text-[10px] text-[#edf1f5] focus:outline-none focus:border-[#2dd4bf] cursor-pointer"
                >
                  <option value="phone">Phone 780×360</option>
                  <option value="portrait">Portrait 412×760</option>
                  <option value="tablet">Tablet 1024×600</option>
                  <option value="browser">Browser 1100×620</option>
                </select>
              </div>
            </div>
          </div>

          <PreviewCanvas
            recipe={recipe}
            compiled={compiled}
            activePage={activePage}
            sideMode={effectiveSideMode}
            qa={qa}
            onSelectTab={setActiveTab}
          />
        </main>

        <Sidebar activeTab={activeTab} onTabChange={setActiveTab}>
          {renderPanel()}
        </Sidebar>
      </div>

      <PreflightBar recipe={recipe} compiled={compiled} report={report} side={editSide} onToast={showToast} />

      {showInstallGuide ? (
        <InstallGuideModal
          themeId={recipe.meta.id}
          themeName={recipe.meta.name}
          onClose={() => setShowInstallGuide(false)}
          onToast={showToast}
        />
      ) : null}

      {toast ? (
        <div
          className={`fixed bottom-12 right-4 z-50 px-3.5 py-2 rounded-lg border text-xs font-medium shadow-xl ${
            toast.isError
              ? 'bg-[#2a1518] border-[#f87171]/60 text-[#fecaca]'
              : 'bg-[#152424] border-[#2dd4bf]/60 text-[#ccfbf1]'
          }`}
        >
          {toast.msg}
        </div>
      ) : null}
    </div>
  );
};
