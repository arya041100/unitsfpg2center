import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import { MONTH_NAMES_ID } from '../utils/dateUtils';

interface FullCalendarPickerProps {
  selectedDate: string;
  onDateChange: (dateStr: string) => void;
  activeDates?: string[]; // DD-MM-YYYY dates with existing operational data
  isDayFilterActive?: boolean;
  onSelectAllDays?: () => void;
}

const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export const FullCalendarPicker: React.FC<FullCalendarPickerProps> = ({
  selectedDate,
  onDateChange,
  activeDates = [],
  isDayFilterActive = false,
  onSelectAllDays,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeDateSet = useMemo(() => new Set(activeDates), [activeDates]);

  const getToday = () => {
    const now = new Date();
    return {
      day: now.getDate(),
      month: now.getMonth(),
      year: now.getFullYear(),
    };
  };

  const parseDateStr = (str: string) => {
    const parts = str.split(' ');
    if (parts.length >= 3) {
      const day = parseInt(parts[0], 10);
      const monthIdx = MONTH_NAMES_ID.findIndex((m) => m.toLowerCase() === parts[1]?.toLowerCase());
      const year = parseInt(parts[2], 10);
      if (!isNaN(day) && monthIdx !== -1 && !isNaN(year)) {
        return { day, month: monthIdx, year };
      }
    }
    return getToday();
  };

  const initial = parseDateStr(selectedDate);
  const [currentYear, setCurrentYear] = useState(initial.year);
  const [currentMonth, setCurrentMonth] = useState(initial.month);
  const [selectedDay, setSelectedDay] = useState(initial.day);

  useEffect(() => {
    const parsed = parseDateStr(selectedDate);
    setCurrentYear(parsed.year);
    setCurrentMonth(parsed.month);
    setSelectedDay(parsed.day);
  }, [selectedDate]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    setSelectedDay(day);
    const dateFormatted = `${day} ${MONTH_NAMES_ID[currentMonth]} ${currentYear}`;
    onDateChange(dateFormatted);
    setIsOpen(false);
  };

  const handleSelectToday = () => {
    const today = getToday();
    setCurrentYear(today.year);
    setCurrentMonth(today.month);
    setSelectedDay(today.day);
    onDateChange(`${today.day} ${MONTH_NAMES_ID[today.month]} ${today.year}`);
    setIsOpen(false);
  };

  const handleSelectYesterday = () => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    setCurrentYear(d.getFullYear());
    setCurrentMonth(d.getMonth());
    setSelectedDay(d.getDate());
    onDateChange(`${d.getDate()} ${MONTH_NAMES_ID[d.getMonth()]} ${d.getFullYear()}`);
    setIsOpen(false);
  };

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
  const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();

  const prevMonthPadding = Array.from({ length: firstDayIndex }, (_, i) => daysInPrevMonth - firstDayIndex + i + 1);
  const currentMonthDays = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const totalCells = Math.ceil((firstDayIndex + daysInMonth) / 7) * 7;
  const nextMonthPadding = Array.from({ length: totalCells - (firstDayIndex + daysInMonth) }, (_, i) => i + 1);

  const realToday = getToday();
  const yearOptions = Array.from({ length: 7 }, (_, i) => realToday.year - 2 + i);

  return (
    <div className="relative inline-block text-left" ref={containerRef}>
      {/* Header Button Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition shadow-2xs border ${
          isDayFilterActive
            ? 'bg-orange-50 border-orange-400 text-orange-800 hover:bg-orange-100/70'
            : 'bg-slate-50 border-slate-200 hover:border-orange-400 text-slate-700 hover:bg-orange-50/30'
        }`}
        title={`Pilih Tanggal / Riwayat Hari: ${selectedDate}`}
      >
        <CalendarIcon className="w-3.5 h-3.5 text-orange-500 shrink-0" />
        <span className="hidden sm:inline whitespace-nowrap">
          {isDayFilterActive ? `Filter: ${selectedDate}` : selectedDate}
        </span>
        <span className="sm:hidden whitespace-nowrap text-[11px]">
          {selectedDate.split(' ').slice(0, 2).join(' ')}
        </span>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform shrink-0 ${isOpen ? 'rotate-180 text-orange-500' : ''}`} />
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/20 sm:hidden z-40"
          onClick={() => setIsOpen(false)}
        />
      )}

      {isOpen && (
        <div className="fixed inset-x-3 top-16 sm:inset-auto sm:absolute sm:right-0 sm:mt-2 w-auto sm:w-84 max-w-sm mx-auto bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 z-50 animate-in fade-in zoom-in-95 select-none">
          {/* Calendar Header with Month & Year Selectors */}
          <div className="flex items-center justify-between gap-1.5 pb-3 border-b border-slate-100">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition cursor-pointer"
              title="Bulan Sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5">
              <select
                value={currentMonth}
                onChange={(e) => setCurrentMonth(Number(e.target.value))}
                className="px-2 py-1 text-xs font-extrabold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none cursor-pointer"
                aria-label="Pilih Bulan"
              >
                {MONTH_NAMES_ID.map((mName, idx) => (
                  <option key={mName} value={idx}>
                    {mName}
                  </option>
                ))}
              </select>
              <select
                value={currentYear}
                onChange={(e) => setCurrentYear(Number(e.target.value))}
                className="px-2 py-1 text-xs font-extrabold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none cursor-pointer"
                aria-label="Pilih Tahun"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition cursor-pointer"
              title="Bulan Berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-500 pt-2 pb-1">
            <span>Pilih hari untuk lihat data riwayat</span>
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
              Ada data
            </span>
          </div>

          {/* Days of Week Header */}
          <div className="grid grid-cols-7 gap-1 text-center pt-1 pb-1 text-[11px] font-bold text-slate-400">
            {DAY_NAMES.map((name, i) => (
              <div key={name} className={i === 0 ? 'text-rose-500' : ''}>
                {name}
              </div>
            ))}
          </div>

          {/* Full Dates Grid */}
          <div className="grid grid-cols-7 gap-1 text-center py-1">
            {prevMonthPadding.map((d) => (
              <div
                key={`prev-${d}`}
                className="h-8 flex items-center justify-center text-xs text-slate-300 font-medium"
              >
                {d}
              </div>
            ))}

            {currentMonthDays.map((d) => {
              const isSelected =
                d === selectedDay &&
                currentMonth === initial.month &&
                currentYear === initial.year;

              const isToday =
                d === realToday.day &&
                currentMonth === realToday.month &&
                currentYear === realToday.year;

              const ddmmyyyy = `${String(d).padStart(2, '0')}-${String(currentMonth + 1).padStart(2, '0')}-${currentYear}`;
              const hasData = activeDateSet.has(ddmmyyyy);

              return (
                <button
                  key={`curr-${d}`}
                  type="button"
                  onClick={() => handleSelectDay(d)}
                  className={`h-8 w-8 mx-auto rounded-xl flex items-center justify-center text-xs font-bold transition relative cursor-pointer ${
                    isSelected
                      ? 'bg-orange-600 text-white shadow-xs'
                      : isToday
                      ? 'bg-orange-50 text-orange-700 font-extrabold border border-orange-300'
                      : hasData
                      ? 'bg-emerald-50/80 text-emerald-900 hover:bg-emerald-100 border border-emerald-200'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{d}</span>
                  {hasData && !isSelected && (
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full absolute bottom-0.5" />
                  )}
                </button>
              );
            })}

            {nextMonthPadding.map((d) => (
              <div
                key={`next-${d}`}
                className="h-8 flex items-center justify-center text-xs text-slate-300 font-medium"
              >
                {d}
              </div>
            ))}
          </div>

          {/* Quick Date Selectors at Bottom */}
          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSelectToday}
                className="text-orange-600 hover:text-orange-700 font-bold hover:underline cursor-pointer"
              >
                Hari Ini ({realToday.day} {MONTH_NAMES_ID[realToday.month].slice(0, 3)})
              </button>
              <button
                type="button"
                onClick={handleSelectYesterday}
                className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] cursor-pointer"
              >
                Kemarin
              </button>
            </div>
            {onSelectAllDays && (
              <button
                type="button"
                onClick={() => {
                  onSelectAllDays();
                  setIsOpen(false);
                }}
                className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-[11px] cursor-pointer"
              >
                Semua Hari Bulan Ini
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
