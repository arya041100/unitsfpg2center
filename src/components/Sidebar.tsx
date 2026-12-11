import React from 'react';
import {
  Compass,
  LayoutGrid,
  Activity,
  FileText,
  Calendar,
  LogOut,
  Sparkles,
  Wrench,
  LogIn,
  KeyRound,
  CalendarRange,
  ClipboardCheck,
  X,
  Gauge,
  Clock,
  ChevronDown,
  ClipboardList
} from 'lucide-react';
import { UserAuth } from '../types';

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  unitCount: number;
  readyCount: number;
  damageCount?: number;
  hmCount?: number;
  driverReportsCount?: number;
  currentUser: UserAuth | null;
  onOpenLogin: () => void;
  onLogout: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  unitCount,
  readyCount,
  damageCount = 0,
  hmCount = 0,
  driverReportsCount = 0,
  currentUser,
  onOpenLogin,
  onLogout,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const [isLaporanOpen, setIsLaporanOpen] = React.useState(true);
  const mainMenuItems = [
    { id: 'overview', label: 'Overview', icon: Compass, count: null },
    { id: 'data-unit', label: 'Data Unit', icon: LayoutGrid, count: unitCount, highlight: true },
    { id: 'rencana-kerja', label: 'Rencana Kerja', icon: CalendarRange, count: null },
    { id: 'realisasi', label: 'Realisasi Kerja', icon: ClipboardCheck, count: null },
    { id: 'input-hm', label: 'Input HM', icon: Gauge, count: null },
    { id: 'real-hm', label: 'Real HM', icon: Clock, count: hmCount > 0 ? hmCount : null },
    { id: 'kerusakan', label: 'Data Kerusakan Unit', icon: Wrench, count: damageCount > 0 ? damageCount : null, alert: damageCount > 0 },
    { id: 'monitoring', label: 'Monitoring Kesiapan', icon: Activity, count: null },
  ];

  const isLaporanSectionActive = currentTab === 'laporan' || currentTab === 'laporan-driver';

  const adminMenuItems: { id: string; label: string; icon: React.ElementType; badgeText?: string }[] = [
    { id: 'jadwal', label: 'Jadwal Pemeriksaan', icon: Calendar },
  ];

  const handleTabClick = (tabId: string) => {
    onSelectTab(tabId);
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  const renderContent = () => (
    <div className="w-full sm:w-64 bg-white border-r border-slate-200/80 flex flex-col h-full select-none">
      {/* Brand Header */}
      <div className="p-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Official GGF Logo */}
          <div className="h-10 px-2 rounded-xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center shrink-0">
            <img 
              src="/logo-ggf.jpg" 
              alt="Great Giant Foods Logo" 
              className="h-7 w-auto object-contain"
            />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="font-extrabold text-slate-800 text-base tracking-tight">SF PG2</h1>
              <span className="bg-orange-100 text-orange-700 text-[10px] font-semibold px-1.5 py-0.5 rounded-full">v2.5</span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">Unit SFPG2 Center</p>
          </div>
        </div>

        {/* Mobile Close Button */}
        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            title="Tutup Menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 py-4 px-3 space-y-6 overflow-y-auto">
        {/* Menu Utama */}
        <div>
          <div className="px-3 mb-2 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
            Menu Utama
          </div>
          <nav className="space-y-1">
            {mainMenuItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabClick(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                    isActive
                      ? 'bg-orange-50 text-orange-600 shadow-xs font-bold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-orange-500' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.count !== null && (
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-semibold shrink-0 ${
                        isActive
                          ? 'bg-orange-200/60 text-orange-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Kolom Laporan (Grouped Menu) */}
            <div className="pt-0.5">
              <button
                type="button"
                onClick={() => {
                  setIsLaporanOpen(true);
                  handleTabClick('laporan');
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                  isLaporanSectionActive
                    ? 'bg-orange-50/70 text-orange-700 font-bold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className={`w-4 h-4 shrink-0 ${isLaporanSectionActive ? 'text-orange-500' : 'text-slate-400'}`} />
                  <span className="truncate">Laporan</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {damageCount > 0 && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold bg-rose-100 text-rose-700">
                      {damageCount}
                    </span>
                  )}
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                      isLaporanOpen ? 'rotate-180' : ''
                    }`}
                  />
                </div>
              </button>

              {isLaporanOpen && (
                <div className="mt-1 ml-4 pl-2.5 border-l-2 border-slate-100 space-y-1">
                  <button
                    type="button"
                    onClick={() => handleTabClick('laporan')}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                      currentTab === 'laporan'
                        ? 'bg-orange-50 text-orange-600 shadow-xs font-bold'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span className="truncate">Kesiapan &amp; Kerusakan</span>
                    {damageCount > 0 && (
                      <span
                        className={`text-[11px] px-1.5 py-0.5 rounded-full font-semibold shrink-0 ${
                          currentTab === 'laporan'
                            ? 'bg-orange-200/60 text-orange-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {damageCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTabClick('laporan-driver')}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                      currentTab === 'laporan-driver'
                        ? 'bg-orange-50 text-orange-600 shadow-xs font-bold'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <ClipboardList
                        className={`w-3.5 h-3.5 shrink-0 ${
                          currentTab === 'laporan-driver' ? 'text-orange-500' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">LPJ &amp; Check List Driver</span>
                    </div>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold shrink-0 ${
                        currentTab === 'laporan-driver'
                          ? 'bg-orange-200/70 text-orange-800'
                          : driverReportsCount > 0
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-orange-100 text-orange-700'
                      }`}
                    >
                      {driverReportsCount > 0 ? driverReportsCount : 'Form'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Jadwal & Akun */}
        <div>
          <div className="px-3 mb-2 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
            Lainnya & Akun
          </div>
          <nav className="space-y-1">
            {adminMenuItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabClick(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                    isActive
                      ? 'bg-orange-50 text-orange-600 shadow-xs font-bold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-orange-500' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.badgeText && (
                    <span className="text-[10px] font-bold bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded-md shrink-0">
                      {item.badgeText}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Direct Login / Register / Switch Account Button */}
            <button
              onClick={() => {
                if (onCloseMobile) onCloseMobile();
                onOpenLogin();
              }}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-orange-50 hover:text-orange-600 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <KeyRound className="w-4 h-4 text-orange-500" />
                <span>{currentUser ? 'Ganti / Daftar Akun' : 'Login / Daftar Akun'}</span>
              </div>
              <span className="text-[10px] font-bold bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded-md">
                Akun
              </span>
            </button>
          </nav>
        </div>

        {/* Quick Info Box */}
        <div className="mx-1 p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-semibold text-orange-300">STATUS OPERASI</span>
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <p className="text-xs text-slate-300">
              {readyCount} dari {unitCount} unit siap bekerja hari ini.
            </p>
            <div className="mt-2 w-full bg-slate-700/60 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-emerald-400 h-full rounded-full transition-all duration-500"
                style={{ width: `${unitCount > 0 ? (readyCount / unitCount) * 100 : 0}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* User Footer Profile */}
      <div className="p-3 border-t border-slate-100 bg-slate-50/50">
        {currentUser ? (
          <div className="flex items-center justify-between gap-2">
            <div 
              onClick={() => {
                if (onCloseMobile) onCloseMobile();
                onOpenLogin();
              }}
              className="flex items-center gap-2.5 cursor-pointer hover:opacity-80 transition min-w-0"
              title="Klik untuk ganti akun / peran"
            >
              <div
                className={`w-9 h-9 rounded-xl ${currentUser.badgeColor || 'bg-orange-500'} text-white font-bold flex items-center justify-center text-sm shadow-xs shrink-0`}
              >
                {currentUser.avatarLetter || currentUser.name.charAt(0)}
              </div>
              <div className="leading-tight min-w-0">
                <div className="text-xs font-bold text-slate-800 truncate">
                  {currentUser.name}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {currentUser.roleTitle || currentUser.role}
                </div>
              </div>
            </div>
            <button
              onClick={onLogout}
              title="Keluar / Logout"
              className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => {
              if (onCloseMobile) onCloseMobile();
              onOpenLogin();
            }}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs transition shadow-xs cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Masuk / Login</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:block w-64 h-screen shrink-0 sticky top-0 z-30 no-print">
        {renderContent()}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          {/* Sliding Drawer */}
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] max-h-dvh shadow-2xl z-50 animate-in slide-in-from-left duration-200">
            {renderContent()}
          </div>
        </div>
      )}
    </>
  );
};
