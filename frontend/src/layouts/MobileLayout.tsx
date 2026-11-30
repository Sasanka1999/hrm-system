import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, CalendarDays } from 'lucide-react';

export default function MobileLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const getTitle = () => {
    if (location.pathname === '/m-dashboard') return 'DASHBOARD';
    if (location.pathname.includes('leaves')) return 'LEAVE';
    if (location.pathname.includes('attendance')) return 'TIME';
    if (location.pathname.includes('notices')) return 'NOTICE BOARD';
    if (location.pathname.includes('employees')) return 'TEAM';
    if (location.pathname.includes('payslips')) return 'PAYSLIP';
    return 'HRM SYSTEM';
  };

  return (
    <div className="min-h-screen bg-[#f0f4f8] font-sans relative flex flex-col">
      
      {/* 🆕 Mobile Blue Header */}
      <div className="bg-[#00468b] text-white px-4 py-3 flex items-center justify-between sticky top-0 z-[100] shadow-md h-14 shrink-0">
        {location.pathname !== '/m-dashboard' ? (
          <button onClick={() => navigate(-1)} className="p-1 -ml-2 rounded-full active:bg-white/20 transition-colors">
            <ArrowLeft className="h-6 w-6" />
          </button>
        ) : (
          <div className="w-8"></div>
        )}
        
        <h1 className="text-[13px] font-bold tracking-widest uppercase">{getTitle()}</h1>
        
        {location.pathname.includes('attendance') ? (
          <button className="p-1 -mr-2 rounded-full active:bg-white/20">
            <CalendarDays className="h-6 w-6" />
          </button>
        ) : (
          <div className="w-8"></div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto">
        <Outlet />
      </div>
    </div>
  );
}