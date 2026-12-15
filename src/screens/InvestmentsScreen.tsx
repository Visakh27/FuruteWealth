import { Plus, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Badge, Card, PrimaryButton, SectionTitle } from '../components/ui';
import { useWealth } from '../context/WealthContext';
import { GLIDE_PATH_RULES } from '../db/seedData';
import { formatINR } from '../engine/math';
import type { CustomSipBucket } from '../engine/types';
import { COLORS } from '../theme/colors';

const BUCKETS: { key: CustomSipBucket; label: string }[] = [
  { key: 'retirement', label: 'Retirement MF' },
  { key: 'car', label: 'Car Fund' },
  { key: 'house', label: 'House Fund' },
  { key: 'emergency', label: 'Emergency / Liquid' },
];

export default function InvestmentsScreen() {
  const {
    investments,
    updateInvestment,
    customSips,
    addCustomSip,
    toggleCustomSip,
    deleteCustomSip,
  } = useWealth();

  const [showAddModal, setShowAddModal] = useState(false);
  const [sipName, setSipName] = useState('');
  const [sipAmount, setSipAmount] = useState('');
  const [sipBucket, setSipBucket] = useState<CustomSipBucket>('retirement');
  const [startMonth, setStartMonth] = useState('2027-08');
  const [endMonth, setEndMonth] = useState('');

  const handleAddSip = () => {
    const amt = Number(sipAmount.trim());
    if (!sipName.trim() || !Number.isFinite(amt) || amt <= 0) {
      Alert.alert('Invalid SIP', 'Enter a valid fund name and monthly amount.');
      return;
    }
    if (!/^\d{4}-\d{2}$/.test(startMonth.trim())) {
      Alert.alert('Invalid Start Month', 'Use YYYY-MM format (e.g. 2028-01).');
      return;
    }
    const cleanEnd = endMonth.trim();
    if (cleanEnd && !/^\d{4}-\d{2}$/.test(cleanEnd)) {
      Alert.alert('Invalid End Month', 'Use YYYY-MM format or leave blank.');
      return;
    }
    addCustomSip({
      name: sipName.trim(),
      monthlyAmount: amt,
      goalBucket: sipBucket,
      startMonth: startMonth.trim(),
      endMonth: cleanEnd || null,
    });
    setSipName('');
    setSipAmount('');
    setEndMonth('');
    setShowAddModal(false);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Custom / Newly Opted SIPs */}
      <Card>
        <SectionTitle
          title="Custom / New SIPs"
          subtitle="Add new SIPs opted mid-way — automatically routed to your goal buckets"
          right={
            <TouchableOpacity
              onPress={() => setShowAddModal(true)}
              style={styles.addBtn}
            >
              <Plus size={14} color="#FFFFFF" />
              <Text style={styles.addBtnText}>Add SIP</Text>
            </TouchableOpacity>
          }
        />
        {customSips.length === 0 ? (
          <Text style={styles.emptyText}>
            No custom SIPs added yet. Tap &quot;Add SIP&quot; if you opt for a new mutual fund SIP.
          </Text>
        ) : (
          customSips.map((cs) => (
            <View key={cs.id} style={styles.customRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.invName}>{cs.name}</Text>
                <Text style={styles.invMeta}>
                  {formatINR(cs.monthlyAmount)}/mo → {cs.goalBucket.toUpperCase()} ·{' '}
                  {cs.startMonth} to {cs.endMonth ?? 'Ongoing'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => toggleCustomSip(cs.id, !cs.isActive)}
                style={{ marginRight: 8 }}
              >
                <Badge
                  label={cs.isActive ? 'Active' : 'Stopped'}
                  tone={cs.isActive ? 'green' : 'amber'}
                />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => deleteCustomSip(cs.id)}>
                <Trash2 size={18} color={COLORS.red} />
              </TouchableOpacity>
            </View>
          ))
        )}
      </Card>
      {/* Glide Path */}
      <Card>
        <SectionTitle
          title="Glide Path (Equity / Debt / Gold)"
          subtitle="Rebalance every January when any asset class is 5 points off target"
        />
        {GLIDE_PATH_RULES.map((g) => (
          <View key={g.years} style={styles.glideRow}>
            <View style={styles.glideHead}>
              <Text style={styles.glideYears}>{g.years}</Text>
              <Text style={styles.glideSplit}>
                Eq {g.equity}% · Debt {g.debt}% · Gold {g.gold}%
              </Text>
            </View>
            <Text style={styles.glideAction}>{g.action}</Text>
          </View>
        ))}
        <View style={styles.taxBox}>
          <Text style={styles.taxTitle}>Every Feb-Mar: ₹1.25L LTCG Harvesting</Text>
          <Text style={styles.taxSub}>
            Book up to ₹1.25L of equity gains tax-free (sell & immediately rebuy units held &gt; 12 months). Spread slab-taxed withdrawals across financial years.
          </Text>
        </View>
      </Card>

      {/* Recommended Instruments */}
      <Card>
        <SectionTitle
          title="Recommended Investment Lineup"
          subtitle="Direct Growth plans only — tap status to toggle Active/Pending"
        />
        {investments.map((inv) => {
          const tone =
            inv.status === 'Active'
              ? 'green'
              : inv.status === 'Avoid'
                ? 'red'
                : inv.status === 'Stopped'
                  ? 'amber'
                  : 'neutral';
          return (
            <View key={inv.id} style={styles.invCard}>
              <View style={styles.invHead}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.invCat}>{inv.category}</Text>
                  <Text style={styles.invName}>{inv.name}</Text>
                </View>
                <TouchableOpacity
                  disabled={inv.status === 'Avoid'}
                  onPress={() =>
                    updateInvestment(inv.id, {
                      status: inv.status === 'Active' ? 'Pending' : 'Active',
                    })
                  }
                >
                  <Badge label={inv.status} tone={tone} />
                </TouchableOpacity>
              </View>
              <Text style={styles.invMeta}>
                {inv.role} · {inv.whenWindow}
              </Text>
              <Text style={styles.invDetail}>
                Amount: {inv.howMuch} | {inv.yieldOrEr}
              </Text>
              <Text style={styles.invDetail}>
                Tax: {inv.taxRule} | Lock-in: {inv.lockIn}
              </Text>
              <Text style={styles.invPlatform}>Platform: {inv.platform}</Text>
            </View>
          );
        })}
      </Card>

      {/* Add Custom SIP Modal */}
      <Modal visible={showAddModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Add New SIP</Text>
            <Text style={styles.inputLabel}>Fund / SIP Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Parag Parikh Flexi Cap Direct"
              value={sipName}
              onChangeText={setSipName}
            />
            <Text style={styles.inputLabel}>Monthly Amount (₹)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              placeholder="e.g. 5000"
              value={sipAmount}
              onChangeText={setSipAmount}
            />
            <Text style={styles.inputLabel}>Goal Bucket</Text>
            <View style={styles.bucketGrid}>
              {BUCKETS.map((b) => {
                const active = sipBucket === b.key;
                return (
                  <TouchableOpacity
                    key={b.key}
                    onPress={() => setSipBucket(b.key)}
                    style={[styles.bucketPill, active && styles.bucketPillActive]}
                  >
                    <Text
                      style={[
                        styles.bucketText,
                        active && { color: '#FFFFFF' },
                      ]}
                    >
                      {b.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>Start Month (YYYY-MM)</Text>
                <TextInput
                  style={styles.input}
                  value={startMonth}
                  onChangeText={setStartMonth}
                  placeholder="2027-08"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>End Month (Optional)</Text>
                <TextInput
                  style={styles.input}
                  value={endMonth}
                  onChangeText={setEndMonth}
                  placeholder="Ongoing"
                />
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <PrimaryButton
                title="Cancel"
                variant="outline"
                onPress={() => setShowAddModal(false)}
                style={{ flex: 1 }}
              />
              <PrimaryButton
                title="Save SIP"
                onPress={handleAddSip}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 14, paddingBottom: 28 },
  glideRow: {
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  glideHead: { flexDirection: 'row', justifyContent: 'space-between' },
  glideYears: { fontSize: 12, fontWeight: '700', color: COLORS.navy },
  glideSplit: { fontSize: 12, fontWeight: '700', color: COLORS.teal },
  glideAction: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  taxBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: COLORS.tealSoft,
  },
  taxTitle: { fontSize: 12, fontWeight: '700', color: COLORS.teal },
  taxSub: { fontSize: 11, color: COLORS.text, marginTop: 2 },
  invCard: {
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  invHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  invCat: { fontSize: 10, fontWeight: '700', color: COLORS.textLight },
  invName: { fontSize: 13, fontWeight: '700', color: COLORS.text, marginTop: 1 },
  invMeta: { fontSize: 12, color: COLORS.navy, marginTop: 3 },
  invDetail: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  invPlatform: { fontSize: 11, color: COLORS.teal, fontWeight: '600', marginTop: 2 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.teal,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  emptyText: { fontSize: 12, color: COLORS.textLight },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: COLORS.navy, marginBottom: 8 },
  inputLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textMuted, marginTop: 6 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    marginTop: 4,
    color: COLORS.text,
  },
  bucketGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  bucketPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  bucketPillActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  bucketText: { fontSize: 11, fontWeight: '700', color: COLORS.text },
});
