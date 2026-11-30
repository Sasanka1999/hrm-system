import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  CheckCircle2, XCircle, FileText, CheckSquare, Clock,
  Ban, UserCheck, RefreshCw, Loader2, Inbox, AlertCircle,
  CalendarDays, X
} from 'lucide-react';
import { useConfirm } from '../../contexts/ConfirmContext';

interface LeaveRecord {
  id: number;
  employeeName: string;
  empNo: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  startTime?: string | null;
  endTime?: string | null;
  reason: string;
  documentUrl: string | null;
  status: string;
  coverStatus: string;
  coveringPersonName: string | null;
  adminComment: string | null;
}

const STATUS_META: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  PENDING: { label: 'Pending', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200', dot: 'bg-amber-500' },
  APPROVED: { label: 'Approved', color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200', dot: 'bg-emerald-500' },
  REJECTED: { label: 'Rejected', color: 'text-rose-700', bg: 'bg-rose-50 border-rose-200', dot: 'bg-rose-500' },
  CANCELLED: { label: 'Cancelled', color: 'text-slate-600', bg: 'bg-slate-100 border-slate-200', dot: 'bg-slate-400' },
};

export default function LeaveApproval() {
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  
  const [selectedLeave, setSelectedLeave] = useState<LeaveRecord | null>(null);
  const [comment, setComment] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [actionType, setActionType] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [submitting, setSubmitting] = useState(false);
  
  const confirm = useConfirm();

  const fetchLeaves = () => {
    setLoading(true);
    axiosClient.get('/leaves/admin/all')
      .then(res => setLeaves(res.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchLeaves(); }, []);

  const handleApproveReject = (leave: LeaveRecord, type: 'APPROVED' | 'REJECTED') => {
    setSelectedLeave(leave);
    setActionType(type);
    setComment('');
    setIsModalOpen(true);
  };

  const submitAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLeave) return;
    setSubmitting(true);
    try {
      await axiosClient.put(`/leaves/${selectedLeave.id}/status`, {
        status: actionType, adminComment: comment
      });
      setIsModalOpen(false);
      fetchLeaves();
    } catch (err) { alert('Error updating leave status'); } finally { setSubmitting(false); }
  };

  const handleAdminCancel = async (id: number) => {
    const isConfirmed = await confirm({
      title: 'Force Cancel Leave',
      message: 'Are you sure you want to cancel this leave? If it was approved, the days will be returned to the employee\'s balance.',
      confirmText: 'Yes, Cancel Leave', type: 'danger'
    });
    if (isConfirmed) {
      try { await axiosClient.put(`/leaves/${id}/admin-cancel`); fetchLeaves(); } catch (err) { alert('Error cancelling leave'); }
    }
  };

  const filteredLeaves = leaves.filter(l => filter === 'ALL' || l.status === filter);
  const counts = {
    ALL: leaves.length,
    PENDING: leaves.filter(l => l.status === 'PENDING').length,
    APPROVED: leaves.filter(l => l.status === 'APPROVED').length,
    REJECTED: leaves.filter(l => l.status === 'REJECTED').length,
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-4 mt-2 bg-gradient-to-r from-[#003366] to-[#1e5a96] p-6 rounded-2xl shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
        <div className="relative z-10 flex items-center gap-4">
          <div className="p-3 bg-white/10 backdrop-blur-md rounded-xl shadow-lg border border-white/20">
            <CheckSquare className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Manage All Leaves</h1>
            <p className="text-blue-100 text-sm mt-1 font-medium">View, approve, reject, and manage all employee leave requests.</p>
          </div>
        </div>
        <div className="flex items-center gap-3 relative z-10">
          <button onClick={fetchLeaves} disabled={loading} className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 px-4 py-2.5 rounded-xl transition-all shadow-sm text-sm font-semibold">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { key: 'ALL', label: 'Total Requests', value: counts.ALL, color: 'slate', icon: FileText },
          { key: 'PENDING', label: 'Pending', value: counts.PENDING, color: 'amber', icon: Clock },
          { key: 'APPROVED', label: 'Approved', value: counts.APPROVED, color: 'emerald', icon: CheckCircle2 },
          { key: 'REJECTED', label: 'Rejected', value: counts.REJECTED, color: 'rose', icon: XCircle },
        ].map((s) => {
          const Icon = s.icon;
          const isActive = filter === s.key;
          const colorMap: any = {
            slate: isActive ? 'ring-2 ring-slate-500 border-transparent' : '',
            amber: isActive ? 'ring-2 ring-amber-500 border-transparent' : '',
            emerald: isActive ? 'ring-2 ring-emerald-500 border-transparent' : '',
            rose: isActive ? 'ring-2 ring-rose-500 border-transparent' : '',
          };
          return (
            <div
              key={s.key}
              onClick={() => setFilter(s.key)}
              className={`cursor-pointer bg-white rounded-2xl border border-slate-200 shadow-sm p-6 hover:shadow-md transition-all ${colorMap[s.color]}`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">{s.label}</span>
                <div className={`p-2 rounded-xl ring-1 ${
                  s.color === 'slate' ? 'bg-slate-50 text-slate-600 ring-slate-100' :
                  s.color === 'amber' ? 'bg-amber-50 text-amber-600 ring-amber-100' :
                  s.color === 'emerald' ? 'bg-emerald-50 text-emerald-600 ring-emerald-100' :
                  'bg-rose-50 text-rose-600 ring-rose-100'
                }`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="text-3xl font-extrabold text-slate-800">{s.value}</p>
            </div>
          );
        })}
      </div>

      <div className="flex overflow-x-auto bg-white border border-slate-200 rounded-2xl shadow-sm p-1.5">
        {['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'].map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`flex-1 min-w-[120px] px-4 py-2.5 text-sm font-bold whitespace-nowrap rounded-xl transition-all flex items-center justify-center gap-2 ${
              filter === tab
                ? 'bg-[#005b9f] text-white shadow-md'
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
            }`}
          >
            {tab === 'ALL' ? 'All Leaves' : STATUS_META[tab]?.label || tab}
            <span className={`px-2 py-0.5 rounded-md text-[10px] ${
              filter === tab ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
            }`}>
              {tab === 'ALL' ? counts.ALL : counts[tab as keyof typeof counts] || 0}
            </span>
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-20 text-center">
            <Loader2 className="h-10 w-10 text-[#005b9f] animate-spin mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-700">Loading Requests...</h3>
          </div>
        ) : filteredLeaves.length === 0 ? (
          <div className="p-16 text-center">
            <div className="inline-flex p-5 bg-slate-50 rounded-full mb-5 ring-1 ring-slate-100">
              <Inbox className="h-10 w-10 text-slate-400" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">No Leave Requests</h3>
            <p className="text-sm text-slate-500">There are no {filter !== 'ALL' ? filter.toLowerCase() : ''} leave requests to display.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                  <th className="px-6 py-4">Employee</th>
                  <th className="px-6 py-4">Leave Details</th>
                  <th className="px-6 py-4">Duration</th>
                  <th className="px-6 py-4">Cover Person</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLeaves.map((leave) => {
                  const statusMeta = STATUS_META[leave.status] || STATUS_META.PENDING;
                  const isCoverPending = leave.coverStatus === 'PENDING';
                  const isCoverApproved = leave.coverStatus === 'APPROVED';
                  
                  return (
                    <tr key={leave.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-blue-50 text-[#005b9f] flex items-center justify-center font-bold text-sm shrink-0 ring-1 ring-blue-100">
                            {leave.employeeName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-slate-800">{leave.employeeName}</p>
                            <p className="text-[11px] font-bold text-[#005b9f]">{leave.empNo}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/60 uppercase tracking-wide mb-1.5">
                          {leave.leaveType}
                        </span>
                        {leave.documentUrl && (
                          <a href={`http://localhost:8080${leave.documentUrl}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 hover:text-[#005b9f] transition-colors mt-1">
                            <FileText className="h-3.5 w-3.5" /> View Document
                          </a>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 bg-slate-50 px-3 py-1.5 rounded-lg w-max border border-slate-100">
                          <CalendarDays className="h-4 w-4 text-slate-400" />
                          {formatDate(leave.startDate)}
                          {/* 🆕 Short Leave වෙලාවන් පෙන්නනවා */}
                          {leave.startTime && ` (${leave.startTime.slice(0,5)} - ${leave.endTime?.slice(0,5)})`}
                        </div>
                        {leave.startDate !== leave.endDate && (
                          <div className="text-xs text-slate-500 ml-2 mt-1 font-medium">
                            to {formatDate(leave.endDate)}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {leave.coveringPersonName ? (
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-slate-700">{leave.coveringPersonName}</span>
                            <span className={`text-[10px] font-extrabold uppercase tracking-wide flex items-center gap-1 mt-0.5 ${
                              isCoverApproved ? 'text-emerald-600' : 
                              leave.coverStatus === 'REJECTED' ? 'text-rose-600' : 'text-amber-500'
                            }`}>
                              {isCoverPending ? <Clock className="h-3 w-3" /> : 
                               isCoverApproved ? <UserCheck className="h-3 w-3" /> : 
                               <XCircle className="h-3 w-3" />} 
                              {leave.coverStatus}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs italic">Not Assigned</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border uppercase tracking-wide ${statusMeta.bg} ${statusMeta.color}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} /> {statusMeta.label}
                        </span>
                        {leave.status === 'PENDING' && isCoverPending && (
                          <div className="text-[10px] text-amber-600 mt-1.5 font-bold flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" /> Waiting for Cover
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {leave.status === 'PENDING' && (isCoverApproved || !leave.coveringPersonName) && (
                            <>
                              <button onClick={() => handleApproveReject(leave, 'APPROVED')} className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title="Approve">
                                <CheckCircle2 className="h-5 w-5" />
                              </button>
                              <button onClick={() => handleApproveReject(leave, 'REJECTED')} className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors" title="Reject">
                                <XCircle className="h-5 w-5" />
                              </button>
                            </>
                          )}
                          {leave.status === 'APPROVED' && (
                            <button onClick={() => handleAdminCancel(leave.id)} className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors" title="Cancel Approved Leave">
                              <Ban className="h-5 w-5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Action Modal */}
      {isModalOpen && selectedLeave && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100">
            <div className={`px-6 py-5 flex justify-between items-center text-white ${actionType === 'APPROVED' ? 'bg-emerald-600' : 'bg-rose-600'}`}>
              <div>
                <h2 className="text-lg font-bold flex items-center gap-2">
                  {actionType === 'APPROVED' ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />} 
                  {actionType === 'APPROVED' ? 'Approve Leave' : 'Reject Leave'}
                </h2>
                <p className="text-white/80 text-xs mt-0.5">{selectedLeave.employeeName}</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/20 rounded-full transition-colors"><X className="h-5 w-5" /></button>
            </div>
            
            <form onSubmit={submitAction} className="p-6">
              <div className="bg-slate-50 rounded-xl p-4 mb-5 border border-slate-100">
                <p className="text-sm text-slate-600 font-medium">
                  Duration: <strong className="text-slate-900">{formatDate(selectedLeave.startDate)}</strong> 
                  {selectedLeave.startTime && ` (${selectedLeave.startTime.slice(0,5)} - ${selectedLeave.endTime?.slice(0,5)})`}
                  {selectedLeave.startDate !== selectedLeave.endDate && ` to ${formatDate(selectedLeave.endDate)}`}
                </p>
              </div>

              <div className="mb-6">
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Comment {actionType === 'REJECTED' && <span className="text-rose-500">*</span>}
                </label>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  required={actionType === 'REJECTED'}
                  className="w-full border border-slate-300 rounded-xl p-3 text-sm font-medium focus:ring-2 focus:ring-[#005b9f] outline-none transition-all"
                  placeholder={actionType === 'REJECTED' ? "Reason for rejection (required)..." : "Any notes (optional)..."}
                />
              </div>

              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-all">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || (actionType === 'REJECTED' && !comment.trim())}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 text-white text-sm font-bold rounded-xl shadow-md transition-all disabled:opacity-50 ${
                    actionType === 'APPROVED' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Confirm {actionType === 'APPROVED' ? 'Approve' : 'Reject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}