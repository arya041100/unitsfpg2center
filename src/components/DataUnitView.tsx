import React, { useState } from 'react';
import {
  Search,
  Filter,
  Download,
  Plus,
  Edit2,
  Users,
  ChevronDown,
  Clock,
} from 'lucide-react';
import { Unit, Operator, Driver } from '../types';
import { OperatorDropdown } from './OperatorDropdown';
import { PersonelDropdown } from './PersonelDropdown';
import { ShiftDropdown, getShiftMeta } from './ShiftDropdown';
import { PERSONEL_LIST, SHIFT_OPTIONS, INITIAL_DRIVERS } from '../data/mockData';

interface DataUnitViewProps {
  units: Unit[];
  operators: Operator[];
  drivers?: Driver[];
  onUpdateUnitOperator: (unitId: string, operatorIndex: 1 | 2, newOperatorName: string) => void;
  onUpdateUnitPersonel: (unitId: string, newPersonel: string) => void;
  onUpdateUnitShift: (unitId: string, newShift: string) => void;
  onUpdateUnit: (updatedUnit: Unit) => void;
  onAddUnit: (newUnit: Unit) => void;
  onAddNewOperator: (name: string) => void;
  onSelectUnitDetail?: (unit: Unit) => void;
}

export const DataUnitView: React.FC<DataUnitViewProps> = ({
  units,
  operators,
  drivers = INITIAL_DRIVERS,
  onUpdateUnitOperator,
  onUpdateUnitPersonel,
  onUpdateUnitShift,
  onUpdateUnit,
  onAddUnit,
  onAddNewOperator,
  onSelectUnitDetail,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [personelFilter, setPersonelFilter] = useState<string>('all');
  const [shiftFilter, setShiftFilter] = useState<string>('all');
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New unit form state
  const [newUnitCode, setNewUnitCode] = useState('');
  const [newUnitName, setNewUnitName] = useState('Boom Sprayer Cameco Farm');
  const [newPersonel, setNewPersonel] = useState<string>('PG2');
  const [newShift, setNewShift] = useState<string>('Pagi (06.00 - 15.00)');
  const [newMandor, setNewMandor] = useState(operators[0]?.name || 'Agus Supriyadi');
  const [newDriver, setNewDriver] = useState(drivers[0]?.name || 'A Rizal');
  const [newStatus, setNewStatus] = useState<'Siap' | 'Perlu perhatian' | 'Belum siap'>('Siap');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  // Filter units
  const filteredUnits = units.filter((u) => {
    const opName = (u.operator || u.operator1 || '').toLowerCase();
    const matchesSearch =
      u.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.personel && u.personel.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (u.shift && u.shift.toLowerCase().includes(searchTerm.toLowerCase())) ||
      opName.includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || u.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || u.name.includes(categoryFilter);
    const matchesPersonel = personelFilter === 'all' || u.personel === personelFilter;
    const matchesShift =
      shiftFilter === 'all'
        ? true
        : shiftFilter === 'OFF'
        ? (u.shift || '').toUpperCase().includes('OFF')
        : u.shift === shiftFilter;

    return matchesSearch && matchesStatus && matchesCategory && matchesPersonel && matchesShift;
  });

  // Sort units: Personel 'OFF' diletakkan paling bawah
  const isPersonelOff = (p?: string) => (p || '').trim().toUpperCase() === 'OFF';

  const sortedUnits = [...filteredUnits].sort((a, b) => {
    const aIsOff = isPersonelOff(a.personel);
    const bIsOff = isPersonelOff(b.personel);

    if (aIsOff && !bIsOff) return 1;
    if (!aIsOff && bIsOff) return -1;

    const cmp = (a.personel || '').localeCompare(b.personel || '');
    if (cmp !== 0) return cmp;
    return a.code.localeCompare(b.code);
  });

  const handlePersonelChange = (unit: Unit, newPersonelValue: string) => {
    onUpdateUnitPersonel(unit.id, newPersonelValue);
    showToast(`Nama Personel unit ${unit.code} diubah menjadi: ${newPersonelValue}`);
  };

  const handleSingleMandorChange = (unit: Unit, newName: string) => {
    onUpdateUnitOperator(unit.id, 1, newName);
    onUpdateUnit({
      ...unit,
      mandor: newName,
      operator: newName,
      operator1: newName,
      location: newName,
    });
    showToast(`Mandor unit ${unit.code} diubah ke: ${newName}`);
  };

  const handleSingleDriverChange = (unit: Unit, newDriverName: string) => {
    onUpdateUnitOperator(unit.id, 2, newDriverName);
    onUpdateUnit({
      ...unit,
      driver: newDriverName,
      operator2: newDriverName,
    });
    showToast(`Driver unit ${unit.code} diubah ke: ${newDriverName}`);
  };

  const handleShiftChange = (unit: Unit, newShiftValue: string) => {
    onUpdateUnitShift(unit.id, newShiftValue);
    const label = newShiftValue === 'OFF' ? 'OFF (Libur / Standby)' : newShiftValue;
    showToast(`Shift unit ${unit.code} diubah ke: ${label}`);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUnit) return;
    onUpdateUnit(editingUnit);
    showToast(`Data unit ${editingUnit.code} berhasil diperbarui.`);
    setEditingUnit(null);
  };

  const handleSaveNewUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUnitCode.trim()) return;

    const initials = newUnitCode.split(' ').map((s) => s[0]).join('').slice(0, 3) || 'U';
    const newUnit: Unit = {
      id: `u-${Date.now()}`,
      code: newUnitCode.trim().toUpperCase(),
      badge: initials,
      badgeColor: 'bg-indigo-600',
      name: newUnitName,
      category: newUnitName.includes('Cameco') ? 'Boom Sprayer' : 'Boom Double',
      personel: newPersonel,
      mandor: newMandor,
      operator: newMandor,
      operator1: newMandor,
      driver: newDriver,
      operator2: newDriver,
      shift: newShift,
      lastCheck: 'Hari ini, baru dibuat',
      progress: newStatus === 'Siap' ? 100 : newStatus === 'Perlu perhatian' ? 60 : 0,
      status: newStatus,
      location: newMandor,
      fuelLevel: 80,
      pressureBar: 4.0,
      engineHours: 100,
      notes: 'Unit baru ditambahkan ke armada SF PG2.',
    };

    onAddUnit(newUnit);
    showToast(`Unit ${newUnit.code} berhasil ditambahkan!`);
    setIsAddModalOpen(false);
    setNewUnitCode('');
  };

  const exportCSV = () => {
    const headers = [
      'Kode Unit',
      'Nama Alat',
      'Personel (Dropdown)',
      'Shift Kerja',
      'Crew Operator (Dropdown)',
      'Status Kesiapan',
      'Progress (%)'
    ];
    const rows = sortedUnits.map((u) => [
      `"${u.code}"`,
      `"${u.name}"`,
      `"${u.personel || 'PG2'}"`,
      `"${u.shift || 'Pagi (06.00 - 15.00)'}"`,
      `"${u.operator || u.operator1}"`,
      `"${u.status}"`,
      `"${u.progress}%"`
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `data_unit_sf_pg2_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Data unit berhasil diekspor ke file CSV.');
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-20 lg:bottom-6 right-3 left-3 sm:left-auto sm:right-8 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 animate-in fade-in slide-in-from-bottom-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
          <span className="text-xs font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 sm:p-6 rounded-2xl border border-slate-100 shadow-xs">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-800">Data Unit SF PG2</h1>
            <span className="bg-orange-100 text-orange-700 text-xs font-bold px-2.5 py-0.5 rounded-full">
              {units.length} Unit Terdaftar
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Kelola data operasional unit dengan sistem dropdown list untuk <strong className="text-slate-700">Nama Personel</strong> (PG2, OP2, FM4), <strong className="text-slate-700">Crew Operator</strong>, dan <strong className="text-slate-700">Shift Kerja</strong> (Pagi, Sore, Malam).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={exportCSV}
            className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-2xs flex-1 sm:flex-none"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export Data</span>
          </button>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-orange-600 rounded-xl hover:bg-orange-700 transition shadow-xs flex-1 sm:flex-none"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Unit</span>
          </button>
        </div>
      </div>

      {/* Filter and Dropdown Controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center justify-between gap-3">
          {/* Search */}
          <div className="relative sm:col-span-2 lg:flex-1 lg:min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari kode unit, personel, shift, atau nama..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-slate-700"
            />
          </div>

          {/* Personel Dropdown Filter (PG2, OP2, FM4) */}
          <div className="flex items-center gap-2 lg:min-w-[170px]">
            <Users className="w-4 h-4 text-orange-500 shrink-0" />
            <div className="w-full">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                Nama Personel
              </label>
              <select
                value={personelFilter}
                onChange={(e) => setPersonelFilter(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-700 font-bold cursor-pointer"
              >
                <option value="all">Semua (PG2/OP2/FM4/OFF)</option>
                {PERSONEL_LIST.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Shift Dropdown Filter (Pagi, Sore, Malam) */}
          <div className="flex items-center gap-2 min-w-[190px]">
            <Clock className="w-4 h-4 text-indigo-500 shrink-0" />
            <div className="w-full">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                Shift Kerja
              </label>
              <select
                value={shiftFilter}
                onChange={(e) => setShiftFilter(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-700 font-bold cursor-pointer"
              >
                <option value="all">Semua Shift Kerja</option>
                {SHIFT_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2 min-w-[130px]">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <div className="w-full">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-700 font-medium cursor-pointer"
              >
                <option value="all">Semua Status</option>
                <option value="Siap">Siap</option>
                <option value="Perlu perhatian">Perlu perhatian</option>
                <option value="Belum siap">Belum siap</option>
              </select>
            </div>
          </div>

          {/* Reset Filters */}
          {(searchTerm || statusFilter !== 'all' || categoryFilter !== 'all' || personelFilter !== 'all' || shiftFilter !== 'all') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('all');
                setCategoryFilter('all');
                setPersonelFilter('all');
                setShiftFilter('all');
              }}
              className="px-2.5 py-1.5 text-xs text-orange-600 hover:text-orange-700 hover:bg-orange-50 rounded-xl transition font-medium self-end"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Mobile & Tablet Unit Cards (<lg) */}
      <div className="lg:hidden space-y-3">
        <div className="bg-white px-4 py-2.5 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-600">
            {sortedUnits.length} Unit ditampilkan
          </span>
        </div>

        {sortedUnits.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sortedUnits.map((unit) => (
              <div key={`m-unit-${unit.id}`} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3.5">
                {/* Top row: Badge, Name, Status, Edit */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl ${unit.badgeColor} text-white font-extrabold flex items-center justify-center text-xs shadow-2xs shrink-0`}
                    >
                      {unit.badge}
                    </div>
                    <div className="min-w-0">
                      <div className="font-black text-slate-900 text-sm">{unit.code}</div>
                      <div className="text-[11px] text-slate-400 font-medium truncate">{unit.name}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="relative inline-block">
                      <select
                        value={unit.status}
                        onChange={(e) => {
                          const newSt = e.target.value as 'Siap' | 'Perlu perhatian' | 'Belum siap';
                          const newProg =
                            newSt === 'Siap' ? 100 : newSt === 'Perlu perhatian' ? 65 : 0;
                          onUpdateUnit({ ...unit, status: newSt, progress: newProg });
                          showToast(`Status ${unit.code} diubah menjadi: ${newSt}`);
                        }}
                        className={`px-2 py-1 rounded-full text-[11px] font-semibold border appearance-none pr-5 cursor-pointer focus:outline-none transition ${
                          unit.status === 'Siap'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : unit.status === 'Perlu perhatian'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        <option value="Siap">● Siap</option>
                        <option value="Perlu perhatian">● Perlu perhatian</option>
                        <option value="Belum siap">● Belum siap</option>
                      </select>
                      <ChevronDown className="w-2.5 h-2.5 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                    </div>
                    <button
                      onClick={() => setEditingUnit(unit)}
                      title="Edit Data Lengkap"
                      className="p-1.5 text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Kesiapan</span>
                  <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        unit.progress === 100
                          ? 'bg-emerald-500'
                          : unit.progress > 50
                          ? 'bg-amber-500'
                          : 'bg-rose-400'
                      }`}
                      style={{ width: `${unit.progress}%` }}
                    />
                  </div>
                  <span className="font-bold text-slate-700 text-xs">{unit.progress}%</span>
                </div>

                {/* Personel & Shift Dropdowns */}
                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Personel</span>
                    <PersonelDropdown
                      currentValue={unit.personel || 'PG2'}
                      onSelect={(val) => handlePersonelChange(unit, val)}
                    />
                  </div>
                  <div className="flex-1 min-w-[170px]">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Shift Kerja</span>
                    <ShiftDropdown
                      currentValue={unit.shift || 'Pagi (06.00 - 15.00)'}
                      onSelect={(newShiftVal) => handleShiftChange(unit, newShiftVal)}
                    />
                  </div>
                </div>

                {/* Crew Mandor & Driver Dropdowns */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 border-t border-slate-100">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Crew Mandor</span>
                    <OperatorDropdown
                      currentValue={unit.mandor || unit.operator || unit.operator1 || 'Agus Supriyadi'}
                      allOperators={operators}
                      label={`Pilih Mandor ${unit.code}`}
                      onSelect={(name) => handleSingleMandorChange(unit, name)}
                      onAddNewOperator={onAddNewOperator}
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Crew Driver</span>
                    <select
                      value={unit.driver || unit.operator2 || 'A Rizal'}
                      onChange={(e) => handleSingleDriverChange(unit, e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs font-bold bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 rounded-xl cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    >
                      <optgroup label="Driver SF PG2">
                        {drivers
                          .filter((d) => !d.name.includes('(SKT)'))
                          .map((d) => (
                            <option key={d.id} value={d.name}>
                              {d.name}
                            </option>
                          ))}
                      </optgroup>
                      <optgroup label="Driver SKT">
                        {drivers
                          .filter((d) => d.name.includes('(SKT)'))
                          .map((d) => (
                            <option key={d.id} value={d.name}>
                              {d.name}
                            </option>
                          ))}
                      </optgroup>
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-100 py-10 text-center text-xs text-slate-400">
            Tidak ada unit yang sesuai dengan filter.
          </div>
        )}
      </div>

      {/* Main Desktop Table (lg+) */}
      <div className="hidden lg:block bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                <th className="py-3 px-4">Nama Unit</th>
                {/* Personel */}
                <th className="py-3 px-3">
                  <div className="flex items-center gap-1 text-orange-600 font-extrabold">
                    <span>Personel</span>
                    <span className="text-[9px] bg-orange-100 text-orange-700 px-1 py-0.2 rounded font-bold">
                      PG2/OP2/FM4/OFF
                    </span>
                  </div>
                </th>
                {/* Crew Mandor Dropdown */}
                <th className="py-3 px-4">
                  <div className="flex items-center gap-1 text-slate-700 font-bold">
                    <span>Crew Mandor (Dropdown)</span>
                  </div>
                </th>
                {/* Shift Kerja Dropdown */}
                <th className="py-3 px-3">
                  <div className="flex items-center gap-1 text-indigo-600 font-extrabold">
                    <span>Shift Kerja</span>
                    <span className="text-[9px] bg-indigo-100 text-indigo-700 px-1 py-0.2 rounded font-bold">
                      Waktu
                    </span>
                  </div>
                </th>
                <th className="py-3 px-3">Kesiapan</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-center">Crew Driver (Dropdown)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {sortedUnits.length > 0 ? (
                sortedUnits.map((unit) => {
                  return (
                    <tr key={unit.id} className="hover:bg-slate-50/80 transition-colors group">
                      {/* Nama Unit with Badge */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-8 h-8 rounded-xl ${unit.badgeColor} text-white font-extrabold flex items-center justify-center text-xs shadow-2xs shrink-0`}
                          >
                            {unit.badge}
                          </div>
                          <div>
                            <div className="font-bold text-slate-800 text-xs">{unit.code}</div>
                            <div className="text-[10px] text-slate-400 font-medium truncate max-w-[130px]">{unit.name}</div>
                          </div>
                        </div>
                      </td>

                      {/* Dropdown List for Personel (PG2, OP2, FM4) */}
                      <td className="py-3.5 px-3">
                        <PersonelDropdown
                          currentValue={unit.personel || 'PG2'}
                          onSelect={(val) => handlePersonelChange(unit, val)}
                        />
                      </td>

                      {/* Crew Mandor with Single Dropdown List (1 Nama) */}
                      <td className="py-3.5 px-4 min-w-[190px]">
                        <OperatorDropdown
                          currentValue={unit.mandor || unit.operator || unit.operator1 || 'Agus Supriyadi'}
                          allOperators={operators}
                          label={`Pilih Mandor ${unit.code}`}
                          onSelect={(name) => handleSingleMandorChange(unit, name)}
                          onAddNewOperator={onAddNewOperator}
                        />
                      </td>

                      {/* Shift Kerja Dropdown List (Pagi, Sore, Malam) */}
                      <td className="py-3.5 px-3">
                        <ShiftDropdown
                          currentValue={unit.shift || 'Pagi (06.00 - 15.00)'}
                          onSelect={(newShiftVal) => handleShiftChange(unit, newShiftVal)}
                        />
                      </td>

                      {/* Progress Kesiapan */}
                      <td className="py-3.5 px-3 min-w-[110px]">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                unit.progress === 100
                                  ? 'bg-emerald-500'
                                  : unit.progress > 50
                                  ? 'bg-amber-500'
                                  : 'bg-rose-400'
                              }`}
                              style={{ width: `${unit.progress}%` }}
                            />
                          </div>
                          <span className="font-semibold text-slate-700 text-xs w-8 text-right">
                            {unit.progress}%
                          </span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-3">
                        <div className="relative inline-block">
                          <select
                            value={unit.status}
                            onChange={(e) => {
                              const newSt = e.target.value as 'Siap' | 'Perlu perhatian' | 'Belum siap';
                              const newProg =
                                newSt === 'Siap' ? 100 : newSt === 'Perlu perhatian' ? 65 : 0;
                              onUpdateUnit({ ...unit, status: newSt, progress: newProg });
                              showToast(`Status ${unit.code} diubah menjadi: ${newSt}`);
                            }}
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold border appearance-none pr-5 cursor-pointer focus:outline-none transition ${
                              unit.status === 'Siap'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : unit.status === 'Perlu perhatian'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            <option value="Siap">● Siap</option>
                            <option value="Perlu perhatian">● Perlu perhatian</option>
                            <option value="Belum siap">● Belum siap</option>
                          </select>
                          <ChevronDown className="w-2.5 h-2.5 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                        </div>
                      </td>

                      {/* Aksi Column with Direct Crew Driver Dropdown List & Edit */}
                      <td className="py-3.5 px-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Direct Quick Driver Dropdown List in Action column */}
                          <div className="relative">
                            <select
                              value={unit.driver || unit.operator2 || 'A Rizal'}
                              onChange={(e) => handleSingleDriverChange(unit, e.target.value)}
                              className="px-2.5 py-1 text-xs font-bold bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 rounded-lg cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 transition max-w-[145px] truncate"
                              title="Pilih Driver via Dropdown List"
                            >
                              <optgroup label="Driver SF PG2">
                                {drivers
                                  .filter((d) => !d.name.includes('(SKT)'))
                                  .map((d) => (
                                    <option key={d.id} value={d.name}>
                                      {d.name}
                                    </option>
                                  ))}
                              </optgroup>
                              <optgroup label="Driver SKT">
                                {drivers
                                  .filter((d) => d.name.includes('(SKT)'))
                                  .map((d) => (
                                    <option key={d.id} value={d.name}>
                                      {d.name}
                                    </option>
                                  ))}
                              </optgroup>
                            </select>
                          </div>

                          <button
                            onClick={() => setEditingUnit(unit)}
                            title="Edit Data Lengkap"
                            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-slate-400">
                    Tidak ada unit yang sesuai dengan filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info */}
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <div className="flex items-center gap-2">
            <span>
              Menampilkan <strong className="text-slate-700">{sortedUnits.length}</strong> dari{' '}
              <strong className="text-slate-700">{units.length}</strong> unit alat berat SF PG2
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            Dropdown aktif: Personel (PG2/OP2/FM4/OFF), Crew Mandor, Crew Driver, Shift (Pagi/Sore/Malam/OFF)
          </span>
        </div>
      </div>

      {/* Modal: Edit Unit & Personel - Operator names are DROPDOWN LISTS ONLY */}
      {editingUnit && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 max-h-[90dvh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-8 h-8 rounded-lg ${editingUnit.badgeColor} text-white font-bold flex items-center justify-center text-xs`}
                >
                  {editingUnit.badge}
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">Ganti Mandor & Edit Unit {editingUnit.code}</h3>
                  <p className="text-[11px] text-slate-400">{editingUnit.name}</p>
                </div>
              </div>
              <button
                onClick={() => setEditingUnit(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-4 sm:p-6 space-y-4 overflow-y-auto">
              {/* Dropdown List: Nama Personel (PG2, OP2, FM4, OFF) */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Nama Personel (Dropdown: PG2, OP2, FM4, OFF)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {PERSONEL_LIST.map((p) => {
                    const isSelected = (editingUnit.personel || 'PG2') === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setEditingUnit({ ...editingUnit, personel: p })}
                        className={`py-2 px-3 rounded-xl border text-center font-black text-xs transition ${
                          isSelected
                            ? 'bg-orange-500 text-white border-orange-600 shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Crew Mandor Dropdown */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Nama Crew Mandor (Dropdown List - 1 Nama)
                </label>
                <select
                  value={editingUnit.mandor || editingUnit.operator || editingUnit.operator1}
                  onChange={(e) =>
                    setEditingUnit({
                      ...editingUnit,
                      mandor: e.target.value,
                      operator: e.target.value,
                      operator1: e.target.value,
                      location: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 font-bold text-slate-800"
                >
                  {operators.map((op) => (
                    <option key={op.id} value={op.name}>
                      {op.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Crew Driver Dropdown */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Nama Crew Driver (Dropdown List - 1 Nama)
                </label>
                <select
                  value={editingUnit.driver || editingUnit.operator2 || 'A Rizal'}
                  onChange={(e) =>
                    setEditingUnit({
                      ...editingUnit,
                      driver: e.target.value,
                      operator2: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-xs border border-blue-200 rounded-xl bg-blue-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-blue-900"
                >
                  <optgroup label="Driver SF PG2">
                    {drivers
                      .filter((d) => !d.name.includes('(SKT)'))
                      .map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                  </optgroup>
                  <optgroup label="Driver SKT">
                    {drivers
                      .filter((d) => d.name.includes('(SKT)'))
                      .map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                  </optgroup>
                </select>
              </div>

              {/* Shift Kerja Dropdown */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Shift Kerja (Dropdown List: Pagi, Sore, Malam)
                </label>
                <select
                  value={editingUnit.shift || 'Pagi (06.00 - 15.00)'}
                  onChange={(e) => setEditingUnit({ ...editingUnit, shift: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-indigo-200 rounded-xl bg-indigo-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-indigo-900"
                >
                  {SHIFT_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status and Progress */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Status Kesiapan
                  </label>
                  <select
                    value={editingUnit.status}
                    onChange={(e) => {
                      const st = e.target.value as 'Siap' | 'Perlu perhatian' | 'Belum siap';
                      setEditingUnit({
                        ...editingUnit,
                        status: st,
                        progress: st === 'Siap' ? 100 : st === 'Perlu perhatian' ? 65 : 0,
                      });
                    }}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 font-medium"
                  >
                    <option value="Siap">Siap</option>
                    <option value="Perlu perhatian">Perlu perhatian</option>
                    <option value="Belum siap">Belum siap</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Progress Kesiapan ({editingUnit.progress}%)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={editingUnit.progress}
                    onChange={(e) =>
                      setEditingUnit({
                        ...editingUnit,
                        progress: Number(e.target.value),
                        status:
                          Number(e.target.value) >= 80
                            ? 'Siap'
                            : Number(e.target.value) >= 40
                            ? 'Perlu perhatian'
                            : 'Belum siap',
                      })
                    }
                    className="w-full accent-orange-500 cursor-pointer mt-2"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingUnit(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-xl transition shadow-xs"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Tambah Unit Baru with Dropdowns */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 max-h-[90dvh] flex flex-col">
            <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
              <h3 className="font-bold text-slate-800 text-sm">Tambah Unit Baru SF PG2</h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveNewUnit} className="p-4 sm:p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Kode Unit (Contoh: BSC 12 atau BDF 10)
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: BSC 12"
                  value={newUnitCode}
                  onChange={(e) => setNewUnitCode(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 font-semibold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Nama Personel (Dropdown List: PG2, OP2, FM4, OFF)
                </label>
                <select
                  value={newPersonel}
                  onChange={(e) => setNewPersonel(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-orange-500 font-bold"
                >
                  {PERSONEL_LIST.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              {/* Crew Mandor Dropdown */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Nama Crew Mandor (Dropdown List - 1 Nama)
                </label>
                <select
                  value={newMandor}
                  onChange={(e) => setNewMandor(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-orange-500 font-bold text-slate-800"
                >
                  {operators.map((op) => (
                    <option key={op.id} value={op.name}>
                      {op.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Crew Driver Dropdown */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Nama Crew Driver (Dropdown List - 1 Nama)
                </label>
                <select
                  value={newDriver}
                  onChange={(e) => setNewDriver(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-blue-200 rounded-xl bg-blue-50/50 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-blue-900"
                >
                  <optgroup label="Driver SF PG2">
                    {drivers
                      .filter((d) => !d.name.includes('(SKT)'))
                      .map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                  </optgroup>
                  <optgroup label="Driver SKT">
                    {drivers
                      .filter((d) => d.name.includes('(SKT)'))
                      .map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                  </optgroup>
                </select>
              </div>

              {/* Shift Dropdown */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Shift Kerja (Dropdown List)
                </label>
                <select
                  value={newShift}
                  onChange={(e) => setNewShift(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-indigo-200 rounded-xl bg-indigo-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-indigo-900"
                >
                  {SHIFT_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-xl transition shadow-xs"
                >
                  Tambahkan Unit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
