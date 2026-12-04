import { useEffect, useState, useRef } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  Plus, Calendar, FileText, CheckCircle2, XCircle, Clock, Ban, Users, Loader2, Save, X, CalendarDays, Search, ChevronDown
} from 'lucide-react';
import { useConfirm } from '../../contexts/ConfirmContext';
import CoverRequests from './CoverRequests';

interface LeaveRecord {
  id: number;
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
  currentApproverName: string | null;
  adminComment: string | null;
  requestedAt: string;
}

interface LeaveBalance {
  leaveType: string;
  totalDays: number;
  usedDays: number;
  remainingDays: number;
}

interface Employee { id: number; firstName: string; lastName: string; empNo: string; }

const PROFESSIONAL_REASONS = [
  'Medical Appointment',
  'Family Emergency',
  'Personal Matters',
  'Travel / Vacation',
  'Bereavement',
  'Study / Exams',
  'Other'
];

const labelClass = "block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5";
const inputClass = "w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 focus:border-[#005b9f] focus:ring-1 focus:ring-[#005b9f] outline-none transition-all bg-white";

export default function LeaveManagement() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [empLoadError, setEmpLoadError] = useState<string | null>(null);
  const confirm = useConfirm();

  const [activeTab, setActiveTab] = useState<'MY_LEAVES' | 'COVER_REQUESTS'>('MY_LEAVES');

  // Form States
  const [isShortLeave, setIsShortLeave] = useState(false); // 🆕 Short Leave State
  const [leaveType, setLeaveType] = useState('ANNUAL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [startTime, setStartTime] = useState('08:00'); // 🆕
  const [endTime, setEndTime] = useState('10:00');     // 🆕
  const [reasonOption, setReasonOption] = useState('');
  const [customReason, setCustomReason] = useState('');
  const [documentUrl, setDocumentUrl] = useState('');
  const [coveringPersonId, setCoveringPersonId] = useState('');

  // Custom Searchable Dropdown States
  const [isCoveringDropdownOpen, setIsCoveringDropdownOpen] = useState(false);
  const [coveringSearchTerm, setCoveringSearchTerm] = useState('');
  const coveringDropdownRef = useRef<HTMLDivElement>(null);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (coveringDropdownRef.current && !coveringDropdownRef.current.contains(event.target as Node)) {
        setIsCoveringDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchEmployees = async (): Promise<Employee[]> => {
    try {
      const res = await axiosClient.get('/employees/basic-list');
      return Array.isArray(res.data) ? res.data : (res.data?.content ?? []);
    } catch (err: any) {
      if (err.response?.status === 403 || err.response?.status === 404 || err.response?.status === 500) {
        try {
          const res = await axiosClient.get('/employees');
          return Array.isArray(res.data) ? res.data : (res.data?.content ?? []);
        } catch (fallbackErr: any) {
          setEmpLoadError('Unable to load employees. Contact HR to grant permission.');
          return [];
        }
      }
      setEmpLoadError('Unable to load employees. Please try again.');
      return [];
    }
  };

  const fetchData = async () => {
    if (!user.employeeId) { setLoading(false); return; }
    try {
      setLoading(true);
      setEmpLoadError(null);

      const [leaveRes, balanceRes, empList] = await Promise.all([
        axiosClient.get(`/leaves/employee/${user.employeeId}`).catch(() => ({ data: [] })),
        axiosClient.get(`/leaves/balances/${user.employeeId}`).catch(() => ({ data: [] })),
        fetchEmployees(),
      ]);

      setLeaves(leaveRes.data);
      setBalances(balanceRes.data);

      const currentId = Number(user.employeeId);
      setEmployees(
        empList
          .filter((e: any) => Number(e.id) !== currentId)
          .map((e: any) => ({
            id: Number(e.id),
            firstName: e.firstName,
            lastName: e.lastName,
            empNo: e.empNo,
          }))
      );
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [user.employeeId]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    setUploading(true);
    try {
      const res = await axiosClient.post('/files/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setDocumentUrl(res.data.url);
    } catch (err) { alert('Error uploading document'); } finally { setUploading(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalReason = reasonOption === 'Other' ? customReason : reasonOption;
    if (!finalReason) return alert("Please provide a reason.");

    setIsSubmitting(true);
    try {
      await axiosClient.post('/leaves', {
        employeeId: user.employeeId,
        leaveType: isShortLeave ? 'SHORT' : leaveType,
        startDate,
        endDate: isShortLeave ? startDate : endDate, // Short leave නම් end date එක start date එකම වෙනවා
        startTime: isShortLeave ? `${startTime}:00` : null, // 🆕
        endTime: isShortLeave ? `${endTime}:00` : null,     // 🆕
        reason: finalReason,
        documentUrl: documentUrl || null,
        coveringPersonId: coveringPersonId ? Number(coveringPersonId) : null
      });
      setIsModalOpen(false);
      resetForm();
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error applying for leave.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = async (id: number) => {
    const isConfirmed = await confirm({
      title: 'Cancel Leave Request', message: 'Are you sure you want to cancel this leave request?',
      confirmText: 'Yes, Cancel Leave', cancelText: 'No', type: 'danger'
    });
    if (isConfirmed) {
      try { await axiosClient.put(`/leaves/${id}/cancel`); fetchData(); } catch (err) { alert('Error cancelling leave'); }
    }
  };

  const resetForm = () => {
    setIsShortLeave(false);
    setLeaveType('ANNUAL');
    setStartDate('');
    setEndDate('');
    setStartTime('08:00');
    setEndTime('10:00');
    setReasonOption('');
    setCustomReason('');
    setDocumentUrl('');
    setCoveringPersonId('');
    setCoveringSearchTerm('');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED': return <span className="bg-emerald-50 text-emerald-700 border border-emerald-200/60 ring-1 ring-emerald-500/10 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wide flex items-center gap-1 w-max"><CheckCircle2 className="h-3.5 w-3.5" /> Approved</span>;
      case 'REJECTED': return <span className="bg-rose-50 text-rose-700 border border-rose-200/60 ring-1 ring-rose-500/10 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wide flex items-center gap-1 w-max"><XCircle className="h-3.5 w-3.5" /> Rejected</span>;
      case 'CANCELLED': return <span className="bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wide flex items-center gap-1 w-max"><Ban className="h-3.5 w-3.5" /> Cancelled</span>;
      default: return <span className="bg-amber-50 text-amber-700 border border-amber-200/60 ring-1 ring-amber-500/10 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wide flex items-center gap-1 w-max"><Clock className="h-3.5 w-3.5" /> Pending</span>;
    }
  };

  const getBalanceDisplay = (type: string) => {
    const bal = balances.find(b => b.leaveType === type);
    if (bal) return ` (${bal.remainingDays} days left)`;
    return '';
  };

  const filteredEmployees = employees.filter(emp =>
    `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(coveringSearchTerm.toLowerCase()) ||
    emp.empNo.toLowerCase().includes(coveringSearchTerm.toLowerCase())
  );

  const selectedEmployee = employees.find(e => e.id === Number(coveringPersonId));

  return (
    <div className="max-w-[1400px] mx-auto space-y-6 pb-12">
      {/* Professional Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-4 mt-2 bg-gradient-to-r from-[#003366] to-[#1e5a96] p-6 rounded-2xl shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
        <div className="relative z-10 flex items-center gap-4">
          <div className="p-3 bg-white/10 backdrop-blur-md rounded-xl shadow-lg border border-white/20">
            <Calendar className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Leave Management</h1>
            <p className="text-blue-100 text-sm mt-1 font-medium">Manage your leaves and cover requests.</p>
          </div>
        </div>
        <div className="flex items-center gap-3 relative z-10">
          <button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 bg-[#f97316] hover:bg-[#ea580c] text-white px-5 py-2.5 rounded-xl transition-all shadow-md text-sm font-semibold active:scale-95">
            <Plus className="h-4 w-4" /> Apply Leave
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 bg-slate-200/50 p-1.5 rounded-2xl w-max border border-slate-200">
        <button
          onClick={() => setActiveTab('MY_LEAVES')}
          className={`flex items-center gap-2 px-5 py-2.5 font-bold text-sm rounded-xl transition-all ${activeTab === 'MY_LEAVES' ? 'bg-white text-[#005b9f] shadow-sm ring-1 ring-slate-900/5' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
            }`}
        >
          <CalendarDays className="h-4 w-4" /> My Leaves
        </button>
        <button
          onClick={() => setActiveTab('COVER_REQUESTS')}
          className={`flex items-center gap-2 px-5 py-2.5 font-bold text-sm rounded-xl transition-all ${activeTab === 'COVER_REQUESTS' ? 'bg-white text-indigo-600 shadow-sm ring-1 ring-slate-900/5' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
            }`}
        >
          <Users className="h-4 w-4" /> Cover Requests
        </button>
      </div>

      {activeTab === 'MY_LEAVES' && (
        <>
          {loading ? (
            <div className="bg-white p-20 rounded-2xl shadow-sm border border-slate-200 text-center">
              <Loader2 className="h-10 w-10 text-[#005b9f] animate-spin mx-auto mb-4" />
              <h3 className="text-lg font-bold text-slate-700">Loading Leaves...</h3>
            </div>
          ) : !user.employeeId ? (
            <div className="bg-white p-16 rounded-2xl shadow-sm border border-slate-200 text-center">
              <div className="inline-flex p-5 bg-slate-50 rounded-full mb-5 ring-1 ring-slate-100">
                <Users className="h-10 w-10 text-slate-400" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Employee Account Required</h3>
              <p className="text-sm text-slate-500 max-w-sm mx-auto">You are logged in as a System Admin. Please log in with an Employee account to view your leaves.</p>
            </div>
          ) : (
            <>
              {/* Balance Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {balances.map((balance) => (
                  <div key={balance.leaveType} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex items-center justify-between relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-[#005b9f]/5 rounded-full blur-2xl -mr-10 -mt-10 transition-transform group-hover:scale-110"></div>
                    <div>
                      <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">{balance.leaveType} Leave</p>
                      <div className="flex items-end gap-1.5 mt-1">
                        <h2 className="text-3xl font-extrabold text-[#005b9f] leading-none">{balance.remainingDays}</h2>
                        <span className="text-slate-400 mb-0.5 text-xs font-bold">/ {balance.totalDays} days</span>
                      </div>
                    </div>
                    <div className="h-12 w-12 rounded-xl bg-blue-50 flex items-center justify-center ring-1 ring-blue-100">
                      <Calendar className="h-6 w-6 text-[#005b9f]" />
                    </div>
                  </div>
                ))}
              </div>

              {/* Leaves Table */}
              {leaves.length === 0 ? (
                <div className="bg-white p-16 rounded-2xl shadow-sm border border-slate-200 text-center">
                  <div className="inline-flex p-5 bg-slate-50 rounded-full mb-5 ring-1 ring-slate-100">
                    <Calendar className="h-10 w-10 text-slate-400" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 mb-2">No Leaves Applied</h3>
                  <p className="text-sm text-slate-500 max-w-sm mx-auto">You haven't applied for any leaves yet.</p>
                </div>
              ) : (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                          <th className="px-6 py-4">Type</th>
                          <th className="px-6 py-4">Dates</th>
                          <th className="px-6 py-4">Covering Person</th>
                          <th className="px-6 py-4">Current Approver</th>
                          <th className="px-6 py-4 text-center">Document</th>
                          <th className="px-6 py-4">Status</th>
                          <th className="px-6 py-4 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {leaves.map((leave) => (
                          <tr key={leave.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-6 py-4 font-bold text-slate-800">{leave.leaveType}</td>
                            <td className="px-6 py-4">
                              <div className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                                <span className="flex items-center gap-1.5">
                                  <CalendarDays className="h-4 w-4 text-slate-400" />
                                  {new Date(leave.startDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                                  {leave.startTime && ` (${leave.startTime.slice(0, 5)} - ${leave.endTime?.slice(0, 5)})`}
                                </span>
                                {leave.startDate !== leave.endDate && (
                                  <span className="flex items-center gap-1.5 text-slate-500 text-xs"><span className="w-4"></span> to {new Date(leave.endDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              {leave.coveringPersonName ? (
                                <div className="flex flex-col">
                                  <span className="text-sm font-bold text-slate-800">{leave.coveringPersonName}</span>
                                  <span className={`text-[10px] font-extrabold uppercase tracking-wide mt-0.5 ${leave.coverStatus === 'APPROVED' ? 'text-emerald-600' : leave.coverStatus === 'REJECTED' ? 'text-rose-600' : 'text-amber-500'}`}>
                                    {leave.coverStatus}
                                  </span>
                                </div>
                              ) : <span className="text-slate-400 text-xs italic">None</span>}
                            </td>
                            <td className="px-6 py-4">
                              {leave.currentApproverName ? (
                                <span className="text-indigo-600 font-bold text-xs bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-lg">{leave.currentApproverName}</span>
                              ) : leave.status === 'APPROVED' ? (
                                <span className="text-emerald-600 text-[11px] font-bold uppercase bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-lg">Fully Approved</span>
                              ) : '-'}
                            </td>
                            <td className="px-6 py-4 text-center">
                              {leave.documentUrl ? (
                                <a href={leave.documentUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[#005b9f] hover:text-[#003366] bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded-lg border border-blue-100 transition-colors text-xs font-bold">                                  <FileText className="h-3.5 w-3.5" /> View
                                </a>
                              ) : <span className="text-slate-400 text-xs">-</span>}
                            </td>
                            <td className="px-6 py-4">{getStatusBadge(leave.status)}</td>
                            <td className="px-6 py-4 text-center">
                              {leave.status === 'PENDING' && new Date(leave.startDate) >= today ? (
                                <button
                                  onClick={() => handleCancel(leave.id)}
                                  className="inline-flex items-center gap-1.5 text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
                                  title="Cancel Request"
                                >
                                  <Ban className="h-3.5 w-3.5" /> Cancel
                                </button>
                              ) : leave.status === 'PENDING' ? (
                                <span className="text-slate-400 text-[11px] font-medium italic">Date Passed</span>
                              ) : null}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}

      {activeTab === 'COVER_REQUESTS' && <CoverRequests />}

      {/* Apply Leave Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100 my-8">
            <div className="px-6 py-5 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2"><Calendar className="h-5 w-5 text-[#005b9f]" /> Apply for Leave</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full transition-colors"><X className="h-5 w-5" /></button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">

              {/* Short Leave Toggle */}
              <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-xl border border-slate-200 mb-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" checked={!isShortLeave} onChange={() => setIsShortLeave(false)} className="w-4 h-4 text-[#005b9f]" />
                  <span className="text-sm font-bold text-slate-700">Full Day Leave</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" checked={isShortLeave} onChange={() => setIsShortLeave(true)} className="w-4 h-4 text-[#005b9f]" />
                  <span className="text-sm font-bold text-slate-700">Short Leave</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                {/* Leave Type (Hidden if Short Leave) */}
                {!isShortLeave ? (
                  <div>
                    <label className={labelClass}>Leave Type *</label>
                    <select value={leaveType} onChange={e => setLeaveType(e.target.value)} className={inputClass}>
                      <option value="ANNUAL">Annual Leave{getBalanceDisplay('ANNUAL')}</option>
                      <option value="CASUAL">Casual Leave{getBalanceDisplay('CASUAL')}</option>
                      <option value="SICK">Sick Leave{getBalanceDisplay('SICK')}</option>
                      <option value="NO_PAY">No Pay Leave</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className={labelClass}>Leave Type</label>
                    <input type="text" disabled value="Short Leave" className={`${inputClass} bg-slate-100 cursor-not-allowed`} />
                  </div>
                )}

                {/* Covering Person */}
                <div className="relative" ref={coveringDropdownRef}>
                  <label className={labelClass}>
                    Covering Person *
                    <span className="ml-2 text-[10px] font-bold text-emerald-600 normal-case">({employees.length} available)</span>
                  </label>

                  {empLoadError && (
                    <p className="text-xs text-red-600 mt-1">
                      {empLoadError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsCoveringDropdownOpen(!isCoveringDropdownOpen)}
                    className={`${inputClass} flex justify-between items-center text-left`}
                  >
                    <span className={selectedEmployee ? 'text-slate-700' : 'text-slate-400'}>
                      {selectedEmployee ? `${selectedEmployee.firstName} ${selectedEmployee.lastName} (${selectedEmployee.empNo})` : '-- Select Employee --'}
                    </span>
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  </button>

                  {isCoveringDropdownOpen && (
                    <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="p-2 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
                        <Search className="h-4 w-4 text-slate-400 ml-2" />
                        <input
                          type="text"
                          autoFocus
                          placeholder="Search name or Emp No..."
                          value={coveringSearchTerm}
                          onChange={(e) => setCoveringSearchTerm(e.target.value)}
                          className="w-full bg-transparent border-none text-sm text-slate-700 focus:ring-0 outline-none p-2"
                        />
                      </div>

                      <div className="max-h-60 overflow-y-auto">
                        {filteredEmployees.length === 0 ? (
                          <div className="p-4 text-center text-sm text-slate-500">No employees found.</div>
                        ) : (
                          filteredEmployees.map(emp => (
                            <button
                              key={emp.id}
                              type="button"
                              onClick={() => {
                                setCoveringPersonId(String(emp.id));
                                setIsCoveringDropdownOpen(false);
                                setCoveringSearchTerm('');
                              }}
                              className="w-full text-left px-4 py-2.5 text-sm hover:bg-blue-50 hover:text-[#005b9f] transition-colors flex justify-between items-center"
                            >
                              <span className="font-medium">{emp.firstName} {emp.lastName}</span>
                              <span className="text-xs text-slate-400 font-mono">{emp.empNo}</span>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Dates & Times */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className={labelClass}>{isShortLeave ? 'Date *' : 'Start Date *'}</label>
                  <input type="date" required value={startDate} onChange={e => setStartDate(e.target.value)} className={inputClass} />
                </div>
                {!isShortLeave && (
                  <div>
                    <label className={labelClass}>End Date *</label>
                    <input type="date" required value={endDate} onChange={e => setEndDate(e.target.value)} className={inputClass} />
                  </div>
                )}
              </div>

              {/* Short Leave Times */}
              {isShortLeave && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-4 bg-amber-50 rounded-xl border border-amber-200">
                  <div>
                    <label className={labelClass}>From Time *</label>
                    <input type="time" required value={startTime} onChange={e => setStartTime(e.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>To Time *</label>
                    <input type="time" required value={endTime} onChange={e => setEndTime(e.target.value)} className={inputClass} />
                  </div>
                </div>
              )}

              {/* Reason */}
              <div>
                <label className={labelClass}>Reason *</label>
                <select
                  required
                  value={reasonOption}
                  onChange={e => setReasonOption(e.target.value)}
                  className={inputClass}
                >
                  <option value="" disabled>-- Select a Reason --</option>
                  {PROFESSIONAL_REASONS.map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>

                {reasonOption === 'Other' && (
                  <textarea
                    required
                    rows={3}
                    value={customReason}
                    onChange={e => setCustomReason(e.target.value)}
                    className={`${inputClass} mt-3 animate-in fade-in slide-in-from-top-2`}
                    placeholder="Please specify your exact reason..."
                  ></textarea>
                )}
              </div>

              {/* Document Upload */}
              <div>
                <label className={labelClass}>Upload Document (Optional)</label>
                <input
                  type="file"
                  onChange={handleFileUpload}
                  className="block w-full text-sm text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-bold file:bg-[#005b9f]/10 file:text-[#005b9f] hover:file:bg-[#005b9f]/20 border border-slate-300 rounded-xl transition-all"
                />
                {uploading && <p className="text-xs text-[#005b9f] font-bold mt-2 animate-pulse">Uploading...</p>}
                {documentUrl && !uploading && <p className="text-xs text-emerald-600 font-bold mt-2 flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> Attached</p>}
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 pt-5 border-t border-slate-100">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-all">Cancel</button>
                <button type="submit" disabled={isSubmitting || uploading} className="px-6 py-2.5 bg-[#005b9f] text-white text-sm font-bold rounded-xl hover:bg-[#004b87] shadow-md transition-all disabled:opacity-50 flex items-center gap-2">
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}