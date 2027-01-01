import React from 'react';

export const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="text-xs font-semibold text-[#edf1f5] mt-4 mb-2 first:mt-0">{children}</h3>
);

export const FieldLabel: React.FC<{ label: string; hint?: string; children: React.ReactNode }> = ({
  label,
  hint,
  children,
}) => (
  <label className="flex flex-col gap-1.5 mb-3">
    <span className="flex items-center justify-between text-[11px] font-medium text-[#b5c0d0]">
      <span>{label}</span>
      {hint ? <span className="text-[#7e8a9c] tabular-nums">{hint}</span> : null}
    </span>
    {children}
  </label>
);

export const SliderRow: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  display?: string;
  onChange: (v: number) => void;
}> = ({ label, value, min, max, step = 1, display, onChange }) => (
  <div className="mb-3">
    <div className="flex items-center justify-between text-[11px] font-medium text-[#b5c0d0] mb-1.5">
      <span>{label}</span>
      <span className="text-[#edf1f5] tabular-nums">{display ?? value}</span>
    </div>
    <input
      type="range"
      className="studio-range w-full"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  </div>
);

export const ToggleRow: React.FC<{
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}> = ({ label, description, checked, onChange }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className="w-full flex items-center justify-between gap-3 py-2 px-2.5 mb-2 rounded-lg border border-[#262c3a] bg-[#1c202b] hover:border-[#394257] text-left transition-colors cursor-pointer"
  >
    <span className="flex flex-col">
      <span className="text-xs font-medium text-[#edf1f5]">{label}</span>
      {description ? <span className="text-[11px] text-[#8b96a8]">{description}</span> : null}
    </span>
    <span
      className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border transition-colors ${
        checked ? 'bg-[#2dd4bf] border-[#2dd4bf]' : 'bg-[#0f1115] border-[#384156]'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transform transition-transform mt-[2px] ${
          checked ? 'translate-x-[18px] bg-[#0f1115]' : 'translate-x-[2px]'
        }`}
      />
    </span>
  </button>
);

export function PillGroup<T extends string>({
  options,
  value,
  onChange,
  columns = 2,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (v: T) => void;
  columns?: 2 | 3 | 4;
}) {
  const gridClass =
    columns === 4 ? 'grid-cols-4' : columns === 3 ? 'grid-cols-3' : 'grid-cols-2';
  return (
    <div className={`grid ${gridClass} gap-1.5 mb-3`}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`px-2 py-1.5 rounded-md text-[11px] font-medium border transition-colors cursor-pointer truncate ${
              active
                ? 'bg-[#2dd4bf]/15 border-[#2dd4bf] text-[#2dd4bf]'
                : 'bg-[#1c202b] border-[#262c3a] text-[#b5c0d0] hover:border-[#3c4559] hover:text-[#edf1f5]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export const TextInput: React.FC<
  React.InputHTMLAttributes<HTMLInputElement>
> = ({ className = '', ...props }) => (
  <input
    {...props}
    className={`w-full px-2.5 py-1.5 rounded-md bg-[#1c202b] border border-[#262c3a] text-xs text-[#edf1f5] placeholder-[#687386] focus:outline-none focus:border-[#2dd4bf] ${className}`}
  />
);

export const SelectInput: React.FC<
  React.SelectHTMLAttributes<HTMLSelectElement>
> = ({ className = '', children, ...props }) => (
  <select
    {...props}
    className={`w-full px-2.5 py-1.5 rounded-md bg-[#1c202b] border border-[#262c3a] text-xs text-[#edf1f5] focus:outline-none focus:border-[#2dd4bf] cursor-pointer ${className}`}
  >
    {children}
  </select>
);

export const ColorField: React.FC<{
  label: string;
  value: string;
  onChange: (hex: string) => void;
}> = ({ label, value, onChange }) => (
  <div className="flex items-center justify-between gap-2 py-1">
    <span className="text-[11px] text-[#b5c0d0] truncate">{label}</span>
    <div className="flex items-center gap-1.5 shrink-0">
      <input
        type="color"
        value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#2dd4bf'}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        className="w-7 h-6 rounded border border-[#31384a] bg-transparent cursor-pointer p-0"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-[74px] px-1.5 py-1 rounded bg-[#1c202b] border border-[#262c3a] text-[11px] font-mono text-[#edf1f5] focus:outline-none focus:border-[#2dd4bf]"
      />
    </div>
  </div>
);
