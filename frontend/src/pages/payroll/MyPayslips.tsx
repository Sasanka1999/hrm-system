import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  FileText, Calendar, Eye, X, Printer, Loader2, Inbox } from 'lucide-react';

interface Payslip {
  id: number;
  payrollRunId: number;
  periodYear: number;
  periodMonth: number;
  companyName: string;
  empNo: string;
  employeeName: string;
  designation: string;
  department: string;
  basicSalary: number;
  hra: number;
  transportAllowance: number;
  otherAllowances: number;
  grossSalary: number;
  epfEmployee: number;
  welfareDeduction: number;
  loanDeduction: number;
  customDeduction: number;
  customDeductionNotes: string | null;
  totalDeductions: number;
  netPay: number;
  epfEmployer: number;
  etfEmployer: number;
  welfareEmployer: number;
  costToCompany: number;
  epfEmployeeRate: number;
  epfEmployerRate: number;
  etfEmployerRate: number;
  paid: boolean;
  paidAt: string | null;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

const fmt = (n: number | undefined | null) =>
  n == null ? '0.00' : Number(n).toLocaleString('en-LK', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });

export default function MyPayslips() {
  const [payslips, setPayslips] = useState<Payslip[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewPayslip, setViewPayslip] = useState<Payslip | null>(null);

  useEffect(() => {
    axiosClient.get('/payroll/my-payslips')
      .then(res => setPayslips(res.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400">
        <Loader2 className="h-8 w-8 animate-spin mb-3" />
        <p className="text-sm">Loading your payslips...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 print:max-w-full print:m-0 print:p-0">
      
      {/* Page Header (Hidden on Print) */}
      <div className="print:hidden">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
            <FileText className="h-6 w-6" />
          </div>
          My Payslips
        </h1>
        <p className="text-gray-500 text-sm mt-2 ml-11">
          View and download your monthly payslips.
        </p>
      </div>

      {/* Main Content (Hidden on Print) */}
      <div className="print:hidden">
        {payslips.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center">
            <div className="inline-flex p-4 bg-slate-100 rounded-full mb-4">
              <Inbox className="h-8 w-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-700 mb-1">No Payslips Found</h3>
            <p className="text-sm text-slate-500">
              Your payslips will appear here once HR generates the monthly payroll.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {payslips.map(p => (
              <div
                key={p.id}
                className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-indigo-300 transition-all cursor-pointer group overflow-hidden"
                onClick={() => setViewPayslip(p)}
              >
                <div className="p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="bg-indigo-50 p-2.5 rounded-lg text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      <Calendar className="h-5 w-5" />
                    </div>
                    {p.paid ? (
                      <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-md font-bold uppercase tracking-wide">
                        Paid
                      </span>
                    ) : (
                      <span className="text-[10px] bg-amber-100 text-amber-700 px-2.5 py-1 rounded-md font-bold uppercase tracking-wide">
                        Pending
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-slate-800 text-lg">
                    {MONTHS[p.periodMonth - 1]} {p.periodYear}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">{p.companyName}</p>

                  <div className="mt-5 pt-4 border-t border-slate-100">
                    <div className="flex justify-between items-baseline">
                      <span className="text-xs font-semibold text-slate-500 uppercase">Net Pay</span>
                      <span className="text-xl font-bold text-slate-800">
                        LKR {fmt(p.netPay)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="bg-slate-50 px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Gross: LKR {fmt(p.grossSalary)}</span>
                  <span className="flex items-center gap-1 text-indigo-600 group-hover:translate-x-1 transition-transform">
                    View <Eye className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Print-Optimized Modal */}
      {viewPayslip && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-start justify-center z-50 p-4 overflow-y-auto print:bg-white print:static print:p-0 print:block print:overflow-visible">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl my-8 print:shadow-none print:my-0 print:rounded-none print:w-full print:max-w-full">
            
            {/* Modal Header (Hidden on Print) */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 rounded-t-2xl print:hidden">
              <h2 className="text-lg font-bold text-slate-800">Payslip Details</h2>
              <div className="flex gap-2">
                <button
                  onClick={handlePrint}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-semibold flex items-center gap-2 transition-colors"
                >
                  <Printer className="h-4 w-4" /> Print / Save PDF
                </button>
                <button onClick={() => setViewPayslip(null)} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full transition-colors">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Payslip Content (This is what gets printed) */}
            <div className="p-8 print:p-0">
              
              {/* Company Header */}
              <div className="text-center mb-8 pb-6 border-b-2 border-slate-800">
                <h1 className="text-3xl font-extrabold text-slate-900 uppercase tracking-widest">{viewPayslip.companyName}</h1>
                <p className="text-sm font-semibold text-slate-600 mt-2 uppercase tracking-wider">Employee Payslip</p>
                <p className="text-xs text-slate-500 mt-2">
                  For the month of <span className="font-bold text-slate-800">{MONTHS[viewPayslip.periodMonth - 1]} {viewPayslip.periodYear}</span>
                </p>
              </div>

              {/* Employee Info Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8 text-sm">
                <InfoBlock label="Employee Name" value={viewPayslip.employeeName} />
                <InfoBlock label="Employee No" value={viewPayslip.empNo} />
                <InfoBlock label="Designation" value={viewPayslip.designation || '-'} />
                <InfoBlock label="Department" value={viewPayslip.department || '-'} />
              </div>

              {/* Tables Container */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                
                {/* Earnings */}
                <div>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b-2 border-slate-800">
                        <th className="text-left py-2 font-bold text-slate-800 uppercase tracking-wider text-xs">Earnings</th>
                        <th className="text-right py-2 font-bold text-slate-800 uppercase tracking-wider text-xs">Amount (LKR)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <Row label="Basic Salary" value={viewPayslip.basicSalary} />
                      {viewPayslip.hra > 0 && <Row label="House Rent Allowance" value={viewPayslip.hra} />}
                      {viewPayslip.transportAllowance > 0 && <Row label="Transport Allowance" value={viewPayslip.transportAllowance} />}
                      {viewPayslip.otherAllowances > 0 && <Row label="Other Allowances" value={viewPayslip.otherAllowances} />}
                      <tr className="border-t-2 border-slate-800 font-bold bg-slate-50 print:bg-transparent">
                        <td className="py-2 uppercase text-xs">Gross Salary</td>
                        <td className="py-2 text-right font-mono">{fmt(viewPayslip.grossSalary)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Deductions */}
                <div>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b-2 border-slate-800">
                        <th className="text-left py-2 font-bold text-slate-800 uppercase tracking-wider text-xs">Deductions</th>
                        <th className="text-right py-2 font-bold text-slate-800 uppercase tracking-wider text-xs">Amount (LKR)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <Row label={`EPF - Employee (${viewPayslip.epfEmployeeRate}%)`} value={viewPayslip.epfEmployee} />
                      {viewPayslip.welfareDeduction > 0 && <Row label="Welfare" value={viewPayslip.welfareDeduction} />}
                      {viewPayslip.loanDeduction > 0 && <Row label="Loan / Advance Installment" value={viewPayslip.loanDeduction} />}
                      {viewPayslip.customDeduction > 0 && (
                        <Row label={`Other Deductions (${viewPayslip.customDeductionNotes || 'Custom'})`} value={viewPayslip.customDeduction} />
                      )}
                      <tr className="border-t-2 border-slate-800 font-bold bg-slate-50 print:bg-transparent">
                        <td className="py-2 uppercase text-xs">Total Deductions</td>
                        <td className="py-2 text-right font-mono">{fmt(viewPayslip.totalDeductions)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Net Pay Highlight */}
              <div className="bg-slate-800 text-white rounded-xl p-5 flex justify-between items-center print:bg-white print:text-black print:border-2 print:border-slate-800">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-300 print:text-slate-600">Net Pay (Take Home)</p>
                  <p className="text-3xl font-bold mt-1">LKR {fmt(viewPayslip.netPay)}</p>
                </div>
                {viewPayslip.paid && (
                  <div className="text-right">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-300 print:text-slate-600">Paid on</p>
                    <p className="text-sm font-bold mt-1">{new Date(viewPayslip.paidAt!).toLocaleDateString()}</p>
                  </div>
                )}
              </div>

              {/* Employer Contributions */}
              <div className="mt-8 pt-6 border-t border-slate-200 text-xs text-slate-500">
                <p className="font-bold text-slate-700 mb-3 uppercase tracking-wider">Employer Contributions (For Information)</p>
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-slate-50 p-3 rounded-lg print:bg-transparent print:p-0">
                    <span className="block text-slate-400 print:text-slate-600">EPF Employer ({viewPayslip.epfEmployerRate}%)</span>
                    <span className="block font-mono font-semibold text-slate-700 mt-1">{fmt(viewPayslip.epfEmployer)}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg print:bg-transparent print:p-0">
                    <span className="block text-slate-400 print:text-slate-600">ETF Employer ({viewPayslip.etfEmployerRate}%)</span>
                    <span className="block font-mono font-semibold text-slate-700 mt-1">{fmt(viewPayslip.etfEmployer)}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg print:bg-transparent print:p-0">
                    <span className="block text-slate-400 print:text-slate-600">Welfare Employer</span>
                    <span className="block font-mono font-semibold text-slate-700 mt-1">{fmt(viewPayslip.welfareEmployer)}</span>
                  </div>
                </div>
                <div className="mt-4 text-right">
                  <p className="text-sm">
                    Cost to Company (CTC): <strong className="text-slate-800 text-base">LKR {fmt(viewPayslip.costToCompany)}</strong>
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div className="mt-10 pt-4 border-t border-slate-200 text-center text-[10px] text-slate-400 print:text-slate-500">
                This is a system-generated payslip and does not require a signature.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// HELPERS
// ============================================================
function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5 print:text-slate-600">{label}</p>
      <p className="font-semibold text-slate-800">{value}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <tr className="border-b border-slate-100 print:border-slate-300">
      <td className="py-2 text-slate-600 print:text-black">{label}</td>
      <td className="py-2 text-right font-mono text-slate-700 print:text-black">{fmt(value)}</td>
    </tr>
  );
}