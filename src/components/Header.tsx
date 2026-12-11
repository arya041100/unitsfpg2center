import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  Bell,
  LogIn,
  LogOut,
  ChevronDown,
  RefreshCw,
  Menu,
  X
} from 'lucide-react';
import { FullCalendarPicker } from './FullCalendarPicker';
import { PWAInstallButton } from './PWAInstallButton';
import { UserAuth } from '../types';

interface HeaderProps {
  currentTab: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedDate: string;
  onDateChange: (d: string) => void;
  activeDates?: string[];
  isDayFilterActive?: boolean;
  onSelectAllDays?: () => void;
  isCloudSynced?: boolean;
  currentUser: UserAuth | null;
  onOpenLogin: () => void;
  onLogout: () => void;
  activeDamageCount?: number;
  onNavigateToKerusakan?: () => void;
  onToggleMobileSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  searchQuery,
  onSearchChange,
  selectedDate,
  onDateChange,
  activeDates = [],
  isDayFilterActive = false,
  onSelectAllDays,
  isCloudSynced = false,
  currentUser,
  onOpenLogin,
  onLogout,
  activeDamageCount = 0,
  onNavigateToKerusakan,
  onToggleMobileSidebar,
}) => {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getTabTitle = (tab: string) => {
    switch (tab) {
      case 'overview':
        return 'Dashboard';
      case 'data-unit':
        return 'Data Unit';
      case 'rencana-kerja':
        return 'Rencana Kerja';
      case 'realisasi':
        return 'Realisasi Kerja';
      case 'input-hm':
        return 'Input HM';
      case 'real-hm':
        return 'Real HM';
      case 'monitoring':
        return 'Monitoring Kesiapan';
      case 'kerusakan':
        return 'Data Kerusakan Unit';
      case 'laporan':
        return 'Laporan Kesiapan & Kerusakan';
      case 'laporan-driver':
        return 'LPJ & Check List Driver';
      case 'jadwal':
        return 'Jadwal Pemeriksaan';
      default:
        return 'Dashboard';
    }
  };

  return (
    <header className="bg-white border-b border-slate-200/80 sticky top-0 z-20 shadow-xs no-print">
      <div className="h-14 sm:h-16 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
        {/* Left: Hamburger (Mobile) + Breadcrumb */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {onToggleMobileSidebar && (
            <button
              onClick={onToggleMobileSidebar}
              className="lg:hidden p-2 -ml-1 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer shrink-0"
              title="Buka Menu Navigasi"
              aria-label="Buka Menu Navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm min-w-0">
            <span className="text-slate-400 font-medium hidden sm:inline shrink-0">SF PG2</span>
            <span className="text-slate-300 hidden sm:inline shrink-0">/</span>
            <span className="text-slate-800 font-extrabold truncate">{getTabTitle(currentTab)}</span>
          </div>
        </div>

        {/* Right Action Tools */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Desktop/Tablet Search Bar */}
          <div className="relative hidden md:block">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari data unit..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-44 lg:w-64 pl-9 pr-4 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition text-slate-700 placeholder-slate-400"
            />
          </div>

          {/* Mobile Search Toggle Button */}
          <button
            type="button"
            onClick={() => setShowMobileSearch((prev) => !prev)}
            className={`md:hidden p-2 rounded-xl border transition cursor-pointer shrink-0 ${
              showMobileSearch || searchQuery
                ? 'bg-orange-50 border-orange-300 text-orange-600'
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50 border-slate-200'
            }`}
            title="Cari Data Unit"
            aria-label="Cari Data Unit"
          >
            {showMobileSearch ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>

          {/* PWA Install App Button */}
          <PWAInstallButton variant="header" />

          {/* Notification Bell */}
          <button
            onClick={onNavigateToKerusakan}
            className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-xl border border-slate-200 transition relative cursor-pointer shrink-0"
            title={activeDamageCount > 0 ? `${activeDamageCount} Laporan Kerusakan Aktif` : 'Tidak ada kerusakan baru'}
          >
            <Bell className="w-4 h-4" />
            {activeDamageCount > 0 ? (
              <span className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-rose-600 text-white font-extrabold text-[10px] flex items-center justify-center ring-2 ring-white animate-pulse">
                {activeDamageCount}
              </span>
            ) : (
              <span className="w-2 h-2 rounded-full bg-emerald-500 absolute top-1.5 right-1.5 ring-2 ring-white" />
            )}
          </button>

          {/* Full Interactive Calendar Picker - Accessible on all devices */}
          <div className="shrink-0">
            <FullCalendarPicker
              selectedDate={selectedDate}
              onDateChange={onDateChange}
              activeDates={activeDates}
              isDayFilterActive={isDayFilterActive}
              onSelectAllDays={onSelectAllDays}
            />
          </div>

          {/* User Account / Login Button */}
          {currentUser ? (
            <div className="relative shrink-0" ref={menuRef}>
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-1.5 sm:gap-2 pl-1.5 sm:pl-2 pr-1.5 sm:pr-3 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 transition shadow-2xs cursor-pointer"
              >
                <div
                  className={`w-7 h-7 rounded-lg ${currentUser.badgeColor || 'bg-orange-500'} text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs`}
                >
                  {currentUser.avatarLetter || currentUser.name.charAt(0)}
                </div>
                <div className="text-left hidden sm:block leading-tight">
                  <div className="text-xs font-bold text-slate-800 truncate max-w-[110px]">
                    {currentUser.name}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate max-w-[110px]">
                    {currentUser.roleTitle || currentUser.role}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden xs:block sm:block" />
              </button>

              {/* Dropdown Menu */}
              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-1.5rem)] bg-white border border-slate-200 rounded-2xl shadow-xl p-3 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="p-2 border-b border-slate-100 mb-2">
                    <div className="flex items-center gap-2.5 mb-1.5">
                      <div
                        className={`w-9 h-9 rounded-xl ${currentUser.badgeColor} text-white font-bold text-sm flex items-center justify-center shrink-0`}
                      >
                        {currentUser.avatarLetter}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{currentUser.name}</div>
                        <div className="text-[11px] text-emerald-600 font-semibold truncate">{currentUser.role}</div>
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-500">{currentUser.roleTitle}</div>
                    <div className="text-[10px] text-slate-400 mt-1">
                      Penyimpanan:{' '}
                      <strong className={isCloudSynced ? 'text-emerald-600' : 'text-amber-600'}>
                        {isCloudSynced ? 'Cloud Firestore Aktif' : 'Lokal (Login Google untuk Cloud)'}
                      </strong>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Sesi: {currentUser.loginTime}</div>
                  </div>

                  <div className="space-y-1">
                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        onOpenLogin();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-orange-50 hover:text-orange-600 rounded-xl transition cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Ganti Akun / Peran</span>
                    </button>

                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        onLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Keluar (Logout)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={onOpenLogin}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl font-bold text-xs text-white bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 shadow-xs transition cursor-pointer shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Masuk</span>
            </button>
          )}
        </div>
      </div>

      {/* Expandable Mobile Search Bar (< md) */}
      {showMobileSearch && (
        <div className="md:hidden px-3 pb-3 pt-1 border-t border-slate-100 bg-slate-50/70 animate-in fade-in slide-in-from-top-1">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari kode unit, personel, atau operator..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              autoFocus
              className="w-full pl-9 pr-8 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition text-slate-800 placeholder-slate-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
