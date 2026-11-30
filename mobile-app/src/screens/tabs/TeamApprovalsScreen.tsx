import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Modal, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';

export default function TeamApprovalsScreen({ navigation }: any) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'LEAVE' | 'ATTENDANCE' | 'OT' | 'TRIP'>('LEAVE');
  
  const [leaves, setLeaves] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [ot, setOt] = useState<any[]>([]);
  const [trips, setTrips] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(true);
  
  // 🆕 Map Modal State (දැන් මේකෙන් අපි වෙනස් දෙයක් කරනවා)
  const [mapTrip, setMapTrip] = useState<any | null>(null);

  useFocusEffect(
    React.useCallback(() => {
      fetchAllApprovals();
    }, [])
  );

  const fetchAllApprovals = async () => {
    if (!user?.employeeId) return;
    setLoading(true);
    try {
      const [leaveRes, attRes, otRes, tripRes] = await Promise.all([
        axiosClient.get(`/leaves/my-approvals/${user.employeeId}`).catch(() => ({ data: [] })),
        axiosClient.get(`/attendance/adjustments/approver/${user.employeeId}`).catch(() => ({ data: [] })),
        axiosClient.get(`/payroll/overtime/approver/${user.employeeId}`).catch(() => ({ data: [] })),
        axiosClient.get(`/fleet/trips/pending-approvals`).catch(() => ({ data: [] }))
      ]);
      
      setLeaves(leaveRes.data || []);
      setAttendance(attRes.data || []);
      setOt(otRes.data || []);
      setTrips(tripRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (id: number, type: 'LEAVE' | 'ATTENDANCE' | 'OT' | 'TRIP', status: 'APPROVED' | 'REJECTED') => {
    try {
      let endpoint = '';
      if (type === 'LEAVE') endpoint = `/leaves/${id}/reporting-approve`;
      if (type === 'ATTENDANCE') endpoint = `/attendance/adjustments/${id}/status`;
      if (type === 'OT') endpoint = `/payroll/overtime/${id}/status`;
      
      if (type === 'TRIP') {
        await axiosClient.put(`/fleet/trips/${id}/approve?status=${status}`);
        Alert.alert('Success', `Trip marked as ${status === 'APPROVED' ? 'OFFICIAL' : 'PERSONAL'}`);
        fetchAllApprovals();
        return;
      }

      await axiosClient.put(endpoint, { status, adminComment: null });
      Alert.alert('Success', `Request ${status.toLowerCase()} successfully.`);
      fetchAllApprovals(); 
    } catch (err) {
      Alert.alert('Error', 'Failed to update status.');
    }
  };

  // 🆕 Google Maps App එක Open කරන Function එක
  const openGoogleMaps = () => {
    if (!mapTrip) return;
    
    const { startLat, startLng, endLat, endLng } = mapTrip;
    
    if (endLat && endLng) {
      // Route එක පෙන්නන්න (Start to End)
      const url = `https://www.google.com/maps/dir/?api=1&origin=${startLat},${startLng}&destination=${endLat},${endLng}&travelmode=driving`;
      Linking.openURL(url);
    } else {
      // End එක නැත්නම් Start Location එක විතරක් පෙන්නන්න
      const url = `https://www.google.com/maps/search/?api=1&query=${startLat},${startLng}`;
      Linking.openURL(url);
    }
  };

  const renderCard = (item: any, type: 'LEAVE' | 'ATTENDANCE' | 'OT' | 'TRIP') => {
    let title = item.employeeName;
    let subtitle = '';
    let dateStr = '';

    if (type === 'LEAVE') {
      subtitle = `${item.leaveType} Leave - ${item.reason}`;
      dateStr = `${new Date(item.startDate).toLocaleDateString()} to ${new Date(item.endDate).toLocaleDateString()}`;
    } else if (type === 'ATTENDANCE') {
      subtitle = `Punch ${item.punchType} - ${item.reason}`;
      dateStr = new Date(item.punchTime).toLocaleString();
    } else if (type === 'OT') {
      subtitle = `OT - ${item.hours} hours`;
      dateStr = new Date(item.date).toLocaleDateString();
    } else if (type === 'TRIP') {
      subtitle = `${item.reason} (${item.vehicleNo || 'No Vehicle'})`;
      dateStr = `${new Date(item.startTime).toLocaleDateString()} • ${item.distanceKm} km`;
    }

    return (
      <View key={item.id} style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{title ? title.charAt(0).toUpperCase() : 'U'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.empName}>{title}</Text>
            <Text style={styles.empNo}>{item.empNo || 'N/A'}</Text>
          </View>
        </View>

        <View style={styles.detailsBox}>
          <Text style={styles.detailText}>{subtitle}</Text>
          <Text style={styles.dateText}>{dateStr}</Text>
        </View>

        {/* 🆕 Trip එකට Map බලන්න බොත්තමක් (විස්තර පෙන්නන Modal එකට යනවා) */}
        {type === 'TRIP' && (
          <TouchableOpacity 
            style={styles.mapBtn} 
            onPress={() => setMapTrip(item)}
          >
            <Ionicons name="map" size={18} color="#4f46e5" />
            <Text style={styles.mapBtnText}>View Route Details</Text>
          </TouchableOpacity>
        )}

        <View style={styles.actionRow}>
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#dcfce7' }]} onPress={() => handleAction(item.id, type, 'APPROVED')}>
            <Ionicons name="checkmark-circle" size={18} color="#16a34a" />
            <Text style={[styles.actionBtnText, { color: '#16a34a' }]}>
              {type === 'TRIP' ? 'Approve' : 'Approve'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#fee2e2' }]} onPress={() => handleAction(item.id, type, 'REJECTED')}>
            <Ionicons name="close-circle" size={18} color="#dc2626" />
            <Text style={[styles.actionBtnText, { color: '#dc2626' }]}>
              {type === 'TRIP' ? 'Reject' : 'Reject'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const getCurrentData = () => {
    if (activeTab === 'LEAVE') return leaves;
    if (activeTab === 'ATTENDANCE') return attendance;
    if (activeTab === 'OT') return ot;
    return trips;
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={24} color="#1e293b" /></TouchableOpacity>
        <Text style={styles.headerTitle}>TEAM APPROVALS</Text>
        <TouchableOpacity onPress={fetchAllApprovals}><Ionicons name="refresh" size={22} color="#1e293b" /></TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabScroll} contentContainerStyle={styles.tabContainer}>
        {[
          { key: 'LEAVE', label: 'Leaves', count: leaves.length, icon: 'calendar' },
          { key: 'ATTENDANCE', label: 'Att.', count: attendance.length, icon: 'finger-print' },
          { key: 'OT', label: 'OT', count: ot.length, icon: 'time' },
          { key: 'TRIP', label: 'Trips', count: trips.length, icon: 'car' },
        ].map((tab) => (
          <TouchableOpacity 
            key={tab.key}
            style={[styles.tabBtn, activeTab === tab.key && styles.activeTab]} 
            onPress={() => setActiveTab(tab.key as any)}
          >
            <Ionicons name={tab.icon as any} size={16} color={activeTab === tab.key ? '#fff' : '#64748b'} style={{ marginBottom: 4 }} />
            <Text style={[styles.tabText, activeTab === tab.key && styles.activeTabText]}>{tab.label}</Text>
            {tab.count > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{tab.count}</Text></View>}
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#003366" /></View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20 }}>
          {getCurrentData().length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="checkmark-done-circle-outline" size={60} color="#cbd5e1" />
              <Text style={styles.emptyText}>No pending {activeTab.toLowerCase()} approvals.</Text>
            </View>
          ) : (
            getCurrentData().map((item) => renderCard(item, activeTab))
          )}
        </ScrollView>
      )}

      {/* 🆕 TRIP DETAILS MODAL (Map වෙනුවට ලස්සන විස්තරයක්) */}
      <Modal visible={!!mapTrip} animationType="slide" transparent={true} onRequestClose={() => setMapTrip(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Trip Details</Text>
              <TouchableOpacity onPress={() => setMapTrip(null)}>
                <Ionicons name="close" size={24} color="#1e293b" />
              </TouchableOpacity>
            </View>
            
            {mapTrip && (
              <View style={{ padding: 20, flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                  <Ionicons name="car" size={32} color="#4f46e5" />
                  <View>
                    <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#1e293b' }}>{mapTrip.reason}</Text>
                    <Text style={{ fontSize: 14, color: '#64748b' }}>{mapTrip.vehicleNo || 'No Vehicle'}</Text>
                  </View>
                </View>

                <View style={{ backgroundColor: '#f8fafc', padding: 15, borderRadius: 10, marginBottom: 15 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                    <Ionicons name="time" size={18} color="#64748b" />
                    <Text style={{ fontSize: 14, color: '#334155' }}>Start: {new Date(mapTrip.startTime).toLocaleString()}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                    <Ionicons name="location" size={18} color="#64748b" />
                    <Text style={{ fontSize: 14, color: '#334155' }}>Distance: {mapTrip.distanceKm} km</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Ionicons name="checkmark-circle" size={18} color="#64748b" />
                    <Text style={{ fontSize: 14, color: '#334155' }}>Status: {mapTrip.status} / {mapTrip.approvalStatus}</Text>
                  </View>
                </View>

                <Text style={{ fontSize: 13, color: '#94a3b8', textAlign: 'center', marginTop: 20, marginBottom: 20 }}>
                  Click below to open the route in Google Maps App.
                </Text>
                
                <TouchableOpacity 
                  style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#003366', paddingVertical: 15, borderRadius: 10 }}
                  onPress={openGoogleMaps}
                >
                  <Ionicons name="map" size={20} color="#fff" />
                  <Text style={{ color: '#fff', fontSize: 15, fontWeight: 'bold' }}>Open in Google Maps</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  headerTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  
  tabScroll: { backgroundColor: '#fff', maxHeight: 70, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  tabContainer: { paddingHorizontal: 10, paddingVertical: 10, gap: 10 },
  tabBtn: { width: 80, alignItems: 'center', paddingVertical: 10, borderRadius: 10 },
  activeTab: { backgroundColor: '#003366' },
  tabText: { fontSize: 11, fontWeight: 'bold', color: '#64748b' },
  activeTabText: { color: '#fff' },
  badge: { position: 'absolute', top: 5, right: 5, backgroundColor: '#ef4444', borderRadius: 10, width: 18, height: 18, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },

  emptyContainer: { alignItems: 'center', marginTop: 50 },
  emptyText: { marginTop: 10, color: '#94a3b8', fontSize: 14, fontWeight: '500' },

  card: { backgroundColor: '#fff', borderRadius: 16, padding: 15, marginBottom: 15, elevation: 2, borderWidth: 1, borderColor: '#e2e8f0' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#e0f2fe', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  avatarText: { fontSize: 18, fontWeight: 'bold', color: '#003366' },
  empName: { fontSize: 15, fontWeight: 'bold', color: '#1e293b' },
  empNo: { fontSize: 12, color: '#64748b', fontWeight: '500' },
  
  detailsBox: { backgroundColor: '#f8fafc', padding: 12, borderRadius: 10, marginBottom: 12 },
  detailText: { fontSize: 13, color: '#334155', fontWeight: 'bold', marginBottom: 4 },
  dateText: { fontSize: 12, color: '#f97316', fontWeight: '500' },

  mapBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#eef2ff', paddingVertical: 8, borderRadius: 8, marginBottom: 12 },
  mapBtnText: { fontSize: 13, fontWeight: 'bold', color: '#4f46e5' },

  actionRow: { flexDirection: 'row', gap: 10 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 10, borderRadius: 10 },
  actionBtnText: { fontSize: 13, fontWeight: 'bold' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#fff', borderRadius: 16, height: 'auto', maxHeight: '80%', overflow: 'hidden' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  modalTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
});