import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  DriverWorkReport,
  DriverActivityTimeEntry,
  DriverDamageRow,
  Unit,
  Driver,
  Operator,
} from '../types';
import { MASTER_AKTIVITAS } from '../data/mockData';
import { MASTER_LOKASI } from '../data/masterLokasi';
import { ddmmyyyyToIso, isoToDdmmyyyy, parseDateToInfo } from '../utils/dateUtils';
import {
  Printer,
  Download,
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Clock,
  Check,
  RotateCcw,
  Edit3,
  Copy,
  Eraser,
  X,
} from 'lucide-react';

interface LaporanDriverViewProps {
  reports: DriverWorkReport[];
  units: Unit[];
  drivers: Driver[];
  operators: Operator[];
  selectedDate: string;
  currentUserName?: string;
  onSaveReport: (report: DriverWorkReport, isNew: boolean) => void;
  onDeleteReport: (id: string) => void;
}

interface ActivityDef {
  key: string;
  no: string;
  label: string;
  isOffTime?: boolean;
}

const ACTIVITY_DEFS: ActivityDef[] = [
  { key: 'cek-unit', no: '1', label: 'Cek Unit' },
  { key: 'start-stop', no: '2', label: 'Start - Stop mesin' },
  { key: 'transportasi', no: '3', label: 'Transportasi' },
  { key: 'prepare-lokasi', no: '4', label: 'Prepare di lokasi' },
  { key: 'isi-bahan', no: '5', label: 'Isi / ambil bahan' },
  { key: 'aplikasi', no: '6', label: 'Apliks. Forc-Reg-s' },
  { key: 'transportasi-pindah', no: '7', label: 'Transportasi pindah lok' },
  { key: 'perawatan-intern', no: '8', label: 'Perawatan Intern' },
  { key: 'break-down', no: '9', label: 'Break Down' },
  { key: 'tunggu-hujan', no: '10', label: 'Tunggu Hujan' },
  { key: 'tunggu-pndkng', no: '11', label: 'Tunggu Pndkng' },
  { key: 'off-no-rencana', no: '', label: 'Tidak ada rencana', isOffTime: true },
  { key: 'off-no-pendukung', no: '', label: 'Tidak ada pendukung', isOffTime: true },
  { key: 'off-no-bahan', no: '', label: 'Tidak ada bahan', isOffTime: true },
  { key: 'off-no-personil', no: '', label: 'Tidak ada Personil', isOffTime: true },
  { key: 'off-repair', no: '', label: 'Repair & Maintenance', isOffTime: true },
];

const HOUR_LABELS_SIANG = ['06', '07', '08', '09', '10', '11', '12', '01', '02', '03', '04', '05'];
const HOUR_LABELS_MALAM = ['18', '19', '20', '21', '22', '23', '24', '01', '02', '03', '04', '05'];
const MINUTE_TICKS = ['00', '15', '30', '45'];

interface ChecklistItemDef {
  id: string;
  label: string;
}

const ENGINE_LEFT: ChecklistItemDef[] = [
  { id: '01', label: '01. Permukaan oli engine' },
  { id: '02', label: '02. Permukaan oli PTO' },
  { id: '03', label: '03. Permukaan air radiator' },
];
const ENGINE_RIGHT: ChecklistItemDef[] = [
  { id: '04', label: '04. Air Accu / kabel accu' },
  { id: '05', label: '05. Volume solar (BBM)' },
  { id: '06', label: '06. Bocor oli engine / PTO' },
];

const HYDRAULIC_LEFT: ChecklistItemDef[] = [
  { id: '07', label: '07. Permukaan oli hidrolik' },
  { id: '08', label: '08. Bocor oli pompa GD' },
  { id: '09', label: '09. Bocor oli pompa spray' },
  { id: '10', label: '10. Bocor oli motor GD' },
];
const HYDRAULIC_RIGHT: ChecklistItemDef[] = [
  { id: '11', label: '11. Bocor oli motor spray' },
  { id: '12', label: '12. Bocor oli pompa Van' },
  { id: '13', label: '13. Bocor oli directional' },
  { id: '14', label: '14. Selang fitting rod hidrolik' },
  { id: '15', label: '15. Kecpt kelinci / kura-kura' },
];

const TRANS_COL1: ChecklistItemDef[] = [
  { id: '16', label: '16. Permukaan oli transmisi' },
  { id: '17', label: '17. Bocor oli transmisi' },
  { id: '18', label: '18. Bocor oli gardan D / T / B' },
];
const TRANS_COL2: ChecklistItemDef[] = [
  { id: '19', label: '19. Bocor oli roda D / T / B ( ka - ki )' },
  { id: '20', label: '20. Baut joint kopel depan' },
  { id: '21', label: '21. Baut joint kopel tengah' },
];
const TRANS_COL3: ChecklistItemDef[] = [
  { id: '22', label: '22. Ban & baut roda depan ka - ki' },
  { id: '23', label: '23. Ban & baut roda tengah ka - ki' },
  { id: '24', label: '24. Ban & baut roda belakang ka - ki' },
];

const ELEKTRIK_LEFT: ChecklistItemDef[] = [
  { id: '25', label: '25. Indikator keselamatan' },
  { id: '26', label: '26. Lampu DC / AC' },
  { id: '27', label: '27. Alarm Pressure air dan gas' },
];
const ELEKTRIK_RIGHT: ChecklistItemDef[] = [
  { id: '28', label: '28. Klakson' },
  { id: '29', label: '29. Sarana pendingin (AC)' },
  { id: '30', label: '30. Battery (Accu)' },
];

const SPRAY_LEFT: ChecklistItemDef[] = [
  { id: '31', label: '31. Keseragaman nozzle' },
  { id: '32', label: '32. Kondisi stick forcing' },
  { id: '33', label: '33. Bocor pompa air (goldpump)' },
];
const SPRAY_RIGHT: ChecklistItemDef[] = [
  { id: '34', label: '34. Oli pompa air (goldpump)' },
  { id: '35', label: '35. Stainer Atas / Tngh / Bwh' },
  { id: '36', label: '36. Regulator ethylene' },
];

const ALL_CHECKLIST_IDS = Array.from({ length: 36 }, (_, i) => String(i + 1).padStart(2, '0'));

const extractUnitDigits = (unitCode: string): string => {
  const nums = unitCode.replace(/\D/g, '');
  if (!nums) return '';
  return nums.padStart(3, '0').slice(-3);
};

const createEmptyChecklist = (): Record<string, '0' | '1' | ''> => {
  const map: Record<string, '0' | '1' | ''> = {};
  ALL_CHECKLIST_IDS.forEach((id) => {
    map[id] = '';
  });
  return map;
};

const createEmptyActivityTimes = (): DriverActivityTimeEntry[] =>
  ACTIVITY_DEFS.map((def) => ({
    key: def.key,
    slots: [],
    totalJam: 0,
  }));

