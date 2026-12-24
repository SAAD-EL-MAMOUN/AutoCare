import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '../theme';
import { formatMileage } from '../utils/format';

function VehicleCard({ vehicle, active, onOpen }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${vehicle.modelLabel}, ${vehicle.licensePlate}${active ? ', véhicule actif' : ''}`}
      onPress={() => onOpen(vehicle.id)}
      style={({ pressed }) => [styles.card, active && styles.active, pressed && styles.pressed]}
    >
      <View style={styles.icon}><Ionicons name="car-sport-outline" size={22} color={colors.accent} /></View>
      <View style={styles.info}>
        <Text style={styles.name}>{vehicle.modelLabel}</Text>
        <Text style={styles.caption}>{vehicle.licensePlate} · {vehicle.manufacturingYear}</Text>
        <Text style={styles.caption}>{formatMileage(vehicle.currentMileage)}</Text>
      </View>
      <Ionicons name={active ? 'checkmark-circle' : 'chevron-forward'} size={20} color={active ? colors.accent : colors.muted} />
    </Pressable>
  );
}

export default memo(VehicleCard);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 15,
    padding: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  active: { borderColor: colors.accent },
  pressed: { opacity: 0.67 },
  icon: { backgroundColor: colors.accentSoft, borderRadius: 11, padding: 9 },
  info: { flex: 1, gap: 2 },
  name: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  caption: { color: colors.muted, fontSize: 14 },
});
