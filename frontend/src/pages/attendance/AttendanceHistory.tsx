import { useEffect, useState, Fragment } from 'react';
import axiosClient from '../../api/axiosClient';
import { 
  History, CheckCircle2, XCircle, ChevronDown, ChevronRight, Calendar, Search, Clock, AlertCircle, Palmtree, Settings, Loader2, CalendarDays } from 'lucide-react';

interface AttendanceRecord {
  id: number;
  punchTime: string;
  punchType: string;
  status: string;
  distance: number;
  reason: string | null;
  branchName: string | null;
}

interface DailyRecord {
  date: string;
  dayName: string;
  dayStatus: string;
  statusNote: string | null;
  firstInTime: string | null;
  lastOutTime: string | null;
  totalHours: string;
  lateMinutes: number;
  overtimeMinutes: number;
  punches: AttendanceRecord[];
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function AttendanceHistory() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [history, setHistory] = useState<DailyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  const today = new Date();
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth() + 1);

  // Adjustment Modal State
  const [isAdjModalOpen, setIsAdjModalOpen] = useState(false);
  const [adjDate, setAdjDate] = useState('');
  const [adjPunchTime, setAdjPunchTime] = useState('');
  const [adjPunchType, setAdjPunchType] = useState('IN');
  const [adjReason, setAdjReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchHistory = () => {
    if (!user.employeeId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    axiosClient.get(`/attendance/employee/${user.employeeId}/daily?year=${selectedYear}&month=${selectedMonth}`)
      .then(res => {
        setHistory(res.data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchHistory();
  }, [user.employeeId, selectedYear, selectedMonth]);

  const formatTime = (isoString: string | null) => {
    if (!isoString) return '-';
    return new Date(isoString).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
  };

  const toggleRow = (date: string) => {
    setExpandedDate(expandedDate === date ? null : date);
  };

  const openAdjustmentModal = (day: DailyRecord, type: 'IN' | 'OUT') => {
    setAdjDate(day.date);
    const defaultTime = type === 'IN' ? '08:30' : '17:30';
    setAdjPunchTime(`${day.date}T${defaultTime}`);
    setAdjPunchType(type);
    setAdjReason('');
    setIsAdjModalOpen(true);
  };

  const submitAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user.employeeId) return;
    setSubmitting(true);
    try {
      await axiosClient.post('/attendance/adjustments', {
        employeeId: user.employeeId,
        punchTime: adjPunchTime,
        punchType: adjPunchType,
        reason: adjReason
      });
      setIsAdjModalOpen(false);
      alert('Adjustment request submitted successfully! It will be visible in Approvals for your Reporting Person.');
    } catch (err) {
      alert('Error submitting request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const getDayStatusBadge = (status: string, note: string | null) => {
    switch (status) {
      case 'PRESENT':
        return (
          <div className="flex flex-col">
            <span className="bg-emerald-50 text-emerald-700 border border-emerald-200/60 ring-1 ring-emerald-500/10 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wide w-max">Present</span>
            {note && <span className="text-[10px] text-slate-500 mt-0.5">{note}</span>}
          </div>
        );
      case 'ABSENT':
        return <span className="bg-rose-50 text-rose-700 border border-rose-200/60 ring-1 ring-rose-500/10 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wide w-max">Absent</span>;
      case 'HOLIDAY':
        return (
          <div className="flex flex-col">
            <span className="bg-blue-50 text-blue-700 border border-blue-200/60 ring-1 ring-blue-500/10 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wide w-max flex items-center gap-1"><Palmtree className="h-3 w-3" /> Holiday</span>
            {note && <span className="text-[10px] text-blue-600 mt-0.5 font-medium">{note}</span>}
          </div>
        );
      case 'WEEKEND':
        return <span className="bg-slate-100 text-slate-600 border border-slate-200 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wide w-max">Sunday</span>;
      case 'HALF_DAY':
        return (
          <div className="flex flex-col">
            <span className="bg-amber-50 text-amber-700 border border-amber-200/60 ring-1 ring-amber-500/10 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wide w-max">Half Day</span>
            {note && <span className="text-[10px] text-slate-500 mt-0.5">{note}</span>}
          </div>
        );
      case 'LEAVE':
        return (
          <div className="flex flex-col">
            <span className="bg-purple-50 text-purple-700 border border-purple-200/60 ring-1 ring-purple-500/10 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wide w-max flex items-center gap-1"><Palmtree className="h-3 w-3" /> Leave</span>
            {note && <span className="text-[10px] text-purple-600 mt-0.5">{note}</span>}
          </div>
        );
      default:
        return <span className="text-slate-400 text-xs">-</span>;
    }
  };

  // 🆕 ඉදිරි දවස් ඉවත් කරලා, අද දවස උඩටම එන විදියට Sort කිරීම
  const filteredHistory = history
    .filter(day => {
      // ඉදිරි දවස් (FUTURE) සම්පූර්ණයෙන්ම අයින් කරනවා
      if (day.dayStatus === 'FUTURE') return false;

      const s = searchTerm.toLowerCase();
      return formatDate(day.date).toLowerCase().includes(s) ||
             day.dayStatus.toLowerCase().includes(s) ||
             (day.statusNote && day.statusNote.toLowerCase().includes(s));
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()); // අලුත් දවස් උඩට

  return (
    <div className="max-w-[1200px] mx-auto space-y-6 pb-12">
      {/* 🆕 Professional Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-4 mt-2 bg-gradient-to-r from-[#003366] to-[#1e5a96] p-6 rounded-2xl shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
        <div className="relative z-10 flex items-center gap-4">
          <div className="p-3 bg-white/10 backdrop-blur-md rounded-xl shadow-lg border border-white/20">
            <History className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">My Attendance History</h1>
            <p className="text-blue-100 text-sm mt-1 font-medium">Review your daily punches, late arrivals, and overtime.</p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex gap-3 items-center w-full md:w-auto">
          <select 
            value={selectedMonth} 
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="w-full md:w-40 border border-slate-300 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-[#005b9f] outline-none transition-all"
          >
            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
          <select 
            value={selectedYear} 
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="w-full md:w-32 border border-slate-300 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-[#005b9f] outline-none transition-all"
          >
            {[today.getFullYear(), today.getFullYear() - 1, today.getFullYear() - 2].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>

        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by date or status..."
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#005b9f] text-sm font-medium transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="bg-white p-20 rounded-2xl shadow-sm border border-slate-200 text-center">
          <Loader2 className="h-10 w-10 text-[#005b9f] animate-spin mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-700">Loading History...</h3>
        </div>
      ) : !user.employeeId ? (
        <div className="bg-white p-16 rounded-2xl shadow-sm border border-slate-200 text-center">
          <AlertCircle className="h-10 w-10 text-rose-500 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-slate-800 mb-2">Access Denied</h3>
          <p className="text-slate-500 text-sm">Please log in with an Employee account to view attendance history.</p>
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="bg-white p-16 rounded-2xl shadow-sm border border-slate-200 text-center">
          <CalendarDays className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-slate-800 mb-2">No Records Found</h3>
          <p className="text-slate-500 text-sm">There are no attendance records for this month.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                  <th className="p-4 w-12"></th>
                  <th className="p-4">Date</th>
                  <th className="p-4">First IN</th>
                  <th className="p-4">Last OUT</th>
                  <th className="p-4">Total Hours</th>
                  <th className="p-4">Late</th>
                  <th className="p-4">Overtime</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.map((day) => {
                  const isExpanded = expandedDate === day.date;
                  const hasPunches = day.punches && day.punches.length > 0;

                  return (
                    <Fragment key={day.date}>
                      <tr 
                        onClick={() => hasPunches && toggleRow(day.date)}
                        className={`transition-colors ${
                          hasPunches ? 'cursor-pointer hover:bg-slate-50' : ''
                        } ${isExpanded ? 'bg-slate-50' : ''} ${
                          day.dayStatus === 'ABSENT' ? 'bg-rose-50/30' : 
                          day.dayStatus === 'HOLIDAY' ? 'bg-blue-50/30' : 
                          day.dayStatus === 'WEEKEND' ? 'bg-slate-50/50' : ''
                        }`}
                      >
                        <td className="p-4 text-slate-400">
                          {hasPunches ? (
                            <div className={`p-1 rounded-md transition-colors ${isExpanded ? 'bg-[#005b9f] text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                              {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                            </div>
                          ) : <span className="inline-block w-5" />}
                        </td>
                        <td className="p-4 font-bold text-slate-800">{formatDate(day.date)}</td>
                        <td className="p-4 font-semibold text-emerald-600">{formatTime(day.firstInTime)}</td>
                        <td className="p-4 font-semibold text-orange-600">{formatTime(day.lastOutTime)}</td>
                        <td className="p-4 font-bold text-[#005b9f]">{day.totalHours}</td>
                        <td className="p-4">
                          {day.lateMinutes > 0 ? (
                            <span className="text-rose-600 font-bold bg-rose-50 border border-rose-100 px-2 py-1 rounded text-xs w-max inline-flex items-center gap-1">
                              <AlertCircle className="h-3 w-3" />
                              {Math.floor(day.lateMinutes / 60) > 0 ? `${Math.floor(day.lateMinutes / 60)}h ` : ''}{day.lateMinutes % 60}m
                            </span>
                          ) : <span className="text-slate-400 text-xs">-</span>}
                        </td>
                        <td className="p-4">
                          {day.overtimeMinutes > 0 ? (
                            <span className="text-emerald-700 font-bold bg-emerald-50 border border-emerald-100 px-2 py-1 rounded text-xs w-max inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {Math.floor(day.overtimeMinutes / 60) > 0 ? `${Math.floor(day.overtimeMinutes / 60)}h ` : ''}{day.overtimeMinutes % 60}m
                            </span>
                          ) : <span className="text-slate-400 text-xs">-</span>}
                        </td>
                        <td className="p-4">{getDayStatusBadge(day.dayStatus, day.statusNote)}</td>
                        <td className="p-4 text-center" onClick={(e) => e.stopPropagation()}>
                          {day.dayStatus !== 'WEEKEND' && day.dayStatus !== 'HOLIDAY' && (
                             <button 
                               onClick={() => openAdjustmentModal(day, 'IN')}
                               className="text-[#005b9f] hover:text-[#003366] bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition text-xs font-bold flex items-center gap-1 mx-auto"
                               title="Request Adjustment"
                             >
                               <Settings className="h-3.5 w-3.5" /> Fix
                             </button>
                          )}
                        </td>
                      </tr>

                      {isExpanded && hasPunches && (
                        <tr>
                          <td colSpan={9} className="p-0 border-b border-slate-200 bg-slate-50/80">
                            <div className="p-4 pl-16 animate-in slide-in-from-top-2 duration-200">
                              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                                <Calendar className="h-4 w-4" /> Detailed Punches
                              </h4>
                              <div className="rounded-xl border border-slate-200 overflow-hidden bg-white shadow-sm max-w-3xl">
                                <table className="w-full text-sm text-left">
                                  <thead>
                                    <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-wider border-b border-slate-200">
                                      <th className="px-4 py-2">Time</th>
                                      <th className="px-4 py-2">Type</th>
                                      <th className="px-4 py-2">Status</th>
                                      <th className="px-4 py-2">Distance</th>
                                      <th className="px-4 py-2">Reason</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {day.punches.map((punch) => (
                                      <tr key={punch.id} className="hover:bg-slate-50">
                                        <td className="px-4 py-2 font-semibold text-slate-700">{formatTime(punch.punchTime)}</td>
                                        <td className="px-4 py-2">
                                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${punch.punchType === 'IN' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                                            {punch.punchType}
                                          </span>
                                        </td>
                                        <td className="px-4 py-2">
                                          {punch.status === 'VALID' ? (
                                            <span className="text-emerald-600 flex items-center gap-1 text-xs font-medium"><CheckCircle2 className="h-3.5 w-3.5" /> Valid</span>
                                          ) : (
                                            <span className="text-rose-600 flex items-center gap-1 text-xs font-medium"><XCircle className="h-3.5 w-3.5" /> Fence Out</span>
                                          )}
                                        </td>
                                        <td className="px-4 py-2 text-slate-500 font-medium">{punch.distance > 0 ? `${punch.distance.toFixed(0)}m` : '-'}</td>
                                        <td className="px-4 py-2 text-slate-500 text-xs">{punch.reason || '-'}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 🟢 Adjustment Request Modal */}
      {isAdjModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100">
            <div className="bg-slate-800 px-6 py-5 flex justify-between items-center text-white">
              <div>
                <h2 className="text-lg font-bold flex items-center gap-2"><Settings className="h-5 w-5" /> Request Adjustment</h2>
                <p className="text-slate-300 text-xs mt-0.5">For date: {formatDate(adjDate)}</p>
              </div>
            </div>
            
            <form onSubmit={submitAdjustment} className="p-6 space-y-5">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Punch Type *</label>
                <select value={adjPunchType} onChange={e => setAdjPunchType(e.target.value)} className="w-full border border-slate-300 rounded-xl p-2.5 text-sm font-medium focus:ring-2 focus:ring-[#005b9f] outline-none bg-white">
                  <option value="IN">Punch IN</option>
                  <option value="OUT">Punch OUT</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Punch Time *</label>
                <input 
                  type="datetime-local" 
                  required 
                  value={adjPunchTime} 
                  onChange={e => setAdjPunchTime(e.target.value)} 
                  className="w-full border border-slate-300 rounded-xl p-2.5 text-sm font-medium focus:ring-2 focus:ring-[#005b9f] outline-none" 
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Reason *</label>
                <textarea 
                  required 
                  rows={3} 
                  value={adjReason} 
                  onChange={e => setAdjReason(e.target.value)} 
                  className="w-full border border-slate-300 rounded-xl p-2.5 text-sm font-medium focus:ring-2 focus:ring-[#005b9f] outline-none" 
                  placeholder="e.g. Forgot to punch, device error, network issue..."
                ></textarea>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setIsAdjModalOpen(false)} className="px-5 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-all">Cancel</button>
                <button type="submit" disabled={submitting} className="px-5 py-2.5 text-sm font-bold bg-[#005b9f] text-white rounded-xl hover:bg-[#004b87] shadow-md transition-all disabled:opacity-50">
                  {submitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}