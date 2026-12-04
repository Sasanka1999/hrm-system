import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Linking, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import axiosClient from '../../api/axiosClient';

export default function NoticeBoardScreen({ navigation }: any) {
  const [notices, setNotices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // 🆕 ආරක්ෂිතව Base URL එක ගන්නවා
  const API_IMAGE_URL = axiosClient.defaults.baseURL?.replace(/\/api\/?$/, '') || '';

  useFocusEffect(
    React.useCallback(() => {
      fetchNotices();
    }, [])
  );

  const fetchNotices = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/announcements/my');
      setNotices(res.data);
    } catch (err: any) {
      console.log("Notice fetch error:", err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDoc = (url: string) => {
    const cleanUrl = url?.trim();

    if (!cleanUrl) return;

    const fullUrl = /^https?:\/\//i.test(cleanUrl)
      ? cleanUrl
      : `${API_IMAGE_URL}${cleanUrl.startsWith('/') ? '' : '/'}${cleanUrl}`;

    Linking.openURL(fullUrl).catch(() => {
      Alert.alert('Error', 'Cannot open the document.');
    });
  };

  const getPriorityColor = (p: string) => {
    if (p === 'URGENT') return { bg: '#fee2e2', text: '#dc2626' };
    if (p === 'HIGH') return { bg: '#fef3c7', text: '#d97706' };
    return { bg: '#e0f2fe', text: '#0284c7' };
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#005b9f" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 5 }}>
          <Ionicons name="chevron-back" size={24} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>NOTICE BOARD</Text>
        <View style={{ width: 30 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20 }}>
        {notices.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="megaphone-outline" size={60} color="#cbd5e1" />
            <Text style={styles.emptyText}>No active notices right now.</Text>
          </View>
        ) : (
          notices.map((notice) => {
            const colors = getPriorityColor(notice.priority);
            return (
              <View key={notice.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={[styles.badge, { backgroundColor: colors.bg }]}>
                    <Text style={[styles.badgeText, { color: colors.text }]}>{notice.priority}</Text>
                  </View>
                  <Text style={styles.dateText}>
                    {new Date(notice.expiryDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                  </Text>
                </View>

                <Text style={styles.title}>{notice.title}</Text>
                <Text style={styles.content}>{notice.content}</Text>

                {notice.documentUrl && (
                  <TouchableOpacity style={styles.docBtn} onPress={() => handleViewDoc(notice.documentUrl)}>
                    <Ionicons name="document-text" size={18} color="#005b9f" />
                    <Text style={styles.docBtnText}>View Attachment</Text>
                  </TouchableOpacity>
                )}

                <View style={styles.footer}>
                  <Text style={styles.footerText}><Ionicons name="business" size={12} /> {notice.targetBranchName || 'All Branches'}</Text>
                  <Text style={styles.footerText}><Ionicons name="location" size={12} /> {notice.targetDepartmentName || 'All Departments'}</Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  headerTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  emptyContainer: { alignItems: 'center', marginTop: 50 },
  emptyText: { color: '#94a3b8', marginTop: 10, fontStyle: 'italic' },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 15, borderWidth: 1, borderColor: '#f1f5f9', elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 10, fontWeight: 'bold' },
  dateText: { fontSize: 12, color: '#64748b', fontWeight: 'bold' },
  title: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginBottom: 8 },
  content: { fontSize: 14, color: '#475569', lineHeight: 22, marginBottom: 15 },
  docBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#e0f2fe', padding: 10, borderRadius: 10, alignSelf: 'flex-start', gap: 5, marginBottom: 15 },
  docBtnText: { color: '#005b9f', fontWeight: 'bold', fontSize: 12 },
  footer: { flexDirection: 'row', gap: 15, borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 12 },
  footerText: { fontSize: 11, color: '#94a3b8', fontWeight: '500' }
});