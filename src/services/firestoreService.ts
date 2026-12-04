import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  limit,
  serverTimestamp,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';
import { User as FirebaseUser } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  Unit,
  Operator,
  Driver,
  RencanaKerja,
  RealisasiRecord,
  DamageReport,
  InspectionActivity,
  MonthlySummary,
  HmRecord,
} from '../types';
import { parseDateToInfo, parseMonthKey } from '../utils/dateUtils';

export const WORKSPACE_ID = 'sf-pg2';
export const ADMIN_EMAIL = 'Arya041100@gmail.com';

const clip = (val: unknown, maxLen: number): string =>
  String(val ?? '').slice(0, maxLen);

const sanitizeId = (raw: string): string => {
  const cleaned = String(raw || `id-${Date.now()}`).replace(/[^a-zA-Z0-9_\-]/g, '_');
  return cleaned.slice(0, 128) || `id_${Date.now()}`;
};

const stripUndefined = <T extends Record<string, unknown>>(obj: T): T => {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out as T;
};

const formatTimestampFallback = (ts: unknown): string => {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (typeof ts === 'string') return ts;
  return new Date().toISOString();
};

const serializeUnit = (u: Unit, uid: string, includeCreateFields: boolean) => {
  const id = sanitizeId(u.id);
  const category = u.category === 'Boom Double' ? 'Boom Double' : 'Boom Sprayer';
  const status =
    u.status === 'Siap' || u.status === 'Perlu perhatian' || u.status === 'Belum siap'
      ? u.status
      : 'Siap';
  const base: Record<string, unknown> = {
    id,
    workspaceId: WORKSPACE_ID,
    code: clip(u.code, 30) || 'UNIT',
    badge: clip(u.badge || u.code, 10) || 'U',
    badgeColor: u.badgeColor ? clip(u.badgeColor, 50) : undefined,
    name: clip(u.name, 120) || 'Unit SF PG2',
    category,
    personel: u.personel ? clip(u.personel, 20) : undefined,
    operator: u.operator ? clip(u.operator, 80) : undefined,
    operator1: u.operator1 ? clip(u.operator1, 80) : undefined,
    operator2: u.operator2 ? clip(u.operator2, 80) : undefined,
    mandor: u.mandor ? clip(u.mandor, 80) : undefined,
    driver: u.driver ? clip(u.driver, 80) : undefined,
    shift: u.shift ? clip(u.shift, 60) : undefined,
    lastCheck: u.lastCheck ? clip(u.lastCheck, 80) : undefined,
    progress: Math.max(0, Math.min(100, Number(u.progress) || 0)),
    status,
    location: u.location ? clip(u.location, 100) : undefined,
    fuelLevel: u.fuelLevel !== undefined && u.fuelLevel !== '' ? clip(u.fuelLevel, 30) : undefined,
    pressureBar: u.pressureBar !== undefined ? Number(u.pressureBar) || 0 : undefined,
    engineHours: u.engineHours !== undefined && u.engineHours !== '' ? clip(u.engineHours, 40) : undefined,
    notes: u.notes ? clip(u.notes, 500) : undefined,
    damageDescription: u.damageDescription ? clip(u.damageDescription, 1000) : undefined,
    damageImages: Array.isArray(u.damageImages)
      ? u.damageImages.slice(0, 4).map((s) => clip(s, 350000))
      : undefined,
    updatedAt: serverTimestamp(),
  };

  if (includeCreateFields) {
    base.ownerUid = uid;
    base.createdAt = serverTimestamp();
  }
  return stripUndefined(base);
};

const serializeOperator = (op: Operator, uid: string, includeCreateFields: boolean) => {
  const id = sanitizeId(op.id);
  const base: Record<string, unknown> = {
    id,
    workspaceId: WORKSPACE_ID,
    name: clip(op.name, 80) || 'Mandor',
    role: clip(op.role, 60) || 'Crew Mandor',
    assignedUnit: op.assignedUnit ? clip(op.assignedUnit, 30) : undefined,
    phone: clip(op.phone || '-', 30),
    updatedAt: serverTimestamp(),
  };
  if (includeCreateFields) {
    base.ownerUid = uid;
    base.createdAt = serverTimestamp();
  }
  return stripUndefined(base);
};

const serializeDriver = (drv: Driver, uid: string, includeCreateFields: boolean) => {
  const id = sanitizeId(drv.id);
  const base: Record<string, unknown> = {
    id,
    workspaceId: WORKSPACE_ID,
    name: clip(drv.name, 80) || 'Driver',
    role: clip(drv.role, 60) || 'Driver SF PG2',
    assignedUnit: drv.assignedUnit ? clip(drv.assignedUnit, 30) : undefined,
    phone: drv.phone ? clip(drv.phone, 30) : undefined,
    updatedAt: serverTimestamp(),
  };
  if (includeCreateFields) {
    base.ownerUid = uid;
    base.createdAt = serverTimestamp();
  }
  return stripUndefined(base);
};

