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
import type { AssumptionItem, AssumptionsMap } from '../engine/types';
import { COLORS } from '../theme/colors';

export default function AssumptionsScreen() {
  const { assumptionItems, updateAssumption, resetAssumptions } = useWealth();
  const [editing, setEditing] = useState<AssumptionItem | null>(null);
  const [inputVal, setInputVal] = useState('');

  const openEdit = (item: AssumptionItem) => {
    setEditing(item);
    if (item.dataType === 'percent') {
      setInputVal((item.value * 100).toFixed(2));
    } else {
      setInputVal(String(item.value));
    }
  };

  const saveEdit = () => {
    if (!editing) return;
    const raw = Number(inputVal.trim());
    if (!Number.isFinite(raw)) {
      Alert.alert('Invalid Number', 'Please enter a valid numeric value.');
      return;
    }
    const finalVal = editing.dataType === 'percent' ? raw / 100 : raw;
    updateAssumption(editing.key as keyof AssumptionsMap, finalVal);
    setEditing(null);
  };

  const confirmReset = () => {
    Alert.alert(
      'Reset to 10 Dec 2026 Baseline?',
      'This will restore all assumption values to the original conservative baseline.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: resetAssumptions },
      ],
    );
  };

  const formatDisplay = (item: AssumptionItem) => {
    if (item.dataType === 'percent') return `${(item.value * 100).toFixed(2)}%`;
    if (item.dataType === 'currency') return `₹${Math.round(item.value).toLocaleString('en-IN')}`;
    return `${item.value} ${item.unit}`;
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card>
        <SectionTitle
          title="Plan Assumptions & Key Levers"
          subtitle="Tap any item to edit; all projections recalculate immediately"
          right={
            <TouchableOpacity onPress={confirmReset} style={styles.resetChip}>
              <Text style={styles.resetText}>Reset Baseline</Text>
            </TouchableOpacity>
          }
        />

        {assumptionItems.map((item) => (
          <TouchableOpacity
            key={item.key}
            onPress={() => openEdit(item)}
            style={styles.row}
          >
            <View style={{ flex: 1, paddingRight: 10 }}>
              <View style={styles.titleRow}>
                <Text style={styles.label}>{item.label}</Text>
                {item.isKeyLever ? <Badge label="Key Lever" tone="amber" /> : null}
              </View>
              {item.note ? <Text style={styles.note}>{item.note}</Text> : null}
            </View>
            <Text style={styles.val}>{formatDisplay(item)}</Text>
          </TouchableOpacity>
        ))}
      </Card>

      <Modal visible={Boolean(editing)} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>{editing?.label}</Text>
            <Text style={styles.modalSub}>{editing?.note}</Text>
            <Text style={styles.inputLabel}>
              Value ({editing?.dataType === 'percent' ? '%' : editing?.unit})
            </Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={inputVal}
              onChangeText={setInputVal}
              autoFocus
            />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <PrimaryButton
                title="Cancel"
                variant="outline"
                onPress={() => setEditing(null)}
                style={{ flex: 1 }}
              />
              <PrimaryButton
                title="Save & Recalculate"
                onPress={saveEdit}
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
  resetChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.redSoft,
  },
  resetText: { fontSize: 11, fontWeight: '700', color: COLORS.red },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  note: { fontSize: 11, color: COLORS.textLight, marginTop: 2 },
  val: { fontSize: 14, fontWeight: '800', color: COLORS.navy },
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
  modalTitle: { fontSize: 16, fontWeight: '800', color: COLORS.navy },
  modalSub: { fontSize: 12, color: COLORS.textLight, marginTop: 2, marginBottom: 10 },
  inputLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textMuted },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 16,
    marginTop: 4,
    color: COLORS.text,
  },
});
