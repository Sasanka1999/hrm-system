import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import { ArrowLeft, MonitorSmartphone, Clock, User, CheckCircle2, Loader2 } from 'lucide-react';

interface DeviceDetailsData {
  id: number;
  serialNumber: string;
  name: string;
  location: string;
  active: boolean;
  lastPingTime: string | null;
}

interface AttendanceRecord {
  id: number;
  punchTime: string;
  punchType: string;
  employee: {
    empNo: string;
    firstName: string;
    lastName: string;
    companyName: string;
  };
}

export default function DeviceDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [device, setDevice] = useState<DeviceDetailsData | null>(null);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDetails = async () => {
      setLoading(true);
      try {
        // 🆕 අදාළ Device එකේ විස්තර සහ ඇටෙන්ඩන්ස් විතරක් ගන්නවා
        const [deviceRes, attRes] = await Promise.all([
          axiosClient.get(`/devices/${id}`),
          axiosClient.get(`/devices/${id}/attendance`)
        ]);
        setDevice(deviceRes.data);
        setAttendance(attRes.data);
      } catch (err) {
        console.error("Error loading device details", err);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchDetails();
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <Loader2 className="h-10 w-10 text-[#005b9f] animate-spin mb-4" />
        <p className="text-slate-500 font-bold">Loading Device Details...</p>
      </div>
    );
  }

  if (!device) {
    return (
      <div className="text-center p-20">
        <h2 className="text-xl font-bold text-slate-800">Device Not Found</h2>
        <button onClick={() => navigate('/devices')} className="text-[#005b9f] mt-4 hover:underline">Go Back</button>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto space-y-6 pb-12">
      {/* Back Button & Header */}
      <div className="flex items-center gap-4 mb-4">
        <button onClick={() => navigate('/devices')} className="p-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-sm">
          <ArrowLeft className="h-5 w-5 text-slate-700" />
        </button>
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight flex items-center gap-2">
            <MonitorSmartphone className="h-6 w-6 text-[#005b9f]" /> {device.name}
          </h1>
          <p className="text-sm font-semibold text-slate-500">Serial: {device.serialNumber} • Location: {device.location}</p>
        </div>
      </div>

      {/* Attendance List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
          <h2 className="font-bold text-slate-800 flex items-center gap-2">
            <Clock className="h-5 w-5 text-[#f97316]" /> Recent Punches from this Device
          </h2>
          <span className="text-xs font-bold bg-blue-100 text-blue-700 px-3 py-1 rounded-full">
            {attendance.length} Records
          </span>
        </div>

        {attendance.length === 0 ? (
          <div className="p-16 text-center">
            <Clock className="h-12 w-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-700">No Attendance Records</h3>
            <p className="text-sm text-slate-500">No employees have punched in on this device yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4">Employee</th>
                  <th className="px-6 py-4">Emp No</th>
                  <th className="px-6 py-4">Company</th>
                  <th className="px-6 py-4">Date & Time</th>
                  <th className="px-6 py-4">Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attendance.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                         <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700">
                           <User className="h-4 w-4" />
                         </div>
                         <span className="font-bold text-slate-800">{record.employee.firstName} {record.employee.lastName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono font-semibold text-slate-600">{record.employee.empNo}</td>
                    <td className="px-6 py-4 text-slate-500 font-medium">{record.employee.companyName}</td>
                    <td className="px-6 py-4 font-semibold text-slate-700">
                      {new Date(record.punchTime).toLocaleString('en-GB', { 
                        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' 
                      })}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wide ${
                        record.punchType === 'IN' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {record.punchType}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}