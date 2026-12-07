import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  CalendarRange,
  Plus,
  Search,
  Filter,
  Download,
  MapPin,
  TrendingUp,
  X,
  Edit2,
  Trash2,
  Layers,
  ChevronDown,
  UserCheck,
  Check,
  Tractor,
  Hash,
  LayoutGrid,
  Table as TableIcon,
  Warehouse
} from 'lucide-react';
import {
  RencanaKerja,
  RencanaKerjaItem,
  Unit,
  Operator,
  Driver,
  MasterAktivitas,
  MasterLokasi,
  LuasDisplayMode,
  GudangCode
} from '../types';
import { SHIFT_OPTIONS, MASTER_AKTIVITAS, GUDANG_OPTIONS } from '../data/mockData';
import { MASTER_LOKASI } from '../data/masterLokasi';
import { TotalCalendarPicker } from './RealisasiView';
import { getTodayDDMMYYYY, parseDateToInfo, parseMonthKey } from '../utils/dateUtils';

interface RencanaKerjaViewProps {
  rencanaList: RencanaKerja[];
  units: Unit[];
  operators: Operator[];
  drivers: Driver[];
  selectedDate: string;
  onAddRencana: (item: RencanaKerja) => void;
  onUpdateRencana: (item: RencanaKerja) => void;
  onDeleteRencana: (id: string) => void;
}

// Helper: parse string or number freely, allowing dot or comma decimal separator
export const parseLuasValue = (val: any): number => {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const s = String(val).trim().replace(',', '.');
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
};

// Helper: format string/number for Indonesian display
export const formatLuasNumber = (val: any): string => {
  if (val === undefined || val === null || val === '') return '0,00';
  const n = parseLuasValue(val);
  return n.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
};

// Searchable & Typeable Lokasi Combobox with Autocomplete
interface SearchableLokasiInputProps {
  value: string;
  onChange: (lokasi: string, meta?: MasterLokasi) => void;
  lokasiMap: Map<string, MasterLokasi>;
  masterList: MasterLokasi[];
  placeholder?: string;
}

