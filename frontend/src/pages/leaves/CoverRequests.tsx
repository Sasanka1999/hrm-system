import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { CheckCircle2, XCircle, FileText, Clock, Check, X, Loader2, CalendarDays } from 'lucide-react';

interface CoverRequest {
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
}

export default function CoverRequests() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [requests, setRequests] = useState<CoverRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<CoverRequest | null>(null);
  const [actionType, setActionType] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [submitting, setSubmitting] = useState(false);

  const fetchRequests = () => {
    if (!user.employeeId) { setLoading(false); return; }
    setLoading(true);
    axiosClient.get(`/leaves/pending-covers/${user.employeeId}`)
      .then(res => { setRequests(res.data); })
      .catch(err => { console.error(err); })
      .finally(() => { setLoading(false); });
  };

  useEffect(() => { fetchRequests(); }, [user.employeeId]);

  const handleAction = (req: CoverRequest, type: 'APPROVED' | 'REJECTED') => {
    setSelectedRequest(req);
    setActionType(type);
    setIsModalOpen(true);
  };

  const submitAction = async () => {
    if (!selectedRequest) return;
    setSubmitting(true);
    try {
      await axiosClient.put(`/leaves/${selectedRequest.id}/cover-status`, {
        status: actionType, adminComment: null
      });
      setIsModalOpen(false);
      fetchRequests();
    } catch (err) { alert('Error updating request'); } finally { setSubmitting(false); }
  };

  return (
    <div className="w-full space-y-4">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 bg-indigo-50 rounded-lg"><Clock className="h-5 w-5 text-indigo-600" /></div>
        <div>
          <h2 className="text-lg font-bold text-slate-800">Requests to Cover Duties</h2>
          <p className="text-slate-500 text-xs font-medium mt-0.5">Approve or reject requests where you are the covering person.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-20 text-center">
            <Loader2 className="h-8 w-8 text-[#005b9f] animate-spin mx-auto mb-3" />
            <p className="text-sm font-bold text-slate-500">Loading Requests...</p>
          </div>
        ) : requests.length === 0 ? (
          <div className="p-16 text-center">
            <div className="inline-flex p-4 bg-slate-50 rounded-full mb-4 ring-1 ring-slate-100">
              <CheckCircle2 className="h-8 w-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-700">No Pending Requests</h3>
            <p className="text-sm text-slate-500 mt-1">You don't have any pending cover requests at the moment.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                  <th className="px-6 py-4">Employee</th>
                  <th className="px-6 py-4">Type</th>
                  <th className="px-6 py-4">Dates</th>
                  <th className="px-6 py-4">Reason</th>
                  <th className="px-6 py-4 text-center">Document</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-800">{req.employeeName}</p>
                      <p className="text-[11px] font-bold text-[#005b9f]">{req.empNo}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="bg-blue-50 text-blue-700 border border-blue-200/60 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wide">
                        {req.leaveType}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1 text-xs font-medium text-slate-700">
                        <span className="flex items-center gap-1.5">
                          <CalendarDays className="h-3.5 w-3.5 text-slate-400"/> 
                          {new Date(req.startDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                          {/* 🆕 Short leave වෙලාවන් */}
                          {req.startTime && ` (${req.startTime.slice(0,5)} - ${req.endTime?.slice(0,5)})`}
                        </span>
                        {req.startDate !== req.endDate && (
                          <span className="flex items-center gap-1.5 text-slate-500"><span className="w-3.5"></span> to {new Date(req.endDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 italic max-w-xs truncate" title={req.reason}>
                      "{req.reason}"
                    </td>
                    <td className="px-6 py-4 text-center">
                      {req.documentUrl ? (
                        <a href={`http://localhost:8080${req.documentUrl}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[#005b9f] hover:text-[#003366] bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded-lg border border-blue-100 transition-colors text-xs font-bold">
                          <FileText className="h-3.5 w-3.5" /> View
                        </a>
                      ) : <span className="text-slate-400 text-xs">-</span>}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => handleAction(req, 'APPROVED')} className="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors">
                          <Check className="h-3.5 w-3.5" /> Approve
                        </button>
                        <button onClick={() => handleAction(req, 'REJECTED')} className="flex items-center gap-1.5 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors">
                          <X className="h-3.5 w-3.5" /> Reject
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

      {isModalOpen && selectedRequest && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100">
            <div className={`px-6 py-5 flex justify-between items-center text-white ${actionType === 'APPROVED' ? 'bg-emerald-600' : 'bg-rose-600'}`}>
              <div>
                <h2 className="text-lg font-bold flex items-center gap-2">
                  {actionType === 'APPROVED' ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />} 
                  {actionType === 'APPROVED' ? 'Approve Cover Request' : 'Reject Cover Request'}
                </h2>
                <p className="text-white/80 text-xs mt-0.5">{selectedRequest.employeeName}</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/20 rounded-full transition-colors"><X className="h-5 w-5" /></button>
            </div>
            
            <div className="p-6">
              <p className="text-sm text-slate-600 mb-6 leading-relaxed">
                Are you sure you want to <strong className={actionType === 'APPROVED' ? 'text-emerald-600' : 'text-rose-600'}>{actionType.toLowerCase()}</strong> the cover request from <strong>{selectedRequest.employeeName}</strong>? 
              </p>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-all">
                  Cancel
                </button>
                <button 
                  type="button" 
                  onClick={submitAction}
                  disabled={submitting}
                  className={`px-5 py-2.5 text-sm font-bold text-white rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50 ${
                    actionType === 'APPROVED' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  Confirm {actionType === 'APPROVED' ? 'Approval' : 'Rejection'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}