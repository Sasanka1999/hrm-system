import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';

export default function CancelLeaveScreen({ navigation }: any) {
  const { user } = useAuth();
  const [leaves, setLeaves] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaves();
  }, []);

  const fetchLeaves = async () => {
    if (!user?.employeeId) return;
    try {
      const res = await axiosClient.get(`/leaves/employee/${user.employeeId}`);
      // Pending ඒවා විතරක් filter කරනවා
      setLeaves(res.data.filter((l: any) => l.status === 'PENDING'));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = (id: number) => {
    Alert.alert(
      'Cancel Leave',
      'Are you sure you want to cancel this leave request?',
      [
        { text: 'No', style: 'cancel' },
        { 
          text: 'Yes, Cancel', 
          style: 'destructive',
          onPress: async () => {
            try {
              await axiosClient.put(`/leaves/${id}/cancel`);
              Alert.alert('Success', 'Leave request cancelled.');
              fetchLeaves(); // List එක refresh කරනවා
            } catch (err) {
              Alert.alert('Error', 'Failed to cancel leave.');
            }
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>CANCEL LEAVE</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#003366" style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={leaves}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ padding: 20 }}
          ListEmptyComponent={
            <Text style={{ textAlign: 'center', color: '#94a3b8', marginTop: 50 }}>
              No pending leave requests to cancel.
            </Text>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.leaveType}>{item.leaveType}</Text>
                <View style={styles.statusBadge}>
                  <Text style={styles.statusText}>PENDING</Text>
                </View>
              </View>
              <Text style={styles.dateText}>
                {new Date(item.startDate).toLocaleDateString('en-GB')} 
                {item.startDate !== item.endDate && ` - ${new Date(item.endDate).toLocaleDateString('en-GB')}`}
              </Text>
              <Text style={styles.reasonText}>"{item.reason}"</Text>
              
              <TouchableOpacity style={styles.cancelBtn} onPress={() => handleCancel(item.id)}>
                <Ionicons name="close-circle-outline" size={20} color="#dc2626" />
                <Text style={styles.cancelBtnText}>Cancel Request</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  headerTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 15, marginBottom: 15, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  leaveType: { fontSize: 16, fontWeight: 'bold', color: '#003366' },
  statusBadge: { backgroundColor: '#fef3c7', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusText: { fontSize: 10, fontWeight: 'bold', color: '#d97706' },
  dateText: { fontSize: 14, color: '#64748b', fontWeight: '500', marginBottom: 5 },
  reasonText: { fontSize: 13, color: '#1e293b', fontStyle: 'italic', marginBottom: 15 },
  cancelBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: '#fee2e2', padding: 10, borderRadius: 8 },
  cancelBtnText: { color: '#dc2626', fontWeight: 'bold', fontSize: 14 },
});