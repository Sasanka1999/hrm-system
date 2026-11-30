import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  Activity, TrendingUp, TrendingDown, ArrowRightLeft, DollarSign,
  CheckCircle2, XCircle, Clock, Loader2, X, Ban, RefreshCw,
  Inbox, Sparkles,
} from 'lucide-react';

interface Movement {
  id: number;
  employeeId: number;
  employeeName: string;
  empNo: string;
  companyId: number;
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
  rejectionReason: string | null;
  requestedAt: string | null;
  createdAt: string;
}

const TYPE_META: Record<string, { label: string; icon: typeof TrendingUp; color: string; bg: string }> = {
  PROMOTION: { label: 'Promotion', icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-100' },
  TRANSFER: { label: 'Transfer', icon: ArrowRightLeft, color: 'text-blue-600', bg: 'bg-blue-100' },
  DEMOTION: { label: 'Demotion', icon: TrendingDown, color: 'text-orange-600', bg: 'bg-orange-100' },
  SALARY_REVISION: { label: 'Salary Revision', icon: DollarSign, color: 'text-indigo-600', bg: 'bg-indigo-100' },
};

const STATUS_META: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  PENDING: { label: 'Pending', color: 'text-amber-700', bg: 'bg-amber-100', dot: 'bg-amber-500' },
  APPROVED: { label: 'Approved', color: 'text-blue-700', bg: 'bg-blue-100', dot: 'bg-blue-500' },
  APPLIED: { label: 'Applied', color: 'text-emerald-700', bg: 'bg-emerald-100', dot: 'bg-emerald-500' },
  REJECTED: { label: 'Rejected', color: 'text-red-700', bg: 'bg-red-100', dot: 'bg-red-500' },
  CANCELLED: { label: 'Cancelled', color: 'text-slate-600', bg: 'bg-slate-100', dot: 'bg-slate-400' },
};

type Tab = 'PENDING' | 'APPROVED' | 'APPLIED' | 'REJECTED' | 'ALL';