const serializeRencana = (rk: RencanaKerja, uid: string, includeCreateFields: boolean) => {
  const id = sanitizeId(rk.id);
  const dateInfo = parseDateToInfo(rk.tanggal);
  const cleanItems = (rk.items || []).slice(0, 30).map((it) =>
    stripUndefined({
      id: it.id ? clip(it.id, 80) : undefined,
      aktivitas: clip(it.aktivitas, 160),
      aktivitasCode: it.aktivitasCode ? clip(it.aktivitasCode, 40) : undefined,
      lokasi: clip(it.lokasi, 60),
      plantationCode: it.plantationCode ? clip(it.plantationCode, 30) : undefined,
      gudang: it.gudang ? clip(it.gudang, 20) : undefined,
      luas: it.luas !== undefined ? it.luas : undefined,
      keteranganLuas: it.keteranganLuas ? clip(it.keteranganLuas, 40) : undefined,
      luasBruto: it.luasBruto !== undefined ? it.luasBruto : undefined,
      luasNetto: it.luasNetto !== undefined ? it.luasNetto : undefined,
    })
  );

  const luasMode =
    rk.luasMode === 'bruto' || rk.luasMode === 'netto' || rk.luasMode === 'both'
      ? rk.luasMode
      : 'both';

  const base: Record<string, unknown> = {
    id,
    workspaceId: WORKSPACE_ID,
    unitCode: clip(rk.unitCode, 30) || 'UNIT',
    unitName: clip(rk.unitName, 120),
    shift: clip(rk.shift, 60),
    mandor: clip(rk.mandor, 80),
    driver: clip(rk.driver, 80),
    targetHa: Math.max(0, Number(rk.targetHa) || 0),
    targetHaBruto: rk.targetHaBruto !== undefined ? Math.max(0, Number(rk.targetHaBruto) || 0) : undefined,
    targetHaNetto: rk.targetHaNetto !== undefined ? Math.max(0, Number(rk.targetHaNetto) || 0) : undefined,
    luasMode,
    items: cleanItems,
    lokasiList: Array.isArray(rk.lokasiList) ? rk.lokasiList.slice(0, 30).map((s) => clip(s, 60)) : undefined,
    plantationCode: rk.plantationCode ? clip(rk.plantationCode, 30) : undefined,
    aktivitasList: Array.isArray(rk.aktivitasList)
      ? rk.aktivitasList.slice(0, 30).map((a) => stripUndefined({ code: a.code ? clip(a.code, 40) : undefined, name: clip(a.name, 160) }))
      : undefined,
    tanggal: clip(rk.tanggal || dateInfo.ddmmyyyy, 30),
    monthKey: dateInfo.monthKey,
    catatan: rk.catatan !== undefined ? clip(rk.catatan, 600) : undefined,
    aktivitas: rk.aktivitas ? clip(rk.aktivitas, 500) : undefined,
    aktivitasCode: rk.aktivitasCode ? clip(rk.aktivitasCode, 40) : undefined,
    realisasiHa: rk.realisasiHa !== undefined ? Number(rk.realisasiHa) || 0 : undefined,
    realisasiHaBruto: rk.realisasiHaBruto !== undefined ? Number(rk.realisasiHaBruto) || 0 : undefined,
    realisasiHaNetto: rk.realisasiHaNetto !== undefined ? Number(rk.realisasiHaNetto) || 0 : undefined,
    status: rk.status ? clip(rk.status, 40) : undefined,
    updatedAt: serverTimestamp(),
  };

  if (includeCreateFields) {
    base.ownerUid = uid;
    base.createdAt = serverTimestamp();
  }
  return stripUndefined(base);
};

const serializeRealisasi = (rec: RealisasiRecord, uid: string, includeCreateFields: boolean) => {
  const id = sanitizeId(rec.id);
  const dateInfo = parseDateToInfo(rec.tanggalRealisasi || rec.tanggalRencana);
  const base: Record<string, unknown> = {
    id,
    workspaceId: WORKSPACE_ID,
    lokasi: clip(rec.lokasi, 60) || '-',
    aktivitas: clip(rec.aktivitas, 160) || '-',
    aktivitasCode: rec.aktivitasCode ? clip(rec.aktivitasCode, 40) : undefined,
    tanggalRencana: clip(rec.tanggalRencana, 30) || dateInfo.ddmmyyyy,
    jamAplikasi: rec.jamAplikasi ? clip(rec.jamAplikasi, 60) : undefined,
    grupJamAplikasi: rec.grupJamAplikasi ? clip(rec.grupJamAplikasi, 60) : undefined,
    tanggalRealisasi: clip(rec.tanggalRealisasi, 30) || dateInfo.ddmmyyyy,
    monthKey: dateInfo.monthKey,
    luasHasil: Math.max(0, Number(rec.luasHasil) || 0),
    unitCode: rec.unitCode ? clip(rec.unitCode, 30) : undefined,
    keterangan: rec.keterangan ? clip(rec.keterangan, 500) : undefined,
    updatedAt: serverTimestamp(),
  };

  if (includeCreateFields) {
    base.ownerUid = uid;
    base.createdAt = serverTimestamp();
  }
  return stripUndefined(base);
};

