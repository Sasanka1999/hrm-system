import React, { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  PlayCircle, FileText, CheckCircle2, Clock, AlertCircle,
  Loader2, DollarSign, ListFilter, X, Eye, Users, CheckSquare
} from 'lucide-react';

interface Company { id: number; name: string; }
interface PayrollRun {
  id: number;
  companyId: number;
  companyName: string;
  periodYear: number;
  periodMonth: number;
  status: string;
  totalGross: number;
  totalDeductions: number;
  totalNet: number;
  totalEmployees: number;
  generatedBy: string;
  generatedAt: string;
  runForPaymentDay?: number;
}

interface AllowanceDetail {
  name: string;
  amount: number;
  paymentDay: number;
}

interface DeductionDetail {
  name: string;
  amount: number;
}

interface PreviewData {
  employeeId: number;
  empNo: string;
  employeeName: string;
  basicSalary: number;
  allowances: number;
  overtimeAmount: number;
  bonus: number;
  manualDeductions: number;
  grossSalary: number;
  totalDeductions: number;
  netPay: number;
  isSalaryOnHold: boolean;
  allowanceDetails: AllowanceDetail[];
  deductionDetails: DeductionDetail[];
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function PayrollManagement() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [periodYear, setPeriodYear] = useState(new Date().getFullYear());
  const [periodMonth, setPeriodMonth] = useState(new Date().getMonth() + 1);
  const [notes, setNotes] = useState('');
  
  const [runForPaymentDay, setRunForPaymentDay] = useState(0);
  
  const [applyLate, setApplyLate] = useState(true);
  const [applyAbsent, setApplyAbsent] = useState(true);
  const [applyOof, setApplyOof] = useState(true);

