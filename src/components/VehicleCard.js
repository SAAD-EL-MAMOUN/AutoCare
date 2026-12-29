import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { MaintenancePreview, useVehicleTracking } from './TrackingSummary';
import { colors } from '../theme';
import { formatMileage } from '../utils/format';

function VehicleCard({ vehicle, active, onOpen }) {
  const tracking = useVehicleTracking(vehicle);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => onOpen(vehicle.id)}
      style={({ pressed }) => [styles.card, active && styles.active, pressed && styles.pressed]}
    >
      <View style={styles.icon}><Ionicons name="car-sport-outline" size={22} color={colors.accent} /></View>
      <View style={styles.info}>
        {active && <Text style={styles.activeLabel}>Véhicule actif</Text>}
        <Text style={styles.name}>{vehicle.modelLabel}</Text>
        <Text style={styles.caption}>{vehicle.licensePlate} · {vehicle.manufacturingYear}</Text>
        <Text style={styles.caption}>{formatMileage(vehicle.currentMileage)}</Text>
        <MaintenancePreview tracking={tracking} />
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.muted} />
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
  activeLabel: { color: colors.accent, fontWeight: '700', fontSize: 12 },
  active: { borderColor: colors.accent },
  pressed: { opacity: 0.67 },
  icon: { backgroundColor: colors.accentSoft, borderRadius: 11, padding: 9 },
  info: { flex: 1, gap: 2 },
  name: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  caption: { color: colors.muted, fontSize: 14 },
});
