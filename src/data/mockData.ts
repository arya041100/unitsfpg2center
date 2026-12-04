import { Unit, Operator, Driver, InspectionActivity, DamageReport, UserAuth, RencanaKerja, MasterAktivitas, RealisasiRecord } from '../types';

export const PERSONEL_LIST = ['PG2', 'OP2', 'FM4', 'OFF'] as const;
export type PersonelOption = typeof PERSONEL_LIST[number];

export const SHIFT_OPTIONS = [
  'Pagi (06.00 - 15.00)',
  'Sore (15.00 - 22.00)',
  'Malam (22.00 - 04.00)',
  'OFF',
] as const;
export type ShiftOption = typeof SHIFT_OPTIONS[number];

// 14 Nama Crew Mandor SF PG2
export const MANDOR_NAMES = [
  'Agus Supriyadi',
  'Hari M',
  'Nico B',
  'Taufiq N',
  'Ali M',
  'Dhimas K',
  'Andy H',
  'Wagino',
  'Dody Y',
  'Sunarto',
  'Surohman',
  'Surya Adi',
  'Syaefudin',
  'Agung Afrizal',
] as const;

// 14 Nama Crew Driver (10 SF PG2 + 4 SKT)
export const DRIVER_PG2_NAMES = [
  'A Rizal',
  'Hadi Dwi',
  'Wakidi',
  'Sarwono',
  'Wahyono',
  'Misran',
  'Agus Sutarno',
  'Ilman Lail',
  'Untung',
  'Kasim',
] as const;

export const DRIVER_SKT_NAMES = [
  'Riski (SKT)',
  'Hari (SKT)',
  'Bagus (SKT)',
  'Dwiki (SKT)',
] as const;

export const DRIVER_NAMES = [
  ...DRIVER_PG2_NAMES,
  ...DRIVER_SKT_NAMES,
] as const;

// Master 17 Aktifitas / Kegiatan Operasional Alat Berat PG2
export const MASTER_AKTIVITAS: MasterAktivitas[] = [
  { code: '1113151740', name: 'Aplikasi LOB Mekanis' },
  { code: '1311131710', name: 'Aplikasi GA3' },
  { code: '1311131711', name: 'Pupuk spray mek. <ppk>' },
  { code: '1313111111', name: 'Pestisida spray mek. <Hpt>' },
  { code: '1313111113', name: 'Insektisida I Setelah Forcing' },
  { code: '1313111115', name: 'Insektisida II Setelah Forcing' },
  { code: '1313111138', name: 'Insektisida III Setelah Forcing' },
  { code: '1315131111', name: 'Herb.pre plant./emerg. mek.' },
  { code: '1315131113', name: 'Herb.post plant./emerg. mek.' },
  { code: '1315131123', name: 'Herbisida booster Mekanis' },
  { code: '1321111111', name: 'Forcing 1 (satu) mek.' },
  { code: '1321111311', name: 'Forcing 2 (dua) mek.' },
  { code: '1321111511', name: 'Forcing 3 ! (tiga) ... mek.' },
  { code: '1321131111', name: 'Reforcing 1 (satu) mek.' },
  { code: '1321131311', name: 'Reforcing 2 ! (dua) ... mek.' },
  { code: '1323111311', name: 'Suplay air mek.' },
  { code: '1325111111', name: 'Ripening mek.' },
];

