export interface Unit {
  id: string;
  code: string; // e.g. 'BSC 05'
  badge: string; // e.g. 'B5'
  badgeColor: string; // e.g. 'bg-purple-600'
  name: string; // 'Boom Sprayer Cameco Farm' or 'Boom Double Farm Co'
  category: 'Boom Sprayer' | 'Boom Double';
  personel: 'PG2' | 'OP2' | 'FM4' | 'OFF' | string; // Dropdown: PG2, OP2, FM4, OFF
  operator: string; // Crew Mandor (Dropdown)
  operator1?: string; // Backwards-compatible Mandor
  operator2?: string; // Backwards-compatible Driver
  mandor?: string; // Crew Mandor
  driver?: string; // Crew Driver
  shift: 'Pagi (06.00 - 15.00)' | 'Sore (15.00 - 22.00)' | 'Malam (22.00 - 04.00)' | 'OFF' | string; // Dropdown: Shift kerja
  lastCheck: string; // e.g. '28 Okt 2026, 08:30 WIB' or 'Belum ada'
  inspector?: string;
  progress: number; // 0 - 100
  status: 'Siap' | 'Perlu perhatian' | 'Belum siap';
  location: string;
  fuelLevel: number | string; // 0 - 100 or text/string
  pressureBar: number;
  engineHours: number | string; // HM value (string or number)
  notes?: string;
  damageDescription?: string;
  damageImages?: string[];
}

export interface Operator {
  id: string;
  name: string;
  role: 'Crew Mandor' | 'Operator Utama' | 'Operator Cadangan' | 'Teknisi' | string;
  assignedUnit?: string;
  phone: string;
}

export interface Driver {
  id: string;
  name: string;
  role: 'Driver SF PG2' | 'Driver SKT' | string;
  assignedUnit?: string;
  phone?: string;
}

export interface InspectionActivity {
  id: string;
  unitCode: string;
  title: string;
  timeAgo: string;
  author: string;
  type: 'ready' | 'update' | 'warning';
}

export interface DamageReport {
  id: string;
  unitId: string;
  unitCode: string;
  unitName: string;
  personel?: string; // PG2, OP2, FM4
  shift: string; // Pagi (06.00 - 15.00), Sore ( 15.00 - 22.00 ), Malam ( 22.00 - 04.00 )
  reportedBy: string; // Operator name from dropdown
  category: 'Mesin / Engine' | 'Sistem Spray / Nozzle' | 'Hidrolik & Boom' | 'Undercarriage' | 'Transmisi' | 'Kelistrikan' | 'Ban & Roda' | 'Lainnya' | string;
  severity: 'Kritis (Stop Operasi)' | 'Sedang (Perlu Perbaikan)' | 'Ringan (Bisa Operasi)';
  description: string;
  imageUrl?: string; // Foto kerusakan unit (Base64 atau URL)
  images?: string[]; // Kumpulan foto kerusakan
  partNeeded?: string;
  status: 'Menunggu Penanganan' | 'Dalam Perbaikan' | 'Selesai Diperbaiki';
  dateReported: string;
  actionTaken?: string;
}

export interface UserAuth {
  id: string;
  username: string;
  name: string;
  role: 'Admin SF PG2' | 'Admin' | 'KaSie SF PG2' | 'Kabag SF PG2' | 'Operator Lapangan' | string;
  roleTitle: string; // e.g. 'Dispatcher & Data Entry', 'Koordinator Lapangan', 'Subdept Head'
  department: string; // 'Smart Farm PG2 - GGF'
  badgeColor: string; // e.g. 'bg-orange-500', 'bg-emerald-600'
  avatarLetter: string;
  loginTime: string;
}

export interface MasterAktivitas {
  code: string;
  name: string;
  category?: string;
}

export interface MasterLokasi {
  lokasi: string;
  plantationCode: string;
  luasBruto: number;
  luasNetto: number;
}

export type LuasDisplayMode = 'both' | 'bruto' | 'netto';
export type GudangCode = 'M201' | 'M202' | 'M203' | string;

export interface RencanaKerjaItem {
  id?: string;
  aktivitas: string;
  aktivitasCode?: string;
  lokasi: string;
  plantationCode?: string;
  gudang?: GudangCode; // M201, M202, M203
  luas?: number | string; // Luasan manual yang diketik admin
  keteranganLuas?: 'Netto' | 'Bruto' | 'Netto & Bruto' | 'Standar' | string; // Dropdown manual keterangan luasan
  luasBruto?: number | string;
  luasNetto?: number | string;
}

