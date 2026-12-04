import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, Sun, Sunset, Moon, Clock, Coffee } from 'lucide-react';
import { SHIFT_OPTIONS } from '../data/mockData';

interface ShiftDropdownProps {
  currentValue: string;
  onSelect: (shift: string) => void;
  size?: 'sm' | 'md';
}

export const getShiftMeta = (shiftName: string) => {
  const norm = (shiftName || '').trim();
  if (norm.toUpperCase().includes('OFF')) {
    return {
      label: 'OFF (Libur / Standby)',
      shortLabel: 'OFF',
      badge: 'bg-rose-50 text-rose-800 border-rose-300 ring-rose-500/20 hover:bg-rose-100/70',
      dot: 'bg-rose-500',
      icon: Coffee,
      iconColor: 'text-rose-500',
    };
  }
  if (norm.includes('Pagi') || norm.includes('06.00')) {
    return {
      label: 'Pagi (06.00 - 15.00)',
      shortLabel: 'Pagi (06-15)',
      badge: 'bg-amber-50 text-amber-800 border-amber-300 ring-amber-500/20 hover:bg-amber-100/70',
      dot: 'bg-amber-500',
      icon: Sun,
      iconColor: 'text-amber-500',
    };
  }
  if (norm.includes('Sore') || norm.includes('15.00')) {
    return {
      label: 'Sore ( 15.00 - 22.00 )',
      shortLabel: 'Sore (15-22)',
      badge: 'bg-indigo-50 text-indigo-800 border-indigo-300 ring-indigo-500/20 hover:bg-indigo-100/70',
      dot: 'bg-indigo-500',
      icon: Sunset,
      iconColor: 'text-indigo-500',
    };
  }
  // Malam
  return {
    label: 'Malam  ( 22.00 - 04.00 )',
    shortLabel: 'Malam (22-04)',
    badge: 'bg-slate-800 text-slate-100 border-slate-700 ring-slate-500/20 hover:bg-slate-700',
    dot: 'bg-blue-400',
    icon: Moon,
    iconColor: 'text-blue-300',
  };
};

export const ShiftDropdown: React.FC<ShiftDropdownProps> = ({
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

  const meta = getShiftMeta(currentValue || 'Pagi (06.00 - 15.00)');
  const Icon = meta.icon;

  return (
    <div className={`relative inline-block text-left max-w-full ${size === 'md' ? 'w-full' : ''}`} ref={containerRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`inline-flex items-center justify-between gap-1.5 rounded-lg border font-semibold transition shadow-2xs max-w-full ${
          meta.badge
        } ${size === 'sm' ? 'px-2 py-1 text-[11px]' : 'px-3 py-2 text-xs w-full'} ${
          isOpen ? 'ring-2' : ''
        }`}
      >
        <div className="flex items-center gap-1.5 truncate min-w-0">
          <Icon className={`w-3.5 h-3.5 shrink-0 ${meta.iconColor}`} />
          <span className="font-bold truncate">{meta.label}</span>
        </div>
        <ChevronDown
          className={`w-3 h-3 transition-transform duration-200 shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Dropdown Options */}
      {isOpen && (
        <div className="absolute left-0 mt-1 w-60 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in zoom-in-95">
          <div className="px-3 py-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase border-b border-slate-100 flex items-center justify-between">
            <span>PILIH SHIFT KERJA</span>
            <span className="text-orange-500 font-semibold flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>Shift</span>
            </span>
          </div>

          <div className="py-1">
            {SHIFT_OPTIONS.map((opt) => {
              const optMeta = getShiftMeta(opt);
              const OptIcon = optMeta.icon;
              const isSelected = currentValue === opt || (opt === 'OFF' && (currentValue || '').toUpperCase().includes('OFF'));
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    onSelect(opt);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 text-xs text-left transition ${
                    isSelected
                      ? 'bg-orange-50/80 font-bold text-orange-900'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-6 h-6 rounded-md flex items-center justify-center border ${optMeta.badge}`}
                    >
                      <OptIcon className={`w-3.5 h-3.5 ${optMeta.iconColor}`} />
                    </div>
                    <div>
                      <div className="font-bold text-slate-800 text-[11px]">{optMeta.label}</div>
                    </div>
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
