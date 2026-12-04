import React, { useState, useEffect, useRef } from 'react';
import {
  Lock,
  Mail,
  User,
  Briefcase,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  Info,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { ensureUserProfile, PENDING_PROFILE_STORAGE_KEY } from '../services/firestoreService';
import { UserAuth } from '../types';

interface LoginViewProps {
  onLogin: (user: UserAuth) => void;
  currentUser?: UserAuth | null;
  onClose?: () => void;
}

type AuthMode = 'login' | 'register';
type SelectableRole = 'Admin' | 'Operator Lapangan' | 'KaSie SF PG2' | 'Kabag SF PG2';

const formatNowWib = (): string => {
  const nowStr = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());
  return `${nowStr} WIB`;
};

const buildUserAuth = (
  uid: string,
  email: string,
  displayName: string,
  role: 'Admin SF PG2' | 'Admin' | 'KaSie SF PG2' | 'Kabag SF PG2' | 'Operator Lapangan'
): UserAuth => ({
  id: uid,
  username: email || displayName,
  name: displayName,
  role,
  roleTitle:
    role === 'Admin SF PG2'
      ? 'Admin Cloud & Dispatcher'
      : role === 'Admin'
        ? 'Admin SF PG2'
        : role === 'Kabag SF PG2'
          ? 'Kepala Bagian SF PG2'
          : role === 'KaSie SF PG2'
            ? 'Kepala Seksi SF PG2'
            : 'Tim Operasional SF PG2',
  department: 'Smart Farm PG2 - GGF',
  badgeColor:
    role === 'Admin SF PG2' || role === 'Admin'
      ? 'bg-orange-500'
      : role === 'Kabag SF PG2' || role === 'KaSie SF PG2'
        ? 'bg-blue-600'
        : 'bg-emerald-600',
  avatarLetter: displayName.trim().charAt(0).toUpperCase() || 'U',
  loginTime: formatNowWib(),
});

const translateFirebaseAuthError = (err: unknown): string => {
  const code = (err as { code?: string })?.code || '';
  const msg = err instanceof Error ? err.message : '';

  if (code === 'auth/popup-closed-by-user' || msg.includes('popup-closed-by-user')) {
    return 'Jendela login Google ditutup sebelum proses selesai.';
  }
  if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
    return 'Popup browser diblokir. Izinkan popup atau gunakan login Email & Kata Sandi di bawah.';
  }
  if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
    return `Domain "${window.location.hostname}" belum terdaftar di Authorized Domains Firebase Console.`;
  }
  if (code === 'auth/operation-not-allowed' || msg.includes('operation-not-allowed')) {
    return 'Login Email & Kata Sandi belum diaktifkan di Firebase Console (Authentication → Sign-in method → Email/Password). Gunakan "Masuk dengan Google" atau aktifkan metode tersebut.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'Email ini sudah terdaftar. Silakan pindah ke tab Masuk untuk login.';
  }
  if (code === 'auth/invalid-email') {
    return 'Format alamat email tidak valid.';
  }
  if (code === 'auth/weak-password') {
    return 'Kata sandi terlalu lemah. Gunakan minimal 6 karakter.';
  }
  if (
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    code === 'auth/invalid-credential'
  ) {
    return 'Email atau kata sandi salah. Periksa kembali atau klik Lupa Kata Sandi.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Terlalu banyak percobaan gagal. Tunggu sebentar lalu coba lagi.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Koneksi internet bermasalah. Pastikan HP/PC terhubung ke jaringan.';
  }
  return msg || 'Terjadi kendala saat menghubungkan akun. Coba lagi.';
};

