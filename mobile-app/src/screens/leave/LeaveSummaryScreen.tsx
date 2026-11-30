import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';

export default function LeaveSummaryScreen({ navigation }: any) {
  const { user } = useAuth();
  const [year, setYear] = useState(new Date().getFullYear());
  const [balances, setBalances] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeListTab, setActiveListTab] = useState<'PENDING' | 'APPROVED'>('PENDING');

  const YEARS = [2024, 2025, 2026, 2027, 2028];

  useEffect(() => {
    fetchData();
  }, [year]);

  const fetchData = async () => {
    if (!user?.employeeId) {
      setLoading(false);
      return;
    }
    try {
      // 🆕 API Calls
      const [balRes, leaveRes] = await Promise.all([
        axiosClient.get(`/leaves/balances/${user.employeeId}?year=${year}`),
        axiosClient.get(`/leaves/employee/${user.employeeId}`)
      ]);

      // 🆕 Console Log for Debugging
      console.log(`📊 Balances for ${year}:`, balRes.data);
      
      setBalances(balRes.data || []);
      setLeaves((leaveRes.data || []).filter((l: any) => new Date(l.startDate).getFullYear() === year));
      
    } catch (err: any) {
      console.error("Error fetching summary:", err.response?.data || err.message);
      // Error එකක් ආවොත් හිස් array දානවා
      setBalances([]); 
      setLeaves([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const getFilteredLeaves = () => leaves.filter(l => l.status === activeListTab);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={24} color="#1e293b" /></TouchableOpacity>
        <Text style={styles.headerTitle}>LEAVE SUMMARY</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.topTabs}>
        <TouchableOpacity style={[styles.topTab, styles.topTabActive]}>
          <Text style={styles.topTabTextActive}>My Leave Summary</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.topTab}>
          <Text style={styles.topTabText}>Team Leave Summary</Text>
        </TouchableOpacity>
      </View>

      <ScrollView 
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#003366']} />}
      >
        <Text style={styles.sectionTitle}>Summary Period</Text>
        
        <View style={styles.yearRow}>
          {YEARS.map(y => (
            <TouchableOpacity key={y} onPress={() => setYear(y)} style={[styles.yearBtn, year === y && styles.yearBtnActive]}>
              <Text style={[styles.yearText, year === y && { color: '#f97316', fontWeight: 'bold' }]}>{y}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading && !refreshing ? (
          <ActivityIndicator size="large" color="#003366" style={{ marginTop: 50 }} />
        ) : (
          <>
            <View style={styles.chartContainer}>
              {['ANNUAL', 'CASUAL', 'SICK'].map(type => {
                // 🆕 Default අගයන් (ඩේටා නැති වුණත් 0/0 පෙන්නන්නේ නැතුව 14/14 පෙන්නනවා)
                const defaultAllocations: any = { ANNUAL: 14, CASUAL: 7, SICK: 14 };
                const defaultBal = { totalDays: defaultAllocations[type], usedDays: 0, remainingDays: defaultAllocations[type] };
                
                // 🆕 Backend එකෙන් එන Type එක හරියටම අල්ලගන්නවා (String -> Double)
                const apiBal = balances.find(b => b.leaveType === type);
                const bal = apiBal ? {
                  totalDays: Number(apiBal.totalDays) || 0,
                  usedDays: Number(apiBal.usedDays) || 0,
                  remainingDays: Number(apiBal.remainingDays) || 0,
                } : defaultBal;

                const pending = leaves.filter(l => l.leaveType === type && l.status === 'PENDING').reduce((acc, curr) => acc + (curr.startTime ? 0.5 : 1), 0);
                const approved = bal.usedDays;
                const remaining = bal.remainingDays;
                const total = bal.totalDays;

                // Percentages for the bar chart (Div by zero fix)
                const approvedH = total > 0 ? (approved / total) * 100 : 0;
                const pendingH = total > 0 ? (pending / total) * 100 : 0;
                const remainingH = total > 0 ? (remaining / total) * 100 : 100;

                return (
                  <View key={type} style={styles.chartCol}>
                    <Text style={styles.chartLabel}>{approved}/{total}</Text>
                    <View style={styles.barBg}>
                      <View style={[styles.barSegment, { height: `${remainingH}%`, backgroundColor: '#dcfce7' }]} />
                      <View style={[styles.barSegment, { height: `${pendingH}%`, backgroundColor: '#60a5fa' }]} />
                      <View style={[styles.barSegment, { height: `${approvedH}%`, backgroundColor: '#a3e635' }]} />
                    </View>
                    <Text style={styles.chartBottomText}>{type === 'SICK' ? 'Medical' : type.charAt(0) + type.slice(1).toLowerCase()}</Text>
                  </View>
                );
              })}
            </View>

            <View style={styles.legendRow}>
              <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#60a5fa' }]} /><Text style={styles.legendText}>Pending</Text></View>
              <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#a3e635' }]} /><Text style={styles.legendText}>Approved</Text></View>
              <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#dcfce7' }]} /><Text style={styles.legendText}>Balance</Text></View>
            </View>

            <Text style={styles.sectionTitle}>Leave Allocation</Text>

            <View style={styles.innerTabs}>
              <TouchableOpacity style={[styles.innerTab, activeListTab === 'PENDING' && styles.innerTabActive]} onPress={() => setActiveListTab('PENDING')}>
                <Text style={[styles.innerTabText, activeListTab === 'PENDING' && { color: '#f97316' }]}>Pending Leave Request</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.innerTab, activeListTab === 'APPROVED' && styles.innerTabActive]} onPress={() => setActiveListTab('APPROVED')}>
                <Text style={[styles.innerTabText, activeListTab === 'APPROVED' && { color: '#f97316' }]}>Approved Leave Request</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.listContainer}>
              {getFilteredLeaves().length === 0 ? (
                <Text style={{ textAlign: 'center', color: '#94a3b8', marginTop: 20 }}>No {activeListTab.toLowerCase()} leaves found.</Text>
              ) : (
                getFilteredLeaves().map((item, index) => (
                  <View key={index} style={styles.listItem}>
                    <Text style={styles.listType}>{item.leaveType}</Text>
                    <Text style={styles.listCoverLabel}>Covering Person</Text>
                    <Text style={styles.listCoverName}>{item.coveringPersonName || 'None'}</Text>
                    <View style={styles.listDatesRow}>
                      <View style={{flex: 1}}>
                        <Text style={styles.listDateLabel}>Start Date</Text>
                        <Text style={styles.listDateValue}>{new Date(item.startDate).toLocaleDateString('en-GB')}</Text>
                      </View>
                      <View style={{flex: 1}}>
                        <Text style={styles.listDateLabel}>End Date</Text>
                        <Text style={styles.listDateValue}>{new Date(item.endDate).toLocaleDateString('en-GB')}</Text>
                      </View>
                      <View style={{flex: 0.5, alignItems: 'flex-end'}}>
                        <Text style={styles.listDateLabel}>Day(s)</Text>
                        <Text style={styles.listDateValue}>{item.startTime ? '0.5' : '1.0'}</Text>
                      </View>
                    </View>
                  </View>
                ))
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20 },
  headerTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  topTabs: { flexDirection: 'row', backgroundColor: '#e0f2fe' },
  topTab: { flex: 1, paddingVertical: 15, alignItems: 'center' },
  topTabActive: { backgroundColor: '#fff', borderTopWidth: 3, borderTopColor: '#f97316' },
  topTabText: { fontSize: 13, fontWeight: 'bold', color: '#0369a1' },
  topTabTextActive: { fontSize: 13, fontWeight: 'bold', color: '#f97316' },
  sectionTitle: { textAlign: 'center', fontSize: 16, color: '#0369a1', marginVertical: 15 },
  yearRow: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 10, marginBottom: 20 },
  yearBtn: { paddingVertical: 5, paddingHorizontal: 10, borderRadius: 20 },
  yearBtnActive: { backgroundColor: '#e0f2fe' },
  yearText: { color: '#64748b', fontSize: 14 },
  chartContainer: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end', height: 200, paddingHorizontal: 20 },
  chartCol: { alignItems: 'center', flex: 1 },
  chartLabel: { fontSize: 12, color: '#1e293b', marginBottom: 5 },
  barBg: { width: 50, height: 150, backgroundColor: '#f1f5f9', borderRadius: 8, overflow: 'hidden', justifyContent: 'flex-end' },
  barSegment: { width: '100%' },
  chartBottomText: { marginTop: 10, fontSize: 13, color: '#64748b' },
  legendRow: { flexDirection: 'row', justifyContent: 'center', gap: 20, marginTop: 20 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 12, height: 12, borderRadius: 6 },
  legendText: { fontSize: 12, color: '#64748b' },
  innerTabs: { flexDirection: 'row', backgroundColor: '#e0f2fe' },
  innerTab: { flex: 1, paddingVertical: 15, alignItems: 'center' },
  innerTabActive: { backgroundColor: '#fff', borderBottomWidth: 2, borderBottomColor: '#f97316' },
  innerTabText: { fontSize: 12, fontWeight: 'bold', color: '#0369a1' },
  listContainer: { padding: 20 },
  listItem: { marginBottom: 20, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingBottom: 15 },
  listType: { fontSize: 16, fontWeight: 'bold', color: '#1e293b', marginBottom: 10 },
  listCoverLabel: { fontSize: 12, color: '#94a3b8', fontWeight: 'bold' },
  listCoverName: { fontSize: 15, color: '#1e293b', marginBottom: 10 },
  listDatesRow: { flexDirection: 'row', justifyContent: 'space-between' },
  listDateLabel: { fontSize: 12, color: '#94a3b8', fontWeight: 'bold' },
  listDateValue: { fontSize: 14, color: '#f97316', marginTop: 3 },
});