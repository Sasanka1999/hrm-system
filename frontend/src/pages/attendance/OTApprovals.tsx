import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { 
  CheckCircle2, XCircle, Clock, CalendarDays, Loader2, MessageSquare, X } from 'lucide-react';

interface OvertimeEntry {
  id: number;
  employee: { id: number; firstName: string; lastName: string; empNo: string };
  otDate: string;
  reason: string;
  hours: number;
  status: string;
}

export default function OTApprovals() {
  const [entries, setEntries] = useState<OvertimeEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // 🆕 Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<OvertimeEntry | null>(null);
  const [actionType, setActionType] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    setLoading(true);
    axiosClient.get('/overtime/my-approvals')
      .then(res => setEntries(res.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  // 🆕 Approve/Reject Button එක ඔබද්දී Modal එක Open කරනවා
  const openActionModal = (entry: OvertimeEntry, type: 'APPROVED' | 'REJECTED') => {
    setSelectedEntry(entry);
    setActionType(type);
    setComment('');
    setIsModalOpen(true);
  };

  // 🆕 Modal එකෙන් Submit කරද්දී API එකට යවනවා
  const handleSubmitAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEntry) return;
    setSubmitting(true);
    try {
      await axiosClient.put(`/overtime/${selectedEntry.id}/action`, { 
        status: actionType, 
        comment: comment || null 
      });
      setIsModalOpen(false);
      load(); // Refresh List
    } catch (err) {
      alert('Action failed. Please try again.');
    } finally {
      setSubmitting(false);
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
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Daily OT Approvals</h1>
            <p className="text-blue-100 text-sm mt-1 font-medium">Review and approve auto-generated overtime requests from your team.</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-20 text-center">
            <Loader2 className="h-10 w-10 text-[#005b9f] animate-spin mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-700">Loading Requests...</h3>
          </div>
        ) : entries.length === 0 ? (
          <div className="p-16 text-center">
            <div className="inline-flex p-5 bg-emerald-50 rounded-full mb-5 ring-1 ring-emerald-100">
              <CheckCircle2 className="h-10 w-10 text-emerald-500" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">All Caught Up!</h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto">
              There are no pending overtime requests for you to review at the moment.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4">Employee</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Reason</th>
                  <th className="px-6 py-4 text-right">OT Hours</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map(e => (
                  <tr key={e.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-800">{e.employee.firstName} {e.employee.lastName}</p>
                      <p className="text-[11px] font-bold text-[#005b9f]">{e.employee.empNo}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 font-semibold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-lg w-max">
                        <CalendarDays className="h-4 w-4 text-slate-400" />
                        {new Date(e.otDate).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-500 italic max-w-[250px] truncate" title={e.reason}>
                      "{e.reason}"
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="bg-orange-50 text-orange-700 border border-orange-200 px-2.5 py-1 rounded-lg font-bold text-sm">
                        {e.hours} hrs
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-center gap-2">
                        <button 
                          onClick={() => openActionModal(e, 'APPROVED')} 
                          className="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
                        >
                          <CheckCircle2 className="h-4 w-4" /> Approve
                        </button>
                        <button 
                          onClick={() => openActionModal(e, 'REJECTED')} 
                          className="flex items-center gap-1.5 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
                        >
                          <XCircle className="h-4 w-4" /> Reject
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

      {/* 🆕 Approve/Reject Action Modal */}
      {isModalOpen && selectedEntry && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100">
            
            <div className={`px-6 py-5 flex justify-between items-center text-white ${actionType === 'APPROVED' ? 'bg-emerald-600' : 'bg-rose-600'}`}>
              <div>
                <h2 className="text-lg font-bold flex items-center gap-2">
                  {actionType === 'APPROVED' ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />} 
                  {actionType === 'APPROVED' ? 'Approve Overtime' : 'Reject Overtime'}
                </h2>
                <p className="text-white/80 text-xs mt-0.5">{selectedEntry.employee.firstName} - {selectedEntry.hours} Hours</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/20 rounded-full transition-colors"><X className="h-5 w-5" /></button>
            </div>
            
            <form onSubmit={handleSubmitAction} className="p-6 space-y-5">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <MessageSquare className="h-3.5 w-3.5" /> Add a Comment (Optional)
                </label>
                <textarea 
                  rows={3} 
                  value={comment} 
                  onChange={e => setComment(e.target.value)} 
                  className="w-full border border-slate-300 rounded-xl p-3 text-sm font-medium focus:ring-2 focus:ring-[#005b9f] outline-none transition-all" 
                  placeholder={actionType === 'APPROVED' ? "e.g. Good job, approved." : "e.g. Not a valid reason for OT."}
                ></textarea>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-all">
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={submitting} 
                  className={`px-5 py-2.5 text-sm font-bold text-white rounded-xl shadow-md transition-all flex items-center gap-2 ${
                    actionType === 'APPROVED' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  } disabled:opacity-50`}
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  Confirm {actionType === 'APPROVED' ? 'Approval' : 'Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}