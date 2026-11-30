import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import {
  X, Wallet } from 'lucide-react';

interface Props {
  employeeId: number;
  employeeName: string;
  onClose: () => void;
}

interface Loan {
  id: number;
  loanType: string;
  totalAmount: number;
  remainingAmount: number;
  monthlyInstallment: number;
  status: string;
  startDate: string;
}

interface Deduction {
  id: number;
  reason: string;
  amount: number;
  targetMonth: number;
  targetYear: number;
  status: string;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const fmt = (n: number) => Number(n).toLocaleString('en-LK', { minimumFractionDigits: 2 });

export default function EmployeeFinancesModal({ employeeId, employeeName, onClose }: Props) {
  const [activeTab, setActiveTab] = useState<'LOANS' | 'DEDUCTIONS'>('LOANS');
  const [loans, setLoans] = useState<Loan[]>([]);
  const [deductions, setDeductions] = useState<Deduction[]>([]);
  const [loading, setLoading] = useState(true);

  // Forms
  const [loanForm, setLoanForm] = useState({ type: 'LOAN', total: '', monthly: '', date: new Date().toISOString().split('T')[0] });
  const [dedForm, setDedForm] = useState({ reason: '', amount: '', month: new Date().getMonth() + 1, year: new Date().getFullYear() });

  const loadData = async () => {
    setLoading(true);
    try {
      const [lRes, dRes] = await Promise.all([
        axiosClient.get(`/finance/loans/employee/${employeeId}`),
        axiosClient.get(`/finance/deductions/employee/${employeeId}`)
      ]);
      setLoans(lRes.data);
      setDeductions(dRes.data);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, [employeeId]);

  const addLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axiosClient.post(`/finance/loans/employee/${employeeId}`, {
        loanType: loanForm.type, totalAmount: Number(loanForm.total),
        monthlyInstallment: Number(loanForm.monthly), startDate: loanForm.date
      });
      setLoanForm({ type: 'LOAN', total: '', monthly: '', date: new Date().toISOString().split('T')[0] });
      loadData();
    } catch (err) { alert('Error adding loan'); }
  };

