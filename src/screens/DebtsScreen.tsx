import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Badge, Card, SectionTitle } from '../components/ui';
import { useWealth } from '../context/WealthContext';
import { formatINR } from '../engine/math';
import { COLORS } from '../theme/colors';

export default function DebtsScreen() {
  const { debts, updateDebtStatus } = useWealth();
  const activeCount = debts.filter((d) => d.status === 'Active').length;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card>
        <SectionTitle
          title="2027 Debt-Free Payoff Schedule"
          subtitle={`${activeCount} active items · 100% Debt-Free target: Aug 1, 2027`}
          right={
            <Badge
              label={activeCount === 0 ? 'Debt-Free!' : `${activeCount} Active`}
              tone={activeCount === 0 ? 'green' : 'amber'}
            />
          }
        />

        {debts.map((debt) => (
          <View key={debt.id} style={styles.debtCard}>
            <View style={styles.debtHead}>
              <Text style={styles.debtName}>{debt.name}</Text>
              <Badge
                label={debt.status}
                tone={
                  debt.status === 'Active'
                    ? 'amber'
                    : debt.status === 'Foreclosed'
                      ? 'teal'
                      : 'green'
                }
              />
            </View>
            <Text style={styles.debtMeta}>
              EMI/Outflow: {formatINR(debt.monthlyEmi)}/mo · Ends {debt.endMonth}
              {debt.interestRate ? ` · ${(debt.interestRate * 100).toFixed(2)}% p.a.` : ''}
            </Text>
            {debt.foreclosureAmount ? (
              <Text style={styles.forecloseText}>
                Foreclosure Target ({debt.foreclosureMonth}): {formatINR(debt.foreclosureAmount)}
              </Text>
            ) : null}
            <Text style={styles.debtNotes}>{debt.notes}</Text>

            <View style={styles.btnRow}>
              <TouchableOpacity
                onPress={() =>
                  updateDebtStatus(
                    debt.id,
                    debt.status === 'Active'
                      ? debt.id === 'loan-3'
                        ? 'Foreclosed'
                        : 'Closed'
                      : 'Active',
                    debt.nocCollected,
                  )
                }
                style={styles.actionChip}
              >
                <Text style={styles.actionChipText}>
                  {debt.status === 'Active' ? 'Mark Closed/Foreclosed' : 'Reopen'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  updateDebtStatus(debt.id, debt.status, !debt.nocCollected)
                }
                style={[
                  styles.actionChip,
                  debt.nocCollected && { backgroundColor: COLORS.greenSoft },
                ]}
              >
                <Text
                  style={[
                    styles.actionChipText,
                    debt.nocCollected && { color: COLORS.green },
                  ]}
                >
                  {debt.nocCollected ? 'NOC Collected ✓' : 'Mark NOC Collected'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 14, paddingBottom: 28 },
  debtCard: {
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  debtHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  debtName: { fontSize: 14, fontWeight: '700', color: COLORS.text, flex: 1 },
  debtMeta: { fontSize: 12, color: COLORS.navy, fontWeight: '600', marginTop: 4 },
  forecloseText: { fontSize: 12, color: COLORS.teal, fontWeight: '700', marginTop: 3 },
  debtNotes: { fontSize: 11, color: COLORS.textMuted, marginTop: 4 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  actionChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  actionChipText: { fontSize: 11, fontWeight: '700', color: COLORS.text },
});
