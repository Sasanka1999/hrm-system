import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';

export default function ShortLeaveScreen({ navigation }: any) {
  const { user } = useAuth();
  const [date, setDate] = useState(new Date());
  const [shift, setShift] = useState('IN');
  const [fromTime, setFromTime] = useState(new Date(new Date().setHours(8, 0, 0, 0)));
  const [toTime, setToTime] = useState(new Date(new Date().setHours(10, 0, 0, 0)));
  const [reason, setReason] = useState('');
  
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);
  const [loading, setLoading] = useState(false);

  const getPeriod = () => {
    const diffMs = toTime.getTime() - fromTime.getTime();
    if (diffMs <= 0) return '00:00';
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  };

  const handleApply = async () => {
    if (!reason) return Alert.alert('Error', 'Please enter a reason.');
    
    setLoading(true);
    try {
      const formatApiDate = date.toISOString().split('T')[0];
      const formatTime = (d: Date) => {
        return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:00`;
      };

      await axiosClient.post('/leaves', {
        employeeId: user?.employeeId,
        leaveType: 'SHORT',
        startDate: formatApiDate,
        endDate: formatApiDate,
        startTime: formatTime(fromTime),
        endTime: formatTime(toTime),
        reason
      });
      Alert.alert('Success', 'Short leave applied!');
      navigation.goBack();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to apply');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={24} color="#fff" /></TouchableOpacity>
        <Text style={styles.headerTitle}>SHORT LEAVE REQUEST</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Date & Shift Selectors */}
      <View style={styles.blueTop}>
        <Text style={styles.labelYellow}>DATE</Text>
        <View style={styles.selectorRow}>
          <Ionicons name="chevron-back" size={20} color="#facc15" />
          <TouchableOpacity onPress={() => setShowDatePicker(true)}>
            <Text style={styles.valueWhite}>{date.toLocaleDateString('en-GB')}</Text>
          </TouchableOpacity>
          <Ionicons name="chevron-forward" size={20} color="#facc15" />
        </View>

        <Text style={styles.labelYellow}>SHIFT</Text>
        <View style={styles.selectorRow}>
          <Ionicons name="chevron-back" size={20} color="#facc15" />
          <Text style={styles.valueWhite}>{shift}</Text>
          <Ionicons name="chevron-forward" size={20} color="#facc15" />
        </View>
      </View>

      {/* Times Row */}
      <View style={styles.yellowBox}>
        <TouchableOpacity style={styles.timeCol} onPress={() => setShowFromPicker(true)}>
          <Text style={styles.timeLabel}>From</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Text style={styles.timeValue}>{fromTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
            <Ionicons name="caret-down" size={12} color="#1e293b" />
          </View>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.timeCol, { borderLeftWidth: 1, borderRightWidth: 1, borderColor: '#eab308' }]} onPress={() => setShowToPicker(true)}>
          <Text style={styles.timeLabel}>To</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Text style={styles.timeValue}>{toTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
            <Ionicons name="caret-down" size={12} color="#1e293b" />
          </View>
        </TouchableOpacity>

        <View style={styles.timeCol}>
          <Text style={styles.timeLabel}>Period (hr/min)</Text>
          <Text style={styles.periodValue}>{getPeriod()}</Text>
        </View>
      </View>

      {/* Reason Box */}
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <TextInput 
          style={styles.reasonInput} 
          multiline 
          placeholder="Reason" 
          value={reason} 
          onChangeText={setReason} 
        />
      </ScrollView>

      {/* Buttons */}
      <View style={styles.bottomBtns}>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#003366' }]} onPress={handleApply} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>APPLY</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#f97316' }]} onPress={() => navigation.goBack()}>
          <Text style={styles.btnText}>CANCEL</Text>
        </TouchableOpacity>
      </View>

      {/* Pickers */}
      {showDatePicker && <DateTimePicker value={date} mode="date" onValueChange={(e, d) => { setShowDatePicker(false); if (d) setDate(d); }} />}
      {showFromPicker && <DateTimePicker value={fromTime} mode="time" onValueChange={(e, t) => { setShowFromPicker(false); if (t) setFromTime(t); }} />}
      {showToPicker && <DateTimePicker value={toTime} mode="time" onValueChange={(e, t) => { setShowToPicker(false); if (t) setToTime(t); }} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#003366', padding: 20, paddingTop: 30 },
  headerTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  blueTop: { backgroundColor: '#003366', alignItems: 'center', paddingBottom: 20 },
  labelYellow: { color: '#facc15', fontWeight: 'bold', fontSize: 12, marginTop: 15, letterSpacing: 1 },
  selectorRow: { flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 5 },
  valueWhite: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  yellowBox: { flexDirection: 'row', backgroundColor: '#facc15', paddingVertical: 15 },
  timeCol: { flex: 1, alignItems: 'center', paddingHorizontal: 10 },
  timeLabel: { fontSize: 12, fontWeight: 'bold', color: '#1e293b', marginBottom: 5 },
  timeValue: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  periodValue: { fontSize: 16, fontWeight: 'bold', color: '#1e293b', marginTop: 3 },
  reasonInput: { backgroundColor: '#f1f5f9', borderRadius: 16, padding: 20, height: 250, textAlignVertical: 'top', fontSize: 16 },
  bottomBtns: { flexDirection: 'row', padding: 20, gap: 15 },
  actionBtn: { flex: 1, padding: 15, borderRadius: 25, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});