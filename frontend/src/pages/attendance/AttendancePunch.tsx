import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { MapContainer, TileLayer, Marker, Circle, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { 
  Clock, MapPin, CheckCircle2, XCircle, Navigation, AlertTriangle, CloudOff, RefreshCw, ShieldAlert, LocateFixed, Fingerprint, Activity } from 'lucide-react';

// Marker Icon Fix
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

interface BranchInfo {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  geofenceRadius: number;
}

export default function AttendancePunch() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [currentLocation, setCurrentLocation] = useState<L.LatLng | null>(null);
  const [branch, setBranch] = useState<BranchInfo | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [punchStatus, setPunchStatus] = useState<any>(null);
  const [reason, setReason] = useState('');
  
  const [distance, setDistance] = useState<number>(0);
  const [isOutOfFence, setIsOutOfFence] = useState(false);
  
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [offlineQueue, setOfflineQueue] = useState<any[]>([]);
  const [syncing, setSyncing] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (!user.employeeId) {
      setErrorMsg("You are logged in as a System Admin. Please log in with an Employee account.");
      return;
    }
    
    axiosClient.get(`/employees/${user.employeeId}`)
      .then(res => {
        if (res.data.branchId && res.data.branchId !== null) {
          axiosClient.get('/organization/branches').then(branchRes => {
             const empBranch = branchRes.data.find((b: any) => b.id === res.data.branchId);
             if (empBranch && empBranch.latitude) {
               setBranch(empBranch);
             } else {
               setErrorMsg("Your branch geo-fence is not configured.");
             }
          });
        } else {
          setErrorMsg("You are not assigned to a branch.");
        }
      })
      .catch(() => setErrorMsg("Failed to load employee details."));
  }, [user.employeeId]);

  const getLocation = () => {
    if (!navigator.geolocation) {
      setErrorMsg("Geolocation is not supported.");
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCurrentLocation(L.latLng(position.coords.latitude, position.coords.longitude));
        setErrorMsg(null);
        setLoading(false);
      },
      (error) => {
        setErrorMsg("Please allow location access. " + error.message);
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  useEffect(() => { getLocation(); }, []);

  useEffect(() => {
    if (currentLocation && branch) {
      const officeLoc = L.latLng(branch.latitude, branch.longitude);
      const dist = currentLocation.distanceTo(officeLoc);
      setDistance(dist);
      setIsOutOfFence(dist > branch.geofenceRadius);
    }
  }, [currentLocation, branch]);

  useEffect(() => {
    const queue = JSON.parse(localStorage.getItem('offline_punches') || '[]');
    setOfflineQueue(queue);

    const handleOnline = () => { setIsOnline(true); syncOfflineData(); };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const syncOfflineData = async () => {
    if (syncing) return;
    const queue = JSON.parse(localStorage.getItem('offline_punches') || '[]');
    if (queue.length === 0) return;

    setSyncing(true);
    let failedQueue = [];

    for (const item of queue) {
      try { await axiosClient.post('/attendance/punch', item.payload); } 
      catch (err) { failedQueue.push(item); }
    }

    localStorage.setItem('offline_punches', JSON.stringify(failedQueue));
    setOfflineQueue(failedQueue);
    setSyncing(false);
  };

  const handlePunch = async (type: 'IN' | 'OUT') => {
    if (!currentLocation || !user.employeeId) return;
    
    if (isOutOfFence && !reason.trim()) {
      alert("You are out of the office fence. Please provide a reason to punch in/out.");
      return;
    }
    
    const payload = {
      employeeId: user.employeeId,
      punchType: type,
      latitude: currentLocation.lat,
      longitude: currentLocation.lng,
      reason: reason || null,
      isOutOfFence: isOutOfFence,
      distance: distance
    };

    setLoading(true);
    setPunchStatus(null);
    setErrorMsg(null);
    setIsModalOpen(false);
    
    if (!navigator.onLine) {
      const existingQueue = JSON.parse(localStorage.getItem('offline_punches') || '[]');
      const newItem = { id: Date.now(), payload, timestamp: new Date().toISOString() };
      existingQueue.push(newItem);
      localStorage.setItem('offline_punches', JSON.stringify(existingQueue));
      setOfflineQueue(existingQueue);
      
      setPunchStatus({
        status: 'OFFLINE_SAVED',
        message: 'You are offline. Punch saved locally.',
        punchType: type, time: new Date().toLocaleTimeString(), distance: distance
      });
      setIsModalOpen(true);
      setReason('');
      setLoading(false);
      return;
    }

    try {
      const response = await axiosClient.post('/attendance/punch', payload);
      setPunchStatus(response.data);
      setReason('');
      setIsModalOpen(true);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Error punching attendance.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-6 pb-12">
      {/* 🆕 Professional Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-4 mt-2 bg-gradient-to-r from-[#003366] to-[#1e5a96] p-6 rounded-2xl shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
        <div className="relative z-10 flex items-center gap-4">
          <div className="p-3 bg-white/10 backdrop-blur-md rounded-xl shadow-lg border border-white/20">
            <Fingerprint className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Attendance Punch</h1>
            <p className="text-blue-100 text-sm mt-1 font-medium">Mark your daily attendance securely with GPS location.</p>
          </div>
        </div>
      </div>

      {/* Banners */}
      {!isOnline && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex items-center gap-3 shadow-sm animate-in fade-in">
          <CloudOff className="h-5 w-5 text-amber-600" />
          <p className="text-sm font-bold text-amber-800">You are offline. Punches will be saved locally.</p>
        </div>
      )}
      
      {offlineQueue.length > 0 && isOnline && (
        <div className="bg-indigo-50 border border-indigo-200 p-4 rounded-xl flex items-center justify-between shadow-sm animate-in fade-in">
          <div className="flex items-center gap-2">
            <RefreshCw className={`h-5 w-5 text-indigo-600 ${syncing ? 'animate-spin' : ''}`} />
            <p className="text-sm font-bold text-indigo-800">{offlineQueue.length} pending offline records.</p>
          </div>
          <button onClick={syncOfflineData} disabled={syncing} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-xs font-bold shadow-sm hover:bg-indigo-700 transition-colors">
            Sync Now
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl text-rose-700 flex items-start gap-3 shadow-sm animate-in fade-in">
          <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
          <p className="text-sm font-medium">{errorMsg}</p>
        </div>
      )}

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Map Section */}
        <div className="lg:col-span-2 bg-white p-2 rounded-2xl shadow-sm border border-slate-200 h-[300px] lg:h-[550px] relative z-0">
          {currentLocation && branch ? (
            <div className="w-full h-full relative rounded-xl overflow-hidden">
              <MapContainer center={currentLocation} zoom={16} style={{ height: '100%', width: '100%' }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <Circle 
                  center={[branch.latitude, branch.longitude]} 
                  radius={branch.geofenceRadius} 
                  pathOptions={{ color: '#4f46e5', fillColor: '#6366f1', fillOpacity: 0.2 }} 
                />
                <Marker position={[branch.latitude, branch.longitude]}><Popup>Office Location</Popup></Marker>
                <Marker position={currentLocation}><Popup>You are here</Popup></Marker>
              </MapContainer>
              
              {/* Distance Badge */}
              <div className="absolute top-4 right-4 z-[400] bg-white/90 backdrop-blur-md px-4 py-2.5 rounded-xl shadow-lg border border-slate-200">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Distance to Office</p>
                <div className="flex items-center gap-2">
                  <LocateFixed className={`h-5 w-5 ${isOutOfFence ? 'text-rose-500' : 'text-emerald-500'}`} />
                  <span className={`text-xl font-extrabold ${isOutOfFence ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {distance > 1000 ? `${(distance / 1000).toFixed(2)} km` : `${distance.toFixed(0)} m`}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-slate-50 rounded-xl">
              <MapPin className="h-10 w-10 mb-3 text-slate-300" />
              <p className="text-sm font-medium">Loading Map and Location...</p>
            </div>
          )}
        </div>

        {/* Action Section */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between lg:h-[550px]">
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2"><Activity className="h-5 w-5 text-[#005b9f]"/> Punch Panel</h2>
              <button onClick={getLocation} disabled={loading} className="text-xs flex items-center gap-1.5 text-[#005b9f] bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg font-bold transition-colors">
                <Navigation className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </button>
            </div>
            
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-0.5">Employee</p>
                <p className="font-bold text-slate-800 text-sm">{user.firstName || user.username}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-0.5">ID</p>
                <p className="text-xs font-mono font-semibold text-slate-600 bg-white px-2 py-1 rounded border">{user.username}</p>
              </div>
            </div>

            {isOutOfFence && (
              <div className="bg-rose-50 border border-rose-200 p-3 rounded-xl flex items-start gap-2.5 animate-in fade-in">
                <ShieldAlert className="h-5 w-5 text-rose-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-rose-700">You are Out of Fence!</p>
                  <p className="text-xs text-rose-600 mt-0.5">Please provide a valid reason below to proceed.</p>
                </div>
              </div>
            )}

            <div>
              <label className={`block text-[11px] font-bold uppercase tracking-wider mb-2 ${isOutOfFence && !reason ? 'text-rose-600' : 'text-slate-500'}`}>
                Reason {isOutOfFence ? '(Required)' : '(Optional)'}
              </label>
              <input 
                type="text" 
                value={reason} 
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Client visit, Traffic..."
                className={`w-full border rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 outline-none transition-all ${
                  isOutOfFence && !reason ? 'border-rose-300 bg-rose-50 focus:ring-rose-500' : 'border-slate-300 focus:ring-[#005b9f]'
                }`}
              />
            </div>
          </div>

          <div className="space-y-3 mt-6">
            <button 
              onClick={() => handlePunch('IN')} 
              disabled={loading || !currentLocation || !user.employeeId || (isOutOfFence && !reason.trim())}
              className="w-full bg-emerald-600 text-white font-bold py-3.5 rounded-xl hover:bg-emerald-700 transition-all shadow-md shadow-emerald-600/20 disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2 text-base active:scale-95"
            >
              <CheckCircle2 className="h-5 w-5" /> Punch IN
            </button>
            <button 
              onClick={() => handlePunch('OUT')} 
              disabled={loading || !currentLocation || !user.employeeId || (isOutOfFence && !reason.trim())}
              className="w-full bg-rose-600 text-white font-bold py-3.5 rounded-xl hover:bg-rose-700 transition-all shadow-md shadow-rose-600/20 disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2 text-base active:scale-95"
            >
              <XCircle className="h-5 w-5" /> Punch OUT
            </button>
          </div>
        </div>
      </div>

      {/* Success/Error Popup Modal */}
      {isModalOpen && punchStatus && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-8 text-center animate-in zoom-in-95 duration-200 border border-slate-100">
            <div className="flex justify-center mb-5">
              {punchStatus.status === 'SUCCESS' ? (
                <div className="bg-emerald-50 p-4 rounded-full ring-1 ring-emerald-100"><CheckCircle2 className="h-12 w-12 text-emerald-500" /></div>
              ) : punchStatus.status === 'OFFLINE_SAVED' ? (
                <div className="bg-amber-50 p-4 rounded-full ring-1 ring-amber-100"><CloudOff className="h-12 w-12 text-amber-500" /></div>
              ) : (
                <div className="bg-rose-50 p-4 rounded-full ring-1 ring-rose-100"><ShieldAlert className="h-12 w-12 text-rose-500" /></div>
              )}
            </div>
            
            <h2 className="text-xl font-bold text-slate-800 mb-1">
              {punchStatus.status === 'SUCCESS' ? 'Punch Successful!' : 
               punchStatus.status === 'OFFLINE_SAVED' ? 'Saved Offline' : 
               'Out of Fence Recorded'}
            </h2>
            
            <p className="text-sm text-slate-500 mb-6">{punchStatus.message}</p>
            
            <div className="bg-slate-50 rounded-2xl p-4 mb-6 text-sm text-slate-700 space-y-3 border border-slate-100">
              <p className="flex justify-between items-center"><span className="text-slate-500 font-medium">Punch Type</span> <span className="font-bold text-[#005b9f]">{punchStatus.punchType}</span></p>
              <div className="border-t border-slate-200"></div>
              <p className="flex justify-between items-center"><span className="text-slate-500 font-medium">Time</span> <span className="font-bold">{punchStatus.time}</span></p>
              {punchStatus.distance > 0 && (
                <>
                  <div className="border-t border-slate-200"></div>
                  <p className="flex justify-between items-center"><span className="text-slate-500 font-medium">Distance</span> <span className="font-bold">{punchStatus.distance.toFixed(1)}m</span></p>
                </>
              )}
            </div>
            
            <button 
              onClick={() => setIsModalOpen(false)}
              className={`w-full font-bold py-3 rounded-xl transition-all shadow-md text-white active:scale-95 ${
                punchStatus.status === 'SUCCESS' ? 'bg-emerald-600 hover:bg-emerald-700' : 
                punchStatus.status === 'OFFLINE_SAVED' ? 'bg-amber-600 hover:bg-amber-700' : 
                'bg-[#005b9f] hover:bg-[#004b87]'
              }`}
            >
              Got it, Thanks!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}