export const INITIAL_OPERATORS: Operator[] = [
  { id: 'mnd-1', name: 'Agus Supriyadi', role: 'Crew Mandor', assignedUnit: 'BSC 05', phone: '0812-3456-7001' },
  { id: 'mnd-2', name: 'Hari M', role: 'Crew Mandor', assignedUnit: 'BSC 07', phone: '0812-3456-7002' },
  { id: 'mnd-3', name: 'Nico B', role: 'Crew Mandor', assignedUnit: 'BSC 08', phone: '0812-3456-7003' },
  { id: 'mnd-4', name: 'Taufiq N', role: 'Crew Mandor', assignedUnit: 'BSC 10', phone: '0812-3456-7004' },
  { id: 'mnd-5', name: 'Ali M', role: 'Crew Mandor', assignedUnit: 'BDF 02', phone: '0812-3456-7005' },
  { id: 'mnd-6', name: 'Dhimas K', role: 'Crew Mandor', assignedUnit: 'BDF 07', phone: '0812-3456-7006' },
  { id: 'mnd-7', name: 'Andy H', role: 'Crew Mandor', assignedUnit: 'BDF 09', phone: '0812-3456-7007' },
  { id: 'mnd-8', name: 'Wagino', role: 'Crew Mandor', phone: '0812-3456-7008' },
  { id: 'mnd-9', name: 'Dody Y', role: 'Crew Mandor', phone: '0812-3456-7009' },
  { id: 'mnd-10', name: 'Sunarto', role: 'Crew Mandor', phone: '0812-3456-7010' },
  { id: 'mnd-11', name: 'Surohman', role: 'Crew Mandor', phone: '0812-3456-7011' },
  { id: 'mnd-12', name: 'Surya Adi', role: 'Crew Mandor', phone: '0812-3456-7012' },
  { id: 'mnd-13', name: 'Syaefudin', role: 'Crew Mandor', phone: '0812-3456-7013' },
  { id: 'mnd-14', name: 'Agung Afrizal', role: 'Crew Mandor', phone: '0812-3456-7014' },
];

export const INITIAL_DRIVERS: Driver[] = [
  { id: 'drv-1', name: 'A Rizal', role: 'Driver SF PG2', assignedUnit: 'BSC 05', phone: '0812-3456-7015' },
  { id: 'drv-2', name: 'Hadi Dwi', role: 'Driver SF PG2', assignedUnit: 'BSC 07', phone: '0812-3456-7016' },
  { id: 'drv-3', name: 'Wakidi', role: 'Driver SF PG2', assignedUnit: 'BSC 08', phone: '0812-3456-7017' },
  { id: 'drv-4', name: 'Sarwono', role: 'Driver SF PG2', assignedUnit: 'BSC 10', phone: '0812-3456-7018' },
  { id: 'drv-5', name: 'Wahyono', role: 'Driver SF PG2', assignedUnit: 'BDF 02', phone: '0812-3456-7019' },
  { id: 'drv-6', name: 'Misran', role: 'Driver SF PG2', assignedUnit: 'BDF 07', phone: '0812-3456-7020' },
  { id: 'drv-7', name: 'Agus Sutarno', role: 'Driver SF PG2', assignedUnit: 'BDF 09', phone: '0812-3456-7021' },
  { id: 'drv-8', name: 'Ilman Lail', role: 'Driver SF PG2', phone: '0812-3456-7022' },
  { id: 'drv-9', name: 'Untung', role: 'Driver SF PG2', phone: '0812-3456-7023' },
  { id: 'drv-10', name: 'Kasim', role: 'Driver SF PG2', phone: '0812-3456-7028' },
  { id: 'drv-11', name: 'Riski (SKT)', role: 'Driver SKT', phone: '0812-3456-7024' },
  { id: 'drv-12', name: 'Hari (SKT)', role: 'Driver SKT', phone: '0812-3456-7025' },
  { id: 'drv-13', name: 'Bagus (SKT)', role: 'Driver SKT', phone: '0812-3456-7026' },
  { id: 'drv-14', name: 'Dwiki (SKT)', role: 'Driver SKT', phone: '0812-3456-7027' },
];

