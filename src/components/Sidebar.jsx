import React from 'react';
import { LayoutDashboard, ScanSearch, Sprout } from 'lucide-react';

export default function Sidebar({ activePage, onNavigate }) {
  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard SRRI',
      icon: LayoutDashboard,
    },
    {
      id: 'detection',
      label: 'Deteksi Penyakit',
      icon: ScanSearch,
    },
  ];

  return (
    <aside className="w-[220px] shrink-0 bg-[#FFFFFF] border-r border-[#E2E8F0] flex flex-col justify-between select-none">
      <div>
        {/* Brand Header */}
        <div className="px-4 py-4 border-b border-[#E2E8F0] flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-center shrink-0">
            <Sprout className="w-4 h-4 text-[#059669]" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <div className="text-[14px] font-semibold leading-tight text-[#0F172A] tracking-tight">
              SorghumAI
            </div>
            <div className="text-[11px] text-[#64748B] leading-tight truncate mt-0.5">
              Decision Support System
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="p-2.5 space-y-1" aria-label="Navigasi Utama">
          <div className="px-2.5 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
            Modul Sistem
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]'
                    : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] border border-transparent'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[#059669]' : 'text-[#64748B]'
                  }`}
                  strokeWidth={2}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Compact Metadata Card */}
      <div className="p-3">
        <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 space-y-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
            Spesifikasi Arsitektur
          </div>
          <div className="space-y-1.5 text-[11px] leading-snug">
            <div>
              <div className="text-[#64748B]">Model Tabular</div>
              <div className="font-medium text-[#0F172A]">XGBoost + MGWR + K-Means</div>
            </div>
            <div className="pt-1 border-t border-[#E2E8F0]">
              <div className="text-[#64748B]">Model Citra</div>
              <div className="font-medium text-[#0F172A] tabular-nums">
                EfficientNet-B1 (98,98%)
              </div>
            </div>
            <div className="pt-1 border-t border-[#E2E8F0]">
              <div className="text-[#64748B]">Cakupan Spasial</div>
              <div className="font-medium text-[#0F172A] tabular-nums">
                38 Kab/Kota Jawa Timur
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
