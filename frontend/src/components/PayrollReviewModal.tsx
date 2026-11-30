import { useEffect, useState } from "react";
import axiosClient from "../api/axiosClient";
import { X, Search, Edit2, Play, AlertTriangle } from "lucide-react";
import SalaryStructureModal from "./SalaryStructureModal"; // ඔබේ පරණ එක

interface Props {
  companyId: number;
  year: number;
  month: number;
  onClose: () => void;
  onConfirm: () => void;
}

// 🆕 අලුත් දත්ත එක්ක Interface එක
interface PreviewData {
  employeeId: number;
  empNo: string;
  employeeName: string;
  basicSalary: number;
  estimatedGross: number;
  totalDeductions: number;
  estimatedNetPay: number;
  isSalaryOnHold: boolean;
}

export default function PayrollReviewModal({ companyId, year, month, onClose, onConfirm }: Props) {
  const [data, setData] = useState<PreviewData[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // 🆕 Salary Edit Modal එක පටන් ගන්න State
  const [editEmp, setEditEmp] = useState<{ id: number; name: string; empNo: string } | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      // 🆕 year සහ month එකත් API එකට යවනවා
      const res = await axiosClient.get(`/payroll/runs/preview?companyId=${companyId}&year=${year}&month=${month}`);
      setData(res.data);
    } catch (err) {
      alert("Failed to load preview data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [companyId, year, month]);

  const filteredData = data.filter(d => 
    d.empNo.toLowerCase().includes(search.toLowerCase()) || 
    d.employeeName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="px-6 py-4 border-b flex justify-between items-center bg-gray-50 rounded-t-xl">
          <div>
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <Play className="h-5 w-5 text-green-600" /> Pre-Payroll Review
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Review salaries and calculations before generating payroll.
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition">
            <X size={20} />
          </button>
        </div>

        {/* Toolbar */}
        <div className="p-4 border-b flex justify-between items-center bg-white">
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search by Emp No or Name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 text-sm outline-none"
            />
          </div>
          <div className="text-sm font-medium text-gray-600">
            Total Employees: <span className="text-blue-600 font-bold">{filteredData.length}</span>
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto p-4">
          {loading ? (
            <div className="text-center py-10 text-gray-500">Loading Preview...</div>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-100 text-gray-600 sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="p-3">Emp No</th>
                  <th className="p-3">Name</th>
                  <th className="p-3 text-right">Basic Salary</th>
                  {/* 🆕 අලුත් Columns */}
                  <th className="p-3 text-right">Gross Pay</th>
                  <th className="p-3 text-right">Deductions</th>
                  <th className="p-3 text-right font-bold text-green-700">Net Pay</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredData.map((emp) => (
                  <tr key={emp.employeeId} className={`hover:bg-gray-50 ${emp.isSalaryOnHold ? 'bg-red-50/30' : ''}`}>
                    <td className="p-3 font-mono font-medium">{emp.empNo}</td>
                    <td className="p-3 font-medium text-gray-800">{emp.employeeName}</td>
                    <td className="p-3 text-right text-gray-600">
                      {Number(emp.basicSalary).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
                    </td>
                    
                    {/* 🆕 අලුත් දත්ත පෙන්නන තැන් */}
                    <td className="p-3 text-right text-gray-700">
                      {Number(emp.estimatedGross).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-3 text-right text-red-500">
                      -{Number(emp.totalDeductions).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-3 text-right font-bold text-green-700 bg-green-50/50">
                      {Number(emp.estimatedNetPay).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
                    </td>

                    <td className="p-3 text-center">
                      {emp.isSalaryOnHold ? (
                        <span className="inline-flex items-center gap-1 bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-bold">
                          <AlertTriangle size={12}/> On Hold
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => setEditEmp({ id: emp.employeeId, name: emp.employeeName, empNo: emp.empNo })}
                        className="text-blue-600 hover:bg-blue-50 p-1.5 rounded transition"
                        title="Edit Salary Structure"
                      >
                        <Edit2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredData.length === 0 && (
                  <tr><td colSpan={8} className="p-8 text-center text-gray-500">No employees found matching your search.</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t bg-gray-50 rounded-b-xl flex justify-between items-center">
          <p className="text-xs text-gray-500 flex items-center gap-1">
            <AlertTriangle size={14} className="text-yellow-500"/>
            Employees marked as "On Hold" will be excluded from this payroll run.
          </p>
          <div className="flex gap-3">
            <button onClick={onClose} className="px-5 py-2.5 text-gray-700 hover:bg-gray-200 rounded-lg text-sm font-medium transition">
              Cancel
            </button>
            <button 
              onClick={onConfirm} 
              className="px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-bold shadow-sm flex items-center gap-2 transition"
            >
              <Play size={16}/> Confirm & Generate
            </button>
          </div>
        </div>
      </div>

      {/* Salary Edit Modal Popup */}
      {editEmp && (
        <SalaryStructureModal
          employeeId={editEmp.id}
          employeeName={editEmp.name}
          empNo={editEmp.empNo}
          onClose={() => {
            setEditEmp(null);
            fetchData(); // Edit කරලා ඉවර වුණාම ලිස්ට් එක Refresh කරන්න
          }}
        />
      )}
    </div>
  );
}