const serializeDamageReport = (rep: DamageReport, uid: string, includeCreateFields: boolean) => {
  const id = sanitizeId(rep.id);
  const dateInfo = parseDateToInfo(rep.dateReported);
  const base: Record<string, unknown> = {
    id,
    workspaceId: WORKSPACE_ID,
    unitId: sanitizeId(rep.unitId || rep.unitCode),
    unitCode: clip(rep.unitCode, 30) || 'UNIT',
    unitName: clip(rep.unitName, 120) || 'Unit SF PG2',
    personel: rep.personel ? clip(rep.personel, 20) : undefined,
    shift: clip(rep.shift, 60) || 'Pagi (06.00 - 15.00)',
    reportedBy: clip(rep.reportedBy, 80) || 'Admin',
    category: clip(rep.category, 80) || 'Lainnya',
    severity:
      rep.severity === 'Kritis (Stop Operasi)' ||
      rep.severity === 'Sedang (Perlu Perbaikan)' ||
      rep.severity === 'Ringan (Bisa Operasi)'
        ? rep.severity
        : 'Sedang (Perlu Perbaikan)',
    description: clip(rep.description, 1200) || '-',
    imageUrl: rep.imageUrl ? clip(rep.imageUrl, 350000) : undefined,
    images: Array.isArray(rep.images)
      ? rep.images.slice(0, 4).map((s) => clip(s, 350000))
      : undefined,
    partNeeded: rep.partNeeded ? clip(rep.partNeeded, 300) : undefined,
    status:
      rep.status === 'Menunggu Penanganan' ||
      rep.status === 'Dalam Perbaikan' ||
      rep.status === 'Selesai Diperbaiki'
        ? rep.status
        : 'Menunggu Penanganan',
    dateReported: clip(rep.dateReported, 40) || dateInfo.ddmmyyyy,
    monthKey: dateInfo.monthKey,
    actionTaken: rep.actionTaken ? clip(rep.actionTaken, 600) : undefined,
    updatedAt: serverTimestamp(),
  };

  if (includeCreateFields) {
    base.ownerUid = uid;
    base.createdAt = serverTimestamp();
  }
  return stripUndefined(base);
};

const toOptionalNum = (val: unknown): number | undefined => {
  if (val === undefined || val === null || val === '') return undefined;
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(0, n) : undefined;
};

const serializeHmRecord = (rec: HmRecord, uid: string, includeCreateFields: boolean) => {
  const id = sanitizeId(rec.id);
  const dateInfo = parseDateToInfo(rec.tanggal);
  const base: Record<string, unknown> = {
    id,
    workspaceId: WORKSPACE_ID,
    tanggal: clip(rec.tanggal || dateInfo.ddmmyyyy, 30),
    monthKey: dateInfo.monthKey,
    unitCode: clip(rec.unitCode, 30) || 'UNIT',
    unitDisplay: rec.unitDisplay ? clip(rec.unitDisplay, 30) : undefined,
    siangRegRcn: Math.max(0, Number(rec.siangRegRcn) || 0),
    siangRegReal: Math.max(0, Number(rec.siangRegReal) || 0),
    siangDriver: clip(rec.siangDriver, 80),
    siangHelper1: clip(rec.siangHelper1, 80),
    siangHelper2: clip(rec.siangHelper2, 80),
    malamRegRcn: Math.max(0, Number(rec.malamRegRcn) || 0),
    malamRegReal: Math.max(0, Number(rec.malamRegReal) || 0),
    malamFcgRcn: Math.max(0, Number(rec.malamFcgRcn) || 0),
    malamFcgReal: Math.max(0, Number(rec.malamFcgReal) || 0),
    malamDriver: clip(rec.malamDriver, 80),
    malamHelper1: clip(rec.malamHelper1, 80),
    malamHelper2: clip(rec.malamHelper2, 80),
    hmSiangAwal: toOptionalNum(rec.hmSiangAwal),
    hmSiangAkhir: toOptionalNum(rec.hmSiangAkhir),
    hmMalamRegAwal: toOptionalNum(rec.hmMalamRegAwal),
    hmMalamRegAkhir: toOptionalNum(rec.hmMalamRegAkhir),
    hmMalamFcgAwal: toOptionalNum(rec.hmMalamFcgAwal),
    hmMalamFcgAkhir: toOptionalNum(rec.hmMalamFcgAkhir),
    jamSiangStart: clip(rec.jamSiangStart, 20),
    jamSiangFinish: clip(rec.jamSiangFinish, 20),
    jamMalamStart: clip(rec.jamMalamStart, 20),
    jamMalamFinish: clip(rec.jamMalamFinish, 20),
    ketSiang: clip(rec.ketSiang, 80),
    ketMalam: clip(rec.ketMalam, 80),
    posisiSiang: clip(rec.posisiSiang, 60),
    posisiMalam: clip(rec.posisiMalam, 60),
    updatedAt: serverTimestamp(),
  };

  if (includeCreateFields) {
    base.ownerUid = uid;
    base.createdAt = serverTimestamp();
  }
  return stripUndefined(base);
};

