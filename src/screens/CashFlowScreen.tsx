import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Badge, Card, PrimaryButton, SectionTitle } from '../components/ui';
import { useWealth } from '../context/WealthContext';
import { formatINR } from '../engine/math';
import type { MonthlyTrackerRow } from '../engine/types';
import type { RootStackParamList } from '../navigation/types';
import { fetchBudgetTrackerMonthlyExpense } from '../services/budgetTrackerBridge';
import { COLORS } from '../theme/colors';

const YEARS = [2027, 2028, 2029, 2030, 2031, 2032];

export default function CashFlowScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    assumptions,
    plan,
    monthlyOverrides,
    saveMonthlyOverride,
    applySipOverridesFromMonth,
  } = useWealth();
  const [selectedYear, setSelectedYear] = useState<number>(2027);
  const [editingRow, setEditingRow] = useState<MonthlyTrackerRow | null>(null);

  const [salaryInput, setSalaryInput] = useState('');
  const [householdInput, setHouseholdInput] = useState('');
  const [liquidBalInput, setLiquidBalInput] = useState('');
  const [retMfBalInput, setRetMfBalInput] = useState('');
  const [niftySipInput, setNiftySipInput] = useState('');
  const [smallCapSipInput, setSmallCapSipInput] = useState('');
  const [goldSipInput, setGoldSipInput] = useState('');
  const [carSipInput, setCarSipInput] = useState('');
  const [houseSipInput, setHouseSipInput] = useState('');
  const [emergTopUpInput, setEmergTopUpInput] = useState('');
  const [applyToFuture, setApplyToFuture] = useState(false);
  const [notesInput, setNotesInput] = useState('');
  const [statusInput, setStatusInput] = useState<'Pending' | 'Done'>('Pending');

  const yearRows = useMemo(
    () => plan.monthlyRows.filter((r) => r.year === selectedYear),
    [plan.monthlyRows, selectedYear],
  );

  const openEditModal = (row: MonthlyTrackerRow) => {
    const ov = monthlyOverrides[row.monthKey];
    setEditingRow(row);
    setSalaryInput(ov?.actualSalary != null ? String(ov.actualSalary) : '');
    setHouseholdInput(
      ov?.actualHouseholdChitty != null ? String(ov.actualHouseholdChitty) : '',
    );
    setLiquidBalInput(
      ov?.actualLiquidBalance != null ? String(ov.actualLiquidBalance) : '',
    );
    setRetMfBalInput(
      ov?.actualRetMfBalance != null ? String(ov.actualRetMfBalance) : '',
    );
    setNiftySipInput(ov?.actualNiftySip != null ? String(ov.actualNiftySip) : '');
    setSmallCapSipInput(
      ov?.actualSmallCapSip != null ? String(ov.actualSmallCapSip) : '',
    );
    setGoldSipInput(ov?.actualGoldSip != null ? String(ov.actualGoldSip) : '');
    setCarSipInput(ov?.actualCarSip != null ? String(ov.actualCarSip) : '');
    setHouseSipInput(ov?.actualHouseSip != null ? String(ov.actualHouseSip) : '');
    setEmergTopUpInput(
      ov?.actualEmergencyTopUp != null ? String(ov.actualEmergencyTopUp) : '',
    );
    setApplyToFuture(false);
    setNotesInput(ov?.notes ?? row.notes ?? '');
    setStatusInput(row.status);
  };

  const handleSaveActuals = () => {
    if (!editingRow) return;
    const parseOpt = (val: string) => {
      const trimmed = val.trim();
      if (!trimmed) return null;
      const num = Number(trimmed);
      return Number.isFinite(num) ? num : null;
    };
    const sipPatch = {
      actualNiftySip: parseOpt(niftySipInput),
      actualSmallCapSip: parseOpt(smallCapSipInput),
      actualGoldSip: parseOpt(goldSipInput),
      actualCarSip: parseOpt(carSipInput),
      actualHouseSip: parseOpt(houseSipInput),
      actualEmergencyTopUp: parseOpt(emergTopUpInput),
    };
    const existing = monthlyOverrides[editingRow.monthKey];
    saveMonthlyOverride({
      ...existing,
      monthKey: editingRow.monthKey,
      status: statusInput,
      actualSalary: parseOpt(salaryInput),
      actualHouseholdChitty: parseOpt(householdInput),
      actualLiquidBalance: parseOpt(liquidBalInput),
      actualRetMfBalance: parseOpt(retMfBalInput),
      ...sipPatch,
      notes: notesInput,
    });
    if (applyToFuture) {
      applySipOverridesFromMonth(editingRow.monthKey, sipPatch);
    }
    setEditingRow(null);
  };

  const handlePullBudgetTracker = async () => {
    if (!editingRow) return;
    try {
      const res = await fetchBudgetTrackerMonthlyExpense(
        editingRow.year,
        editingRow.monthIndex,
      );
      const spend = Math.round(res.totalExpense);
      const withChitty = spend + assumptions.chittyInstalment;
      setHouseholdInput(String(withChitty));
      Alert.alert(
        'Synced from Budget Tracker',
        `Found ${res.expenseCount} expenses totaling ${formatINR(spend)} for ${editingRow.label}.\n\nFilled Household + Chitty (${formatINR(assumptions.chittyInstalment)}) = ${formatINR(withChitty)}.`,
      );
    } catch (err) {
      Alert.alert(
        'Budget Tracker Sync Failed',
        err instanceof Error ? err.message : 'Could not reach Budget Tracker.',
      );
    }
  };

  return (
    <View style={styles.container}>
      {/* Year Pills */}
      <View style={styles.yearBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {YEARS.map((yr) => {
            const active = yr === selectedYear;
            return (
              <TouchableOpacity
                key={yr}
                onPress={() => setSelectedYear(yr)}
                style={[styles.yearPill, active && styles.yearPillActive]}
              >
                <Text style={[styles.yearPillText, active && styles.yearPillTextActive]}>
                  {yr}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        <TouchableOpacity
          onPress={() => navigation.navigate('Investments')}
          style={[styles.debtChip, { backgroundColor: COLORS.tealSoft, marginRight: 6 }]}
        >
          <Text style={[styles.debtChipText, { color: COLORS.teal }]}>+ New SIP</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => navigation.navigate('Debts')}
          style={styles.debtChip}
        >
          <Text style={styles.debtChipText}>Debts →</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {yearRows.map((row) => (
          <TouchableOpacity
            key={row.monthKey}
            activeOpacity={0.85}
            onPress={() => openEditModal(row)}
          >
            <Card
              style={
                row.hasShortfallWarning
                  ? { borderColor: COLORS.red, borderWidth: 1.5 }
                  : undefined
              }
            >
              <View style={styles.rowHeader}>
                <View>
                  <Text style={styles.monthTitle}>
                    {row.label} · {row.phase}
                  </Text>
                  <Text style={styles.salaryText}>
                    Take-Home: {formatINR(row.netSalary)}
                  </Text>
                </View>
                <View style={styles.badges}>
                  {row.hasActualOverride ? (
                    <Badge label="Actual" tone="teal" />
                  ) : null}
                  <Badge
                    label={row.status}
                    tone={row.status === 'Done' ? 'green' : 'neutral'}
                  />
                </View>
              </View>

              <View style={styles.grid}>
                <View style={styles.cell}>
                  <Text style={styles.cellLabel}>Household+Chitty</Text>
                  <Text style={styles.cellVal}>{formatINR(row.householdPlusChitty)}</Text>
                </View>
                <View style={styles.cell}>
                  <Text style={styles.cellLabel}>EMIs</Text>
                  <Text style={styles.cellVal}>{formatINR(row.loanCcCarEmis)}</Text>
                </View>
                <View style={styles.cell}>
                  <Text style={styles.cellLabel}>Emergency Top-Up</Text>
                  <Text style={styles.cellVal}>
                    {formatINR(row.emergencyLiquidTopUp)}
                  </Text>
                </View>
              </View>

              <View style={styles.grid}>
                <View style={styles.cell}>
                  <Text style={styles.cellLabel}>Est. Liquid Bal</Text>
                  <Text style={[styles.cellVal, { color: COLORS.teal }]}>
                    {formatINR(row.estLiquidBalance)}
                  </Text>
                </View>
                <View style={styles.cell}>
                  <Text style={styles.cellLabel}>Car / House Bal</Text>
                  <Text style={styles.cellVal}>
                    {formatINR(
                      row.carFundBalance + row.consHybridBalance + row.houseLiquidBalance,
                    )}
                  </Text>
                </View>
                <View style={styles.cell}>
                  <Text style={styles.cellLabel}>Retirement MF</Text>
                  <Text style={[styles.cellVal, { color: COLORS.navy }]}>
                    {formatINR(row.retirementMfBalance)}
                  </Text>
                </View>
              </View>

              {row.customSipsTotal > 0 ? (
                <Text style={[styles.noteText, { color: COLORS.teal, fontWeight: '700' }]}>
                  Custom SIPs active: {formatINR(row.customSipsTotal)}/mo
                </Text>
              ) : null}
              {row.notes ? (
                <Text style={styles.noteText} numberOfLines={2}>
                  {row.notes}
                </Text>
              ) : null}
            </Card>
          </TouchableOpacity>
        ))}

        <Card>
          <SectionTitle
            title="72-Month Plan Totals (2027-2032)"
            subtitle="Auto-reconciled from SQLite & Assumptions"
          />
          <Text style={styles.totalLine}>
            Total Net Salary: {formatINR(plan.monthlyTotals.netSalary)}
          </Text>
          <Text style={styles.totalLine}>
            Total Outflow: {formatINR(plan.monthlyTotals.totalOutflow)}
          </Text>
          <Text style={styles.totalLine}>
            Unallocated Balance: {formatINR(plan.monthlyTotals.unallocatedBalance)}
          </Text>
        </Card>
      </ScrollView>

      {/* Edit Actuals Modal */}
      <Modal visible={Boolean(editingRow)} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalSheet}
          >
            <Text style={styles.modalTitle}>
              {editingRow?.label} — Record Actuals & SIPs
            </Text>
            <Text style={styles.modalSub}>
              Leave blank to use baseline plan. Enter 0 on any SIP to stop it.
            </Text>

            <View style={styles.statusToggleRow}>
              {(['Pending', 'Done'] as const).map((st) => (
                <TouchableOpacity
                  key={st}
                  onPress={() => setStatusInput(st)}
                  style={[
                    styles.statusOption,
                    statusInput === st && styles.statusOptionActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusOptionText,
                      statusInput === st && { color: '#FFFFFF' },
                    ]}
                  >
                    {st}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.inputLabel}>
              Actual Net Salary (Plan: {formatINR(editingRow?.netSalary ?? 0)})
            </Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              placeholder="Leave blank for plan"
              value={salaryInput}
              onChangeText={setSalaryInput}
            />

            <View style={styles.householdHeaderRow}>
              <Text style={[styles.inputLabel, { flex: 1 }]}>
                Actual Household + Chitty (Plan:{' '}
                {formatINR(editingRow?.householdPlusChitty ?? 0)})
              </Text>
              <TouchableOpacity
                onPress={() => void handlePullBudgetTracker()}
                style={styles.syncChip}
              >
                <Text style={styles.syncChipText}>Pull from Budget Tracker</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              placeholder="Leave blank for plan"
              value={householdInput}
              onChangeText={setHouseholdInput}
            />

            <Text style={styles.sectionMini}>SIP Overrides (Enter 0 to stop)</Text>
            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>
                  Nifty 50 ({formatINR(editingRow?.nifty50Sip ?? 0)})
                </Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  placeholder="Plan"
                  value={niftySipInput}
                  onChangeText={setNiftySipInput}
                />
              </View>
              <View style={{ width: 8 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>
                  Small Cap ({formatINR(editingRow?.smallCapSip ?? 0)})
                </Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  placeholder="Plan"
                  value={smallCapSipInput}
                  onChangeText={setSmallCapSipInput}
                />
              </View>
            </View>

            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>
                  Gold FoF ({formatINR(editingRow?.goldFofSip ?? 0)})
                </Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  placeholder="Plan"
                  value={goldSipInput}
                  onChangeText={setGoldSipInput}
                />
              </View>
              <View style={{ width: 8 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>
                  Car Arbitrage ({formatINR(editingRow?.carSip ?? 0)})
                </Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  placeholder="Plan"
                  value={carSipInput}
                  onChangeText={setCarSipInput}
                />
              </View>
            </View>

            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>
                  House Hybrid ({formatINR(editingRow?.houseHybridSip ?? 0)})
                </Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  placeholder="Plan"
                  value={houseSipInput}
                  onChangeText={setHouseSipInput}
                />
              </View>
              <View style={{ width: 8 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>
                  Emergency ({formatINR(editingRow?.emergencyLiquidTopUp ?? 0)})
                </Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  placeholder="Plan"
                  value={emergTopUpInput}
                  onChangeText={setEmergTopUpInput}
                />
              </View>
            </View>

            <View style={styles.applyFutureRow}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.applyFutureTitle}>
                  Apply SIP changes from {editingRow?.label} onward
                </Text>
                <Text style={styles.applyFutureSub}>
                  Updates all remaining months through Dec 2032
                </Text>
              </View>
              <Switch value={applyToFuture} onValueChange={setApplyToFuture} />
            </View>

            <Text style={styles.inputLabel}>
              Actual Closing Liquid Balance (Plan:{' '}
              {formatINR(editingRow?.estLiquidBalance ?? 0)})
            </Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              placeholder="Leave blank for plan"
              value={liquidBalInput}
              onChangeText={setLiquidBalInput}
            />

            <Text style={styles.inputLabel}>
              Actual Closing Retirement MF (Plan:{' '}
              {formatINR(editingRow?.retirementMfBalance ?? 0)})
            </Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              placeholder="Leave blank for plan"
              value={retMfBalInput}
              onChangeText={setRetMfBalInput}
            />

            <Text style={styles.inputLabel}>Notes / Milestones</Text>
            <TextInput
              style={[styles.input, { height: 52 }]}
              multiline
              value={notesInput}
              onChangeText={setNotesInput}
            />

            <View style={styles.modalActions}>
              <PrimaryButton
                title="Cancel"
                variant="outline"
                onPress={() => setEditingRow(null)}
                style={{ flex: 1 }}
              />
              <View style={{ width: 10 }} />
              <PrimaryButton
                title="Save & Recalculate"
                onPress={handleSaveActuals}
                style={{ flex: 1 }}
              />
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  yearBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  yearPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.bg,
    marginRight: 8,
  },
  yearPillActive: { backgroundColor: COLORS.navy },
  yearPillText: { fontSize: 13, fontWeight: '700', color: COLORS.textMuted },
  yearPillTextActive: { color: '#FFFFFF' },
  debtChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.amberSoft,
  },
  debtChipText: { fontSize: 12, fontWeight: '700', color: COLORS.amber },
  content: { padding: 12, paddingBottom: 28 },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  monthTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  salaryText: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  badges: { flexDirection: 'row', gap: 6 },
  grid: { flexDirection: 'row', marginTop: 6 },
  cell: { flex: 1 },
  cellLabel: { fontSize: 10, color: COLORS.textLight },
  cellVal: { fontSize: 13, fontWeight: '700', color: COLORS.text, marginTop: 1 },
  noteText: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  totalLine: { fontSize: 13, color: COLORS.text, fontWeight: '600', marginBottom: 4 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalScroll: {
    maxHeight: '88%',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
    paddingBottom: 28,
  },
  sectionMini: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.navy,
    marginTop: 12,
    marginBottom: 2,
  },
  twoCol: { flexDirection: 'row' },
  applyFutureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    padding: 10,
    borderRadius: 10,
    marginTop: 10,
    marginBottom: 4,
  },
  applyFutureTitle: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  applyFutureSub: { fontSize: 11, color: COLORS.textLight, marginTop: 1 },
  householdHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  syncChip: {
    backgroundColor: COLORS.tealSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  syncChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.teal,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: COLORS.navy },
  modalSub: { fontSize: 12, color: COLORS.textLight, marginTop: 2, marginBottom: 12 },
  statusToggleRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  statusOption: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  statusOptionActive: { backgroundColor: COLORS.green, borderColor: COLORS.green },
  statusOptionText: { fontSize: 13, fontWeight: '700', color: COLORS.textMuted },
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
  modalActions: { flexDirection: 'row', marginTop: 14 },
});
