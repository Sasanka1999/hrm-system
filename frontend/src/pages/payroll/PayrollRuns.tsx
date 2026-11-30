import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  Play, Calendar, DollarSign, Users, CheckCircle2, Clock, FileText, Eye, X, RefreshCw, Wallet, Trash2, Download, ShieldCheck, Loader2, ArrowLeft, Check, Edit2, ListFilter, Receipt, ChevronRight, Lock, Square, CheckSquare, Unlock, Filter, Building2 } from 'lucide-react';

// ==========================================
// INTERFACES
// ==========================================
interface PayrollRun {
  id: number;
  companyId: number;
  companyName: string;
  periodYear: number;
  periodMonth: number;
  status: string;
  employeeCount: number;
  totalGross: number;
  totalDeductions: number;
  totalNet: number;
  generatedAt: string;
  paidAt: string | null;
  runForPaymentDay: number; // 🆕 Backend එකෙන් එන එක අනිවාර්යයි
}

interface Company { id: number; name: string; }

interface AllowanceDetail { name: string; amount: number; paymentDay: number; }
interface DeductionDetail { name: string; amount: number; }

interface PayrollPreview {
  employeeId: number;
  structureId?: number;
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
  allowanceDetails?: AllowanceDetail[];
  deductionDetails?: DeductionDetail[];
}

interface Payslip {
  id: number;
  empNo: string;
  employeeName: string;
  designation: string;
  department: string;
  netPay: number;
  paid: boolean;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

const fmt = (n: number | undefined | null) =>
  n == null ? '0.00' : Number(n).toLocaleString('en-LK', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });

const labelClass = "block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5";
const inputClass = "block w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 font-medium shadow-sm transition-all focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10";
const tableInputClass = "w-24 text-right rounded-md border border-slate-300 px-2 py-1 text-sm font-mono focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:opacity-50 disabled:bg-slate-100";

