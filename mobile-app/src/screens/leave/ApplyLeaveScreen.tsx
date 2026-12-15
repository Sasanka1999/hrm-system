import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';

export default function ApplyLeaveScreen({ navigation }: any) {
  const { user } = useAuth();
  
  const [leaveType, setLeaveType] = useState('ANNUAL');
  const [balances, setBalances] = useState<any[]>([]);
  const [fromDate, setFromDate] = useState(new Date());
  const [toDate, setToDate] = useState(new Date());
  const [reason, setReason] = useState('');
  const [comment, setComment] = useState('');
  const [coveringPersonId, setCoveringPersonId] = useState<number | null>(null);
  const [coveringPersonName, setCoveringPersonName] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);
  const [isCoverModalOpen, setIsCoverModalOpen] = useState(false);
  const [isReasonModalOpen, setIsReasonModalOpen] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const REASONS = ['Medical Appointment', 'Family Emergency', 'Personal Matters', 'Travel', 'Other'];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    if (!user?.employeeId) return;
    try {
      const [balRes, empRes] = await Promise.all([
        axiosClient.get(`/leaves/balances/${user.employeeId}`).catch(() => ({ data: [] })),
        axiosClient.get('/employees/basic-list').catch(() => ({ data: [] }))
      ]);
      setBalances(balRes.data);
      setEmployees(empRes.data.filter((e: any) => Number(e.id) !== Number(user.employeeId)));
    } catch (err) { console.error(err); }
  };

  const getBalance = (type: string) => {
    const b = balances.find(x => x.leaveType === type);
    return b ? b.remainingDays : 0;
  };

  const getTotalDays = () => {
    if (toDate < fromDate) return 0;
    const diff = Math.abs(toDate.getTime() - fromDate.getTime());
    return Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1;
  };

  const formatApiDate = (date: Date) => {
    return date.toISOString().split('T')[0];
  };

  const handleApply = async () => {
    if (!reason) return Alert.alert('Error', 'Please select a reason.');
    if (!coveringPersonId) return Alert.alert('Error', 'Please select a covering person.');

    setLoading(true);
    try {
      await axiosClient.post('/leaves', {
        employeeId: user?.employeeId,
        leaveType,
        startDate: formatApiDate(fromDate),
        endDate: formatApiDate(toDate),
        reason: reason === 'Other' ? comment : reason,
        coveringPersonId
      });
      Alert.alert('Success', 'Leave applied successfully!');
      navigation.goBack();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to apply');
    } finally {
      setLoading(false);
    }
  };

  const filteredEmployees = employees.filter(e => 
    `${e.firstName} ${e.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.empNo.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={24} color="#fff" /></TouchableOpacity>
        <Text style={styles.headerTitle}>APPLY LEAVE</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.blueTopSection}>
          <Text style={styles.yearLabel}>YEAR</Text>
          <View style={styles.yearRow}>
            <Ionicons name="chevron-back" size={20} color="#facc15" />
            <Text style={styles.yearText}>{new Date().getFullYear()}</Text>
            <Ionicons name="chevron-forward" size={20} color="#facc15" />
          </View>
        </View>

        <View style={styles.yellowSection}>
          <Text style={styles.leaveTypeTitle}>LEAVE TYPE</Text>
          <View style={styles.typeTabs}>
            {['ANNUAL', 'CASUAL', 'SICK'].map((type) => (
              <TouchableOpacity 
                key={type} 
                style={[styles.typeTab, leaveType === type && styles.typeTabActive]} 
                onPress={() => setLeaveType(type)}
              >
                <Text style={[styles.typeTabText, leaveType === type && { color: '#fff' }]}>
                  {type.charAt(0) + type.slice(1).toLowerCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.whiteSection}>
          <View style={styles.statsGrid}>
            <View style={styles.statCol}>
              <Text style={styles.statLabel}>Approved</Text>
              <Text style={styles.statValue}>0</Text>
              <Text style={styles.statLabel}>Balance</Text>
              <Text style={styles.statValue}>{getBalance(leaveType)}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCol}>
              <Text style={styles.statLabel}>Pending</Text>
              <Text style={styles.statValue}>0</Text>
              <Text style={styles.statLabel}>Allocation</Text>
              <Text style={styles.statValue}>{Number(balances.find(x => x.leaveType === leaveType)?.totalDays ?? 0)}</Text>
            </View>
          </View>
          <Text style={styles.lastTakenText}>Last Leave Taken</Text>
          <Text style={styles.lastTakenDate}>02/11/2026</Text>
        </View>

        <View style={styles.formContainer}>
          <Text style={styles.label}>Reason</Text>
          <TouchableOpacity style={styles.inputBox} onPress={() => setIsReasonModalOpen(true)}>
            <Text style={{ color: reason ? '#1e293b' : '#94a3b8' }}>{reason || 'Select'}</Text>
            <Ionicons name="chevron-down" size={20} color="#64748b" />
          </TouchableOpacity>

          {reason === 'Other' && (
            <TextInput style={[styles.inputBox, { marginTop: 10 }]} placeholder="Enter custom reason..." value={comment} onChangeText={setComment} />
          )}

          <View style={styles.dateRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>From</Text>
              <TouchableOpacity style={styles.dateBox} onPress={() => setShowFromPicker(true)}>
                <Text style={styles.dateText}>{fromDate.toLocaleDateString('en-GB', { month: 'short', day: '2-digit' })}</Text>
                <Ionicons name="pencil" size={14} color="#f97316" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.daysBox}>
              <Text style={styles.daysLabel}>No Of Days</Text>
              {/* ðŸ†• à¶¸à·™à¶­à¶± à¶­à¶¸à¶ºà·’ à¶…à¶» à·€à·à¶»à·à¶¯à·Šà¶¯ à¶­à·’à¶¶à·”à¶«à·š. à¶¯à·à¶±à·Š toFixed(1) à¶´à·à·€à·’à¶ à·Šà¶ à·’ à¶šà·…à· */}
              <Text style={styles.daysValue}>{getTotalDays().toFixed(1)}</Text>
            </View>
          </View>

          <Text style={styles.label}>To</Text>
          <TouchableOpacity style={styles.dateBox} onPress={() => setShowToPicker(true)}>
            <Text style={styles.dateText}>{toDate.toLocaleDateString('en-GB', { month: 'short', day: '2-digit' })}</Text>
            <Ionicons name="pencil" size={14} color="#f97316" />
          </TouchableOpacity>

          <Text style={styles.label}>Attach Documents</Text>
          <View style={styles.attachRow}>
            <TouchableOpacity style={styles.attachBtn}><Ionicons name="image" size={24} color="#003366" /></TouchableOpacity>
            <TouchableOpacity style={styles.attachBtn}><Ionicons name="camera" size={24} color="#f97316" /></TouchableOpacity>
          </View>

          <Text style={styles.label}>Comment</Text>
          <TextInput style={styles.commentBox} multiline value={comment} onChangeText={setComment} />

          <Text style={styles.label}>Covering Person</Text>
          <TouchableOpacity style={styles.inputBox} onPress={() => setIsCoverModalOpen(true)}>
            <Text style={{ color: coveringPersonName ? '#1e293b' : '#94a3b8' }}>{coveringPersonName || ''}</Text>
            <Ionicons name="chevron-down" size={20} color="#64748b" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.submitBtn} onPress={handleApply} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>APPLY LEAVE</Text>}
          </TouchableOpacity>
        </View>
      </ScrollView>

      {showFromPicker && <DateTimePicker value={fromDate} mode="date" onValueChange={(e, d) => { setShowFromPicker(false); if(d) setFromDate(d); }} />}
      {showToPicker && <DateTimePicker value={toDate} mode="date" minimumDate={fromDate} onValueChange={(e, d) => { setShowToPicker(false); if(d) setToDate(d); }} />}

      <Modal visible={isCoverModalOpen} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Covering Person</Text>
            <TextInput style={styles.searchBox} placeholder="Search..." value={searchQuery} onChangeText={setSearchQuery} />
            <ScrollView style={{ maxHeight: 300 }}>
              {filteredEmployees.map(e => (
                <TouchableOpacity key={e.id} style={styles.empRow} onPress={() => { setCoveringPersonId(e.id); setCoveringPersonName(`${e.firstName} ${e.lastName}`); setIsCoverModalOpen(false); }}>
                  <Text style={styles.empName}>{e.firstName} {e.lastName}</Text>
                  <Text style={styles.empNo}>{e.empNo}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.closeBtn} onPress={() => setIsCoverModalOpen(false)}><Text style={{color:'#fff', fontWeight:'bold'}}>Close</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={isReasonModalOpen} animationType="fade" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Reason</Text>
            {REASONS.map(r => (
              <TouchableOpacity key={r} style={styles.empRow} onPress={() => { setReason(r); setIsReasonModalOpen(false); }}>
                <Text style={styles.empName}>{r}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.closeBtn} onPress={() => setIsReasonModalOpen(false)}><Text style={{color:'#fff', fontWeight:'bold'}}>Close</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#003366', padding: 20, paddingTop: 30 },
  headerTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  blueTopSection: { backgroundColor: '#003366', alignItems: 'center', paddingBottom: 30 },
  yearLabel: { color: '#facc15', fontSize: 12, fontWeight: 'bold', letterSpacing: 1 },
  yearRow: { flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 10 },
  yearText: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  yellowSection: { backgroundColor: '#facc15', borderTopLeftRadius: 30, borderTopRightRadius: 30, marginTop: -20, padding: 20, alignItems: 'center' },
  leaveTypeTitle: { fontWeight: 'bold', fontSize: 12, marginBottom: 10, color: '#1e293b' },
  typeTabs: { flexDirection: 'row', gap: 10 },
  typeTab: { paddingHorizontal: 20, paddingVertical: 8, borderRadius: 20, backgroundColor: '#fff' },
  typeTabActive: { backgroundColor: '#f97316' },
  typeTabText: { fontWeight: 'bold', color: '#f97316' },
  whiteSection: { backgroundColor: '#fff', borderTopLeftRadius: 30, borderTopRightRadius: 30, marginTop: -20, padding: 30, alignItems: 'center', elevation: 2 },
  statsGrid: { flexDirection: 'row', width: '100%', justifyContent: 'space-around', marginBottom: 20 },
  statCol: { alignItems: 'center', gap: 5 },
  statDivider: { width: 1, backgroundColor: '#facc15' },
  statLabel: { color: '#64748b', fontSize: 12, fontWeight: '600' },
  statValue: { color: '#003366', fontSize: 18, fontWeight: 'bold' },
  lastTakenText: { color: '#64748b', fontSize: 12 },
  lastTakenDate: { color: '#003366', fontSize: 16, fontWeight: 'bold', marginTop: 5 },
  formContainer: { padding: 20 },
  label: { fontWeight: 'bold', color: '#334155', marginTop: 15, marginBottom: 8, fontSize: 13 },
  inputBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 12, backgroundColor: '#fff' },
  dateRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 10 },
  dateBox: { flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: '#cbd5e1', paddingBottom: 5, width: 100 },
  dateText: { fontSize: 15, fontWeight: 'bold', color: '#003366' },
  daysBox: { alignItems: 'center' },
  daysLabel: { fontSize: 12, color: '#64748b', marginBottom: 5 },
  daysValue: { fontSize: 32, color: '#0284c7', fontWeight: 'bold' },
  attachRow: { flexDirection: 'row', gap: 15, marginTop: 10 },
  attachBtn: { flex: 1, borderWidth: 1, borderColor: '#cbd5e1', borderStyle: 'dashed', padding: 15, alignItems: 'center', borderRadius: 8, backgroundColor: '#fff' },
  commentBox: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 12, height: 80, textAlignVertical: 'top', backgroundColor: '#fff' },
  submitBtn: { backgroundColor: '#003366', padding: 16, borderRadius: 25, alignItems: 'center', marginTop: 30 },
  submitBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '85%', backgroundColor: '#fff', borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
  searchBox: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 10, marginBottom: 10 },
  empRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  empName: { fontSize: 15, fontWeight: '500' },
  empNo: { fontSize: 13, color: '#64748b' },
  closeBtn: { backgroundColor: '#003366', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 15 },
});