const createDefaultReport = (
  units: Unit[],
  drivers: Driver[],
  selectedDate: string,
  currentUserName?: string
): DriverWorkReport => {
  const defaultUnit = units[0];
  const unitCode = defaultUnit?.code || 'BSC 05';
  const matchedDriver = defaultUnit?.driver || drivers[0]?.name || 'A Rizal';
  const dateInfo = parseDateToInfo(selectedDate);
  const newId = `drv-rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  return {
    id: newId,
    driverName: matchedDriver,
    unitCode,
    unitDigits: extractUnitDigits(unitCode),
    shiftType: 'Siang',
    kasieName: '',
    tugasOperasi: '',
    lokasiKerja: '',
    tanggal: dateInfo.ddmmyyyy,
    monthKey: dateInfo.monthKey,
    activityTimes: createEmptyActivityTimes(),
    totalJam: 0,
    hmAwal: '',
    hmAkhir: '',
    bbmSolar: '',
    oliMesin: '',
    oliPto: '',
    oliTransmisi: '',
    oliAxle: '',
    oliHidrolik: '',
    oliPompaAir: '',
    grease: '',
    pressureGroundDrive: '',
    pressureSpray: '',
    pressureVane: '',
    catatanPerbaikan1: '',
    catatanPerbaikan2: '',
    tindakanOffTime: '',
    kabagName: '',
    kasieApprovalName: '',
    adminName: currentUserName || '',
    dibuatTanggal: dateInfo.ddmmyyyy,
    driverSignName: matchedDriver,
    checklist: createEmptyChecklist(),
    damageRows: [
      { id: 'dmg-row-1', jenisKerusakan: '', gejalaAwal: '', penyebab: '' },
      { id: 'dmg-row-2', jenisKerusakan: '', gejalaAwal: '', penyebab: '' },
      { id: 'dmg-row-3', jenisKerusakan: '', gejalaAwal: '', penyebab: '' },
    ],
    tindakanDiambil: '',
    diperiksaKasieName: '',
    createdAt: new Date().toISOString(),
  };
};

const normalizeReportForForm = (rep: DriverWorkReport): DriverWorkReport => {
  const existingMap = new Map((rep.activityTimes || []).map((a) => [a.key, a]));
  const mergedActivities: DriverActivityTimeEntry[] = ACTIVITY_DEFS.map((def) => {
    const found = existingMap.get(def.key);
    const slots = Array.isArray(found?.slots) ? found!.slots : [];
    const totalJam = Number((slots.length * 0.25).toFixed(2));
    return {
      key: def.key,
      slots,
      totalJam,
    };
  });

  const mergedChecklist: Record<string, '0' | '1' | ''> = createEmptyChecklist();
  ALL_CHECKLIST_IDS.forEach((id) => {
    const val = rep.checklist?.[id];
    mergedChecklist[id] = val === '0' || val === '1' ? val : '';
  });

  const damageRows =
    rep.damageRows && rep.damageRows.length > 0
      ? rep.damageRows
      : [
          { id: 'dmg-row-1', jenisKerusakan: '', gejalaAwal: '', penyebab: '' },
          { id: 'dmg-row-2', jenisKerusakan: '', gejalaAwal: '', penyebab: '' },
        ];

  return {
    ...rep,
    unitDigits: rep.unitDigits ?? extractUnitDigits(rep.unitCode),
    activityTimes: mergedActivities,
    totalJam: Number(mergedActivities.reduce((acc, item) => acc + item.totalJam, 0).toFixed(2)),
    checklist: mergedChecklist,
    damageRows,
  };
};

const slotToTimeLabel = (slotIndex: number, shiftType: 'Siang' | 'Malam'): string => {
  const startHour = shiftType === 'Malam' ? 18 : 6;
  const totalMins = startHour * 60 + slotIndex * 15;
  const hh = Math.floor(totalMins / 60) % 24;
  const mm = totalMins % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
};

export const LaporanDriverView: React.FC<LaporanDriverViewProps> = ({
  reports,
  units,
  drivers,
  operators,
  selectedDate,
  currentUserName,
  onSaveReport,
  onDeleteReport,
}) => {
  const [form, setForm] = useState<DriverWorkReport>(() =>
    createDefaultReport(units, drivers, selectedDate, currentUserName)
  );
  const [editingReportId, setEditingReportId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DriverWorkReport | null>(null);

  // Quick range helper for mobile/tablet fast fill
  const [rangeActivityKey, setRangeActivityKey] = useState<string>('aplikasi');
  const [rangeStartSlot, setRangeStartSlot] = useState<number>(4); // +1h
  const [rangeEndSlot, setRangeEndSlot] = useState<number>(20); // +5h

  // Pointer drag state on 15-min time matrix
  const isPaintingRef = useRef(false);
  const paintModeRef = useRef<'add' | 'remove'>('add');
  const paintKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const stopPainting = () => {
      isPaintingRef.current = false;
      paintKeyRef.current = null;
    };
    window.addEventListener('pointerup', stopPainting);
    return () => window.removeEventListener('pointerup', stopPainting);
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const hourHeaders = form.shiftType === 'Malam' ? HOUR_LABELS_MALAM : HOUR_LABELS_SIANG;

  const checklistStats = useMemo(() => {
    let normalCount = 0;
    let deviationCount = 0;
    let emptyCount = 0;
    ALL_CHECKLIST_IDS.forEach((id) => {
      const val = form.checklist[id];
      if (val === '1') normalCount += 1;
      else if (val === '0') deviationCount += 1;
      else emptyCount += 1;
    });
    return { normalCount, deviationCount, emptyCount };
  }, [form.checklist]);

  const updateActivitySlots = (activityKey: string, nextSlots: number[]) => {
    const sorted = Array.from(new Set(nextSlots.filter((s) => s >= 0 && s <= 47))).sort((a, b) => a - b);
    setForm((prev) => {
      const updated = prev.activityTimes.map((entry) =>
        entry.key === activityKey
          ? {
              ...entry,
              slots: sorted,
              totalJam: Number((sorted.length * 0.25).toFixed(2)),
            }
          : entry
      );
      const grandTotal = Number(updated.reduce((acc, item) => acc + item.totalJam, 0).toFixed(2));
      return {
        ...prev,
        activityTimes: updated,
        totalJam: grandTotal,
      };
    });
  };

  const toggleSlot = (activityKey: string, slotIndex: number, forceMode?: 'add' | 'remove') => {
    const current = form.activityTimes.find((a) => a.key === activityKey)?.slots || [];
    const exists = current.includes(slotIndex);
    const mode = forceMode || (exists ? 'remove' : 'add');
    if (mode === 'add' && !exists) {
      updateActivitySlots(activityKey, [...current, slotIndex]);
    } else if (mode === 'remove' && exists) {
      updateActivitySlots(
        activityKey,
        current.filter((s) => s !== slotIndex)
      );
    }
  };

  const handleApplyRangeHelper = () => {
    const start = Math.min(rangeStartSlot, rangeEndSlot);
    const end = Math.max(rangeStartSlot, rangeEndSlot);
    const current = form.activityTimes.find((a) => a.key === rangeActivityKey)?.slots || [];
    const added: number[] = [];
    for (let s = start; s < end; s++) {
      added.push(s);
    }
    updateActivitySlots(rangeActivityKey, [...current, ...added]);
    showToast('Rentang waktu berhasil diarsir ke tabel kegiatan.');
  };

  const handleClearActivityRow = (activityKey: string) => {
    updateActivitySlots(activityKey, []);
  };

  const handleUnitSelect = (unitCode: string) => {
    const foundUnit = units.find((u) => u.code === unitCode);
    setForm((prev) => ({
      ...prev,
      unitCode,
      unitDigits: extractUnitDigits(unitCode),
      driverName: prev.driverName || foundUnit?.driver || '',
      driverSignName: prev.driverSignName || foundUnit?.driver || '',
    }));
  };

  const handleUnitDigitChange = (index: 0 | 1 | 2, char: string) => {
    const cleanChar = char.replace(/[^a-zA-Z0-9]/g, '').slice(-1).toUpperCase();
    const padded = (form.unitDigits || '   ').padEnd(3, ' ').slice(0, 3).split('');
    padded[index] = cleanChar || ' ';
    setForm((prev) => ({
      ...prev,
      unitDigits: padded.join('').trimEnd(),
    }));
  };

  const handleChecklistToggle = (itemId: string, value: '0' | '1') => {
    setForm((prev) => ({
      ...prev,
      checklist: {
        ...prev.checklist,
        [itemId]: prev.checklist[itemId] === value ? '' : value,
      },
    }));
  };

  const handleMarkAllNormal = () => {
    const next: Record<string, '0' | '1' | ''> = {};
    ALL_CHECKLIST_IDS.forEach((id) => {
      next[id] = '1';
    });
    setForm((prev) => ({ ...prev, checklist: next }));
    showToast('Semua 36 poin Daily Check List ditandai Normal (1).');
  };

  const handleResetChecklist = () => {
    setForm((prev) => ({ ...prev, checklist: createEmptyChecklist() }));
  };

  const handleDamageRowChange = (
    idx: number,
    field: keyof Omit<DriverDamageRow, 'id'>,
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      damageRows: prev.damageRows.map((row, i) => (i === idx ? { ...row, [field]: value } : row)),
    }));
  };

  const handleAddDamageRow = () => {
    if (form.damageRows.length >= 15) return;
    setForm((prev) => ({
      ...prev,
      damageRows: [
        ...prev.damageRows,
        {
          id: `dmg-row-${Date.now()}-${prev.damageRows.length + 1}`,
          jenisKerusakan: '',
          gejalaAwal: '',
          penyebab: '',
        },
      ],
    }));
  };

  const handleRemoveDamageRow = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      damageRows: prev.damageRows.filter((_, i) => i !== idx),
    }));
  };

  const handleNewBlankForm = () => {
    setForm(createDefaultReport(units, drivers, selectedDate, currentUserName));
    setEditingReportId(null);
    showToast('Formulir baru siap diisi.');
  };

  const handleLoadReport = (rep: DriverWorkReport) => {
    setForm(normalizeReportForForm(rep));
    setEditingReportId(rep.id);
    showToast(`Laporan ${rep.unitCode} (${rep.driverName}) dimuat ke formulir.`);
  };

  const handleDuplicateReport = (rep: DriverWorkReport) => {
    const normalized = normalizeReportForForm(rep);
    const dateInfo = parseDateToInfo(selectedDate);
    setForm({
      ...normalized,
      id: `drv-rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tanggal: dateInfo.ddmmyyyy,
      monthKey: dateInfo.monthKey,
      dibuatTanggal: dateInfo.ddmmyyyy,
      createdAt: new Date().toISOString(),
    });
    setEditingReportId(null);
    showToast('Isi laporan disalin ke dokumen baru (tanggal hari ini).');
  };

  const handleSubmitForm = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!form.driverName.trim()) {
      showToast('Mohon isi Nama Driver terlebih dahulu.');
      return;
    }
    if (!form.unitCode.trim()) {
      showToast('Mohon pilih Unit terlebih dahulu.');
      return;
    }
    const isNew = !editingReportId || !reports.some((r) => r.id === editingReportId);
    const dateInfo = parseDateToInfo(form.tanggal);
    const cleanPayload: DriverWorkReport = {
      ...form,
      driverName: form.driverName.trim(),
      unitCode: form.unitCode.trim(),
      tanggal: dateInfo.ddmmyyyy,
      monthKey: dateInfo.monthKey,
      driverSignName: form.driverSignName?.trim() || form.driverName.trim(),
      createdAt: form.createdAt || new Date().toISOString(),
    };
    onSaveReport(cleanPayload, isNew);
    setEditingReportId(cleanPayload.id);
    showToast(
      isNew
        ? 'Surat Perintah & Laporan Driver berhasil disimpan ke Cloud!'
        : 'Perubahan laporan Driver berhasil diperbarui!'
    );
  };

  const handleExportCSV = () => {
    const headers = [
      'ID',
      'Tanggal',
      'Unit',
      'Shift',
      'Driver',
      'Ka.Sie',
      'Tugas Operasi',
      'Lokasi Kerja',
      'Total Jam',
      'HM Awal',
      'HM Akhir',
      'BBM Solar (L)',
      'Check Normal (1)',
      'Penyimpangan (0)',
      'Tindakan Diambil',
    ];
    const rows = reports.map((r) => {
      const normalCnt = ALL_CHECKLIST_IDS.filter((id) => r.checklist?.[id] === '1').length;
      const devCnt = ALL_CHECKLIST_IDS.filter((id) => r.checklist?.[id] === '0').length;
      return [
        r.id,
        r.tanggal,
        r.unitCode,
        r.shiftType,
        r.driverName,
        r.kasieName || '',
        r.tugasOperasi || '',
        r.lokasiKerja || '',
        r.totalJam,
        r.hmAwal || '',
        r.hmAkhir || '',
        r.bbmSolar || '',
        normalCnt,
        devCnt,
        (r.tindakanDiambil || '').replace(/\n/g, ' '),
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(',');
    });
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows].join('\n');
    const link = document.createElement('a');
    link.href = encodeURI(csvContent);
    link.download = `LPJ_Driver_Boom_Sprayer_${parseDateToInfo(selectedDate).ddmmyyyy}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Rekap LPJ & Check List Driver berhasil diekspor ke CSV.');
  };

  const renderChecklistRow = (item: ChecklistItemDef) => {
    const val = form.checklist[item.id] || '';
    return (
      <div
        key={item.id}
        className="flex items-center justify-between gap-1.5 py-1 px-1.5 border-b border-slate-200/80 last:border-b-0 hover:bg-slate-50/70"
      >
        <div className="flex items-center gap-1 shrink-0 print:gap-0.5">
          <button
            type="button"
            onClick={() => handleChecklistToggle(item.id, '0')}
            title="0 = Penyimpangan"
            className={`w-6 h-5 text-[11px] font-bold border rounded-xs transition cursor-pointer flex items-center justify-center ${
              val === '0'
                ? 'bg-rose-600 text-white border-rose-700 shadow-2xs'
                : 'bg-white text-slate-400 border-slate-400 hover:border-rose-400 hover:text-rose-600'
            }`}
          >
            0
          </button>
          <button
            type="button"
            onClick={() => handleChecklistToggle(item.id, '1')}
            title="1 = Normal"
            className={`w-6 h-5 text-[11px] font-bold border rounded-xs transition cursor-pointer flex items-center justify-center ${
              val === '1'
                ? 'bg-emerald-600 text-white border-emerald-700 shadow-2xs'
                : 'bg-white text-slate-400 border-slate-400 hover:border-emerald-500 hover:text-emerald-600'
            }`}
          >
            1
          </button>
        </div>
        <span
          className={`flex-1 text-[11px] leading-tight truncate ${
            val === '0'
              ? 'font-bold text-rose-700'
              : val === '1'
                ? 'font-semibold text-slate-800'
                : 'text-slate-700'
          }`}
          title={item.label}
        >
          {item.label}
        </span>
      </div>
    );
  };

  const unitDigitsArr = (form.unitDigits || '').padEnd(3, ' ').slice(0, 3).split('');

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-20 lg:bottom-5 right-4 sm:right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 text-xs font-semibold animate-in slide-in-from-bottom-4 duration-200 no-print">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-800">Hapus Laporan Driver?</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {deleteTarget.unitCode} • {deleteTarget.driverName} ({deleteTarget.tanggal})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Data surat perintah &amp; check list yang dihapus tidak dapat dikembalikan dari cloud.
            </p>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteReport(deleteTarget.id);
                  if (editingReportId === deleteTarget.id) {
                    handleNewBlankForm();
                  }
                  setDeleteTarget(null);
                  showToast('Laporan Driver dihapus.');
                }}
                className="px-3.5 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Action Header (No-Print) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
            <FileText className="w-5 h-5 text-orange-500 shrink-0" />
            <span>Surat Perintah &amp; LPJ Driver (F / FS/OSF/D.01)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Formulir digital Surat Perintah, Waktu Penggunaan Mesin, Daily Check List Boom Sprayer Cameco (36 item), &amp; Laporan Kerusakan Unit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleNewBlankForm}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-2xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-orange-500" />
            <span>Formulir Baru</span>
          </button>

          <button
            type="button"
            onClick={() => handleSubmitForm()}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 rounded-xl transition shadow-xs cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{editingReportId ? 'Simpan Perubahan' : 'Simpan Laporan'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            disabled={reports.length === 0}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl hover:bg-emerald-100 disabled:opacity-50 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV ({reports.length})</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 rounded-xl transition shadow-xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Form</span>
          </button>
        </div>
      </div>

      {/* Live Quick Summary KPI Strip (No-Print) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 no-print">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Arsip LPJ Tersimpan</span>
          <div className="text-xl font-extrabold text-slate-800 mt-1">{reports.length} Dokumen</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Jam Form Aktif</span>
          <div className="text-xl font-extrabold text-orange-600 mt-1 flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span>{form.totalJam.toFixed(2)} Jam</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Check List Normal (1)</span>
          <div className="text-xl font-extrabold text-emerald-600 mt-1 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>{checklistStats.normalCount} / 36</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Penyimpangan (0)</span>
          <div className="text-xl font-extrabold text-rose-600 mt-1 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" />
            <span>{checklistStats.deviationCount} Item</span>
          </div>
        </div>
      </div>

      {/* Saved Reports History Strip (No-Print) */}
      {reports.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs no-print">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
              Riwayat Surat Perintah &amp; LPJ Driver Tersimpan ({reports.length})
            </h3>
            {editingReportId && (
              <span className="text-[11px] font-bold text-orange-600 bg-orange-50 px-2.5 py-0.5 rounded-full">
                Mode Edit Dokumen Aktif
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto pr-1">
            {reports.map((rep) => {
              const isSelected = editingReportId === rep.id;
              const devCount = ALL_CHECKLIST_IDS.filter((id) => rep.checklist?.[id] === '0').length;
              return (
                <div
                  key={rep.id}
                  className={`p-3 rounded-xl border transition flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'border-orange-400 bg-orange-50/70 shadow-2xs'
                      : 'border-slate-200 bg-slate-50/50 hover:bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleLoadReport(rep)}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-slate-800">{rep.unitCode}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                        {rep.shiftType}
                      </span>
                      {devCount > 0 && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700">
                          {devCount} Temuan
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-slate-700 truncate mt-0.5">
                      {rep.driverName} • {rep.lokasiKerja || 'Lokasi -'}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {rep.tanggal} • {Number(rep.totalJam || 0).toFixed(2)} Jam
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleLoadReport(rep)}
                      title="Muat / Edit"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-100/60 transition cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicateReport(rep)}
                      title="Salin sebagai laporan baru"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-100/60 transition cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(rep)}
                      title="Hapus laporan"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-100/60 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Time-Range Fill Bar (No-Print) */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex flex-wrap items-center gap-2.5 text-xs no-print">
        <span className="font-extrabold text-slate-700 flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-orange-500" />
          <span>Bantu Isi Cepat Waktu Mesin:</span>
        </span>
        <select
          value={rangeActivityKey}
          onChange={(e) => setRangeActivityKey(e.target.value)}
          className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
        >
          {ACTIVITY_DEFS.map((a, idx) => (
            <option key={a.key} value={a.key}>
              {a.no || idx + 1}. {a.label}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-1.5">
          <span className="text-slate-500">Dari</span>
          <select
            value={rangeStartSlot}
            onChange={(e) => setRangeStartSlot(Number(e.target.value))}
            className="px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono"
          >
            {Array.from({ length: 48 }, (_, s) => (
              <option key={s} value={s}>
                {slotToTimeLabel(s, form.shiftType)}
              </option>
            ))}
          </select>
          <span className="text-slate-500">s/d</span>
          <select
            value={rangeEndSlot}
            onChange={(e) => setRangeEndSlot(Number(e.target.value))}
            className="px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono"
          >
            {Array.from({ length: 48 }, (_, s) => s + 1).map((s) => (
              <option key={s} value={s}>
                {slotToTimeLabel(s, form.shiftType)}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={handleApplyRangeHelper}
          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold transition cursor-pointer"
        >
          Arsir ke Tabel
        </button>
        <span className="text-[11px] text-slate-500">
          Atau klik/geser langsung kotak jam 15-menitan di formulir bawah.
        </span>
      </div>

      {/* =====================================================================
          OFFICIAL PRINTABLE FORM SHEET (Doc.No.: F / FS/OSF/D.01 Rev.03)
      ===================================================================== */}
      <form
        onSubmit={handleSubmitForm}
        className="bg-white border-2 border-slate-900 text-slate-900 shadow-sm print:shadow-none print:border-black overflow-hidden rounded-sm"
      >
        {/* SECTION 1: OFFICIAL HEADER */}
        <div className="grid grid-cols-12 border-b-2 border-slate-900">
          {/* Left Logo PT.GGP */}
          <div className="col-span-3 sm:col-span-2 border-r-2 border-slate-900 p-2 flex flex-col items-center justify-center bg-slate-50/40">
            <div className="flex items-center gap-1.5">
              <img src="/logo-ggf.jpg" alt="PT. GGP" className="h-7 w-auto object-contain" />
              <span className="text-xs font-extrabold tracking-tight">PT.GGP</span>
            </div>
          </div>

          {/* Center Title */}
          <div className="col-span-6 sm:col-span-7 border-r-2 border-slate-900 px-3 py-2 flex items-center justify-center text-center">
            <h1 className="text-xs sm:text-sm font-extrabold uppercase tracking-tight leading-snug">
              SURAT PERINTAH &amp; LAPORAN HASIL KERJA DRIVER BOOM SPRAYING &amp; FORCING
            </h1>
          </div>

          {/* Right Doc Meta */}
          <div className="col-span-3 p-2 text-[10px] sm:text-[11px] leading-snug font-semibold flex flex-col justify-center">
            <div className="flex justify-between gap-1">
              <span>Doc.No.</span>
              <span>: F / FS/OSF/D.01</span>
            </div>
            <div className="flex justify-between gap-1">
              <span>Rev.</span>
              <span>: 03</span>
            </div>
            <div className="flex justify-between gap-1">
              <span>Date</span>
              <span>: 10 Maret 2008</span>
            </div>
          </div>
        </div>

        {/* SECTION 2: DRIVER / UNIT / SHIFT / LOKASI / TANGGAL */}
        <div className="grid grid-cols-1 md:grid-cols-12 border-b-2 border-slate-900 text-xs">
          {/* Nama & Tugas Operasi */}
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r-2 border-slate-900 p-2 space-y-2">
            <div className="flex items-center gap-2">
              <label className="font-bold w-24 shrink-0">Nama</label>
              <span>:</span>
              <input
                type="text"
                list="driver-name-list"
                value={form.driverName}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    driverName: e.target.value,
                    driverSignName: e.target.value,
                  }))
                }
                placeholder="Nama Driver..."
                className="flex-1 min-w-0 border-b border-slate-400 focus:border-orange-500 outline-none px-1 py-0.5 font-bold bg-transparent"
              />
              <datalist id="driver-name-list">
                {drivers.map((d) => (
                  <option key={d.id} value={d.name} />
                ))}
              </datalist>
            </div>

            <div className="flex items-center gap-2">
              <label className="font-bold w-24 shrink-0">Tugas Operasi</label>
              <span>:</span>
              <input
                type="text"
                list="tugas-operasi-list"
                value={form.tugasOperasi}
                onChange={(e) => setForm((prev) => ({ ...prev, tugasOperasi: e.target.value }))}
                placeholder="Forcing / Herbisida / Spray..."
                className="flex-1 min-w-0 border-b border-slate-400 focus:border-orange-500 outline-none px-1 py-0.5 font-semibold bg-transparent"
              />
              <datalist id="tugas-operasi-list">
                {MASTER_AKTIVITAS.map((act) => (
                  <option key={act.code} value={act.name} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Unit + 3 Digit Boxes + Lokasi Kerja */}
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r-2 border-slate-900 p-2 space-y-2">
            <div className="flex items-center gap-2">
              <label className="font-bold w-20 shrink-0">Unit</label>
              <select
                value={form.unitCode}
                onChange={(e) => handleUnitSelect(e.target.value)}
                className="border border-slate-400 rounded-xs px-1.5 py-0.5 text-xs font-extrabold bg-white focus:border-orange-500 outline-none"
              >
                {units.map((u) => (
                  <option key={u.id} value={u.code}>
                    {u.code}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-1 ml-1">
                {([0, 1, 2] as const).map((idx) => (
                  <input
                    key={idx}
                    type="text"
                    maxLength={1}
                    value={unitDigitsArr[idx] === ' ' ? '' : unitDigitsArr[idx]}
                    onChange={(e) => handleUnitDigitChange(idx, e.target.value)}
                    aria-label={`Digit unit ke-${idx + 1}`}
                    className="w-7 h-6 border border-slate-800 text-center font-extrabold text-xs bg-white focus:bg-orange-50 outline-none"
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label className="font-bold w-20 shrink-0">Lokasi Kerja</label>
              <span>:</span>
              <input
                type="text"
                list="master-lokasi-list"
                value={form.lokasiKerja}
                onChange={(e) => setForm((prev) => ({ ...prev, lokasiKerja: e.target.value }))}
                placeholder="Misal: 101A (AW08)"
                className="flex-1 min-w-0 border-b border-slate-400 focus:border-orange-500 outline-none px-1 py-0.5 font-semibold bg-transparent"
              />
              <datalist id="master-lokasi-list">
                {MASTER_LOKASI.slice(0, 300).map((loc) => (
                  <option key={`${loc.lokasi}-${loc.plantationCode}`} value={`${loc.lokasi} (${loc.plantationCode})`} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Shift Siang / Malam + Tanggal + Ka.Sie */}
          <div className="md:col-span-4 p-2 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 cursor-pointer font-bold">
                  <span>Siang</span>
                  <input
                    type="checkbox"
                    checked={form.shiftType === 'Siang'}
                    onChange={() => setForm((prev) => ({ ...prev, shiftType: 'Siang' }))}
                    className="w-4 h-4 accent-slate-900 cursor-pointer"
                  />
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer font-bold">
                  <span>Malam</span>
                  <input
                    type="checkbox"
                    checked={form.shiftType === 'Malam'}
                    onChange={() => setForm((prev) => ({ ...prev, shiftType: 'Malam' }))}
                    className="w-4 h-4 accent-slate-900 cursor-pointer"
                  />
                </label>
              </div>

              <div className="flex items-center gap-1">
                <span className="font-bold">(</span>
                <input
                  type="text"
                  list="kasie-mandor-list"
                  value={form.kasieName || ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, kasieName: e.target.value }))}
                  placeholder="Ka.Sie"
                  className="w-24 text-center border-b border-slate-400 focus:border-orange-500 outline-none px-1 text-xs font-semibold bg-transparent"
                />
                <span className="font-bold">)</span>
                <datalist id="kasie-mandor-list">
                  {operators.map((op) => (
                    <option key={op.id} value={op.name} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <label className="font-bold">Tanggal :</label>
                <input
                  type="date"
                  value={ddmmyyyyToIso(form.tanggal)}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      tanggal: isoToDdmmyyyy(e.target.value),
                      monthKey: parseDateToInfo(isoToDdmmyyyy(e.target.value)).monthKey,
                    }))
                  }
                  className="border-b border-slate-400 focus:border-orange-500 outline-none px-1 py-0.5 text-xs font-semibold bg-transparent"
                />
              </div>
              <span className="text-[11px] font-bold text-slate-600 pr-2">Ka.Sie</span>
            </div>
          </div>
        </div>

        {/* SECTION 3: WAKTU PENGGUNAAN MESIN (48 x 15-min Slots) */}
        <div className="overflow-x-auto border-b-2 border-slate-900 select-none">
          <table className="w-full min-w-[980px] border-collapse text-[10px]">
            <thead>
              <tr className="border-b border-slate-900 bg-slate-50">
                <th rowSpan={3} className="w-7 border-r border-slate-900 p-1 text-center font-bold">
                  No
                </th>
                <th rowSpan={3} className="w-44 border-r-2 border-slate-900 p-1 text-left font-bold">
                  Kegiatan
                </th>
                <th colSpan={48} className="border-r-2 border-slate-900 py-1 text-center font-extrabold text-xs tracking-wide">
                  WAKTU PENGGUNAAN MESIN
                </th>
                <th rowSpan={3} className="w-16 p-1 text-center font-bold leading-tight">
                  Total
                  <br />
                  Jam
                </th>
              </tr>
              {/* Hour numbers */}
              <tr className="border-b border-slate-800 bg-white">
                {hourHeaders.map((hr) => (
                  <th
                    key={hr}
                    colSpan={4}
                    className="border-r border-slate-800 py-0.5 text-center font-bold text-[10px]"
                  >
                    {hr}
                  </th>
                ))}
              </tr>
              {/* Minute ticks */}
              <tr className="border-b-2 border-slate-900 bg-slate-50/60">
                {hourHeaders.map((hr) =>
                  MINUTE_TICKS.map((m) => (
                    <th
                      key={`${hr}-${m}`}
                      className={`py-0.5 text-center font-normal text-[8px] border-r ${
                        m === '45' ? 'border-slate-800' : 'border-slate-300'
                      } w-[14px]`}
                    >
                      {m}
                    </th>
                  ))
                )}
              </tr>
            </thead>
            <tbody>
              {ACTIVITY_DEFS.map((def, rowIdx) => {
                const entry = form.activityTimes.find((a) => a.key === def.key);
                const slots = entry?.slots || [];
                const isFirstOffTime = def.key === 'off-no-rencana';

                return (
                  <tr
                    key={def.key}
                    className={`border-b ${
                      rowIdx === ACTIVITY_DEFS.length - 1 ? 'border-slate-900' : 'border-slate-400'
                    } hover:bg-orange-50/20`}
                  >
                    {def.isOffTime ? (
                      isFirstOffTime ? (
                        <td
                          rowSpan={5}
                          className="border-r border-slate-900 p-0.5 text-center font-bold bg-slate-50/70 align-middle"
                        >
                          <div className="[writing-mode:vertical-rl] rotate-180 mx-auto text-[10px] tracking-wider font-extrabold">
                            Off Time
                          </div>
                        </td>
                      ) : null
                    ) : (
                      <td className="border-r border-slate-900 px-1 py-0.5 text-center font-bold">
                        {def.no}
                      </td>
                    )}

                    <td className="border-r-2 border-slate-900 px-1.5 py-0.5 font-semibold text-[11px] whitespace-nowrap flex items-center justify-between gap-1">
                      <span>{def.label}</span>
                      {slots.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleClearActivityRow(def.key)}
                          title="Kosongkan baris ini"
                          className="text-slate-300 hover:text-rose-500 no-print cursor-pointer"
                        >
                          <Eraser className="w-3 h-3" />
                        </button>
                      )}
                    </td>

                    {Array.from({ length: 48 }, (_, slotIndex) => {
                      const active = slots.includes(slotIndex);
                      const isHourEnd = (slotIndex + 1) % 4 === 0;
                      return (
                        <td
                          key={slotIndex}
                          onPointerDown={(e) => {
                            e.preventDefault();
                            isPaintingRef.current = true;
                            paintKeyRef.current = def.key;
                            paintModeRef.current = active ? 'remove' : 'add';
                            toggleSlot(def.key, slotIndex, paintModeRef.current);
                          }}
                          onPointerEnter={() => {
                            if (isPaintingRef.current && paintKeyRef.current === def.key) {
                              toggleSlot(def.key, slotIndex, paintModeRef.current);
                            }
                          }}
                          title={`${def.label}: ${slotToTimeLabel(slotIndex, form.shiftType)} - ${slotToTimeLabel(slotIndex + 1, form.shiftType)}`}
                          className={`border-r ${
                            isHourEnd ? 'border-slate-800' : 'border-slate-300'
                          } cursor-pointer transition-colors h-5 ${
                            active
                              ? 'bg-orange-500/85 print:bg-slate-800'
                              : 'hover:bg-orange-100'
                          }`}
                        />
                      );
                    })}

                    <td className="px-1.5 py-0.5 text-center font-extrabold text-[11px] font-num-clear bg-slate-50/60">
                      {entry && entry.totalJam > 0 ? entry.totalJam.toFixed(2) : ''}
                    </td>
                  </tr>
                );
              })}
              <tr className="border-t-2 border-slate-900 bg-slate-50 font-extrabold text-xs">
                <td colSpan={50} className="border-r-2 border-slate-900 px-3 py-1 text-right tracking-wide">
                  Total
                </td>
                <td className="px-1.5 py-1 text-center font-num-clear text-orange-700 print:text-slate-900">
                  {form.totalJam.toFixed(2)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* SECTION 4: HM, BBM & OLI, OLI & GREASE, PRESSURE HIDROLIK */}
        <div className="overflow-x-auto border-b-2 border-slate-900">
          <table className="w-full min-w-[780px] border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-900 bg-slate-50 font-extrabold text-center">
                <th className="w-[14%] border-r border-slate-900 py-1 px-2">HM Awal</th>
                <th className="w-[14%] border-r-2 border-slate-900 py-1 px-2">HM Ahir</th>
                <th className="w-[16%] border-r border-slate-900 py-1 px-2">BBM &amp; Oli</th>
                <th className="w-[8%] border-r-2 border-slate-900 py-1 px-2">Liter</th>
                <th className="w-[16%] border-r border-slate-900 py-1 px-2">Oli &amp; Grease</th>
                <th className="w-[8%] border-r-2 border-slate-900 py-1 px-2">Liter</th>
                <th className="w-[16%] border-r border-slate-900 py-1 px-2">Pressure Hidrolik</th>
                <th className="w-[8%] py-1 px-2">PSI / Bar</th>
              </tr>
            </thead>
            <tbody>
              {/* Row 1 */}
              <tr className="border-b border-slate-400">
                <td rowSpan={4} className="border-r border-slate-900 p-2 align-middle bg-white">
                  <input
                    type="text"
                    value={form.hmAwal || ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, hmAwal: e.target.value }))}
                    placeholder="HM Awal"
                    className="w-full text-center font-extrabold text-sm border-b border-dashed border-slate-400 focus:border-orange-500 outline-none py-1 bg-transparent"
                  />
                </td>
                <td rowSpan={4} className="border-r-2 border-slate-900 p-2 align-middle bg-white">
                  <input
                    type="text"
                    value={form.hmAkhir || ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, hmAkhir: e.target.value }))}
                    placeholder="HM Ahir"
                    className="w-full text-center font-extrabold text-sm border-b border-dashed border-slate-400 focus:border-orange-500 outline-none py-1 bg-transparent"
                  />
                </td>
                <td className="border-r border-slate-900 px-2 py-1 font-semibold">Solar</td>
                <td className="border-r-2 border-slate-900 p-1">
                  <input
                    type="text"
                    value={form.bbmSolar || ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, bbmSolar: e.target.value }))}
                    className="w-full text-center font-bold outline-none bg-transparent focus:bg-orange-50"
                  />
                </td>
                <td className="border-r border-slate-900 px-2 py-1 font-semibold">Oli Axle</td>
                <td className="border-r-2 border-slate-900 p-1">
                  <input
                    type="text"
                    value={form.oliAxle || ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, oliAxle: e.target.value }))}
                    className="w-full text-center font-bold outline-none bg-transparent focus:bg-orange-50"
                  />
                </td>
                <td className="border-r border-slate-900 px-2 py-1 font-semibold">Pompa Ground Drive</td>
                <td className="p-1">
                  <input
                    type="text"
                    value={form.pressureGroundDrive || ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, pressureGroundDrive: e.target.value }))}
                    className="w-full text-center font-bold outline-none bg-transparent focus:bg-orange-50"
                  />
                </td>
              </tr>
              {/* Row 2 */}
              <tr className="border-b border-slate-400">
                <td className="border-r border-slate-900 px-2 py-1 font-semibold">Oli Mesin</td>
                <td className="border-r-2 border-slate-900 p-1">
                  <input
                    type="text"
                    value={form.oliMesin || ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, oliMesin: e.target.value }))}
                    className="w-full text-center font-bold outline-none bg-transparent focus:bg-orange-50"
                  />
                </td>
                <td className="border-r border-slate-900 px-2 py-1 font-semibold">Oli Hidrolik</td>
                <td className="border-r-2 border-slate-900 p-1">
                  <input
                    type="text"
                    value={form.oliHidrolik || ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, oliHidrolik: e.target.value }))}
                    className="w-full text-center font-bold outline-none bg-transparent focus:bg-orange-50"
                  />
                </td>
                <td className="border-r border-slate-900 px-2 py-1 font-semibold">Pompa Spray</td>
                <td className="p-1">
                  <input
                    type="text"
                    value={form.pressureSpray || ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, pressureSpray: e.target.value }))}
                    className="w-full text-center font-bold outline-none bg-transparent focus:bg-orange-50"
                  />
                </td>
              </tr>
              {/* Row 3 */}
              <tr className="border-b border-slate-400">
                <td className="border-r border-slate-900 px-2 py-1 font-semibold">Oli PTO</td>
                <td className="border-r-2 border-slate-900 p-1">
                  <input
                    type="text"
                    value={form.oliPto || ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, oliPto: e.target.value }))}
                    className="w-full text-center font-bold outline-none bg-transparent focus:bg-orange-50"
                  />
                </td>
                <td className="border-r border-slate-900 px-2 py-1 font-semibold">Oli Pompa Air</td>
                <td className="border-r-2 border-slate-900 p-1">
                  <input
                    type="text"
                    value={form.oliPompaAir || ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, oliPompaAir: e.target.value }))}
                    className="w-full text-center font-bold outline-none bg-transparent focus:bg-orange-50"
                  />
                </td>
                <td className="border-r border-slate-900 px-2 py-1 font-semibold">Pompa Vane</td>
                <td className="p-1">
                  <input
                    type="text"
                    value={form.pressureVane || ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, pressureVane: e.target.value }))}
                    className="w-full text-center font-bold outline-none bg-transparent focus:bg-orange-50"
                  />
                </td>
              </tr>
              {/* Row 4 */}
              <tr>
                <td className="border-r border-slate-900 px-2 py-1 font-semibold">Oli Transmisi</td>
                <td className="border-r-2 border-slate-900 p-1">
                  <input
                    type="text"
                    value={form.oliTransmisi || ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, oliTransmisi: e.target.value }))}
                    className="w-full text-center font-bold outline-none bg-transparent focus:bg-orange-50"
                  />
                </td>
                <td className="border-r border-slate-900 px-2 py-1 font-semibold">Grease</td>
                <td className="border-r-2 border-slate-900 p-1">
                  <input
                    type="text"
                    value={form.grease || ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, grease: e.target.value }))}
                    className="w-full text-center font-bold outline-none bg-transparent focus:bg-orange-50"
                  />
                </td>
                <td colSpan={2} className="bg-slate-50/40" />
              </tr>
            </tbody>
          </table>
        </div>

        {/* SECTION 5: CATATAN PERBAIKAN & BLOK TANDA TANGAN */}
        <div className="grid grid-cols-1 lg:grid-cols-12 border-b-2 border-slate-900 text-xs">
          {/* Left Notes */}
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-400 p-2.5 space-y-1.5">
            <div className="font-bold italic text-[11px]">Cat.perbaikan (2) :</div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold">1.</span>
              <input
                type="text"
                value={form.catatanPerbaikan1 || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, catatanPerbaikan1: e.target.value }))}
                placeholder="Catatan perbaikan 1..."
                className="flex-1 border-b border-dotted border-slate-400 focus:border-orange-500 outline-none px-1 py-0.5 bg-transparent"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold">2.</span>
              <input
                type="text"
                value={form.catatanPerbaikan2 || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, catatanPerbaikan2: e.target.value }))}
                placeholder="Catatan perbaikan 2..."
                className="flex-1 border-b border-dotted border-slate-400 focus:border-orange-500 outline-none px-1 py-0.5 bg-transparent"
              />
            </div>
            <div className="flex items-center gap-1.5 pt-1">
              <span className="font-bold text-[11px] shrink-0">*) Tindakan Unit Karena Off Time:</span>
              <input
                type="text"
                value={form.tindakanOffTime || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, tindakanOffTime: e.target.value }))}
                placeholder="..."
                className="flex-1 border-b border-dotted border-slate-400 focus:border-orange-500 outline-none px-1 py-0.5 bg-transparent"
              />
            </div>
          </div>

          {/* Right Approval Signatures */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 text-center text-[11px]">
            <div className="p-2 flex flex-col justify-between min-h-[96px] border-r border-slate-200">
              <div className="font-semibold">Mengetahui,</div>
              <div>
                <input
                  type="text"
                  value={form.kabagName || ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, kabagName: e.target.value }))}
                  placeholder="Nama..."
                  className="w-full text-center text-[11px] font-bold border-b border-dotted border-slate-400 outline-none mb-0.5 bg-transparent"
                />
                <div className="font-semibold">( Ka.Bagian )</div>
              </div>
            </div>

            <div className="p-2 flex flex-col justify-between min-h-[96px] border-r border-slate-200">
              <div className="font-semibold">Menyetujui,</div>
              <div>
                <input
                  type="text"
                  value={form.kasieApprovalName || ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, kasieApprovalName: e.target.value }))}
                  placeholder="Nama..."
                  className="w-full text-center text-[11px] font-bold border-b border-dotted border-slate-400 outline-none mb-0.5 bg-transparent"
                />
                <div className="font-semibold">( Ka.Seksi )</div>
              </div>
            </div>

            <div className="p-2 flex flex-col justify-between min-h-[96px] border-r border-slate-200">
              <div className="font-semibold">Diperiksa,</div>
              <div>
                <input
                  type="text"
                  value={form.adminName || ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, adminName: e.target.value }))}
                  placeholder="Nama..."
                  className="w-full text-center text-[11px] font-bold border-b border-dotted border-slate-400 outline-none mb-0.5 bg-transparent"
                />
                <div className="font-semibold">( Administrasi )</div>
              </div>
            </div>

            <div className="p-2 flex flex-col justify-between min-h-[96px] border-l border-slate-900">
              <div className="flex items-center justify-center gap-1 font-semibold">
                <span>Dibuat tgl,</span>
                <input
                  type="text"
                  value={form.dibuatTanggal || ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, dibuatTanggal: e.target.value }))}
                  placeholder="DD-MM-YYYY"
                  className="w-20 text-center border-b border-dotted border-slate-400 outline-none text-[10px] bg-transparent"
                />
              </div>
              <div>
                <input
                  type="text"
                  value={form.driverSignName || ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, driverSignName: e.target.value }))}
                  placeholder="Nama Driver..."
                  className="w-full text-center text-[11px] font-bold border-b border-dotted border-slate-400 outline-none mb-0.5 bg-transparent"
                />
                <div className="font-semibold">( Driver )</div>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 6: DAILY CHECK LIST BOOM SPRAYER CAMECO (36 ITEMS) */}
        <div className="border-b-2 border-slate-900">
          <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-900 flex flex-wrap items-center justify-between gap-2">
            <div className="flex-1 text-center">
              <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wide">
                DAILY CHECK LIST BOOM SPRAYER CAMECO
              </h2>
              <div className="text-[11px] font-bold">( Harus di isi )</div>
            </div>
            <div className="flex items-center gap-1.5 no-print">
              <button
                type="button"
                onClick={handleMarkAllNormal}
                className="px-2.5 py-1 text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition cursor-pointer"
              >
                Semua Normal (1)
              </button>
              <button
                type="button"
                onClick={handleResetChecklist}
                className="px-2 py-1 text-[11px] font-bold bg-white border border-slate-300 text-slate-600 hover:bg-slate-50 rounded-lg transition cursor-pointer flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* ENGINE (01-06) & HIDROLIK (07-15) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 border-b-2 border-slate-900">
            {/* KOMPONEN ENGINE */}
            <div className="border-b-2 lg:border-b-0 lg:border-r-2 border-slate-900">
              <div className="bg-slate-50 border-b border-slate-900 text-center font-extrabold text-xs py-1">
                KOMPONEN ENGINE
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 p-1.5 gap-x-2">
                <div>{ENGINE_LEFT.map(renderChecklistRow)}</div>
                <div>{ENGINE_RIGHT.map(renderChecklistRow)}</div>
              </div>
            </div>

            {/* KOMPONEN HIDROLIK */}
            <div>
              <div className="bg-slate-50 border-b border-slate-900 text-center font-extrabold text-xs py-1">
                KOMPONEN HIDROLIK
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 p-1.5 gap-x-2">
                <div>{HYDRAULIC_LEFT.map(renderChecklistRow)}</div>
                <div>{HYDRAULIC_RIGHT.map(renderChecklistRow)}</div>
              </div>
            </div>
          </div>

          {/* KOMPONEN TRANSMISI TENAGA (16-24) */}
          <div className="border-b-2 border-slate-900">
            <div className="bg-slate-50 border-b border-slate-900 text-center font-extrabold text-xs py-1">
              KOMPONEN TRANSMISI TENAGA
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 p-1.5 gap-x-2">
              <div>{TRANS_COL1.map(renderChecklistRow)}</div>
              <div>{TRANS_COL2.map(renderChecklistRow)}</div>
              <div>{TRANS_COL3.map(renderChecklistRow)}</div>
            </div>
          </div>

          {/* ELEKTRIK (25-30) & SPRAYING (31-36) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 border-b border-slate-900">
            <div className="border-b-2 lg:border-b-0 lg:border-r-2 border-slate-900">
              <div className="bg-slate-50 border-b border-slate-900 text-center font-extrabold text-xs py-1">
                KOMPONEN ELEKTRIK
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 p-1.5 gap-x-2">
                <div>{ELEKTRIK_LEFT.map(renderChecklistRow)}</div>
                <div>{ELEKTRIK_RIGHT.map(renderChecklistRow)}</div>
              </div>
            </div>

            <div>
              <div className="bg-slate-50 border-b border-slate-900 text-center font-extrabold text-xs py-1">
                KOMPONEN SPRAYING
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 p-1.5 gap-x-2">
                <div>{SPRAY_LEFT.map(renderChecklistRow)}</div>
                <div>{SPRAY_RIGHT.map(renderChecklistRow)}</div>
              </div>
            </div>
          </div>

          {/* Checklist Legend */}
          <div className="px-3 py-1 bg-slate-50/70 text-[11px] font-bold flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center justify-center w-6 h-4 border border-slate-800 bg-rose-600 text-white text-[10px]">
                0
              </span>
              <span>: Penyimpangan</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center justify-center w-6 h-4 border border-slate-800 bg-emerald-600 text-white text-[10px]">
                1
              </span>
              <span>: Normal</span>
            </span>
            <span className="text-[10px] font-bold text-slate-700">
              PTO : power take off / D = depan / T = tengah / B = belakang / ka = kanan / ki = kiri
            </span>
          </div>
        </div>

        {/* SECTION 7: LAPORAN KERUSAKAN / PERBAIKAN UNIT */}
        <div>
          <div className="px-3 py-1 bg-slate-100 border-b border-slate-900 flex items-center justify-between">
            <div className="w-24 no-print" />
            <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wide text-center">
              LAPORAN KERUSAKAN / PERBAIKAN UNIT
            </h2>
            <button
              type="button"
              onClick={handleAddDamageRow}
              className="px-2 py-0.5 text-[11px] font-bold bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition no-print cursor-pointer flex items-center gap-1"
            >
              <Plus className="w-3 h-3 text-orange-500" />
              <span>Tambah Baris</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-900 bg-slate-50 font-extrabold text-center text-[11px]">
                  <th className="w-10 border-r border-slate-900 py-1 px-1">NO</th>
                  <th className="w-[32%] border-r border-slate-900 py-1 px-2">JENIS KERUSAKAN</th>
                  <th className="w-[32%] border-r border-slate-900 py-1 px-2">GEJALA AWAL / MULAI DIKETAHUI</th>
                  <th className="py-1 px-2">PENYEBAB</th>
                  <th className="w-8 no-print" />
                </tr>
              </thead>
              <tbody>
                {form.damageRows.map((row, idx) => (
                  <tr key={row.id} className="border-b border-slate-400">
                    <td className="border-r border-slate-900 text-center font-bold py-1">
                      {idx + 1}
                    </td>
                    <td className="border-r border-slate-900 p-1">
                      <input
                        type="text"
                        value={row.jenisKerusakan}
                        onChange={(e) => handleDamageRowChange(idx, 'jenisKerusakan', e.target.value)}
                        placeholder="Jenis kerusakan..."
                        className="w-full px-1.5 py-0.5 outline-none bg-transparent focus:bg-orange-50 text-xs"
                      />
                    </td>
                    <td className="border-r border-slate-900 p-1">
                      <input
                        type="text"
                        value={row.gejalaAwal}
                        onChange={(e) => handleDamageRowChange(idx, 'gejalaAwal', e.target.value)}
                        placeholder="Gejala awal / jam mulai diketahui..."
                        className="w-full px-1.5 py-0.5 outline-none bg-transparent focus:bg-orange-50 text-xs"
                      />
                    </td>
                    <td className="p-1">
                      <input
                        type="text"
                        value={row.penyebab}
                        onChange={(e) => handleDamageRowChange(idx, 'penyebab', e.target.value)}
                        placeholder="Penyebab..."
                        className="w-full px-1.5 py-0.5 outline-none bg-transparent focus:bg-orange-50 text-xs"
                      />
                    </td>
                    <td className="p-1 text-center no-print">
                      {form.damageRows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveDamageRow(idx)}
                          title="Hapus baris"
                          className="text-slate-300 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tindakan yang diambil + Diperiksa Ka.Sie.Reguler/Forcing */}
          <div className="grid grid-cols-1 sm:grid-cols-12 border-t border-slate-900 p-2.5 gap-3 text-xs">
            <div className="sm:col-span-8">
              <div className="font-bold mb-1">Tindakan yang diambil :</div>
              <textarea
                rows={2}
                value={form.tindakanDiambil || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, tindakanDiambil: e.target.value }))}
                placeholder="Catat tindakan perbaikan atau tindak lanjut unit..."
                className="w-full border border-slate-300 rounded-lg p-2 text-xs outline-none focus:border-orange-500 bg-slate-50/40 print:border-dotted print:bg-transparent"
              />
            </div>

            <div className="sm:col-span-4 flex flex-col justify-between items-center text-center min-h-[84px]">
              <div className="font-bold">Diperiksa,</div>
              <div className="w-full max-w-[200px]">
                <div className="flex items-center justify-center gap-1">
                  <span>(</span>
                  <input
                    type="text"
                    list="kasie-mandor-list"
                    value={form.diperiksaKasieName || ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, diperiksaKasieName: e.target.value }))}
                    placeholder="Nama Ka.Sie"
                    className="flex-1 text-center font-bold border-b border-dotted border-slate-400 outline-none bg-transparent"
                  />
                  <span>)</span>
                </div>
                <div className="font-bold text-[11px] mt-0.5">Ka.Sie.Reguler/Forcing</div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Form Action Bar (No-Print) */}
        <div className="bg-slate-50 border-t-2 border-slate-900 px-4 py-3 flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="text-xs text-slate-600">
            Total jam kerja mesin tercatat: <strong className="text-slate-900">{form.totalJam.toFixed(2)} Jam</strong> •
            Check List: <strong className="text-emerald-700">{checklistStats.normalCount} Normal</strong> /{' '}
            <strong className="text-rose-600">{checklistStats.deviationCount} Penyimpangan</strong>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleNewBlankForm}
              className="px-3.5 py-2 text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            >
              Reset Formulir
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 rounded-xl shadow-xs transition cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{editingReportId ? 'Simpan Perubahan Laporan' : 'Simpan ke Cloud & Riwayat'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