export type UserRoleType = 'Admin SF PG2' | 'Admin' | 'KaSie SF PG2' | 'Kabag SF PG2' | 'Operator Lapangan';

export const PENDING_PROFILE_STORAGE_KEY = 'sf_pg2_pending_profile';

const ensureProfileInFlight = new Map<string, Promise<UserRoleType>>();

const consumePendingProfile = (email?: string | null) => {
  try {
    const raw = sessionStorage.getItem(PENDING_PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      email?: string;
      displayName?: string;
      role?: 'Admin' | 'KaSie SF PG2' | 'Kabag SF PG2' | 'Operator Lapangan';
    };
    if (
      parsed.email &&
      email &&
      parsed.email.toLowerCase() === email.toLowerCase()
    ) {
      sessionStorage.removeItem(PENDING_PROFILE_STORAGE_KEY);
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
};

export async function ensureUserProfile(
  user: FirebaseUser,
  options?: {
    displayName?: string;
    role?: 'Admin' | 'KaSie SF PG2' | 'Kabag SF PG2' | 'Operator Lapangan';
  }
): Promise<UserRoleType> {
  const existingTask = ensureProfileInFlight.get(user.uid);
  if (existingTask) return existingTask;

  const task = (async (): Promise<UserRoleType> => {
    const pending = consumePendingProfile(user.email);
    const effectiveDisplayName = options?.displayName || pending?.displayName;
    const effectiveRoleOption = options?.role || pending?.role;

    const isDefaultAdmin =
      Boolean(user.emailVerified) &&
      (user.email || '').toLowerCase() === ADMIN_EMAIL.toLowerCase();
    const userPath = `users/${user.uid}`;
    const userRef = doc(db, 'users', user.uid);

    const validRoles: UserRoleType[] = [
      'Admin SF PG2',
      'Admin',
      'KaSie SF PG2',
      'Kabag SF PG2',
      'Operator Lapangan',
    ];
    const requestedRole: 'Admin' | 'KaSie SF PG2' | 'Kabag SF PG2' | 'Operator Lapangan' =
      effectiveRoleOption === 'Admin' ||
      effectiveRoleOption === 'KaSie SF PG2' ||
      effectiveRoleOption === 'Kabag SF PG2'
        ? effectiveRoleOption
        : 'Operator Lapangan';

    const syncWork = (async (): Promise<UserRoleType> => {
      try {
        const snap = await getDoc(userRef);
        const chosenName = clip(
          effectiveDisplayName || user.displayName || user.email?.split('@')[0] || 'Pengguna SF PG2',
          120
        );

        let resolvedRole: UserRoleType = isDefaultAdmin ? 'Admin SF PG2' : requestedRole;

        if (!snap.exists()) {
          const writes: Array<Promise<unknown>> = [
            setDoc(userRef, {
              uid: user.uid,
              email: clip(user.email || 'user@sfpg2.local', 200),
              displayName: chosenName,
              role: resolvedRole,
              department: 'Smart Farm PG2 - GGF',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }),
          ];
          if (isDefaultAdmin) {
            writes.push(
              setDoc(
                doc(db, 'admins', user.uid),
                {
                  uid: user.uid,
                  email: clip(user.email || ADMIN_EMAIL, 200),
                  grantedAt: serverTimestamp(),
                },
                { merge: true }
              )
            );
          }
          await Promise.all(writes);
          return resolvedRole;
        }

        const existingData = snap.data();
        const existingRole = existingData?.role as UserRoleType | undefined;
        if (!isDefaultAdmin && existingRole && validRoles.includes(existingRole)) {
          resolvedRole = existingRole;
        }

        const nextName = clip(
          effectiveDisplayName || user.displayName || existingData?.displayName || 'Pengguna SF PG2',
          120
        );
        if (nextName !== existingData?.displayName) {
          updateDoc(userRef, {
            displayName: nextName,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }

        if (isDefaultAdmin) {
          const adminRef = doc(db, 'admins', user.uid);
          getDoc(adminRef)
            .then((adminSnap) => {
              if (!adminSnap.exists()) {
                return setDoc(adminRef, {
                  uid: user.uid,
                  email: clip(user.email || ADMIN_EMAIL, 200),
                  grantedAt: serverTimestamp(),
                });
              }
            })
            .catch(() => {});
          return 'Admin SF PG2';
        }

        return resolvedRole;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, userPath);
      }
    })();

    const fallbackRole: UserRoleType = isDefaultAdmin ? 'Admin SF PG2' : requestedRole;
    const timeoutFallback = new Promise<UserRoleType>((resolve) => {
      setTimeout(() => resolve(fallbackRole), 3500);
    });

    return Promise.race([syncWork, timeoutFallback]);
  })();

  ensureProfileInFlight.set(user.uid, task);
  try {
    return await task;
  } finally {
    ensureProfileInFlight.delete(user.uid);
  }
}

export interface WorkspaceCallbacks {
  onUnits: (items: Unit[]) => void;
  onOperators: (items: Operator[]) => void;
  onDrivers: (items: Driver[]) => void;
  onRencana: (items: RencanaKerja[]) => void;
  onRealisasi: (items: RealisasiRecord[]) => void;
  onDamageReports: (items: DamageReport[]) => void;
  onActivities: (items: InspectionActivity[]) => void;
  onMonthlySummaries: (items: MonthlySummary[]) => void;
  onHmRecords: (items: HmRecord[]) => void;
}

export function subscribeWorkspaceCollections(callbacks: WorkspaceCallbacks): () => void {
  const unsubs: Array<() => void> = [];

  const listen = <T>(
    colName: string,
    mapper: (data: Record<string, unknown>, id: string) => T,
    onData: (items: T[]) => void
  ) => {
    const q = query(collection(db, colName), where('workspaceId', '==', WORKSPACE_ID));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => mapper(d.data() as Record<string, unknown>, d.id));
        onData(items);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, colName);
      }
    );
    unsubs.push(unsub);
  };

  listen<Unit>(
    'units',
    (d, id) => ({
      id,
      code: String(d.code || ''),
      badge: String(d.badge || ''),
      badgeColor: String(d.badgeColor || 'bg-slate-700'),
      name: String(d.name || ''),
      category: d.category === 'Boom Double' ? 'Boom Double' : 'Boom Sprayer',
      personel: String(d.personel || 'PG2'),
      operator: String(d.operator || d.mandor || ''),
      operator1: String(d.operator1 || d.mandor || ''),
      operator2: String(d.operator2 || d.driver || ''),
      mandor: String(d.mandor || d.operator || ''),
      driver: String(d.driver || d.operator2 || ''),
      shift: String(d.shift || 'Pagi (06.00 - 15.00)'),
      lastCheck: String(d.lastCheck || 'Siap digunakan'),
      progress: Number(d.progress ?? 100),
      status:
        d.status === 'Siap' || d.status === 'Perlu perhatian' || d.status === 'Belum siap'
          ? d.status
          : 'Siap',
      location: String(d.location || ''),
      fuelLevel: String(d.fuelLevel ?? ''),
      pressureBar: Number(d.pressureBar ?? 0),
      engineHours: String(d.engineHours ?? ''),
      notes: d.notes ? String(d.notes) : undefined,
      damageDescription: d.damageDescription ? String(d.damageDescription) : undefined,
      damageImages: Array.isArray(d.damageImages) ? (d.damageImages as string[]) : undefined,
    }),
    (items) => {
      items.sort((a, b) => a.id.localeCompare(b.id));
      callbacks.onUnits(items);
    }
  );

  listen<Operator>(
    'operators',
    (d, id) => ({
      id,
      name: String(d.name || ''),
      role: String(d.role || 'Crew Mandor'),
      assignedUnit: d.assignedUnit ? String(d.assignedUnit) : undefined,
      phone: String(d.phone || '-'),
    }),
    (items) => {
      items.sort((a, b) => a.name.localeCompare(b.name));
      callbacks.onOperators(items);
    }
  );

  listen<Driver>(
    'drivers',
    (d, id) => ({
      id,
      name: String(d.name || ''),
      role: String(d.role || 'Driver SF PG2'),
      assignedUnit: d.assignedUnit ? String(d.assignedUnit) : undefined,
      phone: d.phone ? String(d.phone) : undefined,
    }),
    (items) => {
      items.sort((a, b) => a.name.localeCompare(b.name));
      callbacks.onDrivers(items);
    }
  );

  listen<RencanaKerja>(
    'rencanaKerja',
    (d, id) => ({
      id,
      unitCode: String(d.unitCode || ''),
      unitName: String(d.unitName || ''),
      shift: String(d.shift || ''),
      mandor: String(d.mandor || ''),
      driver: String(d.driver || ''),
      targetHa: Number(d.targetHa ?? 0),
      targetHaBruto: d.targetHaBruto !== undefined ? Number(d.targetHaBruto) : undefined,
      targetHaNetto: d.targetHaNetto !== undefined ? Number(d.targetHaNetto) : undefined,
      luasMode:
        d.luasMode === 'bruto' || d.luasMode === 'netto' || d.luasMode === 'both'
          ? d.luasMode
          : 'both',
      items: Array.isArray(d.items) ? (d.items as RencanaKerja['items']) : [],
      lokasiList: Array.isArray(d.lokasiList) ? (d.lokasiList as string[]) : undefined,
      plantationCode: d.plantationCode ? String(d.plantationCode) : undefined,
      aktivitasList: Array.isArray(d.aktivitasList)
        ? (d.aktivitasList as RencanaKerja['aktivitasList'])
        : undefined,
      tanggal: String(d.tanggal || ''),
      catatan: d.catatan ? String(d.catatan) : undefined,
      createdAt: formatTimestampFallback(d.createdAt),
      aktivitas: d.aktivitas ? String(d.aktivitas) : undefined,
      aktivitasCode: d.aktivitasCode ? String(d.aktivitasCode) : undefined,
      realisasiHa: d.realisasiHa !== undefined ? Number(d.realisasiHa) : undefined,
      realisasiHaBruto: d.realisasiHaBruto !== undefined ? Number(d.realisasiHaBruto) : undefined,
      realisasiHaNetto: d.realisasiHaNetto !== undefined ? Number(d.realisasiHaNetto) : undefined,
      status: d.status ? String(d.status) : undefined,
    }),
    (items) => {
      items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      callbacks.onRencana(items);
    }
  );

  listen<RealisasiRecord>(
    'realisasi',
    (d, id) => ({
      id,
      lokasi: String(d.lokasi || ''),
      aktivitas: String(d.aktivitas || ''),
      aktivitasCode: d.aktivitasCode ? String(d.aktivitasCode) : undefined,
      tanggalRencana: String(d.tanggalRencana || ''),
      jamAplikasi: d.jamAplikasi ? String(d.jamAplikasi) : undefined,
      grupJamAplikasi: d.grupJamAplikasi ? String(d.grupJamAplikasi) : undefined,
      tanggalRealisasi: String(d.tanggalRealisasi || ''),
      luasHasil: Number(d.luasHasil ?? 0),
      unitCode: d.unitCode ? String(d.unitCode) : undefined,
      keterangan: d.keterangan ? String(d.keterangan) : undefined,
      createdAt: formatTimestampFallback(d.createdAt),
    }),
    (items) => {
      items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      callbacks.onRealisasi(items);
    }
  );

  listen<DamageReport>(
    'damageReports',
    (d, id) => ({
      id,
      unitId: String(d.unitId || ''),
      unitCode: String(d.unitCode || ''),
      unitName: String(d.unitName || ''),
      personel: d.personel ? String(d.personel) : undefined,
      shift: String(d.shift || ''),
      reportedBy: String(d.reportedBy || ''),
      category: String(d.category || 'Lainnya'),
      severity:
        d.severity === 'Kritis (Stop Operasi)' ||
        d.severity === 'Sedang (Perlu Perbaikan)' ||
        d.severity === 'Ringan (Bisa Operasi)'
          ? d.severity
          : 'Sedang (Perlu Perbaikan)',
      description: String(d.description || ''),
      imageUrl: d.imageUrl ? String(d.imageUrl) : undefined,
      images: Array.isArray(d.images) ? (d.images as string[]) : undefined,
      partNeeded: d.partNeeded ? String(d.partNeeded) : undefined,
      status:
        d.status === 'Menunggu Penanganan' ||
        d.status === 'Dalam Perbaikan' ||
        d.status === 'Selesai Diperbaiki'
          ? d.status
          : 'Menunggu Penanganan',
      dateReported: String(d.dateReported || ''),
      actionTaken: d.actionTaken ? String(d.actionTaken) : undefined,
    }),
    (items) => {
      items.sort((a, b) => b.id.localeCompare(a.id));
      callbacks.onDamageReports(items);
    }
  );

  listen<InspectionActivity & { createdIso?: string }>(
    'activities',
    (d, id) => ({
      id,
      unitCode: String(d.unitCode || ''),
      title: String(d.title || ''),
      timeAgo: String(d.timeAgo || 'Baru saja'),
      author: String(d.author || ''),
      type:
        d.type === 'ready' || d.type === 'warning' || d.type === 'update'
          ? d.type
          : 'update',
      createdIso: formatTimestampFallback(d.createdAt),
    }),
    (items) => {
      items.sort((a, b) => (b.createdIso || '').localeCompare(a.createdIso || ''));
      callbacks.onActivities(items.slice(0, 15));
    }
  );

  listen<MonthlySummary>(
    'monthlySummaries',
    (d, id) => ({
      monthKey: String(d.monthKey || id),
      label: String(d.label || parseMonthKey(String(d.monthKey || id)).label),
      targetBulananHa: Number(d.targetBulananHa ?? 0),
      targetForcingHa: Number(d.targetForcingHa ?? 0),
      statusBulan: d.statusBulan === 'Tutup Buku' ? 'Tutup Buku' : 'Aktif',
      catatanBulan: d.catatanBulan ? String(d.catatanBulan) : undefined,
      updatedBy: d.updatedBy ? String(d.updatedBy) : undefined,
      updatedAt: formatTimestampFallback(d.updatedAt),
    }),
    (items) => {
      items.sort((a, b) => b.monthKey.localeCompare(a.monthKey));
      callbacks.onMonthlySummaries(items);
    }
  );

  listen<HmRecord>(
    'hmRecords',
    (d, id) => ({
      id,
      tanggal: String(d.tanggal || ''),
      monthKey: d.monthKey ? String(d.monthKey) : undefined,
      unitCode: String(d.unitCode || ''),
      unitDisplay: d.unitDisplay ? String(d.unitDisplay) : undefined,
      siangRegRcn: Number(d.siangRegRcn ?? 0),
      siangRegReal: Number(d.siangRegReal ?? 0),
      siangDriver: String(d.siangDriver || ''),
      siangHelper1: String(d.siangHelper1 || ''),
      siangHelper2: String(d.siangHelper2 || ''),
      malamRegRcn: Number(d.malamRegRcn ?? 0),
      malamRegReal: Number(d.malamRegReal ?? 0),
      malamFcgRcn: Number(d.malamFcgRcn ?? 0),
      malamFcgReal: Number(d.malamFcgReal ?? 0),
      malamDriver: String(d.malamDriver || ''),
      malamHelper1: String(d.malamHelper1 || ''),
      malamHelper2: String(d.malamHelper2 || ''),
      hmSiangAwal: d.hmSiangAwal !== undefined ? Number(d.hmSiangAwal) : undefined,
      hmSiangAkhir: d.hmSiangAkhir !== undefined ? Number(d.hmSiangAkhir) : undefined,
      hmMalamRegAwal: d.hmMalamRegAwal !== undefined ? Number(d.hmMalamRegAwal) : undefined,
      hmMalamRegAkhir: d.hmMalamRegAkhir !== undefined ? Number(d.hmMalamRegAkhir) : undefined,
      hmMalamFcgAwal: d.hmMalamFcgAwal !== undefined ? Number(d.hmMalamFcgAwal) : undefined,
      hmMalamFcgAkhir: d.hmMalamFcgAkhir !== undefined ? Number(d.hmMalamFcgAkhir) : undefined,
      jamSiangStart: String(d.jamSiangStart || ''),
      jamSiangFinish: String(d.jamSiangFinish || ''),
      jamMalamStart: String(d.jamMalamStart || ''),
      jamMalamFinish: String(d.jamMalamFinish || ''),
      ketSiang: String(d.ketSiang || 'OFF'),
      ketMalam: String(d.ketMalam || 'OFF'),
      posisiSiang: String(d.posisiSiang || ''),
      posisiMalam: String(d.posisiMalam || ''),
      createdAt: formatTimestampFallback(d.createdAt),
    }),
    (items) => {
      items.sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || ''));
      callbacks.onHmRecords(items);
    }
  );

  return () => {
    unsubs.forEach((u) => u());
  };
}

