import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import axiosClient from '../../api/axiosClient';
import { useFocusEffect } from '@react-navigation/native';
import NoticePopup from '../../components/NoticePopup'; 

const ALL_MENU_ITEMS = [
  { id: '1', title: 'Attendance', icon: 'finger-print', screenName: 'Attendance', color: '#4f46e5' },
  { id: '2', title: 'Leave', icon: 'calendar', screenName: 'Leave', color: '#16a34a' },
  { id: '3', title: 'Team Approvals', icon: 'checkmark-done-circle', screenName: 'TeamApprovals', color: '#ef4444' },
  { id: '4', title: 'Fleet & Fuel', icon: 'car-sport', screenName: 'Fleet', color: '#0ea5e9' },
  { id: '5', title: 'Notice Board', icon: 'megaphone', screenName: 'NoticeBoard', color: '#f59e0b' }, 
  { id: '6', title: 'Calendar', icon: 'calendar-outline', screenName: 'Calendar', color: '#8b5cf6' }, 
  { id: '7', title: 'Payslip', icon: 'document-text', screenName: 'Payslips', color: '#d97706' },
  { id: '8', title: 'Profile', icon: 'person', screenName: 'Profile', color: '#9333ea' },
];

export default function DashboardScreen({ navigation }: any) {
  const { signOut, user } = useAuth();
  const [pendingCount, setPendingCount] = useState(0);
  const [hasFuelAllowance, setHasFuelAllowance] = useState(false); 

  const displayName = user?.fullName || user?.firstName || user?.username || 'Employee';

  useFocusEffect(
    React.useCallback(() => {
      fetchPendingCount();
      checkFuelAllowance(); 
    }, [user])
  );

  const fetchPendingCount = async () => {
    if (!user?.employeeId) return;
    try {
      const [leaves, att, ot, trips] = await Promise.all([
        axiosClient.get(`/leaves/my-approvals/${user.employeeId}`).catch(() => ({ data: [] })),
        axiosClient.get(`/attendance/adjustments/approver/${user.employeeId}`).catch(() => ({ data: [] })),
        axiosClient.get(`/payroll/overtime/approver/${user.employeeId}`).catch(() => ({ data: [] })),
        axiosClient.get(`/fleet/trips/pending-approvals`).catch(() => ({ data: [] })) // 🆕 Trips එකතු කළා
      ]);
      setPendingCount(
        (leaves.data.length || 0) + 
        (att.data.length || 0) + 
        (ot.data.length || 0) + 
        (trips.data.length || 0) // 🆕 Trips ගණන
      );
    } catch (error) {
      console.log("Error fetching count", error);
    }
  };

  const checkFuelAllowance = async () => {
    if (!user?.employeeId) return;
    try {
      const res = await axiosClient.get(`/fleet/settings/employee/${user.employeeId}`).catch(() => ({ data: null }));
      if (res.data && res.data.allowanceType && res.data.allowanceType !== 'NONE') {
        setHasFuelAllowance(true);
      } else {
        setHasFuelAllowance(false);
      }
    } catch (error) {
      console.log("Error fetching fuel allowance", error);
      setHasFuelAllowance(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Sign Out", style: "destructive", onPress: async () => await signOut() }
      ]
    );
  };

  const visibleMenuItems = ALL_MENU_ITEMS.filter((item) => {
    if (item.title === 'Fleet & Fuel') {
      return hasFuelAllowance; 
    }
    return true;
  });

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <NoticePopup /> 
      
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hello, {displayName}!</Text>
            <Text style={styles.subtitle}>Employee Dashboard</Text>
          </View>
          <TouchableOpacity onPress={handleLogout} style={styles.topLogoutBtn}>
            <Ionicons name="log-out-outline" size={22} color="#dc2626" />
          </TouchableOpacity>
        </View>

        <View style={styles.gridContainer}>
          {visibleMenuItems.map((item) => (
            <TouchableOpacity 
              key={item.id} 
              style={styles.gridItem} 
              onPress={() => navigation.navigate(item.screenName)}
              activeOpacity={0.7}
            >
              <View style={{ position: 'relative' }}>
                <View style={[styles.iconBox, { backgroundColor: `${item.color}15` }]}>
                  <Ionicons name={item.icon as any} size={30} color={item.color} />
                </View>
                
                {/* 🆕 Team Approvals Badge (Leave + Att + OT + Trips) */}
                {item.title === 'Team Approvals' && pendingCount > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{pendingCount}</Text>
                  </View>
                )}
              </View>
              <Text style={styles.itemTitle}>{item.title}</Text>
            </TouchableOpacity>
          ))}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  container: { flex: 1, paddingHorizontal: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, marginBottom: 30 },
  greeting: { fontSize: 22, fontWeight: 'bold', color: '#1e293b' },
  subtitle: { fontSize: 14, color: '#64748b', marginTop: 4 },
  topLogoutBtn: { backgroundColor: '#fee2e2', padding: 10, borderRadius: 10 },
  gridContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 15, paddingBottom: 20 },
  gridItem: { 
    width: '47%', 
    backgroundColor: '#ffffff', 
    borderRadius: 20, 
    paddingVertical: 22, 
    alignItems: 'center', 
    elevation: 3, 
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    borderWidth: 1, 
    borderColor: '#f1f5f9' 
  },
  iconBox: { width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  itemTitle: { fontSize: 14, fontWeight: '600', color: '#334155', textAlign: 'center' },
  badge: { position: 'absolute', top: -5, right: -10, backgroundColor: '#ef4444', borderRadius: 12, minWidth: 24, height: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff', paddingHorizontal: 4 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: 'bold' }
});