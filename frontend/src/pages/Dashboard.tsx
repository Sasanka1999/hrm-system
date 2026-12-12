import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import {
  Users, UserCheck, Calendar, ClipboardList, Cake, Award, FileWarning, ChevronRight, Building2, DollarSign, FileText, Clock, ArrowRight, CheckCircle2, AlertCircle
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface DashboardData {
  companyName: string;
  companyLogoUrl: string | null;
  totalEmployees: number;
  presentToday: number;
  onLeaveToday: number;
  pendingApprovalsCount: number;
  birthdays: any[];
  anniversaries: any[];
  pendingApprovals: any[];
  expiringDocuments: any[];
}

export default function Dashboard() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const isSuperAdmin = user.roles?.includes('SUPER_ADMIN');
  const isAdmin = user.roles?.includes('ADMIN');
  const isHR = user.roles?.includes('HR_EXECUTIVE');
  const isManagement = isSuperAdmin || isAdmin || isHR;

  const roleDisplay = isSuperAdmin ? 'Super Admin' : isAdmin ? 'Administrator' : isHR ? 'HR Executive' : 'Employee';

  useEffect(() => {
    axiosClient.get('/dashboard')
      .then(res => setData(res.data))
      .catch(err => {
        console.error("Dashboard API Error:", err.response?.data || err.message);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#005b9f] mx-auto"></div>
          <p className="mt-4 text-slate-500 text-sm font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!data) return (
    <div className="flex flex-col items-center justify-center h-96 bg-white rounded-2xl border border-slate-200 m-4 shadow-sm">
      <AlertCircle className="h-12 w-12 text-red-500 mb-3" />
      <p className="text-red-600 font-bold text-lg mb-1">Failed to load dashboard.</p>
      <p className="text-sm text-slate-500">Please check your internet connection and try again.</p>
    </div>
  );

  return (
    <div className="max-w-[1400px] mx-auto space-y-6">

      {/* ðŸš€ PREMIUM HEADER BANNER (MiHCM Style) ðŸš€ */}
      <div className="relative bg-[#0c1c36] rounded-3xl shadow-2xl p-8 sm:p-10 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-6 overflow-hidden">
        {/* Network/Grid Background Pattern */}
        <div className="absolute inset-0 opacity-20 pointer-events-none">
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M0 100 L20 40 L50 70 L80 20 L100 50" stroke="#f97316" strokeWidth="0.5" fill="none" />
            <path d="M0 50 L30 80 L60 30 L100 90" stroke="#3b82f6" strokeWidth="0.5" fill="none" />
            <circle cx="20" cy="40" r="1" fill="#f97316" />
            <circle cx="50" cy="70" r="1" fill="#f97316" />
            <circle cx="80" cy="20" r="1" fill="#f97316" />
            <circle cx="30" cy="80" r="1" fill="#3b82f6" />
            <circle cx="60" cy="30" r="1" fill="#3b82f6" />
          </svg>
        </div>

        <div className="relative z-10 flex items-center gap-6">
          <div className="h-20 w-20 bg-white rounded-full flex items-center justify-center shrink-0 p-1 shadow-lg ring-4 ring-white/10">
            {data.companyLogoUrl ? (
              <img src={data.companyLogoUrl} alt="Logo" className="h-full w-full object-contain rounded-full" />) : (
              <Building2 className="h-10 w-10 text-[#005b9f]" />
            )}
          </div>

          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              {data.companyName}
            </h1>
            <p className="text-sm text-blue-200 mt-2 flex items-center gap-2 font-medium">
              Welcome back, <span className="text-[#f97316] font-bold text-base">{user.username}</span>
              <span className="bg-white/10 px-3 py-1 rounded-lg text-xs font-bold border border-white/20 ml-2">{roleDisplay}</span>
            </p>
          </div>
        </div>

        <div className="hidden md:block text-right relative z-10 bg-white/5 px-6 py-4 rounded-2xl border border-white/10 backdrop-blur-md shrink-0">
          <p className="text-[10px] text-blue-300 uppercase tracking-widest font-bold mb-1">Today's Date</p>
          <p className="text-lg font-bold">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
      </div>

      {/* KPI Cards */}
      {isManagement ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <KpiCard title="Total Employees" value={data.totalEmployees} icon={<Users className="h-6 w-6" />} color="blue" />
          <KpiCard title="Present Today" value={data.presentToday} icon={<UserCheck className="h-6 w-6" />} color="emerald" />
          <KpiCard title="On Leave Today" value={data.onLeaveToday} icon={<Calendar className="h-6 w-6" />} color="amber" />
          <KpiCard title="Pending Approvals" value={data.pendingApprovalsCount} icon={<ClipboardList className="h-6 w-6" />} color="rose" link="/leaves/my-approvals" />
        </div>
      ) : (
        /* Employee Quick Links */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Link to="/payroll/my-payslips" className="group bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex items-center gap-5 hover:shadow-lg hover:border-[#005b9f]/30 transition-all duration-300">
            <div className="p-4 rounded-xl bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors"><DollarSign className="h-6 w-6" /></div>
            <div>
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">My Payslips</p>
              <p className="text-lg font-extrabold text-slate-800 mt-1 group-hover:text-emerald-600 transition-colors">View & Download</p>
            </div>
            <ChevronRight className="ml-auto text-slate-300 group-hover:text-emerald-500 group-hover:translate-x-1 transition-all" />
          </Link>
          <Link to="/leaves" className="group bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex items-center gap-5 hover:shadow-lg hover:border-[#005b9f]/30 transition-all duration-300">
            <div className="p-4 rounded-xl bg-amber-50 text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-colors"><Calendar className="h-6 w-6" /></div>
            <div>
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">My Leaves</p>
              <p className="text-lg font-extrabold text-slate-800 mt-1 group-hover:text-amber-600 transition-colors">Apply / View</p>
            </div>
            <ChevronRight className="ml-auto text-slate-300 group-hover:text-amber-500 group-hover:translate-x-1 transition-all" />
          </Link>
          <Link to="/attendance/history" className="group bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex items-center gap-5 hover:shadow-lg hover:border-[#005b9f]/30 transition-all duration-300">
            <div className="p-4 rounded-xl bg-blue-50 text-[#005b9f] group-hover:bg-[#005b9f] group-hover:text-white transition-colors"><FileText className="h-6 w-6" /></div>
            <div>
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">My Attendance</p>
              <p className="text-lg font-extrabold text-slate-800 mt-1 group-hover:text-[#005b9f] transition-colors">View History</p>
            </div>
            <ChevronRight className="ml-auto text-slate-300 group-hover:text-[#005b9f] group-hover:translate-x-1 transition-all" />
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left Column: Celebrations */}
        <div className="space-y-6">
          {/* Birthdays */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-bold text-slate-800 flex items-center gap-2.5">
                <div className="p-1.5 bg-pink-50 text-pink-500 rounded-lg"><Cake className="h-4 w-4" /></div> Upcoming Birthdays
              </h2>
            </div>
            <div className="p-6">
              {data.birthdays.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-sm text-slate-400 font-medium italic">No birthdays this week.</p>
                </div>
              ) : (
                <div className="space-y-5 max-h-40 overflow-y-auto pr-2">
                  {data.birthdays.map((b, i) => (
                    <div key={i} className="flex items-center justify-between group">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-pink-50 text-pink-600 flex items-center justify-center font-bold text-sm shrink-0 border border-pink-100">
                          {b.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-800 group-hover:text-pink-600 transition-colors">{b.name}</p>
                          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">{b.empNo}</p>
                        </div>
                      </div>
                      <span className="text-[11px] font-extrabold text-pink-700 bg-pink-50 px-3 py-1.5 rounded-lg border border-pink-100">
                        {new Date(b.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Anniversaries */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-bold text-slate-800 flex items-center gap-2.5">
                <div className="p-1.5 bg-amber-50 text-amber-500 rounded-lg"><Award className="h-4 w-4" /></div> Work Anniversaries
              </h2>
            </div>
            <div className="p-6">
              {data.anniversaries.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-sm text-slate-400 font-medium italic">No anniversaries this week.</p>
                </div>
              ) : (
                <div className="space-y-5 max-h-40 overflow-y-auto pr-2">
                  {data.anniversaries.map((a, i) => (
                    <div key={i} className="flex items-center justify-between group">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-sm shrink-0 border border-amber-100">
                          {a.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-800 group-hover:text-amber-600 transition-colors">{a.name}</p>
                          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">{a.years} Year{a.years > 1 ? 's' : ''}</p>
                        </div>
                      </div>
                      <span className="text-[11px] font-extrabold text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-100">
                        {new Date(a.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Middle Column: Pending Approvals */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-slate-800 flex items-center gap-2.5">
              <div className="p-1.5 bg-blue-50 text-[#005b9f] rounded-lg"><Clock className="h-4 w-4" /></div> My Pending Approvals
            </h2>
            <span className="bg-[#005b9f] text-white text-xs font-bold px-2.5 py-1 rounded-lg shadow-sm">
              {data.pendingApprovalsCount}
            </span>
          </div>
          <div className="p-6 flex-1">
            {data.pendingApprovals.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <CheckCircle2 className="h-12 w-12 text-emerald-400 mb-3" />
                <p className="text-base font-bold text-slate-700">You're all caught up! ðŸŽ‰</p>
                <p className="text-sm text-slate-500 mt-1">No pending approvals at the moment.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-40 overflow-y-auto pr-2">
                {data.pendingApprovals.map((p, i) => (
                  <div key={i} className="flex flex-col bg-slate-50 border border-slate-100 rounded-xl p-4 hover:bg-white hover:shadow-md transition-all cursor-default">
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-md uppercase tracking-wide border ${p.type === 'LEAVE' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                        {p.type}
                      </span>
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Action Needed</span>
                    </div>
                    <p className="text-sm font-bold text-slate-800">{p.employeeName}</p>
                    <p className="text-xs text-slate-500 line-clamp-1 mt-1 font-medium">{p.details}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
          {data.pendingApprovals.length > 0 && (
            <div className="p-5 border-t border-slate-100 bg-slate-50 mt-auto">
              <Link to="/leaves/my-approvals" className="flex items-center justify-between text-xs font-bold text-[#005b9f] hover:text-blue-800 transition-colors group">
                <span>View all {data.pendingApprovals.length} requests</span>
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          )}
        </div>

        {/* Right Column: Expiring Documents */}
        {isManagement ? (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-bold text-slate-800 flex items-center gap-2.5">
                <div className="p-1.5 bg-rose-50 text-rose-500 rounded-lg"><FileWarning className="h-4 w-4" /></div> Expiring Documents
              </h2>
            </div>
            <div className="p-6">
              {data.expiringDocuments.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-sm text-slate-400 font-medium italic">No documents expiring in 30 days.</p>
                </div>
              ) : (
                <div className="space-y-4 max-h-40 overflow-y-auto pr-2">
                  {data.expiringDocuments.map((doc, i) => (
                    <div key={i} className="flex justify-between items-center border-b border-slate-100 pb-4 last:border-0 last:pb-0 group">
                      <div>
                        <p className="text-sm font-bold text-slate-800 group-hover:text-rose-600 transition-colors">{doc.employeeName}</p>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">{doc.docName} <span className="text-slate-400">({doc.docType})</span></p>
                      </div>
                      <span className={`text-[10px] font-extrabold px-2.5 py-1.5 rounded-lg border ${doc.daysLeft <= 7 ? 'bg-rose-50 text-rose-700 border-rose-200' :
                          doc.daysLeft <= 15 ? 'bg-orange-50 text-orange-700 border-orange-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                        {doc.daysLeft} days left
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="hidden lg:block"></div>
        )}

      </div>
    </div>
  );
}

// ============================================================
// KPI COMPONENT
// ============================================================
function KpiCard({ title, value, icon, color, link }: { title: string; value: number; icon: React.ReactNode; color: 'blue' | 'emerald' | 'amber' | 'rose'; link?: string; }) {
  const colors = {
    blue: 'bg-blue-50 text-[#005b9f] border-blue-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    rose: 'bg-rose-50 text-rose-600 border-rose-100',
  };

  const content = (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex items-center gap-5 hover:shadow-md hover:-translate-y-1 transition-all duration-300 cursor-default group">
      <div className={`p-4 rounded-xl border ${colors[color]} group-hover:scale-110 transition-transform`}>
        {icon}
      </div>
      <div>
        <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">{title}</p>
        <p className="text-3xl font-extrabold text-slate-800 mt-1">{value}</p>
      </div>
    </div>
  );

  return link ? <Link to={link}>{content}</Link> : content;
}



