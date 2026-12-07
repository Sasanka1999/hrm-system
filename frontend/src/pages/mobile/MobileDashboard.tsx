
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, LogOut, Building2 } from 'lucide-react';

export default function MobileDashboard() {
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  const menuItems = [
    {
      name: 'Leave',
      description: 'Apply for leave and view leave requests',
      icon: Calendar,
      path: '/m/leaves',
    },
    {
      name: 'Attendance',
      description: 'View attendance and check in / check out',
      icon: Clock,
      path: '/m/attendance',
    },
  ];

  return (
    <div className="min-h-screen bg-white pb-20 relative">

      {/* Logo & Header */}
      <div className="flex flex-col items-center pt-8 pb-6 bg-white">

        <div className="h-14 flex items-center justify-center mb-5">
          <div className="h-12 w-12 bg-[#00468b] rounded-lg flex items-center justify-center text-white">
            <Building2 className="h-6 w-6" />
          </div>
        </div>

        {/* Profile */}
        <div className="flex items-center relative w-[280px] h-12 bg-white rounded-full shadow-sm border border-slate-200">

          <div className="w-1/2 bg-[#00468b] text-white text-xs font-bold flex items-center justify-center h-full rounded-l-full">
            Profile
          </div>

          <div className="w-1/2 bg-slate-100 text-slate-500 text-xs font-bold flex items-center justify-center h-full rounded-r-full">
            Monik HRM
          </div>

          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-14 w-14 rounded-full border-[3px] border-white bg-slate-200 shadow-md flex items-center justify-center z-10 overflow-hidden">
            <span className="text-[#00468b] font-bold text-lg">
              {user.username
                ? user.username.charAt(0).toUpperCase()
                : 'A'}
            </span>
          </div>

        </div>

        <p className="mt-5 text-sm font-bold text-slate-700">
          Welcome, {user.username || 'User'}
        </p>

      </div>

      {/* Dashboard Menu */}
      <div className="px-5 mt-8 grid grid-cols-2 gap-4">

        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.name}
              onClick={() => navigate(item.path)}
              className="flex flex-col items-center justify-center gap-3 p-5 rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-md active:scale-95 transition-all"
            >

              <div className="h-16 w-16 rounded-2xl bg-blue-50 flex items-center justify-center">
                <Icon
                  className="h-8 w-8 text-[#00468b]"
                  strokeWidth={1.5}
                />
              </div>

              <span className="text-sm font-bold text-[#00468b]">
                {item.name}
              </span>

              <span className="text-[10px] text-slate-500 text-center leading-relaxed">
                {item.description}
              </span>

            </button>
          );
        })}

      </div>

      {/* Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 py-4 flex items-center justify-between z-50">

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-xs font-bold text-[#00468b]"
        >
          SIGN OUT
          <LogOut className="h-4 w-4" />
        </button>

        <span className="text-[10px] text-slate-400 font-medium">
          Monik HRM
        </span>

      </div>

    </div>
  );
}
