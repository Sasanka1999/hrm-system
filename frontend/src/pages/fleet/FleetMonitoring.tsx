import React, { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import DataTable, { type Column } from '../../components/DataTable';
import { MapPin, Activity, AlertTriangle, ShieldCheck } from 'lucide-react';

interface Trip {
  id: number;
  employeeName: string;
  employeeNo: string;
  vehicleNo: string | null;
  startLat: number;
  startLng: number;
  endLat: number | null;
  endLng: number | null;
  distanceKm: number | null;
  reason: string;
  status: string;
  approvalStatus: string;
  approvedByName: string | null;
  startTime: string;
  endTime: string | null;
}

export default function FleetMonitoring() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTrips();
  }, []);

  const fetchTrips = async () => {
    try {
      const res = await axiosClient.get('/fleet/monitoring/all-trips');

      // 🆕 අලුත්ම ට්‍රිප් එක උඩට එන්න Sort කළා (Latest Start Time First)
      const sortedTrips = [...res.data].sort(
        (a: Trip, b: Trip) =>
          new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
      );

      setTrips(sortedTrips);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const ongoing = trips.filter(t => t.status === 'ONGOING');
  const suspicious = trips.filter(t => t.distanceKm && t.distanceKm > 200);
  const approvedTrips = trips.filter(t => t.approvalStatus === 'APPROVED');

  const columns: Column<Trip>[] = [
    {
      header: 'Employee',
      accessor: 'employeeName',
      render: (r) => (
        <div>
          <div className="font-bold text-slate-800">{r.employeeName}</div>
          <div className="text-xs text-slate-500">{r.employeeNo}</div>
        </div>
      )
    },
    {
      header: 'Vehicle',
      accessor: 'vehicleNo',
      render: (r) => <span className="text-sm font-semibold text-[#005b9f] bg-blue-50 px-2 py-1 rounded">{r.vehicleNo || 'N/A'}</span>
    },
    { 
      header: 'Reason', 
      accessor: 'reason' 
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (r) => (
        <span className={
          r.status === 'ONGOING' ? 'text-emerald-600 font-bold' :
          r.status === 'COMPLETED' ? 'text-blue-600 font-semibold' : 'text-red-600'
        }>
          {r.status}
        </span>
      )
    },
    {
      header: 'Distance',
      accessor: 'distanceKm',
      render: (r) => (
        <span className="font-mono font-bold text-slate-700">
          {r.distanceKm ? `${r.distanceKm.toFixed(2)} km` : '—'}
        </span>
      )
    },
    {
      header: 'Approved By',
      accessor: 'approvedByName',
      render: (r) => (
        <span className="text-sm font-medium text-slate-600">
          {r.approvedByName ? r.approvedByName : '-'}
        </span>
      )
    },
    {
      header: 'Start Time',
      accessor: 'startTime',
      render: (r) => <span className="text-xs text-slate-600">{new Date(r.startTime).toLocaleString()}</span>
    },
    {
      header: 'End Time',
      accessor: 'endTime',
      render: (r) => <span className="text-xs text-slate-600">{r.endTime ? new Date(r.endTime).toLocaleString() : '—'}</span>
    },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <Activity className="h-6 w-6 text-indigo-600" />
          Fleet Monitoring
        </h1>
        <p className="text-gray-500 text-sm mt-1">Live overview of all vehicle trips and driver activity.</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg"><MapPin className="h-6 w-6" /></div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Ongoing Trips</p>
            <p className="text-2xl font-bold text-slate-800">{ongoing.length}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg"><Activity className="h-6 w-6" /></div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Total Trips</p>
            <p className="text-2xl font-bold text-slate-800">{trips.length}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg"><ShieldCheck className="h-6 w-6" /></div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Official Trips</p>
            <p className="text-2xl font-bold text-slate-800">{approvedTrips.length}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-rose-50 text-rose-600 rounded-lg"><AlertTriangle className="h-6 w-6" /></div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Suspicious (High KM)</p>
            <p className="text-2xl font-bold text-rose-600">{suspicious.length}</p>
          </div>
        </div>
      </div>

      {/* Trips Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-slate-500">Loading trips data...</div>
        ) : (
          <DataTable data={trips} columns={columns} searchPlaceholder="Search by employee name or reason..." />
        )}
      </div>
    </div>
  );
}