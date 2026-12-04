import React, { useState, useMemo } from 'react';
import { X } from 'lucide-react';

export interface UnitRencanaRealisasiPoint {
  unitCode: string;
  unitName: string;
  rencanaHa: number;
  realisasiHa: number;
}

interface RencanaRealisasiComboChartProps {
  title: string;
  subtitle?: string;
  badgeLabel?: string;
  badgeColorClass?: string;
  periodLabel: string;
  data: UnitRencanaRealisasiPoint[];
}

const formatId2 = (val: number): string =>
  val.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatAxisNum = (val: number): string =>
  Number.isInteger(val) ? String(val) : val.toLocaleString('id-ID', { maximumFractionDigits: 1 });

export const RencanaRealisasiComboChart: React.FC<RencanaRealisasiComboChartProps> = ({
  title,
  subtitle,
  badgeLabel = 'PG2',
  badgeColorClass = 'bg-emerald-100 text-emerald-800 border-emerald-200',
  periodLabel,
  data,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const hasAnyData = useMemo(
    () => data.some((d) => d.rencanaHa > 0 || d.realisasiHa > 0),
    [data]
  );

  const totalRencana = useMemo(
    () => Number(data.reduce((s, d) => s + d.rencanaHa, 0).toFixed(2)),
    [data]
  );
  const totalRealisasi = useMemo(
    () => Number(data.reduce((s, d) => s + d.realisasiHa, 0).toFixed(2)),
    [data]
  );
  const overallCapaianPct =
    totalRencana > 0
      ? Number(((totalRealisasi / totalRencana) * 100).toFixed(1))
      : totalRealisasi > 0
      ? 100
      : 0;

  // Dynamic nice Y-axis scale in Hektar (Ha)
  const { yTicks, maxHaScale } = useMemo(() => {
    const rawMax = Math.max(
      10,
      ...data.map((d) => Math.max(d.rencanaHa, d.realisasiHa))
    );
    const padded = rawMax * 1.18;
    const rawStep = padded / 5;
    const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const norm = rawStep / mag;
    let niceNorm = 1;
    if (norm <= 1) niceNorm = 1;
    else if (norm <= 2) niceNorm = 2;
    else if (norm <= 2.5) niceNorm = 2.5;
    else if (norm <= 5) niceNorm = 5;
    else niceNorm = 10;

    const step = niceNorm * mag;
    const ticks = [0, step, step * 2, step * 3, step * 4, step * 5];
    return {
      yTicks: ticks,
      maxHaScale: ticks[ticks.length - 1],
    };
  }, [data]);

  const width = 1040;
  const height = 410;
  const padLeft = 64;
  const padRight = 28;
  const padTop = 36;
  const padBottom = 64;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const slotCount = Math.max(data.length, 1);
  const slotW = plotW / slotCount;
  // Side-by-side bars (NOT stacked): two distinct bars separated by barGap
  const barW = Math.max(20, Math.min(36, slotW * 0.28));
  const barGap = Math.max(6, Math.min(10, slotW * 0.06));

  const getSlotCenterX = (idx: number) => padLeft + (idx + 0.5) * slotW;
  const getHaY = (ha: number) => {
    const clamped = Math.max(0, Math.min(ha, maxHaScale));
    return padTop + plotH - (clamped / maxHaScale) * plotH;
  };

  const hoveredPoint = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="border border-slate-200 rounded-2xl bg-white p-3.5 sm:p-5 space-y-3.5 sm:space-y-4 shadow-xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3 pb-3 border-b border-slate-100">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${badgeColorClass}`}>
              {badgeLabel}
            </span>
            <span className="text-[11px] font-bold text-slate-500">{periodLabel}</span>
          </div>
          <h3 className="text-sm sm:text-base font-black text-slate-900">{title}</h3>
          {subtitle && <p className="hidden sm:block text-xs text-slate-500">{subtitle}</p>}
        </div>

        <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs">
          <div className="px-2 sm:px-3 py-1.5 rounded-xl bg-orange-50 border border-orange-200 text-center sm:text-left">
            <span className="text-orange-700 font-semibold block sm:inline">Rencana </span>
            <strong className="text-orange-900 font-bold font-aptos-narrow">
              {formatId2(totalRencana)} Ha
            </strong>
          </div>
          <div className="px-2 sm:px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-center sm:text-left">
            <span className="text-blue-700 font-semibold block sm:inline">Realisasi </span>
            <strong className="text-blue-900 font-bold font-aptos-narrow">
              {formatId2(totalRealisasi)} Ha
            </strong>
          </div>
          <div className="px-2 sm:px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center sm:text-left">
            <span className="text-emerald-700 font-semibold block sm:inline">Capaian </span>
            <strong className="text-emerald-900 font-bold font-aptos-narrow">
              {overallCapaianPct}%
            </strong>
          </div>
        </div>
      </div>

      {/* Mobile Compact Per-Unit Bar Chart (Zero horizontal scroll, side-by-side non-stacked rows) */}
      <div className="md:hidden space-y-2.5">
        {data.map((d) => {
          const rencPctWidth = maxHaScale > 0 ? Math.min(100, (d.rencanaHa / maxHaScale) * 100) : 0;
          const realPctWidth = maxHaScale > 0 ? Math.min(100, (d.realisasiHa / maxHaScale) * 100) : 0;
          const unitPct =
            d.rencanaHa > 0
              ? Math.round((d.realisasiHa / d.rencanaHa) * 100)
              : d.realisasiHa > 0
              ? 100
              : 0;

          return (
            <div
              key={`m-bar-${d.unitCode}`}
              className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-900">{d.unitCode}</span>
                <span
                  className={`text-[11px] font-bold font-aptos-narrow px-2 py-0.5 rounded-md ${
                    unitPct >= 100
                      ? 'bg-emerald-100 text-emerald-700'
                      : unitPct > 0
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-slate-200/70 text-slate-500'
                  }`}
                >
                  {d.rencanaHa > 0 || d.realisasiHa > 0 ? `${unitPct}%` : 'OFF'}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="w-14 text-[10px] font-bold text-orange-700 shrink-0">Rencana</span>
                  <div className="flex-1 h-2.5 bg-orange-100/70 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#f97316] rounded-full transition-all"
                      style={{ width: `${d.rencanaHa > 0 ? Math.max(4, rencPctWidth) : 0}%` }}
                    />
                  </div>
                  <span className="w-16 text-right text-[11px] font-bold text-orange-800 font-aptos-narrow shrink-0">
                    {formatId2(d.rencanaHa)} Ha
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="w-14 text-[10px] font-bold text-blue-700 shrink-0">Realisasi</span>
                  <div className="flex-1 h-2.5 bg-blue-100/70 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#2563eb] rounded-full transition-all"
                      style={{ width: `${d.realisasiHa > 0 ? Math.max(4, realPctWidth) : 0}%` }}
                    />
                  </div>
                  <span className="w-16 text-right text-[11px] font-bold text-blue-800 font-aptos-narrow shrink-0">
                    {formatId2(d.realisasiHa)} Ha
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Vertical Grouped Bar Chart */}
      <div className="hidden md:block relative w-full overflow-x-auto pb-1">
        <div className="min-w-[660px]">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto select-none"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            {/* Horizontal grid lines + Y-axis Ha ticks */}
            {yTicks.map((val) => {
              const y = getHaY(val);
              return (
                <g key={`grid-ha-${val}`}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke={val === 0 ? '#64748b' : '#e2e8f0'}
                    strokeWidth={val === 0 ? 1.4 : 1}
                    strokeDasharray={val === 0 ? undefined : '4 4'}
                  />
                  <text
                    x={padLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    className="text-[12px] fill-slate-600 font-semibold font-aptos-narrow"
                  >
                    {formatAxisNum(val)} Ha
                  </text>
                </g>
              );
            })}

            {/* Hover highlight background */}
            {hoveredIdx !== null && (
              <rect
                x={padLeft + hoveredIdx * slotW + 4}
                y={padTop - 8}
                width={Math.max(0, slotW - 8)}
                height={plotH + 8}
                rx={10}
                fill="#f8fafc"
              />
            )}

            {/* Side-by-side grouped bars per unit (NOT stacked) */}
            {data.map((d, idx) => {
              const cx = getSlotCenterX(idx);
              const baseY = padTop + plotH;

              const rencY = getHaY(d.rencanaHa);
              const realY = getHaY(d.realisasiHa);
              const rencH = d.rencanaHa > 0 ? Math.max(3, baseY - rencY) : 0;
              const realH = d.realisasiHa > 0 ? Math.max(3, baseY - realY) : 0;

              const rencBarX = cx - barW - barGap / 2;
              const realBarX = cx + barGap / 2;

              const unitPct =
                d.rencanaHa > 0
                  ? Math.round((d.realisasiHa / d.rencanaHa) * 100)
                  : d.realisasiHa > 0
                  ? 100
                  : 0;

              const isHov = hoveredIdx === idx;

              return (
                <g key={`unit-cluster-${d.unitCode}`}>
                  {/* Rencana Bar (Left) */}
                  {rencH > 0 ? (
                    <rect
                      x={rencBarX}
                      y={baseY - rencH}
                      width={barW}
                      height={rencH}
                      fill={isHov ? '#ea580c' : '#f97316'}
                      rx={5}
                    />
                  ) : (
                    <rect
                      x={rencBarX}
                      y={baseY - 2}
                      width={barW}
                      height={2}
                      fill="#fed7aa"
                      rx={1}
                    />
                  )}

                  {/* Realisasi Bar (Right, side-by-side) */}
                  {realH > 0 ? (
                    <rect
                      x={realBarX}
                      y={baseY - realH}
                      width={barW}
                      height={realH}
                      fill={isHov ? '#1d4ed8' : '#2563eb'}
                      rx={5}
                    />
                  ) : (
                    <rect
                      x={realBarX}
                      y={baseY - 2}
                      width={barW}
                      height={2}
                      fill="#bfdbfe"
                      rx={1}
                    />
                  )}

                  {/* Value above Rencana bar */}
                  {d.rencanaHa > 0 && (
                    <text
                      x={rencBarX + barW / 2}
                      y={Math.max(padTop - 8, baseY - rencH - 7)}
                      textAnchor="middle"
                      className="text-[11.5px] font-bold fill-orange-700 font-aptos-narrow"
                    >
                      {formatId2(d.rencanaHa)}
                    </text>
                  )}

                  {/* Value above Realisasi bar */}
                  {d.realisasiHa > 0 && (
                    <text
                      x={realBarX + barW / 2}
                      y={Math.max(padTop - 8, baseY - realH - 7)}
                      textAnchor="middle"
                      className="text-[11.5px] font-bold fill-blue-700 font-aptos-narrow"
                    >
                      {formatId2(d.realisasiHa)}
                    </text>
                  )}

                  {/* Unit code X-axis label */}
                  <text
                    x={cx}
                    y={baseY + 22}
                    textAnchor="middle"
                    className={`text-[13px] font-black ${
                      isHov ? 'fill-orange-600' : 'fill-slate-900'
                    }`}
                  >
                    {d.unitCode}
                  </text>

                  {/* Unit capaian % sub-label */}
                  <text
                    x={cx}
                    y={baseY + 40}
                    textAnchor="middle"
                    className={`text-[11.5px] font-bold font-aptos-narrow ${
                      unitPct >= 100
                        ? 'fill-emerald-600'
                        : unitPct > 0
                        ? 'fill-blue-600'
                        : 'fill-slate-400'
                    }`}
                  >
                    {d.rencanaHa > 0 || d.realisasiHa > 0 ? `${unitPct}%` : 'OFF / 0%'}
                  </text>
                </g>
              );
            })}

            {/* Hit areas */}
            {data.map((d, idx) => (
              <rect
                key={`hit-${d.unitCode}`}
                x={padLeft + idx * slotW}
                y={padTop - 10}
                width={slotW}
                height={plotH + 56}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onClick={() => setHoveredIdx(hoveredIdx === idx ? null : idx)}
              />
            ))}
          </svg>
        </div>

        {/* Tooltip Detail Card */}
        {hoveredPoint && (() => {
          const diff = hoveredPoint.realisasiHa - hoveredPoint.rencanaHa;
          const pct =
            hoveredPoint.rencanaHa > 0
              ? ((hoveredPoint.realisasiHa / hoveredPoint.rencanaHa) * 100).toFixed(1)
              : hoveredPoint.realisasiHa > 0
              ? '100.0'
              : '0.0';
          const diffSign = diff > 0 ? '+' : '';

          return (
            <div className="mt-2 sm:mt-0 sm:absolute sm:top-2 sm:right-6 bg-slate-900 text-white p-3.5 rounded-xl shadow-lg text-xs space-y-1.5 border border-slate-700 z-20 w-full sm:w-auto sm:min-w-[245px]">
              <div className="flex items-center justify-between border-b border-slate-700 pb-1.5 gap-2">
                <div>
                  <span className="font-black text-orange-400 text-sm">{hoveredPoint.unitCode}</span>
                  <div className="text-[11px] text-slate-400">{hoveredPoint.unitName}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setHoveredIdx(null)}
                  className="sm:hidden p-1 rounded bg-slate-800 text-slate-300"
                  aria-label="Tutup"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-300">Rencana:</span>
                <strong className="font-aptos-narrow text-orange-300 font-bold">
                  {formatId2(hoveredPoint.rencanaHa)} Ha
                </strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-300">Realisasi:</span>
                <strong className="font-aptos-narrow text-sky-300 font-bold">
                  {formatId2(hoveredPoint.realisasiHa)} Ha
                </strong>
              </div>
              <div className="flex justify-between gap-4 pt-1 border-t border-slate-800">
                <span className="text-slate-300">Selisih:</span>
                <strong
                  className={`font-aptos-narrow font-bold ${
                    diff >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {diffSign}{formatId2(diff)} Ha
                </strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-300">Capaian:</span>
                <strong className="font-aptos-narrow text-emerald-400 font-bold">{pct}%</strong>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Clear Legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-xs font-bold text-slate-700 pt-1">
        <div className="flex items-center gap-2">
          <span className="w-4 h-3 bg-[#f97316] inline-block rounded-sm" />
          <span>Rencana (Ha)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-3 bg-[#2563eb] inline-block rounded-sm" />
          <span>Realisasi (Ha)</span>
        </div>
      </div>

      {!hasAnyData && (
        <div className="text-center text-xs text-slate-400 pt-1">
          Belum ada data Rencana Kerja maupun Realisasi pada {periodLabel}.
        </div>
      )}
    </div>
  );
};
