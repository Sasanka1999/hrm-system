import { useState } from 'react';
import axiosClient from '../api/axiosClient';
import {
  X, Save, TrendingUp, TrendingDown, ArrowRightLeft, DollarSign, AlertCircle, Loader2 } from 'lucide-react';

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

type MovementType = 'PROMOTION' | 'TRANSFER' | 'DEMOTION' | 'SALARY_REVISION';

interface Props {
  employee: EmployeeContext;
  branches: Branch[];
  departments: Department[];
  designations: Designation[];
  grades: Grade[];
  onClose: () => void;
  onSuccess: () => void;
}

const labelClass = 'block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5';
const inputClass = 'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-50 disabled:text-slate-500';

const MOVEMENT_OPTIONS: {
  value: MovementType;
  label: string;
  description: string;
  icon: typeof TrendingUp;
  color: string;
}[] = [
  { value: 'PROMOTION', label: 'Promotion', description: 'Designation, grade or salary increase', icon: TrendingUp, color: 'emerald' },
  { value: 'TRANSFER', label: 'Transfer', description: 'Branch or department change', icon: ArrowRightLeft, color: 'blue' },
  { value: 'DEMOTION', label: 'Demotion', description: 'Designation, grade or salary decrease', icon: TrendingDown, color: 'orange' },
  { value: 'SALARY_REVISION', label: 'Salary Revision', description: 'Basic salary adjustment only', icon: DollarSign, color: 'indigo' },
];

const colorMap: Record<string, string> = {
  emerald: 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200',
  blue: 'border-blue-500 bg-blue-50 ring-2 ring-blue-200',
  orange: 'border-orange-500 bg-orange-50 ring-2 ring-orange-200',
  indigo: 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-200',
};

const iconColorMap: Record<string, string> = {
  emerald: 'bg-emerald-100 text-emerald-700',
  blue: 'bg-blue-100 text-blue-700',
  orange: 'bg-orange-100 text-orange-700',
  indigo: 'bg-indigo-100 text-indigo-700',
};

