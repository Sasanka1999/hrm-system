import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { 
  Play, Calendar, Loader2, Save, RefreshCw, Landmark, FileSpreadsheet, Eye, Trash2, CheckCircle2, X, ArrowLeft } from 'lucide-react';
import { useConfirm } from '../../contexts/ConfirmContext';

interface Company { id: number; name: string; }

interface DailyWagePreview {
  employeeId: number;
  empNo: string;
  employeeName: string;
  designation: string;
  bankName: string;
  bankBranch: string;
  accountNumber: string;
  presentDays: number;
  paidDays: number;
  hoursWorked: number;
  shiftHours: number;
  dailyRate: number;
  basicEarning: number;
  otHours: number;
  otAmount: number;
  transportAllowance: number;
  epfDeduction: number;
  netSalary: number;
}

const fmt = (n: number | undefined | null) => n == null ? '0.00' : Number(n).toLocaleString('en-LK', { minimumFractionDigits: 2 });
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function DailyWagePayroll() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
  
  // Filter State
  const [filterYear, setFilterYear] = useState<number>(new Date().getFullYear());
  const [filterMonth, setFilterMonth] = useState<number>(new Date().getMonth() + 1);
  
  // Runs State
  const [pastRuns, setPastRuns] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // 🆕 Settings වලින් එන OT Multiplier එක තියාගන්න State එක
  const [otMultiplier, setOtMultiplier] = useState<number>(1.5);

  // Generate Modal State
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [previewData, setPreviewData] = useState<DailyWagePreview[]>([]);

  // History Modal State
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [historyPayslips, setHistoryPayslips] = useState<DailyWagePreview[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<number | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const confirm = useConfirm();

  useEffect(() => {
    axiosClient.get('/organization/companies').then(res => {
      setCompanies(res.data);
      if (res.data.length > 0) setSelectedCompanyId(String(res.data[0].id));
    });
  }, []);

  // 🆕 Company එක වෙනස් වෙද්දී Settings වලින් OT Multiplier එක ගන්නවා
  useEffect(() => {
    if (selectedCompanyId) {
      axiosClient.get(`/payroll/daily-wage/settings/${selectedCompanyId}`)
        .then(res => {
          if (res.data && res.data.otMultiplier) {
            setOtMultiplier(res.data.otMultiplier);
          }
        })
        .catch(err => console.error("Failed to fetch settings", err));
    }
  }, [selectedCompanyId]);

  useEffect(() => {
    if (selectedCompanyId) fetchPastRuns();
  }, [selectedCompanyId, filterYear, filterMonth]);

  const fetchPastRuns = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get(`/payroll/daily-wage/runs?companyId=${selectedCompanyId}&year=${filterYear}&month=${filterMonth}`);
      setPastRuns(res.data);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const openGenerateModal = () => {
    const today = new Date();
    const startOfWeek = new Date(today.setDate(today.getDate() - today.getDay()));
    const endOfWeek = new Date(today.setDate(startOfWeek.getDate() + 6));
    setStartDate(startOfWeek.toISOString().split('T')[0]);
    setEndDate(endOfWeek.toISOString().split('T')[0]);
    setPreviewData([]);
    setIsGenerateModalOpen(true);
  };

  const handlePreview = async () => {
    if (!selectedCompanyId) return alert('Please select a company first!');
    setIsLoading(true);
    try {
      const res = await axiosClient.get(`/payroll/daily-wage/preview?companyId=${selectedCompanyId}&startDate=${startDate}&endDate=${endDate}`);
      setPreviewData(res.data);
    } catch (error: any) { 
      alert(`Error: ${error.response?.data || error.message}`); 
    } finally { setIsLoading(false); }
  };

  const handleSave = async () => {
    const ok = await confirm({ title: 'Save Payroll', message: `Save payroll for ${startDate} to ${endDate}?`, confirmText: 'Yes', type: 'info' });
    if (!ok) return;
    setIsSaving(true);
    try {
      await axiosClient.post(`/payroll/daily-wage/save?companyId=${selectedCompanyId}&startDate=${startDate}&endDate=${endDate}`, previewData);
      alert('Payroll saved successfully!');
      setIsGenerateModalOpen(false);
      setPreviewData([]);
      fetchPastRuns();
    } catch (error: any) { 
      alert(`Save Error: ${error.response?.data?.message || JSON.stringify(error.response?.data) || error.message}`); 
    } finally { setIsSaving(false); }
  };

  const handleDeleteRun = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this payroll run? This action cannot be undone.")) return;
    try {
      await axiosClient.delete(`/payroll/daily-wage/runs/${id}`);
      fetchPastRuns();
    } catch (e) { alert('Failed to delete run'); }
  };

  const openHistory = async (runId: number) => {
    setSelectedRunId(runId);
    setIsHistoryModalOpen(true);
    setLoadingHistory(true);
    try {
      const res = await axiosClient.get(`/payroll/daily-wage/runs/${runId}/payslips`);
      setHistoryPayslips(res.data);
    } catch (e) { alert('Failed to load history'); } finally { setLoadingHistory(false); }
  };

  // Download Handlers for History Modal
  const downloadBankFile = async () => {
    try {
      const res = await axiosClient.post(`/payroll/daily-wage/excel/bank`, historyPayslips, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url; link.download = `Bank_File.xlsx`; link.click();
    } catch (e) { alert('Failed'); }
  };

  const downloadEpfFile = async () => {
    try {
      const res = await axiosClient.post(`/payroll/daily-wage/excel/epf`, historyPayslips, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url; link.download = `EPF_Report.xlsx`; link.click();
    } catch (e) { alert('Failed'); }
  };

  // 🆕 අතින් අගයන් වෙනස් කරද්දී වැරදි අගයන් එන එක නවත්තන Function එක
  const handleInputChange = (index: number, field: keyof DailyWagePreview, value: number) => {
    const updated = [...previewData];
    const row = updated[index];

    // 🆕 Present Days එක වෙනස් කරද්දී Paid Days එක ඊට වඩා වැඩි නම් ඒක අඩු කරනවා
    if (field === 'presentDays') {
      if (row.paidDays > value) {
        row.paidDays = value;
      }
    }

    // 🆕 Paid Days එක වෙනස් කරද්දී වැරදි අගයන් Block කරනවා
    if (field === 'paidDays') {
      if (value > row.presentDays) {
        value = row.presentDays; // උපරිම අගය Present Days එක වෙන්න ඕනේ
      }
      if (value < 0.5) {
        value = 0; // 0.5 ට අඩු නම් ගෙවීමක් නැහැ (0 කරනවා)
      }
    }

    (row as any)[field] = value;

    // අලුත් අගයන්ට අනුව ආයේ ගණනය කිරීම
    const shiftHrs = row.shiftHours > 0 ? row.shiftHours : 8;
    const basic = row.paidDays * row.dailyRate;
    const otAmount = row.otHours * ((row.dailyRate / shiftHrs) * otMultiplier);
    const epf = (basic + otAmount) * 0.08;
    
    row.basicEarning = basic;
    row.otAmount = otAmount;
    row.epfDeduction = epf;
    row.transportAllowance = row.presentDays * 500; // Transport rate
    row.netSalary = basic + otAmount + row.transportAllowance - epf;

    setPreviewData(updated);
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-4 mt-2 bg-gradient-to-r from-[#003366] to-[#1e5a96] p-6 rounded-2xl shadow-lg relative overflow-hidden">
        <div className="relative z-10">
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <div className="p-2 bg-[#f97316] text-white rounded-xl shadow-lg"><Calendar className="h-6 w-6" /></div>
            Daily Wage Payroll
          </h1>
          <p className="text-blue-100 text-sm mt-2 ml-[3.5rem] font-medium">Manage weekly payrolls for daily paid employees.</p>
        </div>
        <div className="flex items-center gap-3 relative z-10">
          <button onClick={openGenerateModal} className="flex items-center gap-2 bg-[#f97316] hover:bg-[#ea580c] text-white px-5 py-2.5 rounded-xl transition-all shadow-md text-sm font-semibold active:scale-95">
            <Play className="h-4 w-4" /> Generate New Payroll
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2">
          <label className="text-xs font-bold text-slate-500 uppercase">Company</label>
          <select value={selectedCompanyId} onChange={e => setSelectedCompanyId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm font-semibold">
            {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-bold text-slate-500 uppercase">Year</label>
          <select value={filterYear} onChange={e => setFilterYear(Number(e.target.value))} className="rounded-lg border px-3 py-2 text-sm font-semibold">
            {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-bold text-slate-500 uppercase">Month</label>
          <select value={filterMonth} onChange={e => setFilterMonth(Number(e.target.value))} className="rounded-lg border px-3 py-2 text-sm font-semibold">
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
        </div>
        <button onClick={fetchPastRuns} className="ml-auto p-2 bg-slate-100 rounded-lg text-slate-600 hover:bg-slate-200">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Card Grid */}
      {loading ? (
        <div className="text-center py-20"><Loader2 className="h-8 w-8 animate-spin mx-auto text-indigo-500" /></div>
      ) : pastRuns.length === 0 ? (
        <div className="bg-white rounded-2xl border p-16 text-center shadow-sm">
          <Calendar className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-slate-800 mb-2">No Payrolls Found</h3>
          <p className="text-sm text-slate-500">No daily wage payrolls generated for this month.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pastRuns.map(run => (
            <div key={run.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col">
              <div className="p-6 flex-1">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl"><Calendar className="h-6 w-6" /></div>
                  <span className="flex items-center gap-1.5 text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-lg font-bold uppercase">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {run.status}
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-slate-800 tracking-tight">
                  {run.startDate} <span className="text-slate-400 font-medium text-sm mx-1">to</span> {run.endDate}
                </h3>
                <div className="mt-6 space-y-3">
                  <div className="flex justify-between text-sm pt-2 border-t border-slate-100">
                    <span className="text-slate-600 font-bold">Total Net Pay</span>
                    <span className="font-extrabold text-indigo-600">LKR {fmt(run.totalNetAmount)}</span>
                  </div>
                </div>
              </div>
              <div className="bg-slate-50 px-6 py-4 border-t flex justify-between items-center gap-2">
                <button onClick={() => openHistory(run.id)} className="text-xs font-bold text-slate-600 hover:text-indigo-600 bg-white border px-3 py-1.5 rounded-lg shadow-sm flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" /> View
                </button>
                <button onClick={() => handleDeleteRun(run.id)} className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-100 px-3 py-1.5 rounded-lg flex items-center gap-1">
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ================= GENERATE MODAL ================= */}
      {isGenerateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-6xl max-h-[95vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-5 border-b bg-slate-50">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2"><Play className="h-5 w-5 text-indigo-500" /> Generate Daily Wage Payroll</h2>
              <button onClick={() => setIsGenerateModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full"><X className="h-5 w-5" /></button>
            </div>
            
            <div className="p-6 flex-1 overflow-y-auto space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase">Start Date</label>
                  <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm font-medium" />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase">End Date</label>
                  <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm font-medium" />
                </div>
                <div className="flex items-end">
                  <button onClick={handlePreview} disabled={isLoading} className="w-full flex items-center justify-center gap-2 bg-slate-800 text-white px-4 py-2.5 rounded-xl text-sm font-bold disabled:opacity-50">
                    {isLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />} Load Preview
                  </button>
                </div>
              </div>

              {previewData.length > 0 && (
                <div className="border rounded-xl overflow-hidden mt-4">
                  <div className="bg-slate-50 px-4 py-3 border-b flex justify-between items-center">
                    <h3 className="font-bold text-slate-700 text-sm">Preview ({previewData.length} Employees)</h3>
                  </div>
                  <div className="max-h-[400px] overflow-y-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 text-slate-500 sticky top-0 border-b">
                        <tr>
                          <th className="px-4 py-3 font-semibold">Employee</th>
                          <th className="px-4 py-3 text-center">Present Dates</th>
                          <th className="px-4 py-3 text-center">Paid Days</th>
                          <th className="px-4 py-3 text-right">Basic</th>
                          <th className="px-4 py-3 text-center">OT Hrs</th>
                          <th className="px-4 py-3 text-right">OT Amt</th>
                          <th className="px-4 py-3 text-right">Transport</th>
                          <th className="px-4 py-3 text-right text-rose-500">EPF</th>
                          <th className="px-4 py-3 text-right text-emerald-600">Net Salary</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {previewData.map((s, i) => (
                          <tr key={s.employeeId} className="hover:bg-slate-50">
                            <td className="px-4 py-3">
                              <p className="font-bold text-slate-800">{s.employeeName}</p>
                              <p className="text-[11px] text-[#005b9f]">{s.empNo}</p>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <input type="number" step="1" min="0" value={s.presentDays} onChange={(e) => handleInputChange(i, 'presentDays', Number(e.target.value))} className="w-16 text-center border rounded px-2 py-1 font-bold" />
                            </td>
                            <td className="px-4 py-3 text-center">
                              <input 
                                type="number" 
                                step="0.25" 
                                min="0"
                                max={s.presentDays} // 🆕 උපරිම අගය Present Days එකට සීමා කළා
                                value={s.paidDays} 
                                onChange={(e) => handleInputChange(i, 'paidDays', Number(e.target.value))} 
                                className="w-20 text-center border rounded px-2 py-1 font-bold text-blue-700 bg-blue-50" 
                              />
                            </td>
                            <td className="px-4 py-3 text-right">{fmt(s.basicEarning)}</td>
                            <td className="px-4 py-3 text-center">
                              <input type="number" step="0.5" min="0" value={s.otHours} onChange={(e) => handleInputChange(i, 'otHours', Number(e.target.value))} className="w-16 text-center border rounded px-2 py-1" />
                            </td>
                            <td className="px-4 py-3 text-right">{fmt(s.otAmount)}</td>
                            <td className="px-4 py-3 text-right">
                              <input type="number" value={s.transportAllowance} onChange={(e) => handleInputChange(i, 'transportAllowance', Number(e.target.value))} className="w-24 text-right border rounded px-2 py-1" />
                            </td>
                            <td className="px-4 py-3 text-right text-rose-500">-{fmt(s.epfDeduction)}</td>
                            <td className="px-4 py-3 text-right font-extrabold text-emerald-600">{fmt(s.netSalary)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t bg-slate-50 flex justify-between">
              <button onClick={() => setIsGenerateModalOpen(false)} className="px-5 py-2.5 text-sm font-bold text-slate-600 bg-white border rounded-xl">Cancel</button>
              <button onClick={handleSave} disabled={isSaving || previewData.length === 0} className="px-6 py-2.5 text-sm font-bold bg-indigo-600 text-white rounded-xl shadow-md disabled:opacity-50 flex items-center gap-2">
                {isSaving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save Payroll
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= HISTORY MODAL ================= */}
      {isHistoryModalOpen && selectedRunId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-5 border-b bg-slate-50">
              <div className="flex items-center gap-3">
                <button onClick={() => setIsHistoryModalOpen(false)} className="p-1.5 bg-white border rounded-lg"><ArrowLeft className="h-4 w-4" /></button>
                <h2 className="text-lg font-bold text-slate-800">Saved Payroll Details</h2>
              </div>
              <div className="flex gap-2">
                <button onClick={downloadBankFile} className="flex items-center gap-1 bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg text-xs font-bold"><Landmark className="h-3.5 w-3.5"/> Bank File</button>
                <button onClick={downloadEpfFile} className="flex items-center gap-1 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-lg text-xs font-bold"><FileSpreadsheet className="h-3.5 w-3.5"/> EPF Report</button>
                <button onClick={() => setIsHistoryModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full"><X className="h-5 w-5" /></button>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-0">
              {loadingHistory ? (
                <div className="p-20 text-center"><Loader2 className="h-8 w-8 animate-spin mx-auto text-indigo-500" /></div>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-500 sticky top-0 border-b">
                    <tr>
                      <th className="px-6 py-4">Employee</th>
                      <th className="px-6 py-4 text-center">Present Dates</th>
                      <th className="px-6 py-4 text-center">Paid Days</th>
                      <th className="px-6 py-4 text-right">Basic</th>
                      <th className="px-6 py-4 text-right">Transport</th>
                      <th className="px-6 py-4 text-right text-rose-500">EPF</th>
                      <th className="px-6 py-4 text-right text-emerald-600">Net Salary</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {historyPayslips.map(s => (
                      <tr key={s.employeeId} className="hover:bg-slate-50">
                        <td className="px-6 py-4 font-bold text-slate-800">{s.employeeName} <span className="block text-[11px] text-slate-400">{s.empNo}</span></td>
                        <td className="px-6 py-4 text-center font-bold text-blue-600">{s.presentDays}</td>
                        <td className="px-6 py-4 text-center font-bold">{s.paidDays}</td>
                        <td className="px-6 py-4 text-right">{fmt(s.basicEarning)}</td>
                        <td className="px-6 py-4 text-right">{fmt(s.transportAllowance)}</td>
                        <td className="px-6 py-4 text-right text-rose-500">-{fmt(s.epfDeduction)}</td>
                        <td className="px-6 py-4 text-right font-extrabold text-emerald-600">{fmt(s.netSalary)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}