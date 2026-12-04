import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  Alert, ActivityIndicator, Image, Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import DocumentsModal from '../../components/DocumentsModal';
import { LockManager } from '../../utils/LockManager'; // 🆕 Lock එක මගහරින්න Import කළා

// --- Interfaces ---
interface EmergencyContact {
  contactName: string;
  relationship: string;
  phoneNumber: string;
  address: string;
}

interface Employee {
  id: number;
  companyName: string;
  branchName: string | null;
  departmentName: string | null;
  designationName: string | null;
  gradeName: string | null;
  reportingPersons: { id: number; name: string; level: number }[];
  bankDetails: { bankName: string; branchName: string; accountNumber: string; accountHolderName: string }[];
  emergencyContacts: EmergencyContact[];
  previousEmployments: { jobTitle: string; companyName: string; startDate: string; endDate: string; reasonForLeaving: string }[];
  skills: { skillName: string; proficiency: string; yearsOfExperience: number | null }[];
  languages: { language: string; proficiency: string }[];
  empNo: string;
  firstName: string;
  lastName: string;
  fullName: string | null;
  email: string;
  mobile: string;
  dateOfBirth: string;
  dateOfJoining: string;
  employmentType: string;
  epfNo: string;
  etfNo: string;
  nic: string;
  photoUrl: string | null;
  active: boolean;
  gender: string | null;
  maritalStatus: string | null;
  nationality: string | null;
  religion: string | null;
  bloodGroup: string | null;
  totalExperienceYears: number | null;
  highestEducationLevel: string | null;
  age: number | null;
}

interface ChangeRequest {
  id: number;
  changeType: string;
  status: string;
  currentApproverName: string | null;
  requestedAt: string;
  employeeName?: string;
  empNo?: string;
}

