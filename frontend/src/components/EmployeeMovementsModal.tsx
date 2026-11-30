import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import MovementRequestModal from './MovementRequestModal';
import {
  X, Plus, TrendingUp, TrendingDown, ArrowRightLeft, DollarSign,
  Clock, CheckCircle2, XCircle, Ban, Activity, Loader2, Calendar, RefreshCw,
} from 'lucide-react';

interface EmployeeContext {
  id: number;
  empNo: string;
  fullName: string;
  companyId: number;
  branchId: number | null;
  branchName: string | null;
  departmentId: number | null;
  departmentName: string | null;
  designationId: number | null;
  designationName: string | null;
  gradeId: number | null;
  gradeName: string | null;
}

interface Branch { id: number; name: string; companyId: number; }
interface Department { id: number; name: string; companyId: number; }
interface Designation { id: number; name: string; companyId: number; }
interface Grade { id: number; name: string; companyId: number; }

interface Movement {
  id: number;
  employeeId: number;
  employeeName: string;
  empNo: string;
  movementType: 'PROMOTION' | 'TRANSFER' | 'DEMOTION' | 'SALARY_REVISION';
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'APPLIED' | 'CANCELLED';

  oldBranchName: string | null;
  oldDepartmentName: string | null;
  oldDesignationName: string | null;
  oldGradeName: string | null;
  oldBasicSalary: number | null;

  newBranchName: string | null;
  newDepartmentName: string | null;
  newDesignationName: string | null;
  newGradeName: string | null;
  newBasicSalary: number | null;

  effectiveDate: string;
  reason: string | null;
  notes: string | null;
  requestedAt: string | null;
  approvedAt: string | null;
  rejectedAt: string | null;
  rejectionReason: string | null;
  appliedAt: string | null;
  createdAt: string;
}

interface Props {
  employee: EmployeeContext;
  branches: Branch[];
  departments: Department[];
  designations: Designation[];
  grades: Grade[];
  onClose: () => void;
}

