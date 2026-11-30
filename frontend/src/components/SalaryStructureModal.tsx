import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import {
  X, DollarSign, Save, Calculator, AlertCircle, Trash2,
  Lock, Wallet, Plus, PauseCircle, Unlock
} from 'lucide-react';

interface Props {
  employeeId: number;
  employeeName: string;
  empNo: string;
  canEdit?: boolean;
  onClose: () => void;
}

interface CustomAllowance {
  name: string;
  amount: number;
  paymentDay: number;
  isOnHold: boolean;
  error?: string | null;
}

interface SalaryData {
  id?: number;
  employeeId: number;
  employeeName: string;
  empNo: string;
  basicSalary: number;
  hra: number;
  transportAllowance: number;
  customAllowances?: any[];
  isSalaryOnHold?: boolean;
  isFuelAllowanceOnHold?: boolean;
  otEligible: boolean;
  epfEmployeeRate: number;
  epfEmployerRate: number;
  etfEmployerRate: number;
  welfareDeduction: number;
  welfareEmployerContribution: number;
  effectiveFrom: string;
  notes: string;
}

const SYSTEM_ALLOWANCE_NAMES = [
  'basic salary', 'basic', 'hra', 'house rent', 'house rent allowance', 'house',
  'transport', 'transport allowance', 'fuel', 'fuel allowance'
];

const fmt = (n: number | undefined | null) =>
  n == null ? '0.00' : Number(n).toLocaleString('en-LK', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });

const today = () => new Date().toISOString().split('T')[0];

function getLevenshteinDistance(a: string, b: string): number {
  const matrix = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(matrix[i - 1][j - 1] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j] + 1);
      }
    }
  }
  return matrix[b.length][a.length];
}

function checkIsSystemAllowance(input: string): boolean {
  const normalized = input.trim().toLowerCase();
  if (!normalized) return false;

  return SYSTEM_ALLOWANCE_NAMES.some(sysName => {
    if (normalized === sysName) return true;
    
    if (normalized.length >= 3) {
      const allowedTypos = normalized.length > 4 ? 2 : 1;
      if (sysName.includes(normalized) || normalized.includes(sysName)) return true;
      if (getLevenshteinDistance(normalized, sysName) <= allowedTypos) return true;
    }
    return false;
  });
}

