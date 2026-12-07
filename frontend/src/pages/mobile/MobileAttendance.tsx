
import { useCallback, useEffect, useMemo, useState } from 'react';
import axiosClient from '../../api/axiosClient';

import {
  MapContainer,
  TileLayer,
  Marker,
  Circle,
  useMap,
} from 'react-leaflet';

import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  History,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  Navigation,
  RefreshCw,
  ShieldAlert,
  X,
  Wrench,
} from 'lucide-react';

import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// --------------------------------------------------
// Leaflet marker icon fix
// --------------------------------------------------

const DefaultIcon = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

// --------------------------------------------------
// Types
// --------------------------------------------------

type TabType = 'punch' | 'history';
type PunchType = 'IN' | 'OUT';

interface Branch {
  id: number;
  name?: string;
  branchName?: string;
  latitude: number;
  longitude: number;
  geofenceRadius?: number;
}

interface PunchRecord {
  id?: number;
  punchTime?: string;
  punchType?: string;
  status?: string;
  distanceFromBranch?: number;
  reason?: string;
}

interface AttendanceRecord {
  id?: number;
  date?: string;
  attendanceDate?: string;
  workDate?: string;
  firstInTime?: string;
  lastOutTime?: string;
  totalHours?: string | number;
  workingHours?: string | number;
  status?: string;
  punches?: PunchRecord[];
  details?: PunchRecord[];
  [key: string]: unknown;
}

// --------------------------------------------------
// Helpers
// --------------------------------------------------

const getLocalDateString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const getRecordDate = (record: AttendanceRecord) => {
  const value =
    record.date ??
    record.attendanceDate ??
    record.workDate ??
    '';

  if (!value) return '';

  return String(value).substring(0, 10);
};

