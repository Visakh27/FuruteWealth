import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Badge, Card, SectionTitle } from '../components/ui';
import { useWealth } from '../context/WealthContext';
import { GLIDE_PATH_RULES } from '../db/seedData';
import { COLORS } from '../theme/colors';

export default function InvestmentsScreen() {
  const { investments, updateInvestment } = useWealth();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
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
});