  const addDeduction = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axiosClient.post(`/finance/deductions/employee/${employeeId}`, {
        reason: dedForm.reason, amount: Number(dedForm.amount),
        targetMonth: Number(dedForm.month), targetYear: Number(dedForm.year)
      });
      setDedForm({ reason: '', amount: '', month: new Date().getMonth() + 1, year: new Date().getFullYear() });
      loadData();
    } catch (err) { alert('Error adding deduction'); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 backdrop-blur-sm overflow-y-auto py-10">
      <div className="bg-white rounded-xl shadow-xl w-[800px] my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div>
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <Wallet className="h-5 w-5 text-indigo-600" /> Employee Finances
            </h2>
            <p className="text-xs text-gray-500">{employeeName}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <div className="flex border-b">
          <button onClick={() => setActiveTab('LOANS')} className={`flex-1 py-3 text-sm font-bold border-b-2 ${activeTab === 'LOANS' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500'}`}>
            Loans & Advances
          </button>
          <button onClick={() => setActiveTab('DEDUCTIONS')} className={`flex-1 py-3 text-sm font-bold border-b-2 ${activeTab === 'DEDUCTIONS' ? 'border-red-600 text-red-600' : 'border-transparent text-gray-500'}`}>
            Ad-hoc Deductions (කැපීම්)
          </button>
        </div>

        <div className="p-6">
          {loading ? <div className="text-center text-gray-500">Loading...</div> : (
            <>
              {/* LOANS TAB */}
              {activeTab === 'LOANS' && (
                <div className="space-y-6">
                  <form onSubmit={addLoan} className="bg-gray-50 border p-4 rounded-lg grid grid-cols-5 gap-3 items-end">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-600 mb-1">Type</label>
                      <select value={loanForm.type} onChange={e => setLoanForm({...loanForm, type: e.target.value})} className="w-full border rounded p-1.5 text-sm">
                        <option value="LOAN">Loan</option>
                        <option value="ADVANCE">Advance</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-600 mb-1">Total Amount</label>
                      <input type="number" required value={loanForm.total} onChange={e => setLoanForm({...loanForm, total: e.target.value})} className="w-full border rounded p-1.5 text-sm" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-600 mb-1">Monthly Deduct</label>
                      <input type="number" required value={loanForm.monthly} onChange={e => setLoanForm({...loanForm, monthly: e.target.value})} className="w-full border rounded p-1.5 text-sm" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-600 mb-1">Start Date</label>
                      <input type="date" required value={loanForm.date} onChange={e => setLoanForm({...loanForm, date: e.target.value})} className="w-full border rounded p-1.5 text-sm" />
                    </div>
                    <button type="submit" className="bg-indigo-600 text-white rounded py-1.5 text-sm font-medium hover:bg-indigo-700 h-8">Add</button>
                  </form>

                  <table className="w-full text-sm">
                    <thead className="bg-gray-100 text-gray-600">
                      <tr>
                        <th className="text-left px-3 py-2">Type</th>
                        <th className="text-right px-3 py-2">Total</th>
                        <th className="text-right px-3 py-2">Remaining</th>
                        <th className="text-right px-3 py-2">Monthly</th>
                        <th className="text-center px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loans.map(l => (
                        <tr key={l.id} className="border-b">
                          <td className="px-3 py-2 font-medium">{l.loanType}</td>
                          <td className="px-3 py-2 text-right">{fmt(l.totalAmount)}</td>
                          <td className="px-3 py-2 text-right font-bold text-red-600">{fmt(l.remainingAmount)}</td>
                          <td className="px-3 py-2 text-right">{fmt(l.monthlyInstallment)}</td>
                          <td className="px-3 py-2 text-center">
                            <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${l.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                              {l.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {loans.length === 0 && <tr><td colSpan={5} className="text-center py-6 text-gray-400">No loans found.</td></tr>}
                    </tbody>
                  </table>
                </div>
              )}

              {/* DEDUCTIONS TAB */}
              {activeTab === 'DEDUCTIONS' && (
                <div className="space-y-6">
                  <form onSubmit={addDeduction} className="bg-red-50/50 border border-red-100 p-4 rounded-lg grid grid-cols-5 gap-3 items-end">
                    <div className="col-span-2">
                      <label className="block text-[10px] font-bold text-gray-600 mb-1">Reason (හේතුව)</label>
                      <input type="text" required placeholder="e.g. Item purchase, Theft" value={dedForm.reason} onChange={e => setDedForm({...dedForm, reason: e.target.value})} className="w-full border rounded p-1.5 text-sm" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-600 mb-1">Amount</label>
                      <input type="number" required value={dedForm.amount} onChange={e => setDedForm({...dedForm, amount: e.target.value})} className="w-full border rounded p-1.5 text-sm" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-600 mb-1">Target Month</label>
                      <select value={dedForm.month} onChange={e => setDedForm({...dedForm, month: Number(e.target.value)})} className="w-full border rounded p-1.5 text-sm">
                        {MONTHS.map((m, i) => <option key={i} value={i+1}>{m}</option>)}
                      </select>
                    </div>
                    <button type="submit" className="bg-red-600 text-white rounded py-1.5 text-sm font-medium hover:bg-red-700 h-8">Add</button>
                  </form>

                  <table className="w-full text-sm">
                    <thead className="bg-gray-100 text-gray-600">
                      <tr>
                        <th className="text-left px-3 py-2">Reason</th>
                        <th className="text-right px-3 py-2">Amount</th>
                        <th className="text-center px-3 py-2">Target Period</th>
                        <th className="text-center px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {deductions.map(d => (
                        <tr key={d.id} className="border-b">
                          <td className="px-3 py-2 font-medium">{d.reason}</td>
                          <td className="px-3 py-2 text-right font-bold text-red-600">{fmt(d.amount)}</td>
                          <td className="px-3 py-2 text-center">{MONTHS[d.targetMonth - 1]} {d.targetYear}</td>
                          <td className="px-3 py-2 text-center">
                            <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${d.status === 'APPLIED' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                              {d.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {deductions.length === 0 && <tr><td colSpan={4} className="text-center py-6 text-gray-400">No custom deductions.</td></tr>}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}