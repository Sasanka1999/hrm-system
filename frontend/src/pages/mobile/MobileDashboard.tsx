import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import { 
  ClipboardList, FileText, Calendar, Users, MessageSquare, Book, 
  Clock, Monitor, BookOpen, Wallet, CalendarDays, LogOut, Settings,
  Bell, MapPin, AlertCircle, Building2, Activity
} from 'lucide-react';

export default function MobileDashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [companyLogo, setCompanyLogo] = useState<string | null>(null);
  const [locationEnabled, setLocationEnabled] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    axiosClient.get('/dashboard')
      .then(res => setCompanyLogo(res.data.companyLogoUrl))
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationError("Location not supported.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      () => { setLocationEnabled(true); setLocationError(null); },
      () => { setLocationEnabled(false); setLocationError("Please allow location access."); },
      { enableHighAccuracy: true }
    );
  }, []);

  const handleLogout = () => { localStorage.clear(); navigate('/'); };

  const menuItems = [
    { name: 'Things to do', icon: ClipboardList, path: '/m/leaves/my-approvals', badge: 3 },
    { name: 'Request Status', icon: FileText, path: '/m/leaves' },
    { name: 'Leave', icon: Calendar, path: '/m/leaves' },
    { name: 'Team', icon: Users, path: '/m/attendance/team' },
    { name: 'Reach HR', icon: MessageSquare, path: '/m/notices' },
    { name: 'Directory', icon: Book, path: '/m/employees' },
    { name: 'Time', icon: Clock, path: '/m/attendance' },
    { name: 'Notice Board', icon: Monitor, path: '/m/notices', badge: 4 },
    { name: 'Activity Feed', icon: Activity, path: '/m-dashboard' },
    { name: 'Learning', icon: BookOpen, path: '/m-dashboard' },
    { name: 'Payslip', icon: Wallet, path: '/m/payroll/my-payslips' },
    { name: 'Work Timesheet', icon: CalendarDays, path: '/m/attendance/history' },
    { name: 'Attendance', icon: Clock, path: '/m/attendance' },
  ];

  return (
    <div className="min-h-screen bg-white pb-16 relative">
      
      {/* Logo & Header */}
      <div className="flex flex-col items-center pt-6 pb-4 bg-white">
        <div className="h-14 flex items-center justify-center mb-4">
          {companyLogo ? (
            <img src={`http://localhost:8080${companyLogo}`} alt="Logo" className="h-12 object-contain" />
          ) : (
            <div className="h-12 w-12 bg-[#00468b] rounded-lg flex items-center justify-center text-white font-bold text-xl">
              <Building2 className="h-6 w-6" />
            </div>
          )}
        </div>

        {/* Profile / Timeline Toggle */}
        <div className="flex items-center relative w-[300px] h-11 bg-white rounded-full shadow-[0_2px_10px_rgba(0,0,0,0.1)] border border-slate-200">
          <button className="w-1/2 bg-[#00468b] text-white text-[11px] font-bold flex items-center justify-center h-full rounded-l-full">
            Profile
          </button>
          <button className="w-1/2 bg-[#f25c05] text-white text-[11px] font-bold flex items-center justify-center h-full rounded-r-full">
            Timeline
          </button>
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-14 w-14 rounded-full border-[3px] border-white bg-slate-200 shadow-md flex items-center justify-center z-10 overflow-hidden">
             <span className="text-[#00468b] font-bold text-lg">
               {user.username ? user.username.charAt(0).toUpperCase() : 'A'}
             </span>
          </div>
        </div>
      </div>

      {locationError && (
        <div className="mx-4 mt-2 bg-rose-50 border border-rose-200 p-2 rounded-lg flex items-center justify-center gap-2">
          <AlertCircle className="h-4 w-4 text-rose-500" />
          <p className="text-[10px] text-rose-700 font-bold">{locationError}</p>
        </div>
      )}

      {/* Grid Menu */}
      <div className="px-3 mt-6 grid grid-cols-3 gap-y-6 gap-x-2">
        {menuItems.map((item, index) => {
          const Icon = item.icon;
          return (
            <button 
              key={index}
              onClick={() => navigate(item.path)}
              className="relative flex flex-col items-center justify-center gap-2 group"
            >
              <div className="relative">
                {item.badge && (
                  <span className="absolute -top-1 -right-1 bg-[#f25c05] text-white text-[9px] font-bold h-4 w-4 flex items-center justify-center rounded-full border border-white z-10">
                    {item.badge}
                  </span>
                )}
                <div className="h-16 w-16 rounded-2xl border border-slate-200 bg-white flex items-center justify-center shadow-sm group-active:scale-95 transition-transform">
                   <Icon className="h-7 w-7 text-[#00468b]" strokeWidth={1.5} />
                </div>
              </div>
              <span className="text-[10px] font-bold text-[#00468b] text-center leading-tight w-full px-1">
                {item.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 py-3 flex items-center justify-between z-50">
        <button onClick={handleLogout} className="flex items-center gap-1 text-[11px] font-bold text-[#00468b]">
          SIGN OUT <LogOut className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-6">
          <button className="text-[#00468b]"><Settings className="h-5 w-5" /></button>
          <button className="text-[#00468b] relative">
            <Bell className="h-5 w-5" />
            <span className="absolute top-0 right-0 h-2 w-2 bg-[#f25c05] rounded-full border border-white"></span>
          </button>
        </div>
      </div>

      {locationEnabled && (
        <div className="fixed bottom-14 right-3 bg-emerald-100 text-emerald-700 text-[9px] font-bold px-2 py-1 rounded-md flex items-center gap-1 shadow-sm border border-emerald-200 z-40">
          <MapPin className="h-3 w-3" /> Location Active
        </div>
      )}
    </div>
  );
}