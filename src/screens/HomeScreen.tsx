import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Bell, CheckCircle2, ChevronRight, AlertTriangle } from 'lucide-react-native';
import React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Badge,
  Card,
  KpiCard,
  ProgressBar,
  SectionTitle,
} from '../components/ui';
import { useWealth } from '../context/WealthContext';
import { formatINR, formatLakhsCrores } from '../engine/math';
import type { RootStackParamList } from '../navigation/types';
import { COLORS } from '../theme/colors';

export default function HomeDashboard() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { ready, plan, debts, actionItems, updateActionStatus } = useWealth();

  if (!ready) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.navy} />
      </View>
    );
  }

  const activeDebts = debts.filter((d) => d.status === 'Active');
  const pendingActions = actionItems.filter((a) => a.status === 'Pending');
  const nextActions = pendingActions.slice(0, 5);
  const completedActionsCount = actionItems.filter((a) => a.status === 'Done').length;

  const currentMonthRow =
    plan.monthlyRows.find((r) => r.status === 'Pending') ?? plan.monthlyRows[0];
  const dec2027Row = plan.monthlyRows.find((r) => r.monthKey === '2027-12');
  const dec2032Row = plan.monthlyRows.find((r) => r.monthKey === '2032-12');

  const emergencyTarget2027 = 192000;
  const emergencyProgress = (currentMonthRow?.estLiquidBalance ?? 0) / emergencyTarget2027;
  const carProgress =
    (currentMonthRow?.carFundBalance ?? 0) /
    Math.max(1, plan.carGoal.downPaymentFromArbitrage);
  const houseProgress =
    ((currentMonthRow?.consHybridBalance ?? 0) +
      (currentMonthRow?.houseLiquidBalance ?? 0)) /
    Math.max(1, plan.houseGoal.houseCashReadyDec2032);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Active Phase Banner */}
      <View style={styles.banner}>
        <View style={{ flex: 1 }}>
          <Text style={styles.bannerOverline}>ACTIVE PLAN SNAPSHOT · 10 DEC 2026 BASELINE</Text>
          <Text style={styles.bannerTitle}>
            {currentMonthRow.label} ({currentMonthRow.phase})
          </Text>
          <Text style={styles.bannerSub}>
            Take-Home {formatINR(currentMonthRow.netSalary)} · SIP Debit: 5th of month
          </Text>
        </View>
        <Badge
          label={`${completedActionsCount}/${actionItems.length} Done`}
          tone="teal"
        />
      </View>

      {/* Top KPI Grid */}
      <View style={styles.kpiRow}>
        <KpiCard
          label="Active Debts"
          value={`${activeDebts.length} / ${debts.length}`}
          sub="Target Debt-Free: Aug 1, 2027"
          tone={activeDebts.length === 0 ? 'green' : 'amber'}
        />
        <View style={{ width: 10 }} />
        <KpiCard
          label="Est. Liquid Buffer"
          value={formatINR(currentMonthRow.estLiquidBalance)}
          sub={`Dec 2027 target: ${formatINR(dec2027Row?.estLiquidBalance ?? 196837)}`}
          tone="teal"
        />
      </View>

      <View style={[styles.kpiRow, { marginTop: 10 }]}>
        <KpiCard
          label="Retire 2049 Corpus"
          value={formatLakhsCrores(plan.readiness.assetsProjectedDecBeforeRetire)}
          sub={`SWR ${(plan.readiness.withdrawalRateInPlannedYear * 100).toFixed(2)}% (Target 3.0%)`}
          tone="navy"
        />
        <View style={{ width: 10 }} />
        <KpiCard
          label="Dec 2045 Checkpoint"
          value={formatLakhsCrores(plan.readiness.dec2045ProjectedAssets)}
          sub={plan.readiness.passes2045Checkpoint ? 'On Track (≥ ₹3.60 Cr)' : 'Below ₹3.60 Cr'}
          tone={plan.readiness.passes2045Checkpoint ? 'green' : 'red'}
        />
      </View>

      {/* Shortfall Alert if any */}
      {plan.monthlyRows.some((r) => r.hasShortfallWarning) ? (
        <Card style={styles.alertCard}>
          <View style={styles.row}>
            <AlertTriangle color={COLORS.red} size={18} />
            <Text style={styles.alertText}>
              Cash-flow shortfall detected in one or more months under current assumptions. Review Cash-Flow tab.
            </Text>
          </View>
        </Card>
      ) : null}

      {/* Upcoming Reminders */}
      <Card style={{ marginTop: 12 }}>
        <SectionTitle
          title="Upcoming Actions & Reminders"
          subtitle="Tap to mark done; sync notifications in More → Checklist"
          right={
            <TouchableOpacity
              onPress={() => navigation.navigate('Checklist')}
              style={styles.linkBtn}
            >
              <Text style={styles.linkText}>View All</Text>
              <ChevronRight size={14} color={COLORS.navy} />
            </TouchableOpacity>
          }
        />
        {nextActions.map((item) => (
          <View key={item.id} style={styles.actionRow}>
            <TouchableOpacity
              onPress={() => updateActionStatus(item.id, 'Done')}
              style={styles.checkBtn}
            >
              <CheckCircle2 size={20} color={COLORS.textLight} />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <View style={styles.actionMetaRow}>
                <Badge label={item.targetDate} tone="navy" />
                <Text style={styles.actionCat}>{item.category}</Text>
                {item.reminderEnabled ? <Bell size={12} color={COLORS.teal} /> : null}
              </View>
              <Text style={styles.actionTitle} numberOfLines={2}>
                {item.title}
              </Text>
              {item.targetMetric ? (
                <Text style={styles.actionMetric}>Target: {item.targetMetric}</Text>
              ) : null}
            </View>
          </View>
        ))}
      </Card>

      {/* Goal Progress */}
      <Card>
        <SectionTitle
          title="Goal Buckets Progress"
          subtitle="Live projection from your SQLite baseline & actuals"
        />

        <View style={styles.goalItem}>
          <View style={styles.goalHeader}>
            <Text style={styles.goalName}>1. Emergency Fund (2027 Target ₹1.92L)</Text>
            <Text style={styles.goalVal}>
              {formatINR(currentMonthRow.estLiquidBalance)} / ₹1,92,000
            </Text>
          </View>
          <ProgressBar progress={emergencyProgress} color={COLORS.teal} />
        </View>

        <View style={styles.goalItem}>
          <View style={styles.goalHeader}>
            <Text style={styles.goalName}>2. Car Down Payment (Dec 2029)</Text>
            <Text style={styles.goalVal}>
              {formatINR(currentMonthRow.carFundBalance)} /{' '}
              {formatINR(plan.carGoal.downPaymentFromArbitrage)}
            </Text>
          </View>
          <ProgressBar progress={carProgress} color={COLORS.navy} />
        </View>

        <View style={styles.goalItem}>
          <View style={styles.goalHeader}>
            <Text style={styles.goalName}>3. Kerala House Cash (Dec 2032)</Text>
            <Text style={styles.goalVal}>
              {formatINR(
                currentMonthRow.consHybridBalance + currentMonthRow.houseLiquidBalance,
              )}{' '}
              / {formatINR(dec2032Row?.houseLiquidBalance ?? 1780754)}
            </Text>
          </View>
          <ProgressBar progress={houseProgress} color={COLORS.amber} />
        </View>
      </Card>

      {/* Quick Shortcuts */}
      <View style={styles.shortcutRow}>
        <TouchableOpacity
          style={styles.shortcutBtn}
          onPress={() => navigation.navigate('Debts')}
        >
          <Text style={styles.shortcutTitle}>Debts & Loan 3</Text>
          <Text style={styles.shortcutSub}>Jun 5 Foreclosure</Text>
        </TouchableOpacity>
        <View style={{ width: 10 }} />
        <TouchableOpacity
          style={styles.shortcutBtn}
          onPress={() => navigation.navigate('Assumptions')}
        >
          <Text style={styles.shortcutTitle}>Edit Assumptions</Text>
          <Text style={styles.shortcutSub}>Salary, Rates, Goals</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 14, paddingBottom: 28 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  banner: {
    backgroundColor: COLORS.navy,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  bannerOverline: { color: '#93C5FD', fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
  bannerTitle: { color: '#FFFFFF', fontSize: 19, fontWeight: '800', marginTop: 4 },
  bannerSub: { color: '#CBD5E1', fontSize: 12, marginTop: 4 },
  kpiRow: { flexDirection: 'row' },
  alertCard: {
    marginTop: 12,
    borderColor: COLORS.red,
    backgroundColor: COLORS.redSoft,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  alertText: { flex: 1, color: COLORS.red, fontSize: 12, fontWeight: '600' },
  linkBtn: { flexDirection: 'row', alignItems: 'center' },
  linkText: { color: COLORS.navy, fontSize: 12, fontWeight: '700' },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  checkBtn: { paddingRight: 10, paddingTop: 2 },
  actionMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  actionCat: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  actionTitle: { fontSize: 13, color: COLORS.text, fontWeight: '500' },
  actionMetric: { fontSize: 11, color: COLORS.teal, fontWeight: '600', marginTop: 2 },
  goalItem: { marginBottom: 12 },
  goalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  goalName: { fontSize: 12, fontWeight: '600', color: COLORS.text },
  goalVal: { fontSize: 11, fontWeight: '700', color: COLORS.navy },
  shortcutRow: { flexDirection: 'row', marginTop: 4 },
  shortcutBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  shortcutTitle: { fontSize: 14, fontWeight: '700', color: COLORS.navy },
  shortcutSub: { fontSize: 11, color: COLORS.textLight, marginTop: 2 },
});
