import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { MapContainer, TileLayer, Marker, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  CheckCircle2, RefreshCw, ShieldAlert, X, Check, Clock
} from 'lucide-react';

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

export default function MobileAttendance() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [currentLocation, setCurrentLocation] = useState<L.LatLng | null>(null);
  const [branch, setBranch] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [distance, setDistance] = useState<number>(0);
  const [isOutOfFence, setIsOutOfFence] = useState(false);

  // Bottom Sheet State
  const [isBottomSheetOpen, setIsBottomSheetOpen] = useState(false);
  const [punchType, setPunchType] = useState<'IN' | 'OUT'>('IN');
  const [reason, setReason] = useState('');
  const [punchStatus, setPunchStatus] = useState<any>(null);

  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!user.employeeId) {
      setErrorMsg("Admin login not allowed. Please login with an Employee account.");
      return;
    }
    axiosClient.get(`/employees/${user.employeeId}`).then(res => {
      if (res.data.branchId) {
        axiosClient.get('/organization/branches').then(branchRes => {
          const empBranch = branchRes.data.find((b: any) => b.id === res.data.branchId);
          if (empBranch && empBranch.latitude) setBranch(empBranch);
          else setErrorMsg("Branch geofence not configured.");
        });
      } else setErrorMsg("You are not assigned to a branch.");
    }).catch(() => setErrorMsg("Failed to load details."));
  }, [user.employeeId]);

  const getLocation = () => {
    if (!navigator.geolocation) { setErrorMsg("Geolocation not supported."); return; }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCurrentLocation(L.latLng(pos.coords.latitude, pos.coords.longitude));
        setErrorMsg(null);
        setLoading(false);
      },
      () => { setErrorMsg("Please allow location access."); setLoading(false); },
      { enableHighAccuracy: true }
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

  const openPunchSheet = (type: 'IN' | 'OUT') => {
    setPunchType(type);
    setReason('');
    setPunchStatus(null);
    setIsBottomSheetOpen(true);
  };

  const handlePunch = async () => {
    if (!currentLocation || !user.employeeId) return;
    if (isOutOfFence && !reason.trim()) {
      alert("You are out of the office fence. Please provide a reason.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        employeeId: user.employeeId,
        punchType: punchType,
        latitude: currentLocation.lat,
        longitude: currentLocation.lng,
        reason: reason || null,
        isOutOfFence: isOutOfFence,
        distance: distance
      };
      const response = await axiosClient.post('/attendance/punch', payload);
      setPunchStatus(response.data);
    } catch (err: any) {
      setPunchStatus({ status: 'ERROR', message: err.response?.data?.message || 'Error punching.' });
    } finally {
      setLoading(false);
    }
  };

  const timeString = currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const isPM = currentTime.getHours() >= 12;

  return (
    <div className="relative h-[calc(100vh-56px)] w-full overflow-hidden bg-slate-200">

      {/* 1. Full Screen Map */}
      {currentLocation && branch ? (
        <MapContainer center={currentLocation} zoom={15} style={{ height: '100%', width: '100%' }} zoomControl={false}>
          <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" /> {/* Light map style */}
          <Circle center={[branch.latitude, branch.longitude]} radius={branch.geofenceRadius} pathOptions={{ color: '#00468b', fillColor: '#00468b', fillOpacity: 0.1 }} />
          <Marker position={[branch.latitude, branch.longitude]} />
          <Marker position={currentLocation} />
        </MapContainer>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 bg-slate-100 px-6 text-center">
          {errorMsg ? (
            <p className="font-bold text-sm text-red-600">{errorMsg}</p>
          ) : (
            <p className="font-bold text-sm">Loading Location...</p>
          )}
        </div>
      )}

      {/* 2. Top Yellow/White Time & Shift Banner */}
      <div className="absolute top-0 left-0 right-0 z-[400] flex shadow-md">
        <div className="bg-white px-5 py-2 rounded-r-3xl flex items-center gap-2 shrink-0 shadow-lg">
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-bold text-[#00468b] uppercase">{isPM ? 'PM' : 'AM'}</span>
            {isPM && <span className="text-orange-500 text-[10px]">🌙</span>}
          </div>
          <span className="text-2xl font-light text-slate-800 tracking-tighter">{timeString}</span>
        </div>
        <div className="bg-[#fcd34d] flex-1 px-4 py-2 flex flex-col justify-center">
          <p className="text-[#00468b] text-[10px] font-bold">Shift</p>
          <p className="text-[#00468b] text-xs font-semibold">GENERAL</p>
        </div>
      </div>

      {/* 3. Center Targeting UI */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[400] flex flex-col items-center pointer-events-none">
        <div className="w-48 h-48 relative flex items-center justify-center">
          <div className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-slate-400"></div>
          <div className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-slate-400"></div>
          <div className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-slate-400"></div>
          <div className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-slate-400"></div>
        </div>
        <p className="text-[#00468b] text-[10px] font-bold mt-2 bg-white/90 px-3 py-1 rounded-full shadow-sm">
          Touch <Clock className="h-3 w-3 inline mx-1" /> to check IN/OUT
        </p>
      </div>

      {/* 4. Floating Punch Button */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-[400]">
        <button
          onClick={() => openPunchSheet('IN')}
          className="h-20 w-20 bg-[#00468b] rounded-full shadow-[0_0_0_10px_rgba(0,70,139,0.15)] flex items-center justify-center text-white active:scale-95 transition-transform"
        >
          <Clock className="h-10 w-10" />
        </button>
      </div>

      {/* 5. Refresh Location Button */}
      <button
        onClick={getLocation}
        className="absolute bottom-10 right-5 z-[400] bg-[#fcd34d] p-3 rounded-full shadow-lg text-[#00468b]"
      >
        <RefreshCw className={`h-6 w-6 ${loading ? 'animate-spin' : ''}`} />
      </button>

      {/* 6. Bottom Sheet Modal */}
      {isBottomSheetOpen && (
        <div className="fixed inset-0 bg-black/50 z-[500] flex flex-col justify-end animate-in fade-in">
          <div className="bg-white w-full rounded-t-3xl shadow-2xl p-6 animate-in slide-in-from-bottom duration-300">

            {punchStatus ? (
              <div className="text-center py-4">
                {punchStatus.status === 'SUCCESS' ? (
                  <CheckCircle2 className="h-14 w-14 text-emerald-500 mx-auto mb-3" />
                ) : (
                  <ShieldAlert className="h-14 w-14 text-rose-500 mx-auto mb-3" />
                )}
                <h2 className="text-lg font-bold text-slate-800 mb-1">
                  {punchStatus.status === 'SUCCESS' ? 'Success!' : 'Punch Recorded'}
                </h2>
                <p className="text-xs text-slate-500 mb-5">{punchStatus.message}</p>
                <button
                  onClick={() => setIsBottomSheetOpen(false)}
                  className="w-full bg-[#00468b] text-white font-bold py-3 rounded-xl"
                >
                  Close
                </button>
              </div>
            ) : (
              <>
                <div className="flex justify-center mb-3">
                  <div className="h-1.5 w-10 bg-slate-200 rounded-full"></div>
                </div>

                <div className="text-center mb-5">
                  <p className="text-xs font-semibold text-slate-700">You've just captured the time</p>
                  <h2 className="text-lg font-bold text-[#00468b] mt-0.5">What's the capture type</h2>
                </div>

                {/* Toggle Buttons */}
                <div className="flex justify-center gap-4 mb-5">
                  <button
                    onClick={() => setPunchType('IN')}
                    className={`px-8 py-3 rounded-xl font-bold text-sm transition-colors ${punchType === 'IN' ? 'bg-[#fcd34d] text-[#00468b] shadow-md border border-[#fcd34d]' : 'bg-white border border-slate-200 text-slate-600'
                      }`}
                  >
                    Check In
                  </button>
                  <button
                    onClick={() => setPunchType('OUT')}
                    className={`px-8 py-3 rounded-xl font-bold text-sm transition-colors ${punchType === 'OUT' ? 'bg-[#f25c05] text-white shadow-md border border-[#f25c05]' : 'bg-white border border-slate-200 text-slate-600'
                      }`}
                  >
                    Check out
                  </button>
                </div>

                {/* Reason */}
                <div className="mb-5">
                  <p className="text-center text-xs font-semibold text-slate-600 mb-2">What's your reason</p>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={isOutOfFence ? "Required (Out of Fence)" : "Optional"}
                    className={`w-full h-20 border rounded-xl p-3 text-sm focus:outline-none focus:ring-2 ${isOutOfFence && !reason ? 'border-rose-300 bg-rose-50 focus:ring-rose-500' : 'border-slate-300 focus:ring-[#00468b]'
                      }`}
                  ></textarea>
                  {isOutOfFence && (
                    <p className="text-[10px] text-rose-500 mt-1 font-bold">You are {distance.toFixed(0)}m away from office.</p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-3">
                  <button
                    onClick={() => setIsBottomSheetOpen(false)}
                    className="flex-1 bg-[#f25c05] text-white font-bold py-3 rounded-xl flex justify-center items-center gap-2"
                  >
                    <X className="h-5 w-5" /> CANCEL
                  </button>
                  <button
                    onClick={handlePunch}
                    disabled={loading || (isOutOfFence && !reason.trim())}
                    className="flex-1 bg-[#00468b] text-white font-bold py-3 rounded-xl flex justify-center items-center gap-2 disabled:opacity-50"
                  >
                    <Check className="h-5 w-5" /> LOG TIME
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}