const SearchableLokasiInput: React.FC<SearchableLokasiInputProps> = ({
  value,
  onChange,
  lokasiMap,
  masterList,
  placeholder = 'Ketik / cari lokasi...',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return masterList.slice(0, 30);
    return masterList
      .filter(
        (m) =>
          m.lokasi.toLowerCase().includes(q) ||
          m.plantationCode.toLowerCase().includes(q)
      )
      .slice(0, 40);
  }, [query, masterList]);

  const handleSelect = (loc: MasterLokasi) => {
    setQuery(loc.lokasi);
    setIsOpen(false);
    onChange(loc.lokasi, loc);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toUpperCase();
    setQuery(val);
    setIsOpen(true);
    const matched = lokasiMap.get(val);
    onChange(val, matched);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (suggestions.length > 0) {
        handleSelect(suggestions[0]);
      } else {
        setIsOpen(false);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <input
          type="text"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full pl-2.5 pr-7 py-1.5 text-xs font-mono font-bold text-slate-800 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 uppercase"
        />
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="absolute right-1 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
          tabIndex={-1}
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      {isOpen && suggestions.length > 0 && (
        <div className="absolute z-50 mt-1 w-full min-w-[240px] max-w-[calc(100vw-3rem)] sm:w-72 max-h-56 overflow-y-auto bg-white border border-slate-300 rounded-xl shadow-xl py-1 text-xs divide-y divide-slate-100 animate-in fade-in zoom-in-95">
          <div className="px-3 py-1.5 bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex justify-between">
            <span>Daftar Lokasi Kebun</span>
            <span>Bruto / Netto</span>
          </div>
          {suggestions.map((loc) => (
            <button
              key={loc.lokasi}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleSelect(loc);
              }}
              className="w-full px-3 py-1.5 text-left flex items-center justify-between hover:bg-orange-50 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-2">
                <span className="font-mono font-extrabold text-slate-900 group-hover:text-orange-600">
                  {loc.lokasi}
                </span>
                <span className="text-[10px] px-1 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                  {loc.plantationCode}
                </span>
              </div>
              <div className="text-right text-[11px] font-mono">
                <span className="text-amber-800 font-bold">{loc.luasBruto}Ha</span>
                <span className="text-slate-300 mx-1">/</span>
                <span className="text-emerald-800 font-bold">{loc.luasNetto}Ha</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const RencanaKerjaView: React.FC<RencanaKerjaViewProps> = ({
  rencanaList,
  units,
  operators,
  drivers,
  selectedDate,
  onAddRencana,
  onUpdateRencana,
  onDeleteRencana,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [shiftFilter, setShiftFilter] = useState<string>('all');
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [gudangFilter, setGudangFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('all');
  const [luasModeFilter, setLuasModeFilter] = useState<'all' | 'both' | 'netto' | 'bruto'>('all');
  const [viewMode, setViewMode] = useState<'spk_cards' | 'table_compact'>('spk_cards');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RencanaKerja | null>(null);
  const [deleteConfirmItem, setDeleteConfirmItem] = useState<RencanaKerja | null>(null);
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Form State: Penugasan Unit & Shift
  const [formUnitCode, setFormUnitCode] = useState(units[0]?.code || 'BSC 07');
  const [formShift, setFormShift] = useState<string>('Pagi (06.00 - 15.00)');
  const [formMandor, setFormMandor] = useState(operators[0]?.name || 'Agus Supriyadi');
  const [formDriver, setFormDriver] = useState(drivers[0]?.name || 'A Rizal');
  const [formTanggal, setFormTanggal] = useState<string>(getTodayDDMMYYYY());
  const [formCatatan, setFormCatatan] = useState('');

  // Pilihan Luasan: Bisa pilih salah satu (Hanya Netto / Hanya Bruto) ataupun keduanya (Both)
  const [formLuasMode, setFormLuasMode] = useState<LuasDisplayMode>('both');

  // Form State: Daftar Rincian Baris [Aktivitas | Lokasi | Gudang | Luas Bruto | Luas Netto]
  // Nilai luas disimpan fleksibel (string/number) tanpa batasan koma/desimal
  const [formItems, setFormItems] = useState<RencanaKerjaItem[]>([
    {
      id: `it-${Date.now()}-1`,
      aktivitas: 'Insektisida II Setelah Forcing',
      aktivitasCode: '1313111115',
      lokasi: '183B',
      plantationCode: 'AW13',
      gudang: 'M201',
      luasBruto: '13.73',
      luasNetto: '11.39',
      luas: '11.39',
    },
    {
      id: `it-${Date.now()}-2`,
      aktivitas: 'Pupuk spray mek. <ppk>',
      aktivitasCode: '1311131711',
      lokasi: '160M',
      plantationCode: 'AW13',
      gudang: 'M201',
      luasBruto: '9.46',
      luasNetto: '7.85',
      luas: '7.85',
    },
    {
      id: `it-${Date.now()}-3`,
      aktivitas: 'Pupuk spray mek. <ppk>',
      aktivitasCode: '1311131711',
      lokasi: '160N',
      plantationCode: 'AW14',
      gudang: 'M202',
      luasBruto: '9.57',
      luasNetto: '8.06',
      luas: '8.06',
    },
    {
      id: `it-${Date.now()}-4`,
      aktivitas: 'Pupuk spray mek. <ppk>',
      aktivitasCode: '1311131711',
      lokasi: '160B',
      plantationCode: 'AW13',
      gudang: 'M203',
      luasBruto: '8.70',
      luasNetto: '7.25',
      luas: '7.25',
    },
  ]);

  // Quick picker for multi-locations batch addition
  const [isQuickPickerOpen, setIsQuickPickerOpen] = useState(false);
  const [quickPickerSearch, setQuickPickerSearch] = useState('');
  const [quickPickerDefaultAct, setQuickPickerDefaultAct] = useState(MASTER_AKTIVITAS[2]?.name || 'Pupuk spray mek. <ppk>');
  const [quickPickerDefaultGudang, setQuickPickerDefaultGudang] = useState<string>('M201');

  const toastTimerRef = useRef<number | null>(null);
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToastMsg({ text: msg, type });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3500);
  };

  // Fast lookup map for 740 master lokasi
  const lokasiMap = useMemo(() => {
    const map = new Map<string, MasterLokasi>();
    MASTER_LOKASI.forEach((l) => map.set(l.lokasi, l));
    return map;
  }, []);

  // Filtered master lokasi for the quick picker
  const filteredQuickLokasi = useMemo(() => {
    const q = quickPickerSearch.trim().toLowerCase();
    if (!q) return MASTER_LOKASI.slice(0, 80);
    return MASTER_LOKASI.filter(
      (l) => l.lokasi.toLowerCase().includes(q) || l.plantationCode.toLowerCase().includes(q)
    ).slice(0, 100);
  }, [quickPickerSearch]);

  // Calculate sum of form items based on manual luas input
  const formCalculatedTotalLuas = useMemo(() => {
    return formItems.reduce((acc, it) => acc + parseLuasValue(it.luas ?? it.luasNetto ?? it.luasBruto), 0);
  }, [formItems]);

  const formCalculatedTotalBruto = useMemo(() => {
    return formItems.reduce((acc, it) => acc + parseLuasValue(it.luasBruto ?? it.luas), 0);
  }, [formItems]);

  const formCalculatedTotalNetto = useMemo(() => {
    return formItems.reduce((acc, it) => acc + parseLuasValue(it.luasNetto ?? it.luas), 0);
  }, [formItems]);

  // Handle adding an empty item row with manual Luas and Keterangan Luas dropdown
  const handleAddItemRow = () => {
    const defaultLokasi = MASTER_LOKASI[0];
    const defaultAct = MASTER_AKTIVITAS[2] || MASTER_AKTIVITAS[0];
    const newItem: RencanaKerjaItem = {
      id: `it-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      aktivitas: defaultAct.name,
      aktivitasCode: defaultAct.code,
      lokasi: defaultLokasi.lokasi,
      plantationCode: defaultLokasi.plantationCode,
      gudang: 'M201',
      luas: String(defaultLokasi.luasNetto),
      keteranganLuas: 'Netto',
      luasBruto: String(defaultLokasi.luasBruto),
      luasNetto: String(defaultLokasi.luasNetto),
    };
    setFormItems([...formItems, newItem]);
  };

  // Handle updating a single field in item row with manual typing (allow comma and dot)
  const handleUpdateItemRow = (index: number, field: keyof RencanaKerjaItem, value: any, meta?: MasterLokasi) => {
    setFormItems((prev) => {
      const updated = [...prev];
      const cur = { ...updated[index] };
      if (field === 'lokasi') {
        cur.lokasi = value;
        const foundMeta = meta || lokasiMap.get(value);
        if (foundMeta) {
          cur.plantationCode = foundMeta.plantationCode;
          cur.luasBruto = String(foundMeta.luasBruto);
          cur.luasNetto = String(foundMeta.luasNetto);
          // Set luas according to chosen Netto or Bruto
          if (cur.keteranganLuas === 'Bruto') {
            cur.luas = String(foundMeta.luasBruto);
          } else {
            cur.luas = String(foundMeta.luasNetto);
          }
        }
      } else if (field === 'luas') {
        cur.luas = value;
        cur.luasNetto = value;
        cur.luasBruto = value;
      } else if (field === 'keteranganLuas') {
        cur.keteranganLuas = value;
        const foundMeta = lokasiMap.get(cur.lokasi);
        if (foundMeta) {
          if (value === 'Netto') {
            cur.luas = String(foundMeta.luasNetto);
          } else if (value === 'Bruto') {
            cur.luas = String(foundMeta.luasBruto);
          }
        }
      } else if (field === 'aktivitas') {
        cur.aktivitas = value;
        const found = MASTER_AKTIVITAS.find((a) => a.name === value);
        if (found) cur.aktivitasCode = found.code;
      } else if (field === 'gudang') {
        cur.gudang = value;
      } else if (field === 'luasBruto') {
        cur.luasBruto = value;
      } else if (field === 'luasNetto') {
        cur.luasNetto = value;
      } else {
        (cur as any)[field] = value;
      }
      updated[index] = cur;
      return updated;
    });
  };

  // Handle deleting an item row
  const handleDeleteItemRow = (index: number) => {
    if (formItems.length <= 1) {
      showToast('Minimal harus ada 1 rincian aktivitas & lokasi!', 'error');
      return;
    }
    setFormItems(formItems.filter((_, i) => i !== index));
  };

  // Quick batch add multiple locations
  const handleBatchAddLokasi = (lokasiCode: string) => {
    const meta = lokasiMap.get(lokasiCode);
    const foundAct = MASTER_AKTIVITAS.find((a) => a.name === quickPickerDefaultAct);
    const newItem: RencanaKerjaItem = {
      id: `it-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      aktivitas: quickPickerDefaultAct,
      aktivitasCode: foundAct?.code,
      lokasi: lokasiCode,
      plantationCode: meta?.plantationCode || 'AW08',
      gudang: (quickPickerDefaultGudang as any) || 'M201',
      luasBruto: String(meta?.luasBruto ?? 10.0),
      luasNetto: String(meta?.luasNetto ?? 8.5),
      luas: String(meta?.luasNetto ?? 8.5),
    };
    setFormItems((prev) => [...prev, newItem]);
    showToast(`Lokasi ${lokasiCode} (Gudang ${newItem.gudang}) ditambahkan ke rincian jadwal`);
  };

  // Toggle luas mode directly on an existing plan
  const handleTogglePlanLuasMode = (plan: RencanaKerja, newMode: LuasDisplayMode) => {
    const updated: RencanaKerja = { ...plan, luasMode: newMode };
    onUpdateRencana(updated);
    showToast(`Tampilan unit ${plan.unitCode} diubah ke: ${newMode === 'both' ? 'Bruto & Netto' : newMode === 'netto' ? 'Hanya Netto' : 'Hanya Bruto'}`);
  };

  // Available Months in rencanaList
  const availableMonths = useMemo(() => {
    const set = new Map<string, string>();
    rencanaList.forEach((r) => {
      const info = parseDateToInfo(r.tanggal);
      if (!set.has(info.monthKey)) {
        set.set(info.monthKey, parseMonthKey(info.monthKey).label);
      }
    });
    return Array.from(set.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [rencanaList]);

  // Filtered List
  const filteredList = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return rencanaList.filter((r) => {
      const rItems = r.items || [];
      const dInfo = parseDateToInfo(r.tanggal);
      const matchesMonth = monthFilter === 'all' || dInfo.monthKey === monthFilter;
      const matchesDate = dateFilter === 'all' || dInfo.ddmmyyyy === dateFilter;

      const matchesSearch =
        !q ||
        r.unitCode.toLowerCase().includes(q) ||
        r.mandor.toLowerCase().includes(q) ||
        r.driver.toLowerCase().includes(q) ||
        rItems.some(
          (it) =>
            it.lokasi.toLowerCase().includes(q) ||
            it.aktivitas.toLowerCase().includes(q) ||
            (it.gudang && it.gudang.toLowerCase().includes(q)) ||
            (it.aktivitasCode && it.aktivitasCode.toLowerCase().includes(q))
        );

      const matchesShift =
        shiftFilter === 'all'
          ? true
          : shiftFilter === 'OFF'
          ? r.shift.toUpperCase().includes('OFF')
          : r.shift === shiftFilter;

      const matchesUnit = unitFilter === 'all' || r.unitCode === unitFilter;

      const matchesGudang =
        gudangFilter === 'all' ||
        rItems.some((it) => (it.gudang || 'M201') === gudangFilter);

      const planLuasMode = r.luasMode || 'both';
      const matchesLuasMode =
        luasModeFilter === 'all' || planLuasMode === luasModeFilter;

      return matchesMonth && matchesDate && matchesSearch && matchesShift && matchesUnit && matchesGudang && matchesLuasMode;
    });
  }, [rencanaList, searchTerm, shiftFilter, unitFilter, gudangFilter, luasModeFilter, monthFilter, dateFilter]);

  // KPI Calculations (reflect active month/date filter)
  const totalTargetNetto = filteredList.reduce((acc, r) => {
    const rItems = r.items || [];
    if (rItems.length > 0) {
      return acc + rItems.reduce((sum, it) => sum + parseLuasValue(it.luasNetto ?? it.luas), 0);
    }
    return acc + parseLuasValue(r.targetHaNetto ?? r.targetHa);
  }, 0);

  const totalTitikLokasi = useMemo(() => {
    const set = new Set<string>();
    filteredList.forEach((r) => {
      (r.items || []).forEach((it) => set.add(it.lokasi));
      (r.lokasiList || []).forEach((loc) => set.add(loc));
    });
    return set.size;
  }, [filteredList]);

  const totalArmada = useMemo(() => {
    const set = new Set<string>();
    filteredList.forEach((r) => set.add(r.unitCode));
    return set.size;
  }, [filteredList]);

  const handleOpenAddModal = () => {
    setEditingItem(null);
    setFormUnitCode(units[0]?.code || 'BSC 07');
    setFormShift('Pagi (06.00 - 15.00)');
    setFormMandor(operators[0]?.name || 'Agus Supriyadi');
    setFormDriver(drivers[0]?.name || 'A Rizal');
    setFormTanggal(selectedDate ? parseDateToInfo(selectedDate).ddmmyyyy : getTodayDDMMYYYY());
    setFormCatatan('');
    setFormLuasMode('both');
    // Default 4 rows with string representations and Gudang values
    setFormItems([
      {
        id: `it-${Date.now()}-1`,
        aktivitas: 'Insektisida II Setelah Forcing',
        aktivitasCode: '1313111115',
        lokasi: '183B',
        plantationCode: 'AW13',
        gudang: 'M201',
        luasBruto: '13.73',
        luasNetto: '11.39',
        luas: '11.39',
      },
      {
        id: `it-${Date.now()}-2`,
        aktivitas: 'Pupuk spray mek. <ppk>',
        aktivitasCode: '1311131711',
        lokasi: '160M',
        plantationCode: 'AW13',
        gudang: 'M201',
        luasBruto: '9.46',
        luasNetto: '7.85',
        luas: '7.85',
      },
      {
        id: `it-${Date.now()}-3`,
        aktivitas: 'Pupuk spray mek. <ppk>',
        aktivitasCode: '1311131711',
        lokasi: '160N',
        plantationCode: 'AW14',
        gudang: 'M202',
        luasBruto: '9.57',
        luasNetto: '8.06',
        luas: '8.06',
      },
      {
        id: `it-${Date.now()}-4`,
        aktivitas: 'Pupuk spray mek. <ppk>',
        aktivitasCode: '1311131711',
        lokasi: '160B',
        plantationCode: 'AW13',
        gudang: 'M203',
        luasBruto: '8.70',
        luasNetto: '7.25',
        luas: '7.25',
      },
    ]);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: RencanaKerja) => {
    setEditingItem(item);
    setFormUnitCode(item.unitCode);
    setFormShift(item.shift);
    setFormMandor(item.mandor);
    setFormDriver(item.driver);
    setFormTanggal(item.tanggal ? parseDateToInfo(item.tanggal).ddmmyyyy : getTodayDDMMYYYY());
    setFormCatatan(item.catatan || '');
    setFormLuasMode(item.luasMode || 'both');

    if (item.items && item.items.length > 0) {
      setFormItems(
        item.items.map((it) => {
          const meta = lokasiMap.get(it.lokasi);
          return {
            ...it,
            gudang: it.gudang || 'M201',
            luasBruto: it.luasBruto !== undefined ? String(it.luasBruto) : meta?.luasBruto !== undefined ? String(meta.luasBruto) : String(it.luas ?? 0),
            luasNetto: it.luasNetto !== undefined ? String(it.luasNetto) : meta?.luasNetto !== undefined ? String(meta.luasNetto) : String(it.luas ?? 0),
            luas: String(it.luas ?? it.luasNetto ?? 0),
          };
        })
      );
    } else {
      const locs = item.lokasiList || ['101A'];
      const defaultAct = item.aktivitas || 'Pupuk spray mek. <ppk>';
      const defaultCode = item.aktivitasCode;
      const converted: RencanaKerjaItem[] = locs.map((loc, idx) => {
        const meta = lokasiMap.get(loc);
        return {
          id: `it-${Date.now()}-${idx}`,
          aktivitas: defaultAct,
          aktivitasCode: defaultCode,
          lokasi: loc,
          plantationCode: meta?.plantationCode || 'AW08',
          gudang: 'M201',
          luasBruto: String(meta?.luasBruto ?? 10.0),
          luasNetto: String(meta?.luasNetto ?? 8.5),
          luas: String(meta?.luasNetto ?? 8.5),
        };
      });
      setFormItems(converted);
    }

    setIsModalOpen(true);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (formItems.length === 0) {
      showToast('Mohon masukkan minimal 1 baris rincian aktivitas dan lokasi!', 'error');
      return;
    }

    const emptyLokasiIdx = formItems.findIndex((it) => !String(it.lokasi || '').trim());
    if (emptyLokasiIdx !== -1) {
      showToast(`Mohon isi kode Lokasi pada Baris #${emptyLokasiIdx + 1}.`, 'error');
      return;
    }

    const emptyLuasIdx = formItems.findIndex(
      (it) => String(it.luas ?? '').trim() === '' || parseLuasValue(it.luas) < 0
    );
    if (emptyLuasIdx !== -1) {
      showToast(`Mohon isi Luas (Ha) yang valid pada Baris #${emptyLuasIdx + 1}.`, 'error');
      return;
    }

    const resolvedUnitCode = formUnitCode || units[0]?.code || 'BSC 07';
    const resolvedShift = formShift || SHIFT_OPTIONS[0] || 'Pagi (06.00 - 15.00)';
    const resolvedMandor = formMandor || operators[0]?.name || 'Agus Supriyadi';
    const resolvedDriver = formDriver || drivers[0]?.name || 'A Rizal';
    const resolvedTanggal = formTanggal?.trim() ? parseDateToInfo(formTanggal).ddmmyyyy : getTodayDDMMYYYY();

    const matchedUnit = units.find((u) => u.code === resolvedUnitCode);
    const totalLuasCalculated = formItems.reduce((acc, it) => acc + parseLuasValue(it.luas ?? it.luasNetto ?? it.luasBruto), 0);
    const computedTotalBruto = formItems.reduce((acc, it) => acc + parseLuasValue(it.luasBruto ?? it.luas), 0);
    const computedTotalNetto = formItems.reduce((acc, it) => acc + parseLuasValue(it.luasNetto ?? it.luas), 0);
    const lokasiList = formItems.map((it) => String(it.lokasi || '').trim());
    const aktivitasList = Array.from(
      new Set(formItems.map((it) => it.aktivitas))
    ).map((name) => {
      const found = formItems.find((it) => it.aktivitas === name);
      return { code: found?.aktivitasCode, name };
    });

    const targetHaVal = totalLuasCalculated > 0 ? totalLuasCalculated : (formLuasMode === 'bruto' ? computedTotalBruto : computedTotalNetto);
    const preparedItems = formItems.map((it) => {
      const cleanLuas = String(it.luas ?? it.luasNetto ?? '0').trim() || '0';
      return {
        ...it,
        lokasi: String(it.lokasi || '').trim(),
        luas: cleanLuas,
        keteranganLuas: it.keteranganLuas || 'Netto',
        luasNetto: cleanLuas,
        luasBruto: cleanLuas,
      };
    });

    if (editingItem) {
      const updated: RencanaKerja = {
        ...editingItem,
        unitCode: resolvedUnitCode,
        unitName: matchedUnit?.name || editingItem.unitName,
        shift: resolvedShift,
        mandor: resolvedMandor,
        driver: resolvedDriver,
        targetHa: Number(targetHaVal.toFixed(2)),
        targetHaBruto: Number((totalLuasCalculated || computedTotalBruto).toFixed(2)),
        targetHaNetto: Number((totalLuasCalculated || computedTotalNetto).toFixed(2)),
        luasMode: formLuasMode,
        items: preparedItems,
        lokasiList,
        plantationCode: formItems[0]?.plantationCode || 'AW08',
        aktivitasList,
        tanggal: resolvedTanggal,
        catatan: formCatatan.trim(),
        aktivitas: formItems.map((it) => it.aktivitas).join(', '),
      };
      onUpdateRencana(updated);
      showToast(`Rencana kerja unit ${resolvedUnitCode} berhasil diperbarui.`);
    } else {
      const newItem: RencanaKerja = {
        id: `rk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        unitCode: resolvedUnitCode,
        unitName: matchedUnit?.name || 'Boom Sprayer SF PG2',
        shift: resolvedShift,
        mandor: resolvedMandor,
        driver: resolvedDriver,
        targetHa: Number(targetHaVal.toFixed(2)),
        targetHaBruto: Number((totalLuasCalculated || computedTotalBruto).toFixed(2)),
        targetHaNetto: Number((totalLuasCalculated || computedTotalNetto).toFixed(2)),
        luasMode: formLuasMode,
        items: preparedItems,
        lokasiList,
        plantationCode: formItems[0]?.plantationCode || 'AW08',
        aktivitasList,
        tanggal: resolvedTanggal,
        catatan: formCatatan.trim(),
        createdAt: new Date().toISOString(),
        aktivitas: formItems.map((it) => it.aktivitas).join(', '),
      };
      onAddRencana(newItem);
      // Pastikan rencana baru langsung terlihat di daftar walaupun filter sedang aktif
      setSearchTerm('');
      setShiftFilter('all');
      setUnitFilter('all');
      setGudangFilter('all');
      setMonthFilter('all');
      setDateFilter('all');
      setLuasModeFilter('all');
      showToast(`Rencana kerja baru unit ${resolvedUnitCode} berhasil ditambahkan!`);
    }

    setIsModalOpen(false);
  };

  const exportCSV = () => {
    const headers = [
      'Kode Unit',
      'Shift Kerja',
      'Crew Mandor',
      'Crew Driver',
      'Aktivitas / Kegiatan',
      'Lokasi Kebun',
      'Plantation Code',
      'Gudang',
      'Mode Luas',
      'Luas Bruto (Ha)',
      'Luas Netto (Ha)',
      'Catatan SOP',
    ];

    const rows: string[][] = [];
    filteredList.forEach((r) => {
      const items = r.items || [];
      const mode = r.luasMode || 'both';
      if (items.length > 0) {
        items.forEach((it) => {
          rows.push([
            `"${r.unitCode}"`,
            `"${r.shift}"`,
            `"${r.mandor}"`,
            `"${r.driver}"`,
            `"${it.aktivitas}"`,
            `"${it.lokasi}"`,
            `"${it.plantationCode || '-'}"`,
            `"${it.gudang || 'M201'}"`,
            `"${mode}"`,
            `${parseLuasValue(it.luasBruto ?? it.luas)}`,
            `${parseLuasValue(it.luasNetto ?? it.luas)}`,
            `"${r.catatan || '-'}"`,
          ]);
        });
      } else {
        rows.push([
          `"${r.unitCode}"`,
          `"${r.shift}"`,
          `"${r.mandor}"`,
          `"${r.driver}"`,
          `"${r.aktivitas || '-'}"`,
          `"${(r.lokasiList || []).join('; ')}"`,
          `"${r.plantationCode || '-'}"`,
          `"M201"`,
          `"${mode}"`,
          `${parseLuasValue(r.targetHaBruto ?? r.targetHa)}`,
          `${parseLuasValue(r.targetHaNetto ?? r.targetHa)}`,
          `"${r.catatan || '-'}"`,
        ]);
      }
    });

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Rencana_Kerja_SF_PG2_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('File CSV Rencana Kerja berhasil diunduh.');
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Toast Notification */}
      {toastMsg && (
        <div
          className={`fixed bottom-20 lg:bottom-6 right-3 left-3 sm:left-auto sm:right-6 z-[60] px-4 py-2.5 rounded-xl shadow-xl text-xs font-semibold flex items-center gap-2 border animate-in fade-in slide-in-from-bottom-3 ${
            toastMsg.type === 'error'
              ? 'bg-rose-700 text-white border-rose-500'
              : 'bg-slate-900 text-white border-slate-700'
          }`}
        >
          <Check className={`w-4 h-4 shrink-0 ${toastMsg.type === 'error' ? 'text-rose-200' : 'text-emerald-400'}`} />
          <span>{toastMsg.text}</span>
        </div>
      )}

      {/* Top Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#172033] via-[#1e293b] to-[#253248] text-white p-4 sm:p-7 relative overflow-hidden shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="text-[10px] font-extrabold tracking-widest text-slate-400 uppercase mb-1.5 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
              <span>SPK & RENCANA KERJA OPERASIONAL LAPANGAN SF PG2</span>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight text-white mb-1.5 sm:mb-2">
              Daftar Jadwal Rencana Kerja Harian
            </h1>
            <p className="text-xs md:text-sm text-slate-300 max-w-2xl">
              Model tabel jadwal format SPK: Kolom Gudang (M201, M202, M203), Lokasi (diketik / dicari), dan Luasan Bruto & Netto fleksibel (bisa dipilih salah 1 ataupun keduanya tanpa batasan desimal/koma). Penugasan Shift Kerja, Crew Mandor (14 Nama), dan Crew Driver (14 Nama) tetap lengkap.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            <button
              onClick={exportCSV}
              className="px-3.5 py-2 text-xs font-bold text-slate-200 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-300" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={handleOpenAddModal}
              className="px-4 py-2 text-xs font-bold text-white bg-orange-600 hover:bg-orange-500 rounded-xl transition shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Rencana Kerja</span>
            </button>
          </div>
        </div>
        <div className="absolute right-0 top-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* KPI Stat Cards: Luas Rencana, Lokasi & Armada */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* KPI 1: Target Luas Rencana */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-bold tracking-wider text-emerald-700 uppercase bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                TOTAL TARGET LUAS
              </span>
              <div className="text-2xl font-black text-emerald-900 mt-1.5">
                {totalTargetNetto.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 2 })}{' '}
                <span className="text-sm font-semibold text-slate-400">Ha</span>
              </div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-[11px] text-slate-500">
            Total luasan semprot efektif seluruh rincian SPK
          </div>
        </div>

        {/* KPI 3: Titik Lokasi */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                LOKASI KEBUN TERJADWAL
              </span>
              <div className="text-2xl font-black text-blue-600 mt-1.5">
                {totalTitikLokasi} <span className="text-sm font-semibold text-slate-400">Titik Blok</span>
              </div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-blue-500 text-white flex items-center justify-center font-bold">
              <MapPin className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-[11px] text-slate-500">
            Titik semprot terjadwal dari 740 master data
          </div>
        </div>

        {/* KPI 4: Armada & Kru */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                ARMADA & KRU AKTIF
              </span>
              <div className="text-2xl font-black text-indigo-600 mt-1.5">
                {totalArmada} <span className="text-sm font-semibold text-slate-400">Unit</span>
              </div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-indigo-500 text-white flex items-center justify-center font-bold">
              <Tractor className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-[11px] text-slate-500">
            Penugasan 14 Mandor & 14 Driver aktif
          </div>
        </div>
      </div>

      {/* Main Container Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Controls Bar */}
        <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <CalendarRange className="w-4 h-4 text-orange-500" />
            <h2 className="font-bold text-slate-800 text-sm">Jadwal Rencana Kerja Operasional</h2>
            <span className="bg-slate-200 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
              {filteredList.length} Unit
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center gap-2.5 w-full lg:w-auto">
            {/* Search */}
            <div className="relative sm:col-span-2 lg:min-w-[190px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari aktivitas, lokasi, gudang, unit..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-700 font-medium"
              />
            </div>

            {/* Filter Bulan */}
            <select
              value={monthFilter}
              onChange={(e) => {
                setMonthFilter(e.target.value);
                setDateFilter('all');
              }}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-700 font-bold cursor-pointer"
              title="Filter Bulan"
            >
              <option value="all">Semua Bulan</option>
              {availableMonths.map(([mk, label]) => (
                <option key={mk} value={mk}>
                  {label}
                </option>
              ))}
            </select>

            {/* Filter Hari / Tanggal Lampau */}
            <div className="flex items-center gap-1">
              <input
                type="date"
                value={
                  dateFilter !== 'all'
                    ? (() => {
                        const info = parseDateToInfo(dateFilter);
                        return `${info.year}-${String(info.monthIndex + 1).padStart(2, '0')}-${String(info.day).padStart(2, '0')}`;
                      })()
                    : ''
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) {
                    setDateFilter('all');
                    return;
                  }
                  const info = parseDateToInfo(val);
                  setDateFilter(info.ddmmyyyy);
                  setMonthFilter(info.monthKey);
                }}
                title="Pilih tanggal untuk melihat SPK hari tertentu"
                className="px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-700 font-bold cursor-pointer"
              />
              {dateFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setDateFilter('all')}
                  className="px-2 py-1.5 text-[11px] font-bold bg-orange-100 hover:bg-orange-200 text-orange-800 rounded-xl transition cursor-pointer"
                >
                  Semua Tgl
                </button>
              )}
            </div>

            {/* Filter Gudang (M201, M202, M203) */}
            <select
              value={gudangFilter}
              onChange={(e) => setGudangFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-700 font-medium cursor-pointer"
              title="Filter Gudang"
            >
              <option value="all">Semua Gudang</option>
              {GUDANG_OPTIONS.map((g) => (
                <option key={g} value={g}>
                  Gudang {g}
                </option>
              ))}
            </select>

            {/* Filter Mode Luas */}
            <select
              value={luasModeFilter}
              onChange={(e) => setLuasModeFilter(e.target.value as any)}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-700 font-medium cursor-pointer"
              title="Filter Tampilan Luas"
            >
              <option value="all">Semua Mode Luasan</option>
              <option value="both">Keduanya (Bruto & Netto)</option>
              <option value="netto">Hanya Luas Netto</option>
              <option value="bruto">Hanya Luas Bruto</option>
            </select>

            {/* Filter Unit */}
            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-700 font-medium cursor-pointer"
            >
              <option value="all">Semua Unit</option>
              {units.map((u) => (
                <option key={u.id} value={u.code}>
                  {u.code}
                </option>
              ))}
            </select>

            {/* Filter Shift */}
            <select
              value={shiftFilter}
              onChange={(e) => setShiftFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-700 font-medium cursor-pointer"
            >
              <option value="all">Semua Shift</option>
              <option value="Pagi (06.00 - 15.00)">Shift Pagi</option>
              <option value="Sore (15.00 - 22.00)">Shift Sore</option>
              <option value="Malam (22.00 - 04.00)">Shift Malam</option>
              <option value="OFF">Shift OFF</option>
            </select>

            {/* View Mode Toggle */}
            <div className="flex items-center bg-slate-200/80 p-0.5 rounded-xl border border-slate-300">
              <button
                type="button"
                onClick={() => setViewMode('spk_cards')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'spk_cards'
                    ? 'bg-white text-slate-800 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Model Tampilan SPK Sesuai Gambar"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Format SPK</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table_compact')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'table_compact'
                    ? 'bg-white text-slate-800 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Tampilan Tabel Lengkap"
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span>Tabel Lengkap</span>
              </button>
            </div>
          </div>
        </div>

        {/* Content Body: MODEL TAMPILAN PERSIS SEPERTI GAMBAR DENGAN KOLOM GUDANG [M201, M202, M203] */}
        {viewMode === 'spk_cards' ? (
          <div className="p-4 sm:p-6 space-y-6">
            {filteredList.length > 0 ? (
              filteredList.map((plan) => {
                const unitMeta = units.find((u) => u.code === plan.unitCode);
                const items = plan.items || [];
                const planMode = plan.luasMode || 'both';

                const planTotalBruto = items.reduce(
                  (sum, it) => sum + parseLuasValue(it.luasBruto ?? it.luas),
                  0
                ) || parseLuasValue(plan.targetHaBruto ?? plan.targetHa);

                const planTotalNetto = items.reduce(
                  (sum, it) => sum + parseLuasValue(it.luasNetto ?? it.luas),
                  0
                ) || parseLuasValue(plan.targetHaNetto ?? plan.targetHa);

                const showBruto = planMode === 'both' || planMode === 'bruto';
                const showNetto = planMode === 'both' || planMode === 'netto';

                return (
                  <div
                    key={plan.id}
                    className="bg-white rounded-2xl border-2 border-slate-300 overflow-hidden shadow-xs transition hover:border-slate-400"
                  >
                    {/* Header Penugasan: Shift Kerja, Crew Mandor (14 Nama), Crew Driver (14 Nama), Unit, Target Luas */}
                    <div className="px-3.5 sm:px-5 py-3.5 bg-slate-50 border-b-2 border-slate-300 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-3">
                        {/* Unit Badge */}
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-9 h-9 rounded-xl ${
                              unitMeta?.badgeColor || 'bg-orange-600'
                            } text-white font-extrabold flex items-center justify-center text-xs shadow-2xs`}
                          >
                            {unitMeta?.badge || plan.unitCode.slice(0, 3)}
                          </div>
                          <div>
                            <div className="font-extrabold text-slate-900 text-sm">
                              {plan.unitCode}
                            </div>
                            <div className="text-[10px] text-slate-500 font-medium">
                              {unitMeta?.name || plan.unitName}
                            </div>
                          </div>
                        </div>

                        <div className="h-6 w-px bg-slate-300 hidden sm:block" />

                        {/* Shift Kerja */}
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">
                            Shift:
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-lg text-xs font-extrabold ${
                              plan.shift.includes('OFF')
                                ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                : plan.shift.includes('06.00')
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : plan.shift.includes('15.00')
                                ? 'bg-blue-100 text-blue-900 border border-blue-300'
                                : 'bg-indigo-100 text-indigo-900 border border-indigo-300'
                            }`}
                          >
                            {plan.shift}
                          </span>
                        </div>

                        {/* Crew Mandor (14 Nama) */}
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">
                            Mandor:
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-orange-100 text-orange-950 border border-orange-300 text-xs font-bold">
                            <UserCheck className="w-3 h-3 text-orange-600" />
                            <span>{plan.mandor}</span>
                          </span>
                        </div>

                        {/* Crew Driver (14 Nama) */}
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">
                            Driver:
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-blue-100 text-blue-950 border border-blue-300 text-xs font-bold">
                            <span>{plan.driver}</span>
                          </span>
                        </div>

                        {/* Tanggal Rencana */}
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">
                            Tgl:
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-mono font-bold">
                            {parseDateToInfo(plan.tanggal).ddmmyyyy}
                          </span>
                        </div>
                      </div>

                      {/* Right Action: Total Luas & Action Buttons (Netto & Bruto dihapus dari format SPK) */}
                      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 sm:gap-3 w-full lg:w-auto">
                        {/* Total Luas Display */}
                        <div className="px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-300">
                          <div className="text-[9px] font-black text-emerald-800 uppercase leading-none">
                            TOTAL LUAS
                          </div>
                          <div className="text-xs font-black text-emerald-950 font-mono mt-0.5">
                            {formatLuasNumber(
                              items.reduce(
                                (sum, it) => sum + parseLuasValue(it.luas ?? (it.keteranganLuas === 'Bruto' ? it.luasBruto : it.luasNetto)),
                                0
                              ) || parseLuasValue(plan.targetHaNetto ?? plan.targetHa)
                            )}{' '}
                            <span className="text-[10px] font-bold text-slate-500">Ha</span>
                          </div>
                        </div>

                        <div className="hidden sm:block h-6 w-px bg-slate-300" />

                        {/* Action buttons */}
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleOpenEditModal(plan)}
                            title="Edit rencana kerja unit ini"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-blue-700 bg-white hover:bg-blue-50 border border-blue-300 rounded-xl transition shadow-2xs cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5 text-blue-600" />
                            <span>Edit</span>
                          </button>
                          <button
                            onClick={() => setDeleteConfirmItem(plan)}
                            title="Hapus rencana kerja unit ini"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-rose-700 bg-white hover:bg-rose-50 border border-rose-300 rounded-xl transition shadow-2xs cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* MODEL TAMPILAN SPK (KEGIATAN | LOK | LUAS) */}
                    <div className="p-3 sm:p-5 overflow-x-auto">
                      <table className="w-full border-collapse border border-slate-700 text-slate-900">
                        <thead>
                          <tr className="bg-white border-b border-slate-700 text-[11px] sm:text-xs font-black uppercase tracking-wider text-slate-900">
                            <th className="py-2 sm:py-2.5 px-2.5 sm:px-4 border-r border-slate-700 text-center font-bold">
                              KEGIATAN
                            </th>
                            <th className="py-2 sm:py-2.5 px-2 sm:px-3 border-r border-slate-700 text-center w-20 sm:w-36 font-bold">
                              LOK
                            </th>
                            <th className="py-2 sm:py-2.5 px-2.5 sm:px-4 text-center w-24 sm:w-40 font-bold">
                              LUAS
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.length > 0 ? (
                            items.map((row, idx) => {
                              const luasVal = row.luas ?? (row.keteranganLuas === 'Bruto' ? row.luasBruto : row.luasNetto);

                              return (
                                <React.Fragment key={row.id || idx}>
                                  {/* Baris Data Putih */}
                                  <tr className="bg-white border-b border-slate-700 text-xs font-bold">
                                    <td className="py-3 px-4 border-r border-slate-700 text-slate-900 text-center sm:text-left">
                                      <span className="text-sm font-semibold">{row.aktivitas}</span>
                                    </td>
                                    <td className="py-3 px-3 border-r border-slate-700 text-center text-sm font-black font-mono tracking-wide text-slate-900">
                                      {row.lokasi}
                                    </td>
                                    <td className="py-3 px-4 text-right text-sm font-black font-mono text-slate-900">
                                      {formatLuasNumber(luasVal)}
                                    </td>
                                  </tr>

                                  {/* Baris Selang-Seling Warna Biru Muda #daeef3 (Persis Sesuai Screenshot Lampiran) */}
                                  <tr className="bg-[#daeef3] border-b border-slate-700 h-6">
                                    <td className="border-r border-slate-700 py-1 px-4">&nbsp;</td>
                                    <td className="border-r border-slate-700 py-1 px-3">&nbsp;</td>
                                    <td className="py-1 px-4">&nbsp;</td>
                                  </tr>
                                </React.Fragment>
                              );
                            })
                          ) : (
                            <tr>
                              <td
                                colSpan={3}
                                className="py-6 text-center text-slate-400 text-xs italic"
                              >
                                Belum ada rincian baris pekerjaan untuk unit ini.
                              </td>
                            </tr>
                          )}
                        </tbody>
                        <tfoot>
                          <tr className="bg-slate-50 font-extrabold text-xs text-slate-900 border-t-2 border-slate-700">
                            <td className="py-2.5 px-4 border-r border-slate-700 text-right">
                              Total Luas Pekerjaan Unit {plan.unitCode}:
                            </td>
                            <td className="py-2.5 px-3 border-r border-slate-700 text-center font-mono">
                              {items.length} Lokasi
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono font-black text-sm text-slate-900">
                              {formatLuasNumber(
                                items.reduce(
                                  (sum, it) => sum + parseLuasValue(it.luas ?? (it.keteranganLuas === 'Bruto' ? it.luasBruto : it.luasNetto)),
                                  0
                                ) || parseLuasValue(plan.targetHaNetto ?? plan.targetHa)
                              )}{' '}
                              Ha
                            </td>
                          </tr>
                        </tfoot>
                      </table>

                      {plan.catatan && (
                        <div className="mt-2 text-[11px] text-slate-500 italic flex items-center gap-1.5">
                          <span className="font-semibold text-slate-600">Catatan SOP:</span>
                          <span>{plan.catatan}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-16 text-center text-slate-400 text-xs">
                Tidak ada rencana kerja yang sesuai dengan filter pencarian.
              </div>
            )}
          </div>
        ) : (
          /* View Mode 2: Tabel Lengkap Seluruh Unit */
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-black text-slate-600 uppercase tracking-wider">
                  <th className="py-3 px-4">Unit Alat Berat</th>
                  <th className="py-3 px-3">Shift Kerja</th>
                  <th className="py-3 px-3">Crew Mandor</th>
                  <th className="py-3 px-3">Crew Driver</th>
                  <th className="py-3 px-4 min-w-[420px]">
                    Rincian [ Aktivitas | Lokasi | Gudang | Luas ]
                  </th>
                  <th className="py-3 px-3 text-right">Total Luas</th>
                  <th className="py-3 px-3 text-center min-w-[140px]">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredList.map((plan) => {
                  const unitMeta = units.find((u) => u.code === plan.unitCode);
                  const items = plan.items || [];
                  const planMode = plan.luasMode || 'both';
                  const showBruto = planMode === 'both' || planMode === 'bruto';
                  const showNetto = planMode === 'both' || planMode === 'netto';

                  const planTotalBruto = items.reduce(
                    (sum, it) => sum + parseLuasValue(it.luasBruto ?? it.luas),
                    0
                  ) || parseLuasValue(plan.targetHaBruto ?? plan.targetHa);

                  const planTotalNetto = items.reduce(
                    (sum, it) => sum + parseLuasValue(it.luasNetto ?? it.luas),
                    0
                  ) || parseLuasValue(plan.targetHaNetto ?? plan.targetHa);

                  return (
                    <tr key={plan.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 align-top">
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-7 h-7 rounded-lg ${
                              unitMeta?.badgeColor || 'bg-orange-600'
                            } text-white font-extrabold flex items-center justify-center text-[10px] shrink-0`}
                          >
                            {unitMeta?.badge || plan.unitCode.slice(0, 3)}
                          </div>
                          <div>
                            <div className="font-bold text-slate-800 text-xs">{plan.unitCode}</div>
                            <div className="text-[10px] text-slate-400 truncate max-w-[110px]">
                              {unitMeta?.name || plan.unitName}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 align-top">
                        <span className="inline-block px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                          {plan.shift}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 align-top">
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-orange-50 text-orange-900 border border-orange-200 text-xs font-bold">
                          <UserCheck className="w-3 h-3 text-orange-600" />
                          <span>{plan.mandor}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 align-top">
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-50 text-blue-900 border border-blue-200 text-xs font-bold">
                          <span>{plan.driver}</span>
                        </div>
                      </td>

                      {/* Embedded Sub-Table Model Sesuai Screenshot Lampiran */}
                      <td className="py-2.5 px-4 align-top">
                        <table className="w-full border-collapse border border-slate-600 text-[11px]">
                          <thead>
                            <tr className="bg-slate-100 text-[10px] font-bold border-b border-slate-600">
                              <th className="py-1 px-2 text-left border-r border-slate-600">KEGIATAN</th>
                              <th className="py-1 px-1.5 text-center border-r border-slate-600 w-20">LOK</th>
                              <th className="py-1 px-2 text-right w-24">LUAS</th>
                            </tr>
                          </thead>
                          <tbody>
                            {items.map((row, idx) => {
                              const luasVal = row.luas ?? (row.keteranganLuas === 'Bruto' ? row.luasBruto : row.luasNetto);
                              return (
                                <React.Fragment key={idx}>
                                  <tr className="bg-white border-b border-slate-600 font-semibold">
                                    <td className="py-1 px-2 border-r border-slate-600 text-slate-800">
                                      {row.aktivitas}
                                    </td>
                                    <td className="py-1 px-1.5 border-r border-slate-600 text-center font-mono font-bold text-slate-900">
                                      {row.lokasi}
                                    </td>
                                    <td className="py-1 px-2 text-right font-mono font-bold text-slate-900">
                                      {formatLuasNumber(luasVal)}
                                    </td>
                                  </tr>
                                  <tr className="bg-[#daeef3] border-b border-slate-600 h-2.5">
                                    <td className="border-r border-slate-600">&nbsp;</td>
                                    <td className="border-r border-slate-600">&nbsp;</td>
                                    <td>&nbsp;</td>
                                  </tr>
                                </React.Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </td>

                      <td className="py-3.5 px-3 align-top text-right font-mono">
                        <div className="text-xs font-black text-emerald-800">
                          {formatLuasNumber(
                            items.reduce(
                              (sum, it) => sum + parseLuasValue(it.luas ?? (it.keteranganLuas === 'Bruto' ? it.luasBruto : it.luasNetto)),
                              0
                            ) || parseLuasValue(plan.targetHaNetto ?? plan.targetHa)
                          )} Ha
                        </div>
                      </td>

                      <td className="py-3.5 px-3 align-top text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handleOpenEditModal(plan)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition border border-blue-200 cursor-pointer"
                            title="Edit rencana kerja"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirmItem(plan)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition border border-rose-200 cursor-pointer"
                            title="Hapus rencana kerja"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL TAMBAH / EDIT RENCANA KERJA */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden my-2 sm:my-8 animate-in fade-in zoom-in-95 max-h-[94dvh] sm:max-h-[90dvh] flex flex-col">
            {/* Modal Header */}
            <div className="p-3.5 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50 shrink-0 gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl ${
                    editingItem ? 'bg-blue-600' : 'bg-orange-600'
                  } text-white flex items-center justify-center shadow-xs shrink-0`}
                >
                  {editingItem ? <Edit2 className="w-4 h-4" /> : <Plus className="w-5 h-5" />}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">
                    {editingItem ? `Edit Rencana Kerja: ${editingItem.unitCode}` : 'Tambah Rencana Kerja Baru'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Kolom Gudang (M201, M202, M203), lokasi dapat diketik / dicari, dan luasan bruto / netto fleksibel bebas diketik manual.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSaveForm} noValidate className="p-4 sm:p-6 space-y-5 overflow-y-auto grow">
              {/* Bagian 1: PENUGASAN UNIT, SHIFT KERJA, CREW MANDOR, CREW DRIVER */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
                {/* 1. Pilih Unit */}
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    1. Armada Unit Alat Berat
                  </label>
                  <select
                    value={formUnitCode}
                    onChange={(e) => setFormUnitCode(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-bold text-slate-900 focus:ring-2 focus:ring-orange-500"
                  >
                    {units.map((u) => (
                      <option key={u.id} value={u.code}>
                        {u.code} - {u.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Shift Kerja */}
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    2. Shift Kerja
                  </label>
                  <select
                    value={formShift}
                    onChange={(e) => setFormShift(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-bold text-slate-900 focus:ring-2 focus:ring-orange-500"
                  >
                    {SHIFT_OPTIONS.map((sh) => (
                      <option key={sh} value={sh}>
                        {sh}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 3. Crew Mandor (14 Nama) */}
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    3. Crew Mandor (14 Nama)
                  </label>
                  <select
                    value={formMandor}
                    onChange={(e) => setFormMandor(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-orange-300 rounded-lg bg-orange-50 font-bold text-orange-950"
                  >
                    {operators.map((op) => (
                      <option key={op.id} value={op.name}>
                        {op.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 4. Crew Driver (14 Nama: PG2 & SKT) */}
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    4. Crew Driver (14 Nama)
                  </label>
                  <select
                    value={formDriver}
                    onChange={(e) => setFormDriver(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-blue-300 rounded-lg bg-blue-50 font-bold text-blue-950"
                  >
                    <optgroup label="Driver SF PG2">
                      {drivers
                        .filter((d) => !d.name.includes('(SKT)'))
                        .map((d) => (
                          <option key={d.id} value={d.name}>
                            {d.name}
                          </option>
                        ))}
                    </optgroup>
                    <optgroup label="Driver SKT">
                      {drivers
                        .filter((d) => d.name.includes('(SKT)'))
                        .map((d) => (
                          <option key={d.id} value={d.name}>
                            {d.name}
                          </option>
                        ))}
                    </optgroup>
                  </select>
                </div>

                {/* 5. Tanggal Rencana */}
                <div className="sm:col-span-2 lg:col-span-4 pt-1 border-t border-slate-200/70">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <label className="text-[11px] font-bold text-slate-700 shrink-0 sm:w-44">
                      5. Tanggal Rencana Kerja:
                    </label>
                    <div className="w-full sm:w-72">
                      <TotalCalendarPicker
                        value={formTanggal}
                        onChange={setFormTanggal}
                        placeholder="DD-MM-YYYY"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Bagian 2: TABEL RINCIAN SPK [ AKTIVITAS | LOKASI (KETIK/CARI) | GUDANG (M201, M202, M203) | LUAS BRUTO | LUAS NETTO ] */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-orange-600" />
                      <span>Rincian Baris Jadwal: [ Aktivitas | Lokasi | Gudang | Luas ]</span>
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Kolom Gudang (M201, M202, M203) dapat dipilih per baris. Lokasi dapat diketik / dicari langsung.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsQuickPickerOpen(!isQuickPickerOpen)}
                      className="px-2.5 py-1 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg transition cursor-pointer"
                    >
                      {isQuickPickerOpen ? 'Tutup Pilih Cepat' : '+ Pilih Cepat Lokasi'}
                    </button>
                    <button
                      type="button"
                      onClick={handleAddItemRow}
                      className="px-3 py-1 text-xs font-bold text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Baris</span>
                    </button>
                  </div>
                </div>

                {/* Quick Multi-Location Picker Drawer */}
                {isQuickPickerOpen && (
                  <div className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-300 space-y-2.5 animate-in fade-in">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="text-xs font-bold text-emerald-950">
                        Pilih Cepat dari 740 Master Database Kebun:
                      </span>
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-slate-500">Aktivitas default:</span>
                          <select
                            value={quickPickerDefaultAct}
                            onChange={(e) => setQuickPickerDefaultAct(e.target.value)}
                            className="px-2 py-1 text-[11px] bg-white border border-slate-300 rounded-md font-semibold"
                          >
                            {MASTER_AKTIVITAS.map((a) => (
                              <option key={a.code} value={a.name}>
                                {a.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-slate-500">Gudang default:</span>
                          <select
                            value={quickPickerDefaultGudang}
                            onChange={(e) => setQuickPickerDefaultGudang(e.target.value)}
                            className="px-2 py-1 text-[11px] bg-white border border-slate-300 rounded-md font-mono font-bold text-blue-950"
                          >
                            {GUDANG_OPTIONS.map((g) => (
                              <option key={g} value={g}>
                                {g}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Ketik kode lokasi (misal 183B, 160M, 160N, 160B)..."
                        value={quickPickerSearch}
                        onChange={(e) => setQuickPickerSearch(e.target.value)}
                        className="w-full pl-8 pr-3 py-1 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-1.5 max-h-36 overflow-y-auto p-1.5 bg-white rounded-lg border border-slate-200">
                      {filteredQuickLokasi.map((l) => (
                        <button
                          key={l.lokasi}
                          type="button"
                          onClick={() => handleBatchAddLokasi(l.lokasi)}
                          className="px-2 py-1 text-left rounded border border-slate-200 hover:bg-emerald-100 hover:border-emerald-400 transition cursor-pointer text-xs"
                        >
                          <div className="font-mono font-bold text-slate-800">{l.lokasi}</div>
                          <div className="text-[10px] text-slate-500">
                            B: {l.luasBruto} • N: {l.luasNetto}Ha
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Mobile Stacked Form Cards (<md) */}
                <div className="md:hidden space-y-3">
                  {formItems.map((row, idx) => (
                    <div
                      key={`m-form-${row.id || idx}`}
                      className="p-3.5 rounded-xl border border-slate-300 bg-slate-50/60 space-y-3"
                    >
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                        <span className="text-[11px] font-black text-slate-700 uppercase">
                          Baris #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteItemRow(idx)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                          Aktivitas / Kegiatan
                        </label>
                        <select
                          value={row.aktivitas}
                          onChange={(e) => handleUpdateItemRow(idx, 'aktivitas', e.target.value)}
                          className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white font-medium focus:ring-2 focus:ring-orange-500"
                        >
                          {MASTER_AKTIVITAS.map((act) => (
                            <option key={act.code} value={act.name}>
                              {act.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                            Lokasi (Ketik / Cari)
                          </label>
                          <SearchableLokasiInput
                            value={row.lokasi}
                            onChange={(locVal, meta) => handleUpdateItemRow(idx, 'lokasi', locVal, meta)}
                            lokasiMap={lokasiMap}
                            masterList={MASTER_LOKASI}
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-blue-900 uppercase block mb-1">
                            Gudang
                          </label>
                          <select
                            value={row.gudang || 'M201'}
                            onChange={(e) => handleUpdateItemRow(idx, 'gudang', e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs font-mono font-extrabold text-blue-950 bg-blue-50/70 border border-blue-300 rounded-lg focus:ring-2 focus:ring-orange-500 cursor-pointer"
                          >
                            {GUDANG_OPTIONS.map((g) => (
                              <option key={g} value={g}>
                                {g}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[10px] font-bold text-emerald-800 uppercase block mb-1">
                            Luas (Ha) *
                          </label>
                          <input
                            type="text"
                            inputMode="decimal"
                            placeholder="0.00"
                            value={row.luas ?? ''}
                            onChange={(e) => handleUpdateItemRow(idx, 'luas', e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs font-mono font-black text-slate-900 border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-orange-500"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-amber-800 uppercase block mb-1">
                            Netto / Bruto
                          </label>
                          <select
                            value={row.keteranganLuas || 'Netto'}
                            onChange={(e) => handleUpdateItemRow(idx, 'keteranganLuas', e.target.value)}
                            className="w-full px-2 py-1.5 text-xs font-bold text-slate-800 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 cursor-pointer"
                          >
                            <option value="Netto">Netto</option>
                            <option value="Bruto">Bruto</option>
                            <option value="Netto & Bruto">Netto & Bruto</option>
                            <option value="Standar">Standar</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}

                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs font-bold">
                    <span className="text-emerald-900">Total Luasan Rencana Kerja:</span>
                    <span className="font-mono font-black text-emerald-800">
                      {formatLuasNumber(formCalculatedTotalLuas)} Ha
                    </span>
                  </div>
                </div>

                {/* Desktop Table Form (md+) [ Aktivitas | Lokasi (Ketik/Cari) | Gudang | Luas (Ha) Manual | Keterangan Luasan Dropdown | Aksi ] */}
                <div className="hidden md:block border border-slate-300 rounded-xl overflow-visible shadow-2xs">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-300 text-slate-700 font-extrabold uppercase text-[11px]">
                        <th className="py-2.5 px-3 text-left w-2/5">Aktivitas / Kegiatan</th>
                        <th className="py-2.5 px-3 text-left w-1/4">Lokasi (Ketik / Cari)</th>
                        <th className="py-2.5 px-2 text-center w-20 bg-blue-50/60 text-blue-950">Gudang</th>
                        <th className="py-2.5 px-2 text-left w-28 text-emerald-900 bg-emerald-50/50">Luas (Ha) *</th>
                        <th className="py-2.5 px-2 text-left w-36 text-amber-900 bg-amber-50/50">Pilih Netto / Bruto</th>
                        <th className="py-2.5 px-2 text-center w-10">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {formItems.map((row, idx) => (
                        <tr key={row.id || idx} className="hover:bg-slate-50/50">
                          {/* Aktivitas Select */}
                          <td className="py-2 px-3 align-top">
                            <select
                              value={row.aktivitas}
                              onChange={(e) => handleUpdateItemRow(idx, 'aktivitas', e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-medium focus:ring-2 focus:ring-orange-500"
                            >
                              {MASTER_AKTIVITAS.map((act) => (
                                <option key={act.code} value={act.name}>
                                  {act.name}
                                </option>
                              ))}
                            </select>
                          </td>

                          {/* Lokasi Searchable Combobox (Bisa Diketik / Dicari) */}
                          <td className="py-2 px-3 align-top">
                            <SearchableLokasiInput
                              value={row.lokasi}
                              onChange={(locVal, meta) => handleUpdateItemRow(idx, 'lokasi', locVal, meta)}
                              lokasiMap={lokasiMap}
                              masterList={MASTER_LOKASI}
                            />
                          </td>

                          {/* Kolom Gudang (M201, M202, M203) */}
                          <td className="py-2 px-2 align-top">
                            <select
                              value={row.gudang || 'M201'}
                              onChange={(e) => handleUpdateItemRow(idx, 'gudang', e.target.value)}
                              className="w-full px-2 py-1.5 text-xs font-mono font-extrabold text-blue-950 bg-blue-50/70 border border-blue-300 rounded-lg focus:ring-2 focus:ring-orange-500 cursor-pointer text-center"
                            >
                              {GUDANG_OPTIONS.map((g) => (
                                <option key={g} value={g}>
                                  {g}
                                </option>
                              ))}
                            </select>
                          </td>

                          {/* Luas Manual Input (Bisa diketik manual tanpa batasan desimal/koma) */}
                          <td className="py-2 px-2 align-top">
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                inputMode="decimal"
                                placeholder="0.00"
                                value={row.luas ?? ''}
                                onChange={(e) => handleUpdateItemRow(idx, 'luas', e.target.value)}
                                className="w-full px-2 py-1.5 text-xs font-mono font-black text-slate-900 border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-orange-500"
                                title="Luas (Ha) - Bebas ketik koma atau titik desimal"
                              />
                              <span className="text-[10px] font-semibold text-slate-400">Ha</span>
                            </div>
                          </td>

                          {/* Keterangan Luasan Dropdown (Manual: Netto, Bruto, Netto & Bruto, Standar) */}
                          <td className="py-2 px-2 align-top">
                            <select
                              value={row.keteranganLuas || 'Netto'}
                              onChange={(e) => handleUpdateItemRow(idx, 'keteranganLuas', e.target.value)}
                              className="w-full px-2 py-1.5 text-xs font-bold text-slate-800 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 cursor-pointer"
                              title="Pilih Keterangan Status Luasan"
                            >
                              <option value="Netto">Netto</option>
                              <option value="Bruto">Bruto</option>
                              <option value="Netto & Bruto">Netto & Bruto</option>
                              <option value="Standar">Standar</option>
                            </select>
                          </td>

                          {/* Delete row button */}
                          <td className="py-2 px-2 text-center align-top pt-3">
                            <button
                              type="button"
                              onClick={() => handleDeleteItemRow(idx)}
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                              title="Hapus baris ini"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-50 border-t border-slate-300 text-xs font-bold text-slate-800">
                        <td colSpan={3} className="py-2.5 px-3 text-right">
                          Total Luasan Rencana Kerja (Ha):
                        </td>
                        <td className="py-2.5 px-2 font-mono font-black text-xs text-emerald-800">
                          {formatLuasNumber(formCalculatedTotalLuas)} Ha
                        </td>
                        <td className="py-2.5 px-2 text-[11px] font-semibold text-slate-500">
                          Input Manual Admin
                        </td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Catatan SOP */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Catatan Tambahan / Instruksi Kerja (SOP)
                </label>
                <textarea
                  rows={2}
                  placeholder="Catatan dosis obat, kondisi cuaca, target rit tangki, dsb."
                  value={formCatatan}
                  onChange={(e) => setFormCatatan(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-800"
                />
              </div>

              {/* Modal Footer */}
              <div className="pt-3 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 border-t border-slate-100">
                {editingItem ? (
                  <button
                    type="button"
                    onClick={() => {
                      const itemToDelete = editingItem;
                      setIsModalOpen(false);
                      setDeleteConfirmItem(itemToDelete);
                    }}
                    className="px-3.5 py-2 text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Rencana Ini</span>
                  </button>
                ) : (
                  <div className="hidden sm:block" />
                )}

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 sm:flex-none px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className={`flex-1 sm:flex-none px-5 py-2 text-xs font-bold text-white ${
                      editingItem ? 'bg-blue-600 hover:bg-blue-500' : 'bg-orange-600 hover:bg-orange-500'
                    } rounded-xl transition shadow-xs cursor-pointer`}
                  >
                    {editingItem ? 'Simpan Perubahan' : 'Tambah Rencana'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* IN-APP DELETE CONFIRMATION MODAL */}
      {deleteConfirmItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="p-6 text-center">
              <div className="w-13 h-13 rounded-2xl bg-rose-50 text-rose-600 mx-auto flex items-center justify-center mb-4 border border-rose-100">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-black text-slate-900 mb-1">
                Hapus Rencana Kerja?
              </h3>
              <p className="text-xs text-slate-500 mb-5">
                Apakah Anda yakin ingin menghapus jadwal rencana kerja unit ini dari operasional?
              </p>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-left space-y-2 mb-6 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Unit Alat Berat:</span>
                  <span className="font-bold text-slate-900">{deleteConfirmItem.unitCode}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Shift Kerja:</span>
                  <span className="font-bold text-slate-900">{deleteConfirmItem.shift}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Crew Mandor:</span>
                  <span className="font-bold text-slate-900">{deleteConfirmItem.mandor}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Crew Driver:</span>
                  <span className="font-bold text-slate-900">{deleteConfirmItem.driver}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Total Luas Target:</span>
                  <span className="font-bold text-emerald-900 font-mono">
                    {formatLuasNumber(deleteConfirmItem.targetHaNetto || deleteConfirmItem.targetHa)} Ha
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Jumlah Titik Lokasi:</span>
                  <span className="font-bold text-slate-900">
                    {(deleteConfirmItem.items || []).length || (deleteConfirmItem.lokasiList || []).length} Titik
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmItem(null)}
                  className="w-1/2 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const code = deleteConfirmItem.unitCode;
                    onDeleteRencana(deleteConfirmItem.id);
                    setDeleteConfirmItem(null);
                    showToast(`Rencana kerja unit ${code} berhasil dihapus.`);
                  }}
                  className="w-1/2 py-2.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-xl transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Ya, Hapus</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