export async function seedWorkspaceIfEmpty(
  uid: string,
  initial: {
    units: Unit[];
    operators: Operator[];
    drivers: Driver[];
    rencanaKerjaList: RencanaKerja[];
    realisasiList: RealisasiRecord[];
    damageReports: DamageReport[];
    hmRecords?: HmRecord[];
    activities?: InspectionActivity[];
  }
): Promise<void> {
  try {
    const [existingUnitsSnap, existingHmSnap] = await Promise.all([
      getDocs(query(collection(db, 'units'), where('workspaceId', '==', WORKSPACE_ID), limit(1))),
      getDocs(query(collection(db, 'hmRecords'), where('workspaceId', '==', WORKSPACE_ID), limit(1))),
    ]);

    const needUnitsSeed = existingUnitsSnap.empty;
    const needHmSeed = existingHmSnap.empty && Boolean(initial.hmRecords && initial.hmRecords.length > 0);
    if (!needUnitsSeed && !needHmSeed) return;

    const batch = writeBatch(db);
    if (needUnitsSeed) {
      initial.units.forEach((u) => {
        const id = sanitizeId(u.id);
        batch.set(doc(db, 'units', id), serializeUnit(u, uid, true));
      });
      initial.operators.forEach((op) => {
        const id = sanitizeId(op.id);
        batch.set(doc(db, 'operators', id), serializeOperator(op, uid, true));
      });
      initial.drivers.forEach((drv) => {
        const id = sanitizeId(drv.id);
        batch.set(doc(db, 'drivers', id), serializeDriver(drv, uid, true));
      });
      initial.rencanaKerjaList.slice(0, 50).forEach((rk) => {
        const id = sanitizeId(rk.id);
        batch.set(doc(db, 'rencanaKerja', id), serializeRencana(rk, uid, true));
      });
      initial.realisasiList.slice(0, 50).forEach((rec) => {
        const id = sanitizeId(rec.id);
        batch.set(doc(db, 'realisasi', id), serializeRealisasi(rec, uid, true));
      });
      initial.damageReports.slice(0, 50).forEach((rep) => {
        const id = sanitizeId(rep.id);
        batch.set(doc(db, 'damageReports', id), serializeDamageReport(rep, uid, true));
      });
      (initial.activities || []).slice(0, 15).forEach((act) => {
        const id = sanitizeId(act.id);
        batch.set(
          doc(db, 'activities', id),
          stripUndefined({
            id,
            workspaceId: WORKSPACE_ID,
            ownerUid: uid,
            unitCode: clip(act.unitCode, 30) || 'UNIT',
            title: clip(act.title, 200) || 'Pembaruan',
            timeAgo: act.timeAgo ? clip(act.timeAgo, 50) : 'Baru saja',
            author: act.author ? clip(act.author, 80) : undefined,
            type: act.type === 'ready' || act.type === 'warning' ? act.type : 'update',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      });
    }

    if (needHmSeed && initial.hmRecords) {
      initial.hmRecords.slice(0, 50).forEach((hm) => {
        const id = sanitizeId(hm.id);
        batch.set(doc(db, 'hmRecords', id), serializeHmRecord(hm, uid, true));
      });
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'units');
  }
}

export async function upsertUnitDoc(unit: Unit, uid: string): Promise<void> {
  const id = sanitizeId(unit.id);
  const path = `units/${id}`;
  const ref = doc(db, 'units', id);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, serializeUnit(unit, uid, true));
    } else {
      await updateDoc(ref, serializeUnit(unit, uid, false));
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function createOperatorDoc(op: Operator, uid: string): Promise<void> {
  const id = sanitizeId(op.id);
  try {
    await setDoc(doc(db, 'operators', id), serializeOperator(op, uid, true));
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `operators/${id}`);
  }
}

export async function upsertRencanaDoc(rk: RencanaKerja, uid: string): Promise<void> {
  const id = sanitizeId(rk.id);
  const path = `rencanaKerja/${id}`;
  const ref = doc(db, 'rencanaKerja', id);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, serializeRencana(rk, uid, true));
    } else {
      await updateDoc(ref, serializeRencana(rk, uid, false));
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteRencanaDoc(id: string): Promise<void> {
  const safeId = sanitizeId(id);
  try {
    await deleteDoc(doc(db, 'rencanaKerja', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `rencanaKerja/${safeId}`);
  }
}

export async function upsertRealisasiDoc(rec: RealisasiRecord, uid: string): Promise<void> {
  const id = sanitizeId(rec.id);
  const path = `realisasi/${id}`;
  const ref = doc(db, 'realisasi', id);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, serializeRealisasi(rec, uid, true));
    } else {
      await updateDoc(ref, serializeRealisasi(rec, uid, false));
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteRealisasiDoc(id: string): Promise<void> {
  const safeId = sanitizeId(id);
  try {
    await deleteDoc(doc(db, 'realisasi', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `realisasi/${safeId}`);
  }
}

export async function upsertDamageReportDoc(rep: DamageReport, uid: string): Promise<void> {
  const id = sanitizeId(rep.id);
  const path = `damageReports/${id}`;
  const ref = doc(db, 'damageReports', id);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, serializeDamageReport(rep, uid, true));
    } else {
      await updateDoc(ref, serializeDamageReport(rep, uid, false));
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteDamageReportDoc(id: string): Promise<void> {
  const safeId = sanitizeId(id);
  try {
    await deleteDoc(doc(db, 'damageReports', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `damageReports/${safeId}`);
  }
}

export async function createActivityDoc(act: InspectionActivity, uid: string): Promise<void> {
  const id = sanitizeId(act.id);
  try {
    await setDoc(
      doc(db, 'activities', id),
      stripUndefined({
        id,
        workspaceId: WORKSPACE_ID,
        ownerUid: uid,
        unitCode: clip(act.unitCode, 30) || 'UNIT',
        title: clip(act.title, 200) || 'Pembaruan',
        timeAgo: act.timeAgo ? clip(act.timeAgo, 50) : 'Baru saja',
        author: act.author ? clip(act.author, 80) : undefined,
        type: act.type === 'ready' || act.type === 'warning' ? act.type : 'update',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `activities/${id}`);
  }
}

export async function upsertMonthlySummaryDoc(summary: MonthlySummary, uid: string): Promise<void> {
  const mKey = summary.monthKey.match(/^\d{4}-\d{2}$/) ? summary.monthKey : parseDateToInfo().monthKey;
  const path = `monthlySummaries/${mKey}`;
  const ref = doc(db, 'monthlySummaries', mKey);
  try {
    const snap = await getDoc(ref);
    const payload = stripUndefined({
      monthKey: mKey,
      workspaceId: WORKSPACE_ID,
      label: clip(summary.label || parseMonthKey(mKey).label, 40),
      targetBulananHa: Math.max(0, Number(summary.targetBulananHa) || 0),
      targetForcingHa: Math.max(0, Number(summary.targetForcingHa) || 0),
      statusBulan: summary.statusBulan === 'Tutup Buku' ? 'Tutup Buku' : 'Aktif',
      catatanBulan: summary.catatanBulan ? clip(summary.catatanBulan, 800) : undefined,
      updatedBy: summary.updatedBy ? clip(summary.updatedBy, 120) : undefined,
      updatedAt: serverTimestamp(),
    });
    if (!snap.exists()) {
      await setDoc(ref, {
        ...payload,
        ownerUid: uid,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, payload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function upsertHmRecordDoc(rec: HmRecord, uid: string): Promise<void> {
  const id = sanitizeId(rec.id);
  const path = `hmRecords/${id}`;
  const ref = doc(db, 'hmRecords', id);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, serializeHmRecord(rec, uid, true));
    } else {
      await updateDoc(ref, serializeHmRecord(rec, uid, false));
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteHmRecordDoc(id: string): Promise<void> {
  const safeId = sanitizeId(id);
  try {
    await deleteDoc(doc(db, 'hmRecords', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `hmRecords/${safeId}`);
  }
}
