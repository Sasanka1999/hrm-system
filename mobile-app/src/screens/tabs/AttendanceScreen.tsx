import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker, Circle, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import AdjustmentRequestModal from '../../components/AdjustmentRequestModal';

export default function AttendanceScreen() {
  const { user, token } = useAuth();
  const employeeId = user?.employeeId;

  const [activeTab, setActiveTab] = useState<'punch' | 'history'>('punch');
  const [currentTime, setCurrentTime] = useState(new Date());

  // Location States
  const [userLocation, setUserLocation] = useState<any>(null);
  const [officeLocation, setOfficeLocation] = useState<any>(null);
  const [geofenceRadius, setGeofenceRadius] = useState(100);

  const [distance, setDistance] = useState<number | null>(null);
  const [isWithinFence, setIsWithinFence] = useState(true);
  const [reason, setReason] = useState('');
  const [isPunchedIn, setIsPunchedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [branchError, setBranchError] = useState<string | null>(null);

  // History States
  const [history, setHistory] = useState<any[]>([]);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1);
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [modalVisible, setModalVisible] = useState(false);

  const mapRef = useRef<MapView>(null);
  const isMountedRef = useRef(true);

  // Mount guard
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Stable distance calculator
  const calculateDistance = useCallback(
    (lat1: number, lon1: number, lat2: number, lon2: number, radius: number) => {
      const R = 6371e3;
      const φ1 = (lat1 * Math.PI) / 180;
      const φ2 = (lat2 * Math.PI) / 180;
      const Δφ = ((lat2 - lat1) * Math.PI) / 180;
      const Δλ = ((lon2 - lon1) * Math.PI) / 180;

      const a =
        Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
        Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

      const d = R * c;
      setDistance(Math.round(d));
      setIsWithinFence(d <= radius);
    },
    []
  );

  // Fetch history (reusable — used by init, month change, punch, retry)
  const fetchHistory = useCallback(
    async (year: number, month: number) => {
      if (!employeeId || !token) return;
      try {
        const res = await axiosClient.get(
          `/attendance/employee/${employeeId}/daily?year=${year}&month=${month}`
        );
        if (!isMountedRef.current) return;

        const filteredData = res.data.filter((d: any) => d.dayStatus !== 'FUTURE');
        setHistory(filteredData);

        const today = new Date();
        const localDateString = today.toLocaleDateString('en-CA');
        const todayData = res.data.find((d: any) => d.date === localDateString);

        if (todayData) {
          const hasIn = todayData.firstInTime !== null && todayData.firstInTime !== undefined;
          const hasOut = todayData.lastOutTime !== null && todayData.lastOutTime !== undefined;
          setIsPunchedIn(hasIn && !hasOut);
        }
      } catch (error) {
        console.log('Error fetching attendance history:', error);
      }
    },
    [employeeId, token]
  );

  // Initialize screen (load location + branch + history)
  const initializeScreen = useCallback(async () => {
    // Wait for token — prevents 403 on startup
    if (!token) return;

    if (!employeeId) {
      setBranchError('Employee ID not found. Please log in again.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setBranchError(null);

    try {
      // 1. Location permission + position
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is required to punch.');
        if (isMountedRef.current) setLoading(false);
        return;
      }

      const loc = await Location.getCurrentPositionAsync({});
      if (!isMountedRef.current) return;
      setUserLocation(loc.coords);

      // 2. Employee data
      const empRes = await axiosClient.get(`/employees/${employeeId}`);
      const empBranchId = empRes.data.branchId;

      if (!empBranchId) {
        if (isMountedRef.current) {
          setBranchError('You are not assigned to a branch. Please contact HR.');
          setLoading(false);
        }
        return;
      }

      // 3. Branch data
      const branchRes = await axiosClient.get('/organization/branches');
      const empBranch = branchRes.data.find((b: any) => b.id === empBranchId);

      if (empBranch && empBranch.latitude && empBranch.longitude) {
        const officeCoords = {
          latitude: Number(empBranch.latitude),
          longitude: Number(empBranch.longitude),
        };
        if (!isMountedRef.current) return;
        setOfficeLocation(officeCoords);
        setGeofenceRadius(empBranch.geofenceRadius || 100);

        calculateDistance(
          loc.coords.latitude,
          loc.coords.longitude,
          officeCoords.latitude,
          officeCoords.longitude,
          empBranch.geofenceRadius || 100
        );

        setTimeout(() => {
          mapRef.current?.fitToCoordinates(
            [officeCoords, { latitude: loc.coords.latitude, longitude: loc.coords.longitude }],
            { edgePadding: { top: 50, right: 50, bottom: 50, left: 50 }, animated: true }
          );
        }, 1000);
      } else {
        if (isMountedRef.current) {
          setBranchError('Branch location (Latitude/Longitude) is not configured.');
        }
      }

      // 4. History (swallow own errors)
      await fetchHistory(currentYear, currentMonth);
    } catch (error: any) {
      console.log('Error in initialization:', error);
      const status = error.response?.status;
      let msg = 'Failed to load branch or location data.';
      if (status === 401) msg = 'Session expired. Please log in again.';
      else if (status === 403) msg = "You don't have permission to view this data. Please contact HR.";
      else if (status === 404) msg = 'Employee or branch data not found.';
      if (isMountedRef.current) setBranchError(msg);
    } finally {
      if (isMountedRef.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employeeId, token, currentYear, currentMonth, fetchHistory, calculateDistance]);

  // Re-init when token or employeeId becomes available
  useEffect(() => {
    initializeScreen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, employeeId]);

  // Refresh history on month/year/tab change
  useEffect(() => {
    if (activeTab === 'history' && token) {
      fetchHistory(currentYear, currentMonth);
    }
  }, [currentMonth, currentYear, activeTab, token, fetchHistory]);

  const handlePunch = async (type: 'IN' | 'OUT') => {
    if (!employeeId) return Alert.alert('Error', 'Employee ID not found.');
    if (!userLocation) return Alert.alert('Error', 'Waiting for your location...');
    if (!officeLocation) return Alert.alert('Error', 'Office location not configured.');

    if (!isWithinFence && reason.trim() === '') {
      Alert.alert('Reason Required', 'You are out of the office fence. Please type a reason to punch.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        employeeId,
        punchType: type,
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
        reason: !isWithinFence ? reason : null,
      };

      await axiosClient.post('/attendance/punch', payload);

      setIsPunchedIn(type === 'IN');
      setReason('');
      Alert.alert('Success', `Successfully Punched ${type}!`);

      await fetchHistory(currentYear, currentMonth);
    } catch (error: any) {
      console.log('PUNCH ERROR:', error.response?.data || error.message);
      Alert.alert(
        'Punch Failed',
        error.response?.data?.message || 'Failed to record attendance.'
      );
    } finally {
      if (isMountedRef.current) setLoading(false);
    }
  };

  const changeMonth = (direction: 'prev' | 'next') => {
    if (direction === 'prev') {
      if (currentMonth === 1) {
        setCurrentMonth(12);
        setCurrentYear(currentYear - 1);
      } else {
        setCurrentMonth(currentMonth - 1);
      }
    } else {
      if (currentMonth === 12) {
        setCurrentMonth(1);
        setCurrentYear(currentYear + 1);
      } else {
        setCurrentMonth(currentMonth + 1);
      }
    }
  };

  const formatTime = (isoString: string) => {
    if (!isoString) return '-';
    try {
      return new Date(isoString).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  const formatDateRow = (dateString: string) => {
    const d = new Date(dateString);
    return d.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // Loading state
  if (loading && !officeLocation && !branchError) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#005b9f" />
        <Text style={{ marginTop: 15, color: '#64748b', fontWeight: '500' }}>
          Loading your branch data...
        </Text>
      </SafeAreaView>
    );
  }

  // Error state
  if (branchError) {
    return (
      <SafeAreaView
        style={[styles.container, { justifyContent: 'center', alignItems: 'center', padding: 20 }]}
      >
        <Ionicons name="warning" size={60} color="#dc2626" />
        <Text
          style={{
            marginTop: 15,
            color: '#dc2626',
            fontWeight: 'bold',
            fontSize: 18,
            textAlign: 'center',
          }}
        >
          {branchError}
        </Text>
        <TouchableOpacity
          style={{
            marginTop: 20,
            backgroundColor: '#005b9f',
            paddingHorizontal: 20,
            paddingVertical: 10,
            borderRadius: 8,
          }}
          onPress={initializeScreen}
        >
          <Text style={{ color: 'white', fontWeight: 'bold' }}>Retry</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'punch' && styles.activeTab]}
          onPress={() => setActiveTab('punch')}
        >
          <Text style={[styles.tabText, activeTab === 'punch' && styles.activeTabText]}>
            Punch Panel
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'history' && styles.activeTab]}
          onPress={() => setActiveTab('history')}
        >
          <Text style={[styles.tabText, activeTab === 'history' && styles.activeTabText]}>
            My History
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'punch' ? (
        <View style={styles.contentContainer}>
          <View style={styles.mapContainer}>
            {userLocation && officeLocation ? (
              <MapView
                ref={mapRef}
                style={styles.map}
                provider={PROVIDER_GOOGLE}
                showsUserLocation={true}
                initialRegion={{
                  latitude: officeLocation.latitude,
                  longitude: officeLocation.longitude,
                  latitudeDelta: 0.01,
                  longitudeDelta: 0.01,
                }}
              >
                <Circle
                  center={officeLocation}
                  radius={geofenceRadius}
                  strokeWidth={2}
                  strokeColor="rgba(0, 91, 159, 0.8)"
                  fillColor="rgba(0, 91, 159, 0.2)"
                />
                <Marker coordinate={officeLocation} title="Office" pinColor="#005b9f" />
              </MapView>
            ) : (
              <View style={styles.mapLoading}>
                <ActivityIndicator size="large" color="#005b9f" />
              </View>
            )}

            {distance !== null && (
              <View
                style={[
                  styles.distanceBadge,
                  { backgroundColor: isWithinFence ? '#16a34a' : '#dc2626' },
                ]}
              >
                <Ionicons name="location" size={16} color="white" />
                <Text style={styles.distanceText}>
                  {`${distance}m ${isWithinFence ? '(In Fence)' : '(Out of Fence)'}`}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.punchPanel}>
            <View style={styles.clockRow}>
              <View>
                <Text style={styles.clockTime}>
                  {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
                <Text style={styles.clockDate}>{currentTime.toDateString()}</Text>
              </View>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: isPunchedIn ? '#dcfce7' : '#fee2e2' },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    { color: isPunchedIn ? '#16a34a' : '#dc2626' },
                  ]}
                >
                  {isPunchedIn ? 'PUNCHED IN' : 'NOT PUNCHED'}
                </Text>
              </View>
            </View>

            {!isWithinFence && (
              <View style={styles.warningBox}>
                <Text style={styles.warningTitle}>{'⚠️ Out of Fence!'}</Text>
                <TextInput
                  style={styles.reasonInput}
                  placeholder="Type your reason here to punch..."
                  placeholderTextColor="#ef4444"
                  value={reason}
                  onChangeText={setReason}
                />
              </View>
            )}

            <View style={styles.buttonGroup}>
              <TouchableOpacity
                style={[styles.punchBtn, { backgroundColor: '#005b9f' }]}
                onPress={() => handlePunch('IN')}
                disabled={loading}
              >
                {loading && !isPunchedIn ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle-outline" size={24} color="white" />
                    <Text style={styles.btnText}>PUNCH IN</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.punchBtn, { backgroundColor: '#dc2626' }]}
                onPress={() => handlePunch('OUT')}
                disabled={loading}
              >
                {loading && isPunchedIn ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <>
                    <Ionicons name="close-circle-outline" size={24} color="white" />
                    <Text style={styles.btnText}>PUNCH OUT</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.historyContainer}>
          <View style={styles.monthHeader}>
            <TouchableOpacity onPress={() => changeMonth('prev')} style={styles.monthBtn}>
              <Ionicons name="chevron-back" size={24} color="#005b9f" />
            </TouchableOpacity>
            <Text style={styles.monthText}>
              {`${MONTH_NAMES[currentMonth - 1]} ${currentYear}`}
            </Text>
            <TouchableOpacity onPress={() => changeMonth('next')} style={styles.monthBtn}>
              <Ionicons name="chevron-forward" size={24} color="#005b9f" />
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color="#005b9f" style={{ marginTop: 50 }} />
          ) : (
            <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
              {history.length === 0 ? (
                <View style={styles.emptyState}>
                  <Ionicons name="time-outline" size={40} color="#cbd5e1" />
                  <Text style={styles.emptyText}>No records for this month.</Text>
                </View>
              ) : (
                history.map((item, index) => {
                  const isExpanded = expandedDate === item.date;
                  return (
                    <View key={index} style={styles.historyCard}>
                      <TouchableOpacity
                        style={styles.dayRow}
                        onPress={() => setExpandedDate(isExpanded ? null : item.date)}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={styles.dayDate}>{formatDateRow(item.date)}</Text>
                          <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                            <Text style={styles.timeText}>{`IN: ${formatTime(item.firstInTime)}`}</Text>
                            <Text style={styles.timeText}>{`OUT: ${formatTime(item.lastOutTime)}`}</Text>
                            <Text style={styles.timeText}>{`Hours: ${item.totalHours || '-'}`}</Text>
                          </View>
                        </View>

                        <View
                          style={[
                            styles.statusBadgeSmall,
                            {
                              backgroundColor:
                                item.dayStatus === 'PRESENT' ? '#dcfce7' : '#fee2e2',
                            },
                          ]}
                        >
                          <Text
                            style={{
                              fontSize: 10,
                              color: item.dayStatus === 'PRESENT' ? '#16a34a' : '#dc2626',
                              fontWeight: 'bold',
                            }}
                          >
                            {item.dayStatus}
                          </Text>
                        </View>

                        <Ionicons
                          name={isExpanded ? 'chevron-up' : 'chevron-down'}
                          size={20}
                          color="#94a3b8"
                          style={{ marginLeft: 10 }}
                        />
                      </TouchableOpacity>

                      {isExpanded && (
                        <View style={styles.expandedArea}>
                          <View style={styles.expandedHeader}>
                            <Text style={styles.expandedTitle}>Detailed Punches</Text>
                            <TouchableOpacity
                              onPress={() => setModalVisible(true)}
                              style={styles.fixBtn}
                            >
                              <Ionicons name="build-outline" size={14} color="#005b9f" />
                              <Text style={{ color: '#005b9f', fontSize: 12, fontWeight: 'bold' }}>
                                Fix
                              </Text>
                            </TouchableOpacity>
                          </View>

                          {item.punches && item.punches.length > 0 ? (
                            item.punches.map((punch: any, pIdx: number) => (
                              <View key={pIdx} style={styles.punchDetailRow}>
                                <Text style={styles.punchDetailTime}>
                                  {formatTime(punch.punchTime)}
                                </Text>
                                <View
                                  style={[
                                    styles.typeBadge,
                                    {
                                      backgroundColor:
                                        punch.punchType === 'IN' ? '#e0e7ff' : '#f3e8ff',
                                    },
                                  ]}
                                >
                                  <Text
                                    style={{
                                      fontSize: 10,
                                      color: punch.punchType === 'IN' ? '#4f46e5' : '#9333ea',
                                      fontWeight: 'bold',
                                    }}
                                  >
                                    {punch.punchType}
                                  </Text>
                                </View>
                                <Text
                                  style={[
                                    styles.punchDetailStatus,
                                    { color: punch.status === 'VALID' ? '#16a34a' : '#dc2626' },
                                  ]}
                                >
                                  {punch.status === 'VALID' ? 'In Fence' : 'Fence Out'}
                                </Text>
                                <Text style={styles.punchDetailDistance}>
                                  {punch.distanceFromBranch
                                    ? `${punch.distanceFromBranch.toFixed(0)}m`
                                    : '-'}
                                </Text>
                                <Text style={styles.punchDetailReason} numberOfLines={1}>
                                  {punch.reason || '-'}
                                </Text>
                              </View>
                            ))
                          ) : (
                            <Text
                              style={{
                                fontSize: 12,
                                color: '#94a3b8',
                                fontStyle: 'italic',
                                textAlign: 'center',
                                marginTop: 10,
                              }}
                            >
                              No punches recorded.
                            </Text>
                          )}
                        </View>
                      )}
                    </View>
                  );
                })
              )}
            </ScrollView>
          )}
        </View>
      )}

      <AdjustmentRequestModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSuccess={() => fetchHistory(currentYear, currentMonth)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    padding: 5,
    margin: 10,
    borderRadius: 12,
    elevation: 2,
  },
  tabBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  activeTab: { backgroundColor: '#005b9f' },
  tabText: { fontSize: 14, fontWeight: 'bold', color: '#64748b' },
  activeTabText: { color: '#ffffff' },
  contentContainer: { flex: 1, paddingHorizontal: 10, paddingBottom: 10 },
  mapContainer: { flex: 1, borderRadius: 20, overflow: 'hidden', marginBottom: 15 },
  map: { width: '100%', height: '100%' },
  mapLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#e2e8f0',
  },
  distanceBadge: {
    position: 'absolute',
    top: 15,
    right: 15,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 5,
  },
  distanceText: { color: 'white', fontWeight: 'bold', fontSize: 12 },
  punchPanel: { backgroundColor: '#ffffff', padding: 15, borderRadius: 20, elevation: 3 },
  clockRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  clockTime: { fontSize: 32, fontWeight: 'bold', color: '#1e293b' },
  clockDate: { fontSize: 13, color: '#64748b', marginTop: 2 },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  statusText: { fontWeight: 'bold', fontSize: 11 },
  warningBox: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    padding: 10,
    borderRadius: 12,
    marginBottom: 15,
  },
  warningTitle: { color: '#dc2626', fontWeight: 'bold', fontSize: 14, marginBottom: 8 },
  reasonInput: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#fca5a5',
    borderRadius: 8,
    padding: 10,
    color: '#1e293b',
    fontSize: 13,
  },
  buttonGroup: { flexDirection: 'row', gap: 10 },
  punchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  btnText: { color: 'white', fontWeight: 'bold', fontSize: 15, letterSpacing: 1 },

  historyContainer: { flex: 1, paddingHorizontal: 15 },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    backgroundColor: 'white',
    padding: 10,
    borderRadius: 12,
    elevation: 2,
  },
  monthBtn: { padding: 5 },
  monthText: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: '#ffffff',
    borderRadius: 16,
  },
  emptyText: { color: '#94a3b8', marginTop: 10, fontSize: 14 },

  historyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    overflow: 'hidden',
  },
  dayRow: { flexDirection: 'row', alignItems: 'center', padding: 15 },
  dayDate: { fontSize: 15, fontWeight: 'bold', color: '#1e293b' },
  timeText: { fontSize: 12, color: '#64748b' },
  statusBadgeSmall: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },

  expandedArea: {
    backgroundColor: '#f8fafc',
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  expandedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  expandedTitle: { fontSize: 13, fontWeight: 'bold', color: '#475569' },
  fixBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#e0e7ff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },

  punchDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  punchDetailTime: { fontSize: 13, fontWeight: '600', color: '#1e293b', width: 65 },
  typeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    width: 40,
    alignItems: 'center',
  },
  punchDetailStatus: { fontSize: 12, fontWeight: 'bold', width: 70 },
  punchDetailDistance: { fontSize: 12, color: '#64748b', width: 45 },
  punchDetailReason: { fontSize: 11, color: '#94a3b8', flex: 1, textAlign: 'right' },
});