export default function PayrollRuns() {
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filter States
  const [filterYear, setFilterYear] = useState<number>(new Date().getFullYear());
  const [filterCompanyId, setFilterCompanyId] = useState<string>('ALL');
  const [filterRunType, setFilterRunType] = useState<string>('ALL'); // 🆕 Run Type Filter

  // Modals State
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [isPayslipsModalOpen, setIsPayslipsModalOpen] = useState(false);
  
  // Generate Form State
  const [genCompanyId, setGenCompanyId] = useState<string>('');
  const [genYear, setGenYear] = useState(new Date().getFullYear());
  const [genMonth, setGenMonth] = useState(new Date().getMonth() + 1);
  const [genRunDay, setGenRunDay] = useState<number>(0); 
  const [previewData, setPreviewData] = useState<PayrollPreview[]>([]);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [generating, setGenerating] = useState(false);

  // Selected Employees State
  const [selectedEmpIds, setSelectedEmpIds] = useState<number[]>([]);
  const [removingHoldId, setRemovingHoldId] = useState<number | null>(null);

  // Breakdown Modal State
  const [selectedEmpDetails, setSelectedEmpDetails] = useState<PayrollPreview | null>(null);

  // Deduction Toggles State
  const [applyLate, setApplyLate] = useState(true);
  const [applyAbsent, setApplyAbsent] = useState(true);
  const [applyOof, setApplyOof] = useState(true);

  // Payslips State
  const [selectedRunId, setSelectedRunId] = useState<number | null>(null);
  const [runPayslips, setRunPayslips] = useState<Payslip[]>([]);
  const [loadingPayslips, setLoadingPayslips] = useState(false);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  // ==========================================
  // FETCHING DATA
  // ==========================================
  const fetchRuns = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/payroll/runs');
      setRuns(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCompanies = async () => {
    try {
      const res = await axiosClient.get('/organization/companies');
      setCompanies(res.data);
      if (res.data.length > 0) setGenCompanyId(String(res.data[0].id));
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchRuns();
    fetchCompanies();
  }, []);

  // ==========================================
  // ACTIONS
  // ==========================================
  const handlePreview = async () => {
    if (!genCompanyId) return alert('Please select a company.');
    setLoadingPreview(true);
    setPreviewData([]);
    setSelectedEmpIds([]); 
    try {
      let url = `/payroll/preview?companyId=${genCompanyId}&year=${genYear}&month=${genMonth}&applyLateDeductions=${applyLate}&applyAbsentDeductions=${applyAbsent}&applyOofDeductions=${applyOof}`;
      if (genRunDay > 0) {
        url += `&runForPaymentDay=${genRunDay}`;
      }
      
      const res = await axiosClient.get(url);
      setPreviewData(res.data);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to load preview.');
    } finally {
      setLoadingPreview(false);
    }
  };

  const handlePreviewChange = (index: number, field: keyof PayrollPreview, value: number) => {
    if (genRunDay > 0) return; 
    const updated = [...previewData];
    const row = updated[index];
    (row as any)[field] = value;
    const gross = Number(row.basicSalary) + Number(row.allowances) + Number(row.overtimeAmount) + Number(row.bonus);
    row.grossSalary = gross;
    const netPay = gross - Number(row.totalDeductions); 
    row.netPay = netPay;
    setPreviewData(updated);
  };

  const handleRemoveHold = async (e: React.MouseEvent, empId: number, structureId?: number) => {
    e.stopPropagation();
    if (!structureId) return alert('Structure ID not found. Please check backend.');
    
    if (!window.confirm("Are you sure you want to remove the salary hold for this employee?")) return;

    setRemovingHoldId(empId);
    try {
      await axiosClient.put(`/payroll/salary-structure/${structureId}/remove-hold`);
      setPreviewData(prev => prev.map(p => 
        p.employeeId === empId ? { ...p, isSalaryOnHold: false } : p
      ));
      alert("Salary hold removed successfully!");
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to remove hold.');
    } finally {
      setRemovingHoldId(null);
    }
  };

  const toggleSelection = (e: React.MouseEvent, empId: number) => {
    e.stopPropagation();
    setSelectedEmpIds(prev => 
      prev.includes(empId) ? prev.filter(id => id !== empId) : [...prev, empId]
    );
  };

  const toggleSelectAll = () => {
    const validEmployees = previewData.filter(p => !p.isSalaryOnHold).map(p => p.employeeId);
    if (selectedEmpIds.length === validEmployees.length) {
      setSelectedEmpIds([]);
    } else {
      setSelectedEmpIds(validEmployees);
    }
  };

  const handleGenerate = async () => {
    if (!genCompanyId) return alert('Please select a company.');
    setGenerating(true);
    try {
      await axiosClient.post('/payroll/runs/generate', {
        companyId: Number(genCompanyId),
        periodYear: genYear,
        periodMonth: genMonth,
        notes: "Generated via System",
        payrollData: previewData,
        applyLateDeductions: genRunDay > 0 ? false : applyLate,
        applyAbsentDeductions: genRunDay > 0 ? false : applyAbsent,
        applyOofDeductions: genRunDay > 0 ? false : applyOof,
        runForPaymentDay: genRunDay
      });
      setIsGenerateModalOpen(false);
      setPreviewData([]);
      setSelectedEmpIds([]);
      fetchRuns();
      alert('Payroll generated successfully!');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to generate payroll.');
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateSelected = async () => {
    if (!genCompanyId) return alert('Please select a company.');
    if (selectedEmpIds.length === 0) return alert('Please select at least one employee.');

    if (!window.confirm(`Are you sure you want to run payroll for ${selectedEmpIds.length} selected employees?`)) return;

    setGenerating(true);
    try {
      await axiosClient.post('/payroll/runs/generate-selected', {
        companyId: Number(genCompanyId),
        periodYear: genYear,
        periodMonth: genMonth,
        notes: "Supplemental Run (Selected)",
        employeeIds: selectedEmpIds,
        applyLateDeductions: genRunDay > 0 ? false : applyLate,
        applyAbsentDeductions: genRunDay > 0 ? false : applyAbsent,
        applyOofDeductions: genRunDay > 0 ? false : applyOof,
        runForPaymentDay: genRunDay
      });
      setIsGenerateModalOpen(false);
      setPreviewData([]);
      setSelectedEmpIds([]);
      fetchRuns();
      alert('Payroll generated for selected employees successfully!');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to generate selected payroll.');
    } finally {
      setGenerating(false);
    }
  };

  const handleApprove = async (id: number) => {
    if (!window.confirm("Are you sure you want to approve this payroll run?")) return;
    try {
      await axiosClient.put(`/payroll/runs/${id}/approve`);
      fetchRuns();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to approve.');
    }
  };

  const handleMarkPaid = async (id: number) => {
    if (!window.confirm("Are you sure you want to mark this payroll as PAID?")) return;
    try {
      await axiosClient.put(`/payroll/runs/${id}/mark-paid`);
      fetchRuns();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to mark as paid.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this payroll run? This will delete all associated payslips.")) return;
    try {
      await axiosClient.delete(`/payroll/runs/${id}`);
      fetchRuns();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete.');
    }
  };

  const downloadFile = async (id: number, type: 'bank-file' | 'epf-excel' | 'etf-excel' | 'welfare-excel' | 'ot-excel' | 'late-excel' | 'absent-excel' | 'oof-excel') => {
    try {
      const res = await axiosClient.get(`/payroll/runs/${id}/${type}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${type}_${id}.xlsx`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err: any) {
      console.error("Download Error:", err);
      if (err.response?.data instanceof Blob) {
        const text = await err.response.data.text();
        try {
          const json = JSON.parse(text);
          alert(`Backend Error: ${json.message || text}`);
        } catch (e) {
          alert(`Backend Error: ${text}`);
        }
      } else {
        alert(err.response?.data?.message || 'Failed to download file.');
      }
    }
  };

  const openPayslips = async (id: number) => {
    setSelectedRunId(id);
    setIsPayslipsModalOpen(true);
    setLoadingPayslips(true);
    try {
      const res = await axiosClient.get(`/payroll/runs/${id}/payslips`);
      setRunPayslips(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingPayslips(false);
    }
  };

  const downloadPdf = async (payslipId: number, empNo: string) => {
    setDownloadingId(payslipId);
    try {
      const res = await axiosClient.get(`/payroll/payslips/${payslipId}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Payslip_${empNo}.pdf`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      alert('Failed to download PDF.');
    } finally {
      setDownloadingId(null);
    }
  };

  // Filter Runs by Year, Company and Run Type
  const filteredRuns = runs.filter(r => {
    const matchYear = r.periodYear === filterYear;
    const matchCompany = filterCompanyId === 'ALL' || r.companyId === Number(filterCompanyId);
    const matchRunType = filterRunType === 'ALL' || (r.runForPaymentDay || 0) === Number(filterRunType);
    return matchYear && matchCompany && matchRunType;
  });

  // ==========================================
  // UI RENDER
  // ==========================================
  return (
    <div className="max-w-[1400px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-4 mt-2">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-lg shadow-indigo-600/30">
              <Wallet className="h-6 w-6" />
            </div>
            Payroll Runs
          </h1>
          <p className="text-slate-500 text-sm mt-2 ml-[3.5rem] font-medium">
            Generate, review, and manage monthly payroll for your organization.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          
          {/* Company Filter Dropdown */}
          <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-sm">
            <Building2 className="h-4 w-4 text-slate-400" />
            <select 
              value={filterCompanyId} 
              onChange={e => setFilterCompanyId(e.target.value)} 
              className="bg-transparent text-slate-700 font-bold text-sm focus:outline-none cursor-pointer max-w-[150px]"
            >
              <option value="ALL">All Companies</option>
              {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          {/* 🆕 Run Type Filter Dropdown */}
          <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-sm">
            <ListFilter className="h-4 w-4 text-slate-400" />
            <select 
              value={filterRunType} 
              onChange={e => setFilterRunType(e.target.value)} 
              className="bg-transparent text-slate-700 font-bold text-sm focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Run Types</option>
              <option value="0">Main Payroll</option>
              <option value="10">Allowance (10th)</option>
              <option value="15">Allowance (15th)</option>
              <option value="25">Allowance (25th)</option>
            </select>
          </div>

          {/* Year Filter Dropdown */}
          <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-sm">
            <Filter className="h-4 w-4 text-slate-400" />
            <select 
              value={filterYear} 
              onChange={e => setFilterYear(Number(e.target.value))} 
              className="bg-transparent text-slate-700 font-bold text-sm focus:outline-none cursor-pointer"
            >
              {[2023, 2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          <button onClick={fetchRuns} className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-4 py-2.5 rounded-xl hover:bg-slate-50 transition-all shadow-sm text-sm font-semibold active:scale-95">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button onClick={() => { setIsGenerateModalOpen(true); setPreviewData([]); setSelectedEmpIds([]); }} className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl hover:bg-indigo-700 transition-all shadow-md shadow-indigo-600/20 text-sm font-semibold active:scale-95">
            <Play className="h-4 w-4" /> Generate Payroll
          </button>
        </div>
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-20 text-center shadow-sm">
          <Loader2 className="h-10 w-10 text-indigo-500 animate-spin mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-700">Loading Payroll Runs...</h3>
        </div>
      ) : filteredRuns.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-16 text-center shadow-sm">
          <div className="inline-flex p-5 bg-slate-50 rounded-full mb-5 ring-1 ring-slate-100">
            <FileText className="h-10 w-10 text-slate-400" />
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-2">No Payroll Runs Found</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto mb-6">
            No payroll runs found for the selected filters ({filterYear} - {filterCompanyId === 'ALL' ? 'All Companies' : companies.find(c => String(c.id) === filterCompanyId)?.name}).
          </p>
          <button onClick={() => setIsGenerateModalOpen(true)} className="inline-flex items-center gap-2 bg-indigo-600 text-white px-6 py-2.5 rounded-xl hover:bg-indigo-700 transition-all shadow-md font-semibold text-sm active:scale-95">
            <Play className="h-4 w-4" /> Generate First Payroll
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRuns.map(run => (
            <div key={run.id} className="bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col group">
              <div className="p-6 flex-1">
                <div className="flex justify-between items-start mb-4">
                  <div className={`p-3 rounded-xl ring-1 transition-colors ${run.runForPaymentDay > 0 ? 'bg-purple-50 text-purple-600 ring-purple-100' : 'bg-slate-50 text-slate-600 ring-slate-100 group-hover:bg-indigo-50 group-hover:text-indigo-600'}`}>
                    <Calendar className="h-6 w-6" />
                  </div>
                  {run.status === 'PAID' ? (
                    <span className="flex items-center gap-1.5 text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200/60 px-2.5 py-1 rounded-lg font-bold uppercase tracking-wide">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Paid
                    </span>
                  ) : run.status === 'APPROVED' ? (
                    <span className="flex items-center gap-1.5 text-[11px] bg-indigo-50 text-indigo-700 border border-indigo-200/60 px-2.5 py-1 rounded-lg font-bold uppercase tracking-wide">
                      <ShieldCheck className="h-3.5 w-3.5" /> Approved
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-[11px] bg-amber-50 text-amber-700 border border-amber-200/60 px-2.5 py-1 rounded-lg font-bold uppercase tracking-wide">
                      <Clock className="h-3.5 w-3.5" /> {run.status}
                    </span>
                  )}
                </div>
                
                {/* Company Name */}
                <p className="text-xs font-bold text-indigo-600 mb-1 flex items-center gap-1">
                  <Building2 className="h-3 w-3" /> {run.companyName}
                </p>

                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-extrabold text-slate-800 tracking-tight">
                    {MONTHS[run.periodMonth - 1]} {run.periodYear}
                  </h3>
                  {run.runForPaymentDay > 0 ? (
                    <span className="text-[10px] bg-purple-100 text-purple-700 px-2 py-1 rounded font-bold border border-purple-200">Allowance ({run.runForPaymentDay}th)</span>
                  ) : (
                    <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-1 rounded font-bold border border-blue-200">Main Payroll</span>
                  )}
                </div>
                
                <div className="mt-6 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500 font-medium flex items-center gap-1.5"><Users className="h-4 w-4" /> Employees</span>
                    <span className="font-bold text-slate-700">{run.employeeCount}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500 font-medium flex items-center gap-1.5"><DollarSign className="h-4 w-4" /> Total Gross</span>
                    <span className="font-semibold text-slate-700">LKR {fmt(run.totalGross)}</span>
                  </div>
                  <div className="flex justify-between text-sm pt-2 border-t border-slate-100">
                    <span className="text-slate-600 font-bold">Total Net Pay</span>
                    <span className="font-extrabold text-indigo-600">LKR {fmt(run.totalNet)}</span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50/80 px-6 py-4 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2">
                <div className="flex gap-2">
                  <button onClick={() => openPayslips(run.id)} className="text-xs font-bold text-slate-600 hover:text-indigo-600 bg-white border border-slate-200 px-3 py-1.5 rounded-lg shadow-sm transition-colors flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" /> View
                  </button>
                  <button onClick={() => handleDelete(run.id)} className="text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 border border-rose-100 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1">
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
                
                {run.status === 'DRAFT' && (
                  <button onClick={() => handleApprove(run.id)} className="text-xs font-bold bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700 transition-colors shadow-sm">
                    Approve Now
                  </button>
                )}
                {run.status === 'APPROVED' && (
                  <button onClick={() => handleMarkPaid(run.id)} className="text-xs font-bold bg-emerald-600 text-white px-3 py-1.5 rounded-lg hover:bg-emerald-700 transition-colors shadow-sm">
                    Mark as Paid
                  </button>
                )}
              </div>
              
              {/* Excel Reports Section */}
              {run.status !== 'DRAFT' && (
                <div className="bg-white px-4 py-3 border-t border-slate-100 grid grid-cols-4 gap-1">
                  <button onClick={() => downloadFile(run.id, 'bank-file')} className="text-[10px] font-bold text-slate-500 hover:text-indigo-600 flex flex-col items-center justify-center gap-1 p-1 hover:bg-slate-50 rounded-md transition-colors" title="Bank File">
                    <Download className="h-3 w-3" /> Bank
                  </button>
                  <button onClick={() => downloadFile(run.id, 'epf-excel')} className="text-[10px] font-bold text-slate-500 hover:text-indigo-600 flex flex-col items-center justify-center gap-1 p-1 hover:bg-slate-50 rounded-md transition-colors" title="EPF Report">
                    <Download className="h-3 w-3" /> EPF
                  </button>
                  <button onClick={() => downloadFile(run.id, 'etf-excel')} className="text-[10px] font-bold text-slate-500 hover:text-indigo-600 flex flex-col items-center justify-center gap-1 p-1 hover:bg-slate-50 rounded-md transition-colors" title="ETF Report">
                    <Download className="h-3 w-3" /> ETF
                  </button>
                  <button onClick={() => downloadFile(run.id, 'welfare-excel')} className="text-[10px] font-bold text-slate-500 hover:text-indigo-600 flex flex-col items-center justify-center gap-1 p-1 hover:bg-slate-50 rounded-md transition-colors" title="Welfare Report">
                    <Download className="h-3 w-3" /> Welfare
                  </button>
                </div>
              )}

              {/* New OT/Late/Absent/OOF Excel Reports */}
              {run.status !== 'DRAFT' && (
                <div className="bg-indigo-50/30 px-4 py-2 border-t border-slate-100 grid grid-cols-4 gap-1">
                  <button onClick={() => downloadFile(run.id, 'ot-excel')} className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 flex flex-col items-center justify-center gap-1 p-1 hover:bg-indigo-100 rounded-md transition-colors" title="OT Report">
                    <FileText className="h-3 w-3" /> OT
                  </button>
                  <button onClick={() => downloadFile(run.id, 'late-excel')} className="text-[10px] font-bold text-orange-600 hover:text-orange-800 flex flex-col items-center justify-center gap-1 p-1 hover:bg-orange-100 rounded-md transition-colors" title="Late Report">
                    <FileText className="h-3 w-3" /> Late
                  </button>
                  <button onClick={() => downloadFile(run.id, 'absent-excel')} className="text-[10px] font-bold text-rose-600 hover:text-rose-800 flex flex-col items-center justify-center gap-1 p-1 hover:bg-rose-100 rounded-md transition-colors" title="Absent Report">
                    <FileText className="h-3 w-3" /> Absent
                  </button>
                  <button onClick={() => downloadFile(run.id, 'oof-excel')} className="text-[10px] font-bold text-purple-600 hover:text-purple-800 flex flex-col items-center justify-center gap-1 p-1 hover:bg-purple-100 rounded-md transition-colors" title="OOF Report">
                    <FileText className="h-3 w-3" /> OOF
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ================= GENERATE MODAL ================= */}
      {isGenerateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-6xl max-h-[95vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100">
            
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-slate-50/50 shrink-0">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2"><Play className="h-5 w-5 text-indigo-500" /> Generate Payroll</h2>
              <button onClick={() => setIsGenerateModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full transition-colors"><X className="h-5 w-5" /></button>
            </div>
            
            <div className="p-6 flex-1 overflow-y-auto custom-scrollbar space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
                <div>
                  <label className={labelClass}>Select Company *</label>
                  <select value={genCompanyId} onChange={e => { setGenCompanyId(e.target.value); setPreviewData([]); setSelectedEmpIds([]); }} className={inputClass}>
                    <option value="">Select Company</option>
                    {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Select Year *</label>
                  <select value={genYear} onChange={e => { setGenYear(Number(e.target.value)); setPreviewData([]); setSelectedEmpIds([]); }} className={inputClass}>
                    {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Select Month *</label>
                  <select value={genMonth} onChange={e => { setGenMonth(Number(e.target.value)); setPreviewData([]); setSelectedEmpIds([]); }} className={inputClass}>
                    {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Run Type *</label>
                  <select value={genRunDay} onChange={e => { setGenRunDay(Number(e.target.value)); setPreviewData([]); setSelectedEmpIds([]); }} className={`${inputClass} border-indigo-200 bg-indigo-50/30 font-bold text-indigo-700`}>
                    <option value={0}>Full Payroll (Basic + EPF)</option>
                    <option value={10}>Allowance Only (10th)</option>
                    <option value={15}>Allowance Only (15th)</option>
                    <option value={25}>Allowance Only (25th)</option>
                  </select>
                </div>
              </div>

              {/* Admin Deduction Toggles */}
              <div className={`bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-3 mt-4 transition-opacity ${genRunDay > 0 ? 'opacity-50 pointer-events-none' : ''}`}>
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <ListFilter className="w-4 h-4" /> Deduction Settings for this Month
                </h3>
                <p className="text-[10px] text-slate-500 mb-2">Select which deductions should be applied. (Disabled for Allowance Runs)</p>
                
                <div className="flex flex-col md:flex-row gap-4">
                  <label className="flex items-center gap-2 cursor-pointer bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm">
                    <input type="checkbox" checked={applyLate} onChange={e => setApplyLate(e.target.checked)} className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500" />
                    <span className="text-sm font-semibold text-slate-700">Apply Late Deductions</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm">
                    <input type="checkbox" checked={applyAbsent} onChange={e => setApplyAbsent(e.target.checked)} className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500" />
                    <span className="text-sm font-semibold text-slate-700">Apply Absent Deductions</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm">
                    <input type="checkbox" checked={applyOof} onChange={e => setApplyOof(e.target.checked)} className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500" />
                    <span className="text-sm font-semibold text-slate-700">Apply Out-of-Fence (OOF)</span>
                  </label>
                </div>
              </div>

              <button onClick={handlePreview} disabled={loadingPreview || !genCompanyId} className="w-full md:w-auto px-6 py-2.5 bg-slate-800 text-white rounded-xl hover:bg-slate-900 text-sm font-bold transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 mt-4">
                {loadingPreview ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />}
                Load Preview Data
              </button>

              {/* Preview Table */}
              {previewData.length > 0 && (
                <div className="border border-slate-200 rounded-xl overflow-hidden mt-4 animate-in fade-in">
                  <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-slate-700 text-sm">Preview ({previewData.length} Employees)</h3>
                      <span className="text-[10px] font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-md flex items-center gap-1"><Edit2 className="h-3 w-3"/> Click row for details</span>
                    </div>
                    
                    {selectedEmpIds.length > 0 && (
                      <span className="text-xs font-bold text-indigo-700 bg-indigo-100 px-3 py-1 rounded-full border border-indigo-200">
                        {selectedEmpIds.length} Selected
                      </span>
                    )}
                  </div>
                  <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
                    <table className="w-full text-sm text-left whitespace-nowrap">
                      <thead className="bg-slate-50 text-slate-500 sticky top-0 border-b border-slate-200 z-10">
                        <tr>
                          <th className="px-4 py-3 w-10">
                            <button onClick={toggleSelectAll} className="text-slate-400 hover:text-indigo-600">
                              {selectedEmpIds.length > 0 && selectedEmpIds.length === previewData.filter(p => !p.isSalaryOnHold).length ? (
                                <CheckSquare className="h-4 w-4 text-indigo-600" />
                              ) : (
                                <Square className="h-4 w-4" />
                              )}
                            </button>
                          </th>
                          <th className="px-4 py-3 font-semibold">Emp No</th>
                          <th className="px-4 py-3 font-semibold">Name</th>
                          <th className="px-4 py-3 font-semibold text-right">Basic (LKR)</th>
                          <th className="px-4 py-3 font-semibold text-right bg-indigo-50/50">Allowances</th>
                          <th className="px-4 py-3 font-semibold text-right bg-indigo-50/50">OT Amount</th>
                          <th className="px-4 py-3 font-semibold text-right bg-indigo-50/50">Bonus</th>
                          <th className="px-4 py-3 font-semibold text-right bg-rose-50/50">Deductions</th>
                          <th className="px-4 py-3 font-semibold text-right text-indigo-600">Net Pay</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {previewData.map((p, i) => {
                          const isSelected = selectedEmpIds.includes(p.employeeId);
                          return (
                          <tr 
                            key={i} 
                            onClick={() => setSelectedEmpDetails(p)}
                            className={`cursor-pointer transition-colors hover:bg-indigo-50/40 ${p.isSalaryOnHold ? 'opacity-60 bg-slate-50' : ''} ${isSelected ? 'bg-indigo-50/30' : ''}`}
                          >
                            <td className="px-4 py-2.5">
                              {!p.isSalaryOnHold ? (
                                <button onClick={(e) => toggleSelection(e, p.employeeId)} className="text-slate-400 hover:text-indigo-600">
                                  {isSelected ? (
                                    <CheckSquare className="h-4 w-4 text-indigo-600" />
                                  ) : (
                                    <Square className="h-4 w-4" />
                                  )}
                                </button>
                              ) : (
                                <Lock className="h-4 w-4 text-slate-300 ml-1" />
                              )}
                            </td>
                            
                            <td className="px-4 py-2.5 font-bold text-slate-700 flex items-center gap-1.5">
                              {p.empNo} <ChevronRight className="h-3 w-3 text-indigo-400" />
                              
                              {p.isSalaryOnHold && (
                                <button 
                                  onClick={(e) => handleRemoveHold(e, p.employeeId, p.structureId)}
                                  disabled={removingHoldId === p.employeeId}
                                  className="ml-2 text-[10px] bg-rose-100 text-rose-700 border border-rose-200 hover:bg-rose-200 px-2 py-0.5 rounded flex items-center gap-1 transition-colors disabled:opacity-50"
                                >
                                  {removingHoldId === p.employeeId ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <Unlock className="h-3 w-3" />
                                  )}
                                  Remove Hold
                                </button>
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-slate-800 font-medium">{p.employeeName}</td>
                            <td className="px-4 py-2.5 text-right font-mono">{fmt(p.basicSalary)}</td>
                            <td className="px-4 py-2.5 text-right bg-indigo-50/10">
                              <input type="number" disabled={genRunDay > 0 || p.isSalaryOnHold} className={tableInputClass} value={p.allowances} onClick={e => e.stopPropagation()} onChange={e => handlePreviewChange(i, 'allowances', Number(e.target.value))} />
                            </td>
                            <td className="px-4 py-2.5 text-right bg-indigo-50/10">
                              <input type="number" disabled={genRunDay > 0 || p.isSalaryOnHold} className={tableInputClass} value={p.overtimeAmount} onClick={e => e.stopPropagation()} onChange={e => handlePreviewChange(i, 'overtimeAmount', Number(e.target.value))} />
                            </td>
                            <td className="px-4 py-2.5 text-right bg-indigo-50/10">
                              <input type="number" disabled={genRunDay > 0 || p.isSalaryOnHold} className={tableInputClass} value={p.bonus} onClick={e => e.stopPropagation()} onChange={e => handlePreviewChange(i, 'bonus', Number(e.target.value))} />
                            </td>
                            <td className="px-4 py-2.5 text-right bg-rose-50/10">
                              <input type="number" disabled={genRunDay > 0 || p.isSalaryOnHold} className={`${tableInputClass} text-rose-600`} value={p.manualDeductions} onClick={e => e.stopPropagation()} onChange={e => handlePreviewChange(i, 'manualDeductions', Number(e.target.value))} />
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono font-bold text-indigo-600">{fmt(p.netPay)}</td>
                          </tr>
                        )})}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-between items-center gap-3 shrink-0">
              <button onClick={() => setIsGenerateModalOpen(false)} className="px-5 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-all">Cancel</button>
              
              <div className="flex gap-3">
                <button 
                  onClick={handleGenerateSelected} 
                  disabled={generating || selectedEmpIds.length === 0} 
                  className="px-6 py-2.5 text-sm font-bold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 shadow-md shadow-emerald-600/20 transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2"
                >
                  {generating ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Users className="h-4 w-4" />}
                  Generate for Selected ({selectedEmpIds.length})
                </button>

                <button 
                  onClick={handleGenerate} 
                  disabled={generating || previewData.length === 0} 
                  className="px-6 py-2.5 text-sm font-bold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2"
                >
                  {generating ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  Generate All
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= EMPLOYEE BREAKDOWN MODAL ================= */}
      {selectedEmpDetails && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in zoom-in-95 duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100 flex flex-col max-h-[90vh]">
            
            <div className="bg-slate-800 px-6 py-5 flex justify-between items-center text-white shrink-0">
              <div>
                <h3 className="text-lg font-bold">{selectedEmpDetails.employeeName}</h3>
                <p className="text-slate-300 text-xs font-mono mt-0.5">{selectedEmpDetails.empNo}</p>
              </div>
              <button onClick={() => setSelectedEmpDetails(null)} className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors"><X className="h-5 w-5" /></button>
            </div>

            <div className="p-6 overflow-y-auto custom-scrollbar">
              <div className="mb-6">
                <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-3 border-b pb-2">
                  <DollarSign className="h-4 w-4 text-emerald-500" /> Earnings & Allowances
                </h4>
                <div className="space-y-2.5">
                  {selectedEmpDetails.basicSalary > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 font-medium">Basic Salary</span>
                      <span className="font-semibold text-slate-800">{fmt(selectedEmpDetails.basicSalary)}</span>
                    </div>
                  )}
                  {selectedEmpDetails.allowanceDetails?.map((a, i) => (
                    <div key={i} className="flex justify-between text-sm">
                      <span className="text-slate-600 flex items-center gap-1.5">
                        {a.name} 
                        {a.paymentDay > 0 && <span className="text-[9px] bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded font-bold border border-indigo-100">Paid on {a.paymentDay}th</span>}
                      </span>
                      <span className="font-semibold text-slate-800">{fmt(a.amount)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-sm pt-3 border-t border-slate-100 font-bold text-emerald-700">
                    <span>Gross Earnings</span>
                    <span>{fmt(selectedEmpDetails.grossSalary)}</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-3 border-b pb-2">
                  <Receipt className="h-4 w-4 text-rose-500" /> Deductions
                </h4>
                <div className="space-y-2.5">
                   {selectedEmpDetails.deductionDetails?.map((d, i) => (
                    <div key={i} className="flex justify-between text-sm">
                      <span className="text-slate-600">{d.name}</span>
                      <span className="font-semibold text-rose-600">- {fmt(d.amount)}</span>
                    </div>
                  ))}
                  {selectedEmpDetails.manualDeductions > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Manual Deductions (HR)</span>
                      <span className="font-semibold text-rose-600">- {fmt(selectedEmpDetails.manualDeductions)}</span>
                    </div>
                  )}
                  {(!selectedEmpDetails.deductionDetails || selectedEmpDetails.deductionDetails.length === 0) && selectedEmpDetails.manualDeductions === 0 && (
                    <p className="text-xs text-slate-400 italic text-center py-2">No deductions for this run.</p>
                  )}
                  <div className="flex justify-between text-sm pt-3 border-t border-slate-100 font-bold text-rose-700">
                    <span>Total Deductions</span>
                    <span>{fmt(selectedEmpDetails.totalDeductions)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex justify-between items-center shrink-0">
              <span className="font-bold text-slate-600">Net Pay</span>
              <span className="text-2xl font-black text-indigo-700">LKR {fmt(selectedEmpDetails.netPay)}</span>
            </div>
          </div>
        </div>
      )}

      {/* ================= PAYSLIPS MODAL ================= */}
      {isPayslipsModalOpen && selectedRunId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100">
            
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-3">
                <button onClick={() => setIsPayslipsModalOpen(false)} className="p-1.5 bg-white border border-slate-200 text-slate-500 hover:text-slate-800 rounded-lg shadow-sm transition-colors"><ArrowLeft className="h-4 w-4" /></button>
                <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2"><FileText className="h-5 w-5 text-indigo-500" /> Run Payslips</h2>
              </div>
              <button onClick={() => setIsPayslipsModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full transition-colors"><X className="h-5 w-5" /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar p-0">
              {loadingPayslips ? (
                <div className="p-20 text-center"><Loader2 className="h-8 w-8 text-indigo-500 animate-spin mx-auto" /></div>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-500 sticky top-0 border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Emp No</th>
                      <th className="px-6 py-4 font-semibold">Employee</th>
                      <th className="px-6 py-4 font-semibold">Designation</th>
                      <th className="px-6 py-4 font-semibold text-right">Net Pay</th>
                      <th className="px-6 py-4 font-semibold text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {runPayslips.map(p => (
                      <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 font-bold text-slate-700">{p.empNo}</td>
                        <td className="px-6 py-4 text-slate-800 font-medium">{p.employeeName}</td>
                        <td className="px-6 py-4 text-slate-500 text-xs">{p.designation || '-'}</td>
                        <td className="px-6 py-4 text-right font-mono font-bold text-indigo-600">LKR {fmt(p.netPay)}</td>
                        <td className="px-6 py-4 text-center">
                          <button onClick={() => downloadPdf(p.id, p.empNo)} disabled={downloadingId === p.id} className="inline-flex items-center gap-1.5 text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50">
                            {downloadingId === p.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />} PDF
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end shrink-0">
              <button onClick={() => setIsPayslipsModalOpen(false)} className="px-5 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-all">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}