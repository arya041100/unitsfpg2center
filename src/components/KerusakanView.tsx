import React, { useState, useRef } from 'react';
import {
  AlertTriangle,
  Wrench,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  Filter,
  Download,
  AlertOctagon,
  Check,
  ChevronDown,
  Sparkles,
  FileText,
  User,
  ShieldAlert,
  Sliders,
  Send,
  Camera,
  Image as ImageIcon,
  UploadCloud,
  Eye,
  Trash2
} from 'lucide-react';
import { Unit, Operator, DamageReport } from '../types';
import { DAMAGE_CATEGORIES, DAMAGE_SEVERITIES, SHIFT_OPTIONS, PERSONEL_LIST } from '../data/mockData';
import { ShiftDropdown } from './ShiftDropdown';
import { PersonelDropdown } from './PersonelDropdown';
import { compressAndEncodeImage } from '../utils/imageUtils';
import { ImagePreviewModal } from './ImagePreviewModal';
import { parseDateToInfo, parseMonthKey, getTodayDDMMYYYY } from '../utils/dateUtils';

interface KerusakanViewProps {
  units: Unit[];
  operators: Operator[];
  damageReports: DamageReport[];
  onAddDamageReport: (report: DamageReport) => void;
  onUpdateDamageReportStatus: (reportId: string, newStatus: DamageReport['status'], actionTaken?: string) => void;
  onUpdateUnit: (unit: Unit) => void;
}

