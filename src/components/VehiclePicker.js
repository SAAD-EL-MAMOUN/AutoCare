import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '../theme';
import { layouts } from './Screen';

export default function VehiclePicker({ vehicles, selectedId, onSelect, allowAll = false }) {
  const [visible, setVisible] = useState(false);
  const selected = vehicles.find((item) => item.id === selectedId);
  const options = allowAll ? [{ id: null, modelLabel: 'Tous les véhicules' }, ...vehicles] : vehicles;
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={allowAll ? undefined : "Changer de véhicule"} onPress={() => setVisible(true)} style={styles.trigger}>
        <Text style={styles.label}>{allowAll
          ? selected ? selected.modelLabel + ' · ' + selected.licensePlate : 'Tous les véhicules'
          : 'Changer'}</Text>
        <Ionicons name="chevron-down" size={17} color={colors.accent} />
      </Pressable>
      <Modal transparent visible={visible} animationType="fade" onRequestClose={() => setVisible(false)}>
        <View style={styles.overlay}>
          <View style={[layouts.card, styles.dialog]}>
            <View style={layouts.row}>
              <Text style={layouts.section}>Choisir un véhicule</Text>
              <Pressable accessibilityLabel="Fermer" accessibilityRole="button" hitSlop={10} onPress={() => setVisible(false)}>
                <Ionicons name="close" size={24} color={colors.ink} />
              </Pressable>
            </View>
            <FlatList data={options} keyExtractor={(item) => item.id ?? 'all'}
              renderItem={({ item }) => (
                <Pressable style={styles.option} accessibilityRole="button" accessibilityState={{ selected: selectedId === item.id }}
                  onPress={() => { onSelect(item.id); setVisible(false); }}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.label}>{item.modelLabel}</Text>
                    {item.licensePlate && <Text style={layouts.body}>{item.licensePlate}</Text>}
                  </View>
                  {item.id === selectedId && <Ionicons name="checkmark" size={22} color={colors.accent} />}
                </Pressable>
              )} />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 10,
    backgroundColor: colors.accentSoft, borderRadius: 12, maxWidth: '100%' },
  label: { fontSize: 14, fontWeight: '600', color: colors.accent, flexShrink: 1 },
  overlay: { flex: 1, backgroundColor: '#000000AA', justifyContent: 'center', padding: 20 },
  dialog: { maxHeight: '75%', gap: 16, width: '100%', maxWidth: 480, alignSelf: 'center' },
  option: { borderTopWidth: 1, borderColor: colors.line, paddingVertical: 14, flexDirection: 'row', alignItems: 'center' },
});
