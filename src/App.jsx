import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import DashboardSRRI from './components/DashboardSRRI';
import DiseaseDetection from './components/DiseaseDetection';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');

  return (
    <div className="w-screen h-screen bg-[#F8FAFC] text-[#0F172A] flex overflow-hidden">
      <Sidebar activePage={activePage} onNavigate={setActivePage} />
      <main className="flex-1 min-w-0 h-full overflow-hidden">
        {activePage === 'dashboard' ? <DashboardSRRI /> : <DiseaseDetection />}
      </main>
    </div>
  );
}
