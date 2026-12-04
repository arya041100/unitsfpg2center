import React, { useState, useMemo } from 'react';
import {
  Layers,
  CheckCircle2,
  CalendarRange,
  Wrench,
  AlertTriangle,
  MoreHorizontal,
  Search,
  Check,
  RotateCw,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  RotateCcw,
} from 'lucide-react';
import {
  Unit,
  InspectionActivity,
  Operator,
  RencanaKerja,
  RealisasiRecord,
  MonthlySummary,
  DamageReport,
} from '../types';
import { PersonelDropdown } from './PersonelDropdown';
import { ShiftDropdown } from './ShiftDropdown';
import { RencanaRealisasiSection } from './RencanaRealisasiSection';
import {
  parseDateToInfo,
  parseMonthKey,
  shiftMonthKey,
  getTodayDateInfo,
  isForcingActivity,
  parseLuasNum,
  formatIndonesianDateFromDDMMYYYY,
} from '../utils/dateUtils';

interface OverviewViewProps {
  units: Unit[];
  activities: InspectionActivity[];
  operators: Operator[];
  rencanaList?: RencanaKerja[];
  realisasiList?: RealisasiRecord[];
  damageReports?: DamageReport[];
  selectedDate?: string;
  onDateChange?: (d: string) => void;
  selectedMonthKey?: string;
  onMonthChange?: (monthKey: string) => void;
  selectedDayFilter?: string;
  onDayFilterChange?: (dayFilter: string) => void;
  monthlySummaries?: MonthlySummary[];
  onSaveMonthlySummary?: (summary: MonthlySummary) => void;
  isCloudSynced?: boolean;
  onNavigateToDataUnit: () => void;
  onNavigateToRencanaKerja?: () => void;
  onNavigateToRealisasi?: () => void;
  onUpdateUnitOperator: (unitId: string, operatorIndex: 1 | 2, newOperatorName: string) => void;
  onUpdateUnitPersonel: (unitId: string, newPersonel: string) => void;
  onUpdateUnitShift: (unitId: string, newShift: string) => void;
  onUpdateUnit: (unit: Unit) => void;
  onUpdateRencana?: (item: RencanaKerja) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  units,
  activities,
  rencanaList = [],
  realisasiList = [],
  damageReports = [],
  selectedMonthKey: controlledMonthKey,
  onMonthChange,
  selectedDayFilter: controlledDayFilter,
  onDayFilterChange,
  monthlySummaries = [],
  onSaveMonthlySummary,
  onNavigateToDataUnit,
  onNavigateToRencanaKerja,
  onNavigateToRealisasi,
  onUpdateUnitPersonel,
  onUpdateUnitShift,
}) => {
  const [tableSearch, setTableSearch] = useState('');
  const [showMobileKesiapan, setShowMobileKesiapan] = useState(false);
  const [showMobileUnits, setShowMobileUnits] = useState(false);
  const todayInfo = useMemo(() => getTodayDateInfo(), []);
  const [localMonthKey, setLocalMonthKey] = useState(todayInfo.monthKey);
  const [localDayFilter, setLocalDayFilter] = useState('all');

  const activeMonthKey = controlledMonthKey || localMonthKey;
  const activeDayFilter = controlledDayFilter !== undefined ? controlledDayFilter : localDayFilter;

  const handleMonthSwitch = (mKey: string) => {
    if (onMonthChange) onMonthChange(mKey);
    else {
      setLocalMonthKey(mKey);
      setLocalDayFilter('all');
    }
  };

  const handleDaySwitch = (dayFilter: string) => {
    if (onDayFilterChange) onDayFilterChange(dayFilter);
    else setLocalDayFilter(dayFilter);
  };

  const activeMonthMeta = useMemo(() => parseMonthKey(activeMonthKey), [activeMonthKey]);

  const recordedDaysInMonth = useMemo(() => {
    const map = new Map<string, { ddmmyyyy: string; day: number; timestamp: number; count: number }>();
    const touch = (rawDate?: string) => {
      if (!rawDate) return;
      const info = parseDateToInfo(rawDate);
      if (info.monthKey !== activeMonthKey) return;
      const existing = map.get(info.ddmmyyyy);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(info.ddmmyyyy, {
          ddmmyyyy: info.ddmmyyyy,
          day: info.day,
          timestamp: info.timestamp,
          count: 1,
        });
      }
    };
    rencanaList.forEach((r) => touch(r.tanggal));
    realisasiList.forEach((r) => touch(r.tanggalRealisasi || r.tanggalRencana));
    damageReports.forEach((d) => touch(d.dateReported));
    return Array.from(map.values()).sort((a, b) => a.timestamp - b.timestamp);
  }, [rencanaList, realisasiList, damageReports, activeMonthKey]);

  const daySnapshot = useMemo(() => {
    if (activeDayFilter === 'all') return null;
    let rencHa = 0;
    let realHa = 0;
    let forcRencHa = 0;
    let forcRealHa = 0;
    const activeUnitsSet = new Set<string>();

    rencanaList.forEach((rk) => {
      const info = parseDateToInfo(rk.tanggal);
      if (info.ddmmyyyy !== activeDayFilter) return;
      if (rk.unitCode) activeUnitsSet.add(rk.unitCode);
      const items = rk.items || [];
      if (items.length > 0) {
        items.forEach((it) => {
          const val = parseLuasNum(it.luas ?? (it.keteranganLuas === 'Bruto' ? it.luasBruto : it.luasNetto));
          rencHa += val;
          if (isForcingActivity(it.aktivitas, it.aktivitasCode)) forcRencHa += val;
        });
      } else {
        const val = parseLuasNum(rk.targetHaNetto ?? rk.targetHa ?? 0);
        rencHa += val;
        if (isForcingActivity(rk.aktivitas, rk.aktivitasCode)) forcRencHa += val;
      }
    });

    realisasiList.forEach((rec) => {
      const info = parseDateToInfo(rec.tanggalRealisasi || rec.tanggalRencana);
      if (info.ddmmyyyy !== activeDayFilter) return;
      if (rec.unitCode) activeUnitsSet.add(rec.unitCode);
      const val = parseLuasNum(rec.luasHasil);
      realHa += val;
      if (isForcingActivity(rec.aktivitas, rec.aktivitasCode)) forcRealHa += val;
    });

    const dayDamages = damageReports.filter(
      (d) => parseDateToInfo(d.dateReported).ddmmyyyy === activeDayFilter
    ).length;

    const pct = rencHa > 0 ? Math.min(100, Math.round((realHa / rencHa) * 100)) : realHa > 0 ? 100 : 0;
    const pctForc =
      forcRencHa > 0 ? Math.min(100, Math.round((forcRealHa / forcRencHa) * 100)) : forcRealHa > 0 ? 100 : 0;

    return {
      dateStr: activeDayFilter,
      labelId: formatIndonesianDateFromDDMMYYYY(activeDayFilter),
      rencHa,
      realHa,
      pct,
      forcRencHa,
      forcRealHa,
      pctForc,
      units: Array.from(activeUnitsSet),
      dayDamages,
    };
  }, [activeDayFilter, rencanaList, realisasiList, damageReports]);

  const totalUnits = units.length;
  const readyUnits = units.filter((u) => u.status === 'Siap').length;
  const activeRencanaList = rencanaList;

  const unitAplikasiList = activeRencanaList.filter((rk) => {
    if (rk.shift === 'OFF') return false;
    const targetNetto = Number(rk.targetHaNetto ?? rk.targetHa ?? 0);
    return targetNetto > 0;
  });

  const unitOtPmList = units.filter((u) => {
    const rk = activeRencanaList.find((r) => r.unitCode === u.code);
    if (!rk) return true;
    return (
      rk.shift === 'OFF' ||
      Number(rk.targetHaNetto ?? rk.targetHa ?? 0) === 0 ||
      rk.catatan?.toLowerCase().includes('standby') ||
      rk.catatan?.toLowerCase().includes('pemeliharaan') ||
      rk.catatan?.toLowerCase().includes('ot') ||
      rk.catatan?.toLowerCase().includes('pm')
    );
  });

  const unitAplikasiCount = unitAplikasiList.length;
  const unitOtPmCount = unitOtPmList.length;
  const readinessPercent = totalUnits > 0 ? Math.round((readyUnits / totalUnits) * 100) : 0;

  const displayUnits = units.filter(
    (u) =>
      u.code.toLowerCase().includes(tableSearch.toLowerCase()) ||
      u.name.toLowerCase().includes(tableSearch.toLowerCase()) ||
      (u.operator || u.operator1 || '').toLowerCase().includes(tableSearch.toLowerCase())
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 4 KPI Summary Cards (2x2 compact grid on Mobile) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs flex items-start justify-between gap-2 sm:gap-3">
          <div>
            <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Unit
            </div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1 sm:mt-1.5 font-aptos-narrow">{totalUnits}</div>
            <div className="hidden sm:block text-[11px] font-semibold text-slate-500 mt-1.5">Armada terdaftar</div>
          </div>
          <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-orange-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Layers className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs flex items-start justify-between gap-2 sm:gap-3">
          <div>
            <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Unit Siap
            </div>
            <div className="text-2xl sm:text-3xl font-black text-emerald-600 mt-1 sm:mt-1.5 font-aptos-narrow">{readyUnits}</div>
            <div className="text-[10px] sm:text-[11px] font-bold text-emerald-600 mt-1 sm:mt-1.5 font-aptos-narrow">
              {readinessPercent}% <span className="hidden sm:inline">Kesiapan armada</span>
            </div>
          </div>
          <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs flex items-start justify-between gap-2 sm:gap-3">
          <div>
            <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Unit Aplikasi
            </div>
            <div className="text-2xl sm:text-3xl font-black text-sky-600 mt-1 sm:mt-1.5 font-aptos-narrow">
              {unitAplikasiCount}
            </div>
            <div className="hidden sm:block text-[11px] font-semibold text-slate-500 mt-1.5">
              Berdasarkan SPK rencana
            </div>
          </div>
          <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-sky-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            <CalendarRange className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs flex items-start justify-between gap-2 sm:gap-3">
          <div>
            <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400">
              OT / PM / OFF
            </div>
            <div className="text-2xl sm:text-3xl font-black text-rose-600 mt-1 sm:mt-1.5 font-aptos-narrow">{unitOtPmCount}</div>
            <div className="hidden sm:block text-[11px] font-semibold text-slate-500 mt-1.5">
              Dalam perawatan / OFF
            </div>
          </div>
          <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Wrench className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
      </div>

      {/* Filter Hari & Periode Bulanan (Compact on Mobile) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 sm:p-5 space-y-3 sm:space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0 border border-orange-200">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900">
                Pilih Hari &amp; Periode Bulanan
              </h3>
              <p className="hidden sm:block text-xs text-slate-500">
                Pilih bulan atau tanggal spesifik untuk meninjau riwayat kesiapan &amp; hasil kerja hari yang lalu.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Month Switcher */}
            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl p-1 text-xs font-bold gap-1">
              <button
                type="button"
                onClick={() => handleMonthSwitch(shiftMonthKey(activeMonthKey, -1))}
                className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 transition cursor-pointer"
                title="Bulan Sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 sm:px-3 text-slate-800 font-extrabold min-w-[100px] sm:min-w-[120px] text-center">
                {activeMonthMeta.label}
              </span>
              <button
                type="button"
                onClick={() => handleMonthSwitch(shiftMonthKey(activeMonthKey, 1))}
                className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 transition cursor-pointer"
                title="Bulan Berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Direct Date Input */}
            <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-50 border border-slate-200 rounded-xl px-2.5 sm:px-3 py-1.5">
              <Calendar className="w-3.5 h-3.5 text-orange-500 shrink-0" />
              <input
                type="date"
                value={
                  activeDayFilter !== 'all'
                    ? (() => {
                        const info = parseDateToInfo(activeDayFilter);
                        return `${info.year}-${String(info.monthIndex + 1).padStart(2, '0')}-${String(info.day).padStart(2, '0')}`;
                      })()
                    : ''
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) {
                    handleDaySwitch('all');
                    return;
                  }
                  const info = parseDateToInfo(val);
                  if (info.monthKey !== activeMonthKey) {
                    handleMonthSwitch(info.monthKey);
                  }
                  handleDaySwitch(info.ddmmyyyy);
                }}
                title="Pilih tanggal spesifik"
                className="bg-transparent text-xs font-bold text-slate-700 cursor-pointer focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => handleDaySwitch('all')}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                activeDayFilter === 'all'
                  ? 'bg-orange-500 text-white border-orange-500 shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Semua Hari</span>
            </button>
          </div>
        </div>

        {/* Recorded date chips (single-row scrollable on mobile) */}
        {recordedDaysInMonth.length > 0 && (
          <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            <span className="hidden sm:inline text-[11px] font-bold text-slate-400 mr-1 uppercase tracking-wide shrink-0">
              Tanggal tercatat:
            </span>
            {recordedDaysInMonth.map((d) => {
              const isSelected = activeDayFilter === d.ddmmyyyy;
              return (
                <button
                  key={d.ddmmyyyy}
                  type="button"
                  onClick={() => handleDaySwitch(isSelected ? 'all' : d.ddmmyyyy)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold font-aptos-narrow border transition cursor-pointer shrink-0 ${
                    isSelected
                      ? 'bg-orange-500 text-white border-orange-500 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-orange-300 hover:bg-orange-50'
                  }`}
                >
                  {d.ddmmyyyy.slice(0, 5)}
                </button>
              );
            })}
          </div>
        )}

        {/* Orange-tinted Snapshot when a day is selected */}
        {daySnapshot && (
          <div className="p-3 sm:p-4 rounded-xl bg-gradient-to-r from-orange-50 via-amber-50/60 to-white border border-orange-200 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 items-center">
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-orange-600">
                DATA HARI TERPILIH
              </div>
              <div className="text-xs sm:text-sm font-black text-slate-900 mt-0.5">{daySnapshot.labelId}</div>
              <div className="hidden sm:block text-[11px] text-slate-500 mt-0.5">
                {daySnapshot.dayDamages > 0
                  ? `${daySnapshot.dayDamages} laporan kerusakan tercatat`
                  : 'Tidak ada laporan kerusakan'}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Rencana vs Realisasi
              </div>
              <div className="text-xs sm:text-sm font-black text-emerald-700 font-aptos-narrow mt-0.5">
                {daySnapshot.realHa.toFixed(2)} / {daySnapshot.rencHa.toFixed(2)} Ha ({daySnapshot.pct}%)
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Rencana vs Forcing
              </div>
              <div className="text-xs sm:text-sm font-black text-amber-700 font-aptos-narrow mt-0.5">
                {daySnapshot.forcRealHa.toFixed(2)} / {daySnapshot.forcRencHa.toFixed(2)} Ha ({daySnapshot.pctForc}%)
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Unit Beroperasi
              </div>
              <div className="flex flex-wrap gap-1 mt-1">
                {daySnapshot.units.length > 0 ? (
                  daySnapshot.units.map((uCode) => (
                    <span
                      key={uCode}
                      className="px-2 py-0.5 rounded-md bg-white border border-orange-200 text-[10px] sm:text-[11px] font-bold text-slate-800"
                    >
                      {uCode}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">Belum ada unit</span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Rencana vs Realisasi Kerja */}
      <RencanaRealisasiSection
        rencanaList={activeRencanaList}
        realisasiList={realisasiList}
        units={units}
        selectedMonthKey={activeMonthKey}
        onMonthChange={handleMonthSwitch}
        selectedDayFilter={activeDayFilter}
        onDayFilterChange={handleDaySwitch}
        monthlySummaries={monthlySummaries}
        onSaveMonthlySummary={onSaveMonthlySummary}
        onNavigateToRencanaKerja={onNavigateToRencanaKerja}
        onNavigateToRealisasi={onNavigateToRealisasi}
      />

      {/* Mobile Accordion Toggle for Kesiapan & Aktivitas */}
      <button
        type="button"
        onClick={() => setShowMobileKesiapan((prev) => !prev)}
        className="md:hidden w-full bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between text-left cursor-pointer"
      >
        <div>
          <div className="text-xs font-black text-slate-900">
            Ringkasan Kesiapan &amp; Aktivitas Terbaru
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-aptos-narrow">
            {readinessPercent}% Siap ({readyUnits}/{totalUnits} Unit) · {activities.length} pembaruan
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 transition-transform ${showMobileKesiapan ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Middle Row: Donut Summary (7 col) + Recent Activity Timeline (5 col) */}
      <div className={`${showMobileKesiapan ? 'grid' : 'hidden md:grid'} grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5`}>
        <div className="lg:col-span-7 bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm sm:text-base font-black text-slate-900">
                  Ringkasan Kesiapan &amp; Rencana Kerja
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Distribusi kesiapan armada SF PG2</p>
              </div>
              <button
                type="button"
                onClick={onNavigateToDataUnit}
                className="text-xs font-bold text-orange-600 hover:text-orange-700 cursor-pointer"
              >
                Kelola Unit →
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-8 py-3">
              <div className="relative w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center shrink-0">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" stroke="#f1f5f9" strokeWidth="12" fill="transparent" />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="#10b981"
                    strokeWidth="12"
                    fill="transparent"
                    strokeDasharray={`${(readyUnits / Math.max(1, totalUnits)) * 251.2} 251.2`}
                    strokeLinecap="round"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="#0284c7"
                    strokeWidth="12"
                    fill="transparent"
                    strokeDasharray={`${(unitAplikasiCount / Math.max(1, totalUnits)) * 251.2} 251.2`}
                    strokeDashoffset={`-${(readyUnits / Math.max(1, totalUnits)) * 251.2}`}
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="#e11d48"
                    strokeWidth="12"
                    fill="transparent"
                    strokeDasharray={`${(unitOtPmCount / Math.max(1, totalUnits)) * 251.2} 251.2`}
                    strokeDashoffset={`-${((readyUnits + unitAplikasiCount) / Math.max(1, totalUnits)) * 251.2}`}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-black text-slate-900 font-aptos-narrow">{readinessPercent}%</span>
                  <span className="text-[11px] font-bold text-slate-500">Siap</span>
                </div>
              </div>

              <div className="space-y-2.5 sm:space-y-3 w-full max-w-xs text-sm">
                <div className="flex items-center justify-between p-2 rounded-xl bg-emerald-50/70 border border-emerald-100">
                  <div className="flex items-center gap-2.5 text-slate-700 font-semibold text-xs">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span>Unit Siap Operasi</span>
                  </div>
                  <span className="font-black text-emerald-700 font-aptos-narrow text-xs">{readyUnits} unit</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-xl bg-sky-50/70 border border-sky-100">
                  <div className="flex items-center gap-2.5 text-slate-700 font-semibold text-xs">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-600" />
                    <span>Unit Aplikasi (SPK)</span>
                  </div>
                  <span className="font-black text-sky-700 font-aptos-narrow text-xs">{unitAplikasiCount} unit</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-xl bg-rose-50/70 border border-rose-100">
                  <div className="flex items-center gap-2.5 text-slate-700 font-semibold text-xs">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
                    <span>Unit OT / PM / Standby</span>
                  </div>
                  <span className="font-black text-rose-700 font-aptos-narrow text-xs">{unitOtPmCount} unit</span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-slate-500">Target Kesiapan Minimal 80%</span>
              <span className={readinessPercent >= 80 ? 'text-emerald-700 font-black font-aptos-narrow' : 'text-orange-600 font-black font-aptos-narrow'}>
                {readinessPercent >= 80 ? 'Target Tercapai' : `Kurang ${80 - readinessPercent}%`}
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all"
                style={{ width: `${Math.min(readinessPercent, 100)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm sm:text-base font-black text-slate-900">Pembaruan Terakhir</h3>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600">
                Real-time
              </span>
            </div>

            {activities.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">
                Belum ada aktivitas terbaru.
              </div>
            ) : (
              <div className="space-y-3.5">
                {activities.slice(0, 5).map((act) => (
                  <div key={act.id} className="flex items-start gap-3">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-white shadow-xs ${
                        act.type === 'ready'
                          ? 'bg-emerald-500'
                          : act.type === 'warning'
                          ? 'bg-amber-500'
                          : 'bg-sky-500'
                      }`}
                    >
                      {act.type === 'ready' ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : act.type === 'warning' ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : (
                        <RotateCw className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-slate-800 leading-snug">{act.title}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{act.timeAgo}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>{activities.length} pembaruan tercatat</span>
            <button
              type="button"
              onClick={onNavigateToDataUnit}
              className="text-orange-600 font-bold hover:underline cursor-pointer"
            >
              Semua unit →
            </button>
          </div>
        </div>
      </div>

      {/* DATA UNIT TERKINI / Status Unit SF PG2 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 sm:p-6 space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="hidden sm:inline text-[10px] font-black uppercase tracking-widest text-orange-600">
                DATA UNIT TERKINI
              </span>
              <h3 className="text-xs sm:text-base font-black text-slate-900">
                Status Unit SF PG2 <span className="md:hidden text-slate-500 font-bold font-aptos-narrow">({readyUnits}/{totalUnits} Siap)</span>
              </h3>
            </div>
            <div className="flex items-center gap-2 md:hidden">
              <button
                type="button"
                onClick={onNavigateToDataUnit}
                className="px-2.5 py-1.5 text-[11px] font-bold text-orange-600 bg-orange-50 border border-orange-200 rounded-lg cursor-pointer"
              >
                Kelola
              </button>
              <button
                type="button"
                onClick={() => setShowMobileUnits((prev) => !prev)}
                className="p-1.5 rounded-lg bg-slate-100 text-slate-600 cursor-pointer"
                aria-label="Tampilkan daftar unit"
              >
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${showMobileUnits ? 'rotate-180' : ''}`}
                />
              </button>
            </div>
          </div>

          <div className={`${showMobileUnits ? 'flex' : 'hidden md:flex'} flex-wrap items-center gap-2.5`}>
            <div className="relative flex-1 sm:flex-none">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari unit..."
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                className="pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-orange-500 text-slate-700 w-full sm:w-52 font-medium"
              />
            </div>
            <button
              type="button"
              onClick={onNavigateToDataUnit}
              className="hidden md:inline-flex px-3.5 py-2 text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 rounded-xl shrink-0 cursor-pointer transition"
            >
              Buka Seluruh {units.length} Unit di Menu Data Unit
            </button>
          </div>
        </div>

        {/* Mobile Unit Cards (collapsible on mobile so Overview remains simple & concise) */}
        <div className={`${showMobileUnits ? 'block' : 'hidden'} md:hidden space-y-2.5`}>
          {displayUnits.slice(0, 5).map((unit) => (
            <div key={`m-ov-${unit.id}`} className="p-4 rounded-xl border border-slate-200 space-y-3 bg-slate-50/40">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-black text-slate-900 text-sm">{unit.code}</div>
                  <div className="text-xs text-slate-500">{unit.name}</div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-bold border ${
                    unit.status === 'Siap'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : unit.status === 'Perlu perhatian'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}
                >
                  {unit.status}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <PersonelDropdown
                  currentValue={unit.personel || 'PG2'}
                  onSelect={(val) => onUpdateUnitPersonel(unit.id, val)}
                />
                <ShiftDropdown
                  currentValue={unit.shift || 'Pagi (06.00 - 15.00)'}
                  onSelect={(newShift) => onUpdateUnitShift(unit.id, newShift)}
                />
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                <span className="truncate">
                  Mandor: {unit.mandor || unit.operator || unit.operator1}
                  {unit.driver ? ` · Driver: ${unit.driver}` : ''}
                </span>
                <span className="font-black text-slate-800 font-aptos-narrow">{unit.progress}%</span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-3">Unit</th>
                <th className="py-3 px-3">Personel &amp; Crew</th>
                <th className="py-3 px-3">Shift Kerja</th>
                <th className="py-3 px-3">Pemeriksaan Terakhir</th>
                <th className="py-3 px-3">Kesiapan</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-center">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayUnits.slice(0, 5).map((unit) => (
                <tr key={unit.id} className="hover:bg-slate-50/70 transition">
                  <td className="py-3.5 px-3">
                    <div className="font-black text-slate-900">{unit.code}</div>
                    <div className="text-[11px] text-slate-500">{unit.name}</div>
                  </td>

                  <td className="py-3.5 px-3">
                    <div className="flex flex-col gap-1">
                      <PersonelDropdown
                        currentValue={unit.personel || 'PG2'}
                        onSelect={(val) => onUpdateUnitPersonel(unit.id, val)}
                      />
                      <span className="text-[11px] text-slate-500 truncate max-w-[180px]">
                        {unit.mandor || unit.operator || unit.operator1}
                        {unit.driver ? ` · ${unit.driver}` : ''}
                      </span>
                    </div>
                  </td>

                  <td className="py-3.5 px-3">
                    <ShiftDropdown
                      currentValue={unit.shift || 'Pagi (06.00 - 15.00)'}
                      onSelect={(newShift) => onUpdateUnitShift(unit.id, newShift)}
                    />
                  </td>

                  <td className="py-3.5 px-3 text-slate-600 font-medium">{unit.lastCheck}</td>

                  <td className="py-3.5 px-3 min-w-[130px]">
                    <div className="flex items-center gap-2.5">
                      <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            unit.progress === 100
                              ? 'bg-emerald-500'
                              : unit.progress > 50
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                          }`}
                          style={{ width: `${unit.progress}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-slate-700 font-aptos-narrow">{unit.progress}%</span>
                    </div>
                  </td>

                  <td className="py-3.5 px-3">
                    <span
                      className={`inline-flex px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                        unit.status === 'Siap'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : unit.status === 'Perlu perhatian'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {unit.status}
                    </span>
                  </td>

                  <td className="py-3.5 px-3 text-center">
                    <button
                      type="button"
                      onClick={onNavigateToDataUnit}
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                      aria-label="Detail Unit"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
