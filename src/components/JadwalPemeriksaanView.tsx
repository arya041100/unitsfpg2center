import React from 'react';
import { Unit } from '../types';
import { Calendar as CalendarIcon, Clock, User, CheckCircle2 } from 'lucide-react';

interface JadwalPemeriksaanViewProps {
  units: Unit[];
}

export const JadwalPemeriksaanView: React.FC<JadwalPemeriksaanViewProps> = ({ units }) => {
  return (
    <div className="space-y-6">
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-100 shadow-xs">
        <h1 className="text-lg sm:text-xl font-extrabold text-slate-800">Jadwal Pemeriksaan Rutin</h1>
        <p className="text-xs text-slate-500 mt-1">
          Jadwal inspeksi berkala pra-operasi pagi (06:30 - 08:30 WIB) dan pasca-operasi sore (16:00 - 17:30 WIB).
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {units.map((unit, index) => {
          const times = [
            '06:30 - 07:00 WIB (Pagi)',
            '07:00 - 07:30 WIB (Pagi)',
            '07:30 - 08:00 WIB (Pagi)',
            '08:00 - 08:30 WIB (Pagi)',
            '16:00 - 16:30 WIB (Sore)',
            '16:30 - 17:00 WIB (Sore)',
            '17:00 - 17:30 WIB (Sore)',
          ];
          const assignedTime = times[index % times.length];

          return (
            <div
              key={unit.id}
              className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-100 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-xl ${unit.badgeColor} text-white font-black text-xs flex items-center justify-center shrink-0`}
                  >
                    {unit.badge}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-800 text-sm truncate">{unit.code}</h3>
                    <p className="text-[11px] text-slate-400 truncate">{unit.name}</p>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                    unit.status === 'Siap'
                      ? 'bg-emerald-50 text-emerald-700'
                      : unit.status === 'Perlu perhatian'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {unit.status}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 text-slate-700 font-bold min-w-0">
                    <Clock className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                    <span className="truncate">{unit.shift || 'Pagi (06.00 - 15.00)'}</span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 shrink-0">
                    {unit.personel || 'PG2'}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-slate-600">
                  <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">
                    Operator: <strong className="text-slate-700">{unit.operator || unit.operator1}</strong>
                  </span>
                </div>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-xl text-[11px] text-slate-500 flex items-center justify-between gap-2 flex-wrap">
                <span>Pemeriksaan: Terjadwal Rutin</span>
                <span className="text-emerald-600 font-semibold">Tervalidasi</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
