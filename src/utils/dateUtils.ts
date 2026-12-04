// Date, Week, Month, Luas & Forcing helper utilities for SF PG2

export interface ParsedDateInfo {
  year: number;
  monthIndex: number; // 0 - 11
  day: number; // 1 - 31
  ddmmyyyy: string; // e.g. '12-11-2026'
  monthKey: string; // e.g. '2026-11'
  monthLabel: string; // e.g. "Nov'26"
  displayShort: string; // e.g. '12 Nov 2026'
  displayFull: string; // e.g. '12 November 2026'
  timestamp: number;
}

export const MONTH_NAMES_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const MONTH_NAMES_EN_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

const MONTH_NAME_MAP_ID: Record<string, number> = {
  januari: 0, jan: 0,
  februari: 1, feb: 1,
  maret: 2, mar: 2,
  april: 3, apr: 3,
  mei: 4, may: 4,
  juni: 5, jun: 5,
  juli: 6, jul: 6,
  agustus: 7, agu: 7, agust: 7, aug: 7,
  september: 8, sep: 8, sept: 8,
  oktober: 9, okt: 9, oct: 9,
  november: 10, nov: 10, nop: 10,
  desember: 11, des: 11, dec: 11,
};

export function formatMonthLabel(year: number, monthIndex: number): string {
  const shortYear = String(year).slice(-2);
  return `${MONTH_NAMES_EN_SHORT[monthIndex] || 'Nov'}'${shortYear}`;
}

export function formatMonthFullId(year: number, monthIndex: number): string {
  return `${MONTH_NAMES_ID[monthIndex] || 'November'} ${year}`;
}

export function parseMonthKey(monthKey: string): { year: number; monthIndex: number; label: string; shortLabel: string } {
  const match = monthKey.match(/^(\d{4})-(\d{2})$/);
  if (match) {
    const year = parseInt(match[1], 10);
    const monthIndex = Math.max(0, Math.min(11, parseInt(match[2], 10) - 1));
    return {
      year,
      monthIndex,
      label: formatMonthFullId(year, monthIndex),
      shortLabel: formatMonthLabel(year, monthIndex),
    };
  }
  const now = new Date();
  return {
    year: now.getFullYear(),
    monthIndex: now.getMonth(),
    label: formatMonthFullId(now.getFullYear(), now.getMonth()),
    shortLabel: formatMonthLabel(now.getFullYear(), now.getMonth()),
  };
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const { year, monthIndex } = parseMonthKey(monthKey);
  const shifted = new Date(year, monthIndex + deltaMonths, 1);
  return `${shifted.getFullYear()}-${String(shifted.getMonth() + 1).padStart(2, '0')}`;
}

export function formatIndonesianDateFromDDMMYYYY(ddmmyyyy: string): string {
  const info = parseDateToInfo(ddmmyyyy);
  return `${info.day} ${MONTH_NAMES_ID[info.monthIndex]} ${info.year}`;
}

export function ddmmyyyyToIso(ddmmyyyy: string): string {
  const m = String(ddmmyyyy || '').match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (!m) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
  return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}

export function isoToDdmmyyyy(iso: string): string {
  const m = String(iso || '').match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (!m) return getTodayDDMMYYYY();
  return `${m[3].padStart(2, '0')}-${m[2].padStart(2, '0')}-${m[1]}`;
}

export function buildDateInfo(year: number, monthIndex: number, day: number): ParsedDateInfo {
  const d = new Date(year, monthIndex, day);
  const y = d.getFullYear();
  const m = d.getMonth();
  const da = d.getDate();
  const ddmmyyyy = `${String(da).padStart(2, '0')}-${String(m + 1).padStart(2, '0')}-${y}`;
  const monthKey = `${y}-${String(m + 1).padStart(2, '0')}`;
  const shortMonthName = (MONTH_NAMES_ID[m] || 'Nov').slice(0, 3);
  return {
    year: y,
    monthIndex: m,
    day: da,
    ddmmyyyy,
    monthKey,
    monthLabel: formatMonthLabel(y, m),
    displayShort: `${da} ${shortMonthName} ${y}`,
    displayFull: `${da} ${MONTH_NAMES_ID[m] || 'November'} ${y}`,
    timestamp: d.getTime(),
  };
}

export function getTodayDateInfo(): ParsedDateInfo {
  const now = new Date();
  return buildDateInfo(now.getFullYear(), now.getMonth(), now.getDate());
}

export function getTodayDDMMYYYY(): string {
  return getTodayDateInfo().ddmmyyyy;
}

/**
 * Parses various date formats:
 * - 'Hari ini' / empty -> today's date
 * - 'DD-MM-YYYY' or 'DD/MM/YYYY'
 * - 'YYYY-MM-DD'
 * - '12 November 2026' or '30 Okt 2026'
 */
