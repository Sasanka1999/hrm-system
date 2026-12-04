import React, { useEffect, useState } from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, ScrollView, Linking, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import axiosClient from '../api/axiosClient';

interface Notice {
  id: number;
  title: string;
  content: string;
  priority: string;
  documentUrl?: string;
}

export default function NoticePopup() {
  const [popupNotice, setPopupNotice] = useState<Notice | null>(null);

  // 🆕 ආරක්ෂිතව Base URL එක ගන්නවා (අගට /api හෝ /api/ තිබ්බත් අයින් කරනවා)
  const API_IMAGE_URL = axiosClient.defaults.baseURL?.replace(/\/api\/?$/, '') || '';

  useEffect(() => {
    const fetchPopupNotice = async () => {
      try {
        const res = await axiosClient.get('/announcements/my');

        const today = new Date();
        const activePopup = res.data.find((n: any) =>
          n.isPopup === true && new Date(n.expiryDate) >= today
        );

        if (activePopup) {
          setPopupNotice(activePopup);
        }
      } catch (error: any) {
        console.log("Popup fetch error:", error.message);
      }
    };

    fetchPopupNotice();
  }, []);

  if (!popupNotice) return null;

  const handleViewDoc = () => {
    const url = popupNotice.documentUrl?.trim();

    if (!url) return;

    const fullUrl = /^https?:\/\//i.test(url)
      ? url
      : `${API_IMAGE_URL}${url.startsWith('/') ? '' : '/'}${url}`;

    Linking.openURL(fullUrl).catch(() => {
      Alert.alert('Error', 'Cannot open the document.');
    });
  };

  return (
    <Modal visible={!!popupNotice} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          <View style={styles.header}>
            <View style={styles.iconBg}>
              <Ionicons name="megaphone" size={24} color="#005b9f" />
            </View>
            <Text style={styles.title}>New Announcement</Text>
          </View>

          <ScrollView style={styles.contentBox}>
            <Text style={styles.noticeTitle}>{popupNotice.title}</Text>
            <Text style={styles.noticeContent}>{popupNotice.content}</Text>

            {popupNotice.documentUrl && (
              <TouchableOpacity style={styles.docBtn} onPress={handleViewDoc}>
                <Ionicons name="document-text" size={18} color="#005b9f" />
                <Text style={styles.docBtnText}>View Attachment</Text>
              </TouchableOpacity>
            )}
          </ScrollView>

          <TouchableOpacity style={styles.btn} onPress={() => setPopupNotice(null)}>
            <Text style={styles.btnText}>GOT IT</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContainer: { width: '100%', backgroundColor: '#fff', borderRadius: 20, overflow: 'hidden', maxHeight: '80%' },
  header: { alignItems: 'center', paddingTop: 25, paddingBottom: 15, backgroundColor: '#f8fafc', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  iconBg: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#e0f2fe', justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  title: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  contentBox: { padding: 20 },
  noticeTitle: { fontSize: 16, fontWeight: 'bold', color: '#005b9f', marginBottom: 10 },
  noticeContent: { fontSize: 14, color: '#475569', lineHeight: 22, marginBottom: 15 },
  docBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#e0f2fe', padding: 10, borderRadius: 10, alignSelf: 'flex-start', gap: 5 },
  docBtnText: { color: '#005b9f', fontWeight: 'bold', fontSize: 12 },
  btn: { backgroundColor: '#005b9f', padding: 16, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 }
});