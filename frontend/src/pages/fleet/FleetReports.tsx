import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import DataTable, { type Column } from '../../components/DataTable';
import { 
  BarChart3, Loader2, Filter, 
  FileSpreadsheet, AlertTriangle
} from 'lucide-react';

interface ReportData {
  employeeId: number; empNo: string; employeeName: string; vehicleNo: string;
  fuelType: string; officialKm: number; personalKm: number;
  fuelQuota: number; usedLiters: number; remainingLiters: number; allowanceLkr: number;
}

export default function FleetReports() {
  const [data, setData] = useState<ReportData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // 🆕 දිනය හරියටම YYYY-MM-DD විදියට ගන්නවා
  const [startDate, setStartDate] = useState(() => {
    const d = new Date(); 
    d.setDate(1); 
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      // 🆕 API Call එක හරියටම format කරලා යවනවා
      const res = await axiosClient.get(`/fleet/reports?startDate=${startDate}&endDate=${endDate}`);
      setData(res.data);
    } catch (err: any) { 
      console.error("Report Error:", err);
      setError(err.response?.data?.message || "Failed to load report data.");
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Export to CSV Function
  const handleExport = () => {
    const headers = ['Employee No', 'Employee Name', 'Vehicle No', 'Fuel Type', 'Official (KM)', 'Personal (KM)', 'Quota (L)', 'Used (L)', 'Remaining (L)', 'Allowance (LKR)'];
    const csvRows = [headers.join(',')];

    data.forEach(row => {
      const values = [
        row.empNo, `"${row.employeeName}"`, row.vehicleNo, row.fuelType,
        row.officialKm, row.personalKm, row.fuelQuota, row.usedLiters, row.remainingLiters, row.allowanceLkr
      ];
      csvRows.push(values.join(','));
    });

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `Fleet_Report_${startDate}_to_${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const columns: Column<ReportData>[] = [
    { 
      header: 'Employee / Vehicle', 
      accessor: 'employeeName',
      render: (r) => (
        <div>
          <div className="font-bold text-slate-800">{r.employeeName}</div>
          <div className="text-xs text-slate-500">{r.empNo} • {r.vehicleNo}</div>
        </div>
      )
    },
    { 
      header: 'Official (KM)', 
      accessor: 'officialKm', 
      render: (r) => <span className="font-semibold text-emerald-600">{r.officialKm ? r.officialKm.toFixed(2) : '0.00'}</span>
    },
    { 
      header: 'Personal (KM)', 
      accessor: 'personalKm', 
      render: (r) => <span className="font-semibold text-rose-600">{r.personalKm ? r.personalKm.toFixed(2) : '0.00'}</span>
    },
    {
      header: 'Fuel Type',
      accessor: 'fuelType',
      render: (r) => <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded text-xs font-bold">{r.fuelType}</span>
    },
    { 
      header: 'Quota / Allowance', 
      accessor: 'fuelQuota',
      render: (r) => {
        if (r.fuelType === 'LITERS') return <span className="font-bold text-blue-600">{r.fuelQuota} L</span>;
        if (r.fuelType === 'DISTANCE' || r.fuelType === 'FIXED') return <span className="font-bold text-blue-600">LKR {r.allowanceLkr?.toFixed(2)}</span>;
        return <span className="text-slate-400">-</span>;
      }
    },
    { 
      header: 'Used / Remaining', 
      accessor: 'usedLiters',
      render: (r) => {
        if (r.fuelType === 'LITERS') {
          return (
            <div className="flex flex-col text-xs font-semibold">
              <span className="text-slate-700">Used: {r.usedLiters?.toFixed(2)} L</span>
              <span className={r.remainingLiters < 0 ? 'text-rose-600' : 'text-emerald-600'}>
                Rem: {r.remainingLiters?.toFixed(2)} L
              </span>
            </div>
          );
        }
        return <span className="text-slate-400">-</span>;
      }
    }
  ];

  const totalOfficialKm = data.reduce((acc, curr) => acc + (curr.officialKm || 0), 0);
  const totalPersonalKm = data.reduce((acc, curr) => acc + (curr.personalKm || 0), 0);
  const totalAllowance = data.reduce((acc, curr) => acc + (curr.allowanceLkr || 0), 0);

  return (
    <div className="max-w-[1400px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-4 mt-2 bg-gradient-to-r from-[#003366] to-[#1e5a96] p-6 rounded-2xl shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
        <div className="relative z-10 flex items-center gap-4">
          <div className="p-3 bg-white/10 backdrop-blur-md rounded-xl shadow-lg border border-white/20">
            <BarChart3 className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Fleet & Fuel Reports</h1>
            <p className="text-blue-100 text-sm mt-1 font-medium">Analyze Official vs Personal travel and Fuel consumption.</p>
          </div>
        </div>
        <div className="relative z-10 flex items-center gap-2">
           <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="rounded-xl border border-white/20 bg-white/10 text-white px-3 py-2 text-sm font-bold backdrop-blur-md focus:outline-none" />
           <span className="text-white font-bold">-</span>
           <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="rounded-xl border border-white/20 bg-white/10 text-white px-3 py-2 text-sm font-bold backdrop-blur-md focus:outline-none" />
           <button onClick={fetchData} className="bg-[#f97316] hover:bg-[#ea580c] text-white p-2.5 rounded-xl shadow-md transition-all"><Filter className="h-4 w-4" /></button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-sm font-bold text-slate-500 uppercase tracking-wide">Official Distance</p>
          <p className="text-3xl font-extrabold text-emerald-600 mt-2">{totalOfficialKm.toFixed(2)} km</p>
          <p className="text-xs text-slate-400 mt-1">Approved by Supervisors</p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-sm font-bold text-slate-500 uppercase tracking-wide">Personal Distance</p>
          <p className="text-3xl font-extrabold text-rose-600 mt-2">{totalPersonalKm.toFixed(2)} km</p>
          <p className="text-xs text-slate-400 mt-1">Pending or Rejected Trips</p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-sm font-bold text-slate-500 uppercase tracking-wide">Total Allowance Spent</p>
          <p className="text-3xl font-extrabold text-blue-600 mt-2">LKR {totalAllowance.toFixed(2)}</p>
          <p className="text-xs text-slate-400 mt-1">Based on Distance & Fixed</p>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-4">
        <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center bg-slate-50 rounded-t-xl">
           <h3 className="font-bold text-slate-800">Employee-wise Breakdown</h3>
           <button onClick={handleExport} disabled={data.length === 0} className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg hover:bg-emerald-100 transition disabled:opacity-50">
             <FileSpreadsheet className="h-4 w-4" /> Export Excel
           </button>
        </div>
        
        {error && <div className="p-4 bg-rose-50 text-rose-700 font-bold text-sm m-4 rounded-lg flex items-center gap-2"><AlertTriangle className="h-4 w-4"/> {error}</div>}

        {loading ? (
          <div className="p-20 text-center"><Loader2 className="h-10 w-10 text-[#005b9f] animate-spin mx-auto mb-4" /></div>
        ) : (
          <DataTable data={data} columns={columns} searchPlaceholder="Search by employee..." />
        )}
      </div>
    </div>
  );
}