export function parseDateToInfo(raw?: string): ParsedDateInfo {
  if (!raw || !raw.trim() || raw.trim().toLowerCase() === 'hari ini') {
    return getTodayDateInfo();
  }

  const trimmed = raw.trim();

  // Check DD-MM-YYYY or DD/MM/YYYY (optionally followed by time like ", 08:30 WIB")
  const dmyMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?:[\s,]|$)/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const monthIndex = parseInt(dmyMatch[2], 10) - 1;
    const year = parseInt(dmyMatch[3], 10);
    if (monthIndex >= 0 && monthIndex <= 11 && day >= 1 && day <= 31) {
      return buildDateInfo(year, monthIndex, day);
    }
  }

  // Check YYYY-MM-DD
  const ymdMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (ymdMatch) {
    const year = parseInt(ymdMatch[1], 10);
    const monthIndex = parseInt(ymdMatch[2], 10) - 1;
    const day = parseInt(ymdMatch[3], 10);
    if (monthIndex >= 0 && monthIndex <= 11 && day >= 1 && day <= 31) {
      return buildDateInfo(year, monthIndex, day);
    }
  }

  // Check '12 November 2026' or '30 Okt 2026'
  const textMatch = trimmed.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (textMatch) {
    const day = parseInt(textMatch[1], 10);
    const monthName = textMatch[2].toLowerCase();
    const year = parseInt(textMatch[3], 10);
    if (monthName in MONTH_NAME_MAP_ID) {
      return buildDateInfo(year, MONTH_NAME_MAP_ID[monthName], day);
    }
  }

  // Fallback to native Date parse if ISO
  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) {
    return buildDateInfo(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }

  return getTodayDateInfo();
}

export interface MonthWeekRange {
  weekIndex: number; // 0..3
  minggu: string;
  periode: string;
  startDay: number;
  endDay: number;
}

/**
 * Membagi bulan menjadi Minggu 1 - 4 dengan acuan hari Minggu (Sunday) sebagai batas akhir minggu.
 */
export function computeMonthWeeks(year: number, monthIndex: number): MonthWeekRange[] {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const sundays: number[] = [];

  for (let d = 1; d <= daysInMonth; d++) {
    if (new Date(year, monthIndex, d).getDay() === 0) {
      sundays.push(d);
    }
  }

  // Filter Sundays >= day 4 so if day 1-3 is Sunday, Minggu 1 spans to the next Sunday (e.g., Nov 2026: 1-8, 9-15, 16-22, 23-30)
  const validCuts = sundays.filter((d) => d >= 4);

  const cut1 = validCuts[0] ?? 7;
  const cut2 = validCuts[1] ?? Math.min(cut1 + 7, daysInMonth - 2);
  const cut3 = validCuts[2] ?? Math.min(cut2 + 7, daysInMonth - 1);

  return [
    { weekIndex: 0, minggu: 'Minggu 1', periode: `1 - ${cut1}`, startDay: 1, endDay: cut1 },
    { weekIndex: 1, minggu: 'Minggu 2', periode: `${cut1 + 1} - ${cut2}`, startDay: cut1 + 1, endDay: cut2 },
    { weekIndex: 2, minggu: 'Minggu 3', periode: `${cut2 + 1} - ${cut3}`, startDay: cut2 + 1, endDay: cut3 },
    { weekIndex: 3, minggu: 'Minggu 4', periode: `${cut3 + 1} - ${daysInMonth}`, startDay: cut3 + 1, endDay: daysInMonth },
  ];
}

export function getWeekIndexForDay(day: number, weeks: MonthWeekRange[]): number {
  const found = weeks.find((w) => day >= w.startDay && day <= w.endDay);
  return found ? found.weekIndex : 3;
}

/**
 * Mengidentifikasi aktivitas Forcing & Reforcing:
 * - Forcing 1 (satu) mek., Forcing 2 (dua) mek., Forcing 3 ! (tiga) ... mek.
 * - Reforcing 1 (satu) mek., Reforcing 2 ! (dua) ... mek.
 * Mengecualikan "Insektisida I/II/III Setelah Forcing".
 */
export function isForcingActivity(name?: string, code?: string): boolean {
  if (code && code.startsWith('1321')) return true;
  if (!name) return false;
  const lower = name.toLowerCase();
  if (lower.includes('setelah forcing') || lower.includes('insektisida')) return false;
  return lower.includes('forcing') || lower.includes('reforcing');
}

export function parseLuasNum(val: unknown): number {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const cleaned = String(val).trim().replace(',', '.');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}
