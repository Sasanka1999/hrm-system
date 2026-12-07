
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function MobileLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const isDashboard = location.pathname === '/m-dashboard';

  const getTitle = () => {
    if (isDashboard) return 'DASHBOARD';
    if (location.pathname.includes('leaves')) return 'LEAVE';
    if (location.pathname.includes('attendance')) return 'ATTENDANCE';
    return 'HRM SYSTEM';
  };

  return (
    <div className="min-h-screen bg-[#f0f4f8] font-sans relative flex flex-col">

      {/* Mobile Header */}
      <div className="bg-[#00468b] text-white px-4 py-3 flex items-center justify-between sticky top-0 z-[100] shadow-md h-14 shrink-0">

        { !isDashboard ? (
          <button
            onClick={() => navigate(-1)}
            className="p-1 -ml-2 rounded-full active:bg-white/20 transition-colors"
            aria-label="Go back"
          >
            <ArrowLeft className="h-6 w-6" />
          </button>
        ) : (
          <div className="w-8" />
        )}

        <h1 className="text-[13px] font-bold tracking-widest uppercase">
          {getTitle()}
        </h1>

        <div className="w-8" />
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto">
        <Outlet />
      </div>

    </div>
  );
}
