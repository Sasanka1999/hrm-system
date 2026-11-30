import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { CheckCircle2, Clock, Check, X, Loader2, CalendarDays } from 'lucide-react';
import { useConfirm } from '../../contexts/ConfirmContext';

interface Adjustment {
  id: number;
  employeeName: string;
  empNo: string;
  punchTime: string;
  punchType: string;
  reason: string;
}

export default function AdjustmentApprovals() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [requests, setRequests] = useState<Adjustment[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null); // 🆕 එක් එක් බටන් එක ඔබද්දී ලෝඩ් වෙනවා පෙන්නන්න
  const confirm = useConfirm();

  const fetchRequests = async () => {
    if (!user.employeeId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await axiosClient.get(`/attendance/adjustments/my-approvals/${user.employeeId}`);
      setRequests(res.data);
    } catch (err) { 
      console.error(err); 
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => { fetchRequests(); }, [user.employeeId]);

  const handleAction = async (id: number, status: 'APPROVED' | 'REJECTED') => {
    const isConfirmed = await confirm({
      title: status === 'APPROVED' ? 'Approve Adjustment' : 'Reject Adjustment',
      message: `Are you sure you want to ${status.toLowerCase()} this request?`,
      confirmText: 'Yes',
      type: status === 'APPROVED' ? 'info' : 'danger'
    });
    
    if (isConfirmed) {
      setActionLoadingId(id);
      try {
        await axiosClient.put(`/attendance/adjustments/${id}/approve`, { status });
        fetchRequests();
      } catch (err) { 
        alert('Error processing request'); 
      } finally {
        setActionLoadingId(null);
      }
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto space-y-6 pb-12">
      {/* 🆕 Professional Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-4 mt-2 bg-gradient-to-r from-[#003366] to-[#1e5a96] p-6 rounded-2xl shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
        <div className="relative z-10 flex items-center gap-4">
          <div className="p-3 bg-white/10 backdrop-blur-md rounded-xl shadow-lg border border-white/20">
            <Clock className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Adjustment Approvals</h1>
            <p className="text-blue-100 text-sm mt-1 font-medium">Approve or reject attendance adjustments from your team.</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-20 text-center">
            <Loader2 className="h-10 w-10 text-[#005b9f] animate-spin mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-700">Loading Requests...</h3>
          </div>
        ) : requests.length === 0 ? (
          <div className="p-16 text-center">
            <div className="inline-flex p-5 bg-emerald-50 rounded-full mb-5 ring-1 ring-emerald-100">
              <CheckCircle2 className="h-10 w-10 text-emerald-500" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">All Caught Up!</h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto">
              There are no pending adjustment requests from your team at the moment.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                  <th className="px-6 py-4">Employee</th>
                  <th className="px-6 py-4">Requested Punch Time</th>
                  <th className="px-6 py-4">Type</th>
                  <th className="px-6 py-4">Reason</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-800">{r.employeeName}</p>
                      <p className="text-[11px] font-bold text-[#005b9f]">{r.empNo}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 font-semibold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-lg w-max">
                        <CalendarDays className="h-4 w-4 text-slate-400" />
                        {new Date(r.punchTime).toLocaleString('en-GB', { 
                          day: '2-digit', month: 'short', year: 'numeric', 
                          hour: '2-digit', minute: '2-digit' 
                        })}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-lg text-[11px] uppercase tracking-wide font-bold border ${
                        r.punchType === 'IN' 
                          ? 'bg-blue-50 text-blue-700 border-blue-200/60' 
                          : 'bg-purple-50 text-purple-700 border-purple-200/60'
                      }`}>
                        {r.punchType}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 italic max-w-[250px] truncate" title={r.reason}>
                      "{r.reason}"
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-center gap-2">
                        <button 
                          onClick={() => handleAction(r.id, 'APPROVED')} 
                          disabled={actionLoadingId === r.id}
                          className="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors disabled:opacity-50"
                        >
                          {actionLoadingId === r.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-4 w-4" />} 
                          Approve
                        </button>
                        <button 
                          onClick={() => handleAction(r.id, 'REJECTED')} 
                          disabled={actionLoadingId === r.id}
                          className="flex items-center gap-1.5 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors disabled:opacity-50"
                        >
                          {actionLoadingId === r.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-4 w-4" />} 
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}