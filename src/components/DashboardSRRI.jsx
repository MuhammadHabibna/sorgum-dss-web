import React, { useState } from 'react';
import { Filter, CheckCircle2, FileText } from 'lucide-react';
import EastJavaMap from './EastJavaMap';
import ScientificText from './ScientificText';
import { CLUSTER_META, JATIM_38_REGIONS, TOP_5_PRIORITY } from '../data/sorghumData';

function ClusterBadge({ clusterKey, useShort = false }) {
  const c = CLUSTER_META[clusterKey];
  if (!c) return null;
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap"
      style={{
        backgroundColor: c.bgColor,
        color: c.textColor,
        border: `1px solid ${c.borderColor}`,
      }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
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
    <div className="h-full flex flex-col px-6 py-4 gap-3.5 overflow-hidden">
      {/* Top Header Bar */}
      <header className="flex items-center justify-between gap-4 shrink-0 pb-3 border-b border-[#E2E8F0]">
        <div className="min-w-0">
          <h1 className="text-[18px] font-semibold text-[#0F172A] tracking-tight leading-snug">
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
              aria-label="Filter Klaster Wilayah"
              value={clusterFilter}
              onChange={(e) => setClusterFilter(e.target.value)}
              className="pl-8 pr-7 py-1.5 bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg text-[12px] font-medium text-[#0F172A] focus:outline-none focus:border-[#059669] cursor-pointer tabular-nums"
            >
              <option value="all">Semua Klaster (38)</option>
              <option value="pilot">Pilot Sorgum Utama (5)</option>
              <option value="waspada">Waspada/Transisi (15)</option>
              <option value="lumbung">Lumbung Pangan (18)</option>
            </select>
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-[11.5px] font-medium text-[#047857] tabular-nums">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#059669]" />
            <span>38 Kab/Kota Terpetakan</span>
          </div>
        </div>
      </header>

      {/* Row 1 — 4 Compact KPI Cards */}
      <section className="grid grid-cols-4 gap-3.5 shrink-0" aria-label="Indikator Utama SRRI">
        {/* KPI 1 */}
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl px-4 py-3 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-medium text-[#64748B]">
              Total Wilayah Prioritas (Pilot)
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3]">
              Pilot Sorgum Utama
            </span>
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-[24px] font-bold text-[#0F172A] leading-none">5</span>
            <span className="text-[12px] font-medium text-[#64748B]">/ 38 Kab/Kota</span>
          </div>
          <div className="mt-1.5 text-[11px] text-[#475569] tabular-nums">
            Rata-rata SRR 0,592 · Kemiskinan 18,62%
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl px-4 py-3 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-medium text-[#64748B]">
              Distribusi Klaster K-Means (K=3)
            </span>
            <span className="text-[10.5px] font-medium text-[#64748B] tabular-nums">N = 38</span>
          </div>
          <div className="my-2 w-full h-2.5 rounded-full overflow-hidden flex bg-[#F1F5F9] gap-[2px]">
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
          <div className="flex items-center justify-between text-[11px] text-[#475569] tabular-nums">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#E11D48]" />
              <strong className="text-[#0F172A]">5</strong> Pilot
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#D97706]" />
              <strong className="text-[#0F172A]">15</strong> Waspada
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#059669]" />
              <strong className="text-[#0F172A]">18</strong> Lumbung
            </span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl px-4 py-3 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-medium text-[#64748B]">
              Prioritas Intervensi #1
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3] tabular-nums">
              SRRI 0,00
            </span>
          </div>
          <div className="mt-1.5 text-[19px] font-bold text-[#0F172A] leading-tight truncate">
            Kab. Bangkalan
          </div>
          <div className="mt-1.5 text-[11px] text-[#475569]">
            Risiko Dominan: <i className="font-medium text-[#0F172A]">Loose Smut</i>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl px-4 py-3 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-medium text-[#64748B]">
              Performa Model Multimodal
            </span>
            <span className="text-[10px] font-semibold text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 rounded-full">
              <i>Late Fusion</i>
            </span>
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-2 pt-0.5 tabular-nums">
            <div className="border-r border-[#E2E8F0] pr-2">
              <div className="text-[15px] font-bold text-[#0F172A] leading-tight">
                ROC-AUC 0,9077
              </div>
              <div className="text-[10.5px] text-[#64748B] mt-0.5">XGBoost LOYO-CV</div>
            </div>
            <div className="pl-1">
              <div className="text-[15px] font-bold text-[#059669] leading-tight">
                Akurasi 98,98%
              </div>
              <div className="text-[10.5px] text-[#64748B] mt-0.5">EfficientNet-B1</div>
            </div>
          </div>
        </div>
      </section>

      {/* Row 2 — Main 2-Column Analytical Grid */}
      <section className="grid grid-cols-12 gap-4 flex-1 min-h-0">
        {/* Left Column (col-span-7): Map Card */}
        <div className="col-span-7 bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-4 flex flex-col min-h-0">
          <div className="flex items-start justify-between gap-3 mb-2.5 shrink-0">
            <div>
              <h2 className="text-[14px] font-semibold text-[#0F172A] leading-snug">
                Peta Sebaran Klaster &amp; Prioritas SRRI Jawa Timur
              </h2>
              <p className="text-[11.5px] text-[#64748B] mt-0.5">
                Skor SRRI rendah menandakan urgensi diversifikasi tinggi dan prioritas intervensi utama.
              </p>
            </div>
            <span className="text-[10.5px] font-medium text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] rounded-md px-2 py-1 shrink-0 tabular-nums">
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

        {/* Right Column (col-span-5): Stacked Tables */}
        <div className="col-span-5 flex flex-col gap-3.5 min-h-0">
          {/* Top Card: 5 Wilayah Prioritas Utama Menurut SRRI */}
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-4 flex flex-col justify-between flex-1 min-h-0">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <div>
                  <h2 className="text-[14px] font-semibold text-[#0F172A] leading-snug">
                    5 Wilayah Prioritas Utama Menurut SRRI
                  </h2>
                  <p className="text-[11px] text-[#64748B]">
                    Klik baris wilayah untuk menyorot lokasi &amp; rekomendasi intervensi.
                  </p>
                </div>
                <span className="text-[10.5px] font-medium text-[#64748B] tabular-nums">
                  Top-5 Prioritas
                </span>
              </div>

              {/* Clean Horizontal-Border-Only Table */}
              <div className="overflow-hidden">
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
                          <td className="py-2 pl-2 pr-1.5 font-semibold text-[#64748B] tabular-nums">
                            {row.rank}
                          </td>
                          <td className="py-2 px-2 font-semibold text-[#0F172A] whitespace-nowrap">
                            {row.name}
                          </td>
                          <td className="py-2 px-2">
                            <ClusterBadge clusterKey={row.cluster} useShort />
                          </td>
                          <td className="py-2 px-2 text-right font-bold text-[#0F172A] tabular-nums">
                            {row.srri}
                          </td>
                          <td className="py-2 pl-2 pr-2 text-[#475569] whitespace-nowrap">
                            <i>{row.disease}</i>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Compact Policy Action Readout Below Table */}
            <div className="mt-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 flex items-start gap-2">
              <FileText className="w-3.5 h-3.5 text-[#059669] shrink-0 mt-0.5" />
              <p className="text-[11px] text-[#475569] leading-snug">
                <ScientificText text={activePolicyText} />
              </p>
            </div>
          </div>

          {/* Bottom Card: Profil Ringkas 3 Klaster Wilayah (K-Means++) */}
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-3.5 shrink-0">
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
                      <td className="py-1.5 pl-1 pr-2 font-medium text-[#0F172A] whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: meta.mapColor }}
                          />
                          <span>{c.name}</span>
                        </span>
                      </td>
                      <td className="py-1.5 px-1.5 text-right font-semibold text-[#0F172A]">
                        {c.srr}
                      </td>
                      <td className="py-1.5 px-1.5 text-right text-[#475569]">{c.ikp}</td>
                      <td className="py-1.5 px-1.5 text-right text-[#475569] whitespace-nowrap">
                        {c.lahan}
                      </td>
                      <td className="py-1.5 pl-1.5 pr-1 text-right font-medium text-[#0F172A]">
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
