import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export default function LeaveMenuScreen({ navigation }: any) {
  const MENU_ITEMS = [
    { id: '1', title: 'Apply Leave', icon: 'folder-open-outline', color: '#003366', screen: 'ApplyLeave' },
    { id: '2', title: 'Cancel Leave', icon: 'close-circle-outline', color: '#f59e0b', screen: 'CancelLeave' }, // 🆕 මෙතන වෙනස් වුණා
    { id: '3', title: 'Leave Calendar', icon: 'calendar-outline', color: '#ef4444', screen: 'LeaveCalendar' },
    { id: '4', title: 'Leave Summary', icon: 'bar-chart-outline', color: '#84cc16', screen: 'LeaveSummary' },
    { id: '5', title: 'Apply Short Leave', icon: 'time-outline', color: '#003366', screen: 'ShortLeave' },
  ];

  const handlePress = (screen: string) => {
    if (screen) {
      navigation.navigate(screen);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>EMPLOYEE LEAVE</Text>
      </View>

      <ScrollView contentContainerStyle={styles.gridContainer}>
        {MENU_ITEMS.map((item) => (
          <TouchableOpacity 
            key={item.id} 
            style={styles.card}
            onPress={() => handlePress(item.screen)}
          >
            <Ionicons name={item.icon as any} size={50} color={item.color} style={{ marginBottom: 15 }} />
            <Text style={styles.cardSub}>{item.title.split(' ')[0]}</Text>
            <Text style={styles.cardTitle}>{item.title.split(' ').slice(1).join(' ')}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { padding: 20, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', backgroundColor: '#fff' },
  headerTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  gridContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', padding: 20, gap: 15 },
  card: { width: '47%', backgroundColor: '#fff', borderRadius: 16, paddingVertical: 30, alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5, shadowOffset: { width: 0, height: 2 } },
  cardSub: { fontSize: 13, color: '#94a3b8', fontWeight: '600', marginBottom: 4 },
  cardTitle: { fontSize: 15, fontWeight: 'bold', color: '#003366', textAlign: 'center' },
});