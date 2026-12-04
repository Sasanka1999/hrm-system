import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, Modal, TouchableOpacity, FlatList,
  ActivityIndicator, Alert, Linking
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

interface Props {
  employeeId: number | null;
  canVerify: boolean;
  canUpload: boolean;
  onClose: () => void;
}

interface DocumentData {
  id: number;
  documentType: string;
  fileName: string;
  documentUrl: string;
  status: string; // PENDING, VERIFIED, REJECTED
  uploadedAt: string;
}

export default function DocumentsModal({ employeeId, canVerify, canUpload, onClose }: Props) {
  const { user } = useAuth();
  const [documents, setDocuments] = useState<DocumentData[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const targetEmployeeId = employeeId || user?.employeeId;
  const API_BASE_URL = axiosClient.defaults.baseURL?.replace(/\/api\/?$/, '') || '';

  useEffect(() => {
    fetchDocuments();
  }, [targetEmployeeId]);

  const fetchDocuments = async () => {
    if (!targetEmployeeId) { setLoading(false); return; }
    try {
      const endpoint = employeeId
        ? `/employee-documents/employee/${targetEmployeeId}`
        : `/profile/documents`; // ඔයාගේ Backend endpoint එකට අනුව මේක වෙනස් කරන්න

      const res = await axiosClient.get(endpoint);
      setDocuments(res.data || []);
    } catch (err: any) {
      console.error("Error fetching docs:", err);
      // ඩේටා නැත්නම් හෝ endpoint එක වැරදි නම් empty array එකක් දානවා
      setDocuments([]);
    } finally {
      setLoading(false);
    }
  };

  const pickAndUpload = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets.length > 0) {
        const file = result.assets[0];
        uploadFile(file.uri, file.name, file.mimeType || 'application/pdf');
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to pick document.');
    }
  };

  const uploadFile = async (uri: string, name: string, type: string) => {
    setUploading(true);
    const formData = new FormData();
    formData.append('file', {
      uri,
      name,
      type,
    } as any);

    try {
      // 1. Upload File
      const uploadRes = await axiosClient.post('/files/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const fileUrl = uploadRes.data.url;

      // 2. Save Document Metadata
      await axiosClient.post('/profile/documents', {
        documentType: 'OTHER',
        fileName: name,
        documentUrl: fileUrl,
      });

      Alert.alert('Success', 'Document uploaded successfully!');
      fetchDocuments();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to upload document.');
    } finally {
      setUploading(false);
    }
  };

  const getStatusColor = (status: string) => {
    if (status === 'VERIFIED') return { bg: '#dcfce7', text: '#16a34a' };
    if (status === 'REJECTED') return { bg: '#fee2e2', text: '#dc2626' };
    return { bg: '#fef3c7', text: '#d97706' };
  };

  return (
    <Modal visible={true} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>My Documents</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#64748b" />
            </TouchableOpacity>
          </View>

          {/* Content */}
          {loading ? (
            <ActivityIndicator size="large" color="#005b9f" style={{ marginTop: 50 }} />
          ) : (
            <FlatList
              data={documents}
              keyExtractor={(item) => item.id.toString()}
              contentContainerStyle={{ padding: 20 }}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Ionicons name="document-text-outline" size={50} color="#cbd5e1" />
                  <Text style={styles.emptyText}>No documents uploaded yet.</Text>
                </View>
              }
              renderItem={({ item }) => {
                const colors = getStatusColor(item.status);
                return (
                  <View style={styles.docCard}>
                    <View style={styles.docIcon}>
                      <Ionicons name={item.fileName.endsWith('.pdf') ? 'document-text' : 'image'} size={24} color="#005b9f" />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.docName} numberOfLines={1}>{item.fileName}</Text>
                      <Text style={styles.docType}>{item.documentType}</Text>
                      <View style={[styles.statusBadge, { backgroundColor: colors.bg }]}>
                        <Text style={[styles.statusText, { color: colors.text }]}>{item.status}</Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      style={styles.viewBtn}
                      onPress={() => {
                        const documentUrl = item.documentUrl.startsWith('http')
                          ? item.documentUrl
                          : `${API_BASE_URL}${item.documentUrl.startsWith('/') ? '' : '/'}${item.documentUrl}`;

                        Linking.openURL(documentUrl).catch(() => {
                          Alert.alert('Error', 'Unable to open document.');
                        });
                      }}                    >
                      <Ionicons name="eye" size={20} color="#f97316" />
                    </TouchableOpacity>
                  </View>
                );
              }}
            />
          )}

          {/* Upload Button */}
          {canUpload && (
            <View style={styles.footer}>
              <TouchableOpacity
                style={styles.uploadBtn}
                onPress={pickAndUpload}
                disabled={uploading}
              >
                {uploading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="cloud-upload" size={20} color="#fff" />
                    <Text style={styles.uploadBtnText}>Upload New Document</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}

        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContainer: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, height: '80%' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  closeBtn: { padding: 5 },
  emptyContainer: { alignItems: 'center', marginTop: 50 },
  emptyText: { marginTop: 10, color: '#94a3b8', fontSize: 14 },
  docCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc', padding: 15, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  docIcon: { width: 45, height: 45, borderRadius: 10, backgroundColor: '#e0f2fe', alignItems: 'center', justifyContent: 'center' },
  docName: { fontSize: 14, fontWeight: 'bold', color: '#1e293b', marginBottom: 2 },
  docType: { fontSize: 11, color: '#64748b', marginBottom: 4 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, alignSelf: 'flex-start' },
  statusText: { fontSize: 10, fontWeight: 'bold' },
  viewBtn: { padding: 10, backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: '#e2e8f0' },
  footer: { padding: 20, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  uploadBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#005b9f', padding: 15, borderRadius: 12 },
  uploadBtnText: { color: '#fff', fontSize: 15, fontWeight: 'bold' }
});