export default function MovementRequestModal({ employee, branches, departments, designations, grades, onClose, onSuccess }: Props) {
  const [movementType, setMovementType] = useState<MovementType>('PROMOTION');
  const [newBranchId, setNewBranchId] = useState('');
  const [newDepartmentId, setNewDepartmentId] = useState('');
  const [newDesignationId, setNewDesignationId] = useState('');
  const [newGradeId, setNewGradeId] = useState('');
  const [newBasicSalary, setNewBasicSalary] = useState('');
  const [effectiveDate, setEffectiveDate] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const today = new Date().toISOString().split('T')[0];
  const filteredBranches = branches.filter(b => b.companyId === employee.companyId);
  const filteredDepartments = departments.filter(d => d.companyId === employee.companyId);
  const filteredDesignations = designations.filter(d => d.companyId === employee.companyId);
  const filteredGrades = grades.filter(g => g.companyId === employee.companyId);

  const showTransferFields = movementType === 'TRANSFER';
  const showPromotionFields = movementType === 'PROMOTION' || movementType === 'DEMOTION';
  const showSalaryField = movementType === 'SALARY_REVISION' || movementType === 'PROMOTION' || movementType === 'DEMOTION';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveDate) { alert('Effective date is required'); return; }
    if (!reason.trim()) { alert('Reason is required'); return; }

    const payload: any = {
      movementType,
      newBranchId: newBranchId ? Number(newBranchId) : null,
      newDepartmentId: newDepartmentId ? Number(newDepartmentId) : null,
      newDesignationId: newDesignationId ? Number(newDesignationId) : null,
      newGradeId: newGradeId ? Number(newGradeId) : null,
      newBasicSalary: newBasicSalary ? Number(newBasicSalary) : null,
      effectiveDate,
      reason: reason.trim(),
      notes: notes.trim() || null,
    };

    // Client-side validation mirroring backend
    if (movementType === 'PROMOTION' || movementType === 'DEMOTION') {
      if (!payload.newDesignationId && !payload.newGradeId && !payload.newBasicSalary) {
        alert('Promotion/Demotion requires at least one change: designation, grade, or salary.');
        return;
      }
    }
    if (movementType === 'TRANSFER') {
      if (!payload.newBranchId && !payload.newDepartmentId) {
        alert('Transfer requires a new branch or department.');
        return;
      }
    }
    if (movementType === 'SALARY_REVISION') {
      if (!payload.newBasicSalary || payload.newBasicSalary <= 0) {
        alert('Salary revision requires a valid new basic salary.');
        return;
      }
    }

    setSaving(true);
    try {
      await axiosClient.post(`/employees/${employee.id}/movements`, payload);
      onSuccess();
      onClose();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to create movement request');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-2 sm:p-6 overflow-hidden">
      <div className="flex flex-col w-full max-w-3xl max-h-[95vh] bg-slate-50 rounded-2xl shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 bg-white border-b border-slate-200 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-slate-800 tracking-tight">New Employee Movement</h2>
            <p className="text-sm text-slate-500 mt-1">
              {employee.fullName} <span className="text-slate-400">·</span> {employee.empNo}
            </p>
          </div>
          <button onClick={onClose} disabled={saving} className="p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 rounded-full transition-colors disabled:opacity-40">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-6 space-y-6 overflow-y-auto flex-1">

            {/* Movement Type Selector */}
            <div>
              <label className={labelClass}>Movement Type *</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                {MOVEMENT_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const isActive = movementType === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setMovementType(opt.value)}
                      className={`flex items-start gap-3 p-4 rounded-xl border text-left transition-all ${
                        isActive ? colorMap[opt.color] : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className={`p-2 rounded-lg ${isActive ? iconColorMap[opt.color] : 'bg-slate-100 text-slate-500'} shrink-0`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className={`text-sm font-semibold ${isActive ? 'text-slate-900' : 'text-slate-700'}`}>
                          {opt.label}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">{opt.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Transfer Fields */}
            {showTransferFields && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
                  <ArrowRightLeft className="h-4 w-4 text-blue-600" />
                  <h3 className="text-sm font-bold text-slate-800">Transfer Details</h3>
                </div>
                <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>New Branch</label>
                    <select value={newBranchId} onChange={e => setNewBranchId(e.target.value)} className={inputClass}>
                      <option value="">Keep current {employee.branchName ? `(${employee.branchName})` : ''}</option>
                      {filteredBranches.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>New Department</label>
                    <select value={newDepartmentId} onChange={e => setNewDepartmentId(e.target.value)} className={inputClass}>
                      <option value="">Keep current {employee.departmentName ? `(${employee.departmentName})` : ''}</option>
                      {filteredDepartments.map(d => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Promotion / Demotion Fields */}
            {showPromotionFields && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
                  {movementType === 'PROMOTION' ? <TrendingUp className="h-4 w-4 text-emerald-600" /> : <TrendingDown className="h-4 w-4 text-orange-600" />}
                  <h3 className="text-sm font-bold text-slate-800">
                    {movementType === 'PROMOTION' ? 'Promotion' : 'Demotion'} Details
                  </h3>
                </div>
                <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>New Designation</label>
                    <select value={newDesignationId} onChange={e => setNewDesignationId(e.target.value)} className={inputClass}>
                      <option value="">Keep current {employee.designationName ? `(${employee.designationName})` : ''}</option>
                      {filteredDesignations.map(d => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>New Grade</label>
                    <select value={newGradeId} onChange={e => setNewGradeId(e.target.value)} className={inputClass}>
                      <option value="">Keep current {employee.gradeName ? `(${employee.gradeName})` : ''}</option>
                      {filteredGrades.map(g => (
                        <option key={g.id} value={g.id}>{g.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Salary Field */}
            {showSalaryField && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-indigo-600" />
                  <h3 className="text-sm font-bold text-slate-800">Salary Adjustment</h3>
                </div>
                <div className="p-5">
                  <label className={labelClass}>
                    New Basic Salary (LKR) {movementType === 'SALARY_REVISION' && <span className="text-red-500">*</span>}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newBasicSalary}
                    onChange={e => setNewBasicSalary(e.target.value)}
                    className={inputClass}
                    placeholder="e.g. 75000.00"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    {movementType === 'SALARY_REVISION'
                      ? 'This will update the employee\'s basic salary on the effective date.'
                      : 'Optional — leave blank to keep the current salary unchanged.'}
                  </p>
                </div>
              </div>
            )}

            {/* Common Fields */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-800">Effective Date & Reason</h3>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className={labelClass}>Effective Date *</label>
                  <input
                    type="date"
                    required
                    min={today}
                    value={effectiveDate}
                    onChange={e => setEffectiveDate(e.target.value)}
                    className={inputClass}
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    When approved, this change will be automatically applied on this date.
                  </p>
                </div>
                <div>
                  <label className={labelClass}>Reason *</label>
                  <input
                    type="text"
                    required
                    value={reason}
                    onChange={e => setReason(e.target.value)}
                    className={inputClass}
                    placeholder="e.g. Annual performance review"
                  />
                </div>
                <div>
                  <label className={labelClass}>Notes</label>
                  <textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    rows={3}
                    className={inputClass}
                    placeholder="Additional details (optional)"
                  />
                </div>
              </div>
            </div>

          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-200 bg-white flex justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg shadow-sm hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? 'Submitting...' : 'Submit Movement Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}