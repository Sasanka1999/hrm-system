import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Calendar } from 'react-native-calendars';
import { format } from 'date-fns';
import axiosClient from '../../api/axiosClient';

export default function CalendarScreen({ navigation }: any) {
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('09:00');
  const [type, setType] = useState('TASK');

  const fetchEvents = async (dateString: string) => {
    setLoading(true);
    try {
      const date = new Date(dateString);
      const year = date.getFullYear();
      const month = date.getMonth() + 1;
      const res = await axiosClient.get(`/calendar?year=${year}&month=${month}`);
      setEvents(res.data || []);
    } catch (error: any) {
      console.log("Calendar fetch error:", error.message);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchEvents(selectedDate);
  }, [selectedDate]);

  const handleAddEvent = async () => {
    if (!title) return Alert.alert("Error", "Please enter a title");
    try {
      const startTime = `${selectedDate}T${time}:00`;
      const endHour = (parseInt(time.split(':')[0]) + 1).toString().padStart(2, '0');
      const endTime = `${selectedDate}T${endHour}:${time.split(':')[1]}:00`;

      await axiosClient.post('/calendar', {
        title,
        description: '',
        startTime,
        endTime,
        eventType: type,
        isAllDay: false
      });
      
      setModalVisible(false);
      setTitle('');
      fetchEvents(selectedDate);
    } catch (error) {
      Alert.alert('Error', 'Failed to add event');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosClient.delete(`/calendar/${id}`);
      fetchEvents(selectedDate);
    } catch (error) {
      Alert.alert('Error', 'Failed to delete');
    }
  };

  const markedDates: any = {};
  events.forEach(e => {
    const dateKey = e.startTime.split('T')[0];
    markedDates[dateKey] = { marked: true, dotColor: '#005b9f' };
  });
  markedDates[selectedDate] = { ...markedDates[selectedDate], selected: true, selectedColor: '#005b9f' };

  const todaysEvents = events.filter(e => e.startTime.startsWith(selectedDate));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 5 }}>
          <Ionicons name="chevron-back" size={24} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>CALENDAR</Text>
        <TouchableOpacity onPress={() => setModalVisible(true)} style={{ padding: 5 }}>
          <Ionicons name="add-circle" size={28} color="#005b9f" />
        </TouchableOpacity>
      </View>

      <ScrollView>
        <Calendar
          onDayPress={(day: any) => setSelectedDate(day.dateString)}
          markedDates={markedDates}
          theme={{
            todayTextColor: '#005b9f',
            selectedDayBackgroundColor: '#005b9f',
            dotColor: '#005b9f',
            arrowColor: '#005b9f',
          }}
        />

        <View style={styles.content}>
          <Text style={styles.sectionTitle}>
            Events for {new Date(selectedDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
          </Text>

          {loading ? (
            <ActivityIndicator color="#005b9f" style={{ marginTop: 20 }} />
          ) : todaysEvents.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="calendar-outline" size={40} color="#cbd5e1" />
              <Text style={styles.emptyText}>No events for this day.</Text>
            </View>
          ) : (
            todaysEvents.map(ev => (
              <View key={ev.id} style={styles.eventCard}>
                <View style={styles.eventLeft}>
                  <View style={[styles.colorStrip, { backgroundColor: ev.eventType === 'MEETING' ? '#3b82f6' : ev.eventType === 'TASK' ? '#10b981' : '#f59e0b' }]} />
                  <View>
                    <Text style={styles.eventTitle}>{ev.title}</Text>
                    <Text style={styles.eventTime}>
                      {new Date(ev.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} 
                      {" - "} 
                      {new Date(ev.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => handleDelete(ev.id)}>
                  <Ionicons name="trash-outline" size={20} color="#ef4444" />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Event</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Title</Text>
            <TextInput style={styles.input} placeholder="e.g. Team Meeting" value={title} onChangeText={setTitle} />

            <Text style={styles.label}>Time (HH:MM)</Text>
            <TextInput style={styles.input} placeholder="09:00" value={time} onChangeText={setTime} keyboardType="numbers-and-punctuation" />

            <Text style={styles.label}>Type</Text>
            <View style={styles.typeRow}>
              {['TASK', 'MEETING', 'REMINDER'].map(t => (
                <TouchableOpacity key={t} style={[styles.typeBtn, type === t && styles.typeBtnActive]} onPress={() => setType(t)}>
                  <Text style={[styles.typeText, type === t && styles.typeTextActive]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.saveBtn} onPress={handleAddEvent}>
              <Text style={styles.saveBtnText}>SAVE EVENT</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  headerTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  content: { padding: 20 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b', marginBottom: 15 },
  emptyBox: { alignItems: 'center', paddingVertical: 30 },
  emptyText: { color: '#94a3b8', marginTop: 10, fontStyle: 'italic' },
  eventCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: 15, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: '#f1f5f9' },
  eventLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  colorStrip: { width: 5, height: 40, borderRadius: 5 },
  eventTitle: { fontSize: 15, fontWeight: 'bold', color: '#334155' },
  eventTime: { fontSize: 12, color: '#64748b', marginTop: 4 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  label: { fontSize: 13, fontWeight: 'bold', color: '#475569', marginBottom: 8, marginTop: 10 },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, padding: 12, fontSize: 14 },
  typeRow: { flexDirection: 'row', gap: 10, marginTop: 5 },
  typeBtn: { flex: 1, padding: 10, borderRadius: 10, backgroundColor: '#f1f5f9', alignItems: 'center' },
  typeBtnActive: { backgroundColor: '#005b9f' },
  typeText: { fontSize: 12, fontWeight: 'bold', color: '#64748b' },
  typeTextActive: { color: '#fff' },
  saveBtn: { backgroundColor: '#f97316', padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 25 },
  saveBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 }
});