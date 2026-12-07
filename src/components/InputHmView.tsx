import React, { useState, useEffect, useMemo } from 'react';
import {
  Save,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Download,
  CopyCheck,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Table2,
  LayoutGrid,
  ArrowRight,
  Trash2,
} from 'lucide-react';
import { HmRecord, Unit, RencanaKerja, RealisasiRecord } from '../types';
import { DRIVER_NAMES, HM_KET_OPTIONS, HM_POSISI_OPTIONS } from '../data/mockData';
import { parseDateToInfo, ddmmyyyyToIso, isoToDdmmyyyy } from '../utils/dateUtils';
import {
  sortUnitsForHmSheet,
  createEmptyHmRecord,
  formatSheetUnitDisplay,
  makeHmRecordId,
  normalizeUnitCodeKey,
  getRecordRealHmTotals,
  isHmInvalidOrder,
} from '../utils/hmUtils';

interface InputHmViewProps {
  units: Unit[];
  hmRecords: HmRecord[];
  rencanaList: RencanaKerja[];
  realisasiList: RealisasiRecord[];
  selectedDate: string;
  onDateChange: (dateStr: string) => void;
  onSaveHmRecords: (records: HmRecord[]) => void;
  onDeleteHmRecord: (id: string) => void;
  onNavigateToRealHm: () => void;
}