export default function ProfileScreen() {
  const { user } = useAuth();
  const isSuperAdmin = user?.roles?.includes('SUPER_ADMIN');

  const [profile, setProfile] = useState<Employee | null>(null);
  const [requests, setRequests] = useState<ChangeRequest[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<ChangeRequest[]>([]);

  const [activeTab, setActiveTab] = useState<'PERSONAL' | 'REQUESTS' | 'DOCUMENTS' | 'DETAILS'>('PERSONAL');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Editable states
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [emergencyContacts, setEmergencyContacts] = useState<EmergencyContact[]>([]);
  const [photoUrl, setPhotoUrl] = useState('');
  const [saving, setSaving] = useState(false);

  // 🆕 Cache එක bust කරන්න අලුත් timestamp එකක් තියාගන්න state එකක්
  const [imgTimestamp, setImgTimestamp] = useState(Date.now());

  // Bank Request Form
  const [bankForm, setBankForm] = useState({ bankName: '', branchName: '', accountNumber: '', accountHolderName: '' });
  const [requestSubmitting, setRequestSubmitting] = useState(false);

  const [docsModalOpen, setDocsModalOpen] = useState(false);

  // ⚠️ ඔයාගේ අලුත් IP එක
  const API_IMAGE_URL = axiosClient.defaults.baseURL?.replace(/\/api\/?$/, '') || '';

  useEffect(() => {
    fetchAll();
  }, []);


  const fetchAll = async () => {
    if (!user?.employeeId) {
      setLoading(false);
      setErrorMsg("You are logged in as a System Administrator. 'My Profile' is only available for Employee accounts.");
      return;
    }
    try {
      setLoading(true);
      setErrorMsg(null);

      const [pRes, rRes, aRes] = await Promise.all([
        axiosClient.get('/profile/me'),
        axiosClient.get('/profile/my-change-requests').catch(() => ({ data: [] })),
        axiosClient.get('/profile/pending-approvals').catch(() => ({ data: [] }))
      ]);

      const p: Employee = pRes.data;
      console.log('PROFILE PHOTO URL:', p.photoUrl);
      console.log('IMAGE BASE URL:', API_IMAGE_URL);
      console.log(
        'FINAL IMAGE URL:',
        p.photoUrl
          ? (p.photoUrl.startsWith('http')
            ? p.photoUrl
            : `${API_IMAGE_URL}${p.photoUrl.startsWith('/') ? '' : '/'}${p.photoUrl}`)
          : 'NO PHOTO'
      );
      setProfile(p);
      setMobile(p.mobile || '');
      setEmail(p.email || '');
      setPhotoUrl(p.photoUrl || '');
      setEmergencyContacts(p.emergencyContacts || []);
      setRequests(rRes.data || []);
      setPendingApprovals(aRes.data || []);

    } catch (err: any) {
      console.error("🚨 PROFILE FETCH ERROR:", err.response?.data || err.message);
      setErrorMsg(err.response?.data?.message || 'Failed to load profile. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    // 🆕 Password එක එන එක නවත්තන්න App Lock එක තත්පර 15කට අයින් කරනවා
    LockManager.setBypassLock(true, 15000);

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled && result.assets.length > 0) {
      uploadPhoto(result.assets[0].uri);
    }
  };

  const uploadPhoto = async (uri: string) => {
    const formData = new FormData();

    // 🆕 Android සහ iOS වලට වෙන වෙනම uri හැඩගස්වන්න ඕනේ
    const fileUri = Platform.OS === 'android' ? uri : uri.replace('file://', '');

    formData.append('file', {
      uri: fileUri,
      name: `profile_${user?.employeeId}_${Date.now()}.jpg`,
      type: 'image/jpeg',
    } as any);

    setSaving(true);
    try {
      const res = await axiosClient.post('/files/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const uploadedUrl = res.data.url ? res.data.url : res.data;

      // 🆕 අලුත් ෆොටෝ එක සේව් කරලා, ඔටෝම Profile එක Update කරනවා
      setPhotoUrl(uploadedUrl);
      setImgTimestamp(Date.now());

      await savePersonalInfo(uploadedUrl); // Auto Save

    } catch (err: any) {
      console.error("Upload Error:", err.response?.data || err);
      Alert.alert('Error', 'Failed to upload photo. Please check file size or format.');
      setSaving(false);
    }
  };

  // 🆕 Photo URL එකක් පාස් කරන්න පුළුවන් විදියට වෙනස් කළා
  const savePersonalInfo = async (overridePhotoUrl?: string) => {
    setSaving(true);
    try {
      await axiosClient.put('/profile/me', {
        mobile,
        emergencyContacts,
        photoUrl: overridePhotoUrl || photoUrl
      });
      Alert.alert('Success', 'Profile updated successfully!');
      // fetchAll() කියන එක අයින් කළා, මොකද අපි දැනටමත් UI එක අප්ඩේට් කරලා තියෙන්නේ
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const addEmergency = () => setEmergencyContacts([...emergencyContacts, { contactName: '', relationship: '', phoneNumber: '', address: '' }]);
  const removeEmergency = (i: number) => setEmergencyContacts(emergencyContacts.filter((_, idx) => idx !== i));
  const updateEmergency = (i: number, field: string, value: string) => {
    const arr = [...emergencyContacts];
    (arr[i] as any)[field] = value;
    setEmergencyContacts(arr);
  };

  const submitBankChange = async () => {
    if (!bankForm.bankName || !bankForm.accountNumber) return Alert.alert('Error', 'Please fill required fields');
    setRequestSubmitting(true);
    try {
      await axiosClient.post('/profile/change-requests', { changeType: 'BANK_DETAIL', data: bankForm });
      Alert.alert('Success', 'Bank change request submitted!');
      setBankForm({ bankName: '', branchName: '', accountNumber: '', accountHolderName: '' });
      fetchAll();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to submit request');
    } finally {
      setRequestSubmitting(false);
    }
  };

  const approveOrReject = async (id: number, status: 'APPROVED' | 'REJECTED') => {
    try {
      await axiosClient.put(`/profile/change-requests/${id}/approve`, { status, adminComment: null });
      Alert.alert('Success', `Request ${status.toLowerCase()}`);
      fetchAll();
    } catch (err) { Alert.alert('Error', 'Action failed'); }
  };

  const formatDate = (d: string | null | undefined) => {
    if (!d) return '-';
    return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#005b9f" />
        <Text style={{ marginTop: 10, color: '#64748b' }}>Loading Profile...</Text>
      </View>
    );
  }

  if (errorMsg) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <Ionicons name="warning" size={50} color="#f97316" />
        <Text style={{ textAlign: 'center', margin: 20, color: '#334155', fontWeight: 'bold' }}>{errorMsg}</Text>
        <TouchableOpacity style={{ backgroundColor: '#005b9f', padding: 10, borderRadius: 8, marginTop: 10 }} onPress={fetchAll}>
          <Text style={{ color: '#fff', fontWeight: 'bold' }}>Retry</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (!profile) return null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* --- HEADER --- */}
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          {saving ? (
            <ActivityIndicator size="large" color="#005b9f" />
          ) : photoUrl ? (
            <Image
              source={{
                uri: `${API_IMAGE_URL}${photoUrl.startsWith('/') ? photoUrl : `/${photoUrl}`}?t=${imgTimestamp}`,
              }}
              style={styles.avatar}
            />
          ) : (
            <Ionicons name="person" size={40} color="#cbd5e1" />
          )}
          <TouchableOpacity style={styles.cameraBtn} onPress={pickImage} disabled={saving}>
            <Ionicons name="camera" size={16} color="#fff" />
          </TouchableOpacity>
        </View>
        <Text style={styles.name}>{profile.fullName || `${profile.firstName} ${profile.lastName}`}</Text>
        <Text style={styles.designation}>{profile.designationName || 'No Designation'}</Text>
        <View style={styles.badgeRow}>
          <View style={styles.badge}><Ionicons name="id-card" size={14} color="#005b9f" /><Text style={styles.badgeText}>{profile.empNo}</Text></View>
          <View style={styles.badge}><Ionicons name="business" size={14} color="#005b9f" /><Text style={styles.badgeText}>{profile.companyName}</Text></View>
        </View>
      </View>

      {/* --- TABS --- */}
      <View style={styles.tabContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {[
            { key: 'PERSONAL', label: 'Personal' },
            { key: 'REQUESTS', label: 'Requests' },
            { key: 'DOCUMENTS', label: 'Docs' },
            { key: 'DETAILS', label: 'Details' },
          ].map(tab => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabBtn, activeTab === tab.key && styles.activeTab]}
              onPress={() => setActiveTab(tab.key as any)}
            >
              <Text style={[styles.tabText, activeTab === tab.key && styles.activeTabText]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>

        {/* ================= PERSONAL TAB ================= */}
        {activeTab === 'PERSONAL' && (
          <View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Contact Information</Text>

              <Text style={styles.label}>Email Address (Cannot be changed)</Text>
              <View style={[styles.input, { backgroundColor: '#f1f5f9', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
                <Text style={{ color: '#64748b', fontSize: 14 }}>{email}</Text>
                <Ionicons name="lock-closed" size={16} color="#94a3b8" />
              </View>
              <Text style={{ fontSize: 11, color: '#f97316', marginBottom: 10, fontWeight: '600' }}>
                * To change your email, please contact HR.
              </Text>

              <Text style={styles.label}>Mobile Number</Text>
              <TextInput style={styles.input} value={mobile} onChangeText={setMobile} keyboardType="phone-pad" />
            </View>

            <View style={styles.card}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <Text style={styles.cardTitle}>Emergency Contacts</Text>
                <TouchableOpacity onPress={addEmergency} style={styles.addBtn}>
                  <Ionicons name="add" size={16} color="#fff" />
                  <Text style={styles.addBtnText}>Add</Text>
                </TouchableOpacity>
              </View>

              {emergencyContacts.length === 0 && <Text style={styles.emptyText}>No contacts added.</Text>}

              {emergencyContacts.map((c, i) => (
                <View key={i} style={styles.emergencyCard}>
                  <TouchableOpacity style={styles.removeBtn} onPress={() => removeEmergency(i)}>
                    <Ionicons name="close-circle" size={24} color="#dc2626" />
                  </TouchableOpacity>
                  <TextInput style={styles.input} placeholder="Name" value={c.contactName} onChangeText={(val) => updateEmergency(i, 'contactName', val)} />
                  <TextInput style={styles.input} placeholder="Relationship" value={c.relationship} onChangeText={(val) => updateEmergency(i, 'relationship', val)} />
                  <TextInput style={styles.input} placeholder="Phone Number" value={c.phoneNumber} onChangeText={(val) => updateEmergency(i, 'phoneNumber', val)} keyboardType="phone-pad" />
                  <TextInput style={styles.input} placeholder="Address" value={c.address} onChangeText={(val) => updateEmergency(i, 'address', val)} />
                </View>
              ))}
            </View>

            <TouchableOpacity style={styles.saveBtn} onPress={() => savePersonalInfo()} disabled={saving}>
              {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>SAVE CHANGES</Text>}
            </TouchableOpacity>
          </View>
        )}

        {/* ================= REQUESTS TAB ================= */}
        {activeTab === 'REQUESTS' && (
          <View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Request Bank Change</Text>
              <Text style={styles.subText}>This will go through the approval chain.</Text>

              <TextInput style={styles.input} placeholder="Bank Name *" value={bankForm.bankName} onChangeText={(v) => setBankForm({ ...bankForm, bankName: v })} />
              <TextInput style={styles.input} placeholder="Branch *" value={bankForm.branchName} onChangeText={(v) => setBankForm({ ...bankForm, branchName: v })} />
              <TextInput style={styles.input} placeholder="Account No *" value={bankForm.accountNumber} onChangeText={(v) => setBankForm({ ...bankForm, accountNumber: v })} />
              <TextInput style={styles.input} placeholder="Account Holder Name *" value={bankForm.accountHolderName} onChangeText={(v) => setBankForm({ ...bankForm, accountHolderName: v })} />

              <TouchableOpacity style={styles.submitBtn} onPress={submitBankChange} disabled={requestSubmitting}>
                {requestSubmitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>SUBMIT REQUEST</Text>}
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>My Requests</Text>
              {requests.length === 0 ? <Text style={styles.emptyText}>No requests yet.</Text> : requests.map(r => (
                <View key={r.id} style={styles.listRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.listTitle}>{r.changeType}</Text>
                    <Text style={styles.listSub}>{formatDate(r.requestedAt)}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: r.status === 'APPROVED' ? '#dcfce7' : r.status === 'REJECTED' ? '#fee2e2' : '#fef3c7' }]}>
                    <Text style={{ fontSize: 10, fontWeight: 'bold', color: r.status === 'APPROVED' ? '#16a34a' : r.status === 'REJECTED' ? '#dc2626' : '#d97706' }}>{r.status}</Text>
                  </View>
                </View>
              ))}
            </View>

            {pendingApprovals.length > 0 && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Pending My Approval</Text>
                {pendingApprovals.map(r => (
                  <View key={r.id} style={styles.listRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.listTitle}>{r.employeeName}</Text>
                      <Text style={styles.listSub}>{r.changeType}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <TouchableOpacity onPress={() => approveOrReject(r.id, 'APPROVED')} style={[styles.actionBtn, { backgroundColor: '#dcfce7' }]}><Ionicons name="checkmark" size={18} color="#16a34a" /></TouchableOpacity>
                      <TouchableOpacity onPress={() => approveOrReject(r.id, 'REJECTED')} style={[styles.actionBtn, { backgroundColor: '#fee2e2' }]}><Ionicons name="close" size={18} color="#dc2626" /></TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* ================= DOCUMENTS TAB ================= */}
        {activeTab === 'DOCUMENTS' && (
          <View style={[styles.card, { alignItems: 'center', paddingVertical: 40 }]}>
            <Ionicons name="document-text" size={60} color="#005b9f" />
            <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginTop: 15 }}>My Documents</Text>
            <Text style={{ textAlign: 'center', color: '#64748b', marginVertical: 10, paddingHorizontal: 20 }}>Upload NIC, Passport, Degrees, etc. HR will verify them.</Text>
            <TouchableOpacity style={[styles.saveBtn, { width: '80%' }]} onPress={() => setDocsModalOpen(true)}>
              <Text style={styles.saveBtnText}>MANAGE DOCUMENTS</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ================= DETAILS TAB ================= */}
        {activeTab === 'DETAILS' && (
          <View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Organization Details</Text>
              <InfoRow label="Company" value={isSuperAdmin ? 'Global Access' : profile.companyName} />
              <InfoRow label="Branch" value={profile.branchName || '-'} />
              <InfoRow label="Department" value={profile.departmentName || '-'} />
              <InfoRow label="Designation" value={profile.designationName || '-'} />
              <InfoRow label="Emp No" value={profile.empNo} />
              <InfoRow label="Date of Joining" value={formatDate(profile.dateOfJoining)} />
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Employment & Personal</Text>
              <InfoRow label="NIC" value={profile.nic || '-'} />
              <InfoRow label="EPF No" value={profile.epfNo || '-'} />
              <InfoRow label="Date of Birth" value={formatDate(profile.dateOfBirth)} />
              <InfoRow label="Gender" value={profile.gender || '-'} />
              <InfoRow label="Blood Group" value={profile.bloodGroup || '-'} />
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Bank Details</Text>
              {profile.bankDetails.length === 0 ? <Text style={styles.emptyText}>No bank details.</Text> : profile.bankDetails.map((b, i) => (
                <View key={i} style={styles.bankCard}>
                  <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#005b9f', marginBottom: 5 }}>{b.bankName}</Text>
                  <InfoRow label="Account Holder" value={b.accountHolderName} />
                  <InfoRow label="Account No" value={b.accountNumber} />
                  <InfoRow label="Branch" value={b.branchName} />
                </View>
              ))}
            </View>
          </View>
        )}

      </ScrollView>

      {docsModalOpen && (
        <DocumentsModal employeeId={null} canVerify={false} canUpload={true} onClose={() => setDocsModalOpen(false)} />
      )}
    </SafeAreaView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' },
  header: { backgroundColor: '#003366', alignItems: 'center', paddingVertical: 30, borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
  avatarContainer: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', marginBottom: 15, elevation: 5 },
  avatar: { width: 100, height: 100, borderRadius: 50 },
  cameraBtn: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#f97316', padding: 8, borderRadius: 20, borderWidth: 2, borderColor: '#fff' },
  name: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  designation: { fontSize: 14, color: '#f97316', fontWeight: 'bold', marginTop: 4 },
  badgeRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { fontSize: 11, fontWeight: 'bold', color: '#005b9f' },

  tabContainer: { backgroundColor: '#fff', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  tabBtn: { paddingHorizontal: 20, paddingVertical: 8, marginHorizontal: 5, borderRadius: 20 },
  activeTab: { backgroundColor: '#f97316' },
  tabText: { fontSize: 14, fontWeight: 'bold', color: '#64748b' },
  activeTabText: { color: '#fff' },

  contentContainer: { padding: 15, paddingBottom: 40 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 15, marginBottom: 15, elevation: 2, borderWidth: 1, borderColor: '#f1f5f9' },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b', marginBottom: 15 },
  subText: { fontSize: 12, color: '#f97316', marginBottom: 10, fontWeight: 'bold' },
  label: { fontSize: 12, fontWeight: 'bold', color: '#475569', marginBottom: 5, marginTop: 10 },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, padding: 12, fontSize: 14, marginBottom: 10 },

  addBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#005b9f', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  addBtnText: { color: '#fff', fontSize: 12, fontWeight: 'bold', marginLeft: 4 },
  emergencyCard: { backgroundColor: '#f8fafc', padding: 15, borderRadius: 12, marginBottom: 15, borderWidth: 1, borderColor: '#e2e8f0' },
  removeBtn: { alignSelf: 'flex-end', marginBottom: -10 },

  saveBtn: { backgroundColor: '#f97316', padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  submitBtn: { backgroundColor: '#005b9f', padding: 12, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  submitBtnText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },

  emptyText: { fontSize: 13, color: '#94a3b8', fontStyle: 'italic', textAlign: 'center', marginTop: 10 },
  listRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingVertical: 10 },
  listTitle: { fontSize: 14, fontWeight: 'bold', color: '#1e293b' },
  listSub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  actionBtn: { padding: 8, borderRadius: 8 },

  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  infoLabel: { fontSize: 13, color: '#64748b', fontWeight: '500' },
  infoValue: { fontSize: 13, color: '#1e293b', fontWeight: 'bold' },
  bankCard: { backgroundColor: '#f8fafc', padding: 15, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: '#e2e8f0' }
});