  const [previewData, setPreviewData] = useState<PreviewData[]>([]);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [selectedEmployees, setSelectedEmployees] = useState<number[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [compRes, runsRes] = await Promise.all([
        axiosClient.get('/organization/companies'),
        axiosClient.get('/payroll/runs')
      ]);
      setCompanies(compRes.data.filter((c: any) => !c.deleted));
      setRuns(runsRes.data);
    } catch (err) {
      console.error(err);
      alert('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const loadPreview = async () => {
    if (!selectedCompanyId) return alert('Please select a company');
    setLoadingPreview(true);
    setShowPreview(true);
    setSelectedEmployees([]);
    try {
      const res = await axiosClient.get('/payroll/runs/preview', {
        params: {
          companyId: Number(selectedCompanyId),
          year: periodYear,
          month: periodMonth,
          runForPaymentDay,
          applyLateDeductions: applyLate,
          applyAbsentDeductions: applyAbsent,
          applyOofDeductions: applyOof
        }
      });
      setPreviewData(res.data);
      setSelectedEmployees(res.data.map((d: PreviewData) => d.employeeId));
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to load preview');
      setShowPreview(false);
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleGenerateAll = async () => {
    if (!selectedCompanyId) return alert('Please select a company');
    if (previewData.length === 0) return alert('No employees to generate payroll for');

    setGenerating(true);
    try {
      const payloadData = previewData.map(d => ({
        employeeId: d.employeeId,
        basicSalary: runForPaymentDay === 0 ? d.basicSalary : 0,
        allowances: d.allowances,
        overtimeAmount: d.overtimeAmount,
        bonus: d.bonus,
        manualDeductions: d.manualDeductions,
        isSalaryOnHold: d.isSalaryOnHold
      }));

      await axiosClient.post('/payroll/runs/generate', {
        companyId: Number(selectedCompanyId),
        periodYear,
        periodMonth,
        notes,
        runForPaymentDay,
        applyLateDeductions: applyLate,
        applyAbsentDeductions: applyAbsent,
        applyOofDeductions: applyOof,
        payrollData: payloadData
      });
      alert('Payroll generated successfully!');
      setIsModalOpen(false);
      setShowPreview(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Generation failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateSelected = async () => {
    if (selectedEmployees.length === 0) return alert('Please select at least one employee');

    setGenerating(true);
    try {
      await axiosClient.post('/payroll/runs/generate-selected', {
        companyId: Number(selectedCompanyId),
        periodYear,
        periodMonth,
        runForPaymentDay,
        applyLateDeductions: applyLate,
        applyAbsentDeductions: applyAbsent,
        applyOofDeductions: applyOof,
        employeeIds: selectedEmployees
      });
      alert('Payroll generated for selected employees!');
      setIsModalOpen(false);
      setShowPreview(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Generation failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleApprove = async (id: number) => {
    if (!confirm('Are you sure you want to approve this payroll?')) return;
    try {
      await axiosClient.put(`/payroll/runs/${id}/approve`);
      fetchData();
    } catch (err: any) {
      alert('Approval failed');
    }
  };

  const handleMarkPaid = async (id: number) => {
    if (!confirm('Mark this payroll as PAID?')) return;
    try {
      await axiosClient.put(`/payroll/runs/${id}/mark-paid`);
      fetchData();
    } catch (err: any) {
      alert('Mark as paid failed');
    }
  };

  const downloadExcel = async (runId: number, type: 'ot' | 'late' | 'absent' | 'oof') => {
    try {
      const response = await axiosClient.get(`/payroll/runs/${runId}/${type}-excel`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${type.toUpperCase()}_Report_${runId}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert('Failed to download report');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'DRAFT': return <span className="bg-yellow-100 text-yellow-800 text-xs font-bold px-2.5 py-1 rounded-md flex items-center gap-1"><Clock className="w-3 h-3" /> DRAFT</span>;
      case 'APPROVED': return <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2.5 py-1 rounded-md flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> APPROVED</span>;
      case 'PAID': return <span className="bg-green-100 text-green-800 text-xs font-bold px-2.5 py-1 rounded-md flex items-center gap-1"><DollarSign className="w-3 h-3" /> PAID</span>;
      default: return null;
    }
  };

  const getRunTypeLabel = (runDay?: number) => {
    if (runDay === 0) return 'Full Payroll';
    return `Allowance (${runDay}th)`;
  };

  const toggleEmployee = (empId: number) => {
    setSelectedEmployees(prev =>
      prev.includes(empId)
        ? prev.filter(id => id !== empId)
        : [...prev, empId]
    );
  };

  const toggleAll = () => {
    if (selectedEmployees.length === previewData.length) {
      setSelectedEmployees([]);
    } else {
      setSelectedEmployees(previewData.map(d => d.employeeId));
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-indigo-600" />
            Payroll Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">Generate, review, and finalize monthly payrolls.</p>
        </div>
        <button
          onClick={() => { setIsModalOpen(true); setShowPreview(false); setPreviewData([]); }}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg font-semibold flex items-center gap-2 transition-colors shadow-sm"
        >
          <PlayCircle className="w-5 h-5" /> Generate Payroll
        </button>
      </div>

      {/* Payroll Runs List */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="p-4">Period</th>
                <th className="p-4">Company</th>
                <th className="p-4">Run Type</th>
                <th className="p-4">Employees</th>
                <th className="p-4">Total Net Pay</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-center">Reports</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={8} className="p-8 text-center text-slate-500"><Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" /> Loading...</td></tr>
              ) : runs.length === 0 ? (
                <tr><td colSpan={8} className="p-8 text-center text-slate-500">No payroll runs found.</td></tr>
              ) : (
                runs.map((run) => (
                  <tr key={run.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 font-medium text-slate-800">
                      {MONTHS[run.periodMonth - 1]} {run.periodYear}
                    </td>
                    <td className="p-4">{run.companyName}</td>
                    <td className="p-4">
                      <span className={`text-xs font-bold px-2 py-1 rounded-md ${run.runForPaymentDay === 0 ? 'bg-indigo-100 text-indigo-800' : 'bg-amber-100 text-amber-800'}`}>
                        {getRunTypeLabel(run.runForPaymentDay)}
                      </span>
                    </td>
                    <td className="p-4">{run.totalEmployees}</td>
                    <td className="p-4 font-bold text-slate-700">LKR {run.totalNet?.toLocaleString()}</td>
                    <td className="p-4">{getStatusBadge(run.status)}</td>
                    
                    <td className="p-4 text-center">
                      <div className="flex justify-center gap-2">
                        <button title="OT Report" onClick={() => downloadExcel(run.id, 'ot')} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors border border-blue-200">
                          <FileText className="w-4 h-4" />
                        </button>
                        <button title="Late Report" onClick={() => downloadExcel(run.id, 'late')} className="p-1.5 text-orange-600 hover:bg-orange-50 rounded-md transition-colors border border-orange-200">
                          <FileText className="w-4 h-4" />
                        </button>
                        <button title="Absent Report" onClick={() => downloadExcel(run.id, 'absent')} className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors border border-red-200">
                          <FileText className="w-4 h-4" />
                        </button>
                        <button title="OOF Report" onClick={() => downloadExcel(run.id, 'oof')} className="p-1.5 text-purple-600 hover:bg-purple-50 rounded-md transition-colors border border-purple-200">
                          <FileText className="w-4 h-4" />
                        </button>
                      </div>
                    </td>

                    <td className="p-4 text-right">
                      {run.status === 'DRAFT' && (
                        <button onClick={() => handleApprove(run.id)} className="text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded-md transition-colors">
                          Approve
                        </button>
                      )}
                      {run.status === 'APPROVED' && (
                        <button onClick={() => handleMarkPaid(run.id)} className="text-xs font-bold text-white bg-green-600 hover:bg-green-700 px-3 py-1.5 rounded-md transition-colors">
                          Mark as Paid
                        </button>
                      )}
                      {run.status === 'PAID' && (
                        <span className="text-xs font-semibold text-slate-400">Completed</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Generate Payroll Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-6xl my-8 overflow-hidden">
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <PlayCircle className="w-5 h-5 text-indigo-600" /> Generate Payroll
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Company *</label>
                  <select required value={selectedCompanyId} onChange={e => { setSelectedCompanyId(e.target.value); setShowPreview(false); }} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-indigo-500">
                    <option value="">-- Select Company --</option>
                    {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Year *</label>
                  <input type="number" required value={periodYear} onChange={e => { setPeriodYear(Number(e.target.value)); setShowPreview(false); }} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Month *</label>
                  <select value={periodMonth} onChange={e => { setPeriodMonth(Number(e.target.value)); setShowPreview(false); }} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-indigo-500">
                    {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Run Type *</label>
                  <select value={runForPaymentDay} onChange={e => { setRunForPaymentDay(Number(e.target.value)); setShowPreview(false); }} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-indigo-500">
                    <option value={0}>Full Payroll (Basic + Allowances + Deductions)</option>
                    <option value={5}>Allowance Only (5th)</option>
                    <option value={10}>Allowance Only (10th)</option>
                    <option value={15}>Allowance Only (15th)</option>
                    <option value={20}>Allowance Only (20th)</option>
                    <option value={25}>Allowance Only (25th)</option>
                    <option value={30}>Allowance Only (30th)</option>
                  </select>
                </div>
              </div>

              {runForPaymentDay > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-800">
                    <strong>Allowance Only Run ({runForPaymentDay}th):</strong> Only custom allowances scheduled for the {runForPaymentDay}th will be paid. Basic salary, EPF, loans and other deductions will NOT be applied.
                  </p>
                </div>
              )}

              {runForPaymentDay === 0 && (
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-3">
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <ListFilter className="w-4 h-4" /> Deduction Settings for this Month
                  </h3>
                  <p className="text-[10px] text-slate-500">Select which deductions should be applied. Disabled for Allowance Runs.</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <label className="flex items-center gap-3 cursor-pointer bg-white p-3 rounded-md border border-slate-200">
                      <input type="checkbox" checked={applyLate} onChange={e => setApplyLate(e.target.checked)} className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500" />
                      <span className="text-sm font-medium text-slate-700">Apply Late Deductions</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer bg-white p-3 rounded-md border border-slate-200">
                      <input type="checkbox" checked={applyAbsent} onChange={e => setApplyAbsent(e.target.checked)} className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500" />
                      <span className="text-sm font-medium text-slate-700">Apply Absent Deductions</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer bg-white p-3 rounded-md border border-slate-200">
                      <input type="checkbox" checked={applyOof} onChange={e => setApplyOof(e.target.checked)} className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500" />
                      <span className="text-sm font-medium text-slate-700">Apply Out-of-Fence (OOF)</span>
                    </label>
                  </div>
                </div>
              )}

              <div className="pt-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">Notes (Optional)</label>
                <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-indigo-500" placeholder="Any special remarks..." />
              </div>

              <div className="flex justify-start pt-2">
                <button
                  type="button"
                  onClick={loadPreview}
                  disabled={loadingPreview || !selectedCompanyId}
                  className="bg-slate-800 hover:bg-slate-900 text-white px-5 py-2.5 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                  {loadingPreview ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />}
                  {loadingPreview ? 'Loading...' : 'Load Preview Data'}
                </button>
              </div>

              {showPreview && (
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2 border-b border-slate-200 flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-800">Preview ({previewData.length} employees)</h4>
                    <button
                      type="button"
                      onClick={toggleAll}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                    >
                      <CheckSquare className="w-3.5 h-3.5" />
                      {selectedEmployees.length === previewData.length ? 'Deselect All' : 'Select All'}
                    </button>
                  </div>
                  {loadingPreview ? (
                    <div className="p-8 text-center text-slate-500"><Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" /> Loading...</div>
                  ) : previewData.length === 0 ? (
                    <div className="p-8 text-center text-slate-500">No employees to preview for this selection.</div>
                  ) : (
                    <div className="max-h-96 overflow-y-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-white border-b border-slate-200 sticky top-0 text-slate-600 font-semibold">
                          <tr>
                            <th className="p-2 w-10"></th>
                            <th className="p-2">Emp No</th>
                            <th className="p-2">Name</th>
                            <th className="p-2 text-right">Basic</th>
                            <th className="p-2 text-right">Allowances</th>
                            <th className="p-2 text-right">OT</th>
                            <th className="p-2 text-right">Gross</th>
                            <th className="p-2 text-right">Deductions</th>
                            <th className="p-2 text-right">Net Pay</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {previewData.map((d) => (
                            <tr key={d.employeeId} className="hover:bg-slate-50">
                              <td className="p-2 text-center">
                                <input
                                  type="checkbox"
                                  checked={selectedEmployees.includes(d.employeeId)}
                                  onChange={() => toggleEmployee(d.employeeId)}
                                  className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                                />
                              </td>
                              <td className="p-2 font-mono text-slate-600">{d.empNo}</td>
                              <td className="p-2 text-slate-800">{d.employeeName}</td>
                              <td className="p-2 text-right text-slate-600">{d.basicSalary.toLocaleString()}</td>
                              <td className="p-2 text-right text-slate-600">{d.allowances.toLocaleString()}</td>
                              <td className="p-2 text-right text-slate-600">{d.overtimeAmount.toLocaleString()}</td>
                              <td className="p-2 text-right font-semibold text-slate-800">{d.grossSalary.toLocaleString()}</td>
                              <td className="p-2 text-right text-red-600">{d.totalDeductions.toLocaleString()}</td>
                              <td className="p-2 text-right font-bold text-emerald-700">{d.netPay.toLocaleString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-between items-center pt-4 border-t border-slate-100">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium transition-colors">Cancel</button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleGenerateSelected}
                    disabled={generating || selectedEmployees.length === 0}
                    className="bg-emerald-500 hover:bg-emerald-600 text-white px-5 py-2.5 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors disabled:opacity-50 shadow-sm"
                  >
                    <Users className="w-4 h-4" />
                    Generate for Selected ({selectedEmployees.length})
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerateAll}
                    disabled={generating || previewData.length === 0}
                    className="bg-indigo-500 hover:bg-indigo-600 text-white px-5 py-2.5 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors disabled:opacity-50 shadow-sm"
                  >
                    {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlayCircle className="w-4 h-4" />}
                    Generate All
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}