export default function SalaryStructureModal({
  employeeId, employeeName, empNo, canEdit = true, onClose,
}: Props) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exists, setExists] = useState(false);
  const [data, setData] = useState<SalaryData | null>(null);

  const [basicSalary, setBasicSalary] = useState('0');
  const [hra, setHra] = useState('0');
  const [transportAllowance, setTransportAllowance] = useState('0');
  
  const [fuelPaymentDay, setFuelPaymentDay] = useState<number>(0);
  
  const [customAllowances, setCustomAllowances] = useState<CustomAllowance[]>([]);
  const [isSalaryOnHold, setIsSalaryOnHold] = useState(false);
  const [isFuelAllowanceOnHold, setIsFuelAllowanceOnHold] = useState(false);
  
  const [suggestions, setSuggestions] = useState<string[]>([]);

  const [otEligible, setOtEligible] = useState(false);
  const [effectiveFrom, setEffectiveFrom] = useState(today());
  const [notes, setNotes] = useState('');

  const [epfEmployeeRate, setEpfEmployeeRate] = useState(0);
  const [epfEmployerRate, setEpfEmployerRate] = useState(0);
  const [etfEmployerRate, setEtfEmployerRate] = useState(0);
  const [welfareDeduction, setWelfareDeduction] = useState(0);
  const [welfareEmployerContribution, setWelfareEmployerContribution] = useState(0);

  useEffect(() => {
    load();
    fetchSuggestions();
  }, [employeeId]);

  const fetchSuggestions = async () => {
    try {
      const res = await axiosClient.get('/salary-structures/allowances/suggestions');
      const filtered = (res.data || []).filter(
        (s: string) => !checkIsSystemAllowance(s)
      );
      setSuggestions(filtered);
    } catch (err) {
      setSuggestions(['Vehicle Allowance', 'Mobile Allowance', 'Meal Allowance', 'Attendance Bonus']);
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get(`/salary-structures/employee/${employeeId}`);
      const d: SalaryData = res.data;
      setData(d);
      setExists(true);
      setBasicSalary(String(d.basicSalary ?? 0));
      setHra(String(d.hra ?? 0));
      setTransportAllowance(String(d.transportAllowance ?? 0));
      
      const mappedAllowances = (d.customAllowances || []).map((a: any) => ({
        name: a.allowanceName || a.name || '',
        amount: a.amount || 0,
        paymentDay: a.paymentDay ?? 0, 
        isOnHold: a.isOnHold || false,
        error: null
      }));
      setCustomAllowances(mappedAllowances);
      
      setIsSalaryOnHold(d.isSalaryOnHold ?? false);
      setIsFuelAllowanceOnHold(d.isFuelAllowanceOnHold ?? false);
      setOtEligible(d.otEligible ?? false);
      setEffectiveFrom(d.effectiveFrom || today());
      setNotes(d.notes || '');
      
      setEpfEmployeeRate(d.epfEmployeeRate ?? 8);
      setEpfEmployerRate(d.epfEmployerRate ?? 12);
      setEtfEmployerRate(d.etfEmployerRate ?? 3);
      setWelfareDeduction(d.welfareDeduction ?? 0);
      setWelfareEmployerContribution(d.welfareEmployerContribution ?? 0);

      try {
        const fuelRes = await axiosClient.get(`/fleet/settings/employee/${employeeId}`);
        if (fuelRes.data) {
          setFuelPaymentDay(fuelRes.data.paymentDay || 0);
        }
      } catch (e) { console.log("Fuel settings not found"); }

    } catch (err: any) {
      setExists(false);
      try {
        const empRes = await axiosClient.get(`/employees/${employeeId}`);
        const companyId = empRes.data.companyId;
        const settingsRes = await axiosClient.get(`/payroll-settings/company/${companyId}`);
        const settings = settingsRes.data;
        setEpfEmployeeRate(Number(settings.epfEmployeeRate) || 8);
        setEpfEmployerRate(Number(settings.epfEmployerRate) || 12);
        setEtfEmployerRate(Number(settings.etfEmployerRate) || 3);
        setWelfareDeduction(Number(settings.welfareDeduction) || 0);
        setWelfareEmployerContribution(Number(settings.welfareEmployerContribution) || 0);
      } catch (_) { /* ignore */ }
    } finally {
      setLoading(false);
    }
  };

  const num = (s: string) => {
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const totalCustomAllowances = customAllowances
    .filter(a => !a.isOnHold && !a.error)
    .reduce((sum, a) => sum + a.amount, 0);

  const basic = num(basicSalary);
  const gross = basic + num(hra) + num(transportAllowance) + totalCustomAllowances;
  const epfEmp = basic * (epfEmployeeRate / 100);
  const epfEmpyer = basic * (epfEmployerRate / 100);
  const etfEmpyer = basic * (etfEmployerRate / 100);
  const totalDeductions = epfEmp + welfareDeduction;
  const netPay = gross - totalDeductions;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const hasErrors = customAllowances.some(a => a.error);
    if (hasErrors) {
      alert("Please fix the validation errors (red text) before saving.");
      return;
    }

    setSaving(true);
    try {
      // Fuel Settings Save
      try {
        const existingFuel = await axiosClient.get(`/fleet/settings/employee/${employeeId}`).catch(() => null);
        await axiosClient.post(`/fleet/settings/employee/${employeeId}`, {
          paymentDay: fuelPaymentDay,
          allowanceType: existingFuel?.data?.allowanceType || "NONE",
          fixedAmount: existingFuel?.data?.fixedAmount || 0,
          ratePerKm: existingFuel?.data?.ratePerKm || 0,
          maxMonthlyLimit: existingFuel?.data?.maxMonthlyLimit || 0,
          fuelQuotaLiters: existingFuel?.data?.fuelQuotaLiters || 0,
          kmPerLiter: existingFuel?.data?.kmPerLiter || 0,
          vehicleType: existingFuel?.data?.vehicleType || "PERSONAL",
          assignedVehicleNo: existingFuel?.data?.assignedVehicleNo || ""
        });
      } catch (fuelErr) {
        console.log("Fuel setting save error:", fuelErr);
      }

      // Custom Allowances Save
      const validAllowances = customAllowances.filter(
        (a) => a.name && a.name.trim() !== ""
      );
      
      const payloadAllowances = validAllowances.map(a => ({
        allowanceName: a.name,
        amount: a.amount,
        paymentDay: Number(a.paymentDay) || 0, // 🆕 හරියට number එකක් ලෙස යැවීම
        isOnHold: a.isOnHold
      }));

      await axiosClient.put(`/salary-structures/employee/${employeeId}`, {
        basicSalary: basic,
        hra: num(hra),
        transportAllowance: num(transportAllowance),
        customAllowances: payloadAllowances,
        isSalaryOnHold: isSalaryOnHold,
        isFuelAllowanceOnHold: isFuelAllowanceOnHold,
        otEligible,
        effectiveFrom,
        notes: notes || null,
      });
      
      alert('Salary structure saved successfully!');
      load();
      fetchSuggestions();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const removeHold = async () => {
    if (!data?.id) return;
    if (!confirm('Are you sure you want to remove the hold on this salary structure?')) return;
    try {
      await axiosClient.put(`/payroll/salary-structure/${data.id}/remove-hold`);
      setIsSalaryOnHold(false);
      setData(prev => prev ? { ...prev, isSalaryOnHold: false } : null);
      alert('Salary hold removed successfully!');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to remove hold');
    }
  };

  const remove = async () => {
    if (!confirm('Are you sure you want to delete this salary structure? This cannot be undone.')) return;
    try {
      await axiosClient.delete(`/salary-structures/employee/${employeeId}`);
      alert('Salary structure removed');
      onClose();
    } catch (err: any) { alert('Delete failed'); }
  };

  const addAllowance = () => {
    setCustomAllowances([...customAllowances, { name: '', amount: 0, paymentDay: 0, isOnHold: false, error: null }]);
  };

  const updateAllowance = (index: number, field: keyof CustomAllowance, value: any) => {
    const newList = [...customAllowances];
    newList[index] = { ...newList[index], [field]: value };
    
    if (field === 'name') {
      if (checkIsSystemAllowance(value)) {
        newList[index].error = "This is a System Allowance (e.g., Fuel, HRA). It is handled automatically.";
      } else {
        newList[index].error = null;
      }
    }
    
    setCustomAllowances(newList);
  };

  const removeAllowance = (index: number) => {
    setCustomAllowances(customAllowances.filter((_, i) => i !== index));
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 backdrop-blur-sm overflow-y-auto py-10">
      <div className="bg-white rounded-xl shadow-xl w-[850px] my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div>
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-green-600" /> Salary Structure
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">{employeeName} • {empNo}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="text-center py-12 text-gray-500 font-medium">Loading...</div>
          ) : (
            <form onSubmit={save} className="space-y-6">
              {!exists && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-start gap-2">
                  <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-blue-800">
                    No salary structure yet. Fill in the earnings below and save.
                  </p>
                </div>
              )}

              {/* Earnings */}
              <div>
                <h3 className="text-sm font-bold text-green-700 mb-3 border-b border-green-200 pb-1 flex items-center gap-2">
                  💰 Basic Earnings
                </h3>
                <div className="grid grid-cols-3 gap-4">
                  <Field label="Basic Salary *" required>
                    <input type="number" step="0.01" min="0" required disabled={!canEdit}
                      value={basicSalary} onChange={e => setBasicSalary(e.target.value)}
                      className="w-full border rounded-lg p-2 text-sm disabled:bg-gray-100 focus:ring-2 focus:ring-green-500 outline-none transition-all" />
                  </Field>
                  <Field label="House Rent (HRA)">
                    <input type="number" step="0.01" min="0" disabled={!canEdit}
                      value={hra} onChange={e => setHra(e.target.value)}
                      className="w-full border rounded-lg p-2 text-sm disabled:bg-gray-100 focus:ring-2 focus:ring-green-500 outline-none transition-all" />
                  </Field>
                  <Field label="Transport Allowance">
                    <input type="number" step="0.01" min="0" disabled={!canEdit}
                      value={transportAllowance} onChange={e => setTransportAllowance(e.target.value)}
                      className="w-full border rounded-lg p-2 text-sm disabled:bg-gray-100 focus:ring-2 focus:ring-green-500 outline-none transition-all" />
                  </Field>
                </div>

                {/* System Allowances */}
                <div className="mt-4">
                  <h4 className="text-xs font-bold text-gray-600 mb-2 flex items-center gap-1">
                    <Lock className="h-3 w-3" /> System Allowances (Auto-Calculated)
                  </h4>
                  <div className="grid grid-cols-3 gap-4">
                    <div className={`border rounded-lg p-3 transition-colors ${isFuelAllowanceOnHold ? 'bg-orange-50 border-orange-200' : 'bg-sky-50 border-sky-200'}`}>
                      <div className="flex justify-between items-start">
                        <div className="w-full">
                          <p className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${isFuelAllowanceOnHold ? 'text-orange-700' : 'text-sky-700'}`}>
                            <Lock className="h-3 w-3" /> Fuel Allowance
                          </p>
                          <p className={`text-sm font-bold mt-1 ${isFuelAllowanceOnHold ? 'text-orange-900' : 'text-sky-900'}`}>
                            {isFuelAllowanceOnHold ? 'On Hold' : 'Auto-Calculated'}
                          </p>
                          
                          <select 
                            value={fuelPaymentDay} 
                            onChange={e => setFuelPaymentDay(Number(e.target.value))}
                            disabled={!canEdit || isFuelAllowanceOnHold}
                            className="mt-2 text-xs border border-sky-300 rounded p-1.5 bg-white w-full outline-none focus:ring-1 focus:ring-sky-500"
                          >
                            <option value={0}>Pay with Salary</option>
                            <option value={10}>Pay on 10th</option>
                            <option value={15}>Pay on 15th</option>
                            <option value={25}>Pay on 25th</option>
                          </select>
                        </div>
                        
                        <label className="flex items-center gap-1.5 text-xs font-semibold text-orange-600 cursor-pointer bg-white px-2 py-1.5 rounded-md border border-orange-200 shadow-sm ml-2">
                          <input type="checkbox" disabled={!canEdit}
                            checked={isFuelAllowanceOnHold} onChange={e => setIsFuelAllowanceOnHold(e.target.checked)}
                            className="rounded text-orange-600 focus:ring-orange-500" />
                          Hold
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Custom Allowances Section */}
              <div>
                <div className="flex items-center justify-between border-b border-blue-200 pb-1 mb-3">
                  <h3 className="text-sm font-bold text-blue-700 flex items-center gap-2">
                    <Plus className="h-4 w-4" /> Custom Allowances
                  </h3>
                  {canEdit && (
                    <button type="button" onClick={addAllowance} className="text-xs bg-blue-50 text-blue-600 px-3 py-1.5 rounded-md font-semibold hover:bg-blue-100 transition-colors flex items-center gap-1">
                      <Plus className="h-3 w-3" /> Add Allowance
                    </button>
                  )}
                </div>
                
                {customAllowances.length === 0 ? (
                  <p className="text-xs text-gray-500 italic mb-4">No custom allowances added.</p>
                ) : (
                  <div className="space-y-3 mb-4">
                    {customAllowances.map((allowance, index) => (
                      <div key={index} className={`flex flex-col md:flex-row items-start gap-3 p-3 rounded-lg border transition-all ${allowance.isOnHold ? 'bg-gray-50 border-gray-200 opacity-75' : allowance.error ? 'bg-red-50/50 border-red-300' : 'bg-blue-50/30 border-blue-100'}`}>
                        
                        <div className="flex-1 w-full">
                          <input 
                            type="text" 
                            list="allowance-suggestions"
                            placeholder="Allowance Name (e.g. Vehicle)" 
                            disabled={!canEdit}
                            value={allowance.name} 
                            onChange={e => updateAllowance(index, 'name', e.target.value)}
                            className={`w-full border rounded-lg p-2 text-sm focus:ring-2 outline-none transition-all ${allowance.error ? 'border-red-400 focus:ring-red-500 bg-white' : 'focus:ring-blue-500'}`}
                            required 
                          />
                          {allowance.error && (
                            <p className="text-[10px] text-red-600 font-semibold mt-1 flex items-center gap-1">
                              <AlertCircle className="h-3 w-3" /> {allowance.error}
                            </p>
                          )}
                        </div>

                        <div className="w-full md:w-32">
                          <input type="number" placeholder="Amount" disabled={!canEdit}
                            value={allowance.amount} onChange={e => updateAllowance(index, 'amount', num(e.target.value))}
                            className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all disabled:bg-gray-100" required />
                        </div>
                        <div className="w-full md:w-40">
                          <select disabled={!canEdit}
                            value={allowance.paymentDay} onChange={e => updateAllowance(index, 'paymentDay', Number(e.target.value))}
                            className="w-full border rounded-lg p-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all disabled:bg-gray-100">
                            <option value={0}>Pay with Salary</option>
                            <option value={10}>Pay on 10th</option>
                            <option value={15}>Pay on 15th</option>
                            <option value={25}>Pay on 25th</option>
                          </select>
                        </div>
                        <div className="flex items-center gap-3 w-full md:w-auto justify-end mt-2 md:mt-0 h-10">
                          <label className="flex items-center gap-1.5 text-xs font-semibold text-orange-600 cursor-pointer bg-orange-50 px-2 py-1.5 rounded-md border border-orange-200">
                            <input type="checkbox" disabled={!canEdit}
                              checked={allowance.isOnHold} onChange={e => updateAllowance(index, 'isOnHold', e.target.checked)}
                              className="rounded text-orange-600 focus:ring-orange-500" />
                            Hold
                          </label>
                          {canEdit && (
                            <button type="button" onClick={() => removeAllowance(index)} className="text-red-500 hover:bg-red-50 p-2 rounded-md transition-colors border border-transparent hover:border-red-200">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <datalist id="allowance-suggestions">
                  {suggestions.map((s, i) => (
                    <option key={i} value={s} />
                  ))}
                </datalist>
                
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-semibold text-green-800">Gross Salary (Without Fuel):</span>
                    <span className="text-lg font-bold text-green-900">LKR {fmt(gross)}</span>
                  </div>
                  <p className="text-[10px] text-green-600 text-right mt-1">* Fuel Allowance is calculated separately by the system based on company settings.</p>
                </div>
              </div>

              {/* OT Eligible Checkbox */}
              <div className="flex items-center gap-2 bg-orange-50 p-3 rounded-lg border border-orange-200">
                <input type="checkbox" id="otEligible" checked={otEligible} onChange={e => setOtEligible(e.target.checked)}
                  disabled={!canEdit} className="h-4 w-4 text-orange-600 rounded focus:ring-orange-500" />
                <label htmlFor="otEligible" className="text-sm font-medium text-orange-800 cursor-pointer">
                  Eligible for Overtime (OT) Pay
                </label>
              </div>

              {/* Deductions */}
              <div>
                <h3 className="text-sm font-bold text-red-700 mb-3 border-b border-red-200 pb-1 flex items-center gap-2">
                  <Wallet className="h-4 w-4" /> Deductions
                  <span className="ml-auto text-[10px] text-gray-500 font-normal flex items-center gap-1">
                    <Lock className="h-3 w-3" /> From company settings
                  </span>
                </h3>
                <div className="grid grid-cols-2 gap-4 mb-3">
                  <ReadOnlyCard label={`EPF - Employee (${epfEmployeeRate}%)`} value={epfEmp} color="red" hint="Deducted from salary" />
                  <ReadOnlyCard label="Welfare Deduction" value={welfareDeduction} color="red" hint="Fixed monthly deduction" />
                </div>
                <div className="bg-red-50 border border-red-300 rounded-lg p-3">
                  <div className="flex justify-between">
                    <span className="text-sm font-bold text-red-800">Total Deductions:</span>
                    <span className="text-lg font-bold text-red-900">- LKR {fmt(totalDeductions)}</span>
                  </div>
                </div>
              </div>

              {/* Net Pay */}
              <div className="bg-gradient-to-r from-emerald-50 to-green-50 border-2 border-emerald-300 rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm font-bold text-emerald-800">Net Pay (Take Home)</p>
                    <p className="text-[10px] text-emerald-600">Gross ({fmt(gross)}) - Deductions ({fmt(totalDeductions)})</p>
                  </div>
                  <span className="text-2xl font-bold text-emerald-900">LKR {fmt(netPay)}</span>
                </div>
              </div>

              {/* Entire Salary Hold Section */}
              <div className={`p-3 border rounded-lg flex items-center justify-between ${isSalaryOnHold ? 'bg-red-50 border-red-300' : 'bg-green-50 border-green-200'}`}>
                <div>
                  <h4 className={`text-sm font-bold flex items-center gap-1 ${isSalaryOnHold ? 'text-red-800' : 'text-green-800'}`}>
                    <PauseCircle className="h-4 w-4" /> Hold Entire Salary
                  </h4>
                  <p className={`text-[10px] max-w-lg mt-1 ${isSalaryOnHold ? 'text-red-600' : 'text-green-600'}`}>
                    {isSalaryOnHold 
                      ? 'This salary is currently ON HOLD. It will not be processed in Payroll Runs.' 
                      : 'This salary is active and will be processed in Payroll Runs.'}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {isSalaryOnHold && data?.id && (
                    <button 
                      type="button"
                      onClick={removeHold}
                      className="flex items-center gap-1 text-xs font-bold text-white bg-green-600 hover:bg-green-700 px-3 py-2 rounded-md transition-colors shadow-sm"
                    >
                      <Unlock className="h-3 w-3" /> Remove Hold Now
                    </button>
                  )}
                  <input type="checkbox" checked={isSalaryOnHold} onChange={e => setIsSalaryOnHold(e.target.checked)}
                    disabled={!canEdit} className={`w-5 h-5 rounded cursor-pointer ${isSalaryOnHold ? 'text-red-600 focus:ring-red-500' : 'text-green-600 focus:ring-green-500'}`} />
                </div>
              </div>

              {/* Employer Contributions */}
              <div>
                <h3 className="text-sm font-bold text-indigo-700 mb-3 border-b border-indigo-200 pb-1 flex items-center gap-2">
                  <Calculator className="h-4 w-4" /> Employer Contributions
                </h3>
                <div className="grid grid-cols-3 gap-3">
                  <ReadOnlyCard label={`EPF Employer (${epfEmployerRate}%)`} value={epfEmpyer} color="orange" hint="Company contributes" />
                  <ReadOnlyCard label={`ETF Employer (${etfEmployerRate}%)`} value={etfEmpyer} color="purple" hint="Company contributes" />
                  <ReadOnlyCard label="Welfare (Employer)" value={welfareEmployerContribution} color="purple" hint="Company contributes" />
                </div>
              </div>

              {/* Meta */}
              <div>
                <h3 className="text-sm font-bold text-gray-700 mb-3 border-b pb-1">📅 Effective & Notes</h3>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Effective From *" required>
                    <input type="date" required disabled={!canEdit}
                      value={effectiveFrom} onChange={e => setEffectiveFrom(e.target.value)}
                      className="w-full border rounded-lg p-2 text-sm disabled:bg-gray-100 focus:ring-2 focus:ring-gray-500 outline-none transition-all" />
                  </Field>
                  <Field label="Notes">
                    <input type="text" disabled={!canEdit}
                      value={notes} onChange={e => setNotes(e.target.value)}
                      placeholder="Optional remarks..."
                      className="w-full border rounded-lg p-2 text-sm disabled:bg-gray-100 focus:ring-2 focus:ring-gray-500 outline-none transition-all" />
                  </Field>
                </div>
              </div>

              <div className="flex justify-between pt-4 border-t">
                <div>
                  {exists && canEdit && (
                    <button type="button" onClick={remove}
                      className="text-red-600 hover:bg-red-50 px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1 transition-colors">
                      <Trash2 className="h-4 w-4" /> Delete Structure
                    </button>
                  )}
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={onClose}
                    className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg text-sm font-medium transition-colors">
                    Cancel
                  </button>
                  {canEdit && (
                    <button type="submit" disabled={saving}
                      className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium flex items-center gap-2 disabled:opacity-50 transition-colors shadow-sm">
                      <Save className="h-4 w-4" />
                      {saving ? 'Saving...' : (exists ? 'Update Structure' : 'Create Structure')}
                    </button>
                  )}
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

// Helper Components
function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-700 mb-1">
        {label}{required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {children}
    </div>
  );
}

function ReadOnlyCard({ label, value, color, hint }: { label: string; value: number; color: 'red' | 'orange' | 'purple'; hint?: string; }) {
  const colors = {
    red: 'bg-red-50 border-red-200 text-red-800',
    orange: 'bg-orange-50 border-orange-200 text-orange-800',
    purple: 'bg-purple-50 border-purple-200 text-purple-800',
  };
  return (
    <div className={`border rounded-lg p-3 ${colors[color]}`}>
      <p className="text-[10px] font-bold opacity-70 flex items-center gap-1 uppercase tracking-wider">
        <Lock className="h-3 w-3" /> {label}
      </p>
      <p className="text-base font-bold mt-1">LKR {fmt(value)}</p>
      {hint && <p className="text-[9px] opacity-60 mt-0.5 font-medium">{hint}</p>}
    </div>
  );
}