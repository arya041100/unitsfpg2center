import React, { useState, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { RencanaKerja, RealisasiRecord, Unit, MonthlySummary } from '../types';
import {
  parseDateToInfo,
  computeMonthWeeks,
  getWeekIndexForDay,
  isForcingActivity,
  parseLuasNum,
  getTodayDateInfo,
  parseMonthKey,
  shiftMonthKey,
  formatIndonesianDateFromDDMMYYYY,
} from '../utils/dateUtils';
import {
  sortUnitsForHmSheet,
  CANONICAL_UNIT_ORDER,
  normalizeUnitCodeKey,
} from '../utils/hmUtils';
import { RencanaRealisasiComboChart, UnitRencanaRealisasiPoint } from './RencanaRealisasiComboChart';

interface WeeklyRowData {
  weekIndex: number;
  minggu: string;
  periode: string;
  rencana: number;
  realisasi: number;
}

interface DailyUnitRow {
  dateStr: string;
  timestamp: number;
  weekLabel: string;
  unitCode: string;
  rencanaHa: number;
  realisasiHa: number;
}

interface RencanaRealisasiSectionProps {
  rencanaList: RencanaKerja[];
  realisasiList?: RealisasiRecord[];
  units?: Unit[];
  selectedMonthKey?: string;
  onMonthChange?: (monthKey: string) => void;
  selectedDayFilter?: string;
  onDayFilterChange?: (dayFilter: string) => void;
  monthlySummaries?: MonthlySummary[];
  onSaveMonthlySummary?: (summary: MonthlySummary) => void;
  onNavigateToRencanaKerja?: () => void;
  onNavigateToRealisasi?: () => void;
}

const formatNumId = (num: number): string =>
  num.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatSelisih = (diff: number): string => {
  if (Math.abs(diff) < 0.005) return '0,00';
  const sign = diff > 0 ? '+' : '';
  return `${sign}${diff.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const RencanaRealisasiSection: React.FC<RencanaRealisasiSectionProps> = ({
  rencanaList,
  realisasiList = [],
  units = [],
  selectedMonthKey: controlledMonthKey,
  onMonthChange,
  selectedDayFilter: controlledDayFilter,
  onDayFilterChange,
  monthlySummaries = [],
}) => {
  const todayInfo = useMemo(() => getTodayDateInfo(), []);
  const [internalMonthKey, setInternalMonthKey] = useState<string>(todayInfo.monthKey);
  const effectiveMonthKey = controlledMonthKey || internalMonthKey;

  const handleMonthSwitch = (mKey: string) => {
    if (onMonthChange) onMonthChange(mKey);
    else setInternalMonthKey(mKey);
  };

  const activeMonth = useMemo(() => {
    const parsed = parseMonthKey(effectiveMonthKey);
    return {
      year: parsed.year,
      monthIndex: parsed.monthIndex,
      monthKey: effectiveMonthKey,
      label: parsed.label,
      shortLabel: parsed.shortLabel,
    };
  }, [effectiveMonthKey]);

  const [internalDayFilter, setInternalDayFilter] = useState<string>('all');
  const selectedDayFilter = controlledDayFilter !== undefined ? controlledDayFilter : internalDayFilter;
  const setSelectedDayFilter = (val: string) => {
    if (onDayFilterChange) onDayFilterChange(val);
    else setInternalDayFilter(val);
  };
  const [selectedUnitFilter, setSelectedUnitFilter] = useState<string>('all');
  const [mobileSectionTab, setMobileSectionTab] = useState<'grafik' | 'mingguan' | 'harian'>('grafik');

  const currentMonthSummary = useMemo(
    () => monthlySummaries.find((ms) => ms.monthKey === activeMonth.monthKey),
    [monthlySummaries, activeMonth.monthKey]
  );

  const monthsWithHistory = useMemo(() => {
    const map = new Map<string, { monthKey: string; label: string }>();
    const addKey = (k: string) => {
      if (!k || map.has(k)) return;
      map.set(k, { monthKey: k, label: parseMonthKey(k).label });
    };
    addKey(todayInfo.monthKey);
    addKey(activeMonth.monthKey);
    rencanaList.forEach((r) => addKey(parseDateToInfo(r.tanggal).monthKey));
    realisasiList.forEach((r) => addKey(parseDateToInfo(r.tanggalRealisasi || r.tanggalRencana).monthKey));
    monthlySummaries.forEach((m) => addKey(m.monthKey));
    return Array.from(map.values()).sort((a, b) => b.monthKey.localeCompare(a.monthKey));
  }, [rencanaList, realisasiList, monthlySummaries, todayInfo.monthKey, activeMonth.monthKey]);

  const monthWeeks = useMemo(
    () => computeMonthWeeks(activeMonth.year, activeMonth.monthIndex),
    [activeMonth.year, activeMonth.monthIndex]
  );

  const {
    weeklyAll,
    weeklyForcing,
    dailyAllRows,
    dailyForcingRows,
    monthTotalRencana,
    monthTotalRealisasi,
  } = useMemo(() => {
    const wAll: WeeklyRowData[] = monthWeeks.map((w) => ({
      weekIndex: w.weekIndex,
      minggu: w.minggu,
      periode: w.periode,
      rencana: 0,
      realisasi: 0,
    }));

    const wForcing: WeeklyRowData[] = monthWeeks.map((w) => ({
      weekIndex: w.weekIndex,
      minggu: w.minggu,
      periode: w.periode,
      rencana: 0,
      realisasi: 0,
    }));

    const dayUnitAllMap = new Map<string, DailyUnitRow>();
    const dayUnitForcingMap = new Map<string, DailyUnitRow>();

    const ensureEntry = (
      targetMap: Map<string, DailyUnitRow>,
      dateStr: string,
      timestamp: number,
      weekIdx: number,
      unitCode: string
    ) => {
      const key = `${dateStr}__${unitCode}`;
      let entry = targetMap.get(key);
      if (!entry) {
        entry = {
          dateStr,
          timestamp,
          weekLabel: `M${weekIdx + 1}`,
          unitCode,
          rencanaHa: 0,
          realisasiHa: 0,
        };
        targetMap.set(key, entry);
      }
      return entry;
    };

    rencanaList.forEach((rk) => {
      const dInfo = parseDateToInfo(rk.tanggal);
      if (dInfo.monthKey !== activeMonth.monthKey) return;

      const wIdx = getWeekIndexForDay(dInfo.day, monthWeeks);
      const unitCode = rk.unitCode || 'Umum';

      const items = rk.items || [];
      if (items.length > 0) {
        items.forEach((it) => {
          const itemLuas = parseLuasNum(
            it.luas ?? (it.keteranganLuas === 'Bruto' ? it.luasBruto : it.luasNetto)
          );
          const forcing = isForcingActivity(it.aktivitas, it.aktivitasCode);
          wAll[wIdx].rencana += itemLuas;
          ensureEntry(dayUnitAllMap, dInfo.ddmmyyyy, dInfo.timestamp, wIdx, unitCode).rencanaHa += itemLuas;

          if (forcing) {
            wForcing[wIdx].rencana += itemLuas;
            ensureEntry(dayUnitForcingMap, dInfo.ddmmyyyy, dInfo.timestamp, wIdx, unitCode).rencanaHa += itemLuas;
          }
        });
      } else {
        const planLuas = parseLuasNum(rk.targetHaNetto ?? rk.targetHa ?? 0);
        const forcing = isForcingActivity(rk.aktivitas || '', rk.aktivitasCode);
        wAll[wIdx].rencana += planLuas;
        ensureEntry(dayUnitAllMap, dInfo.ddmmyyyy, dInfo.timestamp, wIdx, unitCode).rencanaHa += planLuas;

        if (forcing) {
          wForcing[wIdx].rencana += planLuas;
          ensureEntry(dayUnitForcingMap, dInfo.ddmmyyyy, dInfo.timestamp, wIdx, unitCode).rencanaHa += planLuas;
        }
      }
    });

    realisasiList.forEach((rec) => {
      const dInfo = parseDateToInfo(rec.tanggalRealisasi || rec.tanggalRencana);
      if (dInfo.monthKey !== activeMonth.monthKey) return;

      const wIdx = getWeekIndexForDay(dInfo.day, monthWeeks);
      const unitCode = rec.unitCode || 'Umum';
      const luas = parseLuasNum(rec.luasHasil);
      const forcing = isForcingActivity(rec.aktivitas, rec.aktivitasCode);

      wAll[wIdx].realisasi += luas;
      ensureEntry(dayUnitAllMap, dInfo.ddmmyyyy, dInfo.timestamp, wIdx, unitCode).realisasiHa += luas;

      if (forcing) {
        wForcing[wIdx].realisasi += luas;
        ensureEntry(dayUnitForcingMap, dInfo.ddmmyyyy, dInfo.timestamp, wIdx, unitCode).realisasiHa += luas;
      }
    });

    const sortRows = (map: Map<string, DailyUnitRow>): DailyUnitRow[] =>
      Array.from(map.values()).sort((a, b) => {
        if (b.timestamp !== a.timestamp) return b.timestamp - a.timestamp;
        return a.unitCode.localeCompare(b.unitCode);
      });

    return {
      weeklyAll: wAll,
      weeklyForcing: wForcing,
      dailyAllRows: sortRows(dayUnitAllMap),
      dailyForcingRows: sortRows(dayUnitForcingMap),
      monthTotalRencana: wAll.reduce((acc, w) => acc + w.rencana, 0),
      monthTotalRealisasi: wAll.reduce((acc, w) => acc + w.realisasi, 0),
    };
  }, [rencanaList, realisasiList, activeMonth.monthKey, monthWeeks]);

  const unitChartData: UnitRencanaRealisasiPoint[] = useMemo(() => {
    const orderedUnits = sortUnitsForHmSheet(units);
    const map = new Map<string, UnitRencanaRealisasiPoint>();

    if (orderedUnits.length > 0) {
      orderedUnits.forEach((u) => {
        const key = normalizeUnitCodeKey(u.code);
        if (!map.has(key)) {
          map.set(key, {
            unitCode: u.code,
            unitName: u.name,
            rencanaHa: 0,
            realisasiHa: 0,
          });
        }
      });
    } else {
      CANONICAL_UNIT_ORDER.forEach((code) => {
        const key = normalizeUnitCodeKey(code);
        map.set(key, {
          unitCode: code,
          unitName: 'Boom Sprayer',
          rencanaHa: 0,
          realisasiHa: 0,
        });
      });
    }

    dailyAllRows.forEach((row) => {
      if (selectedDayFilter !== 'all' && row.dateStr !== selectedDayFilter) return;
      const key = normalizeUnitCodeKey(row.unitCode);
      let entry = map.get(key);
      if (!entry) {
        entry = {
          unitCode: row.unitCode,
          unitName: 'Unit Tambahan',
          rencanaHa: 0,
          realisasiHa: 0,
        };
        map.set(key, entry);
      }
      entry.rencanaHa += row.rencanaHa;
      entry.realisasiHa += row.realisasiHa;
    });

    return Array.from(map.values()).map((item) => ({
      ...item,
      rencanaHa: Number(item.rencanaHa.toFixed(2)),
      realisasiHa: Number(item.realisasiHa.toFixed(2)),
    }));
  }, [units, dailyAllRows, selectedDayFilter]);

  const chartPeriodLabel = useMemo(
    () =>
      selectedDayFilter === 'all'
        ? `Periode ${activeMonth.label}`
        : `Tanggal ${formatIndonesianDateFromDDMMYYYY(selectedDayFilter)}`,
    [selectedDayFilter, activeMonth.label]
  );

  const filteredDailyAllRows = useMemo(
    () =>
      dailyAllRows.filter(
        (row) =>
          (selectedDayFilter === 'all' || row.dateStr === selectedDayFilter) &&
          (selectedUnitFilter === 'all' || row.unitCode === selectedUnitFilter)
      ),
    [dailyAllRows, selectedDayFilter, selectedUnitFilter]
  );

  const filteredDailyForcingRows = useMemo(
    () =>
      dailyForcingRows.filter(
        (row) =>
          (selectedDayFilter === 'all' || row.dateStr === selectedDayFilter) &&
          (selectedUnitFilter === 'all' || row.unitCode === selectedUnitFilter)
      ),
    [dailyForcingRows, selectedDayFilter, selectedUnitFilter]
  );

  const unitFilterOptions = useMemo(() => {
    const set = new Set<string>(units.map((u) => u.code));
    dailyAllRows.forEach((r) => set.add(r.unitCode));
    return Array.from(set);
  }, [units, dailyAllRows]);

  const dayFilterOptions = useMemo(() => {
    const map = new Map<string, number>();
    dailyAllRows.forEach((r) => {
      if (!map.has(r.dateStr)) map.set(r.dateStr, r.timestamp);
    });
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .map((e) => e[0]);
  }, [dailyAllRows]);

  const percentAchieved =
    monthTotalRencana > 0 ? Math.min(100, Math.round((monthTotalRealisasi / monthTotalRencana) * 100)) : 0;
  const selisihHa = Math.max(0, monthTotalRencana - monthTotalRealisasi);

  const renderWeeklyTable = (
    topHeaderLabel: string,
    topHeaderClass: string,
    rows: WeeklyRowData[],
    emptyHint: string
  ) => {
    const totalRencana = rows.reduce((acc, r) => acc + r.rencana, 0);
    const totalRealisasi = rows.reduce((acc, r) => acc + r.realisasi, 0);

    return (
      <div className="border-2 border-slate-900 overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr>
                <th
                  colSpan={4}
                  className={`${topHeaderClass} border-b-2 border-slate-900 py-2 px-3 text-center text-sm font-black tracking-wide text-slate-950 uppercase`}
                >
                  {topHeaderLabel} ({activeMonth.shortLabel})
                </th>
              </tr>
              <tr className="border-b-2 border-slate-900 bg-slate-100 text-[11px] font-black text-slate-900 uppercase">
                <th className="py-2 px-3 border-r border-slate-900">Minggu</th>
                <th className="py-2 px-3 border-r border-slate-900">Periode</th>
                <th className="py-2 px-3 text-right border-r border-slate-900">Rencana (Ha)</th>
                <th className="py-2 px-3 text-right">Realisasi (Ha)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.minggu} className="border-b border-slate-300 hover:bg-slate-50">
                  <td className="py-2 px-3 font-bold text-slate-900 border-r border-slate-300 whitespace-nowrap">
                    {row.minggu}
                  </td>
                  <td className="py-2 px-3 text-slate-700 font-aptos-narrow border-r border-slate-300 whitespace-nowrap">
                    {row.periode}
                  </td>
                  <td className="py-2 px-3 text-right font-aptos-narrow text-slate-900 border-r border-slate-300 whitespace-nowrap">
                    {row.rencana > 0 ? formatNumId(row.rencana) : '-'}
                  </td>
                  <td className="py-2 px-3 text-right font-aptos-narrow font-bold text-emerald-700 whitespace-nowrap">
                    {row.realisasi > 0 ? formatNumId(row.realisasi) : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-[#ffff00] border-t-2 border-slate-900 font-black text-slate-950">
                <td colSpan={2} className="py-2.5 px-3 border-r border-slate-900 uppercase">
                  TOTAL {activeMonth.shortLabel}
                </td>
                <td className="py-2.5 px-3 text-right font-aptos-narrow border-r border-slate-900">
                  {formatNumId(totalRencana)}
                </td>
                <td className="py-2.5 px-3 text-right font-aptos-narrow">
                  {formatNumId(totalRealisasi)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {totalRencana === 0 && totalRealisasi === 0 && (
          <div className="px-3 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500">
            {emptyHint}
          </div>
        )}
      </div>
    );
  };

  const renderDailyUnitTable = (
    title: string,
    badgeText: string,
    rows: DailyUnitRow[],
    emptyMessage: string
  ) => {
    const totalRencana = rows.reduce((s, r) => s + r.rencanaHa, 0);
    const totalRealisasi = rows.reduce((s, r) => s + r.realisasiHa, 0);
    const totalSelisih = totalRealisasi - totalRencana;
    const totalCapaian =
      totalRencana > 0 ? Math.round((totalRealisasi / totalRencana) * 100) : totalRealisasi > 0 ? 100 : 0;

    return (
      <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-black uppercase">
              {badgeText}
            </span>
            <h4 className="text-xs sm:text-sm font-black text-slate-900">{title}</h4>
          </div>
          <span className="text-[11px] font-bold text-slate-500">{rows.length} baris</span>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-slate-100">
          {rows.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">{emptyMessage}</div>
          ) : (
            rows.map((row) => {
              const diff = row.realisasiHa - row.rencanaHa;
              const pct =
                row.rencanaHa > 0
                  ? Math.round((row.realisasiHa / row.rencanaHa) * 100)
                  : row.realisasiHa > 0
                  ? 100
                  : 0;
              return (
                <div key={`m-${row.dateStr}-${row.unitCode}`} className="p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-aptos-narrow text-xs font-bold text-slate-700">{row.dateStr}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-[11px] font-black">
                        {row.unitCode}
                      </span>
                    </div>
                    <span className="text-xs font-black text-emerald-700">{pct}%</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px] bg-slate-50 p-2 rounded-lg">
                    <div>
                      <div className="text-slate-400 font-semibold">Rencana</div>
                      <div className="font-aptos-narrow font-bold text-slate-900">{formatNumId(row.rencanaHa)}</div>
                    </div>
                    <div>
                      <div className="text-slate-400 font-semibold">Realisasi</div>
                      <div className="font-aptos-narrow font-bold text-emerald-700">{formatNumId(row.realisasiHa)}</div>
                    </div>
                    <div>
                      <div className="text-slate-400 font-semibold">Selisih</div>
                      <div className={`font-aptos-narrow font-bold ${diff >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {formatSelisih(diff)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase">
                <th className="py-2.5 px-4">Tanggal</th>
                <th className="py-2.5 px-3">Minggu</th>
                <th className="py-2.5 px-3">Unit</th>
                <th className="py-2.5 px-3 text-right">Rencana (Ha)</th>
                <th className="py-2.5 px-3 text-right">Realisasi (Ha)</th>
                <th className="py-2.5 px-3 text-right">Selisih (Ha)</th>
                <th className="py-2.5 px-4 text-right">Capaian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-slate-400">
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const diff = row.realisasiHa - row.rencanaHa;
                  const pct =
                    row.rencanaHa > 0
                      ? Math.round((row.realisasiHa / row.rencanaHa) * 100)
                      : row.realisasiHa > 0
                      ? 100
                      : 0;
                  return (
                    <tr key={`${row.dateStr}-${row.unitCode}`} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-aptos-narrow text-slate-700 whitespace-nowrap font-bold">
                        {row.dateStr}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 font-semibold whitespace-nowrap">
                        {row.weekLabel}
                      </td>
                      <td className="py-2.5 px-3 font-black text-slate-900 whitespace-nowrap">
                        {row.unitCode}
                      </td>
                      <td className="py-2.5 px-3 text-right font-aptos-narrow text-slate-800 whitespace-nowrap">
                        {formatNumId(row.rencanaHa)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-aptos-narrow font-bold text-emerald-700 whitespace-nowrap">
                        {formatNumId(row.realisasiHa)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-aptos-narrow font-bold whitespace-nowrap ${
                          diff >= 0 ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {formatSelisih(diff)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-aptos-narrow font-black text-slate-900 whitespace-nowrap">
                        {pct}%
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {rows.length > 0 && (
              <tfoot>
                <tr className="bg-slate-100 border-t-2 border-slate-300 font-black text-slate-900">
                  <td colSpan={3} className="py-2.5 px-4 uppercase">Total Periode</td>
                  <td className="py-2.5 px-3 text-right font-aptos-narrow">{formatNumId(totalRencana)}</td>
                  <td className="py-2.5 px-3 text-right font-aptos-narrow text-emerald-700">
                    {formatNumId(totalRealisasi)}
                  </td>
                  <td
                    className={`py-2.5 px-3 text-right font-aptos-narrow ${
                      totalSelisih >= 0 ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {formatSelisih(totalSelisih)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-aptos-narrow">{totalCapaian}%</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white p-3.5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 sm:gap-4 pb-3.5 sm:pb-4 border-b border-slate-100">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-black uppercase tracking-wider">
              <Sparkles className="w-3 h-3" />
              SINKRONISASI RENCANA KERJA &amp; REALISASI ADMIN
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black font-aptos-narrow">
              Capaian {percentAchieved}%
            </span>
            {currentMonthSummary && (
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold font-aptos-narrow">
                Target: {formatNumId(currentMonthSummary.targetBulananHa)} Ha
              </span>
            )}
          </div>

          <h3 className="text-base sm:text-lg font-black text-slate-900">
            Rencana vs Realisasi ({activeMonth.label})
          </h3>
          <p className="hidden sm:block text-xs text-slate-500">
            Rekap mingguan &amp; harian progres kerja armada SF PG2 beserta aktivitas khusus Forcing / Reforcing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Month arrows + select */}
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl p-1 text-xs font-bold gap-1">
            <button
              type="button"
              onClick={() => handleMonthSwitch(shiftMonthKey(activeMonth.monthKey, -1))}
              className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 transition cursor-pointer"
              title="Bulan Sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <select
              value={activeMonth.monthKey}
              onChange={(e) => handleMonthSwitch(e.target.value)}
              className="bg-transparent px-2 py-1 text-slate-800 font-extrabold focus:outline-none cursor-pointer"
            >
              {monthsWithHistory.map((m) => (
                <option key={m.monthKey} value={m.monthKey}>
                  {m.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => handleMonthSwitch(shiftMonthKey(activeMonth.monthKey, 1))}
              className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 transition cursor-pointer"
              title="Bulan Berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick History Month Chips */}
      {monthsWithHistory.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <span className="hidden sm:inline text-[11px] font-bold text-slate-400 mr-1 shrink-0">Bulan dengan riwayat data:</span>
          {monthsWithHistory.map((m) => (
            <button
              key={`chip-${m.monthKey}`}
              type="button"
              onClick={() => handleMonthSwitch(m.monthKey)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer shrink-0 ${
                activeMonth.monthKey === m.monthKey
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}

      {/* 4 Summary Cards (2x2 compact on mobile, 4 col on desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-50 border border-slate-200">
          <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Rencana</div>
          <div className="text-base sm:text-xl font-black text-slate-900 mt-0.5 sm:mt-1 font-aptos-narrow">
            {formatNumId(monthTotalRencana)} Ha
          </div>
          <div className="hidden sm:block text-[11px] text-slate-400 mt-0.5">Periode {activeMonth.label}</div>
        </div>

        <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-emerald-50/70 border border-emerald-200">
          <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-700">Total Realisasi</div>
          <div className="text-base sm:text-xl font-black text-emerald-800 mt-0.5 sm:mt-1 font-aptos-narrow">
            {formatNumId(monthTotalRealisasi)} Ha
          </div>
          <div className="hidden sm:block text-[11px] text-emerald-700 mt-0.5 font-semibold">Hasil kerja aktual</div>
        </div>

        <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-amber-50/70 border border-amber-200">
          <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-700">Sisa Target</div>
          <div className="text-base sm:text-xl font-black text-amber-900 mt-0.5 sm:mt-1 font-aptos-narrow">
            {formatNumId(selisihHa)} Ha
          </div>
          <div className="hidden sm:block text-[11px] text-amber-700 mt-0.5 font-semibold">Belum terealisasi</div>
        </div>

        <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-blue-50/70 border border-blue-200">
          <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-blue-700">Capaian</div>
          <div className="text-base sm:text-xl font-black text-blue-900 mt-0.5 sm:mt-1 font-aptos-narrow">
            {percentAchieved}%
          </div>
          <div className="hidden sm:block text-[11px] text-blue-700 mt-0.5 font-semibold">
            {currentMonthSummary
              ? `Target Admin: ${formatNumId(currentMonthSummary.targetBulananHa)} Ha`
              : 'Dari rencana harian'}
          </div>
        </div>
      </div>

      {/* Mobile-only 3-Tab Switcher to keep Overview super simple on phone screens */}
      <div className="md:hidden grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
        <button
          type="button"
          onClick={() => setMobileSectionTab('grafik')}
          className={`py-2 px-2 rounded-lg text-xs font-extrabold transition cursor-pointer ${
            mobileSectionTab === 'grafik'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Grafik Unit
        </button>
        <button
          type="button"
          onClick={() => setMobileSectionTab('mingguan')}
          className={`py-2 px-2 rounded-lg text-xs font-extrabold transition cursor-pointer ${
            mobileSectionTab === 'mingguan'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Mingguan
        </button>
        <button
          type="button"
          onClick={() => setMobileSectionTab('harian')}
          className={`py-2 px-2 rounded-lg text-xs font-extrabold transition cursor-pointer ${
            mobileSectionTab === 'harian'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Harian Unit
        </button>
      </div>

      {/* Stacked Spreadsheet-style Weekly Tables (PG2 + PG2 FORCING) */}
      <div className={`${mobileSectionTab === 'mingguan' ? 'block' : 'hidden md:block'} space-y-4`}>
        {renderWeeklyTable(
          'PG2',
          'bg-[#00ff00]',
          weeklyAll,
          `Belum ada data pada ${activeMonth.label}.`
        )}
        {renderWeeklyTable(
          'PG2 FORCING',
          'bg-amber-400',
          weeklyForcing,
          `Belum ada aktivitas Forcing pada ${activeMonth.label}.`
        )}
      </div>

      {/* Per-Unit Side-by-Side Bar Chart (Rencana vs Realisasi) */}
      <div className={`${mobileSectionTab === 'grafik' ? 'block' : 'hidden md:block'}`}>
        <RencanaRealisasiComboChart
          title="Diagram Rencana vs Realisasi per Unit"
          subtitle="Batang Rencana (Ha) dan Realisasi (Ha) ditampilkan berdampingan per unit (tidak ditumpuk)"
          badgeLabel="PG2 PER UNIT"
          badgeColorClass="bg-emerald-100 text-emerald-800 border-emerald-200"
          periodLabel={chartPeriodLabel}
          data={unitChartData}
        />
      </div>

      {/* Daily Filter Toolbar & Harian Per Unit / Forcing Harian Per Unit */}
      <div className={`${mobileSectionTab === 'harian' ? 'block' : 'hidden md:block'} space-y-4 pt-1 sm:pt-2`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 p-3.5 sm:p-4 rounded-2xl bg-slate-50 border border-slate-200">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-orange-500" />
            <h3 className="text-xs sm:text-sm font-black text-slate-900">
              Filter Harian per Unit ({activeMonth.label})
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedDayFilter}
              onChange={(e) => setSelectedDayFilter(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-orange-500 cursor-pointer"
            >
              <option value="all">Semua Hari</option>
              {dayFilterOptions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={selectedUnitFilter}
              onChange={(e) => setSelectedUnitFilter(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-orange-500 cursor-pointer"
            >
              <option value="all">Semua Unit</option>
              {unitFilterOptions.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>

            {selectedDayFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedDayFilter('all')}
                className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold cursor-pointer"
              >
                Reset Hari
              </button>
            )}
          </div>
        </div>

        {renderDailyUnitTable(
          'Rencana vs Realisasi Harian per Unit',
          'HARIAN PER UNIT',
          filteredDailyAllRows,
          'Belum ada data Rencana Kerja atau Realisasi pada periode ini.'
        )}

        {renderDailyUnitTable(
          'Forcing Harian per Unit',
          'FORCING HARIAN PER UNIT',
          filteredDailyForcingRows,
          'Belum ada data aktivitas Forcing pada periode ini.'
        )}
      </div>
    </div>
  );
};