export const INITIAL_UNITS: Unit[] = [
  {
    id: 'u-1',
    code: 'BSC 05',
    badge: 'B5',
    badgeColor: 'bg-purple-600',
    name: 'Boom Sprayer Cameco Farm',
    category: 'Boom Sprayer',
    personel: 'PG2',
    mandor: 'Agus Supriyadi',
    operator: 'Agus Supriyadi',
    operator1: 'Agus Supriyadi',
    driver: 'A Rizal',
    operator2: 'A Rizal',
    shift: 'Pagi (06.00 - 15.00)',
    lastCheck: 'Siap digunakan',
    progress: 100,
    status: 'Siap',
    location: 'Agus Supriyadi',
    fuelLevel: '',
    pressureBar: 0,
    engineHours: '',
    notes: 'Unit siap dioperasikan oleh admin.',
  },
  {
    id: 'u-2',
    code: 'BSC 07',
    badge: 'B7',
    badgeColor: 'bg-blue-600',
    name: 'Boom Sprayer Cameco Farm',
    category: 'Boom Sprayer',
    personel: 'PG2',
    mandor: 'Hari M',
    operator: 'Hari M',
    operator1: 'Hari M',
    driver: 'Hadi Dwi',
    operator2: 'Hadi Dwi',
    shift: 'Pagi (06.00 - 15.00)',
    lastCheck: 'Siap digunakan',
    progress: 100,
    status: 'Siap',
    location: 'Hari M',
    fuelLevel: '',
    pressureBar: 0,
    engineHours: '',
    notes: 'Unit siap dioperasikan oleh admin.',
  },
  {
    id: 'u-3',
    code: 'BSC 08',
    badge: 'B8',
    badgeColor: 'bg-indigo-600',
    name: 'Boom Sprayer Cameco Farm',
    category: 'Boom Sprayer',
    personel: 'OP2',
    mandor: 'Nico B',
    operator: 'Nico B',
    operator1: 'Nico B',
    driver: 'Wakidi',
    operator2: 'Wakidi',
    shift: 'Sore (15.00 - 22.00)',
    lastCheck: 'Siap digunakan',
    progress: 100,
    status: 'Siap',
    location: 'Nico B',
    fuelLevel: '',
    pressureBar: 0,
    engineHours: '',
    notes: 'Unit siap dioperasikan oleh admin.',
  },
  {
    id: 'u-4',
    code: 'BSC 10',
    badge: 'B10',
    badgeColor: 'bg-teal-600',
    name: 'Boom Sprayer Cameco Farm',
    category: 'Boom Sprayer',
    personel: 'OP2',
    mandor: 'Taufiq N',
    operator: 'Taufiq N',
    operator1: 'Taufiq N',
    driver: 'Sarwono',
    operator2: 'Sarwono',
    shift: 'Pagi (06.00 - 15.00)',
    lastCheck: 'Siap digunakan',
    progress: 100,
    status: 'Siap',
    location: 'Taufiq N',
    fuelLevel: '',
    pressureBar: 0,
    engineHours: '',
    notes: 'Unit siap dioperasikan oleh admin.',
  },
  {
    id: 'u-5',
    code: 'BDF 02',
    badge: 'D2',
    badgeColor: 'bg-amber-600',
    name: 'Boom Double Farm Co',
    category: 'Boom Double',
    personel: 'FM4',
    mandor: 'Ali M',
    operator: 'Ali M',
    operator1: 'Ali M',
    driver: 'Wahyono',
    operator2: 'Wahyono',
    shift: 'Sore (15.00 - 22.00)',
    lastCheck: 'Siap digunakan',
    progress: 100,
    status: 'Siap',
    location: 'Ali M',
    fuelLevel: '',
    pressureBar: 0,
    engineHours: '',
    notes: 'Unit siap dioperasikan oleh admin.',
  },
  {
    id: 'u-6',
    code: 'BDF 07',
    badge: 'D7',
    badgeColor: 'bg-emerald-600',
    name: 'Boom Double Farm Co',
    category: 'Boom Double',
    personel: 'FM4',
    mandor: 'Dhimas K',
    operator: 'Dhimas K',
    operator1: 'Dhimas K',
    driver: 'Misran',
    operator2: 'Misran',
    shift: 'Pagi (06.00 - 15.00)',
    lastCheck: 'Siap digunakan',
    progress: 100,
    status: 'Siap',
    location: 'Dhimas K',
    fuelLevel: '',
    pressureBar: 0,
    engineHours: '',
    notes: 'Unit siap dioperasikan oleh admin.',
  },
  {
    id: 'u-7',
    code: 'BDF 09',
    badge: 'D9',
    badgeColor: 'bg-rose-600',
    name: 'Boom Double Farm Co',
    category: 'Boom Double',
    personel: 'PG2',
    mandor: 'Andy H',
    operator: 'Andy H',
    operator1: 'Andy H',
    driver: 'Agus Sutarno',
    operator2: 'Agus Sutarno',
    shift: 'Malam (22.00 - 04.00)',
    lastCheck: 'Siap digunakan',
    progress: 100,
    status: 'Siap',
    location: 'Andy H',
    fuelLevel: '',
    pressureBar: 0,
    engineHours: '',
    notes: 'Unit siap dioperasikan oleh admin.',
  },
];

