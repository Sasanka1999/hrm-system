import React, { useEffect, useState } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, 
  ActivityIndicator, Modal, Alert 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import axiosClient from '../../api/axiosClient'; // ඔයාගේ path එක හරිද බලන්න

interface Payslip {
  id: number;
  payrollRunId: number;
  periodYear: number;
  periodMonth: number;
  companyName: string;
  empNo: string;
  employeeName: string;
  designation: string;
  department: string;
  basicSalary: number;
  hra: number;
  transportAllowance: number;
  otherAllowances: number;
  grossSalary: number;
  epfEmployee: number;
  welfareDeduction: number;
  loanDeduction: number;
  customDeduction: number;
  customDeductionNotes: string | null;
  totalDeductions: number;
  netPay: number;
  epfEmployer: number;
  etfEmployer: number;
  welfareEmployer: number;
  costToCompany: number;
  epfEmployeeRate: number;
  epfEmployerRate: number;
  etfEmployerRate: number;
  paid: boolean;
  paidAt: string | null;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

const fmt = (n: number | undefined | null) =>
  n == null ? '0.00' : Number(n).toLocaleString('en-LK', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });

export default function PayslipsScreen() {
  const [payslips, setPayslips] = useState<Payslip[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewPayslip, setViewPayslip] = useState<Payslip | null>(null);

  useEffect(() => {
    axiosClient.get('/payroll/my-payslips')
      .then(res => setPayslips(res.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const handlePrint = () => {
    Alert.alert('Print', 'Mobile app එකේ print කරන්න expo-print පාවිච්චි කරන්න ඕනේ.');
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#4f46e5" />
        <Text style={styles.loadingText}>Loading your payslips...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        
        {/* Page Header */}
        <View style={styles.header}>
          <View style={styles.headerTitleRow}>
            <View style={styles.iconBox}>
              <Ionicons name="document-text" size={24} color="#4f46e5" />
            </View>
            <Text style={styles.title}>My Payslips</Text>
          </View>
          <Text style={styles.subtitle}>View and download your monthly payslips.</Text>
        </View>

        {/* Main Content */}
        {payslips.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="file-tray" size={32} color="#94a3b8" />
            </View>
            <Text style={styles.emptyTitle}>No Payslips Found</Text>
            <Text style={styles.emptySubtitle}>
              Your payslips will appear here once HR generates the monthly payroll.
            </Text>
          </View>
        ) : (
          <View style={styles.gridContainer}>
            {payslips.map(p => (
              <TouchableOpacity 
                key={p.id} 
                style={styles.card}
                onPress={() => setViewPayslip(p)}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.cardIconBg}>
                    <Ionicons name="calendar" size={20} color="#4f46e5" />
                  </View>
                  <View style={[styles.badge, p.paid ? styles.badgePaid : styles.badgePending]}>
                    <Text style={[styles.badgeText, p.paid ? styles.badgeTextPaid : styles.badgeTextPending]}>
                      {p.paid ? 'PAID' : 'PENDING'}
                    </Text>
                  </View>
                </View>
                
                <Text style={styles.cardMonth}>{MONTHS[p.periodMonth - 1]} {p.periodYear}</Text>
                <Text style={styles.cardCompany}>{p.companyName}</Text>

                <View style={styles.cardDivider} />
                
                <View style={styles.cardNetPayRow}>
                  <Text style={styles.cardNetPayLabel}>NET PAY</Text>
                  <Text style={styles.cardNetPayAmount}>LKR {fmt(p.netPay)}</Text>
                </View>

                <View style={styles.cardFooter}>
                  <Text style={styles.cardFooterText}>Gross: LKR {fmt(p.grossSalary)}</Text>
                  <View style={styles.cardFooterRight}>
                    <Text style={styles.cardViewText}>View</Text>
                    <Ionicons name="eye" size={14} color="#4f46e5" />
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Payslip Modal */}
      <Modal visible={!!viewPayslip} animationType="slide" transparent={true}>
        <SafeAreaView style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Payslip Details</Text>
              <View style={styles.modalHeaderActions}>
                <TouchableOpacity style={styles.printBtn} onPress={handlePrint}>
                  <Ionicons name="print" size={16} color="#fff" />
                  <Text style={styles.printBtnText}>Print / PDF</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setViewPayslip(null)} style={styles.closeBtn}>
                  <Ionicons name="close" size={24} color="#64748b" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Modal Body */}
            {viewPayslip && (
              <ScrollView contentContainerStyle={{ padding: 20 }}>
                
                {/* Company Header */}
                <View style={styles.payslipHeader}>
                  <Text style={styles.companyName}>{viewPayslip.companyName}</Text>
                  <Text style={styles.payslipTitle}>Employee Payslip</Text>
                  <Text style={styles.payslipPeriod}>
                    For the month of <Text style={{ fontWeight: 'bold' }}>{MONTHS[viewPayslip.periodMonth - 1]} {viewPayslip.periodYear}</Text>
                  </Text>
                </View>

                {/* Employee Info */}
                <View style={styles.infoGrid}>
                  <InfoBlock label="Employee Name" value={viewPayslip.employeeName} />
                  <InfoBlock label="Employee No" value={viewPayslip.empNo} />
                  <InfoBlock label="Designation" value={viewPayslip.designation || '-'} />
                  <InfoBlock label="Department" value={viewPayslip.department || '-'} />
                </View>

                {/* Earnings & Deductions */}
                <View style={styles.tablesContainer}>
                  
                  {/* Earnings */}
                  <View style={styles.tableWrapper}>
                    <View style={styles.tableHeader}>
                      <Text style={styles.th}>Earnings</Text>
                      <Text style={styles.thRight}>Amount (LKR)</Text>
                    </View>
                    <Row label="Basic Salary" value={viewPayslip.basicSalary} />
                    {viewPayslip.hra > 0 && <Row label="House Rent Allowance" value={viewPayslip.hra} />}
                    {viewPayslip.transportAllowance > 0 && <Row label="Transport Allowance" value={viewPayslip.transportAllowance} />}
                    {viewPayslip.otherAllowances > 0 && <Row label="Other Allowances" value={viewPayslip.otherAllowances} />}
                    <View style={styles.totalRow}>
                      <Text style={styles.totalRowText}>Gross Salary</Text>
                      <Text style={styles.totalRowAmount}>{fmt(viewPayslip.grossSalary)}</Text>
                    </View>
                  </View>

                  {/* Deductions */}
                  <View style={styles.tableWrapper}>
                    <View style={styles.tableHeader}>
                      <Text style={styles.th}>Deductions</Text>
                      <Text style={styles.thRight}>Amount (LKR)</Text>
                    </View>
                    <Row label={`EPF - Employee (${viewPayslip.epfEmployeeRate}%)`} value={viewPayslip.epfEmployee} />
                    {viewPayslip.welfareDeduction > 0 && <Row label="Welfare" value={viewPayslip.welfareDeduction} />}
                    {viewPayslip.loanDeduction > 0 && <Row label="Loan / Advance" value={viewPayslip.loanDeduction} />}
                    {viewPayslip.customDeduction > 0 && (
                      <Row label={`Other (${viewPayslip.customDeductionNotes || 'Custom'})`} value={viewPayslip.customDeduction} />
                    )}
                    <View style={styles.totalRow}>
                      <Text style={styles.totalRowText}>Total Deductions</Text>
                      <Text style={styles.totalRowAmount}>{fmt(viewPayslip.totalDeductions)}</Text>
                    </View>
                  </View>

                </View>

                {/* Net Pay Box */}
                <View style={styles.netPayBox}>
                  <View>
                    <Text style={styles.netPayLabel}>Net Pay (Take Home)</Text>
                    <Text style={styles.netPayAmount}>LKR {fmt(viewPayslip.netPay)}</Text>
                  </View>
                  {viewPayslip.paid && viewPayslip.paidAt && (
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.netPayLabel}>Paid on</Text>
                      <Text style={styles.netPayDate}>{new Date(viewPayslip.paidAt).toLocaleDateString()}</Text>
                    </View>
                  )}
                </View>

                {/* Employer Contributions */}
                <View style={styles.employerBox}>
                  <Text style={styles.employerTitle}>Employer Contributions (For Information)</Text>
                  <View style={styles.employerGrid}>
                    <View style={styles.employerItem}>
                      <Text style={styles.employerLabel}>EPF Employer ({viewPayslip.epfEmployerRate}%)</Text>
                      <Text style={styles.employerValue}>{fmt(viewPayslip.epfEmployer)}</Text>
                    </View>
                    <View style={styles.employerItem}>
                      <Text style={styles.employerLabel}>ETF Employer ({viewPayslip.etfEmployerRate}%)</Text>
                      <Text style={styles.employerValue}>{fmt(viewPayslip.etfEmployer)}</Text>
                    </View>
                    <View style={styles.employerItem}>
                      <Text style={styles.employerLabel}>Welfare Employer</Text>
                      <Text style={styles.employerValue}>{fmt(viewPayslip.welfareEmployer)}</Text>
                    </View>
                  </View>
                  <View style={styles.ctcRow}>
                    <Text style={styles.ctcText}>
                      Cost to Company (CTC): <Text style={{ fontWeight: 'bold', color: '#1e293b' }}>LKR {fmt(viewPayslip.costToCompany)}</Text>
                    </Text>
                  </View>
                </View>

                <Text style={styles.footerText}>
                  This is a system-generated payslip and does not require a signature.
                </Text>

              </ScrollView>
            )}
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

// --- Helper Components ---

function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoBlock}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.row}>
      <Text style={styles.td}>{label}</Text>
      <Text style={styles.tdRight}>{fmt(value)}</Text>
    </View>
  );
}

// --- Styles ---

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' },
  loadingText: { marginTop: 10, color: '#64748b', fontSize: 14 },
  
  header: { marginBottom: 20 },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: { backgroundColor: '#e0e7ff', padding: 8, borderRadius: 8 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1e293b' },
  subtitle: { color: '#64748b', fontSize: 13, marginTop: 5, marginLeft: 44 },

  emptyCard: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0', padding: 40, alignItems: 'center' },
  emptyIconCircle: { backgroundColor: '#f1f5f9', padding: 15, borderRadius: 50, marginBottom: 15 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: '#334155', marginBottom: 5 },
  emptySubtitle: { fontSize: 13, color: '#64748b', textAlign: 'center', lineHeight: 20 },

  gridContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  card: { width: '48%', backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 15, overflow: 'hidden' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, paddingBottom: 10 },
  cardIconBg: { backgroundColor: '#eef2ff', padding: 8, borderRadius: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgePaid: { backgroundColor: '#dcfce7' },
  badgePending: { backgroundColor: '#fef3c7' },
  badgeText: { fontSize: 10, fontWeight: 'bold' },
  badgeTextPaid: { color: '#15803d' },
  badgeTextPending: { color: '#b45309' },
  
  cardMonth: { fontSize: 16, fontWeight: 'bold', color: '#1e293b', paddingHorizontal: 15 },
  cardCompany: { fontSize: 11, color: '#64748b', paddingHorizontal: 15, marginTop: 2 },
  
  cardDivider: { height: 1, backgroundColor: '#f1f5f9', marginTop: 12, marginHorizontal: 15 },
  
  cardNetPayRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', padding: 15, paddingTop: 10 },
  cardNetPayLabel: { fontSize: 10, fontWeight: 'bold', color: '#64748b' },
  cardNetPayAmount: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  
  cardFooter: { backgroundColor: '#f8fafc', padding: 12, paddingHorizontal: 15, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  cardFooterText: { fontSize: 11, color: '#64748b', fontWeight: '500' },
  cardFooterRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardViewText: { fontSize: 12, fontWeight: '600', color: '#4f46e5' },

  // Modal Styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)' },
  modalContent: { flex: 1, backgroundColor: '#fff', marginTop: 40, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderBottomColor: '#e2e8f0', backgroundColor: '#f8fafc', borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  modalHeaderActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  printBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#4f46e5', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, gap: 6 },
  printBtnText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  closeBtn: { padding: 5 },

  // Payslip Print Layout
  payslipHeader: { alignItems: 'center', marginBottom: 20, paddingBottom: 20, borderBottomWidth: 2, borderBottomColor: '#1e293b' },
  companyName: { fontSize: 22, fontWeight: '900', color: '#0f172a', textTransform: 'uppercase', letterSpacing: 1 },
  payslipTitle: { fontSize: 14, fontWeight: 'bold', color: '#475569', marginTop: 5, textTransform: 'uppercase', letterSpacing: 1 },
  payslipPeriod: { fontSize: 12, color: '#64748b', marginTop: 5 },

  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 20 },
  infoBlock: { width: '48%', marginBottom: 15 },
  infoLabel: { fontSize: 10, fontWeight: 'bold', color: '#94a3b8', textTransform: 'uppercase', marginBottom: 2 },
  infoValue: { fontSize: 14, fontWeight: '600', color: '#1e293b' },

  tablesContainer: { marginBottom: 20 },
  tableWrapper: { marginBottom: 20 },
  tableHeader: { flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 2, borderBottomColor: '#1e293b', paddingBottom: 5, marginBottom: 5 },
  th: { fontSize: 11, fontWeight: 'bold', color: '#1e293b', textTransform: 'uppercase' },
  thRight: { fontSize: 11, fontWeight: 'bold', color: '#1e293b', textTransform: 'uppercase' },
  
  row: { flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingVertical: 8 },
  td: { fontSize: 13, color: '#475569' },
  tdRight: { fontSize: 13, color: '#334155', fontFamily: 'monospace' }, // monospace for numbers alignment
  
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 2, borderTopColor: '#1e293b', backgroundColor: '#f8fafc', paddingVertical: 10, paddingHorizontal: 5, marginTop: 5 },
  totalRowText: { fontSize: 12, fontWeight: 'bold', color: '#0f172a', textTransform: 'uppercase' },
  totalRowAmount: { fontSize: 14, fontWeight: 'bold', color: '#0f172a', fontFamily: 'monospace' },

  netPayBox: { backgroundColor: '#1e293b', borderRadius: 12, padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  netPayLabel: { fontSize: 11, fontWeight: 'bold', color: '#94a3b8', textTransform: 'uppercase' },
  netPayAmount: { fontSize: 24, fontWeight: 'bold', color: '#fff', marginTop: 5 },
  netPayDate: { fontSize: 13, fontWeight: 'bold', color: '#fff', marginTop: 5 },

  employerBox: { borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingTop: 20 },
  employerTitle: { fontSize: 12, fontWeight: 'bold', color: '#334155', textTransform: 'uppercase', marginBottom: 10 },
  employerGrid: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#f8fafc', padding: 10, borderRadius: 8 },
  employerItem: { flex: 1 },
  employerLabel: { fontSize: 10, color: '#64748b', marginBottom: 2 },
  employerValue: { fontSize: 12, fontWeight: 'bold', color: '#334155', fontFamily: 'monospace' },
  ctcRow: { alignItems: 'flex-end', marginTop: 15 },
  ctcText: { fontSize: 13, color: '#475569' },

  footerText: { textAlign: 'center', fontSize: 10, color: '#94a3b8', marginTop: 30, marginBottom: 20 },
});