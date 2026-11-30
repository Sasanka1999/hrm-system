import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Image, ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { LockManager } from '../../utils/LockManager';

export default function MeterReadingScreen({ navigation }: any) {
  const { user } = useAuth();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [odometerValue, setOdometerValue] = useState('');
  const [readingType, setReadingType] = useState<'START' | 'END'>('START');
  const [uploading, setUploading] = useState(false);
  const [scanning, setScanning] = useState(false); // 🆕 AI Scan Loader

  const pickImage = async () => {
    // 🆕 කැමරාව ඔන් කරලා ෆොටෝ එක ගන්නකම් තත්පර 120කට ලොක් එක අයින් කරනවා
    LockManager.setBypassLock(true, 120000); 

    try {
      let result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.5, 
      });

      if (!result.canceled) {
        const capturedUri = result.assets[0].uri;
        setPhotoUri(capturedUri);
        
        // 🆕 ෆොටෝ එක ගත්තට පස්සේ ඒක AI එකට යවනවා කියවන්න
        scanOdometerWithAI(capturedUri);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to open camera.');
    } 
  };

  // 🆕 AI එකෙන් Odometer එක කියවන ෆන්ක්ෂන් එක
  const scanOdometerWithAI = async (uri: string) => {
    setScanning(true);
    try {
      const formData = new FormData();
      formData.append('file', {
        uri,
        name: 'odometer.jpg',
        type: 'image/jpeg',
      } as any);

      const res = await axiosClient.post('/fleet/meter/scan', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data && res.data.value) {
        setOdometerValue(res.data.value); // 🆕 AI එකෙන් ආපු අංකය Input එකට දානවා
        Alert.alert('AI Scan Success', 'Odometer value detected! Please verify.');
      } else {
        Alert.alert('AI Scan', 'Could not read the odometer clearly. Please type it manually.');
      }
    } catch (error) {
      console.error("AI Scan Error", error);
      Alert.alert('AI Scan Failed', 'Could not connect to AI. Please type manually.');
    } finally {
      setScanning(false);
    }
  };

  const handleSave = async () => {
    if (!odometerValue) return Alert.alert('Error', 'Please enter the odometer value.');
    if (!photoUri) return Alert.alert('Error', 'Please take a photo of the odometer.');

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', {
        uri: photoUri,
        name: `odometer_${Date.now()}.jpg`,
        type: 'image/jpeg',
      } as any);

      const uploadRes = await axiosClient.post('/files/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      
      const photoUrl = uploadRes.data.url;
      const today = new Date().toLocaleDateString('en-CA'); 
      
      await axiosClient.post('/fleet/meter', {
        readingDate: today,
        odometerValue: Number(odometerValue),
        readingType: readingType,
        photoUrl: photoUrl
      });

      Alert.alert('Success', 'Meter reading saved successfully!');
      setPhotoUri(null);
      setOdometerValue('');
      navigation.goBack();
      
    } catch (error: any) {
      console.error(error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to save reading.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.title}>Daily Meter Reading</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20 }}>
        
        <View style={styles.typeContainer}>
          <TouchableOpacity 
            style={[styles.typeBtn, readingType === 'START' && styles.typeBtnActive]} 
            onPress={() => setReadingType('START')}
          >
            <Ionicons name="sunny-outline" size={20} color={readingType === 'START' ? '#fff' : '#64748b'} />
            <Text style={[styles.typeText, readingType === 'START' && styles.typeTextActive]}>Morning (START)</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.typeBtn, readingType === 'END' && styles.typeBtnActive]} 
            onPress={() => setReadingType('END')}
          >
            <Ionicons name="moon-outline" size={20} color={readingType === 'END' ? '#fff' : '#64748b'} />
            <Text style={[styles.typeText, readingType === 'END' && styles.typeTextActive]}>Evening (END)</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.photoContainer} onPress={pickImage} activeOpacity={0.8} disabled={scanning}>
          {photoUri ? (
            <>
              <Image source={{ uri: photoUri }} style={styles.photo} />
              <View style={styles.retakeBadge}>
                <Ionicons name="camera-reverse" size={14} color="#fff" />
                <Text style={{ color: '#fff', fontSize: 10, fontWeight: 'bold' }}>RETAKE</Text>
              </View>
            </>
          ) : (
            <View style={styles.photoPlaceholder}>
              <View style={styles.cameraIconCircle}>
                <Ionicons name="camera" size={32} color="#005b9f" />
              </View>
              <Text style={styles.photoText}>Tap to capture Odometer</Text>
            </View>
          )}
        </TouchableOpacity>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Odometer Value (KM)</Text>
          <View style={[styles.inputWrapper, scanning && { opacity: 0.6 }]}>
            <Ionicons name="speedometer-outline" size={22} color="#64748b" style={{ marginRight: 10 }} />
            {scanning ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 16 }}>
                <ActivityIndicator size="small" color="#005b9f" />
                <Text style={{ color: '#005b9f', fontWeight: 'bold' }}>AI is reading...</Text>
              </View>
            ) : (
              <TextInput
                style={styles.input}
                value={odometerValue}
                onChangeText={setOdometerValue}
                keyboardType="numeric"
                placeholder="e.g. 45200"
                placeholderTextColor="#94a3b8"
              />
            )}
          </View>
        </View>

        <TouchableOpacity 
          style={[styles.saveBtn, (uploading || scanning) && { opacity: 0.7 }]} 
          onPress={handleSave} 
          disabled={uploading || scanning}
        >
          {uploading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="save-outline" size={20} color="#fff" />
              <Text style={styles.saveBtnText}>Save Reading</Text>
            </>
          )}
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 15, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  backBtn: { padding: 5 },
  title: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  typeContainer: { flexDirection: 'row', gap: 10, marginBottom: 25 },
  typeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0' },
  typeBtnActive: { backgroundColor: '#005b9f', borderColor: '#005b9f' },
  typeText: { fontWeight: 'bold', color: '#64748b', fontSize: 14 },
  typeTextActive: { color: '#fff' },
  photoContainer: { height: 220, borderRadius: 16, backgroundColor: '#fff', borderWidth: 2, borderColor: '#cbd5e1', borderStyle: 'dashed', overflow: 'hidden', justifyContent: 'center', alignItems: 'center', marginBottom: 25 },
  photo: { width: '100%', height: '100%', resizeMode: 'cover' },
  retakeBadge: { position: 'absolute', bottom: 15, right: 15, backgroundColor: 'rgba(0, 0, 0, 0.6)', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, gap: 5 },
  photoPlaceholder: { alignItems: 'center' },
  cameraIconCircle: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#e0f2fe', alignItems: 'center', justifyContent: 'center', marginBottom: 15 },
  photoText: { color: '#64748b', fontWeight: 'bold', fontSize: 15 },
  inputGroup: { marginBottom: 30 },
  label: { fontSize: 14, fontWeight: 'bold', color: '#475569', marginBottom: 10 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 15 },
  input: { flex: 1, paddingVertical: 16, fontSize: 20, fontWeight: 'bold', color: '#1e293b' },
  saveBtn: { backgroundColor: '#16a34a', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16, borderRadius: 12, shadowColor: '#16a34a', shadowOpacity: 0.3, shadowRadius: 5, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});