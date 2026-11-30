import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';

export default function LeaveCalendarScreen({ navigation }: any) {
  const { user } = useAuth();
  // 🆕 අද තියෙන මාසය සහ අවුරුද්ද Default විදියට ගන්නවා
  const [currentDate, setCurrentDate] = useState(new Date()); 
  const [leaves, setLeaves] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaves();
  }, []);

  const fetchLeaves = async () => {
    if (!user?.employeeId) return;
    try {
      const res = await axiosClient.get(`/leaves/employee/${user.employeeId}`);
      setLeaves(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const blanks = Array(firstDay).fill(null);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const calendarCells = [...blanks, ...days];

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const getLeaveForDay = (day: number) => {
    if (!day) return null;
    // 🆕 දිනය හරියටම compare කරන්න Local Date String එක පාවිච්චි කරනවා
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return leaves.find(l => {
      const startStr = l.startDate.split('T')[0];
      const endStr = l.endDate.split('T')[0];
      return dateStr >= startStr && dateStr <= endStr && (l.status === 'APPROVED' || l.status === 'PENDING');
    });
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const isToday = (day: number) => {
    if (!day) return false;
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return dateStr === todayStr;
  };

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={24} color="#fff" /></TouchableOpacity>
        <Text style={styles.headerTitle}>LEAVE CALENDAR</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.blueArea}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View>
            <View style={styles.monthRow}>
              <Text style={styles.monthText}>{monthNames[month]}</Text>
            </View>
            <View style={styles.monthRow}>
              <Text style={styles.yearText}>{year}</Text>
            </View>
          </View>
          
          <View style={styles.controls}>
            <TouchableOpacity onPress={prevMonth} style={styles.controlBtn}><Ionicons name="chevron-back" size={20} color="#facc15" /></TouchableOpacity>
            <TouchableOpacity onPress={nextMonth} style={styles.controlBtn}><Ionicons name="chevron-forward" size={20} color="#facc15" /></TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={styles.whiteArea}>
        <View style={styles.weekDays}>
          {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map(d => <Text key={d} style={styles.weekDayText}>{d}</Text>)}
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#003366" style={{ marginTop: 50 }} />
        ) : (
          <View style={styles.grid}>
            {calendarCells.map((day, index) => {
              const leave = getLeaveForDay(day);
              const today = isToday(day);
              
              return (
                <View key={index} style={styles.cell}>
                  {day ? (
                    <View style={[styles.dayContainer, leave && styles.dayHasLeave, today && styles.todayHighlight]}>
                      <Text style={[styles.dayText, today && { color: '#fff' }]}>{day}</Text>
                      {leave && !today && (
                        <View style={{ alignItems: 'center' }}>
                          <Text style={styles.leaveText}>{leave.startTime ? '0.5' : '1.0'}</Text>
                          <Text style={styles.leaveLabel}>LEAVE</Text>
                        </View>
                      )}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#003366', padding: 20, paddingTop: 30 },
  headerTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  blueArea: { backgroundColor: '#003366', paddingHorizontal: 20, paddingBottom: 30 },
  monthRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
  monthText: { color: '#facc15', fontSize: 28, fontWeight: 'bold' },
  yearText: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  controls: { flexDirection: 'row', gap: 10, marginTop: 10 },
  controlBtn: { backgroundColor: 'rgba(255,255,255,0.1)', padding: 8, borderRadius: 8 },
  whiteArea: { backgroundColor: '#fff', borderTopLeftRadius: 30, borderTopRightRadius: 30, marginTop: -20, flex: 1, padding: 15 },
  weekDays: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 15, marginTop: 10 },
  weekDayText: { fontSize: 12, fontWeight: 'bold', color: '#003366', width: 40, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '14.28%', aspectRatio: 1, padding: 2 },
  dayContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  dayText: { fontSize: 16, color: '#1e293b', fontWeight: '500' },
  dayHasLeave: { backgroundColor: '#e0f2fe' },
  todayHighlight: { backgroundColor: '#84cc16', borderRadius: 20, width: 35, height: 35, alignSelf: 'center', justifyContent: 'center' },
  leaveText: { fontSize: 12, color: '#f97316', fontWeight: 'bold', marginTop: 2 },
  leaveLabel: { fontSize: 8, color: '#003366', fontWeight: 'bold' }
});