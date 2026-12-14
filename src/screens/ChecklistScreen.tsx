import { Bell, CheckCircle2, Circle, Plus } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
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
import { COLORS } from '../theme/colors';

export default function ChecklistScreen() {
  const {
    actionItems,
    updateActionStatus,
    toggleActionReminder,
    addCustomAction,
    syncNotifications,
  } = useWealth();

  const [filter, setFilter] = useState<'All' | 'Pending' | 'Done'>('Pending');
  const [showAdd, setShowAdd] = useState(false);
  const [newDate, setNewDate] = useState('2027-01-15');
  const [newCategory, setNewCategory] = useState('Custom');
  const [newTitle, setNewTitle] = useState('');

  const filtered = useMemo(
    () =>
      actionItems.filter((a) => (filter === 'All' ? true : a.status === filter)),
    [actionItems, filter],
  );

  const handleSyncNotifications = async () => {
    const count = await syncNotifications();
    Alert.alert(
      'Reminders Synced',
      `Scheduled ${count} local mobile notifications (5th SIPs, LTCG harvest, Annual Review & upcoming milestones).`,
    );
  };

  const handleAdd = () => {
    if (!newTitle.trim()) return;
    addCustomAction({
      targetDate: newDate.trim() || '2027-01-15',
      category: newCategory.trim() || 'Custom',
      title: newTitle.trim(),
    });
    setNewTitle('');
    setShowAdd(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.filterRow}>
          {(['Pending', 'Done', 'All'] as const).map((f) => (
            <TouchableOpacity
              key={f}
              onPress={() => setFilter(f)}
              style={[styles.pill, filter === f && styles.pillActive]}
            >
              <Text style={[styles.pillText, filter === f && { color: '#FFFFFF' }]}>
                {f}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.topActions}>
          <TouchableOpacity onPress={handleSyncNotifications} style={styles.iconBtn}>
            <Bell size={16} color={COLORS.navy} />
            <Text style={styles.iconBtnText}>Sync Alerts</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowAdd(true)} style={styles.iconBtn}>
            <Plus size={16} color={COLORS.teal} />
            <Text style={[styles.iconBtnText, { color: COLORS.teal }]}>Add</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          <SectionTitle
            title={`Action Items (${filtered.length})`}
            subtitle="2026–2055 chronological fiduciary roadmap"
          />
          {filtered.map((item) => {
            const done = item.status === 'Done';
            return (
              <View key={item.id} style={styles.row}>
                <TouchableOpacity
                  onPress={() =>
                    updateActionStatus(item.id, done ? 'Pending' : 'Done')
                  }
                  style={{ paddingRight: 10, paddingTop: 2 }}
                >
                  {done ? (
                    <CheckCircle2 size={22} color={COLORS.green} />
                  ) : (
                    <Circle size={22} color={COLORS.textLight} />
                  )}
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                  <View style={styles.metaRow}>
                    <Badge label={item.targetDate} tone={done ? 'green' : 'navy'} />
                    <Text style={styles.catText}>{item.category}</Text>
                    <TouchableOpacity
                      onPress={() =>
                        toggleActionReminder(item.id, !item.reminderEnabled)
                      }
                    >
                      <Bell
                        size={14}
                        color={item.reminderEnabled ? COLORS.teal : COLORS.border}
                      />
                    </TouchableOpacity>
                  </View>
                  <Text
                    style={[
                      styles.titleText,
                      done && { textDecorationLine: 'line-through', color: COLORS.textLight },
                    ]}
                  >
                    {item.title}
                  </Text>
                  {item.targetMetric ? (
                    <Text style={styles.metricText}>Target: {item.targetMetric}</Text>
                  ) : null}
                  {item.completionDate ? (
                    <Text style={styles.doneText}>Completed: {item.completionDate}</Text>
                  ) : null}
                </View>
              </View>
            );
          })}
        </Card>
      </ScrollView>

      <Modal visible={showAdd} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Add Custom Reminder</Text>
            <Text style={styles.inputLabel}>Target Date (YYYY-MM-DD)</Text>
            <TextInput
              style={styles.input}
              value={newDate}
              onChangeText={setNewDate}
              placeholder="2027-01-15"
            />
            <Text style={styles.inputLabel}>Category</Text>
            <TextInput
              style={styles.input}
              value={newCategory}
              onChangeText={setNewCategory}
              placeholder="Insurance / Tax / SIP"
            />
            <Text style={styles.inputLabel}>Action Title</Text>
            <TextInput
              style={[styles.input, { height: 64 }]}
              multiline
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="Describe the action..."
            />
            <View style={{ flexDirection: 'row', marginTop: 14, gap: 10 }}>
              <PrimaryButton
                title="Cancel"
                variant="outline"
                onPress={() => setShowAdd(false)}
                style={{ flex: 1 }}
              />
              <PrimaryButton
                title="Add Reminder"
                onPress={handleAdd}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  topBar: {
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  filterRow: { flexDirection: 'row', gap: 6 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.bg,
  },
  pillActive: { backgroundColor: COLORS.navy },
  pillText: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted },
  topActions: { flexDirection: 'row', gap: 8 },
  iconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.bg,
  },
  iconBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.navy },
  content: { padding: 14, paddingBottom: 28 },
  row: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  catText: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted, flex: 1 },
  titleText: { fontSize: 13, color: COLORS.text, fontWeight: '500' },
  metricText: { fontSize: 11, color: COLORS.teal, fontWeight: '600', marginTop: 2 },
  doneText: { fontSize: 11, color: COLORS.green, marginTop: 2 },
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
});
