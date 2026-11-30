import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';

export default function LockScreen({ onUnlock, onSignOut }: any) {
  const [isBiometricSupported, setIsBiometricSupported] = useState(false);

  useEffect(() => {
    checkBiometrics();
    // 🆕 Screen එක එකපාරටම එනකොටම Fingerprint එක අහනවා
    setTimeout(() => {
      handleBiometricAuth();
    }, 500);
  }, []);

  const checkBiometrics = async () => {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    setIsBiometricSupported(hasHardware && isEnrolled);
  };

  const handleBiometricAuth = async () => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock HRM App',
        fallbackLabel: 'Use Passcode',
        disableDeviceFallback: false,
      });

      if (result.success) {
        onUnlock(); // 🆕 සාර්ථක නම් අන්ලොක් කරනවා
      }
    } catch (error) {
      console.log("Biometric Error:", error);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name="lock-closed" size={60} color="#f97316" />
        </View>
        
        <Text style={styles.title}>App is Locked</Text>
        <Text style={styles.subtitle}>Please authenticate to continue</Text>

        <TouchableOpacity style={styles.unlockBtn} onPress={handleBiometricAuth}>
          <Ionicons name="finger-print" size={24} color="#fff" />
          <Text style={styles.unlockBtnText}>Unlock with Biometrics</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.signOutBtn} onPress={onSignOut}>
          <Text style={styles.signOutText}>Sign Out Instead</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' }, // Dark blue background
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  iconContainer: { width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(249, 115, 22, 0.1)', justifyContent: 'center', alignItems: 'center', marginBottom: 30 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#fff', marginBottom: 10 },
  subtitle: { fontSize: 16, color: '#94a3b8', marginBottom: 40 },
  unlockBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f97316', paddingVertical: 15, paddingHorizontal: 30, borderRadius: 15, width: '100%', justifyContent: 'center', gap: 10 },
  unlockBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  signOutBtn: { marginTop: 20, padding: 10 },
  signOutText: { color: '#94a3b8', fontSize: 14, fontWeight: 'bold' }
});