export const KerusakanView: React.FC<KerusakanViewProps> = ({
  units,
  operators,
  damageReports,
  onAddDamageReport,
  onUpdateDamageReportStatus,
  onUpdateUnit,
}) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  // Set default status filter to 'active' so repaired units are automatically hidden!
  const [statusFilter, setStatusFilter] = useState<string>('active');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form state
  const [selectedUnitCode, setSelectedUnitCode] = useState<string>(units[0]?.code || 'BSC 05');
  const [formPersonel, setFormPersonel] = useState<string>(units[0]?.personel || 'PG2');
  const [formShift, setFormShift] = useState<string>(units[0]?.shift || 'Pagi (06.00 - 15.00)');
  const [formOperator, setFormOperator] = useState<string>(operators[0]?.name || 'Syaefudin');
  const [formCategory, setFormCategory] = useState<DamageReport['category']>('Hidrolik & Boom');
  const [formSeverity, setFormSeverity] = useState<DamageReport['severity']>('Kritis (Stop Operasi)');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formPartNeeded, setFormPartNeeded] = useState<string>('');
  
  // Image upload in KerusakanView
  const [formImages, setFormImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Preview modal state
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string>('');
  const [previewSubtitle, setPreviewSubtitle] = useState<string>('');

  // Selected unit details for sync
  const currentSelectedUnit = units.find((u) => u.code === selectedUnitCode) || units[0];

  const handleUnitSelectChange = (code: string) => {
    setSelectedUnitCode(code);
    const found = units.find((u) => u.code === code);
    if (found) {
      setFormPersonel(found.personel || 'PG2');
      setFormShift(found.shift || 'Pagi (06.00 - 15.00)');
      if (found.operator1) {
        setFormOperator(found.operator1);
      }
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setImageError(null);

    try {
      const newImages: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file.type.startsWith('image/')) continue;
        const base64Data = await compressAndEncodeImage(file, 1200, 0.78);
        newImages.push(base64Data);
      }

      if (newImages.length === 0) {
        setImageError('Pilih file gambar valid (JPG, PNG).');
      } else {
        setFormImages((prev) => [...prev, ...newImages]);
        showToast(`${newImages.length} foto kerusakan berhasil dipilih!`);
      }
    } catch (err) {
      console.error(err);
      setImageError('Gagal memproses gambar.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setFormImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formDescription.trim()) {
      showToast('Harap isi deskripsi gejala kerusakan unit!');
      return;
    }

    const newReport: DamageReport = {
      id: `dmg-${Date.now()}`,
      unitId: currentSelectedUnit.id,
      unitCode: currentSelectedUnit.code,
      unitName: currentSelectedUnit.name,
      personel: formPersonel,
      shift: formShift,
      reportedBy: formOperator,
      category: formCategory,
      severity: formSeverity,
      description: formDescription.trim(),
      partNeeded: formPartNeeded.trim() || undefined,
      imageUrl: formImages[0] || undefined,
      images: formImages.length > 0 ? formImages : undefined,
      status: 'Menunggu Penanganan',
      dateReported: `${getTodayDDMMYYYY()}, ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`,
    };

    onAddDamageReport(newReport);

    // If critical, update unit status to 'Belum siap'
    if (formSeverity.includes('Kritis')) {
      onUpdateUnit({
        ...currentSelectedUnit,
        status: 'Belum siap',
        progress: 0,
        notes: `Kerusakan Kritis: ${formDescription.trim().slice(0, 50)}...`,
        damageDescription: formDescription.trim(),
        damageImages: formImages.length > 0 ? formImages : undefined,
      });
      showToast(`Laporan kerusakan ${currentSelectedUnit.code} tersimpan! Status unit otomatis diubah ke Belum Siap.`);
    } else if (formSeverity.includes('Sedang')) {
      onUpdateUnit({
        ...currentSelectedUnit,
        status: 'Perlu perhatian',
        progress: Math.min(currentSelectedUnit.progress, 50),
        notes: `Perbaikan diperlukan: ${formDescription.trim().slice(0, 50)}...`,
        damageDescription: formDescription.trim(),
        damageImages: formImages.length > 0 ? formImages : undefined,
      });
      showToast(`Laporan kerusakan ${currentSelectedUnit.code} tersimpan! Status unit: Perlu Perhatian.`);
    } else {
      showToast(`Laporan kerusakan ringan unit ${currentSelectedUnit.code} berhasil dicatat.`);
    }

    // Reset form
    setFormDescription('');
    setFormPartNeeded('');
    setFormImages([]);
    setImageError(null);
    setIsFormOpen(false);
    // Ensure active filter is enabled so the newly reported damage is instantly visible
    setStatusFilter('active');
  };

  const availableMonths = React.useMemo(() => {
    const map = new Map<string, string>();
    damageReports.forEach((r) => {
      const info = parseDateToInfo(r.dateReported);
      if (!map.has(info.monthKey)) {
        map.set(info.monthKey, parseMonthKey(info.monthKey).label);
      }
    });
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [damageReports]);

  const filteredReports = damageReports.filter((r) => {
    const dInfo = parseDateToInfo(r.dateReported);
    const matchesMonth = monthFilter === 'all' || dInfo.monthKey === monthFilter;
    const matchesDate = dateFilter === 'all' || dInfo.ddmmyyyy === dateFilter;

    const matchesSearch =
      r.unitCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.reportedBy.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.category.toLowerCase().includes(searchTerm.toLowerCase());

    // When statusFilter is 'active', exclude all 'Selesai Diperbaiki' reports!
    const matchesStatus =
      statusFilter === 'all'
        ? true
        : statusFilter === 'active'
        ? r.status !== 'Selesai Diperbaiki'
        : r.status === statusFilter;

    const matchesSeverity = severityFilter === 'all' || r.severity === severityFilter;
    const matchesUnit = unitFilter === 'all' || r.unitCode === unitFilter;

    return matchesMonth && matchesDate && matchesSearch && matchesStatus && matchesSeverity && matchesUnit;
  });

  // Dynamic stats
  const totalReports = damageReports.length;
  const activeReports = damageReports.filter((r) => r.status !== 'Selesai Diperbaiki');
  const activeDamageCount = activeReports.length;
  const newReportsCount = damageReports.filter((r) => r.status === 'Menunggu Penanganan').length;
  const criticalCount = activeReports.filter((r) => r.severity.includes('Kritis')).length;
  const inRepairCount = damageReports.filter((r) => r.status === 'Dalam Perbaikan').length;
  const resolvedCount = damageReports.filter((r) => r.status === 'Selesai Diperbaiki').length;

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-20 lg:bottom-6 right-3 left-3 sm:left-auto sm:right-8 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 animate-in fade-in slide-in-from-bottom-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
          <span className="text-xs font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-100 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold shrink-0">
              <Wrench className="w-4 h-4" />
            </div>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-800">Data Kerusakan Unit SF PG2</h1>
            <span className="bg-rose-100 text-rose-700 text-[11px] sm:text-xs font-bold px-2.5 py-0.5 rounded-full">
              Formulir & Rekap Tiket
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Formulir pelaporan kerusakan teknis, kebutuhan spare part mekanik, serta tindak lanjut perbaikan armada Boom Sprayer dan Boom Double.
          </p>
        </div>

        <button
          onClick={() => setIsFormOpen(!isFormOpen)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition shadow-xs w-full sm:w-auto shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{isFormOpen ? 'Tutup Formulir' : '+ Lapor Kerusakan Baru'}</span>
        </button>
      </div>

      {/* 4 Stat Cards for Kerusakan */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <span className="truncate">TOTAL LAPORAN</span>
              {activeDamageCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping inline-block shrink-0" />
              )}
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-800 mt-1 flex items-center gap-1.5 flex-wrap tabular-nums">
              <span>{activeDamageCount} Kasus</span>
              {activeDamageCount > 0 ? (
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200 animate-pulse">
                  {newReportsCount > 0 ? `${newReportsCount} Baru` : 'Aktif'}
                </span>
              ) : (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">
                  Nihil
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {activeDamageCount > 0
                ? `${activeDamageCount} aktif (${resolvedCount} selesai)`
                : 'Semua unit normal'}
            </div>
          </div>
          <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl hidden sm:flex items-center justify-center shrink-0 ${
            activeDamageCount > 0 ? 'bg-rose-100 text-rose-600' : 'bg-slate-100 text-slate-600'
          }`}>
            <FileText className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-rose-100 shadow-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-bold text-rose-500 uppercase tracking-wider truncate">KRITIS (STOP)</div>
            <div className="text-xl sm:text-2xl font-black text-rose-600 mt-1 tabular-nums">{criticalCount} Unit</div>
            <div className="text-[11px] text-rose-500 font-medium mt-0.5">Butuh penanganan darurat</div>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-rose-100 text-rose-600 hidden sm:flex items-center justify-center shrink-0">
            <AlertOctagon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-amber-100 shadow-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-bold text-amber-500 uppercase tracking-wider truncate">DALAM PERBAIKAN</div>
            <div className="text-xl sm:text-2xl font-black text-amber-600 mt-1 tabular-nums">{inRepairCount} Unit</div>
            <div className="text-[11px] text-amber-600 font-medium mt-0.5">Sedang dikerjakan teknisi</div>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-100 text-amber-600 hidden sm:flex items-center justify-center shrink-0">
            <Wrench className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-emerald-100 shadow-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-bold text-emerald-500 uppercase tracking-wider truncate">SELESAI DIPERBAIKI</div>
            <div className="text-xl sm:text-2xl font-black text-emerald-600 mt-1 tabular-nums">{resolvedCount} Unit</div>
            <div className="text-[11px] text-emerald-600 font-medium mt-0.5">Armada kembali siap kerja</div>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-100 text-emerald-600 hidden sm:flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* FORMULIR INPUT KERUSAKAN UNIT (Collapsible / Modal) */}
      {isFormOpen && (
        <div className="bg-white rounded-2xl border-2 border-rose-200 shadow-lg p-4 sm:p-6 space-y-5 animate-in fade-in slide-in-from-top-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-rose-600 text-white flex items-center justify-center font-bold text-xs">
                ✍️
              </div>
              <div>
                <h3 className="font-extrabold text-slate-800 text-base">
                  Formulir Pengisian Data Kerusakan Unit
                </h3>
                <p className="text-xs text-slate-500">
                  Lengkapi data detail kerusakan unit, operator pelapor, serta shift kejadian.
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsFormOpen(false)}
              className="text-slate-400 hover:text-slate-600 text-xs px-2 py-1 rounded-lg"
            >
              ✕ Tutup
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Row 1: Unit & Shift (Nama Personel dihapus sesuai instruksi) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Unit Dropdown */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  1. Pilih Unit Alat (Dropdown List)
                </label>
                <select
                  value={selectedUnitCode}
                  onChange={(e) => handleUnitSelectChange(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500 font-extrabold text-slate-800 cursor-pointer"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.code}>
                      {u.code} — {u.name} ({u.status})
                    </option>
                  ))}
                </select>
              </div>

              {/* Shift Dropdown */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  2. Shift Kerja saat Kejadian (Dropdown)
                </label>
                <select
                  value={formShift}
                  onChange={(e) => setFormShift(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500 font-bold text-slate-800 cursor-pointer"
                >
                  {SHIFT_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Row 2: Operator Pelapor & Kategori & Tingkat Keparahan */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Operator Pelapor (Dropdown list only) */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  4. Nama Operator Pelapor (Dropdown List)
                </label>
                <select
                  value={formOperator}
                  onChange={(e) => setFormOperator(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500 font-bold text-slate-800 cursor-pointer"
                >
                  {operators.map((op) => (
                    <option key={op.id} value={op.name}>
                      {op.name} ({op.role})
                    </option>
                  ))}
                </select>
              </div>

              {/* Kategori Kerusakan */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  5. Kategori Komponen Rusak
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500 font-medium text-slate-800 cursor-pointer"
                >
                  {DAMAGE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Tingkat Keparahan */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  6. Tingkat Keparahan
                </label>
                <select
                  value={formSeverity}
                  onChange={(e) => setFormSeverity(e.target.value as any)}
                  className={`w-full px-3 py-2 text-xs border rounded-xl font-bold cursor-pointer focus:outline-none focus:ring-2 ${
                    formSeverity.includes('Kritis')
                      ? 'bg-rose-50 text-rose-800 border-rose-300 focus:ring-rose-500'
                      : formSeverity.includes('Sedang')
                      ? 'bg-amber-50 text-amber-800 border-amber-300 focus:ring-amber-500'
                      : 'bg-blue-50 text-blue-800 border-blue-300 focus:ring-blue-500'
                  }`}
                >
                  {DAMAGE_SEVERITIES.map((sev) => (
                    <option key={sev} value={sev}>
                      ● {sev}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Row 3: Deskripsi Gejala Kerusakan */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                7. Deskripsi Gejala & Penyebab Kerusakan <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Jelaskan kronologi kejadian, kebocoran, getaran mesin, nozzle tersumbat, atau indikator sensor error..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            {/* Row 4: Estimasi Kebutuhan Spare Part */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                8. Kebutuhan Suku Cadang / Spare Part (Opsional)
              </label>
              <input
                type="text"
                value={formPartNeeded}
                onChange={(e) => setFormPartNeeded(e.target.value)}
                placeholder="Contoh: Nozzle Ceramic 0.3, Hose Hydraulic 1/2 inch 200 bar, Filter Oli Mesin..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            {/* Row 5: Upload Foto / Gambar Kerusakan */}
            <div className="space-y-2 pt-1">
              <label className="text-xs font-bold text-slate-700 block">
                9. Foto / Gambar Dokumentasi Kerusakan (Dari Kamera atau Galeri)
              </label>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageFileChange}
                  className="hidden"
                  id="kerusakan-image-upload"
                />
                <label
                  htmlFor="kerusakan-image-upload"
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 border-dashed border-rose-300 bg-rose-50/50 hover:bg-rose-100/50 text-rose-700 font-bold text-xs transition cursor-pointer"
                >
                  <UploadCloud className="w-4 h-4 text-rose-600" />
                  <span>{isUploading ? 'Memproses Foto...' : 'Pilih / Ambil Foto Kerusakan'}</span>
                </label>
                <span className="text-[11px] text-slate-400">
                  Format: JPG, PNG (otomatis dikompres agar hemat memori)
                </span>
              </div>

              {imageError && (
                <p className="text-xs text-rose-600 font-semibold">{imageError}</p>
              )}

              {/* Uploaded Images Preview */}
              {formImages.length > 0 && (
                <div className="flex flex-wrap gap-2.5 pt-1">
                  {formImages.map((imgUri, idx) => (
                    <div
                      key={idx}
                      className="relative group w-20 h-20 rounded-xl overflow-hidden border-2 border-slate-200 shadow-2xs bg-slate-100"
                    >
                      <img
                        src={imgUri}
                        alt={`Foto Kerusakan ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-slate-950/60 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewImage(imgUri);
                            setPreviewTitle(`Foto Kerusakan #${idx + 1}`);
                            setPreviewSubtitle(currentSelectedUnit.code);
                          }}
                          className="p-1.5 rounded bg-white/25 text-white hover:bg-white/40"
                          title="Lihat Penuh"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          className="p-1.5 rounded bg-rose-600 text-white hover:bg-rose-700"
                          title="Hapus"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Form Actions */}
            <div className="pt-2 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition text-center"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isUploading}
                className="px-5 py-2.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Simpan Laporan Kerusakan Unit</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filter and Quick Tabs */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs space-y-3">
        {/* Quick Tabs to toggle between Active (unrepaired) and Resolved */}
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3 flex-wrap">
          <button
            type="button"
            onClick={() => setStatusFilter('active')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer ${
              statusFilter === 'active'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Kerusakan Aktif ({damageReports.filter((r) => r.status !== 'Selesai Diperbaiki').length})</span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('Selesai Diperbaiki')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer ${
              statusFilter === 'Selesai Diperbaiki'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            <span>Riwayat Selesai Diperbaiki ({resolvedCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <span>Semua Tiket ({totalReports})</span>
          </button>
        </div>

        {/* Filter and Search Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center gap-2.5">
          <div className="relative sm:col-span-2 lg:flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari kode unit, deskripsi kerusakan, atau nama pelapor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-700"
            />
          </div>

          {/* Filter Unit */}
          <div className="w-full lg:w-40">
            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-700 font-bold cursor-pointer"
            >
              <option value="all">Semua Unit ({units.length})</option>
              {units.map((u) => (
                <option key={u.id} value={u.code}>
                  {u.code}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Severity */}
          <div className="w-full lg:w-44">
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-700 font-medium cursor-pointer"
            >
              <option value="all">Semua Keparahan</option>
              {DAMAGE_SEVERITIES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Bulan */}
          <div className="w-full lg:w-36">
            <select
              value={monthFilter}
              onChange={(e) => {
                setMonthFilter(e.target.value);
                setDateFilter('all');
              }}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-700 font-bold cursor-pointer"
            >
              <option value="all">Semua Bulan</option>
              {availableMonths.map(([mk, label]) => (
                <option key={mk} value={mk}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Tanggal */}
          <div className="flex items-center gap-1">
            <input
              type="date"
              value={
                dateFilter !== 'all'
                  ? (() => {
                      const info = parseDateToInfo(dateFilter);
                      return `${info.year}-${String(info.monthIndex + 1).padStart(2, '0')}-${String(info.day).padStart(2, '0')}`;
                    })()
                  : ''
              }
              onChange={(e) => {
                const val = e.target.value;
                if (!val) {
                  setDateFilter('all');
                  return;
                }
                const info = parseDateToInfo(val);
                setDateFilter(info.ddmmyyyy);
                setMonthFilter(info.monthKey);
              }}
              title="Filter tanggal laporan kerusakan"
              className="px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-700 font-bold cursor-pointer"
            />
            {dateFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setDateFilter('all')}
                className="px-2 py-2 text-[11px] font-bold bg-rose-100 hover:bg-rose-200 text-rose-800 rounded-xl cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          {/* Filter Status */}
          <div className="w-full sm:col-span-2 lg:col-span-1 lg:w-48">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-700 font-medium cursor-pointer"
            >
              <option value="active">Kerusakan Aktif (Hilangkan Selesai)</option>
              <option value="Menunggu Penanganan">Menunggu Penanganan</option>
              <option value="Dalam Perbaikan">Dalam Perbaikan</option>
              <option value="Selesai Diperbaiki">Selesai Diperbaiki</option>
              <option value="all">Semua Status</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Table / Tickets of Damage Reports */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
        {/* Mobile Ticket Cards (< md) */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredReports.length > 0 ? (
            filteredReports.map((report) => {
              const photos = report.images || (report.imageUrl ? [report.imageUrl] : []);
              return (
                <div key={`mobile-dmg-${report.id}`} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-slate-900 text-white font-extrabold flex items-center justify-center text-xs shrink-0">
                        {report.unitCode.slice(0, 3)}
                      </div>
                      <div className="min-w-0">
                        <div className="font-extrabold text-slate-800 text-sm truncate">{report.unitCode}</div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {report.personel} · {report.shift}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                        report.severity.includes('Kritis')
                          ? 'bg-rose-100 text-rose-800 border border-rose-300'
                          : report.severity.includes('Sedang')
                          ? 'bg-amber-100 text-amber-800 border border-amber-300'
                          : 'bg-blue-100 text-blue-800 border border-blue-300'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      <span>{report.severity.split('(')[0].trim()}</span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-semibold text-slate-700 bg-slate-50 px-2 py-0.5 rounded-lg border border-slate-200">
                      {report.category}
                    </span>
                    <span className="text-slate-500">
                      Pelapor: <strong className="text-slate-700">{report.reportedBy}</strong>
                    </span>
                    <span className="text-slate-400">· {report.dateReported}</span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 leading-relaxed space-y-1.5">
                    <div>{report.description}</div>
                    {report.partNeeded && (
                      <div className="text-[11px] text-indigo-700 bg-indigo-50/70 px-2 py-0.5 rounded border border-indigo-200/50 inline-block">
                        Part: <strong>{report.partNeeded}</strong>
                      </div>
                    )}
                    {report.actionTaken && (
                      <div className="text-[11px] text-emerald-700 italic">
                        ✓ {report.actionTaken}
                      </div>
                    )}
                  </div>

                  {photos.length > 0 && (
                    <div className="flex items-center gap-2 flex-wrap">
                      {photos.map((photoUri, pIdx) => (
                        <button
                          key={pIdx}
                          type="button"
                          onClick={() => {
                            setPreviewImage(photoUri);
                            setPreviewTitle(`Foto ${report.unitCode}`);
                            setPreviewSubtitle(`${report.category} • ${report.dateReported}`);
                          }}
                          className="w-12 h-12 rounded-lg overflow-hidden border border-slate-200 shrink-0 relative"
                        >
                          <img src={photoUri} alt="Kerusakan" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                            <Eye className="w-3.5 h-3.5 text-white" />
                          </div>
                        </button>
                      ))}
                      <span className="text-[11px] text-slate-400 font-semibold">{photos.length} foto</span>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                    <select
                      value={report.status}
                      onChange={(e) => {
                        const newSt = e.target.value as DamageReport['status'];
                        onUpdateDamageReportStatus(report.id, newSt);
                        showToast(`Status tiket ${report.unitCode} diubah menjadi: ${newSt}`);
                      }}
                      className={`flex-1 px-2.5 py-2 rounded-xl text-xs font-bold border cursor-pointer focus:outline-none transition ${
                        report.status === 'Selesai Diperbaiki'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                          : report.status === 'Dalam Perbaikan'
                          ? 'bg-amber-50 text-amber-700 border-amber-300'
                          : 'bg-rose-50 text-rose-700 border-rose-300'
                      }`}
                    >
                      <option value="Menunggu Penanganan">Menunggu Penanganan</option>
                      <option value="Dalam Perbaikan">Dalam Perbaikan</option>
                      <option value="Selesai Diperbaiki">Selesai Diperbaiki</option>
                    </select>

                    {report.status !== 'Selesai Diperbaiki' ? (
                      <button
                        onClick={() => {
                          onUpdateDamageReportStatus(report.id, 'Selesai Diperbaiki', 'Perbaikan teknis telah diselesaikan');
                          showToast(`Unit ${report.unitCode} ditandai selesai diperbaiki dan diarsipkan dari daftar aktif!`);
                        }}
                        className="px-3.5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition shadow-2xs cursor-pointer"
                      >
                        Tandai Selesai
                      </button>
                    ) : (
                      <span className="text-xs text-emerald-600 font-bold flex items-center justify-center gap-1 py-1.5">
                        <Check className="w-4 h-4" />
                        <span>Tuntas</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-10 px-4 text-slate-400">
              <div className="flex flex-col items-center justify-center gap-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-500/60" />
                <div className="font-bold text-slate-600 text-xs">
                  {statusFilter === 'active'
                    ? 'Semua unit telah selesai diperbaiki! Tidak ada kerusakan aktif.'
                    : 'Tidak ada laporan kerusakan yang sesuai dengan filter.'}
                </div>
                {statusFilter === 'active' && (
                  <p className="text-[11px] text-slate-400">
                    Laporan baru akan otomatis muncul di sini ketika operator atau user menambahkan laporan kerusakan baru.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Desktop Table (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                <th className="py-3 px-4">Unit Alat</th>
                <th className="py-3 px-3">Personel & Shift</th>
                <th className="py-3 px-3">Operator Pelapor</th>
                <th className="py-3 px-3">Komponen Rusak</th>
                <th className="py-3 px-4">Deskripsi Gejala & Foto</th>
                <th className="py-3 px-3">Keparahan</th>
                <th className="py-3 px-3">Status Tiket</th>
                <th className="py-3 px-3 text-center">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredReports.length > 0 ? (
                filteredReports.map((report) => {
                  const photos = report.images || (report.imageUrl ? [report.imageUrl] : []);
                  return (
                    <tr key={report.id} className="hover:bg-slate-50/80 transition">
                      {/* Unit Code & Name */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-slate-900 text-white font-extrabold flex items-center justify-center text-xs shrink-0">
                            {report.unitCode.slice(0, 3)}
                          </div>
                          <div>
                            <div className="font-extrabold text-slate-800 text-xs">{report.unitCode}</div>
                            <div className="text-[10px] text-slate-400">{report.unitName}</div>
                          </div>
                        </div>
                      </td>

                      {/* Personel & Shift */}
                      <td className="py-3.5 px-3">
                        <div className="space-y-1">
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-black bg-slate-100 text-slate-700 border border-slate-200">
                            {report.personel}
                          </span>
                          <div className="text-[10px] text-slate-500 font-medium">
                            {report.shift}
                          </div>
                        </div>
                      </td>

                      {/* Pelapor */}
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-1.5 font-bold text-slate-800">
                          <div className="w-5 h-5 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center text-[10px] shrink-0 font-bold">
                            {report.reportedBy.charAt(0)}
                          </div>
                          <span>{report.reportedBy}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{report.dateReported}</div>
                      </td>

                      {/* Komponen Rusak */}
                      <td className="py-3.5 px-3">
                        <span className="font-semibold text-slate-700 bg-slate-50 px-2 py-1 rounded-lg border border-slate-200 inline-block text-[11px]">
                          {report.category}
                        </span>
                      </td>

                      {/* Deskripsi, Spare Part, & Foto Thumbnail */}
                      <td className="py-3.5 px-4 max-w-xs space-y-1.5">
                        <div className="text-slate-700 font-medium text-xs leading-relaxed">
                          {report.description}
                        </div>

                        {/* Foto Dokumentasi */}
                        {photos.length > 0 && (
                          <div className="flex items-center gap-1.5 pt-0.5">
                            {photos.map((photoUri, pIdx) => (
                              <button
                                key={pIdx}
                                type="button"
                                onClick={() => {
                                  setPreviewImage(photoUri);
                                  setPreviewTitle(`Foto ${report.unitCode}`);
                                  setPreviewSubtitle(`${report.category} • ${report.dateReported}`);
                                }}
                                className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 hover:border-rose-500 transition shrink-0 group relative"
                                title="Klik untuk memperbesar foto"
                              >
                                <img
                                  src={photoUri}
                                  alt="Kerusakan"
                                  className="w-full h-full object-cover group-hover:scale-110 transition"
                                />
                                <div className="absolute inset-0 bg-black/20 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition flex items-center justify-center">
                                  <Eye className="w-3 h-3 text-white" />
                                </div>
                              </button>
                            ))}
                            <span className="text-[10px] text-slate-400 font-semibold">
                              {photos.length} foto
                            </span>
                          </div>
                        )}

                        {report.partNeeded && (
                          <div className="text-[11px] text-indigo-700 mt-1 bg-indigo-50/70 px-2 py-0.5 rounded border border-indigo-200/50 inline-block">
                            Part: <strong>{report.partNeeded}</strong>
                          </div>
                        )}
                        {report.actionTaken && (
                          <div className="text-[10px] text-emerald-700 mt-1 italic">
                            ✓ {report.actionTaken}
                          </div>
                        )}
                      </td>

                      {/* Tingkat Keparahan */}
                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                            report.severity.includes('Kritis')
                              ? 'bg-rose-100 text-rose-800 border border-rose-300'
                              : report.severity.includes('Sedang')
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : 'bg-blue-100 text-blue-800 border border-blue-300'
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                          <span>{report.severity.split('(')[0]}</span>
                        </span>
                      </td>

                      {/* Status Tiket with quick dropdown */}
                      <td className="py-3.5 px-3">
                        <select
                          value={report.status}
                          onChange={(e) => {
                            const newSt = e.target.value as DamageReport['status'];
                            onUpdateDamageReportStatus(report.id, newSt);
                            showToast(`Status tiket ${report.unitCode} diubah menjadi: ${newSt}`);
                          }}
                          className={`px-2 py-1 rounded-xl text-xs font-bold border cursor-pointer focus:outline-none transition ${
                            report.status === 'Selesai Diperbaiki'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                              : report.status === 'Dalam Perbaikan'
                              ? 'bg-amber-50 text-amber-700 border-amber-300'
                              : 'bg-rose-50 text-rose-700 border-rose-300'
                          }`}
                        >
                          <option value="Menunggu Penanganan">Menunggu Penanganan</option>
                          <option value="Dalam Perbaikan">Dalam Perbaikan</option>
                          <option value="Selesai Diperbaiki">Selesai Diperbaiki</option>
                        </select>
                      </td>

                      {/* Tindakan Cepat */}
                      <td className="py-3.5 px-3 text-center">
                        {report.status !== 'Selesai Diperbaiki' ? (
                          <button
                            onClick={() => {
                              onUpdateDamageReportStatus(report.id, 'Selesai Diperbaiki', 'Perbaikan teknis telah diselesaikan');
                              showToast(`Unit ${report.unitCode} ditandai selesai diperbaiki dan diarsipkan dari daftar aktif!`);
                            }}
                            className="px-2.5 py-1 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition shadow-2xs cursor-pointer"
                          >
                            Tandai Selesai
                          </button>
                        ) : (
                          <span className="text-[11px] text-emerald-600 font-bold flex items-center justify-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            <span>Tuntas</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500/60" />
                      <div className="font-bold text-slate-600 text-xs">
                        {statusFilter === 'active'
                          ? 'Semua unit telah selesai diperbaiki! Tidak ada kerusakan aktif.'
                          : 'Tidak ada laporan kerusakan yang sesuai dengan filter.'}
                      </div>
                      {statusFilter === 'active' && (
                        <p className="text-[11px] text-slate-400">
                          Laporan baru akan otomatis muncul di sini ketika operator atau user menambahkan laporan kerusakan baru.
                        </p>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info */}
        <div className="px-4 sm:px-5 py-3 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-500 gap-1.5">
          <span>
            Menampilkan <strong className="text-slate-700">{filteredReports.length}</strong> tiket kerusakan ({statusFilter === 'active' ? 'Kerusakan Aktif' : statusFilter})
          </span>
          <span className="text-[11px] text-slate-400">
            Unit yang selesai diperbaiki otomatis diarsipkan & status unit kembali Siap Operasi
          </span>
        </div>
      </div>

      {/* Full-Screen Image Zoom Modal */}
      <ImagePreviewModal
        isOpen={!!previewImage}
        imageUrl={previewImage}
        title={previewTitle}
        subtitle={previewSubtitle}
        onClose={() => setPreviewImage(null)}
      />
    </div>
  );
};