export default function MovementApprovals() {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('PENDING');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const fetchAll = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/movements');
      setMovements(res.data);
    } catch (err) {
      console.error(err);
      alert('Failed to load movements');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const handleApprove = async (id: number) => {
    if (!window.confirm('Approve this movement request?')) return;
    setBusyId(id);
    try {
      await axiosClient.put(`/movements/${id}/approve`);
      fetchAll();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to approve');
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectSubmit = async () => {
    if (!rejectingId) return;
    if (!rejectReason.trim()) { alert('Rejection reason is required'); return; }
    setBusyId(rejectingId);
    try {
      await axiosClient.put(`/movements/${rejectingId}/reject`, { reason: rejectReason.trim() });
      setRejectingId(null);
      setRejectReason('');
      fetchAll();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to reject');
    } finally {
      setBusyId(null);
    }
  };

  const filtered = movements.filter(m => tab === 'ALL' || m.status === tab);

  const counts = {
    PENDING: movements.filter(m => m.status === 'PENDING').length,
    APPROVED: movements.filter(m => m.status === 'APPROVED').length,
    APPLIED: movements.filter(m => m.status === 'APPLIED').length,
    REJECTED: movements.filter(m => m.status === 'REJECTED').length,
    ALL: movements.length,
  };

  const formatDate = (d: string | null) =>
    d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

  const formatLKR = (v: number | null) =>
    v === null ? null : `LKR ${v.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const renderChanges = (m: Movement) => {
    const rows: { label: string; oldVal: string | null; newVal: string | null }[] = [];
    if (m.newBranchName && m.oldBranchName !== m.newBranchName) rows.push({ label: 'Branch', oldVal: m.oldBranchName, newVal: m.newBranchName });
    if (m.newDepartmentName && m.oldDepartmentName !== m.newDepartmentName) rows.push({ label: 'Department', oldVal: m.oldDepartmentName, newVal: m.newDepartmentName });
    if (m.newDesignationName && m.oldDesignationName !== m.newDesignationName) rows.push({ label: 'Designation', oldVal: m.oldDesignationName, newVal: m.newDesignationName });
    if (m.newGradeName && m.oldGradeName !== m.newGradeName) rows.push({ label: 'Grade', oldVal: m.oldGradeName, newVal: m.newGradeName });
    if (m.newBasicSalary !== null && m.newBasicSalary !== m.oldBasicSalary) rows.push({ label: 'Basic Salary', oldVal: formatLKR(m.oldBasicSalary), newVal: formatLKR(m.newBasicSalary) });

    if (rows.length === 0) return <p className="text-xs text-slate-500 italic">No field changes recorded.</p>;

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {rows.map((r, i) => (
          <div key={i} className="flex items-start gap-2 text-xs bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
            <span className="font-semibold text-slate-600 w-24 shrink-0">{r.label}</span>
            <div className="flex items-center gap-1.5 flex-1 min-w-0">
              <span className="text-slate-500 truncate">{r.oldVal || '—'}</span>
              <span className="text-slate-400 shrink-0">→</span>
              <span className="text-slate-900 font-medium truncate">{r.newVal}</span>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const stats = [
    { key: 'PENDING' as const, label: 'Pending', value: counts.PENDING, color: 'amber', icon: Clock },
    { key: 'APPROVED' as const, label: 'Approved', value: counts.APPROVED, color: 'blue', icon: CheckCircle2 },
    { key: 'APPLIED' as const, label: 'Applied', value: counts.APPLIED, color: 'emerald', icon: Sparkles },
    { key: 'REJECTED' as const, label: 'Rejected', value: counts.REJECTED, color: 'red', icon: XCircle },
  ];

  const statColorMap: Record<string, { bg: string; text: string; ring: string }> = {
    amber: { bg: 'bg-amber-50', text: 'text-amber-600', ring: 'ring-amber-200' },
    blue: { bg: 'bg-blue-50', text: 'text-blue-600', ring: 'ring-blue-200' },
    emerald: { bg: 'bg-emerald-50', text: 'text-emerald-600', ring: 'ring-emerald-200' },
    red: { bg: 'bg-red-50', text: 'text-red-600', ring: 'ring-red-200' },
  };

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
              <Activity className="h-5 w-5" />
            </div>
            Employee Movements
          </h1>
          <p className="text-gray-500 text-sm mt-2 ml-11">
            Review and approve promotions, transfers, demotions, and salary revisions.
          </p>
        </div>
        <button
          onClick={fetchAll}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 text-sm font-medium text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors shadow-sm self-start sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((s) => {
          const Icon = s.icon;
          const c = statColorMap[s.color];
          return (
            <div
              key={s.key}
              onClick={() => setTab(s.key)}
              className={`cursor-pointer bg-white rounded-xl border border-slate-200 shadow-sm p-4 hover:shadow-md transition-shadow ${
                tab === s.key ? `ring-2 ${c.ring} border-transparent` : ''
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{s.label}</span>
                <div className={`p-1.5 rounded-lg ${c.bg} ${c.text}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="text-3xl font-bold text-slate-800">{s.value}</p>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto bg-white border border-slate-200 rounded-xl mb-6 shadow-sm">
        {(['PENDING', 'APPROVED', 'APPLIED', 'REJECTED', 'ALL'] as Tab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 min-w-[100px] px-4 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${
              tab === t
                ? 'border-indigo-600 text-indigo-600 bg-indigo-50/40'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t === 'ALL' ? 'All' : STATUS_META[t].label}
            <span className={`ml-2 px-1.5 py-0.5 rounded text-xs font-bold ${
              tab === t ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}>
              {counts[t]}
            </span>
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <Loader2 className="h-8 w-8 animate-spin mb-3" />
          <p className="text-sm">Loading movements...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-sm">
          <div className="inline-flex p-4 bg-slate-100 rounded-full mb-4">
            <Inbox className="h-8 w-8 text-slate-400" />
          </div>
          <p className="text-base font-semibold text-slate-700">
            No {tab === 'ALL' ? '' : STATUS_META[tab].label.toLowerCase()} movements
          </p>
          <p className="text-sm text-slate-500 mt-1">
            {tab === 'PENDING'
              ? 'All caught up! No pending movements to review.'
              : 'Nothing to show in this category.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((m) => {
            const typeMeta = TYPE_META[m.movementType];
            const statusMeta = STATUS_META[m.status];
            const TypeIcon = typeMeta.icon;

            return (
              <div key={m.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between px-5 py-3 border-b border-slate-100 gap-2 bg-gradient-to-r from-slate-50/50 to-white">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`p-2 rounded-lg ${typeMeta.bg} shrink-0`}>
                      <TypeIcon className={`h-4 w-4 ${typeMeta.color}`} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-800">{m.employeeName}</span>
                        <span className="text-xs text-slate-500">({m.empNo})</span>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold ${statusMeta.bg} ${statusMeta.color}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
                          {statusMeta.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {typeMeta.label} · Effective {formatDate(m.effectiveDate)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-5 space-y-3">
                  {renderChanges(m)}

                  {m.reason && (
                    <div className="pt-3 border-t border-slate-100">
                      <p className="text-xs">
                        <span className="font-semibold text-slate-600">Reason:</span>{' '}
                        <span className="text-slate-700">{m.reason}</span>
                      </p>
                    </div>
                  )}

                  {m.status === 'REJECTED' && m.rejectionReason && (
                    <div className="pt-3 border-t border-slate-100">
                      <p className="text-xs">
                        <span className="font-semibold text-red-600">Rejection:</span>{' '}
                        <span className="text-red-700">{m.rejectionReason}</span>
                      </p>
                    </div>
                  )}

                  {m.status === 'PENDING' && (
                    <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                      <button
                        onClick={() => { setRejectingId(m.id); setRejectReason(''); }}
                        disabled={busyId === m.id}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-40"
                      >
                        <XCircle className="h-4 w-4" />
                        Reject
                      </button>
                      <button
                        onClick={() => handleApprove(m.id)}
                        disabled={busyId === m.id}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors disabled:opacity-40 shadow-sm"
                      >
                        {busyId === m.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                        Approve
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reject Modal */}
      {rejectingId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="text-lg font-bold text-slate-800">Reject Movement</h3>
              <button onClick={() => setRejectingId(null)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6">
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
                Rejection Reason *
              </label>
              <textarea
                autoFocus
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                rows={4}
                className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="Explain why this movement is being rejected..."
              />
            </div>
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                onClick={() => setRejectingId(null)}
                className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectSubmit}
                disabled={busyId === rejectingId}
                className="inline-flex items-center gap-2 px-5 py-2 bg-red-600 text-white text-sm font-semibold rounded-lg hover:bg-red-700 disabled:opacity-50 shadow-sm"
              >
                {busyId === rejectingId ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ban className="h-4 w-4" />}
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}