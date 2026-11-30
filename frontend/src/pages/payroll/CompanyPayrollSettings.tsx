import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { Settings, Save, Percent, DollarSign, Building2, Clock, Trash2, Plus, Loader2, CalendarDays, ShieldAlert, Fuel } from 'lucide-react';

interface Company { id: number; name: string; }
interface WelfareTier { minSalary: string; maxSalary: string; employeeRate: string; employerRate: string; }

interface PayrollSettings {
  id: number | null; companyId: number; companyName: string;
  epfEmployeeRate: number; epfEmployerRate: number; etfEmployerRate: number;
  welfareDeduction: number; welfareEmployerContribution: number;
  otMultiplier: number; otDivisor: number; otGracePeriodMinutes: number;
  lateFreeDaysPerMonth: number; lateDeductionType: string; lateFixedAmount: number; absentDivisor: number;
  salaryPaymentDay: number; attendanceCutoffDay: number; payrollProcessingDay: number;
  petrolPrice: number;
  dieselPrice: number;
  welfareTiers: WelfareTier[]; exists: boolean;
}

const labelClass = "block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5";
const inputClass = "block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500";

export default function CompanyPayrollSettings() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState<PayrollSettings | null>(null);

  const [epfEmployeeRate, setEpfEmployeeRate] = useState('8');
  const [epfEmployerRate, setEpfEmployerRate] = useState('12');
  const [etfEmployerRate, setEtfEmployerRate] = useState('3');
  const [otMultiplier, setOtMultiplier] = useState('1.5');
  const [otDivisor, setOtDivisor] = useState('240');
  const [otGracePeriodMinutes, setOtGracePeriodMinutes] = useState('20');
  
  const [lateFreeDays, setLateFreeDays] = useState('3');
  const [lateType, setLateType] = useState('FIXED');
  const [lateFixedAmount, setLateFixedAmount] = useState('500');
  const [absentDivisor, setAbsentDivisor] = useState('30');

  const [salaryDay, setSalaryDay] = useState('25');
  const [cutoffDay, setCutoffDay] = useState('20');
  const [processingDay, setProcessingDay] = useState('23');
  
  // Fuel Settings State (Payment Day අයින් කළා)
  const [petrolPrice, setPetrolPrice] = useState('0');
  const [dieselPrice, setDieselPrice] = useState('0');
  
  const [welfareTiers, setWelfareTiers] = useState<WelfareTier[]>([]);

  useEffect(() => {
    axiosClient.get('/organization/companies').then(res => setCompanies(res.data.filter((c: any) => !c.deleted))).catch(console.error);
  }, []);

  useEffect(() => {
    if (!selectedCompanyId) { setData(null); return; }
    loadSettings(Number(selectedCompanyId));
  }, [selectedCompanyId]);

  const loadSettings = async (companyId: number) => {
    setLoading(true);
    try {
      const res = await axiosClient.get(`/payroll-settings/company/${companyId}`);
      const d: PayrollSettings = res.data;
      setData(d);
      setEpfEmployeeRate(String(d.epfEmployeeRate ?? 8));
      setEpfEmployerRate(String(d.epfEmployerRate ?? 12));
      setEtfEmployerRate(String(d.etfEmployerRate ?? 3));
      setOtMultiplier(String(d.otMultiplier ?? 1.5));
      setOtDivisor(String(d.otDivisor ?? 240));
      setOtGracePeriodMinutes(String(d.otGracePeriodMinutes ?? 20));
      
      setLateFreeDays(String(d.lateFreeDaysPerMonth ?? 3));
      setLateType(d.lateDeductionType || 'FIXED');
      setLateFixedAmount(String(d.lateFixedAmount ?? 500));
      setAbsentDivisor(String(d.absentDivisor ?? 30));

      setSalaryDay(String(d.salaryPaymentDay ?? 25));
      setCutoffDay(String(d.attendanceCutoffDay ?? 20));
      setProcessingDay(String(d.payrollProcessingDay ?? 23));
      
      setPetrolPrice(String(d.petrolPrice ?? 0));
      setDieselPrice(String(d.dieselPrice ?? 0));
      
      setWelfareTiers(d.welfareTiers?.map(t => ({
          minSalary: String(t.minSalary || 0),
          maxSalary: t.maxSalary ? String(t.maxSalary) : '',
          employeeRate: String(t.employeeRate || 0),
          employerRate: String(t.employerRate || 0),
      })) || []);

    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompanyId) return;
    setSaving(true);
    try {
      await axiosClient.put(`/payroll-settings/company/${selectedCompanyId}`, {
        epfEmployeeRate: parseFloat(epfEmployeeRate) || 0,
        epfEmployerRate: parseFloat(epfEmployerRate) || 0,
        etfEmployerRate: parseFloat(etfEmployerRate) || 0,
        otMultiplier: parseFloat(otMultiplier) || 1.5,
        otDivisor: parseFloat(otDivisor) || 240,
        otGracePeriodMinutes: parseInt(otGracePeriodMinutes) || 20,
        lateFreeDaysPerMonth: parseInt(lateFreeDays) || 0,
        lateDeductionType: lateType,
        lateFixedAmount: parseFloat(lateFixedAmount) || 0,
        absentDivisor: parseFloat(absentDivisor) || 30,
        salaryPaymentDay: parseInt(salaryDay),
        attendanceCutoffDay: parseInt(cutoffDay),
        payrollProcessingDay: parseInt(processingDay),
        // Fuel
        petrolPrice: parseFloat(petrolPrice) || 0,
        dieselPrice: parseFloat(dieselPrice) || 0,
        welfareTiers: welfareTiers.map(t => ({
            minSalary: parseFloat(t.minSalary) || 0,
            maxSalary: t.maxSalary ? parseFloat(t.maxSalary) : null,
            employeeRate: parseFloat(t.employeeRate) || 0,
            employerRate: parseFloat(t.employerRate) || 0,
        }))
      });

      alert('Settings saved successfully!');
      loadSettings(Number(selectedCompanyId));
    } catch (err: any) {
      alert(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const addTier = () => setWelfareTiers([...welfareTiers, { minSalary: '0', maxSalary: '', employeeRate: '0', employerRate: '0' }]);
  const removeTier = (index: number) => setWelfareTiers(welfareTiers.filter((_, i) => i !== index));
  const updateTier = (index: number, field: keyof WelfareTier, value: string) => {
    const newList = [...welfareTiers];
    newList[index] = { ...newList[index], [field]: value };
    setWelfareTiers(newList);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mt-2">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
              <Settings className="h-6 w-6" />
            </div>
            Payroll Settings
          </h1>
          <p className="text-gray-500 text-sm mt-2 ml-11">
            Configure statutory rates, schedules, and deduction rules for the company.
          </p>
        </div>
      </div>

      {/* Company Selector */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
          <Building2 className="h-4 w-4 text-indigo-600" /> Target Company
        </label>
        <select 
          value={selectedCompanyId} 
          onChange={e => setSelectedCompanyId(e.target.value)} 
          className={`${inputClass} max-w-md`}
        >
          <option value="">-- Choose a company to configure --</option>
          {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {selectedCompanyId && loading && (
        <div className="flex flex-col items-center justify-center py-12 bg-white rounded-xl border border-slate-200 shadow-sm text-slate-400">
          <Loader2 className="h-8 w-8 animate-spin mb-2" />
          <p>Loading settings...</p>
        </div>
      )}

      {selectedCompanyId && !loading && data && (
        <form onSubmit={save} className="space-y-6">
          
          {/* Fuel Prices Section */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
              <div className="p-1.5 bg-cyan-100 text-cyan-600 rounded-md">
                <Fuel className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">Fuel Prices Settings</h3>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className={labelClass}>Current Petrol Price (LKR/L)</label>
                <input type="number" step="0.01" value={petrolPrice} onChange={e => setPetrolPrice(e.target.value)} className={`${inputClass} border-cyan-200 bg-cyan-50/10`} />
              </div>
              <div>
                <label className={labelClass}>Current Diesel Price (LKR/L)</label>
                <input type="number" step="0.01" value={dieselPrice} onChange={e => setDieselPrice(e.target.value)} className={`${inputClass} border-cyan-200 bg-cyan-50/10`} />
              </div>
            </div>
          </div>

          {/* Payroll Schedule */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
              <div className="p-1.5 bg-purple-100 text-purple-600 rounded-md">
                <CalendarDays className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">Payroll Schedule</h3>
            </div>
            <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className={labelClass}>Salary Payment Day</label>
                <input type="number" min="1" max="31" value={salaryDay} onChange={e => setSalaryDay(e.target.value)} className={`${inputClass} border-purple-200 bg-purple-50/10`} />
              </div>
              <div>
                <label className={labelClass}>Attendance Cut-off Day</label>
                <input type="number" min="1" max="31" value={cutoffDay} onChange={e => setCutoffDay(e.target.value)} className={`${inputClass} border-purple-200 bg-purple-50/10`} />
              </div>
              <div>
                <label className={labelClass}>Processing Day</label>
                <input type="number" min="1" max="31" value={processingDay} onChange={e => setProcessingDay(e.target.value)} className={`${inputClass} border-purple-200 bg-purple-50/10`} />
              </div>
            </div>
          </div>

          {/* Statutory Rates */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
              <div className="p-1.5 bg-blue-100 text-blue-600 rounded-md">
                <Percent className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">Statutory Rates</h3>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className={labelClass}>EPF - Employee Rate (%)</label>
                <input type="number" step="0.01" value={epfEmployeeRate} onChange={e => setEpfEmployeeRate(e.target.value)} className={`${inputClass} border-red-200 bg-red-50/30`} />
              </div>
              <div>
                <label className={labelClass}>EPF - Employer Rate (%)</label>
                <input type="number" step="0.01" value={epfEmployerRate} onChange={e => setEpfEmployerRate(e.target.value)} className={`${inputClass} border-orange-200 bg-orange-50/30`} />
              </div>
              <div>
                <label className={labelClass}>ETF - Employer Rate (%)</label>
                <input type="number" step="0.01" value={etfEmployerRate} onChange={e => setEtfEmployerRate(e.target.value)} className={`${inputClass} border-purple-200 bg-purple-50/30`} />
              </div>
            </div>
          </div>

          {/* Late / Absent Rules */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
              <div className="p-1.5 bg-rose-100 text-rose-600 rounded-md">
                <ShieldAlert className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">Late & Absent Deduction Rules</h3>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-4 gap-6">
              <div>
                <label className={labelClass}>Late Free Days (Per Month)</label>
                <input type="number" min="0" value={lateFreeDays} onChange={e => setLateFreeDays(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Late Deduction Type</label>
                <select value={lateType} onChange={e => setLateType(e.target.value)} className={inputClass}>
                  <option value="FIXED">Fixed Amount (LKR)</option>
                  <option value="HOURLY">Hourly Rate</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Late Fixed Amount (LKR)</label>
                <input type="number" disabled={lateType !== 'FIXED'} value={lateFixedAmount} onChange={e => setLateFixedAmount(e.target.value)} className={`${inputClass} disabled:bg-slate-100`} />
              </div>
              <div>
                <label className={labelClass}>Absent Divisor (Days)</label>
                <input type="number" min="1" value={absentDivisor} onChange={e => setAbsentDivisor(e.target.value)} className={inputClass} />
                <p className="text-[10px] text-slate-500 mt-1">Divide Basic Salary by this number for 1 day deduction.</p>
              </div>
            </div>
          </div>

          {/* Welfare Tiers */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-1.5 bg-emerald-100 text-emerald-600 rounded-md">
                  <DollarSign className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-800">Welfare Fund Tiers</h3>
              </div>
              <button type="button" onClick={addTier} className="inline-flex items-center gap-1.5 text-xs bg-emerald-50 text-emerald-700 font-bold px-3 py-1.5 rounded-lg hover:bg-emerald-100 transition-colors">
                <Plus className="h-3.5 w-3.5" /> Add Tier
              </button>
            </div>
            <div className="p-6">
              {welfareTiers.length === 0 ? (
                <p className="text-sm text-slate-500 italic text-center py-4">No tiers added. Welfare deduction will be 0.</p>
              ) : (
                <div className="space-y-3">
                  {welfareTiers.map((tier, i) => (
                    <div key={i} className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end bg-slate-50 p-4 rounded-lg border border-slate-200">
                      <div>
                        <label className="text-[10px] font-semibold text-slate-500 uppercase">Min Salary (LKR)</label>
                        <input type="number" value={tier.minSalary} onChange={e => updateTier(i, 'minSalary', e.target.value)} className="w-full border border-slate-300 p-2 rounded-lg text-sm focus:ring-1 focus:ring-indigo-500" />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-slate-500 uppercase">Max Salary (LKR)</label>
                        <input type="number" placeholder="No Max" value={tier.maxSalary} onChange={e => updateTier(i, 'maxSalary', e.target.value)} className="w-full border border-slate-300 p-2 rounded-lg text-sm focus:ring-1 focus:ring-indigo-500" />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-slate-500 uppercase">Emp Deduction (%)</label>
                        <input type="number" value={tier.employeeRate} onChange={e => updateTier(i, 'employeeRate', e.target.value)} className="w-full border border-slate-300 p-2 rounded-lg text-sm focus:ring-1 focus:ring-indigo-500" />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-slate-500 uppercase">Employer Contrib (%)</label>
                        <input type="number" value={tier.employerRate} onChange={e => updateTier(i, 'employerRate', e.target.value)} className="w-full border border-slate-300 p-2 rounded-lg text-sm focus:ring-1 focus:ring-indigo-500" />
                      </div>
                      <div className="flex justify-end pb-0.5">
                        <button type="button" onClick={() => removeTier(i)} className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors" title="Remove Tier">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* OT Settings */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
              <div className="p-1.5 bg-orange-100 text-orange-600 rounded-md">
                <Clock className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">Overtime Settings</h3>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className={labelClass}>OT Multiplier</label>
                <input type="number" step="0.1" value={otMultiplier} onChange={e => setOtMultiplier(e.target.value)} className={`${inputClass} border-orange-200 bg-orange-50/30`} />
                <p className="text-xs text-slate-500 mt-1">e.g. 1.5 for time-and-a-half</p>
              </div>
              <div>
                <label className={labelClass}>Default OT Divisor (Hrs)</label>
                <input type="number" step="1" value={otDivisor} onChange={e => setOtDivisor(e.target.value)} className={`${inputClass} border-orange-200 bg-orange-50/30`} />
                <p className="text-[10px] text-slate-500 mt-1">Default monthly work hours (if no shift assigned). Usually 240.</p>
              </div>
              <div>
                <label className={labelClass}>OT Grace Period (mins)</label>
                <input type="number" value={otGracePeriodMinutes} onChange={e => setOtGracePeriodMinutes(e.target.value)} className={`${inputClass} border-orange-200 bg-orange-50/30`} />
                <p className="text-xs text-slate-500 mt-1">Ignore OT within this many minutes</p>
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="flex justify-end pt-2">
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl shadow-sm hover:bg-indigo-700 disabled:opacity-50 font-semibold transition-all">
              {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
              {saving ? 'Saving...' : 'Save Payroll Settings'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}