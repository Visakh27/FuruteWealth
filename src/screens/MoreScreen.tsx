import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  CheckSquare,
  CreditCard,
  Database,
  Lock,
  Sliders,
  TrendingUp,
  ChevronRight,
} from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Card, SectionTitle } from '../components/ui';
import { useWealth } from '../context/WealthContext';
import { FIDUCIARY_GUARDRAILS } from '../db/seedData';
import type { RootStackParamList } from '../navigation/types';
import { COLORS } from '../theme/colors';

const MENU_ITEMS: {
  route: keyof Omit<RootStackParamList, 'MainTabs'>;
  title: string;
  sub: string;
  Icon: typeof CheckSquare;
}[] = [
  {
    route: 'Checklist',
    title: 'Master Action Checklist (2026-2055)',
    sub: 'Dated actions, custom reminders & mobile notifications',
    Icon: CheckSquare,
  },
  {
    route: 'Debts',
    title: 'Debt & Loan 3 Foreclosure',
    sub: '7 active EMIs, Jan 2027 CC bill & Jun 5 foreclosure NOC',
    Icon: CreditCard,
  },
  {
    route: 'Investments',
    title: 'Investments & Glide Path',
    sub: '18 recommended instruments, 5% bands & ₹1.25L LTCG harvest',
    Icon: TrendingUp,
  },
  {
    route: 'Assumptions',
    title: 'Assumptions & Key Levers',
    sub: 'Modify salary, inflation, returns, car/house prices or reset',
    Icon: Sliders,
  },
  {
    route: 'Vault',
    title: 'Data Vault & Annual Review',
    sub: 'JSON/CSV backups, restore, January review log & audit trail',
    Icon: Database,
  },
];

export default function MoreScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { biometricLockEnabled, setBiometricLockEnabled } = useWealth();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card>
        <SectionTitle title="Security" />
        <View style={styles.securityRow}>
          <View style={styles.iconBox}>
            <Lock size={20} color={COLORS.navy} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.menuTitle}>Biometric / PIN Lock</Text>
            <Text style={styles.menuSub}>
              Require fingerprint, Face ID, or device PIN on launch & resume
            </Text>
          </View>
          <Switch
            value={biometricLockEnabled}
            onValueChange={setBiometricLockEnabled}
          />
        </View>
      </Card>

      <Card>
        <SectionTitle title="Modules & Controls" />
        {MENU_ITEMS.map(({ route, title, sub, Icon }) => (
          <TouchableOpacity
            key={route}
            onPress={() => navigation.navigate(route)}
            style={styles.menuRow}
          >
            <View style={styles.iconBox}>
              <Icon size={20} color={COLORS.navy} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{title}</Text>
              <Text style={styles.menuSub}>{sub}</Text>
            </View>
            <ChevronRight size={18} color={COLORS.textLight} />
          </TouchableOpacity>
        ))}
      </Card>

      <Card>
        <SectionTitle
          title="Fiduciary Guardrails"
          subtitle="Never violate these core rules"
        />
        {FIDUCIARY_GUARDRAILS.map((g) => (
          <View key={g.title} style={styles.guardRow}>
            <Text style={styles.guardTitle}>{g.title}</Text>
            <Text style={styles.guardBody}>{g.rule}</Text>
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 14, paddingBottom: 28 },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 4,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  menuSub: { fontSize: 11, color: COLORS.textLight, marginTop: 2 },
  guardRow: {
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  guardTitle: { fontSize: 13, fontWeight: '700', color: COLORS.navy },
  guardBody: { fontSize: 12, color: COLORS.textMuted, marginTop: 3, lineHeight: 17 },
});
