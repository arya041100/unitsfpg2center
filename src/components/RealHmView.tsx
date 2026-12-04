import React, { useState, useMemo } from 'react';
import {
  Clock,
  Gauge,
  Calendar,
  Download,
  Printer,
  Edit3,
  Trash2,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { HmRecord, Unit } from '../types';
import { parseDateToInfo, parseMonthKey, ddmmyyyyToIso, isoToDdmmyyyy } from '../utils/dateUtils';
import {
  formatSheetUnitDisplay,
  getRecordRealHmTotals,
  formatMinutesToDuration,
  normalizeUnitCodeKey,
  sortUnitsForHmSheet,
} from '../utils/hmUtils';

interface RealHmViewProps {
  hmRecords: HmRecord[];
  units: Unit[];
  selectedDate: string;
  selectedMonthKey: string;
  onDateChange: (dateStr: string) => void;
  onMonthChange: (monthKey: string) => void;
  onDeleteHmRecord: (id: string) => void;
  onNavigateToInputHm: (dateStr?: string) => void;
}

export const RealHmView: React.FC<RealHmViewProps> = ({
  hmRecords,
  units,
  selectedDate,
  selectedMonthKey,
  onDateChange,
  onMonthChange,
  onDeleteHmRecord,
  onNavigateToInputHm,
}) => {
  const dateInfo = useMemo(() => parseDateToInfo(selectedDate), [selectedDate]);
  const monthLabel = useMemo(() => parseMonthKey(selectedMonthKey).label, [selectedMonthKey]);
  const orderedUnits = useMemo(() => sortUnitsForHmSheet(units), [units]);

  const [scope, setScope] = useState<'daily' | 'monthly'>('daily');
  const [unitFilter, setUnitFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const filteredRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return hmRecords
      .filter((r) => {
        const info = parseDateToInfo(r.tanggal);
        if (scope === 'daily') {
          if (info.ddmmyyyy !== dateInfo.ddmmyyyy) return false;
        } else {
          const recMonth = r.monthKey || info.monthKey;
          if (recMonth !== selectedMonthKey) return false;
        }
        if (unitFilter !== 'ALL' && normalizeUnitCodeKey(r.unitCode) !== normalizeUnitCodeKey(unitFilter)) {
          return false;
        }
        if (q) {
          const hay = [
            r.unitCode, r.unitDisplay, r.siangDriver, r.siangHelper1, r.siangHelper2,
            r.malamDriver, r.malamHelper1, r.malamHelper2, r.ketSiang, r.ketMalam,
            r.posisiSiang, r.posisiMalam,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const isoA = ddmmyyyyToIso(parseDateToInfo(a.tanggal).ddmmyyyy);
        const isoB = ddmmyyyyToIso(parseDateToInfo(b.tanggal).ddmmyyyy);
        if (isoA !== isoB) return isoB.localeCompare(isoA);
        return a.unitCode.localeCompare(b.unitCode);
      });
  }, [hmRecords, scope, dateInfo.ddmmyyyy, selectedMonthKey, unitFilter, searchTerm]);

  const kpi = useMemo(() => {
    let hmSiang = 0;
    let hmMalamReg = 0;
    let hmMalamFcg = 0;
    let totalHaRcn = 0;
    let totalHaReal = 0;
    let totalDurasiMin = 0;
    const activeUnitSet = new Set<string>();

    filteredRecords.forEach((r) => {
      const c = getRecordRealHmTotals(r);
      hmSiang += c.hmSiang;
      hmMalamReg += c.hmMalamReg;
      hmMalamFcg += c.hmMalamFcg;
      totalHaRcn += c.totalHaRcn;
      totalHaReal += c.totalHaReal;
      totalDurasiMin += c.totalDurasiMin;
      if (c.totalHm > 0 || c.totalHaReal > 0 || (r.ketSiang !== 'OFF' && r.ketSiang !== '') || (r.ketMalam !== 'OFF' && r.ketMalam !== '')) {
        activeUnitSet.add(normalizeUnitCodeKey(r.unitCode));
      }
    });

    const totalHm = Number((hmSiang + hmMalamReg + hmMalamFcg).toFixed(2));
    const avgHaPerHm = totalHm > 0 ? Number((totalHaReal / totalHm).toFixed(2)) : 0;

    return {
      hmSiang: Number(hmSiang.toFixed(2)),
      hmMalamReg: Number(hmMalamReg.toFixed(2)),
      hmMalamFcg: Number(hmMalamFcg.toFixed(2)),
      totalHm,
      totalHaRcn: Number(totalHaRcn.toFixed(2)),
      totalHaReal: Number(totalHaReal.toFixed(2)),
      avgHaPerHm,
      totalDurasiMin,
      activeUnitCount: activeUnitSet.size,
    };
  }, [filteredRecords]);

  const unitMonthlyBreakdown = useMemo(() => {
    const monthRecs = hmRecords.filter((r) => (r.monthKey || parseDateToInfo(r.tanggal).monthKey) === selectedMonthKey);
    return orderedUnits.map((u) => {
      const key = normalizeUnitCodeKey(u.code);
      const recs = monthRecs.filter((r) => normalizeUnitCodeKey(r.unitCode) === key);
      let hmSiang = 0;
      let hmMalamReg = 0;
      let hmMalamFcg = 0;
      let totalHa = 0;
      let durasiMin = 0;
      let minHm: number | null = null;
      let maxHm: number | null = null;

      recs.forEach((r) => {
        const c = getRecordRealHmTotals(r);
        hmSiang += c.hmSiang;
        hmMalamReg += c.hmMalamReg;
        hmMalamFcg += c.hmMalamFcg;
        totalHa += c.totalHaReal;
        durasiMin += c.totalDurasiMin;

        [r.hmSiangAwal, r.hmMalamRegAwal, r.hmMalamFcgAwal].forEach((val) => {
          if (val !== undefined && val > 0) minHm = minHm === null ? val : Math.min(minHm, val);
        });
        [r.hmSiangAkhir, r.hmMalamRegAkhir, r.hmMalamFcgAkhir].forEach((val) => {
          if (val !== undefined && val > 0) maxHm = maxHm === null ? val : Math.max(maxHm, val);
        });
      });

      const totalHm = Number((hmSiang + hmMalamReg + hmMalamFcg).toFixed(2));
      return {
        unitCode: u.code,
        unitDisplay: formatSheetUnitDisplay(u.code),
        daysCount: recs.length,
        hmSiang: Number(hmSiang.toFixed(2)),
        hmMalamReg: Number(hmMalamReg.toFixed(2)),
        hmMalamFcg: Number(hmMalamFcg.toFixed(2)),
        totalHm,
        totalHa: Number(totalHa.toFixed(2)),
        haPerHm: totalHm > 0 ? Number((totalHa / totalHm).toFixed(2)) : 0,
        durasiMin,
        minHm,
        maxHm,
      };
    });
  }, [hmRecords, orderedUnits, selectedMonthKey]);

  const maxUnitHm = useMemo(
    () => Math.max(1, ...unitMonthlyBreakdown.map((u) => u.totalHm)),
    [unitMonthlyBreakdown]
  );

  const handleShiftDay = (delta: number) => {
    const d = new Date(dateInfo.year, dateInfo.monthIndex, dateInfo.day + delta);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    onDateChange(`${dd}-${mm}-${yyyy}`);
  };

  const handleExportCsv = () => {
    const headers = [
      'Tanggal', 'Unit', 'HM Siang Awal', 'HM Siang Akhir', 'Real HM Siang',
      'HM Malam Reg Awal', 'HM Malam Reg Akhir', 'Real HM Malam Reg',
      'HM Malam Fcg Awal', 'HM Malam Fcg Akhir', 'Real HM Malam Fcg',
      'Total Real HM', 'Durasi Aplikasi', 'Total Rencana (Ha)', 'Total Realisasi (Ha)',
      'Ha/HM', 'Driver Siang', 'Driver Malam', 'Ket Siang', 'Ket Malam', 'Posisi Siang', 'Posisi Malam',
    ];
    const rows = filteredRecords.map((r) => {
      const c = getRecordRealHmTotals(r);
      return [
        r.tanggal, r.unitDisplay || formatSheetUnitDisplay(r.unitCode),
        r.hmSiangAwal ?? '', r.hmSiangAkhir ?? '', c.hmSiang,
        r.hmMalamRegAwal ?? '', r.hmMalamRegAkhir ?? '', c.hmMalamReg,
        r.hmMalamFcgAwal ?? '', r.hmMalamFcgAkhir ?? '', c.hmMalamFcg,
        c.totalHm, formatMinutesToDuration(c.totalDurasiMin),
        c.totalHaRcn, c.totalHaReal, c.haPerHm,
        r.siangDriver, r.malamDriver, r.ketSiang, r.ketMalam, r.posisiSiang, r.posisiMalam,
      ]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Real_HM_SF_PG2_${scope === 'daily' ? dateInfo.ddmmyyyy : selectedMonthKey}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
              Real HM (Realisasi Hour Meter &amp; Jam Kerja)
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Perhitungan otomatis selisih HM Akhir - HM Awal, durasi jam aplikasi, posisi unit, dan produktivitas Ha/HM.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Scope Switch: Harian vs Bulanan */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setScope('daily')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  scope === 'daily'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Per Tanggal
              </button>
              <button
                type="button"
                onClick={() => setScope('monthly')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  scope === 'monthly'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Rekap Bulan ({monthLabel})
              </button>
            </div>

            {scope === 'daily' ? (
              <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => handleShiftDay(-1)}
                  className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-1.5 px-2">
                  <Calendar className="w-3.5 h-3.5 text-orange-500" />
                  <input
                    type="date"
                    value={ddmmyyyyToIso(dateInfo.ddmmyyyy)}
                    onChange={(e) => {
                      if (e.target.value) onDateChange(isoToDdmmyyyy(e.target.value));
                    }}
                    className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleShiftDay(1)}
                  className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 transition cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <input
                type="month"
                value={selectedMonthKey}
                onChange={(e) => {
                  if (e.target.value) onMonthChange(e.target.value);
                }}
                className="px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-orange-500"
              />
            )}

            <button
              type="button"
              onClick={() => onNavigateToInputHm()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-xs transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Input / Edit HM</span>
            </button>
          </div>
        </div>

        {/* Search & Filter Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari driver, helper, posisi, ket..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-orange-500"
              />
            </div>

            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-orange-500"
            >
              <option value="ALL">Semua Unit</option>
              {orderedUnits.map((u) => (
                <option key={u.id} value={u.code}>
                  {formatSheetUnitDisplay(u.code)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 no-print">
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4-Column KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Total Real HM</div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900 font-aptos-narrow">
            {kpi.totalHm.toFixed(1)} <span className="text-xs font-semibold text-slate-400">HM</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {scope === 'daily' ? dateInfo.displayFull : monthLabel}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Rincian Shift Real HM</div>
          <div className="mt-1 text-lg font-extrabold text-emerald-700 font-aptos-narrow">
            Siang {kpi.hmSiang.toFixed(1)} HM
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-aptos-narrow">
            Malam Reg: {kpi.hmMalamReg.toFixed(1)} · FCG: {kpi.hmMalamFcg.toFixed(1)}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Realisasi Luasan &amp; Efisiensi</div>
          <div className="mt-1 text-2xl font-extrabold text-blue-700 font-aptos-narrow">
            {kpi.totalHaReal.toFixed(2)} <span className="text-xs font-semibold text-slate-400">Ha</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-aptos-narrow">
            Produktivitas: {kpi.avgHaPerHm.toFixed(2)} Ha/HM
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Durasi Aplikasi &amp; Armada</div>
          <div className="mt-1 text-2xl font-extrabold text-orange-600 font-aptos-narrow">
            {formatMinutesToDuration(kpi.totalDurasiMin)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {kpi.activeUnitCount} unit tercatat aktif
          </div>
        </div>
      </div>

      {/* Main Real HM Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-orange-500" />
            <h2 className="text-sm font-extrabold text-slate-800">
              Tabel Real HM {scope === 'daily' ? `— ${dateInfo.displayFull}` : `— ${monthLabel}`}
            </h2>
          </div>
          <span className="text-xs text-slate-500">{filteredRecords.length} baris data</span>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="p-8 sm:p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
            <div className="text-sm font-bold text-slate-800">
              Belum ada data Input HM pada {scope === 'daily' ? dateInfo.displayFull : monthLabel}
            </div>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Silakan isi HM Awal, HM Akhir, Jam Aplikasi, dan hasil shift di menu <strong>Input HM</strong> terlebih dahulu agar perhitungan Real HM otomatis muncul di sini.
            </p>
            <button
              type="button"
              onClick={() => onNavigateToInputHm()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-xs transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Buka Form Input HM</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold text-[11px] text-left">
                  {scope === 'monthly' && <th className="px-3 py-2.5 whitespace-nowrap">Tanggal</th>}
                  <th className="px-3 py-2.5 whitespace-nowrap">Unit</th>
                  <th className="px-3 py-2.5 whitespace-nowrap bg-amber-50/70 text-center">
                    HM Siang<br />
                    <span className="text-[10px] font-medium text-slate-400">Awal → Akhir (Real)</span>
                  </th>
                  <th className="px-3 py-2.5 whitespace-nowrap bg-sky-50/70 text-center">
                    HM Malam Reg<br />
                    <span className="text-[10px] font-medium text-slate-400">Awal → Akhir (Real)</span>
                  </th>
                  <th className="px-3 py-2.5 whitespace-nowrap text-center">
                    HM Malam FCG<br />
                    <span className="text-[10px] font-medium text-slate-400">Awal → Akhir (Real)</span>
                  </th>
                  <th className="px-3 py-2.5 whitespace-nowrap text-right bg-emerald-50/80 text-emerald-800">
                    Total Real HM
                  </th>
                  <th className="px-3 py-2.5 whitespace-nowrap text-center">Jam Aplikasi</th>
                  <th className="px-3 py-2.5 whitespace-nowrap text-right">Real Ha</th>
                  <th className="px-3 py-2.5 whitespace-nowrap text-right">Ha/HM</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">Personel (Driver)</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">Ket &amp; Posisi</th>
                  <th className="px-3 py-2.5 text-center no-print">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.map((r) => {
                  const c = getRecordRealHmTotals(r);
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/80 transition">
                      {scope === 'monthly' && (
                        <td className="px-3 py-2.5 font-aptos-narrow text-slate-600 whitespace-nowrap">
                          {r.tanggal}
                        </td>
                      )}
                      <td className="px-3 py-2.5 font-extrabold text-rose-600 whitespace-nowrap">
                        {r.unitDisplay || formatSheetUnitDisplay(r.unitCode)}
                      </td>
                      <td className="px-3 py-2.5 text-center font-aptos-narrow bg-amber-50/30 whitespace-nowrap">
                        {r.hmSiangAwal !== undefined || r.hmSiangAkhir !== undefined ? (
                          <div>
                            <span className="text-slate-600">
                              {r.hmSiangAwal ?? '-'} → {r.hmSiangAkhir ?? '-'}
                            </span>
                            <div className="font-bold text-emerald-700">+{c.hmSiang.toFixed(1)} HM</div>
                          </div>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-center font-aptos-narrow bg-sky-50/30 whitespace-nowrap">
                        {r.hmMalamRegAwal !== undefined || r.hmMalamRegAkhir !== undefined ? (
                          <div>
                            <span className="text-slate-600">
                              {r.hmMalamRegAwal ?? '-'} → {r.hmMalamRegAkhir ?? '-'}
                            </span>
                            <div className="font-bold text-sky-700">+{c.hmMalamReg.toFixed(1)} HM</div>
                          </div>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-center font-aptos-narrow whitespace-nowrap">
                        {r.hmMalamFcgAwal !== undefined || r.hmMalamFcgAkhir !== undefined ? (
                          <div>
                            <span className="text-slate-600">
                              {r.hmMalamFcgAwal ?? '-'} → {r.hmMalamFcgAkhir ?? '-'}
                            </span>
                            <div className="font-bold text-orange-700">+{c.hmMalamFcg.toFixed(1)} HM</div>
                          </div>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right font-aptos-narrow font-extrabold text-emerald-800 bg-emerald-50/40 whitespace-nowrap">
                        {c.totalHm.toFixed(1)} HM
                      </td>
                      <td className="px-3 py-2.5 text-center font-aptos-narrow whitespace-nowrap">
                        {r.jamSiangStart || r.jamMalamStart ? (
                          <div className="space-y-0.5">
                            {r.jamSiangStart && (
                              <div className="text-slate-700">
                                S: {r.jamSiangStart}-{r.jamSiangFinish || '?'}
                              </div>
                            )}
                            {r.jamMalamStart && (
                              <div className="text-sky-700">
                                M: {r.jamMalamStart}-{r.jamMalamFinish || '?'}
                              </div>
                            )}
                            <div className="text-[10px] font-bold text-slate-500">
                              ({formatMinutesToDuration(c.totalDurasiMin)})
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right font-aptos-narrow font-bold text-slate-800 whitespace-nowrap">
                        {c.totalHaReal.toFixed(2)} Ha
                      </td>
                      <td className="px-3 py-2.5 text-right font-aptos-narrow text-blue-700 font-bold whitespace-nowrap">
                        {c.haPerHm > 0 ? c.haPerHm.toFixed(2) : '-'}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                        <div>{r.siangDriver || r.malamDriver || '-'}</div>
                        {(r.siangHelper1 || r.siangHelper2) && (
                          <div className="text-[10px] text-slate-400">
                            {[r.siangHelper1, r.siangHelper2].filter(Boolean).join(', ')}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <div className="text-slate-700 font-medium">
                          S: {r.ketSiang || 'OFF'} ({r.posisiSiang || '-'})
                        </div>
                        <div className="text-[10px] text-slate-500">
                          M: {r.ketMalam || 'OFF'} ({r.posisiMalam || '-'})
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center whitespace-nowrap no-print">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onNavigateToInputHm(r.tanggal)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 transition cursor-pointer"
                            title="Edit di Input HM"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteHmRecord(r.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                            title="Hapus Data HM"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100 border-t-2 border-slate-300 font-extrabold text-slate-900">
                  <td colSpan={scope === 'monthly' ? 2 : 1} className="px-3 py-2.5">
                    TOTAL
                  </td>
                  <td className="px-3 py-2.5 text-center font-aptos-narrow text-emerald-800">
                    {kpi.hmSiang.toFixed(1)} HM
                  </td>
                  <td className="px-3 py-2.5 text-center font-aptos-narrow text-sky-800">
                    {kpi.hmMalamReg.toFixed(1)} HM
                  </td>
                  <td className="px-3 py-2.5 text-center font-aptos-narrow text-orange-800">
                    {kpi.hmMalamFcg.toFixed(1)} HM
                  </td>
                  <td className="px-3 py-2.5 text-right font-aptos-narrow text-emerald-900 bg-emerald-100/70">
                    {kpi.totalHm.toFixed(1)} HM
                  </td>
                  <td className="px-3 py-2.5 text-center font-aptos-narrow">
                    {formatMinutesToDuration(kpi.totalDurasiMin)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-aptos-narrow">
                    {kpi.totalHaReal.toFixed(2)} Ha
                  </td>
                  <td className="px-3 py-2.5 text-right font-aptos-narrow text-blue-800">
                    {kpi.avgHaPerHm > 0 ? kpi.avgHaPerHm.toFixed(2) : '-'}
                  </td>
                  <td colSpan={3} className="px-3 py-2.5" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Akumulasi Real HM per Unit (Bulanan) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Akumulasi Real HM per Unit — {monthLabel}
            </h3>
            <p className="text-xs text-slate-500">
              Ringkasan total Hour Meter (Siang, Malam Reguler, Malam Forcing) dan capaian Ha tiap unit selama sebulan
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold text-[11px] text-left">
                <th className="px-4 py-2.5">Unit</th>
                <th className="px-3 py-2.5 text-center">Hari Terisi</th>
                <th className="px-3 py-2.5 text-center">Rentang HM</th>
                <th className="px-3 py-2.5 text-right">Real HM Siang</th>
                <th className="px-3 py-2.5 text-right">HM Malam Reg</th>
                <th className="px-3 py-2.5 text-right">HM Malam FCG</th>
                <th className="px-3 py-2.5 text-right">Total Real HM</th>
                <th className="px-3 py-2.5 text-right">Total Ha</th>
                <th className="px-3 py-2.5 text-right">Ha/HM</th>
                <th className="px-4 py-2.5 min-w-[140px]">Proporsi HM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {unitMonthlyBreakdown.map((u) => {
                const pct = Math.min(100, Math.round((u.totalHm / maxUnitHm) * 100));
                return (
                  <tr key={u.unitCode} className="hover:bg-slate-50/70 transition">
                    <td className="px-4 py-2.5 font-extrabold text-rose-600 whitespace-nowrap">
                      {u.unitDisplay}
                    </td>
                    <td className="px-3 py-2.5 text-center font-aptos-narrow text-slate-600">
                      {u.daysCount}
                    </td>
                    <td className="px-3 py-2.5 text-center font-aptos-narrow text-slate-600 whitespace-nowrap">
                      {u.minHm !== null && u.maxHm !== null ? `${u.minHm} → ${u.maxHm}` : '-'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-aptos-narrow text-slate-700">
                      {u.hmSiang.toFixed(1)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-aptos-narrow text-slate-700">
                      {u.hmMalamReg.toFixed(1)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-aptos-narrow text-slate-700">
                      {u.hmMalamFcg.toFixed(1)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-aptos-narrow font-extrabold text-emerald-800">
                      {u.totalHm.toFixed(1)} HM
                    </td>
                    <td className="px-3 py-2.5 text-right font-aptos-narrow font-bold text-slate-800">
                      {u.totalHa.toFixed(2)} Ha
                    </td>
                    <td className="px-3 py-2.5 text-right font-aptos-narrow text-blue-700 font-bold">
                      {u.haPerHm > 0 ? u.haPerHm.toFixed(2) : '-'}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-orange-500 rounded-full transition-all"
                          style={{ width: `${u.totalHm > 0 ? Math.max(4, pct) : 0}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
