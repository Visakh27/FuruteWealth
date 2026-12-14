import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Badge, Card, KpiCard, SectionTitle } from '../components/ui';
import { useWealth } from '../context/WealthContext';
import { calculateFullPlan } from '../engine';
import { formatINR, formatLakhsCrores } from '../engine/math';
import { COLORS } from '../theme/colors';

type RetireSubTab = 'projections' | 'buckets' | 'stress';

export default function RetireScreen() {
  const { assumptions, monthlyOverrides, plan } = useWealth();
  const [subTab, setSubTab] = useState<RetireSubTab>('projections');
  const [stressPreset, setStressPreset] = useState<
    'baseline' | 'low_return' | 'high_inflation' | 'low_salary' | 'retire_55' | 'house_40l'
  >('baseline');

  const stressPlan = useMemo(() => {
    const modded = { ...assumptions };
    if (stressPreset === 'low_return') {
      modded.retirementEquityGoldReturnRate = Math.max(
        0.04,
        assumptions.retirementEquityGoldReturnRate - 0.02,
      );
      modded.safePotReturnRate = Math.max(0.03, assumptions.safePotReturnRate - 0.02);
      modded.retirementPortfolioReturnRate = Math.max(
        0.04,
        assumptions.retirementPortfolioReturnRate - 0.02,
      );
    } else if (stressPreset === 'high_inflation') {
      modded.householdInflationRate = 0.07;
      modded.retirementSpendingInflation = 0.07;
    } else if (stressPreset === 'low_salary') {
      modded.salaryGrowthRate = 0.03;
    } else if (stressPreset === 'retire_55') {
      modded.plannedRetirementYear = 2050;
    } else if (stressPreset === 'house_40l') {
      modded.housePrice = 4000000;
    }
    return calculateFullPlan(modded, monthlyOverrides);
  }, [assumptions, monthlyOverrides, stressPreset]);

  const inc = plan.incomeEngine;

  return (
    <View style={styles.container}>
      {/* Sub-navigation pills */}
      <View style={styles.subBar}>
        {(
          [
            ['projections', '2027-55 Path'],
            ['buckets', '3-Bucket Engine'],
            ['stress', 'Stress Lab'],
          ] as const
        ).map(([key, label]) => {
          const active = subTab === key;
          return (
            <TouchableOpacity
              key={key}
              onPress={() => setSubTab(key)}
              style={[styles.subPill, active && styles.subPillActive]}
            >
              <Text style={[styles.subText, active && styles.subTextActive]}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {subTab === 'projections' ? (
          <>
            <View style={styles.kpiRow}>
              <KpiCard
                label="Dec 2048 Projected"
                value={formatLakhsCrores(plan.readiness.assetsProjectedDecBeforeRetire)}
                sub={`Target 3.0%: ${formatLakhsCrores(plan.readiness.assetsNeededAtTargetRate)}`}
                tone="navy"
              />
              <View style={{ width: 10 }} />
              <KpiCard
                label="Year-1 SWR (2049)"
                value={`${(plan.readiness.withdrawalRateInPlannedYear * 100).toFixed(2)}%`}
                sub={
                  plan.readiness.passes2045Checkpoint
                    ? 'Dec 2045 ≥ ₹3.6 Cr ✓'
                    : 'Below ₹3.6 Cr → 2050'
                }
                tone={
                  plan.readiness.withdrawalRateInPlannedYear <= 0.0325 ? 'green' : 'amber'
                }
              />
            </View>

            <Card style={{ marginTop: 12 }}>
              <SectionTitle
                title="Age 32 to 60 Projection"
                subtitle="Growth Pot + Safe Pot + EPF + NPS"
              />
              {plan.retirementRows.map((row) => (
                <View key={row.year} style={styles.yearRow}>
                  <View style={styles.yearHead}>
                    <Text style={styles.yearTitle}>
                      {row.year} (Age {row.ageJan}) · {row.phase}
                    </Text>
                    <Text style={styles.yearTotal}>
                      {formatLakhsCrores(row.totalRetirementAssets)}
                    </Text>
                  </View>
                  <View style={styles.yearDetailRow}>
                    <Text style={styles.detailText}>
                      Growth {formatLakhsCrores(row.growthPotYearEnd)}
                    </Text>
                    <Text style={styles.detailText}>
                      Safe {formatLakhsCrores(row.safePotYearEnd)}
                    </Text>
                    <Text style={styles.detailText}>
                      EPF {formatLakhsCrores(row.epfYearEnd)}
                    </Text>
                    <Text style={styles.detailText}>
                      NPS {formatLakhsCrores(row.npsYearEnd)}
                    </Text>
                  </View>
                  {row.withdrawalRateStartOfYear != null ? (
                    <Text style={styles.swrText}>
                      Spend {formatINR(row.retirementSpendingMonthly)}/mo · SWR{' '}
                      {(row.withdrawalRateStartOfYear * 100).toFixed(2)}%
                    </Text>
                  ) : null}
                </View>
              ))}
            </Card>
          </>
        ) : null}

        {subTab === 'buckets' ? (
          <>
            <Card>
              <SectionTitle
                title="3-Bucket Income Engine (From Jan 2049)"
                subtitle={`Total Dec 2048: ${formatLakhsCrores(inc.totalAssetsDec2048)} · Need: ${formatINR(inc.spendingYear1Monthly)}/mo`}
              />
              {[
                ['Bucket 1 — Cash (2.5 yrs + ₹10L medical)', inc.bucket1Cash],
                ['Bucket 2 — Bonds / Bridge (yrs 3-8)', inc.bucket2BondsBridge],
                ['NPS (Locked till 60)', inc.npsLocked],
                ['REIT / InvIT Sleeve (~5%)', inc.reitInvitSleeve],
                ['Gold Hedge (~9%)', inc.goldHedge],
                ['Bucket 3 — Growth (yrs 9+)', inc.bucket3Growth],
              ].map(([label, bucket]) => {
                const b = bucket as { amount: number; share: number };
                return (
                  <View key={label as string} style={styles.kvRow}>
                    <Text style={styles.kvLabel}>{label as string}</Text>
                    <Text style={styles.kvVal}>
                      {formatLakhsCrores(b.amount)} ({(b.share * 100).toFixed(1)}%)
                    </Text>
                  </View>
                );
              })}
              <View style={styles.rebalanceBox}>
                <Text style={styles.rebalanceTitle}>
                  2048 Rebalance: Move {formatLakhsCrores(inc.moveFromGrowthToSafeIn2048)} from
                  Growth → Buckets 1-2
                </Text>
                <Text style={styles.rebalanceSub}>
                  Equity share after rebalance: {(inc.equityShareAfterRebalance * 100).toFixed(1)}%
                </Text>
              </View>
            </Card>

            <Card>
              <SectionTitle
                title="Illustrative Passive Income (2049)"
                subtitle="At Dec 2026 yields — structure, not a guarantee"
              />
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>RBI Floating Rate Bonds (₹30L @ 8.05%)</Text>
                <Text style={styles.kvVal}>
                  {formatINR(inc.illustrativeIncome2049.rbiFrsbMonthly)}/mo
                </Text>
              </View>
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>G-sec / SDL (₹25L @ 7.3%)</Text>
                <Text style={styles.kvVal}>
                  {formatINR(inc.illustrativeIncome2049.gsecSdlMonthly)}/mo
                </Text>
              </View>
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>REIT / InvIT (~6%)</Text>
                <Text style={styles.kvVal}>
                  {formatINR(inc.illustrativeIncome2049.reitInvitMonthly)}/mo
                </Text>
              </View>
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>Bucket 1 Interest (~6.4%)</Text>
                <Text style={styles.kvVal}>
                  {formatINR(inc.illustrativeIncome2049.bucket1InterestMonthly)}/mo
                </Text>
              </View>
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>Cash Income Subtotal</Text>
                <Text style={[styles.kvVal, { color: COLORS.teal }]}>
                  {formatINR(inc.illustrativeIncome2049.cashIncomeSubtotalMonthly)}/mo (
                  {(inc.illustrativeIncome2049.shareCoveredByInterestRent * 100).toFixed(1)}%)
                </Text>
              </View>
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>From Age 60: SCSS (₹30L @ 8.2%)</Text>
                <Text style={styles.kvVal}>
                  +{formatINR(inc.illustrativeIncome2049.scssFromAge60Monthly)}/mo
                </Text>
              </View>
            </Card>

            <Card>
              <SectionTitle title="7 Withdrawal Guardrails" />
              <Text style={styles.guardrailText}>
                1) Year-1 withdrawal = lower of need or 3.25% of assets.{'\n'}
                2) Raise each year by CPI (capped at 8%).{'\n'}
                3) Skip inflation raise after a negative portfolio return year.{'\n'}
                4) Cut discretionary spend 10% if SWR &gt;{' '}
                {(inc.guardrails.lowerGuardrailCutRate * 100).toFixed(2)}%; give 10% raise if
                SWR &lt; {(inc.guardrails.upperGuardrailRaiseRate * 100).toFixed(2)}%.{'\n'}
                5) Up year: sell growth to refill B1. Down year: use B2 maturities, never sell equity.{'\n'}
                6) By 60, essentials (~70%) covered by bond interest, SCSS, annuity & REITs.{'\n'}
                7) Plan to age 95; review at 70 and 80.
              </Text>
            </Card>
          </>
        ) : null}

        {subTab === 'stress' ? (
          <Card>
            <SectionTitle
              title="What-If Stress Test Lab"
              subtitle="Non-destructive simulation — does not alter saved SQLite baseline"
            />
            <View style={styles.presetGrid}>
              {(
                [
                  ['baseline', 'Baseline (Dec 2026)'],
                  ['low_return', 'Returns -2%'],
                  ['high_inflation', 'Inflation 7%'],
                  ['low_salary', 'Salary Growth 3%'],
                  ['retire_55', 'Retire Jan 2050 (55)'],
                  ['house_40l', '₹40L House'],
                ] as const
              ).map(([key, label]) => {
                const active = stressPreset === key;
                return (
                  <TouchableOpacity
                    key={key}
                    onPress={() => setStressPreset(key)}
                    style={[styles.presetBtn, active && styles.presetBtnActive]}
                  >
                    <Text
                      style={[
                        styles.presetBtnText,
                        active && { color: '#FFFFFF' },
                      ]}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.stressResultBox}>
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>Projected Corpus (Dec Before Retire)</Text>
                <Text style={styles.kvVal}>
                  {formatLakhsCrores(stressPlan.readiness.assetsProjectedDecBeforeRetire)}
                </Text>
              </View>
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>Initial Withdrawal Rate</Text>
                <Badge
                  label={`${(stressPlan.readiness.withdrawalRateInPlannedYear * 100).toFixed(2)}%`}
                  tone={
                    stressPlan.readiness.withdrawalRateInPlannedYear <= 0.0325
                      ? 'green'
                      : stressPlan.readiness.withdrawalRateInPlannedYear <= 0.036
                        ? 'amber'
                        : 'red'
                  }
                />
              </View>
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>Dec 2045 Checkpoint (≥ ₹3.60 Cr)</Text>
                <Text style={styles.kvVal}>
                  {formatLakhsCrores(stressPlan.readiness.dec2045ProjectedAssets)}
                </Text>
              </View>
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>Gap vs 3.0% Target</Text>
                <Text style={styles.kvVal}>
                  {formatLakhsCrores(stressPlan.readiness.gap)}
                </Text>
              </View>
            </View>
          </Card>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  subBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    padding: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  subPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
  },
  subPillActive: { backgroundColor: COLORS.navy },
  subText: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted },
  subTextActive: { color: '#FFFFFF' },
  content: { padding: 14, paddingBottom: 28 },
  kpiRow: { flexDirection: 'row' },
  yearRow: {
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  yearHead: { flexDirection: 'row', justifyContent: 'space-between' },
  yearTitle: { fontSize: 13, fontWeight: '700', color: COLORS.text, flex: 1 },
  yearTotal: { fontSize: 13, fontWeight: '800', color: COLORS.navy },
  yearDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  detailText: { fontSize: 11, color: COLORS.textMuted },
  swrText: { fontSize: 11, color: COLORS.teal, fontWeight: '600', marginTop: 4 },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  kvLabel: { fontSize: 12, color: COLORS.textMuted, flex: 1, paddingRight: 8 },
  kvVal: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  rebalanceBox: {
    marginTop: 10,
    padding: 10,
    backgroundColor: COLORS.tealSoft,
    borderRadius: 10,
  },
  rebalanceTitle: { fontSize: 12, fontWeight: '700', color: COLORS.teal },
  rebalanceSub: { fontSize: 11, color: COLORS.text, marginTop: 2 },
  guardrailText: { fontSize: 12, color: COLORS.text, lineHeight: 19 },
  presetGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  presetBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  presetBtnActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  presetBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  stressResultBox: { marginTop: 4 },
});
