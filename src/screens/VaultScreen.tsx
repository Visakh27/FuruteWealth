import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Card, PrimaryButton, SectionTitle } from '../components/ui';
import { useWealth } from '../context/WealthContext';
import { formatLakhsCrores } from '../engine/math';
import { pickAndReadBackupJson } from '../services/backup';
import { COLORS } from '../theme/colors';

export default function VaultScreen() {
  const {
    exportJsonBackup,
    exportCsvTracker,
    importJsonBackup,
    annualReviews,
    addAnnualReview,
    auditLogs,
    plan,
  } = useWealth();

  const [reviewNetWorth, setReviewNetWorth] = useState('');
  const [ltcgAmount, setLtcgAmount] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');

  const handleRestore = async () => {
    try {
      const json = await pickAndReadBackupJson();
      if (!json) return;
      importJsonBackup(json);
      Alert.alert('Backup Restored', 'All SQLite records were restored successfully.');
    } catch (err) {
      Alert.alert(
        'Restore Failed',
        err instanceof Error ? err.message : 'Invalid backup file.',
      );
    }
  };

  const handleLogReview = () => {
    const nw = Number(reviewNetWorth);
    if (!Number.isFinite(nw) || nw <= 0) {
      Alert.alert('Enter Net Worth', 'Please enter your actual retirement net worth.');
      return;
    }
    const year = new Date().getFullYear();
    addAnnualReview({
      reviewYear: year,
      reviewDate: new Date().toISOString().slice(0, 10),
      actualNetWorth: nw,
      checkpointStatus: plan.readiness.passes2045Checkpoint ? 'On Track' : 'Review Needed',
      ltcgHarvested: Number(ltcgAmount) || 0,
      notes: reviewNotes.trim(),
    });
    setReviewNetWorth('');
    setLtcgAmount('');
    setReviewNotes('');
    Alert.alert('Annual Review Saved', `Logged ${year} review to SQLite.`);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card>
        <SectionTitle
          title="SQLite Backup & Export Vault"
          subtitle="Keep a copy in Google Drive / Files so 30 years of data is never lost"
        />
        <PrimaryButton title="Export Full JSON Backup" onPress={exportJsonBackup} />
        <View style={{ height: 8 }} />
        <PrimaryButton
          title="Export Monthly Tracker CSV"
          variant="outline"
          onPress={exportCsvTracker}
        />
        <View style={{ height: 8 }} />
        <PrimaryButton
          title="Restore from JSON Backup"
          variant="outline"
          onPress={handleRestore}
        />
      </Card>

      <Card>
        <SectionTitle
          title="Annual January Review (~2 hrs)"
          subtitle="Log actual net worth, LTCG harvested & checkpoint status"
        />
        <Text style={styles.inputLabel}>Actual Retirement Net Worth (₹)</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          placeholder="e.g. 640000"
          value={reviewNetWorth}
          onChangeText={setReviewNetWorth}
        />
        <Text style={styles.inputLabel}>LTCG Harvested This FY (₹, max ₹1,25,000)</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          placeholder="e.g. 45000"
          value={ltcgAmount}
          onChangeText={setLtcgAmount}
        />
        <Text style={styles.inputLabel}>Review Notes (Rebalance, Nominations, Insurance)</Text>
        <TextInput
          style={[styles.input, { height: 56 }]}
          multiline
          value={reviewNotes}
          onChangeText={setReviewNotes}
        />
        <View style={{ height: 10 }} />
        <PrimaryButton title="Save Annual Review Snapshot" onPress={handleLogReview} />

        {annualReviews.map((rev) => (
          <View key={rev.id} style={styles.logRow}>
            <Text style={styles.logTitle}>
              {rev.reviewYear} ({rev.reviewDate}) · {formatLakhsCrores(rev.actualNetWorth)}
            </Text>
            <Text style={styles.logSub}>
              {rev.checkpointStatus} · LTCG {formatLakhsCrores(rev.ltcgHarvested)}
            </Text>
            {rev.notes ? <Text style={styles.logSub}>{rev.notes}</Text> : null}
          </View>
        ))}
      </Card>

      <Card>
        <SectionTitle title="Recent Audit Log" subtitle="Every SQLite edit is tracked" />
        {auditLogs.slice(0, 15).map((log) => (
          <View key={log.id} style={styles.logRow}>
            <Text style={styles.logTitle}>
              {log.entityType}:{log.entityId} ({log.field})
            </Text>
            <Text style={styles.logSub}>
              {log.timestamp.slice(0, 19)} · {log.oldValue ?? '—'} → {log.newValue ?? '—'}
            </Text>
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 14, paddingBottom: 28 },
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
  logRow: {
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 6,
  },
  logTitle: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  logSub: { fontSize: 11, color: COLORS.textLight, marginTop: 2 },
});
