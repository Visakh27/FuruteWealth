import { CheckCircle2, Circle } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Badge, Card, SectionTitle } from '../components/ui';
import { useWealth } from '../context/WealthContext';
import { calculateHouseGoal } from '../engine/goals';
import { formatINR, roundInr } from '../engine/math';
import { COLORS } from '../theme/colors';

export default function GoalsScreen() {
  const { assumptions, plan, propertyChecks, updatePropertyCheck } = useWealth();
  const [isPlotMode, setIsPlotMode] = useState(false);
  const [plotValueText, setPlotValueText] = useState('2000000');

  const netSalary2033 = roundInr(
    assumptions.netMonthlySalary2027 * Math.pow(1 + assumptions.salaryGrowthRate, 6),
  );

  const houseCalc = useMemo(() => {
    const plotVal = Number(plotValueText) || 2000000;
    return calculateHouseGoal(
      assumptions,
      plan.houseGoal.houseCashReadyDec2032,
      netSalary2033,
      { isPlotPlusConstruction: isPlotMode, plotValueOnly: plotVal },
    );
  }, [assumptions, plan.houseGoal.houseCashReadyDec2032, netSalary2033, isPlotMode, plotValueText]);

  const car = plan.carGoal;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Car 2029 */}
      <Card>
        <SectionTitle
          title="Goal 1: Car Purchase (Dec 2029)"
          subtitle="Rule: ≥ 50-60% down, ≤ 3-year loan (ends before home loan)"
          right={
            <Badge
              label={`${(car.downPaymentPercent * 100).toFixed(1)}% Down`}
              tone={car.downPaymentPercent >= 0.5 ? 'green' : 'amber'}
            />
          }
        />
        <View style={styles.kvRow}>
          <Text style={styles.kvLabel}>On-Road Target Price</Text>
          <Text style={styles.kvVal}>{formatINR(car.onRoadPrice)}</Text>
        </View>
        <View style={styles.kvRow}>
          <Text style={styles.kvLabel}>SBI Arbitrage Down Payment</Text>
          <Text style={[styles.kvVal, { color: COLORS.teal }]}>
            {formatINR(car.downPaymentFromArbitrage)}
          </Text>
        </View>
        <View style={styles.kvRow}>
          <Text style={styles.kvLabel}>Car Loan (36 mos @ {(car.carLoanRate * 100).toFixed(2)}%)</Text>
          <Text style={styles.kvVal}>{formatINR(car.carLoanAmount)}</Text>
        </View>
        <View style={styles.kvRow}>
          <Text style={styles.kvLabel}>Car EMI (Jan 2030 - Dec 2032)</Text>
          <Text style={[styles.kvVal, { color: COLORS.navy }]}>
            {formatINR(car.carEmi)}/mo
          </Text>
        </View>
      </Card>

      {/* Kerala House 2033 */}
      <Card>
        <SectionTitle
          title="Goal 2: Thiruvananthapuram House (2033)"
          subtitle="Budget ~33-36% cash (20% down + 10% Kerala stamp duty + ₹1.5L costs)"
          right={
            <Badge
              label={`LTV ${(houseCalc.ltvPercent * 100).toFixed(1)}%`}
              tone={houseCalc.ltvWithinCap ? 'green' : 'red'}
            />
          }
        />

        <View style={styles.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.toggleTitle}>Plot + Self-Construction Mode</Text>
            <Text style={styles.toggleSub}>
              Stamp duty (10%) applies mainly to land value instead of full ₹45L
            </Text>
          </View>
          <Switch value={isPlotMode} onValueChange={setIsPlotMode} />
        </View>

        {isPlotMode ? (
          <View style={{ marginBottom: 10 }}>
            <Text style={styles.inputLabel}>Estimated Land / Plot Value (₹)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={plotValueText}
              onChangeText={setPlotValueText}
            />
          </View>
        ) : null}

        <View style={styles.kvRow}>
          <Text style={styles.kvLabel}>Total Property Value</Text>
          <Text style={styles.kvVal}>{formatINR(houseCalc.housePrice)}</Text>
        </View>
        <View style={styles.kvRow}>
          <Text style={styles.kvLabel}>House Cash Ready (Dec 2032)</Text>
          <Text style={[styles.kvVal, { color: COLORS.teal }]}>
            {formatINR(houseCalc.houseCashReadyDec2032)}
          </Text>
        </View>
        <View style={styles.kvRow}>
          <Text style={styles.kvLabel}>Kerala Stamp Duty + Reg (10%)</Text>
          <Text style={styles.kvVal}>{formatINR(houseCalc.stampDutyRegAmount)}</Text>
        </View>
        <View style={styles.kvRow}>
          <Text style={styles.kvLabel}>Legal, Loan Fees, Interiors</Text>
          <Text style={styles.kvVal}>{formatINR(houseCalc.legalMovingInteriorsCost)}</Text>
        </View>
        <View style={styles.kvRow}>
          <Text style={styles.kvLabel}>Down Payment Available</Text>
          <Text style={styles.kvVal}>{formatINR(houseCalc.downPaymentAvailable)}</Text>
        </View>
        <View style={styles.kvRow}>
          <Text style={styles.kvLabel}>Home Loan Needed (SBI Cap ≤ 80%)</Text>
          <Text style={styles.kvVal}>{formatINR(houseCalc.homeLoanNeeded)}</Text>
        </View>
        <View style={styles.kvRow}>
          <Text style={styles.kvLabel}>Contractual 20-yr EMI @ {(houseCalc.homeLoanRate * 100).toFixed(2)}%</Text>
          <Text style={styles.kvVal}>{formatINR(houseCalc.contractual20YrEmi)}/mo</Text>
        </View>
        <View style={styles.kvRow}>
          <Text style={styles.kvLabel}>Target 14-yr Prepay EMI (Clear Dec 2046)</Text>
          <Text style={[styles.kvVal, { color: COLORS.navy }]}>
            {formatINR(houseCalc.targetPrepayEmi)}/mo (
            {(houseCalc.emiTo2033TakeHomePercent * 100).toFixed(1)}% of 2033 pay)
          </Text>
        </View>
      </Card>

      {/* Kerala Property Due Diligence */}
      <Card>
        <SectionTitle
          title="Kerala Property Due-Diligence Checklist"
          subtitle="Complete all 6 before paying any advance (Jun 2031 target)"
        />
        {propertyChecks.map((chk) => {
          const verified = chk.status === 'Verified';
          return (
            <TouchableOpacity
              key={chk.id}
              onPress={() =>
                updatePropertyCheck(chk.id, verified ? 'Pending' : 'Verified')
              }
              style={styles.checkRow}
            >
              {verified ? (
                <CheckCircle2 size={20} color={COLORS.green} />
              ) : (
                <Circle size={20} color={COLORS.textLight} />
              )}
              <View style={{ flex: 1, marginLeft: 10 }}>
                <View style={styles.checkHeader}>
                  <Text style={styles.checkTitle}>{chk.checkName}</Text>
                  <Badge
                    label={chk.status}
                    tone={verified ? 'green' : 'neutral'}
                  />
                </View>
                <Text style={styles.checkDesc}>{chk.description}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 14, paddingBottom: 28 },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  kvLabel: { fontSize: 12, color: COLORS.textMuted, flex: 1, paddingRight: 8 },
  kvVal: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
  },
  toggleTitle: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  toggleSub: { fontSize: 11, color: COLORS.textLight, marginTop: 2 },
  inputLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textMuted },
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
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  checkHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  checkTitle: { fontSize: 13, fontWeight: '700', color: COLORS.text, flex: 1 },
  checkDesc: { fontSize: 11, color: COLORS.textLight, marginTop: 3 },
});