export const InputHmView: React.FC<InputHmViewProps> = ({
  units,
  hmRecords,
  rencanaList,
  realisasiList,
  selectedDate,
  onDateChange,
  onSaveHmRecords,
  onDeleteHmRecord,
  onNavigateToRealHm,
}) => {
  const dateInfo = useMemo(() => parseDateToInfo(selectedDate), [selectedDate]);
  const orderedUnits = useMemo(() => sortUnitsForHmSheet(units), [units]);

  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [draftRows, setDraftRows] = useState<Record<string, HmRecord>>({});
  const [dirtyUnits, setDirtyUnits] = useState<Set<string>>(new Set());
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const prevDateKeyRef = React.useRef<string>(dateInfo.ddmmyyyy);
  const dirtyUnitsRef = React.useRef(dirtyUnits);
  dirtyUnitsRef.current = dirtyUnits;

  useEffect(() => {
    const isDateChanged = prevDateKeyRef.current !== dateInfo.ddmmyyyy;
    prevDateKeyRef.current = dateInfo.ddmmyyyy;

    setDraftRows((prev) => {
      const nextRows: Record<string, HmRecord> = {};
      orderedUnits.forEach((u) => {
        if (!isDateChanged && dirtyUnitsRef.current.has(u.code) && prev[u.code]) {
          nextRows[u.code] = prev[u.code];
          return;
        }
        const existing = hmRecords.find(
          (r) =>
            parseDateToInfo(r.tanggal).ddmmyyyy === dateInfo.ddmmyyyy &&
            normalizeUnitCodeKey(r.unitCode) === normalizeUnitCodeKey(u.code)
        );
        if (existing) {
          nextRows[u.code] = {
            ...existing,
            unitDisplay: existing.unitDisplay || formatSheetUnitDisplay(u.code),
          };
        } else {
          nextRows[u.code] = createEmptyHmRecord(dateInfo.ddmmyyyy, dateInfo.monthKey, u);
        }
      });
      return nextRows;
    });

    if (isDateChanged) {
      setDirtyUnits(new Set());
    }
  }, [dateInfo.ddmmyyyy, dateInfo.monthKey, orderedUnits, hmRecords]);

  const updateCell = <K extends keyof HmRecord>(
    unitCode: string,
    field: K,
    value: HmRecord[K]
  ) => {
    setDraftRows((prev) => {
      const current = prev[unitCode];
      if (!current) return prev;
      return {
        ...prev,
        [unitCode]: {
          ...current,
          [field]: value,
        },
      };
    });
    setDirtyUnits((prev) => {
      const next = new Set(prev);
      next.add(unitCode);
      return next;
    });
  };

  const handleNumberChange = (
    unitCode: string,
    field:
      | 'siangRegRcn'
      | 'siangRegReal'
      | 'malamRegRcn'
      | 'malamRegReal'
      | 'malamFcgRcn'
      | 'malamFcgReal',
    raw: string
  ) => {
    const parsed = raw === '' ? 0 : Math.max(0, Number(raw));
    updateCell(unitCode, field, Number.isFinite(parsed) ? parsed : 0);
  };

  const handleOptionalHmChange = (
    unitCode: string,
    field:
      | 'hmSiangAwal'
      | 'hmSiangAkhir'
      | 'hmMalamRegAwal'
      | 'hmMalamRegAkhir'
      | 'hmMalamFcgAwal'
      | 'hmMalamFcgAkhir',
    raw: string
  ) => {
    if (raw.trim() === '') {
      updateCell(unitCode, field, undefined);
      return;
    }
    const parsed = Math.max(0, Number(raw));
    updateCell(unitCode, field, Number.isFinite(parsed) ? parsed : undefined);
  };

  const rowsArray = useMemo(
    () => orderedUnits.map((u) => draftRows[u.code]).filter(Boolean) as HmRecord[],
    [orderedUnits, draftRows]
  );

  const totals = useMemo(() => {
    return rowsArray.reduce(
      (acc, r) => ({
        siangRegRcn: acc.siangRegRcn + (Number(r.siangRegRcn) || 0),
        siangRegReal: acc.siangRegReal + (Number(r.siangRegReal) || 0),
        malamRegRcn: acc.malamRegRcn + (Number(r.malamRegRcn) || 0),
        malamRegReal: acc.malamRegReal + (Number(r.malamRegReal) || 0),
        malamFcgRcn: acc.malamFcgRcn + (Number(r.malamFcgRcn) || 0),
        malamFcgReal: acc.malamFcgReal + (Number(r.malamFcgReal) || 0),
        totalRealHm: acc.totalRealHm + getRecordRealHmTotals(r).totalHm,
      }),
      {
        siangRegRcn: 0,
        siangRegReal: 0,
        malamRegRcn: 0,
        malamRegReal: 0,
        malamFcgRcn: 0,
        malamFcgReal: 0,
        totalRealHm: 0,
      }
    );
  }, [rowsArray]);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const isRowMeaningful = (r: HmRecord) => {
    return (
      r.siangRegRcn > 0 ||
      r.siangRegReal > 0 ||
      r.malamRegRcn > 0 ||
      r.malamRegReal > 0 ||
      r.malamFcgRcn > 0 ||
      r.malamFcgReal > 0 ||
      r.siangDriver.trim() !== '' ||
      r.malamDriver.trim() !== '' ||
      r.hmSiangAwal !== undefined ||
      r.hmSiangAkhir !== undefined ||
      r.hmMalamRegAwal !== undefined ||
      r.hmMalamRegAkhir !== undefined ||
      r.hmMalamFcgAwal !== undefined ||
      r.hmMalamFcgAkhir !== undefined ||
      r.jamSiangStart.trim() !== '' ||
      r.jamSiangFinish.trim() !== '' ||
      r.jamMalamStart.trim() !== '' ||
      r.jamMalamFinish.trim() !== '' ||
      (r.ketSiang && r.ketSiang !== 'OFF') ||
      (r.ketMalam && r.ketMalam !== 'OFF')
    );
  };

  const handleSaveAll = () => {
    const existingIds = new Set(hmRecords.map((h) => h.id));
    const toSave = rowsArray.filter(
      (r) => dirtyUnits.has(r.unitCode) || isRowMeaningful(r) || existingIds.has(r.id)
    );
    if (toSave.length === 0) {
      showToast('Belum ada data HM atau shift yang diisi pada tanggal ini.');
      return;
    }
    const normalized = toSave.map((r) => ({
      ...r,
      id: r.id || makeHmRecordId(dateInfo.ddmmyyyy, r.unitCode),
      tanggal: dateInfo.ddmmyyyy,
      monthKey: dateInfo.monthKey,
      unitDisplay: formatSheetUnitDisplay(r.unitCode),
      createdAt: r.createdAt || new Date().toISOString(),
    }));
    onSaveHmRecords(normalized);
    setDirtyUnits(new Set());
    showToast(`Tersimpan ${normalized.length} baris Input HM (${dateInfo.displayShort}).`);
  };

  const handleShiftDay = (delta: number) => {
    const d = new Date(dateInfo.year, dateInfo.monthIndex, dateInfo.day + delta);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    onDateChange(`${dd}-${mm}-${yyyy}`);
  };

  const handleCarryOverPrevHm = () => {
    const currentIso = ddmmyyyyToIso(dateInfo.ddmmyyyy);
    let filledCount = 0;

    setDraftRows((prev) => {
      const next = { ...prev };
      orderedUnits.forEach((u) => {
        const key = normalizeUnitCodeKey(u.code);
        const pastRecords = hmRecords
          .filter(
            (r) =>
              normalizeUnitCodeKey(r.unitCode) === key &&
              ddmmyyyyToIso(parseDateToInfo(r.tanggal).ddmmyyyy) < currentIso
          )
          .sort((a, b) =>
            ddmmyyyyToIso(parseDateToInfo(b.tanggal).ddmmyyyy).localeCompare(
              ddmmyyyyToIso(parseDateToInfo(a.tanggal).ddmmyyyy)
            )
          );

        const latest = pastRecords[0];
        if (!latest || !next[u.code]) return;

        const latestLastHm =
          latest.hmMalamFcgAkhir ??
          latest.hmMalamRegAkhir ??
          latest.hmSiangAkhir;

        if (latestLastHm !== undefined && next[u.code].hmSiangAwal === undefined) {
          next[u.code] = {
            ...next[u.code],
            hmSiangAwal: latestLastHm,
          };
          filledCount++;
        }
      });
      return next;
    });

    if (filledCount > 0) {
      setDirtyUnits(new Set(orderedUnits.map((u) => u.code)));
      showToast(`HM Awal untuk ${filledCount} unit berhasil ditarik dari HM Akhir hari sebelumnya.`);
    } else {
      showToast('Tidak ditemukan data HM Akhir dari tanggal sebelumnya.');
    }
  };

  const handlePullFromRencanaRealisasi = () => {
    let matchedCount = 0;
    setDraftRows((prev) => {
      const next = { ...prev };
      orderedUnits.forEach((u) => {
        const key = normalizeUnitCodeKey(u.code);
        const dayRencana = rencanaList.filter(
          (rk) =>
            parseDateToInfo(rk.tanggal).ddmmyyyy === dateInfo.ddmmyyyy &&
            normalizeUnitCodeKey(rk.unitCode) === key
        );
        const dayReal = realisasiList.filter(
          (rl) =>
            parseDateToInfo(rl.tanggalRealisasi || rl.tanggalRencana).ddmmyyyy === dateInfo.ddmmyyyy &&
            normalizeUnitCodeKey(rl.unitCode || '') === key
        );
        if (dayRencana.length === 0 && dayReal.length === 0) return;

        const isMalam = (s?: string) => (s || '').toLowerCase().includes('malam');
        const isForcing = (s?: string) => (s || '').toLowerCase().includes('forcing');

        let siangRcn = 0;
        let malamRegRcn = 0;
        let malamFcgRcn = 0;
        let driverSiang = next[u.code]?.siangDriver || '';
        let driverMalam = next[u.code]?.malamDriver || '';

        dayRencana.forEach((rk) => {
          const ha = Number(rk.targetHaNetto ?? rk.targetHa ?? 0);
          const aktText = `${rk.aktivitas || ''} ${(rk.items || []).map((i) => i.aktivitas).join(' ')}`;
          if (isMalam(rk.shift)) {
            if (isForcing(aktText)) malamFcgRcn += ha;
            else malamRegRcn += ha;
            if (!driverMalam && rk.driver) driverMalam = rk.driver.toUpperCase();
          } else {
            siangRcn += ha;
            if (!driverSiang && rk.driver) driverSiang = rk.driver.toUpperCase();
          }
        });

        let siangReal = 0;
        let malamRegReal = 0;
        let malamFcgReal = 0;

        dayReal.forEach((rl) => {
          const ha = Number(rl.luasHasil || 0);
          if (isMalam(rl.grupJamAplikasi)) {
            if (isForcing(rl.aktivitas)) malamFcgReal += ha;
            else malamRegReal += ha;
          } else {
            siangReal += ha;
          }
        });

        next[u.code] = {
          ...next[u.code],
          siangRegRcn: siangRcn > 0 ? Number(siangRcn.toFixed(2)) : next[u.code].siangRegRcn,
          siangRegReal: siangReal > 0 ? Number(siangReal.toFixed(2)) : next[u.code].siangRegReal,
          siangDriver: driverSiang,
          ketSiang: siangRcn > 0 || siangReal > 0 ? 'REGULER' : next[u.code].ketSiang,
          malamRegRcn: malamRegRcn > 0 ? Number(malamRegRcn.toFixed(2)) : next[u.code].malamRegRcn,
          malamRegReal: malamRegReal > 0 ? Number(malamRegReal.toFixed(2)) : next[u.code].malamRegReal,
          malamFcgRcn: malamFcgRcn > 0 ? Number(malamFcgRcn.toFixed(2)) : next[u.code].malamFcgRcn,
          malamFcgReal: malamFcgReal > 0 ? Number(malamFcgReal.toFixed(2)) : next[u.code].malamFcgReal,
          malamDriver: driverMalam,
          ketMalam:
            malamFcgRcn > 0 || malamFcgReal > 0
              ? 'FORCING'
              : malamRegRcn > 0 || malamRegReal > 0
              ? 'REGULER'
              : next[u.code].ketMalam,
        };
        matchedCount++;
      });
      return next;
    });

    if (matchedCount > 0) {
      setDirtyUnits(new Set(orderedUnits.map((u) => u.code)));
      showToast(`Data Rencana & Realisasi untuk ${matchedCount} unit disalin ke lembar Input HM.`);
    } else {
      showToast(`Tidak ada Rencana Kerja atau Realisasi pada tanggal ${dateInfo.displayShort}.`);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Tanggal', 'Unit', 'Siang Reg RCN', 'Siang Reg REAL', 'Siang Driver', 'Siang Helper 1', 'Siang Helper 2',
      'Malam Reg Rencana', 'Malam Reg Real', 'Malam Fcg Rencana', 'Malam Fcg Real', 'Malam Driver', 'Malam Helper 1', 'Malam Helper 2',
      'HM Siang Awal', 'HM Siang Akhir', 'Real HM Siang',
      'HM Malam Reg Awal', 'HM Malam Reg Akhir', 'Real HM Malam Reg',
      'HM Malam Fcg Awal', 'HM Malam Fcg Akhir', 'Real HM Malam Fcg',
      'Jam Siang Start', 'Jam Siang Finish', 'Jam Malam Start', 'Jam Malam Finish',
      'Ket Siang', 'Ket Malam', 'Posisi Unit Siang', 'Posisi Unit Malam',
    ];
    const rows = rowsArray.map((r) => {
      const calc = getRecordRealHmTotals(r);
      return [
        r.tanggal, r.unitDisplay || formatSheetUnitDisplay(r.unitCode),
        r.siangRegRcn || '', r.siangRegReal || '', r.siangDriver, r.siangHelper1, r.siangHelper2,
        r.malamRegRcn || '', r.malamRegReal || '', r.malamFcgRcn || '', r.malamFcgReal || '',
        r.malamDriver, r.malamHelper1, r.malamHelper2,
        r.hmSiangAwal ?? '', r.hmSiangAkhir ?? '', calc.hmSiang || '',
        r.hmMalamRegAwal ?? '', r.hmMalamRegAkhir ?? '', calc.hmMalamReg || '',
        r.hmMalamFcgAwal ?? '', r.hmMalamFcgAkhir ?? '', calc.hmMalamFcg || '',
        r.jamSiangStart, r.jamSiangFinish, r.jamMalamStart, r.jamMalamFinish,
        r.ketSiang, r.ketMalam, r.posisiSiang, r.posisiMalam,
      ]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Input_HM_SF_PG2_${dateInfo.ddmmyyyy}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const formatNumVal = (v: number) => (v > 0 ? String(v) : '');
  const formatOptHm = (v?: number) => (v !== undefined && Number.isFinite(v) ? String(v) : '');
  const formatTotal = (v: number) => (v > 0 ? v.toFixed(2) : '-');

  return (
    <div className="space-y-5">
      <datalist id="hm-driver-options">
        {DRIVER_NAMES.map((name) => (
          <option key={name} value={name.toUpperCase()} />
        ))}
      </datalist>
      <datalist id="hm-ket-options">
        {HM_KET_OPTIONS.map((opt) => (
          <option key={opt} value={opt} />
        ))}
      </datalist>
      <datalist id="hm-posisi-options">
        {HM_POSISI_OPTIONS.map((opt) => (
          <option key={opt} value={opt} />
        ))}
      </datalist>

      {/* Top Toolbar Card */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-black uppercase tracking-wider">
                INPUT HM HARIAN SPREADSHEET
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900">
              Lembar Input HM &amp; Operasional Shift Siang / Malam
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ketik langsung pada sel tabel sesuai format spreadsheet lapangan, lalu tekan Simpan Data.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl p-1">
              <button
                type="button"
                onClick={() => handleShiftDay(-1)}
                className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 transition cursor-pointer"
                title="Hari Sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1.5 px-2">
                <Calendar className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                <input
                  type="date"
                  value={ddmmyyyyToIso(dateInfo.ddmmyyyy)}
                  onChange={(e) => {
                    if (e.target.value) onDateChange(isoToDdmmyyyy(e.target.value));
                  }}
                  className="bg-transparent text-xs font-extrabold text-slate-800 focus:outline-none cursor-pointer"
                />
              </div>
              <button
                type="button"
                onClick={() => handleShiftDay(1)}
                className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 transition cursor-pointer"
                title="Hari Berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                <span>Spreadsheet</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'cards'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Kartu Unit</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCarryOverPrevHm}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition cursor-pointer"
            >
              <CopyCheck className="w-3.5 h-3.5" />
              <span>Tarik HM Awal Kemarin</span>
            </button>

            <button
              type="button"
              onClick={handlePullFromRencanaRealisasi}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Isi dari Rencana &amp; Realisasi</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor CSV</span>
            </button>

            <button
              type="button"
              onClick={onNavigateToRealHm}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition cursor-pointer"
            >
              <span>Buka Real HM</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleSaveAll}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-sm transition cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>
              Simpan Data ({dateInfo.displayShort})
              {dirtyUnits.size > 0 ? ` · ${dirtyUnits.size} diubah` : ''}
            </span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Spreadsheet View */}
      {viewMode === 'table' ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 flex-wrap text-xs">
            <div className="flex items-center gap-2 text-slate-600">
              <span>Tanggal Aktif:</span>
              <strong className="text-slate-900 font-black">{dateInfo.displayFull}</strong>
              <span aria-hidden="true" className="text-slate-300">|</span>
              <span>Total Real HM:</span>
              <strong className="text-emerald-700 font-aptos-narrow font-black">
                {totals.totalRealHm.toFixed(1)} HM
              </strong>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">
              Geser horizontal untuk melihat seluruh kolom spreadsheet
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-max min-w-full border-collapse text-[11px]">
              <thead>
                <tr className="text-center font-black select-none">
                  <th
                    rowSpan={3}
                    className="sticky left-0 z-20 bg-white border border-slate-400 px-3 py-2 text-slate-900 min-w-[90px] shadow-[2px_0_4px_rgba(0,0,0,0.05)]"
                  >
                    UNIT
                  </th>
                  <th colSpan={5} className="bg-white border border-slate-400 px-2 py-1.5 text-slate-900">
                    SHIFT SIANG
                  </th>
                  <th colSpan={7} className="bg-white border border-slate-400 px-2 py-1.5 text-slate-900">
                    SHIFT MALAM
                  </th>
                  <th colSpan={2} rowSpan={2} className="bg-[#FEF08A] border border-slate-400 px-2 py-1.5 text-slate-900">
                    HM SIANG
                  </th>
                  <th colSpan={2} rowSpan={2} className="bg-[#CFFAFE] border border-slate-400 px-2 py-1.5 text-slate-900">
                    HM MALAM REG
                  </th>
                  <th colSpan={2} rowSpan={2} className="bg-white border border-slate-400 px-2 py-1.5 text-slate-900">
                    HM MALAM FCG
                  </th>
                  <th colSpan={4} className="bg-[#FACC15] border border-slate-400 px-2 py-1 text-slate-900">
                    JAM APLIKASI
                  </th>
                  <th rowSpan={3} className="bg-[#FEF08A] border border-slate-400 px-3 py-2 text-slate-900 min-w-[100px]">
                    KET SIANG
                  </th>
                  <th rowSpan={3} className="bg-[#CFFAFE] border border-slate-400 px-3 py-2 text-slate-900 min-w-[100px]">
                    KET MALAM
                  </th>
                  <th rowSpan={3} className="bg-[#00B0F0] border border-slate-400 px-3 py-2 text-slate-950 min-w-[104px]">
                    Posisi unit siang
                  </th>
                  <th rowSpan={3} className="bg-[#00B0F0] border border-slate-400 px-3 py-2 text-slate-950 min-w-[104px]">
                    Posisi unit malam
                  </th>
                </tr>

                <tr className="text-center font-bold select-none">
                  <th colSpan={2} className="bg-white border border-slate-400 px-2 py-1 text-slate-900">REGULAR</th>
                  <th colSpan={3} className="bg-white border border-slate-400 px-2 py-1 text-slate-900">Nama Personel</th>
                  <th colSpan={2} className="bg-white border border-slate-400 px-2 py-1 text-slate-900">REGULAR</th>
                  <th colSpan={2} className="bg-white border border-slate-400 px-2 py-1 text-slate-900">FORCING</th>
                  <th colSpan={3} className="bg-white border border-slate-400 px-2 py-1 text-slate-900">Nama Personel</th>
                  <th colSpan={2} className="bg-[#FACC15] border border-slate-400 px-2 py-1 text-slate-900">SIANG</th>
                  <th colSpan={2} className="bg-[#FACC15] border border-slate-400 px-2 py-1 text-slate-900">MALAM</th>
                </tr>

                <tr className="text-center font-bold select-none">
                  <th className="bg-white border border-slate-400 px-2 py-1 text-rose-600 min-w-[68px]">RCN</th>
                  <th className="bg-white border border-slate-400 px-2 py-1 text-blue-700 min-w-[68px]">REAL</th>
                  <th className="bg-white border border-slate-400 px-2 py-1 text-blue-700 min-w-[96px]">Driver</th>
                  <th className="bg-white border border-slate-400 px-2 py-1 text-blue-700 min-w-[90px]">Helper 1</th>
                  <th className="bg-white border border-slate-400 px-2 py-1 text-blue-700 min-w-[90px]">Helper 2</th>

                  <th className="bg-white border border-slate-400 px-2 py-1 text-rose-600 min-w-[70px]">RENCANA</th>
                  <th className="bg-white border border-slate-400 px-2 py-1 text-blue-700 min-w-[68px]">REAL</th>
                  <th className="bg-white border border-slate-400 px-2 py-1 text-rose-600 min-w-[70px]">RENCANA</th>
                  <th className="bg-white border border-slate-400 px-2 py-1 text-blue-700 min-w-[68px]">REAL</th>
                  <th className="bg-white border border-slate-400 px-2 py-1 text-blue-700 min-w-[96px]">Driver</th>
                  <th className="bg-white border border-slate-400 px-2 py-1 text-blue-700 min-w-[90px]">Helper 1</th>
                  <th className="bg-white border border-slate-400 px-2 py-1 text-blue-700 min-w-[90px]">Helper 2</th>

                  <th className="bg-[#FEF08A] border border-slate-400 px-2 py-1 text-rose-600 min-w-[70px]">AWAL</th>
                  <th className="bg-[#FEF08A] border border-slate-400 px-2 py-1 text-slate-900 min-w-[70px]">AKHIR</th>
                  <th className="bg-[#CFFAFE] border border-slate-400 px-2 py-1 text-rose-600 min-w-[70px]">AWAL</th>
                  <th className="bg-[#CFFAFE] border border-slate-400 px-2 py-1 text-slate-900 min-w-[70px]">AKHIR</th>
                  <th className="bg-white border border-slate-400 px-2 py-1 text-rose-600 min-w-[70px]">AWAL</th>
                  <th className="bg-white border border-slate-400 px-2 py-1 text-slate-900 min-w-[70px]">AKHIR</th>

                  <th className="bg-[#FACC15] border border-slate-400 px-2 py-1 text-rose-600 min-w-[64px]">START</th>
                  <th className="bg-[#FACC15] border border-slate-400 px-2 py-1 text-slate-900 min-w-[64px]">FINISH</th>
                  <th className="bg-[#FACC15] border border-slate-400 px-2 py-1 text-rose-600 min-w-[64px]">START</th>
                  <th className="bg-[#FACC15] border border-slate-400 px-2 py-1 text-slate-900 min-w-[64px]">FINISH</th>
                </tr>
              </thead>

              <tbody>
                {rowsArray.map((row) => {
                  const siangBadHm = isHmInvalidOrder(row.hmSiangAwal, row.hmSiangAkhir);
                  const malamRegBadHm = isHmInvalidOrder(row.hmMalamRegAwal, row.hmMalamRegAkhir);
                  const malamFcgBadHm = isHmInvalidOrder(row.hmMalamFcgAwal, row.hmMalamFcgAkhir);
                  const isDirty = dirtyUnits.has(row.unitCode);

                  return (
                    <tr key={row.unitCode} className="hover:brightness-[0.98] transition">
                      <td
                        className={`sticky left-0 z-10 border border-slate-300 px-3 py-1.5 font-black text-rose-600 whitespace-nowrap shadow-[2px_0_4px_rgba(0,0,0,0.04)] ${
                          isDirty ? 'bg-orange-50' : 'bg-white'
                        }`}
                      >
                        {row.unitDisplay || formatSheetUnitDisplay(row.unitCode)}
                      </td>

                      {/* SHIFT SIANG */}
                      <td className="bg-[#FEF9C3]/85 border border-slate-300 p-0">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={formatNumVal(row.siangRegRcn)}
                          onChange={(e) => handleNumberChange(row.unitCode, 'siangRegRcn', e.target.value)}
                          className="w-full px-1.5 py-1.5 text-right font-aptos-narrow bg-transparent text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-orange-500"
                        />
                      </td>
                      <td className="bg-[#FEF9C3]/85 border border-slate-300 p-0">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={formatNumVal(row.siangRegReal)}
                          onChange={(e) => handleNumberChange(row.unitCode, 'siangRegReal', e.target.value)}
                          className="w-full px-1.5 py-1.5 text-right font-aptos-narrow bg-transparent text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-orange-500"
                        />
                      </td>
                      <td className="bg-[#FEF9C3]/85 border border-slate-300 p-0">
                        <input
                          type="text"
                          list="hm-driver-options"
                          value={row.siangDriver}
                          onChange={(e) => updateCell(row.unitCode, 'siangDriver', e.target.value.toUpperCase())}
                          className="w-full px-1.5 py-1.5 bg-transparent text-slate-900 uppercase focus:bg-white focus:outline-none focus:ring-1 focus:ring-orange-500"
                        />
                      </td>
                      <td className="bg-[#FEF9C3]/85 border border-slate-300 p-0">
                        <input
                          type="text"
                          value={row.siangHelper1}
                          onChange={(e) => updateCell(row.unitCode, 'siangHelper1', e.target.value.toUpperCase())}
                          className="w-full px-1.5 py-1.5 bg-transparent text-slate-900 uppercase focus:bg-white focus:outline-none focus:ring-1 focus:ring-orange-500"
                        />
                      </td>
                      <td className="bg-[#FEF9C3]/85 border border-slate-300 p-0">
                        <input
                          type="text"
                          value={row.siangHelper2}
                          onChange={(e) => updateCell(row.unitCode, 'siangHelper2', e.target.value.toUpperCase())}
                          className="w-full px-1.5 py-1.5 bg-transparent text-slate-900 uppercase focus:bg-white focus:outline-none focus:ring-1 focus:ring-orange-500"
                        />
                      </td>

                      {/* SHIFT MALAM */}
                      <td className="bg-[#E0F2FE]/85 border border-slate-300 p-0">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={formatNumVal(row.malamRegRcn)}
                          onChange={(e) => handleNumberChange(row.unitCode, 'malamRegRcn', e.target.value)}
                          className="w-full px-1.5 py-1.5 text-right font-aptos-narrow bg-transparent text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                        />
                      </td>
                      <td className="bg-[#E0F2FE]/85 border border-slate-300 p-0">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={formatNumVal(row.malamRegReal)}
                          onChange={(e) => handleNumberChange(row.unitCode, 'malamRegReal', e.target.value)}
                          className="w-full px-1.5 py-1.5 text-right font-aptos-narrow bg-transparent text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                        />
                      </td>
                      <td className="bg-[#E0F2FE]/85 border border-slate-300 p-0">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={formatNumVal(row.malamFcgRcn)}
                          onChange={(e) => handleNumberChange(row.unitCode, 'malamFcgRcn', e.target.value)}
                          className="w-full px-1.5 py-1.5 text-right font-aptos-narrow bg-transparent text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                        />
                      </td>
                      <td className="bg-[#E0F2FE]/85 border border-slate-300 p-0">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={formatNumVal(row.malamFcgReal)}
                          onChange={(e) => handleNumberChange(row.unitCode, 'malamFcgReal', e.target.value)}
                          className="w-full px-1.5 py-1.5 text-right font-aptos-narrow bg-transparent text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                        />
                      </td>
                      <td className="bg-[#E0F2FE]/85 border border-slate-300 p-0">
                        <input
                          type="text"
                          list="hm-driver-options"
                          value={row.malamDriver}
                          onChange={(e) => updateCell(row.unitCode, 'malamDriver', e.target.value.toUpperCase())}
                          className="w-full px-1.5 py-1.5 bg-transparent text-slate-900 uppercase focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                        />
                      </td>
                      <td className="bg-[#E0F2FE]/85 border border-slate-300 p-0">
                        <input
                          type="text"
                          value={row.malamHelper1}
                          onChange={(e) => updateCell(row.unitCode, 'malamHelper1', e.target.value.toUpperCase())}
                          className="w-full px-1.5 py-1.5 bg-transparent text-slate-900 uppercase focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                        />
                      </td>
                      <td className="bg-[#E0F2FE]/85 border border-slate-300 p-0">
                        <input
                          type="text"
                          value={row.malamHelper2}
                          onChange={(e) => updateCell(row.unitCode, 'malamHelper2', e.target.value.toUpperCase())}
                          className="w-full px-1.5 py-1.5 bg-transparent text-slate-900 uppercase focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                        />
                      </td>

                      {/* HM SIANG */}
                      <td className="bg-[#FEF9C3]/85 border border-slate-300 p-0">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          value={formatOptHm(row.hmSiangAwal)}
                          onChange={(e) => handleOptionalHmChange(row.unitCode, 'hmSiangAwal', e.target.value)}
                          className="w-full px-1.5 py-1.5 text-right font-aptos-narrow bg-transparent text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-orange-500"
                        />
                      </td>
                      <td className={`border border-slate-300 p-0 ${siangBadHm ? 'bg-rose-100' : 'bg-[#FEF9C3]/85'}`}>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          value={formatOptHm(row.hmSiangAkhir)}
                          onChange={(e) => handleOptionalHmChange(row.unitCode, 'hmSiangAkhir', e.target.value)}
                          className="w-full px-1.5 py-1.5 text-right font-aptos-narrow bg-transparent text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-orange-500"
                        />
                      </td>

                      {/* HM MALAM REG */}
                      <td className="bg-[#E0F2FE]/85 border border-slate-300 p-0">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          value={formatOptHm(row.hmMalamRegAwal)}
                          onChange={(e) => handleOptionalHmChange(row.unitCode, 'hmMalamRegAwal', e.target.value)}
                          className="w-full px-1.5 py-1.5 text-right font-aptos-narrow bg-transparent text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                        />
                      </td>
                      <td className={`border border-slate-300 p-0 ${malamRegBadHm ? 'bg-rose-100' : 'bg-[#E0F2FE]/85'}`}>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          value={formatOptHm(row.hmMalamRegAkhir)}
                          onChange={(e) => handleOptionalHmChange(row.unitCode, 'hmMalamRegAkhir', e.target.value)}
                          className="w-full px-1.5 py-1.5 text-right font-aptos-narrow bg-transparent text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                        />
                      </td>

                      {/* HM MALAM FCG */}
                      <td className="bg-white border border-slate-300 p-0">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          value={formatOptHm(row.hmMalamFcgAwal)}
                          onChange={(e) => handleOptionalHmChange(row.unitCode, 'hmMalamFcgAwal', e.target.value)}
                          className="w-full px-1.5 py-1.5 text-right font-aptos-narrow bg-transparent text-slate-900 focus:bg-slate-50 focus:outline-none focus:ring-1 focus:ring-orange-500"
                        />
                      </td>
                      <td className={`border border-slate-300 p-0 ${malamFcgBadHm ? 'bg-rose-100' : 'bg-white'}`}>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          value={formatOptHm(row.hmMalamFcgAkhir)}
                          onChange={(e) => handleOptionalHmChange(row.unitCode, 'hmMalamFcgAkhir', e.target.value)}
                          className="w-full px-1.5 py-1.5 text-right font-aptos-narrow bg-transparent text-slate-900 focus:bg-slate-50 focus:outline-none focus:ring-1 focus:ring-orange-500"
                        />
                      </td>

                      {/* JAM APLIKASI SIANG & MALAM */}
                      <td className="bg-white border border-slate-300 p-0">
                        <input
                          type="text"
                          placeholder="07:05"
                          value={row.jamSiangStart}
                          onChange={(e) => updateCell(row.unitCode, 'jamSiangStart', e.target.value)}
                          className="w-full px-1.5 py-1.5 text-center font-aptos-narrow bg-transparent text-slate-900 focus:bg-amber-50 focus:outline-none focus:ring-1 focus:ring-orange-500"
                        />
                      </td>
                      <td className="bg-white border border-slate-300 p-0">
                        <input
                          type="text"
                          placeholder="11:13"
                          value={row.jamSiangFinish}
                          onChange={(e) => updateCell(row.unitCode, 'jamSiangFinish', e.target.value)}
                          className="w-full px-1.5 py-1.5 text-center font-aptos-narrow bg-transparent text-slate-900 focus:bg-amber-50 focus:outline-none focus:ring-1 focus:ring-orange-500"
                        />
                      </td>
                      <td className="bg-white border border-slate-300 p-0">
                        <input
                          type="text"
                          placeholder="18:00"
                          value={row.jamMalamStart}
                          onChange={(e) => updateCell(row.unitCode, 'jamMalamStart', e.target.value)}
                          className="w-full px-1.5 py-1.5 text-center font-aptos-narrow bg-transparent text-slate-900 focus:bg-sky-50 focus:outline-none focus:ring-1 focus:ring-sky-500"
                        />
                      </td>
                      <td className="bg-white border border-slate-300 p-0">
                        <input
                          type="text"
                          placeholder="22:00"
                          value={row.jamMalamFinish}
                          onChange={(e) => updateCell(row.unitCode, 'jamMalamFinish', e.target.value)}
                          className="w-full px-1.5 py-1.5 text-center font-aptos-narrow bg-transparent text-slate-900 focus:bg-sky-50 focus:outline-none focus:ring-1 focus:ring-sky-500"
                        />
                      </td>

                      {/* KET */}
                      <td className="bg-[#FEF9C3]/85 border border-slate-300 p-0">
                        <input
                          type="text"
                          list="hm-ket-options"
                          value={row.ketSiang}
                          onChange={(e) => updateCell(row.unitCode, 'ketSiang', e.target.value.toUpperCase())}
                          className="w-full px-2 py-1.5 bg-transparent text-slate-900 uppercase focus:bg-white focus:outline-none focus:ring-1 focus:ring-orange-500"
                        />
                      </td>
                      <td className="bg-[#E0F2FE]/85 border border-slate-300 p-0">
                        <input
                          type="text"
                          list="hm-ket-options"
                          value={row.ketMalam}
                          onChange={(e) => updateCell(row.unitCode, 'ketMalam', e.target.value.toUpperCase())}
                          className="w-full px-2 py-1.5 bg-transparent text-slate-900 uppercase focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                        />
                      </td>

                      {/* POSISI */}
                      <td className="bg-[#DCFCE7]/90 border border-slate-300 p-0">
                        <input
                          type="text"
                          list="hm-posisi-options"
                          value={row.posisiSiang}
                          onChange={(e) => updateCell(row.unitCode, 'posisiSiang', e.target.value.toUpperCase())}
                          className="w-full px-2 py-1.5 bg-transparent text-slate-900 uppercase focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </td>
                      <td className="bg-[#DCFCE7]/90 border border-slate-300 p-0">
                        <input
                          type="text"
                          list="hm-posisi-options"
                          value={row.posisiMalam}
                          onChange={(e) => updateCell(row.unitCode, 'posisiMalam', e.target.value.toUpperCase())}
                          className="w-full px-2 py-1.5 bg-transparent text-slate-900 uppercase focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>

              <tfoot>
                <tr className="font-black text-slate-900 bg-slate-100 border-t-2 border-slate-400">
                  <td className="sticky left-0 z-10 bg-slate-100 border border-slate-400 px-3 py-2 text-slate-900 shadow-[2px_0_4px_rgba(0,0,0,0.05)]">
                    TOTAL
                  </td>
                  <td className="bg-[#FEF08A] border border-slate-400 px-2 py-2 text-right font-aptos-narrow">
                    {formatTotal(totals.siangRegRcn)}
                  </td>
                  <td className="bg-[#FEF08A] border border-slate-400 px-2 py-2 text-right font-aptos-narrow">
                    {formatTotal(totals.siangRegReal)}
                  </td>
                  <td colSpan={3} className="bg-white border border-slate-400 px-2 py-2" />
                  <td className="bg-[#CFFAFE] border border-slate-400 px-2 py-2 text-right font-aptos-narrow">
                    {formatTotal(totals.malamRegRcn)}
                  </td>
                  <td className="bg-[#CFFAFE] border border-slate-400 px-2 py-2 text-right font-aptos-narrow">
                    {formatTotal(totals.malamRegReal)}
                  </td>
                  <td className="bg-[#CFFAFE] border border-slate-400 px-2 py-2 text-right font-aptos-narrow">
                    {formatTotal(totals.malamFcgRcn)}
                  </td>
                  <td className="bg-[#CFFAFE] border border-slate-400 px-2 py-2 text-right font-aptos-narrow">
                    {formatTotal(totals.malamFcgReal)}
                  </td>
                  <td colSpan={3} className="bg-white border border-slate-400 px-2 py-2" />
                  <td colSpan={6} className="border border-slate-400 px-3 py-2 text-center font-aptos-narrow text-emerald-800 bg-emerald-50">
                    Real HM: {totals.totalRealHm.toFixed(1)} HM
                  </td>
                  <td colSpan={4} className="bg-white border border-slate-400 px-2 py-2" />
                  <td colSpan={4} className="bg-slate-100 border border-slate-400 px-2 py-2" />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      ) : (
        /* Mobile Card Input Mode */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rowsArray.map((row) => {
            const totalsRow = getRecordRealHmTotals(row);
            const hasSavedDoc = hmRecords.some((r) => r.id === row.id);

            return (
              <div key={row.unitCode} className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                  <div>
                    <div className="text-base font-black text-rose-600">
                      {row.unitDisplay || formatSheetUnitDisplay(row.unitCode)}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {dateInfo.displayShort} · Total Real HM:{' '}
                      <strong className="text-emerald-700 font-aptos-narrow">
                        {totalsRow.totalHm.toFixed(1)} HM
                      </strong>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {hasSavedDoc && (
                      <button
                        type="button"
                        onClick={() => onDeleteHmRecord(row.id)}
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        title="Hapus"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onSaveHmRecords([
                          {
                            ...row,
                            id: row.id || makeHmRecordId(dateInfo.ddmmyyyy, row.unitCode),
                            tanggal: dateInfo.ddmmyyyy,
                            monthKey: dateInfo.monthKey,
                            unitDisplay: formatSheetUnitDisplay(row.unitCode),
                          },
                        ]);
                        setDirtyUnits((prev) => {
                          const next = new Set(prev);
                          next.delete(row.unitCode);
                          return next;
                        });
                        showToast(`Data HM unit ${row.unitDisplay || row.unitCode} disimpan.`);
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition cursor-pointer"
                    >
                      Simpan
                    </button>
                  </div>
                </div>

                {/* Shift Siang */}
                <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/80 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-black text-slate-800">
                    <span>SHIFT SIANG</span>
                    <span className="font-aptos-narrow text-emerald-800">Real: {totalsRow.hmSiang.toFixed(1)} HM</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">RCN (Ha)</label>
                      <input type="number" step="0.01" value={formatNumVal(row.siangRegRcn)} onChange={(e) => handleNumberChange(row.unitCode, 'siangRegRcn', e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 font-aptos-narrow text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">REAL (Ha)</label>
                      <input type="number" step="0.01" value={formatNumVal(row.siangRegReal)} onChange={(e) => handleNumberChange(row.unitCode, 'siangRegReal', e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 font-aptos-narrow text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">HM Awal</label>
                      <input type="number" step="0.1" value={formatOptHm(row.hmSiangAwal)} onChange={(e) => handleOptionalHmChange(row.unitCode, 'hmSiangAwal', e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 font-aptos-narrow text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">HM Akhir</label>
                      <input type="number" step="0.1" value={formatOptHm(row.hmSiangAkhir)} onChange={(e) => handleOptionalHmChange(row.unitCode, 'hmSiangAkhir', e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 font-aptos-narrow text-xs" />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Driver</label>
                      <input type="text" list="hm-driver-options" value={row.siangDriver} onChange={(e) => updateCell(row.unitCode, 'siangDriver', e.target.value.toUpperCase())} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 uppercase text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Helper 1</label>
                      <input type="text" value={row.siangHelper1} onChange={(e) => updateCell(row.unitCode, 'siangHelper1', e.target.value.toUpperCase())} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 uppercase text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Helper 2</label>
                      <input type="text" value={row.siangHelper2} onChange={(e) => updateCell(row.unitCode, 'siangHelper2', e.target.value.toUpperCase())} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 uppercase text-xs" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Jam Start</label>
                      <input type="text" placeholder="07:05" value={row.jamSiangStart} onChange={(e) => updateCell(row.unitCode, 'jamSiangStart', e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 font-aptos-narrow text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Jam Finish</label>
                      <input type="text" placeholder="11:13" value={row.jamSiangFinish} onChange={(e) => updateCell(row.unitCode, 'jamSiangFinish', e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 font-aptos-narrow text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Ket Siang</label>
                      <input type="text" list="hm-ket-options" value={row.ketSiang} onChange={(e) => updateCell(row.unitCode, 'ketSiang', e.target.value.toUpperCase())} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 uppercase text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Posisi</label>
                      <input type="text" list="hm-posisi-options" value={row.posisiSiang} onChange={(e) => updateCell(row.unitCode, 'posisiSiang', e.target.value.toUpperCase())} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 uppercase text-xs" />
                    </div>
                  </div>
                </div>

                {/* Shift Malam */}
                <div className="p-3.5 rounded-xl bg-sky-50/60 border border-sky-200/80 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-black text-slate-800">
                    <span>SHIFT MALAM (REG &amp; FORCING)</span>
                    <span className="font-aptos-narrow text-sky-800">
                      Real: {(totalsRow.hmMalamReg + totalsRow.hmMalamFcg).toFixed(1)} HM
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Reg Rcn</label>
                      <input type="number" step="0.01" value={formatNumVal(row.malamRegRcn)} onChange={(e) => handleNumberChange(row.unitCode, 'malamRegRcn', e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 font-aptos-narrow text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Reg Real</label>
                      <input type="number" step="0.01" value={formatNumVal(row.malamRegReal)} onChange={(e) => handleNumberChange(row.unitCode, 'malamRegReal', e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 font-aptos-narrow text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Fcg Rcn</label>
                      <input type="number" step="0.01" value={formatNumVal(row.malamFcgRcn)} onChange={(e) => handleNumberChange(row.unitCode, 'malamFcgRcn', e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 font-aptos-narrow text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Fcg Real</label>
                      <input type="number" step="0.01" value={formatNumVal(row.malamFcgReal)} onChange={(e) => handleNumberChange(row.unitCode, 'malamFcgReal', e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 font-aptos-narrow text-xs" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">HM Reg Awal</label>
                      <input type="number" step="0.1" value={formatOptHm(row.hmMalamRegAwal)} onChange={(e) => handleOptionalHmChange(row.unitCode, 'hmMalamRegAwal', e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 font-aptos-narrow text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">HM Reg Akhir</label>
                      <input type="number" step="0.1" value={formatOptHm(row.hmMalamRegAkhir)} onChange={(e) => handleOptionalHmChange(row.unitCode, 'hmMalamRegAkhir', e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 font-aptos-narrow text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">HM Fcg Awal</label>
                      <input type="number" step="0.1" value={formatOptHm(row.hmMalamFcgAwal)} onChange={(e) => handleOptionalHmChange(row.unitCode, 'hmMalamFcgAwal', e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 font-aptos-narrow text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">HM Fcg Akhir</label>
                      <input type="number" step="0.1" value={formatOptHm(row.hmMalamFcgAkhir)} onChange={(e) => handleOptionalHmChange(row.unitCode, 'hmMalamFcgAkhir', e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 font-aptos-narrow text-xs" />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Driver</label>
                      <input type="text" list="hm-driver-options" value={row.malamDriver} onChange={(e) => updateCell(row.unitCode, 'malamDriver', e.target.value.toUpperCase())} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 uppercase text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Helper 1</label>
                      <input type="text" value={row.malamHelper1} onChange={(e) => updateCell(row.unitCode, 'malamHelper1', e.target.value.toUpperCase())} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 uppercase text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Helper 2</label>
                      <input type="text" value={row.malamHelper2} onChange={(e) => updateCell(row.unitCode, 'malamHelper2', e.target.value.toUpperCase())} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 uppercase text-xs" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Jam Start</label>
                      <input type="text" placeholder="18:00" value={row.jamMalamStart} onChange={(e) => updateCell(row.unitCode, 'jamMalamStart', e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 font-aptos-narrow text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Jam Finish</label>
                      <input type="text" placeholder="22:00" value={row.jamMalamFinish} onChange={(e) => updateCell(row.unitCode, 'jamMalamFinish', e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 font-aptos-narrow text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Ket Malam</label>
                      <input type="text" list="hm-ket-options" value={row.ketMalam} onChange={(e) => updateCell(row.unitCode, 'ketMalam', e.target.value.toUpperCase())} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 uppercase text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Posisi</label>
                      <input type="text" list="hm-posisi-options" value={row.posisiMalam} onChange={(e) => updateCell(row.unitCode, 'posisiMalam', e.target.value.toUpperCase())} className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 uppercase text-xs" />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {rowsArray.some(
        (r) =>
          isHmInvalidOrder(r.hmSiangAwal, r.hmSiangAkhir) ||
          isHmInvalidOrder(r.hmMalamRegAwal, r.hmMalamRegAkhir) ||
          isHmInvalidOrder(r.hmMalamFcgAwal, r.hmMalamFcgAkhir)
      ) && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>Perhatian: Terdapat nilai HM Akhir yang lebih kecil dari HM Awal (sel berwarna merah).</span>
        </div>
      )}
    </div>
  );
};
