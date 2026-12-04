import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, User, Search, Plus } from 'lucide-react';
import { Operator } from '../types';

interface OperatorDropdownProps {
  currentValue: string;
  allOperators: Operator[];
  label?: string;
  onSelect: (name: string) => void;
  onAddNewOperator?: (name: string) => void;
  size?: 'sm' | 'md';
}

export const OperatorDropdown: React.FC<OperatorDropdownProps> = ({
  currentValue,
  allOperators,
  label,
  onSelect,
  onAddNewOperator,
  size = 'sm',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newOperatorName, setNewOperatorName] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  // Close when clicked outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setIsAddingNew(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = allOperators.filter((op) =>
    op.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleSelect = (name: string) => {
    onSelect(name);
    setIsOpen(false);
    setSearch('');
  };

  const handleAddNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOperatorName.trim()) return;
    if (onAddNewOperator) {
      onAddNewOperator(newOperatorName.trim());
    }
    onSelect(newOperatorName.trim());
    setNewOperatorName('');
    setIsAddingNew(false);
    setIsOpen(false);
  };

  return (
    <div className={`relative inline-block text-left max-w-full ${size === 'md' ? 'w-full' : ''}`} ref={containerRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`group flex items-center justify-between gap-1.5 rounded-lg border font-medium transition-all text-slate-700 bg-white hover:bg-slate-50 border-slate-200 hover:border-orange-300 shadow-2xs max-w-full ${
          size === 'sm' ? 'px-2 py-1 text-xs' : 'px-3 py-2 text-sm w-full'
        } ${isOpen ? 'ring-2 ring-orange-500/20 border-orange-500' : ''}`}
      >
        <div className="flex items-center gap-1.5 truncate min-w-0">
          <div className="w-5 h-5 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center font-bold text-[10px] shrink-0 border border-orange-200">
            {currentValue ? currentValue.charAt(0).toUpperCase() : <User className="w-3 h-3" />}
          </div>
          <span className="truncate max-w-[110px] sm:max-w-[140px] font-medium text-slate-800">
            {currentValue || 'Pilih Mandor'}
          </span>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-transform shrink-0 ${
            isOpen ? 'rotate-180 text-orange-500' : ''
          }`}
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 mt-1 w-64 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-slate-700">
          {label && (
            <div className="px-3 py-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase border-b border-slate-100 flex items-center justify-between">
              <span>{label}</span>
              <span className="text-[10px] text-orange-500 font-medium">Dropdown List</span>
            </div>
          )}

          {/* Search box inside dropdown */}
          <div className="p-2 border-b border-slate-100">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari nama mandor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoFocus
                className="w-full pl-8 pr-2 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-orange-500 text-slate-700"
              />
            </div>
          </div>

          {/* List of Persons */}
          <div className="max-h-52 overflow-y-auto py-1 divide-y divide-slate-50">
            {filtered.length > 0 ? (
              filtered.map((op) => {
                const isSelected = op.name === currentValue;
                return (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => handleSelect(op.name)}
                    className={`w-full flex items-center justify-between px-3 py-1.5 text-xs text-left hover:bg-orange-50/70 transition ${
                      isSelected ? 'bg-orange-50 font-semibold text-orange-700' : 'text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                          isSelected
                            ? 'bg-orange-500 text-white'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {op.name.charAt(0)}
                      </div>
                      <div className="truncate">
                        <div className="truncate text-slate-800">{op.name}</div>
                        {op.assignedUnit && (
                          <div className="text-[10px] text-slate-400">
                            Unit: {op.assignedUnit} • {op.role}
                          </div>
                        )}
                      </div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-orange-600 shrink-0" />}
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-2 text-xs text-slate-400 text-center">
                Tidak ditemukan "{search}"
              </div>
            )}
          </div>

          {/* Add custom operator option */}
          <div className="p-2 border-t border-slate-100 bg-slate-50/50 rounded-b-xl">
            {isAddingNew ? (
              <form onSubmit={handleAddNew} className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="Nama baru..."
                  value={newOperatorName}
                  onChange={(e) => setNewOperatorName(e.target.value)}
                  className="flex-1 px-2 py-1 text-xs border border-orange-300 rounded-md focus:outline-none focus:ring-1 focus:ring-orange-500"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-2 py-1 bg-orange-600 text-white rounded-md text-xs font-semibold hover:bg-orange-700"
                >
                  Simpan
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setIsAddingNew(true)}
                className="w-full flex items-center justify-center gap-1.5 py-1 text-xs text-orange-600 hover:text-orange-700 font-medium hover:bg-orange-100/50 rounded-md transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Mandor Baru</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