const formatTime = (value?: string) => {
  if (!value) return '--:--';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const formatDate = (value: string) => {
  if (!value) return '';

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString('en', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getErrorMessage = (error: any, fallback: string) => {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback
  );
};

const getDistance = (
  latitude1: number,
  longitude1: number,
  latitude2: number,
  longitude2: number
) => {
  const earthRadius = 6371000;

  const toRadians = (value: number) => (value * Math.PI) / 180;

  const dLatitude = toRadians(latitude2 - latitude1);
  const dLongitude = toRadians(longitude2 - longitude1);

  const a =
    Math.sin(dLatitude / 2) ** 2 +
    Math.cos(toRadians(latitude1)) *
      Math.cos(toRadians(latitude2)) *
      Math.sin(dLongitude / 2) ** 2;

  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// Re-centre the map when the GPS position changes.
function MapController({ center }: { center: L.LatLng }) {
  const map = useMap();

  useEffect(() => {
    map.setView(center, 17);
  }, [center, map]);

  return null;
}

// --------------------------------------------------
// Main component
// --------------------------------------------------

export default function MobileAttendance() {
  const storedUser = localStorage.getItem('user');
  const user = storedUser ? JSON.parse(storedUser) : null;
  const employeeId = user?.employeeId;

  const [activeTab, setActiveTab] = useState<TabType>('punch');

  const [branch, setBranch] = useState<Branch | null>(null);
  const [officeLocation, setOfficeLocation] = useState<L.LatLng | null>(null);
  const [currentLocation, setCurrentLocation] = useState<L.LatLng | null>(null);

  const [distance, setDistance] = useState<number | null>(null);
  const [isOutOfFence, setIsOutOfFence] = useState(false);

  const [screenLoading, setScreenLoading] = useState(true);
  const [locationLoading, setLocationLoading] = useState(false);
  const [punchLoading, setPunchLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [branchError, setBranchError] = useState('');

  const [reason, setReason] = useState('');
  const [isPunchedIn, setIsPunchedIn] = useState(false);

  const [currentTime, setCurrentTime] = useState(new Date());

  const [history, setHistory] = useState<AttendanceRecord[]>([]);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);

  const [currentMonth, setCurrentMonth] = useState(new Date());

  const [adjustmentModalOpen, setAdjustmentModalOpen] = useState(false);

  const geofenceRadius = branch?.geofenceRadius || 100;

  const monthName = currentMonth.toLocaleDateString('en', {
    month: 'long',
    year: 'numeric',
  });

  // --------------------------------------------------
  // Clock
  // --------------------------------------------------

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  // --------------------------------------------------
  // GPS
  // --------------------------------------------------

  const getCurrentGPS = useCallback((): Promise<L.LatLng> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Your browser does not support GPS location.'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve(
            L.latLng(
              position.coords.latitude,
              position.coords.longitude
            )
          );
        },
        (error) => {
          let message = 'Unable to get your current location.';

          if (error.code === error.PERMISSION_DENIED) {
            message =
              'Location permission denied. Please allow location access in your browser.';
          } else if (error.code === error.POSITION_UNAVAILABLE) {
            message = 'Your current location is unavailable.';
          } else if (error.code === error.TIMEOUT) {
            message = 'GPS request timed out. Please try again.';
          }

          reject(new Error(message));
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        }
      );
    });
  }, []);

  const updateDistance = useCallback(
    (location: L.LatLng, office: L.LatLng) => {
      const calculatedDistance = getDistance(
        location.lat,
        location.lng,
        office.lat,
        office.lng
      );

      setDistance(calculatedDistance);
      setIsOutOfFence(calculatedDistance > geofenceRadius);

      return calculatedDistance;
    },
    [geofenceRadius]
  );

  const refreshLocation = useCallback(async () => {
    setLocationLoading(true);
    setErrorMsg('');

    try {
      const location = await getCurrentGPS();

      setCurrentLocation(location);

      if (officeLocation) {
        updateDistance(location, officeLocation);
      }
    } catch (error: any) {
      setErrorMsg(
        getErrorMessage(error, 'Unable to get your current location.')
      );
    } finally {
      setLocationLoading(false);
    }
  }, [getCurrentGPS, officeLocation, updateDistance]);

  // --------------------------------------------------
  // Attendance history
  // --------------------------------------------------

  const fetchHistory = useCallback(async () => {
    if (!employeeId) return;

    setHistoryLoading(true);

    try {
      const year = currentMonth.getFullYear();
      const month = currentMonth.getMonth() + 1;

      const response = await axiosClient.get(
        `/attendance/employee/${employeeId}/daily`,
        {
          params: { year, month },
        }
      );

      const responseData = response.data;

      const records: AttendanceRecord[] = Array.isArray(responseData)
        ? responseData
        : Array.isArray(responseData?.data)
          ? responseData.data
          : [];

      const today = getLocalDateString();

      const filteredRecords = records.filter((record) => {
        const recordDate = getRecordDate(record);
        return recordDate && recordDate <= today;
      });

      setHistory(filteredRecords);

      const todayRecord = filteredRecords.find(
        (record) => getRecordDate(record) === today
      );

      if (todayRecord) {
        const hasIn = Boolean(todayRecord.firstInTime);
        const hasOut = Boolean(todayRecord.lastOutTime);

        setIsPunchedIn(hasIn && !hasOut);
      } else {
        setIsPunchedIn(false);
      }
    } catch (error) {
      console.error('Attendance history error:', error);
    } finally {
      setHistoryLoading(false);
    }
  }, [employeeId, currentMonth]);

  // --------------------------------------------------
  // Load employee branch
  // --------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      if (!employeeId) {
        setBranchError('Employee information not found. Please login again.');
        setScreenLoading(false);
        return;
      }

      try {
        setScreenLoading(true);
        setBranchError('');

        const employeeResponse = await axiosClient.get(
          `/employees/${employeeId}`
        );

        const employee = employeeResponse.data;
        const branchId = employee?.branchId;

        if (!branchId) {
          throw new Error('No branch has been assigned to your employee account.');
        }

        const branchesResponse = await axiosClient.get(
          '/organization/branches'
        );

        const branches = Array.isArray(branchesResponse.data)
          ? branchesResponse.data
          : branchesResponse.data?.data || [];

        const employeeBranch = branches.find(
          (item: any) => Number(item.id) === Number(branchId)
        );

        if (!employeeBranch) {
          throw new Error('Your assigned branch could not be found.');
        }

        if (
          employeeBranch.latitude == null ||
          employeeBranch.longitude == null
        ) {
          throw new Error(
            'Your branch GPS location has not been configured.'
          );
        }

        const latitude = Number(employeeBranch.latitude);
        const longitude = Number(employeeBranch.longitude);

        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
          throw new Error('Your branch GPS coordinates are invalid.');
        }

        if (cancelled) return;

        setBranch(employeeBranch);
        setOfficeLocation(L.latLng(latitude, longitude));
      } catch (error: any) {
        if (!cancelled) {
          setBranchError(
            getErrorMessage(error, 'Unable to load your branch information.')
          );
        }
      } finally {
        if (!cancelled) {
          setScreenLoading(false);
        }
      }
    };

    initialize();

    return () => {
      cancelled = true;
    };
  }, [employeeId]);

  // --------------------------------------------------
  // Refresh GPS every 5 seconds while Punch tab is open
  // --------------------------------------------------

  useEffect(() => {
    if (activeTab !== 'punch' || !officeLocation) return;

    let cancelled = false;
    let requestRunning = false;

    const updateGPS = async () => {
      if (requestRunning || cancelled) return;

      requestRunning = true;

      try {
        const location = await getCurrentGPS();

        if (cancelled) return;

        setCurrentLocation(location);
        updateDistance(location, officeLocation);
        setErrorMsg('');
      } catch (error: any) {
        if (!cancelled) {
          setErrorMsg(
            getErrorMessage(error, 'Unable to refresh GPS location.')
          );
        }
      } finally {
        requestRunning = false;
      }
    };

    updateGPS();

    const interval = window.setInterval(updateGPS, 5000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [activeTab, officeLocation, getCurrentGPS, updateDistance]);

  // Load history when the History tab or month changes.
  useEffect(() => {
    if (activeTab === 'history' && employeeId) {
      fetchHistory();
    }
  }, [activeTab, employeeId, fetchHistory]);

  // --------------------------------------------------
  // Punch IN / OUT
  // --------------------------------------------------

  const handlePunch = async (type: PunchType) => {
    if (!employeeId) {
      setErrorMsg('Employee information not found. Please login again.');
      return;
    }

    if (!officeLocation) {
      setErrorMsg('Branch location is not available.');
      return;
    }

    setPunchLoading(true);
    setErrorMsg('');

    try {
      // Always obtain a fresh GPS position at punch time.
      const freshLocation = await getCurrentGPS();

      setCurrentLocation(freshLocation);

      const freshDistance = updateDistance(
        freshLocation,
        officeLocation
      );

      const outsideFence = freshDistance > geofenceRadius;

      if (outsideFence && !reason.trim()) {
        setErrorMsg(
          'You are outside the branch geofence. Please enter a reason before punching.'
        );
        setPunchLoading(false);
        return;
      }

      const payload = {
        employeeId,
        punchType: type,
        latitude: freshLocation.lat,
        longitude: freshLocation.lng,
        reason: outsideFence ? reason.trim() : null,
        isOutOfFence: outsideFence,
        distance: Math.round(freshDistance),
      };

      await axiosClient.post('/attendance/punch', payload);

      setIsPunchedIn(type === 'IN');
      setReason('');
      setErrorMsg('');

      await fetchHistory();

      window.alert(
        type === 'IN'
          ? 'Attendance Punch IN successful.'
          : 'Attendance Punch OUT successful.'
      );
    } catch (error: any) {
      setErrorMsg(
        getErrorMessage(error, 'Attendance punch failed. Please try again.')
      );
    } finally {
      setPunchLoading(false);
    }
  };

  // --------------------------------------------------
  // Month navigation
  // --------------------------------------------------

  const changeMonth = (direction: number) => {
    setCurrentMonth((previous) => {
      const next = new Date(previous);
      next.setMonth(next.getMonth() + direction);
      return next;
    });

    setExpandedDate(null);
  };

  // --------------------------------------------------
  // Derived values
  // --------------------------------------------------

  const mapCenter = currentLocation || officeLocation;

  const todayDate = getLocalDateString();

  const todayRecord = useMemo(
    () => history.find((record) => getRecordDate(record) === todayDate),
    [history, todayDate]
  );

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="min-h-screen bg-slate-100 p-3 pb-8 sm:p-5">
      <div className="mx-auto max-w-6xl">

        {/* Page heading */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-800 sm:text-2xl">
              Attendance
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Punch in, punch out and view your attendance records
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 shadow-sm">
            <Clock className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-semibold text-slate-700">
              {currentTime.toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: true,
              })}
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-4 grid grid-cols-2 rounded-xl bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab('punch')}
            className={`flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold transition ${
              activeTab === 'punch'
                ? 'bg-blue-700 text-white shadow'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <MapPin className="h-4 w-4" />
            Punch Panel
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold transition ${
              activeTab === 'history'
                ? 'bg-blue-700 text-white shadow'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <History className="h-4 w-4" />
            My History
          </button>
        </div>

        {/* Initial loading */}
        {screenLoading && (
          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl bg-white shadow-sm">
            <Loader2 className="mb-3 h-8 w-8 animate-spin text-blue-600" />
            <p className="text-sm text-slate-500">
              Loading attendance information...
            </p>
          </div>
        )}

        {/* Branch error */}
        {!screenLoading && branchError && (
          <div className="rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm">
            <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-red-500" />
            <h3 className="font-bold text-slate-800">
              Attendance unavailable
            </h3>
            <p className="mt-2 text-sm text-red-600">{branchError}</p>
            <p className="mt-2 text-xs text-slate-500">
              Please contact HR or your system administrator.
            </p>
          </div>
        )}

        {/* Main content */}
        {!screenLoading && !branchError && (
          <>
            {/* ======================================
                PUNCH TAB
            ====================================== */}

            {activeTab === 'punch' && (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">

                {/* Map section */}
                <div className="overflow-hidden rounded-2xl bg-white shadow-sm lg:col-span-3">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <div>
                      <h3 className="font-bold text-slate-800">
                        Live Location
                      </h3>
                      <p className="text-xs text-slate-500">
                        {branch?.name || branch?.branchName || 'Assigned Branch'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={refreshLocation}
                      disabled={locationLoading}
                      className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${
                          locationLoading ? 'animate-spin' : ''
                        }`}
                      />
                      Refresh
                    </button>
                  </div>

                  <div className="relative h-[300px] min-h-[300px] sm:h-[420px]">
                    {mapCenter ? (
                      <MapContainer
                        center={mapCenter}
                        zoom={17}
                        scrollWheelZoom
                        className="z-0 h-full w-full"
                      >
                        <MapController center={mapCenter} />

                        <TileLayer
                          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />

                        {officeLocation && (
                          <>
                            <Marker position={officeLocation} />
                            <Circle
                              center={officeLocation}
                              radius={geofenceRadius}
                              pathOptions={{
                                color: '#2563eb',
                                fillColor: '#3b82f6',
                                fillOpacity: 0.12,
                                weight: 2,
                              }}
                            />
                          </>
                        )}

                        {currentLocation && (
                          <>
                            <Marker position={currentLocation} />
                            <Circle
                              center={currentLocation}
                              radius={8}
                              pathOptions={{
                                color: '#16a34a',
                                fillColor: '#22c55e',
                                fillOpacity: 0.7,
                              }}
                            />
                          </>
                        )}
                      </MapContainer>
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center bg-slate-50 px-5 text-center">
                        <Navigation className="mb-3 h-9 w-9 text-blue-500" />
                        <p className="font-semibold text-slate-700">
                          Waiting for GPS location
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Allow location access in your browser.
                        </p>
                        <button
                          type="button"
                          onClick={refreshLocation}
                          className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
                        >
                          Get My Location
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 p-4">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">Distance to branch</p>
                      <p className="mt-1 text-lg font-bold text-slate-800">
                        {distance == null
                          ? '--'
                          : `${Math.round(distance)} m`}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">Geofence radius</p>
                      <p className="mt-1 text-lg font-bold text-slate-800">
                        {geofenceRadius} m
                      </p>
                    </div>
                  </div>
                </div>

                {/* Punch control section */}
                <div className="space-y-4 lg:col-span-2">

                  {/* Current status */}
                  <div className="rounded-2xl bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Today's Attendance
                        </p>
                        <h3 className="mt-1 text-lg font-bold text-slate-800">
                          {todayDate}
                        </h3>
                      </div>

                      <CalendarDays className="h-7 w-7 text-blue-600" />
                    </div>

                    <div
                      className={`mt-4 flex items-center gap-3 rounded-xl p-3 ${
                        isPunchedIn
                          ? 'bg-green-50 text-green-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      <CheckCircle2 className="h-6 w-6" />
                      <div>
                        <p className="text-xs font-medium">Current Status</p>
                        <p className="font-bold">
                          {isPunchedIn ? 'PUNCHED IN' : 'NOT PUNCHED IN'}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs text-slate-500">First IN</p>
                        <p className="mt-1 font-bold text-slate-800">
                          {formatTime(todayRecord?.firstInTime)}
                        </p>
                      </div>

                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs text-slate-500">Last OUT</p>
                        <p className="mt-1 font-bold text-slate-800">
                          {formatTime(todayRecord?.lastOutTime)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Geofence status */}
                  <div
                    className={`rounded-2xl border p-4 ${
                      currentLocation && !isOutOfFence
                        ? 'border-green-200 bg-green-50'
                        : 'border-amber-200 bg-amber-50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {currentLocation && !isOutOfFence ? (
                        <CheckCircle2 className="h-5 w-5 text-green-600" />
                      ) : (
                        <ShieldAlert className="h-5 w-5 text-amber-600" />
                      )}

                      <p className="font-bold text-slate-800">
                        {!currentLocation
                          ? 'GPS location required'
                          : isOutOfFence
                            ? 'Outside branch geofence'
                            : 'Inside branch geofence'}
                      </p>
                    </div>

                    <p className="mt-1 text-xs text-slate-600">
                      {!currentLocation
                        ? 'Your current GPS location is not available yet.'
                        : isOutOfFence
                          ? 'A reason is required before you can punch.'
                          : 'Your location is within the permitted branch area.'}
                    </p>
                  </div>

                  {/* Outside fence reason */}
                  {currentLocation && isOutOfFence && (
                    <div className="rounded-2xl border border-amber-200 bg-white p-4 shadow-sm">
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        Reason for being outside the geofence
                      </label>

                      <textarea
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        rows={3}
                        placeholder="Enter your reason..."
                        className="w-full rounded-xl border border-slate-300 p-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  )}

                  {/* Error message */}
                  {errorMsg && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      {errorMsg}
                    </div>
                  )}

                  {/* Punch buttons */}
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handlePunch('IN')}
                      disabled={
                        punchLoading ||
                        !currentLocation ||
                        !officeLocation ||
                        isPunchedIn ||
                        (isOutOfFence && !reason.trim())
                      }
                      className="flex min-h-[58px] items-center justify-center gap-2 rounded-xl bg-green-600 px-3 py-3 font-bold text-white shadow-sm transition hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      {punchLoading ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <LogIn className="h-5 w-5" />
                      )}
                      Punch IN
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePunch('OUT')}
                      disabled={
                        punchLoading ||
                        !currentLocation ||
                        !officeLocation ||
                        !isPunchedIn ||
                        (isOutOfFence && !reason.trim())
                      }
                      className="flex min-h-[58px] items-center justify-center gap-2 rounded-xl bg-red-600 px-3 py-3 font-bold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      {punchLoading ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <LogOut className="h-5 w-5" />
                      )}
                      Punch OUT
                    </button>
                  </div>

                  <p className="text-center text-xs text-slate-500">
                    GPS location refreshes automatically every 5 seconds.
                  </p>
                </div>
              </div>
            )}

            {/* ======================================
                HISTORY TAB
            ====================================== */}

            {activeTab === 'history' && (
              <div className="rounded-2xl bg-white p-4 shadow-sm sm:p-5">

                {/* Month selector */}
                <div className="mb-5 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-800">
                      Attendance History
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      View your daily attendance records
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => changeMonth(-1)}
                      className="rounded-lg border border-slate-200 p-2 hover:bg-slate-100"
                      aria-label="Previous month"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>

                    <span className="min-w-[115px] text-center text-sm font-bold text-slate-700">
                      {monthName}
                    </span>

                    <button
                      type="button"
                      onClick={() => changeMonth(1)}
                      className="rounded-lg border border-slate-200 p-2 hover:bg-slate-100"
                      aria-label="Next month"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                {/* History loading */}
                {historyLoading && (
                  <div className="flex min-h-[180px] items-center justify-center">
                    <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
                  </div>
                )}

                {/* Empty history */}
                {!historyLoading && history.length === 0 && (
                  <div className="rounded-xl bg-slate-50 px-4 py-12 text-center">
                    <CalendarDays className="mx-auto mb-3 h-10 w-10 text-slate-400" />
                    <p className="font-semibold text-slate-700">
                      No attendance records found
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      There are no records for {monthName}.
                    </p>
                  </div>
                )}

                {/* History cards */}
                {!historyLoading && history.length > 0 && (
                  <div className="space-y-3">
                    {history.map((record, index) => {
                      const date = getRecordDate(record);
                      const isExpanded = expandedDate === date;

                      const punches =
                        record.punches || record.details || [];

                      const firstIn = record.firstInTime;
                      const lastOut = record.lastOutTime;

                      const totalHours =
                        record.totalHours ??
                        record.workingHours ??
                        '--';

                      return (
                        <div
                          key={record.id ?? `${date}-${index}`}
                          className="overflow-hidden rounded-xl border border-slate-200"
                        >
                          <div className="p-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div>
                                <p className="font-bold text-slate-800">
                                  {formatDate(date)}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  {record.status || 'Attendance Record'}
                                </p>
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                                  {String(record.status || 'RECORDED')}
                                </span>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedDate(
                                      isExpanded ? null : date
                                    )
                                  }
                                  className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                                  aria-label="Show punch details"
                                >
                                  <ChevronDown
                                    className={`h-4 w-4 transition ${
                                      isExpanded ? 'rotate-180' : ''
                                    }`}
                                  />
                                </button>
                              </div>
                            </div>

                            <div className="mt-4 grid grid-cols-3 gap-2">
                              <div className="rounded-lg bg-green-50 p-3">
                                <p className="text-[11px] text-green-700">
                                  First IN
                                </p>
                                <p className="mt-1 text-sm font-bold text-green-800">
                                  {formatTime(firstIn)}
                                </p>
                              </div>

                              <div className="rounded-lg bg-red-50 p-3">
                                <p className="text-[11px] text-red-700">
                                  Last OUT
                                </p>
                                <p className="mt-1 text-sm font-bold text-red-800">
                                  {formatTime(lastOut)}
                                </p>
                              </div>

                              <div className="rounded-lg bg-blue-50 p-3">
                                <p className="text-[11px] text-blue-700">
                                  Hours
                                </p>
                                <p className="mt-1 text-sm font-bold text-blue-800">
                                  {String(totalHours)}
                                </p>
                              </div>
                            </div>

                            <div className="mt-3 flex justify-end">
                              <button
                                type="button"
                                onClick={() => setAdjustmentModalOpen(true)}
                                className="flex items-center gap-2 rounded-lg border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50"
                              >
                                <Wrench className="h-4 w-4" />
                                Fix / Adjustment Request
                              </button>
                            </div>
                          </div>

                          {/* Expanded punch details */}
                          {isExpanded && (
                            <div className="border-t border-slate-200 bg-slate-50 p-4">
                              <h4 className="mb-3 text-sm font-bold text-slate-700">
                                Detailed Punches
                              </h4>

                              {punches.length === 0 ? (
                                <p className="text-sm text-slate-500">
                                  No detailed punch records available.
                                </p>
                              ) : (
                                <div className="space-y-2">
                                  {punches.map((punch, punchIndex) => (
                                    <div
                                      key={punch.id ?? punchIndex}
                                      className="rounded-lg border border-slate-200 bg-white p-3"
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                          {String(punch.punchType).toUpperCase() === 'IN' ? (
                                            <LogIn className="h-4 w-4 text-green-600" />
                                          ) : (
                                            <LogOut className="h-4 w-4 text-red-600" />
                                          )}

                                          <span className="text-sm font-bold text-slate-800">
                                            {punch.punchType || 'Punch'}
                                          </span>
                                        </div>

                                        <span className="text-sm font-semibold text-slate-700">
                                          {formatTime(punch.punchTime)}
                                        </span>
                                      </div>

                                      <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-slate-500">
                                        <p>
                                          Status: {punch.status || '--'}
                                        </p>
                                        <p>
                                          Distance:{' '}
                                          {punch.distanceFromBranch != null
                                            ? `${punch.distanceFromBranch} m`
                                            : '--'}
                                        </p>
                                      </div>

                                      {punch.reason && (
                                        <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">
                                          Reason: {punch.reason}
                                        </p>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Adjustment Request Modal */}
      {adjustmentModalOpen && (
        <AdjustmentRequestModal
          employeeId={employeeId}
          onClose={() => setAdjustmentModalOpen(false)}
          onSuccess={fetchHistory}
        />
      )}
    </div>
  );
}

// --------------------------------------------------
// Web Adjustment Request Modal
// --------------------------------------------------

function AdjustmentRequestModal({
  employeeId,
  onClose,
  onSuccess,
}: {
  employeeId: number | string;
  onClose: () => void;
  onSuccess: () => Promise<void> | void;
}) {
  const [punchType, setPunchType] = useState<PunchType>('IN');
  const [punchDate, setPunchDate] = useState(getLocalDateString());
  const [punchTime, setPunchTime] = useState(
    new Date().toTimeString().slice(0, 5)
  );
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const submitRequest = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!employeeId) {
      setErrorMsg('Employee information not found. Please login again.');
      return;
    }

    if (!reason.trim()) {
      setErrorMsg('Please enter a reason for this adjustment request.');
      return;
    }

    if (!punchDate || !punchTime) {
      setErrorMsg('Please select the date and time.');
      return;
    }

    // Keep local date/time format. Do not use toISOString().
    const formattedDate = `${punchDate}T${punchTime}:00`;

    setLoading(true);
    setErrorMsg('');

    try {
      await axiosClient.post('/attendance/adjustments', {
        employeeId,
        punchTime: formattedDate,
        punchType,
        reason: reason.trim(),
      });

      window.alert('Attendance adjustment request submitted successfully.');

      await onSuccess();
      onClose();
    } catch (error: any) {
      const status = error?.response?.status;

      if (status === 401 || status === 403) {
        setErrorMsg(
          'You are not authorized to submit this request. Please login again or contact HR.'
        );
      } else {
        setErrorMsg(
          getErrorMessage(
            error,
            'Unable to submit the adjustment request.'
          )
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center overflow-y-auto bg-black/50 p-3"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) {
          onClose();
        }
      }}
    >
      <div className="my-auto w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-blue-800 px-5 py-4 text-white">
          <div>
            <h3 className="font-bold">Attendance Adjustment</h3>
            <p className="mt-1 text-xs text-blue-100">
              Submit a punch correction request
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-2 hover:bg-white/10 disabled:opacity-50"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={submitRequest} className="space-y-4 p-5">

          {/* Punch type */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Punch Type
            </label>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPunchType('IN')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-bold ${
                  punchType === 'IN'
                    ? 'border-green-600 bg-green-50 text-green-700'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                <LogIn className="h-4 w-4" />
                Punch IN
              </button>

              <button
                type="button"
                onClick={() => setPunchType('OUT')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-bold ${
                  punchType === 'OUT'
                    ? 'border-red-600 bg-red-50 text-red-700'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                <LogOut className="h-4 w-4" />
                Punch OUT
              </button>
            </div>
          </div>

          {/* Date */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Date
            </label>

            <input
              type="date"
              value={punchDate}
              max={getLocalDateString()}
              onChange={(event) => setPunchDate(event.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Time */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Time
            </label>

            <input
              type="time"
              value={punchTime}
              onChange={(event) => setPunchTime(event.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Reason */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Reason
            </label>

            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={4}
              required
              placeholder="Explain why you need this attendance adjustment..."
              className="w-full resize-none rounded-xl border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Error */}
          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading || !reason.trim()}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                'Submit Request'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