export interface RencanaKerja {
  id: string;
  unitCode: string;
  unitName: string;
  shift: string;
  mandor: string;
  driver: string;
  targetHa: number;
  targetHaBruto?: number;
  targetHaNetto?: number;
  luasMode?: LuasDisplayMode; // 'both' | 'bruto' | 'netto' - bisa dipilih salah 1 ataupun keduanya
  items: RencanaKerjaItem[]; // Rincian baris Aktivitas | Lokasi | Luas Bruto | Luas Netto
  lokasiList?: string[]; // Daftar lokasi
  plantationCode?: string; // misal 'AW08'
  aktivitasList?: Array<{ code?: string; name: string }>; // Daftar aktivitas
  tanggal: string;
  catatan?: string;
  createdAt?: string;
  // Backwards compatibility
  aktivitas?: string;
  aktivitasCode?: string;
  realisasiHa?: number;
  realisasiHaBruto?: number;
  realisasiHaNetto?: number;
  status?: string;
}

export interface RealisasiRecord {
  id: string;
  lokasi: string;
  aktivitas: string;
  aktivitasCode?: string;
  tanggalRencana: string; // e.g. '07-11-2026'
  jamAplikasi?: string; // e.g. '06:30 - 13:45'
  grupJamAplikasi?: string; // e.g. 'Pagi (06.00 - 15.00)'
  tanggalRealisasi: string; // e.g. '07-11-2026'
  luasHasil: number; // Luas Hasil (ha)
  unitCode?: string; // e.g. 'BSC 07'
  keterangan?: string;
  createdAt: string;
}

export interface MonthlySummary {
  monthKey: string; // 'YYYY-MM', e.g. '2026-11'
  label: string; // e.g. 'November 2026'
  targetBulananHa: number;
  targetForcingHa: number;
  statusBulan: 'Aktif' | 'Tutup Buku';
  catatanBulan?: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface HmRecord {
  id: string;
  tanggal: string; // 'DD-MM-YYYY'
  monthKey?: string; // 'YYYY-MM'
  unitCode: string; // e.g. 'BSC 05', 'BDF 07'
  unitDisplay?: string; // e.g. 'BSC/005', 'BDF007'
  // SHIFT SIANG
  siangRegRcn: number;
  siangRegReal: number;
  siangDriver: string;
  siangHelper1: string;
  siangHelper2: string;
  // SHIFT MALAM
  malamRegRcn: number;
  malamRegReal: number;
  malamFcgRcn: number;
  malamFcgReal: number;
  malamDriver: string;
  malamHelper1: string;
  malamHelper2: string;
  // HM SIANG, HM MALAM REG, HM MALAM FCG
  hmSiangAwal?: number;
  hmSiangAkhir?: number;
  hmMalamRegAwal?: number;
  hmMalamRegAkhir?: number;
  hmMalamFcgAwal?: number;
  hmMalamFcgAkhir?: number;
  // JAM APLIKASI
  jamSiangStart: string;
  jamSiangFinish: string;
  jamMalamStart: string;
  jamMalamFinish: string;
  // KETERANGAN & POSISI UNIT
  ketSiang: string;
  ketMalam: string;
  posisiSiang: string;
  posisiMalam: string;
  createdAt?: string;
}

export interface DriverActivityTimeEntry {
  key: string;
  slots: number[]; // indices 0..47 (15-min intervals across 12h shift)
  totalJam: number;
}

export interface DriverDamageRow {
  id: string;
  jenisKerusakan: string;
  gejalaAwal: string;
  penyebab: string;
}

export interface DriverWorkReport {
  id: string;
  driverName: string;
  unitCode: string;
  unitDigits?: string;
  shiftType: 'Siang' | 'Malam';
  kasieName?: string;
  tugasOperasi: string;
  lokasiKerja: string;
  tanggal: string; // 'DD-MM-YYYY'
  monthKey?: string; // 'YYYY-MM'
  activityTimes: DriverActivityTimeEntry[];
  totalJam: number;
  hmAwal?: string;
  hmAkhir?: string;
  bbmSolar?: string;
  oliMesin?: string;
  oliPto?: string;
  oliTransmisi?: string;
  oliAxle?: string;
  oliHidrolik?: string;
  oliPompaAir?: string;
  grease?: string;
  pressureGroundDrive?: string;
  pressureSpray?: string;
  pressureVane?: string;
  catatanPerbaikan1?: string;
  catatanPerbaikan2?: string;
  tindakanOffTime?: string;
  kabagName?: string;
  kasieApprovalName?: string;
  adminName?: string;
  dibuatTanggal?: string;
  driverSignName?: string;
  checklist: Record<string, '0' | '1' | ''>;
  damageRows: DriverDamageRow[];
  tindakanDiambil?: string;
  diperiksaKasieName?: string;
  createdAt?: string;
}

