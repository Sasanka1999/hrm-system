import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom'; // 🆕 අලුතෙන් එකතු කළා
import axiosClient from '../../api/axiosClient';
import { Plus, Trash2, Wifi, WifiOff, MonitorSmartphone } from 'lucide-react';
import { useConfirm } from '../../contexts/ConfirmContext';

interface Device {
  id: number;
  serialNumber: string;
  name: string;
  location: string;
  lastPingTime: string | null;
  isActive: boolean;
}

export default function DeviceManagement() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const confirm = useConfirm();
  
  const navigate = useNavigate(); // 🆕 Navigation සඳහා

  const [serialNumber, setSerialNumber] = useState('');
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/devices');
      setDevices(res.data);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axiosClient.post('/devices', { serialNumber, name, location });
      setIsModalOpen(false);
      setSerialNumber(''); setName(''); setLocation('');
      load();
    } catch (err: any) { alert(err.response?.data?.message || 'Error saving device'); }
  };

  // 🆕 e.stopPropagation() එකතු කළා (මේක නැත්නම් delete කරද්දී row එකේ click එකත් වැඩ කරනවා)
  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation(); 
    if (await confirm({ title: 'Delete Device', message: 'Are you sure?', confirmText: 'Delete', type: 'danger' })) {
      await axiosClient.delete(`/devices/${id}`);
      load();
    }
  };

  const isOnline = (lastPing: string | null) => {
    if (!lastPing) return false;
    const pingTime = new Date(lastPing).getTime();
    const now = new Date().getTime();
    return (now - pingTime) < 5 * 60 * 1000; // 5 minutes
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <MonitorSmartphone className="h-6 w-6 text-blue-600" /> Attendance Devices
          </h1>
          <p className="text-gray-500 text-sm mt-1">Manage biometric devices connected to the system</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 text-sm font-medium flex items-center gap-2">
          <Plus className="h-4 w-4" /> Add Device
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border p-6">
        {loading ? (
          <div className="text-center py-10 text-gray-500">Loading devices...</div>
        ) : devices.length === 0 ? (
          <div className="text-center py-16">
            <MonitorSmartphone className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-gray-700">No Devices Added</h3>
            <p className="text-sm text-gray-500">Add a device to start receiving attendance data.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="text-left px-4 py-3">Device Name</th>
                <th className="text-left px-4 py-3">Serial Number</th>
                <th className="text-left px-4 py-3">Location</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Last Ping</th>
                <th className="text-center px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {devices.map(d => {
                const online = isOnline(d.lastPingTime);
                return (
                  <tr 
                    key={d.id} 
                    onClick={() => navigate(`/devices/${d.id}`)} // 🆕 Row එක click කළාම Details යනවා
                    className="border-t hover:bg-gray-50 cursor-pointer transition-colors" // 🆕 cursor-pointer දැම්මා
                  >
                    <td className="px-4 py-3 font-medium text-gray-800">{d.name}</td>
                    <td className="px-4 py-3 font-mono text-xs">{d.serialNumber}</td>
                    <td className="px-4 py-3 text-gray-600">{d.location || '-'}</td>
                    <td className="px-4 py-3">
                      <span className={`flex items-center gap-1 w-max px-2 py-1 rounded text-xs font-bold ${online ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {online ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                        {online ? 'Online' : 'Offline'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {d.lastPingTime ? new Date(d.lastPingTime).toLocaleString() : 'Never'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {/* 🆕 e විස්තරය pass කළා */}
                      <button onClick={(e) => handleDelete(d.id, e)} className="text-red-500 hover:bg-red-50 p-1.5 rounded" title="Delete">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl shadow-xl w-[450px]">
            <h2 className="text-lg font-bold mb-4">Add New Device</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Device Name *</label>
                <input required value={name} onChange={e => setName(e.target.value)} className="w-full border rounded-lg p-2 text-sm" placeholder="e.g. Main Gate Fingerprint" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Serial Number (SN) *</label>
                <input required value={serialNumber} onChange={e => setSerialNumber(e.target.value)} className="w-full border rounded-lg p-2 text-sm" placeholder="e.g. AKJ123456" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Location</label>
                <input value={location} onChange={e => setLocation(e.target.value)} className="w-full border rounded-lg p-2 text-sm" placeholder="e.g. Head Office Lobby" />
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save Device</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}