export const INITIAL_ACTIVITIES: InspectionActivity[] = [];

export const DAMAGE_CATEGORIES = [
  'Mesin / Engine',
  'Sistem Spray / Nozzle',
  'Hidrolik & Boom',
  'Undercarriage',
  'Transmisi',
  'Kelistrikan',
  'Ban & Roda',
  'Lainnya',
] as const;

export const DAMAGE_SEVERITIES = [
  'Kritis (Stop Operasi)',
  'Sedang (Perlu Perbaikan)',
  'Ringan (Bisa Operasi)',
] as const;

export const INITIAL_DAMAGE_REPORTS: DamageReport[] = [];

export const DEFAULT_USERS: (UserAuth & { passwordHint: string })[] = [
  {
    id: 'user-admin',
    username: 'admin',
    name: 'Admin SF PG2',
    role: 'Admin SF PG2',
    roleTitle: 'Dispatcher & Data Entry',
    department: 'Smart Farm PG2 - GGF',
    badgeColor: 'bg-orange-500',
    avatarLetter: 'A',
    loginTime: '30 Okt 2026, 07:00 WIB',
    passwordHint: 'admin123',
  },
  {
    id: 'user-kasie',
    username: 'kasie',
    name: 'KaSie SF PG2',
    role: 'KaSie SF PG2',
    roleTitle: 'Koordinator Lapangan / Pengawas',
    department: 'Smart Farm PG2 - GGF',
    badgeColor: 'bg-emerald-600',
    avatarLetter: 'K',
    loginTime: '30 Okt 2026, 07:30 WIB',
    passwordHint: 'kasie123',
  },
  {
    id: 'user-kabag',
    username: 'kabag',
    name: 'Kabag SF PG2',
    role: 'Kabag SF PG2',
    roleTitle: 'Subdept Head',
    department: 'Smart Farm PG2 - GGF',
    badgeColor: 'bg-blue-600',
    avatarLetter: 'B',
    loginTime: '30 Okt 2026, 08:00 WIB',
    passwordHint: 'kabag123',
  },
  {
    id: 'user-operator',
    username: 'operator',
    name: 'Operator Lapangan',
    role: 'Operator Lapangan',
    roleTitle: 'Crew & Pelaksana Operasi',
    department: 'Smart Farm PG2 - GGF',
    badgeColor: 'bg-purple-600',
    avatarLetter: 'O',
    loginTime: '30 Okt 2026, 06:15 WIB',
    passwordHint: 'operator123',
  },
];

export const GUDANG_OPTIONS = ['M201', 'M202', 'M203'] as const;

export const INITIAL_RENCANA_KERJA: RencanaKerja[] = [];

export const INITIAL_REALISASI_RECORDS: RealisasiRecord[] = [];

export const INITIAL_HM_RECORDS: import('../types').HmRecord[] = [];

export const HM_KET_OPTIONS = ['OFF', 'REGULER', 'FORCING', 'STANDBY', 'RUSAK / MAINT'] as const;

export const HM_POSISI_OPTIONS = ['OP2', 'PG2', 'FM4', 'DIVISI 01', 'DIVISI 02', 'DIVISI 03', 'DIVISI 04', 'DIVISI 05'] as const;
