import React, { useState } from 'react';
import { Filter, FileText } from 'lucide-react';
import EastJavaMap from './EastJavaMap';
import ScientificText from './ScientificText';
import { CLUSTER_META, JATIM_38_REGIONS, TOP_5_PRIORITY } from '../data/sorghumData';

function ClusterTag({ clusterKey, useShort = false }) {
  const c = CLUSTER_META[clusterKey];
  if (!c) return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium whitespace-nowrap text-[#0F172A]">
      <span
        className="w-2 h-2 rounded-[2px] shrink-0"
        style={{ backgroundColor: c.mapColor }}
      />
      <span>{useShort ? c.shortLabel : c.label}</span>
    </span>
  );
}

export default function DashboardSRRI() {
  const [clusterFilter, setClusterFilter] = useState('all');
  const [selectedGid, setSelectedGid] = useState('IDN.11.1_1'); // Default #1 Kab. Bangkalan

  const activeTop5 = TOP_5_PRIORITY.find((r) => r.gid === selectedGid);
  const activeRegion = JATIM_38_REGIONS[selectedGid];

  const activePolicyText = activeTop5
    ? activeTop5.policy
    : activeRegion
    ? `Rekomendasi Bapanas (${activeRegion.name}): ${activeRegion.policy}`
    : TOP_5_PRIORITY[0].policy;

  const clusterRows = [
    {
      name: 'Pilot Sorgum (N=5)',
      key: 'pilot',
      srr: '0,592',
      ikp: '74,66',
      lahan: '68.618 Ha',
      kemiskinan: '18,62%',
    },
    {
      name: 'Waspada/Transisi (N=15)',
      key: 'waspada',
      srr: '0,916',
      ikp: '78,07',
      lahan: '30.326 Ha',
      kemiskinan: '9,78%',
    },
    {
      name: 'Lumbung Pangan (N=18)',
      key: 'lumbung',
      srr: '0,940',
      ikp: '85,53',
      lahan: '17.487 Ha',
      kemiskinan: '8,95%',
    },
  ];

  return (
    <div className="flex-1 flex flex-col px-5 py-3.5 gap-3">
      {/* Top Header Bar */}
      <header className="flex items-center justify-between gap-4 shrink-0 pb-2.5 border-b border-[#E2E8F0]">
        <div className="min-w-0">
          <h1 className="text-[17px] font-semibold text-[#0F172A] tracking-tight leading-snug">
            Dashboard Pemetaan Prioritas Sorgum Jawa Timur
          </h1>
          <p className="text-[12px] text-[#475569] leading-snug mt-0.5">
            Integrasi Multimodal <i>Late Fusion</i>: Sorghum Readiness &amp; Risk Index (SRRI) Periode 2020–2024
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="relative flex items-center">
            <Filter className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 pointer-events-none" />
            <select
              id="klaster-filter"
              name="klasterFilter"
              aria-label="Filter Klaster Wilayah"
              value={clusterFilter}
              onChange={(e) => setClusterFilter(e.target.value)}
              className="pl-8 pr-7 py-1.5 bg-[#FFFFFF] border border-[#E2E8F0] rounded-md text-[12px] font-medium text-[#0F172A] focus:outline-none focus:border-[#059669] cursor-pointer tabular-nums"
            >
              <option value="all">Semua Klaster (38)</option>
              <option value="pilot">Pilot Sorgum Utama (5)</option>
              <option value="waspada">Waspada/Transisi (15)</option>
              <option value="lumbung">Lumbung Pangan (18)</option>
            </select>
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#FFFFFF] border border-[#E2E8F0] text-[11.5px] font-medium text-[#0F172A] tabular-nums whitespace-nowrap">
            <span className="w-2 h-2 rounded-[2px] bg-[#059669] shrink-0" />
            <span>38 Kab/Kota Terpetakan</span>
          </div>
        </div>
      </header>

      {/* Row 1 — 4 Compact Enterprise KPI Cards (No rounded-full AI-slop pills) */}
      <section className="grid grid-cols-4 gap-3 shrink-0" aria-label="Indikator Utama SRRI">
        {/* KPI 1 */}
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[#64748B] whitespace-nowrap">
              Wilayah Prioritas Utama
            </span>
            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#BE123C] whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-[1px] bg-[#E11D48]" />
              <span>Klaster Pilot</span>
            </span>
          </div>
          <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-[22px] font-bold text-[#0F172A] leading-tight">5</span>
            <span className="text-[12px] font-medium text-[#64748B]">/ 38 Kab/Kota</span>
          </div>
          <div className="mt-1 text-[11px] text-[#475569] tabular-nums whitespace-nowrap truncate">
            Rata-rata SRR 0,592 · Kemiskinan 18,62%
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[#64748B] whitespace-nowrap">
              Distribusi Klaster K-Means (K=3)
            </span>
            <span className="text-[10.5px] font-medium text-[#64748B] tabular-nums whitespace-nowrap">
              N = 38
            </span>
          </div>
          <div className="my-2 w-full h-2 rounded-[2px] overflow-hidden flex bg-[#F1F5F9] gap-[2px]">
            <div
              style={{ width: `${(5 / 38) * 100}%` }}
              className="bg-[#E11D48] h-full"
              title="Pilot Sorgum Utama: 5 wilayah"
            />
            <div
              style={{ width: `${(15 / 38) * 100}%` }}
              className="bg-[#D97706] h-full"
              title="Waspada/Transisi: 15 wilayah"
            />
            <div
              style={{ width: `${(18 / 38) * 100}%` }}
              className="bg-[#059669] h-full"
              title="Lumbung Pangan: 18 wilayah"
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#475569] tabular-nums whitespace-nowrap">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-[2px] bg-[#E11D48]" />
              <strong className="text-[#0F172A]">5</strong> Pilot
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-[2px] bg-[#D97706]" />
              <strong className="text-[#0F172A]">15</strong> Waspada
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-[2px] bg-[#059669]" />
              <strong className="text-[#0F172A]">18</strong> Lumbung
            </span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[#64748B] whitespace-nowrap">
              Prioritas Intervensi #1
            </span>
            <span className="text-[11px] font-semibold text-[#BE123C] tabular-nums whitespace-nowrap border border-[#E2E8F0] bg-[#F8FAFC] rounded-[4px] px-1.5 py-0.5">
              SRRI 0,00
            </span>
          </div>
          <div className="mt-1 text-[18px] font-bold text-[#0F172A] leading-tight truncate">
            Kab. Bangkalan
          </div>
          <div className="mt-1 text-[11px] text-[#475569] whitespace-nowrap">
            Risiko Dominan: <i className="font-medium text-[#0F172A]">Loose Smut</i>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[#64748B] whitespace-nowrap">
              Performa Model Multimodal
            </span>
            <span className="text-[10.5px] font-medium text-[#475569] italic whitespace-nowrap border border-[#E2E8F0] bg-[#F8FAFC] rounded-[4px] px-1.5 py-0.5">
              Late Fusion
            </span>
          </div>
          <div className="mt-1 grid grid-cols-2 gap-2.5 tabular-nums">
            <div className="border-r border-[#E2E8F0] pr-2">
              <div className="text-[13.5px] font-bold text-[#0F172A] leading-tight whitespace-nowrap">
                AUC 0,9077
              </div>
              <div className="text-[10.5px] text-[#64748B] mt-0.5 whitespace-nowrap">
                XGBoost LOYO-CV
              </div>
            </div>
            <div>
              <div className="text-[13.5px] font-bold text-[#059669] leading-tight whitespace-nowrap">
                Akurasi 98,98%
              </div>
              <div className="text-[10.5px] text-[#64748B] mt-0.5 whitespace-nowrap">
                EfficientNet-B1
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Row 2 — Main 2-Column Analytical Grid (Non-overlapping on any height) */}
      <section className="grid grid-cols-12 gap-3.5 flex-1 min-h-0">
        {/* Left Column (col-span-7): Map Card */}
          <div className="col-span-7 bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg p-3.5 flex flex-col min-h-[420px]">
          <div className="flex items-center justify-between gap-3 mb-2 shrink-0">
            <div className="min-w-0">
              <h2 className="text-[14px] font-semibold text-[#0F172A] leading-snug">
                Peta Sebaran Klaster &amp; Prioritas SRRI Jawa Timur
              </h2>
              <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">
                Skor SRRI rendah menandakan urgensi tinggi dan prioritas intervensi utama.
              </p>
            </div>
            <span className="text-[10.5px] font-medium text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-[4px] px-2 py-1 shrink-0 tabular-nums whitespace-nowrap">
              α = 0,6 SRR · β = 0,4 (1 − WELS)
            </span>
          </div>

          <div className="flex-1 min-h-0">
            <EastJavaMap
              clusterFilter={clusterFilter}
              selectedGid={selectedGid}
              onSelectRegion={setSelectedGid}
            />
          </div>
        </div>

        {/* Right Column (col-span-5): Stacked Cards with natural flow (zero overlap & zero void) */}
        <div className="col-span-5 flex flex-col gap-3">
          {/* Top Card: 5 Wilayah Prioritas Utama Menurut SRRI */}
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg p-3.5 flex flex-col gap-2.5 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[14px] font-semibold text-[#0F172A] leading-snug">
                  5 Wilayah Prioritas Utama Menurut SRRI
                </h2>
                <p className="text-[11px] text-[#64748B]">
                  Klik baris wilayah untuk menyorot lokasi &amp; rekomendasi kebijakan.
                </p>
              </div>
              <span className="text-[10.5px] font-medium text-[#64748B] border border-[#E2E8F0] bg-[#F8FAFC] rounded-[4px] px-1.5 py-0.5 whitespace-nowrap tabular-nums">
                Top-5 Prioritas
              </span>
            </div>

            {/* Clean Horizontal-Border-Only Table */}
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-y border-[#E2E8F0] text-[10.5px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="py-2 pl-2 pr-1.5 w-7">#</th>
                  <th className="py-2 px-2">Wilayah</th>
                  <th className="py-2 px-2">Klaster</th>
                  <th className="py-2 px-2 text-right">SRRI</th>
                  <th className="py-2 pl-2 pr-2">Penyakit Dominan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[12px]">
                {TOP_5_PRIORITY.map((row) => {
                  const isSelected = selectedGid === row.gid;
                  return (
                    <tr
                      key={row.gid}
                      onClick={() => setSelectedGid(row.gid)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#F8FAFC]' : 'hover:bg-[#F8FAFC]/70'
                      }`}
                    >
                      <td className="py-3 pl-2 pr-1.5 font-semibold text-[#64748B] tabular-nums">
                        {row.rank}
                      </td>
                      <td className="py-3 px-2 font-semibold text-[#0F172A] whitespace-nowrap">
                        {row.name}
                      </td>
                      <td className="py-3 px-2">
                        <ClusterTag clusterKey={row.cluster} useShort />
                      </td>
                      <td className="py-3 px-2 text-right font-bold text-[#0F172A] tabular-nums">
                        {row.srri}
                      </td>
                      <td className="py-3 pl-2 pr-2 text-[#475569] whitespace-nowrap">
                        <i>{row.disease}</i>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Compact Policy Action Readout (never overlaps or gets crushed) */}
            <div className="mt-auto rounded-md bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#E2E8F0] text-[11px]">
                <div className="flex items-center gap-1.5 font-semibold text-[#0F172A]">
                  <FileText className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                  <span>{activeRegion?.name || 'Kab. Bangkalan'}</span>
                </div>
                <div className="flex items-center gap-2.5 text-[10.5px] text-[#475569] tabular-nums">
                  <span>
                    SRRI <strong className="text-[#0F172A]">{activeRegion?.srri || '0,00'}</strong>
                  </span>
                  <span>
                    Risiko <i className="text-[#0F172A]">{activeRegion?.disease || 'Loose Smut'}</i>
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-[#475569] leading-relaxed">
                <ScientificText text={activePolicyText} />
              </p>
            </div>
          </div>

          {/* Bottom Card: Profil Ringkas 3 Klaster Wilayah (K-Means++) */}
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg p-3.5 shrink-0">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 className="text-[13px] font-semibold text-[#0F172A] leading-snug">
                Profil Ringkas 3 Klaster Wilayah (K-Means++)
              </h2>
              <span className="text-[10.5px] text-[#64748B] tabular-nums">
                Rata-rata 2020–2024
              </span>
            </div>

            <table className="w-full border-collapse text-left tabular-nums">
              <thead>
                <tr className="border-y border-[#E2E8F0] text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="py-1.5 pl-1 pr-2">Klaster</th>
                  <th className="py-1.5 px-1.5 text-right">SRR</th>
                  <th className="py-1.5 px-1.5 text-right">IKP</th>
                  <th className="py-1.5 px-1.5 text-right">Lahan</th>
                  <th className="py-1.5 pl-1.5 pr-1 text-right">Kemiskinan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[11.5px]">
                {clusterRows.map((c) => {
                  const meta = CLUSTER_META[c.key];
                  return (
                    <tr key={c.key} className="hover:bg-[#F8FAFC]">
                      <td className="py-2 pl-1 pr-2 font-medium text-[#0F172A] whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-[2px] shrink-0"
                            style={{ backgroundColor: meta.mapColor }}
                          />
                          <span>{c.name}</span>
                        </span>
                      </td>
                      <td className="py-2 px-1.5 text-right font-semibold text-[#0F172A]">
                        {c.srr}
                      </td>
                      <td className="py-2 px-1.5 text-right text-[#475569]">{c.ikp}</td>
                      <td className="py-2 px-1.5 text-right text-[#475569] whitespace-nowrap">
                        {c.lahan}
                      </td>
                      <td className="py-2 pl-1.5 pr-1 text-right font-medium text-[#0F172A]">
                        {c.kemiskinan}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
