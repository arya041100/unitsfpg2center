import { HmRecord, Unit } from '../types';

export const CANONICAL_UNIT_ORDER = [
  'BSC 05',
  'BSC 07',
  'BSC 08',
  'BSC 10',
  'BDF 07',
  'BDF 02',
  'BDF 09',
];

export const normalizeUnitCodeKey = (code: string): string =>
  String(code || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

export const formatSheetUnitDisplay = (code: string): string => {
  const clean = normalizeUnitCodeKey(code);
  const map: Record<string, string> = {
    BSC05: 'BSC/005',
    BSC005: 'BSC/005',
    BSC07: 'BSC/007',
    BSC007: 'BSC/007',
    BSC08: 'BSC/008',
    BSC008: 'BSC/008',
    BSC10: 'BSC/010',
    BSC010: 'BSC/010',
    BDF07: 'BDF007',
    BDF007: 'BDF007',
    BDF02: 'BDF002',
    BDF002: 'BDF002',
    BDF09: 'BDF009',
    BDF009: 'BDF009',
  };
  return map[clean] || code;
};

export const sortUnitsForHmSheet = (units: Unit[]): Unit[] => {
  const orderMap = new Map(CANONICAL_UNIT_ORDER.map((c, idx) => [normalizeUnitCodeKey(c), idx]));
  return [...units].sort((a, b) => {
    const idxA = orderMap.get(normalizeUnitCodeKey(a.code)) ?? 999;
    const idxB = orderMap.get(normalizeUnitCodeKey(b.code)) ?? 999;
    if (idxA !== idxB) return idxA - idxB;
    return a.code.localeCompare(b.code);
  });
};

export const makeHmRecordId = (ddmmyyyy: string, unitCode: string): string => {
  const cleanDate = ddmmyyyy.replace(/[^0-9]/g, '');
  const cleanUnit = unitCode.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  return `hm-${cleanDate}-${cleanUnit}`;
};

export const createEmptyHmRecord = (
  ddmmyyyy: string,
  monthKey: string,
  unit: Unit
): HmRecord => ({
  id: makeHmRecordId(ddmmyyyy, unit.code),
  tanggal: ddmmyyyy,
  monthKey,
  unitCode: unit.code,
  unitDisplay: formatSheetUnitDisplay(unit.code),
  siangRegRcn: 0,
  siangRegReal: 0,
  siangDriver: '',
  siangHelper1: '',
  siangHelper2: '',
  malamRegRcn: 0,
  malamRegReal: 0,
  malamFcgRcn: 0,
  malamFcgReal: 0,
  malamDriver: '',
  malamHelper1: '',
  malamHelper2: '',
  hmSiangAwal: undefined,
  hmSiangAkhir: undefined,
  hmMalamRegAwal: undefined,
  hmMalamRegAkhir: undefined,
  hmMalamFcgAwal: undefined,
  hmMalamFcgAkhir: undefined,
  jamSiangStart: '',
  jamSiangFinish: '',
  jamMalamStart: '',
  jamMalamFinish: '',
  ketSiang: 'OFF',
  ketMalam: 'OFF',
  posisiSiang: unit.personel || 'OP2',
  posisiMalam: unit.personel || 'OP2',
});

export const calcHmDelta = (awal?: number, akhir?: number): number => {
  if (awal === undefined || akhir === undefined) return 0;
  if (!Number.isFinite(awal) || !Number.isFinite(akhir)) return 0;
  const diff = akhir - awal;
  return diff > 0 ? Number(diff.toFixed(2)) : 0;
};

export const isHmInvalidOrder = (awal?: number, akhir?: number): boolean => {
  if (awal === undefined || akhir === undefined) return false;
  return Number.isFinite(awal) && Number.isFinite(akhir) && akhir < awal;
};

/**
 * Parses time strings like "07:05", "07;05", "07.05" into minutes since midnight.
 */
export const parseTimeToMinutes = (raw?: string): number | null => {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/[;.]/g, ':');
  const m = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
};

export const calcTimeDurationMinutes = (startRaw?: string, finishRaw?: string): number => {
  const s = parseTimeToMinutes(startRaw);
  const f = parseTimeToMinutes(finishRaw);
  if (s === null || f === null) return 0;
  let diff = f - s;
  if (diff < 0) diff += 24 * 60; // overnight shift wrap
  return diff;
};

export const formatMinutesToDuration = (totalMinutes: number): string => {
  if (!totalMinutes || totalMinutes <= 0) return '-';
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}j`;
  return `${hrs}j ${String(mins).padStart(2, '0')}m`;
};

export const getRecordRealHmTotals = (rec: HmRecord) => {
  const hmSiang = calcHmDelta(rec.hmSiangAwal, rec.hmSiangAkhir);
  const hmMalamReg = calcHmDelta(rec.hmMalamRegAwal, rec.hmMalamRegAkhir);
  const hmMalamFcg = calcHmDelta(rec.hmMalamFcgAwal, rec.hmMalamFcgAkhir);
  const totalHm = Number((hmSiang + hmMalamReg + hmMalamFcg).toFixed(2));
  const totalHaRcn = Number(
    ((rec.siangRegRcn || 0) + (rec.malamRegRcn || 0) + (rec.malamFcgRcn || 0)).toFixed(2)
  );
  const totalHaReal = Number(
    ((rec.siangRegReal || 0) + (rec.malamRegReal || 0) + (rec.malamFcgReal || 0)).toFixed(2)
  );
  const durasiSiangMin = calcTimeDurationMinutes(rec.jamSiangStart, rec.jamSiangFinish);
  const durasiMalamMin = calcTimeDurationMinutes(rec.jamMalamStart, rec.jamMalamFinish);
  const totalDurasiMin = durasiSiangMin + durasiMalamMin;
  const haPerHm = totalHm > 0 ? Number((totalHaReal / totalHm).toFixed(2)) : 0;

  return {
    hmSiang,
    hmMalamReg,
    hmMalamFcg,
    totalHm,
    totalHaRcn,
    totalHaReal,
    durasiSiangMin,
    durasiMalamMin,
    totalDurasiMin,
    haPerHm,
  };
};
