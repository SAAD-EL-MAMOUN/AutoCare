import { StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { colors } from '../theme';
import { formatDate, operationLabels } from '../utils/maintenance';
import { formatMileage } from '../utils/format';
import { money } from '../utils/expenses';

export const operationIcons = {
  oilChange: 'oil', airFilter: 'air-filter', brakePads: 'car-brake-worn-linings', timingBelt: 'engine-outline',
};

export default function ActivityCard({ item }) {
  const fuel = item.type === 'fuel';
  const icon = fuel ? 'gas-station' : operationIcons[item.operation] ?? 'speedometer';
  const label = fuel ? (item.fullTank ? 'Plein complet' : 'Plein partiel')
    : operationLabels[item.operation] ?? 'Relevé kilométrique';
  return (
    <View style={styles.card}>
      <View style={styles.icon}>
        <MaterialCommunityIcons name={icon} size={23} color={fuel ? colors.fuel : colors.accent} />
      </View>
      <View style={styles.details}>
        <View style={styles.row}>
          <Text style={styles.title}>{label}</Text>
          {item.cost != null && <Text style={styles.cost}>{money.format(item.cost)} DH</Text>}
        </View>
        <Text style={styles.meta}>{formatDate(item.date)} · {formatMileage(item.mileage)}
          {fuel ? ' · ' + money.format(item.liters) + ' L' : ''}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, padding: 13, borderRadius: 14 },
  icon: { backgroundColor: colors.raised, borderRadius: 12, padding: 9 },
  details: { flex: 1, gap: 5 },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 5 },
  title: { fontWeight: '700', color: colors.ink, fontSize: 15 },
  cost: { fontWeight: '700', color: colors.ink },
  meta: { color: colors.muted, fontSize: 13, lineHeight: 19 },
});
