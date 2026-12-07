import React, { useState, useEffect, useRef } from 'react';
import { Unit } from '../types';
import {
  Fuel,
  Clock,
  Check,
  X,
  Pencil,
  Info,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

interface MonitoringViewProps {
  units: Unit[];
  onUpdateUnit: (unit: Unit) => void;
}

export const MonitoringView: React.FC<MonitoringViewProps> = ({ units, onUpdateUnit }) => {
  const [selectedUnitId, setSelectedUnitId] = useState<string>(units[0]?.id || '');
  const selectedUnit = units.find((u) => u.id === selectedUnitId) || units[0];

  // String states so the user can type anything (decimals, commas, any numbers) and delete '0' freely without it sticking!
  const [fuelInput, setFuelInput] = useState<string>(String(selectedUnit?.fuelLevel ?? '45'));
  const [hmInput, setHmInput] = useState<string>(String(selectedUnit?.engineHours ?? '256324'));

  const isFuelFocusedRef = useRef(false);
  const isHmFocusedRef = useRef(false);
  const fuelTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedUnitRef = useRef(selectedUnit);
  selectedUnitRef.current = selectedUnit;

  // Sync inputs when switching unit or when remote Firestore snapshot updates values while input isn't focused
  useEffect(() => {
    if (!selectedUnit) return;
    if (!isFuelFocusedRef.current) {
      setFuelInput(String(selectedUnit.fuelLevel ?? ''));
    }
    if (!isHmFocusedRef.current) {
      setHmInput(String(selectedUnit.engineHours ?? ''));
    }
  }, [selectedUnit?.id, selectedUnit?.fuelLevel, selectedUnit?.engineHours]);

  useEffect(() => {
    return () => {
      if (fuelTimerRef.current) clearTimeout(fuelTimerRef.current);
      if (hmTimerRef.current) clearTimeout(hmTimerRef.current);
    };
  }, [selectedUnit?.id]);

  const [checklist, setChecklist] = useState<Record<string, boolean>>({
    nozzle: true,
    hidrolik: true,
    engine: true,
    ban: true,
    kelistrikan: true,
    gps: true,
  });

  const toggleCheck = (key: string) => {
    const updated = { ...checklist, [key]: !checklist[key] };
    setChecklist(updated);

    const checkedCount = Object.values(updated).filter(Boolean).length;
    const progress = Math.round((checkedCount / 6) * 100);
    const newStatus: 'Siap' | 'Perlu perhatian' | 'Belum siap' =
      progress >= 85 ? 'Siap' : progress >= 50 ? 'Perlu perhatian' : 'Belum siap';

    if (selectedUnit) {
      onUpdateUnit({
        ...selectedUnit,
        progress,
        status: newStatus,
        lastCheck: 'Hari ini, baru saja diperiksa',
      });
    }
  };

  const commitFuelUpdate = (val: string) => {
    const unit = selectedUnitRef.current;
    if (!unit || String(unit.fuelLevel ?? '') === val) return;
    onUpdateUnit({
      ...unit,
      fuelLevel: val,
      lastCheck: 'Hari ini, baru saja diperbarui',
    });
  };

  const commitHmUpdate = (val: string) => {
    const unit = selectedUnitRef.current;
    if (!unit || String(unit.engineHours ?? '') === val) return;
    onUpdateUnit({
      ...unit,
      engineHours: val,
      lastCheck: 'Hari ini, baru saja diperbarui',
    });
  };

  const handleFuelChange = (val: string) => {
    setFuelInput(val);
    if (fuelTimerRef.current) clearTimeout(fuelTimerRef.current);
    fuelTimerRef.current = setTimeout(() => {
      fuelTimerRef.current = null;
      commitFuelUpdate(val);
    }, 900);
  };

  const handleHMChange = (val: string) => {
    setHmInput(val);
    if (hmTimerRef.current) clearTimeout(hmTimerRef.current);
    hmTimerRef.current = setTimeout(() => {
      hmTimerRef.current = null;
      commitHmUpdate(val);
    }, 900);
  };

  if (!selectedUnit) return null;

  return (
    <div className="space-y-5 sm:space-y-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/90 shadow-2xs">
        <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight">
          Monitoring Kesiapan Unit SF PG2
        </h1>
        <p className="text-xs sm:text-sm font-medium text-slate-600 mt-1">
          Checklist teknis harian kesiapan boom sprayer, input bahan bakar & HM (Hour Meter), dan kelayakan operasional lapangan.
        </p>
      </div>

      {/* Mobile & Tablet Compact Quick Unit Selector (<lg) */}
      <div className="lg:hidden space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-black tracking-wider text-slate-500 uppercase">
            PILIH UNIT ({units.length} UNIT)
          </span>
          <span className="text-[10px] font-black tracking-wider text-orange-600 uppercase">
            BBM &amp; HM AKTIF
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {units.map((unit) => {
            const isSelected = unit.id === selectedUnit.id;
            const displayFuel = unit.id === selectedUnit.id ? fuelInput : unit.fuelLevel;
            return (
              <button
                key={`m-sel-${unit.id}`}
                type="button"
                onClick={() => setSelectedUnitId(unit.id)}
                className={`p-2.5 rounded-xl border text-left transition-all flex items-center gap-2 cursor-pointer ${
                  isSelected
                    ? 'bg-orange-50 border-orange-400 ring-2 ring-orange-400/30 shadow-xs'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg ${unit.badgeColor} text-white font-black text-[10px] flex items-center justify-center shrink-0`}
                >
                  {unit.badge}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-black text-slate-900 text-xs leading-tight truncate">
                    {unit.code}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 truncate">
                    BBM: {displayFuel ? `${displayFuel}${String(displayFuel).includes('%') ? '' : '%'}` : '-'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Left Unit Selector (4 cols desktop) & Right Controls (8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        {/* Left Column: PILIH DARI 7 UNIT (Desktop lg+) */}
        <div className="hidden lg:block lg:col-span-4 space-y-2.5">
          <div className="flex items-center justify-between px-1 mb-1">
            <span className="text-xs font-black tracking-wider text-slate-500 uppercase">
              PILIH DARI {units.length} UNIT
            </span>
            <span className="text-[11px] font-black tracking-wider text-orange-600 uppercase">
              BBM & HM AKTIF
            </span>
          </div>

          <div className="space-y-2">
            {units.map((unit) => {
              const isSelected = unit.id === selectedUnit.id;
              const displayFuel = unit.id === selectedUnit.id ? fuelInput : unit.fuelLevel;
              const displayHM = unit.id === selectedUnit.id ? hmInput : unit.engineHours;

              return (
                <button
                  key={unit.id}
                  onClick={() => setSelectedUnitId(unit.id)}
                  type="button"
                  className={`w-full p-3 rounded-2xl border text-left transition-all flex items-center justify-between cursor-pointer ${
                    isSelected
                      ? 'bg-orange-50/70 border-orange-400 shadow-xs ring-2 ring-orange-400/30'
                      : 'bg-white border-slate-200/90 hover:bg-slate-50/80 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Unit Badge (B5, B7, B8, B10, D2, D7, D9) */}
                    <div
                      className={`w-9 h-9 rounded-xl ${unit.badgeColor} text-white font-black text-xs flex items-center justify-center shrink-0 shadow-2xs`}
                    >
                      {unit.badge}
                    </div>
                    <div className="min-w-0">
                      <div className="font-black text-slate-900 text-sm leading-tight">
                        {unit.code}
                      </div>
                      <div className="text-[11px] font-semibold text-slate-600 truncate">
                        Operator: {unit.operator || unit.operator1 || '-'}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-300 leading-none">
                          BBM: {displayFuel ? `${displayFuel}${String(displayFuel).includes('%') ? '' : '%'}` : '-'}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-extrabold bg-blue-50 text-blue-800 border border-blue-300 leading-none">
                          HM: {displayHM || '-'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <span
                    className={`text-[10px] font-black px-2.5 py-1 rounded-full shrink-0 ${
                      unit.status === 'Siap'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : unit.status === 'Perlu perhatian'
                        ? 'bg-amber-100 text-amber-800 border border-amber-200'
                        : 'bg-rose-100 text-rose-800 border border-rose-200'
                    }`}
                  >
                    {unit.status}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Detail & Controls */}
        <div className="lg:col-span-8 bg-white p-4 sm:p-7 rounded-2xl border border-slate-200/90 shadow-2xs space-y-5 sm:space-y-6">
          {/* Unit Title & Readiness Score */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-2">
                <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                  {selectedUnit.code}
                </h2>
                <span className="text-xs sm:text-sm font-bold text-slate-600">
                  ({selectedUnit.name})
                </span>
              </div>
              <div className="text-xs font-semibold text-slate-700 mt-1 leading-relaxed">
                Operator: <span className="font-black text-slate-900">{selectedUnit.operator || selectedUnit.operator1 || '-'}</span>
                <span className="text-slate-400 mx-1.5">•</span>
                Driver: <span className="font-black text-slate-900">{selectedUnit.driver || selectedUnit.operator2 || '-'}</span>
                <span className="text-slate-400 mx-1.5">•</span>
                Shift: <span className="font-black text-blue-700">{selectedUnit.shift}</span>
              </div>
            </div>

            <div className="text-left sm:text-right shrink-0 flex sm:block items-baseline gap-2">
              <div className="text-2xl sm:text-3xl font-black text-slate-900 leading-none">
                {selectedUnit.progress}%
              </div>
              <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 mt-1">
                SKOR KESIAPAN
              </div>
            </div>
          </div>

          {/* 2 Editable Parameter Cards: Bahan Bakar & HM - Bebas Ketik Angka/Desimal/Koma/Teks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* 1. Bahan Bakar Card */}
            <div className="p-4 bg-emerald-50/40 rounded-2xl border border-emerald-200 shadow-2xs space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-200">
                    <Fuel className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-black text-slate-900 leading-tight">
                      Bahan Bakar
                    </div>
                    <div className="text-[11px] font-medium text-slate-500">
                      Kapasitas tangki BBM
                    </div>
                  </div>
                </div>

                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold text-slate-600 bg-white border border-slate-200 shadow-2xs">
                  Bisa diedit / diketik
                </span>
              </div>

              {/* Editable Input Box with Pencil Icon on Right */}
              <div className="relative">
                <input
                  type="text"
                  value={fuelInput}
                  onFocus={() => {
                    isFuelFocusedRef.current = true;
                  }}
                  onBlur={() => {
                    isFuelFocusedRef.current = false;
                    if (fuelTimerRef.current) {
                      clearTimeout(fuelTimerRef.current);
                      fuelTimerRef.current = null;
                    }
                    commitFuelUpdate(fuelInput);
                  }}
                  onChange={(e) => handleFuelChange(e.target.value)}
                  placeholder="Ketik persentase / liter BBM..."
                  className="w-full pl-3.5 pr-10 py-2 text-lg font-black font-mono text-slate-900 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 focus:outline-none transition shadow-inner"
                />
                <Pencil className="w-4 h-4 text-emerald-600 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {/* Sub-label text & Saved Indicator */}
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] pt-0.5">
                <span className="text-slate-500 font-medium">
                  Input bebas: persentase, liter, atau angka
                </span>
                <span className="font-extrabold font-mono text-emerald-700">
                  Tersimpan: {fuelInput || '-'}
                </span>
              </div>
            </div>

            {/* 2. HM (Hour Meter) Card */}
            <div className="p-4 bg-blue-50/40 rounded-2xl border border-blue-200 shadow-2xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 border border-blue-200">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-black text-slate-900 leading-tight">
                      HM
                    </div>
                    <div className="text-[11px] font-medium text-slate-500">
                      Hour Meter operasional unit
                    </div>
                  </div>
                </div>

                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold text-slate-600 bg-white border border-slate-200 shadow-2xs shrink-0">
                  Bisa diedit / diketik
                </span>
              </div>

              {/* Editable Input Box with Pencil Icon on Right */}
              <div className="relative">
                <input
                  type="text"
                  value={hmInput}
                  onFocus={() => {
                    isHmFocusedRef.current = true;
                  }}
                  onBlur={() => {
                    isHmFocusedRef.current = false;
                    if (hmTimerRef.current) {
                      clearTimeout(hmTimerRef.current);
                      hmTimerRef.current = null;
                    }
                    commitHmUpdate(hmInput);
                  }}
                  onChange={(e) => handleHMChange(e.target.value)}
                  placeholder="Ketik nilai HM operasional..."
                  className="w-full pl-3.5 pr-10 py-2 text-lg font-black font-mono text-slate-900 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition shadow-inner"
                />
                <Pencil className="w-4 h-4 text-blue-600 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {/* Sub-label text & Saved Indicator */}
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] pt-0.5">
                <span className="text-slate-500 font-medium">
                  Input bebas: angka desimal/koma atau teks
                </span>
                <span className="font-extrabold font-mono text-blue-700">
                  Tersimpan: {hmInput || '-'}
                </span>
              </div>
            </div>
          </div>

          {/* DAFTAR PARAMETER UJI KESIAPAN */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-1">
              <h3 className="text-xs font-black tracking-wider text-slate-800 uppercase">
                DAFTAR PARAMETER UJI KESIAPAN
              </h3>
              <span className="text-[11px] font-medium text-slate-500">
                Klik untuk menandai Siap (✓) / Perlu Perbaikan (X)
              </span>
            </div>

            <div className="space-y-2">
              {[
                {
                  key: 'nozzle',
                  label: 'Kebersihan & Pola Sebaran Nozzle Spray Bar',
                  desc: 'Tidak ada nozzle tersumbat atau bocor',
                },
                {
                  key: 'hidrolik',
                  label: 'Sistem Pompa & Selang Hidrolik Boom',
                  desc: 'Tekanan hidrolik stabil, level oli hidrolik mencukupi',
                },
                {
                  key: 'engine',
                  label: 'Kondisi Mesin Utama & Pendingin Radiator',
                  desc: 'Suhu stabil, tidak ada tetesan pelumas',
                },
                {
                  key: 'ban',
                  label: 'Tekanan Ban & Baut Roda Traktor',
                  desc: 'Tekanan angin sesuai standar medan tanam',
                },
                {
                  key: 'kelistrikan',
                  label: 'Lampu Penerangan Lapangan & Indikator Kabin',
                  desc: 'Semua lampu kerja malam berfungsi',
                },
                {
                  key: 'gps',
                  label: 'Kalibrasi Unit Navigasi & Flow Meter',
                  desc: 'Akurasi dosis penyemprotan bahan cair terverifikasi',
                },
              ].map((item) => {
                const checked = checklist[item.key] ?? true;
                return (
                  <div
                    key={item.key}
                    onClick={() => toggleCheck(item.key)}
                    className={`p-3.5 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                      checked
                        ? 'bg-white border-slate-200 hover:border-slate-300'
                        : 'bg-rose-50/50 border-rose-300 hover:bg-rose-50'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-black text-slate-900 leading-snug">
                        {item.label}
                      </div>
                      <div className="text-[11px] font-medium text-slate-500 mt-0.5">
                        {item.desc}
                      </div>
                    </div>

                    <button
                      type="button"
                      tabIndex={-1}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs transition-colors shrink-0 shadow-2xs ${
                        checked ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                      }`}
                    >
                      {checked ? <Check className="w-4 h-4 stroke-[3]" /> : <X className="w-4 h-4 stroke-[3]" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Catatan Lapangan - Yellow Box persis Gambar 1 */}
          <div className="p-3.5 bg-amber-50/80 border border-amber-300 rounded-xl text-xs text-amber-950 flex items-start gap-2 shadow-2xs">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-black text-amber-900">Catatan Lapangan:</span>{' '}
              <span className="font-semibold text-slate-800">
                {selectedUnit.notes || 'Unit OFF / Standby. Menunggu jadwal kalibrasi nozzle dan pengecekan oli hidrolik.'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
