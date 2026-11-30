import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import DataTable, { type Column } from '../../components/DataTable';
import { 
  Car, MapPin, Loader2, X, 
  CheckCircle2, XCircle, Gauge, FileImage, FileSpreadsheet, Filter
} from 'lucide-react';

interface VehicleTrip {
  id: number; employeeId: number; employeeName: string; employeeNo: string;
  startLat: number; startLng: number; endLat: number | null; endLng: number | null;
  distanceKm: number; reason: string; status: string; approvalStatus: string; tripType: string; 
  vehicleNo: string; startTime: string; endTime: string | null; approvedByName: string | null;
}

interface MeterReading {
  id: number; employeeId: number; employeeName: string; readingDate: string;
  readingType: string; odometerValue: number; photoUrl: string | null; isAiVerified: boolean;
}

export default function FleetManagement() {
  const [activeTab, setActiveTab] = useState<'TRIPS' | 'METERS'>('TRIPS');
  const [trips, setTrips] = useState<VehicleTrip[]>([]);
  const [meters, setMeters] = useState<MeterReading[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTrip, setSelectedTrip] = useState<VehicleTrip | null>(null);

  // 🆕 Date Filters
  const [tripDateFilter, setTripDateFilter] = useState('');
  const [meterDateFilter, setMeterDateFilter] = useState('');

  const API_IMAGE_URL = 'http://localhost:8080';

  const fetchData = async () => {
    setLoading(true);
    try {
      const [tripRes, meterRes] = await Promise.all([
        axiosClient.get('/fleet/trips/all').catch(() => ({ data: [] })),
        axiosClient.get('/fleet/meter/all').catch(() => ({ data: [] }))
      ]);

      // 🆕 අලුත්ම ට්‍රිප් එක උඩට එන්න Sort කළා (Latest Date First)
      const sortedTrips = [...tripRes.data].sort(
        (a: VehicleTrip, b: VehicleTrip) => 
          new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
      );

      // 🆕 මීටර් රීඩින්ග්ස් ටිකත් අලුත්ම එක උඩට එන්න Sort කළා
      const sortedMeters = [...meterRes.data].sort(
        (a: MeterReading, b: MeterReading) => 
          new Date(b.readingDate).getTime() - new Date(a.readingDate).getTime()
      );

      setTrips(sortedTrips);
      setMeters(sortedMeters);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleApprove = async (id: number, status: 'APPROVED' | 'REJECTED') => {
    if(!window.confirm(`Mark this trip as ${status === 'APPROVED' ? 'OFFICIAL' : 'PERSONAL'}?`)) return;
    try {
      await axiosClient.put(`/fleet/trips/${id}/approve?status=${status}`);
      fetchData();
    } catch(e) { alert("Failed to update trip status."); }
  };

  // 🆕 Filter Arrays by Date
  const filteredTrips = trips.filter(t => tripDateFilter ? t.startTime.startsWith(tripDateFilter) : true);
  const filteredMeters = meters.filter(m => meterDateFilter ? m.readingDate.startsWith(meterDateFilter) : true);

  // 🆕 Export Functions (Filtered Data)
  const exportTrips = () => {
    const headers = ['Employee No', 'Employee Name', 'Date', 'Vehicle', 'Reason', 'Distance (KM)', 'Status', 'Approval', 'Approved By'];
    const csvRows = [headers.join(',')];
    filteredTrips.forEach(t => {
      csvRows.push([
        t.employeeNo, `"${t.employeeName}"`, new Date(t.startTime).toLocaleDateString(), 
        t.vehicleNo || 'N/A', `"${t.reason}"`, t.distanceKm, t.status, t.approvalStatus, `"${t.approvedByName || '-'}"`
      ].join(','));
    });
    downloadCSV(csvRows, 'Fleet_Trips_Report.csv');
  };

  const exportMeters = () => {
    const headers = ['Employee Name', 'Date', 'Type', 'Odometer Value', 'AI Verified'];
    const csvRows = [headers.join(',')];
    filteredMeters.forEach(m => {
      csvRows.push([
        `"${m.employeeName}"`, new Date(m.readingDate).toLocaleDateString(), 
        m.readingType, m.odometerValue, m.isAiVerified ? 'YES' : 'NO'
      ].join(','));
    });
    downloadCSV(csvRows, 'Meter_Readings_Report.csv');
  };

  const downloadCSV = (csvRows: string[], filename: string) => {
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const tripColumns: Column<VehicleTrip>[] = [
    { header: 'Employee', accessor: 'employeeName', render: (r) => (
        <div><div className="font-bold text-slate-800">{r.employeeName}</div><div className="text-xs text-slate-500">{r.employeeNo}</div></div>
      ) 
    },
    { header: 'Vehicle / Reason', accessor: 'reason', render: (r) => (
        <div>
          <div className="text-xs font-bold text-[#005b9f] bg-blue-50 px-2 py-1 rounded w-max mb-1">{r.vehicleNo || 'No Vehicle'}</div>
          <span className="text-sm text-slate-600 font-medium">{r.reason}</span>
        </div>
      ) 
    },
    { header: 'Date', accessor: 'startTime', render: (r) => (
        <span className="text-sm font-semibold text-slate-700">
          {new Date(r.startTime).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
        </span>
      )
    },
    { header: 'Distance', accessor: 'distanceKm', render: (r) => (
        <span className="font-extrabold px-2.5 py-1 rounded-md border text-blue-700 bg-blue-50 border-blue-200">{r.distanceKm ? r.distanceKm.toFixed(2) : '0.00'} km</span>
      )
    },
    { header: 'Approved By', accessor: 'approvedByName', render: (r) => (
        <span className="text-sm font-semibold text-slate-700">{r.approvedByName || '-'}</span>
      )
    },
    { header: 'Approval Status', accessor: 'approvalStatus', render: (r) => {
        if (r.approvalStatus === 'PENDING') return <span className="bg-amber-50 text-amber-700 px-2 py-1 rounded text-xs font-bold border border-amber-200">PENDING</span>;
        if (r.approvalStatus === 'APPROVED') return (
          <div className="flex flex-col">
            <span className="bg-emerald-50 text-emerald-700 px-2 py-1 rounded text-xs font-bold border border-emerald-200 w-max">OFFICIAL</span>
          </div>
        );
        return <span className="bg-rose-50 text-rose-700 px-2 py-1 rounded text-xs font-bold border border-rose-200">PERSONAL</span>;
      }
    },
    { header: 'Actions', accessor: 'id', render: (r) => (
        <div className="flex items-center gap-2">
          <button onClick={() => setSelectedTrip(r)} className="p-2 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition" title="View Map"><MapPin className="h-4 w-4"/></button>
          {r.status === 'COMPLETED' && r.approvalStatus === 'PENDING' && (
            <>
              <button onClick={() => handleApprove(r.id, 'APPROVED')} className="p-2 text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition" title="Mark as Official"><CheckCircle2 className="h-4 w-4"/></button>
              <button onClick={() => handleApprove(r.id, 'REJECTED')} className="p-2 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition" title="Mark as Personal"><XCircle className="h-4 w-4"/></button>
            </>
          )}
        </div>
      )
    }
  ];

  const meterColumns: Column<MeterReading>[] = [
    { header: 'Employee', accessor: 'employeeName', render: (r) => <span className="font-bold text-slate-800">{r.employeeName}</span> },
    { header: 'Date', accessor: 'readingDate', render: (r) => <span className="text-sm font-semibold text-slate-600">{new Date(r.readingDate).toLocaleDateString('en-GB')}</span> },
    { header: 'Type', accessor: 'readingType', render: (r) => (
        <span className={`px-2 py-1 rounded text-xs font-bold border ${r.readingType === 'START' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-orange-50 text-orange-700 border-orange-200'}`}>
          {r.readingType}
        </span>
      )
    },
    { header: 'Odometer', accessor: 'odometerValue', render: (r) => <span className="font-mono font-bold text-lg text-slate-700 flex items-center gap-1.5"><Gauge className="h-4 w-4 text-slate-400" /> {r.odometerValue}</span> },
    { header: 'Photo', accessor: 'photoUrl', render: (r) => r.photoUrl ? (
        <a href={`${API_IMAGE_URL}${r.photoUrl}`} target="_blank" rel="noreferrer" className="text-indigo-600 hover:text-indigo-800 font-semibold text-xs flex items-center gap-1"><FileImage className="h-4 w-4" /> View Image</a>
      ) : <span className="text-slate-400 text-xs italic">No Photo</span>
    }
  ];

  return (
    <div className="max-w-[1400px] mx-auto space-y-6 pb-12">
      <div className="bg-gradient-to-r from-[#003366] to-[#1e5a96] p-6 rounded-2xl shadow-lg flex items-center gap-4">
        <Car className="h-8 w-8 text-white" />
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Fleet Management</h1>
          <p className="text-blue-100 text-sm mt-1 font-medium">Approve trips, monitor routes, and verify official vs personal travel.</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-1">
        <button onClick={() => setActiveTab('TRIPS')} className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-bold rounded-xl transition-all ${activeTab === 'TRIPS' ? 'bg-[#005b9f] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}>
          <MapPin className="h-4 w-4" /> Vehicle Trips
        </button>
        <button onClick={() => setActiveTab('METERS')} className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-bold rounded-xl transition-all ${activeTab === 'METERS' ? 'bg-[#005b9f] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}>
          <Gauge className="h-4 w-4" /> Meter Readings
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-4">
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <input 
              type="date" 
              value={activeTab === 'TRIPS' ? tripDateFilter : meterDateFilter}
              onChange={e => activeTab === 'TRIPS' ? setTripDateFilter(e.target.value) : setMeterDateFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-700 outline-none focus:border-[#005b9f]" 
            />
            {(activeTab === 'TRIPS' ? tripDateFilter : meterDateFilter) && (
              <button onClick={() => activeTab === 'TRIPS' ? setTripDateFilter('') : setMeterDateFilter('')} className="text-xs text-rose-500 font-bold hover:underline">Clear</button>
            )}
          </div>

          <div>
            {activeTab === 'TRIPS' && (
              <button onClick={exportTrips} disabled={filteredTrips.length === 0} className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg hover:bg-emerald-100 transition disabled:opacity-50">
                <FileSpreadsheet className="h-4 w-4" /> Export Trips (CSV)
              </button>
            )}
            {activeTab === 'METERS' && (
              <button onClick={exportMeters} disabled={filteredMeters.length === 0} className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg hover:bg-emerald-100 transition disabled:opacity-50">
                <FileSpreadsheet className="h-4 w-4" /> Export Meter Readings (CSV)
              </button>
            )}
          </div>
        </div>

        {/* 🆕 Table Area: Sticky Header & Scrollable */}
        <div className="max-h-[600px] overflow-y-auto rounded-xl border border-slate-100 relative">
          {loading ? (
            <div className="p-20 text-center"><Loader2 className="h-10 w-10 text-[#005b9f] animate-spin mx-auto mb-4" /></div>
          ) : (
            <>
              {activeTab === 'TRIPS' && <DataTable data={filteredTrips} columns={tripColumns} searchPlaceholder="Search trips by employee or reason..." />}
              {activeTab === 'METERS' && <DataTable data={filteredMeters} columns={meterColumns} searchPlaceholder="Search readings by employee..." />}
            </>
          )}
        </div>
      </div>

      {/* Map Modal */}
      {selectedTrip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center p-4 border-b bg-slate-50">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Trip Route Map</h3>
                <p className="text-sm text-slate-500">{selectedTrip.employeeName} • {selectedTrip.vehicleNo}</p>
              </div>
              <button onClick={() => setSelectedTrip(null)} className="p-2 hover:bg-slate-200 rounded-full"><X className="h-5 w-5" /></button>
            </div>
            <div className="w-full h-[500px]">
              <iframe width="100%" height="100%" style={{ border: 0 }} src={selectedTrip.endLat && selectedTrip.endLng ? `https://maps.google.com/maps?saddr=${selectedTrip.startLat},${selectedTrip.startLng}&daddr=${selectedTrip.endLat},${selectedTrip.endLng}&output=embed` : `https://maps.google.com/maps?q=${selectedTrip.startLat},${selectedTrip.startLng}&z=15&output=embed`}></iframe>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}