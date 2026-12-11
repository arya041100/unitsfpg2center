import React, { useState, useEffect, useMemo, useRef } from 'react';
import { onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import { auth, testConnection } from './firebase';
import {
  ensureUserProfile,
  subscribeWorkspaceCollections,
  seedWorkspaceIfEmpty,
  upsertUnitDoc,
  createOperatorDoc,
  upsertRencanaDoc,
  deleteRencanaDoc,
  upsertRealisasiDoc,
  deleteRealisasiDoc,
  upsertDamageReportDoc,
  deleteDamageReportDoc,
  createActivityDoc,
  upsertMonthlySummaryDoc,
  upsertHmRecordDoc,
  deleteHmRecordDoc,
  upsertDriverReportDoc,
  deleteDriverReportDoc,
} from './services/firestoreService';
import {
  parseDateToInfo,
  parseMonthKey,
  getTodayDateInfo,
  MONTH_NAMES_ID,
} from './utils/dateUtils';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { OverviewView } from './components/OverviewView';
import { DataUnitView } from './components/DataUnitView';
import { MonitoringView } from './components/MonitoringView';
import { LaporanView } from './components/LaporanView';
import { JadwalPemeriksaanView } from './components/JadwalPemeriksaanView';
import { KerusakanView } from './components/KerusakanView';
import { LoginView } from './components/LoginView';
import { RencanaKerjaView } from './components/RencanaKerjaView';
import { RealisasiView } from './components/RealisasiView';
import { InputHmView } from './components/InputHmView';
import { RealHmView } from './components/RealHmView';
import { LaporanDriverView } from './components/LaporanDriverView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { INITIAL_UNITS, INITIAL_OPERATORS, INITIAL_DRIVERS, INITIAL_ACTIVITIES, INITIAL_DAMAGE_REPORTS, INITIAL_RENCANA_KERJA, INITIAL_REALISASI_RECORDS, INITIAL_HM_RECORDS } from './data/mockData';
import { Unit, Operator, Driver, InspectionActivity, DamageReport, UserAuth, RencanaKerja, RealisasiRecord, MonthlySummary, HmRecord, DriverWorkReport } from './types';
import { Compass, LayoutGrid, CalendarRange, ClipboardCheck, Wrench, Loader2, AlertCircle, X } from 'lucide-react';

// Driver names that must NEVER be in Crew Mandor list
const DRIVER_NAME_SET = new Set([
  'a rizal', 'hadi dwi', 'wakidi', 'sarwono', 'wahyono', 'misran',
  'agus sutarno', 'ilman lail', 'untung', 'kasim',
  'riski (skt)', 'hari (skt)', 'bagus (skt)', 'dwiki (skt)',
]);

const isMandorAllowed = (name: string) => {
  const lower = name.toLowerCase().trim();
  if (DRIVER_NAME_SET.has(lower)) return false;
  if (lower.includes('(skt)') || lower.includes('rizal') || lower.includes('wakidi') || lower.includes('sarwono') || lower.includes('sutarno') || lower.includes('kasim')) return false;
  return true;
};

export default function App() {
  const [currentTab, setCurrentTab] = useState<string>('overview');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const todayDateInfo = useMemo(() => getTodayDateInfo(), []);
  const getTodayDateStr = () => {
    const now = new Date();
    return `${now.getDate()} ${MONTH_NAMES_ID[now.getMonth()]} ${now.getFullYear()}`;
  };

  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateStr());
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(todayDateInfo.monthKey);
  const [selectedDayFilter, setSelectedDayFilter] = useState<string>('all'); // 'all' | 'DD-MM-YYYY'

  // Firebase Auth & Cloud Sync State
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncRevision, setSyncRevision] = useState<number>(0);

  // User Auth State (strictly tied to Firebase Auth so every device stays in sync)
  const [currentUser, setCurrentUser] = useState<UserAuth | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Load from localStorage or defaults
  const [units, setUnits] = useState<Unit[]>(() => {
    try {
      const saved = localStorage.getItem('sf_pg2_units_v9');
      if (saved) {
        const parsed: Unit[] = JSON.parse(saved);
        return parsed.map((u, idx) => {
          const init = INITIAL_UNITS[idx];
          const rawMandor = u.mandor || u.operator || u.operator1 || init?.mandor || 'Agus Supriyadi';
          const validMandor = isMandorAllowed(rawMandor) ? rawMandor : (init?.mandor || 'Agus Supriyadi');
          const validDriver = u.driver || u.operator2 || init?.driver || 'A Rizal';
          return {
            ...u,
            mandor: validMandor,
            operator: validMandor,
            operator1: validMandor,
            driver: validDriver,
            operator2: validDriver,
            location: validMandor,
            inspector: undefined,
          };
        });
      }
    } catch (e) {
      // ignore
    }
    return INITIAL_UNITS;
  });

  // Crew Mandors list (14 nama)
  const [operators, setOperators] = useState<Operator[]>(() => {
    try {
      const saved = localStorage.getItem('sf_pg2_mandors_v8');
      if (saved) {
        const parsed: Operator[] = JSON.parse(saved);
        const filtered = parsed.filter((op) => isMandorAllowed(op.name));
        const existingNames = new Set(filtered.map((op) => op.name.toLowerCase().trim()));
        const missing = INITIAL_OPERATORS.filter((op) => !existingNames.has(op.name.toLowerCase().trim()));
        const combined = [...filtered, ...missing];
        if (combined.length > 0) return combined;
      }
    } catch (e) {
      // ignore
    }
    return INITIAL_OPERATORS;
  });

  // Crew Drivers list (14 nama: 10 PG2 + 4 SKT)
  const [drivers, setDrivers] = useState<Driver[]>(() => {
    try {
      const saved = localStorage.getItem('sf_pg2_drivers_v8');
      if (saved) {
        const parsed: Driver[] = JSON.parse(saved);
        if (parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return INITIAL_DRIVERS;
  });

  const [damageReports, setDamageReports] = useState<DamageReport[]>(() => {
    try {
      const saved = localStorage.getItem('sf_pg2_damage_v2');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      // ignore
    }
    return INITIAL_DAMAGE_REPORTS;
  });

  const [activities, setActivities] = useState<InspectionActivity[]>(() => {
    try {
      const saved = localStorage.getItem('sf_pg2_activities_v4');
      if (saved) {
        const parsed: InspectionActivity[] = JSON.parse(saved);
        return parsed.map((a) => ({ ...a, author: '' }));
      }
    } catch (e) {
      // ignore
    }
    return INITIAL_ACTIVITIES;
  });

  const [rencanaKerjaList, setRencanaKerjaList] = useState<RencanaKerja[]>(() => {
    try {
      const saved = localStorage.getItem('sf_pg2_rencana_v7');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_RENCANA_KERJA;
  });

  const [realisasiList, setRealisasiList] = useState<RealisasiRecord[]>(() => {
    try {
      const saved = localStorage.getItem('sf_pg2_realisasi_v2');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_REALISASI_RECORDS;
  });

  const [monthlySummaries, setMonthlySummaries] = useState<MonthlySummary[]>(() => {
    try {
      const saved = localStorage.getItem('sf_pg2_monthly_v1');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [];
  });

  const [hmRecords, setHmRecords] = useState<HmRecord[]>(() => {
    try {
      const saved = localStorage.getItem('sf_pg2_hm_v1');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_HM_RECORDS;
  });

  const [driverReports, setDriverReports] = useState<DriverWorkReport[]>(() => {
    try {
      const saved = localStorage.getItem('sf_pg2_driver_reports_v1');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [];
  });

  // Latest local state refs for initial cloud seeding when signed in
  const latestDataRef = useRef({
    units,
    operators,
    drivers,
    rencanaKerjaList,
    realisasiList,
    damageReports,
    hmRecords,
    activities,
  });
  latestDataRef.current = {
    units,
    operators,
    drivers,
    rencanaKerjaList,
    realisasiList,
    damageReports,
    hmRecords,
    activities,
  };

  const workspaceReadyRef = useRef(false);
  const seededAttemptRef = useRef(false);

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('sf_pg2_units_v9', JSON.stringify(units));
    } catch (e) {}
  }, [units]);

  useEffect(() => {
    try {
      localStorage.setItem('sf_pg2_mandors_v8', JSON.stringify(operators));
    } catch (e) {}
  }, [operators]);

  useEffect(() => {
    try {
      localStorage.setItem('sf_pg2_drivers_v8', JSON.stringify(drivers));
    } catch (e) {}
  }, [drivers]);

  useEffect(() => {
    try {
      localStorage.setItem('sf_pg2_damage_v2', JSON.stringify(damageReports));
    } catch (e) {}
  }, [damageReports]);

  useEffect(() => {
    try {
      localStorage.setItem('sf_pg2_activities_v4', JSON.stringify(activities));
    } catch (e) {}
  }, [activities]);

  useEffect(() => {
    try {
      localStorage.setItem('sf_pg2_rencana_v7', JSON.stringify(rencanaKerjaList));
    } catch (e) {}
  }, [rencanaKerjaList]);

  useEffect(() => {
    try {
      localStorage.setItem('sf_pg2_realisasi_v2', JSON.stringify(realisasiList));
    } catch (e) {}
  }, [realisasiList]);

  useEffect(() => {
    try {
      localStorage.setItem('sf_pg2_monthly_v1', JSON.stringify(monthlySummaries));
    } catch (e) {}
  }, [monthlySummaries]);

  useEffect(() => {
    try {
      localStorage.setItem('sf_pg2_hm_v1', JSON.stringify(hmRecords));
    } catch (e) {}
  }, [hmRecords]);

  useEffect(() => {
    try {
      localStorage.setItem('sf_pg2_driver_reports_v1', JSON.stringify(driverReports));
    } catch (e) {}
  }, [driverReports]);

  const uidSuffix = () => Math.random().toString(36).slice(2, 6);

  // Firebase Auth state listener (runs once on mount)
  useEffect(() => {
    testConnection().catch(() => {});

    let activeAuthUid: string | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        activeAuthUid = null;
        setFirebaseUser(null);
        setCurrentUser(null);
        setSyncError(null);
        localStorage.removeItem('sf_pg2_auth_user');
        workspaceReadyRef.current = false;
        seededAttemptRef.current = false;
        setIsAuthChecking(false);
        return;
      }

      activeAuthUid = fbUser.uid;
      setFirebaseUser(fbUser);

      try {
        const verifiedRole = await ensureUserProfile(fbUser);
        if (activeAuthUid !== fbUser.uid) return;
        const nowStr = new Intl.DateTimeFormat('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date());
        const displayName = fbUser.displayName || fbUser.email?.split('@')[0] || 'Pengguna SF PG2';
        const authUser: UserAuth = {
          id: fbUser.uid,
          username: fbUser.email || displayName,
          name: displayName,
          role: verifiedRole,
          roleTitle:
            verifiedRole === 'Admin SF PG2'
              ? 'Admin Cloud & Dispatcher'
              : verifiedRole === 'Admin'
                ? 'Admin SF PG2'
                : verifiedRole === 'Kabag SF PG2'
                  ? 'Kepala Bagian SF PG2'
                  : verifiedRole === 'KaSie SF PG2'
                    ? 'Kepala Seksi SF PG2'
                    : 'Tim Operasional SF PG2',
          department: 'Smart Farm PG2 - GGF',
          badgeColor:
            verifiedRole === 'Admin SF PG2' || verifiedRole === 'Admin'
              ? 'bg-orange-500'
              : verifiedRole === 'Kabag SF PG2' || verifiedRole === 'KaSie SF PG2'
                ? 'bg-blue-600'
                : 'bg-emerald-600',
          avatarLetter: displayName.charAt(0).toUpperCase(),
          loginTime: `${nowStr} WIB`,
        };
        setCurrentUser(authUser);
        localStorage.setItem('sf_pg2_auth_user', JSON.stringify(authUser));
      } catch (err) {
        console.error('Failed ensuring user profile:', err);
        const fallbackName = fbUser.displayName || fbUser.email?.split('@')[0] || 'Pengguna SF PG2';
        setCurrentUser({
          id: fbUser.uid,
          username: fbUser.email || fallbackName,
          name: fallbackName,
          role: 'Operator Lapangan',
          roleTitle: 'Tim Operasional SF PG2',
          department: 'Smart Farm PG2 - GGF',
          badgeColor: 'bg-emerald-600',
          avatarLetter: fallbackName.charAt(0).toUpperCase(),
          loginTime: 'Aktif',
        });
      } finally {
        setIsAuthChecking(false);
      }
    });

    return () => {
      activeAuthUid = null;
      unsubAuth();
    };
  }, []);

  // Real-time workspace subscriptions — attach immediately upon auth without blocking on seeding
  useEffect(() => {
    if (!firebaseUser) return;

    workspaceReadyRef.current = true;
    const unsubWorkspace = subscribeWorkspaceCollections({
      onUnits: (items) => {
        if (items.length > 0) setUnits(items);
      },
      onOperators: (items) => {
        if (items.length > 0) setOperators(items);
      },
      onDrivers: (items) => {
        if (items.length > 0) setDrivers(items);
      },
      onRencana: (items) => {
        setRencanaKerjaList(items);
      },
      onRealisasi: (items) => {
        setRealisasiList(items);
      },
      onDamageReports: (items) => {
        setDamageReports(items);
      },
      onActivities: (items) => {
        if (items.length > 0) setActivities(items);
      },
      onMonthlySummaries: (items) => {
        setMonthlySummaries(items);
      },
      onHmRecords: (items) => {
        setHmRecords(items);
      },
      onDriverReports: (items) => {
        setDriverReports(items);
      },
      onError: (colName, err) => {
        reportSyncFailure(`sinkronisasi (${colName})`, err);
      },
    });

    if (!seededAttemptRef.current) {
      seededAttemptRef.current = true;
      seedWorkspaceIfEmpty(firebaseUser.uid, latestDataRef.current).catch((e) =>
        console.error('Initial cloud seed error:', e)
      );
    }

    return () => {
      unsubWorkspace();
    };
  }, [firebaseUser?.uid, syncRevision]);

  // All DD-MM-YYYY dates that have recorded data (for calendar dots)
  const activeDates = useMemo(() => {
    const set = new Set<string>();
    rencanaKerjaList.forEach((r) => set.add(parseDateToInfo(r.tanggal).ddmmyyyy));
    realisasiList.forEach((r) => set.add(parseDateToInfo(r.tanggalRealisasi || r.tanggalRencana).ddmmyyyy));
    damageReports.forEach((d) => set.add(parseDateToInfo(d.dateReported).ddmmyyyy));
    hmRecords.forEach((h) => set.add(parseDateToInfo(h.tanggal).ddmmyyyy));
    driverReports.forEach((dr) => set.add(parseDateToInfo(dr.tanggal).ddmmyyyy));
    return Array.from(set);
  }, [rencanaKerjaList, realisasiList, damageReports, hmRecords, driverReports]);

  const handleHeaderDateChange = (dateStr: string) => {
    setSelectedDate(dateStr);
    const info = parseDateToInfo(dateStr);
    setSelectedMonthKey(info.monthKey);
    setSelectedDayFilter(info.ddmmyyyy);
  };

  const handleSelectAllDays = () => {
    setSelectedDayFilter('all');
  };

  const handleMonthChange = (mKey: string) => {
    setSelectedMonthKey(mKey);
    setSelectedDayFilter('all');
    const parsed = parseMonthKey(mKey);
    const now = new Date();
    const dayNum =
      parsed.year === now.getFullYear() && parsed.monthIndex === now.getMonth()
        ? now.getDate()
        : 1;
    setSelectedDate(`${dayNum} ${MONTH_NAMES_ID[parsed.monthIndex]} ${parsed.year}`);
  };

  const reportSyncFailure = (actionLabel: string, err: unknown) => {
    console.error(`Failed ${actionLabel}:`, err);
    let rawMsg = err instanceof Error ? err.message : String(err || '');
    if (rawMsg.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(rawMsg) as { error?: string };
        if (parsed.error) rawMsg = parsed.error;
      } catch {
        // keep rawMsg
      }
    }
    const lower = rawMsg.toLowerCase();

    if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
      setSyncError(
        `Akses simpan/sinkronisasi ${actionLabel} ditolak server. Pastikan Anda login dengan akun tim SF PG2 yang aktif.`
      );
    } else if (lower.includes('resource-exhausted') || lower.includes('quota exceeded')) {
      setSyncError(
        `Kuota harian server cloud tercapai saat memproses ${actionLabel}. Data sementara tersimpan di perangkat ini.`
      );
    } else if (lower.includes('invalid-argument') || lower.includes('exceeds') || lower.includes('longer than')) {
      setSyncError(
        `Ukuran/format data ${actionLabel} ditolak server. Periksa kembali isian atau kurangi lampiran foto.`
      );
    } else if (lower.includes('offline') || lower.includes('unavailable') || lower.includes('network')) {
      setSyncError(
        `Koneksi internet terputus saat menyinkronkan ${actionLabel}. Periksa sinyal lalu tekan Hubungkan Ulang.`
      );
    } else {
      setSyncError(`Gagal menyinkronkan ${actionLabel} ke server (${rawMsg || 'coba Hubungkan Ulang'}).`);
    }
  };

  const handleSaveMonthlySummary = (summary: MonthlySummary) => {
    const activeFbUser = firebaseUser || auth.currentUser;
    const enriched: MonthlySummary = {
      ...summary,
      updatedBy: currentUser?.name || activeFbUser?.email || 'Admin',
      updatedAt: new Date().toISOString(),
    };
    setMonthlySummaries((prev) => {
      const exists = prev.some((m) => m.monthKey === enriched.monthKey);
      const next = exists
        ? prev.map((m) => (m.monthKey === enriched.monthKey ? enriched : m))
        : [enriched, ...prev];
      return next.sort((a, b) => b.monthKey.localeCompare(a.monthKey));
    });
    if (activeFbUser) {
      upsertMonthlySummaryDoc(enriched, activeFbUser.uid).catch((e) =>
        reportSyncFailure('target bulanan', e)
      );
    }
  };

  const handleAddRencana = (item: RencanaKerja) => {
    const activeFbUser = firebaseUser || auth.currentUser;
    setRencanaKerjaList((prev) => [item, ...prev]);
    if (activeFbUser) {
      upsertRencanaDoc(item, activeFbUser.uid, true)
        .then(() => setSyncError(null))
        .catch((e) => reportSyncFailure('rencana kerja baru', e));
    }
  };

  const handleUpdateRencana = (item: RencanaKerja) => {
    const activeFbUser = firebaseUser || auth.currentUser;
    setRencanaKerjaList((prev) => prev.map((r) => (r.id === item.id ? item : r)));
    if (activeFbUser) {
      upsertRencanaDoc(item, activeFbUser.uid)
        .then(() => setSyncError(null))
        .catch((e) => reportSyncFailure('pembaruan rencana kerja', e));
    }
  };

  const handleDeleteRencana = (id: string) => {
    const activeFbUser = firebaseUser || auth.currentUser;
    setRencanaKerjaList((prev) => prev.filter((r) => r.id !== id));
    if (activeFbUser) {
      deleteRencanaDoc(id)
        .then(() => setSyncError(null))
        .catch((e) => reportSyncFailure('penghapusan rencana kerja', e));
    }
  };

  const handleAddRealisasi = (record: RealisasiRecord) => {
    const activeFbUser = firebaseUser || auth.currentUser;
    setRealisasiList((prev) => [record, ...prev]);
    if (activeFbUser) {
      upsertRealisasiDoc(record, activeFbUser.uid, true)
        .then(() => setSyncError(null))
        .catch((e) => reportSyncFailure('realisasi baru', e));
    }
    if (record.unitCode) {
      const updatedRks: RencanaKerja[] = [];
      const currentRencanaList = latestDataRef.current.rencanaKerjaList;
      const nextList = currentRencanaList.map((rk) => {
        if (rk.unitCode === record.unitCode) {
          const currentReal = Number(rk.realisasiHaNetto ?? rk.realisasiHa ?? 0);
          const updatedVal = Number((currentReal + record.luasHasil).toFixed(2));
          const nextRk = {
            ...rk,
            realisasiHa: updatedVal,
            realisasiHaNetto: updatedVal,
          };
          updatedRks.push(nextRk);
          return nextRk;
        }
        return rk;
      });
      if (updatedRks.length > 0) {
        setRencanaKerjaList(nextList);
        if (firebaseUser) {
          updatedRks.forEach((rk) => {
            upsertRencanaDoc(rk, firebaseUser.uid).catch((e) =>
              reportSyncFailure('realisasi pada rencana kerja', e)
            );
          });
        }
      }
    }
  };

  const handleUpdateRealisasi = (record: RealisasiRecord) => {
    const activeFbUser = firebaseUser || auth.currentUser;
    setRealisasiList((prev) => prev.map((r) => (r.id === record.id ? record : r)));
    if (activeFbUser) {
      upsertRealisasiDoc(record, activeFbUser.uid)
        .then(() => setSyncError(null))
        .catch((e) => reportSyncFailure('pembaruan realisasi', e));
    }
  };

  const handleDeleteRealisasi = (id: string) => {
    const activeFbUser = firebaseUser || auth.currentUser;
    setRealisasiList((prev) => prev.filter((r) => r.id !== id));
    if (activeFbUser) {
      deleteRealisasiDoc(id)
        .then(() => setSyncError(null))
        .catch((e) => reportSyncFailure('penghapusan realisasi', e));
    }
  };

  const handleSaveHmRecords = (records: HmRecord[]) => {
    const activeFbUser = firebaseUser || auth.currentUser;
    setHmRecords((prev) => {
      const map = new Map(prev.map((item) => [item.id, item]));
      records.forEach((rec) => {
        map.set(rec.id, rec);
      });
      return Array.from(map.values());
    });
    if (activeFbUser) {
      Promise.all(records.map((rec) => upsertHmRecordDoc(rec, activeFbUser.uid)))
        .then(() => setSyncError(null))
        .catch((e) => reportSyncFailure('data Input HM', e));
    }
  };

  const handleDeleteHmRecord = (id: string) => {
    const activeFbUser = firebaseUser || auth.currentUser;
    setHmRecords((prev) => prev.filter((h) => h.id !== id));
    if (activeFbUser) {
      deleteHmRecordDoc(id)
        .then(() => setSyncError(null))
        .catch((e) => reportSyncFailure('penghapusan data HM', e));
    }
  };

  const handleSaveDriverReport = (report: DriverWorkReport, isNew: boolean) => {
    const activeFbUser = firebaseUser || auth.currentUser;
    setDriverReports((prev) => {
      const exists = prev.some((r) => r.id === report.id);
      return exists ? prev.map((r) => (r.id === report.id ? report : r)) : [report, ...prev];
    });
    if (activeFbUser) {
      upsertDriverReportDoc(report, activeFbUser.uid, isNew)
        .then(() => setSyncError(null))
        .catch((e) => reportSyncFailure('laporan kerja & check list driver', e));
    }
  };

  const handleDeleteDriverReport = (id: string) => {
    const activeFbUser = firebaseUser || auth.currentUser;
    setDriverReports((prev) => prev.filter((r) => r.id !== id));
    if (activeFbUser) {
      deleteDriverReportDoc(id)
        .then(() => setSyncError(null))
        .catch((e) => reportSyncFailure('penghapusan laporan driver', e));
    }
  };

  // Update operator/mandor (index 1) or driver (index 2) in unit
  const handleUpdateUnitOperator = (
    unitId: string,
    operatorIndex: 1 | 2,
    newOperatorName: string
  ) => {
    const target = units.find((u) => u.id === unitId);
    if (!target) return;

    const updatedMandor = operatorIndex === 1 ? newOperatorName : (target.mandor || target.operator || target.operator1 || 'Agus Supriyadi');
    const updatedDriver = operatorIndex === 2 ? newOperatorName : (target.driver || target.operator2 || 'A Rizal');
    const updatedUnitObj: Unit = {
      ...target,
      mandor: updatedMandor,
      operator: updatedMandor,
      operator1: updatedMandor,
      driver: updatedDriver,
      operator2: updatedDriver,
      location: updatedMandor,
    };

    const activeFbUser = firebaseUser || auth.currentUser;
    setUnits((prev) => prev.map((u) => (u.id === unitId ? updatedUnitObj : u)));
    if (activeFbUser) {
      upsertUnitDoc(updatedUnitObj, activeFbUser.uid)
        .then(() => setSyncError(null))
        .catch((e) => reportSyncFailure('operator unit', e));
    }

    const roleLabel = operatorIndex === 1 ? 'Mandor' : 'Driver';
    const newAct: InspectionActivity = {
      id: `act-${Date.now()}-${uidSuffix()}`,
      unitCode: target.code,
      title: `${roleLabel} ${target.code} diubah ke ${newOperatorName}`,
      timeAgo: 'Baru saja',
      author: currentUser?.name || 'Tim',
      type: 'update',
    };
    setActivities((prev) => [newAct, ...prev.slice(0, 14)]);
    if (activeFbUser) {
      createActivityDoc(newAct, activeFbUser.uid).catch(() => {});
    }
  };

  const handleUpdateUnitPersonel = (unitId: string, newPersonel: string) => {
    const target = units.find((u) => u.id === unitId);
    if (!target) return;
    const updatedUnitObj: Unit = { ...target, personel: newPersonel };
    const activeFbUser = firebaseUser || auth.currentUser;

    setUnits((prev) => prev.map((u) => (u.id === unitId ? updatedUnitObj : u)));
    if (activeFbUser) {
      upsertUnitDoc(updatedUnitObj, activeFbUser.uid)
        .then(() => setSyncError(null))
        .catch((e) => reportSyncFailure('personel unit', e));
    }

    const newAct: InspectionActivity = {
      id: `act-${Date.now()}-${uidSuffix()}`,
      unitCode: target.code,
      title: `Personel ${target.code} diubah ke ${newPersonel}`,
      timeAgo: 'Baru saja',
      author: currentUser?.name || 'Tim',
      type: 'update',
    };
    setActivities((prev) => [newAct, ...prev.slice(0, 14)]);
    if (activeFbUser) {
      createActivityDoc(newAct, activeFbUser.uid).catch(() => {});
    }
  };

  const handleUpdateUnitShift = (unitId: string, newShift: string) => {
    const target = units.find((u) => u.id === unitId);
    if (!target) return;
    const updatedUnitObj: Unit = { ...target, shift: newShift };
    const activeFbUser = firebaseUser || auth.currentUser;

    setUnits((prev) => prev.map((u) => (u.id === unitId ? updatedUnitObj : u)));
    if (activeFbUser) {
      upsertUnitDoc(updatedUnitObj, activeFbUser.uid)
        .then(() => setSyncError(null))
        .catch((e) => reportSyncFailure('shift unit', e));
    }

    const newAct: InspectionActivity = {
      id: `act-${Date.now()}-${uidSuffix()}`,
      unitCode: target.code,
      title: `Shift unit ${target.code} diubah ke ${newShift}`,
      timeAgo: 'Baru saja',
      author: currentUser?.name || 'Tim',
      type: 'update',
    };
    setActivities((prev) => [newAct, ...prev.slice(0, 14)]);
    if (activeFbUser) {
      createActivityDoc(newAct, activeFbUser.uid).catch(() => {});
    }
  };

  const handleUpdateUnit = (updatedUnit: Unit) => {
    const activeFbUser = firebaseUser || auth.currentUser;
    setUnits((prev) =>
      prev.map((u) => (u.id === updatedUnit.id ? updatedUnit : u))
    );
    if (activeFbUser) {
      upsertUnitDoc(updatedUnit, activeFbUser.uid)
        .then(() => setSyncError(null))
        .catch((e) => reportSyncFailure('pembaruan unit', e));
    }
  };

  const handleAddUnit = (newUnit: Unit) => {
    const activeFbUser = firebaseUser || auth.currentUser;
    setUnits((prev) => [newUnit, ...prev]);
    const newAct: InspectionActivity = {
      id: `act-${Date.now()}-${uidSuffix()}`,
      unitCode: newUnit.code,
      title: `Unit baru ${newUnit.code} ditambahkan dengan Personel ${newUnit.personel}`,
      timeAgo: 'Baru saja',
      author: currentUser?.name || 'Tim',
      type: 'ready',
    };
    setActivities((prev) => [newAct, ...prev]);
    if (activeFbUser) {
      upsertUnitDoc(newUnit, activeFbUser.uid, true)
        .then(() => setSyncError(null))
        .catch((e) => reportSyncFailure('unit baru', e));
      createActivityDoc(newAct, activeFbUser.uid).catch(() => {});
    }
  };

  const handleAddNewOperator = (
    name: string,
    role: 'Operator Utama' | 'Operator Cadangan' | 'Teknisi' = 'Operator Utama',
    phone: string = '0812-3456-7890'
  ) => {
    if (!isMandorAllowed(name)) return;
    if (operators.some((o) => o.name.toLowerCase() === name.toLowerCase())) {
      return;
    }
    const newOp: Operator = {
      id: `op-${Date.now()}-${uidSuffix()}`,
      name,
      role,
      phone,
    };
    setOperators((prev) => [...prev, newOp]);
    const activeFbUser = firebaseUser || auth.currentUser;
    if (activeFbUser) {
      createOperatorDoc(newOp, activeFbUser.uid).catch((e) =>
        reportSyncFailure('mandor baru', e)
      );
    }
  };

  const handleAddDamageReport = (report: DamageReport) => {
    const activeFbUser = firebaseUser || auth.currentUser;
    setDamageReports((prev) => [report, ...prev]);
    if (activeFbUser) {
      upsertDamageReportDoc(report, activeFbUser.uid, true)
        .then(() => setSyncError(null))
        .catch((e) => reportSyncFailure('laporan kerusakan', e));
    }

    const targetUnit = units.find((u) => u.code === report.unitCode);
    if (targetUnit && !report.severity.includes('Ringan')) {
      const isCritical = report.severity.includes('Kritis');
      const newStatus = isCritical ? 'Belum siap' : 'Perlu perhatian';
      const newProg = isCritical ? 0 : Math.min(targetUnit.progress, 50);
      const updatedUnitObj: Unit = {
        ...targetUnit,
        status: newStatus,
        progress: newProg,
        notes: `${isCritical ? 'Kerusakan Kritis' : 'Perbaikan diperlukan'}: ${report.description.slice(0, 60)}`,
        damageDescription: report.description,
        damageImages:
          report.images && report.images.length > 0 ? report.images : targetUnit.damageImages,
      };
      setUnits((prev) => prev.map((u) => (u.id === targetUnit.id ? updatedUnitObj : u)));
      if (activeFbUser) {
        upsertUnitDoc(updatedUnitObj, activeFbUser.uid)
          .then(() => setSyncError(null))
          .catch((e) => reportSyncFailure('status unit kerusakan', e));
      }
    }

    const newAct: InspectionActivity = {
      id: `act-${Date.now()}-${uidSuffix()}`,
      unitCode: report.unitCode,
      title: `Laporan kerusakan baru: ${report.category}`,
      timeAgo: 'Baru saja',
      author: report.reportedBy,
      type: 'warning',
    };
    setActivities((prev) => [newAct, ...prev.slice(0, 14)]);
    if (activeFbUser) {
      createActivityDoc(newAct, activeFbUser.uid).catch(() => {});
    }
  };

  const handleUpdateDamageReportStatus = (
    reportId: string,
    newStatus: DamageReport['status'],
    actionTaken?: string
  ) => {
    const targetReport = damageReports.find((r) => r.id === reportId);
    if (!targetReport) return;
    const activeFbUser = firebaseUser || auth.currentUser;

    const updatedReportObj: DamageReport = {
      ...targetReport,
      status: newStatus,
      actionTaken: actionTaken || targetReport.actionTaken,
    };
    setDamageReports((prev) => prev.map((r) => (r.id === reportId ? updatedReportObj : r)));

    if (activeFbUser) {
      upsertDamageReportDoc(updatedReportObj, activeFbUser.uid)
        .then(() => setSyncError(null))
        .catch((e) => reportSyncFailure('status kerusakan', e));
    }

    if (newStatus === 'Selesai Diperbaiki' && targetReport.unitCode) {
      const targetUnit = units.find((u) => u.code === targetReport.unitCode);
      if (targetUnit) {
        const recoveredUnit: Unit = {
          ...targetUnit,
          status: 'Siap',
          progress: 100,
          notes: 'Perbaikan teknis selesai. Unit siap beroperasi kembali.',
        };
        setUnits((prev) => prev.map((u) => (u.id === targetUnit.id ? recoveredUnit : u)));
        if (activeFbUser) {
          upsertUnitDoc(recoveredUnit, activeFbUser.uid)
            .then(() => setSyncError(null))
            .catch((e) => reportSyncFailure('pemulihan status unit', e));
        }
      }
    }
  };

  const handleDeleteDamageReport = (reportId: string) => {
    const activeFbUser = firebaseUser || auth.currentUser;
    setDamageReports((prev) => prev.filter((r) => r.id !== reportId));
    if (activeFbUser) {
      deleteDamageReportDoc(reportId)
        .then(() => setSyncError(null))
        .catch((e) => reportSyncFailure('penghapusan laporan kerusakan', e));
    }
  };

  const handleLogin = (user: UserAuth) => {
    setCurrentUser(user);
    setIsLoginModalOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('sf_pg2_auth_user');
    signOut(auth).catch(() => {});
    setCurrentUser(null);
  };

  const readyCount = units.filter((u) => u.status === 'Siap').length;
  const activeDamageCount = damageReports.filter((r) => r.status !== 'Selesai Diperbaiki').length;

  if (isAuthChecking) {
    return (
      <div className="min-h-dvh w-full bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col items-center gap-3 max-w-xs w-full">
          <img src="/logo-ggf.jpg" alt="Great Giant Foods" className="h-9 object-contain" />
          <Loader2 className="w-6 h-6 text-orange-500 animate-spin" />
          <div>
            <p className="text-sm font-bold text-slate-800">SF PG2 Live Sync</p>
            <p className="text-xs text-slate-500 mt-0.5">Menghubungkan sesi &amp; data cloud...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginView onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-dvh w-full bg-[#f8fafc] text-slate-800 flex font-sans antialiased relative overflow-x-clip">
      {/* Login / Switch Account Modal */}
      {isLoginModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <LoginView
            onLogin={handleLogin}
            currentUser={currentUser}
            onClose={() => setIsLoginModalOpen(false)}
          />
        </div>
      )}

      {/* Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={(tab) => {
          setCurrentTab(tab);
          setIsMobileSidebarOpen(false);
        }}
        unitCount={units.length}
        readyCount={readyCount}
        damageCount={activeDamageCount}
        hmCount={hmRecords.filter((h) => (h.monthKey || parseDateToInfo(h.tanggal).monthKey) === selectedMonthKey).length}
        driverReportsCount={driverReports.length}
        currentUser={currentUser}
        onOpenLogin={() => setIsLoginModalOpen(true)}
        onLogout={handleLogout}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 w-full">
        {/* Top Header */}
        <Header
          currentTab={currentTab}
          searchQuery={searchQuery}
          onSearchChange={(q) => {
            setSearchQuery(q);
            if (q && currentTab !== 'data-unit' && currentTab !== 'overview') {
              setCurrentTab('data-unit');
            }
          }}
          selectedDate={selectedDate}
          onDateChange={handleHeaderDateChange}
          activeDates={activeDates}
          isDayFilterActive={selectedDayFilter !== 'all'}
          onSelectAllDays={handleSelectAllDays}
          isCloudSynced={Boolean(firebaseUser)}
          currentUser={currentUser}
          onOpenLogin={() => setIsLoginModalOpen(true)}
          onLogout={handleLogout}
          activeDamageCount={activeDamageCount}
          onNavigateToKerusakan={() => setCurrentTab('kerusakan')}
          onToggleMobileSidebar={() => setIsMobileSidebarOpen((prev) => !prev)}
        />

        {/* Content Body */}
        <main className="flex-1 px-3 py-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-7xl w-full min-w-0 mx-auto">
          {syncError && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{syncError}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setSyncError(null);
                    setSyncRevision((prev) => prev + 1);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition cursor-pointer"
                >
                  Hubungkan Ulang
                </button>
                <button
                  type="button"
                  onClick={() => setSyncError(null)}
                  className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                  aria-label="Tutup peringatan sinkronisasi"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
          {currentTab === 'overview' && (
            <OverviewView
              units={units}
              activities={activities}
              operators={operators}
              rencanaList={rencanaKerjaList}
              realisasiList={realisasiList}
              damageReports={damageReports}
              selectedDate={selectedDate}
              onDateChange={handleHeaderDateChange}
              selectedMonthKey={selectedMonthKey}
              onMonthChange={handleMonthChange}
              selectedDayFilter={selectedDayFilter}
              onDayFilterChange={setSelectedDayFilter}
              monthlySummaries={monthlySummaries}
              onSaveMonthlySummary={handleSaveMonthlySummary}
              isCloudSynced={Boolean(firebaseUser)}
              onNavigateToDataUnit={() => setCurrentTab('data-unit')}
              onNavigateToRencanaKerja={() => setCurrentTab('rencana-kerja')}
              onNavigateToRealisasi={() => setCurrentTab('realisasi')}
              onUpdateUnitOperator={handleUpdateUnitOperator}
              onUpdateUnitPersonel={handleUpdateUnitPersonel}
              onUpdateUnitShift={handleUpdateUnitShift}
              onUpdateUnit={handleUpdateUnit}
              onUpdateRencana={handleUpdateRencana}
            />
          )}

          {currentTab === 'data-unit' && (
            <DataUnitView
              units={units}
              operators={operators}
              drivers={drivers}
              onUpdateUnitOperator={handleUpdateUnitOperator}
              onUpdateUnitPersonel={handleUpdateUnitPersonel}
              onUpdateUnitShift={handleUpdateUnitShift}
              onUpdateUnit={handleUpdateUnit}
              onAddUnit={handleAddUnit}
              onAddNewOperator={handleAddNewOperator}
            />
          )}

          {currentTab === 'rencana-kerja' && (
            <RencanaKerjaView
              rencanaList={rencanaKerjaList}
              units={units}
              operators={operators}
              drivers={drivers}
              selectedDate={selectedDate}
              onAddRencana={handleAddRencana}
              onUpdateRencana={handleUpdateRencana}
              onDeleteRencana={handleDeleteRencana}
            />
          )}

          {currentTab === 'realisasi' && (
            <RealisasiView
              realisasiList={realisasiList}
              onAddRealisasi={handleAddRealisasi}
              onUpdateRealisasi={handleUpdateRealisasi}
              onDeleteRealisasi={handleDeleteRealisasi}
              rencanaList={rencanaKerjaList}
              units={units}
              selectedDate={selectedDate}
              onNavigateToOverview={() => setCurrentTab('overview')}
            />
          )}

          {currentTab === 'input-hm' && (
            <InputHmView
              units={units}
              hmRecords={hmRecords}
              rencanaList={rencanaKerjaList}
              realisasiList={realisasiList}
              selectedDate={selectedDate}
              onDateChange={handleHeaderDateChange}
              onSaveHmRecords={handleSaveHmRecords}
              onDeleteHmRecord={handleDeleteHmRecord}
              onNavigateToRealHm={() => setCurrentTab('real-hm')}
            />
          )}

          {currentTab === 'real-hm' && (
            <RealHmView
              hmRecords={hmRecords}
              units={units}
              selectedDate={selectedDate}
              selectedMonthKey={selectedMonthKey}
              onDateChange={handleHeaderDateChange}
              onMonthChange={handleMonthChange}
              onDeleteHmRecord={handleDeleteHmRecord}
              onNavigateToInputHm={(dateStr) => {
                if (dateStr) handleHeaderDateChange(dateStr);
                setCurrentTab('input-hm');
              }}
            />
          )}

          {currentTab === 'kerusakan' && (
            <KerusakanView
              damageReports={damageReports}
              units={units}
              operators={operators}
              onAddDamageReport={handleAddDamageReport}
              onUpdateDamageReportStatus={handleUpdateDamageReportStatus}
              onUpdateUnit={handleUpdateUnit}
            />
          )}

          {currentTab === 'monitoring' && (
            <MonitoringView units={units} onUpdateUnit={handleUpdateUnit} />
          )}

          {currentTab === 'laporan' && (
            <LaporanView 
              units={units} 
              selectedDate={selectedDate}
              damageReports={damageReports}
              operators={operators}
              rencanaList={rencanaKerjaList}
              onAddDamageReport={handleAddDamageReport}
              onUpdateUnit={handleUpdateUnit}
              onUpdateDamageReportStatus={handleUpdateDamageReportStatus}
              onDeleteDamageReport={handleDeleteDamageReport}
            />
          )}

          {currentTab === 'laporan-driver' && (
            <LaporanDriverView
              reports={driverReports}
              units={units}
              drivers={drivers}
              operators={operators}
              selectedDate={selectedDate}
              currentUserName={currentUser?.name}
              onSaveReport={handleSaveDriverReport}
              onDeleteReport={handleDeleteDriverReport}
            />
          )}

          {currentTab === 'jadwal' && (
            <JadwalPemeriksaanView units={units} />
          )}

        </main>
      </div>

      {/* Mobile & Tablet Quick Bottom Navigation Bar (< lg) */}
      <nav
        aria-label="Navigasi Cepat Perangkat Mobile"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-1.5 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))] flex items-center justify-around shadow-[0_-4px_16px_rgba(15,23,42,0.06)] no-print"
      >
        {[
          { id: 'overview', label: 'Overview', icon: Compass },
          { id: 'data-unit', label: 'Unit', icon: LayoutGrid },
          { id: 'rencana-kerja', label: 'Rencana', icon: CalendarRange },
          { id: 'realisasi', label: 'Realisasi', icon: ClipboardCheck },
          { id: 'kerusakan', label: 'Rusak', icon: Wrench, badge: activeDamageCount },
        ].map((nav) => {
          const Icon = nav.icon;
          const active = currentTab === nav.id;
          return (
            <button
              key={nav.id}
              type="button"
              onClick={() => {
                setCurrentTab(nav.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1 px-2 rounded-xl min-w-[54px] transition cursor-pointer ${
                active ? 'text-orange-600 bg-orange-50/80 font-bold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-orange-600' : 'text-slate-400'}`} />
              <span className="text-[10px] leading-tight whitespace-nowrap">{nav.label}</span>
              {nav.badge ? (
                <span className="absolute top-0.5 right-2 min-w-3.5 h-3.5 px-1 rounded-full bg-rose-600 text-white text-[9px] font-black flex items-center justify-center">
                  {nav.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>
      {/* Connectivity Indicator */}
      <OfflineIndicator />
    </div>
  );
}