export const LoginView: React.FC<LoginViewProps> = ({ onLogin, currentUser, onClose }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [selectedRole, setSelectedRole] = useState<SelectableRole>('Operator Lapangan');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [googleStep, setGoogleStep] = useState<'popup' | 'sync'>('popup');
  const [googleWaitSlow, setGoogleWaitSlow] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const googleAttemptRef = useRef(0);
  const googleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (googleTimerRef.current) {
        window.clearTimeout(googleTimerRef.current);
      }
    };
  }, []);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleCancelGoogleWait = () => {
    googleAttemptRef.current += 1;
    if (googleTimerRef.current) {
      window.clearTimeout(googleTimerRef.current);
      googleTimerRef.current = null;
    }
    setIsGoogleLoading(false);
    setGoogleWaitSlow(false);
    setErrorMessage(
      'Login Google dibatalkan. Izinkan popup browser jika diblokir, atau langsung masuk memakai Email & Kata Sandi di bawah.'
    );
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage('');
    setSuccessMessage('');
    setGoogleStep('popup');
    setGoogleWaitSlow(false);
    setIsGoogleLoading(true);
    const attemptId = ++googleAttemptRef.current;

    if (googleTimerRef.current) {
      window.clearTimeout(googleTimerRef.current);
    }
    googleTimerRef.current = window.setTimeout(() => {
      if (googleAttemptRef.current === attemptId) {
        setGoogleWaitSlow(true);
      }
    }, 5000);

    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (googleTimerRef.current) {
        window.clearTimeout(googleTimerRef.current);
        googleTimerRef.current = null;
      }
      if (googleAttemptRef.current !== attemptId) return;
      setGoogleWaitSlow(false);
      setGoogleStep('sync');
      const fbUser = cred.user;
      const verifiedRole = await ensureUserProfile(fbUser);
      if (googleAttemptRef.current !== attemptId) return;
      const displayName = fbUser.displayName || fbUser.email?.split('@')[0] || 'Pengguna SF PG2';
      const authUser = buildUserAuth(fbUser.uid, fbUser.email || displayName, displayName, verifiedRole);
      localStorage.setItem('sf_pg2_auth_user', JSON.stringify(authUser));
      onLogin(authUser);
    } catch (err: unknown) {
      if (googleTimerRef.current) {
        window.clearTimeout(googleTimerRef.current);
        googleTimerRef.current = null;
      }
      if (googleAttemptRef.current === attemptId) {
        setErrorMessage(translateFirebaseAuthError(err));
      }
    } finally {
      if (googleAttemptRef.current === attemptId) {
        setIsGoogleLoading(false);
        setGoogleWaitSlow(false);
      }
    }
  };

  const handleResetPassword = async () => {
    setErrorMessage('');
    setSuccessMessage('');
    if (!email.trim()) {
      setErrorMessage('Masukkan alamat email terlebih dahulu untuk mengirim tautan reset kata sandi.');
      return;
    }
    setIsResetting(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setSuccessMessage(`Tautan atur ulang kata sandi dikirim ke ${email.trim()}. Periksa kotak masuk atau folder spam.`);
    } catch (err: unknown) {
      setErrorMessage(translateFirebaseAuthError(err));
    } finally {
      setIsResetting(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('Masukkan alamat email yang valid.');
      return;
    }
    if (!password) {
      setErrorMessage('Masukkan kata sandi Anda.');
      return;
    }

    if (mode === 'register') {
      if (!fullName.trim() || fullName.trim().length < 2) {
        setErrorMessage('Masukkan nama lengkap minimal 2 karakter.');
        return;
      }
      if (password.length < 6) {
        setErrorMessage('Kata sandi baru minimal harus 6 karakter.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Konfirmasi kata sandi tidak cocok.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (mode === 'register') {
        const cleanName = fullName.trim();
        try {
          sessionStorage.setItem(
            PENDING_PROFILE_STORAGE_KEY,
            JSON.stringify({
              email: cleanEmail.toLowerCase(),
              displayName: cleanName,
              role: selectedRole,
            })
          );
        } catch {
          // ignore
        }
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
        const verifiedRole = await ensureUserProfile(cred.user, {
          displayName: cleanName,
          role: selectedRole,
        });
        const authUser = buildUserAuth(cred.user.uid, cleanEmail, cleanName, verifiedRole);
        localStorage.setItem('sf_pg2_auth_user', JSON.stringify(authUser));
        onLogin(authUser);
      } else {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        const fbUser = cred.user;
        const verifiedRole = await ensureUserProfile(fbUser);
        const displayName = fbUser.displayName || cleanEmail.split('@')[0] || 'Pengguna SF PG2';
        const authUser = buildUserAuth(fbUser.uid, fbUser.email || cleanEmail, displayName, verifiedRole);
        localStorage.setItem('sf_pg2_auth_user', JSON.stringify(authUser));
        onLogin(authUser);
      }
    } catch (err: unknown) {
      try {
        sessionStorage.removeItem(PENDING_PROFILE_STORAGE_KEY);
      } catch {
        // ignore
      }
      setErrorMessage(translateFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh relative flex flex-col justify-center items-center p-3 sm:p-6 overflow-x-hidden overflow-y-auto">
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url('/bg-sprayer.png')` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/25 to-black/65 pointer-events-none" />

      <div className="w-full max-w-md relative z-10 flex flex-col items-center my-auto py-4">
        <div className="w-full bg-white/95 backdrop-blur-md border border-white/70 rounded-2xl sm:rounded-3xl shadow-2xl shadow-black/30 p-5 sm:p-7">
          {/* Header & Logo */}
          <div className="flex flex-col items-center text-center mb-4">
            <div className="flex items-center gap-3 mb-3 bg-slate-50 px-4 py-2 rounded-2xl border border-slate-200 shadow-2xs">
              <div className="h-10 px-2 bg-white rounded-lg border border-slate-100 flex items-center justify-center overflow-hidden">
                <img src="/logo-ggf.jpg" alt="Great Giant Foods" className="h-7 object-contain" />
              </div>
              <div className="text-left">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-xl font-black text-slate-900 tracking-tight">SF PG2</h1>
                  <span className="bg-emerald-600 text-white font-bold text-[10px] px-2 py-0.5 rounded-full">
                    Live Sync
                  </span>
                </div>
                <p className="text-[11px] text-emerald-700 font-bold tracking-wide">
                  Smart Farm • Plantation Group 2
                </p>
              </div>
            </div>

            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
              Sistem Manajemen Kesiapan Unit
            </h2>
          </div>

          {/* Mode Toggle: Masuk / Daftar Akun */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200/80 mb-4">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LogIn className="w-3.5 h-3.5 text-orange-500" />
              <span>Masuk Akun</span>
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5 text-emerald-600" />
              <span>Daftar Akun</span>
            </button>
          </div>

          {errorMessage && (
            <div className="mb-3.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2 font-medium leading-relaxed">
              <Info className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="mb-3.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2 font-medium leading-relaxed">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Google Quick Auth */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isGoogleLoading || isSubmitting}
            className="w-full py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm text-slate-900 bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-orange-400 active:scale-[0.99] transition shadow-xs flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
          >
            {isGoogleLoading ? (
              <Loader2 className="w-4 h-4 text-orange-600 animate-spin" />
            ) : (
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.04 21.17 7.21 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.03 14.04A7.18 7.18 0 0 1 4.65 12c0-.71.13-1.4.38-2.04V6.82H1.03A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.03 5.18l4-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.83c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.04 2.83 1.03 6.82l4 3.14C6.01 7.02 8.76 4.83 12 4.83Z"
                />
              </svg>
            )}
            <span>
              {isGoogleLoading
                ? googleStep === 'popup'
                  ? 'Pilih Akun di Popup Google...'
                  : 'Menghubungkan ke Cloud...'
                : mode === 'login'
                  ? 'Masuk Cepat dengan Google'
                  : 'Daftar Cepat dengan Google'}
            </span>
          </button>

          {isGoogleLoading && googleWaitSlow && (
            <div className="mt-2.5 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] flex items-center justify-between gap-2 leading-relaxed">
              <span>
                Popup Google belum merespons. Cek jendela popup di belakang layar atau pakai{' '}
                <strong>Email &amp; Kata Sandi</strong> di bawah.
              </span>
              <button
                type="button"
                onClick={handleCancelGoogleWait}
                className="shrink-0 px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] cursor-pointer transition"
              >
                Batalkan
              </button>
            </div>
          )}

          <div className="my-3.5 flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {mode === 'login' ? 'atau masuk dengan email' : 'atau daftar pakai email'}
            </span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          {/* Email & Password Form */}
          <form onSubmit={handleFormSubmit} className="space-y-3">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Lengkap
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Contoh: Agus Supriyadi"
                      required
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jabatan / Peran Tim
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Briefcase className="w-4 h-4" />
                    </div>
                    <select
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value as SelectableRole)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition cursor-pointer"
                    >
                      <option value="Admin">Admin</option>
                      <option value="Operator Lapangan">Operator / Mandor / Driver Lapangan</option>
                      <option value="KaSie SF PG2">KaSie SF PG2</option>
                      <option value="Kabag SF PG2">Kabag SF PG2</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Alamat Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  required
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-1 mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Kata Sandi
                </label>
                {mode === 'login' ? (
                  <button
                    type="button"
                    onClick={handleResetPassword}
                    disabled={isResetting}
                    className="text-[11px] font-semibold text-orange-600 hover:text-orange-700 cursor-pointer disabled:opacity-50"
                  >
                    {isResetting ? 'Mengirim...' : 'Lupa Kata Sandi?'}
                  </button>
                ) : (
                  <span className="text-[10px] text-slate-400">Minimal 6 karakter</span>
                )}
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-10 pr-11 py-2.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Tampilkan atau sembunyikan kata sandi"
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Konfirmasi Kata Sandi
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi"
                    required
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || isGoogleLoading}
              className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm text-white active:scale-[0.99] transition shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 ${
                mode === 'register'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-emerald-600/20'
                  : 'bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 shadow-orange-500/20'
              }`}
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : mode === 'register' ? (
                <UserPlus className="w-4 h-4" />
              ) : (
                <LogIn className="w-4 h-4" />
              )}
              <span>
                {isSubmitting
                  ? mode === 'register'
                    ? 'Mendaftarkan Akun...'
                    : 'Memverifikasi Akun...'
                  : mode === 'register'
                    ? 'Daftar Akun & Masuk'
                    : 'Masuk & Sinkronkan Data'}
              </span>
            </button>
          </form>

          {onClose && currentUser && (
            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col gap-2 text-xs text-slate-500">
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2 px-3 text-xs text-slate-600 hover:text-slate-900 rounded-lg border border-slate-200 hover:bg-slate-50 transition font-medium cursor-pointer"
              >
                Kembali ke Aplikasi
              </button>
            </div>
          )}
        </div>

        <div className="mt-4 text-center w-full">
          <div className="inline-flex items-center justify-center gap-2 bg-black/55 backdrop-blur-md px-3.5 py-1.5 rounded-2xl sm:rounded-full border border-white/20 text-[11px] sm:text-xs text-white/95 shadow-md max-w-full">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span>Arya Budi PG2 • PT Great Giant Foods • Operasional Alat Semprot</span>
          </div>
        </div>
      </div>
    </div>
  );
};