const TYPE_META: Record<string, { label: string; icon: typeof TrendingUp; color: string; bg: string }> = {
  PROMOTION: { label: 'Promotion', icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-100' },
  TRANSFER: { label: 'Transfer', icon: ArrowRightLeft, color: 'text-blue-600', bg: 'bg-blue-100' },
  DEMOTION: { label: 'Demotion', icon: TrendingDown, color: 'text-orange-600', bg: 'bg-orange-100' },
  SALARY_REVISION: { label: 'Salary Revision', icon: DollarSign, color: 'text-indigo-600', bg: 'bg-indigo-100' },
};

const STATUS_META: Record<string, { label: string; color: string; bg: string; icon: typeof Clock }> = {
  PENDING: { label: 'Pending', color: 'text-amber-700', bg: 'bg-amber-100', icon: Clock },
  APPROVED: { label: 'Approved', color: 'text-blue-700', bg: 'bg-blue-100', icon: CheckCircle2 },
  APPLIED: { label: 'Applied', color: 'text-emerald-700', bg: 'bg-emerald-100', icon: CheckCircle2 },
  REJECTED: { label: 'Rejected', color: 'text-red-700', bg: 'bg-red-100', icon: XCircle },
  CANCELLED: { label: 'Cancelled', color: 'text-slate-600', bg: 'bg-slate-100', icon: Ban },
};

export default function EmployeeMovementsModal({ employee, branches, departments, designations, grades, onClose }: Props) {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const fetchMovements = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get(`/employees/${employee.id}/movements`);
      setMovements(res.data);
    } catch (err) {
      console.error(err);
      alert('Failed to load movements');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchMovements(); }, [employee.id]);

  const handleCancel = async (id: number) => {
    if (!window.confirm('Cancel this movement request? This cannot be undone.')) return;
    setBusyId(id);
    try {
      await axiosClient.delete(`/movements/${id}`);
      fetchMovements();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to cancel');
    } finally {
      setBusyId(null);
    }
  };

  const handleApply = async (id: number) => {
    if (!window.confirm('Apply this approved movement now? The employee record will be updated immediately.')) return;
    setBusyId(id);
    try {
      await axiosClient.put(`/movements/${id}/apply`);
      fetchMovements();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to apply');
    } finally {
      setBusyId(null);
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const formatDateTime = (dateStr: string | null) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const formatLKR = (amount: number | null) => {
    if (amount === null || amount === undefined) return null;
    return `LKR ${amount.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const renderChanges = (m: Movement) => {
    const rows: { label: string; oldVal: string | null; newVal: string | null }[] = [];

    if (m.oldBranchName !== m.newBranchName && m.newBranchName) {
      rows.push({ label: 'Branch', oldVal: m.oldBranchName, newVal: m.newBranchName });
    }
    if (m.oldDepartmentName !== m.newDepartmentName && m.newDepartmentName) {
      rows.push({ label: 'Department', oldVal: m.oldDepartmentName, newVal: m.newDepartmentName });
    }
    if (m.oldDesignationName !== m.newDesignationName && m.newDesignationName) {
      rows.push({ label: 'Designation', oldVal: m.oldDesignationName, newVal: m.newDesignationName });
    }
    if (m.oldGradeName !== m.newGradeName && m.newGradeName) {
      rows.push({ label: 'Grade', oldVal: m.oldGradeName, newVal: m.newGradeName });
    }
    if (m.newBasicSalary !== null && m.newBasicSalary !== m.oldBasicSalary) {
      rows.push({ label: 'Basic Salary', oldVal: formatLKR(m.oldBasicSalary), newVal: formatLKR(m.newBasicSalary) });
    }

    if (rows.length === 0) {
      return <p className="text-xs text-slate-500 italic">No field changes recorded.</p>;
    }

    return (
      <div className="space-y-1.5">
        {rows.map((r, i) => (
          <div key={i} className="flex items-start gap-2 text-xs">
            <span className="font-semibold text-slate-600 w-24 shrink-0">{r.label}</span>
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <span className="text-slate-500 truncate">{r.oldVal || '—'}</span>
              <span className="text-slate-400">→</span>
              <span className="text-slate-900 font-medium truncate">{r.newVal}</span>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-2 sm:p-6">
        <div className="flex flex-col w-full max-w-3xl max-h-[95vh] bg-white rounded-2xl shadow-2xl overflow-hidden">

          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg shrink-0">
                <Activity className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-slate-800 tracking-tight">Employee Movements</h2>
                <p className="text-sm text-slate-500 truncate">
                  {employee.fullName} <span className="text-slate-400">·</span> {employee.empNo}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={fetchMovements}
                disabled={loading}
                className="p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 rounded-full transition-colors disabled:opacity-40"
                title="Refresh"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <button onClick={onClose} className="p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 rounded-full transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="p-6 overflow-y-auto flex-1 bg-slate-50">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                <Loader2 className="h-8 w-8 animate-spin mb-3" />
                <p className="text-sm">Loading movement history...</p>
              </div>
            ) : movements.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="p-4 bg-slate-100 rounded-full mb-4">
                  <Activity className="h-8 w-8 text-slate-400" />
                </div>
                <p className="text-base font-semibold text-slate-700">No movements yet</p>
                <p className="text-sm text-slate-500 mt-1 mb-6">
                  This employee has no promotions, transfers or salary revisions on record.
                </p>
                <button
                  onClick={() => setShowRequestModal(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg shadow-sm hover:bg-indigo-700 transition-all"
                >
                  <Plus className="h-4 w-4" />
                  Create First Movement
                </button>
              </div>
            ) : (
              <div className="relative">
                {/* Timeline line */}
                <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-slate-200" />

                <div className="space-y-4">
                  {movements.map((m) => {
                    const typeMeta = TYPE_META[m.movementType];
                    const statusMeta = STATUS_META[m.status];
                    const TypeIcon = typeMeta.icon;
                    const StatusIcon = statusMeta.icon;

                    return (
                      <div key={m.id} className="relative pl-12">
                        {/* Timeline dot */}
                        <div className={`absolute left-0 top-3 h-8 w-8 rounded-full ${typeMeta.bg} ring-4 ring-slate-50 flex items-center justify-center`}>
                          <TypeIcon className={`h-4 w-4 ${typeMeta.color}`} />
                        </div>

                        {/* Card */}
                        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                          {/* Card header */}
                          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-sm font-bold text-slate-800">{typeMeta.label}</span>
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold ${statusMeta.bg} ${statusMeta.color}`}>
                                <StatusIcon className="h-3 w-3" />
                                {statusMeta.label}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 text-xs text-slate-500">
                              <Calendar className="h-3 w-3" />
                              Effective {formatDate(m.effectiveDate)}
                            </div>
                          </div>

                          {/* Card body */}
                          <div className="p-4 space-y-3">
                            {renderChanges(m)}

                            {m.reason && (
                              <div className="pt-2 border-t border-slate-100">
                                <p className="text-xs">
                                  <span className="font-semibold text-slate-600">Reason:</span>{' '}
                                  <span className="text-slate-700">{m.reason}</span>
                                </p>
                              </div>
                            )}

                            {m.status === 'REJECTED' && m.rejectionReason && (
                              <div className="pt-2 border-t border-slate-100">
                                <p className="text-xs">
                                  <span className="font-semibold text-red-600">Rejection:</span>{' '}
                                  <span className="text-red-700">{m.rejectionReason}</span>
                                </p>
                              </div>
                            )}

                            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                              <p className="text-xs text-slate-400">
                                Requested {formatDateTime(m.requestedAt)}
                              </p>
                              <div className="flex items-center gap-2">
                                {m.status === 'PENDING' && (
                                  <button
                                    onClick={() => handleCancel(m.id)}
                                    disabled={busyId === m.id}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-40"
                                  >
                                    {busyId === m.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Ban className="h-3 w-3" />}
                                    Cancel
                                  </button>
                                )}
                                {m.status === 'APPROVED' && (
                                  <button
                                    onClick={() => handleApply(m.id)}
                                    disabled={busyId === m.id}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors disabled:opacity-40"
                                  >
                                    {busyId === m.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
                                    Apply Now
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-200 bg-white flex justify-between gap-3 shrink-0">
            <button
              onClick={() => setShowRequestModal(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg shadow-sm hover:bg-indigo-700 transition-all"
            >
              <Plus className="h-4 w-4" />
              New Movement
            </button>
            <button
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Nested Create Modal */}
      {showRequestModal && (
        <MovementRequestModal
          employee={employee}
          branches={branches}
          departments={departments}
          designations={designations}
          grades={grades}
          onClose={() => setShowRequestModal(false)}
          onSuccess={fetchMovements}
        />
      )}
    </>
  );
}