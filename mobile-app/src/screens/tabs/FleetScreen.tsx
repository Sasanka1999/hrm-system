import React, { useState } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, 
  ActivityIndicator, Alert, TextInput 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useFocusEffect } from '@react-navigation/native';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';

interface VehicleTrip {
  id: number; startLat: number; startLng: number; endLat: number | null; endLng: number | null;
  distanceKm: number | null; reason: string; status: string; approvalStatus: string; tripType: string; 
  vehicleNo: string | null; startTime: string; endTime: string | null;
}

export default function FleetScreen({ navigation }: any) {
  const { user } = useAuth();
  const [allowance, setAllowance] = useState<number>(0);
  const [fuelType, setFuelType] = useState<string>('NONE'); 
  const [quotaLiters, setQuotaLiters] = useState<number>(0); 
  const [assignedVehicle, setAssignedVehicle] = useState<string>(''); // 🆕
  const [trips, setTrips] = useState<VehicleTrip[]>([]);
  const [ongoingTrip, setOngoingTrip] = useState<VehicleTrip | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  
  // Input States
  const [tripReason, setTripReason] = useState('');
  const [vehicleNo, setVehicleNo] = useState(''); 

  useFocusEffect(
    React.useCallback(() => {
      fetchData();
    }, [user?.employeeId])
  );

  const fetchData = async () => {
    if (!user?.employeeId) return;
    try {
      setLoading(true);
      const [allowRes, tripsRes, settingRes] = await Promise.all([
        axiosClient.get('/fleet/allowance/current').catch(() => ({ data: { allowance: 0 } })),
        axiosClient.get('/fleet/trips/my-trips').catch(() => ({ data: [] })),
        axiosClient.get(`/fleet/settings/employee/${user.employeeId}`).catch(() => ({ data: null }))
      ]);

      setAllowance(Number(allowRes.data.allowance) || 0);
      
      if (settingRes.data) {
        setFuelType(settingRes.data.allowanceType || 'NONE');
        setQuotaLiters(Number(settingRes.data.fuelQuotaLiters) || 0);
        // 🆕 Office Vehicle එකක් නම් අංකය ඔටෝම සෙට් කරන්න
        if (settingRes.data.assignedVehicleNo) {
          setAssignedVehicle(settingRes.data.assignedVehicleNo);
          setVehicleNo(settingRes.data.assignedVehicleNo);
        }
      }

      const allTrips: VehicleTrip[] = tripsRes.data || [];
      setTrips(allTrips);
      setOngoingTrip(allTrips.find((t) => t.status === 'ONGOING') || null);
    } catch (err) {
      console.error("Fleet Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  };

  const startTrip = async () => {
    // 🆕 Reason එක අනිවාර්යයි
    if (!tripReason.trim()) {
      return Alert.alert('Required', 'Please enter a reason for the trip.');
    }

    setActionLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        return Alert.alert('Permission Denied', 'Location permission is required.');
      }

      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      
      await axiosClient.post('/fleet/trips/start', {
        startLat: loc.coords.latitude,
        startLng: loc.coords.longitude,
        reason: tripReason.trim(),
        vehicleNo: vehicleNo.trim() || assignedVehicle // අංකයක් දාලා නැත්නම් assign කරපු එක යවන්න
      });

      Alert.alert('Success', 'Trip started successfully!');
      setTripReason('');
      fetchData();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to start trip.');
    } finally {
      setActionLoading(false);
    }
  };

  const endTrip = async () => {
    if (!ongoingTrip) return;
    setActionLoading(true);
    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      await axiosClient.post('/fleet/trips/end', {
        tripId: ongoingTrip.id,
        endLat: loc.coords.latitude,
        endLng: loc.coords.longitude
      });
      Alert.alert('Success', 'Trip ended! Waiting for supervisor approval.');
      fetchData();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to end trip.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#005b9f" />
        <Text style={{ marginTop: 10, color: '#64748b', fontWeight: '500' }}>Loading Fleet Data...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 5 }}>
          <Ionicons name="chevron-back" size={24} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>FLEET & FUEL</Text>
        <TouchableOpacity onPress={fetchData} style={{ padding: 5 }}>
          <Ionicons name="refresh" size={22} color="#1e293b" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20 }}>
        
        {/* ALLOWANCE CARD */}
        <View style={styles.allowanceCard}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View>
              <Text style={styles.allowanceTitle}>Monthly Fuel Allowance</Text>
              <Text style={styles.allowanceSub}>Based on approved trips</Text>
            </View>
            <View style={styles.iconCircle}>
              <Ionicons name="speedometer" size={28} color="#f97316" />
            </View>
          </View>
          
          {fuelType === 'LITERS' ? (
             <View>
               <Text style={styles.allowanceAmount}>{quotaLiters} Liters</Text>
               <Text style={{ color: '#bfdbfe', fontSize: 12, marginTop: 5 }}>Monthly Fuel Quota</Text>
             </View>
          ) : (
            <Text style={styles.allowanceAmount}>LKR {allowance.toFixed(2)}</Text>
          )}
        </View>

        {/* TRIP CONTROL */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Trip Control</Text>
          
          {ongoingTrip ? (
            <View>
              <View style={styles.ongoingBox}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={styles.pulseDot} />
                  <Text style={styles.ongoingText}>Trip is Ongoing</Text>
                </View>
                <Text style={styles.ongoingSub}>Started: {new Date(ongoingTrip.startTime).toLocaleTimeString()}</Text>
                <Text style={styles.ongoingSub}>Vehicle: {ongoingTrip.vehicleNo || 'N/A'}</Text>
                <Text style={styles.ongoingSub}>Reason: {ongoingTrip.reason}</Text>
              </View>
              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#dc2626' }]} onPress={endTrip} disabled={actionLoading}>
                {actionLoading ? <ActivityIndicator color="#fff" /> : (
                  <><Ionicons name="stop-circle" size={22} color="#fff" /><Text style={styles.actionBtnText}>END TRIP</Text></>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              <Text style={styles.inputLabel}>Vehicle No</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="car-outline" size={20} color="#64748b" style={{ marginRight: 10 }} />
                <TextInput 
                  style={styles.input}
                  placeholder="e.g. CAB-1234"
                  placeholderTextColor="#94a3b8"
                  value={vehicleNo}
                  onChangeText={setVehicleNo}
                />
              </View>
              {assignedVehicle ? (
                <Text style={{ fontSize: 11, color: '#0284c7', marginBottom: 10, marginTop: -5 }}>
                  Assigned Vehicle: {assignedVehicle} (Change if using another)
                </Text>
              ) : null}

              {/* 🆕 Reason එක අනිවාර්යයි */}
              <Text style={styles.inputLabel}>Trip Reason *</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="document-text-outline" size={20} color="#64748b" style={{ marginRight: 10 }} />
                <TextInput 
                  style={styles.input}
                  placeholder="e.g., Client visit, Site inspection..."
                  placeholderTextColor="#94a3b8"
                  value={tripReason}
                  onChangeText={setTripReason}
                />
              </View>

              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#16a34a' }]} onPress={startTrip} disabled={actionLoading}>
                {actionLoading ? <ActivityIndicator color="#fff" /> : (
                  <><Ionicons name="play-circle" size={22} color="#fff" /><Text style={styles.actionBtnText}>START NEW TRIP</Text></>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* METER READING LINK */}
        <TouchableOpacity style={styles.meterBtn} onPress={() => navigation.navigate('MeterReading')} activeOpacity={0.8}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15 }}>
            <View style={styles.meterIconBg}><Ionicons name="camera" size={24} color="#005b9f" /></View>
            <View>
              <Text style={styles.meterBtnTitle}>Log Odometer Reading</Text>
              <Text style={styles.meterBtnSub}>Take a photo of your meter</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
        </TouchableOpacity>

        {/* TRIP HISTORY */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
          <Text style={styles.sectionTitle}>Recent Trips</Text>
          <Text style={{ fontSize: 12, color: '#64748b', fontWeight: 'bold' }}>{trips.length} Total</Text>
        </View>

        {trips.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="car-outline" size={50} color="#cbd5e1" />
            <Text style={styles.emptyText}>No trips recorded yet.</Text>
          </View>
        ) : (
          trips.slice(0, 15).map((trip) => (
            <View key={trip.id} style={styles.tripRow}>
              <View style={styles.tripIconBg}>
                <Ionicons name={trip.status === 'COMPLETED' ? 'checkmark-done' : 'time'} size={20} color={trip.status === 'COMPLETED' ? '#16a34a' : '#f59e0b'} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.tripReason}>{trip.reason}</Text>
                <Text style={styles.tripDate}>{new Date(trip.startTime).toLocaleDateString('en-GB')} • {trip.vehicleNo || 'No Vehicle'}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.tripDistance}>{trip.distanceKm ? `${trip.distanceKm} km` : 'Ongoing'}</Text>
                <View style={[styles.statusBadge, { backgroundColor: trip.approvalStatus === 'APPROVED' ? '#dcfce7' : trip.approvalStatus === 'REJECTED' ? '#fee2e2' : '#fef3c7' }]}>
                  <Text style={{ fontSize: 10, fontWeight: 'bold', color: trip.approvalStatus === 'APPROVED' ? '#16a34a' : trip.approvalStatus === 'REJECTED' ? '#dc2626' : '#d97706' }}>
                    {trip.approvalStatus === 'APPROVED' ? 'OFFICIAL' : trip.approvalStatus === 'REJECTED' ? 'PERSONAL' : 'PENDING'}
                  </Text>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // ... (ඔයාගේ පරණ styles ඔක්කොම එහෙමම තියන්න)
  container: { flex: 1, backgroundColor: '#f8fafc' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  headerTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  allowanceCard: { backgroundColor: '#003366', borderRadius: 20, padding: 20, marginBottom: 20, elevation: 4 },
  allowanceTitle: { color: '#93c5fd', fontSize: 13, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1 },
  allowanceAmount: { color: '#fff', fontSize: 36, fontWeight: '900', marginTop: 15 },
  allowanceSub: { color: '#bfdbfe', fontSize: 12, marginTop: 5 },
  iconCircle: { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(249, 115, 22, 0.2)', alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 20, elevation: 2, borderWidth: 1, borderColor: '#f1f5f9' },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b', marginBottom: 15 },
  inputLabel: { fontSize: 13, fontWeight: 'bold', color: '#475569', marginBottom: 8 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, paddingHorizontal: 12, marginBottom: 15 },
  input: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#1e293b' },
  ongoingBox: { backgroundColor: '#dcfce7', padding: 15, borderRadius: 12, marginBottom: 15, borderWidth: 1, borderColor: '#bbf7d0' },
  ongoingText: { color: '#16a34a', fontWeight: 'bold', fontSize: 15 },
  ongoingSub: { color: '#15803d', fontSize: 12, marginTop: 5, marginLeft: 18 },
  pulseDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#16a34a' },
  actionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 16, borderRadius: 12, gap: 8 },
  actionBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  meterBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#e0f2fe', padding: 15, borderRadius: 16, marginBottom: 25, borderWidth: 1, borderColor: '#bae6fd' },
  meterIconBg: { width: 45, height: 45, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  meterBtnTitle: { fontSize: 14, fontWeight: 'bold', color: '#005b9f' },
  meterBtnSub: { fontSize: 12, color: '#0284c7', marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  emptyContainer: { alignItems: 'center', paddingVertical: 30, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#f1f5f9' },
  emptyText: { color: '#94a3b8', fontStyle: 'italic', marginTop: 10 },
  tripRow: { flexDirection: 'row', backgroundColor: '#fff', padding: 15, borderRadius: 16, marginBottom: 10, borderWidth: 1, borderColor: '#f1f5f9', alignItems: 'center', elevation: 1 },
  tripIconBg: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f8fafc', alignItems: 'center', justifyContent: 'center' },
  tripReason: { fontSize: 14, fontWeight: 'bold', color: '#334155' },
  tripDate: { fontSize: 12, color: '#64748b', marginTop: 4 },
  tripDistance: { fontSize: 15, fontWeight: 'bold', color: '#f97316' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginTop: 4 }
});