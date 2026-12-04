import React, { useState, useRef } from 'react';
import { Unit, DamageReport, Operator, RencanaKerja } from '../types';
import { 
  Printer, 
  Download, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  FileSpreadsheet,
  Camera,
  Image as ImageIcon,
  Plus,
  Trash2,
  Eye,
  AlertOctagon,
  Wrench,
  Check,
  FileText,
  UploadCloud,
  Sparkles,
  ChevronDown
} from 'lucide-react';
import { compressAndEncodeImage } from '../utils/imageUtils';
import { ImagePreviewModal } from './ImagePreviewModal';
import { DAMAGE_CATEGORIES, DAMAGE_SEVERITIES } from '../data/mockData';

interface LaporanViewProps {
  units: Unit[];
  selectedDate: string;
  damageReports?: DamageReport[];
  operators?: Operator[];
  rencanaList?: RencanaKerja[];
  onAddDamageReport?: (report: DamageReport) => void;
  onUpdateUnit?: (unit: Unit) => void;
  onDeleteDamageReport?: (reportId: string) => void;
  onUpdateDamageReportStatus?: (reportId: string, newStatus: DamageReport['status'], actionTaken?: string) => void;
}

export const LaporanView: React.FC<LaporanViewProps> = ({ 
  units, 
  selectedDate,
  damageReports = [],
  operators = [],
  rencanaList = [],
  onAddDamageReport,
  onUpdateUnit,
  onDeleteDamageReport,
  onUpdateDamageReportStatus,
}) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedUnitCode, setSelectedUnitCode] = useState<string>(units[0]?.code || 'BSC 05');
  const [damageDescription, setDamageDescription] = useState('');
  const [damageCategory, setDamageCategory] = useState<DamageReport['category']>('Hidrolik & Boom');
  const [damageSeverity, setDamageSeverity] = useState<DamageReport['severity']>('Kritis (Stop Operasi)');
  const [reporterName, setReporterName] = useState<string>(operators[0]?.name || 'Syaefudin');
  const [partNeeded, setPartNeeded] = useState('');
  
  // Image upload state
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string>('');
  const [previewSubtitle, setPreviewSubtitle] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [reportTabFilter, setReportTabFilter] = useState<'active' | 'all'>('active');
  const activeDamageReports = damageReports.filter((r) => r.status !== 'Selesai Diperbaiki');
  const resolvedDamageReports = damageReports.filter((r) => r.status === 'Selesai Diperbaiki');
  const displayDamageReports = reportTabFilter === 'active' ? activeDamageReports : damageReports;

  // Filter units for the report table: default to only damaged units
  const [unitViewFilter, setUnitViewFilter] = useState<'damaged' | 'all'>('damaged');
  const damagedUnits = units.filter(
    (u) =>
      u.status !== 'Siap' ||
      Boolean(u.damageDescription) ||
      damageReports.some((r) => r.unitCode === u.code && r.status !== 'Selesai Diperbaiki')
  );
  const displayedUnits = unitViewFilter === 'damaged' ? damagedUnits : units;

  const readyUnits = units.filter((u) => u.status === 'Siap').length;
  const activeRencanaList = rencanaList || [];
  const unitAplikasiCount = activeRencanaList.filter(
    (rk) => rk.shift !== 'OFF' && Number(rk.targetHaNetto ?? rk.targetHa ?? 0) > 0
  ).length;
  const unitOtPmCount = units.filter((u) => {
    const rk = activeRencanaList.find((r) => r.unitCode === u.code);
    if (!rk) return true;
    return (
      rk.shift === 'OFF' ||
      Number(rk.targetHaNetto ?? rk.targetHa ?? 0) === 0 ||
      rk.catatan?.toLowerCase().includes('standby') ||
      rk.catatan?.toLowerCase().includes('pm') ||
      rk.catatan?.toLowerCase().includes('ot')
    );
  }).length;

  const currentUnit = units.find((u) => u.code === selectedUnitCode) || units[0];

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handlePrint = () => {
    window.print();
  };

  // Handle image file selection (Supports file dialog or camera on mobile)
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setImageError(null);

    try {
      const newEncodedImages: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file.type.startsWith('image/')) {
          continue;
        }
        // Compress and encode to lightweight Data URI
        const base64Data = await compressAndEncodeImage(file, 1200, 0.78);
        newEncodedImages.push(base64Data);
      }

      if (newEncodedImages.length === 0) {
        setImageError('Harap pilih file gambar (JPG, PNG, WebP).');
      } else {
        setUploadedImages((prev) => [...prev, ...newEncodedImages]);
        showToast(`${newEncodedImages.length} foto kerusakan berhasil dimuat!`);
      }
    } catch (err) {
      console.error(err);
      setImageError('Gagal memproses gambar. Coba format file lain.');
    } finally {
      setIsUploading(false);
      // Reset input value so same file can be re-selected if removed
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setUploadedImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSubmitDamageReport = (e: React.FormEvent) => {
    e.preventDefault();

    if (!damageDescription.trim()) {
      setImageError('Deskripsi keterangan kerusakan wajib diisi!');
      return;
    }

    const newReport: DamageReport = {
      id: `dmg-${Date.now()}`,
      unitId: currentUnit ? currentUnit.id : `u-${Date.now()}`,
      unitCode: currentUnit ? currentUnit.code : selectedUnitCode,
      unitName: currentUnit ? currentUnit.name : 'Boom Sprayer SF PG2',
      personel: currentUnit?.personel || 'PG2',
      shift: currentUnit?.shift || 'Pagi (06.00 - 15.00)',
      reportedBy: reporterName,
      category: damageCategory,
      severity: damageSeverity,
      description: damageDescription.trim(),
      partNeeded: partNeeded.trim() || undefined,
      imageUrl: uploadedImages[0] || undefined,
      images: uploadedImages.length > 0 ? uploadedImages : undefined,
      status: 'Menunggu Penanganan',
      dateReported: `Hari ini, ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`,
    };

    if (onAddDamageReport) {
      onAddDamageReport(newReport);
    }

    // Update unit status if critical or moderate
    if (onUpdateUnit && currentUnit) {
      const isCritical = damageSeverity.includes('Kritis');
      onUpdateUnit({
        ...currentUnit,
        status: isCritical ? 'Belum siap' : 'Perlu perhatian',
        progress: isCritical ? 0 : Math.min(currentUnit.progress, 50),
        notes: `[Kerusakan] ${damageDescription.trim().slice(0, 50)}...`,
        damageDescription: damageDescription.trim(),
        damageImages: uploadedImages.length > 0 ? uploadedImages : currentUnit.damageImages,
      });
    }

    showToast(`Keterangan kerusakan ${currentUnit?.code} & foto berhasil ditambahkan ke laporan!`);

    // Reset form
    setDamageDescription('');
    setPartNeeded('');
    setUploadedImages([]);
    setImageError(null);
    setIsFormOpen(false);
    setReportTabFilter('active');
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 lg:bottom-6 right-3 left-3 sm:left-auto sm:right-8 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 animate-in fade-in slide-in-from-bottom-2 no-print">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
          <span className="text-xs font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-100 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-800">Laporan Kesiapan & Kerusakan SF PG2</h1>
            <span className="bg-orange-100 text-orange-700 font-bold text-[11px] sm:text-xs px-2.5 py-0.5 rounded-full">
              Laporan Harian
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Rekapitulasi kesiapan 7 unit armada, catatan deskripsi kerusakan teknis, dan dokumentasi foto lapangan tanggal {selectedDate}.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
          <button
            onClick={() => setIsFormOpen(!isFormOpen)}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 rounded-xl transition shadow-xs cursor-pointer"
          >
            <Camera className="w-4 h-4 shrink-0" />
            <span>{isFormOpen ? 'Tutup Formulir' : '+ Tambah Foto & Kerusakan'}</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-2xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500" />
            <span>Cetak</span>
          </button>
        </div>
      </div>

      {/* Form Tambah Keterangan Kerusakan & Gambar */}
      {isFormOpen && (
        <div className="bg-white p-4 sm:p-6 rounded-2xl border-2 border-orange-200 shadow-lg space-y-5 animate-in fade-in slide-in-from-top-3 no-print">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center font-bold">
                <Camera className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-slate-800">
                  Formulir Keterangan Kerusakan & Dokumentasi Foto
                </h3>
                <p className="text-xs text-slate-400">
                  Masukkan deskripsi gejala kerusakan armada dan unggah foto dokumentasi dari kamera/galeri
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsFormOpen(false)}
              className="text-xs text-slate-400 hover:text-slate-600 font-semibold"
            >
              Batal
            </button>
          </div>

          <form onSubmit={handleSubmitDamageReport} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Unit Target */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Pilih Kode Unit *</label>
                <select
                  value={selectedUnitCode}
                  onChange={(e) => setSelectedUnitCode(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.code}>
                      {u.code} - {u.name} ({u.personel || 'PG2'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Komponen */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Komponen yang Bermasalah *</label>
                <select
                  value={damageCategory}
                  onChange={(e) => setDamageCategory(e.target.value as DamageReport['category'])}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500"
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
                <label className="block text-xs font-bold text-slate-700 mb-1">Tingkat Kerusakan *</label>
                <select
                  value={damageSeverity}
                  onChange={(e) => setDamageSeverity(e.target.value as DamageReport['severity'])}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  {DAMAGE_SEVERITIES.map((sev) => (
                    <option key={sev} value={sev}>
                      {sev}
                    </option>
                  ))}
                </select>
              </div>

              {/* Operator Pelapor */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Operator / Pelapor *</label>
                <select
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  {operators.length > 0 ? (
                    operators.map((op) => (
                      <option key={op.id} value={op.name}>
                        {op.name} ({op.role})
                      </option>
                    ))
                  ) : (
                    <option value="Syaefudin">Syaefudin (Operator Utama)</option>
                  )}
                </select>
              </div>
            </div>

            {/* Deskripsi Keterangan Kerusakan (Textarea) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Deskripsi & Keterangan Kerusakan *
              </label>
              <textarea
                rows={3}
                value={damageDescription}
                onChange={(e) => {
                  setDamageDescription(e.target.value);
                  if (imageError) setImageError(null);
                }}
                placeholder="Contoh: Terjadi kebocoran oli hidrolik pada silinder arm boom sebelah kiri. Pergerakan boom naik-turun menjadi lambat dan tersendat. Perlu penggantian hose dan seal kit."
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500 placeholder-slate-400"
                required
              />
            </div>

            {/* Spare Part Yang Dibutuhkan (Opsional) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Kebutuhan Spare Part / Komponen Pengganti (Opsional)
              </label>
              <input
                type="text"
                value={partNeeded}
                onChange={(e) => setPartNeeded(e.target.value)}
                placeholder="Contoh: Hose Hydraulic 1/2 inch 200 bar, Seal Kit Boom Cyl, Nozzle Ceramic 0.3"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500 placeholder-slate-400"
              />
            </div>

            {/* Upload Gambar Kerusakan */}
            <div className="space-y-2 pt-1">
              <label className="block text-xs font-bold text-slate-700">
                Dokumentasi Gambar / Foto Kerusakan (Dari Kamera atau Galeri)
              </label>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageFileChange}
                  className="hidden"
                  id="damage-image-upload"
                />

                <label
                  htmlFor="damage-image-upload"
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 border-dashed border-orange-300 bg-orange-50/50 hover:bg-orange-100/50 text-orange-700 font-bold text-xs transition cursor-pointer"
                >
                  <UploadCloud className="w-4 h-4 text-orange-600" />
                  <span>{isUploading ? 'Memproses Foto...' : 'Pilih / Ambil Foto Kerusakan'}</span>
                </label>

                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  Format: JPG, PNG, WebP (otomatis dikompres agar hemat memori)
                </span>
              </div>

              {imageError && (
                <p className="text-xs text-rose-600 font-semibold">{imageError}</p>
              )}

              {/* Uploaded Images Preview Grid */}
              {uploadedImages.length > 0 && (
                <div className="pt-2">
                  <div className="text-[11px] font-bold text-slate-500 mb-2">
                    Foto yang Dipilih ({uploadedImages.length} gambar):
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {uploadedImages.map((imgUri, idx) => (
                      <div
                        key={idx}
                        className="relative group w-24 h-24 rounded-xl overflow-hidden border-2 border-slate-200 shadow-2xs bg-slate-100"
                      >
                        <img
                          src={imgUri}
                          alt={`Kerusakan ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-slate-950/60 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewImage(imgUri);
                              setPreviewTitle(`Foto Kerusakan #${idx + 1}`);
                              setPreviewSubtitle(selectedUnitCode);
                            }}
                            className="p-1.5 rounded-md bg-white/25 text-white hover:bg-white/40 transition"
                            title="Lihat Penuh"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="p-1.5 rounded-md bg-rose-600 text-white hover:bg-rose-700 transition"
                            title="Hapus Foto"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="absolute bottom-1 left-1 bg-black/60 text-white text-[9px] px-1 rounded">
                          #{idx + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Submit buttons */}
            <div className="pt-2 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition text-center"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isUploading}
                className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>Simpan Keterangan & Foto Kerusakan</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Printable Sheet */}
      <div className="bg-white p-4 sm:p-8 print:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5 sm:space-y-6">
        {/* Document Header */}
        <div className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 sm:h-11 px-2 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
              <img 
                src="/logo-ggf.jpg" 
                alt="Great Giant Foods" 
                className="h-7 sm:h-8 object-contain"
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-slate-900 tracking-tight">GREAT GIANT FOODS - SF PG2</h2>
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium">Laporan Harian Kesiapan & Dokumentasi Kerusakan Armada</p>
            </div>
          </div>
          <div className="text-left sm:text-right text-xs">
            <div className="font-bold text-slate-800">Tanggal: {selectedDate}</div>
            <div className="text-slate-500">Divisi: Smart Farm Plantation Group 2</div>
          </div>
        </div>

        {/* Executive Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3 p-3 sm:p-4 bg-slate-50 rounded-xl border border-slate-200 text-center">
          <div>
            <div className="text-xs text-slate-500 font-medium">Total Armada</div>
            <div className="text-xl font-black text-slate-800">{units.length} Unit</div>
          </div>
          <div>
            <div className="text-xs text-emerald-600 font-medium">Siap Operasi</div>
            <div className="text-xl font-black text-emerald-600">{readyUnits} Unit</div>
          </div>
          <div>
            <div className="text-xs text-sky-600 font-medium">Unit Aplikasi (SPK)</div>
            <div className="text-xl font-black text-sky-600">{unitAplikasiCount} Unit</div>
          </div>
          <div>
            <div className="text-xs text-rose-600 font-medium">Unit OT / PM</div>
            <div className="text-xl font-black text-rose-600">{unitOtPmCount} Unit</div>
          </div>
          <div className="col-span-2 sm:col-span-1 bg-white p-2.5 rounded-lg border border-slate-200 shadow-2xs">
            <div className="text-xs text-rose-600 font-bold flex items-center justify-center gap-1.5">
              <span>Total Laporan Kerusakan</span>
              {activeDamageReports.length > 0 && (
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping inline-block" />
              )}
            </div>
            <div className="text-xl font-black text-rose-600 flex items-center justify-center gap-1.5 mt-0.5">
              <span>{activeDamageReports.length}</span>
              {activeDamageReports.length > 0 ? (
                <span className="text-[10px] font-extrabold px-1.5 py-0.5 bg-rose-100 text-rose-700 rounded-full animate-pulse">
                  Kasus Aktif
                </span>
              ) : (
                <span className="text-[10px] font-bold px-1.5 py-0.5 bg-emerald-100 text-emerald-700 rounded-full">
                  Nihil
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Units Table - Focused exclusively on Kerusakan Unit, Progres %, and Keterangan / Catatan */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2 flex-wrap">
              <span>1. Tabel Laporan Kerusakan Unit & Catatan Kesiapan</span>
              <span className="bg-rose-100 text-rose-700 text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-rose-200">
                {damagedUnits.length} Unit Terkendala
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs no-print">
              <div className="bg-slate-100 p-0.5 rounded-lg border border-slate-200 flex items-center flex-wrap w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setUnitViewFilter('damaged')}
                  className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-md font-bold transition flex items-center justify-center gap-1.5 ${
                    unitViewFilter === 'damaged'
                      ? 'bg-rose-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Hanya Kerusakan</span>
                  <span className={`px-1.5 py-0.2 text-[10px] font-black rounded-full ${
                    unitViewFilter === 'damaged' ? 'bg-white text-rose-600' : 'bg-rose-100 text-rose-700'
                  }`}>
                    {damagedUnits.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setUnitViewFilter('all')}
                  className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-md font-medium transition text-center ${
                    unitViewFilter === 'all'
                      ? 'bg-white text-slate-800 font-bold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Semua Unit ({units.length})
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Cards for Table 1 (< md, hidden when printing) */}
          <div className="md:hidden print:hidden space-y-2.5">
            {displayedUnits.length > 0 ? (
              displayedUnits.map((unit, idx) => {
                const unitReports = damageReports.filter(
                  (r) => r.unitCode === unit.code && r.status !== 'Selesai Diperbaiki'
                );
                const photos = unit.damageImages || (unitReports[0]?.images) || (unitReports[0]?.imageUrl ? [unitReports[0].imageUrl] : []);
                return (
                  <div key={`mobile-rpt-unit-${unit.id}`} className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-[11px] font-bold text-slate-400">#{idx + 1}</span>
                        <div className={`w-8 h-8 rounded-lg ${unit.badgeColor || 'bg-slate-900'} text-white font-black flex items-center justify-center text-xs shrink-0`}>
                          {unit.badge || unit.code.slice(0, 3)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-extrabold text-slate-900 text-xs truncate">{unit.code}</div>
                          <div className="text-[11px] text-slate-500 truncate">{unit.name}</div>
                        </div>
                      </div>
                      <span className="text-sm font-black text-slate-800 tabular-nums shrink-0">{unit.progress}%</span>
                    </div>

                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          unit.progress === 100
                            ? 'bg-emerald-500'
                            : unit.progress > 50
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                        style={{ width: `${unit.progress}%` }}
                      />
                    </div>

                    {unit.damageDescription ? (
                      <div className="p-2.5 rounded-lg bg-rose-50/70 border border-rose-200 text-slate-800 text-xs">
                        <strong className="text-rose-700 block text-[10px] font-bold mb-0.5">[Keterangan Kerusakan]</strong>
                        {unit.damageDescription}
                      </div>
                    ) : unitReports.length > 0 ? (
                      <div className="p-2.5 rounded-lg bg-rose-50/70 border border-rose-200 text-slate-800 text-xs">
                        <strong className="text-rose-700 block text-[10px] font-bold mb-0.5">
                          [Kerusakan {unitReports[0].category} - {unitReports[0].severity}]
                        </strong>
                        {unitReports[0].description}
                      </div>
                    ) : (
                      <div className="text-slate-600 text-xs italic">
                        {unit.notes || 'Unit siap operasi, tidak ada catatan kerusakan teknis.'}
                      </div>
                    )}

                    {photos.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {photos.map((uri, pIdx) => (
                          <button
                            key={pIdx}
                            type="button"
                            onClick={() => {
                              setPreviewImage(uri);
                              setPreviewTitle(`Foto Kerusakan ${unit.code}`);
                              setPreviewSubtitle(`Dokumentasi #${pIdx + 1}`);
                            }}
                            className="w-11 h-11 rounded-md overflow-hidden border border-slate-300 relative"
                          >
                            <img src={uri} alt={`Kerusakan ${unit.code}`} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                              <Eye className="w-3 h-3 text-white" />
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-200">
                Tidak ada laporan kerusakan aktif. Semua armada dalam kondisi normal 100% siap operasi.
              </div>
            )}
          </div>

          <div className="hidden md:block print:block overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-100 font-bold text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="p-3 w-12 text-center border-r border-slate-200">No</th>
                  <th className="p-3 w-64 border-r border-slate-200">Kerusakan Unit</th>
                  <th className="p-3 w-40 text-center border-r border-slate-200">Progres (%)</th>
                  <th className="p-3">Keterangan / Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {displayedUnits.length > 0 ? (
                  displayedUnits.map((unit, idx) => {
                    const unitReports = damageReports.filter(
                      (r) => r.unitCode === unit.code && r.status !== 'Selesai Diperbaiki'
                    );
                    const photos = unit.damageImages || (unitReports[0]?.images) || (unitReports[0]?.imageUrl ? [unitReports[0].imageUrl] : []);

                    return (
                      <tr key={unit.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-3 text-center font-bold text-slate-500 border-r border-slate-200">{idx + 1}</td>
                        {/* Kerusakan Unit */}
                        <td className="p-3 border-r border-slate-200">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-9 h-9 rounded-lg ${unit.badgeColor || 'bg-slate-900'} text-white font-black flex items-center justify-center text-xs shrink-0 shadow-2xs`}>
                              {unit.badge || unit.code.slice(0, 3)}
                            </div>
                            <div>
                              <div className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                                <span>{unit.code}</span>
                                {unit.status !== 'Siap' ? (
                                  <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-rose-100 text-rose-700 border border-rose-200">
                                    {unit.status}
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-700">
                                    Siap Operasi
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 font-medium">
                                {unit.name}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Progres Berapa Persen */}
                        <td className="p-3 text-center border-r border-slate-200">
                          <div className="inline-flex flex-col items-center gap-1 w-28">
                            <span className="text-base font-black text-slate-800">
                              {unit.progress}%
                            </span>
                            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden shadow-inner">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  unit.progress === 100
                                    ? 'bg-emerald-500'
                                    : unit.progress > 50
                                    ? 'bg-amber-500'
                                    : 'bg-rose-500'
                                }`}
                                style={{ width: `${unit.progress}%` }}
                              />
                            </div>
                            <span className="text-[10px] text-slate-500 font-semibold">
                              {unit.progress === 100 ? 'Siap 100%' : `${100 - unit.progress}% dalam perbaikan`}
                            </span>
                          </div>
                        </td>

                        {/* Keterangan / Catatan */}
                        <td className="p-3">
                          <div className="space-y-2">
                            {unit.damageDescription ? (
                              <div className="p-2.5 rounded-lg bg-rose-50/70 border border-rose-200 text-slate-800 leading-relaxed text-xs">
                                <strong className="text-rose-700 block text-[11px] font-bold mb-0.5">
                                  [Keterangan Kerusakan]
                                </strong>
                                {unit.damageDescription}
                              </div>
                            ) : unitReports.length > 0 ? (
                              <div className="p-2.5 rounded-lg bg-rose-50/70 border border-rose-200 text-slate-800 leading-relaxed text-xs">
                                <strong className="text-rose-700 block text-[11px] font-bold mb-0.5">
                                  [Kerusakan {unitReports[0].category} - {unitReports[0].severity}]
                                </strong>
                                {unitReports[0].description}
                              </div>
                            ) : (
                              <div className="text-slate-600 text-xs italic">
                                {unit.notes || 'Unit siap operasi, tidak ada catatan kerusakan teknis.'}
                              </div>
                            )}

                            {/* Foto lampiran thumbnail if any */}
                            {photos.length > 0 && (
                              <div className="flex items-center gap-2 pt-1">
                                <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                                  <ImageIcon className="w-3 h-3 text-orange-500" />
                                  <span>Foto Kerusakan ({photos.length}):</span>
                                </span>
                                <div className="flex gap-1.5 flex-wrap">
                                  {photos.map((uri, pIdx) => (
                                    <button
                                      key={pIdx}
                                      type="button"
                                      onClick={() => {
                                        setPreviewImage(uri);
                                        setPreviewTitle(`Foto Kerusakan ${unit.code}`);
                                        setPreviewSubtitle(`Dokumentasi #${pIdx + 1}`);
                                      }}
                                      className="w-10 h-10 rounded-md overflow-hidden border border-slate-300 hover:border-orange-500 transition shadow-2xs group relative cursor-pointer"
                                    >
                                      <img src={uri} alt={`Kerusakan ${unit.code}`} className="w-full h-full object-cover group-hover:scale-110 transition" />
                                      <div className="absolute inset-0 bg-black/30 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 flex items-center justify-center transition">
                                        <Eye className="w-3 h-3 text-white" />
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-slate-400 bg-slate-50">
                      Tidak ada laporan kerusakan aktif. Semua armada dalam kondisi normal 100% siap operasi.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 2: Dokumentasi Foto & Keterangan Kerusakan Unit */}
        <div className="pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div>
              <div className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                <span>2. Lampiran Deskripsi Kerusakan & Dokumentasi Foto Lapangan</span>
                {activeDamageReports.length > 0 ? (
                  <span className="bg-rose-100 text-rose-700 border border-rose-200 text-xs font-black px-2 py-0.5 rounded-full animate-pulse">
                    {activeDamageReports.length} Kerusakan Aktif
                  </span>
                ) : (
                  <span className="bg-emerald-100 text-emerald-700 text-xs font-semibold px-2 py-0.5 rounded-full">
                    Semua Normal
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500">
                Dokumentasi visual kerusakan unit untuk verifikasi perbaikan mekanik SF PG2
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setReportTabFilter('active')}
                  className={`px-2.5 py-1 rounded-md font-bold transition flex items-center gap-1.5 ${
                    reportTabFilter === 'active'
                      ? 'bg-white text-rose-600 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Kerusakan Aktif</span>
                  {activeDamageReports.length > 0 && (
                    <span className="px-1.5 py-0.2 text-[10px] bg-rose-500 text-white font-black rounded-full">
                      {activeDamageReports.length}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setReportTabFilter('all')}
                  className={`px-2.5 py-1 rounded-md font-medium transition ${
                    reportTabFilter === 'all'
                      ? 'bg-white text-slate-800 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Semua ({damageReports.length})
                </button>
              </div>

              <button
                onClick={() => setIsFormOpen(true)}
                className="text-xs text-orange-600 hover:text-orange-700 font-bold flex items-center gap-1 px-2.5 py-1 rounded-lg border border-orange-200 bg-orange-50 hover:bg-orange-100 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Foto Kerusakan</span>
              </button>
            </div>
          </div>

          {displayDamageReports.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {displayDamageReports.map((report) => {
                const reportPhotos = report.images || (report.imageUrl ? [report.imageUrl] : []);
                return (
                  <div
                    key={report.id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:border-orange-300 transition space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-slate-900 text-white font-extrabold flex items-center justify-center text-xs">
                          {report.unitCode}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-800">
                            {report.unitCode} • {report.category}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {report.personel} • {report.shift} • Pelapor: {report.reportedBy}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          report.severity.includes('Kritis')
                            ? 'bg-rose-100 text-rose-700 border border-rose-200'
                            : report.severity.includes('Sedang')
                            ? 'bg-amber-100 text-amber-700 border border-amber-200'
                            : 'bg-blue-100 text-blue-700 border border-blue-200'
                        }`}
                      >
                        {report.severity.split('(')[0]}
                      </span>
                    </div>

                    {/* Deskripsi Keterangan Kerusakan */}
                    <div className="p-2.5 bg-white rounded-lg border border-slate-200 text-xs text-slate-700 leading-relaxed">
                      <strong className="text-slate-900 block text-[11px] mb-0.5">Keterangan Gejala Kerusakan:</strong>
                      {report.description}
                    </div>

                    {report.partNeeded && (
                      <div className="text-[11px] text-indigo-700 bg-indigo-50 px-2 py-1 rounded border border-indigo-100">
                        Kebutuhan Part: <strong>{report.partNeeded}</strong>
                      </div>
                    )}

                    {/* Foto Kerusakan Thumbnail Gallery */}
                    {reportPhotos.length > 0 ? (
                      <div>
                        <div className="text-[10px] font-bold text-slate-500 mb-1.5 flex items-center gap-1">
                          <ImageIcon className="w-3 h-3 text-orange-500" />
                          <span>Dokumentasi Foto ({reportPhotos.length} foto):</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {reportPhotos.map((photoUri, pIdx) => (
                            <button
                              key={pIdx}
                              type="button"
                              onClick={() => {
                                setPreviewImage(photoUri);
                                setPreviewTitle(`Dokumentasi ${report.unitCode}`);
                                setPreviewSubtitle(`${report.category} • ${report.dateReported}`);
                              }}
                              className="w-16 h-16 rounded-lg overflow-hidden border border-slate-200 hover:border-orange-500 transition shadow-2xs group relative"
                            >
                              <img
                                src={photoUri}
                                alt={`Kerusakan ${report.unitCode}`}
                                className="w-full h-full object-cover group-hover:scale-105 transition"
                              />
                              <div className="absolute inset-0 bg-black/30 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition flex items-center justify-center">
                                <Eye className="w-3.5 h-3.5 text-white" />
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-400 italic">
                        Belum ada lampiran foto untuk tiket ini.
                      </div>
                    )}

                    {/* Footer Info */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[10px] text-slate-400 border-t border-slate-200">
                      <span>Waktu: {report.dateReported}</span>
                      <span className="font-semibold text-slate-600">Status: {report.status}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-6 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500 bg-slate-50">
              {reportTabFilter === 'active' ? (
                <span>
                  Tidak ada laporan kerusakan aktif saat ini. Semua unit dalam kondisi normal atau telah selesai diperbaiki.
                </span>
              ) : (
                <span>
                  Belum ada laporan keterangan kerusakan. Klik tombol <strong>"+ Tambah Keterangan & Foto Kerusakan"</strong> untuk mencatat kendala armada.
                </span>
              )}
            </div>
          )}
        </div>

        {/* Signatures */}
        <div className="grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-6 pt-6 sm:pt-10 text-center text-xs text-slate-600">
          <div>
            <div>Dibuat Oleh,</div>
            <div className="h-16 flex items-end justify-center font-bold text-slate-800">
              ( Admin SF PG2 )
            </div>
            <div className="text-[10px] text-slate-400">Dispatcher & Data Entry</div>
          </div>
          <div>
            <div>Diperiksa Oleh,</div>
            <div className="h-16 flex items-end justify-center font-bold text-slate-800">
              ( KaSie SF PG2 )
            </div>
            <div className="text-[10px] text-slate-400">Koordinator Lapangan</div>
          </div>
          <div>
            <div>Disetujui Oleh,</div>
            <div className="h-16 flex items-end justify-center font-bold text-slate-800">
              ( Kabag SF PG2 )
            </div>
            <div className="text-[10px] text-slate-400">Subdept Head</div>
          </div>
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
