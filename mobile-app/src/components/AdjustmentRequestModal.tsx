import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Alert,
  Platform,
  ActivityIndicator,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AdjustmentRequestModal({ visible, onClose, onSuccess }: Props) {
  const { user } = useAuth();
  const employeeId = user?.employeeId;

  const [punchType, setPunchType] = useState<'IN' | 'OUT'>('IN');
  const [punchTime, setPunchTime] = useState(new Date());
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  useEffect(() => {
    if (visible) {
      setPunchType('IN');
      setPunchTime(new Date());
      setReason('');
      setShowDatePicker(false);
      setShowTimePicker(false);
    }
  }, [visible]);

  const handleSubmit = async () => {
    if (!reason.trim()) {
      Alert.alert('Error', 'Please provide a reason.');
      return;
    }
    if (!employeeId) {
      Alert.alert('Error', 'Employee ID not found. Please log in again.');
      return;
    }

    setLoading(true);
    try {
      const pad = (n: number) => String(n).padStart(2, '0');
      const formattedDate =
        `${punchTime.getFullYear()}-${pad(punchTime.getMonth() + 1)}-${pad(punchTime.getDate())}` +
        `T${pad(punchTime.getHours())}:${pad(punchTime.getMinutes())}:${pad(punchTime.getSeconds())}`;

      const payload = {
        employeeId,
        punchTime: formattedDate,
        punchType,
        reason: reason.trim(),
      };

      await axiosClient.post('/attendance/adjustments', payload);

      Alert.alert('Success', 'Adjustment request submitted successfully!');
      onSuccess();
      onClose();
    } catch (error: any) {
      const status = error.response?.status;
      let msg = error.response?.data?.message || 'Failed to submit request.';
      if (status === 401) msg = 'Session expired. Please log in again.';
      else if (status === 403) msg = "You don't have permission to submit this request.";
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  };

  const onDateChange = (selectedDate?: Date) => {
    if (Platform.OS === 'android') setShowDatePicker(false);
    if (selectedDate) {
      const newDate = new Date(punchTime);
      newDate.setFullYear(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate()
      );
      setPunchTime(newDate);
    }
  };

  const onTimeChange = (selectedTime?: Date) => {
    if (Platform.OS === 'android') setShowTimePicker(false);
    if (selectedTime) {
      const newDate = new Date(punchTime);
      newDate.setHours(selectedTime.getHours(), selectedTime.getMinutes(), 0, 0);
      setPunchTime(newDate);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <Text style={styles.title}>Request Attendance Adjustment</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close-circle" size={28} color="#cbd5e1" />
            </TouchableOpacity>
          </View>

          {/* Punch Type */}
          <Text style={styles.label}>Punch Type *</Text>
          <View style={styles.row}>
            <TouchableOpacity
              style={[styles.typeBtn, punchType === 'IN' && styles.activeTypeBtn]}
              onPress={() => setPunchType('IN')}
            >
              <Text style={[styles.typeText, punchType === 'IN' && styles.activeTypeText]}>
                Punch IN
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.typeBtn, punchType === 'OUT' && styles.activeTypeBtnOut]}
              onPress={() => setPunchType('OUT')}
            >
              <Text style={[styles.typeText, punchType === 'OUT' && styles.activeTypeText]}>
                Punch OUT
              </Text>
            </TouchableOpacity>
          </View>

          {/* Date & Time */}
          <Text style={styles.label}>Punch Date & Time *</Text>
          <View style={styles.dateTimeRow}>
            <TouchableOpacity
              style={styles.dateTimeBtn}
              onPress={() => setShowDatePicker(true)}
            >
              <Ionicons name="calendar-outline" size={18} color="#64748b" />
              <Text style={styles.dateTimeText}>{punchTime.toLocaleDateString()}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dateTimeBtn}
              onPress={() => setShowTimePicker(true)}
            >
              <Ionicons name="time-outline" size={18} color="#64748b" />
              <Text style={styles.dateTimeText}>
                {punchTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Date Picker */}
          {showDatePicker && (
            <DateTimePicker
              value={punchTime}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onValueChange={(event, date) => onDateChange(date)}
              onDismiss={() => setShowDatePicker(false)}
              maximumDate={new Date()}
            />
          )}

          {/* Time Picker */}
          {showTimePicker && (
            <DateTimePicker
              value={punchTime}
              mode="time"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onValueChange={(event, date) => onTimeChange(date)}
              onDismiss={() => setShowTimePicker(false)}
            />
          )}

          {/* Reason */}
          <Text style={styles.label}>Reason *</Text>
          <TextInput
            style={styles.textArea}
            multiline
            numberOfLines={3}
            placeholder="e.g. Forgot to punch, device error..."
            placeholderTextColor="#94a3b8"
            value={reason}
            onChangeText={setReason}
          />

          {/* Submit */}
          <TouchableOpacity
            style={[styles.submitBtn, loading && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.submitText}>Submit Request</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: { backgroundColor: 'white', borderRadius: 20, padding: 20 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', flex: 1 },
  label: { fontSize: 14, fontWeight: '600', color: '#475569', marginTop: 15, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 10 },
  typeBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  activeTypeBtn: { backgroundColor: '#4f46e5', borderColor: '#4f46e5' },
  activeTypeBtnOut: { backgroundColor: '#dc2626', borderColor: '#dc2626' },
  typeText: { fontWeight: 'bold', color: '#64748b' },
  activeTypeText: { color: 'white' },

  dateTimeRow: { flexDirection: 'row', gap: 10 },
  dateTimeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 12,
    borderRadius: 10,
    gap: 8,
  },
  dateTimeText: { fontSize: 14, fontWeight: '500', color: '#1e293b' },

  textArea: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    padding: 12,
    height: 80,
    textAlignVertical: 'top',
    color: '#1e293b',
  },
  submitBtn: {
    backgroundColor: '#4f46e5',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 20,
  },
  submitText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
});