import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  CheckCircle2,
  Calendar,
  Clock,
  Layers,
  Search,
  Filter,
  Plus,
  Trash2,
  Edit3,
  Download,
  Check,
  RotateCcw,
  Sparkles,
  Info,
  ArrowRight,
  MapPin,
  Tractor,
  X,
  ChevronDown,
  Tag
} from 'lucide-react';
import { RealisasiRecord, RencanaKerja, Unit } from '../types';
import { MASTER_AKTIVITAS, SHIFT_OPTIONS } from '../data/mockData';
import { MASTER_LOKASI, MasterLokasi } from '../data/masterLokasi';
import { getTodayDDMMYYYY, parseDateToInfo, parseMonthKey } from '../utils/dateUtils';

interface RealisasiViewProps {
  realisasiList: RealisasiRecord[];
  onAddRealisasi: (record: RealisasiRecord) => void;
  onUpdateRealisasi?: (record: RealisasiRecord) => void;
  onDeleteRealisasi?: (id: string) => void;
  rencanaList?: RencanaKerja[];
  units?: Unit[];
  selectedDate?: string;
  onNavigateToOverview?: () => void;
}

interface TotalCalendarPickerProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export const TotalCalendarPicker: React.FC<TotalCalendarPickerProps> = ({
  value,
  onChange,
  placeholder = 'DD-MM-YYYY',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Parse DD-MM-YYYY
  const parsedDate = useMemo(() => {
    if (!value) return new Date();
    const parts = value.split('-');
    if (parts.length === 3) {
      const d = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      const y = parseInt(parts[2], 10);
      if (!isNaN(d) && !isNaN(m) && !isNaN(y)) {
        return new Date(y, m, d);
      }
    }
    return new Date();
  }, [value]);

  const [viewYear, setViewYear] = useState(parsedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(parsedDate.getMonth());

  useEffect(() => {
    setViewYear(parsedDate.getFullYear());
    setViewMonth(parsedDate.getMonth());
  }, [parsedDate]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(viewYear - 1);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(viewYear + 1);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  // Generate calendar grid
  const calendarCells = useMemo(() => {
    const daysInCurrentMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay(); // 0 is Sunday
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells: Array<{ day: number; isCurrentMonth: boolean; dateStr: string }> = [];

    // Prev month padding
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const prevM = viewMonth === 0 ? 12 : viewMonth;
      const prevY = viewMonth === 0 ? viewYear - 1 : viewYear;
      const dateStr = `${String(d).padStart(2, '0')}-${String(prevM).padStart(2, '0')}-${prevY}`;
      cells.push({ day: d, isCurrentMonth: false, dateStr });
    }

    // Current month days
    for (let d = 1; d <= daysInCurrentMonth; d++) {
      const mStr = String(viewMonth + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      const dateStr = `${dStr}-${mStr}-${viewYear}`;
      cells.push({ day: d, isCurrentMonth: true, dateStr });
    }

    // Next month padding to reach multiple of 7
    const remaining = (7 - (cells.length % 7)) % 7;
    for (let d = 1; d <= remaining; d++) {
      const nextM = viewMonth === 11 ? 1 : viewMonth + 2;
      const nextY = viewMonth === 11 ? viewYear + 1 : viewYear;
      const dateStr = `${String(d).padStart(2, '0')}-${String(nextM).padStart(2, '0')}-${nextY}`;
      cells.push({ day: d, isCurrentMonth: false, dateStr });
    }

    return cells;
  }, [viewYear, viewMonth]);

  const selectDate = (dateStr: string) => {
    onChange(dateStr);
    setIsOpen(false);
  };

  const quickSetDate = (offsetDays: number) => {
    const target = new Date();
    target.setDate(target.getDate() + offsetDays);
    const dStr = String(target.getDate()).padStart(2, '0');
    const mStr = String(target.getMonth() + 1).padStart(2, '0');
    const yStr = target.getFullYear();
    selectDate(`${dStr}-${mStr}-${yStr}`);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <Calendar className="w-4 h-4 text-orange-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onClick={() => setIsOpen(true)}
          placeholder={placeholder}
          className="w-full pl-9 pr-24 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition text-slate-800 font-bold"
        />
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="absolute right-1 px-2.5 py-1 text-[11px] font-bold text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200 rounded-md transition flex items-center gap-1 cursor-pointer"
        >
          <span>Kalender</span>
          <ChevronDown className="w-3 h-3" />
        </button>
      </div>

      {isOpen && (
        <div className="absolute left-0 sm:left-auto z-50 mt-1.5 w-[min(20rem,calc(100vw-2rem))] bg-white border border-slate-300 rounded-2xl shadow-2xl p-3 sm:p-3.5 space-y-3 animate-in fade-in zoom-in-95">
          {/* Header Kalender Total: Bulan & Tahun + Navigasi */}
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-orange-600" />
              <span className="text-xs font-black text-slate-900 tracking-tight">
                {NAMA_BULAN[viewMonth]} {viewYear}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="w-6 h-6 rounded-lg text-slate-600 hover:bg-slate-100 transition flex items-center justify-center font-bold cursor-pointer"
                title="Bulan Sebelumnya"
              >
                &larr;
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                className="w-6 h-6 rounded-lg text-slate-600 hover:bg-slate-100 transition flex items-center justify-center font-bold cursor-pointer"
                title="Bulan Berikutnya"
              >
                &rarr;
              </button>
            </div>
          </div>

          {/* Quick Shortcuts */}
          <div className="flex items-center justify-between text-[10px] font-bold gap-1">
            <button
              type="button"
              onClick={() => quickSetDate(-1)}
              className="flex-1 py-1 px-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-center transition cursor-pointer"
            >
              Kemarin
            </button>
            <button
              type="button"
              onClick={() => quickSetDate(0)}
              className="flex-1 py-1 px-1.5 rounded-md bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-center transition cursor-pointer font-black"
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => quickSetDate(1)}
              className="flex-1 py-1 px-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-center transition cursor-pointer"
            >
              Besok
            </button>
          </div>

          {/* Day of week labels */}
          <div className="grid grid-cols-7 text-center text-[10px] font-extrabold text-slate-400 uppercase">
            <span className="text-rose-500">Min</span>
            <span>Sen</span>
            <span>Sel</span>
            <span>Rab</span>
            <span>Kam</span>
            <span>Jum</span>
            <span className="text-blue-500">Sab</span>
          </div>

          {/* Calendar Day Grid */}
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell, idx) => {
              const isSelected = cell.dateStr === value;
              const isSunday = idx % 7 === 0;
              const isSaturday = idx % 7 === 6;

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => selectDate(cell.dateStr)}
                  className={`h-7 rounded-lg text-xs font-mono font-bold transition flex items-center justify-center cursor-pointer ${
                    isSelected
                      ? 'bg-orange-500 text-white font-black shadow-xs ring-2 ring-orange-300'
                      : cell.isCurrentMonth
                      ? isSunday
                        ? 'text-rose-600 hover:bg-rose-50'
                        : isSaturday
                        ? 'text-blue-600 hover:bg-blue-50'
                        : 'text-slate-800 hover:bg-slate-100'
                      : 'text-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-100 text-[10px] text-slate-400 flex items-center justify-between">
            <span>Terpilih: <strong className="text-slate-700 font-mono">{value}</strong></span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-orange-600 font-bold hover:underline cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const RealisasiView: React.FC<RealisasiViewProps> = ({
  realisasiList,
  onAddRealisasi,
  onUpdateRealisasi,
  onDeleteRealisasi,
  rencanaList = [],
  units = [],
  selectedDate = '',
  onNavigateToOverview,
}) => {
  const defaultDateDDMMYYYY = selectedDate ? parseDateToInfo(selectedDate).ddmmyyyy : getTodayDDMMYYYY();

  // Form State
  const [formLokasi, setFormLokasi] = useState('');
  const [selectedLokasiMeta, setSelectedLokasiMeta] = useState<MasterLokasi | null>(null);

  const [formAktivitas, setFormAktivitas] = useState('');
  const [formTanggalRencana, setFormTanggalRencana] = useState(defaultDateDDMMYYYY);
  const [formJamAplikasi, setFormJamAplikasi] = useState('');
  const [formGrupJam, setFormGrupJam] = useState('');
  const [formTanggalRealisasi, setFormTanggalRealisasi] = useState(defaultDateDDMMYYYY);
  const [formLuasHasil, setFormLuasHasil] = useState<string>('0');
  const [formKodeUnit, setFormKodeUnit] = useState('');
  const [formKeterangan, setFormKeterangan] = useState('');

  // Dropdown Autocomplete States
  const [isLokasiOpen, setIsLokasiOpen] = useState(false);
  const [isAktivitasOpen, setIsAktivitasOpen] = useState(false);

  const lokasiContainerRef = useRef<HTMLDivElement>(null);
  const aktivitasContainerRef = useRef<HTMLDivElement>(null);

  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);

  // Sync form dates when user changes selectedDate in top calendar (unless currently editing)
  useEffect(() => {
    if (!editingId && selectedDate) {
      const d = parseDateToInfo(selectedDate).ddmmyyyy;
      setFormTanggalRencana(d);
      setFormTanggalRealisasi(d);
    }
  }, [selectedDate, editingId]);

  // Table filters
  const [tableSearch, setTableSearch] = useState('');
  const [filterUnit, setFilterUnit] = useState('all');
  const [filterMonth, setFilterMonth] = useState('all');
  const [filterDate, setFilterDate] = useState('all');

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Unit Options
  const unitOptions = units.length > 0 
    ? units.map(u => u.code) 
    : ['BSC 05', 'BSC 07', 'BSC 08', 'BSC 10', 'BDF 02', 'BDF 07', 'BDF 09'];

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (lokasiContainerRef.current && !lokasiContainerRef.current.contains(e.target as Node)) {
        setIsLokasiOpen(false);
      }
      if (aktivitasContainerRef.current && !aktivitasContainerRef.current.contains(e.target as Node)) {
        setIsAktivitasOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Quick lookup map for MASTER_LOKASI
  const lokasiMap = useMemo(() => {
    const map = new Map<string, MasterLokasi>();
    MASTER_LOKASI.forEach((l) => {
      map.set(l.lokasi.toUpperCase(), l);
    });
    return map;
  }, []);

  // Live filter suggestions for Lokasi
  const filteredLokasiSuggestions = useMemo(() => {
    const q = formLokasi.trim().toLowerCase();
    if (!q) {
      return MASTER_LOKASI.slice(0, 40);
    }
    return MASTER_LOKASI.filter(
      (m) =>
        m.lokasi.toLowerCase().includes(q) ||
        m.plantationCode.toLowerCase().includes(q)
    ).slice(0, 50);
  }, [formLokasi]);

  // Live filter suggestions for Aktivitas Rencana
  const filteredAktivitasSuggestions = useMemo(() => {
    const q = formAktivitas.trim().toLowerCase();
    if (!q) {
      return MASTER_AKTIVITAS;
    }
    return MASTER_AKTIVITAS.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.code.toLowerCase().includes(q) ||
        (a.category && a.category.toLowerCase().includes(q))
    );
  }, [formAktivitas]);

  // Handle selecting location
  const handleSelectLokasi = (loc: MasterLokasi) => {
    setFormLokasi(loc.lokasi);
    setSelectedLokasiMeta(loc);
    // Auto-populate Luas Hasil with default Netto if empty or 0
    if (formLuasHasil === '' || formLuasHasil === '0') {
      setFormLuasHasil(String(loc.luasNetto));
    }
    setIsLokasiOpen(false);
  };

  // Handle selecting activity
  const handleSelectAktivitas = (actName: string) => {
    setFormAktivitas(actName);
    setIsAktivitasOpen(false);
  };

  // Handle Form Submit
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formLokasi.trim()) {
      showToast('Peringatan: Lokasi harus dipilih / diisi.');
      return;
    }
    if (!formAktivitas.trim()) {
      showToast('Peringatan: Aktivitas Rencana harus dipilih / diisi.');
      return;
    }

    const parsedLuas = parseFloat(String(formLuasHasil).trim().replace(',', '.')) || 0;
    const matchedAct = MASTER_AKTIVITAS.find(
      (a) => a.name.toLowerCase() === formAktivitas.trim().toLowerCase()
    );

    if (editingId && onUpdateRealisasi) {
      const updatedRecord: RealisasiRecord = {
        id: editingId,
        lokasi: formLokasi.trim().toUpperCase(),
        aktivitas: formAktivitas.trim(),
        aktivitasCode: matchedAct?.code,
        tanggalRencana: formTanggalRencana,
        jamAplikasi: formJamAplikasi.trim() || undefined,
        grupJamAplikasi: formGrupJam.trim() || undefined,
        tanggalRealisasi: formTanggalRealisasi,
        luasHasil: Number(parsedLuas.toFixed(2)),
        unitCode: formKodeUnit.trim() || undefined,
        keterangan: formKeterangan.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      onUpdateRealisasi(updatedRecord);
      showToast(`Realisasi ${updatedRecord.lokasi} (${updatedRecord.unitCode || 'Umum'}) berhasil diperbarui!`);
      setEditingId(null);
    } else {
      const newRecord: RealisasiRecord = {
        id: `real-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        lokasi: formLokasi.trim().toUpperCase(),
        aktivitas: formAktivitas.trim(),
        aktivitasCode: matchedAct?.code,
        tanggalRencana: formTanggalRencana,
        jamAplikasi: formJamAplikasi.trim() || undefined,
        grupJamAplikasi: formGrupJam.trim() || undefined,
        tanggalRealisasi: formTanggalRealisasi,
        luasHasil: Number(parsedLuas.toFixed(2)),
        unitCode: formKodeUnit.trim() || undefined,
        keterangan: formKeterangan.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      onAddRealisasi(newRecord);
      showToast(`Realisasi ${newRecord.lokasi} (${newRecord.luasHasil} Ha) berhasil disimpan!`);
    }

    // Reset Form
    handleReset();
  };

  const handleReset = () => {
    const baseDate = selectedDate ? parseDateToInfo(selectedDate).ddmmyyyy : getTodayDDMMYYYY();
    setFormLokasi('');
    setSelectedLokasiMeta(null);
    setFormAktivitas('');
    setFormTanggalRencana(baseDate);
    setFormJamAplikasi('');
    setFormGrupJam('');
    setFormTanggalRealisasi(baseDate);
    setFormLuasHasil('0');
    setFormKodeUnit('');
    setFormKeterangan('');
    setEditingId(null);
    setIsLokasiOpen(false);
    setIsAktivitasOpen(false);
  };

  const handleEdit = (record: RealisasiRecord) => {
    setEditingId(record.id);
    setFormLokasi(record.lokasi);
    const meta = lokasiMap.get(record.lokasi.toUpperCase());
    setSelectedLokasiMeta(meta || null);
    setFormAktivitas(record.aktivitas);
    setFormTanggalRencana(record.tanggalRencana || getTodayDDMMYYYY());
    setFormJamAplikasi(record.jamAplikasi || '');
    setFormGrupJam(record.grupJamAplikasi || '');
    setFormTanggalRealisasi(record.tanggalRealisasi || getTodayDDMMYYYY());
    setFormLuasHasil(String(record.luasHasil));
    setFormKodeUnit(record.unitCode || '');
    setFormKeterangan(record.keterangan || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const availableMonths = useMemo(() => {
    const map = new Map<string, string>();
    realisasiList.forEach((r) => {
      const info = parseDateToInfo(r.tanggalRealisasi || r.tanggalRencana);
      if (!map.has(info.monthKey)) {
        map.set(info.monthKey, parseMonthKey(info.monthKey).label);
      }
    });
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [realisasiList]);

  // Filtered List
  const filteredRecords = realisasiList.filter((r) => {
    const dInfo = parseDateToInfo(r.tanggalRealisasi || r.tanggalRencana);
    const matchMonth = filterMonth === 'all' || dInfo.monthKey === filterMonth;
    const matchDate = filterDate === 'all' || dInfo.ddmmyyyy === filterDate;
    const matchSearch =
      r.lokasi.toLowerCase().includes(tableSearch.toLowerCase()) ||
      r.aktivitas.toLowerCase().includes(tableSearch.toLowerCase()) ||
      (r.unitCode || '').toLowerCase().includes(tableSearch.toLowerCase()) ||
      (r.keterangan || '').toLowerCase().includes(tableSearch.toLowerCase());
    const matchUnit = filterUnit === 'all' || r.unitCode === filterUnit;
    return matchMonth && matchDate && matchSearch && matchUnit;
  });

  const totalLuasHasil = filteredRecords.reduce((sum, r) => sum + Number(r.luasHasil || 0), 0);

  // Quick export CSV
  const handleExportCsv = () => {
    const headers = [
      'Lokasi',
      'Aktivitas Rencana',
      'Tanggal Rencana',
      'Jam Aplikasi',
      'Grup Jam Aplikasi',
      'Tanggal Realisasi',
      'Luas Hasil (Ha)',
      'Kode Unit',
      'Keterangan',
    ];
    const rows = filteredRecords.map((r) => [
      `"${r.lokasi}"`,
      `"${r.aktivitas}"`,
      `"${r.tanggalRencana}"`,
      `"${r.jamAplikasi || '-'}"`,
      `"${r.grupJamAplikasi || '-'}"`,
      `"${r.tanggalRealisasi}"`,
      r.luasHasil.toFixed(2),
      `"${r.unitCode || '-'}"`,
      `"${r.keterangan || '-'}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Realisasi_SF_PG2_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('File CSV Realisasi berhasil diunduh!');
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 lg:bottom-6 right-3 left-3 sm:left-auto sm:right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg border border-slate-700 text-xs font-semibold flex items-center gap-2 animate-in fade-in slide-in-from-bottom-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Hero Header */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-700 text-[10px] font-extrabold uppercase tracking-wider border border-orange-200">
              MODUL INPUT REALISASI
            </span>
            <span className="text-xs text-slate-400 font-medium">SF PG2 Operational</span>
          </div>
          <h1 className="text-lg sm:text-xl md:text-2xl font-black text-slate-800 tracking-tight">
            Input & Rekap Hasil Realisasi Lapangan
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Formulir pencatatan hasil semprot aktual dengan pencarian otomatis Lokasi (740+ master kebun) dan Aktivitas Rencana.
          </p>
        </div>

        {onNavigateToOverview && (
          <button
            onClick={onNavigateToOverview}
            className="self-start md:self-auto flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition shadow-xs cursor-pointer w-full md:w-auto"
          >
            <span>Lihat Rencana vs Realisasi di Overview</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        )}
      </div>

      {/* FORM: TAMBAH REALISASI */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-visible">
        {/* Form Title */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 tracking-tight">
            {editingId ? 'Edit Data Realisasi' : 'Tambah Realisasi'}
          </h2>
          {editingId && (
            <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              Mode Edit Aktif
            </span>
          )}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {/* Row 1: Lokasi * (Live Searchable Dropdown) */}
          <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-6">
            <label className="sm:w-60 text-xs font-medium text-slate-700 shrink-0 sm:pt-2">
              Lokasi <span className="text-rose-500">*</span>
            </label>
            <div ref={lokasiContainerRef} className="flex-1 relative">
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={formLokasi}
                  onFocus={() => setIsLokasiOpen(true)}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    setFormLokasi(val);
                    setIsLokasiOpen(true);
                    const matched = lokasiMap.get(val);
                    setSelectedLokasiMeta(matched || null);
                    if (matched && (formLuasHasil === '' || formLuasHasil === '0')) {
                      setFormLuasHasil(String(matched.luasNetto));
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && isLokasiOpen && filteredLokasiSuggestions.length > 0) {
                      e.preventDefault();
                      handleSelectLokasi(filteredLokasiSuggestions[0]);
                    } else if (e.key === 'Escape') {
                      setIsLokasiOpen(false);
                    }
                  }}
                  placeholder="Ketik lokasi (misal: 101A, AW08)... langsung mencari"
                  className="w-full pl-3 pr-16 py-2 text-xs font-mono font-bold bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition text-slate-800 placeholder-slate-400 uppercase"
                  required
                />
                <div className="absolute right-2 flex items-center gap-1">
                  {formLokasi && (
                    <button
                      type="button"
                      onClick={() => {
                        setFormLokasi('');
                        setSelectedLokasiMeta(null);
                        setIsLokasiOpen(true);
                      }}
                      className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsLokasiOpen(!isLokasiOpen)}
                    className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Selected Lokasi Info Pill */}
              {selectedLokasiMeta && (
                <div className="mt-1.5 flex items-center gap-2 text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>
                    Lokasi: <strong>{selectedLokasiMeta.lokasi}</strong> ({selectedLokasiMeta.plantationCode}) • Netto: <strong>{selectedLokasiMeta.luasNetto} Ha</strong> • Bruto: {selectedLokasiMeta.luasBruto} Ha
                  </span>
                </div>
              )}

              {/* Floating Suggestions List */}
              {isLokasiOpen && (
                <div className="absolute z-50 mt-1 w-full max-h-60 overflow-y-auto bg-white border border-slate-300 rounded-xl shadow-2xl py-1 text-xs divide-y divide-slate-100">
                  <div className="px-3 py-1.5 bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-wider flex justify-between items-center sticky top-0 border-b border-slate-200">
                    <span>Master Lokasi ({filteredLokasiSuggestions.length} hasil)</span>
                    <span>Bruto / Netto (Ha)</span>
                  </div>
                  {filteredLokasiSuggestions.length === 0 ? (
                    <div className="px-3 py-3 text-center text-slate-400 italic text-[11px]">
                      Tidak ada lokasi "{formLokasi}". Anda tetap dapat menyimpan nama lokasi kustom ini.
                    </div>
                  ) : (
                    filteredLokasiSuggestions.map((loc) => (
                      <button
                        key={loc.lokasi}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelectLokasi(loc);
                        }}
                        className="w-full px-3 py-2 text-left flex items-center justify-between hover:bg-orange-50 transition cursor-pointer group"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-slate-900 group-hover:text-orange-600">
                            {loc.lokasi}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold border border-slate-200">
                            {loc.plantationCode}
                          </span>
                        </div>
                        <div className="text-right text-[11px] font-mono">
                          <span className="text-amber-800 font-bold">{loc.luasBruto} Ha</span>
                          <span className="text-slate-300 mx-1.5">/</span>
                          <span className="text-emerald-800 font-black">{loc.luasNetto} Ha Netto</span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Row 2: Aktivitas Rencana * (Live Searchable Dropdown) */}
          <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-6">
            <label className="sm:w-60 text-xs font-medium text-slate-700 shrink-0 sm:pt-2">
              Aktivitas Rencana <span className="text-rose-500">*</span>
            </label>
            <div ref={aktivitasContainerRef} className="flex-1 relative">
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={formAktivitas}
                  onFocus={() => setIsAktivitasOpen(true)}
                  onChange={(e) => {
                    setFormAktivitas(e.target.value);
                    setIsAktivitasOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && isAktivitasOpen && filteredAktivitasSuggestions.length > 0) {
                      e.preventDefault();
                      handleSelectAktivitas(filteredAktivitasSuggestions[0].name);
                    } else if (e.key === 'Escape') {
                      setIsAktivitasOpen(false);
                    }
                  }}
                  placeholder="Ketik aktivitas rencana... langsung mencari"
                  className="w-full pl-3 pr-16 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition text-slate-800 placeholder-slate-400"
                  required
                />
                <div className="absolute right-2 flex items-center gap-1">
                  {formAktivitas && (
                    <button
                      type="button"
                      onClick={() => {
                        setFormAktivitas('');
                        setIsAktivitasOpen(true);
                      }}
                      className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsAktivitasOpen(!isAktivitasOpen)}
                    className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Floating Aktivitas Suggestions List */}
              {isAktivitasOpen && (
                <div className="absolute z-50 mt-1 w-full max-h-56 overflow-y-auto bg-white border border-slate-300 rounded-xl shadow-2xl py-1 text-xs divide-y divide-slate-100">
                  <div className="px-3 py-1.5 bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-wider flex justify-between items-center sticky top-0 border-b border-slate-200">
                    <span>Master Aktivitas ({filteredAktivitasSuggestions.length})</span>
                    <span>Kode & Kategori</span>
                  </div>
                  {filteredAktivitasSuggestions.length === 0 ? (
                    <div className="px-3 py-3 text-center text-slate-400 italic text-[11px]">
                      Tidak ada dalam daftar master. Anda dapat mengetik aktivitas kustom secara bebas.
                    </div>
                  ) : (
                    filteredAktivitasSuggestions.map((act) => (
                      <button
                        key={act.code}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelectAktivitas(act.name);
                        }}
                        className="w-full px-3 py-2 text-left flex items-center justify-between hover:bg-orange-50 transition cursor-pointer group"
                      >
                        <div className="font-semibold text-slate-800 group-hover:text-orange-600">
                          {act.name}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono font-bold">
                            {act.code}
                          </span>
                          {act.category && (
                            <span className="text-[10px] text-slate-400 font-medium">
                              ({act.category})
                            </span>
                          )}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Row 3: Tanggal Rencana */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
            <label className="sm:w-60 text-xs font-medium text-slate-700 shrink-0">
              Tanggal Rencana
            </label>
            <div className="flex-1">
              <TotalCalendarPicker
                value={formTanggalRencana}
                onChange={setFormTanggalRencana}
                placeholder="07-11-2026"
              />
            </div>
          </div>

          {/* Row 4: Jam Aplikasi (Opsional) */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
            <label className="sm:w-60 text-xs font-medium text-slate-700 shrink-0">
              Jam Aplikasi (Opsional)
            </label>
            <div className="flex-1">
              <input
                type="text"
                value={formJamAplikasi}
                onChange={(e) => setFormJamAplikasi(e.target.value)}
                placeholder="--:--"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition text-slate-800 placeholder-slate-400 font-medium"
              />
            </div>
          </div>

          {/* Row 5: Grup Jam Aplikasi (Opsional) */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
            <label className="sm:w-60 text-xs font-medium text-slate-700 shrink-0">
              Grup Jam Aplikasi (Opsional)
            </label>
            <div className="flex-1">
              <select
                value={formGrupJam}
                onChange={(e) => setFormGrupJam(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition text-slate-800 font-medium cursor-pointer"
              >
                <option value="">Pilih Shift (Opsional)</option>
                {SHIFT_OPTIONS.map((s, idx) => (
                  <option key={idx} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 6: Tanggal Realisasi - Menampilkan Kalender Total */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
            <label className="sm:w-60 text-xs font-medium text-slate-700 shrink-0">
              Tanggal Realisasi <span className="text-orange-600 text-[10px] font-bold">(Kalender Total)</span>
            </label>
            <div className="flex-1">
              <TotalCalendarPicker
                value={formTanggalRealisasi}
                onChange={setFormTanggalRealisasi}
                placeholder="07-11-2026"
              />
            </div>
          </div>

          {/* Row 7: Luas Hasil (ha) - Bisa diketik angka berapapun, desimal/koma, dan angka 0 bisa dihapus */}
          <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-6">
            <label className="sm:w-60 text-xs font-medium text-slate-700 shrink-0 sm:pt-2">
              Luas Hasil
            </label>
            <div className="flex-1 space-y-1">
              <span className="text-[11px] text-slate-500 font-medium block">
                Luas Hasil (ha)
              </span>
              <div className="relative">
                <input
                  type="text"
                  inputMode="decimal"
                  value={formLuasHasil}
                  onChange={(e) => {
                    // Admin can freely type decimals, comma, or delete 0 without sticking
                    setFormLuasHasil(e.target.value);
                  }}
                  onFocus={(e) => {
                    // If currently 0, user can immediately start typing
                    if (formLuasHasil === '0') {
                      e.target.select();
                    }
                  }}
                  placeholder="Contoh: 8.98 atau 10,63"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition text-slate-900 font-bold"
                  required
                />
              </div>
              <span className="text-[10px] text-slate-400 block">
                Dapat diketik bebas: angka desimal dengan titik atau koma. Angka 0 dapat dihapus.
              </span>
            </div>
          </div>

          {/* Row 8: Kode Unit (Opsional) */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
            <label className="sm:w-60 text-xs font-medium text-slate-700 shrink-0">
              Kode Unit (Opsional)
            </label>
            <div className="flex-1">
              <select
                value={formKodeUnit}
                onChange={(e) => setFormKodeUnit(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition text-slate-800 font-bold cursor-pointer"
              >
                <option value="">Pilih Kode Unit (Opsional)</option>
                {unitOptions.map((u, idx) => (
                  <option key={idx} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 9: Keterangan (Opsional) */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
            <label className="sm:w-60 text-xs font-medium text-slate-700 shrink-0">
              Keterangan (Opsional)
            </label>
            <div className="flex-1">
              <input
                type="text"
                value={formKeterangan}
                onChange={(e) => setFormKeterangan(e.target.value)}
                placeholder="Catatan / keterangan pelaksanaan aplikasi"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition text-slate-800 placeholder-slate-400"
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="pt-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
            >
              Reset
            </button>
            <button
              type="submit"
              className="px-6 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{editingId ? 'Simpan Perubahan' : 'Simpan Realisasi'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* SUMMARY STATS & TABLE DAFTAR REALISASI TERINPUT */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Table Header with Stats */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-extrabold text-sm text-slate-900">
                Daftar Hasil Realisasi Terinput
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                {realisasiList.length} Catatan
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Data realisasi ini langsung tersinkronisasi dan tampil pada bagian Overview Rencana vs Realisasi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {/* Total Luas Hasil Badge */}
            <div className="px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Total Hasil: <strong>{totalLuasHasil.toFixed(2)} Ha</strong></span>
            </div>

            <button
              onClick={handleExportCsv}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
              title="Unduh data realisasi dalam format CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor CSV</span>
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="p-3.5 sm:p-4 bg-slate-50/70 border-b border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari lokasi, aktivitas, unit, keterangan..."
              value={tableSearch}
              onChange={(e) => setTableSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-orange-500 text-slate-700 placeholder-slate-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterMonth}
              onChange={(e) => {
                setFilterMonth(e.target.value);
                setFilterDate('all');
              }}
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
              title="Filter Bulan Realisasi"
            >
              <option value="all">Semua Bulan</option>
              {availableMonths.map(([mk, label]) => (
                <option key={mk} value={mk}>
                  {label}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={
                filterDate !== 'all'
                  ? (() => {
                      const info = parseDateToInfo(filterDate);
                      return `${info.year}-${String(info.monthIndex + 1).padStart(2, '0')}-${String(info.day).padStart(2, '0')}`;
                    })()
                  : ''
              }
              onChange={(e) => {
                const val = e.target.value;
                if (!val) {
                  setFilterDate('all');
                  return;
                }
                const info = parseDateToInfo(val);
                setFilterDate(info.ddmmyyyy);
                setFilterMonth(info.monthKey);
              }}
              title="Filter Tanggal Realisasi Lampau"
              className="px-2 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
            />

            {filterDate !== 'all' && (
              <button
                type="button"
                onClick={() => setFilterDate('all')}
                className="px-2.5 py-1.5 rounded-xl bg-orange-100 hover:bg-orange-200 text-orange-800 text-[11px] font-bold transition cursor-pointer"
              >
                Semua Tgl
              </button>
            )}

            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={filterUnit}
                onChange={(e) => setFilterUnit(e.target.value)}
                className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="all">Semua Kode Unit</option>
                {unitOptions.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Mobile Cards View (<md) */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredRecords.length === 0 ? (
            <div className="py-8 px-4 text-center text-slate-400 italic text-xs">
              Belum ada data realisasi yang cocok. Silakan gunakan form Tambah Realisasi di atas.
            </div>
          ) : (
            filteredRecords.map((item) => (
              <div key={`m-real-${item.id}`} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 font-extrabold text-sm text-slate-900">
                        <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                        <span>{item.lokasi}</span>
                      </span>
                      {item.unitCode && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-orange-50 text-orange-700 border border-orange-200">
                          {item.unitCode}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-slate-700 mt-0.5">{item.aktivitas}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-black text-emerald-700 font-mono">
                      {item.luasHasil.toFixed(2)} Ha
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-[11px]">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Tgl Rencana</span>
                    <span className="font-semibold text-slate-700 font-mono">{item.tanggalRencana}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Tgl Realisasi</span>
                    <span className="font-bold text-emerald-700 font-mono">{item.tanggalRealisasi}</span>
                  </div>
                </div>

                {(item.jamAplikasi || item.grupJamAplikasi || item.keterangan) && (
                  <div className="text-[11px] text-slate-500 space-y-0.5">
                    {(item.jamAplikasi || item.grupJamAplikasi) && (
                      <div>
                        Jam/Shift: <strong className="text-slate-700">{item.jamAplikasi || '-'}</strong>
                        {item.grupJamAplikasi ? ` (${item.grupJamAplikasi})` : ''}
                      </div>
                    )}
                    {item.keterangan && <div className="italic">Ket: {item.keterangan}</div>}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100">
                  <button
                    onClick={() => handleEdit(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-orange-50 hover:text-orange-700 rounded-lg transition"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  {onDeleteRealisasi && (
                    <button
                      onClick={() => {
                        onDeleteRealisasi(item.id);
                        showToast(`Catatan ${item.lokasi} telah dihapus.`);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table (md+) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase bg-slate-50/50">
                <th className="py-3 px-3.5">Lokasi</th>
                <th className="py-3 px-3">Aktivitas Rencana</th>
                <th className="py-3 px-3">Kode Unit</th>
                <th className="py-3 px-3">Tgl Rencana</th>
                <th className="py-3 px-3">Tgl Realisasi</th>
                <th className="py-3 px-3">Jam & Grup Shift</th>
                <th className="py-3 px-3 text-right">Luas Hasil (Ha)</th>
                <th className="py-3 px-3">Keterangan</th>
                <th className="py-3 px-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400 italic">
                    Belum ada data realisasi yang cocok. Silakan gunakan form Tambah Realisasi di atas.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60 transition">
                    {/* Lokasi */}
                    <td className="py-3 px-3.5 font-bold text-slate-800">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3 h-3 text-orange-500 shrink-0" />
                        <span>{item.lokasi}</span>
                      </div>
                    </td>

                    {/* Aktivitas Rencana */}
                    <td className="py-3 px-3 font-medium text-slate-700">
                      {item.aktivitas}
                    </td>

                    {/* Kode Unit */}
                    <td className="py-3 px-3">
                      {item.unitCode ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-orange-50 text-orange-700 border border-orange-200">
                          {item.unitCode}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">-</span>
                      )}
                    </td>

                    {/* Tgl Rencana */}
                    <td className="py-3 px-3 text-slate-600 font-medium">
                      {item.tanggalRencana}
                    </td>

                    {/* Tgl Realisasi */}
                    <td className="py-3 px-3 text-emerald-700 font-semibold">
                      {item.tanggalRealisasi}
                    </td>

                    {/* Jam & Grup Shift */}
                    <td className="py-3 px-3 text-slate-600">
                      <div>{item.jamAplikasi || '-'}</div>
                      {item.grupJamAplikasi && (
                        <div className="text-[10px] text-slate-400">{item.grupJamAplikasi}</div>
                      )}
                    </td>

                    {/* Luas Hasil */}
                    <td className="py-3 px-3 text-right">
                      <span className="text-sm font-black text-emerald-700">
                        {item.luasHasil.toFixed(2)} Ha
                      </span>
                    </td>

                    {/* Keterangan */}
                    <td className="py-3 px-3 text-slate-500 max-w-xs truncate" title={item.keterangan}>
                      {item.keterangan || '-'}
                    </td>

                    {/* Aksi */}
                    <td className="py-3 px-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => handleEdit(item)}
                          className="p-1.5 text-slate-500 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition"
                          title="Edit Catatan"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {onDeleteRealisasi && (
                          <button
                            onClick={() => {
                              onDeleteRealisasi(item.id);
                              showToast(`Catatan ${item.lokasi} telah dihapus.`);
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="Hapus Catatan"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
