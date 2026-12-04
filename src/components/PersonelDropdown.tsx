import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { PERSONEL_LIST } from '../data/mockData';

interface PersonelDropdownProps {
  currentValue: string;
  onSelect: (value: string) => void;
  size?: 'sm' | 'md';
  showLabel?: boolean;
}

export const getPersonelColor = (code: string) => {
  switch (code) {
    case 'PG2':
      return {
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-300 ring-emerald-500/20',
        dot: 'bg-emerald-500',
        label: 'Plantation Group 2 (PG2)',
      };
    case 'OP2':
      return {
        badge: 'bg-sky-50 text-sky-700 border-sky-300 ring-sky-500/20',
        dot: 'bg-sky-500',
        label: 'Operational Group 2 (OP2)',
      };
    case 'FM4':
      return {
        badge: 'bg-purple-50 text-purple-700 border-purple-300 ring-purple-500/20',
        dot: 'bg-purple-500',
        label: 'Farm Management 4 (FM4)',
      };
    case 'OFF':
      return {
        badge: 'bg-slate-100 text-slate-700 border-slate-300 ring-slate-400/20',
        dot: 'bg-slate-500',
        label: 'OFF (Libur / Standby)',
      };
    default:
      return {
        badge: 'bg-slate-50 text-slate-700 border-slate-300 ring-slate-500/20',
        dot: 'bg-slate-400',
        label: code || 'Pilih Personel',
      };
  }
};

export const PersonelDropdown: React.FC<PersonelDropdownProps> = ({
  currentValue,
  onSelect,
  size = 'sm',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const meta = getPersonelColor(currentValue);

  return (
    <div className={`relative inline-block text-left max-w-full ${size === 'md' ? 'w-full' : ''}`} ref={containerRef}>
      {/* Dropdown Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`inline-flex items-center justify-between gap-1.5 rounded-lg border font-bold transition shadow-2xs max-w-full ${
          meta.badge
        } ${size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-2 text-sm w-full'} ${
          isOpen ? 'ring-2' : 'hover:opacity-90'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={`w-2 h-2 rounded-full shrink-0 ${meta.dot}`} />
          <span className="font-extrabold tracking-wide truncate">{currentValue || 'Pilih Personel'}</span>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-current transition-transform duration-200 shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Dropdown Menu listing PG2, OP2, FM4 */}
      {isOpen && (
        <div className="absolute left-0 mt-1 w-52 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in zoom-in-95">
          <div className="px-3 py-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase border-b border-slate-100 flex items-center justify-between">
            <span>PILIH PERSONEL</span>
            <span className="text-orange-500 font-semibold">Dropdown</span>
          </div>

          <div className="py-1">
            {PERSONEL_LIST.map((code) => {
              const itemMeta = getPersonelColor(code);
              const isSelected = currentValue === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    onSelect(code);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 text-xs text-left transition ${
                    isSelected
                      ? 'bg-orange-50/80 font-bold text-orange-900'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`px-2 py-0.5 rounded font-extrabold text-[11px] border ${itemMeta.badge}`}
                    >
                      {code}
                    </span>
                    <span className="text-[11px] text-slate-500 font-medium">
                      {itemMeta.label.split('(')[0].trim()}
                    </span>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-orange-600 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
